import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { hexOfLoc, locId, locOf, type LocId } from '../common/location';
import { byId, defOf, isPersonnelDef, isVehicleDef, otherSide, statics } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { phaseOwner } from '../sk1/firePhases';
import { weatherOf } from '../sk1/weather';
import { T } from '../sk1/status';
import { terrainOf, type LosTrace } from '../sk1/terrain';
import { orchardsInSeason } from '../sk2/ssr';
import { isHidden } from '../sk2/status';
import { friendlyEdges } from '../sk3/recall';
import { inMotion, isWreck } from '../sk3/status';
import { isConcealed } from '../sk4/status';
import { DASHED } from './dash';
import { OBA_ACCESS_LOST_EVENT, batteryState, obaBattery, obaBatteries, obaDraw, obaStamp, obaStartOpen, setBatteryState, type ObaBatteryDef } from './oba';
import { actingIllegal, correctIllegal, mistakenFfe, obaStep, seesHexFrom } from './obaMission';

/*
 * ASLRB E7.6-E7.62 Aerial Observation: an Observation Plane (the battery's `plane`, one per side at most).
 *
 * - E7.6: the plane has an inherent radio (its Contact value `plane.contact`), replacing the battery's radio. It is
 *   attacked only by Heavy AA or in Aerial Combat, neither of which is in play: both deferred.
 * - E7.61: it never takes counter form and is just offboard until Recalled. It is an Offboard Observer (C1.63: Accuracy
 *   ≤ 1) whose OBA LOS checks are Aerial, made from any Friendly Board Edge hex of the owner's choice, changed at will
 *   (`asl.plane.sight` names it). Reading: an Aerial LOS is traced from `PLANE_LEVEL` levels above that hex (the map's LOS
 *   between heights then leaves only the one-hex Blind Hexes of E7.25 at the ranges a board allows). It rolls for Radio
 *   Contact and Maintenance as an onboard Observer would, with no radio malfunction (C1.22 NA).
 * - E7.61: before it may request Battery Access it must pass a Sighting TC (E7.3: Morale Level 8, the Sighting TC DRM) vs
 *   a Known enemy unit in the planned seven-hex Blast Area of a hypothetical HE Concentration at the hex it names (vs a
 *   HIP/concealed unit: the DRM as vs one, and an extra black chit to draw with its Access chit, C1.211). The easiest
 *   target there is the one judged (E7.3). Once passed, no further TC is needed until it must regain Battery Access.
 *   E.6 SMOKE: reading: the SMOKE Hindrance in or adjacent to the target hex on the plane's LOS.
 * - E7.31: an Original 12 Recalls the plane (at the end of the phase: its battery has no Observer for the rest of the
 *   scenario). E7.32, E7.62: a Final DR ≥ 12 is a Mistaken Attack: the opponent at once calls a FFE with the plane's OBA
 *   (no TC, Radio Contact or SR; no Mistaken Attack without Battery Access) vs the plane owner's non-hidden ground unit
 *   closest to the TC's target hex and in the plane's LOS (the opponent's choice among the equidistant ones), placed per
 *   C1.3 (Accuracy ≤ 1). That Fire Mission is the opponent's from then on (`obaMission.ts` `obaDirector`): its FFE:2 attacks
 *   in his next PFPh/DFPh, Corrected first toward that unit or the original AR when the FFE:1 was not Accurate; the plane's
 *   owner may not use the plane while it lasts, and its FFE:C comes off at the end of the next RPh.
 * - E7.61: "The owner may change the Observation Plane's hex at will": once a Sighting TC has named its first hex, the
 *   owner moves it (`asl.plane.edge`) whenever he holds the phase decision, in any phase; every later Aerial LOS Check (an
 *   AR's, a Correction's, C1.333-C1.335's) is made from the new hex. A target already sighted stays sighted ("need not
 *   continue making Sighting TC as long as..."): only a new Battery Access needs a new TC. Not offered to the computer
 *   opponent in `legal()` (it would gain nothing and could move it forever).
 * - E7.61, E7.62: while the opponent directs that Fire Mission he controls the plane, so he, not its owner, chooses (and may
 *   change, at the start of his PFPh/DFPh) which of the owner's Friendly Board Edge hexes it observes from
 *   (`asl.plane.edge`, kept on the Mistaken Attack's record): his Correction AR's LOS check (C1.3) is made from there. Until
 *   he chooses, it stays where the owner had it; once the Fire Mission ends, the owner's hex holds again. The owner may not
 *   move it while that lasts.
 */

export const PLANE_SIGHT_ACTION = 'asl.plane.sight';
export const PLANE_MISTAKE_DECISION = 'asl.plane.mistake';
export const PLANE_MISTAKE_ACTION = 'asl.plane.mistake';
export const PLANE_SIGHT_EVENT = 'asl.plane.sight';
export const PLANE_RECALL_EVENT = 'asl.plane.recall';
export const PLANE_MISTAKE_EVENT = 'asl.plane.mistake';
export const PLANE_EDGE_ACTION = 'asl.plane.edge';
export const PLANE_EDGE_EVENT = 'asl.plane.edge';
/** E7.3: an aircraft's Morale Level for a Sighting TC. */
export const SIGHTING_ML = 8;
/** The Aerial LOS's height above the chosen Friendly Board Edge hex (E7.61, E7.25). */
export const PLANE_LEVEL = 20;
/** E7.62: the opponent's one Fire Mission with the plane's OBA is under way. */
export const MISTAKEN_BUSY = 'The opponent directs this plane\'s OBA in its Mistaken Attack Fire Mission until its FFE comes off (ASLRB E7.62)';

export type PlaneSightAction = Action & { type: typeof PLANE_SIGHT_ACTION; battery: string; edge: HexId; hex: HexId };
export type PlaneEdgeAction = Action & { type: typeof PLANE_EDGE_ACTION; battery: string; edge: HexId };
export type PlaneMistakeAction = Action & { type: typeof PLANE_MISTAKE_ACTION; battery: string; unit: PieceId };

/** The plane's record on its battery: its edge hex, the target sighted, Recall. */
export interface PlaneState {
  hex?: HexId;
  sighted?: { hex: HexId; extra?: true; drawn?: true };
  recalled?: true;
  /** E7.31: Recalled at the end of this phase (`obaStamp`). */
  recallAt?: string;
}

export const planeOf = (env: QueryEnv, def: ObaBatteryDef): PlaneState => (batteryState(env, def.id).plane ?? {}) as PlaneState;
export const planeBatteries = (env: QueryEnv, side?: SideId): ObaBatteryDef[] => obaBatteries(env, side).filter((b) => !!b.plane);

/** E7.61: the onboard hexes along the side's Friendly Board Edges, from which the plane may observe. */
export function planeEdgeHexes(env: QueryEnv, def: ObaBatteryDef): HexId[] {
  const map = statics(env).map;
  const edges = def.plane?.edges ?? friendlyEdges(env, def.side);
  const out = new Set<HexId>();
  for (const e of edges) for (const o of map.offboard(e)) for (const h of map.offboardNeighbors(o.id).onboard) out.add(h);
  return [...out].sort();
}

/** The edge hex the plane observes from now: the Mistaken Attack controller's choice while he has one (E7.62), else the owner's. */
export const planeHex = (env: QueryEnv, def: ObaBatteryDef): HexId | undefined => batteryState(env, def.id).ffe?.mistaken?.edge ?? planeOf(env, def).hex;

/** The plane's viewing Location: `PLANE_LEVEL` levels above its edge hex (null before one is named). */
export const planeLoc = (env: QueryEnv, def: ObaBatteryDef): LocId | null => {
  const h = planeHex(env, def);
  return h ? locId(h, PLANE_LEVEL) : null;
};

/**
 * Why `side` may not now move the plane to `edge` (null: only whether he may move it at all), or null: its owner at will
 * (E7.61), or the opponent during a Mistaken Attack's Fire Mission (E7.62).
 */
export function planeEdgeIllegal(env: QueryEnv, side: SideId, id: string, edge: HexId | null): string | null {
  const def = obaBattery(env, id);
  if (!def?.plane) return 'Not an Observation Plane';
  const m = batteryState(env, id).ffe?.mistaken;
  if (m) {
    if (m.by !== side) return 'The opponent controls the plane, and chooses its hex, during its Mistaken Attack Fire Mission (ASLRB E7.62)';
    const why = actingIllegal(env, side, id);
    if (why) return why;
  } else {
    if (def.side !== side) return 'Not one of your Observation Planes';
    const p = planeOf(env, def);
    if (p.recalled || p.recallAt) return 'The Observation Plane has been Recalled (ASLRB E7.31)';
    if (!p.hex) return 'The plane\'s first hex is named with its Sighting TC (ASLRB E7.61)';
    const d = env.state.decisions[env.state.decisions.length - 1];
    if (!d || d.kind !== PHASE_DECISION || d.owner !== side) return 'Only while you hold the phase\'s decision';
  }
  if (edge === null) return null;
  if (!planeEdgeHexes(env, def).includes(edge)) return 'The plane observes from one of its owner\'s Friendly Board Edge hexes (ASLRB E7.61)';
  if (planeHex(env, def) === edge) return 'The plane already observes from this hex';
  return null;
}

/** E7.62: the hexes the Mistaken Attack's Correction may go to now (C1.4's three hexes, toward the unit or the original AR). */
export function mistakeCorrectionHexes(env: QueryEnv, def: ObaBatteryDef): HexId[] {
  const f = batteryState(env, def.id).ffe;
  const m = f?.mistaken;
  if (!f?.at.hex || !m?.correct || obaStep(env, def.id) !== 'options') return [];
  const map = statics(env).map;
  return [...map.hexes()].map((h) => h.id).filter((h) => map.distance(h, f.at.hex!) <= 3 && !correctIllegal(env, m.by, def.id, h)).sort();
}

/**
 * The hexes of the enemy ground units Known to the plane's owner (neither hidden nor concealed, C1.6), which it may want in
 * view when he moves it (E7.61): the board's guide, not a rule.
 */
export function planeKnownEnemyHexes(env: QueryEnv, def: ObaBatteryDef): HexId[] {
  const out = new Set<HexId>();
  for (const u of Object.values(env.state.pieces)) {
    if (u.side === def.side || u.loc.kind !== 'hex' || isHidden(u) || isConcealed(u)) continue;
    const d = defOf(env, u);
    if (!isPersonnelDef(d) && !(isVehicleDef(d) && !isWreck(u))) continue;
    out.add(u.loc.hex);
  }
  return [...out].sort();
}

/** Whether the plane observing from `edge` would see a non-Aerial Location of `hex` (E7.61's Aerial LOS Check). */
export const planeSeesFrom = (env: QueryEnv, edge: HexId, hex: HexId): boolean => seesHexFrom(env, locId(edge, PLANE_LEVEL), hex);

/**
 * The edge hex from which the plane would see the most hexes its Mistaken Attack's Correction may go to (E7.62), when that
 * is more than it sees now; null otherwise (the controller's move offered to the computer opponent).
 */
export function betterMistakeEdge(env: QueryEnv, def: ObaBatteryDef): HexId | null {
  const goals = mistakeCorrectionHexes(env, def);
  if (!goals.length) return null;
  const seen = (edge: HexId) => goals.filter((h) => planeSeesFrom(env, edge, h)).length;
  const now = planeHex(env, def);
  let best: { edge: HexId; n: number } = { edge: now ?? '', n: now ? seen(now) : -1 };
  for (const e of planeEdgeHexes(env, def)) {
    if (e === now) continue;
    const n = seen(e);
    if (n > best.n) best = { edge: e, n };
  }
  return best.edge && best.edge !== now ? best.edge : null;
}

const trace = (env: QueryEnv, from: LocId, to: LocId): LosTrace => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] });

/** The seven hexes of a hypothetical HE Concentration at `hex` (E7.61). */
function blastSeven(env: QueryEnv, hex: HexId): HexId[] {
  const map = statics(env).map;
  return [hex, ...map.neighbors(hex)].filter((h) => !!map.hex(h)).sort();
}

/**
 * E7.3: the Sighting TC DRM vs one unit seen from `from`, and whether it counts as HIP/concealed. Rows with nothing in play
 * to meet them are not read: Rail Car, boat in water, Dust and Heat Haze (Chapter F), a Convoy or Column (E11), and an
 * attack by a friendly plane this Player Turn (only Observation Planes fly). A unit whose movement stayed wholly inside a
 * building, trench or pillbox (E7.3 *) still counts as moved.
 */
export function sightingDrm(env: QueryEnv, def: ObaBatteryDef, from: LocId, u: Piece): { drm: number; hidden: boolean; labels: string[] } {
  const loc = locOf(env.state, u)!;
  const labels: string[] = [];
  let drm = 0;
  const add = (n: number, label: string) => {
    drm += n;
    labels.push(`${n > 0 ? '+' : ''}${n} ${label}`);
  };
  const t = trace(env, from, loc);
  const near = new Set(blastSeven(env, hexOfLoc(loc)));
  const smoke = t.parts.filter((p) => p.terrain === undefined && near.has(p.hex)).reduce((n, p) => n + p.drm, 0);
  if (smoke) add(smoke, 'SMOKE (E.6)');
  const id = terrainOf(env, loc).id;
  if (/light/i.test(id) && /woods/.test(id)) add(2, 'Light Woods');
  else if (/building|woods|rubble/.test(id) || (/orchard/.test(id) && orchardsInSeason(env))) add(3, 'building/woods/rubble/orchard');
  else if (/brush|grain|marsh|crag|graveyard|debris/.test(id)) add(1, 'brush/grain/marsh/crag/graveyard/debris');
  const map = statics(env).map;
  const friend = Object.values(env.state.pieces).some((p) => {
    if (p.side !== def.side || p.loc.kind !== 'hex' || isHidden(p)) return false;
    const d = defOf(env, p);
    if (!isVehicleDef(d) && !(isPersonnelDef(d) && d.kind !== 'leader')) return false;
    const pl = locOf(env.state, p)!;
    return map.distance(hexOfLoc(pl), hexOfLoc(loc)) <= 4 && trace(env, from, pl).clear;
  });
  if (friend) add(1, 'friendly vehicle/MMC within four hexes');
  if (weatherOf(env).sky === 'mist') add(1, 'Mist');
  const vehicular = isVehicleDef(defOf(env, u));
  if (vehicular) add(-1, 'vehicular target');
  // Entered a new hex, used VBM or been in Motion this Player Turn; a Dash does not count (E7.3 *).
  if ((u.tags[T.moved] === true && u.tags[DASHED] !== true) || (vehicular && inMotion(u))) add(-1, 'moved this Player Turn');
  const hidden = isHidden(u) || isConcealed(u);
  if (!hidden) add(-2, 'not concealed/HIP');
  return { drm, hidden, labels };
}

/** E7.61, E7.3: the easiest target for a Sighting TC in the seven hexes about `hex` (null: no enemy unit there in LOS). */
export function sightingTarget(env: QueryEnv, def: ObaBatteryDef, edge: HexId, hex: HexId): { unit: PieceId; drm: number; hidden: boolean; labels: string[] } | null {
  const from = locId(edge, PLANE_LEVEL);
  const area = new Set(blastSeven(env, hex));
  const enemy = otherSide(env.state, def.side);
  let best: { unit: PieceId; drm: number; hidden: boolean; labels: string[] } | null = null;
  for (const u of Object.values(env.state.pieces).sort(byId)) {
    if (u.side !== enemy || u.loc.kind !== 'hex') continue;
    const d = defOf(env, u);
    if (!isVehicleDef(d) && !isPersonnelDef(d)) continue;
    const loc = locOf(env.state, u)!;
    if (!area.has(hexOfLoc(loc)) || !trace(env, from, loc).clear) continue;
    const s = sightingDrm(env, def, from, u);
    // The easiest: the lowest DRM; a Known target before a HIP/concealed one at the same DRM (no extra chit).
    if (!best || s.drm < best.drm || (s.drm === best.drm && best.hidden && !s.hidden)) best = { unit: u.id, ...s };
  }
  return best;
}

/** Why the plane may not make a Sighting TC from `edge` at `hex` now, or null. */
export function planeSightIllegal(env: QueryEnv, side: SideId, id: string, edge: HexId | null, hex: HexId | null): string | null {
  const def = obaBattery(env, id);
  if (!def || def.side !== side || !def.plane) return 'Not one of your Observation Planes';
  const p = planeOf(env, def);
  if (p.recalled || p.recallAt) return 'The Observation Plane has been Recalled (ASLRB E7.31)';
  if (batteryState(env, id).ffe?.mistaken) return MISTAKEN_BUSY;
  if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return 'OBA is directed at the start of a PFPh or DFPh (ASLRB C1.2)';
  if (phaseOwner(env) !== side) return 'Not your fire phase (ASLRB C1.2)';
  if (!obaStartOpen(env, side)) return 'Only at the start of the phase, before any attack (ASLRB C1.2)';
  const st = batteryState(env, id);
  if (st.lost) return 'The battery has lost its Battery Access for the scenario (ASLRB C1.21)';
  if (st.tried === obaStamp(env)) return 'This battery has already had its Contact attempt this phase (ASLRB C1.2)';
  if (p.sighted && !p.sighted.drawn) return 'The plane has sighted its target: no further Sighting TC is needed until it must regain Battery Access (ASLRB E7.61)';
  if (st.access && st.contact) return 'The plane holds Battery Access: no Sighting TC is needed (ASLRB E7.61)';
  if (edge !== null && !planeEdgeHexes(env, def).includes(edge)) return 'The plane observes from a Friendly Board Edge hex (ASLRB E7.61)';
  if (edge !== null && hex !== null && !sightingTarget(env, def, edge, hex)) return 'No enemy unit in the plane\'s LOS in that planned Blast Area (ASLRB E7.61)';
  return null;
}

/** E7.61: a Contact attempt by the plane (an Access draw to follow) needs a target sighted; null when it may go on. */
export function planeContactIllegal(env: QueryEnv, def: ObaBatteryDef): string | null {
  const p = planeOf(env, def);
  if (p.recalled || p.recallAt) return 'The Observation Plane has been Recalled (ASLRB E7.31)';
  if (!p.hex) return 'The Observation Plane must first pass a Sighting TC from a Friendly Board Edge hex (ASLRB E7.61)';
  const st = batteryState(env, def.id);
  const needsDraw = !st.access || (!st.sr && (!st.ffe || st.ffe.stage === 'C'));
  if (needsDraw && (!p.sighted || p.sighted.drawn)) return 'The Observation Plane must pass a Sighting TC before it requests Battery Access (ASLRB E7.61)';
  return null;
}

const setPlane = (ctx: Ctx, id: string, plane: PlaneState) => setBatteryState(ctx, id, { ...batteryState(ctx, id), plane });

/** E7.62: the plane owner's non-hidden ground units closest to `hex` in the plane's LOS. */
export function mistakeTargets(env: QueryEnv, def: ObaBatteryDef, hex: HexId): PieceId[] {
  const from = planeLoc(env, def);
  if (!from) return [];
  const map = statics(env).map;
  let best = Infinity;
  let out: PieceId[] = [];
  for (const u of Object.values(env.state.pieces).sort(byId)) {
    if (u.side !== def.side || u.loc.kind !== 'hex' || isHidden(u)) continue;
    const d = defOf(env, u);
    if (!isVehicleDef(d) && !isPersonnelDef(d)) continue;
    const loc = locOf(env.state, u)!;
    if (!trace(env, from, loc).clear) continue;
    const dist = map.distance(hexOfLoc(loc), hex);
    if (dist < best) {
      best = dist;
      out = [u.id];
    } else if (dist === best) out.push(u.id);
  }
  return out;
}

/** E7.62: the opponent's FFE with the plane's OBA vs `unit`: an Access draw, then C1.3's placement, then the attack. */
function mistakenAttack(ctx: Ctx, def: ObaBatteryDef, unit: PieceId) {
  const hex = hexOfLoc(locOf(ctx.state, ctx.state.pieces[unit]!)!);
  const by = otherSide(ctx.state, def.side);
  ctx.emit(PLANE_MISTAKE_EVENT, { battery: def.id, side: def.side, by, unit, hex });
  if (obaDraw(ctx, def.id, { why: 'contact' }) !== 'black') return;
  mistakenFfe(ctx, def, hex, by, unit);
}

function resolveSight(ctx: Ctx, a: PlaneSightAction) {
  const def = obaBattery(ctx, a.battery)!;
  const target = sightingTarget(ctx, def, a.edge, a.hex)!;
  const roll = ctx.roll(`Sighting TC DR (${def.id})`, 2);
  const original = roll.total;
  const final = original + target.drm;
  const passed = final <= SIGHTING_ML;
  const recall = original === 12;
  const mistake = final >= 12;
  const plane: PlaneState = { ...planeOf(ctx, def), hex: a.edge };
  if (passed) plane.sighted = { hex: a.hex, ...(target.hidden ? { extra: true as const } : {}) };
  else delete plane.sighted;
  if (recall) plane.recallAt = obaStamp(ctx);
  ctx.emit(PLANE_SIGHT_EVENT, { battery: def.id, side: def.side, edge: a.edge, hex: a.hex, dice: roll.dice, drm: target.drm, labels: target.labels, need: SIGHTING_ML, final, passed, ...(target.hidden ? { hidden: true } : {}), ...(recall ? { recall: true } : {}), ...(mistake ? { mistake: true } : {}) });
  setPlane(ctx, def.id, plane);
  if (!mistake) return;
  // E7.62: the original target of the Sighting TC: its hex.
  const options = mistakeTargets(ctx, def, a.hex);
  if (options.length === 1) mistakenAttack(ctx, def, options[0]!);
  else if (options.length > 1) ctx.pushDecision({ kind: PLANE_MISTAKE_DECISION, owner: otherSide(ctx.state, def.side), deadlineClass: 'interrupt', data: { battery: def.id, hex: a.hex, options } });
}

export function installObservationPlane(r: RuleBuilder) {
  for (const type of [PLANE_SIGHT_EVENT, PLANE_RECALL_EVENT, PLANE_MISTAKE_EVENT, PLANE_EDGE_EVENT]) r.event({ type, apply() {} });
  // E7.61, E7.62: the Mistaken Attack's controller moves the plane along its owner's Friendly Board Edge.
  r.action<PlaneEdgeAction>({
    type: PLANE_EDGE_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal(env, decision) {
      const out: Omit<PlaneEdgeAction, 'side' | 'decisionId'>[] = [];
      for (const def of planeBatteries(env)) {
        // The owner's moves (E7.61) are the player's own: not listed.
        if (!batteryState(env, def.id).ffe?.mistaken || planeEdgeIllegal(env, decision.owner, def.id, null)) continue;
        const edge = betterMistakeEdge(env, def);
        if (edge) out.push({ type: PLANE_EDGE_ACTION, battery: def.id, edge });
      }
      return out as PlaneEdgeAction[];
    },
    validate: (env, a) => planeEdgeIllegal(env, a.side, a.battery, a.edge),
    resolve(ctx, a) {
      const def = obaBattery(ctx, a.battery)!;
      const st = batteryState(ctx, def.id);
      const ffe = st.ffe;
      ctx.emit(PLANE_EDGE_EVENT, { battery: def.id, side: def.side, by: a.side, edge: a.edge, was: planeHex(ctx, def) ?? null });
      // E7.62: the Mistaken Attack's controller's hex lasts with its Fire Mission; E7.61: the owner's, with its sighted target.
      if (ffe?.mistaken) setBatteryState(ctx, def.id, { ...st, ffe: { ...ffe, mistaken: { ...ffe.mistaken, edge: a.edge } } });
      else setPlane(ctx, def.id, { ...planeOf(ctx, def), hex: a.edge });
    },
  });
  r.action<PlaneSightAction>({
    type: PLANE_SIGHT_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal(env, decision) {
      const out: Omit<PlaneSightAction, 'side' | 'decisionId'>[] = [];
      for (const def of planeBatteries(env, decision.owner)) {
        if (planeSightIllegal(env, decision.owner, def.id, null, null)) continue;
        const edge = planeOf(env, def).hex ?? planeEdgeHexes(env, def)[0];
        if (!edge) continue;
        const enemy = otherSide(env.state, def.side);
        const hexes = new Set(Object.values(env.state.pieces).filter((p) => p.side === enemy && p.loc.kind === 'hex').map((p) => hexOfLoc(locOf(env.state, p)!)));
        for (const hex of [...hexes].sort()) if (sightingTarget(env, def, edge, hex)) out.push({ type: PLANE_SIGHT_ACTION, battery: def.id, edge, hex });
      }
      return out as PlaneSightAction[];
    },
    validate: (env, a) => planeSightIllegal(env, a.side, a.battery, a.edge, a.hex),
    resolve: (ctx, a) => resolveSight(ctx, a),
  });
  r.action<PlaneMistakeAction>({
    type: PLANE_MISTAKE_ACTION,
    decisionKinds: [PLANE_MISTAKE_DECISION],
    legal: (_env, d) => ((d.data?.['options'] as PieceId[] | undefined) ?? []).map((unit) => ({ type: PLANE_MISTAKE_ACTION, battery: String(d.data?.['battery']), unit }) as PlaneMistakeAction),
    validate: (env, a) => {
      const d = env.state.decisions[env.state.decisions.length - 1];
      return d && ((d.data?.['options'] as PieceId[] | undefined) ?? []).includes(a.unit) ? null : 'The Mistaken Attack falls on one of the closest units in the plane\'s LOS (ASLRB E7.62)';
    },
    resolve(ctx, a) {
      ctx.popDecision();
      mistakenAttack(ctx, obaBattery(ctx, a.battery)!, a.unit);
    },
  });
  r.autoResolver({
    id: 'asl.plane.mistake-timeout',
    decisionKind: PLANE_MISTAKE_DECISION,
    resolve: (_env, d, reason) => {
      if (reason !== 'timeout') return null;
      const unit = ((d.data?.['options'] as PieceId[] | undefined) ?? [])[0];
      return unit ? { type: PLANE_MISTAKE_ACTION, battery: String(d.data?.['battery']), unit } : null;
    },
  });
  // E7.61: the target sighted serves until Battery Access must be regained.
  r.on<{ battery: string }>({
    id: 'asl.plane.accessLost',
    event: OBA_ACCESS_LOST_EVENT,
    handler(ctx, ev) {
      const def = obaBattery(ctx, ev.payload.battery);
      if (!def?.plane || !planeOf(ctx, def).sighted) return;
      const p = { ...planeOf(ctx, def) };
      delete p.sighted;
      setPlane(ctx, def.id, p);
    },
  });
  // E7.31: Recalled at the end of the phase of the TC.
  r.on<{ phase: string }>({
    id: 'asl.plane.recall',
    event: 'turn.phaseEnded',
    handler(ctx) {
      for (const def of planeBatteries(ctx)) {
        const p = planeOf(ctx, def);
        if (!p.recallAt || p.recalled) continue;
        const next: PlaneState = { ...p, recalled: true };
        delete next.recallAt;
        delete next.sighted;
        setPlane(ctx, def.id, next);
        ctx.emit(PLANE_RECALL_EVENT, { battery: def.id, side: def.side });
      }
    },
  });
}
