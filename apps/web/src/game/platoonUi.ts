import type { Action, HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import {
  RADIOLESS_NTC,
  convoyOf,
  crewMoraleOf,
  hexOfLoc,
  isAfv,
  moveState,
  pieceLabel,
  platoonCandidates,
  platoonFormIllegal,
  platoonOf,
  platoonsOf,
  radiolessAfv,
  radiolessNtcDue,
  statics,
  vehicle,
} from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * Radioless AFV and platoons in the interface (ASLRB D14.1, D14.2, D14.22-D14.24): the AFV wheel's "Form platoon with …" and
 * "Leave platoon" entries at the start of the MPh, the setup wheel's "Platoon with …" toggles, the lone radioless AFV's start
 * hint, the stack card's lines, and the map links between a platoon's members.
 */

const name = (env: QueryEnv, p: Piece | undefined) => (p ? pieceLabel(env, p).replace(/^\S+ /, '') : '?');
const others = (env: QueryEnv, ids: readonly PieceId[], not: PieceId) =>
  ids
    .filter((id) => id !== not)
    .map((id) => name(env, env.state.pieces[id]))
    .join(t('game.platoon.and'));

export interface PlatoonEntry {
  label: string;
  hint: string;
  disabled: string | null;
  action: Omit<Action, 'decisionId' | 'side'>;
}

/**
 * The MPh wheel entries of AFV `v` (full ASL): one "Form platoon with …" per platoon it could form now (D14.2), or one greyed
 * entry naming why none, when the side has another AFV; a member's "Leave platoon" ("… (NTC)" for a radioless one, D14.23,
 * D14.24). `check` is the engine's validation.
 */
export function platoonEntries(env: QueryEnv, v: Piece, side: SideId, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): PlatoonEntry[] {
  // A Convoy vehicle (ASLRB E11.25, E11.251): "Leave the Convoy" at the start of its MPh, greyed with the reason.
  const convoy = convoyOf(env, v.id);
  if (convoy && env.state.phase === 'MPh' && v.side === side) {
    const a = { type: 'platoon.leave', vehicle: v.id };
    const why = check(a);
    return [{ label: t('screen.convoy.leave'), hint: why ?? t('screen.convoy.leaveHint', { rule: ruleCite('convoyLeave', true) }), disabled: why, action: a }];
  }
  if (env.state.phase !== 'MPh' || v.side !== side || !isAfv(env, v)) return [];
  const pl = platoonOf(env, v.id);
  if (pl) {
    const a = { type: 'platoon.leave', vehicle: v.id };
    const why = check(a);
    const radioless = radiolessAfv(env, v.id);
    return [
      {
        label: t(radioless ? 'screen.platoon.leaveNtc' : 'screen.platoon.leave'),
        hint: why ?? t(radioless ? 'screen.platoon.leaveNtcHint' : 'screen.platoon.leaveHint', { rule: ruleCite('platoonLeave', true), morale: String(crewMoraleOf(env, v.id)) }),
        disabled: why,
        action: a,
      },
    ];
  }
  const mates = Object.values(env.state.pieces).filter((p) => p.id !== v.id && p.side === side && (p.loc.kind === 'hex' || p.loc.kind === 'offboard') && isAfv(env, p) && !p.tags['wreck']);
  if (!mates.length) return [];
  const groups = platoonCandidates(env, side, { with: v.id });
  if (!groups.length) {
    // The nearest other AFV in no platoon gives the reason (not adjacent, already moved, another status…), named with its
    // ID letter; with every other AFV already in a platoon, that is the reason.
    // Only AFV on the map: a reinforcement not yet due tells nothing of this one's choice.
    const onMap = mates.filter((p) => p.loc.kind === 'hex');
    const free = onMap.filter((p) => !platoonOf(env, p.id));
    if (!free.length) {
      const why = t(onMap.length ? 'screen.platoon.formAllTaken' : 'screen.platoon.formNone', { rule: ruleCite('platoon', true) });
      return [{ label: t('screen.platoon.form'), hint: why, disabled: why, action: { type: 'platoon.form', members: [v.id, mates[0]!.id] } }];
    }
    const map = statics(env).map;
    const at = v.loc.kind === 'hex' ? v.loc.hex : null;
    const dist = (p: (typeof free)[number]) => (at && p.loc.kind === 'hex' ? map.distance(at, p.loc.hex) : Number.POSITIVE_INFINITY);
    const near = [...free].sort((a, b) => dist(a) - dist(b) || (a.id < b.id ? -1 : 1))[0]!;
    const reason = platoonFormIllegal(env, side, [v.id, near.id]);
    const why = reason ? t('screen.platoon.formNotWith', { vehicle: name(env, near), why: reason }) : t('screen.platoon.formNone');
    return [{ label: t('screen.platoon.form'), hint: why, disabled: why, action: { type: 'platoon.form', members: [v.id, near.id] } }];
  }
  return groups.map((members) => {
    const a = { type: 'platoon.form', members };
    const why = check(a);
    return {
      label: t('screen.platoon.formWith', { others: others(env, members, v.id) }),
      hint: why ?? t('screen.platoon.formHint', { rule: ruleCite('platoon', true) }),
      disabled: why,
      action: a,
    };
  });
}

/** The start entry's hint for a lone radioless AFV ("Radioless and alone: NTC (morale 8) on its first MP"), or null. */
export function radiolessStartHint(env: QueryEnv, v: Piece): string | null {
  const ms = moveState(env);
  if (ms && ms.units[0] !== v.id) return null;
  if (!radiolessNtcDue(env, v.id)) return null;
  return t('screen.platoon.ntcHint', { morale: String(crewMoraleOf(env, v.id)), rule: ruleCite('radioless', true) });
}

/** The stack card's lines of a vehicle: radioless (and until when), its platoon, a failed NTC. */
export function platoonNotes(env: QueryEnv, v: Piece): string[] {
  const d = vehicle(env, v);
  if (!d || d.unarmored || v.tags['wreck']) return [];
  const out: string[] = [];
  if (radiolessAfv(env, v.id)) out.push(d.radioFrom ? t('game.platoon.radiolessUntil', { year: String(d.radioFrom.year) }) : t('game.platoon.radioless'));
  const pl = platoonOf(env, v.id);
  if (pl) out.push(t(pl.gap ? 'game.platoon.memberGap' : 'game.platoon.member', { platoon: pl.id, others: others(env, pl.members, v.id) || '—' }));
  if (v.tags[RADIOLESS_NTC] === 'failed') out.push(t('game.platoon.ntcFailed'));
  return out;
}

/** The map links between each platoon's members in adjacent or the same hexes: a line from member to member. */
export function platoonLinks(env: QueryEnv): { a: HexId; b: HexId }[] {
  const out: { a: HexId; b: HexId }[] = [];
  const map = statics(env).map;
  for (const pl of platoonsOf(env)) {
    const hexes = pl.members.map((id) => env.state.pieces[id]).flatMap((p) => (p?.loc.kind === 'hex' ? [p.loc.hex] : []));
    for (let i = 0; i < hexes.length; i++) for (let j = i + 1; j < hexes.length; j++) if (hexes[i] !== hexes[j] && map.distance(hexes[i]!, hexes[j]!) === 1) out.push({ a: hexes[i]!, b: hexes[j]! });
  }
  return out;
}

/** The `platoons` field of a setup action: the groups still of two or three AFV that are all placed. */
export function platoonsField(groups: PieceId[][], pending: Record<PieceId, string>): PieceId[][] {
  return groups.map((g) => g.filter((id) => pending[id])).filter((g) => g.length >= 2);
}

export interface SetupPlatoonEntry {
  label: string;
  hint: string;
  active: boolean;
  disabled?: true;
  next: PieceId[][];
}

/**
 * The setup-wheel toggles "Platoon with …" for `side`'s AFV placed in `hex` (D14.2: formed at setup): one per other AFV of
 * the same setup placed in or beside it; on, the two are in one platoon (a third joins an existing one). Greyed with the
 * engine's reason.
 */
export function setupPlatoonEntries(env: QueryEnv, side: SideId, hex: HexId, todo: Piece[], pending: Record<PieceId, string>, groups: PieceId[][]): SetupPlatoonEntry[] {
  const map = statics(env).map;
  const at = (id: PieceId) => (pending[id] ? hexOfLoc(pending[id]!) : undefined);
  const afv = todo.filter((p) => pending[p.id] && isAfv(env, p));
  const live = platoonsField(groups, pending);
  const out: SetupPlatoonEntry[] = [];
  for (const v of afv.filter((p) => at(p.id) === hex)) {
    for (const u of afv) {
      if (u.id === v.id) continue;
      const hu = at(u.id)!;
      if (hu !== hex && (!map.hex(hu) || !map.hex(hex) || map.distance(hu, hex) !== 1) && !(map.offboardHex(hu) && map.offboardHex(hex))) continue;
      const gv = live.find((g) => g.includes(v.id));
      const gu = live.find((g) => g.includes(u.id));
      const active = !!gv && gv === gu;
      let next: PieceId[][] | null;
      if (active) next = live.map((g) => (g === gv ? g.filter((id) => id !== u.id) : g)).filter((g) => g.length >= 2);
      else if (!gv && !gu) next = [...live, [v.id, u.id].sort()];
      else if (gv && !gu && gv.length < 3) next = live.map((g) => (g === gv ? [...g, u.id].sort() : g));
      else if (gu && !gv && gu.length < 3) next = live.map((g) => (g === gu ? [...g, v.id].sort() : g));
      else next = null;
      const why = next
        ? active
          ? null
          : (next
              .map((g) => platoonFormIllegal(env, side, g, { setup: true, at: Object.fromEntries(g.map((id) => [id, at(id)!])) }))
              .find(Boolean) ?? null)
        : t('screen.platoon.setupFull');
      out.push({
        label: t(active ? 'screen.platoon.setupWithOn' : 'screen.platoon.setupWith', { vehicle: name(env, v), other: name(env, u) }),
        hint: why ?? (active ? t('screen.platoon.setupOffHint', { other: name(env, u) }) : t('screen.platoon.setupHint', { rule: ruleCite('platoon', true) })),
        active,
        ...(why ? { disabled: true as const } : {}),
        next: next ?? live,
      });
    }
  }
  return out;
}
