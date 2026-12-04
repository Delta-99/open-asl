import type { GameState, LoggedEvent } from '@asl/engine';
import { VIEW_RNG } from '../sk1/known';
import { isHidden } from '../sk2/status';
import { isConcealed } from '../sk4/status';
import { CZ_DEF_ID } from './concealment';

/**
 * The full (omniscient) view of a live online match, as a server serves it to an audience that is not at the table
 * (commentators). A12.1 footnote 18 makes the referee report to each side only what it "will be able to see"; an
 * omniscient audience must therefore not watch the game live while either side has something the other cannot see,
 * or what it shows could reach the table. So while a "?" (A12.1), a concealed unit, or a hidden unit (A12.3, HIP) is in
 * play, the full view trails the game: it shows positions and events up to the start of the current Player Turn, and
 * catches up as each Player Turn ends. With none left it is live again.
 *
 * Pure functions of the state: the server decides the release point, a client folds the released events.
 */

/** What keeps the full view behind the game: a "?" or concealed unit, a hidden unit, or nothing (null). */
export type HeldBy = 'concealment' | 'hidden';

/**
 * Whether either side has a "?" counter, a concealed unit or a hidden unit in play (anything but eliminated): the
 * things A12.1 footnote 18 keeps from the other side. Concealment is named first when both are in play.
 */
export function secretsInPlay(state: GameState): HeldBy | null {
  let hidden = false;
  for (const p of Object.values(state.pieces)) {
    if (p.loc.kind === 'eliminated') continue;
    if (p.defId === CZ_DEF_ID || isConcealed(p)) return 'concealment';
    if (isHidden(p)) hidden = true;
  }
  return hidden ? 'hidden' : null;
}

/** The Player Turn a position is in (`turn:attacker`), or null during setup, which belongs to no Player Turn. */
export const playerTurnOf = (state: GameState): string | null => (state.phase === 'setup' ? null : `${state.turn}:${state.attacker}`);

/** How far the full view is released: through action `seq`; `held` while secrets keep it behind the game. */
export interface FullViewMark {
  seq: number;
  held: HeldBy | null;
}

/**
 * The release point after action `seq`, which took the game from `before` to `after`. With nothing secret in play the
 * view is live (released through `seq`). Otherwise it moves only when the action began a new Player Turn: it is then
 * released through that action, so it shows the position at the start of the new Player Turn and everything before;
 * the actions of a Player Turn in progress stay held. It never goes back (an undo restores the mark it replaced).
 */
export function nextFullViewMark(prev: FullViewMark, before: GameState, after: GameState, seq: number): FullViewMark {
  const held = secretsInPlay(after);
  if (!held) return { seq, held: null };
  const turn = playerTurnOf(after);
  if (turn !== null && turn !== playerTurnOf(before)) return { seq, held };
  return { seq: prev.seq, held };
}

/**
 * A transition's events as the full view holds them: unredacted, but with no dice generator state (a roll's `rng`),
 * which would foretell every die still to be rolled, and with it the dice of the Player Turn being held back.
 */
export function fullViewEvents(events: LoggedEvent[]): LoggedEvent[] {
  return events.map((ev) => {
    if (ev.type !== 'dice.rolled' || !(ev.payload as { rng?: unknown }).rng) return ev;
    const { rng: _rng, ...rest } = ev.payload as Record<string, unknown>;
    void _rng;
    return { ...ev, payload: rest };
  });
}

/** A position as the full view holds it: whole, with the dice generator fixed (`VIEW_RNG`), as every view has it. */
export const fullViewState = (state: GameState): GameState => ({ ...state, rng: VIEW_RNG });
