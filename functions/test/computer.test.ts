import { describe, expect, it, vi } from 'vitest';
import { ALL_SCENARIOS, infantryOnly } from '@asl/content';

describe('the computer opponent', () => {
  it('knows a Guns or armor scenario when it sees one', () => {
    const byId = (id: string) => ALL_SCENARIOS.find((s) => s.id === id)!;
    expect(infantryOnly(byId('demo-armor'))).toBe(false);
    expect(infantryOnly(byId('demo-gun-line'))).toBe(false);
    expect(infantryOnly(byId('sk-s28'))).toBe(false);
    expect(infantryOnly(byId('sk-s7'))).toBe(true);
  });

  it('holds Full ASL to the player gate (open to all once released) even when the computer has no scenario restrictions', async () => {
    const { COMPUTER_OPPONENTS, FULL_ASL_RELEASED } = await import('@asl/platform');
    const { requireRuleset, rulesetOf } = await import('../src/lib/scenarios');
    const player = { uid: 'u', token: {} } as never;
    const starter = ALL_SCENARIOS.find((s) => s.id === 'sk-s7')!;
    const full = ALL_SCENARIOS.find((s) => s.id === 'asl-testbed')!;
    // createMatch checks the ruleset before assigning a seat, including in computer mode.
    vi.stubEnv('FUNCTIONS_EMULATOR', undefined);
    try {
      expect(requireRuleset(player, starter)).toBe('starter-kit');
      if (FULL_ASL_RELEASED) expect(requireRuleset(player, full)).toBe('full-asl');
      else expect(() => requireRuleset(player, full)).toThrow(/Full ASL is not open/);
    } finally {
      vi.unstubAllEnvs();
    }
    // Either ruleset may list a scenario: each entry names a catalogued scenario and only sides it has.
    for (const [id, sides] of Object.entries(COMPUTER_OPPONENTS)) {
      const sc = ALL_SCENARIOS.find((s) => s.id === id);
      expect(sc, id).toBeDefined();
      expect(['starter-kit', 'full-asl'], id).toContain(rulesetOf(sc!));
      for (const side of sides) expect(sc!.sides.map((x) => x.side), id).toContain(side);
    }
  });
});

describe('Full ASL', () => {
  it('is closed to players until released: the lobby lists it disabled without the gate, and every Full ASL scenario plays only under its own gated ruleset', async () => {
    const { rulesetsFor } = await import('@asl/platform');
    const { fullAslOpen, rulesetOf } = await import('../src/lib/scenarios');
    expect(rulesetsFor(false, false).find((r) => r.id === 'full-asl')?.enabled).toBe(false);
    const player = { uid: 'u', token: {} } as never;
    const admin = { uid: 'a', token: { admin: true } } as never;
    const emulator = process.env['FUNCTIONS_EMULATOR'];
    delete process.env['FUNCTIONS_EMULATOR'];
    try {
      expect(fullAslOpen(player, false)).toBe(false);
      expect(fullAslOpen(admin, false)).toBe(true);
      expect(fullAslOpen(player, true)).toBe(true);
    } finally {
      if (emulator !== undefined) process.env['FUNCTIONS_EMULATOR'] = emulator;
    }
    for (const s of ALL_SCENARIOS.filter((x) => x.ruleset === 'full-asl')) expect(rulesetOf(s), s.id).toBe('full-asl');
  });
});
