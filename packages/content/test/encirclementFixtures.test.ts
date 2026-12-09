import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState } from '@asl/engine';
import { encirclementState, isEncircled, redactState } from '@asl/rules';
import { ASL_TESTBED_BRITISH_SCENARIO, ASL_TESTBED_SCENARIO, fixtureActions, newGame } from '../src';
import { withoutSnipers } from './snipers';

/*
 * The dev fixtures of Encirclement, Cowering and FPF (ASLRB A7.7, A7.72, A7.9, A25.45, A8.31, A7.353), each played as its
 * description promises.
 */

function load(id: string, sc = ASL_TESTBED_SCENARIO) {
  const g = newGame(withoutSnipers(sc), 'fixture-test');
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
const pass = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (engine.currentDecision(s)?.kind === 'firstFire') s = submit(engine, s, { type: 'defPass' }).state;
  return s;
};
const sealed = (events: GameEvent[]) => events.find((e) => e.type === 'asl.encircled')?.payload as { loc: string; kind: string } | undefined;

describe('Encirclement fixtures (ASLRB A7.7, A7.72)', () => {
  it('encircle-fire: P4 then P6 at P5 seals it before the second attack\'s results', () => {
    const { engine, state } = load('encircle-fire');
    expect([state.phase, state.turn, state.attacker]).toEqual(['PFPh', 2, 'ge']);
    const r = unit(state, 'ru', 'ru.458', 2);
    expect(state.pieces[r]!.loc).toMatchObject({ hex: 'uP5' });
    const one = submit(engine, state, { type: 'fire', decl: { units: [unit(state, 'ge', 'ge.447', 1)], sw: [], target: 'uP5' } });
    expect(sealed(one.events)).toBeUndefined();
    if (one.state.pieces[r]!.loc.kind !== 'hex') return;
    const two = submit(engine, one.state, { type: 'fire', decl: { units: [unit(state, 'ge', 'ge.447', 2)], sw: [], target: 'uP5' } });
    expect(sealed(two.events)).toMatchObject({ loc: 'uP5', kind: 'fire' });
  });

  it('encircle-vertex: O5 and Q7 do not seal it; P7 then does', () => {
    const { engine, state } = load('encircle-vertex');
    const r = unit(state, 'ru', 'ru.447', 3);
    let s = state;
    const fired: GameEvent[] = [];
    for (const g of [unit(state, 'ge', 'ge.447', 1), unit(state, 'ge', 'ge.548')]) {
      const t = submit(engine, s, { type: 'fire', decl: { units: [g], sw: [], target: 'uP6' } });
      s = t.state;
      fired.push(...t.events);
    }
    expect(sealed(fired)).toBeUndefined();
    if (s.pieces[r]!.loc.kind !== 'hex') return;
    expect(sealed(submit(engine, s, { type: 'fire', decl: { units: [unit(state, 'ge', 'ge.447', 2)], sw: [], target: 'uP6' } }).events)).toMatchObject({ loc: 'uP6' });
  });

  it('encircle-move: in its own Player Turn the Encircled squad fires at +1', () => {
    const { engine, state } = load('encircle-move');
    expect([state.phase, state.turn, state.attacker]).toEqual(['PFPh', 2, 'ru']);
    // Whatever the dice made of the 4-5-8 (an ELR replacement keeps it there), the unit in P5.
    const r = Object.values(state.pieces).find((p) => p.side === 'ru' && p.loc.kind === 'hex' && p.loc.hex === 'uP5' && !p.defId.includes('.L') && !p.tags['broken'])!.id;
    expect(isEncircled(engine.env(state), r)).toBe(true);
    const shot = submit(engine, state, { type: 'fire', decl: { units: [r], sw: [], target: 'uP4' } });
    const attack = shot.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { explain: { label?: string }[] };
    expect(attack.explain.some((x) => x.label === '+1 Encircled firer')).toBe(true);
  });

  it('encircle-upper: the second German entering P3 Encircles the 5-2-7 on its level 1 at once; the record shows to both sides', () => {
    const { engine, state } = load('encircle-upper');
    expect([state.phase, state.attacker]).toEqual(['MPh', 'ge']);
    let s = submit(engine, state, { type: 'move.start', units: [unit(state, 'ge', 'ge.447', 2)] }).state;
    for (const to of ['uR4', 'uQ4']) {
      s = submit(engine, s, { type: 'move.step', to }).state;
      while (engine.currentDecision(s)?.kind === 'firstFire') s = submit(engine, s, { type: 'defPass' }).state;
    }
    const t = submit(engine, s, { type: 'move.step', to: 'uP3' });
    expect(sealed(t.events)).toMatchObject({ loc: 'uP3:1', kind: 'upper' });
    expect(encirclementState(engine.env(t.state)).upper).toEqual({ 'uP3:1': 'ru' });
    for (const viewer of ['ru', 'ge']) expect((redactState(engine, t.state, viewer).ext['asl.encirclement'] as { upper: object }).upper).toEqual({ 'uP3:1': 'ru' });
  });
});

describe('Cowering and FPF fixtures (ASLRB A7.9, A25.45, A8.31, A7.353)', () => {
  it('cower-select: the German FG in S5 may fire at P5', () => {
    const { engine, state } = load('cower-select');
    expect(check(engine, state, { type: 'fire', decl: { units: [unit(state, 'ge', 'ge.467', 1), unit(state, 'ge', 'ge.467', 2)], sw: [unit(state, 'ge', 'ge.MMG')], target: 'uP5' } })).toBeNull();
  });

  it('cower-british: the FG\'s only Cowering candidate is the 2nd Line 4-4-7', async () => {
    const { cowerCandidates } = await import('@asl/rules');
    const { engine, state } = load('cower-british', ASL_TESTBED_BRITISH_SCENARIO);
    expect([state.phase, state.attacker]).toEqual(['PFPh', 'br']);
    const ids = [unit(state, 'br', 'br.458'), unit(state, 'br', 'br.447', 1), unit(state, 'br', 'br.228c')];
    const parts = ids.map((id) => ({ piece: id, firer: id, kind: 'inherent' as const, hex: 'uP5', range: 4, dist: 3 }));
    expect(cowerCandidates(engine.env(state), { mode: 'prep', side: 'br', target: 'uS5', parts, targets: [], hindrance: 0 })).toEqual([ids[1]]);
  });

  it('fpf-two-mg: the squad and both MG wear Final Fire; FPF fires both MG without its own FP', () => {
    const { engine, state } = load('fpf-two-mg');
    const g = unit(state, 'ge', 'ge.467', 2);
    const [mmg, lmg] = [unit(state, 'ge', 'ge.MMG'), unit(state, 'ge', 'ge.LMG')];
    expect([state.pieces[g]!.tags['fire'], state.pieces[mmg]!.tags['fire'], state.pieces[lmg]!.tags['fire']]).toEqual(['final', 'final', 'final']);
    let s = submit(engine, state, { type: 'move.start', units: [unit(state, 'ru', 'ru.447', 3)] }).state;
    s = pass(engine, submit(engine, s, { type: 'move.step', to: 'uQ9' }).state);
    s = submit(engine, s, { type: 'move.step', to: 'uQ8' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    expect(check(engine, s, { type: 'defFire', decl: { units: [], sw: [mmg, lmg], target: 'uQ8' } })).toBeNull();
    // Its own FP with one MG is refused: the LMG left out (A8.31), or two SW this phase negating the own FP (A7.353).
    expect(check(engine, s, { type: 'defFire', decl: { units: [g], sw: [mmg], target: 'uQ8' } })).toMatch(/must fire its usable MG\/IFE|squad firing two SW forfeits its own FP/);
  });

  it('fpf-hs: the HS and its LMG wear Final Fire; FPF fires the LMG alone', () => {
    const { engine, state } = load('fpf-hs', ASL_TESTBED_BRITISH_SCENARIO);
    const hs = unit(state, 'ge', 'ge.247h');
    const lmg = Object.values(state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === hs)!.id;
    expect([state.pieces[hs]!.tags['fire'], state.pieces[lmg]!.tags['fire']]).toEqual(['final', 'final']);
    let s = submit(engine, state, { type: 'move.start', units: [unit(state, 'br', 'br.457', 2)] }).state;
    for (const to of ['uQ7', 'uR7']) s = pass(engine, submit(engine, s, { type: 'move.step', to }).state);
    s = submit(engine, s, { type: 'move.step', to: 'uS7' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    expect(check(engine, s, { type: 'defFire', decl: { units: [], sw: [lmg], target: 'uS7' } })).toBeNull();
    expect(check(engine, s, { type: 'defFire', decl: { units: [hs], sw: [], target: 'uS7' } })).toMatch(/must fire its usable MG\/IFE/);
  });
});
