import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { COUNTERS, RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { vehicleMgDefs, type CounterDef, type VehicleDef } from '@asl/rules';
import { describeEvents } from '../src/game/describe';
import { passengersNote } from '../src/game/ridersUi';
import { setupAboardEntries } from '../src/game/setupAboardUi';

/*
 * What the player reads about Passengers and Riders (ASLRB D6.1, D6.2, D6.62, D3.3): the stack card's Passengers line with
 * an armored halftrack's CE/BU status, the log of their CE/BU change, of a Passenger firing the vehicle's MG, and of
 * Bounding First Fire; the setup entry that reads as chosen once chosen.
 */
const MG_COUNTERS: Record<string, CounterDef> = Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef]));
const bed = (tags: Record<string, unknown> = {}) =>
  makeEngine({
    scenario: RU_VS_GE,
    counters: MG_COUNTERS,
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    startPhase: 'MPh',
    pieces: [
      { id: 'v', def: 'ge.spw2511', side: 'ge', hex: 'yM5', tags: { vca: 0, ce: true, ...tags } },
      { id: 'p', def: 'ge.467', side: 'ge', aboard: 'v' },
      { id: 'x', def: 'ru.447', side: 'ru', hex: 'yA1' },
    ],
  });

describe('Passengers on the card and in the log', () => {
  it('the halftrack card names its Passengers and whether they are CE or BU (D6.62)', () => {
    const a = bed();
    expect(passengersNote(a.engine.env(a.state), a.state.pieces['v']!)).toMatch(/^Passengers: .*6-7 · CE$/);
    const b = bed({ paxBu: true });
    expect(passengersNote(b.engine.env(b.state), b.state.pieces['v']!)).toMatch(/· BU$/);
  });
  it('the Passengers\' own CE/BU change has a log line', () => {
    const { engine, state } = bed();
    const [bu] = describeEvents(engine.env(state), [{ seq: 1, type: 'asl.halftracks.paxCe', payload: { vehicle: 'v', ce: false } }] as never);
    expect(bu!.text).toMatch(/Passengers of .*SPW 251\/1 Button Up \(D6\.62\)/);
  });
  it('a vehicle MG fired by a Passenger names him; a moving vehicle\'s fire is "Bounding First Fire"', () => {
    const { engine, state } = bed();
    const mg = Object.values(state.pieces).find((w) => w.loc.kind === 'held' && w.loc.by === 'v')!.id;
    const [line] = describeEvents(engine.env(state), [
      { seq: 1, type: 'sk1.fire.attack', payload: { attack: { mode: 'bounding', target: 'yA1', parts: [mg], vehicleMgBy: { [mg]: 'p' } }, fp: 2, drm: 0, dr: [3, 4], from: ['yM5'] } },
    ] as never);
    expect(line!.title).toMatch(/Bounding First Fire/);
    expect(JSON.stringify(line!.rows)).toMatch(/Fired by.*AAMG.*6-7/);
  });
});

describe('the setup entry for a unit set up aboard', () => {
  it('reads as chosen once chosen, and offers the way back on foot', () => {
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      startPhase: 'MPh',
      pieces: [
        { id: 'v', def: 'ge.spw2511', side: 'ge', hex: 'yM5', tags: { vca: 0 } },
        { id: 'p', def: 'ge.467', side: 'ge', hex: 'yM5' },
      ],
    });
    const env = engine.env(state);
    const todo = [state.pieces['v']!, state.pieces['p']!];
    const pending = { v: 'yM5', p: 'yM5' };
    const off = setupAboardEntries(env, 'ge', 'yM5', todo, pending, {}, {}).find((e) => !/riding/.test(e.label))!;
    expect(off.active).toBe(false);
    expect(off.label).toMatch(/^Set up .*6-7 in the /);
    const on = setupAboardEntries(env, 'ge', 'yM5', todo, pending, {}, off.next).find((e) => e.active)!;
    expect(on.label).toMatch(/sets up in the .*: set it up on foot instead/);
  });
});
