import type { Ctx, GameEvent, HexId, Piece, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { defOf, isPersonnelDef, isVehicleDef, otherSide, statics } from '../common/pieces';
import { FP, partLoc, type FireAttackCtx, type FireResolvedFn } from '../sk1/fire';
import { hasLos, isKnownTo, redactUnitLists } from '../sk1/known';
import { ROUT_FAILURE, type RoutFailureFn } from '../sk1/rout';
import { isBroken, isCaptured, isGoodOrder, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { heightAdvantage, heightAdvantageHex, heightOf } from '../sk2/elevation';
import type { HiddenUnitsParams } from '../sk2/hiddenUnits';
import type { ShotCtx } from '../sk2/ordnance';
import { isHidden } from '../sk2/status';
import { isConcealed } from '../sk4/status';
import { CAV_HORSE } from './cavalry';
import { installCloaking } from './nightCloaking';
import { MISTAKEN_FIRE_EVENT, sniperHex, type MistakenFireEvent } from './sniper';
import { concealmentTerrainAt } from './fortifications';
import { illuminated, isNight, nightExt, nightParams, nvrAt, scenarioAttacker, scenarioDefender, withinSight, type NightExt } from './night';

/*
 * Night play (ASLRB E1.2-E1.77) beyond the NVR, Gunflashes and Illumination of `night.ts`, for a night scenario (the `night`
 * SSR). Cloaking (E1.4) is `nightCloaking.ts`, Straying and Jitter Fire (E1.53, E1.55) `nightStraying.ts`, Starshells (E1.92)
 * `starshells.ts`.
 *
 * - E1.2: the Scenario Defender may set up HIP 25% (FRU) of his onboard squad-equivalents (squads and HS) with the SMC/SW
 *   in their Locations, and the rest of his forces concealed, with one Dummy "?" per squad-equivalent; neither need be in
 *   Concealment Terrain (the HIP and OB "?" terrain limits are off for him), and they lose "?"/HIP as if they were.
 * - E1.21 Freedom of Movement: each onboard unit of the Scenario Defender begins on a No Move counter (the `noMove` tag)
 *   and may neither move nor advance until attacked by the enemy (not by OBA or a Sniper) or until it sees a Known enemy
 *   unit within its NVR or Illuminated (E1.33: never one beyond NVR; Q&A to E1.21: a unit seen as it dies in CC counts);
 *   a unit stacked with a Good Order SMC free to move at the start of its MPh is freed with it. Once the Scenario Attacker
 *   has resolved any attack other than a successful Ambush, the Scenario Defender's best Good Order leader (not an armor
 *   leader, Q&A) still on No Move makes a dr at the start of each of his MPh: < ELR frees him. Freed is for good. A unit on
 *   No Move may rout, and keeps the counter (Q&A).
 * - E1.3: "?" is gained/lost as in daylight except: an Infantry unit loses "?" moving only by Non-Assault Movement in an
 *   Illuminated Location, or by entering an enemy-occupied Location (Detection); vehicles and Cavalry as by day (E1.31);
 *   firing loses it only to a Good Order enemy that sees it within its NVR or Illuminated (the Night chart: "Firing: Only
 *   when in Illuminated-Location/enemy-NVR"; a Gunflash shows the Location, not the unit); a "?" dr is never needed (E1.32).
 * - E1.51: Infantry (not Cloaked) and Cavalry pay +1 MF per Concealment Terrain Location entered, not across a road
 *   hexside (Q&A: a path does not exempt); NVR 0: no Double Time.
 * - E1.54: a broken unit is never forced to rout, routs only by Low Crawl one hex in any direction but toward a Known
 *   enemy unit (it may end ADJACENT to one), is never eliminated for Failure to Rout, never surrenders in the RtPh (A20.21;
 *   only CC or Mopping Up capture it at night), and keeps DM until a Rally/Self-Rally Original DR ≤ its current printed
 *   Morale.
 * - E1.56: +1 to every Recovery dr.
 * - E1.7: +1 Night LV Hindrance DRM to every IFT and To Hit DR [EXC: Fire Lane, mines, Snipers, DC, Specific Collateral,
 *   Residual FP, CC, OBA], never with a Height Advantage TEM, against a target hex whose terrain's topmost height is a full
 *   level or more above the firer, or in the firer's own hex; it does not negate FFMO (it is a DRM, not a Hindrance the FFMO
 *   test reads).
 * - E1.75: no multi-Location Fire Group.
 * - E1.76: each side's SAN is two more than printed (at most 7) and never falls below the printed SAN.
 * - E1.77: the ATTACKER gains Ambush with a Final dr two less than the DEFENDER's, unless the Location is Illuminated.
 */

export const NO_MOVE = 'noMove';
export const NO_MOVE_ON = 'asl.night.noMoveOn';
export const NO_MOVE_OFF = 'asl.night.noMoveOff';

const isInfantry = (env: QueryEnv, p: Piece) => !!mmc(env, p) || !!smc(env, p);
const isCavalry = (p: Piece) => typeof p.tags[CAV_HORSE] === 'string';
const isOnboardUnit = (env: QueryEnv, p: Piece) => {
  if (p.loc.kind !== 'hex') return false;
  const d = defOf(env, p);
  return isPersonnelDef(d) || (isVehicleDef(d) && p.tags['wreck'] !== true);
};

// ---------------------------------------------------------------- E1.7 Night LV DRM

/**
 * E1.7: whether the target Location's hex holds terrain (hills included) whose topmost height is at least a full level
 * above the firer's Location: the hex's ground level, plus its obstacle's height for an obstacle hex.
 */
function targetTerrainAbove(env: QueryEnv, target: LocId, firer: LocId): boolean {
  const map = statics(env).map;
  const h = map.hex(hexOfLoc(target));
  if (!h) return false;
  const t = terrainOf(env, h.id);
  const obstacle = t.los === 'obstacle' ? (h.obstacleHeight ?? t.height ?? 1) : 0;
  return (h.elevation ?? 0) + obstacle - heightOf(env, firer) >= 1;
}

/** E1.7: whether the +1 Night LV DRM applies to fire from `firers` at `target`. */
function nightLvApplies(env: QueryEnv, target: LocId, firers: LocId[], ha: boolean): boolean {
  if (!isNight(env) || !firers.length || ha) return false;
  if (firers.some((f) => hexOfLoc(f) === hexOfLoc(target))) return false;
  return !firers.some((f) => targetTerrainAbove(env, target, f));
}

const firerLocs = (env: QueryEnv, attack: FireAttackCtx): LocId[] =>
  [...new Set(attack.parts.map((p) => { const f = env.state.pieces[p.firer]; return (f && locOf(env.state, f)) ?? p.hex; }).filter((x): x is LocId => !!x))];

/** E1.7's exceptions: Fire Lane, mines, Snipers (no IFT here), DC, Specific Collateral, Residual FP, CC (no IFT), OBA. */
function lvExempt(attack: FireAttackCtx): boolean {
  const a = attack as FireAttackCtx & { prcCollateral?: 'general' | 'specific' };
  return !!(a.residual || a.laneFrom || a.mine || a.dc || a.dcSet || a.dcThrown || a.ordnance?.oba || a.prcCollateral === 'specific');
}

// ---------------------------------------------------------------- E1.21 Freedom of Movement

/** E1.21: why `units` may not move or advance (one is on a No Move counter), or null. */
export function noMoveRefusal(env: QueryEnv, units: PieceId[]): string | null {
  if (!isNight(env)) return null;
  return units.some((u) => env.state.pieces[u]?.tags[NO_MOVE] === true)
    ? 'No Freedom of Movement: on a No Move counter until attacked or it sees a Known enemy unit (ASLRB E1.21)'
    : null;
}

function freeUnits(ctx: Ctx, ids: PieceId[], why: 'attacked' | 'seen' | 'leader' | 'smc') {
  const free = [...new Set(ids)].filter((id) => ctx.state.pieces[id]?.tags[NO_MOVE] === true).sort();
  if (!free.length) return;
  for (const id of free) setTags(ctx, id, { [NO_MOVE]: null });
  ctx.emit(NO_MOVE_OFF, { units: free, why });
}

/** E1.21, E1.33: whether a unit in `from` sees a Known enemy unit: in LOS and within its NVR or Illuminated (no Gunflash). */
export function seesKnownEnemy(env: QueryEnv, side: SideId, from: LocId): boolean {
  const enemy = otherSide(env.state, side);
  return Object.values(env.state.pieces).some((e) => {
    if (e.side !== enemy || !isOnboardUnit(env, e) || isHidden(e) || isConcealed(e) || !isKnownTo(env, e, side)) return false;
    const at = locOf(env.state, e)!;
    return withinSight(env, from, at, false) && hasLos(env, from, at);
  });
}

/** E1.21: every unit on a No Move counter that now sees a Known enemy unit is freed. */
function checkSeen(ctx: Ctx) {
  if (!isNight(ctx)) return;
  const on = Object.values(ctx.state.pieces).filter((p) => p.tags[NO_MOVE] === true && p.loc.kind === 'hex');
  if (!on.length) return;
  freeUnits(ctx, on.filter((p) => seesKnownEnemy(ctx, p.side, locOf(ctx.state, p)!)).map((p) => p.id), 'seen');
}

/** E1.21: the units of `side`'s enemy in the attacked Location are freed (not by OBA or a Sniper: those do not call this). */
function attacked(ctx: Ctx, loc: LocId | undefined, side: SideId | undefined) {
  if (!loc || !side || !isNight(ctx)) return;
  const target = otherSide(ctx.state, side);
  const hex = hexOfLoc(loc);
  freeUnits(ctx, Object.values(ctx.state.pieces).filter((p) => p.side === target && p.loc.kind === 'hex' && p.loc.hex === hex).map((p) => p.id), 'attacked');
  // E1.21: once the Scenario Attacker has resolved an attack (a successful Ambush aside: Ambush is no attack of its own).
  if (side === scenarioAttacker(ctx) && !nightExt(ctx).attacked) setNight(ctx, { ...nightExt(ctx), attacked: true });
}

function setNight(ctx: Ctx, ext: NightExt) {
  ctx.emit('asl.night.state', { ext });
}

/** The leaders of `side` on No Move, Good Order and not armor leaders (Q&A to E1.21), best first. */
function noMoveLeaders(env: QueryEnv, side: SideId): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.tags[NO_MOVE] === true && p.loc.kind === 'hex' && isGoodOrder(env, p) && smc(env, p)?.leadership !== undefined && !(smc(env, p) as { armor?: boolean } | undefined)?.armor && !(defOf(env, p) as { hero?: unknown }).hero)
    .sort((a, b) => smc(env, a)!.leadership! - smc(env, b)!.leadership! || (a.id < b.id ? -1 : 1));
}

/** E1.21 at the start of the Scenario Defender's MPh: units with a free Good Order SMC are freed, then the best leader's dr. */
function startOfMph(ctx: Ctx) {
  const side = ctx.state.attacker;
  if (side !== scenarioDefender(ctx)) return;
  checkSeen(ctx);
  if (nightExt(ctx).attacked) {
    const ls = noMoveLeaders(ctx, side);
    if (ls.length) {
      const best = ls.filter((l) => smc(ctx, l)!.leadership === smc(ctx, ls[0]!)!.leadership);
      // Random Selection among equals (A.4): one dr per leader, the lowest chosen (ties re-rolled by order).
      const leader = best.length === 1 ? best[0]! : best.map((l) => ({ l, dr: ctx.roll(`Random Selection dr (${l.id})`, 1).total })).sort((a, b) => a.dr - b.dr || (a.l.id < b.l.id ? -1 : 1))[0]!.l;
      const elr = statics(ctx).scenario.sides.find((s) => s.side === side)?.elr ?? 0;
      const dr = ctx.roll('Freedom of Movement dr', 1).total;
      ctx.emit('asl.night.fomDr', { unit: leader.id, dr, elr, freed: dr < elr });
      if (dr < elr) freeUnits(ctx, [leader.id], 'leader');
    }
  }
  // A unit beginning its MPh stacked with a Good Order SMC that may move moves too.
  const byLoc = new Map<LocId, Piece[]>();
  for (const p of Object.values(ctx.state.pieces)) if (p.side === side && p.loc.kind === 'hex') byLoc.set(locOf(ctx.state, p)!, [...(byLoc.get(locOf(ctx.state, p)!) ?? []), p]);
  const freed: PieceId[] = [];
  for (const units of byLoc.values())
    if (units.some((u) => smc(ctx, u) && isGoodOrder(ctx, u) && u.tags[NO_MOVE] !== true)) freed.push(...units.filter((u) => u.tags[NO_MOVE] === true).map((u) => u.id));
  freeUnits(ctx, freed, 'smc');
}

// ---------------------------------------------------------------- E1.2 the Scenario Defender's setup

/** E1.2: the Scenario Defender's onboard squad-equivalents (squads and HS; crews not counted). */
export function defenderSquadEquivalents(env: QueryEnv): number {
  const side = scenarioDefender(env);
  if (!side) return 0;
  const sc = statics(env).scenario;
  const counters = statics(env).counters;
  let se = 0;
  for (const f of sc.forces) {
    if (f.side !== side || (f.setup.kind !== 'area' && f.setup.kind !== 'hexes')) continue;
    for (const u of f.units) {
      const d = counters[u.def] as { kind?: string } | undefined;
      if (d?.kind === 'squad') se += u.count;
      else if (d?.kind === 'hs') se += 0.5 * u.count;
    }
  }
  return se;
}

/** E1.2: the squad-equivalents the Scenario Defender may set up HIP: 25% FRU, plus a Balance's. */
export const nightHipQuota = (env: QueryEnv): number => Math.ceil(defenderSquadEquivalents(env) * 0.25 - 1e-9) + (nightParams(env)?.extraHip ?? 0);

/** E1.2: the Scenario Defender's units set up anywhere concealed or HIP, and lose it as if in Concealment Terrain. */
export const nightDefenderUnit = (env: QueryEnv, side: SideId): boolean => isNight(env) && side === scenarioDefender(env);

// ---------------------------------------------------------------- installing

const MG_TYPES = new Set(['LMG', 'MMG', 'HMG', 'BMG', 'CMG', 'AAMG', 'RMG']);
/** E1.76: each captured MG an attack fired calls for an automatic Sniper attack dr on its Location by the enemy's Sniper. */
export function mistakenFire(ctx: Ctx, attack: FireAttackCtx) {
  const enemy = otherSide(ctx.state, attack.side);
  if (!enemy || !sniperHex(ctx, enemy)) return;
  const seen = new Set<PieceId>();
  for (const part of attack.parts) {
    if (part.kind !== 'sw' || seen.has(part.piece)) continue;
    const w = ctx.state.pieces[part.piece];
    const d = w && defOf(ctx, w);
    if (!w || !d || d.kind !== 'sw' || !MG_TYPES.has(d.type) || !isCaptured(ctx, w)) continue;
    seen.add(part.piece);
    ctx.emit(MISTAKEN_FIRE_EVENT, { side: enemy, by: attack.side, loc: partLoc(ctx, part) } satisfies MistakenFireEvent);
  }
}

export function installNightPlay(r: RuleBuilder) {
  // E1.4-E1.43 Cloaking.
  installCloaking(r);
  r.event<{ units: PieceId[]; why: string }>({ type: NO_MOVE_OFF, apply() {} });
  r.event<{ units: PieceId[] }>({ type: NO_MOVE_ON, apply() {} });
  r.event<{ unit: PieceId; dr: number; elr: number; freed: boolean }>({ type: 'asl.night.fomDr', apply() {} });
  r.event<{ unit: PieceId; dr: number; morale: number }>({ type: 'asl.night.dmOff', apply() {} });
  r.event<{ unit: PieceId; reason: string }>({ type: 'asl.night.noRoutFailure', apply() {} });
  // The units named may be concealed or hidden: each seat reads only what it may see.
  r.redact({ id: 'asl.night.redact', events: [NO_MOVE_ON, NO_MOVE_OFF, 'asl.night.fomDr', 'asl.night.dmOff', 'asl.night.noRoutFailure'], redactEvent: (ev: GameEvent, viewer, env) => redactUnitLists(ev, viewer, env) });

  // ------------------------------------------------ E1.7, E1.75, E1.76, E1.77, E1.56
  r.contribute({
    id: 'asl.night.lv',
    query: 'fire.drm',
    ref: 'ASLRB E1.7',
    label: '+1 Night LV Hindrance (E1.7)',
    when: ({ attack }, env) => isNight(env) && !lvExempt(attack) && nightLvApplies(env, attack.target, firerLocs(env, attack), heightAdvantage(env, attack)),
    apply: (v) => v + 1,
  });
  r.contribute({
    id: 'asl.night.lvTh',
    query: 'ordnance.thDrm',
    ref: 'ASLRB E1.7',
    label: '+1 Night LV Hindrance (E1.7)',
    when: (sc: ShotCtx, env) => {
      if (!isNight(env)) return false;
      const f = env.state.pieces[sc.firer];
      const from = (f && locOf(env.state, f)) ?? sc.loc ?? sc.hex;
      return nightLvApplies(env, sc.target, [from], heightAdvantageHex(env, sc.target, [from]));
    },
    apply: (v) => v + 1,
  });
  r.contribute({
    id: 'asl.night.fg',
    query: 'fire.illegal',
    ref: 'ASLRB E1.75',
    apply(v, { decl }, env) {
      if (v || !isNight(env)) return v;
      const holders = decl.sw.map((w) => env.state.pieces[w]).map((w) => (w?.loc.kind === 'held' ? w.loc.by : w?.id)).filter((x): x is PieceId => !!x);
      const locs = new Set([...decl.units, ...holders].map((id) => env.state.pieces[id]).filter((p): p is Piece => !!p).map((p) => locOf(env.state, p)).filter((l): l is LocId => !!l));
      return locs.size > 1 ? 'Multi-Location Fire Groups are not allowed at night (ASLRB E1.75)' : null;
    },
  });
  r.contribute({ id: 'asl.night.san', query: 'sniper.playSan', ref: 'ASLRB E1.76', apply: (v, { printed }, env) => (isNight(env) ? Math.max(v, Math.min(7, printed + 2)) : v) });
  r.contribute({
    id: 'asl.night.sanFloor',
    query: 'sniper.sanFloor',
    ref: 'ASLRB E1.76',
    apply: (v, { side }, env) => (isNight(env) ? Math.max(v, statics(env).scenario.sides.find((s) => s.side === side)?.san ?? 0) : v),
  });
  // E1.76: "anytime a captured MG is fired at night, its Location is subjected to an automatic sniper attack dr" (by the
  // enemy's Sniper, as A14.22 makes every target an enemy unit), one per captured MG fired, queued as any Sniper attack is
  // (A14.1) and made once the fire has resolved. A no-LOS attack still fired (A6.11). Q&A [Kiri Naiman] to A8.31 & E1.76:
  // FPF fires the captured MG too.
  r.procedure<FireResolvedFn>(FP.fireResolved, (next) => (ctx, info) => {
    next?.(ctx, info);
    if (isNight(ctx)) mistakenFire(ctx, info.attack);
  });
  r.contribute({
    id: 'asl.night.ambush',
    query: 'cc.ambushMargin',
    ref: 'ASLRB E1.77',
    apply: (v, { hex, side }, env) => (isNight(env) && side === env.state.attacker && !illuminated(env, hex) ? Math.min(v, 2) : v),
  });
  r.contribute({ id: 'asl.night.recovery', query: 'recover.drm', ref: 'ASLRB E1.56', label: '+1 night (E1.56)', when: (_c, env) => isNight(env), apply: (v) => v + 1 });

  // ------------------------------------------------ E1.51 movement on foot
  r.contribute({
    id: 'asl.night.mf',
    query: 'move.cost',
    ref: 'ASLRB E1.51',
    label: '+1 MF at night into Concealment Terrain (E1.51)',
    when: ({ unit, to, viaRoad }, env) => {
      if (!isNight(env) || viaRoad) return false;
      const p = env.state.pieces[unit];
      if (!p || !(isInfantry(env, p) || isCavalry(p)) || env.query('night.cloaked', { unit }, false)) return false;
      return concealmentTerrainAt(env, to);
    },
    apply: (v) => v + 1,
  });
  r.contribute({
    id: 'asl.night.nvr0',
    query: 'move.cannotStart',
    ref: 'ASLRB E1.51',
    apply(v, { units, doubleTime }, env) {
      if (v || !isNight(env) || !doubleTime) return v;
      const at = units.map((u) => env.state.pieces[u]).find((p) => p?.loc.kind === 'hex');
      return at && nvrAt(env, locOf(env.state, at)!) === 0 ? 'No Double Time with an NVR of 0 (ASLRB E1.51)' : null;
    },
  });

  // ------------------------------------------------ E1.3 concealment
  // E1.31: moving or advancing keeps an Infantry unit's "?" unless it uses Non-Assault Movement in an Illuminated Location
  // (entering an enemy-occupied Location is Detection's, which this does not touch).
  r.contribute({
    id: 'asl.night.czMoveKept',
    query: 'concealment.kept',
    ref: 'ASLRB E1.31',
    apply(v, { units, reason }, env) {
      if (v || !isNight(env) || !['moved', 'open', 'bypass'].includes(reason)) return v;
      const ps = units.map((u) => env.state.pieces[u]).filter((p): p is Piece => !!p);
      if (!ps.length || ps.some((p) => !(isInfantry(env, p) || p.defId === 'asl.cz') || isCavalry(p) || typeof p.tags['bicycle'] === 'string')) return v;
      if (reason === 'open') return true;
      return ps.every((p) => { const l = locOf(env.state, p); return !l || !illuminated(env, l); });
    },
  });
  // The Night chart: firing (and every other activity judged by a Good Order enemy's LOS) costs the "?" only to an enemy
  // that sees the Location within its NVR or Illuminated: a Gunflash shows the Location, not the unit (E1.8, E1.33).
  r.contribute({ id: 'asl.night.czLossSight', query: 'concealment.lossSight', ref: 'ASLRB E1.3, E1.33', apply: (v, { from, to }, env) => v && withinSight(env, from, to, false) });
  // E1.32: a "?" dr is never needed: gained automatically.
  r.contribute({ id: 'asl.night.czGain', query: 'concealment.gainFree', ref: 'ASLRB E1.32', apply: (v, _c, env) => v || isNight(env) });
  // E1.2: the Scenario Defender sets up concealed anywhere, a Dummy "?" per squad-equivalent beyond the OB's, and loses
  // "?"/HIP as if in Concealment Terrain.
  r.contribute({ id: 'asl.night.czAnywhere', query: 'concealment.setupAnywhere', ref: 'ASLRB E1.2', apply: (v, { side }, env) => v || nightDefenderUnit(env, side) });
  r.contribute({ id: 'asl.night.czObExtra', query: 'concealment.obExtra', ref: 'ASLRB E1.2', apply: (v, { side }, env) => v + (nightDefenderUnit(env, side) ? Math.ceil(defenderSquadEquivalents(env) - 1e-9) : 0) });
  r.contribute({ id: 'asl.night.czTerrain', query: 'concealment.asIfTerrain', ref: 'ASLRB E1.2', apply: (v, { side }, env) => v || nightDefenderUnit(env, side) });
  r.contribute({
    id: 'asl.night.hip',
    query: 'hiddenUnits.params',
    ref: 'ASLRB E1.2',
    layer: 950,
    apply(v, _c, env): HiddenUnitsParams | null {
      const side = scenarioDefender(env);
      if (!side || !isNight(env)) return v;
      const quota = nightHipQuota(env);
      if (v && v.side !== side) return v;
      if (v) return { ...v, ...(v.quota !== undefined ? { quota: v.quota + quota } : {}), inConcealmentTerrain: false, notOpenGround: false };
      return quota > 0 ? { side, quota, rule: 'ASLRB E1.2' } : null;
    },
  });

  // ------------------------------------------------ E1.21 Freedom of Movement
  r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
    const side = scenarioDefender(ctx);
    // Some setup flows begin the scenario more than once; the counters go on only the first time.
    if (side && isNight(ctx) && !nightExt(ctx).noMoveSet) {
      ctx.emit('asl.night.state', { ext: { ...nightExt(ctx), noMoveSet: true } satisfies NightExt });
      const on = Object.values(ctx.state.pieces).filter((p) => p.side === side && isOnboardUnit(ctx, p)).map((p) => p.id).sort();
      for (const id of on) setTags(ctx, id, { [NO_MOVE]: true });
      if (on.length) ctx.emit(NO_MOVE_ON, { units: on });
      checkSeen(ctx);
    }
    next?.(ctx);
  });
  r.contribute({ id: 'asl.night.noMove', query: 'move.cannotStart', ref: 'ASLRB E1.21', apply: (v, { units }, env) => v ?? noMoveRefusal(env, units) });
  r.contribute({ id: 'asl.night.noAdvance', query: 'unit.cannotAdvance', ref: 'ASLRB E1.21', apply: (v, { unit }, env) => v ?? noMoveRefusal(env, [unit]) });
  r.contribute({ id: 'asl.night.noStart', query: 'vehicle.cannotStart', ref: 'ASLRB E1.21', apply: (v, { vehicle }, env) => v ?? noMoveRefusal(env, [vehicle]) });
  for (const event of ['piece.moved', 'sk4.concealment.lost', 'sk1.move.state', 'asl.night.state'])
    r.on({ id: `asl.night.seen.${event}`, event, handler: (ctx) => { if (Object.values(ctx.state.pieces).some((p) => p.tags[NO_MOVE] === true)) checkSeen(ctx); } });
  r.on<{ phase: string }>({
    id: 'asl.night.mphStart',
    event: 'turn.phaseStarted',
    handler(ctx, ev) {
      if (!isNight(ctx)) return;
      if (ev.payload.phase === 'MPh') startOfMph(ctx);
      else if (Object.values(ctx.state.pieces).some((p) => p.tags[NO_MOVE] === true)) checkSeen(ctx);
    },
  });
  // The attack event names the firing pieces (OBA resolves no such fire attack: E1.21 "other than by OBA").
  r.on<{ attack: { target: LocId; parts: PieceId[] } }>({
    id: 'asl.night.attacked.fire',
    event: 'sk1.fire.attack',
    handler(ctx, ev) {
      const a = ev.payload.attack;
      attacked(ctx, a.target, ctx.state.pieces[a.parts[0] ?? '']?.side);
    },
  });
  r.on<{ firer: PieceId; targets: PieceId[]; shot?: { target?: LocId } }>({
    id: 'asl.night.attacked.shot',
    event: 'sk2.ordnance.shot',
    handler(ctx, ev) {
      const side = ctx.state.pieces[ev.payload.firer]?.side;
      const t = ev.payload.shot?.target ?? (ev.payload.targets[0] && ctx.state.pieces[ev.payload.targets[0]] ? locOf(ctx.state, pieceOf(ctx, ev.payload.targets[0])) : undefined);
      attacked(ctx, t ?? undefined, side);
    },
  });
  r.on<{ hex: HexId; side: SideId }>({ id: 'asl.night.attacked.cc', event: 'sk1.cc.attack', handler: (ctx, ev) => attacked(ctx, ev.payload.hex, ev.payload.side) });

  // ------------------------------------------------ E1.54 routing
  r.contribute({ id: 'asl.night.routNotForced', query: 'rout.notForced', ref: 'ASLRB E1.54', apply: (v, _c, env) => v || isNight(env) });
  r.contribute({ id: 'asl.night.routOneHex', query: 'rout.oneHexAnyWay', ref: 'ASLRB E1.54', apply: (v, _c, env) => v || isNight(env) });
  r.contribute({ id: 'asl.night.routBeside', query: 'rout.mayEndBeside', ref: 'ASLRB E1.54', apply: (v, _c, env) => v || isNight(env) });
  r.contribute({ id: 'asl.night.noSurrender', query: 'rout.surrenderTo', ref: 'ASLRB E1.54', layer: 999, apply: (v, _c, env) => (isNight(env) ? null : v) });
  r.procedure<RoutFailureFn>(ROUT_FAILURE, (next) => (ctx, unit, reason) => {
    if (!isNight(ctx)) return next?.(ctx, unit, reason);
    ctx.emit('asl.night.noRoutFailure', { unit, reason });
  });
  r.contribute({
    id: 'asl.night.dmPersists',
    query: 'rally.dmPersists',
    ref: 'ASLRB E1.54',
    apply: (v, _c, env) => v ?? (isNight(env) ? 'At night DM stays until a Rally or Self-Rally Original DR at most its current printed Morale (ASLRB E1.54)' : null),
  });
  r.on<{ unit: PieceId; kind: string; dr: number }>({
    id: 'asl.night.dmOff',
    event: 'sk1.check',
    handler(ctx, ev) {
      if (ev.payload.kind !== 'rally' || !isNight(ctx)) return;
      const p = ctx.state.pieces[ev.payload.unit];
      if (!p || p.tags['dm'] !== true) return;
      const d = mmc(ctx, p) ?? smc(ctx, p);
      const morale = isBroken(p) ? d?.brokenMorale : d?.morale;
      if (morale === undefined || ev.payload.dr > morale) return;
      setTags(ctx, p.id, { dm: null });
      ctx.emit('asl.night.dmOff', { unit: p.id, dr: ev.payload.dr, morale });
    },
  });
}

