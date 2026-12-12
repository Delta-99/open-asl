import type { Ctx, HexId, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, unitsAt } from '../common/pieces';
import { hexOfLoc, levelOfLoc, locOf, type LocId } from '../common/location';
import { MOVE_SMOKE_PLACE, type SmokePlaceFn } from '../sk1/movement';
import { P as MP, type CheckDrm, type CheckGroupFn, type FlushFn } from '../sk1/morale';
import { isFortified, fortifiedRevealed, revealFortified } from '../sk1/fortified';
import { mmc, pieceOf } from '../sk1/status';
import { scenarioDate } from '../sk2/ammo';
import { revealUnit } from '../sk2/hip';
import { OP, type WpEffectFn } from '../sk2/ordnance';
import { isHidden } from '../sk2/status';
import { isCe, vehicle } from '../sk3/status';
import { wpConcealment } from './concealment';
import { isEntrenched } from './entrenchments';
import { entrenchmentAt, revealFortification } from './fortifications';
import { FIRE_PROC, blazeAt, burnable, type TryFlameFn } from './fire';
import { ecState, inBuilding } from './wind';

/*
 * White Phosphorus grenades and the WP NMC (ASLRB A24.3, A24.31, A25.34, A25.46). Full ASL only: the Starter Kit has no WP
 * grenades, and its ordnance WP checks the units hit with the hex's TEM (SK4 6.2).
 *
 * - **Who** (A24.3, A25.34, A25.46): a U.S. squad, at its option instead of Smoke; a British squad from 1944 (a dateline
 *   without a year gives none: A25.46 grants WP from a date the scenario does not show). Free French (A25.53), elite
 *   Japanese (G1.17), Chinese (G18.21) and SSR grants have no units or rule in play here; `unit.wpExponent` is their seam.
 * - **The attempt** (A24.3): announced before the Placement dr (the throw's `wp`), every rule of a Smoke grenade otherwise
 *   (MF, once per MPh with either kind, A.16; the Original 6; Locations; wind and weather), the exponent one less. An
 *   exponent of 0 after the -1 is none: A24.1 grants placement only to a squad "having" an exponent.
 * - **The counter** (A24.11, A24.5, A24.4): a ½" WP counter, +1, four levels high (`smoke12`'s `w@level`).
 * - **The NMC** (A24.31, errata "by any means"): every unit in the WP Location, friendly ones too, when the WP is placed,
 *   before any Defensive First Fire (Q&A [K33] to A8. & A24.1), except a non-CE Closed-Topped AFV (its CE or Open-Topped
 *   crew checks with the CE DRM, D5.3) and, for ordnance WP fired as Defensive First Fire, the non-moving units (errata
 *   "[EXC: non-moving units in First Fire]"). Ordnance WP (C3.33 errata, C8.52): the WP counter's Location is the ground
 *   level of the hex hit (Q&A [K33] to A24.1, A24.31 & C8.6: units there out of the firer's LOS check too), and the units
 *   hit at an upper level check if the WP rises to it (four levels, A24.4); a unit out of the firer's LOS is hit only by a
 *   mortar (Q&A [An97; Mw] to A24.31 & C3.33), which attacks every level of a building (B23.32).
 * - **DRM** (A24.31): leadership (leaders check first and lend, A10.2), the CE DRM and the unit's own TEM, negative: the
 *   TEM a Direct Fire attack on its Location and position meets (an entrenchment's +2 in place of a positive hex TEM,
 *   B27.3; a Fortified Location's +1, B23.921, disclosed only when it changes the result). A grenade's Critical Hit is a
 *   colored 6 on the unit's own MC DR, an ordnance hit's its Critical Hit or an Air Burst (C3.71): the TEM is then
 *   positive. Hexside TEM (walls, hedges) waits for hexside data.
 * - **Its results**: DM for a unit already broken (A10.62 "attacked by CC/WP", `asl/desperationMorale.ts`); the "?" lost
 *   in the LOS of a Good Order enemy ground unit at any range (A12.14 Cases A and E), a Dummy stack removed there and
 *   checking as Morale Level 7 out of it (A12.11); a hidden unit revealed as by an attack's result (A12.3). A hero
 *   created by its Heat of Battle takes no second NMC (Q&A [Gen25.6; An90; An95w; An96]): the units are fixed first. WP
 *   never destroys a Gun (Q&A [K33] to A24.31 & C11.4): only its crew checks.
 * - **Not** on drift or on entry into a WP Location (A24.31 "when the WP is placed").
 * - **Fires** (A24.32): only in Dry or Very Dry EC. "The player who placed the WP must make a DR ≥ the Kindling Number of
 *   the terrain during his MPh (even if placed during that phase)": one DR for each Location his WP lies in, made by the
 *   rules (it "must" be made), at the end of his MPh before the ½" counters come off; the one moment in "his MPh" that
 *   serves a grenade thrown in it and the ordnance WP he fired before it alike. His WP is the ATTACKER's: grenades in his
 *   MPh, ordnance WP fired in his PFPh or MPh (C8.52: at the ground level of the hex). WP the DEFENDER places (Defensive
 *   First Fire, the DFPh) is Dispersed and is removed at the start of his own next PFPh (A24.4), before he has a MPh, so it
 *   never gets the DR; nor does WP the ATTACKER fires in his AFPh, gone at his next PFPh likewise. "Normal EC DRM do not
 *   apply, but there is a -1 DRM if Environmental Conditions are not Very Dry. A -2 DRM always applies to buildings"; a
 *   Fortified Location's -1 (B23.94) as for every Flame attempt, disclosed only if it decides. "WP may not be used to burn
 *   vehicles or wrecks": the DR is made only in Burnable Terrain (B25.1), and never makes a Wreck Blaze.
 */

/** The ATTACKER's WP Locations awaiting their Flame DR at the end of his MPh (A24.32), sorted. */
export const WP_FLAME_EXT = 'asl.wpFlame';
export const wpFlameLocs = (env: QueryEnv): LocId[] => (env.state.ext[WP_FLAME_EXT] as LocId[] | undefined) ?? [];
/** Whether WP may cause Fires: EC Dry or Very Dry (A24.32). */
export const wpFiresPossible = (env: QueryEnv): boolean => ['dry', 'veryDry'].includes(ecState(env)?.ec ?? '');

/** The WP Flame DR's own DRM in a Location (A24.32): -1 unless EC are Very Dry, -2 in a building; never the EC DRM. */
export function wpFlameDrm(env: QueryEnv, loc: LocId): { drm: number; explain: string[] } {
  const parts: [number, string][] = [];
  if (ecState(env)?.ec !== 'veryDry') parts.push([-1, '-1 EC not Very Dry']);
  if (inBuilding(env, loc)) parts.push([-2, '-2 building']);
  return { drm: parts.reduce((n, [d]) => n + d, 0), explain: parts.map(([, l]) => l) };
}

/** Notes a Location of the ATTACKER's WP for its Flame DR, where one could start a Flame (A24.32, B25.1). */
function noteWpFlame(ctx: Ctx, loc: LocId) {
  const cur = wpFlameLocs(ctx);
  if (!wpFiresPossible(ctx) || !burnable(ctx, loc) || cur.includes(loc)) return;
  ctx.emit('asl.wp.flameLocs', { locs: [...cur, loc].sort() });
}

/** The Flame DR of each Location noted (A24.32), then the record is cleared. */
function wpFlameDrs(ctx: Ctx) {
  const locs = wpFlameLocs(ctx);
  if (!locs.length) return;
  ctx.emit('asl.wp.flameLocs', { locs: [] });
  if (!wpFiresPossible(ctx)) return;
  for (const loc of locs) {
    if (!burnable(ctx, loc) || blazeAt(ctx, loc)) continue;
    const { drm, explain } = wpFlameDrm(ctx, loc);
    ctx.proc<TryFlameFn>(FIRE_PROC.tryFlame)(ctx, loc, { source: 'wp', noEc: true, drm, explain });
  }
}

/**
 * Whether `unit` belongs to an army that places WP grenades at some date (ASLRB A24.3, A25.34, A25.46: the U.S., and the
 * British from 1944): the "WP…" entry is shown to such a stack, greyed with `wpRefusal`'s reason when none of it may.
 */
export const wpArmy = (env: QueryEnv, unit: PieceId): boolean => ['am', 'br'].includes(defOf(env, pieceOf(env, unit)).nationality);

/** Why `unit` may not attempt WP grenades, or null (ASLRB A24.1, A24.3, A25.34, A25.46). */
export function wpRefusal(env: QueryEnv, unit: PieceId): string | null {
  const p = pieceOf(env, unit);
  const nat = defOf(env, p).nationality;
  if (nat === 'br') {
    const year = scenarioDate(env).year;
    if (year === undefined || year < 1944) return 'British squads place WP grenades only from 1944 (ASLRB A25.46)';
  } else if (nat !== 'am') return 'Only U.S. squads, and British ones from 1944, place WP grenades (ASLRB A24.3, A25.34, A25.46)';
  if (mmc(env, p)?.kind !== 'squad') return 'Only a squad places WP grenades (ASLRB A24.1)';
  const smoke = env.query('unit.smoke', { unit }, 0);
  if (smoke <= 0) return 'No SMOKE exponent';
  if (smoke - 1 <= 0) return `WP exponent 0: a squad with a SMOKE exponent of ${smoke} cannot place WP grenades (ASLRB A24.3)`;
  return null;
}

/** A non-CE Closed-Topped AFV: no WP NMC, and its "?" stays (ASLRB A24.31; Q&A [K33-d] to A24.31). */
const sparedAfv = (env: QueryEnv, u: PieceId): boolean => {
  const p = pieceOf(env, u);
  const v = vehicle(env, p);
  return !!v && !v.openTopped && !isCe(p);
};

/**
 * The TEM a unit takes as a negative DRM on its WP NMC (ASLRB A24.31): its Location's, an entrenchment's +2 in place of a
 * positive one (B27.3), and a Fortified Location's +1 (B23.921). `secret`: the part the other side may not yet know (a
 * hidden entrenchment, an unrevealed Fortified Location), disclosed by `reveal`.
 */
function wpTem(ctx: Ctx, unit: PieceId): { open: number; secret: { drm: number; label: string; reveal: (c: Ctx) => void }[]; name: string } {
  const p = pieceOf(ctx, unit);
  const loc = locOf(ctx.state, p)!;
  const hexTem = ctx.query('hex.tem', { hex: loc }, 0);
  const secret: { drm: number; label: string; reveal: (c: Ctx) => void }[] = [];
  let open = hexTem;
  let name = 'TEM';
  if (isEntrenched(p) && !vehicle(ctx, p)) {
    const c = entrenchmentAt(ctx, hexOfLoc(loc));
    const extra = 2 - Math.max(0, hexTem);
    name = 'entrenchment TEM';
    if (c && c.hidden && !c.revealed) secret.push({ drm: extra, label: 'entrenchment', reveal: (x) => revealFortification(x, c.id, 'tem') });
    else open += extra;
  }
  if (isFortified(ctx, loc)) {
    if (fortifiedRevealed(ctx, loc)) open += 1;
    else secret.push({ drm: 1, label: 'Fortified Building', reveal: (x) => revealFortified(x, loc, 'fire') });
  }
  return { open, secret, name };
}

/**
 * The DRM of each unit's WP NMC once its dice are rolled (ASLRB A24.31): its TEM, negative, or positive on a Critical Hit
 * (`critical`: true for an ordnance Critical Hit or Air Burst; for grenades, the colored die of the unit's own DR is a 6).
 */
function wpDrm(ctx: Ctx, critical: (dice: readonly number[]) => string | null): (dice: readonly number[], unit: PieceId) => CheckDrm[] {
  return (dice, unit) => {
    const t = wpTem(ctx, unit);
    const why = critical(dice);
    const sign = why ? 1 : -1;
    const fmt = (n: number, what: string) => `${n * sign > 0 ? '+' : ''}${n * sign} ${what}${why ? ` (${why}: TEM added)` : ''}`;
    return [
      ...(t.open || why ? [{ id: 'asl.wp.tem', drm: t.open * sign, label: t.open ? fmt(t.open, t.name) : `${why}: no TEM to add` }] : []),
      ...t.secret.map((s) => ({ id: 'asl.wp.tem.secret', drm: s.drm * sign, label: fmt(s.drm, `TEM (${s.label})`), secret: s.reveal })),
    ];
  };
}

export interface WpNmcOpts {
  /** The side that placed the WP. */
  side: SideId;
  source: 'grenade' | 'ordnance';
  /** The placing unit (grenade) or weapon (ordnance). */
  by: PieceId;
  /** Ordnance: a Critical Hit, or an Air Burst (ASLRB C3.71): TEM positive for every unit. */
  ch?: boolean;
  airBurst?: boolean;
}

/**
 * The WP NMC (ASLRB A24.31) of `units` (in `locs`, the WP Location first): hidden units revealed, the "?" and Dummy stacks
 * settled, DM for the broken (by the `asl.wp.nmc` event), then the checks, leaders first.
 */
export function wpNmc(ctx: Ctx, locs: LocId[], units: PieceId[], o: WpNmcOpts) {
  const all = [...new Set(units)].filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex').sort();
  const affected = all.filter((u) => !sparedAfv(ctx, u));
  // A hidden unit is revealed as by an attack's result (A12.3; A24.31 "All units").
  for (const u of affected) if (isHidden(pieceOf(ctx, u))) revealUnit(ctx, u, 'wpNmc');
  for (const loc of locs) wpConcealment(ctx, loc, affected, o.source === 'grenade' ? (dice) => dice[1] === 6 : () => !!(o.ch || o.airBurst));
  const left = affected.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex');
  ctx.emit('asl.wp.nmc', { loc: locs[0], side: o.side, source: o.source, by: o.by, units: left, ...(o.ch ? { ch: true } : {}), ...(o.airBurst ? { airBurst: true } : {}) });
  const critical =
    o.source === 'grenade' ? (dice: readonly number[]) => (dice[1] === 6 ? 'colored 6: Critical Hit' : null) : () => (o.ch ? 'Critical Hit' : o.airBurst ? 'Air Burst' : null);
  // The spared AFVs go to the check too: the vehicle module spares a BU CT AFV and checks a CE or Open-Topped crew.
  const checking = all.filter((u) => ctx.state.pieces[u]?.loc.kind === 'hex' && (left.includes(u) || sparedAfv(ctx, u)));
  if (checking.length) ctx.proc<CheckGroupFn>(MP.checkGroup)(ctx, checking, { kind: 'MC', mod: 0, reason: o.ch ? 'WP Critical Hit NMC' : 'WP NMC', modAfterRoll: wpDrm(ctx, critical) });
}

/** Units in a Location, every side, by id. */
const occupants = (env: QueryEnv, loc: LocId): PieceId[] => unitsAt(env, loc).sort(byId).map((p) => p.id);

export const aslWpModule: RuleModule = {
  id: 'asl.wp',
  ref: 'ASLRB A24.3, A24.31, A25.34, A25.46',
  summary: 'WP grenades (who, the exponent, the ½" +1 counter) and the WP NMC of every unit in the WP Location, for grenades and ordnance.',
  // The ordnance WP procedure replaces the Starter Kit's where its ordnance is in the ruleset.
  requires: ['sk1.movement', 'sk1.morale', 'asl.smokeGrenades', 'asl.fire', 'asl.wind'],
  install(r) {
    r.event<{ loc: LocId; side: SideId; source: 'grenade' | 'ordnance'; by: PieceId; units: PieceId[]; ch?: true; airBurst?: true }>({ type: 'asl.wp.nmc', apply() {} });
    r.event<{ locs: LocId[] }>({
      type: 'asl.wp.flameLocs',
      apply(d, p) {
        if (p.locs.length) d.ext[WP_FLAME_EXT] = p.locs;
        else delete d.ext[WP_FLAME_EXT];
      },
    });

    // ---------------------------------------------------------------- A24.3, A25.34, A25.46: who, and the exponent
    r.contribute({
      id: 'asl.wp.exponent',
      query: 'unit.wpExponent',
      ref: 'ASLRB A24.3, A25.34, A25.46',
      apply: (v, { unit }, env) => (wpRefusal(env, unit) ? v : Math.max(0, env.query('unit.smoke', { unit }, 0) - 1)),
    });
    r.contribute({
      id: 'asl.wp.refusal',
      query: 'move.smokeIllegal',
      ref: 'ASLRB A24.3, A25.34, A25.46',
      apply: (v, { unit, wp }, env) => v ?? (wp && unit ? wpRefusal(env, unit) : null),
    });

    // ---------------------------------------------------------------- A24.31: a WP grenade's NMC, as it is placed
    r.procedure<SmokePlaceFn>(MOVE_SMOKE_PLACE, (next) => (ctx, ms, t, loc) => {
      const at = next!(ctx, ms, t, loc);
      if (t.wp && at) {
        wpNmc(ctx, [at], occupants(ctx, at), { side: pieceOf(ctx, t.unit).side, source: 'grenade', by: t.unit });
        ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
        noteWpFlame(ctx, at);
      }
      return at;
    });

    // ---------------------------------------------------------------- A24.32: WP Fires
    // Ordnance WP the ATTACKER fires before or during his MPh lies at the ground level of the hex hit (C8.52).
    r.on<{ hex: HexId; kind: 'smoke' | 'wp'; side: SideId }>({
      id: 'asl.wp.flame.ordnance',
      event: 'sk2.smoke.placed',
      handler(ctx, ev) {
        const { phase, attacker } = ctx.state;
        if (ev.payload.kind === 'wp' && ev.payload.side === attacker && (phase === 'PFPh' || phase === 'MPh')) noteWpFlame(ctx, ev.payload.hex);
      },
    });
    // The DR at the end of his MPh, before the MPh's own end clears the ½" counters.
    r.on<{ phase: string }>({
      id: 'asl.wp.flame.dr',
      event: 'turn.phaseEnded',
      priority: -1,
      handler: (ctx, ev) => void (ev.payload.phase === 'MPh' && wpFlameDrs(ctx)),
    });
    // Nothing of it outlives the Player Turn.
    r.on<{ phase: string }>({
      id: 'asl.wp.flame.clear',
      event: 'turn.phaseStarted',
      handler: (ctx, ev) => void (ev.payload.phase === 'RPh' && wpFlameLocs(ctx).length && ctx.emit('asl.wp.flameLocs', { locs: [] })),
    });

    // ---------------------------------------------------------------- A24.31, C3.33: ordnance WP
    r.procedure<WpEffectFn>(OP.wpEffect, () => (ctx, sc, h) => {
      const ground = hexOfLoc(sc.shot.target);
      // The Locations hit: the target's, every building level for a mortar (B23.32); the WP rises four levels (A24.4).
      const mortar = sc.def.type === 'MTR';
      const hit = mortar && !h.movingInfo ? ctx.query('fire.indirectLocations', { target: sc.shot.target }, [sc.shot.target]) : [sc.shot.target];
      const locs = [ground, ...hit.filter((l) => l !== ground && levelOfLoc(l) < 4)];
      let units = locs.flatMap((l) => occupants(ctx, l));
      // Fired as Defensive First Fire: the non-moving units there take none (A24.31 errata [J5]).
      const dff = sc.mode === 'first' || sc.mode === 'subsequentFirst' || sc.mode === 'fpf';
      if (dff && sc.moving?.length) units = units.filter((u) => sc.moving!.includes(u));
      const airBurst = ctx.query('ordnance.airBurst', sc, false);
      wpNmc(ctx, locs, units, { side: sc.side, source: 'ordnance', by: sc.weapon, ...(h.ch ? { ch: true } : {}), ...(airBurst ? { airBurst: true } : {}) });
    });
  },
};
