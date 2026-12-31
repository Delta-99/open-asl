import type { Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, otherSide, vehiclesAt } from '../common/pieces';
import { locOf } from '../common/location';
import { DR_ORIGINAL, type DrOriginalFn } from '../common/dice';
import { FP, simpleDeclarations, type ApplyResultFn, type FireAttackCtx, type FireDeclaration } from '../sk1/fire';
import { fireTargets } from '../sk1/firePhases';
import { statics } from '../common/pieces';
import { hitLocation } from '../sk3/facing';
import { vehicleLineKill } from './trucks';
import { isKnownTo } from '../sk1/known';
import { setTags } from '../sk1/status';
import { ammoColumn } from '../sk2/ammo';
import { OP, type HitInfo, type ResolveHitFn, type ShotCtx } from '../sk2/ordnance';
import { T2 } from '../sk2/status';
import { aspectHit, tkNumber, type TkAmmo } from '../sk3/toKill';
import { isWreck, vcaOf, vehicle } from '../sk3/status';
import { markBurning } from './vehicleKills';
import { WRECK_BURNING_TAG } from './mgVehicles';

/*
 * Attacking a wreck (ASLRB D10.1): "A non-burning wreck may be attacked by either side, treating the wreck as if it were still
 * the original vehicle ... Wreck counters retain the VCA of the original vehicle but the TCA is the same as the VCA."
 * - Ordnance: a Vehicle Target Type shot of either side may aim at a non-burning wreck in its Location (`ordnance.wreckTargets`),
 *   named where the Location holds more than one vehicle or wreck (A5.2, C3.3). It hits and is resolved as the original
 *   vehicle: its Target Size, the hull/turret Hit Location with the turret along the hull, its Armor Factors by the Target
 *   Facing, the To Kill number of the ammunition. Being eliminated already, the only effect a wreck can suffer is to burn: a
 *   To Kill DR that would have eliminated the vehicle and is ≤ half the Final TK# (C7.6, C7.7 note A for a red CS#) sets it
 *   burning, with its Blaze, smoke and no more +1 TEM or wreck Hindrance (B25.14, D10.3; `asl/wreckBlaze.ts`). Any other
 *   result does nothing; a HE or HEAT hit still leaves its Residual FP as against a vehicle.
 * - Wrecks are not "enemy targets" for OBA (Q&A [K33] to C1.21 & D10.1) nor for a mortar's out-of-LOS target (Q&A [K33] to
 *   C3.33 & D10.1): `asl/obaMission.ts`; a Mortar never uses the Vehicle Target Type anyway.
 * - FT, DC and MOL (A22.34, A23.5, A22.612): a non-burning wreck of either side may be the vehicle such an attack predesignates
 *   (`fire.wreckTarget`; a Placed DC's too, with no PAATC: a wreck is no enemy AFV occupying the Location, A23.3, A11.6). The
 *   attack is resolved as against the original vehicle (its Target Facing, AF, OT; never CE or moving, being a wreck) and its
 *   To Kill result is judged as for a vehicle: a FT/MOL kill below the Final TK# (a FT's Original 2 too) or a DC kill at ≤ half
 *   the Final TK# sets it burning (C7.344, C7.6, C7.7 note A; `asl/vehicleKills.ts`); any other result has no effect on it.
 *   Where no enemy unit is, the fire phase lists offer these attacks at its Location (`fire.extraDeclarations`).
 * - IFT attacks: an IFT attack on its Location attacks the wreck "as if it were still the original vehicle", whichever side it
 *   was: on the ★ Vehicle line for an unarmored vehicle (non-ordnance, mortar, HE FFE or Area Target Type; A7.308, C1.55, D6.7),
 *   burning at a Final DR ≤ half the Kill Number or by an Unlikely Kill dr of 1 (A7.309); for an armored vehicle only a HE Area
 *   Target Type hit or Indirect Fire (C1.55, C3.332), burning at a Final DR ≤ half the K/# DR. Other IFT fire has no effect on
 *   an armored vehicle (no crew is exposed in a wreck). The Location of an unarmored wreck is offered for IFT attacks.
 * CC vs a wreck (D10.1 EXC: no PAATC, no Ambush, CE and Abandoned) is `asl/wreckCc.ts`.
 */

export const WRECK_ATTACK_EVENT = 'asl.wreck.attacked';
export interface WreckAttackEvent {
  weapon: PieceId;
  wreck: PieceId;
  location: 'hull' | 'turret';
  facing: string;
  af: number;
  finalTk: number | null;
  dr: [number, number] | null;
  /** The To Kill DR set it burning. */
  burning: boolean;
}

/** Resolve a To Hit hit on a wreck (D10.1): only a burn has an effect. */
function resolveWreckHit(ctx: Ctx, sc: ShotCtx, h: HitInfo): number[] {
  const wreck = sc.targetVehicle!;
  const p = ctx.state.pieces[wreck]!;
  const d = vehicle(ctx, p)!;
  const ammo = sc.ammo as TkAmmo;
  const { location, facing, af } = aspectHit(ctx, wreck, sc.hex, h.dice, h.ch, sc.loc ?? sc.hex, h);
  const tk = tkNumber(ctx, sc.def, ammo, sc.range);
  let dr: [number, number] | null = null;
  let finalTk: number | null = null;
  let burning = false;
  if (tk !== null) {
    finalTk = (tk + (facing === 'rear' ? 1 : 0)) * (h.ch ? 2 : 1) - af;
    const roll = h.effectsDice ? { dice: [...h.effectsDice], total: h.effectsDice[0] + h.effectsDice[1] } : ctx.roll(`To Kill ${wreck} (wreck, ${location} ${facing}, Final TK ${finalTk})`);
    dr = roll.dice as [number, number];
    const final = roll.total - (d.csRed ? 1 : 0);
    // A kill (Final DR < Final TK#; an Original 12 is a dud) that is ≤ half the Final TK# burns (C7.6, C7.7 note A).
    burning = roll.total !== 12 && roll.total < finalTk && final * 2 <= finalTk && p.tags[WRECK_BURNING_TAG] !== true;
  }
  ctx.emit(WRECK_ATTACK_EVENT, { weapon: sc.weapon, wreck, location, facing, af, finalTk, dr, burning } satisfies WreckAttackEvent);
  if (burning) markBurning(ctx, { vehicle: wreck, rule: 'tk', dr: dr![0] + dr![1], limit: finalTk!, weapon: sc.weapon, finalTk: finalTk!, ...(d.csRed ? { redCs: true } : {}) });
  if (ammo === 'HE' || ammo === 'HEAT') {
    const column = ammoColumn(ctx, sc.def, ammo, 'ITT', false);
    return column === null ? [] : [column];
  }
  return [];
}

/** Whether `p` is a non-burning wreck on the map that may be attacked (D10.1). */
export const attackableWreck = (env: QueryEnv, p: Piece | undefined): p is Piece => !!p && p.loc.kind === 'hex' && isWreck(p) && p.tags[WRECK_BURNING_TAG] !== true && !!vehicle(env, p);

export const WRECK_IFT_EVENT = 'asl.wreck.iftAttacked';
export interface WreckIftEvent {
  wreck: PieceId;
  line: 'vehicle' | 'area';
  column: number;
  dr: number;
  /** What the Final DR had to reach (≤ half of it burns): the Kill Number, or the column's K/# DR. */
  limit: number | null;
  unlikely?: number;
  burning: boolean;
}

/** The highest Final DR giving a K/# or KIA on the column (C1.55). */
function kDrOf(env: QueryEnv, column: number): number | null {
  let best: number | null = null;
  for (let dr = -4; dr <= 20; dr++) {
    const k = statics(env).tables.ift(column, dr).kind;
    if (k === 'K' || k === 'KIA') best = dr;
  }
  return best;
}

/** The latest Original IFT DR (A7.309's Original 2). */
const lastIft = new WeakMap<object, number>();

/** Whether an IFT attack could burn a non-burning wreck in its Location (D10.1; A7.308, C1.55): its DR is then made (A14.1). */
function couldBurnWreck(env: QueryEnv, attack: FireAttackCtx): boolean {
  if (attack.residual || attack.moving || attack.mine || attack.ordnance?.targetType === 'ITT') return false;
  const vehicleLine = !attack.ordnance || !!attack.ordnance.indirect || attack.ordnance.targetType === 'ATT';
  const area = !!attack.ordnance && (!!attack.ordnance.indirect || attack.ordnance.targetType === 'ATT');
  return vehiclesAt(env, attack.target).some((p) => attackableWreck(env, p) && (vehicle(env, p)!.unarmored ? vehicleLine : area));
}

/** An IFT attack on the Location of non-burning wrecks (D10.1): only a burn has an effect. */
function iftOnWrecks(ctx: Ctx, attack: FireAttackCtx, column: number, baseFinal: number, wrecks: Piece[]) {
  const vehicleLine = !attack.ordnance || !!attack.ordnance.indirect || attack.ordnance.targetType === 'ATT';
  const area = !!attack.ordnance && (!!attack.ordnance.indirect || attack.ordnance.targetType === 'ATT');
  for (const w of wrecks) {
    const now = ctx.state.pieces[w.id];
    if (!attackableWreck(ctx, now)) continue;
    const d = vehicle(ctx, now)!;
    const final = baseFinal + ctx.query('fire.unitDrm', { attack, unit: w.id }, 0);
    const red = d.csRed ? 1 : 0;
    if (d.unarmored) {
      if (!vehicleLine) continue;
      // The ★ Vehicle line (A7.308): ≤ half the Kill Number burns; an Original 2 that does not may still by a dr of 1 (A7.309).
      const kill = vehicleLineKill(column);
      let burning = (final - red) * 2 <= kill;
      let unlikely: number | undefined;
      if (!burning && lastIft.get(ctx) === 2) {
        unlikely = ctx.roll(`Unlikely Kill dr for the wreck ${w.id}`, 1).total;
        burning = unlikely === 1;
      }
      ctx.emit(WRECK_IFT_EVENT, { wreck: w.id, line: 'vehicle', column, dr: final, limit: kill, ...(unlikely !== undefined ? { unlikely } : {}), burning } satisfies WreckIftEvent);
      if (burning) markBurning(ctx, { vehicle: w.id, rule: unlikely !== undefined ? 'vehicleLineUnlikely' : 'vehicleLine', dr: final, limit: kill, ...(red ? { redCs: true } : {}) });
      continue;
    }
    if (!area) continue;
    if (attack.ordnance?.targetType === 'ATT') {
      const [white, colored] = attack.ordnance.thDice ?? [1, 1];
      if (ctx.query('vehicle.areaHit', { attack, vehicle: w.id }, { location: hitLocation(white, colored) }).spared) continue;
    }
    // "a Final DR ≤ half of the Final DR that corresponds to a K/# result on that IFT column results in a Burning Wreck" (C1.55).
    const kDr = kDrOf(ctx, column);
    const burning = statics(ctx).tables.ift(column, final).kind === 'KIA' && kDr !== null && (final - red) * 2 <= kDr;
    ctx.emit(WRECK_IFT_EVENT, { wreck: w.id, line: 'area', column, dr: final, limit: kDr, burning } satisfies WreckIftEvent);
    if (burning) markBurning(ctx, { vehicle: w.id, rule: 'area', dr: final, limit: kDr!, ...(red ? { redCs: true } : {}) });
  }
}

export const aslWreckAttackModule: RuleModule = {
  id: 'asl.wreckAttack',
  ref: 'ASLRB D10.1',
  summary: 'A non-burning wreck is a Vehicle Target Type target of either side, resolved as the original vehicle with its TCA along its VCA; only a burn has an effect.',
  requires: ['asl.vehicleKills', 'asl.overstacking'],
  install(r) {
    r.event<WreckAttackEvent>({ type: WRECK_ATTACK_EVENT, apply() {} });
    r.event<WreckIftEvent>({ type: WRECK_IFT_EVENT, apply() {} });

    // ---------------------------------------------------------------- FT, DC and MOL predesignating a wreck
    r.contribute({ id: 'asl.wreckAttack.predesignated', query: 'fire.wreckTarget', ref: 'ASLRB D10.1', apply: (v, { piece }, env) => v || attackableWreck(env, env.state.pieces[piece]) });
    r.contribute({
      id: 'asl.wreckAttack.ftOffered',
      query: 'fire.ftVehicleTargets',
      ref: 'ASLRB D10.1',
      layer: 100,
      apply: (v, { target }, env) => [...v, ...vehiclesAt(env, target).filter((p) => attackableWreck(env, p) && !v.includes(p.id)).sort(byId).map((p) => p.id)],
    });
    // Where no enemy unit is, a wreck's Location is offered for the attacks that may affect it: a FT, MOL or Thrown DC naming
    // it, and IFT attacks where it was an unarmored vehicle.
    r.contribute({
      id: 'asl.wreckAttack.declarations',
      query: 'fire.extraDeclarations',
      ref: 'ASLRB D10.1',
      apply(v, { side, mode }, env) {
        const enemyLocs = new Set(fireTargets(env, side));
        const wrecks = Object.values(env.state.pieces).filter((p) => attackableWreck(env, p));
        const locs = [...new Set(wrecks.map((p) => locOf(env.state, p)).filter((l): l is string => !!l && !enemyLocs.has(l)))].sort();
        if (!locs.length) return v;
        const unarmoredAt = new Set(wrecks.filter((p) => vehicle(env, p)!.unarmored).map((p) => locOf(env.state, p)));
        const ids = new Set(wrecks.map((p) => p.id));
        const offered = simpleDeclarations(env, side, locs, mode).filter((d: FireDeclaration) => (d.vsVehicle !== undefined ? ids.has(d.vsVehicle) : unarmoredAt.has(d.target) && d.mol === undefined && d.dcThrow === undefined));
        return [...v, ...offered];
      },
    });

    // ---------------------------------------------------------------- IFT attacks on its Location
    r.contribute({ id: 'asl.wreckAttack.drNeeded', query: 'dr.needed', layer: 950, ref: 'ASLRB D10.1, A14.1', apply: (v, c, env) => v || !!c.fire?.attacks.some((a) => couldBurnWreck(env, a.attack)) });
    r.procedure<DrOriginalFn>(DR_ORIGINAL, (next) => (ctx, dr) => {
      if (dr.kind === 'IFT') lastIft.set(ctx, dr.total);
      next?.(ctx, dr);
    });
    r.procedure<ApplyResultFn>(FP.applyResult, (next) => (ctx, attack, column, baseFinal, out) => {
      const skip = attack.residual || attack.moving || attack.mine || (attack as { collateralOf?: PieceId }).collateralOf || attack.ordnance?.targetType === 'ITT';
      // The wrecks there before the attack: a vehicle it wrecks is not attacked again as a wreck.
      const wrecks = skip ? [] : vehiclesAt(ctx, attack.target).filter((p) => attackableWreck(ctx, p)).sort(byId);
      next!(ctx, attack, column, baseFinal, out);
      if (wrecks.length) iftOnWrecks(ctx, attack, column, baseFinal, wrecks);
    });

    // "the TCA is the same as the VCA" (D10.1).
    r.on<{ vehicle: PieceId }>({
      id: 'asl.wreckAttack.tca',
      event: 'sk3.vehicle.wrecked',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.vehicle];
        if (!p || !vehicle(ctx, p) || vehicle(ctx, p)!.turret === 'NT') return;
        if (p.tags[T2.ca] !== vcaOf(p)) setTags(ctx, p.id, { [T2.ca]: vcaOf(p) });
      },
    });

    r.contribute({
      id: 'asl.wreckAttack.targets',
      query: 'ordnance.wreckTargets',
      ref: 'ASLRB D10.1',
      apply: (v, { target }, env) => [
        ...v,
        ...vehiclesAt(env, target)
          .filter((p) => isWreck(p) && p.tags[WRECK_BURNING_TAG] !== true && !v.includes(p.id))
          .sort(byId)
          .map((p) => p.id),
      ],
    });
    // "A non-burning wreck may be attacked by either side": its Location is offered for Vehicle Target Type shots in the fire
    // phases even when no enemy unit is there (one's own side's wreck included).
    r.contribute({
      id: 'asl.wreckAttack.offered',
      query: 'ordnance.vttOnlyTargets',
      ref: 'ASLRB D10.1',
      apply: (v, _c, env) => [
        ...new Set([
          ...v,
          ...Object.values(env.state.pieces)
            .filter((p) => p.loc.kind === 'hex' && isWreck(p) && p.tags[WRECK_BURNING_TAG] !== true && !!vehicle(env, p))
            .map((p) => locOf(env.state, p))
            .filter((l): l is string => !!l),
        ]),
      ].sort(),
    });
    // With a wreck and another vehicle (or wreck) in the Location, the shot names the one it aims at (A5.2, C3.3).
    r.contribute({
      id: 'asl.wreckAttack.named',
      query: 'ordnance.vttTargets',
      layer: 100,
      ref: 'ASLRB D10.1, A5.2',
      apply(v, { target, side }, env) {
        const wrecks = env.query('ordnance.wreckTargets', { target, side }, []);
        if (!wrecks.length) return v;
        const live = v.length ? v : vehiclesAt(env, target, otherSide(env.state, side), true).filter((p) => isKnownTo(env, p, side)).map((p) => p.id);
        const all = [...new Set([...live, ...wrecks])].sort();
        return all.length > 1 ? all : v;
      },
    });

    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      const p = sc.shot.targetType === 'VTT' && sc.targetVehicle ? ctx.state.pieces[sc.targetVehicle] : undefined;
      if (!p || !isWreck(p)) return next!(ctx, sc, hit, targets, results);
      if (!hit.hit) return [];
      return resolveWreckHit(ctx, sc, hit);
    });
  },
};
