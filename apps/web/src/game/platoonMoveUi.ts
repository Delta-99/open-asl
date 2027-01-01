import type { Action, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { mpText, armoredAssaultCandidates, convoyLine, convoyOf, isAfv, moveState, pieceLabel, platoonMoveState, platoonMovers, platoonOf, platoonWindowIllegal, platoonWindowsPending } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * Platoon Movement by Impulses in the interface (ASLRB D14.21, D14.3, D14.31, D14.33): on a platoon member's wheel in its MPh,
 * "Move platoon by Impulses" (and "... with Armored Assault" for Infantry beneath a member); while the platoon moves, "Take up
 * <member>" for its one expenditure of the Impulse, "End Impulse" (its MP so far and who has acted in the hint) and "End the
 * platoon's move". Once a member is taken up its own vehicle entries (start, Stop, Delay, a hex, a VCA change) apply.
 * Each entry is greyed with the engine's reason when refused.
 *
 * A Convoy (ASLRB E11) moves with the same machinery: on any of its vehicles' wheels "Move Convoy by Impulses" and "Move the
 * lead N vehicles" (the card's "some, none, or all may enter"), and while it moves "Leave the Convoy" before an Impulse
 * (E11.25), greyed with the E11.251 reason.
 */

const name = (env: QueryEnv, p: Piece | undefined) => (p ? pieceLabel(env, p).replace(/^\S+ /, '') : '?');

export { platoonMoveState };

export interface PlatoonMoveEntry {
  label: string;
  hint: string;
  disabled: string | null;
  action: Omit<Action, 'decisionId' | 'side'>;
}

/** The MPh wheel entries of platoon member `v` for its platoon's Impulse Movement. `check` is the engine's validation. */
export function platoonMoveEntries(env: QueryEnv, v: Piece, side: SideId, check: (a: Omit<Action, 'decisionId' | 'side'>) => string | null): PlatoonMoveEntry[] {
  const convoy = convoyOf(env, v.id);
  if (env.state.phase !== 'MPh' || v.side !== side || (!isAfv(env, v) && !convoy)) return [];
  const entry = (label: string, action: PlatoonMoveEntry['action'], hint: string): PlatoonMoveEntry => {
    const why = check(action);
    return { label, hint: why ?? hint, disabled: why, action };
  };
  const st = platoonMoveState(env);
  if (st) {
    if (!st.units.includes(v.id)) return [];
    const out: PlatoonMoveEntry[] = [];
    const rule = ruleCite('platoonMove', true);
    if (st.active !== v.id) {
      // Two members of one model (a Convoy's two Opels) are told apart by their place in the Convoy's line, or the platoon.
      const order = convoy?.line?.filter((u) => st.units.includes(u)) ?? st.units;
      const twin = order.some((u) => u !== v.id && name(env, env.state.pieces[u]) === name(env, v));
      const vehicle = twin ? t('screen.platoonMove.nth', { vehicle: name(env, v), n: String(order.indexOf(v.id) + 1) }) : name(env, v);
      out.push(entry(t('screen.platoonMove.act', { vehicle, impulse: String(st.impulse) }), { type: 'platoon.act', vehicle: v.id }, t('screen.platoonMove.actHint', { rule })));
    }
    const spent = impulseSpent(env);
    const acted = st.moved.map((u) => name(env, env.state.pieces[u])).join(', ') || t('screen.platoonMove.none');
    // With a Human Wave (D14.332) the entry lets the AFV spend this Impulse where they are: it ends when the HW Units have
    // acted, its cost theirs (D14.31 "even allows a Non-Stopped vehicle to spend MP doing nothing").
    if (st.wave) out.push(entry(t('screen.platoonMove.waveSitOut', { impulse: String(st.impulse) }), { type: 'platoon.impulseEnd' }, t('screen.platoonMove.waveSitOutHint', { rule })));
    else out.push(entry(t('screen.platoonMove.endImpulse', { impulse: String(st.impulse) }), { type: 'platoon.impulseEnd' }, t('screen.platoonMove.endImpulseHint', { mp: mpText(Number(spent)), acted, rule })));
    out.push(entry(t('screen.platoonMove.end'), { type: 'platoon.end' }, t('screen.platoonMove.endHint', { rule })));
    // E11.25: a Convoy vehicle may leave its Convoy before an Impulse begins and move on its own at once.
    if (convoy) out.push(entry(t('screen.convoy.leaveNow', { vehicle: name(env, v) }), { type: 'convoy.leave', vehicle: v.id }, t('screen.convoy.leaveNowHint', { rule: ruleCite('convoyLeave', true) })));
    return out;
  }
  if (moveState(env)) return [];
  const pl = platoonOf(env, v.id);
  if (!pl) return [];
  const members = platoonMovers(env, pl.id);
  if (pl.convoy) {
    // E11.2, E11.7: the whole Convoy, or its lead vehicles only (the rest stays a Convoy, entering later).
    const line = convoyLine(pl).filter((m) => members.includes(m));
    const rule = ruleCite('convoy', true);
    const out = [entry(t('screen.convoy.move', { count: line.length }), { type: 'platoon.move', platoon: pl.id, members: [...line].sort() }, t('screen.convoy.moveHint', { rule }))];
    for (let n = 2; n <= line.length - 2; n++) out.push(entry(t('screen.convoy.moveLead', { count: n }), { type: 'platoon.move', platoon: pl.id, members: [...line.slice(0, n)].sort() }, t('screen.convoy.moveLeadHint', { rule })));
    return out;
  }
  const out = [entry(t('screen.platoonMove.move'), { type: 'platoon.move', platoon: pl.id, members }, t('screen.platoonMove.moveHint', { rule: ruleCite('platoonMove', true) }))];
  // D14.333: Infantry beneath a member Armored Assault with the platoon.
  for (const m of members) {
    const units: PieceId[] = armoredAssaultCandidates(env, m).map((p) => p.id);
    if (!units.length) continue;
    const words = { vehicle: name(env, env.state.pieces[m]), units: units.map((u) => name(env, env.state.pieces[u])).join(', ') };
    const rule = ruleCite('platoonAa', true);
    out.push(entry(t('screen.platoonMove.moveAa', words), { type: 'platoon.move', platoon: pl.id, members, aa: { vehicle: m, units } }, t('screen.platoonMove.moveAaHint', { rule })));
    // The same with Double Time or Assault Movement declared by the Infantry (A4.5, A4.61), greyed with the engine's reason.
    out.push(entry(t('screen.platoonMove.moveAaDt', words), { type: 'platoon.move', platoon: pl.id, members, aa: { vehicle: m, units, doubleTime: true } }, t('screen.platoonMove.moveAaDtHint', { rule })));
    out.push(entry(t('screen.platoonMove.moveAaAssault', words), { type: 'platoon.move', platoon: pl.id, members, aa: { vehicle: m, units, assault: true } }, t('screen.platoonMove.moveAaAssaultHint', { rule })));
  }
  return out;
}

/** Where a platoon member stands. */
const hexOf = (env: QueryEnv, id: PieceId): string => {
  const p = env.state.pieces[id];
  return p && p.loc.kind === 'hex' ? p.loc.hex : '';
};

/**
 * The DEFENDER's view of a platoon Impulse's end (D14.32: the Impulse's movers are one stack, one First Fire opportunity at
 * all of them): the member being fired at now, the members still open (fired at by right-clicking their hex), and whether
 * this is the platoon's last Impulse (its move ends there). Null when no platoon Impulse is over.
 */
export function platoonWindowView(env: QueryEnv): { impulse: number; platoon: string; at: PieceId | null; others: PieceId[]; final: boolean } | null {
  const st = platoonMoveState(env);
  if (!st?.dff || env.state.phase !== 'MPh') return null;
  const ms = moveState(env);
  const at = ms?.halted ? ms.units[0] ?? null : null;
  // Only windows not yet left, and from one not yet left (`platoon.window`): a window come back to is fired at or passed.
  const others = at && st.dffFired?.[at] ? [] : platoonWindowsPending(env).filter((v) => !st.dffFired?.[v] && !platoonWindowIllegal(env, v));
  return { impulse: st.impulse, platoon: st.platoon, at, others, final: !!st.final };
}

/** The decision panel's title and text at a platoon Impulse's end, for the DEFENDER (`mine`) or the other seat. */
export function platoonWindowPanel(env: QueryEnv, hexLabel: (h: string) => string, mine: boolean): { title: string; text: string } | null {
  const v = platoonWindowView(env);
  if (!v) return null;
  const at = v.at ? `${name(env, env.state.pieces[v.at])} ${hexLabel(hexOf(env, v.at))}` : '';
  const others = v.others.map((o) => `${name(env, env.state.pieces[o])} ${hexLabel(hexOf(env, o))}`).join(', ');
  const rule = ruleCite('platoonFire', true);
  const title = t(v.final ? 'screen.platoonWindow.titleFinal' : 'screen.platoonWindow.title', { impulse: String(v.impulse), at });
  if (!mine) return { title, text: t('screen.platoonWindow.theirs', { rule }) };
  return { title, text: others ? t('screen.platoonWindow.others', { others, rule }) : t('screen.platoonWindow.last', { rule }) };
}

/** The DEFENDER's wheel entry at another member's hex at a platoon Impulse's end (D14.32): fire at it now. */
export function platoonWindowEntry(env: QueryEnv, hex: string, legal: Action[]): PlatoonMoveEntry | null {
  const st = platoonMoveState(env);
  if (!st?.dff) return null;
  const v = platoonWindowsPending(env).find((u) => hexOf(env, u) === hex);
  if (!v) return null;
  const offer = legal.find((a) => a.type === 'platoon.window' && a['vehicle'] === v) ?? null;
  const why = offer ? null : platoonWindowIllegal(env, v) ?? t('screen.platoonWindow.inTurn');
  const vehicle = name(env, env.state.pieces[v]);
  return {
    label: t('screen.platoonWindow.fireAt', { vehicle }),
    hint: why ?? t('screen.platoonWindow.fireAtHint', { vehicle, rule: ruleCite('platoonFire', true) }),
    disabled: why,
    action: { type: 'platoon.window', vehicle: v },
  };
}

/**
 * The callout the other seat (the ATTACKER, a spectator) sees as a platoon Impulse-end window opens at `at`: the platoon's
 * Impulse, not a move's end (D14.32). Null when no platoon Impulse is over.
 */
export function platoonWindowCallout(env: QueryEnv, at: string): string | null {
  const v = platoonWindowView(env);
  return v ? t('screen.platoonWindow.callout', { impulse: String(v.impulse), at }) : null;
}

/** The Impulse's MP so far: the most any member spent in it, the one acting now included (D14.31). */
function impulseSpent(env: QueryEnv): number {
  const st = platoonMoveState(env);
  if (!st) return 0;
  const ms = moveState(env);
  const now = ms && st.active && ms.units[0] === st.active ? (ms.spent[st.active] ?? 0) - (st.startSpent[st.active] ?? 0) : 0;
  return Math.max(0, now, ...st.units.map((u) => (st.vms[u]?.spent[u] ?? 0) - (st.startSpent[u] ?? 0)));
}

/**
 * The ATTACKER's panel line while a platoon moves by Impulses (D14.31): the Impulse, its MP so far, who acted, who is acting
 * and who is still to act. Null when no platoon moves (or it moves with a Human Wave, whose panel lists it).
 */
export function platoonProgress(env: QueryEnv): string | null {
  const st = platoonMoveState(env);
  if (!st || st.wave || env.state.phase !== 'MPh') return null;
  const names = (ids: PieceId[]) => ids.map((u) => name(env, env.state.pieces[u])).join(', ') || t('screen.platoonMove.none');
  const ms = moveState(env);
  const acting = st.active && ms?.units[0] === st.active ? st.active : null;
  const toAct = st.units.filter((u) => !st.moved.includes(u) && u !== acting);
  return t(acting ? 'screen.platoonMove.progressActing' : 'screen.platoonMove.progress', { platoon: st.platoon, impulse: String(st.impulse), mp: mpText(Number(impulseSpent(env))), acted: names(st.moved), acting: acting ? names([acting]) : '', toAct: names(toAct), rule: ruleCite('platoonMove', true) });
}
