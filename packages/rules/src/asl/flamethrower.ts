import type { Ctx, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, hexOf, isVehicleDef, otherSide, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc, locKey, locOf, locationsOf, type LocId } from '../common/location';
import { UNKNOWN_DEF_ID } from '../common/statics';
import { FP, weaponRange, type FireDeclaration, type FireMode, type ResolveFireFn } from '../sk1/fire';
import { isVisibleTo } from '../sk1/known';
import { isGoodOrder, mmc, pieceOf, smc, sw } from '../sk1/status';
import { heightOf } from '../sk2/elevation';
import { hiddenUnitsParams } from '../sk2/hiddenUnits';
import { revealUnit } from '../sk2/hip';
import { isHidden } from '../sk2/status';
import { aspectHit } from '../sk3/toKill';
import { ftVsVehicle, type FtUnseenTarget } from '../sk3/infantryVsAfv';
import { inMotion, isImmobile, isMovingTarget, isWreck } from '../sk3/status';
import { concealmentActive, dropConcealment } from '../sk4/concealment';
import { isConcealed } from '../sk4/status';
import { czAt, czLook, isDummyStack, removeDummyStack } from './concealment';

/*
 * The full ASL Flamethrower (ASLRB A22.3, A22.32, A22.34; C7.21, C7.344, C3.9, D3.2; the SW Chart's note E), beyond SK4 4.2:
 * - Elevation (A22.32): "A FT may never fire at a target > two levels higher/lower than its own elevation", and "A FT which
 *   fires at an unarmored target two levels higher/lower than its own elevation uses 12 FP at normal range and 6 FP at long
 *   range" (Q&A [K33] to A22.32 & D3.6: a halving of the FT's FP). Elevation is public: the refusal is made at declaration.
 *   Against an AFV the halving does not apply (it names unarmored targets).
 * - The X# penalty (A22.3: "Non-elite Personnel use the captured SW X# penalty (21.11) when firing a FT"; the SW Chart's
 *   FT row: "1E" for a SMC with note E, "use by other than elite is use of captured SW"; A1.25 gives a Class to squads and HS
 *   only, A1.123 makes crews elite): a SMC, leader or hero, takes the -2 as a non-elite MMC does, with the FT's To Kill DR too
 *   (A22.5: "an Original resolution DR ≥ its X#").
 * - The To Kill attempt (C7.344): "To Hit Cases A, K, and R apply as DRM to the FT TK DR, and there is also a +2 DRM if the
 *   Target is a moving vehicular target (C.8)": Case K +2 vs a hidden/concealed target (C6.2), Case R each LOS Hindrance
 *   (C6.9), +2 vs a vehicle in Motion or moving in the MPh (C.8; Q&A [K33] to A22.612, C.8 & C6.1: one Immobilized is no longer
 *   moving). To Hit Case A (the firer's CA change) and the +2 for a firer in Motion are a vehicular FT's: none in the counter
 *   set. An Original 12 is a Dud whatever the DRM (C7.35).
 * - Case A of the To Kill Table (C7.21): "+1 Basic TK# vs an AFV ... attacked by FT/DC/MOL in its armored rear Target
 *   Facing" (Q&A [K33] to C7.21: it applies to FT/DC/MOL). The hit location and the Target Facing are read from the TK DR as
 *   from a To Hit DR (C3.9; Q&A [K33-ML] to A22.34 & C3.9: "use the TK DR"; Q&A [K33] to A22.34, A22.612 & C3.9: "TK DR
 *   serves as TH DR for Target Facing"); "FT/MOL/DC attacks made from within the same hex attack the rear Target Facing"
 *   (D3.2).
 * - A concealed AFV may be predesignated (Q&A [K33] to A22.34): the firer names the 5/8" "?" stack in the target Location
 *   (A12.2: the "?" over a stack holding a vehicle is 5/8"), by its Location, as it sees it. The DR is made; a real vehicle beneath loses its "?" as to a hit (Concealment Table Case A,
 *   "a vehicle hit by ordnance": the TK DR is this attack's hit) and takes the attempt; a 5/8" Dummy stack is removed (A12.11);
 *   with no vehicle beneath, the attack does nothing.
 * - A possible hidden vehicle (Q&A [Øydis Wik Maxe] to A22.34: a FT "firing at a location [may] state that it's targeting a
 *   possible HIP vehicle, so to be able to affect and kill it": yes): offered at every Location within the FT's range where
 *   the card could still let the enemy hold a hidden vehicle (a public condition, A12.1 footnote 18), the To Kill DR made
 *   whether or not one is there. A hidden vehicle is revealed only if affected (the same Q&A: "Not unless ... the
 *   Collateral Attack against the PRC gives a PTC or better", and a kill), else nothing is told.
 * Not here: the burning wreck below the Final TK# (C7.6; B25.14 is outside this ruleset), vehicular FT, partially armored AFV.
 */

/** The `vsVehicle` of a FT attack predesignating a possible hidden vehicle (Q&A to A22.34): no piece the firer could name. */
export const FT_HIDDEN_VEHICLE = '?hidden-vehicle';
/**
 * The `vsVehicle` of a FT attack predesignating the AFV a 5/8" "?" stack in the target Location may be (Q&A [K33] to A22.34): the
 * firer knows the stack only by its Location and size, never by the ids beneath.
 */
export const FT_CONCEALED_VEHICLE = '?concealed-vehicle';

const isFt = (env: QueryEnv, id: PieceId) => sw(env, pieceOf(env, id))?.type === 'FT';
const loneFt = (env: QueryEnv, decl: FireDeclaration): PieceId | null =>
  decl.units.length === 0 && decl.sw.length === 1 && env.state.pieces[decl.sw[0]!] && isFt(env, decl.sw[0]!) ? decl.sw[0]! : null;
const holderOf = (env: QueryEnv, id: PieceId): Piece | undefined => {
  const at = env.state.pieces[id]?.loc;
  return at?.kind === 'held' ? env.state.pieces[at.by] : undefined;
};

/** Levels between a FT's holder and the target Location (A22.32: "its own elevation"), or null off the map. */
export function ftLevelsApart(env: QueryEnv, ft: PieceId, target: LocId): number | null {
  const h = holderOf(env, ft);
  const from = h && locOf(env.state, h);
  return from ? Math.abs(heightOf(env, target) - heightOf(env, from)) : null;
}

/** A22.32's refusal for a FT attack at `target`, or null. */
export function ftElevationIllegal(env: QueryEnv, ft: PieceId, target: LocId): string | null {
  const apart = ftLevelsApart(env, ft, target);
  return apart !== null && apart > 2 ? 'A FT may never fire at a target more than two levels higher or lower than its own elevation (ASLRB A22.32)' : null;
}

/**
 * The Locations where `side` could still hold a hidden vehicle, as any player can read them (A12.3; Q&A to A22.34): the setup
 * hexes the hidden-units rule lets `side` hide a vehicle in (its forces with a vehicle, within the rule's terrain limits),
 * while fewer of those vehicles than the card gives are accounted for in `viewer`'s sight (seen on the map, or gone). A hidden
 * vehicle cannot move and stay hidden (A12.32), so it stays where it set up. Public: the card, the map and what `viewer` sees.
 */
export function hiddenVehicleLocs(env: QueryEnv, side: SideId, viewer: SideId): LocId[] {
  const params = hiddenUnitsParams(env);
  if (!params || params.side !== side || env.state.phase === 'setup') return [];
  const counters = statics(env).counters;
  const map = statics(env).map;
  const hexes = new Set<string>();
  const defs = new Map<string, number>();
  let anywhere = false;
  for (const f of statics(env).scenario.forces) {
    if (f.side !== side || (params.forces && !params.forces.includes(f.id ?? ''))) continue;
    const vehicles = f.units.filter((u) => !!counters[u.def] && isVehicleDef(counters[u.def]!));
    if (!vehicles.length || f.setup.kind === 'enter') continue;
    for (const u of vehicles) defs.set(u.def, (defs.get(u.def) ?? 0) + u.count);
    if (f.setup.kind === 'area' || f.setup.kind === 'hexes') for (const h of f.setup.hexes) hexes.add(h);
    else anywhere = true;
  }
  const given = [...defs.values()].reduce((a, b) => a + b, 0);
  if (!given) return [];
  const accounted = Object.values(env.state.pieces).filter((p) => p.side === side && defs.has(p.defId) && (p.loc.kind === 'eliminated' || (p.loc.kind === 'hex' && isVisibleTo(env, p, viewer)))).length;
  if (accounted >= given) return [];
  return (anywhere ? [...map.hexes()].map((h) => h.id) : [...hexes])
    .filter((h) => !!map.hex(h))
    .filter((h) => !params.notOpenGround || !env.query('hex.openGround', { hex: h }, false))
    .filter((h) => !params.inConcealmentTerrain || env.query('hex.concealmentTerrain', { hex: h }, false))
    .sort()
    .flatMap((h) => locationsOf(env, h));
}

/** The enemy vehicle (not a wreck) beneath a 5/8" "?" in `loc` (A12.2), or null. */
const concealedVehicleAt = (env: QueryEnv, loc: LocId, side: SideId): Piece | null =>
  Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === loc && isVehicleDef(defOf(env, p)) && !isWreck(p) && isConcealed(p) && !isHidden(p))
    .sort(byId)[0] ?? null;
/** The hidden enemy vehicle in `loc`, or null (the first by id where several are: the predesignation names "a" vehicle). */
const hiddenVehicleAt = (env: QueryEnv, loc: LocId, side: SideId): Piece | null =>
  Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === loc && isVehicleDef(defOf(env, p)) && !isWreck(p) && isHidden(p))
    .sort(byId)[0] ?? null;

/**
 * Whether the side opposing `side` has a 5/8" "?" stack in `target` (A12.2), as `side` sees it: in the full state its "?"
 * pieces, in a seat's view the stack's stand-in, which shows its size.
 */
function bigCzStackAt(env: QueryEnv, target: LocId, side: SideId): boolean {
  const enemy = otherSide(env.state, side);
  if (!enemy || !concealmentActive(env)) return false;
  if (czAt(env, target, enemy).length) return czLook(env, target, enemy).big;
  return Object.values(env.state.pieces).some((p) => p.side === enemy && p.defId === UNKNOWN_DEF_ID && p.tags['big'] === true && locOf(env.state, p) === target);
}

/** The FT declarations at possible hidden vehicles `side` may make (Q&A to A22.34), before legality. */
function hiddenVehicleDecls(env: QueryEnv, side: SideId): FireDeclaration[] {
  const enemy = otherSide(env.state, side);
  if (!enemy) return [];
  const spots = hiddenVehicleLocs(env, enemy, side);
  if (!spots.length) return [];
  const out: FireDeclaration[] = [];
  const map = statics(env).map;
  const holders = Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && isGoodOrder(env, p) && (mmc(env, p) || smc(env, p))).sort(byId);
  for (const h of holders)
    for (const ft of swHeldBy(env.state, h.id).filter((w) => isFt(env, w.id))) {
      const at = hexOf(env.state, h)!;
      const reach = weaponRange(env, ft.id) * 2;
      for (const loc of spots) if (map.distance(at, hexOfLoc(loc)) <= reach) out.push({ units: [], sw: [ft.id], target: loc, vsVehicle: FT_HIDDEN_VEHICLE });
    }
  return out;
}

/**
 * A FT (or MOL, ASLRB A22.612) attack whose predesignated vehicle the firer cannot see: what it finds, by the rules above.
 * `weapon`: the FT, or the MOL's thrower.
 */
export function unseenTarget(ctx: Ctx, decl: Pick<FireDeclaration, 'target' | 'vsVehicle'>, side: SideId, weapon: PieceId): FtUnseenTarget | null {
  const ft = weapon;
  const enemy = otherSide(ctx.state, side);
  if (!enemy || !decl.vsVehicle) return null;
  const loc = decl.target;
  if (decl.vsVehicle === FT_HIDDEN_VEHICLE) {
    const v = hiddenVehicleAt(ctx, loc, enemy);
    return {
      kind: 'hidden',
      vehicle: v?.id ?? null,
      shown: (c, id) => revealUnit(c, id, 'ft'),
      none: () => {},
    };
  }
  if (decl.vsVehicle !== FT_CONCEALED_VEHICLE || !bigCzStackAt(ctx, loc, side)) return null;
  const v = concealedVehicleAt(ctx, loc, enemy);
  return {
    kind: 'concealed',
    vehicle: v?.id ?? null,
    shown: (c, id) => dropConcealment(c, [id], 'vehicleHit', [loc]),
    none: (c) => {
      if (isDummyStack(c, loc, enemy)) removeDummyStack(c, loc, enemy, 'hit');
      else c.emit('asl.cz.noVehicle', { loc, side: enemy, weapon: ft });
    },
  };
}

export const aslFlamethrowerModule: RuleModule = {
  id: 'asl.flamethrower',
  ref: 'ASLRB A22.3, A22.32, A22.34, C7.21, C7.344, C3.9, D3.2',
  summary: 'The full ASL Flamethrower: elevation limits, the SMC X# penalty, the To Kill DRM and facing, concealed and hidden AFV targets.',
  requires: ['sk1.fire'],
  install(r) {
    r.event<{ ft: PieceId; target: LocId; kind: 'concealed' | 'hidden' }>({ type: 'asl.ft.unseen', apply() {} });

    // ---------------------------------------------------------------- A22.32 elevation
    r.contribute({
      id: 'asl.ft.elevation',
      query: 'fire.illegal',
      layer: 50,
      ref: 'ASLRB A22.32',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const id of decl.sw) if (env.state.pieces[id] && isFt(env, id)) {
          const why = ftElevationIllegal(env, id, decl.target);
          if (why) return why;
        }
        return null;
      },
    });
    r.contribute({
      id: 'asl.ft.twoLevels',
      query: 'fire.partFp',
      ref: 'ASLRB A22.32',
      label: '½ two levels higher/lower (ASLRB A22.32)',
      when: ({ part, attack }, env) => !attack.residual && part.kind === 'sw' && isFt(env, part.piece) && ftLevelsApart(env, part.piece, attack.target) === 2,
      apply: (v) => v / 2,
    });

    // ---------------------------------------------------------------- A22.3 X#: every non-elite user, the TK DR included
    // The Starter Kit's -2 for a non-elite MMC is on the IFT attack's breakdown (`sk1.breakdown.ft-non-elite`, SK1 4.2); full
    // ASL puts the FT's on its holder (`sw.breakdown`), which both the IFT attack and the To Kill DR read, with the SMC.
    r.suppress<'fire.breakdown'>({ id: 'asl.ft.x-replaces-sk', query: 'fire.breakdown', target: 'sk1.breakdown.ft-non-elite', ref: 'ASLRB A22.3', when: ({ sw: id }, env) => isFt(env, id) });
    r.contribute({
      id: 'asl.ft.x-non-elite',
      query: 'sw.breakdown',
      ref: 'ASLRB A22.3, A1.25; SW Chart note E',
      label: 'X# -2 non-elite user (ASLRB A22.3)',
      when: ({ sw: id, user }, env) => {
        if (!user || !env.state.pieces[user] || !env.state.pieces[id] || !isFt(env, id)) return false;
        const u = pieceOf(env, user);
        const m = mmc(env, u);
        return m ? m.quality !== 'E' : !!smc(env, u);
      },
      apply: (v) => (v === null ? v : v - 2),
    });

    // ---------------------------------------------------------------- the To Kill attempt (C7.344, C7.21, C3.9, D3.2)
    r.contribute({
      id: 'asl.ft.aspect',
      query: 'ft.vsAfv.aspect',
      ref: 'ASLRB C3.9, D3.2',
      apply(v, { vehicle, from, dice }, env) {
        const at = hexOf(env.state, pieceOf(env, vehicle));
        if (!at) return v;
        const hit = aspectHit(env, vehicle, from, dice);
        return { location: hit.location, facing: at === from ? 'rear' : hit.facing };
      },
    });
    r.contribute({
      id: 'asl.ft.caseA',
      query: 'ft.vsAfv.tk',
      ref: 'ASLRB C7.21',
      label: '+1 rear Target Facing (ASLRB C7.21)',
      when: ({ facing }) => facing === 'rear',
      apply: (v) => v + 1,
    });
    // "A FT may attack at Long Range (two hexes) with 12 FP" (A22.1): its own halving, not a second one for Area Fire.
    r.contribute({
      id: 'asl.ft.longRangeLabel',
      query: 'fire.longRangeLabel',
      ref: 'ASLRB A22.1',
      apply: (v, { part }, env) => (part.kind === 'sw' && isFt(env, part.piece) ? '½ FT at Long Range: 12 FP (ASLRB A22.1)' : v),
    });
    r.contribute({ id: 'asl.ft.label', query: 'ft.vsAfv.label', ref: 'ASLRB C7.21, C3.9', apply: (_v, { vehicle }) => `FT To Kill ${vehicle}` });
    r.contribute({
      id: 'asl.ft.caseK',
      query: 'ft.vsAfv.drm',
      ref: 'ASLRB C7.344, C6.2',
      label: '+2 concealed target (Case K, ASLRB C7.344)',
      when: ({ vehicle, unseen }, env) => unseen || (!!vehicle && !!env.state.pieces[vehicle] && (isConcealed(env.state.pieces[vehicle]!) || isHidden(env.state.pieces[vehicle]!))),
      apply: (v) => v + 2,
    });
    r.contribute({
      id: 'asl.ft.caseR',
      query: 'ft.vsAfv.drm',
      ref: 'ASLRB C7.344, C6.9',
      label: ({ hindrance }) => `+${hindrance} Hindrance (Case R, ASLRB C7.344)`,
      when: ({ hindrance }) => hindrance > 0,
      apply: (v, { hindrance }) => v + hindrance,
    });
    r.contribute({
      id: 'asl.ft.moving',
      query: 'ft.vsAfv.drm',
      ref: 'ASLRB C7.344, C.8',
      label: '+2 moving vehicular target (ASLRB C7.344)',
      when: ({ vehicle, moving }, env) => {
        const p = vehicle ? env.state.pieces[vehicle] : undefined;
        return !!p && !isImmobile(p) && (moving || inMotion(p) || isMovingTarget(p));
      },
      apply: (v) => v + 2,
    });

    // ---------------------------------------------------------------- what the firer cannot see (Q&A to A22.34)
    r.contribute({
      id: 'asl.ft.unseenTargets',
      query: 'fire.vsVehicleTarget',
      ref: 'ASLRB A12.2; Q&A to A22.34',
      apply(v, { piece, target, side }, env) {
        // A vehicle the firer cannot see is named only through its "?" or as a possible hidden vehicle (A12.1 footnote 18).
        if (v) return !!env.state.pieces[piece] && isVisibleTo(env, pieceOf(env, piece), side);
        const enemy = otherSide(env.state, side);
        if (!enemy) return false;
        if (piece === FT_HIDDEN_VEHICLE) return hiddenVehicleLocs(env, enemy, side).includes(target);
        return piece === FT_CONCEALED_VEHICLE && bigCzStackAt(env, target, side);
      },
    });
    r.contribute({
      id: 'asl.ft.czOffered',
      query: 'fire.ftVehicleTargets',
      ref: 'ASLRB A12.2; Q&A to A22.34',
      apply(v, { target, side }, env) {
        const seen = v.filter((id) => isVisibleTo(env, pieceOf(env, id), side));
        return bigCzStackAt(env, target, side) ? [...seen, FT_CONCEALED_VEHICLE] : seen;
      },
    });
    r.contribute({
      id: 'asl.ft.hiddenOffered',
      query: 'fire.extraDeclarations',
      ref: 'Q&A to A22.34',
      apply: (v, { side }, env) => [...v, ...hiddenVehicleDecls(env, side)],
    });
    r.procedure<ResolveFireFn>(FP.resolve, (next) => (ctx, decl, mode: FireMode, opts) => {
      const ft = decl.vsVehicle ? loneFt(ctx, decl) : null;
      const holder = ft ? holderOf(ctx, ft) : undefined;
      const unseen = ft && holder ? unseenTarget(ctx, decl, holder.side, ft) : null;
      if (!ft || !unseen) return next!(ctx, decl, mode, opts);
      ctx.emit('asl.ft.unseen', { ft, target: decl.target, kind: unseen.kind });
      return ftVsVehicle(ctx, decl, mode, opts, unseen);
    });
  },
};
