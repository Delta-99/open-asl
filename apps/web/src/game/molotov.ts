import type { HexId, PieceId, QueryEnv, SideId } from '@asl/engine';
import { FT_CONCEALED_VEHICLE, MOL_TK, defOf, facingOf, inMelee, isBroken, isPinned, isPrisoner, isUnarmedDef, ftVehicleTargets, hexOfLoc, inMotion, isMovingTarget, isVehicleDef, locOf, molCapable, molCheckDrm, molThrowerChoices, molTk, statics, tcaOf, vcaOf, vehicle, type Facing, type FireDeclaration, type FireMode, type MolThrowerChoice } from '@asl/rules';

/*
 * The Molotov Cocktail on the wheel and the map (ASLRB A22.611, A22.612): one "Fire with a MOL" entry on the target hex's
 * wheel and one "MOL at <AFV>" per AFV the side may predesignate there (the 5/8" "?" among them). When one unit of the Fire
 * Group's Locations can throw, the entry throws with it; when several can, handles on their counters let the player choose,
 * each with its MOL Check need, and one that cannot throw is greyed with the engine's reason.
 */

/** One thrower as the player is offered it: the engine's choice, its refusal as the screen words it, and its MOL Check drm. */
export interface MolThrower extends MolThrowerChoice {
  hex: HexId;
  notes: string[];
  /** Whether the unit has FP of its own (a leader has none): a HS, crew or SMC throwing leaves it out (A7.353). */
  ownFp: boolean;
}

/** A MOL wheel entry: its label, the AFV it predesignates (if any), the throwers, and whether it fires, asks, or is greyed. */
export interface MolEntry {
  label: string;
  vsVehicle?: PieceId;
  throwers: MolThrower[];
  /** The throwers that may throw: one fires at once, several put handles on the map. */
  live: MolThrower[];
  disabled: boolean;
  hint: string;
}

const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/** "dr ≤ 2 (+1 vs non-AFV)": a thrower's MOL Check need (A22.611). */
export function molNeedText(t: Pick<MolThrower, 'need' | 'notes'>): string {
  return `MOL Check dr ≤ ${t.need}${t.notes.length ? ` (${t.notes.join(', ')})` : ''}`;
}

/** What throwing costs and gains, said once in each enabled hint (A22.611, A22.6111). */
const RISK = 'a coloured dr 1 sets a Flame in the target Location, a coloured 6 breaks the thrower, voids his FP and the MOL and sets a Flame in his own (ASLRB A22.6111)';

/** The handle's and the wheel's words for one thrower that may throw. */
export function throwerHint(t: MolThrower, name: string, vsAfv: boolean): string {
  const role = t.decl.units.includes(t.unit) ? 'his own FP fires with it' : t.ownFp ? 'the MOL alone, his own FP left out (ASLRB A7.353)' : 'the MOL alone (ASLRB A22.611)';
  return vsAfv
    ? `${name} throws: ${molNeedText(t)}; passed, the attack's DR is the MOL To Kill DR (ASLRB A22.612); ${role}; ${RISK}`
    : `${name} throws: ${molNeedText(t)}; passed, +4 FP after all modification (ASLRB A22.611); ${role}; ${RISK}`;
}

/**
 * The Target Facing a shot from `fromHex` meets on the AFV `v`, for a hull hit and for a turret hit (C3.9: the DR decides which;
 * the facing is the firer's hex against the VCA or TCA, C5.1), as the engine reads it (`aspectHit`); from its own hex the rear.
 */
export function facingsFrom(env: QueryEnv, v: PieceId, fromHex: HexId): { hull: Facing; turret: Facing; sameHex: boolean } {
  const p = env.state.pieces[v]!;
  const at = hexOfLoc(locOf(env.state, p) ?? '');
  if (at === fromHex) return { hull: 'rear', turret: 'rear', sameHex: true };
  const map = statics(env).map;
  const d = vehicle(env, p)!;
  const cube = (h: HexId) => map.hex(h)!.cube;
  return { hull: facingOf(cube(at), vcaOf(p), cube(fromHex), d.af.hull), turret: facingOf(cube(at), tcaOf(env, p), cube(fromHex), d.af.turret), sameHex: false };
}

/** "Final TK# 7 vs its front Target Facing", or the hull and turret numbers when they differ (C3.9: the DR decides which is hit). */
export function tkForFacings(tk: (facing: Facing) => number, f: { hull: Facing; turret: Facing; sameHex: boolean }, sameHexWhy: string): string {
  if (f.sameHex) return `Final TK# ${tk('rear')} (${sameHexWhy})`;
  const hull = tk(f.hull);
  const turret = tk(f.turret);
  if (hull === turret) return `Final TK# ${hull} vs its ${f.hull === f.turret ? f.hull : `${f.hull} (hull) or ${f.turret} (turret)`} Target Facing from this hex`;
  return `Final TK# ${hull} on a hull hit (its ${f.hull} Target Facing), ${turret} on a turret hit (its ${f.turret}); hull or turret from the DR (ASLRB C3.9)`;
}

/**
 * The Final TK# of a MOL thrown from `from` at the AFV `v` (C7.34, A22.612, C7.21, C7.22): against the Target Facing the
 * thrower's hex meets (the hull's or the turret's, by the DR, C3.9); from the AFV's own hex always the rear (A22.612).
 */
export function molTkShown(env: QueryEnv, v: PieceId, from: string, moving: boolean): { text: string; tk: number; sameHex: boolean; explain: string[] } {
  const f = facingsFrom(env, v, hexOfLoc(from));
  const at = (facing: Facing) => molTk(env, v, from, 'hull', facing, moving);
  const text = tkForFacings((facing) => at(facing).tk, f, 'from its own hex a rear hit, ASLRB A22.612');
  // The modifiers of the hull hit's number (the rear's +1 among them when that is the facing met).
  const explain = at(f.hull).explain.slice(1).map((x) => x.label);
  return { text, tk: at(f.hull).tk, sameHex: f.sameHex, explain };
}

/**
 * The MOL entries for the declared Fire Group `base` at its target (A22.611, A22.612): "Fire with a MOL", and "MOL at <AFV>" for
 * each AFV there the side sees and may predesignate and for the 5/8" "?" (Q&A [K33] to A22.34). `refusal` is the engine's verdict
 * on a declaration as the screen words it (the Defensive First Fire limits included); `name` a unit's short name. `env` is the
 * firing side's view. None when the side has no MOL (A22.61).
 */
export function molEntries(
  env: QueryEnv,
  base: FireDeclaration,
  mode: FireMode,
  side: SideId,
  refusal: (d: FireDeclaration) => string | null,
  name: (id: PieceId) => string,
  opts: { moving?: PieceId[]; selected?: PieceId[] } = {},
): MolEntry[] {
  if (!molCapable(env, side)) return [];
  const { mol: _m, vsVehicle: _v, ...plain } = base;
  const throwersFor = (decl: FireDeclaration): MolThrower[] =>
    molThrowerChoices(env, decl, mode, side, opts.moving, opts.selected).map((c) => {
      const p = env.state.pieces[c.unit]!;
      const why = refusal(c.decl);
      const d = defOf(env, p) as { fp?: number; hero?: { fp: number } };
      return { ...c, why, hex: hexOfLoc(locOf(env.state, p)!), notes: molCheckDrm(env, c.unit, !!decl.vsVehicle).notes, ownFp: (d.fp ?? d.hero?.fp ?? 0) > 0 };
    });
  const entry = (label: string, decl: FireDeclaration, afvHint: (t: MolThrower | undefined) => string): MolEntry => {
    const throwers = throwersFor(decl);
    const live = throwers.filter((t) => !t.why);
    const vsAfv = !!decl.vsVehicle;
    let hint: string;
    if (!throwers.length) hint = 'No unit of the Fire Group can throw a MOL: a MOL is an inherent SW of a Personnel unit (ASLRB A22.61)';
    else if (!live.length) {
      const reasons = [...new Set(throwers.map((t) => t.why!))];
      hint = reasons.length === 1 ? reasons[0]! : throwers.map((t) => `${name(t.unit)}: ${t.why}`).join(' · ');
    } else if (live.length === 1) hint = `${afvHint(live[0])}${throwerHint(live[0]!, name(live[0]!.unit), vsAfv)}`;
    else hint = `${afvHint(live[0])}Choose the thrower on the map: ${live.map((t) => `${name(t.unit)} dr ≤ ${t.need}`).join(', ')} (ASLRB A22.611); ${RISK}`;
    return { label, ...(decl.vsVehicle ? { vsVehicle: decl.vsVehicle } : {}), throwers, live, disabled: live.length === 0, hint };
  };
  const out: MolEntry[] = [entry('Fire with a MOL', plain, () => '')];
  // At a Location where the side sees only AFVs (no "?", no Personnel, no unarmored vehicle) the IFT form harms nothing a
  // MOL may hit there: against an AFV the MOL is thrown by predesignating it (A22.612). Judged on the side's view alone.
  const shown = Object.values(env.state.pieces).filter((p) => p.side !== side && p.loc.kind === 'hex' && locOf(env.state, p) === plain.target && p.tags['wreck'] !== true);
  const armored = (p: (typeof shown)[number]) => isVehicleDef(defOf(env, p)) && !vehicle(env, p)?.unarmored;
  const unit = (p: (typeof shown)[number]) => ['squad', 'hs', 'crew', 'leader', 'unknown'].includes(defOf(env, p).kind) || isVehicleDef(defOf(env, p));
  if (shown.some(armored) && !shown.some((p) => unit(p) && !armored(p))) {
    const only = out[0]!;
    out[0] = { ...only, live: [], disabled: true, hint: `Only AFVs are seen there: a MOL attacks an AFV by predesignating it, ${shown.filter(armored).map((p) => `"MOL at ${name(p.id)}"`).join(' or ')} (ASLRB A22.612); the IFT attack of "Fire with a MOL" is against non-armored units (A22.611)` };
  }
  // The AFVs it may predesignate there (A22.612): one it sees (not unarmored, A7.308), or the 5/8" "?" (Q&A [K33] to A22.34).
  for (const v of ftVehicleTargets(env, plain.target, side)) {
    const p = env.state.pieces[v];
    if (v === FT_CONCEALED_VEHICLE) {
      out.push(
        entry('MOL at the 5/8" "?" (an AFV, if one is there)', { ...plain, vsVehicle: v }, () =>
          `Predesignate the concealed AFV that may be beneath: the attack's DR is a MOL To Kill DR on TK ${MOL_TK} (+2 Open-Topped or +1 CE, -2 moving, +1 vs its rear Target Facing, +1 from higher; ASLRB A22.612, C7.21, C7.22); a vehicle there loses its "?"; a Dummy stack is removed. `,
        ),
      );
      continue;
    }
    if (!p || !isVehicleDef(defOf(env, p)) || vehicle(env, p)?.unarmored || p.tags['wreck'] === true) continue;
    const moving = !!opts.moving?.includes(v) || inMotion(p) || isMovingTarget(p);
    out.push(
      entry(`MOL at ${name(v)}`, { ...plain, vsVehicle: v }, (t) => {
        const from = t ? locOf(env.state, env.state.pieces[t.unit]!) : null;
        if (!from) return `MOL To Kill on TK ${MOL_TK} (ASLRB A22.612). `;
        const k = molTkShown(env, v, from, moving);
        return `${k.text}: TK ${MOL_TK}${k.explain.length ? `, ${k.explain.join(', ')}` : ''}; the attack's DR below it makes a burning wreck, equal eliminates (ASLRB A22.612, C7.5); otherwise its Vulnerable crew takes the Small Arms FP + 4 on the same DR, and the rest of the Location the Small Arms FP. `;
      }),
    );
  }
  return out;
}

/** A thrower's handle on the map: at its counter, its need on the tag, greyed with the engine's reason when it cannot throw. */
export interface MolHandle {
  id: string;
  unit: PieceId;
  hex: HexId;
  angle: number;
  /** From the hex centre, in hex heights: inside the thrower's own hex, never over a neighbour or the target. */
  dist: number;
  tag: string;
  disabled: boolean;
  hint: string;
  decl: FireDeclaration;
}

/** How far from its hex's centre a thrower's handle sits: within the hex whichever way the map is turned (its inradius is ≥ 0.43). */
export const MOL_HANDLE_DIST = 0.4;

/**
 * The handles of `entry`'s throwers, each inside its own hex below the counters' middle (as a Sniper's own-hex choice sits),
 * several in one hex fanned across its lower half so they do not cover each other.
 */
export function molHandles(entry: MolEntry, name: (id: PieceId) => string): MolHandle[] {
  const perHex = new Map<HexId, number>();
  const counts = new Map<HexId, number>();
  for (const t of entry.throwers) counts.set(t.hex, (counts.get(t.hex) ?? 0) + 1);
  return entry.throwers.map((t) => {
    const k = perHex.get(t.hex) ?? 0;
    perHex.set(t.hex, k + 1);
    const n = counts.get(t.hex)!;
    const angle = n > 1 ? 120 + (120 * k) / (n - 1) : 180;
    return {
      id: `mol-${t.unit}`,
      unit: t.unit,
      hex: t.hex,
      angle,
      dist: MOL_HANDLE_DIST,
      tag: t.why ? `${name(t.unit)} · NO MOL` : `${name(t.unit)} · dr ≤ ${t.need}`,
      disabled: !!t.why,
      hint: t.why ?? throwerHint(t, name(t.unit), !!entry.vsVehicle),
      decl: t.decl,
    };
  });
}

/** The MOL Check drm shown beside a "MOL" line of the stack card (A22.611): its need against a non-AFV and an AFV. */
export function molCardLine(env: QueryEnv, unit: PieceId): string | null {
  const p = env.state.pieces[unit];
  if (!p || p.loc.kind !== 'hex' || !molCapable(env, p.side)) return null;
  const d = defOf(env, p);
  if (!['squad', 'hs', 'crew', 'leader', 'hero'].includes(d.kind)) return null;
  // A unit that cannot make a MOL Check at all just now shows why, not a need it cannot use (A22.61, A22.611).
  const none = isPrisoner(p)
    ? 'a prisoner has none (ASLRB A20.5)'
    : isUnarmedDef(env, p)
      ? 'an Unarmed unit has none (ASLRB A20.551)'
      : isBroken(p) && p.tags['berserk'] !== true
        ? 'none while broken: only a Good Order unit uses one (ASLRB A22.61)'
        : inMelee(env, locOf(env.state, p))
          ? 'none in Close Combat (ASLRB A22.61)'
          : isPinned(p)
            ? 'none while pinned (ASLRB A7.8)'
            : null;
  if (none) return `MOL (inherent SW): ${none}`;
  const vsInf = 3 - molCheckDrm(env, unit, false).drm;
  const vsAfv = 3 - molCheckDrm(env, unit, true).drm;
  const used = p.tags['molUsed'] === true ? '; made its MOL Check this phase: no other SW (ASLRB A22.611)' : '';
  const dff = p.tags['molDff'] === true ? '; checked in Defensive First Fire: no MOL in Final Fire (ASLRB A22.611)' : '';
  const need = (n: number) => (n >= 1 ? `dr ≤ ${n}` : 'cannot pass');
  return `MOL (inherent SW): MOL Check ${need(vsInf)} vs a non-AFV, ${need(vsAfv)} vs an AFV (${sign(4)} FP in a PBF/TPBF attack, ASLRB A22.6, A22.611)${used}${dff}`;
}

/**
 * The To Kill line of a Flamethrower's or a MOL's attack on an AFV (C7.34, C7.344): its Basic TK#, every modifier, the Final
 * TK#, the DRM of a FT's To Kill DR (full ASL: Case K, each Hindrance, a moving target), and what the DR does: at or below the
 * Final TK# the AFV is destroyed (C7.5; a MOL's below it a burning wreck, equal eliminated, A22.612).
 */
export function flameTkDetail(p: Record<string, unknown>): string {
  const labels = (xs: unknown) => ((xs as { label?: string }[] | undefined) ?? []).map((x) => x.label).filter((x): x is string => !!x);
  const mol = p['ammo'] === 'MOL';
  const tk = p['finalTk'] as number;
  const mods = labels(p['explain']).slice(1);
  const drm = (p['drm'] as number | undefined) ?? 0;
  const drmx = labels(p['drmExplain']);
  return `${mol ? 'MOL' : 'Flamethrower'} TK ${p['tk']}${mods.length ? ` ${mods.join(', ')}` : ''} = Final TK ${tk}${drm ? ` · DRM ${drm > 0 ? '+' : ''}${drm}${drmx.length ? ` (${drmx.join(', ')})` : ''}` : ''} · destroys at or below ${tk}${mol ? ': below a burning wreck, equal eliminated (ASLRB A22.612, C7.5)' : ' (ASLRB C7.5)'}`;
}

/**
 * What the Kindle composer shows after a row's "with a MOL" tick (A22.613): the check's need, then the Kindling DR it needs with
 * the +2 and its chance; or why that unit cannot. `kindleNeed` is the row's DR without the MOL.
 */
export function kindleMolNote(why: string | null, checkNeed: number, kindleNeed: number, chance: (need: number) => string): string {
  return why ? `(${why})` : `· Check dr ≤ ${checkNeed}, then DR ≥ ${kindleNeed - 2} · ${chance(kindleNeed - 2)}`;
}
