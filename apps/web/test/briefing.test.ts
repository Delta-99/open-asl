import { describe, expect, it } from 'vitest';
import { COUNTERS, scenarioById } from '@asl/content';
import { counterNotes } from '../src/game/counterNotes';
import { describeVictory, monthConditions, setupRule, setupRuleNow, sideCounterCount } from '../src/panels/Briefing';

describe('victory conditions in words', () => {
  it('names buildings by the hexes the card uses, never by engine ids', () => {
    const s29 = scenarioById('sk-s29')!;
    const text = describeVictory(s29.victory[0]!, s29);
    expect(text).toBe('The Americans win at game end if they control all of the buildings at P1 (O3/P1/P2), and they control at least 5 of 9 buildings.');
    expect(text).not.toMatch(/[a-z]-B\d+/);
  });

  it('keeps hex lists as hex names', () => {
    const demo = scenarioById('demo-crossroads')!;
    expect(describeVictory(demo.victory[0]!, demo)).toBe('The Americans win at game end if they control all of P5, P6.');
  });
});

describe('immediate control victories', () => {
  it('says so, naming the building as the card does', () => {
    const s31 = scenarioById('sk-s31')!;
    expect(describeVictory(s31.victory[0]!, s31)).toBe('The Italians win immediately if they control all of the buildings at EE7.');
  });
});

describe('Convoy exit victory (ASLRB E11)', () => {
  it('words the card\'s "exit ≥ 10 vehicles off the west edge in one or two Convoys", not "special victory conditions"', () => {
    const g = scenarioById('asl-classic-g')!;
    expect(describeVictory(g.victory[0]!, g)).toBe('The Germans win immediately if they have exited at least 10 vehicles off the west edge in one or two Convoys.');
  });
});

describe('order of battle counter count', () => {
  it('counts every counter the side sets up, its SW included, as the set-up tray does (a vehicle\'s own MGs are part of it)', () => {
    const a = scenarioById('asl-classic-a')!;
    const units = a.forces.filter((f) => f.side === 'ge').reduce((n, f) => n + f.units.reduce((m, u) => m + u.count, 0), 0);
    const sw = a.forces.filter((f) => f.side === 'ge').reduce((n, f) => n + f.units.reduce((m, u) => m + u.count * (u.withSw ?? []).filter((d) => !(COUNTERS[d] as { fixed?: boolean } | undefined)?.fixed).length, 0), 0);
    expect(sw).toBeGreaterThan(0);
    expect(sideCounterCount(a, 'ge')).toBe(units + sw);
  });
});

describe('setup in words', () => {
  it('words an entry along every edge as any edge', () => {
    const s29 = scenarioById('sk-s29')!;
    const am = s29.forces.find((f) => f.id === 'am')!;
    expect(setupRule(am, s29)).toBe('enter on Turn 1 along the north edge');
    expect(setupRule({ ...am, setup: { kind: 'enter', turn: 1, edge: 'N,E,S,W' } }, s29)).toBe('Enter on Turn 1 along any edge');
  });
  it('a force due on Turn 1 still offboard on Turn 2 (kept offboard, D16.8) is told to enter in this or a later MPh, not "on Turn 1"', () => {
    const swim = { id: 'swim', side: 'am', units: [], setup: { kind: 'enter' as const, turn: 1, edge: 'W', description: 'enter on Turn 1 along the west edge (D16.8)' } };
    const sc = { boards: [{ board: 'y', position: '0,0' }] } as never;
    expect(setupRuleNow(swim as never, sc, 1)).toBe('enter on Turn 1 along the west edge (D16.8)');
    expect(setupRuleNow(swim as never, sc, 2)).toBe('Due on Turn 1, still offboard: enter along the west edge in this or a later friendly MPh');
  });
});

describe('counter notes', () => {
  it('the Type 89 knee mortar lists its short-range limits beside its printed ROF (SK4 Japanese Ordnance Notes)', () => {
    expect(counterNotes(COUNTERS['ja.MTR']!)).toEqual(expect.arrayContaining(['ROF 2', 'HE at 1–2 hexes: ROF 1, no Air Burst', 'WP only at 1–5 hexes: ROF 1, Dispersed, no Air Burst', 'Smoke only at 3–10 hexes']));
    expect(counterNotes(COUNTERS['ge.MTR']!).join(' ')).not.toMatch(/Air Burst/);
  });
  it('Backblast is a BAZ or PSK note only: a PIAT fires from inside a building with no penalty (SK4 4.4.3)', () => {
    for (const id of ['am.BAZ43', 'ge.PSK']) expect(counterNotes(COUNTERS[id]!)).toContain('Backblast from inside a building: +2 To Hit or a 1 FP attack on the hex');
    const piat = counterNotes(COUNTERS['br.PIAT']!);
    expect(piat).toContain('No Backblast: fires from inside a building with no penalty');
    expect(piat.some((n) => /^Backblast/.test(n))).toBe(false);
  });
});

describe("the month's conditions", () => {
  // Grain is in season June–September and Open Ground otherwise (SK1 terrain).
  it('says what the month does to grain', () => {
    const s29 = scenarioById('sk-s29')!;
    expect(s29.month).toBe(8);
    expect(monthConditions(s29)).toBe('grain in season: Hindrance, 1½ MF');
    expect(monthConditions({ ...s29, month: 10 })).toBe('grain is Open Ground');
    expect(monthConditions({ ...s29, month: 6 })).toBe('grain in season: Hindrance, 1½ MF');
    expect(monthConditions({ ...s29, month: 5 })).toBe('grain is Open Ground');
  });

  it('follows an SSR that puts grain in or out of season whatever the month, as the rules do', () => {
    const s29 = scenarioById('sk-s29')!;
    const inSeason = { module: 'season-override', params: { grain: true }, text: 'Grain is in season.' };
    expect(monthConditions({ ...s29, month: 11, ssr: [...s29.ssr, inSeason] })).toBe('grain in season (SSR): Hindrance, 1½ MF');
    expect(monthConditions({ ...s29, month: 7, ssr: [...s29.ssr, { ...inSeason, params: { grain: false } }] })).toBe('grain is Open Ground (SSR)');
  });

  it('says nothing on boards without grain, or where an SSR makes the grain another terrain', () => {
    const s29 = scenarioById('sk-s29')!;
    expect(monthConditions({ ...s29, boards: [{ board: 'z', position: '0,0' }] })).toBeNull();
    expect(monthConditions(scenarioById('sk-s33')!)).toBeNull();
  });
});

describe('counter notes', () => {
  it('give a squad its broken Morale even when it equals the unbroken one (SK1 3.1: rally and MC against it)', () => {
    expect(counterNotes(COUNTERS['ge.548']!)).toContain('morale 8 (8 broken)');
    expect(counterNotes(COUNTERS['ge.238h']!)).toContain('morale 8 (7 broken)');
  });
});
