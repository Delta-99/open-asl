import { describe, expect, it } from 'vitest';
import type { GameState, LoggedEvent } from '@asl/engine';
import { aslConcealmentModules, piecesModule, redactState, sk1CoreModules, turnModule } from '@asl/rules';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';

/*
 * A woods Trail Break (ASLRB B13.421) in the log: the vehicle's line says it, and nothing calls it a minefield Trail Break
 * (B28.61), which needs a minefield in the hex.
 */
describe('woods Trail Break log', () => {
  it('a TB made or removed in a woods hex with no minefield is told once, as a woods TB', () => {
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      startPhase: 'MPh',
      terrain: { yM5: { terrain: 'woods' } },
      pieces: [{ id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }],
    });
    const env = engine.env(state);
    const made = describeEvents(env, [
      { seq: 1, type: 'asl.tb', payload: { hex: 'yM5', tbs: [[0, 3]] } },
      { seq: 2, type: 'asl.woodsTb.made', payload: { hex: 'yM5', tb: [0, 3], vehicle: 't' } },
    ] as never).map((l) => l.text);
    expect(made.join('\n')).not.toMatch(/minefield|B28\.61/);
    expect(made).toHaveLength(1);
    expect(made[0]).toMatch(/Trail Break through the woods/);
    const removed = describeEvents(env, [
      { seq: 1, type: 'asl.woodsTb.removed', payload: { hex: 'yM5', tb: [0, 3], why: 'x' } },
      { seq: 2, type: 'asl.tb', payload: { hex: 'yM5', tbs: [] } },
    ] as never).map((l) => l.text);
    expect(removed).toHaveLength(1);
    expect(removed.join('\n')).not.toMatch(/minefield/);
  });

  it('the side that cannot see the concealed AFV that made it reads a woods TB with no vehicle named, never a minefield one', () => {
    const scenario = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
    for (let vca = 0; vca < 6; vca++) {
      const { engine, state } = makeEngine({
        board: 'u',
        terrain: { uK4: { terrain: 'woods' } },
        scenario: scenario as never,
        modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules],
        startPhase: 'MPh',
        pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca, ca: vca, concealed: true } }, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10', tags: { concealed: true } }],
      });
      const pass = (s: GameState) => {
        while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
        return s;
      };
      let s = pass(act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
      const d = engine.currentDecision(s)!;
      if (engine.validate(s, { type: 'move.step', to: 'uK4', side: d.owner, decisionId: d.id } as never)) continue;
      engine.forceDice(1, 1);
      const steps: { before: GameState; events: LoggedEvent[] }[] = [];
      for (const to of ['uK4', 'uK3']) {
        const r = act(engine, s, { type: 'move.step', to });
        steps.push({ before: s, events: r.events as LoggedEvent[] });
        s = pass(r.state);
      }
      expect(s.pieces['v']!.tags['concealed']).toBe(true);
      const view = (x: GameState) => redactState(engine, x, 'ge');
      const seen = steps.flatMap((st) => engine.redactTransition('ge', view, st.before, st.events));
      const ge = describeEvents(engine.env(view(s)), seen).map((l) => l.text);
      expect(ge.join('\n')).not.toMatch(/minefield|B28\.61|T-34/);
      expect(ge.filter((l) => /Trail Break.*woods of K4/.test(l))).toEqual(['⋰ A Trail Break is made through the woods of K4 (B13.421)']);
      const ru = describeEvents(engine.env(s), steps.flatMap((st) => st.events)).map((l) => l.text);
      expect(ru.filter((l) => /Trail Break/.test(l))).toEqual(['  ⋰ Russian T-34 M43 leaves a Trail Break through the woods of K4 (B13.421)']);
      return;
    }
    throw new Error('no VCA enters uK4');
  });
});
