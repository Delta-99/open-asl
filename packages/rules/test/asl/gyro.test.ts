import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { GYRO_EXT, aslConcealmentModules, aslCoreModules, aslGyroModule, gunDuelDrm, piecesModule, redactState, shotOutlook, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { shotContext } from '../../src/sk2/ordnance';
import { T2 } from '../../src/sk2/status';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Gyrostabilizers (ASLRB D11.1-D11.13, C5.3, C5.35, C6.55): an M4A3-like tank with the "G" on its counter, Stabilized only
 * by the `gyrostabilizers` SSR. It drives north from M9 toward a German tank in M4 (board y).
 */

const M4: VehicleDef = {
  id: 'am.testM4G', name: 'M4A3', nationality: 'am', kind: 'vehicle', tracked: true, mp: 15, groundPressure: 'normal',
  af: { hull: { front: 8, side: 4, rear: 4 }, turret: { front: 11, side: 6, rear: 6 } }, turret: 'T', targetSize: 'normal',
  ma: { type: 'AT', caliber: 75, rof: 2, ammo: { he: true, ap: true } }, mg: { bmg: 2, cmg: 4 }, ceDrm: 2, crewMorale: 8, cvp: 0, gyro: true,
};
const PZ: VehicleDef = { ...M4, id: 'ge.testPzG', name: 'PzKpfw', nationality: 'ge', gyro: undefined, ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } } };
const counters: Record<string, CounterDef> = Object.fromEntries([M4, PZ, ...vehicleMgDefs(M4), ...vehicleMgDefs(PZ)].map((d) => [d.id, d]));
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules, aslGyroModule];
const SIDES = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

type Gyro = { secret?: boolean; rofMinusOne?: boolean; defs?: string[] } | null;
const m4 = (hex = 'yM9', tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'm4', def: 'am.testM4G', side: 'am', hex, tags: { vca: 0, ca: 0, ...tags } });
const pz = (hex = 'yM4'): PieceSpec => ({ id: 'pz', def: 'ge.testPzG', side: 'ge', hex, tags: { vca: 3, ca: 3 } });
function game(gyro: Gyro, opts: { pieces?: PieceSpec[]; dice?: number[]; phase?: string; modules?: RuleModule[] } = {}) {
  const ssr = gyro ? [{ module: 'gyrostabilizers', params: { side: 'am', ...gyro }, text: 'Gyrostabilizers are in use.' }] : [];
  return makeEngine({ pieces: opts.pieces ?? [m4(), pz()], scenario: { ...SIDES, ssr } as never, modules: opts.modules ?? ASL, counters, startPhase: opts.phase ?? 'MPh', dice: opts.dice ?? Array(400).fill(6) });
}
/** The German player passes every Defensive First Fire chance and declines every Gun Duel. */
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
const shotEv = (r: { events: { type: string; payload: unknown }[] }) => r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { drm: number; explain: { id: string; label: string }[] };
const BFF = { type: 'vmove.bff', shot: { weapon: 'm4', target: 'yM4', targetType: 'VTT' } };
const preview = (engine: Engine, s: GameState) => shotOutlook(engine.env(s), BFF.shot as never, 'bounding', 'am');

describe('ASLRB D11.1: Gyrostabilizers are in use only by SSR', () => {
  it('a "G" tank without the SSR fires Bounding First Fire with the normal Case C; with it, Case B +1 (+3)', () => {
    for (const [gyro, caseC] of [[null, 4], [{}, 3]] as const) {
      const { engine, state } = game(gyro);
      // Start (1 MP), M8 (1), M7 (1), M6 (1): 4 MP in the target's LOS, then stop (5).
      const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' }, { type: 'move.step', to: 'yM7' }, { type: 'vmove.stop' });
      const r = act(engine, s, BFF);
      const ex = shotEv(r).explain;
      // BU +1 throughout; Case C +4, less 1 for a Stabilized Gun.
      expect(shotEv(r).drm).toBe(caseC + 1);
      expect(ex.some((e) => e.id === 'asl.gyro.caseC')).toBe(caseC === 3);
    }
  });

  it('only a counter with the "G" is ever Stabilized, and only the counters the SSR names', () => {
    const { engine, state } = game({ defs: ['am.other'] });
    expect(state.ext[GYRO_EXT]).toBeUndefined();
    expect(engine.env(state).query('vehicle.stabilized', { vehicle: 'm4' }, false)).toBe(false);
    const g2 = game({});
    expect(g2.state.ext[GYRO_EXT]).toEqual({ m4: { side: 'am' } });
  });

  it('the Starter Kit has no such rule: the same tank fires as it always did', () => {
    const { engine, state } = game(null, { modules: SK });
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' }, { type: 'move.step', to: 'yM7' }, { type: 'vmove.stop' });
    expect(shotEv(act(engine, s, BFF)).drm).toBe(5);
  });
});

describe('ASLRB D11.11, C5.35: a Stabilized Gun firing while not stopped', () => {
  it('adds +1 to Case C/C1/C2 instead of doubling the lower dr', () => {
    const { engine, state } = game({});
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' });
    // 2 MP in LOS: Case C2 (+3 for the Stabilized Gun, +2) +1 Motion, BU +1; no lower die again.
    const r = act(engine, s, BFF);
    expect(shotEv(r).drm).toBe(3 + 2 + 1 + 1);
    expect(shotEv(r).explain.some((e) => e.id === 'sk3.th.lowerDie')).toBe(false);
    expect(shotEv(r).explain.some((e) => e.id === 'asl.gyro.motion')).toBe(true);
    // Without the SSR: Case C2 +6, BU +1, and the lower die (6) again.
    const plain = game(null);
    const p = play(plain.engine, plain.state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' });
    expect(shotEv(act(plain.engine, p, BFF)).drm).toBe(6 + 1 + 6);
  });

  it('its Gun Duel DRM counts neither the Gyrostabilizer\'s Case C nor its +1 (Q&A to C2.2401): as an unstabilized Gun', () => {
    for (const gyro of [null, {}] as Gyro[]) {
      const { engine, state } = game(gyro);
      const moving = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' });
      const stopped = play(engine, moving, { type: 'move.step', to: 'yM7' }, { type: 'vmove.stop' });
      const duel = (s: GameState) => gunDuelDrm(engine.env(s), shotContext(engine.env(s), BFF.shot as never, 'bounding', 'am'));
      // Non-stopped: Case C2 (+6) and BU; stopped after 4 MP: plain Case C (+4) and BU.
      expect(duel(moving)).toBe(7);
      expect(duel(stopped)).toBe(5);
    }
  });
});

describe('ASLRB D11.12, C6.55: Acquisition on the move', () => {
  const acqGame = (gyro: Gyro) => game(gyro, { dice: [6, 1, 6, 6, 6, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6] });
  it('a Stabilized Gun\'s Bounding First Fire acquires its target, and keeps it moving on in its LOS; the next shot takes −1', () => {
    const { engine, state } = acqGame({});
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' }, { type: 'vmove.stop' });
    const r = act(engine, s, BFF);
    expect(r.events.some((e) => e.type === 'sk2.acquired')).toBe(true);
    s = play(engine, pass(engine, r.state), { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM7' });
    expect(s.pieces['m4']!.tags[T2.acqHex]).toBe('yM4');
    expect(preview(engine, s).parts.some((p) => /Acquired/.test(p))).toBe(true);
  });

  it('an unstabilized Gun acquires nothing by Bounding First Fire (D3 chart note 1)', () => {
    const { engine, state } = acqGame(null);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' }, { type: 'vmove.stop' });
    const r = act(engine, s, BFF);
    expect(r.events.some((e) => e.type === 'sk2.acquired')).toBe(false);
  });

  it('moving out of the target\'s LOS loses it', () => {
    // A building in L6 between N6 and M4 is not on board y here: the LOS is cut by giving the step's hex no LOS.
    const { engine, state } = game({}, { pieces: [m4('yM9', { acq: 'ITT', acqHex: 'yM4', acqUnits: 'pz', acqLevel: 1 }), pz()] });
    const env = engine.env(state);
    expect(env.query('ordnance.keepsAcqOnMove', { gun: 'm4', to: 'yM8' }, false)).toBe(true);
    // The acquired hex as seen from off the map: no LOS, so it is not kept.
    expect(env.query('ordnance.keepsAcqOnMove', { gun: 'm4', to: null }, false)).toBe(false);
    const plain = game(null, { pieces: [m4('yM9', { acq: 'ITT', acqHex: 'yM4', acqUnits: 'pz', acqLevel: 1 }), pz()] });
    expect(plain.engine.env(plain.state).query('ordnance.keepsAcqOnMove', { gun: 'm4', to: 'yM8' }, false)).toBe(false);
  });

  it('a ⅝" Area acquisition gives no DRM to Bounding First Fire until it is a ½" one', () => {
    const { engine, state } = game({}, { pieces: [m4('yM9', { acq: 'ATT', acqHex: 'yM4', acqUnits: '', acqLevel: 1 }), pz()] });
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'vmove.stop' });
    expect(preview(engine, s).parts.some((p) => /Acquired/.test(p))).toBe(false);
  });

  it('kept across the move into the DEFENDER\'s turn: the acquisition still applies in the next Player Turn\'s fire', () => {
    const { engine, state } = acqGame({});
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' }, { type: 'vmove.stop' });
    s = pass(engine, act(engine, s, BFF).state);
    s = play(engine, s, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM7' }, { type: 'vmove.stop' }, { type: 'vmove.end' });
    for (let i = 0; i < 200 && !(s.attacker === 'ge' && s.phase === 'DFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'gunDuel.decline') ?? legal.find((a) => a.type === 'move.end' || a.type === 'vmove.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'DFPh']);
    expect(s.pieces['m4']!.tags[T2.acqHex]).toBe('yM4');
    const df = shotOutlook(engine.env(s), { weapon: 'm4', target: 'yM4', targetType: 'VTT' }, 'final', 'am');
    expect(df.parts.some((p) => /Acquired/.test(p))).toBe(true);
  });
});

describe('ASLRB D11.13: the CMG of a Stabilized Gun', () => {
  it('is not halved for Bounding First Fire at a target that Gun has acquired; at another target it is', async () => {
    const { buildAttack } = await import('../../src/sk1/fire');
    const pieces = [m4('yM9', { acq: 'ITT', acqHex: 'yM4', acqUnits: 'pz', acqLevel: 1 }), pz(), { id: 'pz2', def: 'ge.testPzG', side: 'ge', hex: 'yN5', tags: { vca: 3, ca: 3 } }];
    for (const [gyro, full] of [[{}, true], [null, false]] as const) {
      const { engine, state } = game(gyro, { pieces });
      const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'vmove.stop' });
      const env = engine.env(s);
      const fp = (target: string) => env.explain('fire.partFp', { attack: buildAttack(env, { units: [], sw: ['m4.cmg'], target } as never, 'bounding', 'am'), part: { piece: 'm4.cmg', firer: 'm4', kind: 'sw', hex: 'yM9', range: 99, dist: 5 } } as never, 4).value;
      expect(fp('yM4')).toBe(full ? 4 : 2);
      expect(fp('yN5')).toBe(2);
    }
  });
});

describe('Footnote 12: Multiple ROF one less (optional, by SSR)', () => {
  it('only with the SSR\'s rofMinusOne', () => {
    for (const [gyro, rof] of [[{}, 2], [{ rofMinusOne: true }, 1], [null, 2]] as const) {
      const { engine, state } = game(gyro, { phase: 'PFPh' });
      const env = engine.env(state);
      expect(env.query('ordnance.rof', shotContext(env, { weapon: 'm4', target: 'yM4', targetType: 'VTT' }, 'prep', 'am'), 0)).toBe(rof);
    }
  });
});

describe('Q&A to D11.1: a secret Gyrostabilizer', () => {
  it('is hidden from the enemy (state and events) until its first use, then shown to both', () => {
    const { engine, state } = game({ secret: true });
    expect(redactState(engine, state, 'ge').ext[GYRO_EXT]).toBeUndefined();
    expect(redactState(engine, state, 'am').ext[GYRO_EXT]).toEqual({ m4: { side: 'am', secret: true } });
    // A stopped shot with no Case C (PFPh-like) would not use it; Bounding First Fire does.
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM8' }, { type: 'vmove.stop' });
    expect(redactState(engine, s, 'ge').ext[GYRO_EXT]).toBeUndefined();
    const r = act(engine, s, BFF);
    expect(r.events.some((e) => e.type === 'asl.gyro.revealed')).toBe(true);
    expect(redactState(engine, r.state, 'ge').ext[GYRO_EXT]).toEqual({ m4: { side: 'am', secret: true, revealed: true } });
  });

  it('a non-secret one is known to both from the start', () => {
    const { engine, state } = game({});
    expect(redactState(engine, state, 'ge').ext[GYRO_EXT]).toEqual({ m4: { side: 'am' } });
  });
});
