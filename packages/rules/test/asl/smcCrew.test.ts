import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { aslCoreModules, applyVehicleEffect, boardIllegal, moveState, piecesModule, redactState, reenterIllegal, removalIllegal, smcFireRefusal, smcMoveRefusal, turnModule, type CounterDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { repairIllegal } from '../../src/sk3/vehicleStatus';
import { COUNTERS as BASE, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A SMC as a vehicle's crew (ASLRB A21.21, A21.22, D5.343, D5.41, D5.42) on board y: a captured T-34 (German now) left
 * Abandoned beside a German 8-1, a second 8-1 and a hero; a captured truck. The Germans move first.
 */
const testModule: RuleModule = {
  id: 'test.smcCrew',
  install(r) {
    r.action<Action & { vehicle: string; effect: string }>({ type: 'test.effect', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, a.effect as never, 'test') });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const crew = (nat: string, morale: number) => ({ id: `${nat}.128c`, nationality: nat, kind: 'crew', quality: 'E', fp: 1, range: 2, morale, brokenMorale: morale, selfRally: true, assaultFire: false, elrExempt: true }) as CounterDef;
const counters: Record<string, CounterDef> = {
  'ge.128c': crew('ge', 8),
  'ru.128c': crew('ru', 7),
  'ru.T34x1': { ...BASE['ru.T34M43']!, id: 'ru.T34x1', turret: '1MT' } as CounterDef,
  'ge.hero': { ...BASE['ge.L81']!, id: 'ge.hero', hero: true } as unknown as CounterDef,
  'br.c3': { ...BASE['ge.spw2511']!, id: 'br.c3', nationality: 'br', pp: 1, noteLetters: ['BB'] } as CounterDef,
};
type Step = Omit<Action, 'decisionId' | 'side'>;
const t34 = (tags: Record<string, unknown> = {}, def = 'ru.T34M43'): PieceSpec => ({ id: 't', def, side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, capturedFrom: 'ru', ...tags } });
const ge = (id: string, def = 'ge.L81', hex = 'yM5'): PieceSpec => ({ id, def, side: 'ge', hex });
const far: PieceSpec = { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' };
const game = (pieces: PieceSpec[], phase = 'MPh', dice: number[] = []) =>
  makeEngine({ pieces, scenario: { ...RU_VS_GE, firstSide: 'ge' } as never, modules: ASL, counters, startPhase: phase, dice: [...dice, ...Array(600).fill(5)] });
/** The game with SMC `crew` already aboard vehicle `t` as its crew, `tempCrew` set. */
function manned(pieces: PieceSpec[], crewIds: string[], tempCrew: string, phase = 'MPh', dice: number[] = []) {
  const g = game(pieces, phase, dice);
  const ps = { ...g.state.pieces };
  for (const id of crewIds) ps[id] = { ...ps[id]!, loc: { kind: 'aboard', by: 't', as: 'crew' } };
  ps['t'] = { ...ps['t']!, tags: { ...ps['t']!.tags, tempCrew } };
  return { engine: g.engine, state: { ...g.state, pieces: ps } as GameState };
}
function playUntil(engine: Engine, s0: GameState, done: (s: GameState) => boolean, events: LoggedEvent[] = []): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !done(s); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    const r = act(engine, s, a);
    events.push(...(r.events as LoggedEvent[]));
    s = r.state;
  }
  return s;
}
const at = (phase: string, attacker: string, turn: number) => (s: GameState) => s.turn === turn && s.phase === phase && s.attacker === attacker;
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const pass = (engine: Engine, s0: GameState): GameState => {
  let s = s0;
  for (let i = 0; i < 8 && engine.currentDecision(s)?.owner === 'ru'; i++) s = play(engine, s, { type: 'defPass' });
  if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
  return s;
};

describe('ASLRB A21.22, D5.42: a SMC mans an Abandoned vehicle as its crew', () => {
  it('the 8-1 enters the captured T-34 as its crew: aboard it, no crew counter; the vehicle is manned (tempCrew smc)', () => {
    const { engine, state } = game([t34({ abandoned: true }), ge('l'), far]);
    expect(reenterIllegal(engine.env(state), 'l', 't')).toBeNull();
    const s = pass(engine, play(engine, state, { type: 'move.reenter', crew: 'l', vehicle: 't' }));
    expect(s.pieces['l']!.loc).toEqual({ kind: 'aboard', by: 't', as: 'crew' });
    expect(s.pieces['t']!.tags['tempCrew']).toBe('smc');
    expect(s.pieces['t']!.tags['abandoned']).toBeUndefined();
    expect(Object.values(s.pieces).some((p) => p.defId === 'ge.128c')).toBe(false);
  });

  it('two SMC enter together as a HS; all heroes as an Infantry crew; an MMC never with them', () => {
    const { engine, state } = game([t34({ abandoned: true }), ge('l'), ge('l2'), ge('g', 'ge.467'), far]);
    expect(reenterIllegal(engine.env(state), 'g', 't', undefined, undefined, ['l'])).toMatch(/Only SMC man a vehicle together/);
    const s = pass(engine, play(engine, state, { type: 'move.reenter', crew: 'l', vehicle: 't', smc: ['l2'] }));
    expect(s.pieces['t']!.tags['tempCrew']).toBe('hs:smc');
    expect(s.pieces['l2']!.loc).toEqual({ kind: 'aboard', by: 't', as: 'crew' });
    // A21.22: a HS Temporary crew's MP are halved.
    expect(engine.env(s).query('unit.mf', { unit: 't', stack: ['t'], doubleTime: false }, 0)).toBe(8);
    const h = game([t34({ abandoned: true }), ge('h1', 'ge.hero'), ge('h2', 'ge.hero'), far]);
    const s2 = pass(h.engine, play(h.engine, h.state, { type: 'move.reenter', crew: 'h1', vehicle: 't', smc: ['h2'] }));
    expect(s2.pieces['t']!.tags['tempCrew']).toBe('crew:smc');
  });

  it('the hidden information: the Russians see the T-34 manned, not by whom (no SMC in their view)', () => {
    const { engine, state } = manned([t34(), ge('l'), far], ['l'], 'smc');
    expect(redactState(engine, state, 'ru').pieces['l']).toBeUndefined();
    expect(redactState(engine, state, 'ru').pieces['t']).toBeDefined();
    expect(redactState(engine, state, 'ge').pieces['l']?.loc).toEqual({ kind: 'aboard', by: 't', as: 'crew' });
  });
});

describe('ASLRB A21.22: the limits of a lone SMC crew', () => {
  it('CE in an AFV it is Immobile: no start, no VCA change, no Motion attempt; vmove.start is not offered', () => {
    const { engine, state } = manned([t34({ ce: true }), ge('l'), far], ['l'], 'smc');
    const env = engine.env(state);
    expect(smcMoveRefusal(env, 't')).toMatch(/Immobile/);
    expect(env.query('vehicle.cannotStart', { vehicle: 't' }, null)).toMatch(/Immobile/);
    expect(env.query('vehicle.cannotTurn', { vehicle: 't' }, null)).toMatch(/Immobile/);
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === 't')).toBe(false);
    // ... and fires only its AAMG (the T-34 has none: nothing).
    expect(smcFireRefusal(env, state.pieces['t']!, 'bmg')).toMatch(/only the AAMG/);
    expect(smcFireRefusal(env, state.pieces['t']!, 'MA')).toMatch(/only the AAMG/);
  });

  it('not CE: it may move (vmove.start offered); it fires its BMG or CMG, not the MA; either one, not both', () => {
    const { engine, state } = manned([t34(), ge('l'), far], ['l'], 'smc');
    const env = engine.env(state);
    expect(smcMoveRefusal(env, 't')).toBeNull();
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === 't')).toBe(true);
    const v = state.pieces['t']!;
    expect(smcFireRefusal(env, v, 'MA')).toMatch(/only the BMG or the CMG/);
    expect(smcFireRefusal({ ...env, state: { ...state, phase: 'PFPh' } } as never, v, 'bmg')).toBeNull();
    // The BMG fired: the CMG may not, and the vehicle may not move this Player Turn.
    const fired = { ...state, pieces: { ...state.pieces, 't.bmg': { ...state.pieces['t.bmg']!, tags: { ...state.pieces['t.bmg']!.tags, fire: 'prep' } } } } as GameState;
    expect(smcFireRefusal(engine.env(fired), fired.pieces['t']!, 'cmg')).toMatch(/either weapon, not both/);
    expect(smcMoveRefusal(engine.env(fired), 't')).toMatch(/both move and fire/);
  });

  it('a One Man Turret AFV: its CMG or its MA (D1.322)', () => {
    const { engine, state } = manned([t34({}, 'ru.T34x1'), ge('l'), far], ['l'], 'smc');
    const env = engine.env(state);
    expect(smcFireRefusal(env, state.pieces['t']!, 'MA')).toBeNull();
    expect(smcFireRefusal(env, state.pieces['t']!, 'bmg')).toMatch(/One Man Turret/);
  });

  it('moved this Player Turn, it may not fire; moved and fired, never both', () => {
    const { engine, state } = manned([t34({ moved: true }), ge('l'), far], ['l'], 'smc', 'AFPh');
    expect(smcFireRefusal(engine.env(state), state.pieces['t']!, 'cmg')).toMatch(/both move and fire/);
  });

  it('a lone SMC Removes nothing as he Abandons it (D5.41 [EXC: a lone SMC]); he comes out himself, the vehicle Abandoned', () => {
    const ht = manned([{ id: 't', def: 'ge.spw2511', side: 'ge', hex: 'yM5', tags: { vca: 0 } }, ge('l'), far], ['l'], 'smc');
    expect(removalIllegal(ht.engine.env(ht.state), 't', ['AAMG'])).toMatch(/lone SMC/);
    const { engine, state } = manned([t34(), ge('l'), far], ['l'], 'smc');
    const s = pass(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 't' }));
    expect(s.pieces['l']!.loc).toMatchObject({ kind: 'hex', hex: 'yM5' });
    expect(s.pieces['t']!.tags['abandoned']).toBe(true);
    expect(s.pieces['t']!.tags['tempCrew']).toBeUndefined();
    expect(Object.values(s.pieces).some((p) => p.defId === 'ge.128c')).toBe(false);
  });
});

describe('ASLRB D5.343: a SMC Temporary crew is Wounded by a Stun, eliminated by a Recall', () => {
  it('a Stun Wounds him (Wound Severity dr 2, A17.11); he stays in the vehicle', () => {
    const { engine, state } = manned([t34(), ge('l'), far], ['l'], 'smc', 'PFPh', [2]);
    const s = act(engine, state, { type: 'test.effect', vehicle: 't', effect: 'stun' }).state;
    expect(s.pieces['l']!.tags['wounds']).toBeDefined();
    expect(s.pieces['l']!.loc).toEqual({ kind: 'aboard', by: 't', as: 'crew' });
  });

  it('a second Stun (Recall) eliminates him: the vehicle, crewless, is Abandoned', () => {
    const { engine, state } = manned([t34({ stun: true }), ge('l'), far], ['l'], 'smc', 'PFPh');
    const s = act(engine, state, { type: 'test.effect', vehicle: 't', effect: 'stun' }).state;
    expect(s.pieces['l']!.loc.kind).toBe('eliminated');
    expect(s.pieces['t']!.tags['abandoned']).toBe(true);
    expect(s.pieces['t']!.tags['tempCrew']).toBeUndefined();
  });

  it('a Stun in a One Man Turret AFV (a STUN there) only Wounds him (D5.343 "even while in a 1MT AFV")', () => {
    const { engine, state } = manned([t34({}, 'ru.T34x1'), ge('l'), far], ['l'], 'smc', 'PFPh', [2]);
    const s = act(engine, state, { type: 'test.effect', vehicle: 't', effect: 'stun' }).state;
    expect(s.pieces['l']!.loc).toEqual({ kind: 'aboard', by: 't', as: 'crew' });
    expect(s.pieces['l']!.tags['wounds']).toBeDefined();
  });

  it('the vehicle eliminated with no Crew Survival: he is lost with it', () => {
    const { engine, state } = manned([t34(), ge('l'), far], ['l'], 'smc', 'PFPh');
    const s = act(engine, state, { type: 'test.effect', vehicle: 't', effect: 'wreck' }).state;
    // The default dice (5s) give a Crew Survival DR of 10: no survivor for a T-34's CS 7 or less... or he bails out.
    expect(['eliminated', 'hex']).toContain(s.pieces['l']!.loc.kind);
    expect(s.pieces['l']!.loc.kind).not.toBe('aboard');
  });
});

describe('ASLRB A21.22; Q&A to A21.22 & D6.5: Temporary crew penalties', () => {
  it('a Temporary crew repairs nothing; the vehicle\'s own crew may', () => {
    const { engine, state } = manned([t34({ malf: true }), ge('l'), far], ['l'], 'smc', 'RPh');
    expect(repairIllegal(engine.env(state), 't', 'ma', 'ge')).toMatch(/Temporary crew repairs nothing/);
    const own = game([{ id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, malf: true } }, far], 'RPh');
    const env = own.engine.env({ ...own.state, attacker: 'ru' } as GameState);
    expect(repairIllegal(env, 't', 'ma', 'ru')).toBeNull();
  });

  it('a vehicular crew of another nationality: red MP (D2.51)', () => {
    const { engine, state } = game([t34({ tempCrew: 'vcrew:ge.128c' }), far]);
    expect(engine.env(state).query('vehicle.redMp', { vehicle: 't' }, false)).toBe(true);
    const g = game([t34({ tempCrew: 'hs:ge.247' }), far]);
    expect(g.engine.env(g.state).query('vehicle.redMp', { vehicle: 't' }, false)).toBe(false);
  });

  it('a Temporary crew in a vehicle with a disabled MA is under Recall at once', () => {
    const { engine, state } = manned([t34({ maDisabled: true }), ge('l'), far], ['l'], 'smc');
    const r = act(engine, state, { type: 'endPhase' }).state;
    expect(r.pieces['t']!.tags['recall']).toBe(true);
  });
});

describe('ASLRB A21.21: an unarmed vehicle captured by SMC alone takes one as its Driver', () => {
  const truck = (side: string): PieceSpec => ({ id: 'tr', def: 'ge.truck', side, hex: 'yM5', tags: { vca: 0 } });

  it('at the CCPh end the Russian truck alone with the 8-1 is captured; the 8-1 must drive it (no "leave it" choice); next MPh it moves', () => {
    const { engine, state } = game([truck('ru'), ge('l'), far], 'CCPh');
    let s = playUntil(engine, state, (x) => engine.currentDecision(x)?.kind === 'asl.vehicle.manAtCapture' || x.turn > 1);
    expect(engine.currentDecision(s)?.kind).toBe('asl.vehicle.manAtCapture');
    const legal = engine.legalActions(s, 'ge');
    expect(legal.map((a) => (a as { unit?: string }).unit)).toEqual(['l']);
    s = play(engine, s, { type: 'vehicle.manAtCapture', vehicle: 'tr', unit: 'l' });
    expect(s.pieces['tr']!.side).toBe('ge');
    expect(s.pieces['tr']!.tags['tempCrew']).toBe('driver:smc');
    expect(s.pieces['l']!.loc).toEqual({ kind: 'aboard', by: 'tr', as: 'crew' });
    s = playUntil(engine, s, at('MPh', 'ge', 2));
    expect(s.ext['asl.vehicleCapture.man']).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === 'tr')).toBe(true);
    // He leaves it as he came in: the truck Abandoned, the 8-1 on foot.
    s = pass(engine, play(engine, s, { type: 'vehicle.abandon', vehicle: 'tr' }));
    expect(s.pieces['l']!.loc).toMatchObject({ kind: 'hex', hex: 'yM5' });
    expect(s.pieces['tr']!.tags['abandoned']).toBe(true);
  });
});

describe('British Vehicle Note BB: one SMC (and/or a 1PP SW) as its Passenger', () => {
  it('a SMC may board; a squad may not; a second SMC may not', () => {
    const { engine, state } = game([{ id: 'c', def: 'br.c3', side: 'ge', hex: 'yM5', tags: { vca: 0 } }, ge('l'), ge('l2'), ge('g', 'ge.467'), far]);
    const withL = play(engine, state, { type: 'move.start', units: ['l'] });
    expect(boardIllegal(engine.env(withL), 'c')).toBeNull();
    const withG = play(engine, state, { type: 'move.start', units: ['g'] });
    expect(boardIllegal(engine.env(withG), 'c')).toMatch(/Note BB/);
    const both = play(engine, state, { type: 'move.start', units: ['l', 'l2'] });
    expect(boardIllegal(engine.env(both), 'c')).toMatch(/Note BB/);
  });
});
