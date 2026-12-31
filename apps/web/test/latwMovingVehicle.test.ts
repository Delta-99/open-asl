import { describe, expect, it } from 'vitest';
import { sk2CoreModules, sk3CoreModules } from '@asl/rules';
import { GE_VS_BR, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { caseJShotLimits, shotOptions } from '../src/game/ordnance';

/*
 * Defensive First Fire at a moving vehicle: what a LATW's wheel entry lists. An Infantry Target Type shot is refused at a hex
 * that holds only vehicles (SK4 3.2.4), and "a PIAT may not fire at a unit one level lower and in an adjacent hex" (SK4
 * 4.4.5). Both are known before the shot is aimed, so the entry says it, rather than taking an aim the engine then refuses.
 *
 * A British squad with a PIAT in yK5; a PzKpfw IV drives into yK4 beside it.
 */
const listed = (elevation: number) => {
  const { engine, state } = makeEngine({
    scenario: { ...GE_VS_BR, firstSide: 'ge' },
    extra: [...sk2CoreModules, ...sk3CoreModules],
    startPhase: 'MPh',
    terrain: { yK5: { terrain: 'open', elevation } },
    pieces: [
      { id: 'u', def: 'br.458', side: 'br', hex: 'yK5' },
      { id: 'p', def: 'br.PIAT', side: 'br', heldBy: 'u' },
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yK3', tags: { vca: 3, ca: 3 } },
    ],
  });
  let s = act(engine, state, { type: 'vmove.start', vehicle: 'pz' }).state;
  // Its Start MP is seen first, two hexes off: the British wait for it to drive up.
  if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  s = act(engine, s, { type: 'move.step', to: 'yK4' }).state;
  expect(engine.currentDecision(s)?.kind).toBe('firstFire');
  const env = engine.env(s);
  const of = (type: string) => caseJShotLimits(env, 'p', 'first', shotOptions(env, 'p', 'first'), false).filter((o) => o.type === type);
  return { itt: of('ITT'), vtt: of('VTT') };
};

describe('a PIAT offered at a vehicle moving beside it', () => {
  it('on its own level the Vehicle shot is open, the Infantry shot greyed: only a vehicle is there', () => {
    const { itt, vtt } = listed(0);
    expect(vtt.map((o) => o.available)).toEqual([true]);
    expect(itt.map((o) => o.available)).toEqual([false]);
    expect(itt[0]!.hint).toMatch(/HEAT may only be fired at Infantry in|Only vehicles are in the target hex/);
  });

  it('one level lower no shot is open, each with its reason (SK4 4.4.5)', () => {
    const { itt, vtt } = listed(1);
    expect([...itt, ...vtt].map((o) => o.available)).toEqual([false, false]);
    expect(vtt[0]!.hint).toMatch(/PIAT may not fire at an adjacent unit one level lower/);
    expect(itt[0]!.hint).toMatch(/one level lower|Only vehicles|HEAT may only/);
  });
});
