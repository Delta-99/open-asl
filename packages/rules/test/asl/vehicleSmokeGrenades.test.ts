import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, smoke12Counters, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { moveState } from '../../src/sk1/movement';
import { COUNTERS as BASE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * D13.35 Vehicular smoke grenades: the Inherent crew of a vehicle with a MA places a ½" SMOKE counter in its own Location on
 * one die, no DRM: ≤ 2 CE, 1 for a BU OT AFV or an armed unarmored vehicle; a BU CT AFV may not; once per Player Turn,
 * shared with the smoke dispenser; 1 MP in its own MPh only if placed; in the opponent's MPh as Defensive First Fire, the
 * counter gone at the end of that phase.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCEN = (first: 'ge' | 'ru'): Partial<ScenarioDef> => ({ date: 'August 1944', month: 8, firstSide: first, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] });
const pz = BASE['ge.pzivf2']!;
const mgs = (id: string) => ({ [`${id}.bmg`]: { ...BASE['ge.pzivf2.bmg']!, id: `${id}.bmg` }, [`${id}.cmg`]: { ...BASE['ge.pzivf2.cmg']!, id: `${id}.cmg` } });
const COUNTERS: Record<string, CounterDef> = {
  // A CT AFV with an sD (the PzIVH's back), an OT one (a Marder), an armed unarmored vehicle (a gun truck), and the truck.
  't.ct': { ...pz, id: 't.ct', smoke: [{ kind: 'sD', n: 5 }] } as CounterDef,
  't.ot': { ...pz, id: 't.ot', openTopped: true, smoke: undefined } as CounterDef,
  't.armedTruck': { ...BASE['ge.truck']!, id: 't.armedTruck', ma: (pz as { ma: unknown }).ma } as CounterDef,
  ...mgs('t.ct'),
  ...mgs('t.ot'),
};
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const play = (engine: Engine, state: GameState, ...actions: Omit<Action, 'decisionId' | 'side'>[]) => {
  let s = state;
  for (const a of actions) s = passDff(engine, act(engine, s, a).state);
  return s;
};
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const tank = (def: string, tags: PieceSpec['tags'] = {}, hex = 'yM8'): PieceSpec => ({ id: 'tk', def, side: 'ge', hex, tags: { vca: 0, ca: 0, ...tags } });
const geMoves = (pieces: PieceSpec[], dice: number[] = []) => makeEngine({ scenario: SCEN('ge'), modules: ASL, counters: COUNTERS, startPhase: 'MPh', dice, pieces });
const started = (def: string, tags: PieceSpec['tags'], dice: number[]) => {
  const { engine, state } = geMoves([tank(def, tags)], dice);
  return { engine, s: play(engine, state, { type: 'vmove.start', vehicle: 'tk' }) };
};

describe('D13.35: who may place them, and the dr', () => {
  it('a CE CT AFV: ≤ 2 places a ½" SMOKE counter in its own Location for 1 MP', () => {
    const { engine, s } = started('t.ct', { ce: true }, [2]);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.grenades')).toBe(true);
    const before = moveState(engine.env(s))!.spent['tk']!;
    const r = act(engine, s, { type: 'vmove.grenades' });
    expect(ev(r, 'asl.vehicle.grenades')[0]).toMatchObject({ vehicle: 'tk', dr: 2, need: 2, placed: true, loc: 'yM8', defending: false });
    expect(smoke12Counters(r.state.hexMarkers['yM8'])).toEqual([{ kind: 'smoke', level: 0 }]);
    expect(moveState(engine.env(passDff(engine, r.state)))!.spent['tk']).toBe(before + 1);
  });

  it('a BU CT AFV may not: "A CT AFV crew must be CE to attempt placement"', () => {
    const { engine, s } = started('t.ct', {}, []);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.grenades')).toBe(false);
    expect(why(engine, s, { type: 'vmove.grenades' })).toMatch(/CT AFV crew must be CE/);
  });

  it('a BU OT AFV needs a 1: a 2 fails, costs no MP, and the AFV moves on; a 1 places', () => {
    let g = started('t.ot', {}, [2]);
    const before = moveState(g.engine.env(g.s))!.spent['tk'];
    let r = act(g.engine, g.s, { type: 'vmove.grenades' });
    expect(ev(r, 'asl.vehicle.grenades')[0]).toMatchObject({ dr: 2, need: 1, placed: false });
    const s = passDff(g.engine, r.state);
    expect(moveState(g.engine.env(s))!.spent['tk']).toBe(before);
    expect(smoke12Counters(s.hexMarkers['yM8'])).toEqual([]);
    expect(g.engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(true);
    g = started('t.ot', {}, [1]);
    r = act(g.engine, g.s, { type: 'vmove.grenades' });
    expect(ev(r, 'asl.vehicle.grenades')[0]).toMatchObject({ dr: 1, need: 1, placed: true });
  });

  it('a 6 only fails: the CE AFV keeps moving (unlike an Infantry placer, A24.1)', () => {
    const { engine, s } = started('t.ct', { ce: true }, [6]);
    const r = act(engine, s, { type: 'vmove.grenades' });
    expect(ev(r, 'asl.vehicle.grenades')[0]).toMatchObject({ dr: 6, placed: false });
    const after = passDff(engine, r.state);
    expect(moveState(engine.env(after))?.units).toEqual(['tk']);
    expect(engine.legalActions(after, 'ge').some((a) => a.type === 'move.step')).toBe(true);
  });

  it('an armed unarmored vehicle needs a 1; a vehicle with no MA (the truck) has none', () => {
    const armed = started('t.armedTruck', {}, [2]);
    const r = act(armed.engine, armed.s, { type: 'vmove.grenades' });
    expect(ev(r, 'asl.vehicle.grenades')[0]).toMatchObject({ need: 1, placed: false });
    const truck = started('ge.truck', {}, []);
    expect(why(truck.engine, truck.s, { type: 'vmove.grenades' })).toMatch(/MA on its counter/);
  });

  it('grenades or the dispenser, not both, in one MPh (and once per Player Turn): a failed sD attempt bars them', () => {
    const { engine, s } = started('t.ct', { ce: true }, [6, 6]);
    const r = act(engine, s, { type: 'vmove.smoke' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ placed: false });
    const after = passDff(engine, r.state);
    expect(engine.legalActions(after, 'ge').some((a) => a.type === 'vmove.grenades')).toBe(false);
    expect(why(engine, after, { type: 'vmove.grenades' })).toMatch(/tried this Player Turn/);
    // And the other way round.
    const g = started('t.ct', { ce: true }, [6]);
    const t = passDff(g.engine, act(g.engine, g.s, { type: 'vmove.grenades' }).state);
    expect(why(g.engine, t, { type: 'vmove.smoke' })).toMatch(/used this Player Turn/);
  });

  it('not after its Passengers fired this Player Turn (D13.2 through D13.35)', () => {
    const { engine, state } = geMoves([tank('t.ct', { ce: true }), { id: 'sq', def: 'ge.467', side: 'ge', aboard: 'tk', tags: { fire: 'prep' } }]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'tk' });
    expect(why(engine, s, { type: 'vmove.grenades' })).toMatch(/Passengers\/Riders have fired/);
  });
});

describe('D13.35 in the opponent\'s MPh, and the counter\'s life', () => {
  const ruMoves = (dice: number[]) =>
    makeEngine({ scenario: SCEN('ru'), modules: ASL, counters: COUNTERS, startPhase: 'MPh', dice, pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM9', tags: { vca: 0, ca: 0 } }, tank('t.ct', { ce: true, vca: 3, ca: 3 }, 'yM4')] });

  it('after an expenditure in its LOS, as Defensive First Fire; the AFV may still fire; the SMOKE is gone at the end of that MPh', () => {
    const { engine, state } = ruMoves([1, ...Array(80).fill(4)]);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'defGrenades', vehicle: 'tk' }));
    const r = act(engine, s, { type: 'defGrenades', vehicle: 'tk' });
    expect(ev(r, 'asl.vehicle.grenades')[0]).toMatchObject({ placed: true, loc: 'yM4', defending: true });
    expect(smoke12Counters(r.state.hexMarkers['yM4'])).toEqual([{ kind: 'smoke', level: 0 }]);
    s = r.state;
    expect(engine.currentDecision(s)!.kind).toBe('firstFire');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defFire.ordnance')).toBe(true);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defGrenades' || a.type === 'defSmoke')).toBe(false);
    s = passDff(engine, s);
    s = play(engine, s, { type: 'vmove.stop' });
    for (let i = 0; i < 20 && s.phase === 'MPh'; i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, (legal.find((a) => ['endPhase', 'defPass', 'pass', 'vmove.end'].includes(a.type)) ?? legal[0]) as never).state;
    }
    expect(s.phase).not.toBe('MPh');
    expect(smoke12Counters(s.hexMarkers['yM4'])).toEqual([]);
  });

  it('next Player Turn the grenades are offered again', () => {
    const { engine, state } = ruMoves([1, ...Array(120).fill(4)]);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    s = passDff(engine, act(engine, s, { type: 'defGrenades', vehicle: 'tk' }).state);
    for (let i = 0; i < 150 && !(s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, (legal.find((a) => ['vmove.end', 'endPhase', 'defPass', 'pass'].includes(a.type)) ?? legal[0]) as never).state;
    }
    expect(s.attacker).toBe('ge');
    expect(s.pieces['tk']!.tags['smokeUsed']).toBeUndefined();
    s = play(engine, s, { type: 'vmove.start', vehicle: 'tk' });
    expect(why(engine, s, { type: 'vmove.grenades' })).toBeNull();
  });
});
