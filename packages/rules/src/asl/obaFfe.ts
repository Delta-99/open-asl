import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import type { IftResult } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { hexOfLoc, isGroundLoc, levelOfLoc, locId, locOf, type LocId } from '../common/location';
import { byId, defOf, hexOf, isVehicleDef, statics } from '../common/pieces';
import { AP, type AdvanceAction, type AdvanceEnterFn } from '../sk1/advance';
import { FP, couldInflictNmc, withoutSecrets, type ApplyResultFn, type AttackResolvedFn, type BeforeApplyFn, type FireAttackCtx } from '../sk1/fire';
import { phaseOwner } from '../sk1/firePhases';
import { P as MP, type FlushFn, type RandomSelectFn } from '../sk1/morale';
import { MOVE_ENTER, MOVE_ENTERED, moveState, movingInfo, type MoveEnterFn, type MoveEnteredFn } from '../sk1/movement';
import { ROUT_ENTER, ROUT_ENTERED, type RoutEnterFn, type RoutEnteredFn } from '../sk1/rout';
import { T, hasDm, isBroken, mmc, setTags, smc } from '../sk1/status';
import { dropConcealment } from '../sk4/concealment';
import { isConcealed } from '../sk4/status';
import { terrainOf, type LosTrace } from '../sk1/terrain';
import { T3, isWreck } from '../sk3/status';
import { FIRE_PROC, blazeAt, burnable as burnableLoc, columnOnLos, type TryFlameFn } from './fire';
import { FFE_AT_QUERY, FFE_ENTER, type FfeEnterFn } from './ffeEnter';
import { fortLocationsKnownTo, isPillboxLoc } from './fortifications';
import { isEntrenched } from './entrenchments';
import { ffeHexEffects } from './obaFort';
import { isBuildingLoc } from './rubble';
import { isBerserk, isHeroic } from './heatOfBattle';
import { OBA_STATE_EVENT, batteryState, forgoContact, obaBatteries, obaBattery, obaContactIllegal, obaCutLines, obaStamp, type BatteryState, type ObaBatteryDef } from './oba';
import { MANDATORY_STEPS, batteriesDirectedBy, ffeArea, isSmokeType, isWpType, obaDirector, obaStep, type FfeStage, type ObaFfe, type ObaMissionType } from './obaMission';
import { placeFfeSmoke } from './obaSmoke';
import { placeShellhole } from './shellholes';
import { runImmobilizationTcs } from './vehicleKills';
import { maxKia } from './trucks';
import { harassFp, barrageFp, obaFp } from './obaTables';
import { wpFiresPossible, wpFlameDrm, wpNmc } from './wp';

/*
 * Offboard Artillery: the Fire For Effect (ASLRB C1.5-C1.57).
 *
 * C1.5: "A new Fire Mission always begins with the FFE:1 side of the counter face-up. After resolution in that PFPh or DFPh
 * it is replaced with that battery's FFE:2 counter, and after resolution in the next friendly PFPh/DFPh (whichever comes
 * first) that FFE:2 is flipped to its FFE:C side ... Once placed, a FFE:1/2 must be resolved at the start of that fire
 * phase". It is resolved when the request sequence places, moves or leaves it (`obaFfeDue`), and, for a battery whose
 * Observer has no Contact (C1.22: "the FFE would continue to be resolved as per 1.5-.51"), at once when no Contact attempt
 * is possible in the phase, after a failed attempt, or as the start of the phase ends without one. Once a phase.
 *
 * "Each FFE:1 and FFE:2 attacking in the PFPh/DFPh is resolved on the IFT vs all (including friendly; see 1.54) units ... in
 * each hex of its Blast Area, using a separate DR vs each hex and the FP that corresponds to the battery's Caliber Size
 * (C.6) ... A hex devoid of units is still attacked if there is a possibility of Fire/rubble/shellhole creation,
 * minefield/Fortification/weapon elimination, and/or effects vs HIP units or Field Phone security area (1.23)." The rule names the hexes that must be
 * rolled even when empty; a DR on any other hex can change nothing. So every onboard Blast Area hex is rolled: which hexes
 * are rolled then never depends on a hidden unit, a hidden Fortification or the secret Security Area (A12.3, C1.23), and
 * every Location of a hex takes its DR (B23.32), occupied or not, so no attack tells an occupied Location from an empty one.
 *
 * C1.52: TEM as for Indirect Fire (Air Burst in woods, B13.3; no Height Advantage; "Hindrances/SMOKE never affect FFE IFT
 * resolution"). C1.53: an Original 2 is a CH: FP doubled, beyond 36 FP the 36 column with -1 per whole 8 FP over it (C.7),
 * positive TEM reversed (C3.71). C.7: ≥ 250mm adds -1 per 50mm over 200mm. C1.56: not halved vs concealed units. C1.55: an
 * AFV is attacked on the Area Target Type's vehicle line (`sk3/vehicleFire.ts`), its hit location by the OBA's Original IFT
 * DR, "no more vehicle counters can be affected than the highest KIA# of that IFT column" (A7.308: Random Selection).
 * C1.23: an Original KIA DR in a Field Phone's Security Area cuts its line (`obaCutLines`).
 *
 * C1.51 (entering): "A HE/WP FFE:1/2/C also attacks each unit/stack that enters a hex of the Blast Area during the
 * MPh/RtPh/APh/CCPh ... [or] moving to a higher building level ... a new resolution DR is made each time ...; FFMO/FFNAM can
 * apply during the MPh (only); and no terrain, Fortifications or other units in the hex can be affected."
 *
 * C1.54: "Each non-heroic, non-berserk unit [EXC: an Observer within that Blast Area due to his Accurate placement/Correction
 * of that FFE; ...] has its Morale Level ... lowered by one while within the Blast Area of a friendly HE/WP FFE"; the
 * prisoners of the other side too (Q&A to A20 & C1.54).
 *
 * C1.57: "A HE Concentration (1.7) FFE of ≥ 70mm is considered a two level +1 LOS Hindrance to any LOS traced into, through,
 * within, or from its Blast Area hex(es). This Hindrance DRM never exceeds +1 per FFE"; two FFEs are two Hindrances (Q&A).
 *
 * The other Fire Missions (C1.7). Harassing Fire (C1.72): its 19-hex Blast Area at the Firepower Chart's Harassing column
 * (a third), a CH at double the full FP (C3.75); a HE FFE otherwise (entering, Morale, the line cut), but no HE
 * Concentration, so no C1.57 Hindrance. SMOKE (C1.71): no attack, no DR; its counters (`obaSmoke.ts`). WP (C1.71, C3.76):
 * its counters, and "a separate resolution DR ... for each Blast Area hex attacked during the PFPh and DFPh, and for each
 * unit/stack attacked as per 1.51. This DR always precedes the WP NMC DR, and during the PFPh and DFPh is also used to
 * determine whether a Flame has occurred as per A24.32"; an Original 2 is a CH (C1.53), so the TEM is added (C3.7). "A WP
 * FFE subjects all vulnerable units/PRC in every Blast Area hex—not just those in Locations where WP counters are placed—to
 * an A24.31 NMC" (`wpNmc`); entering one (C1.51) is that NMC.
 */

export const OBA_FFE_FIRE_EVENT = 'asl.oba.ffeFire';
export const OBA_FFE_FLIP_EVENT = 'asl.oba.ffeFlip';
export const OBA_FFE_ENTER_EVENT = 'asl.oba.ffeEnter';
/** C1.57: a HE Concentration of this caliber or more hinders LOS. */
export const FFE_HINDRANCE_CALIBER = 70;

/** One Location's share of a FFE hex's DR, as both players see it (no unit named). */
export interface FfeLocRoll {
  loc: LocId;
  /** The DRM every unit there takes, without a secret one (`withoutSecrets`). */
  drm: number;
  final: number;
  result: string;
}
export interface FfeHexRoll {
  hex: HexId;
  dice: [number, number];
  column: number;
  ch: boolean;
  /** The Original DR is a KIA on the column (C1.23). */
  kia: boolean;
  locs: FfeLocRoll[];
}

// ---------------------------------------------------------------- the FP

/** The highest IFT column at most `fp`. */
const columnAtMost = (env: QueryEnv, fp: number): number => statics(env).tables.iftColumns.filter((c) => c <= fp).pop() ?? fp;

/**
 * The IFT column and bonus DRM of the battery's HE Concentration (C.6, C.7), a CH's doubled FP included (C1.53, C3.71: over
 * 36 FP, the 36 column with -1 per whole 8 FP over 36).
 */
export function ffeColumn(env: QueryEnv, def: ObaBatteryDef, ch: boolean, type: ObaMissionType = 'he'): { column: number; drm: number } {
  const { fp, drm } = obaFp(def.caliber);
  // C1.72: Harassing Fire on its own column; E12.5: a Barrage one column to the left of the HE Concentration's (the chart's
  // Barrage column); C3.75: either one's CH "with double the full FP of that OBA—not double its lowered FP".
  if (!ch && type === 'harass') return { column: harassFp(def.caliber) ?? fp, drm: 0 };
  if (!ch && type === 'barrage') return { column: barrageFp(def.caliber) ?? fp, drm: 0 };
  if (!ch) return { column: fp, drm };
  const doubled = fp * 2;
  if (doubled > 36) return { column: 36, drm: drm - Math.floor((doubled - 36) / 8) };
  return { column: columnAtMost(env, doubled), drm };
}

/** The highest Final DR that is a KIA on the column, or null. */
function kiaDr(env: QueryEnv, column: number): number | null {
  let best: number | null = null;
  for (let dr = -6; dr <= 14; dr++) if (statics(env).tables.ift(column, dr).kind === 'KIA') best = dr;
  return best;
}

const resultWord = (r: { kind: string; n?: number }) => (r.kind === 'none' ? '—' : r.kind === 'KIA' ? `${r.n ?? 1}KIA` : r.kind === 'K' ? `K/${r.n ?? 1}` : r.kind === 'MC' ? `${r.n ?? 1}MC` : r.kind);

// ---------------------------------------------------------------- what is attacked

const isUnit = (env: QueryEnv, p: Piece) => !!mmc(env, p) || !!smc(env, p) || (isVehicleDef(defOf(env, p)) && !isWreck(p));

/** The units an attack on a Location reaches: every unit of either side in it (C1.5), hidden ones included. */
function unitsAt(env: QueryEnv, loc: LocId): PieceId[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && locOf(env.state, p) === loc && isUnit(env, p))
    .sort(byId)
    .map((p) => p.id);
}

// ---------------------------------------------------------------- one attack on a Location

interface FfeAttack {
  attack: FireAttackCtx;
  /** The full DRM (secret parts included) and the one shown. */
  drm: number;
  shown: number;
  column: number;
}

function ffeAttackAt(ctx: Ctx, def: ObaBatteryDef, loc: LocId, dice: [number, number], targets: PieceId[], o: { moving?: FireAttackCtx['moving']; entry?: boolean; type?: ObaMissionType } = {}): FfeAttack {
  const ch = dice[0] + dice[1] === 2;
  const { column: printed, drm: bonus } = ffeColumn(ctx, def, ch, o.type);
  // HE into Marsh is halved (ASLRB B16.31).
  const halved = ctx.query('fire.heFpInto', { target: loc, fp: printed, kind: 'oba' }, printed);
  const column = halved === printed ? printed : columnAtMost(ctx, halved);
  const airBurst = !!terrainOf(ctx, loc).airBursts;
  const attack: FireAttackCtx = {
    mode: 'final',
    side: def.side,
    target: loc,
    parts: [],
    targets,
    hindrance: 0,
    ...(o.moving ? { moving: o.moving } : {}),
    ordnance: { targetType: 'ATT', ch, column, thDice: dice, indirect: true, oba: true, ...(airBurst ? { airBurst } : {}), ...(o.entry ? { ffeEntry: true } : {}) },
  };
  const full = ctx.explain('fire.drm', { attack }, 0);
  // What both players are shown: the Location's DRM as for no unit in particular (no secret part), so that it never tells
  // what is there (a hidden unit's own DRMs are applied to it in the result alone).
  const shown = withoutSecrets(ctx.explain('fire.drm', { attack: { ...attack, targets: [] } }, 0)).value + bonus;
  return { attack, drm: full.value + bonus, shown, column };
}

/** C1.55, A7.308: at most the column's highest KIA# of the vehicles in a Location are affected (Random Selection). */
function capVehicles(ctx: Ctx, targets: PieceId[], column: number): PieceId[] {
  const vs = targets.filter((u) => isVehicleDef(defOf(ctx, ctx.state.pieces[u]!)));
  const most = maxKia(ctx, column);
  if (vs.length <= most) return targets;
  const keep = new Set(ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, vs, most, 'FFE: the vehicles affected (ASLRB C1.55, A7.308)'));
  return targets.filter((u) => !vs.includes(u) || keep.has(u));
}

function applyFfe(ctx: Ctx, def: ObaBatteryDef, a: FfeAttack, dice: [number, number], o: { group?: LocId[]; entry?: boolean }) {
  const total = dice[0] + dice[1];
  const final = total + a.drm;
  // No `sk1.fire.attack`: the FFE is no attack of the side's that ends the start of its phase (C1.2), and its DRs are shown
  // by `asl.oba.ffeFire`/`asl.oba.ffeEnter`.
  // B24.11: a HE KIA on the Original DR may rubble the building first (not an entering attack: "no terrain ... can be affected").
  const rubbled = !o.entry && ctx.proc<BeforeApplyFn>(FP.beforeApply)(ctx, { target: a.attack.target, by: 'he', column: a.column, originalDr: total, caliber: def.caliber, side: def.side, ...(o.group && o.group.length > 1 ? { group: o.group } : {}) });
  const attack = { ...a.attack, targets: capVehicles(ctx, a.attack.targets.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex'), a.column) };
  // A10.62: "To be considered fired by ordnance ... a non-Smoke FFE must have been resolved in the hex", with "enough FP ...
  // to possibly inflict at least a NMC": a broken unit it attacks is DM (an entering one too: it is attacked by that FP).
  if (!rubbled)
    for (const u of attack.targets) {
      const p = ctx.state.pieces[u];
      if (!p || !(mmc(ctx, p) || smc(ctx, p)) || !isBroken(p) || hasDm(p)) continue;
      if (couldInflictNmc(ctx, a.column, a.drm + ctx.query('fire.unitDrm', { attack, unit: u }, 0), 0)) setTags(ctx, u, { [T.dm]: true });
    }
  const out: Record<PieceId, IftResult> = {};
  const concealedVehicles = attack.targets.filter((u) => isVehicleDef(defOf(ctx, ctx.state.pieces[u]!)) && isConcealed(ctx.state.pieces[u]!));
  if (!rubbled && attack.targets.length) ctx.proc<ApplyResultFn>(FP.applyResult)(ctx, attack, a.column, final, out);
  // Q&A [K33] to A12.2: a concealed AFV, even with no vulnerable PRC, loses its "?" to a non-ordnance attack's PTC or worse
  // "only if that non-ordnance attack is OBA" (in a Good Order enemy ground unit's LOS, at any range: A12.14 Case A).
  for (const v of concealedVehicles) if (out[v] && out[v].kind !== 'none' && ctx.state.pieces[v]?.loc.kind === 'hex') dropConcealment(ctx, [v], 'hit', [hexOfLoc(a.attack.target)]);
  if (!o.entry)
    ctx.proc<AttackResolvedFn>(FP.attackResolved)(ctx, {
      target: a.attack.target,
      by: 'he',
      result: statics(ctx).tables.ift(a.column, final).kind,
      malfunctioned: false,
      side: def.side,
      originalResult: statics(ctx).tables.ift(a.column, total).kind,
      originalDr: total,
      ...(rubbled ? { rubbled: true } : {}),
      indirect: { column: a.column },
    });
  ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
}

// ---------------------------------------------------------------- the resolution

function saveFfe(ctx: Ctx, id: string, st: BatteryState, ffe: ObaFfe) {
  ctx.emit(OBA_STATE_EVENT, { battery: id, state: { ...st, ffe } });
}

/** Whether the battery's FFE:1/2 is still to be resolved in this phase (C1.5). */
export function ffeDueNow(env: QueryEnv, id: string): boolean {
  const def = obaBattery(env, id);
  const f = batteryState(env, id).ffe;
  // A Creeping Barrage is resolved by its own steps (E12.73, E12.731).
  if (!def || !f || f.stage === 'C' || f.resolvedAt === obaStamp(env) || f.creeping) return false;
  if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return false;
  // E7.62: a Mistaken Attack's FFE:2 is resolved in a fire phase of the side directing it.
  return phaseOwner(env) === obaDirector(env, def);
}

/**
 * C1.5: the battery's FFE:1/2 attacks its Blast Area (one DR per hex, every Location of the hex), then FFE:1 becomes FFE:2
 * and FFE:2 FFE:C. The DRs are rolled first and shown together (`asl.oba.ffeFire`), then each Location's attack is applied.
 */
export function resolveFfe(ctx: Ctx, id: string, force = false) {
  // `force`: a Creeping Barrage's own step (E12.73, E12.731), in a "pre-Game Turn" too.
  if (force ? batteryState(ctx, id).ffe?.stage === 'C' || !batteryState(ctx, id).ffe : !ffeDueNow(ctx, id)) return;
  const def = obaBattery(ctx, id)!;
  const f = batteryState(ctx, id).ffe!;
  if (isSmokeType(f.type)) {
    resolveSmokeFfe(ctx, def, f);
    if (!ctx.state.result) flip(ctx, id, def);
    return;
  }
  const area = ffeArea(ctx, f);
  const plan = area.map((hex) => {
    const dice = ctx.roll(`FFE DR (${id}) on ${hex}`, 2).dice as [number, number];
    const locs = ctx.query('fire.indirectLocations', { target: hex }, [hex]);
    return { hex, dice, locs: locs.map((loc) => ({ loc, a: ffeAttackAt(ctx, def, loc, dice, unitsAt(ctx, loc), { type: f.type }) })) };
  });
  const hexes: FfeHexRoll[] = plan.map(({ hex, dice, locs }) => {
    const { column } = ffeColumn(ctx, def, dice[0] + dice[1] === 2, f.type);
    // A hidden pillbox's Location is attacked but not shown (B30.34; A12.3).
    const publicLocs = fortLocationsKnownTo(ctx, hex, null);
    const kd = kiaDr(ctx, ffeColumn(ctx, def, false, f.type).column);
    return {
      hex,
      dice,
      column,
      ch: dice[0] + dice[1] === 2,
      kia: kd !== null && dice[0] + dice[1] <= kd,
      locs: locs.filter(({ loc }) => publicLocs.includes(loc)).map(({ loc, a }) => ({ loc, drm: a.shown, final: dice[0] + dice[1] + a.shown, result: resultWord(statics(ctx).tables.ift(a.column, dice[0] + dice[1] + a.shown)) })),
    };
  });
  ctx.emit(OBA_FFE_FIRE_EVENT, { battery: id, side: def.side, at: f.at, stage: f.stage, type: f.type, area, hexes, ...(f.rocket ? { rocket: true } : {}) });
  for (const p of plan) {
    for (const { a } of p.locs) {
      applyFfe(ctx, def, a, p.dice, { group: p.locs.map((x) => x.loc) });
      if (ctx.state.result) return;
    }
    // C1.23: an Original KIA DR in a Security Area cuts the line.
    if (hexes.find((h) => h.hex === p.hex)?.kia) obaCutLines(ctx, def.side, p.hex);
    // Wire, mines, a pillbox, a roadblock (B26.52, B28.62, B30.92, B29.5).
    const total = p.dice[0] + p.dice[1];
    ffeHexEffects(ctx, { hex: p.hex, type: f.type, caliber: def.caliber, dr: total, column: ffeColumn(ctx, def, total === 2, f.type).column });
    if (ctx.state.result) return;
    // B2.1: an Original KIA of a Concentrated HE FFE of ≥ 150mm (Rocket OBA's is one, C1.9) makes a shellhole.
    if (f.type === 'he' && def.caliber >= 150 && hexes.find((h) => h.hex === p.hex)?.kia) placeShellhole(ctx, p.hex, 'ffe');
  }
  // D5.5: the Immobilization TC of a vehicle the FFE Immobilized comes once its attacks are resolved. A FFE resolves in
  // after-action hooks and at the start of a phase as well as in actions, so it does not wait for the after-action TC hook.
  runImmobilizationTcs(ctx);
  if (ctx.state.result) return;
  flip(ctx, id, def);
}

/** C1.5: after its resolution the FFE:1 becomes a FFE:2, the FFE:2 a FFE:C. */
function flip(ctx: Ctx, id: string, def: ObaBatteryDef) {
  const st = batteryState(ctx, id);
  if (!st.ffe) return;
  const to: FfeStage = st.ffe.stage === 1 ? 2 : 'C';
  saveFfe(ctx, id, st, { ...st.ffe, stage: to, resolvedAt: obaStamp(ctx) });
  ctx.emit(OBA_FFE_FLIP_EVENT, { battery: id, side: def.side, at: st.ffe.at, from: st.ffe.stage, to });
}

/** A WP FFE's resolution DR's own A24.32 Flame attempt in a Location (C3.76): only where WP may start one. */
function wpFlame(ctx: Ctx, hex: HexId, dice: [number, number]) {
  if (!wpFiresPossible(ctx) || !burnableLoc(ctx, hex) || blazeAt(ctx, hex)) return;
  const { drm, explain } = wpFlameDrm(ctx, hex);
  ctx.proc<TryFlameFn>(FIRE_PROC.tryFlame)(ctx, hex, { source: 'wp', noEc: true, drm, explain, dice });
}

/**
 * C1.71: a SMOKE FFE places its counters; a WP FFE first makes each onboard Blast Area hex's resolution DR (C3.76), places
 * its counters, then every unit in every Location of those hexes takes the WP NMC (a CH on an Original 2), and the DR is the
 * hex's Flame DR (A24.32).
 */
function resolveSmokeFfe(ctx: Ctx, def: ObaBatteryDef, f: ObaFfe) {
  const area = ffeArea(ctx, f);
  const wp = isWpType(f.type);
  const rolls = wp ? area.map((hex) => ({ hex, dice: ctx.roll(`FFE DR (${def.id}) on ${hex}`, 2).dice as [number, number] })) : [];
  const sm = placeFfeSmoke(ctx, def, f);
  const hexes: FfeHexRoll[] = rolls.map(({ hex, dice }) => {
    const total = dice[0] + dice[1];
    return { hex, dice, column: 0, ch: total === 2, kia: false, locs: fortLocationsKnownTo(ctx, hex, null).map((loc) => ({ loc, drm: 0, final: total, result: 'NMC' })) };
  });
  ctx.emit(OBA_FFE_FIRE_EVENT, { battery: def.id, side: def.side, at: f.at, stage: f.stage, type: f.type, area, hexes, smoke: sm.placed, barred: sm.barred, ...(sm.offboard ? { offboard: sm.offboard } : {}) });
  for (const { hex, dice } of rolls) {
    const locs = ctx.query('fire.indirectLocations', { target: hex }, [hex]);
    const units = locs.flatMap((l) => unitsAt(ctx, l));
    const ch = dice[0] + dice[1] === 2;
    if (units.length) wpNmc(ctx, locs, units, { side: def.side, source: 'ordnance', by: def.id, ...(ch ? { ch: true } : {}) });
    ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
    if (ctx.state.result) return;
    wpFlame(ctx, hex, dice);
  }
}

/** Every FFE:1/2 of the side still due this phase, resolved now (C1.22: those whose Observer has no Contact). */
export function resolveDueFfes(ctx: Ctx, side: SideId, which: (def: ObaBatteryDef) => boolean = () => true) {
  for (const def of batteriesDirectedBy(ctx, side)) if (which(def) && ffeDueNow(ctx, def.id)) resolveFfe(ctx, def.id);
}

export const OBA_FFE_NOW_ACTION = 'asl.oba.ffeNow';
export type ObaFfeNowAction = Action & { type: typeof OBA_FFE_NOW_ACTION; battery: string };

/**
 * The batteries of `side` whose FFE:1/2 waits on the side's Contact (or Maintenance) attempt: it may still be made at the
 * start of this phase (C1.2), and the FFE is resolved after it (C1.22) or, should he not roll, without it.
 */
export function ffesAwaitingContact(env: QueryEnv, side: SideId): ObaBatteryDef[] {
  return obaBatteries(env, side).filter((def) => {
    if (!ffeDueNow(env, def.id)) return false;
    const k = obaStep(env, def.id);
    if (k && MANDATORY_STEPS.includes(k)) return false;
    return obaContactIllegal(env, side, def.id) === null;
  });
}

/** Why the side may not fire battery `id`'s FFE now without its Contact attempt, or null. */
export function ffeNowIllegal(env: QueryEnv, side: SideId, id: string): string | null {
  const def = obaBattery(env, id);
  if (!def || def.side !== side) return 'Not one of your batteries';
  if (!ffesAwaitingContact(env, side).some((b) => b.id === id)) return 'The battery has no FFE:1/2 waiting on a Contact attempt (ASLRB C1.5, C1.22)';
  return null;
}

// ---------------------------------------------------------------- C1.51: entering a Blast Area

/** Every HE (HE Concentration, Harassing Fire) or WP FFE, any stage, whose Blast Area holds the hex, in scenario order (C1.51, C1.54). */
export function ffesOver(env: QueryEnv, hex: HexId): ObaBatteryDef[] {
  return obaBatteries(env).filter((def) => {
    const f = batteryState(env, def.id).ffe;
    return !!f && (!isSmokeType(f.type) || isWpType(f.type)) && ffeArea(env, f).includes(hex);
  });
}

/** The C1.55 DRM that apply to the AFV only, never to its crew (the Area Target Type's armor and Open-Topped DRM). */
const AFV_ONLY_DRM = ['sk3.drm.att-armor', 'sk3.ot.att'];

/** Whether `hex` is in the Blast Area of a FFE on the map: any (`any`, SMOKE included) or a HE one (HE Concentration or Harassing). */
export function ffeAt(env: QueryEnv, hex: HexId, kind: 'any' | 'he'): boolean {
  return obaBatteries(env).some((def) => {
    const f = batteryState(env, def.id).ffe;
    return !!f && (kind === 'any' || !isSmokeType(f.type)) && ffeArea(env, f).includes(hex);
  });
}

/** How a unit came to be attacked by a FFE it was not in before (C1.51): entering a hex of it, or a change of position in one. */
export type FfeEntryHow = 'move' | 'advance' | 'rout' | 'withdraw' | 'street' | 'change';

/**
 * C1.51: each FFE over the Location attacks the units entering it (only them), with its own DR. `away`: the units are
 * attacked there though they stand elsewhere (a Street Fighter's CC Reaction Fire in the road hex, A11.8, D7.211).
 */
export function ffeEntryAttack(ctx: Ctx, units: PieceId[], loc: LocId, how: FfeEntryHow, moving?: FireAttackCtx['moving'], away = false) {
  const hex = hexOfLoc(loc);
  for (const def of ffesOver(ctx, hex)) {
    const targets = units.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex' && (away || locOf(ctx.state, ctx.state.pieces[u]!) === loc));
    if (!targets.length) return;
    const dice = ctx.roll(`FFE entry DR (${def.id}) on ${hex}`, 2).dice as [number, number];
    const type = batteryState(ctx, def.id).ffe?.type ?? 'he';
    if (isWpType(type)) {
      // C1.51 "(or cause WP NMC; see 1.71)", the resolution DR first (C3.76): an Original 2 is a CH.
      const ch = dice[0] + dice[1] === 2;
      ctx.emit(OBA_FFE_ENTER_EVENT, { battery: def.id, side: def.side, hex, loc, how, dice, column: 0, ch, drm: 0, final: dice[0] + dice[1], result: 'NMC', type });
      wpNmc(ctx, [loc], targets, { side: def.side, source: 'ordnance', by: def.id, ...(ch ? { ch: true } : {}) });
      ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
      if (ctx.state.result) return;
      continue;
    }
    // FFMO/FFNAM apply during the MPh only.
    const a = ffeAttackAt(ctx, def, loc, dice, targets, { ...(how === 'move' && moving ? { moving } : {}), entry: true, type });
    const final = dice[0] + dice[1] + a.shown;
    ctx.emit(OBA_FFE_ENTER_EVENT, { battery: def.id, side: def.side, hex, loc, how, dice, column: a.column, ch: dice[0] + dice[1] === 2, drm: a.shown, final, result: resultWord(statics(ctx).tables.ift(a.column, final)), type });
    applyFfe(ctx, def, a, dice, { entry: true });
    if (ctx.state.result) return;
  }
}

// ---------------------------------------------------------------- C1.54: friendly Morale

/** C1.54: whether the unit's Morale is lowered by one: within the Blast Area of a HE FFE of its side (or its guard's enemy). */
export function ffeMoraleDrop(env: QueryEnv, p: Piece): boolean {
  if (isHeroic(p) || isBerserk(p) || smc(env, p)?.hero) return false;
  const hex = hexOf(env.state, p);
  if (!hex) return false;
  // Prisoners (A20) keep their own side: a guard's prisoners are lowered within their own side's FFE (Q&A to A20 & C1.54).
  return ffesOver(env, hex).some((def) => def.side === p.side && batteryState(env, def.id).ffe?.exempt !== p.id);
}

// ---------------------------------------------------------------- C1.57: the LOS Hindrance

/** C1.57: +1 for each HE Concentration FFE of ≥ 70mm whose Blast Area (two levels high) the LOS is traced into, through, within or from. */
function ffeHindrance(env: QueryEnv, v: LosTrace, from: LocId, to: LocId): LosTrace {
  if (!v.clear) return v;
  // E12.52: a Barrage too (each a separate Hindrance, Q&A to C1.57); E12.75: a Creeping Barrage +2.
  const defs = obaBatteries(env).filter((d) => d.caliber >= FFE_HINDRANCE_CALIBER && (batteryState(env, d.id).ffe?.type === 'he' || batteryState(env, d.id).ffe?.type === 'barrage'));
  if (!defs.length) return v;
  const map = statics(env).map;
  const [a, b] = [hexOfLoc(from), hexOfLoc(to)];
  const steps: HexId[][] = [[a], ...(map.lineSteps ? map.lineSteps(a, b) : map.los(a, b).crossed.filter((x) => x.hex !== a && x.hex !== b).map((x) => [x.hex])), ...(a === b ? [] : [[b]])];
  const parts = [...v.parts];
  for (const d of defs) {
    const area = new Set(ffeArea(env, batteryState(env, d.id).ffe!));
    const hit = steps.flat().find((h) => area.has(h) && columnOnLos(env, h, from, to, 0, 2).on);
    const drm = batteryState(env, d.id).ffe!.creeping ? (d.creeping?.wet ? 1 : 2) : 1;
    if (hit) parts.push({ label: `+${drm} FFE (${d.caliber}mm)`, hex: hit, drm });
  }
  return parts.length === v.parts.length ? v : { ...v, parts, hindrance: v.hindrance + parts.slice(v.parts.length).reduce((n, p) => n + (p.drm ?? 0), 0) };
}

// ---------------------------------------------------------------- the module's part

export function installObaFfe(r: RuleBuilder) {
  for (const type of [OBA_FFE_FIRE_EVENT, OBA_FFE_FLIP_EVENT, OBA_FFE_ENTER_EVENT]) r.event({ type, apply() {} });

  // C1.5, C1.22: the side may forgo the Contact attempt; the FFE is then resolved without it (a Contact held is lost).
  r.action<ObaFfeNowAction>({
    type: OBA_FFE_NOW_ACTION,
    decisionKinds: [PHASE_DECISION],
    legal: (env, d) => ffesAwaitingContact(env, d.owner).map((b) => ({ type: OBA_FFE_NOW_ACTION, battery: b.id })),
    validate: (env, a) => ffeNowIllegal(env, a.side, a.battery),
    resolve(ctx, a) {
      forgoContact(ctx, a.battery);
      ctx.emit(OBA_STATE_EVENT, { battery: a.battery, state: { ...batteryState(ctx, a.battery), tried: obaStamp(ctx) } });
      resolveFfe(ctx, a.battery);
      ctx.popDecision();
      ctx.pushDecision({ kind: PHASE_DECISION, owner: a.side, deadlineClass: 'turn', data: { phase: ctx.state.phase } });
    },
  });
  // C1.5: "Once placed, a FFE:1/2 must be resolved at the start of that fire phase": the side's attacks wait for it.
  const waiting = (env: QueryEnv, side: SideId) => {
    if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return null;
    const b = ffesAwaitingContact(env, side)[0];
    return b ? `First attempt Contact for the ${b.caliber}mm battery's FFE, or fire it without Contact (ASLRB C1.5, C1.22)` : null;
  };
  r.contribute({ id: 'asl.oba.ffeFirst', query: 'fire.illegal', ref: 'ASLRB C1.5', apply: (v, { side }, env) => v ?? (side ? waiting(env, side) : null) });
  r.contribute({ id: 'asl.oba.ffeFirstOrdnance', query: 'ordnance.illegal', ref: 'ASLRB C1.5', apply: (v, { side }, env) => v ?? waiting(env, side) });
  // A FFE:1/2 whose battery can no longer attempt Contact this phase (no Observer, the attempt made) is resolved at once.
  r.afterAction({
    id: 'asl.oba.ffeDue',
    run(ctx) {
      if (ctx.state.phase !== 'PFPh' && ctx.state.phase !== 'DFPh') return;
      const side = phaseOwner(ctx);
      for (const def of batteriesDirectedBy(ctx, side)) {
        if (!ffeDueNow(ctx, def.id)) continue;
        const k = obaStep(ctx, def.id);
        if (k && MANDATORY_STEPS.includes(k)) continue;
        if (obaContactIllegal(ctx, side, def.id) === null) continue;
        resolveFfe(ctx, def.id);
        if (ctx.state.result) return;
      }
    },
  });

  // C1.51: the MPh, a new hex of a Blast Area, a higher building level in one, or out of a pillbox into its hex (more
  // vulnerable than in its previous position: the C1.51 "e.g." list is not closed).
  let before: { hex: HexId | null; level: number; sub?: string } | null = null;
  // A12.15: the Location a stack turned back at the next one (SK2 HIP, Detection at a "?" Location) re-enters.
  let leaving: LocId | null = null;
  r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
    before = { hex: ms.hex, level: ms.level ?? 0, ...(ms.sub ? { sub: ms.sub } : {}) };
    const outer = leaving;
    leaving = ms.hex ? locId(ms.hex, ms.level ?? 0, ms.sub) : null;
    try {
      return next?.(ctx, ms, to, cost, woods, extra);
    } finally {
      leaving = outer;
    }
  });
  // A12.15: "A unit forced to return to the Location it just left is subject to FFE/minefield attack as it re-enters that
  // Location."
  for (const event of ['sk2.hip.bounce', 'sk4.concealment.bounce'])
    r.on<{ units: PieceId[]; hex: HexId }>({
      id: event === 'sk2.hip.bounce' ? 'asl.oba.hipBounce' : 'asl.oba.czBounce',
      event,
      handler(ctx, ev) {
        const back = leaving;
        leaving = null;
        before = null;
        if (!back || !ffesOver(ctx, hexOfLoc(back)).length) return;
        const ms = moveState(ctx);
        ffeEntryAttack(ctx, ev.payload.units, back, 'move', ms ? movingInfo(ctx, ms) : undefined);
      },
    });
  r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
    const was = before;
    before = null;
    const entered = was
      ? was.hex !== ms.hex || (ms.level ?? 0) > was.level || (was.sub === 'pb' && ms.sub !== 'pb')
      : !!ms.from && ms.from !== ms.hex;
    if (ms.hex && entered && ffesOver(ctx, ms.hex).length) {
      ffeEntryAttack(ctx, ms.units, locId(ms.hex, ms.level ?? 0, ms.sub), 'move', movingInfo(ctx, ms));
    }
    next?.(ctx, ms);
  });
  // The APh: the Location advanced into.
  r.procedure<AdvanceEnterFn>(AP.enter, (next) => (ctx, a: AdvanceAction) => {
    const was = new Map(a.units.map((u) => [u, ctx.state.pieces[u] ? locOf(ctx.state, ctx.state.pieces[u]!) : null]));
    next?.(ctx, a);
    const toHex = hexOfLoc(a.to);
    if (!ffesOver(ctx, toHex).length) return;
    const up = (from: LocId | null) => !!from && hexOfLoc(from) === toHex && ((levelOfLoc(a.to) > levelOfLoc(from) && !isGroundLoc(a.to)) || (isPillboxLoc(from) && !isPillboxLoc(a.to)));
    const arrived = a.units.filter((u) => {
      const p = ctx.state.pieces[u];
      const from = was.get(u) ?? null;
      return !!p && p.loc.kind === 'hex' && locOf(ctx.state, p) === a.to && (!from || hexOfLoc(from) !== toHex || up(from));
    });
    if (arrived.length) ffeEntryAttack(ctx, arrived, a.to, 'advance');
  });
  // The RtPh: each Location routed into: a new hex, a higher level of one, or out of its pillbox (not down the stairs).
  let routFrom: LocId | null = null;
  r.procedure<RoutEnterFn>(ROUT_ENTER, (next) => (ctx, unit, to) => {
    const p = ctx.state.pieces[unit];
    routFrom = p?.loc.kind === 'hex' ? locOf(ctx.state, p) : null;
    return next ? next(ctx, unit, to) : true;
  });
  r.procedure<RoutEnteredFn>(ROUT_ENTERED, (next) => (ctx, units, loc, beneath) => {
    const from = routFrom;
    routFrom = null;
    const hex = hexOfLoc(loc);
    const entered = !from || hexOfLoc(from) !== hex || (levelOfLoc(loc) > levelOfLoc(from) && !isGroundLoc(loc)) || (isPillboxLoc(from) && !isPillboxLoc(loc));
    if (entered && ffesOver(ctx, hex).length) ffeEntryAttack(ctx, units, loc, 'rout');
    const left = units.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex');
    if (left.length) next?.(ctx, left, loc, beneath);
  });

  // C1.51 "during the ... CCPh": a Withdrawal (A11.2) or a Street Fighter's return (A11.8) into a Blast Area hex, or up a
  // level in one; a Street Fighter's CC Reaction Fire in the road hex (D7.211), where it is attacked as it enters.
  r.procedure<FfeEnterFn>(FFE_ENTER, (next) => (ctx, units, from, to, how) => {
    next?.(ctx, units, from, to, how);
    const hex = hexOfLoc(to);
    if (!ffesOver(ctx, hex).length) return;
    const moved = hexOfLoc(from) !== hex || (levelOfLoc(to) > levelOfLoc(from) && !isGroundLoc(to)) || (isPillboxLoc(from) && !isPillboxLoc(to));
    if (moved) ffeEntryAttack(ctx, units, to, how, undefined, how === 'street');
  });
  // C1.51 "becoming more vulnerable" in place: out from beneath a foxhole/trench (B27.4) in the MPh or APh ...
  r.on<{ units: PieceId[]; hex: HexId; beneath: boolean; phase: string }>({
    id: 'asl.oba.ffeUnentrench',
    event: 'asl.entrench.move',
    handler(ctx, ev) {
      const { units, hex, beneath, phase } = ev.payload;
      if (beneath || (phase !== 'MPh' && phase !== 'APh') || !ffesOver(ctx, hex).length) return;
      const out = units.filter((u) => {
        const p = ctx.state.pieces[u];
        return !!p && p.loc.kind === 'hex' && !isEntrenched(p) && hexOf(ctx.state, p) === hex;
      });
      if (!out.length) return;
      const ms = phase === 'MPh' ? moveState(ctx) : null;
      ffeEntryAttack(ctx, out, locOf(ctx.state, ctx.state.pieces[out[0]!]!)!, phase === 'MPh' ? 'move' : 'change', ms ? movingInfo(ctx, ms) : undefined);
    },
  });
  // ... claiming Wall Advantage in a building Location ...
  r.on<{ unit: PieceId; wa: boolean }>({
    id: 'asl.oba.ffeWa',
    event: 'asl.wa.changed',
    handler(ctx, ev) {
      const p = ctx.state.pieces[ev.payload.unit];
      if (!ev.payload.wa || !p || p.loc.kind !== 'hex') return;
      const loc = locOf(ctx.state, p)!;
      if (!isBuildingLoc(ctx, loc) || !ffesOver(ctx, hexOfLoc(loc)).length) return;
      ffeEntryAttack(ctx, [p.id], loc, 'change');
    },
  });
  // ... and a vehicle's crew becoming CE (Q&A [K33] to C1.5-.51).
  r.on<{ vehicle: PieceId; ce: boolean }>({
    id: 'asl.oba.ffeCe',
    event: 'sk3.vehicle.ce',
    handler(ctx, ev) {
      const p = ctx.state.pieces[ev.payload.vehicle];
      if (!ev.payload.ce || !p || p.loc.kind !== 'hex' || !p.tags[T3.ce]) return;
      const loc = locOf(ctx.state, p)!;
      if (ffesOver(ctx, hexOfLoc(loc)).length) ffeEntryAttack(ctx, [p.id], loc, 'change');
    },
  });

  // Whether a hex is in a FFE's Blast Area, for the rules outside the OBA module (`ffeAtHex`): `any` FFE counter (SMOKE too),
  // or a `he` one (HE Concentration or Harassing Fire).
  r.contribute({ id: 'asl.oba.ffeAt', query: FFE_AT_QUERY, ref: 'ASLRB C1.5', apply: (v, { hex, kind }, env) => v || ffeAt(env, hex, kind) });
  // A10.51: a broken unit's route avoids "a known minefield or FFE" (its start hex excepted, as for minefields): it may still
  // rout into one at its option (A10.5).
  r.contribute({
    id: 'asl.oba.routAvoid',
    query: 'rout.avoid',
    ref: 'ASLRB A10.51, A10.5',
    apply(v, { unit }, env) {
      const p = env.state.pieces[unit];
      const start = p ? hexOf(env.state, p) : null;
      const out = new Set(v);
      for (const def of obaBatteries(env)) {
        const f = batteryState(env, def.id).ffe;
        if (f) for (const h of ffeArea(env, f)) if (h !== start) out.add(h);
      }
      return out.size === v.length ? v : [...out];
    },
  });

  // C1.55: "These DRM [-1 all AF ≤ 4, -1 OT, +1 all AF ≥ 8] do not apply Collaterally vs its PRC": an OBA attack on an AFV
  // is a General Collateral Attack on its Vulnerable PRC (D.8B), "modified normally for ... TEM/CE DRM ... as if the PRC
  // were the only target"; the CE DRM is "not cumulative with any positive TEM" (D5.3). Not when the AFV is destroyed or
  // Shocked (D.8; `sk3/vehicleFire.ts` asks for the others only).
  r.contribute({
    id: 'asl.oba.crewCollateral',
    query: 'vehicle.areaCrewDrm',
    ref: 'ASLRB C1.55, D.8B, D5.3',
    when: ({ attack }) => !!attack.ordnance?.oba,
    apply(v, { attack, vehicle: id, trace }, env) {
      const afv = trace.filter((t) => !t.suppressedBy && AFV_ONLY_DRM.includes(t.id)).reduce((n, t) => n + ((t.after as number) - (t.before as number)), 0);
      const p = env.state.pieces[id];
      const d = p && (defOf(env, p) as { ceDrm?: number });
      const ce = p && p.tags[T3.ce] && !isEntrenched(p) && env.query('hex.tem', { hex: attack.target }, 0) <= 0 ? (d?.ceDrm ?? 0) : 0;
      return v - afv + ce;
    },
  });

  // C1.54: -1 Morale within a friendly HE FFE's Blast Area.
  r.contribute({
    id: 'asl.oba.ffeMorale',
    query: 'unit.morale',
    ref: 'ASLRB C1.54',
    label: '-1 friendly FFE',
    when: ({ unit }, env) => {
      const p = env.state.pieces[unit];
      return !!p && ffeMoraleDrop(env, p);
    },
    apply: (v) => v - 1,
  });

  // C1.57: the FFE's LOS Hindrance.
  r.contribute({ id: 'asl.oba.ffeHindrance', query: 'los.trace', layer: 210, ref: 'ASLRB C1.57', apply: (v, c, env) => ffeHindrance(env, v, c.from, c.to) });
}

