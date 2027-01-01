import type { QueryEnv, RuleModule } from '@asl/engine';
import { defOf } from '../common/pieces';
import { hexOfLoc } from '../common/location';
import type { GunDef } from '../common/statics';
import { knownEnemyAt } from '../sk1/known';
import { terrainOf } from '../sk1/terrain';
import { doubledColumn, scenarioDate } from '../sk2/ammo';
import { sideFiredNonSmoke, type ShotCtx, type ToHitNumber } from '../sk2/ordnance';
import { ordnanceOf } from '../sk2/status';
import { heatWallCover } from './roadblocks';

/*
 * Special Ammunition, as full ASL reads it beyond the Starter Kit (ASLRB C8, C4.3; German Ordnance Notes A and B).
 *
 * - **HEAT availability** (C8.3): "HEAT is available to the Germans starting in May 1942, and to the U.S., Britain, and Russia
 *   starting in 1943" — ordnance HEAT of those Guns and vehicles is denied before then, whatever the counter prints (the
 *   counters print H# without the date). SCW (BAZ, PSK, PIAT, PF) fire HEAT "without use of a Depletion Number" and have
 *   their own dates (C13).
 * - **German APCR/APDS after its last listed year** (C8.11, C8.91, the C8 Ammunition Supply Chart): availability "varies
 *   with the time frame of the scenario ... and is listed on the back of each applicable counter"; a dated series lists one
 *   number per year of availability ("the next number is for the next year of availability, and so on"). The chart gives the
 *   Germans no APCR in 1945, and their counters end with 1944 ("A4⁴" on the StuG IIIG(L), "A5³/4⁴" on the PSW 234/2); the
 *   Q&A has the PzKpfw IVF2, whose series ends with 1943, "Should not have an APCR Depletion # for 1944". So a German Gun or
 *   AFV has none in a year after the last its series lists. Elsewhere the last number carries on (the Index: a superscript
 *   "4" means it "has that ammo starting in 1944"; C8.91 EX: the T-34/85's "A5⁴/6⁵").
 * - **HEAT targets** (C8.31): "HEAT may only be fired at a vehicle or Gun, or at Infantry/Cavalry receiving a
 *   wall/building/rubble/pillbox TEM". A building and a Gun are the Starter Kit's own (SK4 6.2), a pillbox is
 *   `asl/pillboxes.ts`'s; here a wall or a known roadblock the target's units would receive against this firer
 *   (`heatWallCover`; a hedge is not a wall), and rubble.
 * - **H#[9]** (C8.31 table and notes 3–4; German Ordnance Note B, the Stielgranate 41): the HEAT of the German 37mm AT and AA
 *   Guns has an HE Equivalency of 12 FP and leaves no Residual FP; "†H#[9] has a Basic To Hit number of 11. Each hex of range
 *   decreases this number by one. Its maximum range is 9 hexes. All Firer/Target-based To Hit DRM apply normally ... The gun's
 *   ROF is lowered by one if it successfully fires the Stielgr 41". The counters of the set print the H# without the "[9]":
 *   the Gun is known by its nationality, size and type, as note 3 names it.
 * - **28LL and 40LL** (C4.3, C7.32; German Ordnance Note A): "not subject to APCR Depletion Numbers (8.11)"; their round
 *   (APCNR) has the HE Equivalency of APCR, 1 FP (Q&A [K33-ML] to C8.31 & German Ordnance Note 7). The C4.3 Basic TH#
 *   modification even firing HE is `asl/toHitTable.ts`'s; the APCR To Kill Table (C7.32) waits for the To Kill tables. No
 *   such counter is in the set yet.
 * - **WP timing** (C8.6): "WP may be fired by ordnance during (but prior to any friendly unit firing anything other than
 *   SMOKE) any friendly fire phase—not just the PFPh/DFPh—although placement in other than the PFPh results in Dispersed
 *   WP": the AFPh too, and Defensive First Fire "provided no other non-WP DFF has occurred" (Q&A [K33-ARE] to A8.1 & C8.6;
 *   [K33] to C8.6). Bounding First and Motion Fire cannot use the Area Target Type at all (C3.3; Q&A [VFTT #8] to C8.6).
 * - **BAZ 45 WP** (C13.46): "The BAZ 45 has the option of firing WP. Normal Ammunition Depletion Number rules (8.9) apply."
 *   The counter's "WP6" is read as a Gun's Special Ammo (`ammo.latwSpecial`). The shot is an Area Target Type shot on the
 *   BAZ's own To Hit Table (C13.42), so the target's TEM never modifies the To Hit DR, only the WP NMC (Q&A [An93b; An96] to
 *   C13.42); Cases J, O and P apply (Q&A [K33] to C3.331 & C13.46); the WP counter goes at ground level even when an upper
 *   level is hit (Q&A to C8.52 & C13.46: the Area Target Type's own placement).
 * - **SMOKE at friendly units** (A7.4): ordnance SMOKE may be fired at a Location holding only friendly units, WP may not
 *   (Q&A [K33] to A7.4, C3.33, C8.5 & C8.6).
 */

/** C8.3: the month HEAT becomes available to a nationality's ordnance, if the rule names it. */
const HEAT_FROM: Record<string, { year: number; month: number }> = {
  ge: { year: 1942, month: 5 },
  am: { year: 1943, month: 1 },
  br: { year: 1943, month: 1 },
  ru: { year: 1943, month: 1 },
};

/** Why a Gun or vehicle MA of this nationality has no HEAT at the scenario date (C8.3), or null. */
export function heatDateDenied(env: QueryEnv, nationality: string): string | null {
  const from = HEAT_FROM[nationality];
  if (!from) return null;
  const { year, month } = scenarioDate(env);
  if (year === undefined) return null;
  if (year > from.year || (year === from.year && month >= from.month)) return null;
  return from.month === 1 ? `No HEAT before ${from.year} (ASLRB C8.3)` : `No HEAT before May ${from.year} (ASLRB C8.3)`;
}

/**
 * Why a German Gun's APCR/APDS series ("A5²/4³/3⁴") is over at the scenario date: its year is past the last year the series
 * lists (C8.11, C8.91, the C8 Ammunition Supply Chart), or null. An undated entry, another nationality's, or a scenario without
 * a dated year is never past it.
 */
export function apcrSeriesOver(env: QueryEnv, def: GunDef, kind: 'APCR' | 'APDS'): string | null {
  if (def.nationality !== 'ge') return null;
  const steps = def.specialAmmo?.find((x) => x.kind === kind)?.steps ?? [];
  if (!steps.length || steps.some((x) => !x.from)) return null;
  const last = Math.max(...steps.map((x) => x.from!.year));
  const { year } = scenarioDate(env);
  if (year === undefined || year <= last) return null;
  return `No ${kind} in ${year}: the counter lists it through ${last} only (ASLRB C8.11, C8.91)`;
}

/** The German 37mm AT and AA Guns, whose HEAT is the H#[9] Stielgranate 41 (C8.31 note 3; German Ordnance Note B). */
export const isStielgranateGun = (def: GunDef): boolean => def.nationality === 'ge' && def.caliber === 37 && !def.latw && !def.vehicle && (def.type === 'AT' || def.type === 'AA');
const stiel = (sc: ShotCtx) => sc.ammo === 'HEAT' && isStielgranateGun(sc.def);
/** The H#[9]'s maximum range (German Ordnance Note B). */
export const STIELGRANATE_RANGE = 9;

/** The German 28LL and 40LL, whose APCNR round is not subject to APCR Depletion Numbers (C4.3; German Ordnance Note A). */
export const isApcnrGun = (def: GunDef): boolean => def.nationality === 'ge' && def.barrel === 'LL' && (def.caliber === 28 || def.caliber === 40);

export const aslSpecialAmmoModule: RuleModule = {
  id: 'asl.specialAmmo',
  ref: 'ASLRB C8.3, C8.11, C8.31, C8.91, C4.3',
  summary: 'HEAT dates, no German APCR/APDS past the last year its counter lists, HEAT at Infantry behind a wall or in rubble, the German 37mm H#[9] and the 28LL/40LL round without Depletion.',
  install(r) {
    r.contribute({ id: 'asl.specialAmmo.latw', query: 'ammo.latwSpecial', ref: 'ASLRB C13.46', apply: () => true });
    r.contribute({
      id: 'asl.specialAmmo.heatDate',
      query: 'ammo.denied',
      ref: 'ASLRB C8.3',
      apply(v, { gun, kind }, env) {
        if (v || kind !== 'HEAT') return v;
        const p = env.state.pieces[gun];
        const d = p ? ordnanceOf(env, p) : null;
        if (!p || !d || d.latw) return v;
        return heatDateDenied(env, defOf(env, p).nationality);
      },
    });
    r.contribute({
      id: 'asl.specialAmmo.apcrYears',
      query: 'ammo.denied',
      ref: 'ASLRB C8.11, C8.91',
      apply(v, { gun, kind }, env) {
        if (v || (kind !== 'APCR' && kind !== 'APDS')) return v;
        const p = env.state.pieces[gun];
        const d = p ? ordnanceOf(env, p) : null;
        return d && !d.latw ? apcrSeriesOver(env, d, kind) : null;
      },
    });
    r.contribute({
      id: 'asl.specialAmmo.heatCover',
      query: 'ordnance.heatTarget',
      ref: 'ASLRB C8.31',
      apply(v, { target, side, weapon }, env) {
        if (v) return v;
        if (terrainOf(env, hexOfLoc(target)).id.startsWith('rubble')) return true;
        const g = weapon !== undefined ? env.state.pieces[weapon] : undefined;
        if (!g) return false;
        const firer = g.loc.kind === 'held' ? g.loc.by : g.id;
        const units = knownEnemyAt(env, target, side).map((p) => p.id);
        return units.length > 0 && heatWallCover(env, firer, target, units);
      },
    });
    // A Panzerfaust is HEAT too (C8.31): rubble serves it as it serves a Gun's HEAT.
    r.contribute({
      id: 'asl.specialAmmo.pfRubble',
      query: 'pf.infantryCover',
      ref: 'ASLRB C8.31',
      apply: (v, { target }, env) => v || terrainOf(env, hexOfLoc(target)).id.startsWith('rubble'),
    });
    r.contribute({
      id: 'asl.specialAmmo.wpTiming',
      query: 'ammo.wpTiming',
      ref: 'ASLRB C8.6',
      apply(v, { gun, mode }, env) {
        if (mode === 'prep' || mode === 'final') return v;
        const g = env.state.pieces[gun];
        return g && sideFiredNonSmoke(env, g) ? 'WP is fired before any other fire than SMOKE this phase (ASLRB C8.6)' : null;
      },
    });
    r.contribute({ id: 'asl.specialAmmo.smokeAtFriends', query: 'ordnance.friendlyTargetOk', ref: 'ASLRB A7.4, C8.5', apply: (v, shot) => v || (shot.ammo === 'SMOKE' && shot.targetType === 'ATT') });
    r.contribute({
      id: 'asl.specialAmmo.unlimitedApcr',
      query: 'ammo.unlimited',
      ref: 'ASLRB C4.3, C8.11',
      apply(v, { gun, kind }, env) {
        if (v || kind !== 'APCR') return v;
        const p = env.state.pieces[gun];
        const d = p ? ordnanceOf(env, p) : null;
        return !!d && isApcnrGun(d);
      },
    });
    r.contribute({
      id: 'asl.specialAmmo.heEquivalency',
      query: 'ordnance.ammoColumn',
      ref: 'ASLRB C8.31',
      apply(v, { def, kind, ch }, env) {
        if (kind === 'HEAT' && isStielgranateGun(def)) return ch ? doubledColumn(env, 12) : 12;
        if ((kind === 'AP' || kind === 'APCR') && isApcnrGun(def)) return ch ? doubledColumn(env, 1) : 1;
        return v;
      },
    });
    r.contribute({ id: 'asl.specialAmmo.stielNoResidual', query: 'ordnance.leavesResidual', ref: 'ASLRB C8.31 note 4', apply: (v, sc) => v && !stiel(sc) });
    r.contribute({
      id: 'asl.specialAmmo.stielTh',
      query: 'ordnance.thNumber',
      ref: 'German Ordnance Note B',
      layer: 150,
      apply(v: ToHitNumber | null, sc) {
        if (!v || !stiel(sc) || sc.shot.targetType === 'ATT') return v;
        const th = 11 - sc.range;
        const ch = sc.shot.targetType === 'ITT' ? Math.ceil(th / 2) - 1 : 2;
        return { th, ch, red: v.red, basic: 11, mods: [{ id: 'stiel.range', label: `-${sc.range} H#[9], one per hex of range (German Ordnance Note B)`, value: -sc.range }] };
      },
    });
    r.contribute({
      id: 'asl.specialAmmo.stielRange',
      query: 'ordnance.ammoRangeIllegal',
      ref: 'German Ordnance Note B',
      apply: (v, sc) => v ?? (stiel(sc) && sc.range > STIELGRANATE_RANGE ? `The H#[9] HEAT reaches ${STIELGRANATE_RANGE} hexes at most (German Ordnance Note B)` : null),
    });
    r.contribute({
      id: 'asl.specialAmmo.stielRof',
      query: 'ordnance.rof',
      ref: 'German Ordnance Note B',
      layer: 150,
      label: '-1 ROF firing the H#[9] (German Ordnance Note B)',
      when: (sc) => stiel(sc),
      apply: (v) => Math.max(0, v - 1),
    });
  },
};
