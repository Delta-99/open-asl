import type { Ctx, HexId, PieceId, QueryCtx, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, isPersonnelDef, isVehicleDef, statics } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locOf, type LocId } from '../common/location';
import type { FireAttackCtx } from '../sk1/fire';
import { moveState, type MoveState } from '../sk1/movement';
import { moveLoc } from '../sk1/moveState';
import { pieceOf } from '../sk1/status';
import { vehicle } from '../sk3/status';
import { ceDrmApplies, crewHexTem } from '../sk3/vehicleFire';
import { heightOf } from '../sk2/elevation';
import type { ShotCtx } from '../sk2/ordnance';
import { isEntrenched } from './entrenchments';
import { terrainOf } from '../sk1/terrain';
import { updateControl } from '../sk1/scenario';
import { FIRE_EXT, removeFlames, type FireLoc } from './fire';
import { fortificationsAt, removeFortification } from './fortifications';
import { rubbleAt } from './rubble';
import { isCavalry } from './cavalry';

/*
 * Shellholes created in play (ASLRB B2.1–B2.4).
 *
 * - **Creation** (B2.1): "a maximum of one per hex during play by placing a shellhole counter in Open Ground, orchard, brush,
 *   or grainfield immediately after any Original KIA result during a PFPh/DFPh resolution of a Concentrated HE FFE (or
 *   aerial bomb/rocket) attack of ≥ 150mm" (`obaFfe.ts`), and by a Bombardment MC DR of an Original 12 (C1.823,
 *   `bombardment.ts`). "Such placement removes all entrenchment counters in that hex (although not necessarily their
 *   contents) ...; the in-hex terrain [EXC: roads] (and any Flame/Blaze already in it) is considered to no longer exist at
 *   all." No Depressions are in play, so the Crest sentence never applies.
 * - **The hex** plays as the `shellholes` terrain from then on: no obstacle or Hindrance (B2.2), the conditional +1 TEM to
 *   Infantry (B2.3), two MF to enter (B2.4). Roads are hexside features and stay. Lasting: a shellhole never goes.
 * - **Infantry only** (B2.3): "It applies only to Infantry who are not Manhandling a Gun/Boat": a vehicle (its CE crew
 *   then takes the CE DRM, which no positive TEM now bars, D5.31), a unit aboard one (a Passenger is not in the hex's
 *   terrain; A7.308 EX: "the TEM of a shellhole applies only to Infantry") and the Manhandlers of the moving stack take an
 *   IFT attack without it (`fire.unitDrm` gives back what `sk1.drm.tem` added); a Vehicle Target Type shot, and an Infantry
 *   Target Type shot at a Manhandling stack, takes no Case Q for it.
 * - **Open Ground entry** (B2.4, B1.13): "Infantry may enter a shellhole hex at a cost of one or two MF. If it expends one
 *   MF to enter a shellhole hex it may be subject to FFMO ... in that hex during that MPh until pinned. If it expends two MF
 *   in entering the hex, or starts the phase therein, it is considered in a shellhole". The one-MF entry is a step of its
 *   own (`move.step` with `openGround`), the Open Ground cost in place of the hex's (so a Crest Line doubles one MF, not
 *   two; SMOKE still adds). The stack's state keeps `shellholeOg` until it enters another hex; its Defensive First Fire
 *   there is at Open Ground: FFMO (`attack.moving.openGround`) and no shellhole TEM, on the IFT and on the To Hit DR. "Until
 *   pinned": a pinned unit takes no FFMO (A7.83, as everywhere), and stays out of the shellhole (it paid one MF). The MPh's
 *   end ends it: in the DFPh and after it the unit is in the shellhole ("starts the phase therein").
 * - **Routing** (B2.4: "it may be subject to FFMO (or Interdiction in the RtPh) in that hex"): a routing Infantry unit
 *   may step into a shellhole hex at the Open Ground cost (`rout.step` with `openGround`, offered where it saves MF), and
 *   is then Open Ground there for Interdiction (`interdicted`'s `asOpen`); the two-MF step is in the shellhole, which is
 *   not Open Ground. The rout's nearest shelter is figured with the cheaper entry (A10.51 "nearest ... in MF"). Cavalry
 *   "must enter at the two MF rate" (B2.4): a mounted unit is offered no such step; horse-drawn vehicles never rout.
 * - **Elevation** (B9.33): "The TEM of shellholes ... can be reduced in a similar manner by a firer's elevation advantage":
 *   one per full level by which the firer's height above the hex's base level exceeds the range, so a shellhole's +1 is gone
 *   at one such level. On the IFT a -1 per Infantry unit there (not one beneath an entrenchment, whose TEM replaces the
 *   hex's, B27.3); on the Infantry Target Type, where the TEM is a To Hit DRM (C3.33), -1 on the To Hit DR. A Fire Group
 *   from several heights takes the kindest for the target. This applies to the printed shellholes terrain as well.
 */

export const SHELLHOLE_EXT = 'asl.shellholes';
/** B2.4: the Open Ground cost of a shellhole hex (B1.1: Open Ground's one MF). */
export const OPEN_GROUND_MF = 1;

/** Why the moving stack may not enter the shellhole hex `to` at the Open Ground cost (B2.4), or null. */
export function ogStepIllegal(env: QueryEnv, ms: MoveState, to: LocId): string | null {
  if (ms.vehicle) return 'Only Infantry enter a shellhole hex at the Open Ground rate (ASLRB B2.4)';
  if (ms.manhandle) return 'A Gun is manhandled at double the hex\'s MF cost: no Open Ground rate into a shellhole (ASLRB B2.4, C10.3)';
  if (!isGroundLoc(to) || !isShellholeHex(env, hexOfLoc(to))) return 'Only a shellhole hex may be entered at the Open Ground rate (ASLRB B2.4)';
  return null;
}

/** An ITT shot at the Manhandling stack's Location while it moves (B2.3: no shellhole TEM for Manhandlers). */
function manhandlersShot(env: QueryEnv, sc: ShotCtx): boolean {
  const ms = moveState(env);
  return !!ms?.manhandle && !!sc.movingInfo && moveLoc(ms) === sc.target;
}
export const SHELLHOLE_EVENT = 'asl.shellhole';

/** The hexes holding a shellhole counter placed in play. */
export const shellholes = (env: QueryEnv): HexId[] => (env.state.ext[SHELLHOLE_EXT] as HexId[] | undefined) ?? [];
export const hasShellhole = (env: QueryEnv, hex: HexId): boolean => shellholes(env).includes(hex);

/** The terrain a shellhole may be placed in (B2.1): Open Ground, orchard, brush, or grainfield. */
const SHELLHOLE_TERRAIN = new Set(['open', 'orchard', 'brush', 'grain', 'plowed']);

/** Why a shellhole counter may not be placed in `hex` (B2.1), or null. */
export function shellholeIllegal(env: QueryEnv, hex: HexId): string | null {
  if (hasShellhole(env, hex) || terrainOf(env, hex).id === 'shellholes') return 'A hex holds at most one shellhole (ASLRB B2.1)';
  const h = statics(env).map.hex(hex);
  if (!h || h.buildingId || rubbleAt(env, hex)) return 'A shellhole goes only in Open Ground, orchard, brush, or grainfield (ASLRB B2.1)';
  if (!SHELLHOLE_TERRAIN.has(terrainOf(env, hex).id)) return 'A shellhole goes only in Open Ground, orchard, brush, or grainfield (ASLRB B2.1)';
  return null;
}

/**
 * Place a shellhole counter (B2.1, C1.823) if the hex allows one: entrenchment counters go (their occupants stay, no longer
 * beneath them), and so do any Flame and Blaze. Returns whether it was placed.
 */
export function placeShellhole(ctx: Ctx, hex: HexId, by: 'ffe' | 'bombardment'): boolean {
  if (shellholeIllegal(ctx, hex)) return false;
  for (const c of fortificationsAt(ctx, hex)) {
    if (c.kind !== 'foxhole' && c.kind !== 'trench' && c.kind !== 'ditch') continue;
    for (const p of Object.values(ctx.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) {
      if (p.loc.kind !== 'hex' || p.loc.hex !== hex || !p.loc.pos?.ent) continue;
      const { pos: was, ...loc } = p.loc;
      const pos = { ...was };
      delete pos.ent;
      ctx.emit('piece.moved', { id: p.id as PieceId, loc: Object.keys(pos).length ? { ...loc, pos } : loc });
    }
    removeFortification(ctx, c.id, 'a shellhole is placed (ASLRB B2.1)');
  }
  removeFlames(ctx, hex, 'out');
  ctx.emit(SHELLHOLE_EVENT, { hex, by });
  updateControl(ctx);
  return true;
}

/** B9.33: how much a firer at `from` cuts the +1 TEM of the shellhole hex `hex` (0 or 1). */
export function shellholeCut(env: QueryEnv, from: LocId, hex: HexId): number {
  if (terrainOf(env, hex).id !== 'shellholes') return 0;
  const over = Math.floor(heightOf(env, from) - heightOf(env, hex)) - statics(env).map.distance(hexOfLoc(from), hex);
  return over >= 1 ? 1 : 0;
}
const attackCut = (env: QueryEnv, attack: FireAttackCtx): number => {
  const hex = hexOfLoc(attack.target);
  const cuts = attack.parts.map((p) => {
    const loc = locOf(env.state, pieceOf(env, p.firer));
    return loc ? shellholeCut(env, loc, hex) : 0;
  });
  return cuts.length ? Math.min(...cuts) : 0;
};

/** Whether the hex's terrain is shellholes (placed in play or printed). */
export const isShellholeHex = (env: QueryEnv, hex: HexId): boolean => terrainOf(env, hex).id === 'shellholes';

/**
 * B2.3: a unit in a shellhole hex that never takes the shellhole TEM: not Infantry (a vehicle), aboard a vehicle, or
 * Manhandling a Gun in the moving stack.
 */
export function noShellholeTem(env: QueryEnv, unit: PieceId): boolean {
  const p = env.state.pieces[unit];
  if (!p) return false;
  if (p.loc.kind === 'aboard' || isVehicleDef(defOf(env, p))) return true;
  const ms = moveState(env);
  return !!ms?.manhandle && (ms.units.includes(unit) || !!ms.stopped?.includes(unit));
}

/** Whether `sk1.drm.tem` put the hex's TEM on the attack's DR (not suppressed: e.g. an ITT hit's TEM is on its To Hit DR). */
const temApplied = (env: QueryEnv, attack: FireAttackCtx): boolean =>
  env.explain('fire.drm', { attack }, 0).trace.some((t) => t.id === 'sk1.drm.tem' && !t.suppressedBy && t.before !== t.after);

/** The shellhole's own TEM in the hex (B2.3: +1), 0 elsewhere. */
const shellholeTem = (env: QueryEnv, hex: HexId): number => (isShellholeHex(env, hex) ? Math.max(0, Math.min(terrainOf(env, hex).tem, env.query('hex.tem', { hex }, 0))) : 0);

/**
 * What a vehicle's CE DRM adds in a shellhole hex once the shellhole TEM is withheld from it (B2.3, D5.31), beyond
 * `sk3.drm.ce`. An IFT attack that took the hex TEM (struck again by `asl.shellholes.notInfantry`): the crew takes the
 * better of its CE DRM and the hex TEM less the shellhole's, where `sk3.drm.ce` compared it with the full TEM. An
 * ordnance hit took the TEM on its To Hit DR and gives no CE DRM on top of a positive TEM; with only the shellhole's,
 * the CE DRM applies.
 */
function shellholeCe(env: QueryEnv, attack: FireAttackCtx, unit: PieceId): number {
  const p = env.state.pieces[unit];
  const hex = hexOfLoc(attack.target);
  const sh = shellholeTem(env, hex);
  const ce = p ? (vehicle(env, p)?.ceDrm ?? 0) : 0;
  if (!p || !vehicle(env, p) || sh <= 0 || ce <= 0 || !ceDrmApplies(env, attack, unit, true)) return 0;
  if (attack.ordnance) return !ceDrmApplies(env, attack, unit) && env.query('hex.tem', { hex }, 0) - sh <= 0 ? ce : 0;
  if (!temApplied(env, attack)) return 0;
  const tem = crewHexTem(env, attack, false);
  return Math.max(0, Math.min(sh, ce - (tem - sh)));
}

export const aslShellholesModule: RuleModule = {
  id: 'asl.shellholes',
  ref: 'ASLRB B2.1-B2.4, B1.13, C1.823',
  summary: 'Shellholes: made in play by a ≥150mm Concentrated HE FFE KIA or a Bombardment 12 (entrenchments, Flame and Blaze go); TEM for Infantry only; entered at the Open Ground cost with FFMO, or in the RtPh with Interdiction.',
  requires: ['sk1.terrain', 'asl.fire', 'asl.fortifications', 'asl.rubble'],
  install(r) {
    r.event<{ hex: HexId; by: string }>({
      type: SHELLHOLE_EVENT,
      apply(d, p) {
        d.ext[SHELLHOLE_EXT] = [...new Set([...((d.ext[SHELLHOLE_EXT] as HexId[] | undefined) ?? []), p.hex])].sort();
        // "... (and any Flame/Blaze already in it) is considered to no longer exist at all."
        const fire = d.ext[FIRE_EXT] as Record<string, FireLoc> | undefined;
        if (fire?.[p.hex]) {
          const next = { ...fire };
          delete next[p.hex];
          d.ext[FIRE_EXT] = next;
        }
      },
    });
    r.contribute({
      id: 'asl.shellholes.terrain',
      query: 'hex.terrain',
      layer: 7,
      ref: 'ASLRB B2.1',
      label: 'shellholes',
      when: ({ hex }, env) => hasShellhole(env, hex) && !rubbleAt(env, hex),
      apply: () => 'shellholes',
    });
    // B9.33: the firer's elevation advantage reduces the shellhole TEM.
    r.contribute({
      id: 'asl.shellholes.elevation',
      query: 'fire.unitDrm',
      ref: 'ASLRB B9.33',
      label: "-1 shellhole TEM reduced by the firer's elevation advantage (B9.33)",
      when: ({ attack, unit }, env) => {
        const p = env.state.pieces[unit];
        return !!p && attack.ordnance?.targetType !== 'ITT' && !attack.moving?.openGround && !isEntrenched(p) && isPersonnelDef(defOf(env, p)) && !noShellholeTem(env, unit) && attackCut(env, attack) > 0;
      },
      apply: (v) => v - 1,
    });
    r.contribute({
      id: 'asl.shellholes.elevation.th',
      query: 'ordnance.thDrm',
      ref: 'ASLRB B9.33, C3.33',
      label: "-1 shellhole TEM reduced by the firer's elevation advantage (B9.33)",
      when: (sc: ShotCtx, env) => sc.shot.targetType === 'ITT' && !sc.movingInfo?.openGround && !manhandlersShot(env, sc) && shellholeCut(env, sc.loc ?? sc.hex, hexOfLoc(sc.target)) > 0,
      apply: (v) => v - 1,
    });

    // ---------------------------------------------------------------- B2.3: Infantry only
    r.contribute({
      id: 'asl.shellholes.notInfantry',
      query: 'fire.unitDrm',
      ref: 'ASLRB B2.3, A7.308',
      label: 'no shellhole TEM: not Infantry on foot (B2.3)',
      when: ({ attack, unit }, env) => shellholeTem(env, hexOfLoc(attack.target)) > 0 && noShellholeTem(env, unit) && temApplied(env, attack),
      apply: (v, { attack }, env) => v - shellholeTem(env, hexOfLoc(attack.target)),
    });
    // D5.31: a CE crew takes the better of its CE DRM and the hex TEM, never both (`sk3.drm.ce`). The shellhole's TEM is
    // withheld from the vehicle (B2.3), so the comparison is with the hex TEM less the shellhole's: this adds what the CE
    // DRM gives on top of that lower TEM beyond what `sk3.drm.ce` gave against the full one.
    r.contribute({
      id: 'asl.shellholes.ce',
      query: 'fire.unitDrm',
      ref: 'ASLRB B2.3, D5.31',
      label: ({ attack, unit }, env) => `+${shellholeCe(env, attack, unit)} Crew Exposed (no shellhole TEM for a vehicle)`,
      when: ({ attack, unit }, env) => shellholeCe(env, attack, unit) > 0,
      apply: (v, { attack, unit }, env) => v + shellholeCe(env, attack, unit),
    });
    // Case Q (C6.8): no shellhole TEM on the To Hit DR at a vehicle (VTT), nor at a Manhandling stack (ITT).
    r.suppress<'ordnance.thDrm'>({
      id: 'asl.shellholes.noCaseQ',
      query: 'ordnance.thDrm',
      target: 'sk2.th.tem',
      ref: 'ASLRB B2.3, B2.4, C6.8',
      label: 'no shellhole TEM (B2.3, B2.4)',
      when: (sc: ShotCtx, env) => {
        const hex = hexOfLoc(sc.target);
        if (shellholeTem(env, hex) <= 0 || env.query('hex.tem', { hex }, 0) !== shellholeTem(env, hex)) return false;
        return sc.shot.targetType === 'VTT' || (sc.shot.targetType === 'ITT' && (!!sc.movingInfo?.openGround || manhandlersShot(env, sc)));
      },
    });

    // ---------------------------------------------------------------- B2.4, B1.13: entered at the Open Ground cost
    // B2.4: the RtPh entry at the Open Ground cost, Infantry only ("Cavalry ... must enter at the two MF rate").
    r.contribute({
      id: 'asl.shellholes.routOg',
      query: 'rout.openGroundEntry',
      ref: 'ASLRB B2.4',
      apply: (v, { unit, to }, env) => v || (isGroundLoc(to) && !!statics(env).map.hex(hexOfLoc(to)) && isShellholeHex(env, hexOfLoc(to)) && isPersonnelDef(defOf(env, pieceOf(env, unit))) && !isCavalry(env, unit)),
    });
    r.contribute({
      id: 'asl.shellholes.ogStep',
      query: 'move.stepVariants',
      ref: 'ASLRB B2.4',
      apply: (v, { ms, to }, env) => (!ms.vehicle && !ms.manhandle && !!ms.hex && isGroundLoc(to) && !!statics(env).map.hex(hexOfLoc(to)) && isShellholeHex(env, hexOfLoc(to)) ? [...v, { type: 'move.step' as const, to, openGround: true as const }] : v),
    });
    r.contribute({
      id: 'asl.shellholes.ogIllegal',
      query: 'move.stepIllegal',
      ref: 'ASLRB B2.4',
      // Before the rest: it replaces the Starter Kit's refusal of the step.
      layer: -10,
      apply: (v, { ms, to, openGround }, env) => (openGround ? ogStepIllegal(env, ms, to) : v),
    });
    r.contribute({
      id: 'asl.shellholes.ogCost',
      query: 'move.cost',
      ref: 'ASLRB B2.4',
      layer: 2,
      label: '1 MF: the shellhole hex entered as Open Ground (B2.4)',
      when: ({ to, openGround, loc }, env) => !!openGround && (!loc || isGroundLoc(loc)) && isShellholeHex(env, to),
      apply: () => OPEN_GROUND_MF,
    });
    // B2.4 uphill: the two-MF entry is the Open Ground COT plus one for the shellhole, and only the COT doubles at a Crest
    // Line (A4.133; Q&A [K33] to A4.133 & B2.4: "The COT for the OG is doubled to 2 MF +1 MF for entering shellhole for a
    // total of 3"). The hex's two MF become one before the doubling (Base + 50) and the one comes back after it.
    const twoMfEntry = ({ unit, to, openGround, viaRoad, loc }: QueryCtx<'move.cost'>, env: QueryEnv): boolean =>
      !openGround && !viaRoad && (!loc || isGroundLoc(loc)) && isShellholeHex(env, to) && !isVehicleDef(defOf(env, pieceOf(env, unit)));
    r.contribute({
      id: 'asl.shellholes.cotOg',
      query: 'move.cost',
      ref: 'ASLRB B2.4, A4.133',
      layer: 3,
      when: twoMfEntry,
      apply: (v) => v - 1,
    });
    r.contribute({
      id: 'asl.shellholes.enterMf',
      query: 'move.cost',
      ref: 'ASLRB B2.4, A4.133',
      layer: 60,
      label: '+1 MF entering the shellhole (B2.4)',
      when: twoMfEntry,
      apply: (v) => v + 1,
    });
    // B1.13: "treated as Open Ground ... during Defensive First Fire": no TEM there (FFMO is `ffmoApplies`'s).
    r.suppress<'fire.drm'>({
      id: 'asl.shellholes.ogNoTem',
      query: 'fire.drm',
      target: 'sk1.drm.tem',
      ref: 'ASLRB B2.4, B1.13',
      label: 'no shellhole TEM: entered as Open Ground (B2.4)',
      when: ({ attack }, env) => !!attack.moving?.openGround && isShellholeHex(env, hexOfLoc(attack.target)) && env.query('hex.tem', { hex: hexOfLoc(attack.target) }, 0) === shellholeTem(env, hexOfLoc(attack.target)),
    });
  },
};
