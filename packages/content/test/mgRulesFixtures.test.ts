import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState } from '@asl/engine';
import { fireLanes, redactState } from '@asl/rules';
import { ASL_TESTBED_SCENARIO, ASL_TESTBED_VEHICLES_SCENARIO, fixtureActions, newGame } from '../src';
import { withoutSnipers } from './snipers';

/** A fresh game with a fixture's actions applied, as the dev UI does. */
function load(id: string, sc = ASL_TESTBED_SCENARIO) {
  const g = newGame(withoutSnipers(sc), 'fixture-test-2');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const unit = (state: GameState, side: string, def: string, n = 1) =>
  Object.values(state.pieces)
    .filter((p) => p.side === side && p.defId === def)
    .sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const attacks = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as { fp: number; explain: { label?: string }[]; mgLong?: { fp: number } });
const pass = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (engine.currentDecision(s)?.kind === 'firstFire') s = submit(engine, s, { type: 'defPass' }).state;
  return s;
};

describe('MG rules fixtures (ASLRB A9.12, A9.21, A9.22-A9.223, A9.4, A9.61, A9.73, A9.8)', () => {
  it('fire-lane: the 4-4-7 moving to R6 is fired at with a lane, placed to T5 along the Hex Grain from P7; the next stack is attacked in S6', () => {
    const { engine, state } = load('fire-lane');
    expect([state.phase, state.attacker]).toEqual(['MPh', 'ge']);
    const hmg = unit(state, 'ru', 'ru.HMG');
    let s = submit(engine, state, { type: 'move.start', units: [unit(state, 'ge', 'ge.447', 1)] }).state;
    s = submit(engine, s, { type: 'move.step', to: 'uR6' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    expect(engine.legalActions(s, 'ru').some((a) => (a['decl'] as { fireLane?: string[] } | undefined)?.fireLane?.includes(hmg))).toBe(true);
    engine.forceDice(6, 5);
    s = submit(engine, s, { type: 'defFire', decl: { units: [], sw: [hmg], target: 'uR6', fireLane: [hmg] } }).state;
    expect(engine.currentDecision(s)?.kind).toBe('fireLane');
    s = submit(engine, s, { type: 'fireLane.place', mg: hmg, grain: 'hex', to: 'uT5' }).state;
    const lane = fireLanes(engine.env(s))[0]!;
    expect(lane.locs).toEqual([
      { loc: 'uQ7', fp: 8 },
      { loc: 'uR6', fp: 4 },
      { loc: 'uS6', fp: 4 },
      { loc: 'uT5', fp: 4 },
    ]);
    s = pass(engine, s);
    s = submit(engine, s, { type: 'move.end' }).state;
    s = pass(engine, s);
    s = submit(engine, s, { type: 'move.start', units: [unit(s, 'ge', 'ge.447', 2)] }).state;
    engine.forceDice(6, 5);
    const r = submit(engine, s, { type: 'move.step', to: 'uS6' });
    expect(attacks(r.events)[0]!.explain[0]!.label).toMatch(/Fire Lane A/);
  });

  it('fire-lane-alt: R4 and S3 lie on an Alternate Hex Grain from P7; the R3 entry across its line of fire offers a Snap Shot', () => {
    const { engine, state } = load('fire-lane-alt');
    const hmg = unit(state, 'ru', 'ru.HMG');
    let s = submit(engine, state, { type: 'move.start', units: [unit(state, 'ge', 'ge.447', 1)] }).state;
    s = submit(engine, s, { type: 'move.step', to: 'uR4' }).state;
    engine.forceDice(6, 5);
    s = submit(engine, s, { type: 'defFire', decl: { units: [], sw: [hmg], target: 'uR4', fireLane: [hmg] } }).state;
    expect(check(engine, s, { type: 'fireLane.place', mg: hmg, grain: 'alt-left', to: 'uS3' })).toBeNull();
    s = submit(engine, s, { type: 'fireLane.place', mg: hmg, grain: 'alt-left', to: 'uS3' }).state;
    expect(fireLanes(engine.env(s))[0]!.locs.map((l) => l.loc)).toContain('uR3');
    s = pass(engine, s);
    s = submit(engine, s, { type: 'move.end' }).state;
    s = pass(engine, s);
    s = submit(engine, s, { type: 'move.start', units: [unit(s, 'ge', 'ge.447', 2)] }).state;
    s = submit(engine, s, { type: 'move.step', to: 'uR3' }).state;
    expect(engine.legalActions(s, 'ru').map((a) => a.type)).toEqual(expect.arrayContaining(['fireLane.snap', 'fireLane.inHex']));
  });

  it('fire-lane-cancel: the lane stands; ending the MPh removes it', () => {
    const { engine, state } = load('fire-lane-cancel');
    expect(fireLanes(engine.env(state))).toHaveLength(1);
    const hmg = unit(state, 'ru', 'ru.HMG');
    expect(state.pieces[hmg]!.tags['fire']).toBe('first');
    const s = submit(engine, state, { type: 'endPhase' });
    expect(s.events.find((e) => e.type === 'asl.fireLane.cancelled')?.payload).toMatchObject({ reason: 'the MPh ended' });
  });

  it('a Fire Lane is public: both seats and a spectator see the same record', () => {
    const { engine, state } = load('fire-lane-cancel');
    const views = (['ge', 'ru', null] as const).map((v) => JSON.stringify(redactState(engine, state, v).ext['asl.fireLanes']));
    expect(views[0]).toBeDefined();
    expect(new Set(views).size).toBe(1);
  });

  it('field-of-fire: the MMG in P7 that kept ROF at S6 may not fire at S8 outside its arc', () => {
    const { engine, state } = load('field-of-fire');
    expect([state.phase, state.attacker]).toEqual(['PFPh', 'ru']);
    const mmg = unit(state, 'ru', 'ru.MMG');
    engine.forceDice(6, 1);
    const s = submit(engine, state, { type: 'fire', decl: { units: [], sw: [mmg], target: 'uS6' } }).state;
    expect(s.pieces[mmg]!.tags['mgCa']).toBeDefined();
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: [mmg], target: 'uS8' } })).toMatch(/Covered Arc/);
  });

  it('mg-long-range: undirected refused, directed 7 × ½ and ½ again vs the Infantry', () => {
    const { engine, state } = load('mg-long-range');
    const hmg = unit(state, 'ge', 'ge.HMG');
    expect(check(engine, state, { type: 'fire', decl: { units: [], sw: [hmg], target: 'uH9' } })).toMatch(/16 hexes/);
    engine.forceDice(6, 5);
    const r = submit(engine, state, { type: 'fire', decl: { units: [], sw: [hmg], target: 'uH9', directors: [unit(state, 'ge', 'ge.L92')] } });
    expect(attacks(r.events)[0]).toMatchObject({ fp: 3.5, mgLong: { fp: 1.75 } });
  });

  it('two-smc-mg: the 9-2 alone fires the MMG at half FP, with the 8-0 at full', () => {
    const { engine, state } = load('two-smc-mg');
    const mmg = unit(state, 'ge', 'ge.MMG');
    expect(state.pieces[mmg]!.loc).toMatchObject({ kind: 'held', by: unit(state, 'ge', 'ge.L92') });
    engine.forceDice(6, 5);
    const r = submit(engine, state, { type: 'fire', decl: { units: [], sw: [mmg], target: 'uP7', mgHelpers: { [mmg]: unit(state, 'ge', 'ge.L80') } } });
    expect(attacks(r.events)[0]!.fp).toBe(5);
  });

  it('mg-to-kill: the MMG may fire at the CE T-34 as ordnance', () => {
    const { engine, state } = load('mg-to-kill', ASL_TESTBED_VEHICLES_SCENARIO);
    const mmg = unit(state, 'ge', 'ge.MMG');
    expect(check(engine, state, { type: 'fire.ordnance', shot: { weapon: mmg, target: 'uO6', targetType: 'VTT' } })).toBeNull();
  });

  it('dm-mmg: the MMG starts dismantled, fires as a LMG (3 FP), and may be reassembled', () => {
    const { engine, state } = load('dm-mmg');
    const mmg = unit(state, 'ge', 'ge.MMG');
    expect(state.pieces[mmg]!.tags['dismantled']).toBe(true);
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'dm.assemble' && a['sw'] === mmg)).toBe(true);
  });

  it('dm-mortar: the crew may dismantle the 81mm mortar', () => {
    const { engine, state } = load('dm-mortar', ASL_TESTBED_VEHICLES_SCENARIO);
    const m = unit(state, 'ge', 'ge.MTR81s');
    expect(check(engine, state, { type: 'dm.dismantle', sw: m })).toBeNull();
  });

  it('sw-malfunction: the P7 squad marked First Fire beside the enemy may malfunction its LMG', () => {
    const { engine, state } = load('sw-malfunction');
    expect([state.phase, state.attacker]).toEqual(['DFPh', 'ge']);
    const lmg = unit(state, 'ru', 'ru.LMG');
    expect(check(engine, state, { type: 'sw.malfunction', sw: lmg })).toBeNull();
    const r = submit(engine, state, { type: 'sw.malfunction', sw: lmg });
    expect(r.state.pieces[lmg]!.tags['malf']).toBe(true);
  });
});
