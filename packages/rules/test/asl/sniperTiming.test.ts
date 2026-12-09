import { describe, expect, it } from 'vitest';
import { CC_OUTCOME_MS, DICE_BEAT_MS, DICE_REVEAL_MS, SNIPER_BEAT_MS, presentationMs, rollBeatMs, sniperBeatKinds, windowLeadMs } from '../../src';

/*
 * The time the screens take to show what comes before a window (ASLRB A14.2-A14.4 with A12.1 footnote 18): each Sniper
 * beat at its Full length, each other roll at the least a roll's toast is held; the Sniper's own rolls are on its card.
 */
const ev = (type: string, payload: Record<string, unknown> = {}) => ({ type, payload });
const F = SNIPER_BEAT_MS.full;

describe('windowLeadMs', () => {
  it('the activating roll, the SAN and the dr before the forfeit window (A14.2)', () => {
    const events = [ev('dice.rolled', { label: 'Prep Fire', dice: [3, 4] }), ev('asl.sniper.activated', { side: 'ru' }), ev('dice.rolled', { label: 'Sniper dr', dice: [1] }), ev('asl.sniper.dr', { side: 'ru', dr: 1, effective: true }), ev('asl.sniper.awaiting')];
    expect(windowLeadMs(events)).toBe(DICE_BEAT_MS.full + F.san + F.dr);
  });

  it('the direction and distance before the reveal window (A14.21); the target, its result and the Check before nothing more (A14.4)', () => {
    expect(sniperBeatKinds(ev('asl.sniper.located'))).toEqual(['direction', 'distance']);
    expect(sniperBeatKinds(ev('asl.sniper.target'))).toEqual(['target', 'result']);
    expect(sniperBeatKinds(ev('asl.sniper.tieDr', { effective: false }))).toEqual(['dr']);
    expect(sniperBeatKinds(ev('asl.sniper.tieDr', { effective: true }))).toEqual(['dr', 'result']);
    expect(sniperBeatKinds(ev('asl.sniper.result'))).toEqual([]);
    expect(windowLeadMs([ev('dice.rolled', { label: 'Random Location DR', dice: [3, 4] }), ev('asl.sniper.located'), ev('decision.pushed')])).toBe(F.direction + F.distance);
  });

  it('nothing before it to show: no lead', () => {
    expect(windowLeadMs([])).toBe(0);
    expect(windowLeadMs([ev('piece.tagged', { id: 'x', tags: {} })])).toBe(0);
  });
});

describe('presentationMs: how long the screen plays an action, and when it shows its last event', () => {
  const roll = (label: string) => ev('dice.rolled', { label, dice: [3, 4] });
  const R = DICE_BEAT_MS.full;

  it('a roll: its beat until the next may land; what it leads to shown as its dice land; a phase change after its beat', () => {
    expect(presentationMs([roll('MC'), ev('piece.tagged')])).toEqual({ queueMs: R, revealMs: DICE_REVEAL_MS.full });
    expect(presentationMs([roll('MC'), ev('turn.phaseEnded'), ev('turn.phaseStarted')])).toEqual({ queueMs: R, revealMs: R });
    expect(presentationMs([roll('MC'), roll('MC')])).toEqual({ queueMs: 2 * R, revealMs: R + DICE_REVEAL_MS.full });
  });

  it('simultaneous CC rolls (SK1 3.8): longer beats, then a beat for their outcomes; one CC roll has none', () => {
    const cc = rollBeatMs('full', true);
    expect(presentationMs([roll('CC ge in P8'), roll('CC ru in P8'), ev('piece.tagged')])).toEqual({ queueMs: 2 * cc + CC_OUTCOME_MS.full, revealMs: 2 * cc });
    expect(presentationMs([roll('CC ge in P8'), ev('piece.tagged')])).toEqual({ queueMs: cc, revealMs: DICE_REVEAL_MS.full });
  });

  it('a Sniper sequence (A14.2-A14.4): each event as its last beat starts, the window after the beats; the attack\'s result beat takes in its effects', () => {
    const F = SNIPER_BEAT_MS.full;
    const dr = [roll('Fire'), ev('asl.sniper.activated', { side: 'ru' }), roll('Sniper dr'), ev('asl.sniper.dr', { side: 'ru', dr: 1, effective: true })];
    expect(presentationMs(dr)).toEqual({ queueMs: R + F.san + F.dr, revealMs: R + F.san });
    expect(presentationMs([...dr, ev('asl.sniper.awaiting'), ev('decision.pushed')])).toEqual({ queueMs: R + F.san + F.dr, revealMs: R + F.san + F.dr });
    // Not effective: the sequence ends with the dr, shown once its beat has played.
    expect(presentationMs([roll('Fire'), ev('asl.sniper.activated'), ev('asl.sniper.dr', { effective: false })]).revealMs).toBe(R + F.san + F.dr);
    // The target, the shot, a wound severity roll within it, the result told on the shot's beat.
    const attack = [ev('asl.sniper.target'), roll('Sniper (ASLRB A14.3): wound severity'), ev('asl.sniper.result')];
    expect(presentationMs(attack)).toEqual({ queueMs: F.target + F.result + R, revealMs: F.target + F.result + DICE_REVEAL_MS.full });
    expect(presentationMs([ev('asl.sniper.target'), ev('piece.tagged'), ev('asl.sniper.result'), ev('decision.pushed')])).toEqual({ queueMs: F.target + F.result, revealMs: F.target + F.result });
  });

  it('an attack called for with no roll\'s toast up opens one; a second attack on one roll opens another (A14.1)', () => {
    expect(presentationMs([ev('asl.sniper.activated')]).queueMs).toBe(R);
    expect(presentationMs([roll('MC'), ev('asl.sniper.activated'), ev('asl.sniper.activated')]).queueMs).toBe(2 * R);
  });

  it('a secret roll and a Sniper\'s own rolls take no time of their own; nor does anything without dice', () => {
    expect(presentationMs([ev('dice.rolled', { label: 'x', dice: [1], secret: 'ru' }), roll('Random Location DR'), ev('piece.moved')])).toEqual({ queueMs: 0, revealMs: 0 });
  });

  it('at Fast the beats are shorter; with effects off nothing waits', () => {
    expect(presentationMs([roll('MC')], 'fast').queueMs).toBe(DICE_BEAT_MS.fast);
    expect(presentationMs([roll('MC')], 'off')).toEqual({ queueMs: 0, revealMs: 0 });
  });
});
