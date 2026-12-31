import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, immobileBowIllegal, piecesModule, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { phaseKey } from '../../src/asl/vehicleKills';
import { MOVE, moveState } from '../../src/sk1/moveState';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * D8.5: after the phase in which it became Immobile, a vehicle's bow-mounted weapons fire at a target in its own hex only
 * as Defensive First Fire, only at a unit entering the hex from within the VCA, and no more times than the MF/MP the unit
 * spent to enter. An immobilized T-34 (VCA toward yM3) in yM4; a German squad enters from yM3 (front) or yM5 (rear).
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries(['yM2', 'yM3', 'yM4', 'yM5', 'yM6'].map((h) => [h, { terrain: 'open' }]));
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const T34 = (tags: PieceSpec['tags'] = { immob: true }): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM4', tags: { vca: 0, ca: 0, ...tags } });
const bed = (pieces: PieceSpec[], phase = 'MPh', modules = ASL) => makeEngine({ scenario: GE_RU, modules, terrain: OPEN, startPhase: phase, pieces });
/** The German tank starts (the Russians pass on its start MP) and enters yM4. */
const enter = (engine: Engine, state: GameState) => {
  let s = play(engine, state, { type: 'vmove.start', vehicle: 'g' });
  for (let i = 0; i < 4 && engine.currentDecision(s)!.owner === 'ru'; i++) s = play(engine, s, { type: 'defPass' });
  return play(engine, s, { type: 'move.step', to: 'yM4' });
};
const bmgShot = (engine: Engine, s: GameState) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { type: 'defFire', decl: { units: [], sw: ['t34.bmg'], target: 'yM4' }, side: 'ru', decisionId: d.id } as never);
};

describe('D8.5 an Immobile vehicle’s bow weapons in its own hex', () => {
  it('a German tank entering from the front draws the BMG as Defensive First Fire, up to the 2 MP it spent to enter', () => {
    const { engine, state } = bed([T34(), { id: 'g', def: 'ge.pzivf2', side: 'ge', hex: 'yM3', tags: { vca: 3, ca: 3 } }]);
    const s = enter(engine, state);
    expect(engine.currentDecision(s)!.owner).toBe('ru');
    expect(immobileBowIllegal(engine.env(s), 't34.bmg', 'yM4', 'first')).toBeNull();
    expect(bmgShot(engine, s) ?? '').not.toMatch(/D8\.5/);
    // 1 MP for Open Ground and 1 for the vehicle there (D10.2): two shots, no more.
    const ms = moveState(engine.env(s))!;
    const once = { ...s, ext: { ...s.ext, [MOVE]: { ...ms, firedHere: { 't34.bmg': 1 } } } } as GameState;
    expect(immobileBowIllegal(engine.env(once), 't34.bmg', 'yM4', 'first')).toBeNull();
    const twice = { ...s, ext: { ...s.ext, [MOVE]: { ...ms, firedHere: { 't34.bmg': 2 } } } } as GameState;
    expect(immobileBowIllegal(engine.env(twice), 't34.bmg', 'yM4', 'first')).toMatch(/no more times than the 2 MF\/MP it spent to enter/);
  });

  it('refused from outside the VCA (the rear), outside Defensive First Fire, and at a unit that did not enter', () => {
    const rear = bed([T34(), { id: 'g', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0 } }]);
    const s = enter(rear.engine, rear.state);
    expect(immobileBowIllegal(rear.engine.env(s), 't34.bmg', 'yM4', 'first')).toMatch(/from within its VCA \(ASLRB D8\.5\)/);
    expect(bmgShot(rear.engine, s)).toMatch(/D8\.5|VCA|Covered Arc/);
    // Only bow-mounted weapons are limited: "its firing capabilities are unchanged" otherwise, so the turret's CMG may fire.
    expect(immobileBowIllegal(rear.engine.env(s), 't34.cmg', 'yM4', 'first')).toBeNull();
    expect(immobileBowIllegal(rear.engine.env(s), 't34.cmg', 'yM4', 'final')).toBeNull();
    const pf = bed([T34(), { id: 'g', def: 'ge.pzivf2', side: 'ge', hex: 'yM4', tags: { vca: 0, ca: 0 } }], 'DFPh');
    expect(immobileBowIllegal(pf.engine.env(pf.state), 't34.bmg', 'yM4', 'final')).toMatch(/only in Defensive First Fire/);
  });

  it('in the phase it became Immobile its own-hex fire is as before; the Starter Kit is unchanged', () => {
    const { engine, state } = bed([T34(), { id: 'g', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0 } }]);
    const now = { ...state, pieces: { ...state.pieces, t34: { ...state.pieces['t34']!, tags: { ...state.pieces['t34']!.tags, immobilePhase: phaseKey(engine.env(state)) } } } };
    const s = enter(engine, now);
    expect(immobileBowIllegal(engine.env(s), 't34.bmg', 'yM4', 'first')).toBeNull();
    const sk = bed([T34(), { id: 'g', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0 } }], 'MPh', SK);
    const t = enter(sk.engine, sk.state);
    expect(bmgShot(sk.engine, t) ?? '').not.toMatch(/D8\.5/);
  });
});

describe('D8.5 the phase it became Immobile', () => {
  it('a T-34 that bogs entering woods is marked for that phase only: the mark is gone at the end of its MPh, and in the next Player Turn the D8.5 limits apply', () => {
    const { engine, state } = makeEngine({ scenario: { ...GE_RU, firstSide: 'ru' }, modules: ASL, terrain: { yM5: { terrain: 'open' }, yM4: { terrain: 'woods' } }, startPhase: 'MPh', dice: [6, 6], pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }] });
    let s = play(engine, state, { type: 'vmove.start', vehicle: 't34' });
    s = act(engine, s, { type: 'move.step', to: 'yM4' }).state;
    expect(s.pieces['t34']!.tags['bog']).toBe('bogged');
    expect(s.pieces['t34']!.tags['immobilePhase']).toBe(phaseKey(engine.env(s)));
    for (let i = 0; i < 10 && s.phase === 'MPh'; i++) {
      const legal = engine.legalActions(s, engine.currentDecision(s)!.owner);
      s = act(engine, s, legal.find((a) => a.type === 'vmove.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    expect(s.phase).not.toBe('MPh');
    expect(s.pieces['t34']!.tags['immobilePhase']).toBeUndefined();
    expect(immobileBowIllegal(engine.env(s), 't34.bmg', 'yM4', 'final')).toMatch(/only in Defensive First Fire/);
  });
});
