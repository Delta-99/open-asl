import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, RuleModule } from '@asl/engine';
import {
  CZ_DEF,
  CZ_DEF_ID,
  NO_MOVE,
  NO_MOVE_OFF,
  ROUT_FAILURE,
  aslConcealmentModules,
  aslCoreModules,
  aslNightModule,
  nightHipQuota,
  noMoveRefusal,
  piecesModule,
  playSan,
  reducedSan,
  turnModule,
  type FireAttackCtx,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView, testBegin, testFire } from './helpers';

/*
 * Night play (ASLRB E1.2-E1.77): the Scenario Defender's setup, Freedom of Movement, movement, routing and combat at night.
 * Board y, open ground unless a test lays woods; Base NVR 4; Germans the Scenario Attacker, Russians the Scenario Defender.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const PIECES: PieceSpec[] = [
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yB5' },
  { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yB6' },
  { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yD5', tags: { [NO_MOVE]: true } },
  { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yP5', tags: { [NO_MOVE]: true } },
];
function bed(opts: { phase?: string; pieces?: PieceSpec[]; night?: boolean; dice?: number[]; terrain?: Record<string, { terrain: string }>; forces?: unknown[]; firstSide?: string } = {}) {
  const scenario: Partial<ScenarioDef> = {
    date: '20 January 1943',
    month: 1,
    firstSide: opts.firstSide ?? 'ge',
    sides: [
      { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
      { side: 'ru', name: 'Russian', nationality: 'ru', elr: 4, san: 6 },
    ] as never,
    ...(opts.forces ? { forces: opts.forces as never } : {}),
    ssr: opts.night === false ? [] : [{ module: 'night', params: { baseNvr: 4, attacker: 'ge' }, text: '' }],
  };
  return makeEngine({ pieces: opts.pieces ?? PIECES, scenario, modules: ASL, extra: [aslNightModule, testFire, testBegin, routFailureProbe], startPhase: opts.phase ?? 'PFPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: opts.terrain ?? {}, seed: 'nightPlay', ...(opts.dice ? { dice: opts.dice } : {}) });
}
const fire = (engine: Engine, s: GameState, units: string[], target: string) => act(engine, s, { type: 'test.fire', decl: { units, sw: [], target }, mode: 'prep' } as never);
const attackDrm = (r: { events: { type: string; payload: unknown }[] }) => (r.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { drm: number }).drm;
function until(engine: Engine, state: GameState, phase: string, attacker: string): GameState {
  let s = state;
  for (let guard = 0; guard < 600; guard++) {
    if (s.phase === phase && s.attacker === attacker) return s;
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = ['rout.volBreakDone', 'defPass', 'move.end', 'endPhase'].map((t) => legal.find((a) => a.type === t)).find(Boolean) ?? legal.find((a) => !a.type.startsWith('asl.') && a.type !== 'fire')!;
    s = engine.submit(s, pick).state;
  }
  throw new Error(`never reached ${phase}`);
}

describe('ASLRB E1.7 Night LV Hindrance', () => {
  it('+1 to an IFT attack at night, none by day, none in the firer\'s own hex', () => {
    const night = bed({ dice: [6, 6] });
    const day = bed({ night: false, dice: [6, 6] });
    expect(attackDrm(fire(night.engine, night.state, ['g1'], 'yD5')) - attackDrm(fire(day.engine, day.state, ['g1'], 'yD5'))).toBe(1);
    const same: PieceSpec[] = [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'yD5' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yD5' }];
    const n2 = bed({ pieces: same, dice: [6, 6] });
    const d2 = bed({ pieces: same, night: false, dice: [6, 6] });
    expect(attackDrm(fire(n2.engine, n2.state, ['g1'], 'yD5'))).toBe(attackDrm(fire(d2.engine, d2.state, ['g1'], 'yD5')));
  });
  it('not against Residual FP (E1.7 EXC)', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    const base = { side: 'ge', target: 'yD5', targets: ['r1'], parts: [{ firer: 'g1', hex: 'yB5', fp: 4 }], mode: 'prep' } as unknown as FireAttackCtx;
    expect(env.query('fire.drm', { attack: base }, 0) - env.query('fire.drm', { attack: { ...base, residual: true } as FireAttackCtx }, 0)).toBe(1);
  });
});

describe('ASLRB E1.75 no multi-Location Fire Group', () => {
  it('two Locations may not form a Fire Group at night; by day they may', () => {
    const night = bed();
    const decl = { units: ['g1', 'g2'], sw: [], target: 'yD5' };
    expect(night.engine.env(night.state).query('fire.illegal', { decl, mode: 'prep', side: 'ge' } as never, null)).toMatch(/E1\.75/);
    const day = bed({ night: false });
    expect(day.engine.env(day.state).query('fire.illegal', { decl, mode: 'prep', side: 'ge' } as never, null)).toBeNull();
  });
});

describe('ASLRB E1.76 SAN at night', () => {
  it('two more than printed, at most 7, and never reduced below the printed SAN', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    expect(playSan(env, 'ge')).toBe(5);
    expect(playSan(env, 'ru')).toBe(7);
    expect(reducedSan(env, 'ge')).toBe(4);
    const low = { ...state, ext: { ...state.ext, 'asl.sniper': { sides: { ge: { san: 3 }, ru: { san: 6 } } } } };
    expect(reducedSan(engine.env(low as GameState), 'ge')).toBeNull();
  });
});

describe('ASLRB E1.77 Ambush at night', () => {
  it('the ATTACKER needs a dr two less than the DEFENDER\'s; the DEFENDER three; by day both three', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    expect(env.query('cc.ambushMargin', { hex: 'yD5', side: 'ge' }, 3)).toBe(2);
    expect(env.query('cc.ambushMargin', { hex: 'yD5', side: 'ru' }, 3)).toBe(3);
    const day = bed({ night: false });
    expect(day.engine.env(day.state).query('cc.ambushMargin', { hex: 'yD5', side: 'ge' }, 3)).toBe(3);
  });
});

describe('ASLRB E1.51 movement at night', () => {
  it('+1 MF into Concealment Terrain, not along a road', () => {
    const terrain = { yC5: { terrain: 'woods' } };
    const night = bed({ terrain });
    const day = bed({ night: false, terrain });
    const q = (b: ReturnType<typeof bed>, viaRoad: boolean) => b.engine.env(b.state).query('move.cost', { unit: 'g1', from: 'yB5', to: 'yC5', viaRoad }, 0);
    expect(q(night, false) - q(day, false)).toBe(1);
    expect(q(night, true)).toBe(q(day, true));
  });
});

describe('ASLRB E1.56 Recovery', () => {
  it('+1 to a Recovery dr at night', () => {
    const night = bed();
    const day = bed({ night: false });
    expect(night.engine.env(night.state).query('recover.drm', { unit: 'g1', sw: 'x' } as never, 0) - day.engine.env(day.state).query('recover.drm', { unit: 'g1', sw: 'x' } as never, 0)).toBe(1);
  });
});

describe('ASLRB E1.54 routing at night', () => {
  it('never forced to rout, one hex any way, may end beside a Known enemy; DM stays until rallied; no Failure to Rout elimination', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    expect(env.query('rout.notForced', { unit: 'r1' } as never, false)).toBe(true);
    expect(env.query('rout.oneHexAnyWay', { unit: 'r1' } as never, false)).toBe(true);
    expect(env.query('rout.mayEndBeside', { node: 'yC5' }, false)).toBe(true);
    expect(env.query('rally.dmPersists', { unit: 'r1' } as never, null)).toMatch(/E1\.54/);
    const r = act(engine, state, { type: 'test.routFailure', unit: 'r1' } as never);
    expect(r.state.pieces['r1']!.loc.kind).toBe('hex');
    expect(r.events.some((e) => e.type === 'asl.night.noRoutFailure')).toBe(true);
  });
});

describe('ASLRB E1.2 the Scenario Defender\'s setup', () => {
  it('HIP for 25% (FRU) of his onboard squad-equivalents, anywhere', () => {
    const forces = [{ id: 'ru', side: 'ru', units: [{ def: 'ru.447', count: 5 }], setup: { kind: 'area', description: 'x', hexes: ['yD5'] } }];
    const { engine, state } = bed({ forces });
    const env = engine.env(state);
    expect(nightHipQuota(env)).toBe(2);
    const hp = env.query('hiddenUnits.params', {} as never, null);
    expect(hp).toMatchObject({ side: 'ru', quota: 2 });
    expect(hp?.inConcealmentTerrain).toBeFalsy();
    expect(env.query('concealment.setupAnywhere', { side: 'ru' }, false)).toBe(true);
    expect(env.query('concealment.setupAnywhere', { side: 'ge' }, false)).toBe(false);
    expect(env.query('concealment.obExtra', { side: 'ru' }, 0)).toBe(5);
  });
});

describe('ASLRB E1.21 Freedom of Movement', () => {
  it('a unit on No Move may not move until attacked; freed, it moves in its next MPh', () => {
    // A hidden German three hexes from r3: r3 sees no Known enemy until the German's attack frees it (Final DR 12, no effect).
    const pieces: PieceSpec[] = [...PIECES, { id: 'g3', def: 'ge.467', side: 'ge', hex: 'yK5', tags: { hip: true } }, { id: 'r3', def: 'ru.447', side: 'ru', hex: 'yN5', tags: { [NO_MOVE]: true } }];
    const { engine, state } = bed({ pieces, dice: Array(40).fill(6) });
    expect(noMoveRefusal(engine.env(state), ['r3'])).toMatch(/E1\.21/);
    const fired = fire(engine, state, ['g3'], 'yN5');
    expect(fired.state.pieces['r3']!.tags[NO_MOVE]).toBeUndefined();
    expect(fired.events.some((e) => e.type === NO_MOVE_OFF && (e.payload as { units: string[] }).units.includes('r3'))).toBe(true);
    // r2 at yP5, two hexes beyond r3 and five from g3, was not in the attacked Location and sees no one within its NVR.
    expect(fired.state.pieces['r2']!.tags[NO_MOVE]).toBe(true);
    const next = until(engine, fired.state, 'MPh', 'ru');
    expect(noMoveRefusal(engine.env(next), ['r3'])).toBeNull();
    expect(engine.legalActions(next, 'ru').some((a) => a.type === 'move.start' && (a as unknown as { units: string[] }).units.includes('r3'))).toBe(true);
  });
  it('seeing a Known enemy unit within the NVR frees a unit; one beyond the NVR does not', () => {
    const { engine, state } = bed();
    const s = until(engine, state, 'MPh', 'ge');
    expect(s.pieces['r1']!.tags[NO_MOVE]).toBeUndefined();
    expect(s.pieces['r2']!.tags[NO_MOVE]).toBe(true);
  });
  it('twin: a hidden unit placed on No Move tells the other side nothing (its view and events as with no unit there)', () => {
    const hip: PieceSpec[] = [...PIECES.slice(0, 3).map((p) => ({ ...p, tags: {} })), { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yP5', tags: { hip: true } }];
    const none: PieceSpec[] = PIECES.slice(0, 3).map((p) => ({ ...p, tags: {} }));
    const run = (pieces: PieceSpec[]) => {
      const { engine, state } = bed({ pieces, phase: 'setup' });
      const r = act(engine, state, { type: 'test.begin' } as never);
      return { engine, state, r };
    };
    const a = run(hip);
    const b = run(none);
    expect(a.r.state.pieces['r2']!.tags[NO_MOVE]).toBe(true);
    expect(seatView(a.engine, a.r.state, 'ge')).toBe(seatView(b.engine, b.r.state, 'ge'));
    expect(seatStream(a.engine, a.state, a.r.events, 'ge')).toBe(seatStream(b.engine, b.state, b.r.events, 'ge'));
  });
});

const routFailureProbe: RuleModule = {
  id: 'test.routFailure',
  install(r) {
    r.action<Action & { unit: string }>({
      type: 'test.routFailure',
      decisionKinds: ['phase'],
      resolve: (ctx: Ctx, a) => ctx.proc<(c: Ctx, u: string, why: string) => void>(ROUT_FAILURE)(ctx, a.unit, 'test'),
    });
  },
};
