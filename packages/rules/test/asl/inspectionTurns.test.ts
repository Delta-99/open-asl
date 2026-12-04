import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine } from '../fixtures';
import { testFire } from './helpers';

/*
 * Right of Inspection across a Player Turn (A12.16): the top counter chosen stays on top (the `onTop` tag is lasting),
 * the units of the stack still move, fire and may be attacked, and inspection follows the LOS each snapshot.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire];
const ids = (s: GameState, side: string) => Object.keys(s.pieces).filter((id) => s.pieces[id]!.side === side).sort();

/** Play on, passing every decision, until `until` holds. */
function passUntil(engine: Engine, s: GameState, until: (s: GameState) => boolean): GameState {
  for (let k = 0; k < 400 && !until(s); k++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => a.type === 'defPass') ?? legal.find((a) => /pass|done|keep|end/i.test(a.type)) ?? legal[0];
    if (!pick) throw new Error(`stuck at ${s.phase} ${d.kind}`);
    s = engine.submit(s, pick).state;
  }
  if (!until(s)) throw new Error('never reached');
  return s;
}

describe('Right of Inspection across a Player Turn (A12.16)', () => {
  it('the unit put on top stays the top counter into the next Player Turn; its stack still moves, fires and may be attacked; LOS opens it', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
      modules: ASL,
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF },
      terrain: { zK4: { terrain: 'woods' } },
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5' },
        { id: 'r2', def: 'ru.458', side: 'ru', hex: 'zK5' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK2' },
      ],
    });
    // Russian Prep Fire: the 4-4-7 goes on top (the 4-5-8 is the top counter by the engine's order).
    let s = act(engine, state, { type: 'stack.top', unit: 'r1' } as never).state;
    expect(ids(redactState(engine, s, 'ge'), 'ru')).toEqual(['?u:ru:zK5', 'r1']);
    // The Russian MPh: the stack may still move.
    s = passUntil(engine, s, (x) => x.phase === 'MPh' && x.attacker === 'ru');
    expect(engine.validate(s, { type: 'move.start', units: ['r1', 'r2'], side: 'ru', decisionId: engine.currentDecision(s)!.id } as Action)).toBeNull();
    // The next Player Turn, the German's: the tag is still there, and so is the top counter.
    s = passUntil(engine, s, (x) => x.attacker === 'ge' && x.phase === 'PFPh');
    expect(s.pieces['r1']!.tags['onTop']).toBe(1);
    expect(ids(redactState(engine, s, 'ge'), 'ru')).toEqual(['?u:ru:zK5', 'r1']);
    // The German MPh: the 4-6-7 enters the woods beside the stack. Once in its LOS the stack shows whole.
    s = passUntil(engine, s, (x) => x.attacker === 'ge' && x.phase === 'MPh');
    s = act(engine, s, { type: 'move.start', units: ['g1'] } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'zK3' } as never).state;
    expect(ids(redactState(engine, s, 'ge'), 'ru')).toEqual(['?u:ru:zK5', 'r1']);
    s = act(engine, s, { type: 'move.step', to: 'zK4' } as never).state;
    expect(ids(redactState(engine, s, 'ge'), 'ru')).toEqual(['r1', 'r2']);
    // The Russians may fire at it (Defensive First Fire), and it may be attacked in turn: both units are targets.
    const d = engine.currentDecision(s)!;
    if (d.owner === 'ru') expect(engine.legalActions(s, 'ru').some((a) => a.type !== 'defPass')).toBe(true);
    s = passUntil(engine, s, (x) => x.attacker === 'ge' && x.phase === 'AFPh');
    if (s.pieces['g1'] && s.pieces['g1'].tags['broken'] !== true) expect(engine.validate(s, { type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'zK5' }, mode: 'adv', side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action)).toBeNull();
  });
});
