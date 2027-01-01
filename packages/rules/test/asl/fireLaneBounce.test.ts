import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, fireLanes, laneState, moveState, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A stack forced back by a concealed enemy unit (ASLRB A12.15: it "expends the MF ... in the Location it occupied") into a
 * Location two Fire Lanes cross: their owner orders their attacks there (A9.222), as on any expenditure, before First Fire;
 * the mover gets the phase back only after that. Board u, Open Ground: lane A from the MMG in K5 down column K, lane B from
 * the LMG in N9 along N9-M9-L8-K8-J7; a Russian squad in K8 and a concealed German squad in L7, ADJACENT to it.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
// Every attack DR 6+4: no effect.
const NO_EFFECT = Array(120).fill([6, 4]).flat();
const PIECES: PieceSpec[] = [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
  { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
  { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uN9' },
  { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g2' },
  { id: 'gc', def: 'ge.467', side: 'ge', hex: 'uL7', tags: { concealed: true } },
  { id: 'cz1', def: CZ_DEF_ID, side: 'ge', hex: 'uL7' },
  { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uK10' },
  { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uL9' },
  { id: 'r3', def: 'ru.447', side: 'ru', hex: 'uK8' },
];

const passAll = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const kinds = (s: GameState) => s.decisions.map((d) => d.kind);

/** Lanes A and B laid as r1 and r2 move; r3, in K8 from the start, then starts to move. */
function inK8() {
  const { engine, state } = makeEngine({ board: 'u', scenario: RU_GE, modules: ASL, startPhase: 'MPh', pieces: PIECES, dice: NO_EFFECT, counters: { [CZ_DEF_ID]: CZ_DEF } });
  let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'uK9' }).state;
  s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK9', fireLane: ['mmg'] } }).state;
  s = act(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' }).state;
  s = passAll(engine, s);
  s = act(engine, s, { type: 'move.end' }).state;
  s = passAll(engine, s);
  s = act(engine, s, { type: 'move.start', units: ['r2'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'uL8' }).state;
  s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['lmg'], target: 'uL8', fireLane: ['lmg'] } }).state;
  s = act(engine, s, { type: 'fireLane.place', mg: 'lmg', grain: 'hex', to: 'uJ7' }).state;
  s = passAll(engine, s);
  s = act(engine, s, { type: 'move.end' }).state;
  s = passAll(engine, s);
  expect(fireLanes(engine.env(s)).map((l) => [l.id, l.locs.some((x) => x.loc === 'uK8')])).toEqual([['A', true], ['B', true]]);
  s = act(engine, s, { type: 'move.start', units: ['r3'] }).state;
  expect(kinds(s)).toEqual(['phase']);
  return { engine, s };
}

describe('A12.15 forced back into crossing Fire Lanes (A9.222)', () => {
  it('the lanes\' owner orders them before the mover is asked again; then First Fire, then the mover', () => {
    const { engine, s: s0 } = inK8();
    const s = act(engine, s0, { type: 'move.step', to: 'uL7' }).state;
    expect(s.pieces['r3']!.loc).toMatchObject({ kind: 'hex', hex: 'uK8' });
    // The order is the decision now, with nothing pushed above it.
    expect(kinds(s)).toEqual(['fireLaneOrder']);
    let t = act(engine, s, { type: 'fireLane.next', lane: 'B' }).state;
    expect(laneState(engine.env(t)).order).toBeUndefined();
    t = passAll(engine, t);
    expect(kinds(t)).toEqual(['phase']);
    expect(engine.currentDecision(t)!.owner).toBe('ru');
    expect(moveState(engine.env(t))).toBeFalsy();
  });

  it('across turns: the MPh ends and the German Player Turn begins with no decision left over; the units fire and move', () => {
    const { engine, s: s0 } = inK8();
    let s = act(engine, s0, { type: 'move.step', to: 'uL7' }).state;
    s = passAll(engine, act(engine, s, { type: 'fireLane.next', lane: 'B' }).state);
    for (let i = 0; i < 40 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      expect(d.kind).not.toBe('fireLaneOrder');
      const legal = engine.legalActions(s, d.owner);
      expect(legal.length).toBeGreaterThan(0);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => a.type.endsWith('Done') || a.type.endsWith('.done')) ?? legal[0]!).state;
    }
    expect(s).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    expect(kinds(s)).toEqual(['phase']);
    expect(fireLanes(engine.env(s))).toEqual([]);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'fire.opportunity' || a.type === 'fire')).toBe(true);
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start')).toBe(true);
  });
});
