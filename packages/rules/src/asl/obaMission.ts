import type { Action, Ctx, Decision, HexId, Piece, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { locId, locOf, locationsOf, type LocId } from '../common/location';
import { byId, defOf, hexOf, isVehicleDef, otherSide, statics } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { declFirers } from '../sk1/fire';
import { phaseOwner } from '../sk1/firePhases';
import type { LosTrace } from '../sk1/terrain';
import { mmc, smc } from '../sk1/status';
import { heightOf } from '../sk2/elevation';
import { isHidden } from '../sk2/status';
import { orchardsInSeason } from '../sk2/ssr';
import { isWreck } from '../sk3/status';
import { isConcealed } from '../sk4/status';
import { concealmentTerrainAt } from './fortifications';
import { resolveFfe } from './obaFfe';
import { rubbledHeights } from './rubble';
import { alongGrain } from './sniperTarget';
import { hexsideForDr, windOf } from './wind';
import { accuracyOf, batteryState, currentObserver, opTankAccuracyDrm, obaBatteries, obaBattery, obaDraw, obaNationality, obaStamp, obaStartOpen, type BatteryState, type ObaBatteryDef, OBA_STATE_EVENT } from './oba';
import { PRE_REG_ACCURACY, barrageHexes, preRegCount, preRegDirectIllegal, preRegUsable, revealPreReg } from './obaPreReg';
import { barrageFp, harassFp } from './obaTables';
import { endIrMission } from './ir';
import { isNight } from './night';
import { planeHex, planeLoc } from './plane';

/*
 * Offboard Artillery: the request sequence (ASLRB C1.3-C1.4; C1.21's extra draw; C1.5's first sentences; A25.2).
 *
 * C1.3: "Having established (or maintained) Radio Contact during that phase, and if he has Battery Access, the player may
 * continue his radio action in that phase by placing an AR counter on any hex containing a Location that is in his
 * Observer's LOS ... LOS is then checked from the Observer to the AR's hex; if no such LOS exists to any non-Aerial Location
 * therein, that AR is removed, that Observer's OBA actions are considered finished for the current phase, and at the
 * opponent's option that current Fire Mission is Cancelled." As A6.11 forbids potential LOS checks before the declaration,
 * the AR may be set on any hex of the map and the LOS is checked once it is down. With nothing onboard there is no Fire
 * Mission to Cancel; with a SR or FFE onboard the opponent is asked (Cancelled: its counters off and Access lost, as the
 * Q&A to C1.21 d says Access must then be regained).
 *
 * The extra draw (C1.21): "whenever placing an AR counter onboard in order to place (1.3) or Correct (1.4) a SR/FFE, and
 * whenever Converting any SR/FFE:C to a FFE:1 ..., Battery Access must be attempted a second (i.e., an extra) time if ≥ one
 * non-hidden enemy ground unit is in/adjacent-to the AR (or, when Converting, to the SR/FFE:C) counter's hex but none of
 * those units are Known to the Observer". Units are MMC, SMC and vehicles that are not wrecks (Q&A to C1.21 & D10.1); a
 * Dummy is none. Known to the Observer: unconcealed, or concealed in non-Concealment Terrain in his LOS (C1.6). It comes
 * after the LOS check and before the Accuracy dr ("If at this point the AR is not removed (as per either the preceding
 * sentence or a 1.21 extra red chit draw)").
 *
 * Accuracy (C1.3, C1.62, C1.63, A25.2): a Final dr ≤ 2 for British, German and U.S. OBA, ≤ 1 for all others and for an
 * Offboard Observer; Russian OBA is never Accurate. The Hindrances of the Observer's LOS to the AR's hex, and SMOKE in his
 * own hex, are drm "if they Hinder his LOS to all non-Aerial Locations of the AR's hex that are in his LOS" (the least of
 * them); a SR Corrected 7-12 (13-18) hexes and predesignated for Conversion has +1 (+2). An Accuracy dr that cannot succeed
 * is not made (C1.4 EX: "There is no Accuracy dr because the +2 drm of the Dispersed smoke makes Accuracy impossible"), nor
 * one for a counter that must be Corrected (C1.4 EXC).
 *
 * Error (C1.31, C1.4): one DR; its coloured dr names the AR counter's hexside (1 its top, clockwise: `hexsideForDr`, as
 * the Sniper's Random Location DR), its white dr the hexes along that Hex Grain. A Correction's error is "limited to a
 * maximum of one hex for each multiple of three hexes (FRU) from the SR/FFE counter to the AR counter", unless the counter
 * must be Corrected. A round may leave the map: it is kept where it fell, on "an extra board butted against the playing
 * area" (C1.321), by its cube coordinates.
 *
 * Blast Height and Area (C1.32): the SR's (and FFE's) visible effect "rises from the Base Level of its hex through the next
 * two higher levels" (none offboard); a LOS to any height of that column counts (Q&A to C1.32 & C1.62: up to level 2, and a
 * wall still blocks), SMOKE never blocking it. A HE Concentration's Blast Area is its hex and the six adjacent, offboard
 * hexes excepted.
 *
 * The C1.33 options: "At the start of each friendly PFPh/DFPh in which an Observer has gained/maintained Radio Contact and
 * Battery Access, and has that battery's SR or FFE:1/2 onboard from his previous PFPh/DFPh ..., he must then attempt to
 * perform one of the following" (C1.331-C1.337); a FFE:C (C1.34) is drawn for, its mission Cancelled regardless, and with
 * Access and a LOS to its Blast Height before the draw one of C1.341-C1.343 follows, without it C1.343. Placing a SR, or
 * Correcting one without predesignated Conversion, ends that Observer's and battery's OBA actions for the phase (C1.322).
 * Each battery's step this phase is in its record (`step`); a mandatory one holds the side's attacks and the phase's end.
 *
 * FFE resolution (C1.5: FFE:1 → FFE:2 → FFE:C, the attacks) is not here: `obaFfeDue` is where it is called.
 *
 * Fire Missions (C1.7): "Whenever a FFE:1 appears onboard, or when an SR is predesignated for conversion to a FFE ..., the
 * type of Fire Mission to be used (including whether Smoke or WP) must be announced immediately by its owner (before making
 * any required Accuracy dr for it)", and "A Fire Mission cannot be of more than one type" (`ObaFfe.type`, kept through its
 * Corrections and flips; Q&A to C1.71: no Smoke/WP switch either). Built: HE Concentration, SMOKE and WP (C1.71), Harassing
 * Fire (C1.72: "Whenever a FFE:1 that could be declared a HE Concentration appears onboard"; its 19-hex Blast Area; NA for
 * U.S. 60mm mortars and 250mm+ on the Firepower Chart). Smoke: the battery's `smoke`, else German and Russian modules have
 * it (Q&A to C1.7 c); WP: the battery's `wp`. "OBA SMOKE may not be placed ... during rain/heavy-wind".
 *
 * Pre-Registered Fire (C1.73-C1.733, `obaPreReg.ts`): with the AR in a Pre-Registered hex the Observer sees, Accuracy is an
 * Original dr ≤ 4 (A25.212 EXC, C1.63 EXC), with no Hindrance drm (C1.62 EXC), and an error's Extent dr is halved (FRU);
 * the first AR of a Fire Mission there may bring a FFE:1 at once (C1.731), the extra chit still drawn (Q&A to C1.21 &
 * C1.731).
 */

export const OBA_AR_ACTION = 'asl.oba.ar';
export const OBA_CORRECT_ACTION = 'asl.oba.correct';
export const OBA_LEAVE_ACTION = 'asl.oba.leave';
export const OBA_CONVERT_ACTION = 'asl.oba.convert';
export const OBA_CANCEL_ACTION = 'asl.oba.cancel';
export const OBA_FFEC_SR_ACTION = 'asl.oba.ffeCSr';
export const OBA_FFEC_REMOVE_ACTION = 'asl.oba.ffeCRemove';
export const OBA_CANCEL_CHOICE_DECISION = 'asl.oba.cancelChoice';
export const OBA_CANCEL_MISSION_ACTION = 'asl.oba.cancelMission';

export const OBA_AR_EVENT = 'asl.oba.ar';
export const OBA_NO_LOS_EVENT = 'asl.oba.noLos';
export const OBA_ACCURACY_EVENT = 'asl.oba.accuracy';
export const OBA_ERROR_EVENT = 'asl.oba.error';
export const OBA_SR_EVENT = 'asl.oba.sr';
export const OBA_FFE_EVENT = 'asl.oba.ffe';
export const OBA_REMOVED_EVENT = 'asl.oba.removed';
export const OBA_CANCELLED_EVENT = 'asl.oba.cancelled';
export const OBA_LEFT_EVENT = 'asl.oba.left';

/** C1.4: a SR is Corrected up to 18 hexes, a FFE up to 3. */
export const SR_REACH = 18;
export const FFE_REACH = 3;
/** C1.32: the Blast Height rises through the next two levels above the Base Level (WP: four, C1.32). */
export const BLAST_HEIGHT = 2;
export const WP_BLAST_HEIGHT = 4;

type Cube = { q: number; r: number; s: number };
/** Where an AR, SR or FFE is: a hex's cube, and the hex when it is on the map (C1.321: off it, on an extra board). */
export interface ObaPos extends Cube {
  hex?: HexId;
}
export type FfeStage = 1 | 2 | 'C';
/**
 * C1.7's Fire Mission types: HE Concentration, Harassing Fire (C1.72), SMOKE and WP Concentration (C1.71), Barrage and
 * SMOKE Barrage (E12.1, E12.51: Smoke or WP, C1.7 "including whether Smoke or WP"). A Creeping Barrage (E12.7) is a Barrage
 * of its own battery (`asl/barrage.ts`).
 */
export type ObaMissionType = 'he' | 'harass' | 'smoke' | 'wp' | 'barrage' | 'smokeBarrage' | 'wpBarrage';
export const MISSION_TYPES: readonly ObaMissionType[] = ['he', 'harass', 'smoke', 'wp', 'barrage', 'smokeBarrage', 'wpBarrage'];
/** E12.1, E12.51: a Barrage Fire Mission (HE, SMOKE or WP). */
export const isBarrageType = (t: ObaMissionType | undefined): boolean => t === 'barrage' || t === 'smokeBarrage' || t === 'wpBarrage';
/** C1.71, E12.51: a Fire Mission that places SMOKE (Smoke or WP). */
export const isSmokeType = (t: ObaMissionType | undefined): boolean => t === 'smoke' || t === 'wp' || t === 'smokeBarrage' || t === 'wpBarrage';
/** C1.71: a WP Fire Mission (a WP Concentration or a WP SMOKE Barrage). */
export const isWpType = (t: ObaMissionType | undefined): boolean => t === 'wp' || t === 'wpBarrage';
export const isMissionType = (x: unknown): x is ObaMissionType => typeof x === 'string' && (MISSION_TYPES as readonly string[]).includes(x);
export interface ObaFfe {
  at: ObaPos;
  stage: FfeStage;
  type: ObaMissionType;
  /** C1.334: the hexes in/adjacent to it that held a Known (to the Observer) enemy unit during this Fire Mission. */
  known?: HexId[];
  /** C1.5: the phase (`obaStamp`) it was last resolved in: once a phase. */
  resolvedAt?: string;
  /** C1.54: the Observer within its Blast Area by his Accurate placement/Correction of it, whose Morale it leaves alone. */
  exempt?: string;
  /** C1.9: a Rocket OBA FFE: a HE Concentration with Harassing Fire's Blast Area, resolved with full FP. */
  rocket?: true;
  /** E12.11, E12.31: a Barrage's alignment, kept wherever it lands: the two cube directions of its Pre-Registered hex's Barrage hexes. */
  grain?: BarrageGrain;
  /** E12.7: a Creeping Barrage (no Observer; its +2 Hindrance, E12.75). */
  creeping?: true;
  /**
   * E7.62: a Mistaken Attack's FFE, directed by the plane owner's opponent (`by`) against `unit` (its hex `ar`, the original
   * AR). `correct`: the initial FFE was not Accurate, so it must be Corrected toward that unit or `ar` in his next PFPh/DFPh.
   */
  mistaken?: ObaMistaken;
}
export interface ObaMistaken {
  by: SideId;
  /** Absent for a viewer the unit is hidden from. */
  unit?: string;
  ar: HexId;
  correct?: true;
  /** E7.61, E7.62: the plane owner's Friendly Board Edge hex the side directing it has chosen to observe from (else the owner's). */
  edge?: HexId;
}
/**
 * E12.2: the alignment of a Barrage: the directions (0-5, `DIRS`) from its Pre-Registered hex to the two Barrage hexes
 * recorded beside it, not adjacent to each other: opposite (a Hex Grain) or 120° apart (an Alternate Hex Grain).
 */
export type BarrageGrain = [number, number];
/** The shape of a Blast Area: a Fire Mission's, or Rocket OBA's (C1.9: "the same Blast Area as Harassing Fire"). */
export type BlastShape = ObaMissionType | 'rocket';
/** A FFE's Blast Area shape. */
export const ffeShape = (f: Pick<ObaFfe, 'type' | 'rocket'>): BlastShape => (f.rocket ? 'rocket' : f.type);
/** C1.9: a Rocket OBA battery. */
export const isRocket = (def: ObaBatteryDef): boolean => def.rocket === true;
/** What the battery's Observer may still do this phase. */
export type ObaStepKind = 'ar' | 'options' | 'ffeC' | 'srAfterFfeC' | 'done';
export const MANDATORY_STEPS: readonly ObaStepKind[] = ['options', 'ffeC', 'srAfterFfeC'];

// ---------------------------------------------------------------- positions

export const cubeDist = (a: Cube, b: Cube) => Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.s - b.s));
type AtCubeMap = { atCube?: (c: Cube) => { id: HexId } | undefined; isHidden?: (id: HexId) => boolean };
/** The map hex at a cube, or undefined off the map (a hidden hex is no part of the playing area). */
function hexAt(env: QueryEnv, c: Cube): HexId | undefined {
  const map = statics(env).map as unknown as AtCubeMap;
  const h = map.atCube?.(c);
  return h && !map.isHidden?.(h.id) ? h.id : undefined;
}
export function posOf(env: QueryEnv, hex: HexId): ObaPos {
  const c = statics(env).map.hex(hex)!.cube;
  return { q: c.q, r: c.r, s: c.s, hex };
}
export function posAt(env: QueryEnv, c: Cube): ObaPos {
  const hex = hexAt(env, c);
  return { q: c.q, r: c.r, s: c.s, ...(hex ? { hex } : {}) };
}
/** Hexes from a counter to a hex (an offboard counter included). */
export const posDistance = (env: QueryEnv, a: ObaPos, hex: HexId): number => cubeDist(a, statics(env).map.hex(hex)!.cube);

export const DIRS: Cube[] = [{ q: 1, r: -1, s: 0 }, { q: 1, r: 0, s: -1 }, { q: 0, r: 1, s: -1 }, { q: -1, r: 1, s: 0 }, { q: -1, r: 0, s: 1 }, { q: 0, r: -1, s: 1 }];
export const cubeAdd = (a: Cube, b: Cube, k = 1): Cube => add(a, b, k);
const add = (a: Cube, b: Cube, k = 1): Cube => ({ q: a.q + k * b.q, r: a.r + k * b.r, s: a.s + k * b.s });
/** The direction (0-5) from one cube to an adjacent one, or null. */
export const dirBetween = (from: Cube, to: Cube): number | null => {
  const i = DIRS.findIndex((d) => from.q + d.q === to.q && from.r + d.r === to.r && from.s + d.s === to.s);
  return i < 0 ? null : i;
};
/** E12.2: whether two directions name a Barrage alignment (not the same hex, not adjacent hexes). */
export const isBarrageGrain = (g: readonly number[]): boolean => g.length === 2 && g[0] !== g[1] && Math.abs(g[0]! - g[1]!) % 6 !== 1 && Math.abs(g[0]! - g[1]!) % 6 !== 5;
/** E12.2: parallel alignments: the same two directions (in either order). */
export const sameGrain = (a: BarrageGrain, b: BarrageGrain): boolean => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
/**
 * E12.11: a Barrage's nine hexes, from one Barrage counter's hex to the other's. On a Hex Grain, the FFE's hex and four each way;
 * on an Alternate Hex Grain they zigzag as E12.2 EX's J3 J4 I5 I6 H6 H7 G8 G9 F9: with `a` the direction of one recorded hex and
 * `b` the opposite of the other's, c-2a-2b, c-a-2b, c-a-b, c-b, c, c+a, c+a+b, c+2a+b, c+2a+2b.
 */
export function barrageCubes(at: Cube, grain: BarrageGrain): Cube[] {
  const [u, w] = grain;
  const c = { q: at.q, r: at.r, s: at.s };
  if ((u + 3) % 6 === w % 6) return [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => add(c, DIRS[u]!, k));
  const a = DIRS[u]!;
  const b = DIRS[(w + 3) % 6]!;
  const at2 = (i: number, j: number) => add(add(c, a, i), b, j);
  return [at2(-2, -2), at2(-1, -2), at2(-1, -1), at2(0, -1), at2(0, 0), at2(1, 0), at2(1, 1), at2(2, 1), at2(2, 2)];
}
/** The cubes of a Blast Area, the FFE's first, then ring by ring (C1.32: its hex and the adjacent; C1.72: within two hexes; E12.11: a Barrage's line). */
export function blastCubes(at: Cube, type: BlastShape = 'he', grain?: BarrageGrain): Cube[] {
  if (grain && type !== 'rocket' && isBarrageType(type)) {
    const line = barrageCubes(at, grain);
    // The FFE's hex first, then outwards.
    return [line[4]!, line[3]!, line[5]!, line[2]!, line[6]!, line[1]!, line[7]!, line[0]!, line[8]!];
  }
  const out: Cube[] = [{ q: at.q, r: at.r, s: at.s }, ...DIRS.map((d) => add(at, d))];
  if (type === 'harass' || type === 'rocket') DIRS.forEach((d, i) => out.push(add(at, d, 2), add(add(at, d), DIRS[(i + 1) % 6]!)));
  return out;
}
/**
 * C1.32: a HE/SMOKE Concentration's Blast Area: the FFE's hex and the six adjacent; C1.72: Harassing Fire's, "all onboard
 * hexes within two hexes of the FFE counter". The offboard hexes are no part of it.
 */
export function blastArea(env: QueryEnv, at: ObaPos, type: BlastShape = 'he', grain?: BarrageGrain): HexId[] {
  return blastCubes(at, type, grain).flatMap((c) => hexAt(env, c) ?? []);
}
/** The offboard cubes of a Blast Area (C1.321: a SMOKE FFE's may drift onboard, C1.71). */
export const offboardBlast = (env: QueryEnv, at: ObaPos, type: BlastShape = 'he', grain?: BarrageGrain): Cube[] => blastCubes(at, type, grain).filter((c) => !hexAt(env, c));
/** A FFE's Blast Area. */
export const ffeArea = (env: QueryEnv, f: ObaFfe): HexId[] => blastArea(env, f.at, ffeShape(f), f.grain);
/** E12.11: the hexes of a Barrage's two Barrage counters (its line's ends; off the map ones left out), or none. */
export const barrageEnds = (env: QueryEnv, f: Pick<ObaFfe, 'at' | 'grain'>): ObaPos[] => {
  if (!f.grain) return [];
  const line = barrageCubes(f.at, f.grain);
  return [posAt(env, line[0]!), posAt(env, line[8]!)];
};
/** C1.32: the levels a FFE's Blast Height rises through (WP four), a SR's two. */
export const blastLevels = (type?: ObaMissionType): number => (isWpType(type) ? WP_BLAST_HEIGHT : BLAST_HEIGHT);

// ---------------------------------------------------------------- the Observer's LOS

/** Where the battery's LOS checks are taken from: its Observer's Location, or the Offboard Observer's hex and level (C1.63). */
export function observerLoc(env: QueryEnv, def: ObaBatteryDef): LocId | null {
  if (def.offboard) return locId(def.offboard.hex, def.offboard.level);
  if (def.plane) return planeLoc(env, def);
  const st = batteryState(env, def.id);
  const obs = (st.observer ? env.state.pieces[st.observer] : undefined) ?? currentObserver(env, def) ?? undefined;
  return obs ? locOf(env.state, obs) : null;
}

const trace = (env: QueryEnv, from: LocId, to: LocId, opts: { noSmoke?: boolean; noTargetSmoke?: boolean; ignoreNvr?: boolean } = {}): LosTrace =>
  from === to ? { clear: true, hindrance: 0, parts: [] } : env.query('los.trace', { from, to, ...opts }, { clear: true, hindrance: 0, parts: [] });

/** The hex's non-Aerial Locations the Observer sees (C1.3: the AR needs one; Q&A to C1.3 & O5.4: none that is not there). */
function locsInLos(env: QueryEnv, from: LocId, hex: HexId, opts: { noSmoke?: boolean; noTargetSmoke?: boolean } = {}): { loc: LocId; t: LosTrace }[] {
  return locationsOf(env, hex)
    .map((loc) => ({ loc, t: trace(env, from, loc, opts) }))
    .filter((x) => x.t.clear);
}

/** Whether the Observer has a LOS to any non-Aerial Location of the hex. */
export function seesHex(env: QueryEnv, def: ObaBatteryDef, hex: HexId, opts: { noSmoke?: boolean } = {}): boolean {
  const from = observerLoc(env, def);
  return !!from && locsInLos(env, from, hex, opts).length > 0;
}
/** Whether an Observer at `from` would have a LOS to any non-Aerial Location of the hex. */
export const seesHexFrom = (env: QueryEnv, from: LocId, hex: HexId): boolean => locsInLos(env, from, hex).length > 0;

/** C1.333, C1.334: a LOS to the Base Level of the hex (its ground Location). */
export function seesBase(env: QueryEnv, def: ObaBatteryDef, hex: HexId | undefined, opts: { noSmoke?: boolean } = {}): boolean {
  const from = observerLoc(env, def);
  return !!from && !!hex && trace(env, from, hex, opts).clear;
}

/**
 * C1.32: a LOS to the Blast Height over a position: any height from the hex's Base Level through `levels` more (Q&A to C1.32
 * & C1.62), traced between heights on the map (SMOKE never blocks it). None offboard.
 */
export function seesHeight(env: QueryEnv, def: ObaBatteryDef, at: ObaPos | undefined, levels = BLAST_HEIGHT): boolean {
  const from = observerLoc(env, def);
  if (!from || !at?.hex) return false;
  if (trace(env, from, at.hex, { noSmoke: true, ignoreNvr: true }).clear) return true;
  const map = statics(env).map;
  if (!map.losAt) return false;
  const fromHex = from.split(':')[0]!;
  const fromH = heightOf(env, from);
  const base = heightOf(env, at.hex);
  const rubbled = rubbledHeights(env);
  const hexsides = env.query('los.hexsides', {}, []);
  const opts = { orchardInSeason: orchardsInSeason(env), ...(Object.keys(rubbled).length ? { rubbled } : {}), ...(hexsides.length ? { hexsides } : {}) };
  for (let k = 0.5; k <= levels; k += 0.5) {
    try {
      if (map.losAt({ hex: fromHex, height: fromH }, { hex: at.hex, height: base + k }, opts).clear) return true;
    } catch {
      return false;
    }
  }
  return false;
}

/** C1.62: the Accuracy drm of the Observer's LOS to the hex (the least over its Locations in his LOS), or null with none. */
export function accuracyHindrance(env: QueryEnv, def: ObaBatteryDef, hex: HexId): number | null {
  const from = observerLoc(env, def);
  if (!from) return null;
  const seen = locsInLos(env, from, hex, { noTargetSmoke: true });
  return seen.length ? Math.min(...seen.map((x) => x.t.hindrance)) : null;
}

// ---------------------------------------------------------------- Known enemy units (C1.6, C1.21)

/** Enemy ground units (C1.21): MMC, SMC and vehicles that are not wrecks (Q&A to C1.21 & D10.1), on the map. */
function enemyGroundUnitsIn(env: QueryEnv, side: SideId, hexes: Set<HexId>): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side !== side && p.loc.kind === 'hex' && hexes.has(p.loc.hex) && (mmc(env, p) || smc(env, p) || (isVehicleDef(defOf(env, p)) && !isWreck(p))))
    .sort(byId);
}

/**
 * C1.6: a unit Known to the Observer for his OBA: unconcealed, or concealed in non-Concealment Terrain in his LOS [EXC: at
 * night, when a concealed unit is never Known to him this way].
 */
export function knownToObserver(env: QueryEnv, def: ObaBatteryDef, p: Piece): boolean {
  if (isHidden(p) || p.loc.kind !== 'hex') return false;
  if (!isConcealed(p)) return true;
  if (concealmentTerrainAt(env, p.loc.hex) || isNight(env)) return false;
  const from = observerLoc(env, def);
  const at = locOf(env.state, p);
  return !!from && !!at && trace(env, from, at).clear;
}

const nearHexes = (env: QueryEnv, at: ObaPos): Set<HexId> => new Set(blastArea(env, at));

/** C1.21: whether an extra chit is due at a position: a non-hidden enemy ground unit in/adjacent, none Known to the Observer. */
export function extraDrawDue(env: QueryEnv, def: ObaBatteryDef, at: ObaPos): boolean {
  const units = enemyGroundUnitsIn(env, def.side, nearHexes(env, at)).filter((p) => !isHidden(p));
  return units.length > 0 && !units.some((p) => knownToObserver(env, def, p));
}

/** The hexes in/adjacent to a position with a Known (to the Observer) enemy unit in his LOS (C1.333, C1.335). */
function knownHexesSeen(env: QueryEnv, def: ObaBatteryDef, at: ObaPos, opts: { noSmoke?: boolean } = {}): HexId[] {
  const from = observerLoc(env, def);
  if (!from) return [];
  const units = enemyGroundUnitsIn(env, def.side, nearHexes(env, at)).filter((p) => knownToObserver(env, def, p));
  const out = new Set<HexId>();
  for (const p of units) {
    const loc = locOf(env.state, p);
    if (loc && trace(env, from, loc, opts).clear) out.add((p.loc as { hex: HexId }).hex);
  }
  return [...out].sort();
}

// ---------------------------------------------------------------- the battery's mission and step

export const srOf = (env: QueryEnv, id: string): ObaPos | undefined => batteryState(env, id).sr;
export const ffeOf = (env: QueryEnv, id: string): ObaFfe | undefined => batteryState(env, id).ffe;

/**
 * Who directs the battery now: its side, but for a Mistaken Attack's Fire Mission once its FFE:1 has attacked (E7.62: "The
 * opponent's control of the plane and its OBA is limited to one Fire Mission"; its FFE:2 is his, in his next PFPh/DFPh).
 */
export function obaDirector(env: QueryEnv, def: ObaBatteryDef): SideId {
  const f = batteryState(env, def.id).ffe;
  return f?.mistaken && f.stage !== 1 ? f.mistaken.by : def.side;
}
/** The batteries `side` directs now (its own, less a Mistaken Attack's its opponent directs, plus one it directs: E7.62). */
export const batteriesDirectedBy = (env: QueryEnv, side: SideId): ObaBatteryDef[] => obaBatteries(env).filter((def) => obaDirector(env, def) === side);
/** The batteries `side` sees on its wheel and card: its own and any it directs (E7.62). */
const batteriesShownTo = (env: QueryEnv, side: SideId): ObaBatteryDef[] => obaBatteries(env).filter((def) => def.side === side || obaDirector(env, def) === side);
const MISTAKEN_ONLY_CORRECT = 'A Mistaken Attack\'s FFE must be Corrected toward the unit attacked or the original AR (ASLRB E7.62)';

/** The battery's OBA step this phase (null: none yet, or from an earlier phase). */
export function obaStep(env: QueryEnv, id: string): ObaStepKind | null {
  const s = batteryState(env, id).step;
  return s && s.at === obaStamp(env) ? s.kind : null;
}

function save(ctx: Ctx, id: string, next: BatteryState) {
  ctx.emit(OBA_STATE_EVENT, { battery: id, state: next });
}
export function setStep(ctx: Ctx, id: string, kind: ObaStepKind) {
  save(ctx, id, { ...batteryState(ctx, id), step: { at: obaStamp(ctx), kind } });
}

/** The Observer and his Location, for the events (dropped for a viewer who cannot see him). */
function who(ctx: Ctx, def: ObaBatteryDef): Record<string, unknown> {
  const st = batteryState(ctx, def.id);
  const obs = def.offboard || def.plane ? null : st.observer ? ctx.state.pieces[st.observer] : null;
  const loc = obs ? locOf(ctx.state, obs) : def.offboard ? def.offboard.hex : def.plane ? (planeHex(ctx, def) ?? null) : null;
  return { ...(obs ? { observer: obs.id } : {}), ...(loc ? { obsHex: loc.split(':')[0] } : {}) };
}

/**
 * Every AR/SR/FFE of the battery comes off (a red chit, C1.21; a voluntary loss of Contact, C1.22; a Cancelled Fire
 * Mission). Emits the removal for the screens; the record is left to the caller's `next`.
 */
export function clearMission(ctx: Ctx, id: string, next: BatteryState, why: string): BatteryState {
  // E1.931: a Cancelled IR Fire Mission's chits go back into the pile as a completed one's do.
  const out = endIrMission({ ...next });
  const off: { what: 'sr' | 'ffe'; at: ObaPos; stage?: FfeStage; rocket?: true; type?: ObaMissionType; grain?: BarrageGrain }[] = [];
  if (out.sr) off.push({ what: 'sr', at: out.sr });
  if (out.ffe) off.push({ what: 'ffe', at: out.ffe.at, stage: out.ffe.stage, type: out.ffe.type, ...(out.ffe.rocket ? { rocket: true as const } : {}), ...(out.ffe.grain ? { grain: out.ffe.grain } : {}) });
  delete out.sr;
  delete out.ffe;
  delete out.srAccurate;
  if (off.length) ctx.emit(OBA_REMOVED_EVENT, { battery: id, side: obaBattery(ctx, id)!.side, off, why });
  return out;
}

/**
 * C1.5: "Once placed, a FFE:1/2 must be resolved at the start of that fire phase". The attacks and the FFE:1 → FFE:2 →
 * FFE:C flips are C1.5's resolution, called here when a FFE is placed, moved or left.
 */
export function obaFfeDue(ctx: Ctx, id: string) {
  resolveFfe(ctx, id);
}

/** C1.54: the Observer, when an Accurate placement/Correction puts the FFE over him. */
function exemptAt(env: QueryEnv, def: ObaBatteryDef, at: ObaPos, accurate: boolean, type: BlastShape, grain?: BarrageGrain): string | undefined {
  if (!accurate) return undefined;
  const obs = currentObserver(env, def);
  // A Passenger Observer or an OP tank's is in his vehicle's hex (C1.6, H1.461).
  const hex = obs ? (hexOf(env.state, obs) ?? undefined) : undefined;
  return obs && hex && blastArea(env, at, type, grain).includes(hex) ? obs.id : undefined;
}

// ---------------------------------------------------------------- what may be done now

export interface ObaMissionView {
  battery: ObaBatteryDef;
  step: ObaStepKind | null;
  sr?: ObaPos;
  ffe?: ObaFfe;
  /** C1.331/C1.332: a LOS to the SR's/FFE's Blast Height. */
  height: boolean;
  /** C1.335: it must be Corrected or Cancelled. */
  must: boolean;
}

/** Why the side's battery may take no OBA action of the request sequence now, or null. */
export function actingIllegal(env: QueryEnv, side: SideId, id: string): string | null {
  const def = obaBattery(env, id);
  const m = def ? batteryState(env, id).ffe?.mistaken : undefined;
  if (def && m) {
    // E7.62: the opponent directs it, with no Contact, Access or Observer of his own; the plane's owner may not until it ends.
    if (obaDirector(env, def) !== side) return def.side === side ? 'The opponent directs this battery\'s Mistaken Attack Fire Mission (ASLRB E7.62)' : 'Not one of your batteries';
    if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return 'OBA is directed at the start of a PFPh or DFPh (ASLRB C1.2)';
    if (phaseOwner(env) !== side) return 'Not your fire phase (ASLRB C1.2)';
    if (!obaStartOpen(env, side)) return 'Only at the start of the phase, before any attack (ASLRB C1.2)';
    return null;
  }
  if (!def || def.side !== side) return 'Not one of your batteries';
  if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return 'OBA is directed at the start of a PFPh or DFPh (ASLRB C1.2)';
  if (phaseOwner(env) !== side) return 'Not your fire phase (ASLRB C1.2)';
  const st = batteryState(env, id);
  if (!st.contact) return 'The battery has no Radio Contact (ASLRB C1.2)';
  if (!st.access) return 'The battery has no Battery Access (ASLRB C1.21)';
  if (!def.offboard && !def.plane && !currentObserver(env, def)) return 'The battery has no Observer who may use its radio (ASLRB C1.2, C1.6)';
  if (!obaStartOpen(env, side)) return 'Only at the start of the phase, before any attack (ASLRB C1.2)';
  return null;
}

/** C1.335: disregarding SMOKE, no LOS to its Blast Height nor to a Location in/adjacent with a Known enemy unit. */
export function mustCorrect(env: QueryEnv, def: ObaBatteryDef, at: ObaPos, levels = BLAST_HEIGHT): boolean {
  if (seesHeight(env, def, at, levels)) return false;
  return knownHexesSeen(env, def, at, { noSmoke: true }).length === 0;
}

/** C1.333 (C1.342): Convert: a LOS to the Base Level of its hex, or to its Blast Height and a Location in/adjacent with a Known enemy unit. */
export function mayConvertAt(env: QueryEnv, def: ObaBatteryDef, at: ObaPos): boolean {
  if (!at.hex) return false;
  if (seesBase(env, def, at.hex)) return true;
  return seesHeight(env, def, at) && knownHexesSeen(env, def, at).length > 0;
}

/** C1.334: leave a FFE: disregarding SMOKE, a LOS to its Base Level, or to its Blast Height and a Location that held a Known enemy this mission. */
export function mayLeaveFfe(env: QueryEnv, def: ObaBatteryDef, f: ObaFfe): boolean {
  if (!f.at.hex) return false;
  if (seesBase(env, def, f.at.hex, { noSmoke: true })) return true;
  if (!seesHeight(env, def, f.at, blastLevels(f.type))) return false;
  const from = observerLoc(env, def);
  const known = new Set([...(f.known ?? []), ...knownHexesSeen(env, def, f.at)]);
  return !!from && [...known].some((h) => locationsOf(env, h).some((loc) => trace(env, from, loc, { noSmoke: true }).clear));
}

/** C1.71 (Q&A to C1.7 c): whether the battery has Smoke: as the scenario says, else German and Russian modules do. */
export const batteryHasSmoke = (env: QueryEnv, def: ObaBatteryDef): boolean => def.smoke ?? ['ge', 'ru'].includes(obaNationality(env, def));

/** Why the battery may not fire a Fire Mission of `type` (C1.7, C1.71, C1.72, the Firepower Chart), or null. */
export function missionIllegal(env: QueryEnv, def: ObaBatteryDef, type: string): string | null {
  if (!isMissionType(type)) return 'Not a Fire Mission type in play (ASLRB C1.7)';
  if (isRocket(def) && type !== 'he') return 'Rocket OBA cannot use Harassing Fire, Barrage, IR or SMOKE (ASLRB C1.9)';
  if (type === 'harass') return harassFp(def.caliber) === null ? `Harassing Fire is NA for ${def.caliber < 70 ? 'U.S. 60mm mortars' : '250+mm'} OBA (ASLRB C1.72, the Offboard Artillery Firepower Chart)` : null;
  if (type === 'smoke' && !batteryHasSmoke(env, def)) return 'This battery has no Smoke (ASLRB C1.7, C1.71)';
  if (type === 'wp' && def.wp !== true) return 'This battery has no WP (ASLRB C1.7, C1.71)';
  if (def.creeping && isBarrageType(type as ObaMissionType)) return 'After it Lifts, this battery fires normal (Concentration/Harassing) Fire Missions only (ASLRB E12.771)';
  if (isBarrageType(type)) {
    if (barrageFp(def.caliber) === null) return 'Barrage is NA for U.S. 60mm mortars and 250+mm OBA (ASLRB C1 Offboard Artillery Firepower Chart)';
    if (!preRegCount(def)) return 'A Barrage needs Pre-Registered hexes (ASLRB E12.1)';
    if (!barrageHexes(env, def).length) return 'A Barrage needs a Barrage-capable Pre-Registered hex, recorded before setup (ASLRB E12.1, E12.2)';
    if (type === 'smokeBarrage' && !batteryHasSmoke(env, def)) return 'This battery has no Smoke (ASLRB C1.7, E12.51)';
    if (type === 'wpBarrage' && def.wp !== true) return 'This battery has no WP (ASLRB C1.7, E12.51)';
  }
  if (isSmokeType(type) && windOf(env).force === 'heavy') return 'OBA SMOKE may not be placed in Heavy Winds (ASLRB C1.71)';
  return null;
}

/** Why a SR or FFE:C may not be Converted into a Fire Mission of `type` (E12.3: a Barrage FFE is only placed directly), or null. */
export function convertMissionIllegal(env: QueryEnv, def: ObaBatteryDef, type: string): string | null {
  const why = missionIllegal(env, def, type);
  if (why) return why;
  return isBarrageType(type as ObaMissionType) ? 'A Barrage FFE:1 is only placed directly on a Barrage-capable Pre-Registered hex, never from a SR (ASLRB E12.3)' : null;
}

/**
 * E12.4: whether a Barrage FFE may be Corrected to an AR in `hex`: in or adjacent to one of the battery's Barrage-capable
 * Pre-Registered hexes, but not into another hex adjacent to a Pre-Registered hex the FFE is now in or adjacent to.
 */
export function barrageCorrectIllegal(env: QueryEnv, def: ObaBatteryDef, f: ObaFfe, hex: HexId): string | null {
  const map = statics(env).map;
  const capable = barrageHexes(env, def);
  const near = (h: HexId, p: HexId) => map.distance(h, p) <= 1;
  if (!capable.some((p) => near(hex, p))) return 'A Barrage is Corrected only onto or adjacent to a Barrage-capable Pre-Registered hex (ASLRB E12.4)';
  const from = f.at.hex;
  if (capable.some((p) => !!from && near(from, p) && hex !== p && map.distance(hex, p) === 1)) return 'A Barrage in or beside a Pre-Registered hex cannot be Corrected to another hex beside that same hex (ASLRB E12.4)';
  return null;
}

/** Why `side` may not place an AR for battery `id` in `hex` now (C1.3), or null. LOS is not asked: it is checked once the AR is down. */
export function arIllegal(env: QueryEnv, side: SideId, id: string, hex: HexId): string | null {
  const why = actingIllegal(env, side, id);
  if (why) return why;
  if (batteryState(env, id).ir) return 'An IR Fire Mission: its Observer fires an IR instead (ASLRB E1.931)';
  if (obaStep(env, id) !== 'ar') return obaStep(env, id) === 'done' ? "This battery's OBA actions are over for the phase (ASLRB C1.322)" : 'An AR is placed when the battery has no SR or FFE onboard (ASLRB C1.3, C1.33)';
  const map = statics(env).map;
  if (!map.hex(hex) || map.isHidden?.(hex)) return 'Place the AR on a hex of the map (ASLRB C1.3)';
  return null;
}

/** Why the battery's SR/FFE may not be Corrected to an AR in `hex` now (C1.331, C1.332, C1.335, C1.4), or null. */
export function correctIllegal(env: QueryEnv, side: SideId, id: string, hex: HexId | null, convert = false): string | null {
  const why = actingIllegal(env, side, id);
  if (why) return why;
  const def = obaBattery(env, id)!;
  const step = obaStep(env, id);
  const st = batteryState(env, id);
  if (st.ffe?.mistaken) return mistakenCorrectIllegal(env, id, hex, convert);
  if (isRocket(def)) return 'No SR is placed nor is a Rocket OBA FFE subject to Correction (ASLRB C1.9)';
  if (step !== 'options' && step !== 'srAfterFfeC') return step === 'done' ? "This battery's OBA actions are over for the phase (ASLRB C1.322)" : 'Nothing of this battery to Correct now (ASLRB C1.33)';
  const at = st.sr ?? (step === 'options' && st.ffe && st.ffe.stage !== 'C' ? st.ffe.at : undefined);
  if (!at) return 'Nothing of this battery to Correct now (ASLRB C1.33)';
  const ffe = !st.sr;
  if (convert && ffe) return 'Only a SR is Corrected and then Converted (ASLRB C1.332)';
  if (convert && step === 'srAfterFfeC') return 'The SR that replaced the FFE:C may be Corrected or left in place (ASLRB C1.341)';
  const levels = ffe ? blastLevels(st.ffe?.type) : BLAST_HEIGHT;
  const height = seesHeight(env, def, at, levels);
  if (!height) {
    if (convert) return 'Correcting to Convert needs a LOS to the SR\'s Blast Height (ASLRB C1.332)';
    if (!mustCorrect(env, def, at, levels)) return 'He sees no Blast Height of it, only a Known enemy unit beside it: he may Cancel it and place an AR (ASLRB C1.335, C1.336)';
  }
  if (hex === null) return null;
  const map = statics(env).map;
  if (!map.hex(hex) || map.isHidden?.(hex)) return 'Place the AR on a hex of the map (ASLRB C1.4)';
  if (at.hex === hex) return 'The AR may not be placed in its present hex (ASLRB C1.4)';
  const reach = ffe ? FFE_REACH : SR_REACH;
  if (posDistance(env, at, hex) > reach) return ffe ? 'A FFE is Corrected up to 3 hexes (ASLRB C1.4)' : 'A SR is Corrected up to 18 hexes (ASLRB C1.4)';
  if (ffe && st.ffe?.grain) return barrageCorrectIllegal(env, def, st.ffe, hex);
  return null;
}

/**
 * E7.62: "If the initial FFE is not accurately placed (C1.3), it must be Corrected toward either that unit or the original
 * AR": up to three hexes (C1.4), to a hex nearer than the FFE is to the unit attacked (where it is now, unless hidden from
 * the side directing it) or to the original AR. No height or LOS test: no Contact or Observer is required (E7.62).
 */
function mistakenCorrectIllegal(env: QueryEnv, id: string, hex: HexId | null, convert: boolean): string | null {
  const st = batteryState(env, id);
  const f = st.ffe!;
  const m = f.mistaken!;
  if (obaStep(env, id) !== 'options' || !m.correct) return obaStep(env, id) === 'done' ? "This battery's OBA actions are over for the phase (ASLRB C1.322)" : 'Only an initial Mistaken Attack FFE not accurately placed is Corrected (ASLRB E7.62)';
  if (convert) return 'Only a SR is Corrected and then Converted (ASLRB C1.332)';
  if (hex === null) return null;
  const map = statics(env).map;
  if (!map.hex(hex) || map.isHidden?.(hex)) return 'Place the AR on a hex of the map (ASLRB C1.4)';
  if (f.at.hex === hex) return 'The AR may not be placed in its present hex (ASLRB C1.4)';
  if (posDistance(env, f.at, hex) > FFE_REACH) return 'A FFE is Corrected up to 3 hexes (ASLRB C1.4)';
  const goals = mistakenGoals(env, id);
  if (!goals.some((g) => map.distance(hex, g) < posDistance(env, f.at, g))) return MISTAKEN_ONLY_CORRECT;
  return null;
}

/** E7.62: the hexes a Mistaken Attack's Correction goes toward: the unit attacked, while on the map and not hidden, and the original AR. */
export function mistakenGoals(env: QueryEnv, id: string): HexId[] {
  const m = batteryState(env, id).ffe?.mistaken;
  if (!m) return [];
  const u = m.unit ? env.state.pieces[m.unit] : undefined;
  const loc = u && u.loc.kind !== 'eliminated' && !isHidden(u) ? locOf(env.state, u) : null;
  const at = loc ? loc.split(':')[0]! : null;
  return [...new Set([...(at ? [at] : []), m.ar])];
}

/** Why the battery's SR may be left in place / its FFE left for resolution now (C1.331, C1.334, C1.341), or null. */
export function leaveIllegal(env: QueryEnv, side: SideId, id: string): string | null {
  const why = actingIllegal(env, side, id);
  if (why) return why;
  if (batteryState(env, id).ffe?.mistaken) return MISTAKEN_ONLY_CORRECT;
  const def = obaBattery(env, id)!;
  const step = obaStep(env, id);
  const st = batteryState(env, id);
  if (step === 'srAfterFfeC' && st.sr) return null;
  if (step !== 'options') return step === 'done' ? "This battery's OBA actions are over for the phase (ASLRB C1.322)" : 'Nothing of this battery to leave now (ASLRB C1.33)';
  if (st.sr) return seesHeight(env, def, st.sr) ? null : 'He has no LOS to the SR\'s Blast Height: it must be Corrected or Cancelled (ASLRB C1.331, C1.335)';
  if (st.ffe && st.ffe.stage !== 'C') return mayLeaveFfe(env, def, st.ffe) ? null : 'Disregarding SMOKE, he sees neither the FFE\'s Base Level nor its Blast Height and a Location that held a Known enemy unit this mission (ASLRB C1.334)';
  return 'Nothing of this battery to leave now (ASLRB C1.33)';
}

/** Why the battery's SR (C1.333) or FFE:C (C1.342) may not be Converted to a FFE:1 now, or null. */
export function convertIllegal(env: QueryEnv, side: SideId, id: string, mission: string = 'he'): string | null {
  const why = actingIllegal(env, side, id);
  if (why) return why;
  if (batteryState(env, id).ffe?.mistaken) return MISTAKEN_ONLY_CORRECT;
  const def = obaBattery(env, id)!;
  if (isRocket(def)) return 'Rocket OBA never receives more than one Fire Mission per battery (ASLRB C1.9)';
  const bad = convertMissionIllegal(env, def, mission);
  if (bad) return bad;
  const step = obaStep(env, id);
  const st = batteryState(env, id);
  const at = step === 'options' ? st.sr : step === 'ffeC' ? st.ffe?.at : undefined;
  if (!at) return step === 'done' ? "This battery's OBA actions are over for the phase (ASLRB C1.322)" : 'Nothing of this battery to Convert now (ASLRB C1.333, C1.342)';
  if (!at.hex) return 'Offboard, it has no Blast Height and is out of his LOS (ASLRB C1.321)';
  return mayConvertAt(env, def, at) ? null : step === 'ffeC' ? 'He sees neither the FFE:C\'s Base Level nor its Blast Height and a Known enemy unit in/adjacent to it (ASLRB C1.342)' : 'He sees neither the SR\'s Base Level nor its Blast Height and a Known enemy unit in/adjacent to it (ASLRB C1.333)';
}

/** Why the battery's SR (C1.336) or FFE:1/2 (C1.337) may not be voluntarily Cancelled now, or null. */
export function cancelIllegal(env: QueryEnv, side: SideId, id: string): string | null {
  const why = actingIllegal(env, side, id);
  if (why) return why;
  if (batteryState(env, id).ffe?.mistaken) return MISTAKEN_ONLY_CORRECT;
  const st = batteryState(env, id);
  const step = obaStep(env, id);
  if (step !== 'options') return step === 'done' ? "This battery's OBA actions are over for the phase (ASLRB C1.322)" : 'Nothing of this battery to Cancel now (ASLRB C1.336, C1.337)';
  return st.sr || (st.ffe && st.ffe.stage !== 'C') ? null : 'Nothing of this battery to Cancel now (ASLRB C1.336, C1.337)';
}

/** Why the C1.341 (replace by a SR) or C1.343 (remove) choice for the battery's FFE:C may not be taken now, or null. */
export function ffeCIllegal(env: QueryEnv, side: SideId, id: string): string | null {
  const why = actingIllegal(env, side, id);
  if (why) return why;
  return obaStep(env, id) === 'ffeC' && batteryState(env, id).ffe?.stage === 'C' ? null : 'No FFE:C of this battery awaits its choice (ASLRB C1.34)';
}

/** Why the battery's FFE:C may not be replaced by a SR now (C1.341; C1.9: Rocket OBA places no SR), or null. */
export function ffeCSrIllegal(env: QueryEnv, side: SideId, id: string): string | null {
  const why = ffeCIllegal(env, side, id);
  if (why) return why;
  return isRocket(obaBattery(env, id)!) ? 'No SR is placed for Rocket OBA (ASLRB C1.9)' : null;
}

/** What the screens show and offer of each of the side's batteries in this phase (the wheel, the card). */
export function obaMissionViews(env: QueryEnv, side: SideId): ObaMissionView[] {
  return batteriesShownTo(env, side).map((def) => {
    const st = batteryState(env, def.id);
    const at = st.sr ?? st.ffe?.at;
    const levels = st.sr ? BLAST_HEIGHT : blastLevels(st.ffe?.type);
    return { battery: def, step: obaStep(env, def.id), ...(st.sr ? { sr: st.sr } : {}), ...(st.ffe ? { ffe: st.ffe } : {}), height: !!at && seesHeight(env, def, at, levels), must: !!at && mustCorrect(env, def, at, levels) };
  });
}

/** The side's batteries whose mandatory C1.33/C1.34 choice is pending this phase. */
export function pendingObaChoices(env: QueryEnv, side: SideId): ObaBatteryDef[] {
  return batteriesDirectedBy(env, side).filter((def) => {
    const k = obaStep(env, def.id);
    return !!k && MANDATORY_STEPS.includes(k) && !actingIllegal(env, side, def.id);
  });
}

// ---------------------------------------------------------------- the sequence

/** C1.21: the extra draw at a position, if due. Returns whether the sequence goes on (false: a red chit ended it). */
function extraDraw(ctx: Ctx, def: ObaBatteryDef, at: ObaPos, why: 'ar' | 'convert'): boolean {
  if (!extraDrawDue(ctx, def, at)) return true;
  if (obaDraw(ctx, def.id, { extra: true, why }) === 'black') return true;
  // The AR comes off with everything else of the battery (C1.21).
  if (why === 'ar') ctx.emit(OBA_REMOVED_EVENT, { battery: def.id, side: def.side, off: [{ what: 'ar', at }], why: 'red' });
  return false;
}

/**
 * C1.3, C1.62: the Accuracy dr. Returns whether the round is Accurate. With the AR in a Pre-Registered hex (C1.732): an
 * Original dr ≤ 4, so no drm of any kind (C1.62 EXC: no Hindrance drm), for every battery (A25.212 EXC, C1.63 EXC).
 */
function accuracy(ctx: Ctx, def: ObaBatteryDef, hex: HexId, o: { convertDrm?: number; must?: boolean; preReg?: boolean; direct?: ObaMissionType; rocket?: boolean }): boolean {
  const need = o.preReg ? PRE_REG_ACCURACY : accuracyOf(ctx, def);
  const hind = o.preReg ? 0 : (accuracyHindrance(ctx, def, hex) ?? 0);
  const convertDrm = o.preReg ? 0 : (o.convertDrm ?? 0);
  // H1.463, H1.464: +1 for an Observer BU in a Sherman/Cromwell OP tank (no drm of any kind on a Pre-Registered hex, C1.732).
  const opTankDrm = o.preReg ? 0 : opTankAccuracyDrm(ctx, def);
  const drm = hind + convertDrm + opTankDrm;
  // C1.7: a direct FFE:1's Fire Mission, announced before its Accuracy dr (C1.731), named on each event of its request.
  const pre = { ...(o.preReg ? { preReg: true } : {}), ...(o.direct ? { direct: o.direct } : {}) };
  // A25.2: Russian OBA is never Accurate; C1.4: none when it must be Corrected; C1.4 EX: none that cannot succeed.
  // C1.9: "Rocketry is inaccurate and consequently never gets the benefit of an Accuracy dr; Error is automatic".
  const why = o.rocket ? 'rocket' : need <= 0 ? 'never' : o.must ? 'must' : 1 + drm > need ? 'drm' : null;
  if (why) {
    ctx.emit(OBA_ACCURACY_EVENT, { battery: def.id, side: def.side, hex, dr: null, need, drm, hindrance: hind, convertDrm, ...(opTankDrm ? { opTankDrm } : {}), ok: false, impossible: why, ...pre });
    return false;
  }
  const dr = ctx.roll(`Accuracy dr (${def.id})`, 1).total;
  const ok = dr + drm <= need;
  ctx.emit(OBA_ACCURACY_EVENT, { battery: def.id, side: def.side, hex, dr, need, drm, hindrance: hind, convertDrm, ...(opTankDrm ? { opTankDrm } : {}), ok, ...pre });
  return ok;
}

/**
 * C1.31, C1.4: the Direction and Extent of Error from the AR; returns where the round lands. C1.732: the AR in a
 * Pre-Registered hex halves the Extent of Error dr (FRU), before a Correction's cap.
 */
function error(ctx: Ctx, def: ObaBatteryDef, ar: HexId, cap: number | null, halve = false, direct?: ObaMissionType): ObaPos {
  const roll = ctx.roll(`Error DR (${def.id})`, 2);
  const [white, coloured] = roll.dice as [number, number];
  const dr = halve ? Math.ceil(white / 2) : white;
  const extent = cap === null ? dr : Math.min(dr, cap);
  const from = posOf(ctx, ar);
  const to = posAt(ctx, alongGrain(from, hexsideForDr(coloured), extent));
  const path: ObaPos[] = [];
  for (let i = 1; i <= extent; i++) path.push(posAt(ctx, alongGrain(from, hexsideForDr(coloured), i)));
  ctx.emit(OBA_ERROR_EVENT, { battery: def.id, side: def.side, hex: ar, dice: [white, coloured], dir: coloured, extent, cap, path, to, ...(halve ? { halved: true } : {}), ...(direct ? { direct } : {}) });
  return to;
}

/** C1.3/C1.4: the AR placed and its LOS checked; false: no LOS, the AR off and the actions over (the opponent's option asked). */
function placeAr(ctx: Ctx, def: ObaBatteryDef, hex: HexId, purpose: 'sr' | 'correct' | 'correctConvert', direct?: ObaMissionType): boolean {
  const los = seesHex(ctx, def, hex);
  // C1.731: a direct FFE:1's Fire Mission is named once the AR is in his LOS (its Pre-Registered hex shows then anyway).
  const by = obaDirector(ctx, def);
  ctx.emit(OBA_AR_EVENT, { battery: def.id, side: def.side, hex, purpose, los, ...(los && direct ? { direct } : {}), ...(by !== def.side ? { by } : {}), ...who(ctx, def) });
  if (los) return true;
  ctx.emit(OBA_NO_LOS_EVENT, { battery: def.id, side: def.side, hex, ...who(ctx, def) });
  setStep(ctx, def.id, 'done');
  const st = batteryState(ctx, def.id);
  // "... and at the opponent's option that current Fire Mission is Cancelled": only when there is one (a SR or FFE onboard).
  // E7.62: a Mistaken Attack's opponent is the plane's owner.
  if (st.sr || st.ffe) ctx.pushDecision({ kind: OBA_CANCEL_CHOICE_DECISION, owner: otherSide(ctx.state, obaDirector(ctx, def)), deadlineClass: 'interrupt', data: { battery: def.id, hex } });
  return false;
}

/** A FFE:1 appears (C1.5: a new Fire Mission begins with the FFE:1 face up; C1.7: its type announced). */
function placeFfe(ctx: Ctx, def: ObaBatteryDef, at: ObaPos, from: 'sr' | 'ffeC' | 'direct', type: ObaMissionType, accurate?: boolean, grain?: BarrageGrain, mistaken?: ObaMistaken) {
  const st = batteryState(ctx, def.id);
  // C1.54: a FFE Converted from an Accurate SR (or a FFE:C, C1.341), or placed Accurately on a Pre-Registered AR (C1.731), is
  // his Accurate placement.
  const rocket = isRocket(def);
  const shape: BlastShape = rocket ? 'rocket' : type;
  const exempt = exemptAt(ctx, def, at, from === 'ffeC' || (from === 'direct' ? !!accurate : !!st.srAccurate), shape, grain);
  // C1.9: one Fire Mission per Rocket OBA battery, counted as its FFE:1 appears.
  const next: BatteryState = { ...st, ffe: { at, stage: 1, type, known: knownHexesSeen(ctx, def, at), ...(exempt ? { exempt } : {}), ...(rocket ? { rocket: true as const } : {}), ...(grain ? { grain } : {}), ...(mistaken ? { mistaken } : {}) }, missions: (st.missions ?? 0) + 1 };
  delete next.sr;
  delete next.srAccurate;
  save(ctx, def.id, next);
  ctx.emit(OBA_FFE_EVENT, { battery: def.id, side: def.side, at, from, type, stage: 1, area: blastArea(ctx, at, shape, grain), ...(rocket ? { rocket: true } : {}), ...(grain ? { grain, ends: barrageEnds(ctx, { at, grain }) } : {}), ...(mistaken ? { mistaken: true } : {}) });
  obaFfeDue(ctx, def.id);
}

function resolveAr(ctx: Ctx, def: ObaBatteryDef, hex: HexId, direct?: ObaMissionType) {
  // C1.9: "After gaining Battery Access, the firer merely places his AR (1.21 applies), rolls for Error, and places his FFE"
  // (a HE Concentration: no other Fire Mission is allowed).
  if (isRocket(def)) direct = 'he';
  setStep(ctx, def.id, 'done');
  if (!placeAr(ctx, def, hex, 'sr', direct)) return;
  // C1.73: the AR, in his LOS, is in a Pre-Registered hex: that shows (and C1.731 announces the FFE:1 and its type now).
  const preReg = preRegUsable(ctx, def, hex);
  if (preReg) revealPreReg(ctx, def, hex, direct);
  if (!extraDraw(ctx, def, posOf(ctx, hex), 'ar')) return;
  const hit = accuracy(ctx, def, hex, { preReg, ...(direct ? { direct } : {}), ...(isRocket(def) ? { rocket: true } : {}) });
  const at = hit ? posOf(ctx, hex) : error(ctx, def, hex, null, preReg, direct);
  if ((preReg || isRocket(def)) && direct) {
    // C1.731: "dispense with the SR and instead immediately place a FFE:1 on that AR. He then rolls for Accuracy, etc.".
    save(ctx, def.id, { ...batteryState(ctx, def.id), step: { at: obaStamp(ctx), kind: 'done' } });
    // E12.3: a Barrage's two Barrage counters are placed with its FFE:1, aligned as its Pre-Registered hex's (E12.31).
    const grain = isBarrageType(direct) ? batteryState(ctx, def.id).preReg?.barrage?.[hex] : undefined;
    placeFfe(ctx, def, at, 'direct', direct, hit, grain);
    return;
  }
  save(ctx, def.id, { ...batteryState(ctx, def.id), sr: at, ...(hit ? { srAccurate: true as const } : {}), step: { at: obaStamp(ctx), kind: 'done' } });
  ctx.emit(OBA_SR_EVENT, { battery: def.id, side: def.side, at, accurate: hit, ar: hex });
}

/**
 * E7.62: a Mistaken Attack's FFE with the plane's OBA by `by` vs `unit` in `hex` (no SR): C1.3's Accuracy dr (≤ 1) and
 * Error, the FFE:1 placed and its attack resolved. The Fire Mission is his from then on: its FFE:2 attacks in his next
 * PFPh/DFPh, Corrected first toward the unit or `hex` when this FFE was not Accurate, and its FFE:C comes off at the end
 * of the next RPh (`asl.oba.ffeCAtRph`). The plane owner's Battery Access is gone (the opponent's draw took it).
 */
export function mistakenFfe(ctx: Ctx, def: ObaBatteryDef, hex: HexId, by: SideId, unit: string) {
  const hit = accuracy(ctx, def, hex, {});
  const at = hit ? posOf(ctx, hex) : error(ctx, def, hex, null);
  const st = { ...batteryState(ctx, def.id), step: { at: obaStamp(ctx), kind: 'done' as const } };
  delete st.access;
  delete st.held;
  save(ctx, def.id, st);
  placeFfe(ctx, def, at, 'direct', 'he', hit, undefined, { by, unit, ar: hex, ...(hit ? {} : { correct: true as const }) });
}

/**
 * E7.62: the Mistaken Attack's FFE Corrected by the side directing it: C1.4's Accuracy dr (the plane's ≤ 1, no extra chit:
 * no Battery Access is drawn for it) and an Error of one hex per three Corrected (FRU); then it attacks (C1.5).
 */
function resolveMistakenCorrect(ctx: Ctx, def: ObaBatteryDef, hex: HexId) {
  const st = batteryState(ctx, def.id);
  const ffe = st.ffe!;
  const d = posDistance(ctx, ffe.at, hex);
  setStep(ctx, def.id, 'done');
  const kept = { ...ffe.mistaken! };
  delete kept.correct;
  save(ctx, def.id, { ...batteryState(ctx, def.id), ffe: { ...ffe, mistaken: kept } });
  if (!placeAr(ctx, def, hex, 'correct')) return;
  const hit = accuracy(ctx, def, hex, {});
  const at = hit ? posOf(ctx, hex) : error(ctx, def, hex, Math.ceil(d / 3));
  const now = batteryState(ctx, def.id).ffe!;
  save(ctx, def.id, { ...batteryState(ctx, def.id), ffe: { ...now, at } });
  ctx.emit(OBA_FFE_EVENT, { battery: def.id, side: def.side, at, from: 'move', was: ffe.at, type: ffe.type, stage: ffe.stage, area: blastArea(ctx, at, ffeShape(ffe)), by: kept.by });
  obaFfeDue(ctx, def.id);
}

function resolveCorrect(ctx: Ctx, def: ObaBatteryDef, hex: HexId, convert: ObaMissionType | null) {
  const st = batteryState(ctx, def.id);
  if (st.ffe?.mistaken) return resolveMistakenCorrect(ctx, def, hex);
  const ffe = !st.sr ? st.ffe : undefined;
  const from = st.sr ?? ffe!.at;
  const must = mustCorrect(ctx, def, from, ffe ? blastLevels(ffe.type) : BLAST_HEIGHT);
  const d = posDistance(ctx, from, hex);
  setStep(ctx, def.id, 'done');
  if (!placeAr(ctx, def, hex, convert ? 'correctConvert' : 'correct')) return;
  const preReg = preRegUsable(ctx, def, hex);
  if (preReg) revealPreReg(ctx, def, hex);
  if (!extraDraw(ctx, def, posOf(ctx, hex), 'ar')) return;
  // C1.3: +1 drm Corrected 7-12 hexes, +2 13-18, for a SR predesignated to be Converted.
  const convertDrm = convert ? (d >= 13 ? 2 : d >= 7 ? 1 : 0) : 0;
  const hit = accuracy(ctx, def, hex, { convertDrm, must, preReg });
  // C1.4: one hex of error for each multiple of three hexes (FRU) Corrected, unless it had to be Corrected (C1.335).
  const at = hit ? posOf(ctx, hex) : error(ctx, def, hex, must ? null : Math.ceil(d / 3), preReg);
  if (ffe) {
    // The FFE moves (C1.4) and is resolved this phase (C1.5).
    const moved: ObaFfe = { ...ffe, at, known: [...new Set([...(ffe.known ?? []), ...knownHexesSeen(ctx, def, at)])].sort() };
    const exempt = exemptAt(ctx, def, at, hit, ffeShape(ffe), ffe.grain);
    if (exempt) moved.exempt = exempt;
    else delete moved.exempt;
    save(ctx, def.id, { ...batteryState(ctx, def.id), ffe: moved });
    ctx.emit(OBA_FFE_EVENT, { battery: def.id, side: def.side, at, from: 'move', was: ffe.at, type: ffe.type, stage: ffe.stage, area: blastArea(ctx, at, ffeShape(ffe), ffe.grain), ...(ffe.grain ? { grain: ffe.grain, ends: barrageEnds(ctx, { at, grain: ffe.grain }) } : {}) });
    obaFfeDue(ctx, def.id);
    return;
  }
  const srNext: BatteryState = { ...batteryState(ctx, def.id), sr: at };
  if (hit) srNext.srAccurate = true;
  else delete srNext.srAccurate;
  save(ctx, def.id, srNext);
  // C1.332: "... and must Convert the now-Corrected SR [EXC: if the requirements of 1.333 are not met at this time]": the SR
  // then stays a SR, and the log says why.
  const barred = !!convert && !mayConvertAt(ctx, def, at);
  ctx.emit(OBA_SR_EVENT, { battery: def.id, side: def.side, at, accurate: hit, ar: hex, was: from, ...(convert ? { convert: true, mission: convert } : {}), ...(barred ? { convertBarred: true } : {}) });
  if (convert && !barred && extraDraw(ctx, def, at, 'convert')) placeFfe(ctx, def, at, 'sr', convert);
}

// ---------------------------------------------------------------- the passive choice, should the start pass

/** A mandatory choice still open as the start of the phase ends (or the phase): the least one the rules allow. */
export function lapseObaSteps(ctx: Ctx, side: SideId) {
  for (const def of batteriesDirectedBy(ctx, side)) {
    const k = obaStep(ctx, def.id);
    if (!k || !MANDATORY_STEPS.includes(k)) continue;
    const st = batteryState(ctx, def.id);
    // E7.62: a Mistaken Attack's FFE not Corrected attacks where it is (the least the rule allows: it never Cancels).
    if (st.ffe?.mistaken) {
      const kept = { ...st.ffe.mistaken };
      delete kept.correct;
      save(ctx, def.id, { ...st, ffe: { ...st.ffe, mistaken: kept }, step: { at: obaStamp(ctx), kind: 'done' } });
      obaFfeDue(ctx, def.id);
      continue;
    }
    if (k === 'ffeC' && st.ffe) {
      save(ctx, def.id, { ...clearMission(ctx, def.id, st, 'ffeCRemoved'), step: { at: obaStamp(ctx), kind: 'done' } });
      continue;
    }
    if (k === 'options' && st.sr && !seesHeight(ctx, def, st.sr)) {
      save(ctx, def.id, { ...clearMission(ctx, def.id, st, 'cancelled'), step: { at: obaStamp(ctx), kind: 'done' } });
      continue;
    }
    if (k === 'options' && st.ffe && !mayLeaveFfe(ctx, def, st.ffe)) {
      const next = clearMission(ctx, def.id, st, 'cancelled');
      delete next.access;
      ctx.emit(OBA_CANCELLED_EVENT, { battery: def.id, side: def.side, why: 'lapsed' });
      save(ctx, def.id, { ...next, step: { at: obaStamp(ctx), kind: 'done' } });
      continue;
    }
    setStep(ctx, def.id, 'done');
    if (st.ffe && st.ffe.stage !== 'C') obaFfeDue(ctx, def.id);
  }
}

// ---------------------------------------------------------------- the actions

type BatteryAction = Action & { battery: string };
/** `direct`: C1.731, a FFE:1 of that type at once on a Pre-Registered AR (announced with it, before the Accuracy dr). */
export type ObaArAction = BatteryAction & { type: typeof OBA_AR_ACTION; hex: HexId; direct?: ObaMissionType };
export type ObaCorrectAction = BatteryAction & { type: typeof OBA_CORRECT_ACTION; hex: HexId; convert?: boolean; mission?: string };
export type ObaConvertAction = BatteryAction & { type: typeof OBA_CONVERT_ACTION; mission?: string };
export type ObaCancelMissionAction = Action & { type: typeof OBA_CANCEL_MISSION_ACTION; cancel: boolean };

/** Re-asks the phase decision (the same choice, its clock afresh). */
function reask(ctx: Ctx, side: SideId) {
  ctx.popDecision();
  ctx.pushDecision({ kind: PHASE_DECISION, owner: side, deadlineClass: 'turn', data: { phase: ctx.state.phase } });
}

export function installObaMission(r: RuleBuilder) {
  for (const type of [OBA_AR_EVENT, OBA_NO_LOS_EVENT, OBA_ACCURACY_EVENT, OBA_ERROR_EVENT, OBA_SR_EVENT, OBA_FFE_EVENT, OBA_REMOVED_EVENT, OBA_CANCELLED_EVENT, OBA_LEFT_EVENT]) r.event({ type, apply() {} });
  const mapHexes = (env: QueryEnv): HexId[] => [...statics(env).map.hexes()].map((h) => h.id).filter((h) => !statics(env).map.isHidden?.(h));

  r.action<ObaArAction>({
    type: OBA_AR_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal(env, d) {
      const out: Omit<ObaArAction, 'side' | 'decisionId'>[] = [];
      for (const def of obaBatteries(env, d.owner)) {
        // E1.931: an IR Fire Mission places no AR; its Observer fires the IR instead.
        if (actingIllegal(env, d.owner, def.id) || obaStep(env, def.id) !== 'ar' || batteryState(env, def.id).ir) continue;
        for (const hex of mapHexes(env)) {
          out.push({ type: OBA_AR_ACTION, battery: def.id, hex });
          // A Rocket OBA AR is always for its HE FFE:1 (C1.9): no separate direct choice.
          if (isRocket(def)) continue;
          for (const direct of MISSION_TYPES) if (!preRegDirectIllegal(env, def, hex, direct) && !missionIllegal(env, def, direct)) out.push({ type: OBA_AR_ACTION, battery: def.id, hex, direct });
        }
      }
      return out;
    },
    validate: (env, a) => arIllegal(env, a.side, a.battery, a.hex) ?? (a.direct !== undefined && isRocket(obaBattery(env, a.battery)!) ? missionIllegal(env, obaBattery(env, a.battery)!, a.direct) : null) ?? (a.direct !== undefined && !isRocket(obaBattery(env, a.battery)!) ? (missionIllegal(env, obaBattery(env, a.battery)!, a.direct) ?? preRegDirectIllegal(env, obaBattery(env, a.battery)!, a.hex, a.direct)) : null),
    resolve(ctx, a) {
      resolveAr(ctx, obaBattery(ctx, a.battery)!, a.hex, a.direct);
      if (ctx.state.decisions.at(-1)?.kind !== OBA_CANCEL_CHOICE_DECISION) reask(ctx, a.side);
    },
  });

  r.action<ObaCorrectAction>({
    type: OBA_CORRECT_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal(env, d) {
      const out: Omit<ObaCorrectAction, 'side' | 'decisionId'>[] = [];
      for (const def of batteriesDirectedBy(env, d.owner)) {
        for (const convert of [false, true]) {
          if (correctIllegal(env, d.owner, def.id, null, convert)) continue;
          for (const hex of mapHexes(env)) {
            if (correctIllegal(env, d.owner, def.id, hex, convert)) continue;
            if (!convert) out.push({ type: OBA_CORRECT_ACTION, battery: def.id, hex });
            else for (const mission of MISSION_TYPES) if (!convertMissionIllegal(env, def, mission)) out.push({ type: OBA_CORRECT_ACTION, battery: def.id, hex, convert: true, mission });
          }
        }
      }
      return out;
    },
    validate: (env, a) => correctIllegal(env, a.side, a.battery, a.hex, !!a.convert) ?? (a.convert ? convertMissionIllegal(env, obaBattery(env, a.battery)!, a.mission ?? 'he') : null),
    resolve(ctx, a) {
      resolveCorrect(ctx, obaBattery(ctx, a.battery)!, a.hex, a.convert ? ((a.mission ?? 'he') as ObaMissionType) : null);
      if (ctx.state.decisions.at(-1)?.kind !== OBA_CANCEL_CHOICE_DECISION) reask(ctx, a.side);
    },
  });

  r.action<BatteryAction>({
    type: OBA_LEAVE_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal: (env, d) => obaBatteries(env, d.owner).filter((b) => !leaveIllegal(env, d.owner, b.id)).map((b) => ({ type: OBA_LEAVE_ACTION, battery: b.id })),
    validate: (env, a) => leaveIllegal(env, a.side, a.battery),
    resolve(ctx, a) {
      const st = batteryState(ctx, a.battery);
      setStep(ctx, a.battery, 'done');
      ctx.emit(OBA_LEFT_EVENT, { battery: a.battery, side: a.side, what: st.sr ? 'sr' : 'ffe' });
      if (!st.sr && st.ffe) obaFfeDue(ctx, a.battery);
      reask(ctx, a.side);
    },
  });

  r.action<ObaConvertAction>({
    type: OBA_CONVERT_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal: (env, d) => obaBatteries(env, d.owner).flatMap((b) => MISSION_TYPES.filter((m) => !convertIllegal(env, d.owner, b.id, m)).map((mission) => ({ type: OBA_CONVERT_ACTION, battery: b.id, mission }))),
    validate: (env, a) => convertIllegal(env, a.side, a.battery, a.mission ?? 'he'),
    resolve(ctx, a) {
      const def = obaBattery(ctx, a.battery)!;
      const st = batteryState(ctx, a.battery);
      const fromC = obaStep(ctx, a.battery) === 'ffeC';
      const at = fromC ? st.ffe!.at : st.sr!;
      setStep(ctx, a.battery, 'done');
      // C1.21: Converting takes an extra chit for an un-Known enemy in/adjacent to it.
      if (extraDraw(ctx, def, at, 'convert')) placeFfe(ctx, def, at, fromC ? 'ffeC' : 'sr', (a.mission ?? 'he') as ObaMissionType);
      reask(ctx, a.side);
    },
  });

  r.action<BatteryAction>({
    type: OBA_CANCEL_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal: (env, d) => obaBatteries(env, d.owner).filter((b) => !cancelIllegal(env, d.owner, b.id)).map((b) => ({ type: OBA_CANCEL_ACTION, battery: b.id })),
    validate: (env, a) => cancelIllegal(env, a.side, a.battery),
    resolve(ctx, a) {
      const st = batteryState(ctx, a.battery);
      if (st.sr) {
        // C1.336: the SR comes off; the Fire Mission goes on and an AR may be placed (Q&A: he need not).
        save(ctx, a.battery, { ...clearMission(ctx, a.battery, st, 'cancelled'), step: { at: obaStamp(ctx), kind: 'ar' } });
      } else {
        // C1.337, C1.35: the FFE comes off, the Fire Mission ends; Access must be regained in a later phase.
        const next = clearMission(ctx, a.battery, st, 'cancelled');
        delete next.access;
        ctx.emit(OBA_CANCELLED_EVENT, { battery: a.battery, side: a.side, why: 'voluntary' });
        save(ctx, a.battery, { ...next, step: { at: obaStamp(ctx), kind: 'done' } });
      }
      reask(ctx, a.side);
    },
  });

  r.action<BatteryAction>({
    type: OBA_FFEC_SR_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal: (env, d) => obaBatteries(env, d.owner).filter((b) => !ffeCSrIllegal(env, d.owner, b.id)).map((b) => ({ type: OBA_FFEC_SR_ACTION, battery: b.id })),
    validate: (env, a) => ffeCSrIllegal(env, a.side, a.battery),
    resolve(ctx, a) {
      // C1.341: the FFE:C is replaced by a SR, which may be Corrected or left where it is.
      const st = batteryState(ctx, a.battery);
      const at = st.ffe!.at;
      const next = clearMission(ctx, a.battery, st, 'ffeCToSr');
      save(ctx, a.battery, { ...next, sr: at, srAccurate: true, step: { at: obaStamp(ctx), kind: 'srAfterFfeC' } });
      ctx.emit(OBA_SR_EVENT, { battery: a.battery, side: a.side, at, accurate: true, fromFfeC: true });
      reask(ctx, a.side);
    },
  });

  r.action<BatteryAction>({
    type: OBA_FFEC_REMOVE_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal: (env, d) => obaBatteries(env, d.owner).filter((b) => !ffeCIllegal(env, d.owner, b.id)).map((b) => ({ type: OBA_FFEC_REMOVE_ACTION, battery: b.id })),
    validate: (env, a) => ffeCIllegal(env, a.side, a.battery),
    resolve(ctx, a) {
      // C1.343: the FFE:C comes off; an AR (followed by a SR) may be placed.
      const st = batteryState(ctx, a.battery);
      save(ctx, a.battery, { ...clearMission(ctx, a.battery, st, 'ffeCRemoved'), step: { at: obaStamp(ctx), kind: 'ar' } });
      reask(ctx, a.side);
    },
  });

  // C1.3: the opponent's option, when the AR finds no LOS, to Cancel the current Fire Mission.
  r.action<ObaCancelMissionAction>({
    type: OBA_CANCEL_MISSION_ACTION,
    decisionKinds: [OBA_CANCEL_CHOICE_DECISION],
    legal: () => [
      { type: OBA_CANCEL_MISSION_ACTION, cancel: true },
      { type: OBA_CANCEL_MISSION_ACTION, cancel: false },
    ],
    resolve(ctx, a, d: Decision) {
      const id = String(d.data?.['battery']);
      const def = obaBattery(ctx, id)!;
      ctx.popDecision(d.id);
      if (a.cancel) {
        const next = clearMission(ctx, id, batteryState(ctx, id), 'opponent');
        delete next.access;
        save(ctx, id, next);
      }
      ctx.emit(OBA_CANCELLED_EVENT, { battery: id, side: def.side, why: a.cancel ? 'opponent' : 'kept', by: a.side });
    },
  });
  r.autoResolver({ id: 'asl.oba.cancelChoice-timeout', decisionKind: OBA_CANCEL_CHOICE_DECISION, resolve: (_env, _d, reason) => (reason === 'timeout' ? { type: OBA_CANCEL_MISSION_ACTION, cancel: false } : null) });

  // A mandatory choice holds the side's attacks and the phase's end (C1.33, C1.34: "he must then attempt to perform one").
  const holding = (env: QueryEnv, side: SideId) => {
    if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return null;
    const b = pendingObaChoices(env, side)[0];
    if (b && batteryState(env, b.id).ffe?.mistaken) return `First Correct the Mistaken Attack's ${b.caliber}mm FFE toward the unit attacked or the original AR (ASLRB E7.62)`;
    return b ? `First choose what the Observer does with the battery's ${b.caliber}mm ${batteryState(env, b.id).sr ? 'SR' : 'FFE'} (ASLRB C1.33, C1.34)` : null;
  };
  r.contribute({ id: 'asl.oba.choiceFirst', query: 'fire.illegal', ref: 'ASLRB C1.33', apply: (v, { decl, side }, env) => v ?? holding(env, side ?? env.state.pieces[declFirers(env, decl)[0] ?? '']?.side ?? '') });
  r.contribute({ id: 'asl.oba.choiceFirstOrdnance', query: 'ordnance.illegal', ref: 'ASLRB C1.33', apply: (v, { side }, env) => v ?? holding(env, side) });
  r.contribute({ id: 'asl.oba.choiceFirstEnd', query: 'phase.endBlocked', ref: 'ASLRB C1.33', apply: (v, _c, env) => v ?? ((env.state.phase === 'PFPh' || env.state.phase === 'DFPh') ? holding(env, phaseOwner(env)) : null) });

  // E7.62: a Mistaken Attack's FFE not accurately placed waits, at the start of the next PFPh/DFPh of the side directing
  // it, for its Correction.
  r.on<{ phase: string }>({
    id: 'asl.oba.mistakenCorrect',
    event: 'turn.phaseStarted',
    handler(ctx, ev) {
      if (ev.payload.phase !== 'PFPh' && ev.payload.phase !== 'DFPh') return;
      for (const def of obaBatteries(ctx)) {
        const f = batteryState(ctx, def.id).ffe;
        if (!f?.mistaken?.correct || f.stage === 1 || f.stage === 'C' || phaseOwner(ctx) !== f.mistaken.by) continue;
        setStep(ctx, def.id, 'options');
      }
    },
  });

  // C1.334: the hexes in/adjacent to a FFE that hold a Known (to the Observer) enemy unit, recorded for its Fire Mission.
  r.afterAction({
    id: 'asl.oba.knownNearFfe',
    run(ctx) {
      for (const def of obaBatteries(ctx)) {
        const st = batteryState(ctx, def.id);
        if (!st.ffe || !st.contact) continue;
        const seen = knownHexesSeen(ctx, def, st.ffe.at);
        const known = [...new Set([...(st.ffe.known ?? []), ...seen])].sort();
        if (known.length !== (st.ffe.known ?? []).length) save(ctx, def.id, { ...st, ffe: { ...st.ffe, known } });
      }
    },
  });

  // C1.21: Access ends with a RPh in which the battery has a FFE:C onboard; C1.22: one still there without Contact is Cancelled.
  r.on<{ phase: string }>({
    id: 'asl.oba.ffeCAtRph',
    event: 'turn.phaseEnded',
    handler(ctx, ev) {
      if (ev.payload.phase !== 'RPh') return;
      for (const def of obaBatteries(ctx)) {
        const st = batteryState(ctx, def.id);
        // E12.77: a Creeping Barrage has no Access to keep: its FFE:C waits for its next PFPh (E12.73).
        if (st.ffe?.stage !== 'C' || st.ffe.creeping) continue;
        // E7.62: the opponent's one Fire Mission ends with it.
        if (st.ffe.mistaken) {
          save(ctx, def.id, clearMission(ctx, def.id, st, 'mistaken'));
          continue;
        }
        let next: BatteryState = { ...st };
        delete next.access;
        if (!st.contact) {
          next = clearMission(ctx, def.id, next, 'ffeCLapsed');
          ctx.emit(OBA_CANCELLED_EVENT, { battery: def.id, side: def.side, why: 'ffeC' });
        }
        save(ctx, def.id, next);
      }
    },
  });
}

/** C1.34: whether the Observer now sees the FFE:C's Blast Height (taken before the draw). */
export function seesFfeC(env: QueryEnv, def: ObaBatteryDef): boolean {
  const f = batteryState(env, def.id).ffe;
  return !!f && f.stage === 'C' && seesHeight(env, def, f.at, blastLevels(f.type));
}

/** C1.22: the Observer sees the onboard SR's/FFE's Blast Height. */
export function seesMissionHeight(env: QueryEnv, def: ObaBatteryDef): boolean {
  const st = batteryState(env, def.id);
  const at = st.sr ?? st.ffe?.at;
  return !!at && seesHeight(env, def, at, st.sr ? BLAST_HEIGHT : blastLevels(st.ffe?.type));
}

