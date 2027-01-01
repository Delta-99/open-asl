import type { HexId, Piece, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, isVehicleDef, defOf, otherSide, statics } from '../common/pieces';
import { hexOfLoc } from '../common/location';
import { exitRows, exitVpCondition } from '../sk1/scenario';
import { T } from '../sk1/status';
import type { VictoryCondition } from '../common/statics';
import { T3, isAbandoned, isImmobile, isMobile, isRecalled, isWreck, vehicle } from './status';

/*
 * What the scenario cards say about vehicles: the AFV-count victory condition of S21 ("eliminate
 * more AFV than the enemy; each Russian AFV exited off the south edge counts as an eliminated
 * German AFV") and the Victory Points an AFV is worth (0 until the ASLRB vehicle CVP table is
 * adopted; Recall never earns any, SK4 7.10).
 */

/** A side's AFV that are wrecks or otherwise gone (eliminated), in id order. */
export function afvLost(env: QueryEnv, side: string): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && isVehicleDef(defOf(env, p)) && (isWreck(p) || p.loc.kind === 'eliminated'))
    .sort(byId);
}

/** A side's AFV that have left the map by exiting (not under Recall), in id order. */
export function afvExited(env: QueryEnv, side: string): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && vehicle(env, p) && p.loc.kind === 'offboard' && p.loc.edge === 'exited' && !isRecalled(p))
    .sort(byId);
}

/** The S21 tally: enemy AFV the side has eliminated, plus its own exited AFV when the card counts them. */
export function afvLeadTally(env: QueryEnv, vc: Extract<VictoryCondition, { kind: 'afvLead' }>): { eliminated: number; exited: number; lost: number } {
  const enemy = env.state.sides.find((s) => s !== vc.side)!;
  return {
    eliminated: afvLost(env, enemy).length,
    exited: vc.exitedCountAsEliminated ? afvExited(env, vc.side).length : 0,
    lost: afvLost(env, vc.side).length,
  };
}

/** A side's AFV on the map that are neither eliminated (wrecked) nor immobile (Immobilized or Bogged), in id order (S25). */
export function afvMobile(env: QueryEnv, side: string): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && vehicle(env, p) && p.loc.kind === 'hex' && !isImmobile(p))
    .sort(byId);
}

/** Whether a vehicle's MA is functioning: it has one, neither malfunctioned nor disabled (full ASL reads a MG or FT MA too). */
export const maFunctioning = (env: QueryEnv, p: Piece): boolean | null => (vehicle(env, p) ? env.query('vehicle.maFunctioning', { unit: p.id }, null) : null);
/** The Starter Kit reading: a Main Armament, neither malfunctioned nor disabled. */
const maWorksSk = (env: QueryEnv, p: Piece): boolean => !!vehicle(env, p)?.ma && !p.tags[T.malf] && !p.tags[T3.maDisabled];

type ExitAfvVc = Extract<VictoryCondition, { kind: 'exitAfv' }>;
type AfvVpRaceVc = Extract<VictoryCondition, { kind: 'afvVpRace' }>;

/** The record of Player Turns that began with no mobile enemy AFV in an `exitAfv` condition's area (`exitAfvKey` → stamps). */
export const AFV_CLEAR = 'sk3.afvClear';
const exitAfvKey = (vc: ExitAfvVc) => `${vc.side}|${vc.noEnemyMobileAfvIn![0]}|${vc.noEnemyMobileAfvIn!.length}`;
const ptStamp = (turn: number, side: SideId) => `${turn}:${side}`;

/**
 * `side`'s enemy has a Mobile AFV in the hexes: on the map and "not Abandoned, Bogged, Immobilized, Mired, Shocked, or
 * Stunned" (ASLRB Index, Mobile: D.7; SK4 2.0 the same), whether or not it is hidden or concealed.
 */
export function enemyMobileAfvIn(env: QueryEnv, side: SideId, hexes: HexId[]): boolean {
  const map = statics(env).map;
  const area = new Set(hexes.map((h) => map.hex(h)?.id ?? h));
  return vehiclesOnMap(env, otherSide(env.state, side)).some((p) => isMobile(p) && p.loc.kind === 'hex' && area.has(hexOfLoc(p.loc.hex)) && !isRecalled(p));
}
const vehiclesOnMap = (env: QueryEnv, side: SideId): Piece[] => Object.values(env.state.pieces).filter((p) => p.side === side && vehicle(env, p) && p.loc.kind === 'hex');

/** Every `exitAfv` condition of a scenario, nested ones included. */
export function exitAfvConditions(list: VictoryCondition[]): ExitAfvVc[] {
  return list.flatMap((vc) => (vc.kind === 'exitAfv' ? [vc] : vc.kind === 'all' || vc.kind === 'any' ? exitAfvConditions(vc.of.map((c) => ({ ...c, side: c.side ?? vc.side }) as VictoryCondition)) : []));
}

/**
 * The AFV that count for an `exitAfv` condition: the side's AFV exited off the edge (through `hexes`) with a functioning MA,
 * not Recalled; with the proviso, only those that exited in a Player Turn that began with no mobile enemy AFV in the area.
 */
export function exitAfvCount(env: QueryEnv, vc: ExitAfvVc): number {
  const map = statics(env).map;
  const edge = new Set((vc.hexes?.length ? vc.hexes : map.edge(vc.edge)).map((h) => map.hex(h)?.id ?? h));
  const clear = vc.noEnemyMobileAfvIn ? (((env.state.ext[AFV_CLEAR] as Record<string, string[]> | undefined) ?? {})[exitAfvKey(vc)] ?? []) : null;
  return exitRows(env, vc.side).filter((r) => {
    const p = env.state.pieces[r.unit];
    if (!p || r.prisoner || !vehicle(env, p) || isRecalled(p) || r.ma !== true) return false;
    if (r.from && !edge.has(map.hex(r.from)?.id ?? r.from)) return false;
    return !clear || (r.turn !== undefined && r.attacker !== undefined && clear.includes(ptStamp(r.turn, r.attacker)));
  }).length;
}

/**
 * The T2 tallies (`afvVpRace`): each side's VP, `perAfv` for every enemy AFV eliminated, Immobilized or Abandoned (each once)
 * and `perExit` for every own AFV exited with a functioning MA through its exit hexes.
 */
export function afvVpRaceTally(env: QueryEnv, vc: AfvVpRaceVc): Record<SideId, { kills: number; exits: number; vp: number }> {
  const map = statics(env).map;
  const out: Record<SideId, { kills: number; exits: number; vp: number }> = {};
  for (const side of env.state.sides) {
    const enemy = otherSide(env.state, side);
    const kills = Object.values(env.state.pieces).filter(
      (p) => p.side === enemy && vehicle(env, p) && !isRecalled(p) && (isWreck(p) || p.loc.kind === 'eliminated' || p.tags[T3.immob] === true || isAbandoned(p)),
    ).length;
    const hexes = new Set((vc.exits[side] ?? []).map((h) => map.hex(h)?.id ?? h));
    const exits = exitRows(env, side).filter((r) => {
      const p = env.state.pieces[r.unit];
      return !!p && !r.prisoner && !!vehicle(env, p) && !isRecalled(p) && r.ma === true && !!r.from && hexes.has(map.hex(r.from)?.id ?? r.from);
    }).length;
    out[side] = { kills, exits, vp: kills * vc.perAfv + exits * vc.perExit };
  }
  return out;
}

export const vehicleScenarioModule: RuleModule = {
  id: 'sk3.scenario',
  ref: 'SK3 S21, SK4 7.10',
  summary: 'Vehicle victory conditions (AFV lead) and vehicle Victory Points.',
  requires: ['sk1.scenario', 'sk3.vehicles'],
  install(r) {
    r.contribute({
      id: 'sk3.vc.afvLead',
      query: 'vc.achieved',
      apply(v, { vc }, env) {
        if (v !== null || vc.kind !== 'afvLead') return v;
        const t = afvLeadTally(env, vc);
        return t.eliminated + t.exited > t.lost;
      },
    });
    r.contribute({
      id: 'sk3.vc.armed-mobile-afv',
      query: 'area.armedMobileAfv',
      apply: (_v, { side, hexes }, env) =>
        afvMobile(env, side).filter((p) => p.loc.kind === 'hex' && hexes.includes(p.loc.hex) && !!vehicle(env, p)?.ma && !p.tags[T.malf] && !p.tags[T3.maDisabled]).length,
    });
    r.contribute({
      id: 'sk3.vc.exitAfv',
      query: 'vc.achieved',
      apply(v, { vc }, env) {
        if (v !== null || vc.kind !== 'exitAfv') return v;
        if (exitAfvCount(env, vc) < vc.atLeast) return false;
        // "Exiting ≥ zero AFV ... provided there are no mobile German AFV on board 2 during the Player Turn" (a balance
        // option): with nothing to exit, the proviso alone decides, held once one of the side's Player Turns begins clear.
        if (vc.atLeast <= 0 && vc.noEnemyMobileAfvIn) return (((env.state.ext[AFV_CLEAR] as Record<string, string[]> | undefined) ?? {})[exitAfvKey(vc)] ?? []).length > 0;
        return true;
      },
    });
    r.contribute({
      id: 'sk3.vc.afvVpRace',
      query: 'vc.achieved',
      apply(v, { vc }, env) {
        if (v !== null || vc.kind !== 'afvVpRace') return v;
        const t = afvVpRaceTally(env, vc);
        return t[vc.side]!.vp > t[otherSide(env.state, vc.side)]!.vp;
      },
    });
    r.contribute({ id: 'sk3.vehicle.maFunctioning', query: 'vehicle.maFunctioning', layer: 0, apply: (v, { unit }, env) => (!env.state.pieces[unit] || !vehicle(env, env.state.pieces[unit]!) ? v : maWorksSk(env, env.state.pieces[unit]!)) });
    // "Provided there are no mobile German AFV on board 2 during the Player Turn in which the Russian AFV exits": recorded as
    // each of the side's Player Turns begins (no enemy AFV can come onto the area during it, only leave play or stop being
    // mobile). Kept from the side's view: whether a hidden or concealed AFV is there is the enemy's to know (ASLRB A12).
    r.on<{ turn: number; attacker: SideId }>({
      id: 'sk3.vc.afvClear',
      event: 'turn.playerTurn',
      handler(ctx, ev) {
        for (const vc of exitAfvConditions(statics(ctx).scenario.victory)) {
          if (!vc.noEnemyMobileAfvIn || ev.payload.attacker !== vc.side) continue;
          if (!enemyMobileAfvIn(ctx, vc.side, vc.noEnemyMobileAfvIn)) ctx.emit(AFV_CLEAR, { key: exitAfvKey(vc), stamp: ptStamp(ev.payload.turn, vc.side), side: vc.side });
        }
      },
    });
    // "During the Player Turn": an enemy AFV that becomes Mobile in it (a Shocked one recovering in the RPh, C7.42) spoils
    // it after all. Checked as each later phase of the Player Turn begins; the record is withdrawn (`revoke`).
    r.on<{ phase: string; turn: number; attacker: SideId }>({
      id: 'sk3.vc.afvClear.during',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        const rec = (ctx.state.ext[AFV_CLEAR] as Record<string, string[]> | undefined) ?? {};
        for (const vc of exitAfvConditions(statics(ctx).scenario.victory)) {
          if (!vc.noEnemyMobileAfvIn || ev.payload.attacker !== vc.side) continue;
          const stamp = ptStamp(ev.payload.turn, vc.side);
          if (rec[exitAfvKey(vc)]?.includes(stamp) && enemyMobileAfvIn(ctx, vc.side, vc.noEnemyMobileAfvIn)) ctx.emit(AFV_CLEAR, { key: exitAfvKey(vc), stamp, side: vc.side, revoke: true });
        }
      },
    });
    r.event<{ key: string; stamp: string; side: SideId; revoke?: true }>({
      type: AFV_CLEAR,
      apply(d, p) {
        const rec = { ...((d.ext[AFV_CLEAR] as Record<string, string[]> | undefined) ?? {}) };
        const kept = (rec[p.key] ?? []).filter((x) => x !== p.stamp);
        rec[p.key] = p.revoke ? kept : [...kept, p.stamp];
        d.ext[AFV_CLEAR] = rec;
      },
    });
    r.redact({
      id: 'sk3.vc.afvClear.redact',
      ext: AFV_CLEAR,
      redactExt: (slice, viewer, env) => (viewer !== null && exitAfvConditions(statics(env).scenario.victory).every((vc) => vc.side !== viewer) ? slice : undefined),
      events: [AFV_CLEAR],
      redactEvent: (ev, viewer) => (viewer !== null && (ev.payload as { side: SideId }).side !== viewer ? ev : null),
    });
    r.contribute({
      id: 'sk3.vc.mobileAfv',
      query: 'vc.achieved',
      apply: (v, { vc }, env) => (v !== null || vc.kind !== 'mobileAfv' ? v : afvMobile(env, vc.side).length >= vc.atLeast),
    });
    // An exited AFV is worth what the card's exit VP condition says, by whether its MA still works (S23) or by its type (S28); never under Recall.
    r.contribute({
      id: 'sk3.vp.exit.afv',
      query: 'vp.exit',
      layer: 10,
      apply(v, { unit }, env) {
        const p = env.state.pieces[unit];
        const d = p && vehicle(env, p);
        if (!d) return v;
        const vc = exitVpCondition(statics(env).scenario, p.side);
        const working = !!d.ma && !p.tags[T.malf] && !p.tags[T3.maDisabled];
        const byDef = vc?.vehicleVp?.[p.defId];
        if (byDef !== undefined) return isRecalled(p) ? v : typeof byDef === 'number' ? byDef : working ? byDef.ma : byDef.noMa;
        if (!vc?.afvVp || isRecalled(p)) return v;
        return working ? vc.afvVp.ma : vc.afvVp.noMa;
      },
    });
    // No CVP or exit VP for an AFV yet (the def's `cvp`, 0 for every imported vehicle); none under Recall.
    r.contribute({
      id: 'sk3.vp.vehicle',
      query: 'vp.casualty',
      layer: 0,
      apply(v, { unit }, env) {
        const p = env.state.pieces[unit];
        const d = p && vehicle(env, p);
        if (!d) return v;
        return isRecalled(p) ? 0 : d.cvp;
      },
    });
  },
};
