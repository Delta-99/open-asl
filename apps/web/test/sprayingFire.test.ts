import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { ASL_TESTBED_SCENARIO, fixtureActions, newGame } from '@asl/content';
import { hexNamer, type FireDeclaration } from '@asl/rules';
import { sprayEntries, sprayRefusal, sprayText } from '../src/game/sprayingFire';
import { describeEvents } from '../src/game/describe';

/** The TB1 test bed with a fixture's actions applied. */
function load(id: string) {
  const g = newGame(ASL_TESTBED_SCENARIO, 'spray-web');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const unit = (s: GameState, side: string, def: string, n = 1) =>
  Object.values(s.pieces)
    .filter((p) => p.side === side && p.defId === def)
    .sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
const held = (s: GameState, by: string) => Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === by)!.id;
const check = (engine: Engine, s: GameState) => (decl: FireDeclaration) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { type: d.kind === 'firstFire' ? 'defFire' : 'fire', decl, side: d.owner, decisionId: d.id } as Action);
};
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};

describe('Spraying Fire in the app (ASLRB A9.5, A9.52, A7.34)', () => {
  it('the wheel lists the Locations beside the target, the occupied one enabled, each refusal with the engine\'s reason', () => {
    const { engine, state } = load('spray-prep');
    const env = engine.env(state);
    const g = unit(state, 'ge', 'ge.467', 3);
    const base: FireDeclaration = { units: [g], sw: [held(state, g)], target: 'uP5' };
    const entries = sprayEntries(env, base, hexNamer(env), (l) => (l === 'uP6' ? '4-4-7' : ''), check(engine, state));
    const p6 = entries.find((e) => e.spray === 'uP6')!;
    expect(p6).toMatchObject({ label: 'Spray P5 and P6: 4-4-7', disabled: false });
    expect(p6.hint).toMatch(/One Original DR attacks both Locations.*A9\.5/);
    // A Location four hexes from the 4-6-7 (beyond three hexes for its inherent FP, A7.34) is disabled with that reason.
    const far = entries.filter((e) => e.disabled);
    expect(far.length).toBeGreaterThan(0);
    expect(far.some((e) => /three hexes.*A7\.34/.test(e.hint))).toBe(true);
    expect(sprayRefusal(entries)).toBeNull();
  });

  it('a group that cannot spray shows one disabled entry with the reason (A7.34: no underlined Range)', () => {
    const { engine, state } = load('spray-mixed');
    const env = engine.env(state);
    const r = unit(state, 'ru', 'ru.447', 2);
    const entries = sprayEntries(env, { units: [r], sw: [held(state, r)], target: 'uS5' }, hexNamer(env), () => '', check(engine, state));
    expect(sprayRefusal(entries)).toMatch(/no underlined Range.*fire its MG alone/);
    const lmgOnly = sprayEntries(env, { units: [], sw: [held(state, r)], target: 'uS5' }, hexNamer(env), () => '', check(engine, state));
    expect(lmgOnly.find((e) => e.spray === 'uS6')!.disabled).toBe(false);
  });

  it('Final Fire under a First Fire marker: the non-adjacent pair is disabled with the A9.52 reason', () => {
    const { engine, state } = load('spray-final');
    const env = engine.env(state);
    const g = unit(state, 'ge', 'ge.467', 3);
    const entries = sprayEntries(env, { units: [g], sw: [], target: 'uR5' }, hexNamer(env), () => '', check(engine, state));
    expect(entries.find((e) => e.spray === 'uQ5')).toMatchObject({ disabled: true, hint: expect.stringMatching(/both hexes are adjacent.*A9\.52/) });
    expect(entries.find((e) => e.spray === 'uR4')).toMatchObject({ disabled: false });
  });

  it('the MPh: two Locations without the moving unit are not offered; the log names both Locations of each attack', () => {
    const { engine, state } = load('spray-dff');
    const m = unit(state, 'ru', 'ru.447', 3);
    let s = submit(engine, state, { type: 'move.start', units: [m] }).state;
    s = submit(engine, s, { type: 'move.step', to: 'uP6' }).state;
    const env = engine.env(s);
    const g = unit(s, 'ge', 'ge.467', 3);
    const base: FireDeclaration = { units: [g], sw: [held(s, g)], target: 'uP6' };
    const entries = sprayEntries(env, base, hexNamer(env), () => '', check(engine, s));
    expect(entries.find((e) => e.spray === 'uP5')!.disabled).toBe(false);
    engine.forceDice(4, 5);
    const r = submit(engine, s, { type: 'defFire', decl: { ...base, spray: 'uP5' } });
    const lines = describeEvents(engine.env(r.state), r.events as never, 'ge').filter((l) => l.kind === 'fire').map((l) => l.text);
    expect(lines.filter((t) => t.includes('(Spraying Fire at P6 and P5)'))).toHaveLength(2);
    expect(lines.some((t) => /on P6: /.test(t)) && lines.some((t) => /on P5: /.test(t))).toBe(true);
  });

  it('sprayText: nothing for an ordinary attack', () => {
    expect(sprayText(undefined, (l) => l)).toBe('');
    expect(sprayText(['uK5', 'uK6'], (l) => l.slice(1))).toBe(' (Spraying Fire at K5 and K6)');
  });
});
