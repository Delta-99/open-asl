import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, isGroundLoc, type LocId } from '../common/location';
import { byId, defOf, isPersonnelDef, statics } from '../common/pieces';
import type { SwDef } from '../common/statics';
import { MOVE_ENTERED, type MoveEnteredFn, type MoveState } from '../sk1/movement';
import { moveState } from '../sk1/moveState';
import { isBroken, pieceOf } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { levelOf } from '../sk2/elevation';
import type { GunDef } from '../common/statics';
import { hexName } from '../labels';
import { subZero } from './water';

/*
 * Marsh (ASLRB B16; Terrain Chart row 16). The terrain (`marsh` in the terrain table) is a same-level LOS Hindrance, +1 per
 * hex (B16.2: the map's `losAt` lists it as an Inherent Hindrance), has no TEM but is not Open Ground (B16.3: no FFMO, no
 * Interdiction), is Concealment Terrain (A12.12) and cannot burn (no Kindle #, Terrain Chart). No board in play prints
 * marsh: it comes by SSR (a hill "is ground-level Marsh") or on a test map. This module holds what the numbers cannot:
 *
 * - B16.1, A4.43: "Any unpossessed portaged equipment in a marsh hex is eliminated" (a SW, or a dm Gun).
 * - B16.31, C3.53: "Any HE attack into a marsh hex [EXC: vs a bridge] is halved": ordnance HE, OBA, and a DC (A23.1 lists
 *   no exception for it; the Terrain Chart's Swamp row, the marsh of the PTO, says "DC/ordnance-HE FP halved"), through
 *   `fire.heFpInto` and, for the DC attacks resolved as fire parts (Thrown, Set), `fire.partFp`.
 * - B16.32: "Only the inherent FP of Infantry, their LATW, any LMG, DC, FT or inherent SW may be used from a marsh hex and
 *   are resolved as Area Fire" (the IFT chart lists "From Marsh" under Area Fire): a MMG, HMG or mortar may not fire from
 *   it, and every firing part from it is halved (a FT too: A22.1 "halved for all forms of Area Fire"; a Thrown or Set DC
 *   not: A23.1 "not subject to FP modification for ... any form of Area Fire other than concealment").
 * - B16.4: "Infantry/Cavalry may enter a marsh hex only at the cost of their entire MF allotment (inclusive of a broken
 *   unit's RtPh allotment)": only a stack that has spent no MF this MPh enters, the step takes every unit's whole allotment
 *   and the stack goes no further; a router enters it only as its first step. "Entry of a marsh hex from a lower elevation
 *   is a Minimum Move (A4.134)": twice the allotment, which no unit has, so only the Minimum Move (`asl/minimumMove.ts`)
 *   gets it there, then pinned and CX (A4.134 EX: "It takes all of a unit's MF to enter Marsh, but if entering it from a
 *   lower level hex ... it would cost two times all of its MF and therefore could be entered only as a Minimum Move").
 *   "A marsh hex cannot be entered during the APh, nor can it be entered via Low Crawl (A10.52)".
 * - B16.41: "No non-amphibious vehicle, towed or pushed ordnance may enter a marsh hex unless on a bridge": every vehicle
 *   step into marsh is refused (an amphibian's marsh entry, B16.42, is not built: no scenario fields one), and a Gun is
 *   never pushed there (C2.7, `asl/manhandle.ts`).
 * - B16.43: "Any ground level or level -1 hex adjacent to a marsh/mudflat hex is a Bog hex requiring a Bog Check of any
 *   vehicle entering it along a non-road hexside [EXC: 16.8]".
 * - B16.5: no Fortifications in marsh (`asl/fortifications.ts` `waterLike`, B26.1, B27.1, B28.1).
 * - B16.8, E3.722: "Marsh hexes are treated as Open Ground hexes during scenario-defined Snow, Deep Snow, or sub-zero
 *   temperatures (16.43 does not apply)": `hex.terrain` reads them as Open Ground (the LOS module drops their Hindrance).
 * - C1.82: a Bombardment's MC "A -2 DRM applies if in Marsh" (`asl/bombardment.ts`).
 *
 * Not here, with the reason: bridges over marsh (B16.31, B16.32, B16.4 EXC: no board in play has a bridge in a marsh hex),
 * B16.42 amphibians, B16.6 water depth and B16.7 mudflats (no scenario has a stream or river joining marsh, nor mudflats).
 */

/** The printed (or SSR) terrain of `hex` is marsh, whatever the weather. */
const printedMarsh = (env: QueryEnv, hex: HexId): boolean => statics(env).map.hex(hex)?.terrain === 'marsh';

/** Whether `hex` plays as marsh now (ASLRB B16; B16.8: Open Ground in snow or sub-zero temperature). */
export function isMarsh(env: QueryEnv, hex: HexId): boolean {
  return terrainOf(env, hex).id === 'marsh';
}

/** Whether a piece stands in a marsh hex (held weapons where their holder is). */
function inMarsh(env: QueryEnv, p: Piece | undefined): boolean {
  if (!p) return false;
  if (p.loc.kind === 'held') return inMarsh(env, env.state.pieces[p.loc.by]);
  return p.loc.kind === 'hex' && isGroundLoc(p.loc.hex) && !p.loc.level && isMarsh(env, p.loc.hex);
}

/** The SW types that may fire from marsh (B16.32: LATW, LMG, DC, FT); inherent FP and MOL always may. */
const MARSH_SW = new Set(['LMG', 'FT', 'DC', 'BAZ', 'PSK', 'PIAT', 'ATR', 'PF']);

/** Why `weapon` may not fire from marsh (B16.32), or null. */
export function marshWeaponIllegal(env: QueryEnv, weapon: PieceId): string | null {
  const w = env.state.pieces[weapon];
  if (!w || !inMarsh(env, w)) return null;
  const d = defOf(env, w);
  if (d.kind === 'sw' && MARSH_SW.has((d as SwDef).type)) return null;
  if (d.kind === 'gun' && ((d as GunDef).latw || (d as GunDef).type === 'ATR')) return null;
  if (d.kind !== 'sw' && d.kind !== 'gun') return null;
  return `From marsh only inherent FP, LATW, LMG, DC or FT may fire: not the ${'name' in d && d.name ? d.name : w.defId} (ASLRB B16.32)`;
}

/** The step into `to` is an Infantry/Cavalry entry of a marsh hex (B16.4). */
const marshStep = (env: QueryEnv, ms: MoveState, to: LocId) => !ms.vehicle && isGroundLoc(to) && !!statics(env).map.hex(hexOfLoc(to)) && isMarsh(env, hexOfLoc(to));

/** Why the moving Infantry/Cavalry stack may not step into `to` (B16.4), or null. */
export function marshStepIllegal(env: QueryEnv, ms: MoveState, to: LocId): string | null {
  if (ms.vehicle) return null;
  if (ms.hex && isMarsh(env, ms.hex) && ms.hexesEntered > 0)
    return `Entering ${hexName(env, ms.hex)} took the stack's entire MF allotment: no further movement this MPh (ASLRB B16.4)`;
  if (!marshStep(env, ms, to)) return null;
  const spent = ms.units.find((u) => (ms.spent[u] ?? 0) > 0);
  if (spent) return `Marsh costs a unit's entire MF allotment: ${spent} has spent MF this MPh (ASLRB B16.4)`;
  return null;
}

/** B16.1, A4.43: the unpossessed SW and Guns in marsh, removed from play. */
function pruneWeapons(ctx: Ctx) {
  const lost = Object.values(ctx.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && (defOf(ctx, p).kind === 'sw' || defOf(ctx, p).kind === 'gun') && printedMarsh(ctx, p.loc.hex) && isMarsh(ctx, p.loc.hex))
    .sort(byId);
  for (const w of lost) ctx.emit('piece.eliminated', { id: w.id, reason: 'unpossessed in a marsh hex (ASLRB B16.1, A4.43)' });
}

/** Personnel (Infantry and Cavalry) for B16.4. */
const isPersonnel = (env: QueryEnv, unit: PieceId) => {
  const p = env.state.pieces[unit];
  return !!p && isPersonnelDef(defOf(env, p));
};

export const aslMarshModule: RuleModule = {
  id: 'asl.marsh',
  ref: 'ASLRB B16',
  summary: 'Marsh: all MF to enter (Minimum Move from below), no APh entry or Low Crawl, no vehicles, Bog beside it, fire from it as Area Fire with few weapons, HE into it halved, unpossessed weapons lost; Open Ground in snow.',
  requires: ['sk1.movement', 'sk1.rout', 'sk1.fire', 'sk1.terrain', 'asl.water'],
  install(r) {
    // ---------------------------------------------------------------- B16.8, E3.722: Open Ground in snow and sub-zero
    r.contribute({
      id: 'asl.marsh.frozen',
      query: 'hex.terrain',
      ref: 'ASLRB B16.8, E3.722',
      label: 'Marsh is Open Ground in snow or sub-zero temperature',
      when: ({ hex }, env) => printedMarsh(env, hex) && subZero(env, hex),
      apply: () => 'open',
    });

    // ---------------------------------------------------------------- B16.4, B16.41 entry
    r.contribute({ id: 'asl.marsh.step', query: 'move.stepIllegal', ref: 'ASLRB B16.4', layer: -5, apply: (v, { ms, to }, env) => v ?? marshStepIllegal(env, ms, to) });
    // After the Starter Kit's own reasons (not started, out of its VCA), in place of its "cannot enter that terrain".
    r.contribute({
      id: 'asl.marsh.vehicle',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB B16.41',
      apply: (v, { to }, env) => ((v && v !== 'The vehicle cannot enter that terrain') || !statics(env).map.hex(to) || !isMarsh(env, to) ? v : `${hexName(env, to)} is marsh: no vehicle may enter it (ASLRB B16.41)`),
    });
    // The MPh step: each unit's whole allotment (the smallest, which every unit can pay; MOVE_ENTERED spends the rest), twice
    // that from a lower elevation, which only a Minimum Move pays (A4.134 EX).
    r.contribute({
      id: 'asl.marsh.cost',
      query: 'move.stepCost',
      ref: 'ASLRB B16.4, A4.134',
      layer: 60,
      label: 'marsh: the unit\'s entire MF allotment (B16.4)',
      when: ({ ms, to }, env) => marshStep(env, ms, to),
      apply(_v, { ms, to }, env) {
        const all = Math.max(1, Math.min(...ms.units.map((u) => ms.allowance[u] ?? 0)));
        const uphill = !!ms.hex && levelOf(env, hexOfLoc(to)) > levelOf(env, ms.hex);
        return uphill ? 2 * all : all;
      },
    });
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      const cur = moveState(ctx);
      if (!cur || !cur.hex || cur.vehicle || cur.level || !isMarsh(ctx, cur.hex)) return;
      // Each unit has spent its whole allotment; the defender sees the largest of them (A4.6).
      const all = Object.fromEntries(cur.units.map((u) => [u, Math.max(cur.spent[u] ?? 0, cur.allowance[u] ?? 0)]));
      ctx.emit('sk1.move.state', { state: { ...cur, spent: all, mfHere: Math.max(cur.mfHere, ...Object.values(all)) } });
    });
    // Rout and planners: the router's whole RtPh allotment, a unit's whole MF allotment, doubled from a lower elevation.
    r.contribute({
      id: 'asl.marsh.unitCost',
      query: 'move.cost',
      ref: 'ASLRB B16.4',
      layer: 900,
      label: 'marsh: the unit\'s entire MF allotment (B16.4)',
      when: ({ unit, to, loc }, env) => !loc && !!statics(env).map.hex(to) && isMarsh(env, to) && isPersonnel(env, unit),
      apply(_v, { unit, from, to }, env) {
        const p = pieceOf(env, unit);
        const all = isBroken(p) ? env.query('rout.mf', { unit }, 6) : Math.max(1, env.query('unit.mf', { unit, stack: [unit], doubleTime: false }, 4));
        return from && levelOf(env, to) > levelOf(env, from) ? 2 * all : all;
      },
    });
    r.contribute({
      id: 'asl.marsh.advance',
      query: 'advance.illegal',
      ref: 'ASLRB B16.4',
      apply: (v, { to }, env) => v ?? (isGroundLoc(to) && !!statics(env).map.hex(hexOfLoc(to)) && isMarsh(env, hexOfLoc(to)) ? `${hexName(env, hexOfLoc(to))} is marsh: it cannot be entered in the APh (ASLRB B16.4)` : null),
    });
    r.contribute({
      id: 'asl.marsh.lowCrawl',
      query: 'rout.lowCrawlIllegal',
      ref: 'ASLRB A10.52, B16.4',
      apply: (v, { to }, env) => v ?? (to && isGroundLoc(to) && !!statics(env).map.hex(hexOfLoc(to)) && isMarsh(env, hexOfLoc(to)) ? 'Low Crawl cannot be used to enter Marsh (ASLRB A10.52)' : null),
    });

    // ---------------------------------------------------------------- B16.43 Bog beside marsh
    r.contribute({
      id: 'asl.marsh.bog',
      query: 'vehicle.bogIn',
      ref: 'ASLRB B16.43',
      apply(v, { vehicle: id, hex, turn }, env) {
        if (v || turn) return v;
        const map = statics(env).map;
        if (!map.hex(hex) || isMarsh(env, hex) || levelOf(env, hex) > 0 || levelOf(env, hex) < -1) return false;
        if (!map.neighbors(hex).some((n) => isMarsh(env, n))) return false;
        // Asked as the hex is entered: `from` is the hex the vehicle came from; along a road hexside there is no Bog Check.
        const ms = moveState(env);
        if (!ms?.vehicle || ms.units[0] !== id || ms.hex !== hex) return false;
        return !(ms.from && map.roadHexside?.(ms.from, hex));
      },
    });

    // ---------------------------------------------------------------- B16.31 HE into marsh
    const heInto = (target: LocId, env: QueryEnv) => isGroundLoc(target) && !!statics(env).map.hex(hexOfLoc(target)) && isMarsh(env, hexOfLoc(target));
    r.contribute({
      id: 'asl.marsh.he',
      query: 'fire.heFpInto',
      ref: 'ASLRB B16.31, C3.53',
      label: 'x½ HE into marsh (B16.31)',
      when: ({ target }, env) => heInto(target, env),
      apply: (v) => v / 2,
    });
    r.contribute({
      id: 'asl.marsh.dcPart',
      query: 'fire.partFp',
      ref: 'ASLRB B16.31',
      label: 'x½ DC into marsh (B16.31)',
      layer: 160,
      when: ({ attack }, env) => !!(attack.dcThrown || attack.dcSet) && heInto(attack.target, env),
      apply: (v) => v / 2,
    });

    // ---------------------------------------------------------------- B16.32 fire from marsh
    r.contribute({
      id: 'asl.marsh.sw',
      query: 'fire.illegal',
      ref: 'ASLRB B16.32',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const w of decl.sw) {
          const why = marshWeaponIllegal(env, w);
          if (why) return why;
        }
        return null;
      },
    });
    r.contribute({ id: 'asl.marsh.ordnance', query: 'ordnance.illegal', ref: 'ASLRB B16.32', apply: (v, { shot }, env) => v ?? marshWeaponIllegal(env, shot.weapon) });
    r.contribute({
      id: 'asl.marsh.areaFire',
      query: 'fire.partFp',
      ref: 'ASLRB B16.32',
      label: 'x½ Area Fire: from marsh (B16.32)',
      layer: 150,
      when: ({ attack, part }, env) => (part.kind === 'inherent' || part.kind === 'sw') && !attack.dcThrown && !attack.dcSet && !attack.residual && inMarsh(env, env.state.pieces[part.firer]),
      apply: (v) => v / 2,
    });

    // ---------------------------------------------------------------- B16.1, A4.43
    for (const event of ['piece.moved', 'piece.eliminated']) r.on({ id: `asl.marsh.prune.${event}`, event, handler: (ctx) => pruneWeapons(ctx) });
  },
};
