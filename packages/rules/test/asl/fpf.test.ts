import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, inCoveredArc, nearestSpine, piecesModule, statics, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * FPF and SFF in full ASL (ASLRB A8.31, A8.3, A7.353, A8.311, C2.29). Board u Open Ground: the German DEFENDER in uG4, a
 * Russian squad steps uG6 → uG5, adjacent to it.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const RU_BR: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'br', name: 'British', nationality: 'br', elr: 3 }] };

function moved(defenders: PieceSpec[], opts: { asl?: boolean; dice?: number[]; scenario?: Partial<ScenarioDef> } = {}) {
  const { engine, state } = makeEngine({
    board: 'u',
    scenario: opts.scenario ?? RU_GE,
    modules: opts.asl === false ? SK : ASL,
    startPhase: 'MPh',
    pieces: [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uG6' }, ...defenders],
    ...(opts.dice ? { dice: opts.dice } : {}),
  });
  let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'uG5' }).state;
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire' });
  return { engine, s };
}
const valid = (engine: Engine, s: GameState, units: string[], sw: string[], extra: Record<string, unknown> = {}) =>
  engine.validate(s, { type: 'defFire', decl: { units, sw, target: 'uG5', ...extra }, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const checks = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as { unit: string; outcome: string; reason: string });
const offered = (engine: Engine, s: GameState) =>
  engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === 'defFire').map((a) => a['decl'] as { units: string[]; sw: string[] });
const sorted = (xs: string[]) => [...xs].sort();
/** Plays on (passing every fire, routing as needed) until `phase` of `attacker`'s Player Turn. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 300 && !(s.phase === phase && s.attacker === attacker); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick =
      legal.find((x) => x.type === 'defPass') ??
      legal.find((x) => x.type === 'move.end') ??
      legal.find((x) => x.type === 'endPhase') ??
      legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ??
      legal.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('defFire') && !x.type.startsWith('move') && !x.type.startsWith('advance.')) ??
      legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

describe('A8.31 with A7.353: every usable MG/IFE up to the unit\'s capability; full capability negates its own FP', () => {
  const hs: PieceSpec[] = [
    { id: 'gh', def: 'ge.247', side: 'ge', hex: 'uG4', tags: { fire: 'final' } },
    { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'gh', tags: { fire: 'final' } },
  ];

  it('a HS with a LMG fires the LMG alone, never its own FP (official Q&A to A7.353 & A8.31)', () => {
    const { engine, s } = moved(hs);
    expect(valid(engine, s, [], ['lmg'])).toBeNull();
    expect(valid(engine, s, ['gh'], [])).toMatch(/must fire its usable MG\/IFE \(lmg missing\)/);
    expect(valid(engine, s, ['gh'], ['lmg'])).toMatch(/half-squad firing a weapon forfeits its own FP/);
    expect(offered(engine, s)).toContainEqual(expect.objectContaining({ units: [], sw: ['lmg'] }));
  });

  it('the Starter Kit reads "all its FP and useable MG" the same way: the HS fires its LMG, not its own FP (SK1 3.3.1, 4.0)', () => {
    const { engine, s } = moved(hs, { asl: false });
    expect(valid(engine, s, [], ['lmg'])).toBeNull();
    expect(valid(engine, s, ['gh'], ['lmg'])).toMatch(/half-squad firing a weapon forfeits its own FP/);
    expect(valid(engine, s, ['gh'], [])).toMatch(/must fire its usable MG\/IFE \(lmg missing\)/);
    expect(offered(engine, s)).toContainEqual(expect.objectContaining({ units: [], sw: ['lmg'] }));
    expect(offered(engine, s)).not.toContainEqual(expect.objectContaining({ units: ['gh'] }));
  });

  it('a squad with one MG fires it with its own FP (A7.351: one SW at no cost)', () => {
    const { engine, s } = moved([
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uG4', tags: { fire: 'final' } },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1', tags: { fire: 'final' } },
    ]);
    expect(valid(engine, s, ['g1'], ['lmg'])).toBeNull();
    expect(valid(engine, s, [], ['lmg'])).toMatch(/must fire all its FP with its MG/);
    expect(valid(engine, s, ['g1'], [])).toMatch(/lmg missing/);
  });

  it('a squad with two MG fires both and not its own FP; with three, any two', () => {
    const two: PieceSpec[] = [
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uG4', tags: { fire: 'final' } },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1', tags: { fire: 'final' } },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g1', tags: { fire: 'final' } },
    ];
    const a = moved(two);
    expect(valid(a.engine, a.s, [], ['lmg', 'mmg'])).toBeNull();
    expect(valid(a.engine, a.s, ['g1'], ['lmg', 'mmg'])).toMatch(/squad firing two SW forfeits its own FP/);
    expect(valid(a.engine, a.s, ['g1'], ['mmg'])).toMatch(/lmg missing/);
    const b = moved([...two, { id: 'lmg2', def: 'ge.LMG', side: 'ge', heldBy: 'g1', tags: { fire: 'final' } }]);
    expect(valid(b.engine, b.s, [], ['lmg', 'lmg2'])).toBeNull();
    expect(valid(b.engine, b.s, [], ['lmg2', 'mmg'])).toBeNull();
    expect(valid(b.engine, b.s, [], ['mmg'])).toMatch(/must fire 2 of its usable MG\/IFE/);
    // legal() lists the pairs (Q&A-free: A8.31's "up to the unit's normal operation capabilities").
    const pairs = offered(b.engine, b.s).filter((d) => d.units.length === 0 && d.sw.length === 2).map((d) => sorted(d.sw).join('+'));
    expect(sorted([...new Set(pairs)])).toEqual(['lmg+lmg2', 'lmg+mmg', 'lmg2+mmg']);
  });

  it('usable: a malfunctioned MG need not fire; a captured one must (A8.31; Q&A to A8.31 & E1.76)', () => {
    const m = moved([
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uG4', tags: { fire: 'final' } },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1', tags: { fire: 'final', malf: true } },
    ]);
    expect(valid(m.engine, m.s, ['g1'], [])).toBeNull();
    const c = moved([
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uG4', tags: { fire: 'final' } },
      { id: 'rlmg', def: 'ru.LMG', side: 'ge', heldBy: 'g1', tags: { fire: 'final' } },
    ]);
    expect(valid(c.engine, c.s, ['g1'], [])).toMatch(/rlmg missing/);
    expect(valid(c.engine, c.s, ['g1'], ['rlmg'])).toBeNull();
  });

  it('a crew whose Gun has IFE fires the IFE, alone (C2.29); one whose Gun has none fires its own FP (A8.311)', () => {
    const probe = makeEngine({ board: 'u', pieces: [] });
    const map = statics(probe.engine.env(probe.state)).map;
    const [g4, g5] = [map.hex('uG4')!.cube, map.hex('uG5')!.cube];
    const ca = inCoveredArc(g4, 0, g5) ? 0 : nearestSpine(g4, 0, g5)!;
    const ife = moved([
      { id: 'c', def: 'br.228c', side: 'br', hex: 'uG4', tags: { fire: 'final' } },
      { id: 'gun', def: 'br.AA40L', side: 'br', heldBy: 'c', tags: { fire: 'final', ca } },
    ], { scenario: RU_BR });
    expect(valid(ife.engine, ife.s, ['c'], [])).toMatch(/must fire its usable MG\/IFE \(gun missing\)/);
    expect(valid(ife.engine, ife.s, [], ['gun'])).toBeNull();
    const at = moved([
      { id: 'c', def: 'br.228c', side: 'br', hex: 'uG4', tags: { fire: 'final' } },
      { id: 'gun', def: 'br.AT57L', side: 'br', heldBy: 'c', tags: { fire: 'final', ca: 0 } },
    ], { scenario: RU_BR });
    expect(valid(at.engine, at.s, ['c'], [])).toBeNull();
  });
});

describe('A8.31: an Original 12 Casualty-Reduces one of two or more FPF users, by Random Selection', () => {
  const users: PieceSpec[] = [
    { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uG4', tags: { fire: 'final' } },
    { id: 'L', def: 'ge.L80', side: 'ge', hex: 'uG4' },
  ];
  it('the higher dr takes the Casualty MC; the other fails the NMC', () => {
    // IFT 6,6; Random Selection L 2, g1 5 (ids sorted: L first); then the dice the results need.
    const { engine, s } = moved(users, { dice: [6, 6, 2, 5, 3, 3, 3, 3, 3, 3] });
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'uG5', directors: ['L'] } });
    const cs = checks(t.events).filter((c) => c.reason === 'FPF');
    expect(cs.find((c) => c.unit === 'L')?.outcome).toBe('broken');
    expect(t.events.some((e) => e.type === 'sk1.casualtyReduced' && (e.payload as { unit: string }).unit === 'g1')).toBe(true);
  });
  it('a tie affects both (A.9)', () => {
    const { engine, s } = moved(users, { dice: [6, 6, 4, 4, 3, 3, 3, 3, 3, 3] });
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'uG5', directors: ['L'] } });
    expect(t.events.some((e) => e.type === 'sk1.casualtyReduced' && (e.payload as { unit: string }).unit === 'g1')).toBe(true);
    expect(checks(t.events).find((c) => c.unit === 'L' && c.reason === 'FPF')?.outcome).not.toBe('broken');
  });
  it('the Starter Kit Casualty-Reduces every user (SK1 3.2.1)', () => {
    const { engine, s } = moved(users, { asl: false, dice: [6, 6, 3, 3, 3, 3, 3, 3] });
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'uG5', directors: ['L'] } });
    expect(t.events.some((e) => e.type === 'sk1.casualtyReduced' && (e.payload as { unit: string }).unit === 'g1')).toBe(true);
    expect(t.events.some((e) => e.type === 'asl.cower.marked')).toBe(false);
  });
});

describe('A8.3: SFF uses every usable MG/IFE or forfeits it for the rest of the Player Turn (barring FPF)', () => {
  const firstFired: PieceSpec[] = [
    { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uG4', tags: { fire: 'first' } },
    { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1' },
    { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g1' },
  ];
  it('a squad with two MG uses SFF with both and not its own FP (A7.353), or with its own FP and one MG', () => {
    const { engine, s } = moved(firstFired.map((p) => ({ ...p, tags: { fire: 'first' } })));
    expect(offered(engine, s)).toContainEqual(expect.objectContaining({ units: [], sw: ['lmg', 'mmg'] }));
    expect(offered(engine, s)).toContainEqual(expect.objectContaining({ units: ['g1'], sw: ['lmg'] }));
    expect(valid(engine, s, [], ['lmg', 'mmg'])).toBeNull();
    expect(valid(engine, s, ['g1'], ['lmg', 'mmg'])).toMatch(/squad firing two SW forfeits its own FP/);
    expect(valid(engine, s, ['g1'], ['mmg'])).toBeNull();
  });
  it('the weapons a SFF attack leaves out are marked Final Fire with their unit: FPF only from then on', () => {
    // 6+5 with the squad's own FP alone: no effect, so the Russian goes on to uG6... no: he stays adjacent in uG5, then
    // steps on; the squad and both its MG are Final Fire, so the MG may no longer fire as SFF and must fire as FPF.
    const { engine, s } = moved(firstFired, { dice: [6, 5, 5, 6, 5, 6, 5, 6] });
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'uG5' } });
    for (const id of ['g1', 'lmg', 'mmg']) expect(t.state.pieces[id]!.tags['fire']).toBe('final');
    const dfph = until(engine, t.state, 'DFPh', 'ru');
    expect(engine.validate(dfph, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uG5' }, side: 'ge', decisionId: engine.currentDecision(dfph)!.id } as never)).toMatch(/Final Fire/);
  });
});

describe('Across turns: a HS that used FPF with its LMG fires and moves normally in its own Player Turn', () => {
  it('the markers and any forfeit are gone and the HS may fire its own FP', () => {
    const { engine, s } = moved([
      { id: 'gh', def: 'ge.247', side: 'ge', hex: 'uG4', tags: { fire: 'final' } },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'gh', tags: { fire: 'final' } },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uG8' },
      // The Germans invoked No Quarter (A20.3): the broken Russian is not taken prisoner, which would leave the HS a Guard
      // over its capacity, barred from fire outside CC (A20.52).
    ], { dice: [3, 4, 5, 6, 5, 6, 5, 6], scenario: { ...RU_GE, ssr: [{ module: 'no-quarter', params: { side: 'ge' }, text: 'No Quarter' }] } });
    const t = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['lmg'], target: 'uG5' } });
    expect(t.state.pieces['lmg']!.tags['fire']).toBe('final');
    const n = until(engine, t.state, 'PFPh', 'ge');
    for (const id of ['gh', 'lmg']) for (const tag of ['fire', 'sffForfeit', 'ownFpForfeit']) expect(n.pieces[id]!.tags[tag]).toBeUndefined();
    const d = engine.currentDecision(n)!;
    expect(engine.validate(n, { type: 'fire', decl: { units: ['gh'], sw: [], target: 'uG8' }, side: 'ge', decisionId: d.id } as never)).toBeNull();
  });
});
