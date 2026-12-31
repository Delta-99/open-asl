import type { Action, HexId, Piece, PieceId, QueryEnv } from '@asl/engine';
import { BICYCLE, locOf, afvRidersOf, cycleRiders, cycleSize, mpText, riderMfUsed, type MoveState, hexNamer, isMotorcycle, statics, defOf, isBicycle, isHalftrackLike, isMotorcycleDef, isVehicleDef, moveState, swHeldBy, passengersCe, passengersOf, pieceLabel, riderCapacity, smc, vehicle } from '@asl/rules';
import { t } from '../i18n';

/*
 * Riders (ASLRB D6.2-D6.24) in the interface: the "Ride" entry of a moving Infantry stack beside each friendly AFV in its
 * Location that can carry Riders, greyed with the engine's reason when it may not (the date, the class, the room, the
 * woods), and the Riders' and Passengers' rows of a vehicle's stack card.
 */

export interface RideEntry {
  vehicle: PieceId;
  label: string;
  disabled: string | null;
  hint: string;
}

/**
 * The "Ride <AFV>" entries of the moving stack (D6.2, D6.4): one per friendly armored vehicle in its hex that has a Rider
 * class; `check` is the engine's validation of `move.ride` (its reason greys the entry).
 */
export function rideEntries(env: QueryEnv, hex: HexId, side: string, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): RideEntry[] {
  const ms = moveState(env);
  if (!ms || ms.vehicle) return [];
  const out: RideEntry[] = [];
  for (const v of Object.values(env.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (v.side !== side || v.loc.kind !== 'hex' || v.loc.hex !== hex || v.tags['wreck']) continue;
    const d = defOf(env, v);
    if (!isVehicleDef(d) || d.unarmored || !d.riders) continue;
    const why = check({ type: 'move.ride', vehicle: v.id });
    out.push({
      vehicle: v.id,
      label: t('game.riders.ride', { vehicle: pieceLabel(env, v).replace(/^\S+ /, '') }),
      disabled: why,
      hint: t('game.riders.rideHint', { pp: String(riderCapacity(env, v.id)) }),
    });
  }
  return out;
}

/**
 * The "Mount <motorcycle>" entries of the moving stack (ASLRB D15.1-D15.41): one per friendly motorcycle in its hex, greyed
 * with the engine's reason when it may not (capacity, SW, the mover's size, MF left); `check` validates `move.mountCycle`.
 */
export function mountCycleEntries(env: QueryEnv, hex: HexId, side: string, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): RideEntry[] {
  const ms = moveState(env);
  if (!ms || ms.vehicle) return [];
  const out: RideEntry[] = [];
  for (const v of Object.values(env.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (v.side !== side || v.loc.kind !== 'hex' || v.loc.hex !== hex || v.tags['wreck']) continue;
    const d = defOf(env, v);
    if (!isMotorcycleDef(d)) continue;
    const why = check({ type: 'move.mountCycle', cycle: v.id });
    out.push({
      vehicle: v.id,
      label: t('game.cycles.mount', { vehicle: cycleName(env, v) }),
      disabled: why,
      hint: t(d.motorcycle?.sidecar ? 'game.cycles.mountSidecarHint' : 'game.cycles.mountHint', { quarter: mpText(Number(d.mp / 4)) }),
    });
  }
  return out;
}

/** A motorcycle counter named with its size (D15.1: squad, HS or single machine), so two counters in a hex read apart. */
const cycleName = (env: QueryEnv, v: Piece): string => t('game.cycles.named', { vehicle: pieceLabel(env, v).replace(/^\S+ /, ''), size: t(`game.cycles.size${cycleSize(env, v.id)}` as never) });

/**
 * The move panel's line for a moving motorcycle: how many of its Riders' four basic MF are left (ASLRB D15.41: one per ¼ of
 * its MP spent, FRU, after any spent before mounting), and the MP that ¼ is. Null for any other mover.
 */
export function cycleBasicMfLine(env: QueryEnv, ms: MoveState): string | null {
  const id = ms.units[0];
  if (!ms.vehicle || !id || !isMotorcycle(env, id) || !cycleRiders(env, id).length) return null;
  const d = vehicle(env, env.state.pieces[id]!);
  if (!d) return null;
  const left = Math.max(0, 4 - riderMfUsed(env, id, ms.spent[id] ?? 0));
  return t('game.cycles.basicMf', { left: String(left), quarter: mpText(d.mp / 4) });
}

export interface PushCycleEntry {
  vehicle: PieceId;
  label: string;
  hint: string;
  /** The engine's reason when no hex is open to the push. */
  disabled: string | null;
  targets: { to: HexId; label: string; disabled: string | null }[];
}

/**
 * The "Push <motorcycle>" groups of the moving Infantry stack (ASLRB D15.4): one per unmounted friendly motorcycle in its hex,
 * with one "into <hex>" entry per adjacent hex, each greyed with the engine's reason; `check` validates `move.pushCycle`.
 */
export function pushCycleEntries(env: QueryEnv, hex: HexId, side: string, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): PushCycleEntry[] {
  const ms = moveState(env);
  if (!ms || ms.vehicle) return [];
  const name = hexNamer(env);
  const out: PushCycleEntry[] = [];
  for (const v of Object.values(env.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (v.side !== side || v.loc.kind !== 'hex' || v.loc.hex !== hex || v.tags['wreck']) continue;
    const d = defOf(env, v);
    if (!isMotorcycleDef(d) || cycleRiders(env, v.id).length) continue;
    const targets = statics(env).map.neighbors(hex).map((to) => ({ to, label: t('game.cycles.pushInto', { hex: name(to) }), disabled: check({ type: 'move.pushCycle', cycle: v.id, to } as never) }));
    out.push({
      vehicle: v.id,
      label: t('game.cycles.push', { vehicle: cycleName(env, v) }),
      hint: t('game.cycles.pushHint', { m: String(d.motorcycle?.m ?? '') }),
      disabled: targets.every((x) => x.disabled) ? (targets[0]?.disabled ?? null) : null,
      targets,
    });
  }
  return out;
}

export interface CycleHexEntry {
  action: { type: string } & Record<string, unknown>;
  label: string;
  disabled: string | null;
  hint: string;
}

/**
 * The motorcycle counter entries of a hex between moves (ASLRB D15.44): in the MPh "Ride alone" for each SMC Riding a MMC
 * counter and "Recombine" for each pair of unmounted counters of one type; in the RPh "Recombine Riders" for each pair of HS
 * counters carrying a HS (with the Location's first leader able to permit it). Each greyed with the engine's reason; pairs the
 * rules never allow (different types, too large) are left out.
 */
export function cycleHexEntries(env: QueryEnv, side: string, hex: HexId, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): CycleHexEntry[] {
  const phase = env.state.phase;
  if ((phase !== 'MPh' && phase !== 'RPh') || (phase === 'MPh' && env.state.attacker !== side)) return [];
  const here = Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && p.loc.hex === hex && isMotorcycle(env, p.id) && !p.tags['wreck'])
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  if (!here.length) return [];
  const short = (id: PieceId) => pieceLabel(env, env.state.pieces[id]!).replace(/^\S+ /, '');
  const sidecar = (id: PieceId) => !!(defOf(env, env.state.pieces[id]!) as { motorcycle?: { sidecar?: boolean } }).motorcycle?.sidecar;
  const out: CycleHexEntry[] = [];
  const push = (action: CycleHexEntry['action'], label: string, hint: string) => out.push({ action, label, disabled: check(action as never), hint });
  if (phase === 'MPh' && !moveState(env)) {
    for (const c of here.filter((p) => cycleSize(env, p.id) > 1))
      for (const u of cycleRiders(env, c.id).filter((p) => !!smc(env, p)))
        push({ type: 'move.splitCycle', cycle: c.id, unit: u.id }, t('game.cycles.split', { unit: short(u.id) }), t('game.cycles.splitHint'));
    const free = here.filter((p) => !cycleRiders(env, p.id).length);
    for (let i = 0; i < free.length; i++)
      for (let j = i + 1; j < free.length; j++) {
        const [a, b] = [free[i]!.id, free[j]!.id];
        if (sidecar(a) !== sidecar(b) || cycleSize(env, a) + cycleSize(env, b) > 3) continue;
        push({ type: 'cycle.recombine', cycles: [a, b] }, t('game.cycles.recombine', { a: short(a), b: short(b) }), t('game.cycles.recombineHint'));
      }
  }
  if (phase === 'RPh') {
    const hs = here.filter((p) => cycleSize(env, p.id) === 2 && cycleRiders(env, p.id).length);
    for (let i = 0; i < hs.length; i++)
      for (let j = i + 1; j < hs.length; j++) {
        const cycles = [hs[i]!.id, hs[j]!.id];
        if (sidecar(cycles[0]!) !== sidecar(cycles[1]!)) continue;
        const base = { type: 'cycle.ridersRecombine', cycles };
        const leader = check(base as never)
          ? Object.values(env.state.pieces)
              .filter((p) => p.side === side)
              .map((p) => p.id)
              .sort()
              .find((l) => !check({ ...base, leader: l } as never))
          : undefined;
        push(leader ? { ...base, leader } : base, t('game.cycles.ridersRecombine', { a: short(cycles[0]!), b: short(cycles[1]!) }), t('game.cycles.ridersRecombineHint'));
      }
  }
  return out;
}

export interface BicycleEntry {
  action: { type: 'move.mountBicycle'; unit: PieceId; bicycle: PieceId } | { type: 'move.dismountBicycle'; unit: PieceId };
  label: string;
  disabled: string | null;
  hint: string;
}

/**
 * The "Mount bicycle" / "Dismount bicycle" entries of `units` (ASLRB D15.8-D15.82): a mounted unit is offered to dismount;
 * another unit a bicycle it holds or one lying in its Location, greyed with the engine's reason (its size, its SW).
 */
export function bicycleEntries(env: QueryEnv, units: PieceId[], check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): BicycleEntry[] {
  const out: BicycleEntry[] = [];
  for (const u of units) {
    const p = env.state.pieces[u];
    if (!p || p.loc.kind !== 'hex') continue;
    const name = pieceLabel(env, p).replace(/^\S+ /, '');
    if (typeof p.tags[BICYCLE] === 'string') {
      const action = { type: 'move.dismountBicycle' as const, unit: u };
      out.push({ action, label: t('game.bicycles.dismount', { unit: name }), disabled: check(action), hint: t('game.bicycles.dismountHint') });
      continue;
    }
    const here = Object.values(env.state.pieces).filter((w) => isBicycle(env, w.id) && w.loc.kind === 'hex' && p.loc.kind === 'hex' && w.loc.hex === p.loc.hex && (w.loc.level ?? 0) === (p.loc.level ?? 0));
    const held = swHeldBy(env.state, u).filter((w) => isBicycle(env, w.id));
    // A SMC may ride as an extra Rider on a bicycle another unit of its Location rides (ASLRB D15.1, D15.8).
    const ridden = smc(env, p) ? Object.values(env.state.pieces).filter((w) => isBicycle(env, w.id) && w.loc.kind === 'held' && w.loc.by !== u && env.state.pieces[w.loc.by]?.tags[BICYCLE] === w.id && locOf(env.state, env.state.pieces[w.loc.by]!) === locOf(env.state, p)) : [];
    for (const b of [...held, ...here, ...ridden].sort((a, b) => (a.id < b.id ? -1 : 1))) {
      const action = { type: 'move.mountBicycle' as const, unit: u, bicycle: b.id };
      out.push({ action, label: t('game.bicycles.mount', { unit: name }), disabled: check(action), hint: t('game.bicycles.mountHint') });
    }
  }
  return out;
}

/**
 * The stack card's note of a vehicle's Passengers ("Passengers: 4-6-7, 9-1 · CE"), or null with none; an armored halftrack's
 * or Carrier's say whether they are CE or BU (D6.62, D6.84).
 */
export function passengersNote(env: QueryEnv, v: Piece): string | null {
  const ps = passengersOf(env, v.id);
  if (!ps.length) return null;
  const units = ps.map((p) => pieceLabel(env, p)).join(', ');
  if (!isHalftrackLike(vehicle(env, v))) return t('game.passengers.aboard', { units });
  return t(passengersCe(env, v) ? 'game.passengers.aboardCe' : 'game.passengers.aboardBu', { units });
}

/** The stack card's note of a vehicle's Riders ("Riders: 4-6-7, 9-1"), or null with none. */
export function ridersNote(env: QueryEnv, v: Piece): string | null {
  const rs = afvRidersOf(env, v.id);
  return rs.length ? t('game.riders.aboard', { units: rs.map((p) => pieceLabel(env, p)).join(', ') }) : null;
}
