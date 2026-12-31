import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, defOf, isPersonnelDef, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locOf } from '../common/location';
import type { SwDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { knownEnemyAt } from '../sk1/known';
import { MOVE_ENTERED, moveState, type MoveEnteredFn } from '../sk1/movement';
import { T, inMelee, isBroken, mmc, setTags, smc } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { weatherOf } from '../sk1/weather';
import { levelOf } from '../sk2/elevation';
import { fortCounters } from './fortifications';
import { plowedHexside } from './winterGround';
import { freshId } from './freshId';

/*
 * Bicycles (ASLRB D15.8-D15.85). Full ASL only: no Starter Kit counter is a bicycle (`SwDef.bicycle`).
 * - D15.8 "Bicycles are represented by cycle counters, but are considered SW—not vehicles. All cycle rules apply except as
 *   amended below": a mounted bicyclist holds its bicycle and is tagged `bicycle` (the bicycle's id) until it dismounts,
 *   breaks or lets the bicycle go. A counter's size is the unit that may ride it (D15.4 "may not be moved by an Infantry unit
 *   smaller than that which it can transport"): a squad bicycle a squad, a HS bicycle a HS or crew, a single bicycle a SMC.
 * - D15.81 "Bicycles have no MP allotment of their own. Instead, they have the same MF allotment as their Riders would if
 *   Infantry (including Leader Bonus and Double Time, if applicable) and use Infantry—not vehicular—movement [EXC: they may
 *   not use Assault Movement]. Bicycles may be ridden only across road hexsides, where they halve the MF costs of their
 *   Riders—provided they are not in a shellhole or entrenchment hex, gaining elevation, on a dirt road during Mud, or on a
 *   non-plowed road during Snow" (plowed roads only by SSR, `plowedHexside`). A stack mixing bicyclists and others pays the
 *   others' rate and still keeps to the roads.
 *   "There is no cost to mount/dismount a bicycle": in the MPh, before a unit moves or as part of its move.
 * - D15.82 "Bicyclists have no portage capacity and cannot be used to transport SW counters": no other SW to mount, none
 *   taken up while mounted, and the bicycle itself counts no PP while ridden. "Bicycles may be portaged as one PP, but not
 *   during the APh" (Q&A to D15.4 & D15.82: not by a unit smaller than the counter's size).
 * - D15.83 "Bicycles may not make an OVR attack or be ridden into a Known enemy unit's Location."
 * - D15.85 "Bicycle Riders are Infantry targets ... including 'PTC' and FFMO/FFNAM effects, in addition to a -1 DRM as a
 *   mounted bicycle Rider (15.5)". A bicyclist never Bails Out.
 * - D15.43 (cycle rule kept by D15.8): no voluntary dismount in a Location with a Known enemy unit [EXC: in Melee].
 *   "A bicycle receives a one MF bonus for each level of elevation it descends while on a road and a one MF bonus for
 *   remaining on a road throughout its MPh (as per B3.4)": the B3.4 road bonus is the Infantry one (`move.roadBonusStep`,
 *   cut in Mud/Snow off paved/plowed roads, E3.6); each level descended across a road hexside adds one MF to each mounted
 *   Rider's allowance as it enters (`asl.bicycles.descent`).
 * - A12.2: a mounted bicyclist is concealed on the vehicle row, its stack's "?" 5/8" (asl/concealment `czRow`, `czHoldsBig`).
 * - D15.6 (a cycle rule D15.8 keeps) "Riders mounted on cycles may not attack on the IFT or CCT" (Q&A to D15.5: motorcycle
 *   and bicycle Riders "can neither use the IFT/CCT"; they defend at full strength): no fire and no CC attack while mounted.
 * - D15.1 "Each counter with three overhead depictions represents enough machines to transport a squad and ≤ four SMC. Each
 *   with two ... a HS or crew and ≤ four SMC. One machine ... ≤ two SMC": a SMC may ride a bicycle another unit of its
 *   Location holds and rides (`BICYCLE` naming it), up to four extra SMC (one on a single bicycle). They ride one counter, so
 *   its Riders move together; when the holder dismounts or leaves, the extra Riders are dismounted with it.
 * - D15.44 (kept by D15.8) "If a squad on a Motorcycle counter Deploys ... that counter is flipped to its HS side and
 *   another HS Motorcycle counter is placed to accommodate the other HS": a squad bicycle whose squad Deploys becomes a HS
 *   bicycle and the other HS gets a HS bicycle of its own, both still mounted.
 * - A11.15 "[EXC: bicyclists, skiers]" are not locked in Melee, and A11.71: cyclists "may dismount during their next MPh and
 *   remain in Melee ... or they may move out of the Melee Location in their mounted mode normally" (`move.meleeFree`).
 */

/** Unit tag: the bicycle it rides (ASLRB D15.8). */
export const BICYCLE = 'bicycle';
export const BICYCLE_EVENT = 'asl.bicycles.mounted';

export type BicycleAction = (Action & { type: 'move.mountBicycle'; unit: PieceId; bicycle: PieceId }) | (Action & { type: 'move.dismountBicycle'; unit: PieceId });

/** Whether piece `id` is a bicycle counter (D15.8). */
export const isBicycle = (env: QueryEnv, id: PieceId | undefined): boolean => {
  const p = id ? env.state.pieces[id] : undefined;
  if (!p) return false;
  const d = defOf(env, p);
  return d.kind === 'sw' && !!(d as SwDef).bicycle;
};
/** The unit holding the bicycle `unit` rides as an extra SMC Rider (D15.1), or null: it rides one of its own, or none. */
export function bicycleHost(env: QueryEnv, unit: PieceId): Piece | null {
  const p = env.state.pieces[unit];
  const b = p?.tags[BICYCLE];
  if (!p || typeof b !== 'string') return null;
  const w = env.state.pieces[b];
  if (!w || w.loc.kind !== 'held' || w.loc.by === unit) return null;
  const host = env.state.pieces[w.loc.by];
  if (!host || host.tags[BICYCLE] !== b || p.loc.kind !== 'hex' || locOf(env.state, host) !== locOf(env.state, p)) return null;
  return host;
}
/** Whether `unit` rides a bicycle now: one it holds, or as an extra SMC Rider on one its Location's holder rides (D15.1). */
export function isBicyclist(env: QueryEnv, unit: PieceId): boolean {
  const p = env.state.pieces[unit];
  const b = p?.tags[BICYCLE];
  if (typeof b !== 'string') return false;
  const w = env.state.pieces[b];
  if (!w || w.loc.kind !== 'held') return false;
  return w.loc.by === unit || !!bicycleHost(env, unit);
}
/** The extra SMC Riders of the bicycle `host` holds and rides (D15.1). */
export const extraBicycleRiders = (env: QueryEnv, host: PieceId): Piece[] => {
  const b = env.state.pieces[host]?.tags[BICYCLE];
  if (typeof b !== 'string') return [];
  return Object.values(env.state.pieces)
    .filter((p) => p.id !== host && p.tags[BICYCLE] === b && bicycleHost(env, p.id)?.id === host)
    .sort(byId);
};
/** The counter size `unit` rides (3 squad, 2 HS or crew, 1 SMC), or null for none. */
const unitSize = (env: QueryEnv, p: Piece): 1 | 2 | 3 | null => {
  const m = mmc(env, p);
  if (m) return m.kind === 'squad' ? 3 : 2;
  return smc(env, p) ? 1 : null;
};
const bicycleSize = (env: QueryEnv, id: PieceId): number => (defOf(env, env.state.pieces[id]!) as SwDef).bicycle?.size ?? 3;

/** Why `unit` may not mount `bicycle` now (D15.8, D15.81, D15.82), or null. */
export function mountBicycleIllegal(env: QueryEnv, unit: PieceId, bicycle: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'A bicycle is mounted only in the MPh (ASLRB D15.4, D15.8)';
  const p = env.state.pieces[unit];
  if (!p || !isPersonnelDef(defOf(env, p))) return 'Only Infantry ride a bicycle (ASLRB D15.8)';
  if (p.side !== env.state.attacker) return 'Not your unit';
  if (p.loc.kind !== 'hex') return 'Only a unit on the map mounts a bicycle';
  if (!isBicycle(env, bicycle)) return 'Not a bicycle';
  if (isBicyclist(env, unit)) return 'It rides a bicycle already';
  if (isBroken(p)) return 'A broken unit does not mount a bicycle';
  const b = env.state.pieces[bicycle]!;
  const ms = moveState(env);
  // D15.1: an extra SMC Rider on the bicycle another unit of its Location rides.
  const holder = b.loc.kind === 'held' && b.loc.by !== unit ? env.state.pieces[b.loc.by] : undefined;
  if (holder) {
    if (holder.tags[BICYCLE] !== bicycle || !isBicyclist(env, holder.id) || locOf(env.state, holder) !== locOf(env.state, p)) return 'The bicycle is not in the unit\'s Location';
    if (!smc(env, p)) return 'Only a SMC rides as an extra Rider on another unit\'s bicycle (ASLRB D15.1, D15.8)';
    const room = bicycleSize(env, bicycle) === 1 ? 1 : 4;
    if (extraBicycleRiders(env, holder.id).length >= room) return `The bicycle carries no more SMC: ${room === 1 ? 'one machine carries two SMC' : 'a squad or HS bicycle carries ≤ four SMC'} (ASLRB D15.1, D15.8)`;
    if (swHeldBy(env.state, unit).length) return 'Bicyclists have no portage capacity: drop the SW first (ASLRB D15.82)';
    if (ms ? !ms.units.includes(unit) || !ms.units.includes(holder.id) : p.tags[T.moved] || holder.tags[T.moved]) return ms ? 'The SMC and the bicycle\'s Rider must be moving together' : 'The unit has already moved this phase';
    return null;
  }
  const here = b.loc.kind === 'held' ? b.loc.by === unit : locOf(env.state, b) === locOf(env.state, p);
  if (!here) return 'The bicycle is not in the unit\'s Location';
  const size = unitSize(env, p);
  if (size !== bicycleSize(env, bicycle)) return size !== null && size < bicycleSize(env, bicycle) ? 'A bicycle is not moved by a unit smaller than it can transport (ASLRB D15.4, D15.8)' : 'Each unit rides a bicycle counter of its own size (ASLRB D15.8)';
  if (swHeldBy(env.state, unit).some((w) => w.id !== bicycle)) return 'Bicyclists have no portage capacity: drop the SW first (ASLRB D15.82)';
  if (ms) {
    if (!ms.units.includes(unit)) return 'Finish moving the current stack first';
  } else if (p.tags[T.moved]) return 'The unit has already moved this phase';
  return null;
}

/** Why `unit` may not dismount its bicycle now (D15.8, D15.43), or null. */
export function dismountBicycleIllegal(env: QueryEnv, unit: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'A bicycle is dismounted only in the MPh (ASLRB D15.4, D15.8)';
  const p = env.state.pieces[unit];
  if (!p || !isBicyclist(env, unit)) return 'It rides no bicycle';
  if (p.side !== env.state.attacker) return 'Not your unit';
  const loc = locOf(env.state, p);
  if (loc && !inMelee(env, loc) && knownEnemyAt(env, loc, p.side).length) return 'A bicycle may not be dismounted in a Location with a Known enemy unit (ASLRB D15.43, D15.8)';
  const ms = moveState(env);
  if (ms && !ms.units.includes(unit)) return 'Finish moving the current stack first';
  return null;
}

/** Whether the step to `to` halves the bicyclists' MF (D15.81): along a road, not into shellholes or an entrenchment, nor up, nor in Mud/Snow. */
function halves(env: QueryEnv, from: string, to: string): boolean {
  const map = statics(env).map;
  if (!map.roadHexside?.(from, to)) return false;
  const t = terrainOf(env, to).id;
  if (t === 'shellholes') return false;
  if (fortCounters(env).some((c) => c.hex === to && (c.kind === 'foxhole' || c.kind === 'trench' || c.kind === 'ditch'))) return false;
  if (levelOf(env, to) > levelOf(env, from)) return false;
  const g = weatherOf(env).ground;
  const paved = (map.hex(to)?.features ?? []).includes('road:paved');
  if (g === 'mud' && !paved) return false;
  if ((g === 'snow' || g === 'deepSnow') && !plowedHexside(env, from, to)) return false;
  return true;
}

function mount(ctx: Ctx, unit: PieceId, bicycle: PieceId) {
  const b = ctx.state.pieces[bicycle]!;
  // An extra SMC Rider leaves the bicycle with the unit holding it (D15.1).
  if (b.loc.kind !== 'held') ctx.emit('piece.moved', { id: bicycle, loc: { kind: 'held', by: unit } });
  setTags(ctx, unit, { [BICYCLE]: bicycle });
  ctx.emit(BICYCLE_EVENT, { unit, bicycle, mounted: true });
}

export const aslBicyclesModule: RuleModule = {
  id: 'asl.bicycles',
  ref: 'ASLRB D15.8-D15.85',
  summary: 'Bicycles: SW ridden by Infantry along roads at half the MF, no Assault Movement, no portage, -1 to be hit.',
  install(r) {
    r.event<{ unit: PieceId; bicycle: PieceId; mounted: boolean }>({ type: BICYCLE_EVENT, apply() {} });

    r.action<BicycleAction & { type: 'move.mountBicycle' }>({
      type: 'move.mountBicycle',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const out: { type: 'move.mountBicycle'; unit: PieceId; bicycle: PieceId }[] = [];
        const bikes = Object.values(env.state.pieces).filter((p) => isBicycle(env, p.id)).sort(byId);
        if (!bikes.length) return [];
        for (const u of Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex').sort(byId))
          for (const b of bikes) if (!mountBicycleIllegal(env, u.id, b.id)) out.push({ type: 'move.mountBicycle', unit: u.id, bicycle: b.id });
        return out;
      },
      validate: (env, a) => mountBicycleIllegal(env, a.unit, a.bicycle),
      resolve: (ctx, a) => mount(ctx, a.unit, a.bicycle),
    });
    r.action<BicycleAction & { type: 'move.dismountBicycle' }>({
      type: 'move.dismountBicycle',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        return Object.values(env.state.pieces)
          .filter((p) => typeof p.tags[BICYCLE] === 'string' && !dismountBicycleIllegal(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'move.dismountBicycle' as const, unit: p.id }));
      },
      validate: (env, a) => dismountBicycleIllegal(env, a.unit),
      // The bicycle stays with the unit, portaged as one PP (D15.82): it may drop it.
      resolve(ctx, a) {
        const b = ctx.state.pieces[a.unit]!.tags[BICYCLE] as string;
        setTags(ctx, a.unit, { [BICYCLE]: null });
        ctx.emit(BICYCLE_EVENT, { unit: a.unit, bicycle: b, mounted: false });
      },
    });

    const anyRider = (env: QueryEnv, units: PieceId[]) => units.some((u) => isBicyclist(env, u));
    r.contribute({
      id: 'asl.bicycles.noAssault',
      query: 'move.cannotStart',
      ref: 'ASLRB D15.81',
      apply: (v, { units, assault }, env) => v ?? (assault && anyRider(env, units) ? 'Bicyclists may not use Assault Movement (ASLRB D15.81)' : null),
    });
    r.contribute({
      id: 'asl.bicycles.roads',
      query: 'move.stepIllegal',
      ref: 'ASLRB D15.81, D15.83',
      apply(v, { ms, to }, env) {
        if (v || ms.vehicle || !anyRider(env, ms.units) || !isGroundLoc(to)) return v;
        const from = ms.hex ?? ms.off;
        const hex = hexOfLoc(to);
        if (from && from !== hex && !statics(env).map.roadHexside?.(from, hex)) return 'Bicycles are ridden only across road hexsides (ASLRB D15.81): dismount first';
        if (knownEnemyAt(env, to, env.state.attacker).length) return 'A bicycle may not be ridden into a Known enemy unit\'s Location, nor Overrun (ASLRB D15.83)';
        return null;
      },
    });
    // D15.81: one MF bonus per level descended on a road, added to each mounted Rider's allowance as it enters.
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      const cur = moveState(ctx);
      if (!cur || cur.vehicle || !ms.from || !ms.hex || cur.hex !== ms.hex) return;
      if (!statics(ctx).map.roadHexside?.(ms.from, ms.hex)) return;
      const drop = levelOf(ctx, ms.from) - levelOf(ctx, ms.hex);
      const riders = cur.units.filter((u) => isBicyclist(ctx, u));
      if (drop <= 0 || !riders.length) return;
      ctx.emit('sk1.move.state', { state: { ...cur, allowance: { ...cur.allowance, ...Object.fromEntries(riders.map((u) => [u, (cur.allowance[u] ?? 0) + drop])) } } });
    });
    r.contribute({
      id: 'asl.bicycles.half',
      query: 'move.stepCost',
      layer: 550,
      ref: 'ASLRB D15.81',
      label: '½ MF along the road (bicycles, ASLRB D15.81)',
      when: ({ ms, to }, env) => !ms.vehicle && !!ms.hex && isGroundLoc(to) && ms.units.length > 0 && ms.units.every((u) => isBicyclist(env, u)) && halves(env, ms.hex, hexOfLoc(to)),
      apply: (v) => v / 2,
    });
    // D15.82: a ridden bicycle is no load; a bicyclist takes up no SW; nor does a unit smaller than a bicycle portage it.
    r.contribute({
      id: 'asl.bicycles.pp',
      query: 'sw.pp',
      ref: 'ASLRB D15.82',
      apply: (v, { sw }, env) => {
        const b = env.state.pieces[sw];
        return b && b.loc.kind === 'held' && isBicycle(env, sw) && env.state.pieces[b.loc.by]?.tags[BICYCLE] === sw ? 0 : v;
      },
    });
    r.contribute({
      id: 'asl.bicycles.recover',
      query: 'recover.illegal',
      ref: 'ASLRB D15.82',
      apply: (v, { unit, sw }, env) => {
        if (v) return v;
        if (isBicyclist(env, unit)) return 'Bicyclists have no portage capacity (ASLRB D15.82)';
        const p = env.state.pieces[unit];
        const size = p ? unitSize(env, p) : null;
        if (isBicycle(env, sw) && size !== null && size < bicycleSize(env, sw)) return 'A bicycle is not portaged by a unit smaller than it can transport (Q&A to D15.4 & D15.82)';
        return null;
      },
    });
    // D15.82 "(like motorcycles) they cannot be moved during the APh".
    r.contribute({
      id: 'asl.bicycles.noAdvance',
      query: 'advance.illegal',
      ref: 'ASLRB D15.4, D15.82',
      apply: (v, { units }, env) => v ?? (units.some((u) => swHeldBy(env.state, u).some((w) => isBicycle(env, w.id))) ? 'A bicycle does not move in the APh: drop it to advance (ASLRB D15.4, D15.82)' : null),
    });
    // D15.85: -1 to fire at a mounted bicyclist.
    r.contribute({
      id: 'asl.bicycles.targetDrm',
      query: 'fire.unitDrm',
      ref: 'ASLRB D15.85',
      label: '-1 vs Bicyclist (ASLRB D15.85)',
      when: ({ unit, attack }, env) => !attack.mine && isBicyclist(env, unit),
      apply: (v) => v - 1,
    });
    // D15.6 (kept by D15.8): Riders mounted on cycles may not attack on the IFT or CCT.
    r.contribute({
      id: 'asl.bicycles.noFire',
      query: 'fire.illegal',
      ref: 'ASLRB D15.6, D15.8',
      apply: (v, { decl }, env) => v ?? (decl.units.some((u) => isBicyclist(env, u)) ? 'Riders mounted on bicycles may not attack: dismount first (ASLRB D15.6, D15.8)' : null),
    });
    r.contribute({ id: 'asl.bicycles.noCc', query: 'cc.mayAttack', ref: 'ASLRB D15.6, D15.8', apply: (v, { unit }, env) => v && !isBicyclist(env, unit) });
    // A11.15 "[EXC: bicyclists]", A11.71: not locked in Melee; it may ride out in its next MPh.
    r.contribute({ id: 'asl.bicycles.meleeFree', query: 'move.meleeFree', ref: 'ASLRB A11.15, A11.71', apply: (v, { unit }, env) => v || isBicyclist(env, unit) });
    // D15.1: the Riders of one bicycle ride it together.
    r.contribute({
      id: 'asl.bicycles.together',
      query: 'move.cannotStart',
      ref: 'ASLRB D15.1, D15.8',
      apply(v, { units }, env) {
        if (v) return v;
        for (const u of units) {
          const host = bicycleHost(env, u);
          if (host && !units.includes(host.id)) return `${u} rides the bicycle ${host.id} holds: they move together, or ${u} dismounts first (ASLRB D15.1, D15.8)`;
          const left = extraBicycleRiders(env, u).filter((x) => !units.includes(x.id));
          if (left.length) return `${left.map((x) => x.id).join(', ')} ride${left.length === 1 ? 's' : ''} ${u}'s bicycle: they move together, or dismount first (ASLRB D15.1, D15.8)`;
        }
        return null;
      },
    });
    // ...and are offered as one start.
    r.contribute({
      id: 'asl.bicycles.startCompanions',
      query: 'move.startCompanions',
      ref: 'ASLRB D15.1, D15.8',
      apply(v, { unit }, env) {
        const host = bicycleHost(env, unit)?.id ?? (extraBicycleRiders(env, unit).length ? unit : null);
        if (!host) return v;
        return [...new Set([...v, host, ...extraBicycleRiders(env, host).map((p) => p.id)])].filter((u) => u !== unit).sort();
      },
    });
    // D15.44 (kept by D15.8): a mounted squad Deployed (or Replaced by two HS): its bicycle becomes a HS bicycle and the
    // other HS gets one of its own, still mounted. Both HS carry the squad's tag after the split.
    r.afterAction({
      id: 'asl.bicycles.deployed',
      run(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => typeof x.tags[BICYCLE] === 'string' && x.loc.kind === 'hex' && mmc(ctx, x)?.kind === 'hs').sort(byId)) {
          const b = ctx.state.pieces[p.tags[BICYCLE] as string];
          if (!b || b.loc.kind !== 'held' || b.loc.by === p.id) continue;
          const holder = ctx.state.pieces[b.loc.by];
          if (!holder || mmc(ctx, holder)?.kind !== 'hs' || holder.tags[BICYCLE] !== b.id || locOf(ctx.state, holder) !== locOf(ctx.state, p)) continue;
          const hsDef = Object.values(statics(ctx).counters).filter((c) => c.kind === 'sw' && (c as SwDef).bicycle?.size === 2).map((c) => c.id).sort()[0];
          if (!hsDef) continue;
          if (bicycleSize(ctx, b.id) !== 2) ctx.emit('piece.replaced', { id: b.id, defId: hsDef, from: b.defId, reason: 'deploy' });
          const id = freshId(ctx, `${b.id}.d`);
          ctx.emit('piece.created', { piece: { id, defId: hsDef, side: p.side, loc: { kind: 'held', by: p.id }, tags: {} } });
          setTags(ctx, p.id, { [BICYCLE]: id });
          ctx.emit(BICYCLE_EVENT, { unit: p.id, bicycle: id, mounted: true });
        }
      },
    });
    // A broken bicyclist no longer rides it; nor one that has let go of its bicycle.
    r.afterAction({
      id: 'asl.bicycles.after',
      run(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => typeof x.tags[BICYCLE] === 'string').sort(byId))
          if (p.loc.kind !== 'hex' || isBroken(p) || !isBicyclist(ctx, p.id)) setTags(ctx, p.id, { [BICYCLE]: null });
      },
    });
  },
};
