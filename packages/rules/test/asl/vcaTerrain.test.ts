import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState } from '@asl/engine';
import { aslCoreModules, moveState, type HexTerrainSpec } from '../../src';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB D2.11: a VCA change costs "two MP per hexspine change if actually in [not in bypass of] a building/woods/rubble";
 * "VCA changes (if not on a road) in difficult terrain (see Terrain Chart) require a Bog Check (8.2)". Q&A [K33] to B13.41
 * & D2.11: on the road of a Woods-Road hex a VCA change across a non-road hexside costs 2 MP. Board y: the T-34 faces north
 * (VCA 0), yM6 is south of yM5.
 */
const FULL = [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK = [...sk2CoreModules, ...sk3CoreModules];
const t34 = (hex: string): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 0, ca: 0 } });
function game(hex: string, terrain: Record<string, HexTerrainSpec>, opts: { modules?: typeof FULL; road?: boolean } = {}) {
  return makeEngine({ pieces: [t34(hex), { id: 'far', def: 'ge.467', side: 'ge', hex: 'yA1' }], scenario: RU_VS_GE, extra: opts.modules ?? FULL, startPhase: 'MPh', dice: Array(200).fill(1), terrain, ...(opts.road ? { roadHexsides: [['yM6', 'yM5']] as [string, string][] } : {}) });
}
type Step = Omit<Action, 'decisionId' | 'side'>;
function run(engine: Engine, state: GameState, ...actions: Step[]): { state: GameState; events: GameEvent[] } {
  let s = state;
  const events: GameEvent[] = [];
  for (const a of actions) {
    const r = act(engine, s, a);
    events.push(...r.events);
    s = r.state;
    while (engine.currentDecision(s)?.kind === 'firstFire') {
      const p = act(engine, s, { type: 'defPass', side: 'ge' } as Step);
      events.push(...p.events);
      s = p.state;
    }
  }
  return { state: s, events };
}
const spent = (engine: Engine, s: GameState) => moveState(engine.env(s))!.spent['t34']!;
const bogs = (events: GameEvent[]) => events.filter((e) => e.type === 'sk3.vehicle.bog');

describe('ASLRB D2.11 in rubble', () => {
  const RUBBLE = { yM5: { terrain: 'rubble-stone' } } as Record<string, HexTerrainSpec>;
  it('a hexspine costs 2 MP and the change takes a Bog Check; the Starter Kit (SK4 3.3.2 names woods and buildings) 1 MP and none', () => {
    const { engine, state } = game('yM5', RUBBLE);
    let r = run(engine, state, { type: 'vmove.start', vehicle: 't34' });
    const before = spent(engine, r.state);
    r = run(engine, r.state, { type: 'vmove.turn', vca: 1 });
    expect(spent(engine, r.state) - before).toBe(2);
    expect(bogs(r.events)).toHaveLength(1);
    const sk = game('yM5', RUBBLE, { modules: SK });
    let k = run(sk.engine, sk.state, { type: 'vmove.start', vehicle: 't34' });
    const skBefore = spent(sk.engine, k.state);
    k = run(sk.engine, k.state, { type: 'vmove.turn', vca: 1 });
    expect(spent(sk.engine, k.state) - skBefore).toBe(1);
    expect(bogs(k.events)).toHaveLength(0);
  });
});

describe('ASLRB D2.11 on the road of a Woods-Road hex (Q&A to B13.41 & D2.11)', () => {
  const WOODS_ROAD = { yM6: { terrain: 'open', features: ['road'] }, yM5: { terrain: 'woods', features: ['woods-road'] }, yM4: { terrain: 'open' }, yN5: { terrain: 'open' } } as Record<string, HexTerrainSpec>;
  it('come in along the road: 2 MP a hexspine and no Bog Check; come in across a non-road hexside: a Bog Check; the next MPh it drives on', () => {
    const { engine, state } = game('yM6', WOODS_ROAD, { road: true });
    let r = run(engine, state, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yM5' });
    expect(r.state.pieces['t34']!.loc).toMatchObject({ kind: 'hex', hex: 'yM5' });
    const before = spent(engine, r.state);
    r = run(engine, r.state, { type: 'vmove.turn', vca: 1 });
    expect(spent(engine, r.state) - before).toBe(2);
    expect(bogs(r.events)).toHaveLength(0);
    // Off the road (no road hexside between yM6 and yM5): in the woods portion, the change risks Bog.
    const off = game('yM6', WOODS_ROAD);
    let o = run(off.engine, off.state, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yM5' });
    expect(o.state.pieces['t34']!.loc).toMatchObject({ kind: 'hex', hex: 'yM5' });
    o = run(off.engine, o.state, { type: 'vmove.turn', vca: 1 });
    expect(bogs(o.events)).toHaveLength(1);
    expect(bogs(o.events)[0]!.payload).toMatchObject({ why: 'turn', hex: 'yM5' });
    // The next Russian MPh the tank on the road drives on out of the hex.
    let s = run(engine, r.state, { type: 'vmove.stop' } as Step, { type: 'vmove.end' } as Step).state;
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    s = run(engine, s, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yN5' }).state;
    expect(s.pieces['t34']!.loc).toMatchObject({ kind: 'hex', hex: 'yN5' });
  });
});
