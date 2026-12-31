import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { AL_EXT, AL_TH, aslConcealmentModules, aslCoreModules, aslGyroModule, piecesModule, saDefs, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { shotContext } from '../../src/sk2/ordnance';
import { T3 } from '../../src/sk3/status';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Secondary Armament's Bounding First Fire (ASLRB D3.3, D3.32, C5.3) and U.S. Vehicle Note 7's shared Multiple ROF: an
 * M3 Medium (turret 37LL MA, bow 75 SA, ROF 1) drives north from M9 toward a German tank in M4 (board y).
 */

const M3: VehicleDef = {
  id: 'am.M3MT', name: 'M3 MT', nationality: 'am', kind: 'vehicle', tracked: true, mp: 13, groundPressure: 'normal',
  af: { hull: { front: 8, side: 4, rear: 4 }, turret: { front: 8, side: 6, rear: 6 } }, turret: 'T', targetSize: 'large',
  ma: { type: 'AT', caliber: 37, barrel: 'LL', rof: 1, b: 11, ammo: { he: true, ap: true } },
  mg: { bmg: 2, cmg: 4 }, saGun: { mount: 'B', type: 'AT', caliber: 75, b: 11, ammo: { he: true, ap: true } }, sa: 'B75', ceDrm: 2, crewMorale: 7, cvp: 0, gyro: true, note: 7,
};
const PZ: VehicleDef = { ...M3, id: 'ge.testPz', name: 'PzKpfw', nationality: 'ge', targetSize: 'normal', saGun: undefined, sa: undefined, gyro: undefined, ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } } };
const AL91 = { id: 'am.al91', nationality: 'am', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true } as CounterDef;
const counters: Record<string, CounterDef> = Object.fromEntries([M3, PZ, AL91, ...vehicleMgDefs(M3), ...vehicleMgDefs(PZ), ...saDefs(M3)].map((d) => [d.id, d]));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, aslGyroModule];
const SIDES = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

function game(opts: { gyro?: boolean; dice?: number[]; phase?: string } = {}) {
  const ssr = opts.gyro ? [{ module: 'gyrostabilizers', params: { side: 'am' }, text: 'Gyrostabilizers are in use.' }] : [];
  const pieces: PieceSpec[] = [
    { id: 'm', def: 'am.M3MT', side: 'am', hex: 'yM9', tags: { vca: 0, ca: 0 } },
    { id: 'pz', def: 'ge.testPz', side: 'ge', hex: 'yM4', tags: { vca: 3, ca: 3 } },
  ];
  return makeEngine({ pieces, scenario: { ...SIDES, ssr } as never, modules: ASL, counters, startPhase: opts.phase ?? 'MPh', dice: opts.dice ?? Array(400).fill(6) });
}
const pass = (engine: Engine, s: GameState) => {
  for (let i = 0; i < 20 && engine.currentDecision(s)?.owner === 'ge'; i++) {
    const legal = engine.legalActions(s, 'ge');
    s = act(engine, s, legal.find((a) => a.type === 'gunDuel.decline') ?? legal.find((a) => a.type === 'defPass') ?? legal[0]!).state;
  }
  return s;
};
const play = (engine: Engine, s: GameState, ...actions: object[]) => {
  for (const a of actions) s = pass(engine, act(engine, s, a as Action).state);
  return s;
};
const bff = (weapon: string) => ({ type: 'vmove.bff', shot: { weapon, target: 'yM4', targetType: 'VTT' } });
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: 'am', decisionId: engine.currentDecision(s)!.id } as never);
const shotEv = (r: { events: { type: string; payload: unknown }[] }) => r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { weapon: string; drm: number; explain: { id: string }[] };
const rof = (engine: Engine, s: GameState, weapon: string, mode: 'bounding' | 'advancing' | 'prep' | 'first') => {
  const env = engine.env(s);
  return env.query('ordnance.rof', shotContext(env, { weapon, target: 'yM4', targetType: 'VTT' }, mode, 'am'), 0);
};
// Start, M8, M7, stop: 4 MP in the target's LOS.
const moved = (engine: Engine, s: GameState) => play(engine, s, { type: 'vmove.start', vehicle: 'm' }, { type: 'move.step', to: 'yM8' }, { type: 'move.step', to: 'yM7' }, { type: 'vmove.stop' });

describe('ASLRB D3.3: the Secondary Armament fires Bounding First Fire', () => {
  it('is offered and fires with Case C by its own mount: the bow 75 is NT (+5) where the turret 37 takes +4', () => {
    const { engine, state } = game();
    const s = moved(engine, state);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'vmove.bff' && (a as Action & { shot: { weapon: string } }).shot.weapon === 'm.sa')).toBe(true);
    const sa = act(engine, s, bff('m.sa'));
    expect(shotEv(sa)).toMatchObject({ weapon: 'm.sa', drm: 5 + 1 });
    const ma = act(engine, s, bff('m'));
    expect(shotEv(ma)).toMatchObject({ weapon: 'm', drm: 4 + 1 });
    // The vehicle is a Bounding First Firer.
    expect(sa.state.pieces['m']!.tags[T3.bff]).toBe(true);
  });

  it('with the Gyrostabilizer (U.S. Note 7: MA and SA both) the SA takes Case B +1 (+3)', () => {
    const { engine, state } = game({ gyro: true });
    expect(shotEv(act(engine, moved(engine, state), bff('m.sa'))).drm).toBe(3 + 1);
  });

  it('keeping its ROF it fires again only after another MP; its first shot is from the hex of the vehicle\'s first shot', () => {
    // White 6, colored 1: ROF 1 kept.
    const { engine, state } = game({ dice: [6, 1, ...Array(400).fill(6)] });
    let s = moved(engine, state);
    s = pass(engine, act(engine, s, bff('m.sa')).state);
    expect(s.pieces['m.sa']!.tags[T3.bffRof]).toBe(true);
    expect(refusal(engine, s, bff('m.sa'))).toMatch(/another MP/);
    s = play(engine, s, { type: 'vmove.delay', mp: 1 });
    expect(refusal(engine, s, bff('m.sa'))).toBeNull();
  });

  it('the Starter Kit has no SA at all (unchanged)', () => {
    const sk = makeEngine({ pieces: [{ id: 'm', def: 'am.M3MT', side: 'am', hex: 'yM9', tags: { vca: 0, ca: 0 } }], scenario: SIDES as never, modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules], counters, startPhase: 'MPh' });
    expect(sk.state.pieces['m.sa']).toBeUndefined();
  });
});

describe('U.S. Vehicle Note 7: MA or SA Multiple ROF, only the one that fires first in a phase', () => {
  it('the SA takes the MA\'s ROF 1; once the SA fires first the MA has none that phase, and the next phase either may be first', () => {
    const { engine, state } = game({ dice: [6, 1, ...Array(400).fill(6)] });
    let s = moved(engine, state);
    expect([rof(engine, s, 'm.sa', 'bounding'), rof(engine, s, 'm', 'bounding')]).toEqual([1, 1]);
    s = pass(engine, act(engine, s, bff('m.sa')).state);
    expect(engine.env(s).query('vehicle.firstFirer', { vehicle: 'm', mode: 'bounding' }, null)).toBe('m.sa');
    expect(rof(engine, s, 'm', 'bounding')).toBe(0);
    expect(rof(engine, s, 'm.sa', 'bounding')).toBe(1);
    // The MA fires (from the same hex): no ROF, and its firing ends the SA's AFPh shot (D3.32 "did not fire any other weapons").
    s = pass(engine, act(engine, s, bff('m')).state);
    expect(s.pieces['m']!.tags[T3.bffRof]).toBeUndefined();
    expect(s.pieces['m.sa']!.tags[T3.bffRof]).toBeUndefined();
  });

  it('an SA that kept its ROF as the only weapon fired may fire once more in the AFPh; the MA may not; next Player Turn both are free', () => {
    const { engine, state } = game({ dice: [6, 1, ...Array(400).fill(6)] });
    let s = moved(engine, state);
    s = pass(engine, act(engine, s, bff('m.sa')).state);
    s = play(engine, s, { type: 'vmove.end' });
    for (let i = 0; i < 40 && s.phase !== 'AFPh'; i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'gunDuel.decline') ?? legal.find((a) => a.type === 'move.end' || a.type === 'vmove.end') ?? legal.find((a) => a.type === 'endPhase')!).state;
    }
    expect(s.phase).toBe('AFPh');
    const fire = (weapon: string) => engine.env(s).query('ordnance.maIllegal', { shot: { weapon, target: 'yM4', targetType: 'VTT' }, mode: 'advancing', side: 'am' }, null);
    expect(fire('m.sa')).toBeNull();
    expect(fire('m')).toMatch(/Bounding First Fire/);
    // Into the German Player Turn: the record and the marks are gone; either Gun may be the first to fire.
    for (let i = 0; i < 80 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'PFPh']);
    expect(s.ext['asl.firstFirer']).toBeUndefined();
    expect(s.pieces['m.sa']!.tags[T3.bffRof]).toBeUndefined();
    expect(s.pieces['m']!.tags[T3.bff]).toBeUndefined();
    expect([rof(engine, s, 'm.sa', 'first'), rof(engine, s, 'm', 'first')]).toEqual([1, 1]);
  });

  it('Defensive First Fire and Final Fire are one phase: a record from the MPh holds in the DFPh', () => {
    const { engine, state } = game();
    const env = engine.env(state);
    const s: GameState = { ...state, ext: { ...state.ext, 'asl.firstFirer': { m: { key: `${state.turn}|${state.attacker}|DF`, weapon: 'm' } } } };
    expect(engine.env(s).query('vehicle.firstFirer', { vehicle: 'm', mode: 'final' }, null)).toBe('m');
    expect(engine.env(s).query('vehicle.firstFirer', { vehicle: 'm', mode: 'first' }, null)).toBe('m');
    expect(engine.env(s).query('vehicle.firstFirer', { vehicle: 'm', mode: 'prep' }, null)).toBeNull();
    void env;
  });
});

describe('U.S. Vehicle Note 7: the Armor Leader directs only the Gun that fires first in a phase', () => {
  /** A testing action: the SA's shot found to have no LOS to its target (`sk2.ordnance.noLos`). */
  const withAl = (s: GameState): GameState => ({ ...s, ext: { ...s.ext, [AL_EXT]: { records: [{ id: '0:1', side: 'am', def: 'am.al91', force: 0, vehicle: 'm' }] } } });
  const prep = (weapon: string, armorLeader?: boolean) => ({ type: 'fire.ordnance', shot: { weapon, target: 'yM4', targetType: 'VTT', ammo: 'AP', ...(armorLeader ? { armorLeader: true } : {}) } });
  const ids = (r: { events: { type: string; payload: unknown }[] }) => shotEv(r).explain.map((n) => n.id);

  it('the SA fires first with him: the MA may not name him that phase, and its To Hit takes no Armor Leader DRM', () => {
    const { engine, state } = game({ phase: 'PFPh' });
    const s0 = withAl(state);
    expect(refusal(engine, s0, prep('m', true))).toBeNull();
    const r = act(engine, s0, prep('m.sa', true));
    expect(ids(r)).toContain(AL_TH);
    const s = r.state;
    expect(engine.env(s).query('vehicle.firstFirer', { vehicle: 'm', mode: 'prep' }, null)).toBe('m.sa');
    expect(refusal(engine, s, prep('m', true))).toMatch(/The SA fired first this phase: only it may use the Armor Leader \(U.S. Vehicle Note 7\)/);
    expect(refusal(engine, s, prep('m'))).toBeNull();
    expect(ids(act(engine, s, prep('m')))).not.toContain(AL_TH);
  });

  it('the SA fires first without him: the MA still may not use him that phase', () => {
    const { engine, state } = game({ phase: 'PFPh' });
    const s = act(engine, withAl(state), prep('m.sa')).state;
    expect(refusal(engine, s, prep('m', true))).toMatch(/U.S. Vehicle Note 7/);
  });

  it('a SA shot found to have no LOS still fired first', () => {
    const { engine, state } = makeEngine({
      pieces: [{ id: 'm', def: 'am.M3MT', side: 'am', hex: 'yM9', tags: { vca: 0, ca: 0 } }, { id: 'pz', def: 'ge.testPz', side: 'ge', hex: 'yM4', tags: { vca: 3, ca: 3 } }],
      scenario: SIDES as never,
      modules: ASL,
      extra: [{ id: 'test.noLos', install: (r) => r.action<Action>({ type: 'test.noLos', decisionKinds: ['phase'], resolve: (ctx) => ctx.emit('sk2.ordnance.noLos', { weapon: 'm.sa', firer: 'm', from: 'yM9', target: 'yM4', blockedBy: 'woods' }) }) }],
      counters,
      startPhase: 'PFPh',
    });
    const s = act(engine, withAl(state), { type: 'test.noLos' }).state;
    expect(engine.env(s).query('vehicle.firstFirer', { vehicle: 'm', mode: 'prep' }, null)).toBe('m.sa');
    expect(refusal(engine, s, prep('m', true))).toMatch(/U.S. Vehicle Note 7/);
  });
});
