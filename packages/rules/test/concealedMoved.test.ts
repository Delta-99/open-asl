import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, concealmentModule, redactState, sk2CoreModules, sk3CoreModules } from '../src';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/**
 * A concealed stack that has finished moving shows it on its "?": the other side watched it move (SK4 8.3 hides what
 * the counters are, not where they went; ASLRB A12.1), so the board draws it dimmed like any finished stack.
 */
function setup(fullAsl: boolean) {
  return makeEngine({
    scenario: { ...RU_VS_GE, ssr: [{ module: 'concealment', params: {}, text: 'SK4 8.3' }] },
    extra: [...sk2CoreModules, ...sk3CoreModules, ...(fullAsl ? [...aslCoreModules, ...aslConcealmentModules] : [concealmentModule])],
    startPhase: 'MPh',
    // K7 woods keeps the German in K8 from seeing the move, so the stack stays concealed.
    terrain: { yK5: { terrain: 'woods' }, yK6: { terrain: 'woods' }, yK7: { terrain: 'woods' } },
    counters: { [CZ_DEF_ID]: CZ_DEF },
    pieces: [
      { id: 'squad', def: 'ru.447', side: 'ru', hex: 'yK5', tags: { concealed: true } },
      { id: 'leader', def: 'ru.L92', side: 'ru', hex: 'yK5', tags: { concealed: true } },
      { id: 'other', def: 'ru.447', side: 'ru', hex: 'yI5', tags: { concealed: true } },
      { id: 'enemy', def: 'ge.467', side: 'ge', hex: 'yK8' },
    ],
    dice: Array(40).fill(6),
  });
}

const standIns = (s: GameState) => Object.values(s.pieces).filter((p) => p.id.startsWith('?:ru:'));

describe('a moved concealed stack shows it on its "?"', () => {
  it.each([false, true])('full ASL %s: moved once the move ends, the unmoved "?" not, and gone at the next Player Turn', (fullAsl) => {
    const { engine, state } = setup(fullAsl);
    let s = act(engine, state, { type: 'move.start', units: ['squad', 'leader'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'yK6' }).state;
    expect(s.pieces['squad']!.tags['concealed']).toBe(true);
    // Still moving: not yet finished.
    expect(standIns(redactState(engine, s, 'ge')).find((p) => p.loc.kind === 'hex' && p.loc.hex === 'yK6')?.tags['moved']).toBeUndefined();
    s = act(engine, s, { type: 'move.end' }).state;
    for (let guard = 0; guard < 5 && engine.currentDecision(s)?.kind !== 'phase'; guard++) s = act(engine, s, { type: 'defPass' }).state;
    const seen = standIns(redactState(engine, s, 'ge'));
    expect(seen.find((p) => p.loc.kind === 'hex' && p.loc.hex === 'yK6')?.tags['moved']).toBe(true);
    expect(seen.find((p) => p.loc.kind === 'hex' && p.loc.hex === 'yI5')?.tags['moved']).toBeUndefined();
    // The tag is the units' own Player Turn marker: through to the next Player Turn it comes off the "?" too.
    for (let guard = 0; guard < 40 && s.attacker === 'ru'; guard++) {
      const d = engine.currentDecision(s)!;
      const end = { type: 'endPhase', side: d.owner, decisionId: d.id } as never;
      s = engine.submit(s, engine.validate(s, end) ? engine.legalActions(s, d.owner)[0]! : end).state;
    }
    expect(s.attacker).toBe('ge');
    expect(standIns(redactState(engine, s, 'ge')).every((p) => !p.tags['moved'])).toBe(true);
  });
});
