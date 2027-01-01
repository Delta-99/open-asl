import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, aslNightModule, moveState, piecesModule, strayNext, turnModule, type ScenarioDef } from '../../src';
import { downwind } from '../../src/asl/wind';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A Straying stack (E1.53) in Bypass (A4.3). A4.32 bars only a *voluntary* end of the move in Bypass; a Strayer may move
 * only in its Straying direction, so when that way is barred from its corner (or beyond its MF) it can go nowhere else
 * and its move ends there, as a stranded unit's does (A4.33). Before, neither the step nor the end was legal and the
 * mover was left with no action but ending the whole phase. Board u, the wooden building R3; the German comes from Q4.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const scenario: Partial<ScenarioDef> = {
  date: '20 January 1943',
  month: 1,
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 4, san: 6 },
  ] as never,
  ssr: [{ module: 'night', params: { baseNvr: 4, attacker: 'ge' }, text: '' }],
};
const pieces: PieceSpec[] = [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' },
  { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uB2' },
  { id: 'far', def: 'ru.447', side: 'ru', hex: 'uY10' },
];
const game = () => makeEngine({ board: 'u', terrain: { uR3: { terrain: 'building-wood' } }, scenario, modules: ASL, extra: [aslNightModule], counters: { [CZ_DEF_ID]: CZ_DEF }, startPhase: 'MPh', pieces, seed: 'strayBypass' });
type Eng = ReturnType<typeof game>['engine'];
const check = (engine: Eng, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, ...a } as never);
const pass = (engine: Eng, s: GameState) => {
  let x = s;
  while (engine.currentDecision(x)?.owner === 'ru') x = act(engine, x, { type: 'defPass' }).state;
  return x;
};

/** The German in Bypass of R3 with one MF left; `stray`: Straying toward a hex his corner does not reach. */
function inBypass(stray: boolean) {
  const { engine, state } = game();
  let s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
  s = pass(engine, act(engine, s, { type: 'move.step', to: 'uR3', bypass: ['uR4'] }).state);
  const ms = moveState(engine.env(s))!;
  expect(ms.bypass?.hex).toBe('uR3');
  const env = engine.env(s);
  // A Straying direction whose hex the corner reached does not lead to (only the corner's hexes or the obstacle, A4.31).
  const dir = [0, 1, 2, 3, 4, 5].find((d) => {
    const to = downwind(env, 'uR3', d);
    return !!to && !!check(engine, s, { type: 'move.step', to }) && to !== 'uQ4';
  })!;
  const left = 1;
  const spent = Object.fromEntries(ms.units.map((u) => [u, ms.allowance[u]! - left]));
  const patched = { ...ms, spent, ...(stray ? { night: 'stray', strayDir: dir } : { night: 'ok' }) };
  return { engine, s: { ...s, ext: { ...s.ext, 'sk1.move': patched } } as GameState, dir };
}

describe('A Straying stack in Bypass (ASLRB E1.53, A4.32, A4.33)', () => {
  it('not Straying, it may not end its move in Bypass while it can still leave (A4.32)', () => {
    const { engine, s } = inBypass(false);
    expect(check(engine, s, { type: 'move.end' })).toMatch(/A4\.32/);
  });

  it('Straying with its direction barred from the corner, its move ends there: the end is legal and listed', () => {
    const { engine, s } = inBypass(true);
    const ms = moveState(engine.env(s))!;
    expect('to' in strayNext(engine.env(s), ms as never)).toBe(false);
    expect(check(engine, s, { type: 'move.end' })).toBeNull();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.end')).toBe(true);
  });

  it('into the next Player Turn: the stack ends its move, the other German still moves, and next turn it moves again', () => {
    const { engine, s: s0 } = inBypass(true);
    let s = pass(engine, act(engine, s0, { type: 'move.end' }).state);
    expect(moveState(engine.env(s))).toBeFalsy();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('g2'))).toBe(true);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('g'))).toBe(false);
    // On to the German's next MPh.
    for (let guard = 0; guard < 400 && !(s.phase === 'MPh' && s.attacker === 'ge' && s.turn === 2); guard++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = ['rout.volBreakDone', 'defPass', 'move.end', 'endPhase'].map((t) => legal.find((a) => a.type === t)).find(Boolean) ?? legal[0]!;
      s = engine.submit(s, pick).state;
    }
    expect([s.turn, s.phase, s.attacker]).toEqual([2, 'MPh', 'ge']);
    expect(s.pieces['g']!.loc).toMatchObject({ kind: 'hex', hex: 'uR3' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('g'))).toBe(true);
  });
});
