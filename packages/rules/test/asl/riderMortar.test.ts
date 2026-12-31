import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, passengerPpOf, piecesModule, riderPpAboard, turnModule, type CounterDef } from '../../src';
import { ppOf } from '../../src/sk1/status';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB D6.2: "Rider PP cannot be used to satisfy the ammo PP reduction (C10.13) of any Gun that requires a T# (C10.1) to be
 * transported; therefore, a dm 76-82mm mortar is transported by Riders at its normal five PP cost". C10.13: as Passenger
 * cargo it lowers the Passenger PP capacity "by only four PP".
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const COUNTERS: Record<string, CounterDef> = {
  'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef,
  'ge.MTR81s': { id: 'ge.MTR81s', nationality: 'ge', kind: 'gun', type: 'MTR', caliber: 81, barrel: '*', rof: 3, m: 11, targetSize: 'small', mount: 'NT', qsu: true, gunshield: false, ammo: { he: true, ap: false }, minRange: 2, maxRange: 60, repair: 1, removeOnRepair6: true } as CounterDef,
};
function game(vehicleDef: string, as?: 'rider') {
  const pieces: PieceSpec[] = [
    { id: 'v', def: vehicleDef, side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'm81', def: 'ge.MTR81s', side: 'ge', heldBy: 'g', tags: { dismantled: true } },
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' },
  ];
  const { engine, state } = makeEngine({ board: 'u', scenario: { date: 'June 1944', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] } as never, modules: ASL, counters: COUNTERS, startPhase: 'MPh', terrain: { uQ5: { terrain: 'open' } }, pieces });
  const s: GameState = { ...state, pieces: { ...state.pieces, g: { ...state.pieces['g']!, loc: { kind: 'aboard', by: 'v', ...(as ? { as } : {}) } } } };
  return { engine, s };
}

describe('ASLRB D6.2, C10.13: a dm 81mm mortar carried aboard', () => {
  it('by a Rider: its normal five PP; by a Passenger of a SPW 251/1: four', () => {
    const rider = game('ge.pzivf2', 'rider');
    const env = rider.engine.env(rider.s);
    expect(ppOf(env, rider.s.pieces['m81']!)).toBe(5);
    // The Rider capacity counts the squad with it.
    expect(riderPpAboard(env, 'v')).toBe(passengerPpOf(env, [rider.s.pieces['g']!]));
    expect(passengerPpOf(env, [rider.s.pieces['g']!]) - passengerPpOf(env, [{ ...rider.s.pieces['g']!, id: 'nobody' }])).toBe(5);
    const pax = game('ge.spw2511');
    expect(ppOf(pax.engine.env(pax.s), pax.s.pieces['m81']!)).toBe(4);
  });
  it('the Rider PP stay counted into the next Player Turn', () => {
    const { engine, s } = game('ge.pzivf2', 'rider');
    const t = playTo(engine, s, 'ge', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(t.turn).toBe(2);
    expect(ppOf(engine.env(t), t.pieces['m81']!)).toBe(5);
  });
});
