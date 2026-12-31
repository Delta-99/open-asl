import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { BAIL_OUT_EVENT, aslCoreModules, moveState, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * When Riders Bail Out (ASLRB D6.21, D6.24). "Should any AFV enter/exit such terrain with Riders, the Riders must Bail Out
 * in the last hex occupied prior to that prohibited terrain"; "for Defensive First Fire purposes the Rider is considered
 * to spend all remaining (but at least one) MF subject to FFNAM": the DEFENDER may fire at them in the hex left, before the
 * AFV enters the woods. "A Rider on a turreted AFV must Bail Out if the AFV changes its TCA": at the change, before the
 * shot it turned for; in the AFV's own MPh the DEFENDER may fire at them there.
 */

/** A test action the DEFENDER may take while asked for First Fire: tag a piece (as a hit that Immobilizes would). */
const testActs: RuleModule = {
  id: 'test.riderTiming',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, unknown> }>({ type: 'test.tag', decisionKinds: ['firstFire', 'phase'], resolve: (ctx: Ctx, a) => void ctx.emit('piece.tagged', { id: a.id, tags: a.tags }) });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testActs];
const SIDES: Partial<ScenarioDef> = { date: 'June 1944', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef };
const OPEN = { terrain: 'open' };

type A = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: A[]) => {
  let s = state;
  for (const a of actions) s = act(engine, s, a).state;
  return s;
};
const pass = (engine: Engine, s: GameState, other = 'ru') => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === other; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};

/** A PzKpfw IVF2 in uQ5 with a 4-6-7 riding it; woods in uQ4; a Russian 4-4-7 in uQ7 watching uQ5. */
const bed = (phase = 'MPh', terrain: Record<string, { terrain: string }> = {}) => {
  const pieces: PieceSpec[] = [
    { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' },
  ];
  const { engine, state } = makeEngine({
    board: 'u',
    scenario: SIDES,
    modules: ASL,
    counters: COUNTERS,
    startPhase: phase,
    seed: 'riderTiming',
    terrain: { uQ5: OPEN, uQ6: OPEN, uQ7: OPEN, uQ3: OPEN, uQ4: { terrain: 'woods' }, ...terrain },
    pieces,
  });
  const s: GameState = { ...state, pieces: { ...state.pieces, g2: { ...state.pieces['g2']!, loc: { kind: 'aboard', by: 'tk', as: 'rider' } } } };
  return { engine, s };
};
/** The tank started, its Riders' turret record taken (the first action after they are aboard). */
const started = () => {
  const { engine, s: s0 } = bed();
  const s = pass(engine, play(engine, s0, { type: 'vmove.start', vehicle: 'tk' }));
  expect(s.pieces['tk']!.tags['riderTca']).toBe(0);
  return { engine, s };
};

describe('D6.21, D6.24: Riders Bail Out in the hex the AFV leaves, and are fired on there', () => {
  it('the DEFENDER is asked before the tank enters the woods: the Riders are on foot in uQ5, the tank still there', () => {
    const { engine, s: s0 } = started();
    engine.forceDice(2, 2);
    const s = play(engine, s0, { type: 'move.step', to: 'uQ4' });
    expect(s.pieces['g2']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(s.pieces['tk']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    const d = engine.currentDecision(s)!;
    expect([d.owner, d.kind]).toEqual(['ru', 'firstFire']);
    expect(d.data!['hex']).toBe('uQ5');
    expect(moveState(engine.env(s))!.heldStep?.to).toBe('uQ4');
  });

  it('his shot at them has FFNAM and the tank\'s +1 TEM; then the tank goes on into the woods by itself', () => {
    const { engine, s: s0 } = started();
    engine.forceDice(2, 2);
    let s = play(engine, s0, { type: 'move.step', to: 'uQ4' });
    // 4 FP at 2 hexes, DR 5,5 (+1 AFV TEM, -1 FFNAM): no effect.
    engine.forceDice(5, 5);
    const r = act(engine, s, { type: 'defFire', decl: { units: ['r'], sw: [], target: 'uQ5' } });
    // The squad's Final DR: 10, +1 for the tank it is beneath (D9.3), -1 FFNAM (D6.24).
    const res = (r.events as LoggedEvent[]).find((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === 'g2')!.payload as { finalDr: number };
    expect(res.finalDr).toBe(10);
    const drm = engine.env(s).explain('fire.unitDrm', { attack: { mode: 'first', side: 'ru', target: 'uQ5', parts: [], targets: ['g2'], hindrance: 0, moving: { assault: false, viaRoadIntoWoodsRoad: false, vehicle: true } }, unit: 'g2' } as never, 0);
    expect(drm.trace.map((n) => n.label)).toEqual(expect.arrayContaining(['-1 FFNAM (Bailing Out, D6.24)', '+1 behind a vehicle or wreck']));
    s = pass(engine, r.state);
    expect(s.pieces['tk']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ4' });
    expect(s.pieces['g2']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(engine.currentDecision(s)!.owner).toBe('ge');
    expect(moveState(engine.env(s))?.heldStep).toBeUndefined();
  });

  it('with no shot to take, the step is made at once', () => {
    const { engine, s: s0 } = bed('MPh', { uQ6: { terrain: 'woods' }, uQ7: { terrain: 'woods' } });
    // The Russian is out of sight behind the woods of uQ6.
    let s = pass(engine, play(engine, s0, { type: 'vmove.start', vehicle: 'tk' }));
    engine.forceDice(2, 2);
    s = pass(engine, play(engine, s, { type: 'move.step', to: 'uQ4' }));
    expect(s.pieces['tk']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ4' });
    expect(s.pieces['g2']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
  });

  it('a tank his fire stops in uQ5 (Immobilized) never enters the woods', () => {
    const { engine, s: s0 } = started();
    engine.forceDice(2, 2);
    let s = play(engine, s0, { type: 'move.step', to: 'uQ4' });
    s = play(engine, s, { type: 'test.tag', side: 'ru', id: 'tk', tags: { immob: true } });
    s = pass(engine, s);
    expect(s.pieces['tk']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(moveState(engine.env(s))?.heldStep).toBeUndefined();
  });

  it('into the next Player Turn the Bailed Out squad and the tank move and fire; no record is left', () => {
    const { engine, s: s0 } = started();
    engine.forceDice(2, 2);
    let s = pass(engine, play(engine, s0, { type: 'move.step', to: 'uQ4' }));
    s = playTo(engine, s, 'ge', 'MPh');
    expect([s.attacker, s.turn]).toEqual(['ge', 2]);
    expect(s.pieces['g2']!.tags['riderBailOut']).toBeUndefined();
    expect(s.pieces['tk']!.tags['riderTca']).toBeUndefined();
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { side: d.owner, decisionId: d.id, type: 'move.start', units: ['g2'] } as never)).toBeNull();
    expect(engine.validate(s, { side: d.owner, decisionId: d.id, type: 'vmove.start', vehicle: 'tk' } as never)).toBeNull();
  });
});

describe('D6.21: a TCA change sheds the Riders at the change', () => {
  it('turning the turret in the MPh: the DEFENDER is asked at the Bail Out before the tank moves on', () => {
    const { engine, s: s0 } = started();
    engine.forceDice(2, 2);
    const s = play(engine, s0, { type: 'vmove.turret', tca: 2 });
    expect(s.pieces['g2']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    const d = engine.currentDecision(s)!;
    expect([d.owner, d.kind]).toEqual(['ru', 'firstFire']);
    expect(d.data!['units']).toContain('g2');
    expect(s.ext['asl.riders.bailFire']).toBeUndefined();
    const after = pass(engine, s);
    expect(engine.currentDecision(after)!.owner).toBe('ge');
  });

  it('a Prep Fire shot that turns the turret: the Bail Out and its NMC come before the shot', () => {
    const { engine, s: s0 } = bed('PFPh');
    // The Riders' turret record (taken after the action that put them aboard).
    const s: GameState = { ...s0, pieces: { ...s0.pieces, tk: { ...s0.pieces['tk']!, tags: { ...s0.pieces['tk']!.tags, riderTca: 0 } } } };
    engine.forceDice(2, 2, 3, 3, 3, 3);
    // The Russian in uQ7 is behind the tank (VCA 0): the turret turns to fire at him.
    const r = act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'tk', target: 'uQ7', targetType: 'ITT', ca: 3 } });
    expect(r.state.pieces['tk']!.tags['ca']).not.toBe(0);
    const types = (r.events as LoggedEvent[]).map((e) => e.type);
    expect(types.indexOf(BAIL_OUT_EVENT)).toBeGreaterThanOrEqual(0);
    expect(types.indexOf('sk2.ordnance.shot')).toBeGreaterThan(types.indexOf(BAIL_OUT_EVENT));
    expect(r.state.pieces['g2']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(r.state.pieces['g2']!.tags['fire']).toBe('prep');
  });
});
