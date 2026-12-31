import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * D14.32: "All rules for Defensive/Bounding First Fire treat all units moving during an Impulse as a single stack", so a
 * DEFENDER unit or weapon attacks an Impulse's units at most once per MF/MP of the Impulse, whichever Location it fires at
 * (A8.3; the D14.22 EX 2: "could not fire again ... since they expended their 1 MP simultaneously"; the D14.33 EX).
 * A Human Wave of six 4-4-7 and an 8-1 in uE3, uE4, uE5 (board u, Open Ground) steps one hex each: a 1 MF Impulse. A German MMG
 * (with its squad) keeps its ROF on its shot at one Location; it may not attack another Location of the same Impulse.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const CHAIN: PieceSpec[] = [
  { id: 'l', def: 'ru.L81', side: 'ru', hex: 'uE4' },
  { id: 'a1', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'b1', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'c1', def: 'ru.447', side: 'ru', hex: 'uE5' },
  { id: 'a2', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'b2', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'c2', def: 'ru.447', side: 'ru', hex: 'uE5' },
];
const GE: PieceSpec[] = [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uI4' },
  { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
];
const mmgShots = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'defFire' && (a['decl'] as { sw: string[] }).sw.includes('mmg'));

describe('ASLRB D14.32 an Impulse\'s units are one stack for First Fire', () => {
  it('a MMG that kept its ROF on one HW Location of a 1 MF Impulse is not offered against another Location of that Impulse', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: { ...RU_VS_GE, turns: 3 }, modules: ASL, startPhase: 'MPh', seed: 'hw', pieces: [...CHAIN, ...GE] });
    let s = act(engine, state, { type: 'hw.declare', leader: 'l', units: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'l'], target: 'uI4', grain: 'a10' }).state;
    for (const [u, to] of [['a1', 'uF2'], ['a2', 'uF2'], ['b1', 'uF3'], ['b2', 'uF3'], ['c1', 'uF4'], ['c2', 'uF4'], ['l', 'uF3']] as const) s = act(engine, s, { type: 'hw.step', unit: u, to, kind: 'forward' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const first = moveState(engine.env(s))!.hex;
    const shot = mmgShots(engine, s).find((a) => { const d = a['decl'] as { units: string[]; target: string; spray?: string }; return d.target === first && Object.keys(d).length === 3; })!;
    expect(shot).toBeTruthy();
    // A 9: no effect; the colored 1 keeps the MMG's ROF.
    engine.forceDice(1, 8);
    const rr = act(engine, s, shot as never);
    s = rr.state;
    // The other Locations' windows: the MMG has had its one attack of this MF.
    for (let i = 0; i < 6 && engine.currentDecision(s)?.kind === 'firstFire'; i++) {
      if (moveState(engine.env(s))!.hex !== first) expect(mmgShots(engine, s)).toEqual([]);
      s = act(engine, s, { type: 'defPass' } as never).state;
    }
  });
});
