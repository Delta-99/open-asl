import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, turnModule, vehicleMgDefs, type CounterDef, type HexTerrainSpec, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo } from '../fixtures';

/*
 * The D7 EX (ASLRB D7.1, D7.11, D7.15), the OVR half: a BU tank of 14 MP with 11 MG FP, already in Motion, enters two Open
 * Ground hexes for one MP each, then enters the woods hex of a Russian squad at 7 MP (half its allotment) plus 4 (¼ of 14,
 * FRU from 3½) to Overrun it: 13 MP in all. It passes its Bog DR and attacks with 20½ FP (11 × 3 ÷ 2 = 16½, + 4 for its
 * MA) on the 20 column at +1 for the woods.
 */

const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const TANK: VehicleDef = { ...(COUNTERS['ge.pzivf2'] as VehicleDef), id: 'ge.testEx', mp: 14, mg: { bmg: 5, cmg: 6 } };
const counters: Record<string, CounterDef> = { [TANK.id]: TANK, ...Object.fromEntries(vehicleMgDefs(TANK).map((d) => [d.id, d as CounterDef])) };

const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};

function run(die: number) {
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: { ...OPEN, uE2: { terrain: 'woods' } },
      scenario: GE_FIRST,
      modules: ASL,
      counters,
      startPhase: 'MPh',
      dice: Array(400).fill(die),
      pieces: [
        { id: 'v', def: TANK.id, side: 'ge', hex: 'uE5', tags: { vca: 0, ca: 0, motion: true } },
        { id: 'r', def: 'ru.458', side: 'ru', hex: 'uE2' },
      ],
    });
    let s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uE4' }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uE3' }).state);
    expect(moveState(engine.env(s))!.spent['v']).toBe(2);
    const step = engine.legalActions(s, 'ge').find((a) => a.type === 'move.step' && a['to'] === 'uE2' && a['vovr'])!;
    expect(step).toBeTruthy();
    const r = act(engine, s, step as never);
    const events: GameEvent[] = [...r.events];
    let t = r.state;
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
      const x = act(engine, t, { type: 'defPass' });
      events.push(...x.events);
      t = x.state;
    }
  return { engine, events, t };
}

describe('ASLRB D7 EX (the Overrun)', () => {
  it('13 MP to the OVR, a Bog DR first (passed), then 20½ FP on the 20 column at +1 (woods); into the next Player Turn', () => {
    const { engine, events, t: t0 } = run(3);
    let t = t0;
    expect(moveState(engine.env(t))!.spent['v']).toBe(13);
    const bog = events.findIndex((e) => e.type === 'dice.rolled' && /Bog/i.test(String((e.payload as { label: string }).label)));
    const atk = events.findIndex((e) => e.type === 'sk1.fire.attack');
    expect(bog).toBeGreaterThanOrEqual(0);
    expect(bog).toBeLessThan(atk);
    expect(events[atk]!.payload).toMatchObject({ fp: 20.5, column: 20, drm: 1 });
    t = playTo(engine, t, 'ge', 'PFPh');
    expect(t.pieces['v']!.tags['ovrUsed']).toBeUndefined();
    expect(t.pieces['v']!.tags['bff']).toBeUndefined();
  });

  it('bogged in the OVR hex by its Bog DR, the tank is Immobile: the OVR is made at half FP (D7.11)', () => {
    const { events } = run(4);
    expect(events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(true);
    expect(events.find((e) => e.type === 'sk1.fire.attack')!.payload).toMatchObject({ fp: 10.25, column: 8 });
  });
});
