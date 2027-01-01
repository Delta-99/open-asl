import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleBuilder } from '@asl/engine';
import { byId, defOf, isPersonnelDef } from '../common/pieces';
import { isAt, locOf } from '../common/location';
import { CC_DECLARE, ccStateOf, type CcAttack } from '../sk1/closeCombat';
import { FP, type ApplyResultFn, type FireAttackCtx } from '../sk1/fire';
import { pieceOf, setTags } from '../sk1/status';
import type { IftResult } from '../common/statics';
import { T3, crewCanAct, isCe, isWreck, smokeDispenser, vehicle } from './status';

/*
 * The sN (Nahverteidigungswaffe, Close Defense Weapon System) as a Close Combat attack. SK4 Close Combat sidebar:
 * "Beginning in July 1944, certain German AFV are equipped with a close defense weapon system (Nahverteidigungswaffe). It can
 * be used to make an HE attack on the IFT if the AFV is BU, but only during the CCPh after the AFV has been attacked in that
 * CCPh (or if the AFV is the ambusher). If fired, it attacks all Infantry units (including friendly ones) in the hex with 16
 * FP on the IFT. It cannot be combined with any other attack and no TH roll is needed, however, if the original IFT roll is
 * greater than the usage number (do not add +1 for being BU) there is no effect. No TEM/Smoke or other LOS Hindrances apply
 * to this attack." SK4 7.5: "The sN is also used during the CCPh as an attack vs enemy units, but without placing smoke."
 * ASLRB A11.622 says the same, with full ASL's differences contributed by `asl/cdws.ts`: every unarmored unit and Vulnerable
 * PRC in the Location (`cc.snTargets`), halved vs concealed units (`cc.snColumn`), and armed by an attack on its Personnel
 * Escort too (`cc.snArmedBy`).
 *
 * - `cdwsArmed` marks the AFV when a CC attack hits it in the CCPh; `cdwsFired` when it fires. Both go as the CCPh ends.
 * - One DR, no DRM; no effect when the Original DR exceeds the Usage Number. It is the dispenser's use for the Player Turn
 *   (`T3.smokeUsed`, SK4 7.5; ASLRB D13.2). In the Starter Kit the vehicle makes no other CC attack that phase
 *   (`cc.cdwsEndsVehicleCc`); full ASL lets it (A11.622's example; `asl/cdws.ts`).
 * - It is a CCPh declaration (the CC panel's button), so never during CC Reaction Fire (ASLRB D7.213).
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** The units an sN attack in CC reaches: every Infantry unit in the AFV's hex, friendly ones too (SK4 CC sidebar). */
    'cc.snTargets': { ctx: { vehicle: PieceId }; value: PieceId[] };
    /** The IFT column an sN attack uses against `unit`: 16 (SK4 CC sidebar). */
    'cc.snColumn': { ctx: { vehicle: PieceId; unit: PieceId }; value: number };
    /** Whether a CC attack on `target` lets `vehicle` fire its sN this CCPh: an attack on the AFV itself (SK4 CC sidebar). */
    'cc.snArmedBy': { ctx: { vehicle: PieceId; target: PieceId }; value: boolean };
    /**
     * The Close Defense weapon an AFV fires in CC this way, or null: its sN at the scenario date (`kind: 'sN'`, 16 FP, the
     * smoke dispenser itself). Full ASL adds the Tiger's mine dischargers (`kind: 'M'`, German Vehicle Note 30: "used (in
     * CC/melee only) just like a sN, but with 12 FP and no smoke placement ability"), no smoke dispenser.
     */
    'cc.cdwsWeapon': { ctx: { vehicle: PieceId }; value: CdwsWeapon | null };
    /**
     * Whether a vehicle that fired its Close Defense weapon this CCPh is barred from any other CC attack that phase: true in
     * the Starter Kit ("It cannot be combined with any other attack"); full ASL lets it attack again with its other FP.
     */
    'cc.cdwsEndsVehicleCc': { ctx: { vehicle: PieceId }; value: boolean };
  }
}

export const CDWS_ARMED = 'cdwsArmed';
export const CDWS_FIRED = 'cdwsFired';
export const CDWS_EVENT = 'asl.cdws.fired';
export interface CdwsEvent {
  vehicle: PieceId;
  /** The weapon fired: the sN, or (full ASL) mine dischargers. Absent: the sN. */
  kind?: 'sN' | 'M';
  fp?: number;
  dr: number;
  dice: number[];
  usage: number;
  effect: boolean;
  targets: PieceId[];
}
export type CdwsAction = Action & { type: 'cc.sN'; vehicle: PieceId };
/** A Close Defense weapon: its kind, Usage Number, IFT FP, and whether it is the vehicle's smoke dispenser (`T3.smokeUsed`). */
export interface CdwsWeapon {
  kind: 'sN' | 'M';
  usage: number;
  fp: number;
  dispenser: boolean;
}

/** The phase in which a mark was set: it holds for that CCPh only. */
const phaseKey = (env: QueryEnv) => `${env.state.turn}:${env.state.attacker}:${env.state.phase}`;

/** The Close Defense weapon of vehicle `v` at the scenario date (`cc.cdwsWeapon`), or null if it has none. */
export function cdwsWeapon(env: QueryEnv, v: Piece): CdwsWeapon | null {
  const d = vehicle(env, v);
  const disp = d && smokeDispenser(env, d);
  return env.query('cc.cdwsWeapon', { vehicle: v.id }, disp?.kind === 'sN' ? { kind: 'sN', usage: disp.n, fp: 16, dispenser: true } : null);
}

/** The Usage Number of vehicle `v`'s Close Defense weapon (its sN) at the scenario date, or null if it has none. */
export const cdwsUsage = (env: QueryEnv, v: Piece): number | null => cdwsWeapon(env, v)?.usage ?? null;

/** Why `vehicleId` may not fire its sN in CC now, or null. */
export function cdwsIllegal(env: QueryEnv, vehicleId: PieceId, side?: string): string | null {
  const v = env.state.pieces[vehicleId];
  if (!v || !vehicle(env, v)) return 'Not a vehicle';
  if (side && v.side !== side) return 'Not your vehicle';
  const w = cdwsWeapon(env, v);
  if (!w) return 'The vehicle has no Close Defense Weapon System (sN)';
  const cc = ccStateOf(env);
  if (env.state.phase !== 'CCPh' || !cc?.hex || cc.mph) return 'The sN attacks only in the CCPh (SK4 7.5; ASLRB A11.622)';
  const loc = locOf(env.state, v);
  if (!loc || loc !== cc.hex) return 'The vehicle is not in this CC Location';
  if (isWreck(v) || !crewCanAct(v)) return 'The crew cannot fire the sN now';
  if (isCe(v)) return w.kind === 'M' ? 'The mine dischargers fire, as a sN does, only from a Buttoned Up AFV (German Vehicle Note 30; ASLRB A11.622)' : 'The sN fires only from a Buttoned Up AFV (SK4 7.5; ASLRB A11.622)';
  if (v.tags[CDWS_FIRED] === phaseKey(env)) return w.kind === 'M' ? 'The mine dischargers have fired this CCPh' : 'The sN has fired this CCPh';
  if (w.dispenser && v.tags[T3.smokeUsed]) return 'The dispenser was used this Player Turn (SK4 7.5; ASLRB D13.2)';
  if (cc.ambusher !== v.side && v.tags[CDWS_ARMED] !== phaseKey(env)) return 'The sN fires only after the AFV (in full ASL, or its Personnel Escort) was attacked in this CCPh, or as the Ambusher (SK4 Close Combat; ASLRB A11.622)';
  return null;
}

/** The Infantry units in the AFV's hex, both sides' (the `cc.snTargets` default). */
function infantryInHex(env: QueryEnv, vehicleId: PieceId): PieceId[] {
  const loc = locOf(env.state, pieceOf(env, vehicleId));
  if (!loc) return [];
  return Object.values(env.state.pieces)
    .filter((p) => p.id !== vehicleId && p.loc.kind === 'hex' && isAt(p, loc) && isPersonnelDef(defOf(env, p)))
    .map((p) => p.id)
    .sort();
}

/** The units an sN attack reaches (`cc.snTargets`). */
export const cdwsTargets = (env: QueryEnv, vehicleId: PieceId): PieceId[] => env.query('cc.snTargets', { vehicle: vehicleId }, infantryInHex(env, vehicleId));

function fire(ctx: Ctx, vehicleId: PieceId) {
  const v = pieceOf(ctx, vehicleId);
  const w = cdwsWeapon(ctx, v)!;
  const usage = w.usage;
  const loc = locOf(ctx.state, v)!;
  const targets = cdwsTargets(ctx, vehicleId);
  const roll = ctx.roll(w.kind === 'M' ? `M${usage} mine dischargers of ${vehicleId}` : `sN${usage} Close Defense Weapon System of ${vehicleId}`);
  const effect = roll.total <= usage;
  setTags(ctx, vehicleId, { [CDWS_FIRED]: phaseKey(ctx), ...(w.dispenser ? { [T3.smokeUsed]: true } : {}) });
  ctx.emit(CDWS_EVENT, { vehicle: vehicleId, ...(w.kind === 'M' ? { kind: 'M' as const, fp: w.fp } : {}), dr: roll.total, dice: [...roll.dice], usage, effect, targets } satisfies CdwsEvent);
  if (!effect || !targets.length) return;
  const out: Record<PieceId, IftResult> = {};
  // One attack per IFT column (16, or a rule's lower one for some units), every one on the same DR with no DRM.
  const byColumn = new Map<number, PieceId[]>();
  for (const u of targets) {
    const column = ctx.query('cc.snColumn', { vehicle: vehicleId, unit: u }, w.fp);
    byColumn.set(column, [...(byColumn.get(column) ?? []), u]);
  }
  for (const [column, ts] of [...byColumn].sort((a, b) => b[0] - a[0])) {
    const attack: FireAttackCtx & { cdws: true } = { mode: 'final', side: v.side, target: loc, parts: [], targets: [...ts].sort(), hindrance: 0, cdws: true };
    ctx.proc<ApplyResultFn>(FP.applyResult)(ctx, attack, column, roll.total, out);
  }
}

/** The sN Close Combat attack (installed by the `sk3.cc` module, so the Starter Kit's module list stays as it was). */
export function installSnCc(r: RuleBuilder): void {
  r.event<CdwsEvent>({ type: CDWS_EVENT, apply() {} });
  r.action<CdwsAction>({
    type: 'cc.sN',
    decisionKinds: [CC_DECLARE],
    legal(env, d) {
      const cc = ccStateOf(env);
      if (!cc?.hex) return [];
      return Object.values(env.state.pieces)
        .filter((p) => p.side === d.owner && !cdwsIllegal(env, p.id, d.owner))
        .sort(byId)
        .map((p) => ({ type: 'cc.sN' as const, vehicle: p.id }));
    },
    validate: (env, a, d) => cdwsIllegal(env, a.vehicle, d.owner),
    resolve: (ctx, a) => fire(ctx, a.vehicle),
  });
  // An AFV whose sN is armed is asked to declare even when it has no other CC attack (no MG).
  r.contribute({
    id: 'sk3.cdws.declarable',
    query: 'cc.otherDeclaration',
    ref: 'SK4 Close Combat; ASLRB A11.622',
    apply: (v, { hex, side }, env) => v || Object.values(env.state.pieces).some((p) => p.side === side && locOf(env.state, p) === hex && !cdwsIllegal(env, p.id, side)),
  });
  // "after the AFV has been attacked in that CCPh".
  const arm = (ctx: Ctx, hex: string, targets: PieceId[]) => {
    if (ctx.state.phase !== 'CCPh') return;
    for (const v of Object.values(ctx.state.pieces).sort(byId)) {
      if (!vehicle(ctx, v) || cdwsUsage(ctx, v) === null || locOf(ctx.state, v) !== hex || v.tags[CDWS_ARMED] === phaseKey(ctx)) continue;
      if (targets.some((t) => ctx.query('cc.snArmedBy', { vehicle: v.id, target: t }, t === v.id))) setTags(ctx, v.id, { [CDWS_ARMED]: phaseKey(ctx) });
    }
  };
  r.on<{ hex: string; attack: CcAttack }>({ id: 'sk3.cdws.armByCc', event: 'sk1.cc.attack', handler: (ctx, ev) => arm(ctx, ev.payload.hex, ev.payload.attack.targets) });
  r.on<{ hex: string; vehicle: PieceId }>({ id: 'sk3.cdws.armByCcv', event: 'sk3.cc.vsVehicle', handler: (ctx, ev) => arm(ctx, ev.payload.hex, [ev.payload.vehicle]) });
  // "No TEM/Smoke or other LOS Hindrances apply to this attack", and no other DRM: whatever a unit's DRM came to, none.
  r.contribute({
    id: 'sk3.cdws.noUnitDrm',
    query: 'fire.unitDrm',
    ref: 'SK4 Close Combat; ASLRB A11.622',
    layer: 1000,
    label: 'no DRM: a Close Defense Weapon System attack',
    when: ({ attack }) => (attack as { cdws?: true }).cdws === true,
    apply: () => 0,
  });
  r.contribute({
    id: 'sk3.cdws.noDrm',
    query: 'fire.drm',
    ref: 'SK4 Close Combat; ASLRB A11.622',
    layer: 1000,
    when: ({ attack }) => (attack as { cdws?: true }).cdws === true,
    apply: () => 0,
  });
  // "It cannot be combined with any other attack": no other CC attack by the vehicle that phase.
  r.contribute({
    id: 'sk3.cdws.noOtherAttack',
    query: 'cc.attackIllegal',
    ref: 'SK4 Close Combat; ASLRB A11.622',
    apply: (v, { attack }, env) =>
      v ?? (attack.attackers.some((a) => env.state.pieces[a]?.tags[CDWS_FIRED] === phaseKey(env) && env.query('cc.cdwsEndsVehicleCc', { vehicle: a }, true)) ? 'A vehicle that fired its sN makes no other CC attack this phase (SK4 Close Combat)' : null),
  });
  // The CCPh ends: both marks go.
  r.on<{ phase: string }>({
    id: 'sk3.cdws.ccphEnd',
    event: 'turn.phaseEnded',
    handler(ctx, ev) {
      if (ev.payload.phase !== 'CCPh') return;
      for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[CDWS_ARMED] !== undefined || p.tags[CDWS_FIRED] !== undefined) setTags(ctx, p.id, { [CDWS_ARMED]: null, [CDWS_FIRED]: null });
    },
  });
}
