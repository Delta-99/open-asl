import type { Action, Ctx, Decision, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOfLoc, levelOfLoc, locId, locOf, locationsOf, parseLoc, type LocId } from '../common/location';
import { GEO, columnLabel, type BoardPlacement } from '../common/map';
import { byId, defOf, isVehicleDef, isWeaponDef, statics, swHeldBy } from '../common/pieces';
import { isFortified, fortifiedRevealed, revealFortified } from '../sk1/fortified';
import { P as MP, type CasualtyFn, type CheckDrm, type CheckGroupFn, type CheckOutcome, type FlushFn } from '../sk1/morale';
import { T, pieceOf, setTags } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { revealUnit } from '../sk2/hip';
import { isHidden } from '../sk2/status';
import { applyVehicleEffect, crewTakesResult } from '../sk3/vehicleStatus';
import { markBurning } from './vehicleKills';
import { vulnerablePrcOf } from './prc';
import { bailOutIfForced } from './riders';
import { isCe, isWreck, vehicle } from '../sk3/status';
import { dropConcealment } from '../sk4/concealment';
import { isConcealed } from '../sk4/status';
import { czAt, isDummyStack, removeDummyStack } from './concealment';
import { blazeAt, burnable, placeFlame } from './fire';
import { entrenchmentAt, fortificationsAt, pillboxAt, pillboxGray, removeFortification, revealFortification, type FortRecord } from './fortifications';
import { isBerserk, isHeroic } from './heatOfBattle';
import { eliminatePillbox } from './pillboxes';
import { rubbleAt, rubbleLocation } from './rubble';
import { placeShellhole, shellholeIllegal } from './shellholes';

import { isFactoryHex } from './factory';

/*
 * Bombardment (ASLRB C1.8–C1.823), invoked only by SSR (or DYO purchase): "the artillery softening-up process conducted
 * prior to a set-piece attack".
 *
 * - **When** (C1.81 "after setup but prior to the start of play"; the SOP's "Conduct all allowed Bombardments" after "?"
 *   placement and the Sniper counters): a `sk1.scenario.begin` step inside the Sniper's and the Bore Sighting's.
 * - **Area** (C1.81): the firer chooses "an entire mapboard (hexrows A-GG) or two adjacent halfboards (hexrows A-Q/Q-GG)".
 *   Two halfboards of one board are that board; so a two-halfboard area spans two boards that butt: side by side, the
 *   left board's east half and the right board's west half; one above the other, the two west halves or the two east
 *   halves (a board turned 180° has its printed A-Q half on its east). A hex counts by every board name it has (two butted
 *   half hexes are one hex). "Including all friendly units present in that designated area."
 * - **Spared** (C1.81 + EX): six dr, the last three +6; every hex of the area whose numerical coordinate is a Final dr is
 *   immune; a Final dr of 10 also spares coordinate 0; a Final dr over 10 spares nothing. A hex with two names is spared
 *   when either coordinate is. The attacked hexes are every other hex of the area: they never depend on what is in them
 *   (Q&A to C1.81: a hex with a building, bridge or Fortification takes its MC whether occupied or not).
 * - **Effects**, hex by hex in this order (C1.822: terrain "before any of its occupants"; C1.821: a vehicle "before its
 *   occupants"; the rest is the owner's to order, Q&A to C1.82):
 *   1. Terrain (C1.822): each building hex a NMC, wooden 8, stone 9, +1 when Completely Fortified, never a Factory;
 *      failed by k: k levels from the top rubbled (occupants of a rubbled level eliminated, Falling Rubble, B24.12). A
 *      pillbox NMC, brown 10, grey 11: failed, it is destroyed with everything in it (as a rubbled level's occupants;
 *      `eliminatePillbox`, as B30.92). Wire, roadblock and every minefield counter ML 9, eliminated on failure; a hidden
 *      one's DR and loss are its owner's alone (no bridges or sangars are in play).
 *   2. Vehicles (C1.821): a NMC, unarmored 6, Open-Topped or all AF ≤ 4: 8, other 9; no Pin, no TEM. Failed by one:
 *      Immobilized; by two: eliminated, "and a destroyed vehicle's PRC must roll for Survival (D5.6/D6.9)" (the wreck's
 *      Crew Survival DR, `asl/vehicleKills.ts`); "A vehicle failing a MC by ≥ three results in a burning wreck": its PRC
 *      are eliminated with no Survival DR (C7.6). Then a CE crew, a Vulnerable PRC, takes the 2MC.
 *   3. Personnel (C1.82): a 2MC with the Location's TEM as a negative DRM (+1 woods for Air Bursts; -4 an entrenchment,
 *      B27.3's TEM vs OBA; -3 an entrenchment in woods; a building's or pillbox's TEM; never B23.32's +1 per level above);
 *      leadership, ELR and Heat of Battle as for any MC; an Original doubles < 12 with a failure: Casualty Reduction as
 *      well; an Original 12 per A10.31; a broken unit is DM (Q&A to C1.82, by the break itself). A hidden or concealed unit
 *      that breaks or pins is revealed; one that passes keeps its HIP/"?" (no LOS exists before play). A Dummy stack: ML 7,
 *      a failed MC or Pin eliminates it (Q&A to A12.14).
 *   4. SW and Guns (C1.821): NMC 7 for each unpossessed one, and for each possessed by a unit that failed its MC or was
 *      Casualty Reduced; failed by one malfunctioned, by two eliminated.
 *   A HIP Fortification's TEM (and a Fortified Location's +1) is claimed after the DR, only when it changes the result,
 *   and is revealed then (Q&A to A12.121 & C1.82). The firer's own units in the area: Morale Level -1 (C1.54).
 *   The DRs of hidden and concealed units and of hidden Fortifications are rolled secretly for their owner: the table
 *   records them on the side record (Q&A to C1.82); the other side learns what the results reveal.
 * - **Fire/Shellholes** (C1.823 as amended): any Bombardment MC DR of an Original 12 places a shellhole or a Flame at the
 *   Base Level of the hex, whichever is legal; both: dr ≤ 3 shellhole, ≥ 4 Flame; at most one per hex.
 * Horses, Motorcycles and Boats (C1.82, C1.821) are not in the counter set. CH are NA: no Critical Hit DR exists here.
 */

export const BOMBARD_MODULE = 'bombardment';
export const BOMBARD_EXT = 'asl.bombard';
export const BOMBARD_DECISION = 'asl.bombard.area';
export const BOMBARD_ACTION = 'asl.bombard';
export const BOMBARD_AREA_EVENT = 'asl.bombard.area';
export const BOMBARD_SPARED_EVENT = 'asl.bombard.spared';
export const BOMBARD_FIRE_EVENT = 'asl.bombard.fire';
export const BOMBARD_CHECK_EVENT = 'asl.bombard.check';
export const BOMBARD_DONE_EVENT = 'asl.bombard.done';

export interface BombardParams {
  /** The side that fires the Bombardment. */
  firer: SideId;
  /** The boards the card allows it on (all the scenario's by default). */
  boards?: string[];
}

export type Half = 'all' | 'west' | 'east';
/** One designable Bombardment area: a whole board, or two printed halfboards of butting boards (west = A-Q, east = Q-GG). */
export interface BombardArea {
  id: string;
  parts: { board: string; half: Half }[];
}

export interface BombardState {
  area?: string;
  /** The area's hexes, then the spared and attacked ones (C1.81). */
  hexes?: HexId[];
  spared?: HexId[];
  attacked?: HexId[];
  /** The six dr, their Final values and the spared coordinates. */
  dr?: number[];
  coords?: number[];
  /** Set while the Bombardment is resolved (C1.54's Morale -1 for the firer's units in it). */
  active?: true;
  done?: true;
}

export type BombardAction = Action & { type: typeof BOMBARD_ACTION; area: string };

/** What one non-Personnel Bombardment MC rolled (C1.821, C1.822, A12.14): `secret` is the owner when hidden from the other side. */
export interface BombardCheck {
  hex: HexId;
  what: 'building' | 'pillbox' | 'wire' | 'roadblock' | 'mines' | 'vehicle' | 'weapon' | 'dummy';
  piece?: PieceId;
  side?: SideId;
  dr: [number, number];
  drm: number;
  ml: number;
  /** By how much it failed (0: passed). */
  failedBy: number;
  /** passed, rubbled (a building, from `level` up: C1.822), destroyed (a pillbox), eliminated, immobilized or malfunctioned. */
  outcome: 'passed' | 'rubbled' | 'destroyed' | 'eliminated' | 'immobilized' | 'malfunctioned';
  /** A rubbled building's lowest level rubbled (0: the whole building). */
  level?: number;
  secret?: SideId;
}

export const bombardParams = (env: QueryEnv): BombardParams | null => {
  const s = statics(env).scenario.ssr.find((x) => x.module === BOMBARD_MODULE);
  return s ? ((s.params ?? {}) as unknown as BombardParams) : null;
};
export const bombardState = (env: QueryEnv): BombardState => (env.state.ext[BOMBARD_EXT] as BombardState | undefined) ?? {};

// ---------------------------------------------------------------- the area (C1.81)

const placements = (env: QueryEnv): BoardPlacement[] =>
  statics(env).scenario.boards.map((b) => {
    const [x, y] = b.position.split(',').map(Number) as [number, number];
    return { board: b.board, x, y, ...(b.rotation ? { rotation: b.rotation } : {}) };
  });

/** The printed halves of a board on its physical east and west (a board turned 180° has A-Q on its east). */
const physical = (b: BoardPlacement, side: 'west' | 'east'): Half => (b.rotation === 180 ? (side === 'west' ? 'east' : 'west') : side);

/** Every area the firer may designate (C1.81): each whole board, and each pair of adjacent halfboards of butting boards. */
export function bombardAreas(env: QueryEnv): BombardArea[] {
  const p = bombardParams(env);
  const boards = placements(env).filter((b) => !p?.boards || p.boards.includes(b.board));
  const out: BombardArea[] = boards.map((b) => ({ id: b.board, parts: [{ board: b.board, half: 'all' as const }] }));
  for (const a of boards) {
    for (const b of boards) {
      if (a.board >= b.board) continue;
      const pairs: [Half, Half][] = [];
      if (a.y === b.y && Math.abs(a.x - b.x) === 1) {
        const [l, r] = a.x < b.x ? [a, b] : [b, a];
        const pair: [Half, Half] = [physical(l, 'east'), physical(r, 'west')];
        pairs.push(l === a ? pair : [pair[1], pair[0]]);
      } else if (a.x === b.x && Math.abs(a.y - b.y) === 1) {
        for (const side of ['west', 'east'] as const) pairs.push([physical(a, side), physical(b, side)]);
      }
      for (const [ha, hb] of pairs) out.push({ id: `${a.board}.${ha}+${b.board}.${hb}`, parts: [{ board: a.board, half: ha }, { board: b.board, half: hb }] });
    }
  }
  return out;
}

const HALF_COLS: Record<Half, [number, number]> = { all: [0, GEO.columns - 1], west: [0, 16], east: [16, GEO.columns - 1] };

/** The hexes of an area with each one's coordinates on the boards it is in the area by (A2.2: the hex's number). */
export function areaCoords(env: QueryEnv, area: BombardArea): Map<HexId, Set<number>> {
  const map = statics(env).map;
  const out = new Map<HexId, Set<number>>();
  for (const part of area.parts) {
    const [c0, c1] = HALF_COLS[part.half];
    for (let c = c0; c <= c1; c++) {
      for (let n = c % 2 === 0 ? 1 : 0; n <= GEO.rows; n++) {
        const h = map.hex(`${part.board}${columnLabel(c)}${n}`);
        if (!h || map.isHidden?.(h.id)) continue;
        const set = out.get(h.id) ?? new Set<number>();
        set.add(n);
        out.set(h.id, set);
      }
    }
  }
  return out;
}
export const areaHexes = (env: QueryEnv, area: BombardArea): HexId[] => [...areaCoords(env, area).keys()].sort();
export const bombardArea = (env: QueryEnv, id: string): BombardArea | undefined => bombardAreas(env).find((a) => a.id === id);

/** C1.81: the coordinates the six Final dr spare: each Final dr ≤ 10, and 0 with a Final dr of 10. */
export function sparedCoords(finals: number[]): number[] {
  const out = new Set(finals.filter((f) => f <= 10));
  if (finals.includes(10)) out.add(0);
  return [...out].sort((a, b) => a - b);
}

/** Why the side may not designate this area now (C1.81), or null. */
export function bombardIllegal(env: QueryEnv, side: SideId, id: string): string | null {
  const p = bombardParams(env);
  if (!p || bombardState(env).done) return 'No Bombardment is due (ASLRB C1.8)';
  if (p.firer !== side) return 'The other side fires the Bombardment (ASLRB C1.8)';
  if (!bombardArea(env, id)) return 'A Bombardment covers an entire mapboard or two adjacent halfboards (ASLRB C1.81)';
  return null;
}

function askBombardment(ctx: Ctx): boolean {
  const p = bombardParams(ctx);
  if (!p || bombardState(ctx).done || !bombardAreas(ctx).length) return false;
  ctx.pushDecision({ kind: BOMBARD_DECISION, owner: p.firer, deadlineClass: 'turn', data: {} });
  return true;
}

// ---------------------------------------------------------------- the effects (C1.82-C1.823)

/** Whether the other side may not see this piece (hidden, concealed, or beneath a "?"). */
const unseen = (env: QueryEnv, p: Piece): boolean => {
  if (isHidden(p) || isConcealed(p)) return true;
  const loc = locOf(env.state, p);
  return !!loc && czAt(env, loc, p.side).length > 0;
};

const ml = (env: QueryEnv, p: Piece): number => {
  const d = vehicle(env, p)!;
  if (d.unarmored) return 6;
  const all = [d.af.hull.front, d.af.hull.side, d.af.hull.rear, d.af.turret.front, d.af.turret.side, d.af.turret.rear];
  return d.openTopped || all.every((x) => x <= 4) ? 8 : 9;
};

/**
 * The DRM of a Location's TEM on a Bombardment MC (C1.82): negative, but +1 in woods (Air Bursts); an entrenchment's -4
 * (B27.3); a pillbox's NCA; a Fortified Location's -1; never B23.32's levels above. A hidden Fortification's part is a
 * secret DRM, claimed (and revealed) only when it changes the result (Q&A to A12.121 & C1.82).
 */
export function bombardTemDrm(env: QueryEnv, loc: LocId, unit?: Piece): CheckDrm[] {
  const hex = hexOfLoc(loc);
  const out: CheckDrm[] = [];
  if (parseLoc(loc).sub === 'pb') {
    const pb = pillboxAt(env, hex);
    if (pb?.pillbox) out.push(fortDrm(pb, -pb.pillbox.nca, `-${pb.pillbox.nca} pillbox TEM (Bombardment, ASLRB C1.82)`));
    return out;
  }
  const t = terrainOf(env, loc);
  if (t.airBursts) out.push({ id: 'bombard.airBurst', drm: 1, label: '+1 woods: Air Bursts (Bombardment, ASLRB C1.82)' });
  else {
    const tem = env.query('hex.tem', { hex: loc }, 0);
    if (tem > 0) out.push({ id: 'bombard.tem', drm: -tem, label: `-${tem} TEM (Bombardment, ASLRB C1.82)` });
  }
  // C1.82: "A -2 DRM applies if in Marsh."
  if (t.id === 'marsh') out.push({ id: 'bombard.marsh', drm: -2, label: '-2 Marsh (Bombardment, ASLRB C1.82)' });
  if (isFortified(env, loc)) {
    const d: CheckDrm = { id: 'bombard.fortified', drm: -1, label: '-1 Fortified Location (Bombardment, ASLRB B23.9, C1.82)' };
    if (!fortifiedRevealed(env, loc)) d.secret = (ctx) => revealFortified(ctx, loc, 'fire');
    out.push(d);
  }
  if (unit?.loc.kind === 'hex' && unit.loc.pos?.ent) {
    const c = entrenchmentAt(env, hex);
    out.push(c ? fortDrm(c, -4, '-4 entrenchment TEM vs OBA (Bombardment, ASLRB B27.3, C1.82)') : { id: 'bombard.ent', drm: -4, label: '-4 entrenchment TEM vs OBA (Bombardment, ASLRB B27.3, C1.82)' });
  }
  return out;
}
function fortDrm(c: FortRecord, drm: number, label: string): CheckDrm {
  return { id: `bombard.${c.kind}`, drm, label, ...(c.hidden && !c.revealed ? { secret: (ctx: Ctx) => revealFortification(ctx, c.id, 'tem') } : {}) };
}

/** C1.54: the firer's own units within the Bombardment have their Morale Level lowered by one (not heroic or berserk ones). */
function friendlyMinus(env: QueryEnv, p: Piece): boolean {
  const st = bombardState(env);
  const firer = bombardParams(env)?.firer;
  if (!st.active || p.side !== firer || p.loc.kind !== 'hex') return false;
  if (isHeroic(p) || isBerserk(p)) return false;
  return (st.attacked ?? []).includes(p.loc.hex);
}

/** One NMC DR of a non-Personnel thing (C1.821, C1.822, A12.14). Returns the Original dice and by how much it failed. */
function nmc(ctx: Ctx, c: Omit<BombardCheck, 'dr' | 'failedBy' | 'outcome'>, label: string, outcome: (failedBy: number) => BombardCheck['outcome']): { dice: [number, number]; failedBy: number } {
  const roll = ctx.roll(`Bombardment ${label} (ASLRB C1.82)`, 2, c.secret ? { secret: c.secret } : undefined);
  const dice = roll.dice as [number, number];
  const failedBy = Math.max(0, dice[0] + dice[1] + c.drm - c.ml);
  ctx.emit(BOMBARD_CHECK_EVENT, { ...c, dr: dice, failedBy, outcome: outcome(failedBy) } satisfies BombardCheck);
  return { dice, failedBy };
}

/** C1.822: a building hex's NMC, and the levels it loses. */
function buildingNmc(ctx: Ctx, hex: HexId): boolean {
  const h = statics(ctx).map.hex(hex);
  const levels = locationsOf(ctx, hex).filter((l) => !parseLoc(l).sub);
  const rb = rubbleAt(ctx, hex);
  if (!h?.terrain.startsWith('building') || rb?.from === 0) return false;
  const base = h.terrain === 'building-wood' ? 8 : 9;
  // "Completely Fortified building hexes [EXC: Factory] may increase their Morale Level by one": every Location fortified.
  const complete = !isFactoryHex(ctx, hex) && levels.every((l) => isFortified(ctx, l));
  const shown = complete && levels.every((l) => fortifiedRevealed(ctx, l));
  const roll = ctx.roll(`Bombardment NMC for the building in ${hex} (ASLRB C1.822)`, 2);
  const dice = roll.dice as [number, number];
  const total = dice[0] + dice[1];
  let mlv = shown ? base + 1 : base;
  // An unrevealed fortification is claimed only when it saves a level (the defender would, and it shows then).
  if (complete && !shown && total > base) {
    mlv = base + 1;
    revealFortified(ctx, levels[0]!, 'fire');
  }
  const failedBy = Math.max(0, total - mlv);
  const top = rb ? rb.from - 1 : Math.max(...levels.map(levelOfLoc));
  ctx.emit(BOMBARD_CHECK_EVENT, { hex, what: 'building', dr: dice, drm: 0, ml: mlv, failedBy, outcome: failedBy ? 'rubbled' : 'passed', ...(failedBy ? { level: Math.max(0, top - failedBy + 1) } : {}) } satisfies BombardCheck);
  if (failedBy) rubbleLocation(ctx, locId(hex, Math.max(0, top - failedBy + 1)), { by: 'bombardment' });
  return total === 12;
}

/** C1.822: a pillbox, Wire, roadblock and minefield counters of the hex. */
function fortNmcs(ctx: Ctx, hex: HexId): boolean {
  let twelve = false;
  for (const c of [...fortificationsAt(ctx, hex)].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const secret = c.hidden && !c.revealed ? c.side : undefined;
    if (c.kind === 'pillbox' && c.pillbox) {
      const r = nmc(ctx, { hex, what: 'pillbox', side: c.side, drm: 0, ml: pillboxGray(c.pillbox) ? 11 : 10, ...(secret ? { secret } : {}) }, `NMC for the pillbox in ${hex}`, (f) => (f ? 'destroyed' : 'passed'));
      twelve ||= r.dice[0] + r.dice[1] === 12;
      if (r.failedBy) eliminatePillbox(ctx, c, 'a failed Bombardment NMC (ASLRB C1.822)');
    } else if (c.kind === 'wire' || c.kind === 'roadblock' || c.kind === 'mines') {
      const r = nmc(ctx, { hex, what: c.kind, side: c.side, drm: 0, ml: 9, ...(secret ? { secret } : {}) }, `NMC for the ${c.kind === 'mines' ? 'minefield' : c.kind} in ${hex}`, (f) => (f ? 'eliminated' : 'passed'));
      twelve ||= r.dice[0] + r.dice[1] === 12;
      if (r.failedBy) removeFortification(ctx, c.id, 'a failed Bombardment NMC (ASLRB C1.822)');
    }
  }
  return twelve;
}

/** C1.821: each vehicle's NMC, then its CE crew's 2MC (a Vulnerable PRC, C1.82). */
function vehicleNmcs(ctx: Ctx, hex: HexId): boolean {
  let twelve = false;
  const vehicles = Object.values(ctx.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex && isVehicleDef(defOf(ctx, p)) && !isWreck(p))
    .sort(byId);
  for (const v of vehicles) {
    const secret = unseen(ctx, v) ? v.side : undefined;
    const minus = friendlyMinus(ctx, v) ? 1 : 0;
    const r = nmc(ctx, { hex, what: 'vehicle', piece: v.id, side: v.side, drm: minus, ml: ml(ctx, v), ...(secret ? { secret } : {}) }, `NMC for ${v.id}`, (f) => (f >= 2 ? 'eliminated' : f === 1 ? 'immobilized' : 'passed'));
    twelve ||= r.dice[0] + r.dice[1] === 12;
    if (r.failedBy >= 3) markBurning(ctx, { vehicle: v.id, rule: 'bombardment', dr: r.dice[0] + r.dice[1] + minus, limit: ml(ctx, v) });
    if (r.failedBy >= 2) applyVehicleEffect(ctx, v.id, 'wreck', 'a failed Bombardment NMC (ASLRB C1.821)');
    else if (r.failedBy === 1) applyVehicleEffect(ctx, v.id, 'immobilized', 'a failed Bombardment NMC (ASLRB C1.821)');
    if (r.failedBy && secret) dropConcealment(ctx, [v.id], 'bombardment');
    const now = pieceOf(ctx, v.id);
    if (isWreck(now)) continue;
    const loc = locOf(ctx.state, now) ?? hex;
    const tem = bombardTemDrm(ctx, loc).reduce((n, x) => n + x.drm, 0);
    if (isCe(now))
      crewTakesResult(ctx, v.id, { kind: 'MC', n: 2 }, 'Bombardment (ASLRB C1.82)', false, (dice) => {
        twelve ||= dice[0]! + dice[1]! === 12;
        return tem + minus;
      });
    // Its other Vulnerable PRC (Passengers of an unarmored vehicle, Riders; D.8) take the same 2MC (C1.82); a Rider pinned or
    // broken Bails Out (D6.23).
    const prc = vulnerablePrcOf(ctx, v.id);
    if (prc.length) {
      ctx.proc<CheckGroupFn>(MP.checkGroup)(ctx, prc, { kind: 'MC', mod: 2 + tem + minus, reason: 'Bombardment (ASLRB C1.82)' });
      bailOutIfForced(ctx, prc, 'Bombardment (ASLRB C1.82)');
    }
  }
  return twelve;
}

/** C1.82: the Personnel of each Location, by side, and the SW/Guns of C1.821. */
function personnelMcs(ctx: Ctx, hex: HexId): boolean {
  let twelve = false;
  // C1.821: the weapons lying in the hex as the Bombardment falls; and those of each possessor that fails.
  const lying = Object.values(ctx.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex && isWeaponDef(defOf(ctx, p)))
    .map((p) => p.id)
    .sort();
  const weapons: PieceId[] = [...lying];
  const sides = [...new Set(Object.values(ctx.state.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex).map((p) => p.side))].sort();
  for (const loc of locationsOf(ctx, hex)) {
    for (const side of sides) {
      // A Dummy stack (A12.14): ML 7, one DR (its owner's alone), failed MC or Pin eliminates it.
      if (isDummyStack(ctx, loc, side)) {
        const drm = 2 + bombardTemDrm(ctx, loc).filter((x) => !x.secret).reduce((n, x) => n + x.drm, 0);
        const roll = ctx.roll('Bombardment 2MC for a "?" stack (ASLRB A12.14)', 2, { secret: side });
        const dice = roll.dice as [number, number];
        const final = dice[0] + dice[1] + drm;
        const failedBy = Math.max(0, final - 7);
        twelve ||= dice[0] + dice[1] === 12;
        ctx.emit(BOMBARD_CHECK_EVENT, { hex, what: 'dummy', side, dr: dice, drm, ml: 7, failedBy, outcome: final >= 7 ? 'eliminated' : 'passed', secret: side } satisfies BombardCheck);
        if (final >= 7) removeDummyStack(ctx, loc, side, 'bombardment');
        continue;
      }
      const units = Object.values(ctx.state.pieces)
        .filter((p) => p.side === side && p.loc.kind === 'hex' && locOf(ctx.state, p) === loc && !isVehicleDef(defOf(ctx, p)) && ['squad', 'hs', 'crew', 'leader'].includes(defOf(ctx, p).kind))
        .sort(byId);
      if (!units.length) continue;
      const held = new Map(units.map((u) => [u.id, swHeldBy(ctx.state, u.id).map((w) => w.id).sort()] as const));
      const secret = units.some((u) => unseen(ctx, u)) ? side : undefined;
      const dice = new Map<PieceId, readonly number[]>();
      const outcomes = ctx.proc<CheckGroupFn>(MP.checkGroup)(
        ctx,
        units.map((u) => u.id),
        {
          kind: 'MC',
          mod: 2,
          reason: 'Bombardment (ASLRB C1.82)',
          ...(secret ? { secret } : {}),
          modAfterRoll: (d, unit) => {
            dice.set(unit, d);
            return bombardTemDrm(ctx, loc, ctx.state.pieces[unit]);
          },
        },
      );
      for (const u of units) {
        const d = dice.get(u.id);
        const out: CheckOutcome | undefined = outcomes[u.id];
        if (!d || !out) continue;
        if (d[0]! + d[1]! === 12) twelve = true;
        // "each Personnel unit whose MC DR is Original Doubles < 12 suffers Casualty Reduction if it also fails that MC".
        const failed = out === 'broken' || out === 'stepReduced';
        if (failed && d[0] === d[1] && d[0]! + d[1]! < 12 && ctx.state.pieces[u.id]?.loc.kind === 'hex') {
          ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, u.id, 'Bombardment: Original doubles on a failed MC (ASLRB C1.82)');
        }
        const after = ctx.state.pieces[u.id];
        // "Hidden/concealed Personnel that break or become pinned must be completely revealed regardless of enemy LOS".
        if (after?.loc.kind === 'hex' && out !== 'passed') {
          if (isHidden(after)) revealUnit(ctx, u.id, 'bombardment');
          if (isConcealed(pieceOf(ctx, u.id))) dropConcealment(ctx, [u.id], 'bombardment');
        }
        if (out !== 'passed' && out !== 'pinned') weapons.push(...(held.get(u.id) ?? []).filter((w) => !weapons.includes(w)));
      }
    }
  }
  ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
  // C1.821: the weapons' NMC 7: failed by one malfunctioned, by two eliminated.
  for (const w of weapons.sort()) {
    const p = ctx.state.pieces[w];
    if (!p || p.loc.kind === 'eliminated' || p.loc.kind === 'offboard') continue;
    const secret = (p.loc.kind === 'held' ? unseen(ctx, pieceOf(ctx, p.loc.by)) : unseen(ctx, p)) ? p.side : undefined;
    const r = nmc(ctx, { hex, what: 'weapon', piece: w, side: p.side, drm: 0, ml: 7, ...(secret ? { secret } : {}) }, `NMC for ${w}`, (f) => (f >= 2 ? 'eliminated' : f === 1 ? 'malfunctioned' : 'passed'));
    twelve ||= r.dice[0] + r.dice[1] === 12;
    if (r.failedBy >= 2) ctx.emit('piece.eliminated', { id: w, reason: 'a failed Bombardment NMC (ASLRB C1.821)' });
    else if (r.failedBy === 1 && !p.tags[T.malf]) setTags(ctx, w, { [T.malf]: true });
  }
  return twelve;
}

/** C1.823 (as amended): an Original 12 in the hex places a shellhole or a Flame at its Base Level. */
function fireOrShellhole(ctx: Ctx, hex: HexId) {
  const shell = !shellholeIllegal(ctx, hex);
  const flame = burnable(ctx, hex) && !blazeAt(ctx, hex);
  if (!shell && !flame) return;
  const pickShell = shell && flame ? ctx.roll(`Bombardment shellhole/Flame dr in ${hex} (ASLRB C1.823)`, 1).total <= 3 : shell;
  if (pickShell) placeShellhole(ctx, hex, 'bombardment');
  else placeFlame(ctx, hex, { kindledBy: null, source: 'bombardment' });
}

/** The whole Bombardment, once its area is designated (C1.81-C1.823). */
export function resolveBombardment(ctx: Ctx, firer: SideId, area: BombardArea) {
  const coords = areaCoords(ctx, area);
  const hexes = [...coords.keys()].sort();
  ctx.emit(BOMBARD_AREA_EVENT, { firer, area: area.id, parts: area.parts, hexes });
  const dr = Array.from({ length: 6 }, (_, i) => ctx.roll(`Bombardment dr ${i + 1} (ASLRB C1.81)`, 1).total);
  const finals = dr.map((d, i) => (i >= 3 ? d + 6 : d));
  const spare = sparedCoords(finals);
  const spared = hexes.filter((h) => [...coords.get(h)!].some((n) => spare.includes(n)));
  const attacked = hexes.filter((h) => !spared.includes(h));
  ctx.emit(BOMBARD_SPARED_EVENT, { firer, dr, finals, coords: spare, spared, attacked });
  ctx.emit(BOMBARD_FIRE_EVENT, { firer, attacked });
  for (const hex of attacked) {
    if (ctx.state.result) break;
    let twelve = buildingNmc(ctx, hex);
    twelve = fortNmcs(ctx, hex) || twelve;
    twelve = vehicleNmcs(ctx, hex) || twelve;
    twelve = personnelMcs(ctx, hex) || twelve;
    if (twelve) fireOrShellhole(ctx, hex);
  }
  ctx.emit(BOMBARD_DONE_EVENT, { firer, attacked });
}

export const aslBombardmentModule: RuleModule = {
  id: 'asl.bombardment',
  ref: 'ASLRB C1.8-C1.823, C1.54, B2.1',
  summary: 'Pre-game Bombardment (SSR/DYO): the firer picks a board or two adjacent halfboards; six dr spare rows; every other hex takes the terrain, vehicle, Personnel and SW/Gun checks of C1.82.',
  requires: ['sk1.scenario', 'sk1.morale', 'asl.rubble', 'asl.fire', 'asl.fortifications', 'asl.shellholes'],
  install(r) {
    const write = (d: { ext: Record<string, unknown> }, f: (st: BombardState) => BombardState) => {
      d.ext[BOMBARD_EXT] = f((d.ext[BOMBARD_EXT] as BombardState | undefined) ?? {});
    };
    r.event<{ area: string; hexes: HexId[] }>({ type: BOMBARD_AREA_EVENT, apply: (d, p) => write(d, (st) => ({ ...st, area: p.area, hexes: p.hexes })) });
    r.event<{ dr: number[]; coords: number[]; spared: HexId[]; attacked: HexId[] }>({
      type: BOMBARD_SPARED_EVENT,
      apply: (d, p) => write(d, (st) => ({ ...st, dr: p.dr, coords: p.coords, spared: p.spared, attacked: p.attacked })),
    });
    r.event({ type: BOMBARD_FIRE_EVENT, apply: (d) => write(d, (st) => ({ ...st, active: true })) });
    r.event({
      type: BOMBARD_DONE_EVENT,
      apply: (d) =>
        write(d, (st) => {
          const next: BombardState = { ...st, done: true };
          delete next.active;
          return next;
        }),
    });
    r.event<BombardCheck>({ type: BOMBARD_CHECK_EVENT, apply() {} });
    // A hidden thing's check is its owner's alone (C1.822: "noted on the owner's side record").
    r.redact({ id: 'asl.bombard.check.redact', events: [BOMBARD_CHECK_EVENT], redactEvent: (ev, viewer) => ((ev.payload as BombardCheck).secret && (ev.payload as BombardCheck).secret !== viewer ? null : ev) });

    // After "?" placement, the Sniper counters and Bore Sighting; before the first RPh (the SOP's "Conduct all allowed
    // Bombardments"). This module is installed inside the Sniper's and the Bore Sighting's steps.
    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
      if (askBombardment(ctx)) return;
      next?.(ctx);
    });

    r.action<BombardAction>({
      type: BOMBARD_ACTION,
      decisionKinds: [BOMBARD_DECISION],
      legal: (env, d) => bombardAreas(env).map((a) => ({ type: BOMBARD_ACTION, area: a.id })).filter((a) => !bombardIllegal(env, d.owner, a.area)),
      validate: (env, a, d) => bombardIllegal(env, d.owner, a.area),
      resolve(ctx, a, d: Decision) {
        ctx.popDecision(d.id);
        resolveBombardment(ctx, d.owner, bombardArea(ctx, a.area)!);
        if (ctx.state.result || ctx.state.decisions.length) return;
        ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx);
      },
    });
    // A firer whose time runs out bombards the first area the rule allows.
    r.autoResolver({
      id: 'asl.bombard.timeout',
      decisionKind: BOMBARD_DECISION,
      resolve: (env, _d, reason) => {
        if (reason !== 'timeout') return null;
        const a = bombardAreas(env)[0];
        return a ? { type: BOMBARD_ACTION, area: a.id } : null;
      },
    });

    // C1.54: "Each non-heroic, non-berserk unit ... has its Morale Level ... lowered by one while within the Blast Area of a
    // friendly HE/WP FFE or Bombardment."
    r.contribute({
      id: 'asl.bombard.friendlyMorale',
      query: 'unit.morale',
      ref: 'ASLRB C1.54',
      label: '-1 within a friendly Bombardment',
      when: ({ unit }, env) => !!env.state.pieces[unit] && friendlyMinus(env, env.state.pieces[unit]!),
      apply: (v) => v - 1,
    });
  },
};
