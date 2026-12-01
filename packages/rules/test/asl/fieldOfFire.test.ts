import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { arcsFor, aslCoreModules, piecesModule, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Field of Fire (ASLRB A9.21): "if a SW MMG/HMG in a woods/rubble/building hex fires and is entitled to another shot, it may
 * continue to fire during that phase only inside the CA of the prior shot (which ... includes the MG's own Location"; up or down
 * a stairwell "subsequent shots during that phase (other than vs its own Location) are limited to the same direction"; the
 * fixed CA of a MG "whose operator was pinned in the PFPh/MPh" lasts to the end of the DFPh. Board u: K5 is a stone Two Story
 * House hex (level 1, inherent stairwell), the rest Open Ground; K3 lies north of K5, K8 south.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const TERRAIN: Record<string, HexTerrainSpec> = {
  uK5: { terrain: 'building-stone', buildingId: 'u-T1', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 },
};
const game = (pieces: PieceSpec[], startPhase = 'PFPh', dice: number[] = [], modules = ASL, first = 'ge') =>
  makeEngine({ board: 'u', terrain: TERRAIN, scenario: { ...GE_RU, firstSide: first }, modules, startPhase, pieces, dice });
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const fire = (sw: string[], target: string, extra: Record<string, unknown> = {}, units: string[] = []) => ({ type: 'fire', decl: { units, sw, target, ...extra } });
const mmgIn = (hex: string, extra: PieceSpec[] = []): PieceSpec[] => [
  { id: 'g', def: 'ge.467', side: 'ge', hex },
  { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
  { id: 'n', def: 'ru.447', side: 'ru', hex: 'uK3' },
  { id: 's', def: 'ru.447', side: 'ru', hex: 'uK8' },
  ...extra,
];
/** Ends phases (passing interrupts) until `phase` of `attacker`'s Player Turn. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 200 && !(s.phase === phase && s.attacker === attacker && s !== s0); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ?? legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

describe('Field of Fire (ASLRB A9.21)', () => {
  it('a MMG in a building that kept ROF fires again only inside the arc of its first shot', () => {
    // Colored dr 1 ≤ ROF 2: ROF kept.
    const { engine, state } = game(mmgIn('uK5'), 'PFPh', [3, 1, 6, 6]);
    const s = act(engine, state, fire(['mmg'], 'uK3')).state;
    expect(s.pieces['mmg']!.tags['mgCa']).toBe(arcsFor(engine.env(s), 'uK5', 'uK3')[0]);
    expect(check(engine, s, fire(['mmg'], 'uK8'))).toMatch(/Covered Arc of its earlier shot/);
    expect(engine.legalActions(s, 'ge').some((a) => (a['decl'] as { sw?: string[]; target?: string } | undefined)?.target === 'uK8' && (a['decl'] as { sw: string[] }).sw.includes('mmg'))).toBe(false);
    expect(check(engine, s, fire(['mmg'], 'uK3'))).toBeNull();
    // The squad's own FP is not held to it.
    expect(check(engine, s, fire([], 'uK8', {}, ['g']))).toBeNull();
  });

  it('outside woods, rubble or buildings a MMG is never held to an arc; a LMG never is', () => {
    const open = game(mmgIn('uK6'), 'PFPh', [3, 1]);
    const s = act(open.engine, open.state, fire(['mmg'], 'uK3')).state;
    expect(s.pieces['mmg']!.tags['mgCa']).toBeUndefined();
    expect(check(open.engine, s, fire(['mmg'], 'uK8'))).toBeNull();
    const lmg = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' }, { id: 'n', def: 'ru.447', side: 'ru', hex: 'uK3' }, { id: 's', def: 'ru.447', side: 'ru', hex: 'uK8' }], 'PFPh', [3, 1]);
    const t = act(lmg.engine, lmg.state, fire(['lmg'], 'uK3')).state;
    expect(t.pieces['lmg']!.tags['mgCa']).toBeUndefined();
  });

  it('the firer may name an arc containing the target, never one that misses it', () => {
    const { engine, state } = game(mmgIn('uK5'), 'PFPh', [3, 1]);
    const arcs = arcsFor(engine.env(state), 'uK5', 'uK3');
    expect(check(engine, state, fire(['mmg'], 'uK3', { mgCa: { mmg: arcs[arcs.length - 1] } }))).toBeNull();
    const miss = [0, 1, 2, 3, 4, 5].find((k) => !arcs.includes(k))!;
    expect(check(engine, state, fire(['mmg'], 'uK3', { mgCa: { mmg: miss } }))).toMatch(/does not contain/);
  });

  it('up the stairwell: later shots only up (or into its own Location)', () => {
    const { engine, state } = game(mmgIn('uK5', [{ id: 'up', def: 'ru.447', side: 'ru', hex: 'uK5', level: 1 }]), 'PFPh', [3, 1, 6, 6]);
    const s = act(engine, state, fire(['mmg'], 'uK5:1')).state;
    expect(s.pieces['mmg']!.tags['mgCa']).toBe('up');
    expect(check(engine, s, fire(['mmg'], 'uK3'))).toMatch(/Covered Arc/);
  });

  it('Subsequent First Fire after losing ROF only inside the arc (the A9.2 EX); a Snap Shot needing a change is refused (A8.15)', () => {
    // Russian MPh: the German MMG in K5 First Fires at a squad entering K3, losing ROF (colored 6).
    const pieces: PieceSpec[] = [
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
      { id: 'n', def: 'ru.447', side: 'ru', hex: 'uK2' },
      { id: 's', def: 'ru.447', side: 'ru', hex: 'uK9' },
    ];
    const { engine, state } = game(pieces, 'MPh', [3, 6, 6, 6], ASL, 'ru');
    let s = act(engine, state, { type: 'move.start', units: ['n'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uK3' }).state;
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK3' } }).state;
    expect(s.pieces['mmg']!.tags['mgCa']).toBeDefined();
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.start', units: ['s'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    expect(check(engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK8' } })).toMatch(/Covered Arc/);
    expect(check(engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK8', snap: ['uK8', 'uK9'] } })).toMatch(/Covered Arc/);
  });

  it('across phases: free again in the DFPh; a pinned operator keeps it to the end of the DFPh; gone next Player Turn', () => {
    const { engine, state } = game(mmgIn('uK5'), 'PFPh', [3, 1]);
    let s = act(engine, state, fire(['mmg'], 'uK3')).state;
    s = until(engine, s, 'MPh', 'ge');
    expect(s.pieces['mmg']!.tags['mgCa']).toBeUndefined();
    // Pinned: kept through the MPh and to the DFPh's end.
    const p = game(mmgIn('uK5'), 'PFPh', [3, 1]);
    let t = act(p.engine, p.state, fire(['mmg'], 'uK3')).state;
    t = { ...t, pieces: { ...t.pieces, g: { ...t.pieces['g']!, tags: { ...t.pieces['g']!.tags, pinned: true } } } };
    t = until(p.engine, t, 'DFPh', 'ge');
    expect(t.pieces['mmg']!.tags['mgCa']).toBeDefined();
    t = until(p.engine, t, 'RPh', 'ru');
    expect(t.pieces['mmg']!.tags['mgCa']).toBeUndefined();
  });

  it('the Starter Kit has no Field of Fire', () => {
    const { engine, state } = game(mmgIn('uK5'), 'PFPh', [3, 1], SK);
    const s = act(engine, state, fire(['mmg'], 'uK3')).state;
    expect(s.pieces['mmg']!.tags['mgCa']).toBeUndefined();
    expect(check(engine, s, fire(['mmg'], 'uK8'))).toBeNull();
  });
});
