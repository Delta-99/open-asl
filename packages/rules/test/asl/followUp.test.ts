import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, shotRefusal, shotsLeft, turnModule, type MoveState, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Defensive First Fire follow-up (ASLRB A8.14, A4.61, A7.83). Board u, Open Ground; two German 4-6-7s move from uQ5
 * into uQ6; Russian 4-4-7s in uQ9 and uR9 fire at them.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const RUSSIANS: PieceSpec[] = [
  { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ9' },
  { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uR9' },
];

function game(pieces: PieceSpec[], asl = true, russians = RUSSIANS, woods = false) {
  return makeEngine({ board: 'u', scenario: GE_RU, modules: asl ? ASL : SK, startPhase: 'MPh', pieces: [...pieces, ...russians], seed: 'follow-up', ...(woods ? { terrain: { uQ6: { terrain: 'woods' } } } : {}) });
}
type Result = { unit: string; explain?: { id: string }[] };
const results = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.fire.result').map((e) => e.payload as Result);
const ids = (r: Result | undefined) => (r?.explain ?? []).map((x) => x.id);

/** Two 4-6-7s Assault Move into uQ6; r1's attack (DR 4, FFMO: a 2MC) breaks `a` (DR 7 + 2) and `b` passes (DR 3 + 2; not an Original 2, which would add a Heat of Battle DR, ASLRB A15.1). */
function breakOne(engine: Engine, state: GameState) {
  let s = act(engine, state, { type: 'move.start', units: ['a', 'b'], assault: true }).state;
  s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
  engine.forceDice(2, 2, 4, 3, 1, 2);
  s = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ6' } }).state;
  expect(s.pieces['a']!.tags['broken']).toBe(true);
  expect(s.pieces['b']!.tags['broken']).toBeUndefined();
  return s;
}

describe('A8.14, A4.61: a unit broken while Assault Moving takes FFNAM on its own', () => {
  const pieces: PieceSpec[] = [
    { id: 'a', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'b', def: 'ge.467', side: 'ge', hex: 'uQ5' },
  ];

  it('the follow-up attack gives the broken 4-6-7 -1 FFNAM, its Assault Moving stackmate none', () => {
    const { engine, state } = game(pieces);
    const s = breakOne(engine, state);
    engine.forceDice(6, 6);
    const t = act(engine, s, { type: 'defFire', decl: { units: ['r2'], sw: [], target: 'uQ6' } });
    const res = results(t.events);
    expect(ids(res.find((r) => r.unit === 'a'))).toContain('sk1.drm.broken-assault');
    expect(ids(res.find((r) => r.unit === 'b'))).not.toContain('sk1.drm.broken-assault');
  });

  it('the Starter Kit alike: "is subject to the -1 FFNAM DRM for the remainder of its MPh" (SK1 3.3.1)', () => {
    const { engine, state } = game(pieces, false);
    const s = breakOne(engine, state);
    engine.forceDice(6, 6);
    const t = act(engine, s, { type: 'defFire', decl: { units: ['r2'], sw: [], target: 'uQ6' } });
    const res = results(t.events);
    expect(ids(res.find((r) => r.unit === 'a'))).toContain('sk1.drm.broken-assault');
    expect(ids(res.find((r) => r.unit === 'b'))).not.toContain('sk1.drm.broken-assault');
  });
});

describe('A7.83, A8.1: units left behind broken are no longer targets once a stackmate moves on', () => {
  it('a 4-6-7 broken in uQ6: its stackmate moves on to uQ7 and uQ6 may no longer be fired at; the broken squad routs in the RtPh', () => {
    const { engine, state } = game([
      { id: 'a', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      { id: 'b', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    ]);
    let s = act(engine, state, { type: 'move.start', units: ['a', 'b'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
    // DR 5 with FFNAM and FFMO: 3 on the 4 column, a 2MC; a fails (7 + 2), b passes (2 + 2).
    engine.forceDice(3, 2, 4, 3, 1, 1);
    s = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ6' } }).state;
    expect(s.pieces['a']!.tags['broken']).toBe(true);
    // Still a target while b is in its Location.
    const d0 = engine.currentDecision(s)!;
    expect(engine.validate(s, { side: 'ru', decisionId: d0.id, type: 'defFire', decl: { units: ['r2'], sw: [], target: 'uQ6' } } as never)).toBeNull();
    s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ7' }).state;
    const d = engine.currentDecision(s)!;
    expect(d.owner).toBe('ru');
    expect(engine.validate(s, { side: 'ru', decisionId: d.id, type: 'defFire', decl: { units: ['r2'], sw: [], target: 'uQ6' } } as never)).toMatch(/moving stack/);
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'defFire' && JSON.stringify(x).includes('"target":"uQ6"'))).toBe(false);
    for (let i = 0; i < 60 && s.phase !== 'RtPh'; i++) {
      const dd = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, dd.owner);
      s = act(engine, s, legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!).state;
    }
    expect(s.phase).toBe('RtPh');
    expect(s.pieces['a']!.tags['broken']).toBe(true);
    expect(s.ext['sk1.move']).toBeUndefined();
  });
});

describe('A8.3, A8.14: shots not taken at an earlier expenditure lapse (Q&A to A8.1, A8.14 & C6.17)', () => {
  const russians: PieceSpec[] = [
    { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ9' },
    { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'r1' },
  ];
  /** A 4-6-7 enters the woods of uQ6 (2 MF) unfired upon, then spends 1 MF to Recover the LMG there; the MMG fires and keeps ROF. */
  const recover = (asl: boolean) => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', hex: 'uQ6' }], asl, russians, true);
    let s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
    s = act(engine, s, { type: 'defPass' }).state;
    engine.forceDice(1);
    s = act(engine, s, { type: 'move.recover', unit: 'g', sw: 'lmg' }).state;
    expect(s.pieces['lmg']!.loc).toEqual({ kind: 'held', by: 'g' });
    // DR 7 (+1 woods, -1 FFNAM): no effect; colored 1 keeps the MMG's ROF.
    engine.forceDice(6, 1);
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uQ6' } }).state;
    expect(s.pieces['mmg']!.tags['fire']).toBeUndefined();
    const env = engine.env(s);
    return { engine, s, again: shotRefusal(env, moveState(env)!, 'mmg') };
  };

  it('full ASL: the MMG that kept ROF fires once at the 1-MF Recovery, not three times; no First Fire is offered again', () => {
    const { engine, s, again } = recover(true);
    expect(again).toMatch(/fired on this expenditure's MF already \(SK1 3\.3\.1; ASLRB A8\.3, A8\.14\)/);
    expect(engine.currentDecision(s)!.kind).not.toBe('firstFire');
  });

  it('the Starter Kit alike: fire "must be resolved before the moving unit or stack ... expends another MF" (SK1 3.3.1)', () => {
    const { engine, s, again } = recover(false);
    expect(again).toMatch(/fired on this expenditure's MF already \(SK1 3\.3\.1/);
    expect(engine.currentDecision(s)!.kind).not.toBe('firstFire');
  });

  it('a 2-MF woods entry may be attacked twice by one unit, the second time as Subsequent First Fire (A8.3)', () => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }], true, [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ9' }], true);
    let s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
    engine.forceDice(6, 5);
    s = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ6' } }).state;
    expect(s.pieces['r1']!.tags['fire']).toBe('first');
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { side: 'ru', decisionId: d.id, type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ6' } } as never)).toBeNull();
    engine.forceDice(6, 5);
    s = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ6' } }).state;
    expect(s.pieces['r1']!.tags['fire']).toBe('final');
    const d2 = engine.currentDecision(s);
    if (d2?.owner === 'ru') expect(engine.validate(s, { side: 'ru', decisionId: d2.id, type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ6' } } as never)).toMatch(/fire again|already/);
  });

  it('FRD: 1½ MP spent in a hex allow one attack per weapon, in full ASL and the Starter Kit alike; ½ MF still one', () => {
    const ms = { hex: 'uQ6', mfHere: 1.5, firedHere: {}, trail: [{ hex: 'uQ6', mp: 1.5 }] } as unknown as MoveState;
    for (const g of [game([], true), game([], false)]) {
      const env = g.engine.env(g.state);
      expect(shotsLeft(env, ms, 'x')).toBe(1);
      expect(shotsLeft(env, { ...ms, firedHere: { x: 1 } }, 'x')).toBe(0);
      expect(shotsLeft(env, { ...ms, mfHere: 0.5, trail: [{ hex: 'uQ6', mp: 0.5 }] } as MoveState, 'x')).toBe(1);
    }
  });

  it('the Starter Kit: a squad that spent 1½ MF entering grain is not attacked twice by the same firer, only by another (SK1 3.3.1)', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: SK, startPhase: 'MPh', pieces: [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }, ...RUSSIANS], seed: 'follow-up', terrain: { uQ6: { terrain: 'grain' } } });
    let s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
    expect(moveState(engine.env(s))!.mfHere).toBe(1.5);
    engine.forceDice(6, 5);
    s = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ6' } }).state;
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe('firstFire');
    expect(engine.validate(s, { side: 'ru', decisionId: d.id, type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ6' } } as never)).toMatch(/fire again|already/);
    expect(engine.validate(s, { side: 'ru', decisionId: d.id, type: 'defFire', decl: { units: ['r2'], sw: [], target: 'uQ6' } } as never)).toBeNull();
    engine.forceDice(6, 5);
    s = act(engine, s, { type: 'defFire', decl: { units: ['r2'], sw: [], target: 'uQ6' } }).state;
    expect(engine.currentDecision(s)!.kind).not.toBe('firstFire');
    // The next MF in a new hex: r1 may attack again there as Subsequent First Fire.
    s = act(engine, s, { type: 'move.step', to: 'uQ7' }).state;
    const d2 = engine.currentDecision(s)!;
    expect(d2.kind).toBe('firstFire');
    expect(engine.validate(s, { side: 'ru', decisionId: d2.id, type: 'defFire', decl: { units: ['r1'], sw: [], target: 'uQ7' } } as never)).toBeNull();
  });
});
