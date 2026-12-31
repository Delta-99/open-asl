import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, playerTurnLeftovers, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The timing of Defensive First Fire (ASLRB A8.11) and the A8.14 Q&A cases, in full ASL. Infantry has no facing: A8.11 is
 * the rule that each MF/MP expenditure is the DEFENDER's chance, before the mover leaves its Location (or an AFV changes its
 * Target Facing), with no step taken back.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

const play = (engine: Engine, state: GameState, ...actions: (Omit<Action, 'decisionId' | 'side'> & { side?: string })[]) => {
  let s = state;
  for (const a of actions) s = act(engine, s, a).state;
  return s;
};
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};

describe('A8.11: Defensive First Fire before the mover leaves, or before an AFV changes its Target Facing', () => {
  it('the DEFENDER is asked after the start MP and again after the VCA change, both in the same hex', () => {
    const pieces: PieceSpec[] = [
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } },
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yM8' },
      { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 3 } },
    ];
    const { engine, state } = makeEngine({ pieces, scenario: RU_GE, modules: ASL, startPhase: 'MPh' });
    let s = play(engine, state, { type: 'vmove.start', vehicle: 't34' });
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defFire.ordnance')).toBe(true);
    s = play(engine, s, { type: 'defPass' });
    s = play(engine, s, { type: 'vmove.turn', vca: 1 });
    expect(s.pieces['t34']!.loc).toEqual({ kind: 'hex', hex: 'yM5' });
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defFire.ordnance')).toBe(true);
  });
});

describe('ASLRB D2.11: each hexspine of a VCA change is announced, the DEFENDER may fire after each', () => {
  const tankVsGun = (modules: RuleModule[]) => {
    const pieces: PieceSpec[] = [
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } },
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yM8' },
      { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 3 } },
    ];
    const { engine, state } = makeEngine({ pieces, scenario: RU_GE, modules, startPhase: 'MPh', dice: Array(400).fill(6) });
    return { engine, s: play(engine, state, { type: 'vmove.start', vehicle: 't34' }, { type: 'defPass' }) };
  };
  const vca = (s: GameState) => s.pieces['t34']!.tags['vca'];

  it('a two-hexspine change: First Fire after each hexspine, neither a moving target; the Starter Kit spends it at once', () => {
    const { engine, s: s0 } = tankVsGun(ASL);
    let s = play(engine, s0, { type: 'vmove.turn', vca: 2 });
    expect(vca(s)).toBe(1);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(s.pieces['t34']!.tags['movingTarget']).toBeUndefined();
    s = play(engine, s, { type: 'defPass' });
    expect(vca(s)).toBe(2);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(s.pieces['t34']!.tags['movingTarget']).toBeUndefined();
    s = play(engine, s, { type: 'defPass' });
    expect(engine.currentDecision(s)?.owner).toBe('ru');
    expect(moveState(engine.env(s))!.spent['t34']).toBe(3);
    expect(moveState(engine.env(s))!.vehicle!.turnTo).toBeUndefined();
    // Into the next Player Turn: the tank stops, and moves again then; nothing left over.
    s = play(engine, s, { type: 'vmove.stop' }, { type: 'defPass' });
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = play(engine, s, { type: 'vmove.start', vehicle: 't34' });
    expect(moveState(engine.env(s))!.spent['t34']).toBe(1);
    const sk = tankVsGun([piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules]);
    expect(vca(play(sk.engine, sk.s, { type: 'vmove.turn', vca: 2 }))).toBe(2);
  });

  it('a shot after the first hexspine leaves the rest of the change to the mover', () => {
    const { engine, s: s0 } = tankVsGun(ASL);
    let s = play(engine, s0, { type: 'vmove.turn', vca: 2 });
    const shot = engine.legalActions(s, 'ge').find((a) => a.type === 'defFire.ordnance')!;
    expect(shot).toBeDefined();
    s = engine.submit(s, { ...shot, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = play(engine, s, { type: 'defPass', side: 'ge' });
    expect(vca(s)).toBe(1);
    expect(engine.currentDecision(s)?.owner).toBe('ru');
    expect(moveState(engine.env(s))!.vehicle!.turnTo).toBeUndefined();
    expect(moveState(engine.env(s))!.spent['t34']).toBe(2);
  });
});

describe('A8.11: no step is taken back', () => {
  it('once a MF is spent the stack cannot be returned to where it was', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', pieces: [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }] });
    let s = play(engine, state, { type: 'move.start', units: ['g'] });
    expect(check(engine, s, { type: 'move.cancel' })).toBeNull();
    s = play(engine, s, { type: 'move.step', to: 'uQ6' }, { type: 'defPass' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.cancel')).toBe(false);
    expect(check(engine, s, { type: 'move.cancel' })).not.toBeNull();
    expect(moveState(engine.env(s))!.hex).toBe('uQ6');
  });
});

describe('A8.14 Q&A cases', () => {
  const pieces: PieceSpec[] = [
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uQ9' },
    { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uR9' },
    { id: 'r3', def: 'ru.447', side: 'ru', hex: 'uP9' },
    { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r3' },
    { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'r3' },
  ];
  const entered = () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', pieces, seed: 'a814' });
    const s = play(engine, state, { type: 'move.start', units: ['g'] }, { type: 'move.step', to: 'uQ6' });
    return { engine, s };
  };

  it("the order of the DEFENDER's attacks is his ([An93b; An96]): r1 then r2, or r2 then r1", () => {
    for (const [first, second] of [['r1', 'r2'], ['r2', 'r1']] as const) {
      const { engine, s } = entered();
      engine.forceDice(6, 5);
      const t = play(engine, s, { type: 'defFire', decl: { units: [first], sw: [], target: 'uQ6' } });
      expect(check(engine, t, { type: 'defFire', decl: { units: [second], sw: [], target: 'uQ6' } })).toBeNull();
    }
  });

  it('two MGs of one squad on one expenditure are a Mandatory Fire Group: not one after the other (A7.55; [K33] asks it only of weapons not so bound)', () => {
    const { engine, s } = entered();
    engine.forceDice(6, 5);
    const t = play(engine, s, { type: 'defFire', decl: { units: [], sw: ['lmg'], target: 'uQ6' } });
    expect(check(engine, t, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uQ6' } })).toMatch(/already fired at this st/);
  });

  it('a squad fires its BAZ and then its inherent FP on one expenditure ([K33]: "Yes to both")', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: RU_GE,
      modules: ASL,
      startPhase: 'MPh',
      terrain: { uQ8: { terrain: 'building-stone', buildingId: 'u-Q8' } },
      seed: 'a814b',
      pieces: [
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
        { id: 'baz', def: 'ge.BAZ43', side: 'ge', heldBy: 'g' },
      ],
    });
    const s = play(engine, state, { type: 'move.start', units: ['r'] }, { type: 'move.step', to: 'uQ8' });
    engine.forceDice(5, 4);
    const t = play(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'baz', target: 'uQ8', targetType: 'ITT' } });
    if (t.pieces['r']?.loc.kind === 'hex' && engine.currentDecision(t)?.kind === 'firstFire') expect(check(engine, t, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'uQ8' } })).toBeNull();
    else expect.fail('the Russian squad should still be a target');
  });
});
