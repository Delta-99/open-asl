import type { Ctx, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, hexOf, statics } from '../common/pieces';
import type { AmmoKind, GunDef, IftResult } from '../common/statics';
import { iftColumn } from '../sk1/fire';
import { pieceOf } from '../sk1/status';
import type { LocId } from '../common/location';
import { ammoColumn } from '../sk2/ammo';
import { OP, type HitInfo, type ResolveHitFn, type ShotCtx } from '../sk2/ordnance';
import { facingBySameHexDie, facingOf, hitLocation, type Facing } from './facing';
import { T3, isCe, tcaOf, vcaOf, vehicle } from './status';
import { applyVehicleEffect, ceDrmOf, crewTakesResult, possibleShock, prcCollateralOf, stunOutcome } from './vehicleStatus';

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * The Target Facing a hit on `vehicle`'s hull or turret from `from` (a hex) strikes; the default is the hexside the LOS
     * crosses (`facingOf`, by the colored die from within the hex). Full ASL: a vehicle in Bypass by the firer's hex
     * (ASLRB D2.32).
     */
    'vehicle.hitFacing': { ctx: { vehicle: PieceId; from: string; location: 'hull' | 'turret' }; value: Facing };
    /**
     * Whether a Dud To Kill DR (an Original 12) still makes the Collateral Attack on the CE crew: yes in the Starter Kit (SK4
     * 7.12 names only a hit that "does not destroy, Shock, or Stun"); no in full ASL (ASLRB D.8 table note 4, C7.35).
     */
    'vehicle.dudCollateral': { ctx: { vehicle: PieceId; weapon: PieceId }; value: boolean };
    /**
     * The aspect an ordnance hit on a vehicle strikes: the turret/upper superstructure when the colored dr of the
     * Original To Hit DR is less than the white dr, else the hull (ASLRB C3.9), unless a rule says otherwise (a CH vs a
     * Hull Down target is always a turret hit, C3.9).
     */
    'vehicle.hitLocation': { ctx: { vehicle: PieceId; dice: [number, number]; ch: boolean; from?: LocId }; value: 'hull' | 'turret' };
    /**
     * The TK# of a weapon's ammunition at a range, before the rear-facing and Critical Hit changes and the Armor Factor: the
     * Starter Kit table's cell (SK4 7.9, Case D folded in up to 24 hexes); full ASL the Basic TK# plus the Case D range charts
     * (ASLRB C7.11, C7.24). Null when there is none.
     */
    'ordnance.tkNumber': { ctx: { def: GunDef; ammo: TkAmmo; range: number }; value: number | null };
    /**
     * The two dice a To Kill DR against `vehicle` counts, from the dice rolled (`dice`): unchanged in the Starter Kit. Full
     * ASL: a HEAT hit on a Target Facing protected by Schuerzen doubles the lower dr (ASLRB D11.23). A Dud is judged on the
     * dice rolled.
     */
    'vehicle.tkDice': { ctx: { vehicle: PieceId; weapon: PieceId; ammo: TkAmmo; location: 'hull' | 'turret'; facing: Facing; dice: [number, number] }; value: [number, number] };
    /**
     * How many To Kill DR a hit makes, the firer using one of them: one in the Starter Kit. Full ASL: a counter's "4 TK DR"
     * (U.S. Vehicle Note 38: "Make four To Kill DR when using the 12.7 column of the AP To Kill Table; only one DR (firer's
     * choice) is used").
     */
    'ordnance.tkDrCount': { ctx: ShotCtx; value: number };
  }
}

/** The TK# of `def`'s `ammo` at `range` (`ordnance.tkNumber`). */
export function tkNumber(env: QueryEnv, def: GunDef, ammo: TkAmmo, range: number): number | null {
  return env.query('ordnance.tkNumber', { def, ammo, range }, statics(env).tables.toKill(def, ammo, range));
}

/** The aspect a hit with these To Hit dice (white, colored) strikes on `target` (`vehicle.hitLocation`). */
export function hitLocationOf(env: QueryEnv, target: PieceId, dice: [number, number], ch: boolean, from?: LocId): 'hull' | 'turret' {
  return env.query('vehicle.hitLocation', { vehicle: target, dice, ch, ...(from ? { from } : {}) }, hitLocation(dice[0], dice[1]));
}

/*
 * The To Kill process (SK4 3.2.4, 7.9, 7.10, 7.12): a Vehicle Target Type hit strikes the hull or the
 * turret (colored vs white To Hit die) on the front, side or rear (the LOS against the VCA or TCA);
 * the To Kill number of the ammunition at that range, +1 for a rear hit and doubled for a Critical
 * Hit, less the Armor Factor is the Final TK#. A To Kill DR below it destroys the vehicle; equal
 * to it Immobilizes (hull) or Shocks (turret); one more with HE Immobilizes/Shocks likewise, with
 * other ammunition is a Possible Shock (NTC); a MG hit equal to the Final TK# Stuns. A hit that
 * does none of this still attacks a CE crew collaterally with the same DR.
 */

export type TkResult = 'kill' | 'immobilized' | 'shock' | 'possibleShock' | 'stun' | 'dud' | 'none';

export interface ToKillOutcome {
  location: 'hull' | 'turret';
  facing: Facing;
  af: number;
  tk: number;
  modifiedTk: number;
  finalTk: number;
  dr: [number, number];
  /** The dice rolled, when a rule changed what the DR counts (`vehicle.tkDice`; full ASL Schuerzen, ASLRB D11.23). */
  rolled?: [number, number];
  /** Every To Kill DR made when the hit makes several, the firer using `dr` (`ordnance.tkDrCount`). */
  drs?: [number, number][];
  result: TkResult;
  shocked?: boolean;
  /** A stun result: what it does to this vehicle (a second stun, or one on a One Man Turret, is a STUN). */
  stunned?: 'stun' | 'STUN';
}

/** TK ammunition the tables know; Smoke and WP never reach a To Kill roll. */
/** Ordnance ammunition with a To Kill table; Flamethrowers and DCs roll on the HE & Flame table too (reported with their own labels). */
export type TkAmmo = 'AP' | 'APCR' | 'APDS' | 'HEAT' | 'HE';
/** Full ASL adds the MOL (ASLRB A22.612: its To Kill DR on the C7.34 MOL column; `weapon` names the thrower, a MOL having no counter). */
export type TkWeaponAmmo = TkAmmo | 'FT' | 'DC' | 'MOL';

/** Which aspect and facing a shot at `target` from `firerHex` (the firing Location `from`, when known) strikes, and the Armor Factor there. */
export function aspectHit(env: QueryEnv, target: PieceId, firerHex: string, dice: [number, number], ch = false, from?: LocId, place?: Pick<HitInfo, 'location' | 'locDice' | 'af'>): { location: 'hull' | 'turret'; facing: Facing; af: number } {
  const map = statics(env).map;
  const p = pieceOf(env, target);
  const d = vehicle(env, p)!;
  const colored = dice[1];
  // A rule may name the aspect, or the dice that place it (full ASL, ASLRB C3.6–C3.8).
  const location = place?.location ?? hitLocationOf(env, target, place?.locDice ?? dice, ch, from);
  const at = hexOf(env.state, p)!;
  const spine = location === 'turret' ? tcaOf(env, p) : vcaOf(p);
  const afs = location === 'turret' ? d.af.turret : d.af.hull;
  const facing = env.query('vehicle.hitFacing', { vehicle: target, from: firerHex, location }, firerHex === at ? facingBySameHexDie(colored) : facingOf(map.hex(at)!.cube, spine, map.hex(firerHex)!.cube, afs));
  return { location, facing, af: place?.af ?? afs[facing] };
}

/** The To Kill numbers of a shot against `target` for every aspect, for previews (null when the ammunition has no TK#). */
export function toKillNumbers(env: QueryEnv, sc: ShotCtx): { tk: number | null; hull: Record<Facing, number>; turret: Record<Facing, number> } | null {
  const d = vehicle(env, pieceOf(env, sc.targetVehicle!));
  if (!d) return null;
  const tk = tkNumber(env, sc.def, sc.ammo as TkAmmo, sc.range);
  return { tk, hull: d.af.hull, turret: d.af.turret };
}

/** The printed IFT FP of a SW (a MG or ATR) firing as ordnance, or null when the weapon is no SW. */
function swIftFp(env: QueryEnv, weapon: PieceId): number | null {
  const p = env.state.pieces[weapon];
  if (!p) return null;
  const d = defOf(env, p);
  return d.kind === 'sw' && d.fp > 0 ? d.fp : null;
}

function resolveToKill(ctx: Ctx, sc: ShotCtx, h: HitInfo, results: Record<PieceId, IftResult>): number[] {
  const target = sc.targetVehicle!;
  const p = pieceOf(ctx, target);
  const d = vehicle(ctx, p)!;
  const ammo = sc.ammo as TkAmmo;
  const { location, facing, af } = aspectHit(ctx, target, sc.hex, h.dice, h.ch, sc.loc ?? sc.hex, h);
  const tk = tkNumber(ctx, sc.def, ammo, sc.range);
  if (tk === null) {
    ctx.emit('sk3.toKill', { weapon: sc.weapon, target, ammo, location, facing, af, tk: null, modifiedTk: null, finalTk: null, dr: null, result: 'none', ch: h.ch });
    return [];
  }
  const modifiedTk = (tk + (facing === 'rear' ? 1 : 0)) * (h.ch ? 2 : 1);
  const finalTk = modifiedTk - af;
  // A Multiple Hit's chosen To Kill DR was rolled already (full ASL, ASLRB C3.8).
  const tkDice = (rolled: [number, number]) => ctx.query('vehicle.tkDice', { vehicle: target, weapon: sc.weapon, ammo, location, facing, dice: rolled }, rolled);
  const count = h.effectsDice ? 1 : Math.max(1, ctx.query('ordnance.tkDrCount', sc, 1));
  // Several To Kill DR, the firer using one (full ASL): the lowest Final DR, which no other betters (a Dud only if all are 12).
  const rolls = Array.from({ length: count }, (_, i) =>
    h.effectsDice ? { label: 'To Kill', dice: [...h.effectsDice], total: h.effectsDice[0] + h.effectsDice[1] } : ctx.roll(`To Kill ${target} (${location} ${facing}, Final TK ${finalTk}${count > 1 ? `, DR ${i + 1} of ${count}` : ''})`),
  );
  const counted = (r: (typeof rolls)[number]) => tkDice(r.dice as [number, number]).reduce((a, b) => a + b, 0);
  const roll = rolls.reduce((best, r) => (counted(r) < counted(best) ? r : best));
  const rolled = roll.dice as [number, number];
  const dice = tkDice(rolled);
  const changed = dice[0] !== rolled[0] || dice[1] !== rolled[1];
  const dr = dice[0] + dice[1];
  const mg = sc.def.type === 'MG';
  let result: TkResult;
  if (roll.total === 12) result = 'dud';
  else if (dr < finalTk) result = 'kill';
  else if (dr === finalTk) result = mg ? 'stun' : location === 'hull' ? 'immobilized' : 'shock';
  else if (dr === finalTk + 1 && !mg) result = ammo === 'HE' ? (location === 'hull' ? 'immobilized' : 'shock') : 'possibleShock';
  else result = 'none';
  const out: ToKillOutcome = { location, facing, af, tk, modifiedTk, finalTk, dr: dice, ...(changed ? { rolled } : {}), ...(count > 1 ? { drs: rolls.map((r) => r.dice as [number, number]) } : {}), result };
  const by = `${ammo} hit (${location} ${facing}, TK ${finalTk}, DR ${dr})`;
  // A Possible Shock is settled by the crew's NTC before the result is reported.
  if (result === 'possibleShock') out.shocked = possibleShock(ctx, target, by);
  // A stun on a vehicle already stunned, or on a One Man Turret, is a STUN: report what it becomes.
  if (result === 'stun') out.stunned = stunOutcome(ctx, pieceOf(ctx, target));
  ctx.emit('sk3.toKill', { weapon: sc.weapon, target, ammo, ch: h.ch, ...out });
  switch (result) {
    case 'kill':
      applyVehicleEffect(ctx, target, 'wreck', by, { ordnanceHit: { sc, hit: h } });
      break;
    case 'immobilized':
      applyVehicleEffect(ctx, target, 'immobilized', by);
      break;
    case 'shock':
      applyVehicleEffect(ctx, target, 'shock', by);
      break;
    case 'stun':
      applyVehicleEffect(ctx, target, 'stun', by);
      break;
  }
  // "using the IFT firepower of the attacking weapon and ammo type" (SK4 7.12; ASLRB D.8): a MG or ATR, a SW with its own
  // printed FP, attacks on that FP's column; ordnance on its ammunition's column.
  const collateralCol = (): number | null => {
    const swFp = sc.def.type === 'MG' || sc.def.type === 'ATR' ? swIftFp(ctx, sc.weapon) : null;
    const column = swFp ?? ammoColumn(ctx, sc.def, ammo as Exclude<AmmoKind, 'SMOKE' | 'WP'>, 'ITT', false);
    return column === null ? null : iftColumn(ctx, column);
  };
  // Full ASL: the Specific Collateral Attack on its Vulnerable Passengers and Riders (ASLRB D.8A), unless the hit destroyed it
  // or was a Dud (D.8 table notes 1, 4); only its Riders if the hit Shocked or Stunned it (`asl/prc.ts`). None in the Starter
  // Kit. Before the crew's own Collateral result: they take the same attack, and the crew's Stun or Recall from it spares
  // no Passenger (D.8A EX: "The CE Crew immediately undergo a Specific Collateral Attack ... (as would any CE Passengers)").
  if (result !== 'kill' && result !== 'dud') {
    const col = collateralCol();
    if (col !== null) prcCollateralOf(ctx, { vehicle: target, column: col, originalDr: dr, kind: 'specific', reason: `Specific Collateral Attack (${ammo} hit, ASLRB D.8A)`, out: results });
  }
  // Collateral Attack (7.12): a hit that did not destroy, Shock or Stun the AFV attacks its CE crew with the same DR. SK4
  // 7.12 makes no exception for a Dud; full ASL does (`vehicle.dudCollateral`).
  const collateralHit = result === 'none' || result === 'immobilized' || (result === 'possibleShock' && !out.shocked) || (result === 'dud' && ctx.query('vehicle.dudCollateral', { vehicle: target, weapon: sc.weapon }, true));
  if (collateralHit && isCe(pieceOf(ctx, target))) {
    const col = collateralCol();
    if (col !== null) {
      // The CE DRM of the Target Facing the hit came through (full ASL, ASLRB D5.31; the counter's in the Starter Kit).
      const ceDrm = ceDrmOf(ctx, target, { facing, location, from: sc.hex });
      const final = dr + ceDrm;
      const res = statics(ctx).tables.ift(col, final);
      ctx.emit('sk3.collateral', { weapon: sc.weapon, target, column: col, dr: roll.dice as [number, number], drm: ceDrm, result: res });
      results[target] = res;
      crewTakesResult(ctx, target, res, 'Collateral Attack');
    }
  }
  // Residual FP (3.3.5): a HE or HEAT To Kill attempt leaves it like an IFT attack on the weapon's column.
  if (ammo === 'HE' || ammo === 'HEAT') {
    const column = ammoColumn(ctx, sc.def, ammo, 'ITT', false);
    return column === null ? [] : [column];
  }
  return [];
}

export const toKillModule: RuleModule = {
  id: 'sk3.toKill',
  ref: 'SK4 3.2.4, 6.1, 7.1, 7.9, 7.10, 7.12',
  summary: 'The To Kill process: hit location and facing, Armor Factors, the AFV Destruction Table, Collateral Attacks.',
  requires: ['sk2.ordnance', 'sk3.vehicleStatus'],
  install(r) {
    r.event<{ weapon: PieceId; target: PieceId; ammo: TkWeaponAmmo; ch: boolean; location: 'hull' | 'turret'; facing: Facing; af: number; tk: number | null; modifiedTk: number | null; finalTk: number | null; dr: [number, number] | null; rolled?: [number, number]; drs?: [number, number][]; result: TkResult; shocked?: boolean; stunned?: 'stun' | 'STUN'; explain?: { id: string; label: string }[]; /** DRM to a FT To Kill DR (full ASL, ASLRB C7.344): the DR's Final value is `dr` + `drm`. */ drm?: number; drmExplain?: { id: string; label: string }[] }>({ type: 'sk3.toKill', apply() {} });
    r.event<{ weapon: PieceId; target: PieceId; column: number; dr: [number, number]; drm: number; result: IftResult }>({ type: 'sk3.collateral', apply() {} });
    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      if (sc.shot.targetType !== 'VTT') return next!(ctx, sc, hit, targets, results);
      if (!hit.hit || !sc.targetVehicle) return [];
      return resolveToKill(ctx, sc, hit, results);
    });
    // The vehicle keeps its tags; nothing else to do when it is "eliminated" as a wreck (it is not).
    void T3;
  },
};
