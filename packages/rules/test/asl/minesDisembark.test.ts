import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, fortCounters, piecesModule, turnModule, type FortPlacement, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * B28.43: "PRC which disembark or Bail Out into an A-P Minefield hex must undergo minefield attack as if they were entering
 * that hex for the first time": Passengers unloading, Riders Bailing Out (after the Bail Out NMC, Q&A to B13.4211 &
 * B28.61), a crew Abandoning its vehicle (PRC: Passengers/Riders/Inherent crew). Not PRC Surviving their vehicle's
 * destruction (Q&A to B28.41 & D5.6). Board u: M6 woods, everything near it Open Ground. The fixture IFT's 8 column: DR 7
 * 1MC, 8 NMC, 10+ no effect.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GROUND: Record<string, HexTerrainSpec> = { uM6: { terrain: 'woods' }, uM5: { terrain: 'open' }, uM4: { terrain: 'open' } };
const testModule: RuleModule = {
  id: 'test.minesDisembark',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
  },
};
const counters = {
  'ge.pzivf2': { ...COUNTERS['ge.pzivf2']!, riders: 'class' },
  'ge.128c': { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true },
};
const game = (pieces: PieceSpec[]) =>
  makeEngine({
    board: 'u',
    terrain: GROUND,
    scenario: { firstSide: 'ge', date: 'June 1944', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] } as never,
    modules: ASL,
    extra: [testModule],
    pieces,
    counters: counters as never,
    startPhase: 'MPh',
  });
const mines = (hex: string, ap: 6 | 8 | 12): FortPlacement => ({ kind: 'mines', hex, hidden: true, mines: { ap } });
const pass = (engine: Engine, s: GameState) => {
  let x = s;
  for (let i = 0; i < 8 && engine.currentDecision(x)?.owner === 'ru'; i++) x = act(engine, x, { type: 'defPass' }).state;
  return x;
};
type Ev = { type: string; payload: unknown };
const attacks = (events: Ev[]) => events.filter((e) => e.type === 'asl.mines.attack').map((e) => e.payload as { hex: string; way: string; units: string[]; result: { kind: string } });
const far: PieceSpec[] = [{ id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uA1' }];

describe('B28.43: PRC leaving their vehicle into an A-P minefield hex are attacked', () => {
  it('a Passenger unloading from a halftrack stopped in the minefield takes its attack (1MC); it moves on next Player Turn', () => {
    const { engine, state } = game([{ id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uM5', tags: { vca: 0 } }, { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' }, ...far]);
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [mines('uM5', 8)] }).state;
    s = pass(engine, act(engine, s, { type: 'vmove.begin', vehicle: 'ht' }).state);
    // Mine DR 4+3 = 7: a 1MC; the squad's MC DR 2+2 passes.
    engine.forceDice(4, 3, 2, 2);
    const r = act(engine, s, { type: 'pass.unload', vehicle: 'ht', units: ['p'] });
    expect(attacks(r.events)).toEqual([expect.objectContaining({ hex: 'uM5', way: 'enter', units: ['p'], result: { kind: 'MC', n: 1 } })]);
    expect(r.state.pieces['p']!.loc).toEqual({ kind: 'hex', hex: 'uM5' });
    s = pass(engine, r.state);
    s = playTo(engine, s, 'ge', 'MPh');
    expect([s.attacker, s.turn]).toEqual(['ge', 2]);
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { side: d.owner, decisionId: d.id, type: 'move.start', units: ['p'] } as never)).toBeNull();
  });

  it('Riders Bailing Out as their tank leaves the minefield hex for the woods: the NMC first, then the minefield attack', () => {
    const { engine, state } = game([{ id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uM5', tags: { vca: 3, ca: 3 } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uM5' }, ...far]);
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [mines('uM5', 8)] }).state;
    s = { ...s, pieces: { ...s.pieces, g: { ...s.pieces['g']!, loc: { kind: 'aboard', by: 'tk', as: 'rider' } } } };
    s = pass(engine, act(engine, s, { type: 'vmove.start', vehicle: 'tk' }).state);
    // Bail Out NMC 2+2 passes; minefield DR 6+6: no effect.
    engine.forceDice(2, 2, 6, 6);
    const r = act(engine, s, { type: 'move.step', to: 'uM6' });
    const order = r.events.map((e) => e.type).filter((t) => t === 'sk1.check' || t === 'asl.mines.attack' || t === 'asl.riders.bailOut');
    expect(order.slice(0, 3)).toEqual(['asl.riders.bailOut', 'sk1.check', 'asl.mines.attack']);
    expect(attacks(r.events)[0]).toMatchObject({ hex: 'uM5', units: ['g'] });
  });

  it('a crew Abandoning its tank in the minefield hex takes its attack', () => {
    const { engine, state } = game([{ id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uM5', tags: { vca: 0, ca: 0 } }, ...far]);
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [mines('uM5', 8)] }).state;
    engine.forceDice(6, 6);
    const r = act(engine, s, { type: 'vehicle.abandon', vehicle: 'tk' });
    const crew = Object.values(r.state.pieces).find((p) => p.defId === 'ge.128c')!;
    expect(attacks(r.events)).toEqual([expect.objectContaining({ hex: 'uM5', units: [crew.id] })]);
    s = r.state;
  });

  it('a Passenger Surviving its halftrack\'s destruction there is not attacked (Q&A to B28.41 & D5.6)', () => {
    const { engine, state } = game([{ id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uM4', tags: { vca: 3 } }, { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' }, ...far]);
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'mines', hex: 'uM5', hidden: true, mines: { at: 6 } }] }).state;
    s = pass(engine, act(engine, s, { type: 'vmove.start', vehicle: 'ht' }).state);
    // A-T dr 1: an attack; an unarmored vehicle is eliminated (B28.52); the Passenger's Survival DR 1+1 survives.
    engine.forceDice(1, 1, 1, 1, 1, 1);
    const r = act(engine, s, { type: 'move.step', to: 'uM5' });
    expect(r.state.pieces['ht']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['p']!.loc).toMatchObject({ kind: 'hex', hex: 'uM5' });
    expect(attacks(r.events)).toEqual([]);
  });
});
