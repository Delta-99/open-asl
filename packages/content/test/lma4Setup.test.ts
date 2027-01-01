import { expect, it } from 'vitest';
import { constraintViolation } from '@asl/rules';
import { newGame, scenarioById } from '../src';

/*
 * LMA4 SSR 3: the Allied tanks set up on the road between S8 and Y10, the infantry anywhere one hex from the tanks. The
 * infantry may be placed before the tanks: while some tank is not down yet, a squad may stand next to a placed tank or
 * next to a road hex a tank may still take, never far from both; once every tank is down, only the placed tanks decide.
 */

const game = () => {
  const { engine, state } = newGame(scenarioById('lma-4')!, 'lma4-setup', { los: 'grid' });
  const ids = Object.keys(state.pieces).filter((id) => id.startsWith('am.'));
  const tanks = ids.filter((id) => /\.br\.[^.]+\.\d+$/.test(id));
  const squad = ids.find((id) => /\.am\.747\.\d+$/.test(id))!;
  return { env: engine.env(state), tanks, squad };
};

it('before any tank is down, a squad may go next to the S8-Y10 road and nowhere far from it', () => {
  const { env, squad } = game();
  const check = (hex: string) => constraintViolation(env, 'am', { [squad]: hex }, true);
  expect(check('uR7')).toBeNull();
  expect(check('uZ10')).toBeNull();
  expect(check('uJ3')).toMatch(/adjacent to a friendly vehicle/);
  expect(check('uN9')).toMatch(/adjacent to a friendly vehicle/);
});

it('with some tanks down, a squad may go next to a placed tank or a road hex still open, not into a tank’s hex', () => {
  const { env, tanks, squad } = game();
  const placed = { [tanks[0]!]: 'uS8', [tanks[1]!]: 'uT8' };
  const check = (hex: string) => constraintViolation(env, 'am', { ...placed, [squad]: hex }, true);
  expect(check('uR7')).toBeNull();
  expect(check('uX9')).toBeNull();
  expect(check('uS8')).toMatch(/adjacent to a friendly vehicle/);
  expect(check('uJ3')).toMatch(/adjacent to a friendly vehicle/);
});

it('once every tank is down, only the placed tanks decide, as the final check does', () => {
  const { env, tanks, squad } = game();
  const road = ['uS8', 'uT8', 'uU8', 'uV7', 'uW8', 'uX8'];
  const placed = Object.fromEntries(tanks.map((t, i) => [t, road[i]!]));
  for (const partial of [true, false]) {
    expect(constraintViolation(env, 'am', { ...placed, [squad]: 'uR7' }, partial)).toBeNull();
    // Next to Y10 (a road hex left empty) but two hexes from every tank.
    expect(constraintViolation(env, 'am', { ...placed, [squad]: 'uZ10' }, partial)).toMatch(/adjacent to a friendly vehicle/);
  }
});
