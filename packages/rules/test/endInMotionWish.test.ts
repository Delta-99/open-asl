import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { moveState } from '../src/sk1/movement';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { T3 } from '../src/sk3/status';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * SK4 3.3.2 (ASLRB D2.4): "A vehicle may end its MPh in Motion without using all its MP only if it has insufficient MP
 * remaining to enter the next hex it wishes to enter." The hex it wishes to enter is named, and judged by the cheapest way
 * into it: a higher MP expenditure may not be declared to qualify (Q&A to D2.1 & D2.4). The T-34 (16 MP) has 3 MP left in
 * yM4, facing north: yM3 ahead is woods (half its MP allotment, 8), the other hex of its VCA open ground (1).
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const t34: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } };
const probe = makeEngine({ pieces: [t34], scenario: RU_VS_GE, extra, startPhase: 'MPh' });
const map = (probe.engine.env(probe.state) as unknown as { statics: { map: { neighbors(h: string): string[] } } }).statics.map;
const [N, NE] = [map.neighbors('yM4')[0]!, map.neighbors('yM4')[1]!];
const BEHIND = map.neighbors('yM4')[3]!;
const game = () => makeEngine({ pieces: [t34], scenario: RU_VS_GE, extra, startPhase: 'MPh', terrain: { [N]: { terrain: 'woods' } } as never });
const play = (engine: Engine, state: GameState, ...actions: (Omit<Action, 'decisionId' | 'side'> & { side?: string })[]) => {
  let s = state;
  for (const a of actions) s = act(engine, s, a).state;
  return s;
};
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { ...a, side: 'ru', decisionId: engine.currentDecision(s)!.id } as never);
/** Into yM4 with 13 MP spent: 3 left. */
const atM4 = () => {
  const { engine, state } = game();
  const s = play(engine, state, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yM4', declared: 12 });
  const ms = moveState(engine.env(s))!;
  expect(ms.allowance['t34']! - ms.spent['t34']!).toBe(3);
  return { engine, s };
};

describe('ending in Motion short of the MP for the hex it wishes to enter (SK4 3.3.2; ASLRB D2.4)', () => {
  it('may end in Motion naming the woods ahead (8 MP, 3 left), though the open hex beside it costs only 1', () => {
    const { engine, s } = atM4();
    expect(check(engine, s, { type: 'vmove.end' })).toMatch(/cannot enter another hex/);
    expect(check(engine, s, { type: 'vmove.end', toward: N })).toBeNull();
    // What the player (and the computer opponent) is offered: the end toward the woods only.
    const ends = engine.legalActions(s, 'ru').filter((a) => a.type === 'vmove.end');
    expect(ends).toEqual([expect.objectContaining({ type: 'vmove.end', toward: N })]);
  });

  it('not naming a hex it has the MP to enter, nor one outside its VCA', () => {
    const { engine, s } = atM4();
    expect(check(engine, s, { type: 'vmove.end', toward: NE })).toMatch(/has the 1 MP to enter/);
    expect(check(engine, s, { type: 'vmove.end', toward: BEHIND })).toMatch(/Covered Arc/);
    expect(check(engine, s, { type: 'vmove.end', toward: 'yA1' })).toMatch(/adjacent/);
  });

  it('ends in Motion, and begins its next Player Turn in Motion', () => {
    const { engine, s: s0 } = atM4();
    let s = play(engine, s0, { type: 'vmove.end', toward: N });
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' } as never).state;
    expect(s.pieces['t34']!.tags[T3.motion]).toBe(true);
    expect(moveState(engine.env(s))).toBeFalsy();
    for (let i = 0; i < 80 && !(s.attacker === 'ru' && s.phase === 'MPh' && s.turn > s0.turn); i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, { type: d.kind === 'firstFire' ? 'defPass' : 'endPhase', side: d.owner } as never).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ru', 'MPh']);
    expect(s.pieces['t34']!.tags[T3.motion]).toBe(true);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 't34')).toBe(true);
  });
});

describe('the stack move\'s own end refuses what the vehicle\'s end refuses (SK4 3.3.2)', () => {
  it('a moving vehicle with MP to enter another hex may not end with move.end: not listed, not accepted', () => {
    const { engine, s } = atM4();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.end')).toBe(false);
    expect(check(engine, s, { type: 'move.end' })).toMatch(/cannot enter another hex/);
  });

  it('a stopped vehicle with MP left ends with its own end, which spends them as Delay', () => {
    const { engine, s: s0 } = atM4();
    let s = play(engine, s0, { type: 'vmove.stop' });
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' } as never).state;
    expect(moveState(engine.env(s))?.vehicle?.stopped).toBe(true);
    expect(check(engine, s, { type: 'move.end' })).toMatch(/Delay/);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.end')).toBe(false);
    expect(check(engine, s, { type: 'vmove.end' })).toBeNull();
  });

  it('with no MP left the move ends either way', () => {
    const { engine, state } = game();
    const s = play(engine, state, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yM4', declared: 15 });
    expect(check(engine, s, { type: 'move.end' })).toBeNull();
    expect(check(engine, s, { type: 'vmove.end' })).toBeNull();
  });
});
