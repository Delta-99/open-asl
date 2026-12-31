import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { WAGON_PAIRS, WRECK_CHECK_EVENT, aslCoreModules, secretBogApplies, applyVehicleEffect, hookIllegal, moveState, towBarred, piecesModule, ppCapacity, turnModule, vehicleHasCrew, atmmUnitIllegal, shotOutlook, type CounterDef, type FortPlacement, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { vehicleEntryCost } from '../../src/sk3/vehicleMove';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Horse-Drawn transport (ASLRB D12): a Russian wagon (8 MF, T6, 15 PP, Wreck Check 6) on a stretch of board u. Column A
 * from A1: Open Ground, grain, brush, Open Ground, orchard, shellholes, Open Ground; a stone building C1; a level-1 hill D1;
 * the road J1-J10. A German squad far off.
 */
const road = { terrain: 'open', features: ['road:paved'] };
const MAP: Record<string, HexTerrainSpec> = {
  uA1: { terrain: 'open' },
  uA2: { terrain: 'grain' },
  uA3: { terrain: 'brush' },
  uA4: { terrain: 'open' },
  uA5: { terrain: 'orchard' },
  uA6: { terrain: 'shellholes' },
  uA7: { terrain: 'open' },
  uC1: { terrain: 'building-stone', buildingId: 'b1' },
  uD1: { terrain: 'open', elevation: 1 },
  ...Object.fromEntries(['uJ1', 'uJ2', 'uJ3', 'uJ4', 'uJ5', 'uJ6', 'uJ7', 'uJ8', 'uJ9', 'uJ10'].map((h) => [h, road])),
};
const roadHexsides: [string, string][] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`uJ${n}`, `uJ${n + 1}`]);

const wagonDef = (id: string, extra: Record<string, unknown> = {}) =>
  ({ id, nationality: 'x', name: 'Wagon', kind: 'vehicle', vehicleClass: 'wagon', movementType: 'horseDrawn', tracked: false, unarmored: true, pp: 15, tow: 6, mp: 8, groundPressure: 'normal', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, cs: 3, csPassengersOnly: true, wreckCheck: 6, ceDrm: 2, crewMorale: 7, cvp: 0, ...extra }) as CounterDef;
const COUNTERS: Record<string, CounterDef> = {
  'x.wagon': wagonDef('x.wagon'),
  'x.sledge': wagonDef('x.sledge', { name: 'Sledge', mp: 6, cs: 4, sledge: true }),
  'ru.AR122L': { id: 'ru.AR122L', nationality: 'ru', kind: 'gun', type: 'ART', caliber: 122, barrel: 'L', rof: 1, m: 2, targetSize: 'normal', mount: 'NT', qsu: false, gunshield: false, ammo: { he: true, ap: true }, mCircled: true } as CounterDef,
  'ru.AR76s': { id: 'ru.AR76s', nationality: 'ru', kind: 'gun', type: 'ART', caliber: 76, barrel: '*', rof: 2, m: 8, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, ammo: { he: true }, hd: true } as CounterDef,
};
const testModule: RuleModule = {
  id: 'test.wagons',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${i + 1}`, side: a.fortSide })) });
      },
    });
    r.action<Action & { id: string; effect: 'wreck' | 'immobilized' }>({
      type: 'test.effect',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        applyVehicleEffect(ctx, a.id, a.effect, 'test');
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const RU_FIRST: Partial<ScenarioDef> = { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const far: PieceSpec = { id: 'g', def: 'ge.467', side: 'ge', hex: 'uZ10' };
/** A wagon facing down its column (VCA 3: A1 toward A2). */
const wagon = (id: string, hex = 'uA1', tags: Record<string, unknown> = {}): PieceSpec => ({ id, def: 'x.wagon', side: 'ru', hex, tags: { vca: 3, ca: 3, ...tags } });
const game = (pieces: PieceSpec[], opts: { dice?: number[]; phase?: string; weather?: ScenarioDef['weather'] } = {}) =>
  makeEngine({ board: 'u', terrain: MAP, roadHexsides, scenario: { ...RU_FIRST, ...(opts.weather ? { weather: opts.weather } : {}) }, modules: ASL, counters: COUNTERS, startPhase: opts.phase ?? 'MPh', pieces: [...pieces, far], ...(opts.dice ? { dice: opts.dice } : {}) }) as { engine: Engine; state: GameState };
type A = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
/** The DEFENDER passes his First Fire. */
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
function run(engine: Engine, s: GameState, ...as: A[]): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const a of as) {
    const t = act(engine, s, a);
    events.push(...t.events);
    s = pass(engine, t.state);
  }
  return { state: s, events };
}
const why = (engine: Engine, s: GameState, a: A) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);
const checks = (events: GameEvent[]) => events.filter((e) => e.type === WRECK_CHECK_EVENT).map((e) => (e.payload as { hex: string }).hex);

describe('D12.1 a wagon expends MF by the Horse Drawn column', () => {
  const costs = (to: string[], from = 'uA1', viaRoad = false) => {
    const { engine, state } = game([wagon('w', from)]);
    return to.map((h) => vehicleEntryCost(engine.env(state), state.pieces['w']!, from, h, { viaRoad }));
  };
  it('Open Ground 1, grain 1½, brush 2, orchard 1, shellholes 2 (no + COT); a building is NA', () => {
    expect(costs(['uA4', 'uA2', 'uA3', 'uA5', 'uA6', 'uC1'])).toEqual([1, 1.5, 2, 1, 2, Infinity]);
  });
  it('a road hexside costs one MF, not ½ MP', () => {
    expect(costs(['uJ2'], 'uJ1', true)).toEqual([1]);
  });
  it('higher terrain costs double the MF, not four MP more', () => {
    expect(costs(['uD1'], 'uD2')).toEqual([2]);
  });
  it('in snow the climb doubles the terrain cost, not the snow\'s extra MF (B10.4, E3.9)', () => {
    const { engine, state } = game([wagon('w', 'uD2')], { weather: { ground: 'deepSnow', wind: { from: 'W', force: 'calm' } } as never });
    const env = engine.env(state);
    const flat = vehicleEntryCost(env, state.pieces['w']!, 'uD2', 'uE2', { viaRoad: false });
    const up = vehicleEntryCost(env, state.pieces['w']!, 'uD2', 'uD1', { viaRoad: false });
    expect(flat).toBeGreaterThan(1);
    expect(up).toBe(flat + 1);
  });
  it('offboard it pays its 1 MF Open Ground rate plus the snow (D12.1, A2.51, E3.9)', () => {
    const cost = (ground: string) => {
      const { engine, state } = game([wagon('w', 'uA1')], { weather: { ground, wind: { from: 'W', force: 'calm' } } as never });
      const env = engine.env(state);
      const map = (env as unknown as { statics: { map: { offboard: (e: string) => { id: string }[]; offboardNeighbors: (o: string) => { onboard: string[] } } } }).statics.map;
      const off = map.offboard('N,E,S,W').find((o) => map.offboardNeighbors(o.id).onboard.includes('uA1'))!.id;
      return vehicleEntryCost(env, state.pieces['w']!, 'uA1', off, { viaRoad: false });
    };
    expect(cost('normal')).toBe(1);
    expect(cost('deepSnow')).toBeGreaterThan(1);
  });
  it('the wagon has an Inherent Driver, no crew (ASLRB D5.1; A26.212 EX "no crew")', () => {
    const { engine, state } = game([wagon('w')]);
    expect(vehicleHasCrew(engine.env(state), 'w')).toBe(false);
  });
});

describe('D12.1 no MF to start or stop; Motion at will (Q&A to D2.4, D2.401, D12.1 & E11.535)', () => {
  it('a stopped wagon moves 8 road hexes on its 8 MF, and stops for nothing', () => {
    const { engine, state } = game([wagon('w', 'uJ1')]);
    let s = run(engine, state, { type: 'vmove.start', vehicle: 'w' }).state;
    expect(moveState(engine.env(s))!.spent['w']).toBe(0);
    for (let n = 2; n <= 9; n++) s = run(engine, s, { type: 'move.step', to: `uJ${n}` }).state;
    expect(moveState(engine.env(s))!.spent['w']).toBe(8);
    s = run(engine, s, { type: 'vmove.stop' }).state;
    expect(moveState(engine.env(s))!.spent['w']).toBe(8);
  });
  it('it may end its MPh In Motion with MF left; next Player Turn it starts again at no cost', () => {
    const { engine, state } = game([wagon('w', 'uJ1')]);
    let s = run(engine, state, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uJ2' }).state;
    expect(engine.legalActions(s, 'ru').map((a) => a.type)).toContain('vmove.end');
    s = run(engine, s, { type: 'vmove.end' }).state;
    expect(s.pieces['w']!.tags['motion']).toBe(true);
  });
});

describe('D12.4 Gallop', () => {
  it('half again the allotment, a CX counter on the wagon and its Passengers', () => {
    const { engine, state } = game([wagon('w'), { id: 'p', def: 'ru.447', side: 'ru', aboard: 'w' }]);
    const s = run(engine, state, { type: 'wagon.gallop', vehicle: 'w' }, { type: 'vmove.start', vehicle: 'w' }).state;
    expect(moveState(engine.env(s))!.allowance['w']).toBe(12);
    expect(s.pieces['w']!.tags).toMatchObject({ cx: true, wagonGallop: '' });
    expect(s.pieces['p']!.tags['cx']).toBe(true);
  });
  it('in Deep Snow a Galloping wagon goes only across plowed road hexsides; at a walk it may leave the road (E3.7331)', () => {
    const g = (gallop: boolean) => {
      const { engine, state } = game([wagon('w', 'uA1')], { weather: { ground: 'deepSnow' }, dice: Array(40).fill(1) });
      const s = run(engine, state, ...(gallop ? [{ type: 'wagon.gallop', vehicle: 'w' }] : []), { type: 'vmove.start', vehicle: 'w' }).state;
      return why(engine, s, { type: 'move.step', to: 'uA2' });
    };
    expect(g(false)).toBeNull();
    // With no plowed road hexside out of its hex the Gallop could never be used: it is refused with the reason.
    const { engine, state } = game([wagon('w', 'uA1')], { weather: { ground: 'deepSnow' }, dice: Array(40).fill(1) });
    expect(why(engine, state, { type: 'wagon.gallop', vehicle: 'w' })).toMatch(/In Deep Snow a wagon Gallops only across plowed road hexsides \(ASLRB E3\.7331\)/);
    expect(engine.legalActions(state, 'ru').some((a) => a.type === 'wagon.gallop')).toBe(false);
  });
  it('D8.23: a sledge chances the Secret Bog DR in Deep Snow off a plowed road, as any vehicle but a motorcycle or aerosan (D12.5: "the equivalent of a wagon in all respects except" T#, cs# and allotment)', () => {
    const { engine, state } = game([{ id: 's', def: 'x.sledge', side: 'ru', hex: 'uA1', tags: { vca: 3, ca: 3 } }], { weather: { ground: 'deepSnow' }, dice: Array(40).fill(1) });
    expect(secretBogApplies(engine.env(state), 's')).toBe(true);
    const { events } = run(engine, state, { type: 'vmove.start', vehicle: 's' }, { type: 'move.step', to: 'uA2' });
    expect(events.some((e) => e.type === 'asl.secretBog.set')).toBe(true);
  });
  it('a sledge Gallops from 6 MF to 9', () => {
    const { engine, state } = game([{ id: 's', def: 'x.sledge', side: 'ru', hex: 'uA1', tags: { vca: 3, ca: 3 } }], { weather: { ground: 'snow' } });
    const s = run(engine, state, { type: 'wagon.gallop', vehicle: 's' }, { type: 'vmove.start', vehicle: 's' }).state;
    expect(moveState(engine.env(s))!.allowance['s']).toBe(9);
  });
  it('snow never reduces a sledge: 1½ MF into grain in Ground and Deep Snow, where a wagon pays +1 / +2 MF (D12.5, E3.724, E3.7331)', () => {
    const cost = (def: string, ground: 'snow' | 'deepSnow') => {
      // Low dice: no Bog in the snow (D8.21, E3.7331); the MF are the point here.
      const { engine, state } = game([{ id: 'w', def, side: 'ru', hex: 'uA1', tags: { vca: 3, ca: 3 } }], { weather: { ground }, dice: Array(40).fill(1) });
      const s = run(engine, state, { type: 'vmove.start', vehicle: 'w' }).state;
      const before = moveState(engine.env(s))!.spent['w'] ?? 0;
      const t = run(engine, s, { type: 'move.step', to: 'uA2' });
      const m = moveState(engine.env(t.state));
      if (!m) throw new Error(JSON.stringify(t.events.map((e) => e.type)));
      return m.spent['w']! - before;
    };
    // uA2 is grain: 1½ MF for either; the snow adds to the wagon only.
    expect(cost('x.sledge', 'snow')).toBe(1.5);
    expect(cost('x.sledge', 'deepSnow')).toBe(1.5);
    expect(cost('x.wagon', 'snow')).toBe(2.5);
    expect(cost('x.wagon', 'deepSnow')).toBe(3.5);
  });
  it('not twice, not when its CX came off as this MPh began, nor after it spent MF', () => {
    const cxPrev = game([wagon('w', 'uA1', { cx: true })]);
    expect(why(cxPrev.engine, cxPrev.state, { type: 'wagon.gallop', vehicle: 'w' })).toMatch(/was CX when this MPh began/);
    const { engine, state } = game([wagon('w')]);
    const twice = run(engine, state, { type: 'wagon.gallop', vehicle: 'w' }).state;
    expect(why(engine, twice, { type: 'wagon.gallop', vehicle: 'w' })).toMatch(/already Galloping/);
    const moved = run(engine, state, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uA2' }).state;
    expect(why(engine, moved, { type: 'wagon.gallop', vehicle: 'w' })).toMatch(/before it spends any MF/);
  });
  it('a Wreck Check dr entering grain (1½ MF) and brush (2 MF), none in Open Ground or orchard (1 MF)', () => {
    const { engine, state } = game([wagon('w')], { dice: Array(60).fill(2) });
    const { events } = run(engine, state, { type: 'wagon.gallop', vehicle: 'w' }, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uA2' }, { type: 'move.step', to: 'uA3' }, { type: 'move.step', to: 'uA4' }, { type: 'move.step', to: 'uA5' });
    expect(checks(events)).toEqual(['uA2', 'uA3']);
  });
  it('a Wreck Check dr on a VCA change, one per hex', () => {
    const { engine, state } = game([wagon('w')], { dice: Array(60).fill(2) });
    const { events } = run(engine, state, { type: 'wagon.gallop', vehicle: 'w' }, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uA2' }, { type: 'vmove.turn', vca: 2 });
    expect(checks(events)).toEqual(['uA2']);
  });
  it('no Wreck Check entering higher terrain along a road (D12.4 EXC)', () => {
    const { engine, state } = makeEngine({ board: 'u', terrain: { ...MAP, uJ3: { ...road, elevation: 1 } }, roadHexsides, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces: [wagon('w', 'uJ1'), far], dice: Array(60).fill(2) });
    const { events, state: s } = run(engine, state, { type: 'wagon.gallop', vehicle: 'w' }, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uJ2' }, { type: 'move.step', to: 'uJ3' });
    expect(moveState(engine.env(s))!.spent['w']).toBe(3);
    expect(checks(events)).toEqual([]);
  });
  it('a 6: the wagon is eliminated with no wreck, its Passenger broken in the hex, its LMG malfunctioned', () => {
    const { engine, state } = game([wagon('w'), { id: 'p', def: 'ru.447', side: 'ru', aboard: 'w' }, { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'p' }], { dice: Array(60).fill(6) });
    const s = run(engine, state, { type: 'wagon.gallop', vehicle: 'w' }, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uA2' }).state;
    expect(s.pieces['w']!.loc.kind).toBe('eliminated');
    expect(s.pieces['p']!.loc).toMatchObject({ kind: 'hex', hex: 'uA2' });
    expect(s.pieces['p']!.tags['broken']).toBe(true);
    expect(s.pieces['lmg']!.tags['malf']).toBe(true);
  });
  it('the next Player Turn the wagon is back to 8 MF and makes no Wreck Checks', () => {
    const { engine, state } = game([wagon('w')], { dice: Array(400).fill(2) });
    let s = run(engine, state, { type: 'wagon.gallop', vehicle: 'w' }, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uA2' }, { type: 'vmove.stop' }, { type: 'vmove.end' }).state;
    s = playTo(engine, s, 'ru', 'MPh', (st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBe(2);
    expect(s.pieces['w']!.tags['wagonGallop']).toBeUndefined();
    expect(s.pieces['w']!.tags['cx']).toBeUndefined();
    const t = run(engine, s, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uA3' });
    expect(moveState(engine.env(t.state))!.allowance['w']).toBe(8);
    expect(checks(t.events)).toEqual([]);
  });
});

describe('D12.2 combined wagons', () => {
  const two = (dice?: number[]) => game([wagon('a', 'uA1'), wagon('b', 'uA1'), { id: 'gun', def: 'ru.AR122L', side: 'ru', heldBy: 'c' }, { id: 'c', def: 'ja.228c', side: 'ru', hex: 'uA1' }], dice ? { dice } : {});
  it('one wagon (T6) may not tow the 122mm Gun (M2); two combined (T2) may', () => {
    const { engine, state } = two();
    const env0 = engine.env(state);
    expect(towBarred(env0, state.pieces['a']!, state.pieces['gun']!)).toMatch(/T6 is more than the Gun's M2/);
    const s = run(engine, state, { type: 'wagon.combine', lead: 'a', second: 'b' }).state;
    expect(s.ext[WAGON_PAIRS]).toEqual({ a: 'b' });
    expect(towBarred(engine.env(s), s.pieces['a']!, s.pieces['gun']!)).toBeNull();
  });
  it('the second counter goes with the first and does not move by itself; it carries no Passengers of its own', () => {
    const { engine, state } = two();
    let s = run(engine, state, { type: 'wagon.combine', lead: 'a', second: 'b' }).state;
    expect(why(engine, s, { type: 'vmove.start', vehicle: 'b' })).toMatch(/move as one/);
    expect(ppCapacity(engine.env(s), 'b')).toBe(0);
    s = run(engine, s, { type: 'vmove.start', vehicle: 'a' }, { type: 'move.step', to: 'uA2' }).state;
    expect(s.pieces['b']!.loc).toMatchObject({ kind: 'hex', hex: 'uA2' });
  });
  it('an attack that destroys one destroys both, and neither leaves a wreck', () => {
    const { engine, state } = two();
    const s = run(engine, state, { type: 'wagon.combine', lead: 'a', second: 'b' }, { type: 'test.effect', id: 'b', effect: 'wreck' }).state;
    expect([s.pieces['a']!.loc.kind, s.pieces['b']!.loc.kind]).toEqual(['eliminated', 'eliminated']);
    expect(s.ext[WAGON_PAIRS]).toBeUndefined();
  });
  it('they split at the start of their MPh, not with a Gun in tow', () => {
    const { engine, state } = two();
    const s = run(engine, state, { type: 'wagon.combine', lead: 'a', second: 'b' }, { type: 'wagon.split', lead: 'a' }).state;
    expect(s.ext[WAGON_PAIRS]).toBeUndefined();
  });
});

describe('D12.1 a wagon destroyed leaves no wreck; a wagon tows a horse-drawn Gun', () => {
  it('a destroyed wagon is removed, worth one CVP once (A26.212 EX: "a Wagon/Sledge one point (no crew)")', () => {
    const { engine, state } = game([wagon('w')]);
    const { state: s, events } = run(engine, state, { type: 'test.effect', id: 'w', effect: 'wreck' });
    expect(s.pieces['w']!.loc.kind).toBe('eliminated');
    expect(events.filter((e) => e.type === 'sk1.casualty').map((e) => (e.payload as { vp: number }).vp)).toEqual([1]);
  });
  it('a h-d Gun may be towed by a wagon (no motorized vehicle)', () => {
    const { engine, state } = game([wagon('w'), { id: 'gun', def: 'ru.AR76s', side: 'ru', heldBy: 'c' }, { id: 'c', def: 'ja.228c', side: 'ru', hex: 'uA1' }]);
    const s = run(engine, state, { type: 'vmove.begin', vehicle: 'w' }).state;
    expect(hookIllegal(engine.env(s), 'w', 'gun')).toBeNull();
  });
});

describe('D12.5 sledges', () => {
  it('a sledge moves only where the ground is snow', () => {
    const dry = game([{ id: 's', def: 'x.sledge', side: 'ru', hex: 'uA1', tags: { vca: 3, ca: 3 } }]);
    expect(why(dry.engine, dry.state, { type: 'vmove.start', vehicle: 's' })).toMatch(/only on snow/);
  });
});

describe('D12 wagons and the rules around them', () => {
  it('no wagon into a Wire Location (B26.42)', () => {
    const { engine, state } = game([wagon('w')]);
    let s = run(engine, state, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'wire', hex: 'uA2', hidden: false }] }).state;
    s = run(engine, s, { type: 'vmove.start', vehicle: 'w' }).state;
    expect(why(engine, s, { type: 'move.step', to: 'uA2' })).toMatch(/may not enter a Wire Location \(ASLRB B26\.42\)/);
  });
  it('no ATMM against a wagon (C13.7 EXC)', () => {
    const { engine, state } = makeEngine({ board: 'u', terrain: MAP, roadHexsides, scenario: { ...RU_FIRST, date: 'June 1944' }, modules: ASL, counters: COUNTERS, startPhase: 'CCPh', pieces: [wagon('w'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uA1' }] });
    expect(atmmUnitIllegal(engine.env(state), 'g', 'w')).toMatch(/No ATMM against a wagon/);
  });
  it('a shot at a moving wagon takes Case J (+2), never J1 or J2 (Q&A to D2.4, D2.401, D12.1 & E11.535)', () => {
    const { engine, state } = game([wagon('w', 'uA4'), { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uA6' }, { id: 'gun', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } }]);
    const s = run(engine, state, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uA5' }).state;
    const ca = [0, 1, 2, 3, 4, 5].find((c) => !shotOutlook(engine.env({ ...s, pieces: { ...s.pieces, gun: { ...s.pieces['gun']!, tags: { ...s.pieces['gun']!.tags, ca: c } } } }), { weapon: 'gun', target: 'uA5', targetType: 'VTT' }, 'first', 'ge').parts.some((p) => p.startsWith('Case A')))!;
    const t: GameState = { ...s, pieces: { ...s.pieces, gun: { ...s.pieces['gun']!, tags: { ...s.pieces['gun']!.tags, ca } } } };
    expect(shotOutlook(engine.env(t), { weapon: 'gun', target: 'uA5', targetType: 'VTT' }, 'first', 'ge').parts.find((p) => p.startsWith('Case J'))).toMatch(/^Case J: \+2 /);
  });
  it('a foxhole hex costs it 1 + COT MF (B27.43, the Horse Drawn column of Terrain Chart row 27): 2 MF in Open Ground', () => {
    const { engine, state } = game([wagon('w', 'uA3')]);
    const s = run(engine, state, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'foxhole', hex: 'uA4', hidden: false, capacity: 1 }] }).state;
    expect(vehicleEntryCost(engine.env(state), state.pieces['w']!, 'uA3', 'uA4', { viaRoad: false })).toBe(1);
    expect(vehicleEntryCost(engine.env(s), s.pieces['w']!, 'uA3', 'uA4', { viaRoad: false })).toBe(2);
  });
  it('a wagon destroyed with a Gun in tow takes the Gun with it (C10.1)', () => {
    const { engine, state } = game([wagon('w'), { id: 'gun', def: 'ru.AR76s', side: 'ru', aboard: 'w', tags: { inTow: true } }]);
    const s = run(engine, state, { type: 'test.effect', id: 'w', effect: 'wreck' }).state;
    expect(s.pieces['gun']!.loc.kind).toBe('eliminated');
  });
});

describe('D12.1 "References to MP ... apply equally to the MF of horse-drawn transport"', () => {
  it('a hex holding a wreck costs one MF more (D2.14)', () => {
    const { engine, state } = game([wagon('w'), { id: 'x', def: 'ru.T34M43', side: 'ru', hex: 'uA4', tags: { wreck: true, vca: 0, ca: 0 } }]);
    expect(vehicleEntryCost(engine.env(state), state.pieces['w']!, 'uA3', 'uA4', { viaRoad: false })).toBe(2);
  });
  it('VBM through woods at twice the Open Ground MF: 2 MF (D2.3, D12.1)', () => {
    const terrain: Record<string, HexTerrainSpec> = { ...Object.fromEntries(['uD3', 'uD4', 'uD5', 'uE3', 'uE5', 'uE6', 'uF4', 'uF5'].map((h) => [h, { terrain: 'open' }])), uE4: { terrain: 'woods' } };
    const { engine, state } = makeEngine({ board: 'u', terrain, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces: [{ id: 'w', def: 'x.wagon', side: 'ru', hex: 'uE5', tags: { vca: 5, ca: 5 } }, far] });
    const s = run(engine, state, { type: 'vmove.start', vehicle: 'w' }, { type: 'move.step', to: 'uE4', bypass: ['uD4'] }).state;
    expect(moveState(engine.env(s))!.spent['w']).toBe(2);
  });
});

describe('ASLRB D12.1, D2.23: a wagon\'s Reverse reasons say its start and stop are free', () => {
  it('a wagon in Motion is told to stop and start again with no MP named; a truck is told the stop costs 1 MP', () => {
    const { engine, state } = game([wagon('w', 'uA1', { motion: true }), { id: 't', def: 'ge.opel', side: 'ru', hex: 'uA4', tags: { vca: 3, motion: true } }]);
    const why = (id: string) => engine.validate(state, { side: 'ru', decisionId: engine.currentDecision(state)!.id, type: 'vmove.reverse', vehicle: id } as never);
    expect(why('w')).toMatch(/both free for a wagon.*D12\.1/);
    expect(why('w')).not.toMatch(/MP/);
    expect(why('t')).toMatch(/stop \(1 MP\)/);
    // Next Player Turn the wagon still moves.
    const s = playTo(engine, state, 'ru', 'MPh');
    expect(engine.legalActions(s, 'ru').some((a) => a['vehicle'] === 'w')).toBe(true);
  });
});
