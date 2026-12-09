import type { GameEvent } from '@asl/engine';

/*
 * How long the screen takes to show what comes before a window (ASLRB A12.1 footnote 18, A14.2-A14.4).
 *
 * A window is a choice its owner makes knowing what came before it: the Sniper's forfeit after its dr (A14.2), the reveal of
 * hidden Fortifications after the Random Location DR has named the equidistant hexes (A14.21), the Sniper Check after the
 * attack's result (A14.4). Every screen shows those events beat by beat, each beat of a fixed length by its kind, before
 * the window's choice. Online the window's fixed wait therefore begins only once those beats have played: its deadline
 * is put back by their length at the Full speed (the longest), worked out from the events as the side waiting on the
 * window receives them, which never depend on what the owner holds. The client plays each Sniper beat for exactly these
 * lengths (`SNIPER_BEAT_MS`), and each roll toast of anything else for at least `DICE_BEAT_MS`.
 */

export type SniperBeatKind = 'san' | 'dr' | 'forfeit' | 'direction' | 'distance' | 'move' | 'compare' | 'note' | 'target' | 'result' | 'check' | 'end';
export type BeatSpeed = 'full' | 'fast' | 'off';

/** Each Sniper beat's length (ms) by the animation speed (Full / Fast; Off plays none). */
export const SNIPER_BEAT_MS: Record<BeatSpeed, Record<SniperBeatKind, number>> = {
  full: { san: 1400, dr: 1200, forfeit: 1000, direction: 1000, distance: 1000, move: 800, compare: 1000, note: 900, target: 1200, result: 1400, check: 1400, end: 0 },
  fast: { san: 700, dr: 600, forfeit: 500, direction: 500, distance: 500, move: 400, compare: 500, note: 450, target: 600, result: 700, check: 700, end: 0 },
  off: { san: 0, dr: 0, forfeit: 0, direction: 0, distance: 0, move: 0, compare: 0, note: 0, target: 0, result: 0, check: 0, end: 0 },
};

/** The least a roll's toast holds the screen before the next one, at each speed (ms). */
export const DICE_BEAT_MS: Record<BeatSpeed, number> = { full: 1600, fast: 800, off: 0 };

/** The rolls a Sniper sequence makes: shown on its card, never as toasts of their own. */
export const SNIPER_ROLL = /^(Sniper dr|Random Location DR|Sniper target Random Selection: .*|Sniper Check DR)$/;
export const isSniperRoll = (label: string): boolean => SNIPER_ROLL.test(label);

/** The Sniper beats an event starts (the client's `SniperTimeline` plays the same kinds). */
export function sniperBeatKinds(e: Pick<GameEvent, 'type' | 'payload'>): SniperBeatKind[] {
  const p = (e.payload ?? {}) as Record<string, unknown>;
  switch (e.type) {
    case 'asl.sniper.dr':
      return ['san', 'dr'];
    case 'asl.sniper.forfeit':
      return ['forfeit'];
    case 'asl.sniper.located':
      return ['direction', 'distance'];
    case 'asl.sniper.moved':
      return ['move'];
    case 'asl.sniper.compared':
      return ['compare'];
    case 'asl.sniper.noEligible':
    case 'asl.sniper.declared':
    case 'asl.sniper.selection':
    case 'asl.sniper.noTarget':
    case 'asl.sniper.pinnedForfeit':
    case 'asl.sniper.dropped':
      return ['note'];
    case 'asl.sniper.target':
      return ['target', 'result'];
    case 'asl.sniper.tieDr':
      return p['effective'] ? ['dr', 'result'] : ['dr'];
    case 'asl.sniper.check':
      return ['check'];
    default:
      return [];
  }
}

/** From a roll's toast appearing to its results showing on the board, at each speed (ms). */
export const DICE_REVEAL_MS: Record<BeatSpeed, number> = { full: 450, fast: 250, off: 0 };
/** A Close Combat roll's beat is this many roll beats long: its outcome stays up before the other side's roll lands. */
export const CC_BEAT = 1.75;
/** The beat that shows the outcomes of simultaneous Close Combat rolls once every roll has landed (SK1 3.8), at each speed (ms). */
export const CC_OUTCOME_MS: Record<BeatSpeed, number> = { full: 1000, fast: 500, off: 0 };

/** Events that move the game to another phase or turn (or end it): they wait until the roll before them has played out. */
export const PHASE_EVENTS: ReadonlySet<string> = new Set(['turn.phaseEnded', 'turn.phaseStarted', 'turn.playerTurn', 'game.ended']);

/** A Close Combat roll (one side's attack in a Location). */
export const isCcRoll = (label: string): boolean => /^CC \S+ in /.test(label);

/** A roll or event that belongs to a run of simultaneous Close Combat rolls: the CC DRs, a Leader Creation and its new leader. */
export function ccRollOrPromotion(e: Pick<GameEvent, 'type' | 'payload'>): boolean {
  const p = (e.payload ?? {}) as { label?: unknown; tags?: Record<string, unknown> };
  if (e.type === 'dice.rolled') return /^CC \S+ in |^Leader Creation for |MMC the new leader defends with/.test(String(p.label ?? ''));
  return e.type === 'piece.created' || e.type === 'sk1.leaderCreation' || (e.type === 'piece.tagged' && !!p.tags && 'stackedOn' in p.tags);
}

/** The length (ms) of a roll's beat on the screen: its toast, held until the next one may land. */
export const rollBeatMs = (level: BeatSpeed, cc: boolean): number => (cc ? DICE_BEAT_MS[level] * CC_BEAT : DICE_BEAT_MS[level]);

/** How the screen plays one committed action: `queueMs` until what follows it may start, `revealMs` until its last event is shown. */
export interface PresentationTiming {
  queueMs: number;
  revealMs: number;
}

/** An event whose Sniper sequence ends with it (the dr not effective, the counter repositioned, no target): its card is complete. */
export function endsSniperSequence(e: Pick<GameEvent, 'type' | 'payload'>): boolean {
  const p = (e.payload ?? {}) as Record<string, unknown>;
  return (e.type === 'asl.sniper.dr' && p['effective'] !== true) || (e.type === 'asl.sniper.moved' && !!p['reposition']) || e.type === 'asl.sniper.noTarget';
}

/**
 * How long (ms) the screen takes to play the events of one action at `level` (Full by default), beat by beat, as the
 * client's effects do, and when it shows the action's last event (a window it opens, say):
 * - each roll is a beat of `rollBeatMs`; what it leads to is shown `DICE_REVEAL_MS` after it lands, and what follows a
 *   phase change in it once it has ended;
 * - each Sniper beat is of its kind's length (`SNIPER_BEAT_MS`), its event shown as its last beat starts (as it ends when
 *   that is the sequence's end); the attack's result beat takes in the attack's effects; what follows a Sniper beat is
 *   shown once it has ended;
 * - the outcomes of simultaneous Close Combat rolls are a beat of `CC_OUTCOME_MS`;
 * - an attack called for with no roll's toast up opens a toast of its own;
 * - anything else is shown with the beat it falls in, and takes no time of its own.
 * `events` are the public ones, so the time never depends on what either side holds.
 *
 * The client queues each action's beats behind those still playing; the server keeps the same queue (its presentation
 * clock) to start a window's fixed wait once the window has been shown (ASLRB A12.1 footnote 18, A14.2-A14.4).
 */
export function presentationMs(events: Pick<GameEvent, 'type' | 'payload'>[], level: BeatSpeed = 'full'): PresentationTiming {
  if (level === 'off') return { queueMs: 0, revealMs: 0 };
  /** A beat that takes in the events after it until the next one: a roll's, the attack's result, the CC outcomes. */
  type Open = { kind: 'roll' | 'fixed'; start: number; ms: number; split: boolean };
  let time = 0;
  /** When what follows the beats so far is shown (the last beat with a length: its end, or a roll's reveal). */
  let after = 0;
  let cur = null as Open | null;
  /** When the last event so far is shown; null: with what follows the beats (`after`). */
  let lastAt: number | null = 0;
  /** A roll's toast is up that an attack called for may go on (no Sniper beat since, nor an attack already on it). */
  let toast = false;
  /** The attack's result beat, opened by its target, while its result is still to be told. */
  let result = null as Open | null;
  let ccRolls = 0;
  const push = (kind: Open['kind'], start: number, ms: number, split: boolean) => {
    time = start + ms;
    if (ms > 0) after = kind === 'roll' && !split ? start + DICE_REVEAL_MS[level] : start + ms;
  };
  const close = () => {
    if (cur) push(cur.kind, cur.start, cur.ms, cur.split);
    cur = null;
  };
  const open = (kind: Open['kind'], ms: number) => {
    close();
    cur = { kind, start: time, ms, split: false };
  };
  /** When an event in the open beat is shown. */
  const inOpen = (b: Open) => (b.split ? b.start + b.ms : b.kind === 'roll' ? b.start + DICE_REVEAL_MS[level] : b.start);
  for (const e of events) {
    const p = (e.payload ?? {}) as Record<string, unknown>;
    if (ccRolls && !ccRollOrPromotion(e)) {
      if (ccRolls > 1) open('fixed', CC_OUTCOME_MS[level]);
      ccRolls = 0;
    }
    if (PHASE_EVENTS.has(e.type) && cur) cur.split = true;
    if (e.type === 'asl.sniper.activated' || e.type === 'asl.sniper.pinnedForfeit') {
      if (!toast) open('roll', rollBeatMs(level, false));
      toast = false;
    }
    let placed = false;
    if (e.type === 'asl.sniper.result' && result) {
      // The result completes the beat its target opened: told as that beat starts, if it is still open.
      if (cur && cur === result) {
        lastAt = inOpen(cur);
        close();
        placed = true;
      }
      result = null;
    } else {
      const kinds = sniperBeatKinds(e);
      kinds.forEach((k, i) => {
        toast = false;
        const opens = k === 'result' && i === kinds.length - 1;
        if (opens) {
          open('fixed', SNIPER_BEAT_MS[level][k]);
          result = cur;
          return;
        }
        close();
        const start = time;
        push('fixed', start, SNIPER_BEAT_MS[level][k], false);
        if (i === kinds.length - 1) lastAt = endsSniperSequence(e) ? time : start;
      });
      if (kinds.length && !cur) placed = true;
    }
    if (e.type === 'dice.rolled') {
      const label = String(p['label'] ?? '');
      // A secret roll is shown only to its side; a Sniper's own rolls are on its card.
      if (p['secret'] === undefined && !isSniperRoll(label)) {
        const cc = isCcRoll(label);
        open('roll', rollBeatMs(level, cc));
        toast = true;
        if (cc) ccRolls++;
      }
    }
    // An event no beat of its own placed is shown with the open beat, else with what follows the beats.
    if (!placed) lastAt = cur ? inOpen(cur) : null;
  }
  close();
  return { queueMs: time, revealMs: lastAt ?? after };
}

/**
 * How long (ms, at Full) the events of an action take to show before the window it leaves open (`presentationMs`).
 * `events` are the public ones.
 */
export function windowLeadMs(events: Pick<GameEvent, 'type' | 'payload'>[]): number {
  return presentationMs(events).revealMs;
}
