import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine } from '../fixtures';

/*
 * ASLRB E3.712: "Winter Camouflaged units may Assault-Move/advance into Open Ground regardless of range from enemy units
 * without loss of '?'". Board z in Ground Snow: a concealed Russian squad in the zK5 woods, Open Ground zK6, a German squad
 * in zK9 watching.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const bed = (camo: boolean, phase = 'MPh') =>
  makeEngine({
    board: 'z',
    scenario: {
      firstSide: 'ru',
      sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }],
      weather: { ground: 'snow', wind: { from: 'W', force: 'calm' } } as never,
      ssr: camo ? [{ module: 'winter-camouflage', params: { side: 'ru' } as never, text: 'camo' }] : [],
    },
    modules: ASL,
    startPhase: phase,
    counters: { [CZ_DEF_ID]: CZ_DEF },
    terrain: { zK5: { terrain: 'woods' }, zK6: { terrain: 'open' }, zK7: { terrain: 'open' }, zK8: { terrain: 'open' }, zK9: { terrain: 'open' } },
    pieces: [
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK9' },
    ],
    dice: Array(60).fill(4),
  }) as { engine: Engine; state: GameState };
/** The German's First Fire prompt: may he strip the "?" (A12.14), and what is left after he passes. */
function assaultIntoOpen(camo: boolean) {
  const { engine, state } = bed(camo);
  let s = act(engine, state, { type: 'move.start', units: ['r1'], assault: true } as never).state;
  s = act(engine, s, { type: 'move.step', to: 'zK6' } as never).state;
  const strip = engine.currentDecision(s)?.owner === 'ge' && engine.legalActions(s, 'ge').some((a) => a.type === 'cz.strip');
  while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' } as never).state;
  return { strip, concealed: s.pieces['r1']!.tags['concealed'] === true, s, engine };
}

describe('E3.712: Winter Camouflage keeps the "?" in Open Ground', () => {
  it('Assault Moving into Open Ground in view: the camouflaged squad keeps its "?" and the German has no strip; without camouflage it is lost or strippable', () => {
    const camo = assaultIntoOpen(true);
    expect(camo.strip).toBe(false);
    expect(camo.concealed).toBe(true);
    const plain = assaultIntoOpen(false);
    expect(plain.strip || !plain.concealed).toBe(true);
  });
  it('advancing into Open Ground in view: the camouflaged squad keeps its "?"; the plain one loses it', () => {
    const run = (camo: boolean) => {
      const { engine, state } = bed(camo, 'APh');
      const s = act(engine, state, { type: 'advance', units: ['r1'], to: 'zK6' } as never).state;
      return s.pieces['r1']!.tags['concealed'] === true;
    };
    expect([run(true), run(false)]).toEqual([true, false]);
  });
});
