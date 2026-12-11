import { describe, expect, it } from 'vitest';
import { redactState } from '@asl/rules';
import { act } from '../../../packages/rules/test/fixtures';
import { dc, game, ge, ru } from '../../../packages/rules/test/asl/dcSetBed';
import { detonatorLines, ownSetDcAt } from '../src/game/detonatorLine';

/*
 * The line from a Set DC to its detonator (ASLRB A23.7): its owner sees it on the DC's hex, selected or hovered, in the other
 * side's turn too (a detonation is often Defensive First Fire); the other side never does.
 */

function germanMph() {
  const g = game({ pieces: [ru('r1', 'uM9', 'ru.458'), dc('d1', 'r1'), ge('g', 'uM7'), ge('gfar', 'uA1')], phase: 'MPh', first: 'ge' });
  const s = act(g.engine, g.state, { type: 'test.setDcPlace', owner: 'ru', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r1' }] }).state;
  return { engine: g.engine, s };
}

describe('the Set DC detonator line (ASLRB A23.7)', () => {
  it("in the German MPh, the German's decision: the Russian seat sees its line on the DC's hex, selected or hovered, once", () => {
    const { engine, s } = germanMph();
    expect(engine.currentDecision(s)!.owner).toBe('ge');
    const ru = engine.env(redactState(engine, s, 'ru'));
    expect(ownSetDcAt(ru, 'ru', 'uM5')).toBe(true);
    expect(detonatorLines(ru, 'ru', ['uM5', null])).toEqual([{ from: 'uM5', to: 'uM9', range: 4 }]);
    expect(detonatorLines(ru, 'ru', [null, 'uM5'])).toEqual([{ from: 'uM5', to: 'uM9', range: 4 }]);
    expect(detonatorLines(ru, 'ru', ['uM5', 'uM5'])).toHaveLength(1);
    expect(detonatorLines(ru, 'ru', ['uM6', 'uA1'])).toEqual([]);
  });

  it("inside the Russian's Defensive First Fire window the line still shows", () => {
    const { engine, s } = germanMph();
    let x = act(engine, s, { type: 'move.start', units: ['g'] }).state;
    x = act(engine, x, { type: 'move.step', to: 'uM6' }).state;
    x = act(engine, x, { type: 'defPass' }).state;
    x = act(engine, x, { type: 'move.step', to: 'uM5' }).state;
    expect(engine.currentDecision(x)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const ru = engine.env(redactState(engine, x, 'ru'));
    expect(detonatorLines(ru, 'ru', ['uM5', null])).toEqual([{ from: 'uM5', to: 'uM9', range: 4 }]);
  });

  it('the German seat, the spectator and no seat get no line; the detonator in the DC\'s own hex draws none', () => {
    const { engine, s } = germanMph();
    const geView = engine.env(redactState(engine, s, 'ge'));
    expect(ownSetDcAt(geView, 'ge', 'uM5')).toBe(false);
    expect(detonatorLines(geView, 'ge', ['uM5', 'uM5'])).toEqual([]);
    expect(detonatorLines(geView, 'ru', ['uM5'])).toEqual([]);
    expect(detonatorLines(engine.env(s), null, ['uM5'])).toEqual([]);
    const beside = act(engine, s, { type: 'test.teleport', id: 'r1', hex: 'uM5' }).state;
    expect(detonatorLines(engine.env(beside), 'ru', ['uM5'])).toEqual([]);
  });
});
