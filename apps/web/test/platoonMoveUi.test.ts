import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { PLATOONS_EXT, aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { platoonMoveEntries, platoonProgress, platoonWindowCallout, platoonWindowEntry, platoonWindowPanel, platoonWindowView } from '../src/game/platoonMoveUi';
import { describeEvents } from '../src/game/describe';

/*
 * Platoon Movement by Impulses on the wheel (ASLRB D14.21, D14.31, D14.33): two T-34 M41 of one platoon on board u, a squad
 * beneath one of them, a German squad far away.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCN = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const tank = (id: string, hex: string): PieceSpec => ({ id, def: 'ru.T34M41', side: 'ru', hex, tags: { vca: 0, ca: 0 } as PieceSpec['tags'] });
const bed = () => {
  const g = makeEngine({ board: 'u', scenario: SCN as never, modules: ASL, startPhase: 'MPh', pieces: [tank('a', 'uE4'), tank('b', 'uE5'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK10' }] });
  return { ...g, state: { ...g.state, ext: { ...g.state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b'] } } } } } as GameState };
};
type Bed = ReturnType<typeof bed>;
const check = (g: Bed, s: GameState) => (a: Omit<Action, 'decisionId' | 'side'>) => g.engine.validate(s, { ...a, side: 'ru', decisionId: g.engine.currentDecision(s)!.id } as Action);
const entries = (g: Bed, s: GameState, v: string) => platoonMoveEntries(g.engine.env(s), s.pieces[v]!, 'ru', check(g, s));

describe('platoon Impulse entries (ASLRB D14.21, D14.31, D14.33)', () => {
  it('offers the move and the Armored Assault; then Take up, End Impulse greyed with its reason, and End the move; a member that acted is no longer offered', () => {
    const g = bed();
    let s = g.state;
    const start = entries(g, s, 'a');
    expect(start.map((e) => [e.label, e.disabled])).toEqual([
      ['Move platoon by Impulses', null],
      ['Move platoon, 4-4-7 Armored Assault with T-34 M41 A', null],
      ['Move platoon, 4-4-7 Armored Assault with T-34 M41 A (Double Time)', null],
      ['Move platoon, 4-4-7 Armored Assault with T-34 M41 A (Assault Movement)', null],
    ]);
    expect(start[2]!.action).toMatchObject({ aa: { vehicle: 'a', units: ['r'], doubleTime: true } });
    expect(start[3]!.hint).toMatch(/A4\.61/);
    expect(start[0]!.hint).toMatch(/D14\.21/);
    s = act(g.engine, s, start[0]!.action).state;
    let on = entries(g, s, 'b');
    expect(on.map((e) => e.label)).toEqual(['Take up T-34 M41 B (Impulse 1)', 'End Impulse 1', "End the platoon's move"]);
    expect(on[0]!.disabled).toBeNull();
    s = act(g.engine, s, on[0]!.action).state;
    // b taken up but no MP spent yet: a may be taken up instead (its hex's wheel lists it).
    expect(entries(g, s, 'a').find((e) => e.action.type === 'platoon.act')).toMatchObject({ label: 'Take up T-34 M41 A (Impulse 1)', disabled: null });
    s = act(g.engine, s, { type: 'vmove.start', vehicle: 'b' } as never).state;
    // b started and a has not: the Impulse may not end until both share their status.
    on = entries(g, s, 'a');
    expect(on.find((e) => e.label === 'End Impulse 1')!.disabled).toMatch(/D14\.21/);
    expect(entries(g, s, 'b').some((e) => e.action.type === 'platoon.act' && !e.disabled)).toBe(false);
  });
});

describe('platoon Armored Assault declarations greyed with their reasons (ASLRB D14.333, A4.5)', () => {
  it('a CX squad beneath the member: the Double Time entry is greyed with the engine\'s reason, the others open', () => {
    const g = bed();
    const s = { ...g.state, pieces: { ...g.state.pieces, r: { ...g.state.pieces['r']!, tags: { cx: true } } } } as GameState;
    const start = entries(g, s, 'a');
    expect(start[1]!.disabled).toBeNull();
    expect(start[2]!.disabled).toMatch(/CX|Double Time/);
    expect(start[3]!.disabled).toBeNull();
  });
});

describe('the platoon Impulse end as one opportunity (ASLRB D14.32)', () => {
  it('the DEFENDER\'s panel names the Impulse, not a move\'s end, and lists the other AFV; their hex offers "Fire at … now"; the pass is the whole Impulse\'s', () => {
    const g = makeEngine({ board: 'u', scenario: SCN as never, modules: ASL, startPhase: 'MPh', pieces: [{ ...tank('a', 'uE4'), tags: { vca: 0, ca: 0, ce: true } }, { ...tank('b', 'uE5'), tags: { vca: 0, ca: 0, ce: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG5' }] });
    let s = { ...g.state, ext: { ...g.state.ext, [PLATOONS_EXT]: { next: 2, list: { P1: { id: 'P1', side: 'ru', members: ['a', 'b'] } } } } } as GameState;
    s = act(g.engine, s, { type: 'platoon.move', platoon: 'P1' } as never).state;
    for (const v of ['a', 'b']) {
      s = act(g.engine, s, { type: 'platoon.act', vehicle: v } as never).state;
      if (v === 'b') g.engine.forceDice(1, 1);
      s = act(g.engine, s, { type: 'vmove.start', vehicle: v } as never).state;
    }
    const env = g.engine.env(s);
    expect(g.engine.currentDecision(s)?.kind).toBe('firstFire');
    const panel = platoonWindowPanel(env, (h) => h, true)!;
    expect(panel.title).toMatch(/^Platoon Impulse 1 over · First Fire at T-34 M41 A uE4/);
    expect(panel.text).toMatch(/T-34 M41 B uE5.*right-click.*Pass ends your First Fire at the whole Impulse/);
    expect(`${panel.title} ${panel.text}`).not.toMatch(/stopped|ends there|last chance/i);
    expect(platoonWindowPanel(env, (h) => h, false)!.text).toMatch(/platoon moves on/);
    expect(platoonWindowCallout(env, 'uE4')).toBe('Platoon Impulse 1 over · First Fire at uE4');
    const legal = g.engine.legalActions(s, 'ge');
    expect(platoonWindowEntry(env, 'uE5', legal)).toMatchObject({ label: 'Fire at T-34 M41 B now', disabled: null, action: { type: 'platoon.window', vehicle: 'b' } });
    expect(platoonWindowEntry(env, 'uE4', legal)).toBeNull();
    // Turned to b: a's window, left, still comes after it, but is not turned back to: greyed with its reason.
    s = act(g.engine, s, { type: 'platoon.window', vehicle: 'b' } as never).state;
    expect(platoonWindowEntry(g.engine.env(s), 'uE4', g.engine.legalActions(s, 'ge'))?.disabled).toBeTruthy();
    // ... and the panel does not tell him to right-click it: no other AFV is open to turn to.
    expect(platoonWindowView(g.engine.env(s))!.others).toEqual([]);
    expect(platoonWindowPanel(g.engine.env(s), (h) => h, true)!.text).not.toMatch(/right-click/);
    s = act(g.engine, s, { type: 'platoon.pass' } as never).state;
    expect(g.engine.currentDecision(s)?.kind).toBe('phase');
    expect(platoonWindowView(g.engine.env(s))).toBeNull();
    // The ATTACKER's progress line for Impulse 2.
    expect(platoonProgress(g.engine.env(s))).toMatch(/^Platoon P1, Impulse 2: 0 MP so far; acted: none; to act: T-34 M41 A, T-34 M41 B/);
    s = act(g.engine, s, { type: 'platoon.act', vehicle: 'a' } as never).state;
    expect(platoonProgress(g.engine.env(s))).toMatch(/acting: T-34 M41 A; acted: none; to act: T-34 M41 B/);
  });
});

describe('the platoon\'s log lines (ASLRB D14.21, D14.31)', () => {
  it('the Impulse, its one Bog/MR/Stall DR with each AFV\'s DRM and result, the last Delay, the move\'s end', () => {
    const g = bed();
    const env = g.engine.env(g.state);
    const lines = describeEvents(env, [
      { seq: 1, type: 'asl.platoon.moveStarted', payload: { platoon: 'P1', members: ['a', 'b'], left: [] } },
      { seq: 2, type: 'asl.platoon.impulseStart', payload: { platoon: 'P1', impulse: 1, members: ['a', 'b'] } },
      { seq: 3, type: 'asl.platoon.check', payload: { kind: 'mr', dr: [2, 3], members: [{ vehicle: 'a', drm: 0, final: 5 }, { vehicle: 'b', drm: 0, final: 5 }], hit: [] } },
      { seq: 4, type: 'asl.platoon.check', payload: { kind: 'bog', dr: [3, 3], members: [{ vehicle: 'a', drm: 3, final: 9 }, { vehicle: 'b', drm: 1, final: 7 }], hit: [] } },
      { seq: 5, type: 'asl.platoon.check', payload: { kind: 'stall', dr: [6, 5], members: [{ vehicle: 'a', drm: 0, final: 11 }], hit: [], stalled: true } },
      { seq: 6, type: 'asl.platoon.impulse', payload: { platoon: 'P1', impulse: 1, mp: 2, members: ['a', 'b'], entered: ['a'] } },
      { seq: 7, type: 'asl.platoon.finalDelay', payload: { platoon: 'P1', mp: 4 } },
      { seq: 8, type: 'asl.platoon.moveEnded', payload: { platoon: 'P1', why: 'declared over' } },
    ] as never).map((l) => l.text);
    expect(lines).toEqual([
      'Platoon P1 moves by Impulses: Russian T-34 M41 A, Russian T-34 M41 B (ASLRB D14.21, D14.3)',
      'Platoon P1: Impulse 1 (ASLRB D14.31)',
      'Platoon Mechanical Reliability DR 3+2=5 (Russian T-34 M41 A, Russian T-34 M41 B) → no breakdown (ASLRB D14.21, D2.51)',
      'Platoon Bog Check DR 3+3=6 (Russian T-34 M41 A +3 → 9, Russian T-34 M41 B +1 → 7) → none bogs (ASLRB D14.21, D8.21)',
      'Platoon Stall DR 5+6=11 (Russian T-34 M41 A) → Stall (ASLRB D14.21)',
      'Platoon P1: Impulse 1 over, 2 MP charged to every AFV; entered a new hex: Russian T-34 M41 A (ASLRB D14.31)',
      'Platoon P1 ends its move Stopped: every AFV Delays its last 4 MP, a last Impulse (ASLRB D2.17, D14.31)',
      "Platoon P1's move ends (ASLRB D14.21)",
    ]);
  });

  it('an Armored Assault broken off to move first is one line, not "move on alone after it" as well (ASLRB D14.331)', () => {
    const g = bed();
    const lines = describeEvents(g.engine.env(g.state), [
      { seq: 1, type: 'asl.armoredAssault', payload: { kind: 'split', vehicle: 'a', units: ['r'] } },
      { seq: 2, type: 'asl.armoredAssault', payload: { kind: 'postpone', vehicle: 'a', units: ['r'] } },
    ] as never).map((l) => l.text);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/move on first; .*T-34 M41 A waits for them \(D14\.331\)/);
  });

  it('a lone AFV with a Human Wave is no platoon by name, and one AFV "moves" with it (ASLRB D14.332)', () => {
    const g = bed();
    const lines = describeEvents(g.engine.env(g.state), [
      { seq: 1, type: 'asl.humanWave.armoredAssault', payload: { vehicles: ['a'], units: [] } },
      { seq: 2, type: 'asl.platoon.moveStarted', payload: { platoon: 'hw', members: ['a'], left: [] } },
      { seq: 3, type: 'asl.platoon.impulseStart', payload: { platoon: 'hw1.ru.9-1', impulse: 1, members: ['a'] } },
    ] as never).map((l) => l.text.trim());
    expect(lines[0]).toMatch(/^Russian T-34 M41 A moves with the Human Wave/);
    expect(lines[1]).toBe('Platoon (with the Human Wave) moves by Impulses: Russian T-34 M41 A (ASLRB D14.21, D14.3)');
    expect(lines[2]).toBe('Platoon (with the Human Wave): Impulse 1 (ASLRB D14.31)');
  });

  it('a vehicle smoke dispenser DR is told once, on its own line, not also as a roll under another line (ASLRB D13.3)', () => {
    const g = bed();
    const lines = describeEvents(g.engine.env(g.state), [
      { seq: 1, type: 'dice.rolled', payload: { label: 'sM4 smoke by a', dice: [3, 3] } },
      { seq: 2, type: 'sk3.vehicle.smoke', payload: { vehicle: 'a', kind: 'sM', n: 4, dr: [3, 3], drm: 0, placed: false, hex: 'uE4' } },
      { seq: 3, type: 'dice.rolled', payload: { label: 'sM4 smoke by ?', dice: [2, 2] } },
    ] as never).map((l) => l.text.trim());
    expect(lines.filter((l) => /smoke/i.test(l))).toHaveLength(2);
    expect(lines.some((l) => /smoke by a\b/.test(l))).toBe(false);
    expect(lines.some((l) => /smoke by \?/.test(l))).toBe(true);
  });

  it('a platoon\'s one Motion attempt is one line (ASLRB D14.211); a missed Smoke Mortar names its Case A but no turret turn (D13.32)', () => {
    const g = bed();
    const lines = describeEvents(g.engine.env(g.state), [
      { seq: 1, type: 'sk3.vehicle.motionAttempt', payload: { vehicle: 'a', dr: 4, mp: 1, success: false, drm: 2, group: ['a', 'b'] } },
      { seq: 2, type: 'sk3.vehicle.motionAttempt', payload: { vehicle: 'b', dr: 4, mp: 1, success: false, drm: 2, group: ['a', 'b'] } },
      { seq: 3, type: 'sk3.vehicle.smoke', payload: { vehicle: 'a', kind: 'sM', n: 4, dr: [3, 3], drm: 2, placed: false, hex: 'uE4', drms: { caseA: 2 }, caChange: { tca: 2, spines: 2, drm: 2 } } },
    ] as never).map((l) => l.text.trim());
    expect(lines.filter((l) => /Motion attempt/.test(l))).toEqual(['Platoon Motion attempt (Russian T-34 M41 A, Russian T-34 M41 B): dr 4+2 vs 1 MP in the LOS of any of them → fails (ASLRB D14.211)']);
    // The other side's copy, a "?" member withheld: the line names the AFV he sees, even one alone.
    const seen = describeEvents(g.engine.env(g.state), [{ seq: 1, type: 'sk3.vehicle.motionAttempt', payload: { vehicle: 'b', dr: 4, mp: 1, success: false, drm: 2, group: ['b'] } }] as never).map((l) => l.text.trim());
    expect(seen).toEqual(['Platoon Motion attempt (Russian T-34 M41 B): dr 4+2 vs 1 MP in the LOS of any of them → fails (ASLRB D14.211)']);
    const smoke = lines.find((l) => /smoke/.test(l))!;
    expect(smoke).toMatch(/Case A for 2 hexspine\(s\), the turret not turned/);
    expect(smoke).not.toMatch(/turret turned/);
  });
});
