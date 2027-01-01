import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, hexOf, isVehicleDef, otherSide, personnelAt, statics } from '../common/pieces';
import { isAt, locKey, locOf, type LocId } from '../common/location';
import { PHASE_DECISION, advancePhase } from '../common/turn';
import { P as MP, eliminate, type CasualtyFn, type RandomSelectFn } from './morale';
import { RP, type FieldPromotionFn } from './rally';
import { moveState } from './movement';
import { T, drmNotes, inMelee, isBroken, isCx, isPinned, mmc, pieceOf, setTags, smc, stackedOn, type DrmNote } from './status';
import { terrainOf } from './terrain';

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * The MMC a Field Promotion in CC is based on, among the MMC that made the attack (SK1 5.3 "the best one"); the
     * default is the SK reading, the highest Morale (the first listed on a tie). Full ASL takes the highest BPV (A18.2).
     */
    'cc.promotionBase': { ctx: { units: PieceId[] }; value: PieceId | null };
    /**
     * DRM added to the CC attack that created `leader` on its Original 2, on top of the attack's own leadership DRM (which,
     * the SK reading, takes only a negative one). 0 by default; full ASL adds a positive leadership (A18.12 "even if the
     * modifier is a +1").
     */
    'cc.createdLeaderDrm': { ctx: { leader: PieceId; mmc: PieceId }; value: number };
    /** CC attack strength of one attacking unit. */
    /** `targets`: the units it attacks, where known (full ASL A20.52 halves a Guard's FP against non-prisoners only). */
    'cc.attackFp': { ctx: { unit: PieceId; targets?: PieceId[] }; value: number };
    /** CC defense strength of one target unit (`attackers`: who is attacking it; a vehicle's CC attack faces the unit's CCV, SK3). */
    'cc.defenseFp': { ctx: { unit: PieceId; attackers?: PieceId[] }; value: number };
    /**
     * Why a unit's CC strength is not its printed FP, for the player to read, or null: `attacking` its attack strength,
     * else its defense (a pinned unit's FP is halved in its attack only, ASLRB A7.8).
     */
    'cc.fpNote': { ctx: { unit: PieceId; attacking: boolean }; value: string | null };
    /**
     * An attack on a vehicle is not an odds attack (SK3+): the attackers' Close Combat Value it must roll under, with what
     * makes it up. Null for an attack on personnel.
     */
    'cc.vsVehicle': { ctx: { attackers: PieceId[]; targets: PieceId[] }; value: { ccv: number; notes: string[] } | null };
    /** DRM for one CC attack. */
    /** `heroic`: full ASL, the heroic leaders of the attack using their heroic DRM instead of their leadership (ASLRB A15.21). */
    'cc.drm': { ctx: { hex: HexId; attackers: PieceId[]; targets: PieceId[]; side: SideId; heroic?: PieceId[] }; value: number };
    /**
     * A DRM of one CC attack that applies to one of its targets only (full ASL A4.8: "the -1 DRM for TI status applies
     * only to the TI units"); each target is then resolved with its own Final DR. None in the Starter Kit.
     */
    'cc.targetDrm': { ctx: { hex: HexId; attackers: PieceId[]; targets: PieceId[]; side: SideId; target: PieceId; capture?: true }; value: number };
    /** Ambush drm for a side's force in a CC hex. */
    'cc.ambushDrm': { ctx: { hex: HexId; side: SideId; units: PieceId[] }; value: number };
    /** How much less than the other side's a side's Final Ambush dr must be (three; full ASL at night, ASLRB E1.77). */
    'cc.ambushMargin': { ctx: { hex: HexId; side: SideId }; value: number };
    /** The units a side has in a hex for Close Combat purposes (personnel; the vehicle rules add non-wreck vehicles). */
    'cc.units': { ctx: { hex: HexId; side: SideId }; value: PieceId[] };
    /**
     * Full ASL: whether `unit`, in another Location of the hex, takes part in the CC of Location `hex` (ASLRB B30.6: CC between
     * Infantry in and outside a pillbox, A11.1 EXC). False in the Starter Kit: CC is within one Location.
     */
    'cc.across': { ctx: { hex: HexId; unit: PieceId }; value: boolean };
    /** Whether the hex's CC attacks are declared and resolved one at a time, alternating (a vehicle is present, SK4 3.8). */
    'cc.sequential': { ctx: { hex: HexId }; value: boolean };
    /** Whether a Melee holds in the hex after its CC (both sides still there with someone to hold them). */
    'cc.meleeHolds': { ctx: { hex: HexId }; value: boolean };
    /** Whether an ambush dr is made in this hex's new CC (SK1 3.8: woods/buildings; a hidden Gun walked into; SK4 8.3.2: any concealed combatant). */
    'cc.ambushPossible': { ctx: { hex: HexId }; value: boolean };
    /** Why one declared CC attack is not allowed beyond the Infantry rules (vehicle attacks and targets), or null. */
    'cc.attackIllegal': { ctx: { hex: HexId; side: SideId; attack: CcAttack }; value: string | null };
    /** The single attacks a side may declare (`declarationOptions`): the Starter Kit's own, which full ASL adds variants to. */
    'cc.options': { ctx: { hex: HexId; side: SideId; options: CcAttack[] }; value: CcAttack[] };
    /** The kill number of one CC attack: the CC Table's for its odds, unless a rule changes the table (SK4 8.1.8.4 Hand-to-Hand). */
    'cc.kill': { ctx: { hex: HexId; side: SideId; attackers: PieceId[]; targets: PieceId[]; odds: string }; value: number };
    /**
     * The units that defend together with `unit` in CC (the smallest group a CC attack may single out). The default is the
     * Starter Kit's: a SMC with the MMC he is stacked on (SK1 3.8). Full ASL splits off a SMC attempting to withdraw, or
     * to stand, without his MMC, and one announced to attack alone (ASLRB A11.14, A11.2).
     */
    'cc.defensiveGroup': { ctx: { unit: PieceId }; value: PieceId[] };
    /** Whether `unit` may make a CC attack in this CC at all (full ASL: not while withdrawing, ASLRB A11.2). True by default. */
    'cc.mayAttack': { ctx: { unit: PieceId }; value: boolean };
    /** Whether a SMC attacks without any MMC in this CC (full ASL: announced, ASLRB A11.14). False by default. */
    'cc.attacksAlone': { ctx: { unit: PieceId }; value: boolean };
    /**
     * Whether `side` has a CC declaration in the hex other than the attacks `declarationOptions` lists (an AFV's sN or
     * mine dischargers, SK4 Close Combat sidebar, ASLRB A11.622), so its declaration is asked for even with no such attack.
     * False by default.
     */
    'cc.otherDeclaration': { ctx: { hex: HexId; side: SideId }; value: boolean };
  }
}

export interface CcAttack {
  attackers: PieceId[];
  targets: PieceId[];
  /** Full ASL: predesignated as an attempt to take prisoners (ASLRB A20.22); never set in the Starter Kit. */
  capture?: true;
  /**
   * Full ASL: the heroic leaders of the attack who apply their heroic DRM rather than their leadership DRM (ASLRB A15.21
   * "A heroic leader may not combine his heroic DRM with his leadership DRM"); never set in the Starter Kit.
   */
  heroic?: PieceId[];
  /** Full ASL: the attackers of a CC attack on a vehicle making an ATMM Check before it (ASLRB C13.7); never set in the Starter Kit. */
  atmm?: PieceId[];
}

export const CCP = {
  /** (ctx, side, attack) => roll: resolve one declared CC attack (the vehicle rules take over attacks on or by a vehicle). */
  resolveAttack: 'sk1.cc.resolveAttack',
  /** (ctx) => void: a Location's CC begins (after `beginHex`): by default the leaders' arrangement, then the declarations. */
  startLocation: 'sk1.cc.startLocation',
  /** (ctx, items, then) => void: resolve a step's attacks, then go on to `then` (`ccAfterAttacks`). */
  runAttacks: 'sk1.cc.runAttacks',
  /** (ctx) => void: every attack of the Location is resolved: settle its markers and go on to the next Location. */
  endLocation: 'sk1.cc.endLocation',
  /**
   * (ctx, out) => result: apply the outcome of one rolled CC attack on the odds table to its targets (SK1 3.8: those
   * below the kill number eliminated, Casualty Reduction on it) and return the result for the log. Full ASL makes a
   * capture attempt's eliminations captures (ASLRB A20.22).
   */
  applyOutcome: 'sk1.cc.applyOutcome',
} as const;
/** The dice of one resolved CC attack and its kill number (none for an attack on a vehicle), for the rules that follow it. */
export interface CcRollOut {
  dice: readonly number[];
  kill?: number;
}
/** Resolve one declared CC attack. `plan` is the attack as worked out before any attack of the hex was resolved
 * (simultaneous CC, SK1 3.8); when it is omitted the attack is planned from the state as it stands, and null
 * means the attack has nobody left to make it. Returns its dice, when it was rolled. */
export type ResolveCcAttackFn = (ctx: Ctx, side: SideId, attack: CcAttack, plan?: CcAttackPlan | null) => CcRollOut | void;
export type CcFn = (ctx: Ctx) => void;
/**
 * One rolled CC attack's outcome: `killed`, the targets whose Final DR is below the kill number; `reduced`, those whose
 * Final DR equals it (Casualty Reduction falls on one of them, SK1 3.8, ASLRB A11.11); `perTarget` when the targets have
 * DRM of their own (`cc.targetDrm`).
 */
export interface CcOutcome {
  side: SideId;
  plan: CcAttackPlan;
  kill: number;
  killed: PieceId[];
  reduced: PieceId[];
  perTarget: boolean;
}
export type CcApplyOutcomeFn = (ctx: Ctx, out: CcOutcome) => string;
/** One attack of a step: `plan` set for a simultaneous CC, planned before any of them is resolved (SK1 3.8). */
export interface CcRunItem {
  side: SideId;
  at: CcAttack;
  plan?: CcAttackPlan;
}
/** Where a Location's CC goes once a step's attacks are resolved (`ccAfterAttacks`). */
export type CcThen =
  | { kind: 'sequential'; side: SideId; passed: SideId[]; attacked: PieceId[] }
  | { kind: 'ambusher' }
  | { kind: 'other' }
  | { kind: 'simultaneous' };
export type CcRunFn = (ctx: Ctx, items: CcRunItem[], then: CcThen) => void;

/** A CC attack worked out before its roll: the units in it, their strengths, the odds column and the DRM. */
/** Each unit's CC strength behind an attack's odds, and why one is not its printed FP (`cc.fpNote`, as it stood then). */
export interface CcFpBreakdown {
  attack: [PieceId, number][];
  defense: [PieceId, number][];
  notes?: Record<PieceId, string>;
}

export interface CcAttackPlan {
  attackers: PieceId[];
  targets: PieceId[];
  attackFp: number;
  defenseFp: number;
  odds: string;
  drm: number;
  /** Each unit's CC FP behind the totals (a pinned unit's halved), for the log, and why a strength is not its printed FP (`notes`). */
  fp?: CcFpBreakdown;
  /** Targets with a DRM of their own on top of `drm` (`cc.targetDrm`); absent when there is none. */
  targetDrm?: Record<PieceId, number>;
  /** What makes up `drm` ("+1 CX attacker", "leadership"), for the log; absent when nothing is labelled. */
  drmLabels?: string[];
  /** Full ASL: a capture attempt (ASLRB A20.22); absent in the Starter Kit. */
  capture?: true;
}

/** The `cc.targetDrm` of each target of an attack that has one. */
function targetDrms(env: QueryEnv, hex: HexId, side: SideId, attackers: PieceId[], targets: PieceId[], capture?: true): Record<PieceId, number> | undefined {
  const out = targets.flatMap((target) => {
    const v = env.query('cc.targetDrm', { hex, attackers, targets, side, target, ...(capture ? { capture } : {}) }, 0);
    return v ? [[target, v] as [PieceId, number]] : [];
  });
  return out.length ? Object.fromEntries(out) : undefined;
}

export const CC_HEX = 'ccHex';
export const CC_DECLARE = 'ccDeclare';
/** Before a hex's CC: a side may restack its leaders onto other MMC there (SK1 3.8). */
export const CC_ARRANGE = 'ccArrange';

const CC = 'sk1.cc';
interface CcState {
  /** Hexes still to resolve this CCPh. */
  pending: HexId[];
  hex?: HexId;
  ambusher?: SideId | null;
  /** Declarations received for the current hex. */
  declared: Partial<Record<SideId, CcAttack[]>>;
  /** Resolution order: ambush, simultaneous, or one attack at a time (a vehicle in the hex, SK4 3.8). */
  step?: 'announce' | 'arrange' | 'ambusher' | 'other' | 'simultaneous-attacker' | 'simultaneous-defender' | 'sequential' | 'withdraw';
  /** Sides that have finished arranging their leaders for the current hex. */
  arranged?: SideId[];
  /** Sequential CC: whose attack it is, who has passed (and is out), and who has attacked already. */
  turn?: SideId;
  passed?: SideId[];
  attacked?: PieceId[];
  /** Full ASL: a CC in the MPh after an Infantry OVR (ASLRB A4.152): one Location, no Ambush; `CC_MPH_DONE` follows. */
  mph?: true;
}
/** One side's Ambush dr in a new CC (SK1 3.8): the roll, its drm with what makes it up, and the final dr. */
export interface AmbushRoll {
  side: SideId;
  dr: number;
  drm: number;
  final: number;
  notes: string[];
}
const ccState = (env: QueryEnv) => env.state.ext[CC] as CcState | undefined;
export const ccStateOf = ccState;

/**
 * A side's Close Combat units in a Location (ASLRB A11.1; `hex` is a LocId, the hex at ground level): its personnel,
 * plus whatever the installed rules add (vehicles). The CC state, markers and queries keep their `hex` names.
 */
export function ccUnits(env: QueryEnv, hex: LocId, side: SideId): Piece[] {
  const base = personnelAt(env, hex, side).map((p) => p.id);
  return env
    .query('cc.units', { hex, side }, base)
    .map((id) => env.state.pieces[id])
    .filter((p): p is Piece => !!p && (isAt(p, hex) || env.query('cc.across', { hex, unit: p.id }, false)))
    .sort(byId);
}

/** Locations with opposing CC units (personnel on both sides, or Infantry sharing a Location with an enemy vehicle). */
export function ccHexes(env: QueryEnv): LocId[] {
  const sides = env.state.sides;
  const hexes = new Set<LocId>();
  for (const p of Object.values(env.state.pieces)) if (p.loc.kind === 'hex') hexes.add(locKey(p.loc));
  return [...hexes]
    .filter((h) => {
      const units = sides.map((side) => ccUnits(env, h, side));
      if (units.some((u) => u.length === 0)) return false;
      // Two forces of nothing but vehicles never fight in CC (SK4 3.8: AFVs may not attack each other).
      return units.some((u) => u.some((p) => !isVehicleDef(defOf(env, p))));
    })
    .sort();
}

/** Parse "a:b" odds columns into ratios. */
const ratio = (col: string) => {
  const [a, b] = col.replace(/^[<>]/, '').split(':').map(Number);
  // "<1:8" is the floor column; ">10:1" needs odds strictly above 10:1.
  return col.startsWith('<') ? 0 : col.startsWith('>') ? a! / b! + 1e-6 : a! / b!;
};

/** Best odds column not exceeding attack:defense (rounded in the defender's favour). */
export function ccOdds(env: QueryEnv, attack: number, defense: number): string | null {
  if (defense <= 0) return statics(env).tables.ccOddsColumns.at(-1) ?? null;
  const r = attack / defense;
  let best: string | null = null;
  for (const c of statics(env).tables.ccOddsColumns) if (ratio(c) <= r + 1e-9) best = c;
  return best;
}

/**
 * The units that defend together with `unit` (SK1 3.8): a SMC defends as part of the group it
 * attacks with, adding its FP to the MMC it is stacked on top of. A SMC whose side has already
 * declared an attack without any MMC (alone, or with other SMC only) defends with that attack's
 * SMC instead. Every other unit defends alone.
 */
function defensiveGroup(env: QueryEnv, unit: PieceId): PieceId[] {
  return env.query('cc.defensiveGroup', { unit }, skDefensiveGroup(env, unit));
}

/** The Starter Kit's defensive group (SK1 3.8), the `cc.defensiveGroup` default. */
export function skDefensiveGroup(env: QueryEnv, unit: PieceId): PieceId[] {
  const p = pieceOf(env, unit);
  const hex = locOf(env.state, p)!;
  const declared = ccState(env)?.declared[p.side] ?? [];
  const smcOnly = (id: PieceId) => declared.find((a) => a.attackers.includes(id) && !a.attackers.some((x) => mmc(env, pieceOf(env, x))));
  const own = smc(env, p) ? smcOnly(unit) : undefined;
  if (own) return [...own.attackers].sort();
  const anchor = smc(env, p) ? stackedOn(env, p) : unit;
  if (!anchor) return [unit];
  const riders = personnelAt(env, hex, p.side).filter((f) => smc(env, f) && stackedOn(env, f) === anchor && !smcOnly(f.id));
  return [anchor, ...riders.map((f) => f.id)].sort();
}

/** Whether a side has a leader to restack in a hex: a SMC and at least two friendly MMC there. */
function canArrange(env: QueryEnv, hex: HexId, side: SideId): boolean {
  const ps = personnelAt(env, hex, side);
  return ps.some((p) => smc(env, p)) && ps.filter((p) => mmc(env, p)).length >= 2;
}

/** Why a SMC may not be restacked onto an MMC now, or null. */
function restackIllegal(env: QueryEnv, side: SideId, leader: PieceId, on: PieceId, ccHex?: HexId): string | null {
  const l = env.state.pieces[leader];
  const m = env.state.pieces[on];
  if (!l || l.side !== side || !smc(env, l) || l.loc.kind !== 'hex') return 'Choose one of your leaders on the map';
  if (!m || m.side !== side || !mmc(env, m) || m.loc.kind !== 'hex' || locKey(m.loc) !== locKey(l.loc)) return 'He can only stack on one of your MMC in his hex';
  if (ccHex && locKey(l.loc) !== ccHex) return 'Only leaders in the Close Combat hex may be restacked now';
  if (moveState(env)) return 'Finish moving the current stack first';
  if (stackedOn(env, l) === on) return 'He is already stacked on that unit';
  return null;
}

function declarationIllegal(env: QueryEnv, side: SideId, hex: HexId, attacks: CcAttack[]): string | null {
  const st = ccState(env);
  const mine = ccUnits(env, hex, side);
  const theirs = ccUnits(env, hex, otherSide(env.state, side));
  const isPersonnel = (p: Piece) => !!(mmc(env, p) || smc(env, p));
  if (st?.step === 'sequential' && attacks.length > 1) return 'With a vehicle in the hex, attacks are declared one at a time';
  const usedA = new Set<PieceId>();
  const usedT = new Set<PieceId>();
  for (const at of attacks) {
    if (at.attackers.length === 0 || at.targets.length === 0) return 'Each attack needs attackers and targets';
    for (const a of at.attackers) {
      const p = mine.find((x) => x.id === a);
      if (!p) return `${a} is not one of your units in ${hex}`;
      if (isBroken(p)) return `${a} is broken and cannot attack`;
      if (usedA.has(a) || st?.attacked?.includes(a)) return `${a} may attack only once`;
      usedA.add(a);
    }
    // A leader may attack alone, but then defends alone; leaders with an MMC join its attack.
    for (const t of at.targets) {
      if (!theirs.some((x) => x.id === t)) return `${t} is not an enemy unit in ${hex}`;
      if (usedT.has(t)) return `${t} may be attacked only once`;
      usedT.add(t);
    }
    const personnelOnly = at.attackers.every((a) => isPersonnel(pieceOf(env, a))) && at.targets.every((t) => isPersonnel(pieceOf(env, t)));
    // A leader attacking with MMC defends with them, so the MMC he is stacked on must attack too.
    for (const a of at.attackers) {
      const p = pieceOf(env, a);
      if (!smc(env, p) || !at.attackers.some((x) => mmc(env, pieceOf(env, x)))) continue;
      const on = stackedOn(env, p);
      if (on && !at.attackers.includes(on) && personnelOnly) return `${a} is stacked on ${on}, which must join his attack (or restack him first)`;
    }
    if (personnelOnly) {
      for (const t of at.targets) {
        for (const g of defensiveGroup(env, t)) {
          if (!at.targets.includes(g)) return `${t} defends together with ${g}; target the whole group`;
        }
      }
    }
    const extra = env.query('cc.attackIllegal', { hex, side, attack: at }, null);
    if (extra) return extra;
    if (personnelOnly && ccOdds(env, attackFp(env, at.attackers, at.targets), defenseFp(env, at.targets, at.attackers)) === null) return 'Odds are too low for a CC attack';
  }
  return null;
}

/** Whether `side` has anything to declare in the hex: an attack, or another CC declaration (`cc.otherDeclaration`). */
export const mayDeclare = (env: QueryEnv, hex: HexId, side: SideId): boolean => declarationOptions(env, hex, side).length > 0 || env.query('cc.otherDeclaration', { hex, side }, false);

/** Every single attack a side could declare in the hex now (the simultaneous "everyone at everyone" first). */
export function declarationOptions(env: QueryEnv, hex: HexId, side: SideId): CcAttack[] {
  const st = ccState(env);
  const isPersonnel = (p: Piece) => !!(mmc(env, p) || smc(env, p));
  const mine = ccUnits(env, hex, side).filter((p) => !isBroken(p) && !st?.attacked?.includes(p.id) && env.query('cc.mayAttack', { unit: p.id }, true));
  const theirs = ccUnits(env, hex, otherSide(env.state, side));
  const ablePersonnel = mine.filter(isPersonnel);
  // Everyone able attacks together, except a leader whose own MMC cannot attack (he defends with it, SK1 3.8), or who
  // attacks alone (full ASL, ASLRB A11.14).
  const withOwnMmc = (p: Piece) => !smc(env, p) || ((!stackedOn(env, p) || ablePersonnel.some((m) => m.id === stackedOn(env, p))) && !env.query('cc.attacksAlone', { unit: p.id }, false));
  const group = ablePersonnel.filter(withOwnMmc).map((p) => p.id).sort();
  const enemyPersonnel = theirs.filter(isPersonnel).map((p) => p.id).sort();
  const enemyVehicles = theirs.filter((p) => !isPersonnel(p));
  const out: CcAttack[] = [];
  if (group.length && enemyPersonnel.length) out.push({ attackers: group, targets: enemyPersonnel });
  // Such a leader may still attack alone (SK1 3.8: "A SMC may attack alone, but if it does, it must also defend alone").
  if (enemyPersonnel.length) for (const l of ablePersonnel.filter((p) => !withOwnMmc(p))) out.push({ attackers: [l.id], targets: enemyPersonnel });
  // Against a vehicle: one unit, or an MMC with a SMC (SK4 3.8).
  for (const v of enemyVehicles) {
    for (const m of ablePersonnel.filter((p) => mmc(env, p))) {
      out.push({ attackers: [m.id], targets: [v.id] });
      for (const l of ablePersonnel.filter((p) => smc(env, p))) out.push({ attackers: [m.id, l.id].sort(), targets: [v.id] });
    }
    for (const l of ablePersonnel.filter((p) => smc(env, p))) out.push({ attackers: [l.id], targets: [v.id] });
  }
  // A vehicle attacks the enemy Infantry with its machine guns.
  for (const v of mine.filter((p) => !isPersonnel(p))) if (enemyPersonnel.length) out.push({ attackers: [v.id], targets: enemyPersonnel });
  // Full ASL adds variants of these (a capture attempt, ASLRB A20.22); none in the Starter Kit.
  const all = env.query('cc.options', { hex, side, options: out }, out);
  const seen = new Set<string>();
  return all.filter((at) => {
    const k = JSON.stringify(at);
    if (seen.has(k)) return false;
    seen.add(k);
    return !declarationIllegal(env, side, hex, [at]);
  });
}

/**
 * Leadership DRM of the unpinned leaders among `units` for the MMC among them (SK1 3.8): the best
 * leader's, taken for the MMC he does least for (a leader may not lead every nationality, SSR).
 */
export function ccLeadership(env: QueryEnv, units: Piece[]): number {
  const leaders = units.filter((p) => smc(env, p) && !isPinned(p));
  const led = units.filter((p) => mmc(env, p));
  if (!leaders.length || !led.length) return 0;
  return Math.max(...led.map((m) => Math.min(0, ...leaders.map((l) => env.query('unit.leadership', { unit: l.id, for: m.id }, smc(env, l)!.leadership)))));
}

const attackFp = (env: QueryEnv, ids: PieceId[], targets?: PieceId[]) =>
  ids.reduce((a, id) => a + env.query('cc.attackFp', { unit: id, ...(targets ? { targets } : {}) }, smc(env, pieceOf(env, id)) ? 1 : (mmc(env, pieceOf(env, id))?.fp ?? 0)), 0);
const defenseFp = (env: QueryEnv, ids: PieceId[], attackers?: PieceId[]) =>
  ids.reduce((a, id) => a + env.query('cc.defenseFp', { unit: id, ...(attackers ? { attackers } : {}) }, smc(env, pieceOf(env, id)) ? 1 : (mmc(env, pieceOf(env, id))?.fp ?? 0)), 0);

export const closeCombatModule: RuleModule = {
  id: 'sk1.cc',
  ref: 'SK1 3.8, 5.3, 5.4',
  summary: 'Close Combat: odds, ambush, simultaneous resolution, Melee, field promotion.',
  requires: ['sk1.morale', 'sk1.rally', 'common.turn'],
  install(r) {
    // `ambush`: the Ambush drs just rolled for a new CC, with their drm, for the log (never part of the state).
    r.event<{ state: CcState | null; ambush?: { rolls: AmbushRoll[]; ambusher: SideId | null } }>({
      type: 'sk1.cc.state',
      apply(d, p) {
        if (p.state) d.ext[CC] = p.state;
        else delete d.ext[CC];
      },
    });
    // `fp`: each attacker's and target's CC FP as the odds were worked out (a pinned unit's halved, SK1 3.2.3), for the log.
    // `drmLabels`: what makes up `drm` ("+1 CX attacker"), for the log. `killLabels`: what set the kill number other than
    // the Close Combat Chart ("Hand-to-Hand").
    r.event<{ hex: HexId; side: SideId; attack: CcAttack; odds: string; drm: number; dr: number; kill: number; result: string; fp?: CcFpBreakdown; targetDrm?: Record<PieceId, number>; drmLabels?: string[]; killLabels?: string[] }>({
      type: 'sk1.cc.attack',
      apply() {},
    });

    r.procedure<ResolveCcAttackFn>(CCP.resolveAttack, () => (ctx, side, at, plan) => resolveAttackBase(ctx, side, at, plan));
    r.procedure<CcMphDoneFn>(CC_MPH_DONE, () => () => {});
    r.procedure<CcFn>(CCP.startLocation, () => (ctx) => nextArrange(ctx));
    r.procedure<CcRunFn>(CCP.runAttacks, () => (ctx, items, then) => {
      // Simultaneous (SK1 3.8): planned together, every DR rolled before any result is applied; else one at a time.
      if (then.kind === 'simultaneous') resolveAttackBatch(ctx, items.flatMap((x) => (x.plan ? [{ side: x.side, at: x.at, plan: x.plan }] : [])));
      else for (const it of items) ctx.proc<ResolveCcAttackFn>(CCP.resolveAttack)(ctx, it.side, it.at);
      ccAfterAttacks(ctx, then);
    });
    r.procedure<CcFn>(CCP.endLocation, () => (ctx) => endLocationBase(ctx));
    r.procedure<CcApplyOutcomeFn>(CCP.applyOutcome, () => (ctx, out) => applyOutcomeBase(ctx, out));
    // Melee holds while both sides still have Infantry there and someone is unbroken (SK1 3.8).
    r.contribute({
      id: 'sk1.cc.melee-holds',
      query: 'cc.meleeHolds',
      layer: 0,
      apply(_v, { hex }, env) {
        const sides = new Map<SideId, Piece[]>();
        for (const p of personnelAt(env, hex)) sides.set(p.side, [...(sides.get(p.side) ?? []), p]);
        return sides.size > 1 && [...sides.values()].flat().some((p) => !isBroken(p));
      },
    });

    r.contribute({
      id: 'sk1.cc.pinned-half',
      query: 'cc.attackFp',
      layer: 200,
      label: '½ pinned',
      // A SMC's CC strength of one is its inherent FP (ASLRB A11.14): pinned, it is halved too (A7.8).
      when: ({ unit }, env) => isPinned(pieceOf(env, unit)),
      apply: (v) => v / 2,
    });
    // Said where the strength is shown: a pinned unit's FP is halved (SK1 3.2.3), in its CC attack only (ASLRB A7.8).
    r.contribute({
      id: 'sk1.cc.pinned-note',
      query: 'cc.fpNote',
      ref: 'SK1 3.2.3',
      when: ({ unit, attacking }, env) => attacking && isPinned(pieceOf(env, unit)),
      apply: (v) => (v ? `${v}; pinned: FP halved` : 'pinned: FP halved'),
    });
    r.contribute({
      id: 'sk1.cc.leader',
      query: 'cc.drm',
      ref: 'SK1 3.8',
      label: 'leadership',
      when: ({ attackers }, env) => attackers.some((a) => mmc(env, pieceOf(env, a))) && attackers.some((a) => smc(env, pieceOf(env, a))),
      apply: (v, { attackers }, env) => v + ccLeadership(env, attackers.map((a) => pieceOf(env, a)).filter((p) => !isPinned(p))),
    });
    r.contribute({
      id: 'sk1.cc.cx-attacker',
      query: 'cc.drm',
      ref: 'SK1 3.3',
      label: '+1 CX attacker',
      when: ({ attackers }, env) => attackers.some((a) => isCx(pieceOf(env, a))),
      apply: (v) => v + 1,
    });
    r.contribute({
      id: 'sk1.cc.cx-target',
      query: 'cc.drm',
      ref: 'SK1 3.3',
      label: '-1 vs CX',
      when: ({ targets }, env) => targets.some((t) => isCx(pieceOf(env, t))),
      apply: (v) => v - 1,
    });
    r.contribute({
      id: 'sk1.cc.vs-broken',
      query: 'cc.drm',
      ref: 'SK1 3.8',
      label: '-2 vs broken',
      when: ({ targets }, env) => targets.every((t) => isBroken(pieceOf(env, t))),
      apply: (v) => v - 2,
    });
    r.contribute({
      id: 'sk1.cc.ambush',
      query: 'cc.drm',
      ref: 'SK1 3.8',
      label: 'ambush',
      when: (_c, env) => !!ccState(env)?.ambusher,
      apply: (v, { side }, env) => v + (ccState(env)!.ambusher === side ? -1 : 1),
    });

    // The Ambush drm (SK1 3.8, ASLRB A11.4 chart): +1 each for CX (SK1 3.3), Pinned and Inexperienced (SK1 5.4), once
    // per side, plus the leadership of a leader not alone. One labelled part each, so the dr shows how it was made up
    // (a pinned 9-1's +1 reads as his leadership otherwise).
    const ambushPart = (id: string, label: string, ref: string, has: (env: QueryEnv, ps: Piece[]) => boolean) =>
      r.contribute({
        id: `sk1.cc.ambush-drm.${id}`,
        query: 'cc.ambushDrm',
        layer: 0,
        label,
        ref,
        when: ({ units }, env) => has(env, units.map((u) => pieceOf(env, u))),
        apply: (v) => v + 1,
      });
    ambushPart('cx', '+1 CX', 'SK1 3.3', (_env, ps) => ps.some(isCx));
    ambushPart('pinned', '+1 Pinned', 'ASLRB A11.4', (_env, ps) => ps.some(isPinned));
    ambushPart('inexperienced', '+1 Inexperienced', 'SK1 5.4', (env, ps) => ps.some((p) => env.query('unit.inexperienced', { unit: p.id }, false)));
    const ambushLeadership = (env: QueryEnv, units: PieceId[]): number => {
      const ps = units.map((u) => pieceOf(env, u));
      const leaders = ps.filter((p) => smc(env, p) && !isBroken(p) && !isPinned(p));
      const led = ps.filter((p) => mmc(env, p));
      return leaders.length && led.length ? ccLeadership(env, [...leaders, ...led]) : 0;
    };
    r.contribute({
      id: 'sk1.cc.ambush-drm.leadership',
      query: 'cc.ambushDrm',
      layer: 0,
      ref: 'SK1 3.8',
      label: ({ units }, env) => `${ambushLeadership(env, units)} leadership`,
      when: ({ units }, env) => ambushLeadership(env, units) !== 0,
      apply: (v, { units }, env) => v + ambushLeadership(env, units),
    });

    r.on<{ phase: string }>({
      id: 'sk1.cc.start',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        const hexes = ccHexes(ctx);
        if (hexes.length === 0) return;
        ctx.emit('sk1.cc.state', { state: { pending: hexes, declared: {} } });
        nextHex(ctx);
      },
    });
    r.on<{ phase: string }>({
      id: 'sk1.cc.end',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        ctx.emit('sk1.cc.state', { state: null });
        // Any CC counter still on the map becomes Melee if both sides are still there, else goes.
        for (const [hex, m] of Object.entries(ctx.state.hexMarkers).sort()) {
          if (!m['cc']) continue;
          settleCcMarker(ctx, hex as HexId);
        }
      },
    });

    // A Melee counter comes off as soon as the Melee no longer holds (SK1 3.8, SK4 3.8: "as soon as no unbroken
    // unit remains"; a vehicle holds Infantry only while it stays there Stopped), not at the next CCPh. The CCPh
    // settles its own hexes as each one finishes.
    for (const event of ['piece.moved', 'piece.eliminated', 'piece.replaced', 'piece.tagged', 'sk1.move.state']) {
      r.on({
        id: `sk1.cc.melee-release.${event}`,
        event,
        handler(ctx) {
          if (ctx.state.phase === 'CCPh') return;
          for (const [hex, m] of Object.entries(ctx.state.hexMarkers).sort()) {
            if (m['melee'] && !ctx.query('cc.meleeHolds', { hex: hex as HexId }, false)) ctx.emit('hex.marker', { hex, key: 'melee', value: null });
          }
        },
      });
    }

    r.action<Action & { hex: HexId }>({
      type: 'cc.chooseHex',
      decisionKinds: [CC_HEX],
      legal: (env) => (ccState(env)?.pending ?? []).map((hex) => ({ type: 'cc.chooseHex', hex })),
      validate: (env, a) => (ccState(env)?.pending.includes(a.hex) ? null : 'No CC to resolve there'),
      resolve(ctx, a) {
        ctx.popDecision();
        beginHex(ctx, a.hex);
      },
    });
    r.autoResolver({
      id: 'sk1.cc.single-hex',
      decisionKind: CC_HEX,
      resolve: (env) => {
        const pending = ccState(env)?.pending ?? [];
        return pending.length === 1 ? { type: 'cc.chooseHex', hex: pending[0]! } : null;
      },
    });

    // SK1 3.8: players may rearrange their stacks before the CCPh. A leader goes on top of another
    // friendly MMC in his hex: in the owner's own phases, or in the arrange step before a CC.
    r.action<Action & { leader: PieceId; on: PieceId }>({
      type: 'stack.leaderOn',
      decisionKinds: [PHASE_DECISION, CC_ARRANGE],
      validate: (env, a, d) => restackIllegal(env, d.owner, a.leader, a.on, d.kind === CC_ARRANGE ? ccState(env)?.hex : undefined),
      resolve(ctx, a) {
        setTags(ctx, a.leader, { [T.stackedOn]: a.on });
      },
    });
    r.action<Action>({
      type: 'cc.arranged',
      decisionKinds: [CC_ARRANGE],
      legal: () => [{ type: 'cc.arranged' }],
      resolve(ctx, _a, d) {
        ctx.popDecision();
        const st = ccState(ctx)!;
        ctx.emit('sk1.cc.state', { state: { ...st, arranged: [...(st.arranged ?? []), d.owner] } });
        nextArrange(ctx);
      },
    });
    // A clock running out leaves the stacks as they are.
    r.autoResolver({ id: 'sk1.cc.arrange-timeout', decisionKind: CC_ARRANGE, resolve: (_env, _d, reason) => (reason === 'timeout' ? { type: 'cc.arranged' } : null) });

    r.action<Action & { attacks: CcAttack[] }>({
      type: 'cc.declare',
      decisionKinds: [CC_DECLARE],
      legal(env, d) {
        const st = ccState(env);
        if (!st?.hex) return [];
        const opts: CcAttack[][] = [[], ...declarationOptions(env, st.hex, d.owner).map((at) => [at])];
        return opts.filter((attacks) => !declarationIllegal(env, d.owner, st.hex!, attacks)).map((attacks) => ({ type: 'cc.declare', attacks }));
      },
      validate(env, a, d) {
        const st = ccState(env);
        if (!st?.hex) return 'No CC in progress';
        return declarationIllegal(env, d.owner, st.hex, a.attacks);
      },
      resolve(ctx, a, d) {
        const st = ccState(ctx)!;
        ctx.popDecision();
        const declared = { ...st.declared, [d.owner]: a.attacks };
        ctx.emit('sk1.cc.state', { state: { ...st, declared } });
        continueHex(ctx);
      },
    });
    // Nothing to attack with → declare no attacks automatically.
    r.autoResolver({
      id: 'sk1.cc.no-attackers',
      decisionKind: CC_DECLARE,
      resolve(env, d) {
        const st = ccState(env);
        if (!st?.hex) return null;
        return !mayDeclare(env, st.hex, d.owner) ? { type: 'cc.declare', attacks: [] } : null;
      },
    });
  },
};

function nextHex(ctx: Ctx) {
  const st = ccState(ctx)!;
  if (st.pending.length === 0) {
    ctx.emit('sk1.cc.state', { state: { pending: [], declared: {} } });
    if (ctx.state.decisions.length === 0) advancePhase(ctx);
    return;
  }
  ctx.pushDecision({ kind: CC_HEX, owner: ctx.state.attacker, deadlineClass: 'turn', data: { hexes: st.pending } });
}

function beginHex(ctx: Ctx, hex: HexId) {
  const st = ccState(ctx)!;
  ctx.emit('sk1.cc.state', { state: { ...st, pending: st.pending.filter((h) => h !== hex), hex, ambusher: null, declared: {}, step: 'arrange', arranged: [], turn: undefined, passed: [], attacked: [] } });
  ctx.proc<CcFn>(CCP.startLocation)(ctx);
}

/** Ask each side in turn (ATTACKER first) that has a leader to restack; then on to the ambush and declarations. */
export function ccNextArrange(ctx: Ctx) {
  nextArrange(ctx);
}

function nextArrange(ctx: Ctx) {
  const st = ccState(ctx)!;
  const hex = st.hex!;
  const attacker = ctx.state.attacker;
  const side = [attacker, otherSide(ctx.state, attacker)].find((s) => !st.arranged?.includes(s) && canArrange(ctx, hex, s));
  if (side) {
    ctx.pushDecision({ kind: CC_ARRANGE, owner: side, deadlineClass: 'turn', data: { hex } });
    return;
  }
  startDeclarations(ctx, hex);
}

function startDeclarations(ctx: Ctx, hex: HexId) {
  const st = ccState(ctx)!;
  const attacker = ctx.state.attacker;
  const defender = otherSide(ctx.state, attacker);
  let ambusher: SideId | null = null;
  let ambush: { rolls: AmbushRoll[]; ambusher: SideId | null } | undefined;
  const hipAmbush = ctx.state.hexMarkers[hex]?.['hipAmbush'] !== undefined;
  if (ccAmbushDue(ctx, hex)) {
    const units = (side: SideId) => personnelAt(ctx, hex, side).map((p) => p.id);
    const roll = (side: SideId): AmbushRoll => {
      const dr = ctx.roll(`Ambush dr (${side}) in ${hex}`, 1).total;
      const drm = ctx.explain('cc.ambushDrm', { hex, side, units: units(side) }, 0);
      return { side, dr, drm: drm.value, final: dr + drm.value, notes: drmNotes(drm).flatMap((n) => (n.label ? [n.label] : [])) };
    };
    const a = roll(attacker);
    const d = roll(defender);
    // The margin a side's Final dr must beat the other's by (three; full ASL at night two for the ATTACKER, ASLRB E1.77).
    const margin = (side: SideId) => ctx.query('cc.ambushMargin', { hex, side }, 3);
    if (a.final <= d.final - margin(attacker)) ambusher = attacker;
    else if (d.final <= a.final - margin(defender!)) ambusher = defender;
    ambush = { rolls: [a, d], ambusher };
  }
  if (hipAmbush) ctx.emit('hex.marker', { hex, key: 'hipAmbush', value: null });
  // A vehicle in the hex: one attack at a time, the non-vehicular player first (the ATTACKER when both have one; SK4 3.8).
  const sequential = !ambusher && ctx.query('cc.sequential', { hex }, false);
  if (sequential) {
    const hasVehicle = (side: SideId) => ccUnits(ctx, hex, side).some((p) => isVehicleDef(defOf(ctx, p)));
    const first = hasVehicle(attacker) && !hasVehicle(defender) ? defender : attacker;
    ctx.emit('sk1.cc.state', { state: { ...st, ambusher: null, step: 'sequential', arranged: undefined, turn: first, passed: [], attacked: [] }, ...(ambush ? { ambush } : {}) });
    askDeclare(ctx, first);
    return;
  }
  ctx.emit('sk1.cc.state', { state: { ...st, ambusher, step: ambusher ? 'ambusher' : 'simultaneous-attacker', arranged: undefined }, ...(ambush ? { ambush } : {}) });
  askDeclare(ctx, ambusher ?? attacker);
}

/**
 * Whether the Ambush drs are made in this Location's CC (SK1 3.8, ASLRB A11.4): a new CC (not a Melee) that the
 * ATTACKER's Infantry advanced into, in woods/buildings (SK1 3.8), rubble (ASLRB B24), or wherever a hidden Gun was
 * walked into (SK2, SK4 6.4), unless a rule decides otherwise (`cc.ambushPossible`).
 */
export function ccAmbushDue(env: QueryEnv, hex: HexId): boolean {
  const newCc = !inMelee(env, hex);
  const advancedIn = personnelAt(env, hex, env.state.attacker).some((p) => p.tags[T.advancedInto] === hex);
  const hipAmbush = env.state.hexMarkers[hex]?.['hipAmbush'] !== undefined;
  const terrain = terrainOf(env, hex);
  return newCc && advancedIn && env.query('cc.ambushPossible', { hex }, terrain.rallyCover || terrain.ambush || hipAmbush);
}

function askDeclare(ctx: Ctx, side: SideId) {
  const st = ccState(ctx)!;
  ctx.pushDecision({ kind: CC_DECLARE, owner: side, deadlineClass: 'turn', data: { hex: st.hex, ambusher: st.ambusher ?? null, ...(st.step === 'sequential' ? { sequential: true } : {}) } });
}

function continueHex(ctx: Ctx) {
  const st = ccState(ctx)!;
  const attacker = ctx.state.attacker;
  const defender = otherSide(ctx.state, attacker);
  const run = ctx.proc<CcRunFn>(CCP.runAttacks);
  switch (st.step) {
    case 'sequential': {
      const side = st.turn!;
      const attacks = st.declared[side] ?? [];
      const passed = attacks.length === 0 ? [...(st.passed ?? []), side] : (st.passed ?? []);
      const attacked = [...(st.attacked ?? []), ...attacks.flatMap((at) => at.attackers)];
      run(ctx, attacks.map((at) => ({ side, at })), { kind: 'sequential', side, passed, attacked });
      return;
    }
    case 'simultaneous-attacker':
      ctx.emit('sk1.cc.state', { state: { ...st, step: 'simultaneous-defender' } });
      askDeclare(ctx, defender);
      return;
    case 'simultaneous-defender': {
      // Simultaneous (SK1 3.8): every attack of both sides is worked out from the units as they stand before any is
      // resolved, so a squad reduced, or a leader wounded or lost, by the other side's attack still strikes back at
      // full strength. The ATTACKER's rolls come first only for the record.
      const plans = [attacker, defender].flatMap((side) => (st.declared[side] ?? []).map((at) => ({ side, at, plan: planAttack(ctx, side, at) })));
      run(ctx, plans.flatMap((x) => (x.plan ? [{ ...x, plan: x.plan }] : [])), { kind: 'simultaneous' });
      return;
    }
    case 'ambusher': {
      const amb = st.ambusher!;
      run(ctx, (st.declared[amb] ?? []).map((at) => ({ side: amb, at })), { kind: 'ambusher' });
      return;
    }
    case 'other': {
      const other = otherSide(ctx.state, st.ambusher!);
      run(ctx, (st.declared[other] ?? []).map((at) => ({ side: other, at })), { kind: 'other' });
      return;
    }
  }
  ctx.proc<CcFn>(CCP.endLocation)(ctx);
}

/** A step's attacks are resolved: on to the next declaration, or the end of the Location's CC. */
export function ccAfterAttacks(ctx: Ctx, then: CcThen) {
  const st = ccState(ctx)!;
  switch (then.kind) {
    case 'sequential': {
      const { side, passed, attacked } = then;
      const other = otherSide(ctx.state, side);
      ctx.emit('sk1.cc.state', { state: { ...ccState(ctx)!, passed, attacked, declared: {} } });
      const canGo = (x: SideId) => !passed.includes(x) && mayDeclare(ctx, st.hex!, x);
      const next = canGo(other) ? other : canGo(side) ? side : null;
      if (next) {
        ctx.emit('sk1.cc.state', { state: { ...ccState(ctx)!, turn: next } });
        askDeclare(ctx, next);
        return;
      }
      break;
    }
    case 'ambusher': {
      const amb = st.ambusher!;
      ctx.emit('sk1.cc.state', { state: { ...ccState(ctx)!, step: 'other' } });
      const other = otherSide(ctx.state, amb);
      if ((personnelAt(ctx, st.hex!, other).some((p) => !isBroken(p)) || ctx.query('cc.otherDeclaration', { hex: st.hex!, side: other }, false)) && personnelAt(ctx, st.hex!, amb).length > 0) {
        askDeclare(ctx, other);
        return;
      }
      break;
    }
    case 'other':
    case 'simultaneous':
      break;
  }
  ctx.proc<CcFn>(CCP.endLocation)(ctx);
}

/** The end of a Location's CC (SK1 3.8): its counters settled, then the next Location (or the MPh's CC is over). */
function endLocationBase(ctx: Ctx) {
  const st = ccState(ctx)!;
  finishHex(ctx);
  if (st.mph) {
    ctx.emit('sk1.cc.state', { state: null });
    ctx.proc<CcMphDoneFn>(CC_MPH_DONE)(ctx, st.hex!);
    return;
  }
  nextHex(ctx);
}

/** Procedure run when a CC in the MPh is over (full ASL, ASLRB A4.152): (ctx, Location). */
export const CC_MPH_DONE = 'sk1.cc.mphDone';
export type CcMphDoneFn = (ctx: Ctx, hex: HexId) => void;

/**
 * Full ASL: CC in the MPh in one Location (ASLRB A4.152, A11.1 EXC), simultaneous, with no Ambush (A11.4: the units did
 * not advance into CC). `barred`: units that may not attack in it (a SMC already attacked in CC this MPh, A4.152; units
 * other than the ones newly arrived). The declarations follow the CCPh's; `CC_MPH_DONE` is run at the end.
 */
export function beginMphCc(ctx: Ctx, hex: LocId, barred: PieceId[]) {
  ctx.emit('sk1.cc.state', { state: { pending: [], hex, declared: {}, ambusher: null, step: 'simultaneous-attacker', passed: [], attacked: [...barred].sort(), mph: true } });
  askDeclare(ctx, ctx.state.attacker);
}

/** Work out one declared CC attack from the state as it stands: the units still there, strengths, odds and DRM. */
export function planAttack(env: QueryEnv, side: SideId, at: CcAttack): CcAttackPlan | null {
  const hex = ccState(env)!.hex!;
  // Still in the Location: on the map, or (full ASL, ASLRB A11.611) aboard a vehicle there; no Starter Kit unit is aboard.
  const there = (id: PieceId) => env.state.pieces[id]?.loc.kind === 'hex' || env.state.pieces[id]?.loc.kind === 'aboard';
  const attackers = at.attackers.filter(there);
  if (attackers.length === 0) return null;
  const targets = at.targets.filter(there);
  if (targets.length === 0) return null;
  const notes = ccFpNotes(env, attackers, targets);
  const fp: CcFpBreakdown = {
    attack: attackers.map((id) => [id, fpForCc(env, id, 'attack', undefined, targets)] as [PieceId, number]),
    defense: targets.map((id) => [id, fpForCc(env, id, 'defense', attackers)] as [PieceId, number]),
    ...(notes.length ? { notes: Object.fromEntries(notes.map((n) => [n.unit, n.note])) } : {}),
  };
  const attackFp = fp.attack.reduce((x, [, n]) => x + n, 0);
  const defenseFp = fp.defense.reduce((x, [, n]) => x + n, 0);
  const odds = ccOdds(env, attackFp, defenseFp);
  if (!odds) return null;
  const targetDrm = targetDrms(env, hex, side, attackers, targets, at.capture);
  const drm = env.explain('cc.drm', { hex, attackers, targets, side, ...(at.heroic?.length ? { heroic: at.heroic } : {}) }, 0);
  const drmLabels = drmNotes(drm).flatMap((n) => (n.label ? [n.label] : []));
  return { attackers, targets, attackFp, defenseFp, odds, drm: drm.value, fp, ...(targetDrm ? { targetDrm } : {}), ...(drmLabels.length ? { drmLabels } : {}), ...(at.capture ? { capture: at.capture } : {}) };
}

/** One declared CC attack, planned and rolled, waiting for its result to be applied. */
interface CcAttackRoll {
  side: SideId;
  at: CcAttack;
  plan: CcAttackPlan;
  roll: ReturnType<Ctx['roll']>;
}

/** One CC attack on the odds table (SK1 3.8), resolved on its own (ambush, or one at a time with a vehicle). */
export function resolveAttackBase(ctx: Ctx, side: SideId, at: CcAttack, given?: CcAttackPlan | null): CcRollOut | void {
  const plan = given === undefined ? planAttack(ctx, side, at) : given;
  if (plan) return resolveAttackBatch(ctx, [{ side, at, plan }])[0];
}

/**
 * The MMC among `units` (MMC only) a Field Promotion in CC is based on: the `cc.promotionBase` query, whose default is
 * the best Morale (SK1 5.3: "use the best one to base the dr on"; the first of equals).
 */
export function promotionBase(env: QueryEnv, units: PieceId[]): PieceId | null {
  const byMorale = [...units].sort((a, b) => mmc(env, pieceOf(env, b))!.morale - mmc(env, pieceOf(env, a))!.morale)[0] ?? null;
  return units.length ? env.query('cc.promotionBase', { units }, byMorale) : null;
}

/**
 * Resolve CC attacks that are simultaneous with each other (SK1 3.8): every DR is rolled, and every Field Promotion
 * made, before any result is applied. A leader created on an original 2 (SK1 5.3) then joins both attacks "just as if
 * he had been there all along" (ASLRB A18.12): his FP and leadership in his unit's attack, and his FP in the defence
 * of the enemy attack on the MMC he defends with, under which he may die at once. An MMC eliminated by the other
 * side's simultaneous attack still gets its Leader Creation dr this way.
 */
export function resolveAttackBatch(ctx: Ctx, items: { side: SideId; at: CcAttack; plan: CcAttackPlan }[]): CcRollOut[] {
  const hex = ccState(ctx)!.hex!;
  const rolled: CcAttackRoll[] = items.map((it) => ({ ...it, roll: ctx.roll(`CC ${it.side} in ${hex}`) }));
  for (const r of rolled) ccFieldPromotion(ctx, r, rolled);
  // Each kill number is read off its chart before any result is applied, as the attacks are simultaneous: one that
  // eliminates the enemy does not change the chart the enemy's own attack uses (SK4 8.1.8.4 Hand-to-Hand).
  const kills = rolled.map((r) => killFor(ctx, hex, r.side, r.plan));
  return rolled.map((r, i) => ({ dice: r.roll.dice, kill: applyAttack(ctx, r, kills[i]) }));
}

/**
 * Field Promotion on an Original 2 CC DR (SK1 5.3, ASLRB A18.12): the dr is based on the best MMC of the attack (SK1 5.3),
 * -1 drm per odds column below 1:1 (SK4 CC example). A leader created joins `r`'s attack, and the defence of the MMC he
 * is stacked with against every attack in `others` that targets that MMC (their plans re-figured).
 */
export function ccFieldPromotion(ctx: Ctx, r: { side: SideId; at: CcAttack; plan: CcAttackPlan; roll: { total: number } }, others: { side: SideId; at: CcAttack; plan: CcAttackPlan }[]): PieceId | null {
  if (r.roll.total !== 2) return null;
  const tables = statics(ctx).tables;
  const mmcs = r.plan.attackers.map((id) => pieceOf(ctx, id)).filter((p) => mmc(ctx, p));
  const bestId = promotionBase(ctx, mmcs.map((p) => p.id));
  const best = bestId ? pieceOf(ctx, bestId) : undefined;
  if (!best) return null;
  const cols = tables.ccOddsColumns;
  const below = Math.max(0, cols.indexOf('1:1') - cols.indexOf(r.plan.odds));
  const leader = ctx.proc<FieldPromotionFn>(RP.fieldPromotion)(ctx, best.id, mmc(ctx, best)!.morale, { ccColumnsBelowEven: below });
  if (!leader) return null;
  // He defends with one of the MMC that made the attack (ASLRB A18.2: Random Selection when there are several).
  const [withMmc] = mmcs.length > 1 ? ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, mmcs.map((p) => p.id), 1, 'MMC the new leader defends with') : [best.id];
  setTags(ctx, leader, { [T.stackedOn]: withMmc! });
  r.at = { ...r.at, attackers: [...r.at.attackers, leader] };
  r.plan = planAttack(ctx, r.side, r.at) ?? r.plan;
  const created = ctx.query('cc.createdLeaderDrm', { leader, mmc: best.id }, 0);
  if (created) r.plan = { ...r.plan, drm: r.plan.drm + created };
  for (const o of others) {
    if (o === r || !o.plan.targets.includes(withMmc!)) continue;
    o.at = { ...o.at, targets: [...o.at.targets, leader] };
    o.plan = planAttack(ctx, o.side, o.at) ?? o.plan;
  }
  return leader;
}

/** Apply one rolled CC attack: elimination below the kill number, Casualty Reduction on it (SK1 3.8). Returns the kill number. */
export function applyCcAttack(ctx: Ctx, r: { side: SideId; plan: CcAttackPlan; roll: { total: number } }): number | undefined {
  return applyAttack(ctx, r);
}

/** One attack's kill number, and the chart it comes from where not the Close Combat Chart ("Hand-to-Hand", SK4 8.1.8.4), for the log. */
function killFor(env: QueryEnv, hex: HexId, side: SideId, { attackers, targets, odds }: CcAttackPlan): { kill: number; killLabels: string[] } {
  const res = env.explain('cc.kill', { hex, side, attackers, targets, odds }, statics(env).tables.ccKill(odds));
  return { kill: res.value, killLabels: drmNotes(res).flatMap((n) => (n.label ? [n.label] : [])) };
}

function applyAttack(ctx: Ctx, { side, plan, roll }: { side: SideId; plan: CcAttackPlan; roll: { total: number } }, given?: { kill: number; killLabels: string[] }): number | undefined {
  const hex = ccState(ctx)!.hex!;
  const { attackers, odds, drm } = plan;
  // Still there: on the map, or (full ASL, ASLRB A11.611) a Rider aboard a vehicle there.
  const targets = plan.targets.filter((t) => ctx.state.pieces[t]?.loc.kind === 'hex' || ctx.state.pieces[t]?.loc.kind === 'aboard');
  if (targets.length === 0) return undefined;
  const { kill, killLabels } = given ?? killFor(ctx, hex, side, { ...plan, targets });
  const extra = { ...(plan.fp ? { fp: plan.fp } : {}), ...(plan.drmLabels ? { drmLabels: plan.drmLabels } : {}), ...(killLabels.length ? { killLabels } : {}) };
  const final = roll.total + drm;
  if (plan.targetDrm) {
    applyPerTarget(ctx, plan, roll.total, kill, targets, side, extra);
    return kill;
  }
  const result = ctx.proc<CcApplyOutcomeFn>(CCP.applyOutcome)(ctx, { side, plan, kill, killed: final < kill ? targets : [], reduced: final === kill ? targets : [], perTarget: false });
  ctx.emit('sk1.cc.attack', { hex, side, attack: { attackers, targets }, odds, drm, dr: roll.total, kill, result, ...extra });
  return kill;
}

/** The outcome of one CC attack applied (SK1 3.8), the `CCP.applyOutcome` default; returns the result for the log. */
function applyOutcomeBase(ctx: Ctx, { killed, reduced, perTarget, plan }: CcOutcome): string {
  for (const t of killed) eliminate(ctx, t, 'Close Combat');
  if (reduced.length) {
    // One of the attacked units (SK1 3.8); in full ASL "one (or more)", ties included (ASLRB A11.11, A.9).
    for (const victim of ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, reduced, 1, 'CC casualty', { ties: true })) ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, victim, 'Close Combat');
  }
  if (!perTarget) return killed.length ? 'eliminated' : reduced.length ? 'casualty reduction' : 'no effect';
  const n = plan.targets.length;
  return killed.length === n ? 'eliminated' : [...(killed.length ? [`${killed.length} of ${n} eliminated`] : []), ...(reduced.length ? ['casualty reduction'] : [])].join('; ') || 'no effect';
}

/**
 * A CC attack whose targets do not all share its DRM (A4.8 EX: two TI units and a non-TI unit attacked together, the -1
 * "applies only to the TI units"): each target's Final DR is the DR + the attack's DRM + its own. Those below the kill
 * number are eliminated; Casualty Reduction (A11.11) falls by Random Selection on one of those whose Final DR equals it.
 */
function applyPerTarget(ctx: Ctx, plan: CcAttackPlan, dr: number, kill: number, targets: PieceId[], side: SideId, extra: object) {
  const hex = ccState(ctx)!.hex!;
  const finalOf = (t: PieceId) => dr + plan.drm + (plan.targetDrm?.[t] ?? 0);
  const killed = targets.filter((t) => finalOf(t) < kill);
  const reduced = targets.filter((t) => finalOf(t) === kill);
  const result = ctx.proc<CcApplyOutcomeFn>(CCP.applyOutcome)(ctx, { side, plan: { ...plan, targets }, kill, killed, reduced, perTarget: true });
  const { attackers, odds, drm } = plan;
  ctx.emit('sk1.cc.attack', { hex, side, attack: { attackers, targets }, odds, drm, dr, kill, result, targetDrm: plan.targetDrm, ...extra });
}

/** CC strength: SMC = 1; MMC = FP (halved if pinned, via query). */
export function fpForCc(ctx: QueryEnv, id: PieceId, kind: 'attack' | 'defense', attackers?: PieceId[], targets?: PieceId[]): number {
  const p = ctx.state.pieces[id]!;
  const d = defOf(ctx, p);
  const base = d.kind === 'leader' ? 1 : d.kind === 'sw' || d.kind === 'gun' || d.kind === 'vehicle' || d.kind === 'horse' || d.kind === 'unknown' ? 0 : d.fp;
  return kind === 'attack' ? ctx.query('cc.attackFp', { unit: id, ...(targets ? { targets } : {}) }, base) : ctx.query('cc.defenseFp', { unit: id, ...(attackers ? { attackers } : {}) }, base);
}

function finishHex(ctx: Ctx) {
  const st = ccState(ctx)!;
  settleCcMarker(ctx, st.hex!);
  ctx.emit('sk1.cc.state', { state: { ...ccState(ctx)!, hex: undefined, declared: {}, ambusher: null, step: undefined } });
}

/** After CC in a hex: the CC counter comes off; Melee goes on (or stays) if both sides are still there. */
function settleCcMarker(ctx: Ctx, hex: HexId) {
  if (ctx.query('cc.meleeHolds', { hex }, false)) ctx.emit('hex.marker', { hex, key: 'melee', value: true });
  else if (ctx.state.hexMarkers[hex]?.['melee']) ctx.emit('hex.marker', { hex, key: 'melee', value: null });
  if (ctx.state.hexMarkers[hex]?.['cc']) ctx.emit('hex.marker', { hex, key: 'cc', value: null });
}

/** The units that defend together with `unit` in CC (SK1 3.8): a SMC with the MMC he is stacked on. */
export const ccDefensiveGroup = defensiveGroup;
/** Why a whole CC declaration is not allowed now, or null. */
export const ccDeclarationIllegal = declarationIllegal;

export interface CcAttackPreview {
  attackFp: number;
  defenseFp: number;
  /** The CCT odds column ("3:2"), or null when the odds fall below the lowest column. */
  odds: string | null;
  /** The kill number of that column (0 when there is no column). */
  kill: number;
  drm: number;
  /** The DRM contributions that apply (leadership, CX, ambush, …). */
  drmNotes: DrmNote[];
  /** Why this attack, on its own, could not be declared now, or null. */
  illegal: string | null;
  /** Units whose CC strength is not their printed FP, and why (`cc.fpNote`). */
  fpNotes: { unit: PieceId; note: string }[];
  /** An attack on a vehicle: the CCV a final DR must be under to eliminate it (equal Immobilizes), in place of odds. */
  ccv?: { value: number; notes: string[] };
  /** What set `kill` other than the Close Combat Chart ("Hand-to-Hand", SK4 8.1.8.4). */
  killNotes: string[];
}

/** What one prospective CC attack would be: strengths, odds column, DRM and legality. Pure; for the interface. */
export function ccAttackPreview(env: QueryEnv, hex: HexId, side: SideId, attack: CcAttack): CcAttackPreview {
  const ids = (xs: PieceId[]) => xs.filter((id) => env.state.pieces[id]);
  const attackers = ids(attack.attackers);
  const targets = ids(attack.targets);
  const vsVehicle = attackers.length && targets.length ? env.query('cc.vsVehicle', { attackers, targets }, null) : null;
  const a = vsVehicle ? vsVehicle.ccv : attackFp(env, attackers, targets);
  const d = vsVehicle ? 0 : defenseFp(env, targets, attackers);
  const odds = attackers.length && targets.length && !vsVehicle ? ccOdds(env, a, d) : null;
  const res = attackers.length && targets.length ? env.explain('cc.drm', { hex, attackers, targets, side, ...(attack.heroic?.length ? { heroic: attack.heroic } : {}) }, 0) : null;
  const killRes = !vsVehicle && odds ? env.explain('cc.kill', { hex, side, attackers, targets, odds }, statics(env).tables.ccKill(odds)) : null;
  return {
    attackFp: a,
    defenseFp: d,
    odds,
    ...(vsVehicle ? { ccv: { value: vsVehicle.ccv, notes: vsVehicle.notes } } : {}),
    kill: vsVehicle ? vsVehicle.ccv - 1 : (killRes?.value ?? 0),
    killNotes: killRes ? drmNotes(killRes).flatMap((n) => (n.label ? [n.label] : [])) : [],
    drm: res?.value ?? 0,
    drmNotes: res ? [...drmNotes(res), ...targetDrmNotes(env, hex, side, attackers, targets)] : [],
    illegal: declarationIllegal(env, side, hex, [attack]),
    fpNotes: ccFpNotes(env, attackers, targets),
  };
}

/** Why each attacker's and target's CC strength is not its printed FP (`cc.fpNote`): the attackers' as they attack. */
function ccFpNotes(env: QueryEnv, attackers: PieceId[], targets: PieceId[]): { unit: PieceId; note: string }[] {
  return [...attackers.map((unit) => ({ unit, attacking: true })), ...targets.map((unit) => ({ unit, attacking: false }))].flatMap(({ unit, attacking }) => {
    const note = env.query('cc.fpNote', { unit, attacking }, null);
    return note ? [{ unit, note }] : [];
  });
}

/** A note for each target DRM of a prospective attack (`cc.targetDrm`): what it is and whom it applies to. */
function targetDrmNotes(env: QueryEnv, hex: HexId, side: SideId, attackers: PieceId[], targets: PieceId[]): DrmNote[] {
  const per = targetDrms(env, hex, side, attackers, targets);
  if (!per) return [];
  const byValue = new Map<number, PieceId[]>();
  for (const [t, v] of Object.entries(per)) byValue.set(v, [...(byValue.get(v) ?? []), t]);
  return [...byValue].flatMap(([, ids]) => {
    const notes = drmNotes(env.explain('cc.targetDrm', { hex, attackers, targets, side, target: ids[0]! }, 0));
    return notes.map((n) => (ids.length < targets.length ? { ...n, label: `${n.label ?? n.id} (${ids.length} of the ${targets.length} targets)` } : n));
  });
}

export const _cc = { declarationIllegal, defensiveGroup, ccOdds };
