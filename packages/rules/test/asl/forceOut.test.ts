import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, CZ_WINDOW, aslConcealmentModules, aslCoreModules, czAt, moveState, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { GE_VS_BR, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A12.14's last case for the causes a Good Order LOS alone brings about: a hidden Gun out of Concealment Terrain "must be
 * placed onboard under a '?' as soon as a Good Order enemy ground unit has a LOS to it regardless of range, e.g., at the
 * start of the first RPh" (A12.34), and a concealed vehicle out of Concealment Terrain loses its "?" (A12.2, Case H). "If the
 * only Good Order enemy unit in LOS is itself concealed, it must completely forfeit its '?' momentarily ... if it opts to
 * force the loss" (A12.14). The choice is a window at the start of each RPh, opened on a public condition.
 *
 * Board z, Open Ground. The German hidden 75L AT Gun and its crew in zK5 (the card's Gun setup area zK5-zK6); the British
 * concealed squad (or a Dummy stack) in zCC5, 18 hexes off. The Germans end their CCPh: the British RPh begins. The card's
 * forces place no counters (count 0): they only name where a Gun may set up.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const scenario = {
  ...GE_VS_BR,
  forces: [
    { id: 'ge', side: 'ge', units: [{ def: 'ge.228c', count: 0, withSw: ['ge.AT75L'] }], setup: { kind: 'area', description: 'test', hexes: ['zK5', 'zK6'] } },
    { id: 'br', side: 'br', units: [], setup: { kind: 'area', description: 'test', hexes: ['zCC5'] } },
  ],
};
const gun = (gunHere = true): PieceSpec[] =>
  gunHere
    ? [
        { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'zK5', tags: { hip: true } },
        { id: 'g', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 0, hip: true, emplaced: true } },
      ]
    : [];
const realStack: PieceSpec[] = [
  { id: 'b1', def: 'br.457', side: 'br', hex: 'zCC5', tags: { concealed: true } },
  { id: 'bq', def: CZ_DEF_ID, side: 'br', hex: 'zCC5' },
];
const dummyStack: PieceSpec[] = [
  { id: 'bq', def: CZ_DEF_ID, side: 'br', hex: 'zCC5' },
  { id: 'bq2', def: CZ_DEF_ID, side: 'br', hex: 'zCC5' },
];
/** A broken unit on each side far off (neither a Good Order watcher nor able to gain "?"), so neither side is left with nothing. */
const BYSTANDERS: PieceSpec[] = [
  { id: 'gx', def: 'ge.467', side: 'ge', hex: 'zA10', tags: { broken: true } },
  { id: 'bx', def: 'br.457', side: 'br', hex: 'zGG1', tags: { broken: true } },
];
const bed = (pieces: PieceSpec[]) =>
  makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'CCPh', pieces: [...pieces, ...BYSTANDERS], counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF }, seed: 'force' });
const toRph = (engine: Engine, state: GameState) => {
  const d = engine.currentDecision(state)!;
  return engine.submit(state, { type: 'endPhase', side: d.owner, decisionId: d.id } as Action);
};
const answer = (engine: Engine, s: GameState, yes: boolean) => {
  const d = engine.currentDecision(s)!;
  expect(d.kind).toBe(CZ_WINDOW);
  return engine.submit(s, { type: 'cz.window', choice: { yes }, side: d.owner, decisionId: d.id } as Action);
};
const hid = (s: GameState, id: string) => s.pieces[id]?.tags['hip'] === true;

describe('A12.14 with A12.34: a concealed watcher may force a hidden Gun out of Concealment Terrain', () => {
  it('the British RPh opens the window for the British; answered yes, the squad is shown and the Gun goes beneath a "?"', () => {
    const { engine, state } = bed([...gun(), ...realStack]);
    const t = toRph(engine, state);
    // The window suspends the step into the RPh: the phase begins with the answer.
    const d = engine.currentDecision(t.state)!;
    expect([d.kind, d.owner, (d.data as { window: string }).window]).toEqual([CZ_WINDOW, 'br', 'forceOut']);
    expect((d.data as { stacks: string[] }).stacks).toEqual(['zCC5']);
    const y = answer(engine, t.state, true);
    expect([hid(y.state, 'g'), hid(y.state, 'c1')]).toEqual([false, false]);
    expect([y.state.pieces['g']!.tags['concealed'], y.state.pieces['c1']!.tags['concealed']]).toEqual([true, true]);
    expect(czAt(engine.env(y.state), 'zK5', 'ge').map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
    // Shown momentarily: the squad keeps its "?".
    expect((y.events as LoggedEvent[]).find((e) => e.type === 'asl.cz.shown')?.payload).toMatchObject({ loc: 'zCC5', side: 'br', reason: 'forceOut' });
    expect(y.state.pieces['b1']!.tags['concealed']).toBe(true);
    expect(y.state.phase).toBe('RPh');
  });

  it('answered no, the Gun stays hidden; with no watcher that sees it, a yes does nothing', () => {
    const { engine, state } = bed([...gun(), ...realStack]);
    const n = answer(engine, toRph(engine, state).state, false);
    expect(hid(n.state, 'g')).toBe(true);
    const d = bed([...gun(), ...dummyStack]);
    const y = answer(d.engine, toRph(d.engine, d.state).state, true);
    expect(hid(y.state, 'g')).toBe(true);
    expect((y.events as LoggedEvent[]).some((e) => e.type === 'asl.cz.shown')).toBe(false);
  });

  it('twins: a real squad or a Dummy stack, a Gun there or not, the window opens alike and the German seat sees the same wait', () => {
    const seen = (pieces: PieceSpec[]) => {
      const { engine, state } = bed(pieces);
      const t = toRph(engine, state);
      const d = engine.currentDecision(t.state)!;
      const ge = redactState(engine, t.state, 'ge').decisions.at(-1)!;
      return JSON.stringify({ kind: d.kind, owner: d.owner, ge: { kind: ge.kind, owner: ge.owner, data: ge.data } });
    };
    const a = seen([...gun(), ...realStack]);
    expect(seen([...gun(), ...dummyStack])).toBe(a);
    expect(seen([...gun(false), ...realStack])).toBe(a);
  });

  it('the Gun in Concealment Terrain is never forced out (A12.34 "may always use HIP ... in Concealment Terrain, even if in the LOS")', () => {
    const { engine, state } = makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'CCPh', pieces: [...gun(), ...realStack], terrain: { zK5: { terrain: 'woods' }, zK6: { terrain: 'woods' } }, counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF } });
    const t = toRph(engine, state);
    // No Location out of Concealment Terrain to hide a Gun in, and no 5/8" stack: no window.
    expect(engine.currentDecision(t.state)?.kind).not.toBe(CZ_WINDOW);
    expect(hid(t.state, 'g')).toBe(true);
  });
});

describe('A12.14 with A12.2: a concealed watcher may force Case H on a concealed vehicle', () => {
  it('a concealed AFV in Open Ground seen only by a concealed squad loses its "?" when the squad unmasks', () => {
    const { engine, state } = bed([
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { vca: 0, ca: 0, concealed: true } },
      { id: 'q5', def: CZ5_DEF_ID, side: 'ge', hex: 'zK5' },
      ...realStack,
    ]);
    const t = toRph(engine, state);
    expect(state.pieces['pz']!.tags['concealed']).toBe(true);
    const y = answer(engine, t.state, true);
    expect(y.state.pieces['pz']!.tags['concealed']).toBeUndefined();
    expect((y.events as LoggedEvent[]).filter((e) => e.type === 'sk4.concealment.lost').map((e) => (e.payload as { reason: string }).reason)).toEqual(['caseH']);
  });
});

describe('A12.34 "as soon as": the window opens when a "?" stack moves into a new LOS during play', () => {
  // The British stack waits in zQ5 behind the zP4-zP6 woods; zP5 sees the Gun in zK5, zQ4 does not. British MPh.
  const terrain = { zP4: { terrain: 'woods' }, zP5: { terrain: 'woods' }, zP6: { terrain: 'woods' } };
  const at = (pieces: PieceSpec[]) => pieces.map((p) => (p.hex === 'zCC5' ? { ...p, hex: 'zQ5' } : p));
  const mph = (pieces: PieceSpec[]) =>
    makeEngine({ board: 'z', scenario: { ...scenario, firstSide: 'br' } as never, modules: ASL, startPhase: 'MPh', terrain, pieces: [...pieces, ...BYSTANDERS], counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF }, seed: 'force' });
  const step = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
    const d = engine.currentDecision(s)!;
    return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
  };
  const movers = (pieces: PieceSpec[]) => at(pieces).filter((p) => p.side === 'br').map((p) => p.id);

  it('a real stack stepping into the LOS mid-MPh, its order on: the Gun goes beneath a "?" at that MF, the move still under way', () => {
    const { engine, state } = mph([...gun(), ...at(realStack)]);
    let s = step(engine, state, { type: 'move.start', units: movers(realStack) }).state;
    expect(engine.currentDecision(s)?.kind).not.toBe(CZ_WINDOW);
    const t = step(engine, s, { type: 'move.step', to: 'zP5' });
    const d = engine.currentDecision(t.state)!;
    expect([d.kind, d.owner, (d.data as { window: string }).window]).toEqual([CZ_WINDOW, 'br', 'forceOut']);
    // The standing order of a "?" stack is on by default: its answer is yes.
    expect((d.data as { fallback: { yes: boolean } }).fallback).toEqual({ yes: true });
    s = answer(engine, t.state, true).state;
    expect([hid(s, 'g'), s.pieces['g']!.tags['concealed']]).toEqual([false, true]);
    expect(moveState(engine.env(s))?.hex).toBe('zP5');
    expect(s.phase).toBe('MPh');
  });

  it('no window when no "?" stack has moved into a new LOS: a step that sees nothing, and a step on that keeps the same pair', () => {
    const { engine, state } = mph([...gun(), ...at(realStack)]);
    const t = step(engine, step(engine, state, { type: 'move.start', units: movers(realStack) }).state, { type: 'move.step', to: 'zQ4' });
    expect(engine.currentDecision(t.state)?.kind).not.toBe(CZ_WINDOW);
    // Into the LOS, declined: the stack moving on within the LOS of the same Location is not asked again.
    let s = step(engine, step(engine, state, { type: 'move.start', units: movers(realStack) }).state, { type: 'move.step', to: 'zP4' }).state;
    expect(engine.currentDecision(s)?.kind).toBe(CZ_WINDOW);
    s = answer(engine, s, false).state;
    expect(hid(s, 'g')).toBe(true);
    while (engine.currentDecision(s)?.kind === 'firstFire') s = step(engine, s, { type: 'defPass' }).state;
    const on = step(engine, s, { type: 'move.step', to: 'zP5' });
    expect(engine.currentDecision(on.state)?.kind).not.toBe(CZ_WINDOW);
    expect(hid(on.state, 'g')).toBe(true);
  });

  it('twins: a real squad or a Dummy stack stepping into the LOS, the German seat sees the same window and the same stream', () => {
    const run = (stack: PieceSpec[]) => {
      const { engine, state } = mph([...gun(), ...at(stack)]);
      const s = step(engine, state, { type: 'move.start', units: movers(stack) }).state;
      const t = step(engine, s, { type: 'move.step', to: 'zP5' });
      const ge = redactState(engine, t.state, 'ge').decisions.at(-1)!;
      const stream = engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), s, t.events as LoggedEvent[]).map((e) => ({ type: e.type, payload: e.type === 'view.patch' ? '…' : e.payload }));
      return JSON.stringify({ ge: { kind: ge.kind, owner: ge.owner, data: ge.data }, stream }, (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' ? 'd' : v));
    };
    expect(run(dummyStack)).toBe(run(realStack));
  });
});
