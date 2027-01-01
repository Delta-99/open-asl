import type { Action, Ctx, GameEvent, HexId, Piece, PieceId, QueryEnv, RuleModule, Scalar, SideId } from '@asl/engine';
import { DR_ORIGINAL, type DrOriginalFn } from '../common/dice';
import { hexOfLoc, locKey } from '../common/location';
import { parseHexName } from '../common/map';
import { byId, defOf, hexOf, otherSide, statics, swHeldBy } from '../common/pieces';
import type { SwDef } from '../common/statics';
import { PHASE_DECISION, askPhaseOwner, playerTurnReached } from '../common/turn';
import { declFirers } from '../sk1/fire';
import { phaseOwner } from '../sk1/firePhases';
import { hiddenFrom } from '../sk1/known';
import { T, isGoodOrder, pieceOf, setTags, smc, sw } from '../sk1/status';
import { stepAt, scenarioDate } from '../sk2/ammo';
import { T2, isHidden } from '../sk2/status';
import { hidesByOwnRight } from '../sk2/hiddenUnits';
import { SETUP_PLACED, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { friendlyEdges } from '../sk3/recall';
import { T3, inMotion, isCe, isRecalled, isShocked, isStunned, isWreck, vehicle } from '../sk3/status';
import { halftrackOf, passengerCe } from './halftracks';
import { isConcealed } from '../sk4/status';
import { prisonersOf, usNumber } from './prisoners';
import { drawPileOf, obaAccessRow, obaFp, type ObaAmmo } from './obaTables';
import { MANDATORY_STEPS, OBA_AR_EVENT, OBA_NO_LOS_EVENT, clearMission, installObaMission, lapseObaSteps, obaStep, seesFfeC, seesMissionHeight, type BarrageGrain, type ObaFfe, type ObaPos, type ObaStepKind } from './obaMission';
import { installObaFfe, resolveDueFfes, resolveFfe } from './obaFfe';
import { installOpObserver } from './opObserver';
import { installObaPreReg, viewPreReg } from './obaPreReg';
import { installCreepingBarrage } from './barrage';
import { irDeclareIllegal, type IrMission } from './ir';
import { MISTAKEN_BUSY, installObservationPlane, planeContactIllegal, type PlaneState } from './plane';
import { installObaSmoke, type OffSmoke } from './obaSmoke';

/*
 * Offboard Artillery: batteries, radios and Field Phones, Radio Contact and Battery Access (ASLRB C1.1-C1.24, C1.6, C1.61,
 * C1.63; the A25 OBA ACCESS column).
 *
 * C1.1: "Each radio in the OB represents one predesignated available OBA battery ... only via the one radio representing it
 * in the scenario. If that radio is lost, so is the opportunity to contact that battery." A battery is defined by the
 * scenario (`oba` special rule, `ObaBatteryDef`): its nationality, caliber, ammunition, whether it is battalion mortar OBA
 * or has a Pre-Registered hex, and the radio or Field Phone counter that represents it (or an Offboard Observer, C1.63).
 *
 * The Draw Pile (C1.211): "a number of black and red chits ... as listed in the form '#B/#R' in that nationality's 'OBA
 * ACCESS' column", plus one black chit for a Pre-Registered hex, one black for Plentiful Ammunition, one red for Scarce
 * (`drawPileOf`), "shuffled and set aside". What it is made of is known to both players (the chart, the scenario, the chits
 * drawn so far); only the order is secret, to both. Each draw takes a chit at random from those left (`obaDraw`), which is
 * the shuffled pile's top chit: no order is ever kept, so no view can tell it. "Whenever Battery Access is lost or a new
 * chit draw is made, the previously drawn chit is removed permanently from the Draw Pile [EXC: each extra chit drawn as per
 * 1.21 is mixed back into the Pile immediately after being revealed]": a drawn chit never returns, so the pile is short of
 * it from the draw on; it is only kept beside the pile (`held`) until then. The second permanently removed red chit
 * (never an extra one) loses the battery's Access for the rest of the scenario (C1.21).
 *
 * Radio Contact (C1.2): only an Observer, "a Good Order leader possessing a functioning radio/field-phone counter [1.6] ...
 * or an Offboard Observer [1.63] ... [EXC: not if he is a Rider, or a Guard whose US# is < that of his prisoners]", "only
 * at the start of the PFPh/DFPh ... as his sole action for that phase", with a DR ≤ the radio's Contact value (the
 * Russian 6/7/8 by date, C1.2 EX); a Field Phone passes on ≤ 11 (C1.23). The start of the phase ends with the side's first
 * attack in it. A failed DR: "neither the radio nor the Observer may attempt Radio Contact again until the start of his next
 * PFPh/DFPh". C1.22: Contact held from a preceding phase is kept by a Maintenance DR in the next PFPh/DFPh, with a -1 DRM
 * (-2 for "70+mm/80+mm battalion mortar OBA", which a scenario must say: Q&A to C1.22). Having established or maintained
 * Contact, "the player must then immediately attempt to gain Battery Access if that battery currently has no SR/FFE counter
 * onboard or does have a FFE:C counter onboard" (C1.21).
 *
 * Losing Contact (C1.22): "Voluntary loss of Contact (i.e., failure to roll for Contact/Maintenance or voluntary rout; 1.6)
 * causes the immediate loss of Access and Cancellation of the Fire Mission (if any). However, failing to roll for
 * Contact/Maintenance is considered voluntary loss of Contact only if the Observer has no LOS to the SR's/FFE's Blast
 * Height". A battery in Contact that is not rolled for before the start of its next PFPh/DFPh is over (or the phase ends)
 * loses it voluntarily; so does one whose Observer accompanies a rout (A10.711, C1.6). Every other loss is involuntary and
 * leaves Access as it was: an Observer no longer in Good Order (C1.61), eliminated (Q&A to C1.22), captured, or no longer
 * possessing a functioning radio, and a Field Phone whose line is cut.
 *
 * Radio breakdown (C1.22): "A radio breaks down on any Original Contact or Maintenance DR of 12 (or as listed on the radio
 * counter) and is subject to normal SW Repair (A9.72)": malfunctioned, repaired on its counter's R1, eliminated on a repair
 * dr of 6. A Field Phone "cannot be moved or repaired": its X12 eliminates it. Optional C1.24 (`c124`): field phones have
 * a B# instead of the X#, radios and field phones repair on R2, and a repair dr of 6 is no change.
 *
 * The Observer (C1.6): "An Observer can operate only one radio per phase ... An Observer who uses a radio (including any
 * unsuccessful attempt to make or maintain Contact) may attempt no actions other than OBA direction during that PFPh (and
 * may not move in the following MPh) or DFPh and if not hidden/concealed is marked with a Prep or Final Fire counter, but
 * does not lose any '?' he may have" (`obaUsed`, cleared as the next Player Turn begins).
 *
 * Field Phones (C1.23): never moved (a possessor leaving its Location leaves it there); the Security Area, "a prerecorded
 * line of hexes with either the same vertical row letter or horizontal grid number from the Field Phone (inclusive) to its
 * Friendly Board Edge" (C1.23 EX), is fixed as play begins and kept from the opponent. "Anytime a FFE is resolved within
 * that area resulting in an Original KIA DR, or the opposing player rolls an Original 2 DR for any purpose for one (or
 * more) of his units in the Security Area, the line is considered cut and the Field Phone is removed." The DRs heard are
 * those `dr.original` names a unit for (a MC or TC, an Entrenching DR, the firers of an IFT or To Hit DR); a FFE's KIA is
 * `obaCutLines`, for the FFE's resolution.
 *
 * Offboard Observer (C1.63): "all OBA procedures are conducted normally except that Radio Contact and Maintenance are
 * automatic": the player still calls the battery at the start of the phase (no DR), and not calling it while in Contact
 * is a failure to roll as for a radio.
 *
 * Hidden information: the Observer (and his hex) is left out of the events and state a viewer who cannot see him receives;
 * the Security Area is its owner's.
 */

export const OBA_MODULE = 'oba';
export const OBA_EXT = 'asl.oba';
export const OBA_CONTACT_ACTION = 'asl.oba.contact';
export const OBA_STATE_EVENT = 'asl.oba.state';
export const OBA_CONTACT_EVENT = 'asl.oba.contact';
export const OBA_DRAWN_EVENT = 'asl.oba.drawn';
export const OBA_CONTACT_LOST_EVENT = 'asl.oba.contactLost';
export const OBA_ACCESS_LOST_EVENT = 'asl.oba.accessLost';
export const OBA_LINE_CUT_EVENT = 'asl.oba.lineCut';
/** Piece tag: the phase stamp (`obaStamp`) in which the unit used a radio as an Observer (C1.6). Player Turn. */
export const OBA_USED = 'obaUsed';
/** C1.22: the Maintenance DRM; C1.22 footnote 2: battalion mortar OBA. */
export const MAINTENANCE_DRM = -1;
export const MORTAR_MAINTENANCE_DRM = -2;
/** C1.23: a Field Phone passes Contact and Maintenance on ≤ 11. */
export const PHONE_CONTACT = 11;
/** C1.22: an Original 12 breaks a radio down. */
export const RADIO_BREAKDOWN = 12;
/** H1.461: the inherent Observer's Repair of his OP tank's broken-down radio (A9.72, C1.22). */
export const OBA_OP_REPAIR_ACTION = 'asl.oba.opRepair';
export const OBA_OP_REPAIR_EVENT = 'asl.oba.opRepair';
export type ObaOpRepairAction = Action & { type: typeof OBA_OP_REPAIR_ACTION; vehicle: PieceId };
/** C1.24: the Repair Number of radios and field phones under the optional rule. */
export const C124_REPAIR = 2;

export type Chit = 'black' | 'red';

/** One battery as the scenario gives it (`oba` special rule). */
export interface ObaBatteryDef {
  id: string;
  side: SideId;
  /** The OBA's nationality (its A25 column); the side's by default. */
  nationality?: string;
  /** Caliber in mm (the Firepower Chart's size). */
  caliber: number;
  /** 70+mm/80+mm battalion mortar OBA (C1.22 footnote 2): Maintenance DRM -2. Only when the scenario says so (Q&A to C1.22). */
  battalionMortar?: boolean;
  /** C1.211: Plentiful or Scarce Ammunition; Normal by default, Plentiful for American OBA (A25.33). */
  ammo?: ObaAmmo;
  /**
   * Pre-Registered Fire (C1.73): the number of Pre-Registered hexes the scenario grants (true: one). One extra black chit
   * (C1.211).
   */
  preRegistered?: boolean | number;
  /** C1.7, C1.71: the battery may fire SMOKE (unstated: German and Russian modules may, Q&A to C1.7 c), and WP. */
  smoke?: boolean;
  wp?: boolean;
  /** The radio or Field Phone counter (a def id) in the side's OB that represents the battery (C1.1). */
  radio?: string;
  /**
   * "Radio contact may not be attempted prior to American Player Turn 4" (SSR): Contact for this battery is refused before
   * that side's Player Turn of that Game Turn (`playerTurnReached`); its DFPh then counts as well.
   */
  contactFrom?: { turn: number; side: SideId };
  /**
   * H1.461: the battery's Observer is the inherent Observer of an OP tank, "who uses that tank's radio as if it were a radio
   * SW counter, although it cannot be removed from the OP tank". The scenario sets the `radio` counter up possessed by the
   * OP tank (`opTankOf`); that tank is the Observer for every OBA purpose.
   */
  opTank?: true;
  /** C1.63: an Offboard Observer at this hex and level, instead of a radio. */
  offboard?: { hex: HexId; level: number };
  /** A Field Phone's Friendly Board Edge (C1.23); the side's first by default. */
  edge?: 'N' | 'E' | 'S' | 'W';
  /**
   * E7.6: the battery's Observer is an Observation Plane (one per side), its inherent radio's Contact value `contact`;
   * `edges`, the Friendly Board Edges it may observe from (default: the side's).
   */
  plane?: { contact: number; edges?: string[] };
  /** E1.93: the battery has IR (Illuminating Rounds) listed: an IR Fire Mission may be declared at night. */
  ir?: true;
  /** C1.9: Rocket OBA (SSR or DYO only): HE Concentrations only, no SR, no Accuracy dr, no Correction, one Fire Mission. */
  rocket?: true;
  /**
   * E12.7: a Creeping Barrage granted to the Scenario Attacker (the battery's side): `edge`, the Friendly Board Edge the
   * majority of his units enter along on Turn 1 (E12.71); `wet`, rain or Deep Snow (E12.75 EXC: its Hindrance +1, not +2),
   * stated by the scenario since no such weather is played yet. Its Observer-less mechanics are `barrage.ts`'s; a `radio`
   * (E12.771) lets it convert to normal Fire Missions after it Lifts.
   */
  creeping?: { edge: 'N' | 'E' | 'S' | 'W'; wet?: true };
}

export interface ObaParams {
  batteries: ObaBatteryDef[];
  /** The optional C1.24 radio/field-phone malfunction and repair rule is in effect. */
  c124?: boolean;
  /** A25.212 Russian Early War Doctrine, invoked by SSR: Russian OBA is never Accurate (but on a Pre-Registered hex). */
  earlyWarDoctrine?: boolean;
  rule?: string;
}

/** A battery's record (public but for its Observer, when hidden, and its Security Area). */
export interface BatteryState {
  /** Chits left in the Draw Pile. */
  black: number;
  red: number;
  /** Chits drawn and removed for good, in order (C1.211). */
  drawn: Chit[];
  /** The last chit drawn is still kept beside the pile (until the next draw or a loss of Access, C1.211). */
  held?: true;
  /** Non-extra red chits drawn (C1.21: the second loses the battery's Access for the scenario). */
  reds: number;
  lost?: true;
  contact?: true;
  access?: true;
  /** E7.6: the Observation Plane's edge hex, target sighted and Recall. */
  plane?: PlaneState;
  /** E1.931: an IR Fire Mission in progress (its FFE:1/2/C status kept offboard). */
  ir?: IrMission;
  /** The Observer who holds Contact (a radio battery). */
  observer?: PieceId;
  /** The phase (`obaStamp`) in which Contact was last made or maintained. */
  contactAt?: string;
  /** The phase of the last Contact/Maintenance attempt (C1.2: one a phase). */
  tried?: string;
  /** The phase in which Contact was lost involuntarily (C1.22: Access kept). */
  involuntaryAt?: string;
  /** A Field Phone's Security Area (C1.23), fixed as play begins; its owner's alone. */
  securityArea?: HexId[];
  /** A Field Phone line cut (C1.23): awaiting removal, then removed. */
  cutPending?: true;
  cut?: true;
  /** The battery's SR onboard (or off the map, C1.321), and its FFE (C1.3-C1.5). */
  sr?: ObaPos;
  /** The SR was placed or Corrected Accurately (C1.54: a FFE Converted from it is his Accurate placement). */
  srAccurate?: true;
  ffe?: ObaFfe;
  /** What its Observer may still do in the phase stamped (C1.3, C1.322, C1.33, C1.34). */
  step?: { at: string; kind: ObaStepKind };
  /** C1.73: its Pre-Registered hexes. */
  preReg?: PreRegState;
  /** C1.321, C1.71: the SMOKE/WP counters its FFE left off the map, which may drift onto it. */
  offSmoke?: OffSmoke[];
  /** The Fire Missions it has begun (a FFE:1 placed): C1.9 allows Rocket OBA one. */
  missions?: number;
  /** E12.7: its Creeping Barrage (`barrage.ts`). */
  creeping?: CreepingState;
}

/**
 * A Creeping Barrage's record (E12.71-E12.771). Secret to its owner (E12.71 "secretly records"): `hex` (its Pre-Registered
 * hex, translated by E12.732), `grain` (the Barrage alignment), `steps`/`length` (the Creeping Barrage Hex Grain from `hex`
 * to the Aiming Hex: `length` steps alternating `steps[0]`, `steps[1]`, the same twice for a Hex Grain), `mode` (Corrected in
 * the PFPh only, or in the DFPh too) and `turns` (Game Turns of use before it Lifts). The rest is public.
 */
export interface CreepingState {
  hex: HexId;
  grain: [number, number];
  steps: [number, number];
  length: number;
  mode: 'ffe1' | 'ffe12';
  turns: number;
  /** E12.72: the special Battery Access draw made, its chit, and the "pre-Game Turns" (Final Timing dr) it gave. */
  timed?: true;
  chit?: Chit;
  timingDr?: number;
  pre?: number;
  /** The "pre-Game Turns" completed, and whether the red chit has been exchanged for a black one. */
  preDone?: number;
  exchanged?: true;
  /** Game Turns of use completed (pre-Game Turns included): one each time its FFE:2 turns FFE:C (E12.731). */
  used?: number;
  /** E12.76: it has Lifted. */
  lifted?: true;
  /** A Correction waiting on the owner's choice of hex (E12.74), and the phase it is for. */
  pending?: { phase: 'PFPh' | 'DFPh'; preGame?: number; candidates: HexId[] };
}
const CREEPING_PUBLIC = ['timed', 'chit', 'timingDr', 'pre', 'preDone', 'exchanged', 'used', 'lifted'] as const;

/**
 * A battery's Pre-Registered hexes (C1.73): recorded before setup, secret but for those revealed by use. `observer`: the
 * Observer fixed as play began (C1.733); `void`: none started the game onboard, so they are never used.
 */
export interface PreRegState {
  hexes: HexId[];
  /** E12.2: the Barrage-capable hexes among them, each with its Barrage alignment; `barrageShown`: those a Barrage has used. */
  barrage?: Record<HexId, BarrageGrain>;
  barrageShown?: HexId[];
  observer?: PieceId;
  fixed?: true;
  void?: true;
  revealed?: HexId[];
}

export interface ObaExt {
  batteries: Record<string, BatteryState>;
  /** The phase stamp at which each side's start of its PFPh/DFPh ended (its first attack). */
  closed?: Record<SideId, string>;
}

// ---------------------------------------------------------------- scenario data

export const obaParams = (env: QueryEnv): ObaParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === OBA_MODULE && s.params)
    .map((s) => s.params as unknown as ObaParams);

/** Every battery of the scenario (of `side`, when given), in scenario order. */
export const obaBatteries = (env: QueryEnv, side?: SideId): ObaBatteryDef[] => obaParams(env).flatMap((p) => p.batteries.filter((b) => side === undefined || b.side === side));
export const obaBattery = (env: QueryEnv, id: string): ObaBatteryDef | null => obaBatteries(env).find((b) => b.id === id) ?? null;
/** The optional C1.24 is in effect. */
export const c124 = (env: QueryEnv): boolean => obaParams(env).some((p) => p.c124 === true);

export const obaNationality = (env: QueryEnv, def: ObaBatteryDef): string => def.nationality ?? statics(env).scenario.sides.find((s) => s.side === def.side)?.nationality ?? def.side;
export const obaAmmo = (env: QueryEnv, def: ObaBatteryDef): ObaAmmo => def.ammo ?? (obaNationality(env, def) === 'am' ? 'plentiful' : 'normal');

/** The battery's FP on the Offboard Artillery Firepower Chart (HE Concentration). */
export const batteryFp = (def: ObaBatteryDef) => obaFp(def.caliber);

/**
 * The radio or Field Phone counter of a battery: the scenario's pieces of that def on its side, in id order, matched to the
 * batteries naming that def in scenario order.
 */
export function radioOf(env: QueryEnv, def: ObaBatteryDef): Piece | null {
  const radio = scenarioRadioOf(env, def);
  // H1.464: an OP tank's Observer out of it with its extra radio uses that one; the tank's own stays in the tank.
  const tank = def.opTank && radio?.loc.kind === 'held' ? env.state.pieces[radio.loc.by] : undefined;
  return (tank && tank.tags[OP_OBS_OUT] !== undefined && opExtraRadioOf(env, tank.id)) || radio;
}
/** The battery's radio among the scenario's own pieces (H1.464's extra radios left out). */
function scenarioRadioOf(env: QueryEnv, def: ObaBatteryDef): Piece | null {
  if (!def.radio) return null;
  const same = obaBatteries(env, def.side).filter((b) => b.radio === def.radio);
  const pieces = Object.values(env.state.pieces)
    .filter((p) => p.side === def.side && p.defId === def.radio && p.tags[OP_EXTRA_RADIO] === undefined)
    .sort(byId);
  return pieces[same.indexOf(def)] ?? null;
}
/**
 * H1.464 (and H1.4641): the Sherman (U.K.)/Cromwell OP "carries an extra radio that can take counter form (i.e., can be
 * used) only if its inherent Observer leaves the tank with it; moreover, only that Observer can use that extra radio". The
 * piece, tagged with its tank's id (`OP_EXTRA_RADIO`), while it is out of the tank (in counter form), or null.
 */
export const OP_EXTRA_RADIO = 'opExtraRadio';
export function opExtraRadioOf(env: QueryEnv, tankId: PieceId): Piece | null {
  return Object.values(env.state.pieces).find((p) => p.tags[OP_EXTRA_RADIO] === tankId && p.loc.kind !== 'eliminated') ?? null;
}
export const isPhoneDef = (env: QueryEnv, def: ObaBatteryDef): boolean => !!def.radio && (statics(env).counters[def.radio] as SwDef | undefined)?.type === 'Phone';
/** The battery a radio or Field Phone piece represents, if any. */
export const batteryOfRadio = (env: QueryEnv, radio: PieceId): ObaBatteryDef | null => obaBatteries(env).find((b) => radioOf(env, b)?.id === radio) ?? null;

/** The Radio Contact value at the scenario date (C1.2), ≤ 11 for a Field Phone (C1.23); null for an Offboard Observer. */
export function contactValue(env: QueryEnv, def: ObaBatteryDef): number | null {
  // E7.6: the Observation Plane's inherent radio.
  if (def.plane) return def.plane.contact;
  if (!def.radio) return null;
  if (isPhoneDef(env, def)) return PHONE_CONTACT;
  const d = statics(env).counters[def.radio] as SwDef | undefined;
  return d?.contact ? (stepAt(env, d.contact.steps) ?? d.contact.steps[0]!.n) : null;
}

export const maintenanceDrm = (def: ObaBatteryDef): number => (def.battalionMortar ? MORTAR_MAINTENANCE_DRM : MAINTENANCE_DRM);

export function initialBatteryState(env: QueryEnv, def: ObaBatteryDef): BatteryState {
  const row = obaAccessRow(obaNationality(env, def), scenarioDate(env));
  const pile = row ? drawPileOf(row, obaAmmo(env, def), !!def.preRegistered || !!def.creeping) : { black: 0, red: 0 };
  return { black: pile.black, red: pile.red, drawn: [], reds: 0 };
}

/**
 * The battery's Final Accuracy dr (C1.3, A25): ≤ 2 for British, German and U.S. OBA, ≤ 1 for all others and for an Offboard
 * Observer (C1.63); 0 (never Accurate) for Russian OBA under the A25.212 Early War Doctrine SSR.
 */
export function accuracyOf(env: QueryEnv, def: ObaBatteryDef): number {
  const nat = obaNationality(env, def);
  if (nat === 'ru' && obaParams(env).some((p) => p.earlyWarDoctrine === true)) return 0;
  const row = obaAccessRow(nat, scenarioDate(env));
  return def.offboard || def.plane ? 1 : (row?.accuracy ?? 1);
}

const obaExt = (env: QueryEnv): ObaExt => (env.state.ext[OBA_EXT] as ObaExt | undefined) ?? { batteries: {} };
export function batteryState(env: QueryEnv, id: string): BatteryState {
  const st = obaExt(env).batteries[id];
  if (st) return st;
  const def = obaBattery(env, id);
  return def ? initialBatteryState(env, def) : { black: 0, red: 0, drawn: [], reds: 0 };
}

/** The phase a Contact attempt or a radio's use belongs to. */
export const obaStamp = (env: QueryEnv) => `${env.state.turn}:${env.state.attacker}:${env.state.phase}`;

/** Record a battery's new state (for the rules modules beside this one). */
export const setBatteryState = (ctx: Ctx, id: string, state: BatteryState) => setBattery(ctx, id, state);

function setBattery(ctx: Ctx, id: string, state: BatteryState) {
  ctx.emit(OBA_STATE_EVENT, { battery: id, state });
}

// ---------------------------------------------------------------- seams for the rest of C1

/**
 * Whether the battery has a SR or FFE:1/2 counter onboard (C1.21: no draw needed then), a FFE:C (a draw needed), or
 * neither (a SR kept off the map, C1.321, counts as its SR).
 */
export function onboardMission(env: QueryEnv, id: string): 'none' | 'sr' | 'ffe' | 'ffeC' {
  const st = batteryState(env, id);
  return st.sr ? 'sr' : st.ffe ? (st.ffe.stage === 'C' ? 'ffeC' : 'ffe') : 'none';
}

/** C1.22: whether the Observer now has a LOS to the battery's onboard SR's/FFE's Blast Height (C1.32). */
export function seesBlastHeight(env: QueryEnv, id: string): boolean {
  const def = obaBattery(env, id);
  return !!def && onboardMission(env, id) !== 'none' && seesMissionHeight(env, def);
}

// ---------------------------------------------------------------- the Observer

/**
 * H1.461's inherent Observer of an OP tank, as tags on the tank (`asl/opObserver.ts`):
 * - `OP_OBS_OUT`: the leader counter he took when he left it (the tank "cannot be used for Observation purposes until that same
 *   Observer re-enters it"); lasting, off when he re-enters.
 * - `OP_OBS_STUN`: Stunned this Player Turn by a hit on the CE tank, which falls on him instead of the crew ("Whenever an OP
 *   tank is CE it is the Observer who is Vulnerable"): no OBA action while Stunned (Q&A to H1.461); off at the CCPh end.
 * - `OP_OBS_WOUNDED`: he was Stunned while CE: "if he leaves the OP tank he is treated as a wounded leader"; lasting.
 */
export const OP_OBS_OUT = 'opObsOut';
export const OP_OBS_STUN = 'opObsStun';
export const OP_OBS_WOUNDED = 'opObsWounded';
/** The OP tank's Observer is inside it (H1.461): he has not left it as a leader counter. */
export const opObserverInside = (tank: Piece): boolean => tank.tags[OP_OBS_OUT] === undefined;

/** The OP tank possessing the battery's radio (H1.461), or null (not an OP tank battery, or its radio gone). */
export function opTankOf(env: QueryEnv, def: ObaBatteryDef): Piece | null {
  if (!def.opTank) return null;
  const radio = scenarioRadioOf(env, def);
  const v = radio?.loc.kind === 'held' ? env.state.pieces[radio.loc.by] : undefined;
  return v && vehicle(env, v) ? v : null;
}
/** Whether vehicle `v` is an OP tank of one of its side's batteries (H1.461). */
export const isOpTank = (env: QueryEnv, v: Piece): boolean => obaBatteries(env, v.side).some((b) => opTankOf(env, b)?.id === v.id);
/** The battery whose radio OP tank `v` carries (H1.461), or null. */
export const opTankBattery = (env: QueryEnv, v: Piece): ObaBatteryDef | null => obaBatteries(env, v.side).find((b) => opTankOf(env, b)?.id === v.id) ?? null;

/**
 * The smallest OBA an OP tank may Observe for (H1.462-.465): the PzKpfw IV OP a German "150+" (not rocket), the PzKpfw III
 * OP a German "100+", the Sherman (U.S.) OP a U.S. "100+" or "150+", the Sherman (U.K.), Cromwell and Ram OP a
 * British/Commonwealth "80+". Read from the counter the scenario uses for it (H1.46: "a normal tank counter ... is used").
 */
function opTankBatteryIllegal(env: QueryEnv, def: ObaBatteryDef, tank: Piece): string | null {
  const nat = vehicle(env, tank)!.nationality;
  const id = tank.defId.toLowerCase();
  const min = nat === 'ge' ? (/pziii/.test(id) ? 100 : /pziv/.test(id) ? 150 : 0) : nat === 'am' ? 100 : 80;
  if (nat === 'ge' && /pziv/.test(id) && def.rocket) return 'The PzKpfw IV OP Observes only for German "150+" OBA, not rocket OBA (ASLRB H1.462)';
  return def.caliber < min ? `This OP tank Observes only for "${min}+" OBA (ASLRB H1.462-.465)` : null;
}

/**
 * Why OP tank `tank` may not act as its battery's Observer now (C1.6, H1.461), or null. `lasting`: only what ends his use of
 * the radio for good (C1.22's involuntary loss of Contact), not what bars it for a phase.
 */
function opTankObserverIllegal(env: QueryEnv, def: ObaBatteryDef, tank: Piece, lasting: boolean): string | null {
  const radio = scenarioRadioOf(env, def);
  if (!radio || radio.loc.kind !== 'held' || radio.loc.by !== tank.id || !vehicle(env, tank)) return 'Only the OP tank\'s inherent Observer uses its radio (ASLRB H1.461)';
  if (tank.loc.kind !== 'hex') return 'The OP tank must be on the map';
  if (isWreck(tank)) return 'The OP tank is wrecked (ASLRB H1.461)';
  if (radio.tags[T.malf] === true) return 'The radio has broken down (ASLRB C1.22)';
  // Q&A to H1.461: no Radio Contact or other OBA action while Recalled, or while stunned/shocked.
  if (isRecalled(tank)) return 'A Recalled OP tank may not call OBA (ASLRB H1.461; Q&A to H1.461)';
  if (!opObserverInside(tank)) return 'The OP tank\'s Observer has left it: it cannot Observe until he re-enters (ASLRB H1.461)';
  const why = opTankBatteryIllegal(env, def, tank);
  if (why) return why;
  if (lasting) return null;
  if (tank.tags[OP_OBS_STUN] !== undefined) return 'The OP tank\'s Observer is Stunned (ASLRB H1.461; Q&A to H1.461)';
  if (isStunned(tank) || isShocked(tank)) return 'A Stunned or Shocked OP tank may not call OBA (ASLRB H1.461; Q&A to H1.461)';
  // Q&A to H1.461: an OP tank in Motion may call OBA, but not during the PFPh.
  if (inMotion(tank) && env.state.phase === 'PFPh') return 'An OP tank in Motion may not call OBA in the PFPh (ASLRB H1.461; Q&A to H1.461)';
  return null;
}

/**
 * H1.463-.4641: "A +1 drm is added to the OBA Accuracy dr of a battery whose Observer is BU in this OP tank" (the Sherman
 * (U.S.), Sherman (U.K.) and Cromwell OP); H1.462: the German OP tanks "impose no penalty for Observing while BU". (H1.465's
 * Ram OP, +1 only outside its VCA, uses a Sherman II counter, which the set has none of.)
 */
export function opTankAccuracyDrm(env: QueryEnv, def: ObaBatteryDef): number {
  const tank = opTankOf(env, def);
  if (!tank) return 0;
  return vehicle(env, tank)!.nationality === 'ge' || isCe(tank) ? 0 : 1;
}

/**
 * Why Passenger leader `leader` may not observe from his vehicle now (C1.6), or null: "an Observer in an AFV [EXC: OP tank]
 * must be CE to spot" (an armored halftrack's Passengers by D6.62, any other AFV's with its crew, D5.33). A non-armored
 * vehicle's Passenger has no such limit.
 */
function aboardObserverIllegal(env: QueryEnv, leader: Piece, lasting: boolean): string | null {
  if (leader.loc.kind !== 'aboard' || leader.loc.as !== undefined) return 'The Observer must be on the map or a Passenger (ASLRB C1.2, C1.6)';
  const v = env.state.pieces[leader.loc.by];
  const d = v ? vehicle(env, v) : null;
  if (!v || !d || v.loc.kind !== 'hex') return 'The Observer must be on the map';
  if (d.unarmored || lasting) return null;
  const ce = halftrackOf(env, leader.id) ? passengerCe(env, leader.id) : isCe(v) && !isStunned(v) && !isShocked(v);
  return ce ? null : 'An Observer in an AFV must be CE to spot (ASLRB C1.6)';
}

/**
 * Why `leader` may not act as the Observer of a radio battery now (C1.2, C1.6, H1.461), or null. `lasting`: only what ends
 * his use of the radio (an involuntary loss of Contact, C1.22), not what bars it for the phase (a BU AFV, C1.6).
 */
export function observerIllegal(env: QueryEnv, def: ObaBatteryDef, leader: Piece, lasting = false): string | null {
  if (def.opTank && vehicle(env, leader)) return opTankObserverIllegal(env, def, leader, lasting);
  const radio = radioOf(env, def);
  // H1.464: the OP tank's extra radio, used only by the Observer who left the tank with it.
  if (def.opTank) {
    const tank = opTankOf(env, def);
    if (!tank || radio?.tags[OP_EXTRA_RADIO] !== tank.id) return 'Only the OP tank\'s inherent Observer uses its radio (ASLRB H1.461)';
    if (tank.tags[OP_OBS_OUT] !== leader.id) return 'Only the Observer who left the OP tank with it uses its extra radio (ASLRB H1.464)';
  }
  const l = smc(env, leader);
  if (!l || l.hero) return 'Only a leader may use a radio (ASLRB C1.22)';
  // C1.2 "[EXC: not if he is a Rider ...]": the check names a Rider before the map test, aboard being off the hex.
  if (leader.loc.kind === 'aboard' && leader.loc.as === 'rider') return 'A Rider may not attempt Radio Contact (ASLRB C1.2)';
  if (leader.loc.kind === 'aboard') {
    const why = aboardObserverIllegal(env, leader, lasting);
    if (why) return why;
  } else if (leader.loc.kind !== 'hex') return 'The Observer must be on the map';
  if (!radio || radio.loc.kind !== 'held' || radio.loc.by !== leader.id) return 'The Observer must possess the radio (ASLRB C1.2)';
  if (radio.tags[T.malf] === true) return 'The radio has broken down (ASLRB C1.22)';
  if (!isGoodOrder(env, leader)) return 'Only a Good Order leader may be an Observer (ASLRB C1.2, C1.61)';
  const prisoners = prisonersOf(env, leader.id);
  if (prisoners.length && usNumber(env, leader) < prisoners.reduce((n, p) => n + usNumber(env, p), 0)) return 'A Guard whose US# is less than that of his prisoners may not be an Observer (ASLRB C1.2)';
  return null;
}

/** The radio battery's possessor, if he may observe now. */
export function currentObserver(env: QueryEnv, def: ObaBatteryDef): Piece | null {
  const radio = radioOf(env, def);
  if (!radio || radio.loc.kind !== 'held') return null;
  const leader = env.state.pieces[radio.loc.by];
  return leader && !observerIllegal(env, def, leader) ? leader : null;
}

/** Whether the side's start of its PFPh/DFPh is still on (no attack made in it yet). */
export function obaStartOpen(env: QueryEnv, side: SideId): boolean {
  if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return false;
  if (phaseOwner(env) !== side) return false;
  return obaExt(env).closed?.[side] !== obaStamp(env);
}

/** Why `side` may not make (or maintain) Radio Contact for battery `id` now, or null. */
export function obaContactIllegal(env: QueryEnv, side: SideId, id: string): string | null {
  const def = obaBattery(env, id);
  if (!def || def.side !== side) return 'Not one of your batteries';
  const st = batteryState(env, id);
  if (st.lost) return 'The battery has lost its Battery Access for the scenario (ASLRB C1.21)';
  if (def.creeping && !st.creeping?.lifted) return 'A radio may not attempt Contact with a battery conducting a Creeping Barrage (ASLRB E12.77)';
  if (def.creeping && !def.radio) return 'No radio is allotted to this Creeping Barrage: it is no longer usable (ASLRB E12.76, E12.771)';
  if (st.ffe?.mistaken) return MISTAKEN_BUSY;
  if (def.rocket && (st.missions ?? 0) >= 1 && !st.ffe) return 'Rocket OBA never receives more than one Fire Mission per battery: this one has fired its own (ASLRB C1.9)';
  if (def.contactFrom && !playerTurnReached(env, def.contactFrom)) return `No Radio Contact before ${statics(env).scenario.sides.find((x) => x.side === def.contactFrom!.side)?.name ?? def.contactFrom.side} Player Turn ${def.contactFrom.turn} (SSR)`;
  if (env.state.phase !== 'PFPh' && env.state.phase !== 'DFPh') return 'Radio Contact is attempted only at the start of a PFPh or DFPh (ASLRB C1.2)';
  if (phaseOwner(env) !== side) return env.state.phase === 'PFPh' ? 'Only the ATTACKER calls OBA in his PFPh (ASLRB C1.2)' : 'Only the DEFENDER calls OBA in the DFPh (ASLRB C1.2)';
  if (!obaStartOpen(env, side)) return 'Only at the start of the phase, before any attack (ASLRB C1.2)';
  if (st.tried === obaStamp(env)) return 'This battery has already had its Contact attempt this phase (ASLRB C1.2)';
  if (def.offboard) return null;
  if (def.plane) return planeContactIllegal(env, def);
  const radio = radioOf(env, def);
  if (!radio || radio.loc.kind === 'eliminated') return isPhoneDef(env, def) ? 'The Field Phone has been removed (ASLRB C1.23)' : 'The radio has been lost: so is the battery (ASLRB C1.1)';
  if (radio.loc.kind !== 'held') return 'No leader possesses the radio (ASLRB C1.2)';
  const leader = pieceOf(env, radio.loc.by);
  const why = observerIllegal(env, def, leader);
  if (why) return why;
  if (leader.tags[OBA_USED] === obaStamp(env)) return 'An Observer can operate only one radio per phase (ASLRB C1.6)';
  return null;
}

/** What a battery's Contact attempt would be: its Observer (and his hex), the number needed and the DRM. */
export interface ObaContactOption {
  battery: ObaBatteryDef;
  observer: Piece | null;
  hex: HexId | null;
  /** Maintaining Contact held from a preceding phase (C1.22). */
  maintain: boolean;
  /** The DR needed (null: automatic, an Offboard Observer). */
  need: number | null;
  drm: number;
  illegal: string | null;
}

/** The side's batteries and whether each may make Contact now (for the wheel and the battery card). */
export function obaContactOptions(env: QueryEnv, side: SideId): ObaContactOption[] {
  return obaBatteries(env, side).map((def) => {
    const st = batteryState(env, def.id);
    const radio = radioOf(env, def);
    const holder = radio?.loc.kind === 'held' ? (env.state.pieces[radio.loc.by] ?? null) : null;
    const hex = def.offboard ? def.offboard.hex : def.plane ? (st.plane?.hex ?? null) : holder ? hexOf(env.state, holder) : null;
    const maintain = !!st.contact && st.contactAt !== obaStamp(env);
    return { battery: def, observer: holder, hex, maintain, need: contactValue(env, def), drm: maintain ? maintenanceDrm(def) : 0, illegal: obaContactIllegal(env, side, def.id) };
  });
}

// ---------------------------------------------------------------- losing Contact and Access

/** C1.22: Contact lost. A voluntary loss also loses Access (and Cancels the Fire Mission). */
export function loseContact(ctx: Ctx, id: string, voluntary: boolean, why: string) {
  const st = batteryState(ctx, id);
  if (!st.contact) return;
  const def = obaBattery(ctx, id)!;
  const observer = st.observer;
  const next: BatteryState = { ...st };
  delete next.contact;
  delete next.observer;
  delete next.contactAt;
  if (voluntary) {
    delete next.access;
    delete next.held;
  } else next.involuntaryAt = obaStamp(ctx);
  ctx.emit(OBA_CONTACT_LOST_EVENT, { battery: id, side: def.side, voluntary, why, ...(observer ? { observer } : {}) });
  if (voluntary && st.access) ctx.emit(OBA_ACCESS_LOST_EVENT, { battery: id, side: def.side, why: 'voluntary' });
  // C1.22: a voluntary loss Cancels the Fire Mission (if any): its SR/FFE come off.
  setBattery(ctx, id, voluntary ? clearMission(ctx, id, next, 'voluntary') : next);
}

/** The battery's voluntary losses due now: Contact held but not rolled for at the start of this phase (C1.22). */
function noRollLosses(ctx: Ctx, side: SideId) {
  for (const def of obaBatteries(ctx, side)) forgoContact(ctx, def.id);
}

/** C1.22: the battery's Contact (or Maintenance) attempt not made this phase: a Contact held is lost. */
export function forgoContact(ctx: Ctx, id: string) {
  const stamp = obaStamp(ctx);
  const st = batteryState(ctx, id);
  if (!st.contact || st.contactAt === stamp || st.tried === stamp) return;
  // Failing to roll is voluntary only if the Observer has no LOS to the onboard SR's/FFE's Blast Height (C1.22); with
  // it, Contact is simply not maintained (an involuntary loss: Access and the SR/FFE stay).
  loseContact(ctx, id, !seesBlastHeight(ctx, id), 'noRoll');
}

// ---------------------------------------------------------------- Battery Access

/** A uniformly random index below `n`, from two dice at a time (0..35, re-rolled above the largest multiple of `n`). */
export function randomIndex(ctx: Ctx, n: number, label: string): number {
  if (n <= 1) return 0;
  const top = Math.floor(36 / n) * n;
  for (let guard = 0; guard < 1000; guard++) {
    const d = ctx.roll(label, 2).dice as [number, number];
    const v = (d[0] - 1) * 6 + (d[1] - 1);
    if (v < top) return v % n;
  }
  return 0;
}

/**
 * Draw a Battery Access chit (C1.21, C1.211) and reveal it. A black chit gains Access; a red one fails it (the battery's
 * AR/SR/FFE come off and its Fire Mission is Cancelled: C1.3 on) and ends that Observer's and battery's OBA actions for the
 * phase. `extra`: the extra draw for an un-Known enemy unit in/adjacent-to the AR or the SR/FFE:C being Converted, mixed
 * back at once and never counted toward the two red chits. Returns the chit.
 */
export function obaDraw(ctx: Ctx, id: string, opts: { extra?: boolean; why?: 'contact' | 'ar' | 'convert' } = {}): Chit {
  const def = obaBattery(ctx, id)!;
  const st = batteryState(ctx, id);
  const pile = st.black + st.red;
  const at = randomIndex(ctx, pile, `Battery Access draw (${id})`);
  const chit: Chit = at < st.black ? 'black' : 'red';
  const next: BatteryState = { ...st, drawn: [...st.drawn] };
  delete next.held;
  let lost = false;
  if (!opts.extra) {
    if (chit === 'black') next.black--;
    else next.red--;
    next.drawn.push(chit);
    next.held = true;
    if (chit === 'red') {
      next.reds++;
      if (next.reds >= 2) {
        next.lost = true;
        lost = true;
      }
    }
  }
  if (chit === 'black') next.access = true;
  else delete next.access;
  ctx.emit(OBA_DRAWN_EVENT, {
    battery: id,
    side: def.side,
    chit,
    extra: !!opts.extra,
    why: opts.why ?? 'contact',
    pile,
    ordinal: st.drawn.length + 1,
    lost,
    before: cardSnap(st),
    after: cardSnap(next),
  });
  if (chit === 'red' && st.access) ctx.emit(OBA_ACCESS_LOST_EVENT, { battery: id, side: def.side, why: lost ? 'lost' : 'red' });
  // C1.21: a red chit takes every AR/SR/FFE of the battery off, Cancels its Fire Mission and ends that Observer's and
  // battery's OBA actions for the phase.
  setBattery(ctx, id, chit === 'red' ? { ...clearMission(ctx, id, next, 'red'), step: { at: obaStamp(ctx), kind: 'done' } } : next);
  return chit;
}

/** What the battery card shows of a battery: its Contact/Access status, the pile's size and the chits drawn. */
export interface ObaCardSnap {
  status: 'noContact' | 'contact' | 'access' | 'lost';
  pile: number;
  drawn: Chit[];
}
export const cardSnap = (st: BatteryState): ObaCardSnap => ({
  status: st.lost ? 'lost' : st.access && st.contact ? 'access' : st.contact ? 'contact' : 'noContact',
  pile: st.black + st.red,
  drawn: [...st.drawn],
});

// ---------------------------------------------------------------- Radio Contact

/** C1.2/C1.22/C1.63: the Contact or Maintenance attempt of battery `id`, and the Battery Access draw it leads to. */
export function resolveContact(ctx: Ctx, side: SideId, id: string, ir = false) {
  const def = obaBattery(ctx, id)!;
  const st = batteryState(ctx, id);
  const stamp = obaStamp(ctx);
  const maintain = !!st.contact && st.contactAt !== stamp;
  const phone = isPhoneDef(ctx, def);
  const radio = radioOf(ctx, def);
  const observer = def.offboard || def.plane || radio?.loc.kind !== 'held' ? null : pieceOf(ctx, radio.loc.by);
  const hex = def.offboard ? def.offboard.hex : def.plane ? (st.plane?.hex ?? null) : observer ? hexOf(ctx.state, observer) : null;
  const need = contactValue(ctx, def);
  const drm = maintain ? maintenanceDrm(def) : 0;
  let dice: [number, number] | null = null;
  let ok = true;
  let broke = false;
  if (need !== null) {
    const r = ctx.roll(`${maintain ? 'Maintenance DR' : 'Radio Contact DR'} (${id})`, 2);
    dice = r.dice as [number, number];
    // E7.61: the Observation Plane's radio never malfunctions (C1.22 NA).
    broke = !def.plane && r.total >= RADIO_BREAKDOWN;
    ok = !broke && r.total + drm <= need;
  }
  const before = cardSnap(st);
  const next: BatteryState = { ...st, tried: stamp };
  if (ok) {
    next.contact = true;
    next.contactAt = stamp;
    if (observer) next.observer = observer.id;
    delete next.involuntaryAt;
  } else if (st.contact) {
    // A failed Maintenance DR: Contact lost, involuntarily (C1.22), Access kept.
    delete next.contact;
    delete next.observer;
    delete next.contactAt;
    next.involuntaryAt = stamp;
  }
  ctx.emit(OBA_CONTACT_EVENT, {
    battery: id,
    side,
    ...(observer ? { observer: observer.id } : {}),
    ...(hex ? { hex } : {}),
    dice,
    need,
    drm,
    ok,
    maintain,
    broke,
    phone,
    offboard: !!def.offboard || !!def.plane,
    before,
    after: cardSnap(next),
  });
  setBattery(ctx, id, next);
  // C1.6: the Observer may do nothing else this phase (nor move in the next MPh after a PFPh), and is marked Prep or Final
  // Fire unless hidden or concealed (keeping his "?").
  if (observer) {
    const mark: Record<string, Scalar> = isHidden(observer) || isConcealed(observer) ? {} : { [T.fire]: ctx.state.phase === 'PFPh' ? 'prep' : 'final' };
    setTags(ctx, observer.id, { [OBA_USED]: stamp, ...mark });
  }
  if (broke && radio) {
    // C1.22: an Original 12 breaks the radio down; a Field Phone's X12 removes it (C1.24: a B# instead).
    if (phone && !c124(ctx)) ctx.emit('piece.eliminated', { id: radio.id, reason: 'Field Phone breakdown (ASLRB C1.23)' });
    else setTags(ctx, radio.id, { [T.malf]: true });
  }
  if (!ok) return;
  // C1.21: the draw that must follow when the battery has no SR/FFE onboard, or a FFE:C (or, should it ever be so, a SR
  // or FFE without Access).
  const mission = onboardMission(ctx, id);
  const stamp2 = { at: stamp };
  // E1.931: an IR Fire Mission in progress, Access held: no draw; its next IR may be fired.
  if (batteryState(ctx, id).ir && batteryState(ctx, id).access) {
    setBattery(ctx, id, { ...batteryState(ctx, id), step: { ...stamp2, kind: 'ar' } });
    return;
  }
  if (mission === 'none' || mission === 'ffeC' || !batteryState(ctx, id).access) {
    // C1.34: the LOS to the FFE:C's Blast Height counts only if he had it "prior to achieving Access".
    const ffeCLos = mission === 'ffeC' && seesFfeC(ctx, def);
    // E7.61: the Sighting TC's target serves this Access draw (and no other); vs a HIP/concealed unit, an extra black chit.
    const plane = def.plane ? batteryState(ctx, id).plane : undefined;
    if (plane?.sighted) setBattery(ctx, id, { ...batteryState(ctx, id), plane: { ...plane, sighted: { ...plane.sighted, drawn: true } } });
    if (obaDraw(ctx, id, { why: 'contact' }) === 'red') return;
    if (plane?.sighted?.extra && obaDraw(ctx, id, { extra: true, why: 'contact' }) === 'red') return;
    // E1.931: the black chit drawn solely for the IR Fire Mission declared with this attempt.
    if (ir) setBattery(ctx, id, { ...batteryState(ctx, id), ir: { fired: 0, chits: 1 } });
    const after = batteryState(ctx, id);
    if (mission === 'ffeC' && after.ffe?.stage === 'C') {
      // "Regardless of the outcome, that previous Fire Mission is now Cancelled": with that LOS one of C1.341-C1.343
      // follows, without it C1.343 (Q&A to C1.34), the FFE:C off and an AR may be placed.
      if (ffeCLos) setBattery(ctx, id, { ...after, step: { ...stamp2, kind: 'ffeC' } });
      else setBattery(ctx, id, { ...clearMission(ctx, id, after, 'ffeCRemoved'), step: { ...stamp2, kind: 'ar' } });
      return;
    }
    setBattery(ctx, id, { ...after, step: { ...stamp2, kind: after.sr || after.ffe ? 'options' : 'ar' } });
    return;
  }
  // C1.33: a SR or FFE:1/2 from his previous PFPh/DFPh, Access held: one of the options must be taken.
  setBattery(ctx, id, { ...batteryState(ctx, id), step: { ...stamp2, kind: 'options' } });
}

// ---------------------------------------------------------------- Field Phones

/** The Security Area of a Field Phone in `hex` (C1.23, its EX): its hex column or numbered row to the Friendly Board Edge. */
export function securityAreaOf(env: QueryEnv, def: ObaBatteryDef, hex: HexId): HexId[] {
  const map = statics(env).map;
  const at = map.hex(hex);
  if (!at) return [];
  const edge: string | undefined = def.edge ?? friendlyEdges(env, def.side)[0];
  if (!edge) return [hex];
  const boardRow = (board: string) => statics(env).scenario.boards.find((b) => b.board === board)?.position.split(',')[1];
  const mine = parseHexName(hex);
  const out: HexId[] = [];
  for (const h of map.hexes()) {
    const c = h.cube;
    if (edge === 'N' || edge === 'S') {
      if (c.q !== at.cube.q) continue;
      if (edge === 'N' ? c.r > at.cube.r : c.r < at.cube.r) continue;
    } else {
      const p = parseHexName(h.id);
      if (!p || !mine || p.row !== mine.row || boardRow(p.board) !== boardRow(mine.board)) continue;
      if (edge === 'W' ? c.q > at.cube.q : c.q < at.cube.q) continue;
    }
    out.push(h.id);
  }
  return out.sort((a, b) => map.distance(hex, a) - map.distance(hex, b) || (a < b ? -1 : 1));
}

/**
 * C1.23: a HE FFE resolved in a Field Phone's Security Area with an Original KIA DR cuts the line (for the FFE's resolution:
 * every enemy battery's phone whose area holds `hex`).
 */
export function obaCutLines(ctx: Ctx, firer: SideId, hex: HexId) {
  for (const def of obaBatteries(ctx)) {
    if (def.side === firer || !isPhoneDef(ctx, def)) continue;
    const st = batteryState(ctx, def.id);
    if (st.cut || st.cutPending || !st.securityArea?.includes(hex)) continue;
    setBattery(ctx, def.id, { ...st, cutPending: true });
  }
}

// ---------------------------------------------------------------- redaction

function hiddenSet(env: QueryEnv, viewer: SideId | null): Set<PieceId> {
  return hiddenFrom(env, env.state, viewer);
}

/**
 * A battery's record as `viewer` may see it: the Security Area and the Pre-Registered hexes (but those revealed) are its
 * owner's (the hidden Observer is scrubbed by id).
 */
function viewBattery(st: BatteryState, def: ObaBatteryDef | null, viewer: SideId | null): BatteryState {
  const own = !!def && def.side === viewer;
  if (own || (!st.securityArea && !st.preReg && !st.creeping)) return st;
  const out = { ...st };
  delete out.securityArea;
  if (st.preReg) out.preReg = viewPreReg(st.preReg, false);
  // E12.71: the Creeping Barrage's hexes, Corrections and Lift turn are its owner's; the opponent sees only what happens.
  if (st.creeping) out.creeping = Object.fromEntries(CREEPING_PUBLIC.filter((k) => st.creeping![k] !== undefined).map((k) => [k, st.creeping![k]])) as unknown as CreepingState;
  return out;
}

/**
 * The FFE's exempt Observer (C1.54), and a Mistaken Attack's unit (E7.62), are no part of the record for a viewer they
 * are hidden from.
 */
function withoutHiddenExempt(st: BatteryState, hidden: Set<PieceId>): BatteryState {
  const exempt = !!st.ffe?.exempt && hidden.has(st.ffe.exempt);
  const unit = !!st.ffe?.mistaken?.unit && hidden.has(st.ffe.mistaken.unit);
  if (!exempt && !unit) return st;
  const ffe = { ...st.ffe! };
  if (exempt) delete ffe.exempt;
  if (unit) {
    const m = { ...ffe.mistaken! };
    delete m.unit;
    ffe.mistaken = m;
  }
  return { ...st, ffe };
}

// ---------------------------------------------------------------- the module

export type ObaContactAction = Action & { type: typeof OBA_CONTACT_ACTION; battery: string; /** E1.931: an IR Fire Mission declared before its first Battery Access draw. */ ir?: true };

const FIRE_EVENTS = ['sk1.fire.attack', 'sk1.fire.noLos', 'sk1.fire.noDr', 'sk2.ordnance.shot', 'sk2.ordnance.noLos'];

export const aslObaModule: RuleModule = {
  id: 'asl.oba',
  ref: 'ASLRB C1.1-C1.733',
  summary: 'Offboard Artillery: batteries and their Draw Piles, radios and Field Phones, Radio Contact and Battery Access.',
  requires: ['sk1.fire', 'sk1.firePhases', 'sk1.rally'],
  install(r) {
    r.event<{ battery: string; state: BatteryState }>({
      type: OBA_STATE_EVENT,
      apply(d, p) {
        const ext = (d.ext[OBA_EXT] as ObaExt | undefined) ?? { batteries: {} };
        d.ext[OBA_EXT] = { ...ext, batteries: { ...ext.batteries, [p.battery]: p.state } };
      },
    });
    r.event<{ side: SideId; stamp: string }>({
      type: 'asl.oba.startEnded',
      apply(d, p) {
        const ext = (d.ext[OBA_EXT] as ObaExt | undefined) ?? { batteries: {} };
        d.ext[OBA_EXT] = { ...ext, closed: { ...(ext.closed ?? {}), [p.side]: p.stamp } };
      },
    });
    for (const type of [OBA_CONTACT_EVENT, OBA_DRAWN_EVENT, OBA_CONTACT_LOST_EVENT, OBA_ACCESS_LOST_EVENT, OBA_LINE_CUT_EVENT]) r.event({ type, apply() {} });
    // C1.3-C1.4: the AR, the Accuracy dr, the Error, the SR, Correction, Conversion, the FFE:C and Cancellation.
    installObaMission(r);
    // C1.5-C1.57: the FFE's attacks, its flips, units entering it, friendly Morale and its LOS Hindrance.
    installObaFfe(r);
    installOpObserver(r);
    // C1.71: SMOKE and WP FFE counters, the offboard ones and their drift.
    installObaSmoke(r);
    // C1.73: Pre-Registered hexes, recorded before setup.
    installObaPreReg(r);
    // C1.23: "A Field Phone and its Observer may always set up using HIP (if otherwise able to)": the unit the setup gives a
    // Field Phone hides with it, special rule or not and outside any quota, where A12.3 lets a unit hide (Concealment
    // Terrain).
    r.contribute({
      id: 'asl.oba.phoneHip',
      query: 'hidden.ownRight',
      ref: 'ASLRB C1.23, A12.3',
      apply(v, { unit, hex, sw: assigned }, env) {
        if (v) return v;
        const holderOf = (p: Piece) => assigned[p.id] ?? (p.loc.kind === 'held' ? p.loc.by : null);
        const phone = Object.values(env.state.pieces).some((p) => sw(env, p)?.type === 'Phone' && p.side === env.state.pieces[unit]?.side && holderOf(p) === unit);
        if (!phone) return v;
        if (!env.query('hex.concealmentTerrain', { hex: hexOfLoc(hex) }, false)) return { why: 'A Field Phone and its Observer set up hidden only in Concealment Terrain (ASLRB C1.23, A12.3)' };
        return { why: null };
      },
    });
    // The setup's own check and hiding of such units, whether or not a special rule lets other units hide (`hidden-units`).
    r.contribute({
      id: 'asl.oba.phoneHipSetup',
      query: 'setup.illegal',
      ref: 'ASLRB C1.23',
      apply(v, { todo, action }, env) {
        if (v) return v;
        const a = action as SetupAction;
        for (const id of a.hidden ?? []) {
          const at = a.placements[id];
          const own = todo.includes(id) && at ? hidesByOwnRight(env, id, at, a.sw) : null;
          if (own?.why) return own.why;
        }
        return null;
      },
    });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision) => {
      next?.(ctx, action, decision);
      for (const id of [...(action.hidden ?? [])].sort()) {
        const at = action.placements[id];
        if (!ctx.state.pieces[id] || !at || hidesByOwnRight(ctx, id, at, action.sw)?.why !== null) continue;
        if (!isHidden(pieceOf(ctx, id))) setTags(ctx, id, { [T2.hip]: true });
        for (const w of swHeldBy(ctx.state, id)) if (!isHidden(w)) setTags(ctx, w.id, { [T2.hip]: true });
      }
    });
    // E12.7: Creeping Barrage.
    installCreepingBarrage(r);
    // E7.6: the Observation Plane.
    installObservationPlane(r);

    r.action<ObaContactAction>({
      type: OBA_CONTACT_ACTION,
      decisionKinds: [PHASE_DECISION],
      legal(env, decision) {
        return obaBatteries(env, decision.owner)
          .filter((b) => obaContactIllegal(env, decision.owner, b.id) === null)
          .flatMap((b) => [{ type: OBA_CONTACT_ACTION, battery: b.id }, ...(b.ir && irDeclareIllegal(env, decision.owner, b) === null ? [{ type: OBA_CONTACT_ACTION, battery: b.id, ir: true as const }] : [])]);
      },
      validate: (env, a) => obaContactIllegal(env, a.side, a.battery) ?? (a.ir ? irDeclareIllegal(env, a.side, obaBattery(env, a.battery)!) : null),
      resolve(ctx, a) {
        resolveContact(ctx, a.side, a.battery, !!a.ir);
        // C1.22: a FFE:1/2 left without a choice to make (the attempt failed, or Access was lost) is resolved now.
        const k = obaStep(ctx, a.battery);
        if (!k || !MANDATORY_STEPS.includes(k)) resolveFfe(ctx, a.battery);
        // The same phase decision, asked again.
        ctx.popDecision();
        ctx.pushDecision({ kind: PHASE_DECISION, owner: a.side, deadlineClass: 'turn', data: { phase: ctx.state.phase } });
      },
    });

    // C1.2: the start of the PFPh/DFPh ends with the side's first attack in it; a battery in Contact not rolled for by then
    // loses it voluntarily (C1.22).
    for (const event of FIRE_EVENTS)
      r.on({
        id: `asl.oba.start.${event}`,
        event,
        handler(ctx) {
          if (ctx.state.phase !== 'PFPh' && ctx.state.phase !== 'DFPh') return;
          if (!obaBatteries(ctx).length) return;
          const side = phaseOwner(ctx);
          if (obaExt(ctx).closed?.[side] === obaStamp(ctx)) return;
          ctx.emit('asl.oba.startEnded', { side, stamp: obaStamp(ctx) });
          noRollLosses(ctx, side);
          lapseObaSteps(ctx, side);
          resolveDueFfes(ctx, side);
        },
      });
    r.on<{ phase: string }>({
      id: 'asl.oba.phaseEnded',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'PFPh' && ev.payload.phase !== 'DFPh') return;
        noRollLosses(ctx, phaseOwner(ctx));
        lapseObaSteps(ctx, phaseOwner(ctx));
        // C1.5, C1.22: a FFE:1/2 still unresolved (its Observer never rolled) is resolved as the phase ends.
        resolveDueFfes(ctx, phaseOwner(ctx));
      },
    });
    // The Security Area is recorded as play begins (C1.23 "prerecorded"): the phone's setup hex to its Friendly Board Edge.
    r.on({
      id: 'asl.oba.securityArea',
      event: 'turn.phaseStarted',
      handler(ctx) {
        for (const def of obaBatteries(ctx)) {
          if (!isPhoneDef(ctx, def)) continue;
          const st = batteryState(ctx, def.id);
          const phone = radioOf(ctx, def);
          const hex = phone ? hexOf(ctx.state, phone) : null;
          if (st.securityArea || !hex) continue;
          setBattery(ctx, def.id, { ...st, securityArea: securityAreaOf(ctx, def, hex) });
        }
      },
    });
    // C1.6: the Observer's marker of radio use comes off as the next Player Turn begins.
    r.on({
      id: 'asl.oba.clearUsed',
      event: 'turn.playerTurn',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[OBA_USED] !== undefined).sort(byId)) setTags(ctx, p.id, { [OBA_USED]: null });
      },
    });
    // C1.6, A10.711: a leader Observer with Contact who accompanies a routing unit loses it voluntarily.
    r.on<{ id: PieceId }>({
      id: 'asl.oba.routWith',
      event: 'piece.moved',
      handler(ctx, ev) {
        if (ctx.state.phase !== 'RtPh') return;
        const p = ctx.state.pieces[ev.payload.id];
        if (!p || p.tags[T.broken] === true) return;
        for (const def of obaBatteries(ctx, p.side)) if (batteryState(ctx, def.id).observer === p.id && batteryState(ctx, def.id).contact) loseContact(ctx, def.id, true, 'rout');
      },
    });
    // C1.23: a Field Phone cannot be moved: its possessor leaving the Location leaves it there.
    r.replace<{ id: PieceId; loc: Piece['loc'] }>({
      id: 'asl.oba.phoneStays',
      event: 'piece.moved',
      when(env, ev) {
        if (env.state.phase === 'setup') return false;
        const holder = env.state.pieces[ev.payload.id];
        if (!holder || holder.loc.kind !== 'hex') return false;
        if (ev.payload.loc.kind === 'hex' && locKey(ev.payload.loc) === locKey(holder.loc)) return false;
        return phonesHeldBy(env, holder.id).length > 0;
      },
      replace(env, ev) {
        const holder = env.state.pieces[ev.payload.id]!;
        return [...phonesHeldBy(env, holder.id).map((ph): GameEvent => ({ type: 'piece.moved', payload: { id: ph.id, loc: holder.loc } })), ev];
      },
    });
    // C1.23: an Original 2 DR the opposing player makes for his unit(s) in a Security Area cuts the line.
    r.procedure<DrOriginalFn>(DR_ORIGINAL, (next) => (ctx, dr) => {
      next?.(ctx, dr);
      if (dr.total !== 2) return;
      const units = [...(dr.units ?? []), ...(dr.unit ? [dr.unit] : [])];
      if (!units.length) return;
      for (const def of obaBatteries(ctx)) {
        if (def.side === dr.by || !isPhoneDef(ctx, def)) continue;
        const st = batteryState(ctx, def.id);
        if (st.cut || st.cutPending || !st.securityArea) continue;
        const area = new Set(st.securityArea);
        const inside = units.some((u) => {
          const p = ctx.state.pieces[u];
          const h = p ? hexOf(ctx.state, p) : null;
          return !!p && p.side !== def.side && !!h && area.has(h);
        });
        if (inside) setBattery(ctx, def.id, { ...st, cutPending: true });
      }
    });
    // After every action: lines cut are removed; an Observer who may no longer observe loses Contact (C1.61, C1.22).
    r.afterAction({
      id: 'asl.oba.check',
      run(ctx) {
        for (const def of obaBatteries(ctx)) {
          let st = batteryState(ctx, def.id);
          if (st.cutPending) {
            const phone = radioOf(ctx, def);
            ctx.emit(OBA_LINE_CUT_EVENT, { battery: def.id, side: def.side });
            const next = { ...st, cut: true as const };
            delete next.cutPending;
            setBattery(ctx, def.id, next);
            if (phone && phone.loc.kind !== 'eliminated') ctx.emit('piece.eliminated', { id: phone.id, reason: 'Field Phone line cut (ASLRB C1.23)' });
            st = batteryState(ctx, def.id);
          }
          // H1.461: "it is Recalled immediately if its Observer cannot theoretically call in any further Fire Missions for the
          // remainder of the scenario (e.g., radio disabled, Battery Access permanently lost, etc.)". The radio's own loss is
          // its Repair's (`opRepair`).
          const tank = opTankOf(ctx, def);
          // So too once the Observer who left it can never re-enter it (eliminated or captured): no other may Observe from it.
          const out = tank?.tags[OP_OBS_OUT];
          const gone = typeof out === 'string' && !['hex', 'aboard', 'held'].includes(ctx.state.pieces[out]?.loc.kind ?? 'eliminated');
          if (tank && (st.lost || gone) && !isRecalled(tank) && !isWreck(tank)) setTags(ctx, tank.id, { [T3.recall]: true });
          if (!st.contact || def.offboard || def.plane) continue;
          const obs = st.observer ? ctx.state.pieces[st.observer] : undefined;
          // A Passenger Observer stays in his vehicle (C1.6).
          if (!obs || (obs.loc.kind !== 'hex' && obs.loc.kind !== 'aboard')) loseContact(ctx, def.id, false, 'observerGone');
          else if (!vehicle(ctx, obs) && !isGoodOrder(ctx, obs)) loseContact(ctx, def.id, false, 'notGoodOrder');
          else if (observerIllegal(ctx, def, obs, true)) loseContact(ctx, def.id, false, 'radioLost');
        }
      },
    });

    // ---------------------------------------------------------------- what the Observer may not do (C1.6)
    const usedNow = (env: QueryEnv, id: PieceId) => {
      const tag = env.state.pieces[id]?.tags[OBA_USED];
      return typeof tag === 'string' && tag === obaStamp(env);
    };
    r.contribute({
      id: 'asl.oba.observerNoFire',
      query: 'fire.illegal',
      ref: 'ASLRB C1.6, C1.1',
      apply(v, { decl }, env) {
        if (v) return v;
        if (decl.sw.some((s) => {
          const w = env.state.pieces[s];
          const d = w ? sw(env, w) : null;
          return d?.type === 'Radio' || d?.type === 'Phone';
        }))
          return 'A radio or Field Phone is not a weapon (ASLRB C1.1)';
        const who = [...declFirers(env, decl), ...(decl.directors ?? [])].find((u) => usedNow(env, u));
        return who ? `${who} has used a radio this phase: no action other than OBA direction (ASLRB C1.6)` : null;
      },
    });
    r.contribute({
      id: 'asl.oba.observerNoAction',
      query: 'unit.actionIllegal',
      ref: 'ASLRB C1.6',
      apply: (v, { unit }, env) => v ?? (usedNow(env, unit) ? 'This Observer has used a radio this phase: no action other than OBA direction (ASLRB C1.6)' : null),
    });
    r.contribute({
      id: 'asl.oba.observerNoMove',
      query: 'move.cannotStart',
      ref: 'ASLRB C1.6',
      apply(v, { units }, env) {
        if (v) return v;
        const pfph = `${env.state.turn}:${env.state.attacker}:PFPh`;
        const who = units.find((u) => env.state.pieces[u]?.tags[OBA_USED] === pfph);
        return who ? `${who} used a radio in the PFPh and may not move in this MPh (ASLRB C1.6)` : null;
      },
    });
    // Q&A to C1.6: an Observer who used a radio in the PFPh may not be moved by the vehicle he occupies in the MPh, nor may
    // an OP tank whose inherent Observer did.
    r.contribute({
      id: 'asl.oba.observerVehicleNoMove',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB C1.6',
      apply(v, { vehicle: id }, env) {
        if (v || env.state.phase !== 'MPh') return v;
        const pfph = `${env.state.turn}:${env.state.attacker}:PFPh`;
        if (env.state.pieces[id]?.tags[OBA_USED] === pfph) return 'Its inherent Observer used the radio in the PFPh: the OP tank may not move in this MPh (ASLRB C1.6, H1.461)';
        const who = Object.values(env.state.pieces).find((p) => p.loc.kind === 'aboard' && p.loc.by === id && p.tags[OBA_USED] === pfph);
        return who ? `${who.id} used a radio in the PFPh: the vehicle may not move him in this MPh (ASLRB C1.6)` : null;
      },
    });
    // H1.461: "An OP tank is not Recalled if its weapons become disabled (D3.7)".
    r.contribute({ id: 'asl.oba.opTankNoRecall', query: 'vehicle.recallOnDisabled', ref: 'ASLRB H1.461', apply: (v, { vehicle: id }, env) => v && !(env.state.pieces[id] && isOpTank(env, env.state.pieces[id]!)) });
    // H1.461: the OP tank's radio is used "as if it were a radio SW counter": its breakdown is Repaired as a SW's (C1.22,
    // A9.72), by the inherent Observer in the RPh (not by the crew, whose vehicle repair is the MA's and MGs').
    r.event<{ vehicle: PieceId; radio: PieceId; dr: number; result: 'repaired' | 'eliminated' | 'none' }>({ type: OBA_OP_REPAIR_EVENT, apply() {} });
    r.action<ObaOpRepairAction>({
      type: OBA_OP_REPAIR_ACTION,
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        if (env.state.phase !== 'RPh') return [];
        return obaBatteries(env, d.owner)
          .map((b) => opTankOf(env, b))
          .filter((v): v is Piece => !!v && !opRepairIllegal(env, d.owner, v.id))
          .map((v) => ({ type: OBA_OP_REPAIR_ACTION, vehicle: v.id }) as ObaOpRepairAction);
      },
      validate: (env, a) => opRepairIllegal(env, a.side, a.vehicle),
      resolve(ctx, a) {
        const radio = opRadioOf(ctx, a.vehicle)!;
        const d = sw(ctx, radio)!;
        const repair = ctx.query('sw.repairNumber', { sw: radio.id }, d.repair ?? null) ?? 1;
        const dr = ctx.roll(`Repair ${radio.id} in ${a.vehicle}`, 1).total;
        setTags(ctx, radio.id, { [T.repairTried]: true });
        let result: 'repaired' | 'eliminated' | 'none' = 'none';
        if (dr === 6 && ctx.query('sw.repairSixRemoves', { sw: radio.id }, true)) {
          result = 'eliminated';
          ctx.emit('piece.eliminated', { id: radio.id, reason: 'repair dr of 6' });
          // H1.461: the radio disabled, its Observer can call no further Fire Missions: the OP tank is Recalled.
          setTags(ctx, a.vehicle, { [T3.recall]: true });
        } else if (dr <= repair) {
          result = 'repaired';
          setTags(ctx, radio.id, { [T.malf]: null });
        }
        ctx.emit(OBA_OP_REPAIR_EVENT, { vehicle: a.vehicle, radio: radio.id, dr, result });
        ctx.popDecision();
        askPhaseOwner(ctx, a.side, { side: a.side });
      },
    });
    // C1.24 (optional): radios and field phones repair on R2, a repair dr of 6 is no change, and a phone has a B#.
    r.contribute({
      id: 'asl.oba.c124Repair',
      query: 'sw.repairNumber',
      ref: 'ASLRB C1.24',
      apply: (v, { sw: id }, env) => (c124(env) && isRadioPiece(env, id) ? C124_REPAIR : v),
    });
    r.contribute({
      id: 'asl.oba.c124Six',
      query: 'sw.repairSixRemoves',
      ref: 'ASLRB C1.24',
      apply: (v, { sw: id }, env) => (c124(env) && isRadioPiece(env, id) ? false : v),
    });

    // ---------------------------------------------------------------- hidden information
    r.redact({
      id: 'asl.oba.redact',
      ext: OBA_EXT,
      redactExt(slice, viewer, env) {
        const ext = slice as ObaExt;
        const batteries: Record<string, BatteryState> = {};
        const hidden = hiddenSet(env, viewer);
        for (const [id, st] of Object.entries(ext.batteries)) batteries[id] = withoutHiddenExempt(viewBattery(st, obaBattery(env, id), viewer), hidden);
        return { ...ext, batteries };
      },
      events: [OBA_STATE_EVENT, OBA_CONTACT_EVENT, OBA_DRAWN_EVENT, OBA_CONTACT_LOST_EVENT, OBA_AR_EVENT, OBA_NO_LOS_EVENT],
      redactEvent(ev, viewer, env) {
        const p = ev.payload as { battery: string; observer?: PieceId; hex?: HexId; state?: BatteryState };
        if (ev.type === OBA_AR_EVENT || ev.type === OBA_NO_LOS_EVENT) {
          // The AR's hex is public; the Observer and his hex are not, to a viewer who cannot see him.
          const q = ev.payload as { observer?: PieceId };
          if (!q.observer || !hiddenSet(env, viewer).has(q.observer)) return ev;
          const out: Record<string, unknown> = { ...(ev.payload as Record<string, unknown>) };
          delete out['observer'];
          delete out['obsHex'];
          return { ...ev, payload: out };
        }
        const hidden = hiddenSet(env, viewer);
        if (ev.type === OBA_STATE_EVENT) {
          let state = withoutHiddenExempt(viewBattery(p.state!, obaBattery(env, p.battery), viewer), hidden);
          if (state.observer && hidden.has(state.observer)) {
            state = { ...state };
            delete state.observer;
          }
          return { ...ev, payload: { ...p, state } };
        }
        if (!p.observer || !hidden.has(p.observer)) return ev;
        const out: Record<string, unknown> = { ...p };
        delete out['observer'];
        delete out['hex'];
        return { ...ev, payload: out };
      },
    });
  },
};

/** The radio an OP tank possesses for its battery (H1.461), or null. */
export function opRadioOf(env: QueryEnv, vehicleId: PieceId): Piece | null {
  const v = env.state.pieces[vehicleId];
  const def = v ? opTankBattery(env, v) : null;
  return def ? scenarioRadioOf(env, def) : null;
}

/** Why `side`'s OP tank `vehicleId` may not try to Repair its broken-down radio now (H1.461, C1.22, A9.72), or null. */
export function opRepairIllegal(env: QueryEnv, side: SideId, vehicleId: PieceId): string | null {
  const v = env.state.pieces[vehicleId];
  if (!v || v.side !== side) return 'Not your vehicle';
  if (env.state.phase !== 'RPh') return 'Not the Rally Phase';
  const radio = opRadioOf(env, vehicleId);
  if (!radio) return 'Not an OP tank (ASLRB H1.461)';
  if (v.loc.kind !== 'hex' || isWreck(v)) return 'The OP tank is not on the map';
  if (radio.tags[T.malf] !== true) return 'The radio has not broken down';
  if (radio.tags[T.repairTried]) return 'A repair was already attempted on this radio this turn (ASLRB A9.72)';
  return null;
}

function phonesHeldBy(env: QueryEnv, holder: PieceId): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'held' && p.loc.by === holder && sw(env, p)?.type === 'Phone')
    .sort(byId);
}
const isRadioPiece = (env: QueryEnv, id: PieceId): boolean => {
  const p = env.state.pieces[id];
  const d = p ? sw(env, p) : null;
  return d?.type === 'Radio' || d?.type === 'Phone';
};

void otherSide;
void defOf;
