import { describe, expect, it } from 'vitest';
import { act } from '../../../packages/rules/test/fixtures';
import { dc, game, ge, ru } from '../../../packages/rules/test/asl/dcSetBed';
import { waUnitsHere } from '../src/game/wallAdvantage';

/*
 * Who gets a Wall Advantage entry on the wheel (ASLRB B9.32): the side's units beside a wall hexside (here a roadblock in
 * uM5), never a Set DC counter, which is no unit (A23.7).
 */
describe('the Wall Advantage entries of a hex (ASLRB B9.32)', () => {
  it('a squad beside a roadblock gets one; the Set DC in its hex does not', () => {
    const g = game({ pieces: [ru('r1', 'uM5'), ru('r2', 'uA8', 'ru.458'), dc('d1', 'r2'), ge('g', 'uA1')], phase: 'MPh' });
    let s = act(g.engine, g.state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'roadblock', hex: 'uM5', hidden: false, hexside: 4 }] }).state;
    s = act(g.engine, s, { type: 'test.setDcPlace', owner: 'ru', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r2' }] }).state;
    const env = g.engine.env(s);
    const here = Object.values(s.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'uM5');
    expect(here.map((p) => p.id).sort()).toEqual(['d1', 'r1']);
    expect(waUnitsHere(env, here, 'ru').map((p) => p.id)).toEqual(['r1']);
  });
});
