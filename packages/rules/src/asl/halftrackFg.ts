import type { Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import type { LocId } from '../common/location';
import { defOf, swHeldBy } from '../common/pieces';
import type { SwDef } from '../common/statics';
import { directorsOf, type FireDeclaration, type FireMode } from '../sk1/fire';
import { T, fireMarker, inherentOf, isGoodOrder, vehicleIfe } from '../sk1/status';
import { T3, isCe, isWreck, vehicle } from '../sk3/status';
import { vehicleMgOf } from '../sk3/vehicleMg';
import { isCarrier } from './carriers';
import { isHalftrackLike, passengerCe } from './halftracks';
import { prcVehicleOf } from './passengers';

/*
 * Fire Groups of vehicles and their PRC (ASLRB D6.64) and their direction (D6.65). Full ASL only: the Starter Kit's vehicle
 * MGs form a Fire Group only with each other and their MA's IFE (SK4 7.8), and no PRC exist there.
 * - D6.64: "The only vehicles (as opposed to Passengers/Riders) that may be part of a multi-unit FG are Carriers/armored
 *   halftracks, each of which must be CE and using its vehicular-mounted non-ordnance weapon(s) [EXC: FT, IFE] to qualify
 *   for that FG; such a FG may be composed of such Carriers/halftracks and/or Infantry/Cavalry." An armored halftrack is
 *   one with a Passenger capacity (Q&A [K33] to D6.6: an M16 is none). Q&A [K33] to D6.64: the next sentence "is an EXC to
 *   the first sentence's total prohibition against multi-unit FG by vehicles other than Carriers/armored-HT, thus allowing all
 *   vehicles to FG their non-ordnance (and non-FT/IFE) weapons with their Passengers"; a vehicle and its own PRC is not a
 *   multi-unit FG.
 * - "A Passenger may be part of a FG composed only of other Passengers/vehicular-mounted non-ordnance weapons, and only if
 *   all elements of that FG are on the same vehicle [EXC: CE halftrack Passengers may be part of a FG composed of other
 *   Carriers/halftracks (as above), and/or other Passengers of the same or another CE halftrack, and/or Infantry/Cavalry]."
 *   (Q&A [BRTG] to A7.51 & D6.64: an LVT's Passengers with its AAMG.)
 * - "AFV Riders may be part of a FG composed only of other Riders on the same vehicle and/or that vehicle's AAMG [EXC:
 *   Carrier Riders may be part of any FG that consists of (or includes) that Carrier's non-ordnance weapon(s)]."
 * - "The vehicle crew is always assumed to fire its own weapons; a player may not specify his Passengers to be CE and firing
 *   the armament of an otherwise BU halftrack": a BU halftrack's MGs qualify for no FG beyond its own.
 * - C13.24: an ATR "can be used against Personnel targets with one FP as Small Arms Fire (no To Hit DR is necessary and
 *   therefore it may be used as part of a FG ...)": the Carrier B's BATR Main Armament (British Vehicle Note Q) is a
 *   non-ordnance weapon of its Carrier here, joining as its MGs do.
 * - D6.65 and its Q&A: "a CE (or exposed) Armor Leader can direct the fire of his Passengers/other nearby units only if
 *   their FP is added to the non-ordnance FP of his halftrack to form a FG" (D3.44 "halftrack FG": his DRM on that IFT DR,
 *   `asl/armorLeaders.ts`); a leader on foot may direct a halftrack's MG attack (Q&A [K33] to A7.53 & D6.6); "a passenger
 *   leader can only direct the MG of an armored HT as part of a FG" (Q&A [K33] to D3.4 & D6.65; D6.65 "may not be used to
 *   direct the halftrack alone"), and not an LVT's AAMG with its Passengers (Q&A [BRTG] to A7.53, A10.7 & D6.65). So a leader
 *   directs vehicle MGs only of a CE armored halftrack or Carrier, the Passenger leader only with other Passengers' fire in
 *   the attack. The Passenger leader's other limits (CE, the halftrack's movement this phase) are `asl/prcFire.ts`'s.
 */

/** One firing element of a declaration: a unit on foot, a Passenger, a Rider, or a vehicle's weapon (MG, FT or IFE). */
type Elem =
  | { kind: 'foot'; id: PieceId }
  | { kind: 'pax' | 'rider'; id: PieceId; v: Piece }
  | { kind: 'mg'; id: PieceId; v: Piece; mg: 'bmg' | 'cmg' | 'aamg' | 'rmg' | 'atr'; ft: boolean }
  | { kind: 'ife'; id: PieceId; v: Piece };

/** The firing elements of a declaration, a SW counted as its holder. */
function elementsOf(env: QueryEnv, decl: Pick<FireDeclaration, 'units' | 'sw'>): Elem[] {
  const out: Elem[] = [];
  const person = (p: Piece): Elem => {
    const v = prcVehicleOf(env, p);
    return v ? { kind: p.loc.kind === 'aboard' && p.loc.as === 'rider' ? 'rider' : 'pax', id: p.id, v } : { kind: 'foot', id: p.id };
  };
  for (const id of decl.units) {
    const p = env.state.pieces[id];
    if (p) out.push(person(p));
  }
  for (const id of decl.sw) {
    const p = env.state.pieces[id];
    if (!p) continue;
    const mg = vehicleMgOf(env, id);
    if (mg) {
      out.push({ kind: 'mg', id, v: env.state.pieces[mg.vehicle]!, mg: mg.kind, ft: (defOf(env, p) as SwDef).vehicleFt !== undefined });
      continue;
    }
    if (vehicle(env, p) && vehicleIfe(env, p)) {
      // An ATR Main Armament (the Carrier B's BATR) attacks Personnel "with one FP as Small Arms Fire ... it may be used as
      // part of a FG" (C13.24): a non-ordnance weapon of its vehicle for D6.64, not IFE.
      out.push(isAtrMa(env, p) ? { kind: 'mg', id, v: p, mg: 'atr', ft: false } : { kind: 'ife', id, v: p });
      continue;
    }
    const h = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
    if (h && !vehicle(env, h)) out.push({ ...person(h), id });
  }
  return out;
}

/** A vehicle whose Main Armament is an ATR (British Vehicle Note Q). */
const isAtrMa = (env: QueryEnv, v: Piece) => vehicle(env, v)?.ma?.type === 'ATR';
/** A Carrier or an armored halftrack (D6.6, D6.8, Q&A [K33] to D6.6). */
const halftrackLike = (env: QueryEnv, v: Piece) => isHalftrackLike(vehicle(env, v));
/** Whether a vehicle is CE: a Carrier always is (D6.84, `vehicle.staysCe`). */
const vehicleCe = (env: QueryEnv, v: Piece) => isCe(v) || env.query('vehicle.staysCe', { vehicle: v.id }, false);
/** A vehicle MG that qualifies for a multi-unit FG (D6.64): a Carrier's/armored halftrack's, CE, not a FT. */
const qualifyingMg = (env: QueryEnv, e: Elem) => e.kind === 'mg' && !e.ft && halftrackLike(env, e.v) && !isWreck(e.v) && vehicleCe(env, e.v);
/** A CE halftrack Passenger (D6.64 EXC). */
const ceHtPax = (env: QueryEnv, e: Elem) => e.kind === 'pax' && halftrackLike(env, e.v) && passengerCe(env, e.id);
/** A firer a CE halftrack Passenger or a qualifying vehicle MG may join: a Carrier/halftrack's, a CE halftrack Passenger, Infantry. */
const openFgMember = (env: QueryEnv, e: Elem, all: Elem[]) => e.kind === 'foot' || ceHtPax(env, e) || qualifyingMg(env, e) || carrierRiderWithItsMg(env, e, all);
/** A Carrier Rider in a FG that includes that Carrier's non-ordnance weapon (D6.64 EXC). */
const carrierRiderWithItsMg = (env: QueryEnv, e: Elem, all: Elem[]) =>
  e.kind === 'rider' && isCarrier(vehicle(env, e.v)) && all.some((o) => o.kind === 'mg' && !o.ft && o.v.id === e.v.id);
const sameVehicle = (a: Elem, b: Elem) => 'v' in a && 'v' in b && a.v.id === b.v.id;

/** Whether `e` may be in one FG with `o` (D6.64), judged by `e`'s own restriction. */
function mayJoin(env: QueryEnv, e: Elem, o: Elem, all: Elem[]): boolean {
  switch (e.kind) {
    case 'foot':
      return openFgMember(env, o, all);
    case 'pax':
      if (sameVehicle(e, o) && (o.kind === 'pax' || (o.kind === 'mg' && !o.ft))) return true;
      return ceHtPax(env, e) && openFgMember(env, o, all);
    case 'rider':
      if (carrierRiderWithItsMg(env, e, all)) return true;
      return sameVehicle(e, o) && (o.kind === 'rider' || (o.kind === 'mg' && o.mg === 'aamg' && !o.ft));
    case 'mg':
      if (sameVehicle(e, o) && (o.kind === 'mg' || o.kind === 'ife')) return true;
      if (e.ft) return false;
      if (sameVehicle(e, o) && o.kind === 'pax') return true;
      if (sameVehicle(e, o) && o.kind === 'rider') return e.mg === 'aamg' || isCarrier(vehicle(env, e.v));
      return qualifyingMg(env, e) && openFgMember(env, o, all);
    case 'ife':
      return sameVehicle(e, o) && o.kind === 'mg';
  }
}

/** The words of the restriction an element breaks. */
function refusal(env: QueryEnv, e: Elem): string {
  switch (e.kind) {
    case 'pax':
      return 'A Passenger forms a Fire Group only with its own vehicle\'s Passengers and non-ordnance weapons, unless it is a CE halftrack Passenger (ASLRB D6.64)';
    case 'rider':
      return 'Riders form a Fire Group only with other Riders on the same vehicle and its AAMG, or a Carrier\'s with its MGs (ASLRB D6.64)';
    case 'ife':
      return 'A vehicle\'s IFE joins no Fire Group but its own MGs (ASLRB D6.64)';
    case 'mg':
      if (e.ft) return 'A vehicular FT fires alone (ASLRB D6.64, A22.31)';
      if (!halftrackLike(env, e.v)) return 'Only a Carrier or armored halftrack may join its MGs to a multi-unit Fire Group (ASLRB D6.64)';
      return 'A Carrier or armored halftrack joins a multi-unit Fire Group only while CE (ASLRB D6.64)';
    case 'foot':
      return 'Infantry form a Fire Group with a vehicle\'s MGs only of a CE Carrier or armored halftrack, and with CE halftrack Passengers (ASLRB D6.64)';
  }
}

/**
 * Why `decl` breaks D6.64's Fire Group composition, or null. A declaration with no PRC and no vehicle weapon, or only one
 * element, is not judged here.
 */
export function fireGroupIllegal(env: QueryEnv, decl: Pick<FireDeclaration, 'units' | 'sw'>): string | null {
  const all = elementsOf(env, decl);
  if (!all.some((e) => e.kind !== 'foot')) return null;
  // The vehicle's restriction is named first: it is the one a player can change (CE, another vehicle).
  const order = { mg: 0, ife: 1, rider: 2, pax: 3, foot: 4 } as const;
  for (const e of [...all].sort((a, b) => order[a.kind] - order[b.kind]))
    for (const o of all) {
      if (o === e || o.id === e.id) continue;
      // A unit and the SW it holds are one firer.
      if (e.kind !== 'mg' && e.kind !== 'ife' && o.kind !== 'mg' && o.kind !== 'ife' && holderId(env, e.id) === holderId(env, o.id)) continue;
      if (!mayJoin(env, e, o, all)) return refusal(env, culprit(env, e, o, all));
    }
  return null;
}

/**
 * Of two elements that may not join, the one whose restriction to name: on one vehicle, its PRC's (D6.64's Passenger or
 * Rider sentence); otherwise the one that could join no multi-unit FG at all (a BU halftrack, a tank's MG, a truck Passenger).
 */
function culprit(env: QueryEnv, e: Elem, o: Elem, all: Elem[]): Elem {
  if (sameVehicle(e, o)) return e.kind === 'pax' || e.kind === 'rider' ? e : o.kind === 'pax' || o.kind === 'rider' ? o : e;
  return openFgMember(env, e, all) ? o : e;
}

const holderId = (env: QueryEnv, id: PieceId) => {
  const p = env.state.pieces[id];
  return p?.loc.kind === 'held' ? p.loc.by : id;
};

/** The Passengers (not Riders) among an attack's firers. */
const passengerFirers = (env: QueryEnv, decl: FireDeclaration) => elementsOf(env, decl).filter((e) => e.kind === 'pax');

/** Why the leaders directing `decl`, which has vehicle MGs in it, may not (D6.65 and its Q&A), or null. */
export function mgDirectionIllegal(env: QueryEnv, decl: FireDeclaration): string | null {
  const mgs = elementsOf(env, decl).filter((e) => e.kind === 'mg' || e.kind === 'ife');
  for (const e of mgs) {
    if (e.kind === 'ife') return 'A leader directs no vehicle\'s IFE (ASLRB D3.44, D6.65)';
    if (!qualifyingMg(env, e)) return 'A leader directs only the MGs of a CE Carrier or armored halftrack (ASLRB D6.65)';
  }
  for (const id of directorsOf(decl)) {
    const l = env.state.pieces[id];
    if (!l) continue;
    const v = prcVehicleOf(env, l);
    if (!v) continue;
    if (l.loc.kind === 'aboard' && l.loc.as === 'rider') return 'A Rider leader directs no vehicle\'s MGs (ASLRB D6.65)';
    if (!passengerFirers(env, decl).length) return 'A Passenger leader directs a halftrack\'s MGs only in a Fire Group with other Passengers (ASLRB D6.65)';
  }
  return null;
}

/**
 * The Fire Groups a firing stack may make with vehicle MGs (for `simpleDeclarations`, the AI and the wheel): the units on
 * foot (with their SW, or without) with every CE Carrier/armored halftrack's ready MGs in their Location; a vehicle's
 * Passengers with their own vehicle's MGs. Only legal ones.
 */
export function vehicleFgDeclarations(env: QueryEnv, stack: PieceId[], target: LocId, mode: FireMode, side: SideId, moving?: PieceId[]): FireDeclaration[] {
  const ps = stack.map((id) => env.state.pieces[id]).filter((p): p is Piece => !!p);
  // Its ATR MA too, ready to fire (C13.24: "it may be used as part of a FG").
  const readyAtr = (v: Piece) => (isAtrMa(env, v) && !v.tags[T.malf] && !v.tags[T3.maDisabled] && !fireMarker(v) ? [v.id] : []);
  const readyMgs = (v: Piece) => [...swHeldBy(env.state, v.id).filter((w) => vehicleMgOf(env, w.id) && !(defOf(env, w) as SwDef).vehicleFt && !w.tags[T.malf] && !fireMarker(w)).map((w) => w.id), ...readyAtr(v)];
  const firerSw = (u: Piece) => swHeldBy(env.state, u.id).filter((w) => { const d = defOf(env, w) as SwDef; return d.kind === 'sw' && d.type !== 'DC' && d.type !== 'FT' && !w.tags[T.malf] && !fireMarker(w); }).map((w) => w.id);
  const legal = (d: FireDeclaration) => !env.query('fire.illegal', { decl: d, mode, side, ...(moving ? { moving } : {}) }, null);
  const out: FireDeclaration[] = [];
  const tryAdd = (units: PieceId[], sws: PieceId[], mgs: PieceId[]) => {
    if (!mgs.length || !units.length) return;
    for (const d of [{ units, sw: [...sws, ...mgs], target }, { units, sw: mgs, target }]) {
      if (legal(d)) {
        out.push(d);
        return;
      }
    }
  };
  const vehicles = ps.filter((p) => !!vehicle(env, p) && p.loc.kind === 'hex');
  const aboard = ps.filter((p) => p.loc.kind === 'aboard');
  if (aboard.length) {
    // A conveyance's PRC stack: its Passengers with its own MGs (Q&A [K33] to D6.64).
    const v = env.state.pieces[(aboard[0]!.loc as { by: PieceId }).by];
    const pax = aboard.filter((p) => p.loc.kind === 'aboard' && !p.loc.as && inherentOf(env, p) && isGoodOrder(env, p) && !fireMarker(p));
    if (v) tryAdd(pax.map((p) => p.id), pax.flatMap(firerSw), readyMgs(v));
    return out;
  }
  const foot = ps.filter((p) => !vehicle(env, p) && p.loc.kind === 'hex' && inherentOf(env, p) && isGoodOrder(env, p) && !fireMarker(p));
  const mgs = vehicles.filter((v) => halftrackLike(env, v) && isCe(v)).flatMap(readyMgs);
  tryAdd(foot.map((p) => p.id), foot.flatMap(firerSw), mgs);
  return out;
}

export const aslHalftrackFgModule: RuleModule = {
  id: 'asl.halftrackFg',
  ref: 'ASLRB D6.64, D6.65',
  summary: 'Fire Groups of Carriers and armored halftracks with Infantry and Passengers, of a vehicle with its own PRC, and their direction by a leader.',
  install(r) {
    r.contribute({
      id: 'asl.halftrackFg.compose',
      query: 'vehicle.mgFireGroupIllegal',
      ref: 'ASLRB D6.64',
      apply: (_v, { decl }, env) => {
        const els = elementsOf(env, decl);
        if (els.some((e) => e.kind === 'ife') && els.some((e) => e.kind !== 'mg' && e.kind !== 'ife')) return refusal(env, els.find((e) => e.kind === 'ife')!);
        return fireGroupIllegal(env, decl);
      },
    });
    r.contribute({ id: 'asl.halftrackFg.direct', query: 'vehicle.mgDirectionIllegal', ref: 'ASLRB D6.65', apply: (_v, { decl }, env) => mgDirectionIllegal(env, decl) });
    r.contribute({
      id: 'asl.halftrackFg.declarations',
      query: 'fire.stackDeclarations',
      ref: 'ASLRB D6.64',
      apply: (v, { stack, target, mode, side, moving }, env) => [...v, ...vehicleFgDeclarations(env, stack, target, mode, side, moving)],
    });
  },
};
