import { describe, expect, it } from 'vitest';
import { crossesDrift, entrenchHexIllegal, extremeWinterBreakdown, scenarioDefender, weatherEc } from '@asl/rules';
import { newGame, scenarioById } from '../src';
import { withoutSnipers } from './snipers';

/*
 * The winter test beds: TB33 Ground Snow (EC Wet, E3.72), TB33D Deep Snow with a plowed road and two Drifts (E3.73, E3.75),
 * TB33M Mud (E3.6) and TB33X Extreme Winter (E3.74: EC Snow, German B#/X# two less in January 1942, no foxholes, the German
 * Scenario Defender's vehicles' E3.744 dr).
 */

const game = (id: string) => {
  const g = newGame(withoutSnipers(scenarioById(id)!), 'winter-beds');
  return g.engine.env(g.state);
};

describe('the winter test beds', () => {
  it('EC by the weather: Wet in Ground Snow, Snow in Deep Snow and Extreme Winter, Mud in Mud', () => {
    expect(['asl-testbed-snow', 'asl-testbed-deep-snow', 'asl-testbed-mud', 'asl-testbed-extreme-winter'].map((id) => weatherEc(game(id)))).toEqual(['wet', 'snow', 'mud', 'snow']);
  });
  it('TB33D: the Drifts on board x', () => {
    const env = game('asl-testbed-deep-snow');
    expect(crossesDrift(env, 'xCC4', 'xCC5')).toBe(true);
    expect(crossesDrift(env, 'xFF6', 'xFF5')).toBe(true);
    expect(env.query('los.hexsides', {}, []).filter((o) => o.id.startsWith('drift:'))).toHaveLength(2);
  });
  it('TB33X: the Germans are the Scenario Defender; their weapons break down two lower; no foxholes', () => {
    const env = game('asl-testbed-extreme-winter');
    expect(scenarioDefender(env)).toBe('ge');
    expect(extremeWinterBreakdown(env, 'ge')).toBe(2);
    expect(extremeWinterBreakdown(env, 'ru')).toBe(0);
    expect(entrenchHexIllegal(env, 'xE5')).toMatch(/E3\.743/);
  });
});
