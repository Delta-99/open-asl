import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, fireLanes, moveState, piecesModule, redactState, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Fire Lanes' owner orders their attacks (ASLRB A9.222) where the mover is a concealed stack he may not see (A12.1):
 * lanes A (the MMG in K5 down column K) and B (the LMG in N9 along N9-M9-L8-K8-J7) cross in K8, brush; a concealed Russian
 * squad enters it by Assault Movement and stays concealed. The owner's view of the move shows no units, and the lanes the
 * decision names are still his choices there.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const NO_EFFECT = Array(120).fill([6, 4]).flat();
const passAll = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
function crossing(r3: Partial<PieceSpec>) {
  const { engine, state } = makeEngine({ board: 'u', terrain: { uK8: { terrain: 'brush' } }, scenario: RU_GE, modules: ASL, startPhase: 'MPh', dice: NO_EFFECT, counters: { [CZ_DEF_ID]: CZ_DEF }, pieces: [
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
    { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uN9' },
    { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g2' },
    { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uK10' },
    { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uL9' },
    { id: 'r3', def: 'ru.447', side: 'ru', hex: 'uJ8', ...r3 } as PieceSpec,
  ] });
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
  s = act(engine, s, { type: 'move.start', units: ['r3'], assault: true }).state;
  return { engine, s };
}
const ids = (acts: { type: string; lane?: unknown }[]) => acts.map((a) => [a.type, a.lane]);

describe('ASLRB A9.222: the lane order with a mover the owner may not see', () => {
  it("the owner's view offers the lanes the decision names, and the rules take his answer", () => {
    const { engine, s } = crossing({ tags: { concealed: true } });
    const st = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
    const d = engine.currentDecision(st)!;
    expect(d).toMatchObject({ kind: 'fireLaneOrder', owner: 'ge', data: { lanes: ['A', 'B'] } });
    expect(st.pieces['r3']!.tags['concealed']).toBe(true);
    const view = redactState(engine, st, 'ge');
    expect(moveState(engine.env(view))?.units).toEqual([]);
    expect(ids(engine.legalActions(view, 'ge') as never)).toEqual([['fireLane.next', 'A'], ['fireLane.next', 'B']]);
    expect(engine.validate(view, { type: 'fireLane.next', lane: 'B', side: 'ge', decisionId: d.id } as never)).toBeNull();
    expect(engine.validate(view, { type: 'fireLane.next', lane: 'C', side: 'ge', decisionId: d.id } as never)).toMatch(/does not attack here/);
    // The full position agrees.
    expect(ids(engine.legalActions(st, 'ge') as never)).toEqual([['fireLane.next', 'A'], ['fireLane.next', 'B']]);
  });

  it('across turns: B then A attack, the move goes on, and next Player Turn the Germans fire and the lanes are gone', () => {
    const { engine, s } = crossing({ tags: { concealed: true } });
    let st = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
    st = act(engine, st, { type: 'fireLane.next', lane: 'B' }).state;
    expect(engine.currentDecision(st)?.kind).not.toBe('fireLaneOrder');
    for (let i = 0; i < 400 && !(st.attacker === 'ge' && st.phase === 'PFPh' && engine.currentDecision(st)?.kind === 'phase'); i++) {
      const dd = engine.currentDecision(st)!;
      const legal = engine.legalActions(st, dd.owner);
      expect(legal.length).toBeGreaterThan(0);
      const x = legal.find((y) => y.type === 'defPass') ?? legal.find((y) => y.type === 'move.end') ?? legal.find((y) => y.type === 'endPhase') ?? legal[0]!;
      st = act(engine, st, x).state;
    }
    expect(st).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    expect(fireLanes(engine.env(st))).toEqual([]);
    expect(engine.legalActions(st, 'ge').some((a) => a.type === 'fire')).toBe(true);
  });
});
