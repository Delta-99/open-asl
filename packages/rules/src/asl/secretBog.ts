import type { Ctx, HexId, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { otherSide, statics } from '../common/pieces';
import { MOVE_BYPASS, MOVE_ENTERED, MOVE_FINISH, moveState, type MoveBypassFn, type MoveEnteredFn, type MoveFinishFn } from '../sk1/movement';
import { pieceOf, setTags } from '../sk1/status';
import { weatherOf } from '../sk1/weather';
import { T3 } from '../sk3/status';
import { hexOfLoc } from '../common/location';
import { hexName } from '../labels';
import { pavedHexside, plowedHexside } from './winterGround';
import { isWaterObstacle } from './water';

/*
 * The secret Bog DR of a vehicle in Mud or Deep Snow (ASLRB D8.23): "When scenario Weather (E3) is 'Mud' or 'Deep Snow', a
 * vehicle [EXC: motorcycle (15.47); Aerosans (17.24)] must chance a Bog DR whenever it enters a hex or hexside without
 * benefit of a paved/plowed road/runway hexside. The opponent makes one Secret (D.5) Bog Check DR for the vehicle's entire
 * MPh (unless it enters ... a regular Bog hex in which case a Bog DR is also made for that hex ...), plus a Secret dr. If
 * the Secret Bog Check DR is sufficient to cause a Bog, note is taken of the Secret dr. The Bog takes place in a hex along
 * the vehicle's path equal to the dr ... the second hex (/Bypassed hexside) moved into during that MPh which can cause
 * such a Bog result. MP expenditure is not a factor. If the vehicle does not move into that many hexes (/Bypassed
 * hexsides) subject to Bog, no Bog result occurs."
 *
 * - The DR and dr are rolled for the opponent (D.5: secret) as the vehicle first moves into a hex subject to it, and kept
 *   in the `asl.secretBog` record: the opponent sees them at once; the mover when the vehicle bogs, or at the end of its
 *   move (`asl.secretBog.revealed`), when the record goes. Its redactor shows the record to the side that rolled it only;
 *   the secret `dice.rolled` events reach no one else (`Engine.redactTransition`).
 * - Whether the DR is "sufficient to cause a Bog" is judged in the hex the dr names, with the vehicle's Bog DRM there
 *   (D8.21: its ground pressure, the mud/snow lines): a Final DR of 12 or more.
 * - Offboard hexes never count (A2.51 Q&A: no Bog offboard), nor Water Obstacle hexes (an amphibian afloat cannot bog).
 *   Exceptions (`vehicle.secretBogExempt`): motorcycles (D15.47), Aerosans (D17.24).
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether `vehicle` never makes the D8.23 Bog DR (motorcycles, D15.47; Aerosans, D17.24). */
    'vehicle.secretBogExempt': { ctx: { vehicle: PieceId }; value: boolean };
  }
}

export const SECRET_BOG_EXT = 'asl.secretBog';
export interface SecretBogRecord {
  /** The side that rolled it (the opponent): it sees the record. */
  side: SideId;
  dr: [number, number];
  d: number;
  /** Hexes (or Bypassed hexsides) subject to Bog moved into so far this MPh. */
  count: number;
}
export type SecretBogState = Record<PieceId, SecretBogRecord>;
export interface SecretBogRevealed {
  vehicle: PieceId;
  dr: [number, number];
  d: number;
  bogged: boolean;
  hex?: HexId;
  drm?: number;
  /** Not bogged by this DR, but bogged otherwise during the move (a Drift's or a Bog hex's own Bog Check): the DR is moot. */
  moot?: true;
}

/** The records `viewer` may see: those it rolled (D.5); undefined when none. */
function ownSlice(st: SecretBogState, viewer: SideId | null): SecretBogState | undefined {
  const own = Object.entries(st).filter(([, rec]) => viewer !== null && rec.side === viewer);
  return own.length ? Object.fromEntries(own) : undefined;
}

export const secretBogs = (env: QueryEnv): SecretBogState => (env.state.ext[SECRET_BOG_EXT] as SecretBogState | undefined) ?? {};

/** Whether `vehicle`'s moves this MPh chance the D8.23 Bog DR. */
export function secretBogApplies(env: QueryEnv, vehicle: PieceId): boolean {
  const g = weatherOf(env).ground;
  return (g === 'mud' || g === 'deepSnow') && !env.query('vehicle.secretBogExempt', { vehicle }, false);
}

/**
 * Whether the move from `from` into `to` is subject to Bog (D8.23: not along a paved road in Mud / plowed in Deep Snow).
 * A Water Obstacle is not: only an amphibian enters one, afloat, and D8.23 counts only hexes "which can cause such a Bog
 * result".
 */
export function secretBogStep(env: QueryEnv, from: HexId | null | undefined, to: HexId): boolean {
  if (!statics(env).map.hex(to) || isWaterObstacle(env, to)) return false;
  return weatherOf(env).ground === 'mud' ? !pavedHexside(env, from, to) : !plowedHexside(env, from, to);
}

function setRecord(ctx: Ctx, vehicle: PieceId, rec: SecretBogRecord | null) {
  const next = { ...secretBogs(ctx) };
  if (rec) next[vehicle] = rec;
  else delete next[vehicle];
  ctx.emit('asl.secretBog.set', { state: next });
}

/** Counts `n` moves into hexes (or Bypassed hexsides) subject to Bog for the moving vehicle; it bogs in `hex` on the dr's count. */
function advance(ctx: Ctx, vehicle: PieceId, hex: HexId, n: number) {
  const p = ctx.state.pieces[vehicle];
  if (!p || p.tags[T3.bog]) return;
  let rec = secretBogs(ctx)[vehicle];
  if (!rec) {
    const side = otherSide(ctx.state, p.side);
    const roll = ctx.roll(`Secret Bog Check DR for ${vehicle} (ASLRB D8.23)`, 2, { secret: side });
    const d = ctx.roll(`Secret Bog dr for ${vehicle} (ASLRB D8.23)`, 1, { secret: side }).total;
    rec = { side, dr: roll.dice as [number, number], d, count: 0 };
  }
  const before = rec.count;
  rec = { ...rec, count: rec.count + n };
  setRecord(ctx, vehicle, rec);
  if (!(before < rec.d && rec.count >= rec.d)) return;
  const drm = ctx.query('vehicle.bogDrm', { vehicle, hex, halfMp: false }, 0);
  if (rec.dr[0] + rec.dr[1] + drm < 12) return;
  ctx.emit('asl.secretBog.revealed', { vehicle, dr: rec.dr, d: rec.d, bogged: true, hex, drm } satisfies SecretBogRevealed);
  setRecord(ctx, vehicle, null);
  setTags(ctx, vehicle, { [T3.bog]: 'bogged', [T3.motion]: null });
  const ms = moveState(ctx);
  if (ms?.vehicle) ctx.emit('sk1.move.state', { state: { ...ms, halted: true, vehicle: { ...ms.vehicle, stopped: true, started: false, freeStop: false } } });
}

/** A vehicle that bogged during its move some other way (a Drift's Bog Check, E3.752; a Bog hex, D8.2): its secret DR is moot. */
const mootIf = (env: QueryEnv, vehicle: PieceId): { moot?: true } => (env.state.pieces[vehicle]?.tags[T3.bog] ? { moot: true } : {});

export const aslSecretBogModule: RuleModule = {
  id: 'asl.secretBog',
  ref: 'ASLRB D8.23',
  summary: 'Mud and Deep Snow: one secret Bog DR and dr per vehicle MPh; it bogs in the hex the dr names if the DR is high enough.',
  requires: ['sk1.movement', 'asl.winterGround'],
  install(r) {
    r.event<{ state: SecretBogState }>({
      type: 'asl.secretBog.set',
      apply(d, p) {
        if (Object.keys(p.state).length) d.ext[SECRET_BOG_EXT] = p.state;
        else delete d.ext[SECRET_BOG_EXT];
      },
    });
    r.event<SecretBogRevealed>({ type: 'asl.secretBog.revealed', apply() {} });
    // D.5: the opponent made the rolls, so only he sees the record until it is revealed; the mover and spectators see none.
    r.redact({
      id: 'asl.secretBog.redact',
      ext: SECRET_BOG_EXT,
      redactExt: (slice, viewer) => ownSlice(slice as SecretBogState, viewer),
      events: ['asl.secretBog.set'],
      redactEvent(ev, viewer) {
        const state = ownSlice((ev.payload as { state: SecretBogState }).state, viewer) ?? {};
        return { type: ev.type, payload: { state } };
      },
      quietWhenUnchanged: () => true,
    });
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      if (!ms.vehicle || !ms.hex) return;
      const vehicle = ms.units[0]!;
      if (!secretBogApplies(ctx, vehicle) || !secretBogStep(ctx, ms.from, ms.hex)) return;
      advance(ctx, vehicle, ms.hex, 1);
    });
    r.procedure<MoveBypassFn>(MOVE_BYPASS, (next) => (ctx, ms, to, bypass, cost) => {
      next?.(ctx, ms, to, bypass, cost);
      if (!ms.vehicle || !bypass?.length) return;
      const vehicle = ms.units[0]!;
      if (!secretBogApplies(ctx, vehicle)) return;
      advance(ctx, vehicle, hexOfLoc(to), bypass.length);
    });
    // The mover learns the DR and dr when the vehicle's move ends.
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      const vehicle = ms?.vehicle ? ms.units[0] : undefined;
      next?.(ctx);
      const rec = vehicle ? secretBogs(ctx)[vehicle] : undefined;
      if (!vehicle || !rec) return;
      ctx.emit('asl.secretBog.revealed', { vehicle, dr: rec.dr, d: rec.d, bogged: false, ...mootIf(ctx, vehicle) } satisfies SecretBogRevealed);
      setRecord(ctx, vehicle, null);
    });
    // None outlives its MPh.
    r.on<{ phase: string }>({
      id: 'asl.secretBog.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const [vehicle, rec] of Object.entries(secretBogs(ctx)).sort(([a], [b]) => a.localeCompare(b))) ctx.emit('asl.secretBog.revealed', { vehicle, dr: rec.dr, d: rec.d, bogged: false, ...mootIf(ctx, vehicle) } satisfies SecretBogRevealed);
        if (Object.keys(secretBogs(ctx)).length) ctx.emit('asl.secretBog.set', { state: {} });
      },
    });
  },
};

/** The log line for a reveal (the hex readout and the log). */
export const secretBogText = (env: QueryEnv, e: SecretBogRevealed): string =>
  e.bogged
    ? `${pieceOf(env, e.vehicle).id} bogs in ${hexName(env, e.hex!)}: secret Bog DR ${e.dr[0]}+${e.dr[1]}${e.drm ? ` +${e.drm}` : ''}, dr ${e.d} (ASLRB D8.23)`
    : e.moot
      ? `${e.vehicle}: secret Bog DR ${e.dr[0]}+${e.dr[1]}, dr ${e.d}: moot, it bogged otherwise (ASLRB D8.23)`
      : `${e.vehicle}: secret Bog DR ${e.dr[0]}+${e.dr[1]}, dr ${e.d}: no Bog (ASLRB D8.23)`;
