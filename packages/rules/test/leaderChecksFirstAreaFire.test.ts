import { describe, expect, it } from 'vitest';
import { concealmentModule, sk2CoreModules, sk3CoreModules, type IftResult } from '../src';
import { RU_VS_GE, act, fixtureIft, makeEngine } from './fixtures';

/*
 * "The best leader in a hex must check first", and once he passes he "will apply his leadership DRM to other units" (SK1
 * 3.2.1). One attack may reach the hex on two columns: the concealed units take it as Area Fire (SK4 8.3.2). The leader
 * still checks first, whichever column is his.
 *
 * A German 4-6-7 in zK5 fires at zK6 in the DFPh: 4 FP x2 Point Blank = the 8 column, 4 for the concealed.
 */
function fire(concealed: string[], dice: number[], four: IftResult = { kind: 'NMC' }, tags: Record<string, Record<string, boolean>> = {}) {
  const { engine, state } = makeEngine({
    board: 'z',
    scenario: { ...RU_VS_GE, ssr: [{ module: 'concealment', params: {}, text: 'SK4 8.3' }] },
    extra: [...sk2CoreModules, ...sk3CoreModules, concealmentModule],
    startPhase: 'DFPh',
    terrain: { zK6: { terrain: 'woods' } },
    tables: { ift: (column, dr) => (column === 8 ? { kind: 'MC', n: 1 } : column === 4 ? four : fixtureIft(column, dr)) },
    dice: [...dice, ...Array(40).fill(1)],
    pieces: [
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ...(['ru.L92', 'ru.L81', 'ru.447'] as const).map((def, i) => {
        const id = ['l92', 'l81', 'sq'][i]!;
        return { id, def, side: 'ru', hex: 'zK6', tags: { ...(concealed.includes(id) ? { concealed: true } : {}), ...tags[id] } };
      }),
    ],
  });
  const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'zK6' } });
  return t.events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as { unit: string; drm?: number; final: number; outcome: string });
}

describe('the best leader checks first though he is attacked on another column (SK1 3.2.1; SK4 8.3.2)', () => {
  it('a concealed 9-2 checks before the unconcealed units and lends them his -2', () => {
    // Attack 3+4; the 9-2's NMC 3+3 passes; the squad's 1MC 4+4 = 8 +1 -2 = 7, its Morale, so it only pins.
    const c = fire(['l92'], [3, 4, 3, 3, 4, 4, 4, 4]);
    expect(c[0]).toMatchObject({ unit: 'l92', outcome: 'passed' });
    expect(c.map((x) => x.unit)).toEqual(['l92', 'l81', 'sq']);
    expect(c.find((x) => x.unit === 'sq')).toMatchObject({ final: 7 });
  });

  it('an unconcealed 9-2 lends his -2 to the concealed units', () => {
    const c = fire(['l81', 'sq'], [3, 4, 3, 3, 4, 4, 4, 4]);
    expect(c.map((x) => x.unit)).toEqual(['l92', 'l81', 'sq']);
    expect(c.find((x) => x.unit === 'sq')).toMatchObject({ final: 6 });
  });

  it('a 9-2 that breaks lends nothing: the 8-1, who passes, lends his -1', () => {
    const c = fire(['l92'], [3, 4, 6, 5, 2, 2, 2, 2]);
    expect(c[0]).toMatchObject({ unit: 'l92', outcome: 'broken' });
    expect(c.find((x) => x.unit === 'sq')).toMatchObject({ final: 4 });
  });

  it('a concealed 9-2 whose halved column gives no result has no check to pass, and still lends his -2 (SK1 1.2.1)', () => {
    // Attack 3+4; the 8-1's 1MC 3+3, the squad's 1MC 4+4 = 8 +1 -2 = 7: its Morale, so it pins; without the -2 it breaks.
    const c = fire(['l92'], [3, 4, 3, 3, 4, 4], { kind: 'none' });
    expect(c.map((x) => x.unit)).toEqual(['l81', 'sq']);
    expect(c.find((x) => x.unit === 'sq')).toMatchObject({ final: 7, outcome: 'pinned' });
  });

  it('nor does a pinned or broken 9-2 lend anything, untouched as he is', () => {
    for (const tag of ['pinned', 'broken']) {
      const c = fire(['l92'], [3, 4, 3, 3, 3, 3], { kind: 'none' }, { l92: { [tag]: true } });
      // The 8-1 passed his own MC and lends his -1: 6 +1 -1.
      expect(c.find((x) => x.unit === 'sq')).toMatchObject({ final: 6 });
    }
  });
});
