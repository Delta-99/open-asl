import type { Action, Ctx, Decision, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { locOf } from '../common/location';
import type { VehicleDef } from '../common/statics';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { moveState } from '../sk1/movement';
import { T, isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { mergeHalfSquads } from '../sk1/setupDeploy';
import { T3, inMotion, isWreck, vehicle } from '../sk3/status';
import { cycleOf, cycleRiders, isMotorcycle } from './cycles';
import { ASL_DEPLOY_MODULE, recombinesWithoutLeader, squadOf, type AslRecombinedEvent } from './deploy';

/*
 * Motorcycle counter sizes (ASLRB D15.44, D15.52, D15.53). A motorcycle counter carries one size of MMC (D15.1: a squad
 * counter a squad, a HS counter a HS or crew, a single machine SMC only) plus extra SMC; these rules keep each counter the size
 * of its Riders.
 * - D15.52 "Any excess motorcycle capacity caused by the elimination/Reduction of the motorcyclist is removed by substituting
 *   the correct size Motorcycle counter for its current Rider": after every action, a counter larger than its MMC Rider
 *   (a squad Reduced to a HS, the MMC eliminated leaving SMC) becomes the size it carries (`piece.replaced`).
 * - D15.53 "If a MMC motorcycle has two Riders (a MMC and a SMC) and the MMC breaks while the SMC does not, the MMC
 *   Motorcycle counter can be augmented by a single machine counter to accommodate the split", and its EX: the broken HS
 *   Bails Out, "a HS cycle counter will remain in the hex", the leader "remains mounted ... on a SMC cycle counter still in
 *   Motion". When the MMC leaves alive (Bail Out, dismount) while SMC stay aboard, the counter keeps the SMC (and its move,
 *   Motion and VCA) as a single machine, and a new counter of the MMC's size is placed unmounted in the Location.
 * - D15.44 "If a squad on a Motorcycle counter Deploys (or is Replaced by its two HS; A19.13), that counter is flipped to its
 *   HS side and another HS Motorcycle counter is placed to accommodate the other HS": a squad Riding a counter Deploys in the
 *   RPh as on foot (A1.31, a leader Riding in its Location directing; `deploy.aboardInLocation`); a second MMC aboard one counter gets its
 *   own counter of its size; SMC beyond a single machine's capacity (two, three on a sidecar) get further single machines
 *   ("immediately to accommodate combat losses").
 * - D15.44 "A SMC may create a single machine counter from any MMC Motorcycle counter at any time during the MPh in order to
 *   move separately from the MMC counter": `move.splitCycle` {cycle, unit}, while that counter is not moving.
 * - D15.44 "Motorcycles of the same type may Recombine into larger capacity counters whenever the proper number occupy the
 *   same Location while unmounted": `cycle.recombine` {cycles} in the MPh between moves, two unmounted stopped counters of
 *   the same type (cycle or sidecar) and nationality whose machines make at most a squad counter (1+1 a HS counter, 1+2 a
 *   squad counter); "or whenever their Riders are eligible to Recombine into squads (A1.32)": `cycle.ridersRecombine`
 *   {cycles, leader?} in the RPh, two HS counters each carrying one HS that may Recombine (A1.32: same counter, Good Order,
 *   their sole RPh action, a Good Order leader in the Location or Riding either unless none is needed), becoming one squad on
 *   one squad counter with the other's SMC Riders.
 * The counter of a size is the same-type counter of the same nationality in the counter catalog (VASL x.cycle1-3,
 * x.sidecar1-3).
 */

/** Lasting piece tag on a motorcycle: the MMC Riding it as of the last action (D15.53: whether it left alive). */
export const CYCLE_MMC = 'cycleMmc';
export const CYCLE_RESIZED_EVENT = 'asl.cycles.resized';
export interface CycleResizedEvent {
  cycle: PieceId;
  from: number;
  to: number;
  /** A counter placed for some of its Riders (or for the MMC that left), with its size. */
  created?: { id: PieceId; size: number; riders: PieceId[] }[];
}
export type CycleSplitAction = Action & { type: 'move.splitCycle'; cycle: PieceId; unit: PieceId };
export type CycleRecombineAction = Action & { type: 'cycle.recombine'; cycles: PieceId[] };
export type CycleRidersRecombineAction = Action & { type: 'cycle.ridersRecombine'; cycles: PieceId[]; leader?: PieceId };

const defOfCycle = (env: QueryEnv, id: PieceId): VehicleDef | undefined => vehicle(env, pieceOf(env, id)) ?? undefined;
export const cycleSize = (env: QueryEnv, id: PieceId): number => defOfCycle(env, id)?.motorcycle?.size ?? 3;
const isSidecar = (env: QueryEnv, id: PieceId): boolean => !!defOfCycle(env, id)?.motorcycle?.sidecar;
/** The counter size a MMC needs (D15.1): 3 a squad, 2 a HS or crew; 1 for none (SMC only). */
const mmcSize = (env: QueryEnv, p: Piece | undefined): number => {
  const m = p ? mmc(env, p) : null;
  return !m ? 1 : m.kind === 'squad' ? 3 : 2;
};

/** The same-type counter (cycle or sidecar) of `like`'s nationality in size `size`, or null (D15.44, D15.52). */
export function cycleCounterOf(env: QueryEnv, like: PieceId, size: number): string | null {
  const d = defOfCycle(env, like);
  if (!d?.motorcycle) return null;
  const sidecar = !!d.motorcycle.sidecar;
  const all = Object.values(statics(env).counters) as unknown as (VehicleDef & { id: string })[];
  const found = all.filter((c) => c.kind === 'vehicle' && c.motorcycle && !!c.motorcycle.sidecar === sidecar && c.motorcycle.size === size && c.nationality === d.nationality).sort((a, b) => (a.id < b.id ? -1 : 1));
  return found[0]?.id ?? null;
}

const freshId = (env: QueryEnv, base: PieceId, taken: Set<string>): PieceId => {
  for (let i = 1; ; i++) {
    const id = `${base}.m${i}`;
    if (!env.state.pieces[id] && !taken.has(id)) {
      taken.add(id);
      return id;
    }
  }
};

/** Places a new counter of `size` beside `from` (its Location, VCA, Motion and this MPh's records), with `riders` aboard. */
function placeCounter(ctx: Ctx, from: PieceId, size: number, riders: PieceId[], taken: Set<string>, unmounted = false): { id: PieceId; size: number; riders: PieceId[] } | null {
  const defId = cycleCounterOf(ctx, from, size);
  const f = ctx.state.pieces[from];
  if (!defId || !f || f.loc.kind !== 'hex') return null;
  const id = freshId(ctx, from, taken);
  const tags = { ...f.tags };
  delete tags[CYCLE_MMC];
  // A counter left unmounted by a MMC that Bailed Out is stopped where it is (D15.53 EX: "a HS cycle counter will remain").
  if (unmounted) delete tags[T3.motion];
  ctx.emit('piece.created', { piece: { id, defId, side: f.side, loc: { ...f.loc }, tags } });
  for (const u of [...riders].sort()) ctx.emit('piece.moved', { id: u, loc: { kind: 'aboard', by: id, as: 'rider' } });
  return { id, size, riders: [...riders].sort() };
}

function resize(ctx: Ctx, id: PieceId, size: number) {
  const defId = cycleCounterOf(ctx, id, size);
  const p = ctx.state.pieces[id];
  if (!defId || !p || p.defId === defId) return false;
  ctx.emit('piece.replaced', { id, defId, from: p.defId, reason: 'cycle' });
  return true;
}

/** After every action: each motorcycle counter the size of its Riders (D15.44, D15.52, D15.53). */
function fitCounters(ctx: Ctx) {
  const taken = new Set<string>();
  const cycles = Object.values(ctx.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && isMotorcycle(ctx, p.id) && !isWreck(p))
    .sort(byId);
  for (const c of cycles) {
    const riders = cycleRiders(ctx, c.id).sort(byId);
    const prev = c.tags[CYCLE_MMC] as PieceId | undefined;
    const mmcs = riders.filter((p) => !!mmc(ctx, p));
    const smcs = riders.filter((p) => !!smc(ctx, p));
    const before = cycleSize(ctx, c.id);
    const created: { id: PieceId; size: number; riders: PieceId[] }[] = [];
    // A second MMC aboard (a squad Deployed or Replaced by two HS): its own counter of its size.
    for (const extra of mmcs.slice(1)) {
      const n = placeCounter(ctx, c.id, mmcSize(ctx, extra), [extra.id], taken);
      if (n) created.push(n);
    }
    const keep = mmcs[0];
    // The MMC left alive while SMC stay aboard: a counter of its size stays with it, unmounted (D15.53 EX).
    const left = prev && !keep && smcs.length ? ctx.state.pieces[prev] : undefined;
    if (left && left.loc.kind === 'hex' && locOf(ctx.state, left) === locOf(ctx.state, c)) {
      const n = placeCounter(ctx, c.id, mmcSize(ctx, left), [], taken, true);
      if (n) created.push(n);
    }
    let want = keep ? mmcSize(ctx, keep) : smcs.length ? 1 : before;
    // A Rider grown by Recombination: the counter takes in an unmounted same-type counter of its Location.
    if (want > before) {
      const mate = Object.values(ctx.state.pieces)
        .filter((p) => p.id !== c.id && p.loc.kind === 'hex' && locOf(ctx.state, p) === locOf(ctx.state, c) && isMotorcycle(ctx, p.id) && !isWreck(p) && !cycleRiders(ctx, p.id).length && isSidecar(ctx, p.id) === isSidecar(ctx, c.id) && cycleSize(ctx, p.id) + before >= want)
        .sort(byId)[0];
      if (mate) ctx.emit('piece.eliminated', { id: mate.id, reason: 'Recombined into a larger motorcycle counter (ASLRB D15.44)' });
      else want = before;
    }
    // SMC beyond a single machine's capacity (two, three on a sidecar) get further single machines.
    if (want === 1) {
      const cap = isSidecar(ctx, c.id) ? 3 : 2;
      const over = smcs.slice(cap).map((p) => p.id);
      for (let i = 0; i < over.length; i += cap) {
        const n = placeCounter(ctx, c.id, 1, over.slice(i, i + cap), taken);
        if (n) created.push(n);
      }
    }
    const changed = want !== before && resize(ctx, c.id, want);
    if (changed || created.length) ctx.emit(CYCLE_RESIZED_EVENT, { cycle: c.id, from: before, to: changed ? want : before, ...(created.length ? { created } : {}) } satisfies CycleResizedEvent);
    const now = cycleRiders(ctx, c.id).find((p) => !!mmc(ctx, p))?.id ?? null;
    if ((ctx.state.pieces[c.id]?.tags[CYCLE_MMC] ?? null) !== now) setTags(ctx, c.id, { [CYCLE_MMC]: now });
    for (const n of created) {
      const m = cycleRiders(ctx, n.id).find((p) => !!mmc(ctx, p))?.id ?? null;
      setTags(ctx, n.id, { [CYCLE_MMC]: m });
    }
  }
}

/** Why SMC `unit` may not take a single machine counter of its own from motorcycle `cycleId` now (D15.44), or null. */
export function splitCycleIllegal(env: QueryEnv, cycleId: PieceId, unit: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'A SMC takes a single machine counter of its own during the MPh (ASLRB D15.44)';
  const c = env.state.pieces[cycleId];
  if (!c || !isMotorcycle(env, cycleId) || c.side !== env.state.attacker) return 'Not one of your motorcycles';
  if (cycleSize(env, cycleId) === 1) return 'It is a single machine already (ASLRB D15.44)';
  const u = env.state.pieces[unit];
  if (!u || !smc(env, u) || u.loc.kind !== 'aboard' || u.loc.by !== cycleId) return 'Only a SMC Riding it takes a single machine of its own (ASLRB D15.44)';
  if (isBroken(u)) return 'A broken SMC does not ride on';
  const ms = moveState(env);
  if (ms && ms.units.includes(cycleId)) return 'Not while the motorcycle is moving: before it moves or once its move is over';
  if (!cycleCounterOf(env, cycleId, 1)) return 'No single machine counter of that type';
  return null;
}

const unmountedStopped = (env: QueryEnv, p: Piece) => p.loc.kind === 'hex' && isMotorcycle(env, p.id) && !isWreck(p) && !inMotion(p) && !cycleRiders(env, p.id).length;

/** Why unmounted motorcycles `ids` may not Recombine now (D15.44), or null. */
export function recombineCyclesIllegal(env: QueryEnv, ids: PieceId[]): string | null {
  if (env.state.phase !== 'MPh') return 'Unmounted motorcycles Recombine in the MPh, between moves (ASLRB D15.44)';
  if (moveState(env)) return 'Finish moving the current stack first';
  if (ids.length !== 2 || ids[0] === ids[1]) return 'Two motorcycle counters Recombine';
  const ps = ids.map((id) => env.state.pieces[id]);
  if (ps.some((p) => !p || p.side !== env.state.attacker || !isMotorcycle(env, p.id))) return 'Not your motorcycles';
  const [a, b] = ps as [Piece, Piece];
  if (!unmountedStopped(env, a) || !unmountedStopped(env, b)) return 'Only unmounted, stopped motorcycles Recombine (ASLRB D15.44)';
  if (locOf(env.state, a) !== locOf(env.state, b)) return 'Not in the same Location (ASLRB D15.44)';
  if (isSidecar(env, a.id) !== isSidecar(env, b.id) || defOfCycle(env, a.id)?.nationality !== defOfCycle(env, b.id)?.nationality) return 'Only motorcycles of the same type Recombine (ASLRB D15.44)';
  const total = cycleSize(env, a.id) + cycleSize(env, b.id);
  if (total > 3) return 'No counter carries more than a squad: these make more than one (ASLRB D15.1, D15.44)';
  if (!cycleCounterOf(env, a.id, total)) return 'No counter of that size and type';
  return null;
}

const rphSide = (env: QueryEnv, d: Decision): SideId => (d.data?.['side'] as SideId | undefined) ?? env.state.attacker;

/** Why the HS Riding motorcycles `ids` may not Recombine into a squad on one squad counter now (D15.44, A1.32), or null. */
export function ridersRecombineIllegal(env: QueryEnv, side: SideId, ids: PieceId[], leader?: PieceId): string | null {
  if (env.state.phase !== 'RPh') return 'Only in the Rally Phase (ASLRB A1.32)';
  if (ids.length !== 2 || ids[0] === ids[1]) return 'Two motorcycle counters Recombine';
  const ps = ids.map((id) => env.state.pieces[id]);
  if (ps.some((p) => !p || p.side !== side || !isMotorcycle(env, p.id))) return 'Not your motorcycles';
  const [a, b] = ps as [Piece, Piece];
  if (a.loc.kind !== 'hex' || locOf(env.state, a) !== locOf(env.state, b)) return 'Not in the same Location (ASLRB D15.44)';
  if (isSidecar(env, a.id) !== isSidecar(env, b.id) || cycleSize(env, a.id) !== 2 || cycleSize(env, b.id) !== 2) return 'Two HS counters of the same type Recombine into a squad counter (ASLRB D15.44)';
  if (!cycleCounterOf(env, a.id, 3)) return 'No squad counter of that type';
  const hs = ids.map((id) => cycleRiders(env, id).filter((p) => !!mmc(env, p)));
  if (hs.some((h) => h.length !== 1 || mmc(env, h[0]!)!.kind !== 'hs')) return 'Each must carry one HS (ASLRB D15.44, A1.32)';
  const [x, y] = [hs[0]![0]!, hs[1]![0]!];
  if (x.defId !== y.defId) return 'Different Class or type: only half-squads of the same Class and type Recombine (ASLRB A1.32)';
  if (!squadOf(env, x.defId)) return 'No squad of that Class and type to Recombine into (ASLRB A1.3)';
  for (const p of [x, y]) {
    if (!isGoodOrder(env, p) || isPinned(p)) return 'Both half-squads must be in Good Order (ASLRB A1.32)';
    if (p.tags[T.rphAction] !== undefined) return 'Recombining must be their sole action in the RPh (ASLRB A1.32)';
  }
  const smcCount = ids.flatMap((id) => cycleRiders(env, id)).filter((p) => !!smc(env, p)).length;
  if (smcCount > 4) return 'A squad counter carries ≤ 4 SMC (ASLRB D15.1)';
  if (recombinesWithoutLeader(env, [x.id, y.id]) && !leader) return null;
  const loc = locOf(env.state, a)!;
  const leaders = Object.values(env.state.pieces)
    .filter((p) => p.side === side && !!smc(env, p) && isGoodOrder(env, p) && !isPinned(p) && (p.tags[T.rphAction] === undefined || p.tags[T.rphAction] === 'recombine'))
    .filter((p) => (p.loc.kind === 'hex' && locOf(env.state, p) === loc) || (p.loc.kind === 'aboard' && env.state.pieces[p.loc.by] && locOf(env.state, env.state.pieces[p.loc.by]!) === loc))
    .sort(byId);
  if (!leaders.length) return 'No Good Order leader in the Location (ASLRB A1.32)';
  if (leader && !leaders.some((l) => l.id === leader)) return 'That leader is not a Good Order leader in their Location (ASLRB A1.32)';
  if (!leader) return 'Name the leader who permits it (ASLRB A1.32)';
  return null;
}

export const aslCycleCountersModule: RuleModule = {
  id: 'asl.cycleCounters',
  ref: 'ASLRB D15.44, D15.52, D15.53',
  summary: 'Motorcycle counters the size of their Riders: Casualty Reduction, splits, single machines for SMC, Recombination.',
  requires: ['asl.cycles', ASL_DEPLOY_MODULE],
  install(r) {
    r.event<CycleResizedEvent>({ type: CYCLE_RESIZED_EVENT, apply() {} });
    r.afterAction({ id: 'asl.cycleCounters.fit', priority: 5, run: (ctx) => fitCounters(ctx) });
    // D15.44 "If a squad on a Motorcycle counter Deploys": its Riders stand in the counter's Location for A1.31 (a leader
    // Riding there directs it); the second HS gets its own counter after the action (`fitCounters`).
    r.contribute({ id: 'asl.cycleCounters.deploy', query: 'deploy.aboardInLocation', ref: 'ASLRB D15.44, A1.31', apply: (v, { unit }, env) => v || !!cycleOf(env, unit) });

    r.action<CycleSplitAction>({
      type: 'move.splitCycle',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const out: CycleSplitAction[] = [];
        for (const c of Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex' && isMotorcycle(env, p.id)).sort(byId))
          for (const u of cycleRiders(env, c.id).sort(byId)) if (!splitCycleIllegal(env, c.id, u.id)) out.push({ type: 'move.splitCycle', cycle: c.id, unit: u.id } as CycleSplitAction);
        return out;
      },
      validate: (env, a) => splitCycleIllegal(env, a.cycle, a.unit),
      resolve(ctx, a) {
        const n = placeCounter(ctx, a.cycle, 1, [a.unit], new Set());
        if (n) {
          setTags(ctx, n.id, { [CYCLE_MMC]: null });
          ctx.emit(CYCLE_RESIZED_EVENT, { cycle: a.cycle, from: cycleSize(ctx, a.cycle), to: cycleSize(ctx, a.cycle), created: [n] } satisfies CycleResizedEvent);
        }
      },
    });

    r.action<CycleRecombineAction>({
      type: 'cycle.recombine',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        const cs = Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && unmountedStopped(env, p)).sort(byId);
        const out: CycleRecombineAction[] = [];
        for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (!recombineCyclesIllegal(env, [cs[i]!.id, cs[j]!.id])) out.push({ type: 'cycle.recombine', cycles: [cs[i]!.id, cs[j]!.id] } as CycleRecombineAction);
        return out;
      },
      validate: (env, a) => recombineCyclesIllegal(env, a.cycles),
      resolve(ctx, a) {
        const [keep, gone] = [...a.cycles].sort() as [PieceId, PieceId];
        const from = cycleSize(ctx, keep);
        const to = from + cycleSize(ctx, gone);
        if (ctx.state.pieces[gone]!.tags[T.moved] && !ctx.state.pieces[keep]!.tags[T.moved]) setTags(ctx, keep, { [T.moved]: true });
        ctx.emit('piece.eliminated', { id: gone, reason: 'Recombined into a larger motorcycle counter (ASLRB D15.44)' });
        resize(ctx, keep, to);
        ctx.emit(CYCLE_RESIZED_EVENT, { cycle: keep, from, to } satisfies CycleResizedEvent);
      },
    });

    r.action<CycleRidersRecombineAction>({
      type: 'cycle.ridersRecombine',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        if (env.state.phase !== 'RPh') return [];
        const side = rphSide(env, d);
        const cs = Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && isMotorcycle(env, p.id) && cycleSize(env, p.id) === 2 && cycleRiders(env, p.id).length).sort(byId);
        const out: CycleRidersRecombineAction[] = [];
        for (let i = 0; i < cs.length; i++)
          for (let j = i + 1; j < cs.length; j++) {
            const ids = [cs[i]!.id, cs[j]!.id];
            if (!ridersRecombineIllegal(env, side, ids)) out.push({ type: 'cycle.ridersRecombine', cycles: ids } as CycleRidersRecombineAction);
            else {
              const l = Object.values(env.state.pieces).filter((p) => p.side === side && !!smc(env, p)).sort(byId).find((p) => !ridersRecombineIllegal(env, side, ids, p.id));
              if (l) out.push({ type: 'cycle.ridersRecombine', cycles: ids, leader: l.id } as CycleRidersRecombineAction);
            }
          }
        return out;
      },
      validate: (env, a, d) => ridersRecombineIllegal(env, rphSide(env, d), a.cycles, a.leader),
      resolve(ctx, a, d) {
        const side = rphSide(ctx, d);
        const [ca, cb] = [...a.cycles].sort() as [PieceId, PieceId];
        const x = cycleRiders(ctx, ca).find((p) => !!mmc(ctx, p))!;
        const y = cycleRiders(ctx, cb).find((p) => !!mmc(ctx, p))!;
        const squad = squadOf(ctx, x.defId)!;
        const hsDef = x.defId;
        // The other counter's SMC Riders move over first; then its HS folds into the squad and its counter into the squad counter.
        for (const s of cycleRiders(ctx, cb).filter((p) => !!smc(ctx, p)).sort(byId)) ctx.emit('piece.moved', { id: s.id, loc: { kind: 'aboard', by: ca, as: 'rider' } });
        mergeHalfSquads(ctx, x.id, y.id, squad);
        setTags(ctx, x.id, { [T.rphAction]: 'recombine' });
        if (a.leader) setTags(ctx, a.leader, { [T.rphAction]: 'recombine' });
        ctx.emit('asl.recombined', { squad: x.id, removed: y.id, ...(a.leader ? { leader: a.leader } : {}), from: hsDef, to: squad } satisfies AslRecombinedEvent);
        ctx.emit('piece.eliminated', { id: cb, reason: 'Recombined into a larger motorcycle counter (ASLRB D15.44)' });
        resize(ctx, ca, 3);
        setTags(ctx, ca, { [CYCLE_MMC]: x.id });
        ctx.emit(CYCLE_RESIZED_EVENT, { cycle: ca, from: 2, to: 3 } satisfies CycleResizedEvent);
        ctx.popDecision(d.id);
        askPhaseOwner(ctx, side, { side });
      },
    });
  },
};
