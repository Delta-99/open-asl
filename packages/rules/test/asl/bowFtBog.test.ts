import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { aslCoreModules, inCoveredArc, piecesModule, playerTurnLeftovers, turnModule, vehicleFtDefs, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, testMap } from '../fixtures';

/*
 * ASLRB D8.2: a vehicle changing its VCA in woods or a building takes a Bog Check per hexspine, as it does to bring a MG to
 * bear (SK4 7.6). A bow (NT) FT predesignating an AFV turns the hull to fire (D1.8, C7.344) and so takes them too; bogged
 * part way round, the hull stops there and the FT attack is not made. Here a bow-FT tank in woods in yM5, facing spine 0, is
 * attacked from behind by an AFV in its DFPh and turns to flame it.
 */
const BOW: VehicleDef = {
  id: 'ge.testBowFt', name: 'Bow FT', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 6, side: 3, rear: 3 }, turret: { front: 6, side: 3, rear: 3 } }, turret: 'NT', targetSize: 'normal',
  mg: { cmg: 2 }, ft: { mount: 'B', fp: 24, range: 2, x: 12 }, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const counters: Record<string, CounterDef> = Object.fromEntries([BOW, ...vehicleMgDefs(BOW), ...vehicleFtDefs(BOW)].map((d) => [d.id, d]));
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SIDES = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const AT = 'yM5';
const map = testMap();
const inArc = (spine: number, h: string) => inCoveredArc(map.hex(AT)!.cube, spine, map.hex(h)!.cube);
const BEHIND = [...map.hexes()].map((h) => h.id).filter((h) => map.distance(AT, h) === 1).sort().find((h) => inArc(3, h) && !inArc(0, h) && !inArc(1, h) && !inArc(5, h))!;

const game = (dice: number[]) =>
  makeEngine({
    pieces: [
      { id: 'f', def: BOW.id, side: 'ge', hex: AT, tags: { vca: 0, ca: 0 } },
      { id: 'e', def: BOW.id, side: 'ru', hex: BEHIND, tags: { vca: 0, ca: 0 } },
    ],
    scenario: SIDES as never,
    modules: MODULES,
    counters,
    startPhase: 'DFPh',
    dice,
    terrain: { [AT]: { terrain: 'woods' } } as never,
  });
const flame = { type: 'fire', decl: { units: [], sw: ['f.ft'], target: BEHIND, vsVehicle: 'e', vca: 3 } };

describe('ASLRB D8.2, D1.8: a bow FT turning its hull in woods takes Bog Checks', () => {
  it('a Bog Check for each hexspine; none bogs: the hull comes round and the FT makes its To Kill DR', () => {
    const { engine, state } = game(Array(400).fill(3));
    const r = act(engine, state, flame);
    expect(r.events.filter((e) => e.type === 'sk3.vehicle.bogCheck' || /Bog Check/.test(JSON.stringify(e.payload))).length).toBeGreaterThan(0);
    expect(r.state.pieces['f']!.tags['vca']).toBe(3);
    expect(r.events.some((e) => e.type === 'sk3.toKill')).toBe(true);
  });

  it('bogged on the first hexspine: the hull stays, the tank is Bogged, and no attack is made', () => {
    const { engine, state } = game(Array(400).fill(6));
    const r = act(engine, state, flame);
    expect(r.state.pieces['f']!.tags['vca']).toBe(0);
    expect(r.state.pieces['f']!.tags['bog']).toBeDefined();
    expect(r.events.some((e) => e.type === 'sk3.toKill')).toBe(false);
  });

  it('turned without bogging, the next Player Turn the tank moves and nothing is left over', () => {
    const { engine, state } = game(Array(400).fill(3));
    let s = act(engine, state, flame).state;
    s = playTo(engine, s, 'ge', 'RPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start')).toBe(true);
  });
});
