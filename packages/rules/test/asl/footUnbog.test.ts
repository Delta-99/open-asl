import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState } from '@asl/engine';
import { FOOT_UNBOG, aslCoreModules, footUnbogIllegal, footUnbogTargets, type CounterDef, type VehicleDef } from '../../src';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { moveState } from '../../src/sk1/movement';
import { COUNTERS, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * German/Russian/U.S. Multi-Applicable Vehicle Note L: "when this vehicle is bogged, one (only) CX squad (even a Prisoner—but
 * not a Guard) on foot expending ≥ four MF in the vehicle's hex Location (and declared to be assisting its unbogging) thereby
 * allows the owning player to subtract 2 (1 per crew/HS) from the colored dr of its immediately subsequent unbogging DR."
 * The Russians move; yM4 is woods.
 */

const FULL = [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK = [...sk2CoreModules, ...sk3CoreModules];
const CAR: VehicleDef = { ...(COUNTERS['ge.opel'] as VehicleDef), id: 'ru.car', nationality: 'ru', name: 'GAZ car', mp: 30, groundPressure: 'low', pp: 4, tow: undefined, noteLetters: ['L'] };
const TRUCK: VehicleDef = { ...CAR, id: 'ru.truck', name: 'truck', groundPressure: 'normal', noteLetters: [] };
const counters: Record<string, CounterDef> = { 'ru.car': CAR as CounterDef, 'ru.truck': TRUCK as CounterDef };
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const CAR_BOGGED: PieceSpec = { id: 'v', def: 'ru.car', side: 'ru', hex: 'yM4', tags: { vca: 0, ca: 0, bog: 'bogged' } };

function game(pieces: PieceSpec[], dice: number[] = [], modules = FULL) {
  return makeEngine({ pieces, scenario: RU_VS_GE, extra: modules, counters, startPhase: 'MPh', terrain: { yM4: { terrain: 'woods' } }, dice });
}
const why = (engine: Engine, s: GameState, vehicle = 'v') => engine.validate(s, { type: 'move.assistUnbogFoot', vehicle, side: 'ru', decisionId: engine.currentDecision(s)!.id } as never);
function toNextRussianMph(engine: Engine, s0: GameState): GameState {
  let s = s0;
  const turn = s.turn;
  for (let i = 0; i < 600 && !(s.turn > turn && s.attacker === 'ru' && s.phase === 'MPh'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'vmove.end') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'cc.declare' && (x['attacks'] as unknown[]).length === 0) ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('Vehicle Note L: a CX squad on foot assists a bogged vehicle', () => {
  it('Double Timing, the squad spends 4 MF in the car\'s Location: -2 to the colored dr, spent by that DR; next Player Turn all is clear', () => {
    // White 3, colored 6: Bogged's 6 would Immobilize it; the -2 makes it 4, freed.
    const { engine, state } = game([CAR_BOGGED, { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM4' }], [3, 6]);
    let s = play(engine, state, { type: 'move.start', units: ['q'], doubleTime: true });
    expect(footUnbogTargets(engine.env(s))).toEqual(['v']);
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'move.assistUnbogFoot')).toEqual([expect.objectContaining({ vehicle: 'v' })]);
    const before = moveState(engine.env(s))!.spent['q'] ?? 0;
    const r = act(engine, s, { type: 'move.assistUnbogFoot', vehicle: 'v' });
    expect(ev(r.events, 'asl.footUnbog')[0]).toMatchObject({ vehicle: 'v', units: ['q'], drm: -2 });
    s = r.state;
    expect(s.pieces['v']!.tags[FOOT_UNBOG]).toBe(-2);
    expect(moveState(engine.env(s))!.spent['q']).toBe(before + 4);
    // One (only) squad: no second assist.
    expect(why(engine, s)).toMatch(/One \(only\) squad/);
    s = play(engine, s, { type: 'move.end' });
    const un = act(engine, s, { type: 'vmove.start', vehicle: 'v' });
    expect(ev(un.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ result: 'freed', die: 6, explain: expect.arrayContaining([{ id: 'asl.footUnbog.drm', label: '-2 Infantry assisting (Vehicle Note L)' }]) });
    s = un.state;
    expect(s.pieces['v']!.tags[FOOT_UNBOG]).toBeUndefined();
    expect(s.pieces['v']!.tags['bog']).toBeUndefined();
    const next = toNextRussianMph(engine, s);
    expect(next.pieces['v']!.tags[FOOT_UNBOG]).toBeUndefined();
    expect(next.pieces['q']!.tags['cx']).toBeUndefined();
    const moved = play(engine, next, { type: 'move.start', units: ['q'] }, { type: 'move.step', to: 'yM3' });
    expect(moved.pieces['q']!.loc).toMatchObject({ hex: 'yM3' });
  });

  it('a HS gives -1; a crew and a HS together still at most -2', () => {
    const hs = game([CAR_BOGGED, { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM4' }]);
    const r = act(hs.engine, play(hs.engine, hs.state, { type: 'move.start', units: ['h'], doubleTime: true }), { type: 'move.assistUnbogFoot', vehicle: 'v' });
    expect(ev(r.events, 'asl.footUnbog')[0]).toMatchObject({ drm: -1 });
    const sq2 = game([CAR_BOGGED, { id: 'a', def: 'ru.447', side: 'ru', hex: 'yM4' }, { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM4' }]);
    const r2 = act(sq2.engine, play(sq2.engine, sq2.state, { type: 'move.start', units: ['a', 'h'], doubleTime: true }), { type: 'move.assistUnbogFoot', vehicle: 'v' });
    expect(ev(r2.events, 'asl.footUnbog')[0]).toMatchObject({ drm: -2 });
  });

  it('refused: not CX, a vehicle without Note L, one not bogged, and in the Starter Kit there is no such action', () => {
    const plain = game([CAR_BOGGED, { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM4' }]);
    let s = play(plain.engine, plain.state, { type: 'move.start', units: ['q'] });
    expect(footUnbogTargets(plain.engine.env(s))).toEqual(['v']);
    expect(footUnbogIllegal(plain.engine.env(s), 'v')).toMatch(/CX squad.*Double Time first/);
    expect(plain.engine.legalActions(s, 'ru').some((a) => a.type === 'move.assistUnbogFoot')).toBe(false);
    const truck = game([{ ...CAR_BOGGED, def: 'ru.truck' }, { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM4' }]);
    s = play(truck.engine, truck.state, { type: 'move.start', units: ['q'], doubleTime: true });
    expect(footUnbogTargets(truck.engine.env(s))).toEqual([]);
    expect(why(truck.engine, s)).toMatch(/Vehicle Note L/);
    const free = game([{ ...CAR_BOGGED, tags: { vca: 0, ca: 0 } }, { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM4' }]);
    s = play(free.engine, free.state, { type: 'move.start', units: ['q'], doubleTime: true });
    expect(why(free.engine, s)).toMatch(/not bogged/);
    const sk = game([CAR_BOGGED, { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM4' }], [], SK);
    s = play(sk.engine, sk.state, { type: 'move.start', units: ['q'], doubleTime: true });
    expect(sk.engine.legalActions(s, 'ru').some((a) => a.type === 'move.assistUnbogFoot')).toBe(false);
  });

  it('unused, it is gone when the MPh ends', () => {
    const { engine, state } = game([CAR_BOGGED, { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM4' }]);
    let s = play(engine, state, { type: 'move.start', units: ['q'], doubleTime: true }, { type: 'move.assistUnbogFoot', vehicle: 'v' }, { type: 'move.end' });
    expect(s.pieces['v']!.tags[FOOT_UNBOG]).toBe(-2);
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).not.toBe('MPh');
    expect(s.pieces['v']!.tags[FOOT_UNBOG]).toBeUndefined();
  });
});
