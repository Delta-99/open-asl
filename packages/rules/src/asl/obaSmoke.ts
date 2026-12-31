import type { Ctx, HexId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { riverParams } from '../sk1/river';
import { smoke58Counters, smoke58Markers, terrainOf } from '../sk1/terrain';
import { interiorBuildingHex } from './levels';
import { OFFBOARD_SOURCE, syncDrift } from './smokeDrift';
import { windOf } from './wind';
import { isWaterObstacle } from './water';
import { smokeIllegalIn, smokelessGround } from './winterGround';
import { OBA_STATE_EVENT, batteryState, obaBatteries, type BatteryState, type ObaBatteryDef } from './oba';
import { ffeArea, isWpType, offboardBlast, type ObaFfe } from './obaMission';

/*
 * Offboard Artillery: SMOKE and WP Fire Missions' counters (ASLRB C1.71, C1.321; C8.5-C8.6; A24.2-A24.62).
 *
 * C1.71: "A SMOKE FFE is treated like an equivalent HE FFE except that it does not attack with HE, and in the PFPh and DFPh
 * it places a SMOKE counter in each Blast Area hex. Normal SMOKE rules (3.76; 8.5-.6; A24.2-.8) apply". The counter is a ⅝"
 * SMOKE (or WP) counter of the battery's side at the ground level of the hex (C8.52), full in the PFPh, Dispersed in the
 * DFPh (C8.51: "Such smoke fired in any other phase is placed as white Dispersed smoke"; C8.6 for WP); it then disperses,
 * goes in the weather and drifts as any other (`sk2.smoke.disperse`, `asl/wind.ts`, `asl/smokeDrift.ts`).
 *
 * Where none is placed: "OBA SMOKE may not be placed in Mud, Deep Snow, Marsh, or a Water Obstacle [EXC: on a bridge] or
 * during rain/heavy-wind" (Heavy Winds refuse the mission itself: `missionIllegal`; no Mud, Deep Snow or rain is in play);
 * and C8.52: "SMOKE ammunition is always placed at ground level in any target hex ..., except Interior Building hexes".
 *
 * Off the map (C1.321): "only its Blast Area (i.e., the onboard portion, if any, of that FFE) is resolved ... —the offboard
 * portion is never resolved [EXC: Drifting SMOKE; 1.71]"; "FFE SMOKE that lands offboard has no effect [EXC: it can Drift
 * onboard in the normal manner]". The offboard counters are kept with the battery (`offSmoke`), disperse at the start of
 * its side's next PFPh like the onboard ones, flip or go in Gusts (A24.62: "remove Dispersed SMOKE and flip other SMOKE
 * counters") and go in Heavy Winds (A24.6), and drift onto the map from their offboard hex (`smoke.offboardSources`).
 */

/** One ⅝" SMOKE/WP counter of a FFE off the map: its offboard hex's cube, kind, Dispersed side and number for the battery. */
export interface OffSmoke {
  q: number;
  r: number;
  s: number;
  kind: 'smoke' | 'wp';
  dispersed: boolean;
  n: number;
}

const WATER = /marsh|pond|river|canal|lake|ocean|water/;

/** Why OBA SMOKE is not placed in `hex` (C1.71, C8.52), or null. */
export function obaSmokeBarred(env: QueryEnv, hex: HexId): string | null {
  const id = terrainOf(env, hex).id;
  const river = riverParams(env).find((q) => q.hexes.includes(hex));
  if (river && river.crossing.hex !== hex) return 'OBA SMOKE is not placed in a Water Obstacle (ASLRB C1.71)';
  if (WATER.test(id) && !id.includes('bridge')) return id.includes('marsh') ? 'OBA SMOKE is not placed in Marsh (ASLRB C1.71)' : 'OBA SMOKE is not placed in a Water Obstacle (ASLRB C1.71)';
  if (interiorBuildingHex(env, hex)) return 'SMOKE ammunition is not placed in an Interior Building hex (ASLRB C8.52)';
  if (isWaterObstacle(env, hex)) return 'OBA SMOKE is not placed in a Water Obstacle (ASLRB C1.71)';
  // E3.734: OBA SMOKE is never placed inside a building, so none exists in Mud or Deep Snow.
  return smokelessGround(env) ? smokeIllegalIn(env, hex) : null;
}

/** The name of an offboard counter as a drift source. */
const offName = (battery: string, c: OffSmoke) => `${OFFBOARD_SOURCE}${battery}/${c.n}`;
const offDrm = (c: OffSmoke) => (c.kind === 'wp' ? (c.dispersed ? 1 : 2) : c.dispersed ? 2 : 3);

/**
 * C1.71: a SMOKE/WP FFE's resolution places its counters: one ⅝" counter of its kind at the ground of each onboard Blast Area
 * hex SMOKE may go into, and the offboard part kept with the battery. Returns the hexes given a counter and those barred.
 */
export function placeFfeSmoke(ctx: Ctx, def: ObaBatteryDef, f: ObaFfe): { placed: HexId[]; barred: HexId[]; offboard: number } {
  const kind = isWpType(f.type) ? 'wp' : 'smoke';
  const dispersed = ctx.state.phase !== 'PFPh';
  const placed: HexId[] = [];
  const barred: HexId[] = [];
  for (const hex of ffeArea(ctx, f)) {
    if (obaSmokeBarred(ctx, hex)) {
      barred.push(hex);
      continue;
    }
    const m = ctx.state.hexMarkers[hex];
    for (const e of smoke58Markers(hex, m, [...smoke58Counters(m), { kind, dispersed, side: def.side }])) ctx.emit('hex.marker', e);
    placed.push(hex);
  }
  const off = offboardBlast(ctx, f.at, f.type, f.grain);
  if (off.length) {
    const st = batteryState(ctx, def.id);
    const have = st.offSmoke ?? [];
    let n = have.reduce((m, c) => Math.max(m, c.n), 0);
    const add: OffSmoke[] = off.map((c) => ({ q: c.q, r: c.r, s: c.s, kind, dispersed, n: ++n }));
    ctx.emit(OBA_STATE_EVENT, { battery: def.id, state: { ...st, offSmoke: [...have, ...add] } });
  }
  return { placed, barred, offboard: off.length };
}

function setOff(ctx: Ctx, def: ObaBatteryDef, st: BatteryState, next: OffSmoke[]) {
  const out: BatteryState = { ...st };
  if (next.length) out.offSmoke = next;
  else delete out.offSmoke;
  ctx.emit(OBA_STATE_EVENT, { battery: def.id, state: out });
}

/** Changes every battery's offboard counters (of `side`, if given), then the drift is brought up to date. */
function eachOff(ctx: Ctx, change: (c: OffSmoke) => OffSmoke | null, side?: SideId) {
  let any = false;
  for (const def of obaBatteries(ctx, side)) {
    const st = batteryState(ctx, def.id);
    if (!st.offSmoke?.length) continue;
    setOff(ctx, def, st, st.offSmoke.flatMap((c) => change(c) ?? []));
    any = true;
  }
  if (any) syncDrift(ctx);
}

export function installObaSmoke(r: RuleBuilder) {
  // The offboard counters as drift sources (C1.71).
  r.contribute({
    id: 'asl.oba.offboardSmoke',
    query: 'smoke.offboardSources',
    ref: 'ASLRB C1.71, C1.321',
    apply: (v, _c, env) => [
      ...v,
      ...obaBatteries(env).flatMap((def) => (batteryState(env, def.id).offSmoke ?? []).map((c) => ({ source: offName(def.id, c), cube: { q: c.q, r: c.r, s: c.s }, kind: c.kind, drm: offDrm(c) }))),
    ],
  });
  // They disperse with the side's other ⅝" counters at the start of its next PFPh (C8.5, A24.4).
  r.on<{ phase: string; attacker: SideId }>({
    id: 'asl.oba.offboardSmoke.disperse',
    event: 'turn.phaseStarted',
    handler(ctx, ev) {
      if (ev.payload.phase !== 'PFPh') return;
      eachOff(ctx, (c) => (c.dispersed ? null : { ...c, dispersed: true }), ev.payload.attacker);
    },
  });
  // Heavy Winds remove them; Gusts remove the Dispersed ones and flip the rest (A24.6, A24.62; C1.71).
  r.on<{ wind: { force: string }; reason: string }>({
    id: 'asl.oba.offboardSmoke.wind',
    event: 'asl.wind.set',
    handler(ctx, ev) {
      if (ev.payload.wind.force === 'heavy') eachOff(ctx, () => null);
      else if (ev.payload.reason === 'gusts') eachOff(ctx, (c) => (c.dispersed ? null : { ...c, dispersed: true }));
    },
  });
  r.on<{ phase: string }>({
    id: 'asl.oba.offboardSmoke.gustAfph',
    event: 'turn.phaseEnded',
    handler(ctx, ev) {
      if (ev.payload.phase === 'AFPh' && windOf(ctx).gusts) eachOff(ctx, (c) => (c.dispersed ? null : { ...c, dispersed: true }));
    },
  });
}
