import type { Ctx, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, statics } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { isDc } from '../sk1/fire';
import { P as MP, type CasualtyFn } from '../sk1/morale';
import { moveInternals, moveState, type MoveState, type VehicleMoveState } from '../sk1/movement';
import { RP, type AfterRallyFn } from '../sk1/rally';
import { pieceOf, setTags } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { scenarioDate } from '../sk2/ammo';
import { T3, inMotion } from '../sk3/status';
import { VEHICLE_BEFORE_MP, spendVehicle, type VehicleBeforeMpFn } from '../sk3/vehicleMove';
import { scenarioDefender } from './boreSight';
import { inPillbox } from './pillboxes';

/*
 * Extreme Winter (ASLRB E3.74), by the `extreme-winter` SSR (E3.7: a Snow Chart Final dr of 7; the other snow conditions
 * are the scenario's Weather). EC are always "Snow" (`asl/wind.ts` weatherEc).
 * - E3.741: "The B#/X# of all weapons [EXC: DC] decrease by the following amounts (A.11 applies) ...: Pre-April, 1941
 *   Russians: 1; Pre-April, 1942 Axis [EXC: Finns]: 2", by the nationality of the weapon's user (else the weapon's own).
 *   "Scenario designers should always reduce by one the ELR of units affected": done on the card, not here.
 * - E3.742: "In addition to the normal Fate rules (A10.64), any non-Finnish Axis Personnel unit prior to April 1942, or
 *   Russian prior to April 1941, that makes an Original Rally DR ≥ 11 while not in a building/pillbox ... suffers Casualty
 *   Reduction": on an 11 (an Original 12 already Casualty Reduces, A10.64; it is not applied twice).
 * - E3.743: "Foxholes may not be dug (B27.11)" (`asl/entrenchments.ts` entrenchHexIllegal).
 * - E3.744: "In an Extreme Winter scenario set prior to April 1942, a non-Finnish Axis Scenario Defender must, for each
 *   motorized vehicle that he sets up onboard and not in Motion, make a dr before that vehicle expends its first Start MP
 *   of the scenario; on a 6 it is Immobilized." The vehicles are listed when play begins (`asl.extremeWinter` ext, gone
 *   as each makes its dr, so a lasting record); the dr is made at its first MP expenditure (Start, Delay or dispenser).
 */

export const EXTREME_WINTER_MODULE = 'extreme-winter';
export const EXTREME_WINTER_EXT = 'asl.extremeWinter';
export interface ExtremeWinterState {
  /** The vehicles still to make their E3.744 dr. */
  vehicles: PieceId[];
}
export interface ExtremeWinterImmobEvent {
  vehicle: PieceId;
  dr: number;
  immobilized: boolean;
}

/** E3.741: the nationalities "Axis" names; Finns excepted by the rule. */
const AXIS = new Set(['ge', 'it', 'hu', 'ro', 'bu', 'sl', 'cr']);

export const extremeWinter = (env: QueryEnv): boolean => statics(env).scenario.ssr.some((s) => s.module === EXTREME_WINTER_MODULE);

const before = (env: QueryEnv, year: number, month: number) => {
  const d = scenarioDate(env);
  return d.year !== undefined && (d.year < year || (d.year === year && d.month < month));
};
/** The amount E3.741 lowers a weapon's B#/X# for this nationality, at the scenario date (0 if none). */
export function extremeWinterBreakdown(env: QueryEnv, nationality: string | undefined): number {
  if (!extremeWinter(env) || !nationality) return 0;
  if (nationality === 'ru' && before(env, 1941, 4)) return 1;
  if (AXIS.has(nationality) && before(env, 1942, 4)) return 2;
  return 0;
}
/** Whether units of this nationality take the E3.742 Fate. */
const fateApplies = (env: QueryEnv, nationality: string | undefined) => extremeWinterBreakdown(env, nationality) > 0;

const inBuilding = (env: QueryEnv, hex: string) => !!statics(env).map.hex(hex)?.buildingId || terrainOf(env, hex).id.startsWith('building');

export const extremeWinterState = (env: QueryEnv): ExtremeWinterState | null => (env.state.ext[EXTREME_WINTER_EXT] as ExtremeWinterState | undefined) ?? null;

function motorized(env: QueryEnv, id: PieceId): boolean {
  const d = defOf(env, pieceOf(env, id)) as VehicleDef;
  return d.kind === 'vehicle' && !d.sledge && d.vehicleClass !== 'wagon';
}

/** E3.744's dr for `id` before its first MP expenditure; false (its move over) when it is Immobilized. */
function immobDr(ctx: Ctx, id: PieceId): boolean {
  const st = extremeWinterState(ctx);
  if (!st?.vehicles.includes(id)) return true;
  const rest = st.vehicles.filter((v) => v !== id);
  ctx.emit('asl.extremeWinter.set', { state: rest.length ? { vehicles: rest } : null });
  const dr = ctx.roll(`Extreme Winter dr for ${id} (ASLRB E3.744)`, 1).total;
  const immobilized = dr === 6;
  ctx.emit('asl.extremeWinter.immob', { vehicle: id, dr, immobilized } satisfies ExtremeWinterImmobEvent);
  if (!immobilized) return true;
  setTags(ctx, id, { [T3.immob]: true, [T3.motion]: null });
  const ms = moveState(ctx) as (MoveState & { vehicle: VehicleMoveState }) | undefined;
  if (ms?.vehicle && ms.units[0] === id) {
    spendVehicle(ctx, ms, 0, { stopped: true, started: false, freeStop: false }, { halted: true });
    moveInternals.reAskMover(ctx);
  }
  return false;
}

export const aslExtremeWinterModule: RuleModule = {
  id: 'asl.extremeWinter',
  ref: 'ASLRB E3.74',
  summary: 'Extreme Winter by SSR: lower B#/X# for early-war Axis and Russians, a Fate on Rally DR 11, no foxholes, and early Axis Defender vehicles Immobilized on a 6.',
  requires: ['sk1.rally'],
  install(r) {
    r.event<{ state: ExtremeWinterState | null }>({
      type: 'asl.extremeWinter.set',
      apply(d, p) {
        if (p.state) d.ext[EXTREME_WINTER_EXT] = p.state;
        else delete d.ext[EXTREME_WINTER_EXT];
      },
    });
    r.event<ExtremeWinterImmobEvent>({ type: 'asl.extremeWinter.immob', apply() {} });

    // E3.741.
    r.contribute({
      id: 'asl.extremeWinter.b',
      query: 'sw.breakdown',
      ref: 'ASLRB E3.741',
      layer: 150,
      label: (c, env) => `-${extremeWinterBreakdown(env, natOf(env, c.sw, c.user))} Extreme Winter (E3.741)`,
      when: ({ sw, user }, env) => extremeWinter(env) && !!env.state.pieces[sw] && !isDc(env, sw) && extremeWinterBreakdown(env, natOf(env, sw, user)) > 0,
      apply: (v, { sw, user }, env) => (v === null ? v : v - extremeWinterBreakdown(env, natOf(env, sw, user))),
    });

    // E3.742.
    r.procedure<AfterRallyFn>(RP.afterRally, (next) => (ctx, unit, original) => {
      next?.(ctx, unit, original);
      if (original !== 11 || !extremeWinter(ctx)) return;
      const p = ctx.state.pieces[unit];
      if (!p || p.loc.kind !== 'hex' || !fateApplies(ctx, defOf(ctx, p).nationality)) return;
      if (inBuilding(ctx, p.loc.hex) || inPillbox(ctx, p)) return;
      ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, unit, 'Original Rally DR 11 in Extreme Winter (ASLRB E3.742)');
    });

    // E3.744: the vehicles, listed as play begins.
    r.on<{ phase: string }>({
      id: 'asl.extremeWinter.list',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase === 'setup' || ctx.state.turn !== 1 || ctx.state.ext[EXTREME_WINTER_EXT] !== undefined || !extremeWinter(ctx) || !before(ctx, 1942, 4)) return;
        if (ctx.state.ext['asl.extremeWinter.listed']) return;
        const side = scenarioDefender(ctx);
        const vehicles = side
          ? Object.values(ctx.state.pieces)
              .filter((p) => p.side === side && p.loc.kind === 'hex' && !inMotion(p) && motorized(ctx, p.id))
              .filter((p) => AXIS.has(defOf(ctx, p).nationality ?? ''))
              .map((p) => p.id)
              .sort()
          : [];
        ctx.emit('asl.extremeWinter.listed', {});
        if (vehicles.length) ctx.emit('asl.extremeWinter.set', { state: { vehicles } });
      },
    });
    r.event({
      type: 'asl.extremeWinter.listed',
      apply(d) {
        d.ext['asl.extremeWinter.listed'] = true;
      },
    });
    r.procedure<VehicleBeforeMpFn>(VEHICLE_BEFORE_MP, (next) => (ctx, id) => immobDr(ctx, id) && (next ? next(ctx, id) : true));
  },
};

/** The nationality E3.741 reads for a weapon: its user's, else its own. */
function natOf(env: QueryEnv, sw: PieceId, user?: PieceId): string | undefined {
  const u = user ? env.state.pieces[user] : undefined;
  if (u) return defOf(env, u).nationality;
  const p = env.state.pieces[sw];
  return p ? defOf(env, p).nationality : undefined;
}
