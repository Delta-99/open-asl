import { describe, expect, it } from 'vitest';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { shotOptions, trailerShotOptions } from '../src/game/ordnance';

/** The TB30TR fixture: a PaK 40 sees a Churchill Crocodile side on, its fuel trailer in tow (ASLRB C10.41). */
function load() {
  const g = newGame(scenarioById('asl-testbed-transports-trailer')!, 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, 'trailer-target')) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}

describe('the "· at the trailer" shot on the TB30TR bed (ASLRB C10.41)', () => {
  it('the PaK 40\'s wheel lists each Vehicle shot again at the trailer, available, with its rule', () => {
    const { engine, state } = load();
    const env = engine.env(state);
    const gun = Object.values(state.pieces).find((p) => p.defId === 'ge.AT75L')!.id;
    const opts = trailerShotOptions(env, gun, shotOptions(env, gun, 'prep'));
    const twins = opts.filter((o) => o.trailer);
    expect(twins.length).toBeGreaterThan(0);
    expect(twins.some((o) => o.available && /· at the trailer/.test(o.label) && /ASLRB C10.41/.test(o.hint))).toBe(true);
  });
});
