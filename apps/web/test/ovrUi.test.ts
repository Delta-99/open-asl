import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, moveState, piecesModule, redactState, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { COUNTERS, act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { statusOf } from '../src/board/StackPeek';
import { vehicleOvrEntries } from '../src/game/ovrUi';
import { describeEvents } from '../src/game/describe';
import { czAlwaysAsks, czNothingToAnswer, czPromptChoices } from '../src/game/czWindowsModel';

/*
 * The vehicular Overrun wheel entries (ASLRB D7.1, D7.11, D7.15): one per way to overrun, each run by the engine; greyed
 * with the engine's reason where it may not. Board u, Open Ground: a German SPW 251/1 in uE3 (VCA 0) moves toward uE2.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const open = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const SCENARIO = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

function moving(pieces: PieceSpec[], vehicle: PieceSpec, cz = false): { engine: Engine; s: GameState } {
  const { engine, state } = makeEngine({
    board: 'u',
    terrain: open as never,
    scenario: SCENARIO as never,
    modules: cz ? [...ASL, ...aslConcealmentModules] : ASL,
    counters: { ...COUNTERS, [CZ_DEF_ID]: CZ_DEF },
    startPhase: 'MPh',
    pieces: [vehicle, ...pieces],
    dice: Array(200).fill(cz ? 2 : 3),
  });
  let s = act(engine, state, { type: 'vmove.start', vehicle: vehicle.id }).state;
  while (engine.currentDecision(s)?.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
  return { engine, s };
}

const entriesOf = (engine: Engine, s: GameState, hex: string) => {
  const env = engine.env(s);
  const legal = engine.legalActions(s, 'ge') as unknown as Record<string, unknown>[];
  const d = engine.currentDecision(s)!;
  return vehicleOvrEntries(env, moveState(env)!, hex, legal, (a) => engine.validate(s, { ...a, side: 'ge', decisionId: d.id } as Action));
};

describe('vehicular Overrun wheel entries (D7.1, D7.11)', () => {
  it('"Overrun" with every Passenger and "vehicle only", each accepted by the engine; made, the vehicle is marked', () => {
    const spw: PieceSpec = { id: 'spw', def: 'ge.spw2511', side: 'ge', hex: 'uE3', tags: { vca: 0, ca: 0, ce: true } };
    const { engine, s } = moving([{ id: 'p', def: 'ge.467', side: 'ge', aboard: 'spw' } as PieceSpec, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uE2' }], spw);
    const entries = entriesOf(engine, s, 'uE2');
    expect(entries.map((e) => e.label)).toEqual([expect.stringMatching(/^Overrun E2 · \d+ MP · [\d½¼¾]+ FP$/), expect.stringMatching(/^Overrun E2, vehicle only · /)]);
    expect(entries[0]!.hint).toMatch(/Adding their FP: German 4.*-6-7 \(they may not unload this MPh\)/);
    // The FP made up as D7.11 has it: a Passenger adds his own printed FP, never a SW he carries.
    expect(entries[0]!.hint).toMatch(/FP [\d½¼¾]+ = .*PRC [\d½¼¾]+ \(their share of their own printed FP, ×3; a SW they carry never adds\) \(ASLRB D7\.11\)/);
    expect(entries[1]!.hint).toMatch(/FP [\d½¼¾]+ = /);
    expect(entries[1]!.hint).not.toMatch(/PRC/);
    const d = engine.currentDecision(s)!;
    for (const e of entries) expect(engine.validate(s, { ...e.action, side: 'ge', decisionId: d.id } as Action)).toBeNull();
    // Not on a hex with nothing there.
    expect(entriesOf(engine, s, 'uE4')).toEqual([]);
    // Made: the vehicle is marked Bounding First Fire (D7.1).
    let t = act(engine, s, entries[1]!.action as never).state;
    for (let i = 0; i < 20 && engine.env(t).state.phase === 'MPh' && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
    expect(t.pieces['spw']!.tags['bff']).toBeTruthy();
  });

  it('greyed with the engine\'s reason when the vehicle is already marked Bounding First Fire (D7.1)', () => {
    const spw: PieceSpec = { id: 'spw', def: 'ge.spw2511', side: 'ge', hex: 'uE3', tags: { vca: 0, ca: 0, bff: true } };
    const { engine, s } = moving([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uE2' }], spw);
    const entries = entriesOf(engine, s, 'uE2');
    expect(entries).toHaveLength(1);
    expect(entries[0]!.disabled).toBe(true);
    expect(entries[0]!.action).toBeUndefined();
    expect(entries[0]!.hint).toMatch(/Bounding First Fire/);
  });

  it('"Overrun here" after an entry into a "?" Location whose units passed the A12.41 PAATC: accepted; made, the stack card says it overran', () => {
    const tank: PieceSpec = { id: 'v', def: 'ge.pzivf2', side: 'ge', hex: 'uE3', tags: { vca: 0, ca: 0 } };
    const { engine, s } = moving([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2', tags: { concealed: true } }, { id: 'q1', def: CZ_DEF_ID, side: 'ru', hex: 'uE2' }], tank, true);
    // Entering: no Overrun with the entry (no Known enemy unit there, A12.41); one greyed entry says why.
    const entering = entriesOf(engine, s, 'uE2');
    expect(entering.map((e) => [e.label, e.disabled, e.action])).toEqual([['Overrun E2', true, undefined]]);
    expect(entering[0]!.hint).toBeTruthy();
    let t = act(engine, s, { type: 'move.step', to: 'uE2' }).state;
    // The A12.41 window is put to its owner whatever his mode (it decides the Overrun there).
    expect(czAlwaysAsks(engine.currentDecision(t))).toBe(true);
    expect(czNothingToAnswer(engine.currentDecision(t))).toBe(false);
    // Its handles say what each answer does.
    expect(czPromptChoices(engine.env(t), engine.currentDecision(t)!, null).map((c) => [c.tag, c.choice])).toEqual([['REVEAL', { yes: true }], ['TAKE PAATC', { yes: false }]]);
    const before = t;
    const tr = act(engine, t, { type: 'cz.window', choice: { yes: false } } as never);
    t = tr.state;
    // The combined PAATC is told on both seats alike: its dice and outcome, no Morale and no DRM.
    for (const viewer of ['ge', 'ru'] as const) {
      const events = engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, tr.events);
      const lines = describeEvents(engine.env(t), events, viewer).map((l) => l.text);
      expect(lines.join('\n'), viewer).toMatch(/Combined PAATC in E2 vs German .*\(ASLRB A12\.41\): DR \d\+\d=\d+ → passes/);
      // Its own entry in the log, not indented under the vehicle's entry.
      expect(lines.find((l) => /Combined PAATC/.test(l)), viewer).toMatch(/^\? /);
      expect(lines.join('\n'), viewer).not.toMatch(/morale/i);
    }
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
    const here = entriesOf(engine, t, 'uE2');
    expect(here.map((e) => e.label)).toEqual([expect.stringMatching(/^Overrun here · 4 MP · [\d½¼¾]+ FP$/)]);
    expect(here[0]!.action).toMatchObject({ type: 'vmove.ovr' });
    // In place: no "Enter"; the concealed units are attacked as Area Fire, at half the FP (A12.13, A7.23).
    expect(here[0]!.hint).toMatch(/^Attack whatever is found there in this Location on the IFT/);
    expect(here[0]!.hint).toMatch(/FP 16 = base 4 \+ MGs 12 \(their FP ×3 ÷ 2\) \(ASLRB D7\.11\)\. .*Area Fire, at half this FP/);
    const d = engine.currentDecision(t)!;
    expect(engine.validate(t, { ...here[0]!.action, side: 'ge', decisionId: d.id } as Action)).toBeNull();
    expect(statusOf(engine.env(t), t.pieces['v']!).map((x) => x.label)).not.toContain('Overran this MPh: its weapons and PRC fire only in another Overrun (ASLRB D7.13)');
    const made: LoggedEvent[] = [];
    const tm = act(engine, t, here[0]!.action as never);
    made.push(...(tm.events as LoggedEvent[]));
    t = tm.state;
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
      const x = act(engine, t, { type: 'defPass' });
      made.push(...(x.events as LoggedEvent[]));
      t = x.state;
    }
    // Its own headline (not indented under an earlier line), and the resolution gives the Area Fire FP it used (A7.23).
    const madeLines = describeEvents(engine.env(t), made, 'ge').map((l) => l.text);
    expect(madeLines.find((l) => /overruns E2/.test(l))).toMatch(/^⛟ /);
    expect(madeLines.join('\n')).toMatch(/Overrun in E2 resolved: 16 FP; 8 FP as Area Fire vs \d+ concealed units? \(ASLRB A7\.23\)/);
    expect(statusOf(engine.env(t), t.pieces['v']!).map((x) => x.label)).toContain('Overran this MPh: its weapons and PRC fire only in another Overrun (ASLRB D7.13)');
    // Overrun there: no second "Overrun here" (D7.14).
    expect(entriesOf(engine, t, 'uE2').every((e) => e.disabled || !e.action)).toBe(true);
  });

  it('an A12.41 window opened on the public condition alone (no "?" stack, no hidden unit of its owner there) asks its owner nothing', () => {
    // The card lets the side hold hidden units in the Location (A12.1 footnote 18): the window opens and waits as any other,
    // but its owner has no choice to make, so no handles and no "Answer on the map".
    const d = { id: 'w', kind: 'asl.cz.window', owner: 'ru', data: { window: 'paatc', loc: 'uE2', stacks: [], units: [], fallback: { yes: false } } } as never;
    expect(czNothingToAnswer(d)).toBe(true);
    expect(czAlwaysAsks(d)).toBe(false);
    const hidden = { id: 'w', kind: 'asl.cz.window', owner: 'ru', data: { window: 'paatc', loc: 'uE2', stacks: [], units: ['r'], fallback: { yes: false } } } as never;
    expect(czNothingToAnswer(hidden)).toBe(false);
    expect(czAlwaysAsks(hidden)).toBe(true);
    // Other windows are never "nothing to answer" by this test.
    expect(czNothingToAnswer({ id: 'w', kind: 'asl.cz.window', owner: 'ru', data: { window: 'strip', stacks: [], fallback: { yes: true } } } as never)).toBe(false);
  });
});
