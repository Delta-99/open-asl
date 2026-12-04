import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { ASL_TESTBED_INTEGRITY_SCENARIO, fixtureActions, newGame } from '@asl/content';
import { INTEGRITY_EXT, INTEGRITY_REGAIN_DECISION, integrityOf } from '@asl/rules';
import { describeEvents } from '../src/game/describe';
import { elrShown, integrityCell, regainAsk } from '../src/game/integrity';
import { optionalRulesNote } from '../src/match/scenarios';
import { integrityLossesText, ledgerTitle } from '../src/panels/CasualtyLedger';
import { slow } from '../../../testing/slow';

/*
 * Battlefield Integrity in the app (ASLRB A16): the HUD's BI cell and current ELR, the regain question's text, the log
 * lines, and the lobby's note that the optional rule is on (A.4). No hidden unit is named (A12.3).
 */

function load() {
  const g = newGame(ASL_TESTBED_INTEGRITY_SCENARIO, 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, 'bi-unopposed')) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const withRecord = (engine: ReturnType<typeof load>['engine'], s: GameState, side: string, patch: Record<string, unknown>): GameState => ({
  ...s,
  ext: { ...s.ext, [INTEGRITY_EXT]: { ...((s.ext[INTEGRITY_EXT] as object) ?? {}), [side]: { ...integrityOf(engine.env(s), side)!, ...patch } } },
});

describe('the HUD (A16.1, A16.2)', () => {
  it('the BI cell gives tally / base and the losses; its tooltip the next check\'s cases, no unit named', () => {
    const { engine, state } = load();
    const s = withRecord(engine, state, 'ru', { tally: 4, losses: 1 });
    const cell = integrityCell(engine.env(s), 'ru')!;
    expect(cell.text).toBe('4/9 · 1 loss');
    expect(cell.tip).toMatch(/Casualty Tally 4 BPV of an Integrity Base of 9/);
    // The next check: +2 (A), -1 for the 9-1 (C), -1 for the Unopposed T-34 (D).
    expect(cell.tip).toContain('+2 Integrity Base Losses, -1 best Good Order leader, -1 Russian Unopposed Armor (net 0)');
    expect(cell.tip).not.toMatch(/9-1|T-34/);
    expect(integrityCell(engine.env(state), 'ge')!.text).toBe('0/10');
  }, slow(30_000));

  it('the current ELR beside the card\'s after a drop; the Starter Kit and an unchanged side show the card\'s', () => {
    const { engine, state } = load();
    const s = withRecord(engine, state, 'ge', { elrLost: { side: 1 } });
    expect(elrShown(engine.env(s), 'ge')).toEqual([{ nationality: 'ge', printed: 3, current: 2 }]);
    expect(elrShown(engine.env(s), 'ru')).toEqual([{ nationality: 'ru', printed: 3, current: 3 }]);
  }, slow(30_000));
});

describe('the regain question (A16.3)', () => {
  it('lists only the negative DRM it was asked with, and what a success does', () => {
    const { engine, state } = load();
    const s0 = withRecord(engine, state, 'ge', { elrLost: { side: 1 }, losses: 2, base: 13 });
    const cases = [{ id: 'C', drm: -2, label: '-2 best Good Order leader' }, { id: 'R', drm: -3, label: '-3 reinforcements (3 of the Integrity Base 13)' }];
    const d = { id: 'd1', kind: INTEGRITY_REGAIN_DECISION, owner: 'ge', deadlineClass: 'interrupt', data: { side: 'ge', trigger: 'reinforcements', added: 3, base: 13, cases } };
    const s: GameState = { ...s0, decisions: [...s0.decisions, d as never] };
    const ask = regainAsk(engine.env(s), d as never, 'ge')!;
    expect(ask.lines.join(' ')).toContain('raising the Integrity Base by 3 to 13 (A16.12)');
    expect(ask.lines.join(' ')).toContain('A Final DR ≤ 2 (a DR of 7 or less) regains one level, ELR 2 → 3, and clears the +2 Integrity Base Loss DRM.');
    expect(ask.lines.join(' ')).toContain('-2 best Good Order leader, -3 reinforcements (3 of the Integrity Base 13)');
    expect(regainAsk(engine.env(s), d as never, 'ru')).toBeNull();
    const none = withRecord(engine, state, 'ge', { losses: 1 });
    expect(regainAsk(engine.env(none), { ...d, data: { side: 'ge', trigger: 'hardening', cases: [] } } as never, 'ge')!.lines.join(' ')).toContain('No ELR lost: a success (Final DR ≤ 2, a DR of 2 or less) only clears the +1');
  }, slow(30_000));
});

describe('the log (A16.2, A16.3)', () => {
  it('the check, the loss, the reinforcements and the attempt each have their line, with the rule', () => {
    const { engine, state } = load();
    const lines = (type: string, payload: Record<string, unknown>) => describeEvents(engine.env(state), [{ seq: 1, type, payload }] as never, null).map((x) => x.text);
    expect(lines('asl.integrity.check', { side: 'ru', dice: [6, 4], cases: [{ id: 'A', drm: 2, label: '+2 Integrity Base Losses' }, { id: 'C', drm: -1, label: '-1 best Good Order leader' }], drm: 1, final: 11, losses: 2, base: 9, lowered: false, elr: [{ group: 'side', from: 3, to: 3 }] })).toEqual([
      'Russian Integrity Check: DR 10 +2 Integrity Base Losses -1 best Good Order leader = 11: no ELR loss (A16.2)',
    ]);
    expect(lines('asl.integrity.check', { side: 'ru', dice: [6, 6], cases: [{ id: 'A', drm: 1, label: '+1 Integrity Base Loss' }], drm: 1, final: 13, losses: 1, base: 9, lowered: true, elr: [{ group: 'side', from: 3, to: 2 }, { group: 'underlined', from: 5, to: 4 }] })[0]).toBe(
      'Russian Integrity Check: DR 12 +1 Integrity Base Loss = 13: ELR 3 → 2, underlined Morale 5 → 4 (A16.2, A16.21)',
    );
    expect(lines('asl.integrity.base', { side: 'ge', bpv: 30, added: 3, base: 13, armor: true })[0]).toBe('German reinforcements: 30 MMC BPV and armor received; the Integrity Base +3 to 13 (A16.12)');
    expect(lines('asl.integrity.regain', { side: 'ge', trigger: 'reinforcements', attempt: true, dice: [1, 3], cases: [{ id: 'C', drm: -2, label: '-2 best Good Order leader' }], drm: -2, final: 2, success: true, cleared: 1, elr: [{ group: 'side', from: 2, to: 3 }] })[0]).toBe(
      'German attempt to regain ELR on receiving reinforcements: DR 4 -2 best Good Order leader = 2: ELR 2 → 3; the +1 Integrity Base Loss DRM cleared (A16.3)',
    );
    expect(lines('asl.integrity.regain', { side: 'ge', trigger: 'hardening', attempt: false, dice: [], cases: [], drm: 0, final: null, success: false, cleared: 0, elr: [] })[0]).toBe('German declines to attempt to regain ELR after a leader\'s Battle Hardening (A16.3)');
  }, slow(30_000));
});

describe('the lobby (A.4)', () => {
  it('a match on a card with Battlefield Integrity says whether it is on; a card without it says nothing', () => {
    expect(optionalRulesNote('asl-testbed-integrity', [])).toBe('Battlefield Integrity (A16) on');
    expect(optionalRulesNote('asl-testbed-integrity', ['off:battlefield-integrity'])).toBe('Battlefield Integrity (A16) off');
    expect(optionalRulesNote('asl-testbed', [])).toBeNull();
  });
});

describe('the ledger (A16.1, A16.2)', () => {
  it('is titled Battlefield Integrity when the card keeps no other tally, and says the next check\'s Case A', () => {
    const none = { anyClear: false, anyMmc: false, anyAfv: false, anyFp: false, anyVp: false };
    expect(ledgerTitle({ ...none, tallies: 0, integrity: true })).toBe('Battlefield Integrity');
    expect(ledgerTitle({ ...none, tallies: 2, integrity: true })).toBe('Casualty victory points');
    expect(integrityLossesText(1)).toBe('1 Integrity Base Loss: the next check +2 (A16.2 Case A)');
    expect(integrityLossesText(0)).toBe('no Integrity Base Loss yet: the next check +1 (A16.2 Case A)');
  });
});
