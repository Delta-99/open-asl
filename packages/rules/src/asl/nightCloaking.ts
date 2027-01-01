import type { Action, Ctx, Decision, HexId, Piece, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { locKey, locOf, type LocId } from '../common/location';
import { statics } from '../common/pieces';
import { ccStateOf } from '../sk1/closeCombat';
import { moveState } from '../sk1/movement';
import { OFFBOARD_SETUP_DECISION, SETUP_PLACED, placementHexes, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { mmc, setTags, smc } from '../sk1/status';
import { dropConcealment } from '../sk4/concealment';
import { isConcealed } from '../sk4/status';
import { CLOAK, CLOAKED, cloakKey, czAt, entryCz, isCloakCz, isCloaked, isCz, offKey, removeCz, removeDummyStack, settle } from './concealment';
import { isNight, nightParams, scenarioAttacker } from './night';

/*
 * Cloaking (ASLRB E1.4-E1.43), for the night Scenario Attacker.
 *
 * - E1.41, E1.411: his Infantry enters from offboard as Cloaking counters, one allotted per squad-equivalent of each entering
 *   force (crews and HS count half: Q&A to E1.411), `cloakPerSquad` by SSR, plus a Balance's `extraCloaks`; each stack waiting
 *   offboard takes one, and the rest are Dummy Cloaking counters, a single "?" each. A Cloaking counter is a "?" (the `cloak`
 *   tag on the "?" piece); its contents are concealed units with the `cloaked` tag, and the enemy sees one "?" per Cloaking
 *   counter whatever it holds (`czHeight`). A Dummy Cloaking counter may be removed by its owner at any time.
 * - E1.42: a Cloaking counter has six MF whatever its contents (no leader bonus, no Double Time; the road bonus applies); its
 *   Cloaked Infantry pay no E1.51 night MF.
 * - E1.421: revealed involuntarily, Cloaked units revert to their own MF minus those spent (the `cloaked` tag is gone, so
 *   their MF are their own again).
 * - E1.422: each Cloaking counter is its own stack: its units and its "?" carry one key (the `cloaked`/`cloak` tag value,
 *   `cloakKey`), so several may share a Location ("no limit to the number of Cloaking counters that can occupy a
 *   Location") and move apart. A Cloaking counter's units move and advance as one stack, with its "?"; the owner may remove
 *   it at any time he has the initiative (`asl.night.uncloak`), its units staying concealed beneath a "?"; break units out
 *   of it into concealed units of their own while an original unit stays in it (`asl.night.cloakSplit`); or combine the
 *   Cloaking counters of a Location into one (`asl.night.cloakCombine`). One never splits into two Cloaking counters.
 * - E1.43: Cloaked status ends, its contents unconcealed, whenever one of its units would lose "?" at night; it ends, the
 *   contents keeping their "?" by the usual rules (Q&A to E1.43), when one of them makes an attack other than as an
 *   Ambusher in CC.
 */

export const UNCLOAK_ACTION = 'asl.night.uncloak';
export const CLOAK_EVENT = 'asl.night.cloak';
export interface UncloakAction extends Action {
  type: typeof UNCLOAK_ACTION;
  loc: LocId;
  /** Which Cloaking counter there (its key, `cloakKey`); all of them when absent. */
  cloak?: string;
}
/** E1.422: units break out of their Cloaking counter as concealed units, an original unit staying in it. */
export const CLOAK_SPLIT_ACTION = 'asl.night.cloakSplit';
export interface CloakSplitAction extends Action {
  type: typeof CLOAK_SPLIT_ACTION;
  units: PieceId[];
}
/** E1.422: the Cloaking counters of a Location combine into one. */
export const CLOAK_COMBINE_ACTION = 'asl.night.cloakCombine';
export interface CloakCombineAction extends Action {
  type: typeof CLOAK_COMBINE_ACTION;
  loc: LocId;
}
export const CLOAK_SPLIT_EVENT = 'asl.night.cloakSplit';
export const CLOAK_COMBINE_EVENT = 'asl.night.cloakCombine';

/** E1.4: whether `side` uses Cloaking (the night Scenario Attacker). */
export const usesCloaking = (env: QueryEnv, side: SideId): boolean => isNight(env) && scenarioAttacker(env) === side;

const isInfantry = (env: QueryEnv, p: Piece) => !!mmc(env, p) || !!smc(env, p);

/** E1.411: the squad-equivalents of a force's units (a squad one; a HS or crew one half, Q&A to E1.411). */
function forceSquadEquivalents(env: QueryEnv, force: number): number {
  const f = statics(env).scenario.forces[force];
  if (!f) return 0;
  let se = 0;
  for (const u of f.units) {
    const kind = (statics(env).counters[u.def] as { kind?: string } | undefined)?.kind;
    if (kind === 'squad') se += u.count;
    else if (kind === 'hs' || kind === 'crew') se += 0.5 * u.count;
  }
  return se;
}

/** E1.411: the Cloaking counters an entering force of the Scenario Attacker brings. */
export function cloaksOf(env: QueryEnv, force: number): number {
  const f = statics(env).scenario.forces[force];
  if (!f || f.setup.kind !== 'enter' || !usesCloaking(env, f.side)) return 0;
  const p = nightParams(env)!;
  const per = p.cloakPerSquad ?? 1;
  const first = statics(env).scenario.forces.findIndex((x) => x.side === f.side && x.setup.kind === 'enter');
  return Math.ceil(forceSquadEquivalents(env, force) * per - 1e-9) + (first === force ? (p.extraCloaks ?? 0) : 0);
}

/** The Cloaked units of `side` in a Location (of one Cloaking counter, its key given). */
export const cloakedAt = (env: QueryEnv, loc: LocId, side: SideId, key?: string | null): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.side === side && isCloaked(p) && p.loc.kind === 'hex' && locKey(p.loc) === loc && (key == null || cloakKey(p) === key))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
/** The Cloaking "?" of `side` in a Location (of one Cloaking counter, its key given). */
export const cloakCzAt = (env: QueryEnv, loc: LocId, side: SideId, key?: string | null): Piece[] => czAt(env, loc, side).filter((p) => isCloakCz(p) && (key == null || cloakKey(p) === key));
/** The Cloaking counters of `side` in a Location: each key with its units (none: a Dummy) and its "?". */
export function cloaksAt(env: QueryEnv, loc: LocId, side: SideId): { key: string; units: Piece[]; cz: Piece[] }[] {
  const keys = [...new Set([...cloakedAt(env, loc, side), ...cloakCzAt(env, loc, side)].map((p) => cloakKey(p)!))].sort();
  return keys.map((key) => ({ key, units: cloakedAt(env, loc, side, key), cz: cloakCzAt(env, loc, side, key) }));
}
/** The units of the Cloaking counter `p` (a Cloaked unit) belongs to, where it is (on the map or waiting offboard). */
function cloakGroup(env: QueryEnv, p: Piece): Piece[] {
  const off = offKey(p);
  const key = cloakKey(p);
  if (off) return Object.values(env.state.pieces).filter((q) => q.side === p.side && isCloaked(q) && offKey(q) === off && cloakKey(q) === key);
  const loc = p.loc.kind === 'hex' ? locKey(p.loc) : null;
  return loc ? cloakedAt(env, loc, p.side, key) : [];
}

/** The Locations where `side` has a Cloaking counter (real or Dummy). */
export const cloakLocs = (env: QueryEnv, side: SideId): LocId[] =>
  [...new Set(Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && (isCloaked(p) || (isCz(p) && isCloakCz(p)))).map((p) => locKey(p.loc as never)))].sort();

/** Why `side` may not remove the Cloaking counter in `loc` now, or null (E1.422). */
export function uncloakIllegal(env: QueryEnv, side: SideId, loc: LocId, key?: string): string | null {
  if (!usesCloaking(env, side)) return 'Only the night Scenario Attacker has Cloaking counters (ASLRB E1.4)';
  if (!cloakLocs(env, side).includes(loc) || (key != null && !cloaksAt(env, loc, side).some((c) => c.key === key))) return 'No Cloaking counter of yours there (ASLRB E1.4)';
  if (moveState(env)) return 'Not while a stack is moving: Cloaked units move as one stack (ASLRB E1.422)';
  return null;
}

/**
 * E1.422: the Cloaking counter `key` in `loc` (every one there when no key is given) comes off; its units stay concealed
 * beneath a "?", a Dummy one is removed.
 */
export function uncloak(ctx: Ctx, side: SideId, loc: LocId, why: 'voluntary' | 'attack' | 'lost', key?: string | null) {
  for (const c of key == null ? cloaksAt(ctx, loc, side) : cloaksAt(ctx, loc, side).filter((c) => c.key === key)) {
    const units = c.units.map((p) => p.id);
    for (const id of units) setTags(ctx, id, { [CLOAKED]: null });
    ctx.emit(CLOAK_EVENT, { loc, side, units, why });
    if (units.length) {
      for (const cz of c.cz) setTags(ctx, cz.id, { [CLOAK]: null });
      continue;
    }
    // A Dummy Cloaking counter: its "?" alone are removed, other counters there stay.
    if (czAt(ctx, loc, side).every((q) => c.cz.includes(q))) removeDummyStack(ctx, loc, side, 'owner');
    else if (c.cz.length) {
      removeCz(ctx, c.cz.map((q) => q.id), 'owner');
      ctx.emit('asl.cz.dummyRemoved', { loc, side, reason: 'owner', n: c.cz.length });
    }
  }
}
/** The Cloaking counters the units belong to, each once, by Location (for E1.43's loss of the counters of those units). */
function countersOf(ctx: Ctx, ps: Piece[]): { loc: LocId; side: SideId; key: string }[] {
  const out = new Map<string, { loc: LocId; side: SideId; key: string }>();
  for (const p of ps) if (p.loc.kind === 'hex' && isCloaked(p)) out.set(`${locKey(p.loc)}|${cloakKey(p)}`, { loc: locKey(p.loc), side: p.side, key: cloakKey(p)! });
  return [...out.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, v]) => v);
}

/** Why `side` may not break `units` out of their Cloaking counter now, or null (E1.422). */
export function cloakSplitIllegal(env: QueryEnv, side: SideId, units: PieceId[]): string | null {
  if (!usesCloaking(env, side)) return 'Only the night Scenario Attacker has Cloaking counters (ASLRB E1.4)';
  if (moveState(env)) return 'Not while a stack is moving: Cloaked units move as one stack (ASLRB E1.422)';
  const ps = units.map((u) => env.state.pieces[u]);
  if (!ps.length || ps.some((p) => !p || p.side !== side || !isCloaked(p) || p.loc.kind !== 'hex')) return 'Choose Cloaked units of yours on the map (ASLRB E1.422)';
  const group = cloakGroup(env, ps[0]!);
  if (ps.some((p) => !group.some((q) => q.id === p!.id))) return 'The units must be of one Cloaking counter (ASLRB E1.422)';
  if (group.every((q) => units.includes(q.id))) return 'An original unit must remain in the Cloaking counter: remove the Cloaking counter instead (ASLRB E1.422)';
  return null;
}
/** E1.422: the units leave their Cloaking counter, concealed beneath a "?" of their own; the counter keeps the rest. */
export function cloakSplit(ctx: Ctx, side: SideId, units: PieceId[]) {
  const first = ctx.state.pieces[units[0]!]!;
  const loc = locKey(first.loc as never);
  for (const id of [...units].sort()) setTags(ctx, id, { [CLOAKED]: null });
  ctx.emit(CLOAK_SPLIT_EVENT, { loc, side, units: [...units].sort() });
  settle(ctx, loc, side);
}
/** Why `side` may not combine the Cloaking counters in `loc` now, or null (E1.422). */
export function cloakCombineIllegal(env: QueryEnv, side: SideId, loc: LocId): string | null {
  if (!usesCloaking(env, side)) return 'Only the night Scenario Attacker has Cloaking counters (ASLRB E1.4)';
  if (moveState(env)) return 'Not while a stack is moving (ASLRB E1.422)';
  if (cloaksAt(env, loc, side).length < 2) return 'Two or more Cloaking counters must share the Location to combine (ASLRB E1.422)';
  return null;
}
/** E1.422: the Cloaking counters in `loc` become one: their units under the first real one's key, one "?" left. */
export function cloakCombine(ctx: Ctx, side: SideId, loc: LocId) {
  const cs = cloaksAt(ctx, loc, side);
  const into = cs.find((c) => c.units.length) ?? cs[0]!;
  for (const c of cs) {
    if (c.key === into.key) continue;
    for (const u of c.units) setTags(ctx, u.id, { [CLOAKED]: into.key });
  }
  const czs = cs.flatMap((c) => c.cz);
  const keep = into.cz[0] ?? czs[0];
  if (keep && cloakKey(keep) !== into.key) setTags(ctx, keep.id, { [CLOAK]: into.key });
  const extra = czs.filter((q) => q.id !== keep?.id).map((q) => q.id);
  if (extra.length) removeCz(ctx, extra, 'combined');
  ctx.emit(CLOAK_COMBINE_EVENT, { loc, side, n: cs.length });
}

export function installCloaking(r: RuleBuilder) {
  r.event<{ loc: LocId; side: SideId; units: PieceId[]; why: string }>({ type: CLOAK_EVENT, apply() {} });
  r.event<{ loc: LocId; side: SideId; units: PieceId[] }>({ type: CLOAK_SPLIT_EVENT, apply() {} });
  r.event<{ loc: LocId; side: SideId; n: number }>({ type: CLOAK_COMBINE_EVENT, apply() {} });
  // What a Cloaking counter holds is its owner's (E1.41): the other side is told of a counter removed or broken up, not who.
  r.redact({ id: 'asl.night.cloakRedact', events: [CLOAK_EVENT, CLOAK_SPLIT_EVENT], redactEvent: (ev, viewer) => (viewer === (ev.payload as { side: SideId }).side ? ev : { ...ev, payload: { ...(ev.payload as object), units: [] } }) });

  r.contribute({ id: 'asl.night.cloaking', query: 'concealment.cloaking', ref: 'ASLRB E1.41', apply: (v, { side }, env) => v || usesCloaking(env, side) });
  r.contribute({ id: 'asl.night.cloaks', query: 'concealment.entryExtra', ref: 'ASLRB E1.411', apply: (v, { force }, env) => v + cloaksOf(env, force) });
  r.contribute({
    id: 'asl.night.cloakedFlag',
    query: 'night.cloaked',
    ref: 'ASLRB E1.51',
    apply: (v, { unit }, env) => v || isCloaked(env.state.pieces[unit]) || isCloakCz(env.state.pieces[unit]),
  });

  // E1.411: each stack waiting offboard takes one Cloaking counter; the rest are single Dummy Cloaking counters.
  r.contribute({
    id: 'asl.night.cloakSetup',
    query: 'setup.illegal',
    ref: 'ASLRB E1.411',
    apply(v, { side, todo, action }, env) {
      if (v || !usesCloaking(env, side) || !todo.length || !todo.every((id) => offKey(env.state.pieces[id]!) !== null || env.state.pieces[id]?.loc.kind === 'offboard')) return v;
      const a = action as SetupAction & { dummies?: Record<HexId, number> };
      const stacks = new Set(Object.entries(a.placements ?? {}).filter(([id]) => isInfantry(env, env.state.pieces[id]!)).map(([, at]) => at));
      const dummies = Object.values(a.dummies ?? {}).reduce((n, k) => n + k, 0);
      const e = entryCz(env, todo);
      const left = e.total - e.used;
      if (stacks.size + dummies > left) return `${left} Cloaking counters: ${stacks.size} stacks and ${dummies} Dummies (ASLRB E1.411)`;
      for (const [hex, n] of Object.entries(a.dummies ?? {})) if (stacks.has(hex) || n !== 1) return 'A Dummy Cloaking counter is a single "?" waiting on its own (ASLRB E1.41)';
      return null;
    },
  });
  r.contribute({
    id: 'asl.night.cloakDefaults',
    query: 'setup.defaults',
    layer: 960,
    apply(v, { side, todo, placements }, env) {
      if (!usesCloaking(env, side) || !todo.length || !todo.every((id) => env.state.pieces[id]?.loc.kind === 'offboard' && env.state.pieces[id]?.loc.edge !== 'setup')) return v;
      const stacks = new Set(Object.entries(placements).filter(([id]) => isInfantry(env, env.state.pieces[id]!)).map(([, at]) => at));
      const e = entryCz(env, todo);
      let left = e.total - e.used - stacks.size;
      const free = placementHexes(env, env.state.pieces[[...todo].sort()[0]!]!).filter((h) => !stacks.has(h) && !Object.values(placements).includes(h)).sort();
      const dummies: Record<HexId, number> = {};
      for (let k = 0; left > 0 && k < free.length; k += 2, left--) dummies[free[k]!] = 1;
      const out: Record<string, unknown> = { ...v };
      delete out['dummies'];
      delete out['dummies58'];
      return Object.keys(dummies).length ? { ...out, dummies } : out;
    },
  });
  r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision: Decision) => {
    next?.(ctx, action, decision);
    if (decision.kind !== OFFBOARD_SETUP_DECISION || !usesCloaking(ctx, decision.owner)) return;
    // E1.41: the entering Infantry is Cloaked, every "?" waiting with it a Cloaking counter. Each stack waiting offboard is
    // one Cloaking counter, keyed by this setup and its offboard hex (E1.422: the key keeps it apart from any other).
    const keyOf = (p: Piece) => `cl:${decision.id}:${offKey(p)!.slice(4)}`;
    for (const id of Object.keys((action as SetupAction).placements ?? {}).sort()) {
      const p = ctx.state.pieces[id];
      if (p && p.loc.kind === 'offboard' && offKey(p) && isInfantry(ctx, p) && isConcealed(p)) setTags(ctx, id, { [CLOAKED]: keyOf(p) });
    }
    for (const p of Object.values(ctx.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1)))
      if (p.side === decision.owner && isCz(p) && offKey(p) && !isCloakCz(p)) setTags(ctx, p.id, { [CLOAK]: keyOf(p) });
  });
  // The "?" placed over a Cloaked stack as it enters is its Cloaking counter.
  r.on<{ piece: Piece }>({
    id: 'asl.night.cloakCz',
    event: 'piece.created',
    handler(ctx, ev) {
      const p = ctx.state.pieces[ev.payload.piece.id];
      if (!p || !isCz(p) || isCloakCz(p) || p.loc.kind !== 'hex') return;
      // The Cloaking counter there with no "?" of its own (the moving one's first).
      const loc = locKey(p.loc);
      const bare = cloaksAt(ctx, loc, p.side).filter((c) => c.units.length && !c.cz.length);
      const moving = moveState(ctx)?.units ?? [];
      const c = bare.find((x) => x.units.some((u) => moving.includes(u.id))) ?? bare[0];
      if (c) setTags(ctx, p.id, { [CLOAK]: c.key });
    },
  });

  // E1.42: six MF, whatever the contents; no leader bonus or Double Time.
  r.contribute({
    id: 'asl.night.cloakMf',
    query: 'unit.mf',
    layer: 950,
    ref: 'ASLRB E1.42',
    apply(v, { unit, stack }, env) {
      const p = env.state.pieces[unit];
      if (isCloaked(p)) return 6;
      if (isCz(p) && isCloakCz(p) && stack.every((u) => isCz(env.state.pieces[u]) || isCloaked(env.state.pieces[u]))) return 6;
      return v;
    },
  });
  r.contribute({
    id: 'asl.night.cloakNoDt',
    query: 'move.cannotStart',
    ref: 'ASLRB E1.42, E1.422',
    apply(v, { units, doubleTime }, env) {
      if (v) return v;
      const ps = units.map((u) => env.state.pieces[u]).filter((p): p is Piece => !!p);
      const cloaked = ps.filter((p) => isCloaked(p) || (isCz(p) && isCloakCz(p)));
      if (!cloaked.length) return null;
      if (doubleTime) return 'A Cloaking counter has six MF, no more by Double Time (ASLRB E1.42)';
      // E1.422: all the units of one Cloaking counter move as one stack, with its "?" (on the map); a Cloaking "?" moves
      // only with its own units (or alone, a Dummy).
      for (const p of ps.filter(isCloaked)) {
        if (cloakGroup(env, p).some((q) => !units.includes(q.id))) return 'Cloaked units move as one stack: remove the Cloaking counter, or break units out of it, to split it (ASLRB E1.422)';
        const loc = p.loc.kind === 'hex' ? locKey(p.loc) : null;
        if (loc && cloakCzAt(env, loc, p.side, cloakKey(p)).some((q) => !units.includes(q.id))) return 'Cloaked units move with their Cloaking counter (ASLRB E1.422)';
      }
      for (const q of ps.filter((x) => isCz(x) && isCloakCz(x) && x.loc.kind === 'hex')) {
        if (cloakedAt(env, locKey(q.loc as never), q.side, cloakKey(q)).some((u) => !units.includes(u.id))) return 'A Cloaking counter moves with its units (ASLRB E1.422)';
      }
      return null;
    },
  });
  // E1.422: each Cloaked group waiting offboard starts whole (its members alone are refused above).
  r.contribute({
    id: 'asl.night.cloakStartList',
    query: 'move.startList',
    ref: 'ASLRB E1.422',
    apply(v, _c, env) {
      if (env.state.phase !== 'MPh' || !usesCloaking(env, env.state.attacker)) return v;
      const groups = new Map<string, PieceId[]>();
      for (const p of Object.values(env.state.pieces)) {
        const off = offKey(p);
        if (p.side !== env.state.attacker || !isCloaked(p) || p.tags['moved']) continue;
        // Offboard, each group waiting; on the map each Cloaking counter with its "?" (E1.422).
        const where = off ?? (p.loc.kind === 'hex' ? locKey(p.loc) : null);
        if (!where) continue;
        const k = `${where}|${cloakKey(p)}`;
        if (!groups.has(k) && !off) groups.set(k, cloakCzAt(env, where, p.side, cloakKey(p)).map((q) => q.id));
        groups.set(k, [...(groups.get(k) ?? []), p.id]);
      }
      const out = [...v];
      for (const units of [...groups.values()].map((g) => g.sort()).sort((a, b) => (a[0]! < b[0]! ? -1 : 1))) {
        if (units.length < 2 || out.some((o) => o.units.length === units.length && units.every((u) => o.units.includes(u)))) continue;
        for (const assault of [false, true]) if (!env.query('move.cannotStart', { units, doubleTime: false, assault }, null)) out.push({ type: 'move.start', units, ...(assault ? { assault: true } : {}) });
      }
      return out;
    },
  });

  r.contribute({
    id: 'asl.night.cloakAdvance',
    query: 'advance.illegal',
    ref: 'ASLRB E1.422',
    apply(v, { units }, env) {
      if (v) return v;
      for (const p of units.map((u) => env.state.pieces[u]).filter(isCloaked)) {
        if (cloakGroup(env, p!).some((q) => !units.includes(q.id))) return 'Cloaked units advance as one stack: remove the Cloaking counter, or break units out of it, to split it (ASLRB E1.422)';
      }
      return null;
    },
  });

  // E1.422: the owner removes a Cloaking counter (a Dummy one is gone; real units stay beneath a "?").
  r.action<UncloakAction>({
    type: UNCLOAK_ACTION,
    decisionKinds: ['phase'],
    legal(env, d) {
      if (!usesCloaking(env, d.owner) || moveState(env)) return [];
      return cloakLocs(env, d.owner).flatMap((loc) => {
        const cs = cloaksAt(env, loc, d.owner);
        return cs.length > 1 ? cs.map((c) => ({ type: UNCLOAK_ACTION, loc, cloak: c.key }) as Omit<UncloakAction, 'side' | 'decisionId'>) : [{ type: UNCLOAK_ACTION, loc } as Omit<UncloakAction, 'side' | 'decisionId'>];
      });
    },
    validate: (env, a) => uncloakIllegal(env, a.side, a.loc, a.cloak),
    resolve: (ctx, a) => uncloak(ctx, a.side, a.loc, 'voluntary', a.cloak),
  });
  // E1.422: units break out of a Cloaking counter (an original unit staying in it), or the counters of a Location combine.
  r.action<CloakSplitAction>({
    type: CLOAK_SPLIT_ACTION,
    decisionKinds: ['phase'],
    legal(env, d) {
      if (!usesCloaking(env, d.owner) || moveState(env)) return [];
      const out: Omit<CloakSplitAction, 'side' | 'decisionId'>[] = [];
      for (const loc of cloakLocs(env, d.owner)) for (const c of cloaksAt(env, loc, d.owner)) if (c.units.length > 1) for (const u of c.units) out.push({ type: CLOAK_SPLIT_ACTION, units: [u.id] });
      return out;
    },
    validate: (env, a) => cloakSplitIllegal(env, a.side, a.units),
    resolve: (ctx, a) => cloakSplit(ctx, a.side, a.units),
  });
  r.action<CloakCombineAction>({
    type: CLOAK_COMBINE_ACTION,
    decisionKinds: ['phase'],
    legal(env, d) {
      if (!usesCloaking(env, d.owner) || moveState(env)) return [];
      return cloakLocs(env, d.owner).filter((loc) => cloaksAt(env, loc, d.owner).length > 1).map((loc) => ({ type: CLOAK_COMBINE_ACTION, loc }) as Omit<CloakCombineAction, 'side' | 'decisionId'>);
    },
    validate: (env, a) => cloakCombineIllegal(env, a.side, a.loc),
    resolve: (ctx, a) => cloakCombine(ctx, a.side, a.loc),
  });

  // E1.43: a unit losing "?" at night ends its Cloaking counter: the rest of its contents are unconcealed too.
  r.on<{ units: PieceId[]; side: SideId; reason: string }>({
    id: 'asl.night.cloakLost',
    event: 'sk4.concealment.lost',
    handler(ctx, ev) {
      const lost = ev.payload.units.map((u) => ctx.state.pieces[u]).filter((p): p is Piece => !!p && isCloaked(p) && p.loc.kind === 'hex');
      for (const c of countersOf(ctx, lost)) {
        const rest = cloakedAt(ctx, c.loc, c.side, c.key).filter((p) => isConcealed(p)).map((p) => p.id);
        uncloak(ctx, c.side, c.loc, 'lost', c.key);
        if (rest.length) dropConcealment(ctx, rest, 'cloakLost');
      }
    },
  });
  // E1.43: making an attack ends Cloaking; the "?" stays or goes by the usual rules (Q&A to E1.43).
  const attacked = (ctx: Ctx, firers: PieceId[]) => {
    const ps = firers.map((f) => ctx.state.pieces[f]).filter((p): p is Piece => !!p && isCloaked(p) && p.loc.kind === 'hex');
    for (const c of countersOf(ctx, ps)) uncloak(ctx, c.side, c.loc, 'attack', c.key);
  };
  // The attack events name the firing pieces (units and the weapons they fire): a weapon's holder is the firer.
  const holders = (ctx: Ctx, ids: PieceId[]) => ids.map((id) => { const p = ctx.state.pieces[id]; return p?.loc.kind === 'held' ? p.loc.by : id; });
  for (const event of ['sk1.fire.attack', 'sk1.fire.noLos'])
    r.on<{ attack: { parts: PieceId[] } }>({ id: `asl.night.cloakFire.${event}`, event, handler: (ctx, ev) => attacked(ctx, holders(ctx, ev.payload.attack.parts)) });
  r.on<{ firer: PieceId }>({ id: 'asl.night.cloakShot', event: 'sk2.ordnance.shot', handler: (ctx, ev) => attacked(ctx, [ev.payload.firer]) });
  r.on<{ side: SideId; attack: { attackers: PieceId[] } }>({
    id: 'asl.night.cloakCc',
    event: 'sk1.cc.attack',
    handler(ctx, ev) {
      if (ccStateOf(ctx)?.ambusher === ev.payload.side) return;
      attacked(ctx, ev.payload.attack.attackers);
    },
  });
}
