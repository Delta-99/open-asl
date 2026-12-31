import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { GE_VS_BR, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { dcPlacement, dcTargets, type DcPlacement } from '../src/game/dcTargets';

/** A German 4-4-7 with a DC in yN2 moves; a British squad far off in yC9. */
function game() {
  return makeEngine({
    scenario: GE_VS_BR,
    extra: sk2CoreModules,
    startPhase: 'MPh',
    pieces: [
      { id: 'g1', def: 'ge.447', side: 'ge', hex: 'yN2' },
      { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'g1' },
      { id: 'b1', def: 'br.457', side: 'br', hex: 'yC9' },
    ],
  }) as { engine: Engine; state: GameState };
}
const targets = (engine: Engine, s: GameState) => dcTargets(engine.env(s), 'ge', (a: DcPlacement) => engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never), false);
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};

describe('where the moving stack may place its DC (SK1 4.3)', () => {
  it('any adjacent hex while it has the MF to enter it; none, with the reason, once its MF are spent', () => {
    const { engine, state } = game();
    let s = pass(engine, act(engine, state, { type: 'move.start', units: ['g1'] }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'yN3' }).state);
    expect(targets(engine, s)).toMatchObject({ why: null });
    expect(targets(engine, s).hexes).toHaveLength(6);
    for (const to of ['yN4', 'yN5', 'yN6']) s = pass(engine, act(engine, s, { type: 'move.step', to }).state);
    const spent = targets(engine, s);
    expect(spent.hexes).toEqual([]);
    expect(spent.why).toMatch(/MF/);
  });

  it('nothing to offer when no stack is moving', () => {
    const { engine, state } = game();
    expect(targets(engine, state)).toEqual({ hexes: [], why: null });
  });
});

describe('a DC Placed at a wreck (full ASL, ASLRB D10.1)', () => {
  const wreckGame = (modules: 'sk' | 'asl') =>
    makeEngine({
      scenario: GE_VS_BR,
      ...(modules === 'asl' ? { modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules] } : { extra: [...sk2CoreModules, ...sk3CoreModules] }),
      startPhase: 'MPh',
      pieces: [
        { id: 'g1', def: 'ge.447', side: 'ge', hex: 'yN2' },
        { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'g1' },
        { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'yN3', tags: { vca: 0, ca: 0, wreck: true } },
        { id: 'b1', def: 'br.457', side: 'br', hex: 'yC9' },
      ],
    }) as { engine: Engine; state: GameState };

  it('a hex with a non-burning wreck and no enemy unit names the wreck; the Starter Kit places the DC in the hex', () => {
    const asl = wreckGame('asl');
    const s = pass(asl.engine, act(asl.engine, asl.state, { type: 'move.start', units: ['g1'] }).state);
    const place = dcPlacement(asl.engine.env(s), 'ge', 'yN3', true)!;
    expect(place).toMatchObject({ type: 'move.placeDc', target: 'yN3', vehicle: 'w' });
    expect(asl.engine.validate(s, { ...place, side: 'ge', decisionId: asl.engine.currentDecision(s)!.id } as never)).toBeNull();
    const sk = wreckGame('sk');
    const s2 = pass(sk.engine, act(sk.engine, sk.state, { type: 'move.start', units: ['g1'] }).state);
    expect(dcPlacement(sk.engine.env(s2), 'ge', 'yN3', false)!.vehicle).toBeUndefined();
    expect(targets(sk.engine, s2).hexes).toContain('yN3');
  });
});
