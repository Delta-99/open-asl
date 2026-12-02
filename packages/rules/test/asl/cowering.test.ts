import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Cowering (ASLRB A7.9, A9.12, A25.45, A1.123, A19.33). Board u Open Ground: the firers in uG4, the target two hexes away
 * in uG6. The fixture IFT: 8 FP is the 8 column, cowering one column lower is the 6.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const BR_GE: Partial<ScenarioDef> = { firstSide: 'br', sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = {
  'br.447': { id: 'br.447', nationality: 'br', kind: 'squad', quality: '2', fp: 4, range: 4, morale: 7, brokenMorale: 6, selfRally: false, assaultFire: false, elrExempt: false } as CounterDef,
  'br.436': { id: 'br.436', nationality: 'br', kind: 'squad', quality: 'G', fp: 4, range: 3, morale: 6, brokenMorale: 6, selfRally: false, assaultFire: false, elrExempt: false } as CounterDef,
};

function game(pieces: PieceSpec[], opts: { asl?: boolean; scenario?: Partial<ScenarioDef>; dice?: number[]; startPhase?: string } = {}) {
  return makeEngine({ board: 'u', scenario: opts.scenario ?? GE_RU, modules: opts.asl === false ? SK : ASL, startPhase: opts.startPhase ?? 'PFPh', pieces, counters: COUNTERS, ...(opts.dice ? { dice: opts.dice } : {}) });
}
const fire = (units: string[], sw: string[], target: string, extra: Record<string, unknown> = {}) => ({ type: 'fire', decl: { units, sw, target, ...extra } });
type Attack = { cowered: boolean; cowerShift?: number; column: number | null; fp: number };
const attackOf = (events: GameEvent[]) => events.find((e) => e.type === 'sk1.fire.attack')!.payload as Attack;
const cowerEvent = (events: GameEvent[]) => events.find((e) => e.type === 'asl.cower.marked')?.payload as { units: string[]; sw: string[]; among: string[] } | undefined;
const rof = (events: GameEvent[]) => events.find((e) => e.type === 'sk1.fire.rof')?.payload as { kept: { sw: string }[]; lost: { sw: string; why: string }[] } | undefined;
/** Ends phases (passing every interrupt) until `phase` of `attacker`'s Player Turn. */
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
      legal.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('move') && !x.type.startsWith('advance.') && x.type !== 'defFire') ??
      legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

const britishFg = (second: string): PieceSpec[] => [
  { id: 'b1', def: 'br.458', side: 'br', hex: 'uG4' },
  { id: 'b2', def: second, side: 'br', hex: 'uG4' },
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG6' },
];

describe('A25.45: British Elite and 1st Line units are immune to Cowering', () => {
  it('a FG of an immune 4-5-8 and a 2nd Line 4-4-7 cowers, and only the 4-4-7 is marked (A7.9 Random Selection among the non-immune)', () => {
    const { engine, state } = game(britishFg('br.447'), { scenario: BR_GE, dice: [1, 1] });
    const t = act(engine, state, fire(['b1', 'b2'], [], 'uG6'));
    expect(attackOf(t.events)).toMatchObject({ cowered: true, cowerShift: 1 });
    // One candidate: no dr is rolled for it.
    expect(cowerEvent(t.events)).toEqual({ units: ['b2'], sw: [], among: ['b2'] });
  });

  it('no shift when every firer is immune: a 4-5-8 and a British crew (A1.123: Infantry crews are Elite)', () => {
    const pieces: PieceSpec[] = [{ id: 'b1', def: 'br.458', side: 'br', hex: 'uG4' }, { id: 'c', def: 'br.228c', side: 'br', hex: 'uG4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG6' }];
    const { engine, state } = game(pieces, { scenario: BR_GE, dice: [1, 1] });
    const t = act(engine, state, fire(['b1', 'c'], [], 'uG6'));
    expect(attackOf(t.events).cowered).toBe(false);
    expect(cowerEvent(t.events)).toBeUndefined();
  });

  it('the Free French are not immune (A25.45 EXC), though they use the British counters', () => {
    const pieces: PieceSpec[] = [{ id: 'b1', def: 'br.458', side: 'br', hex: 'uG4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG6' }];
    const ff = { ...BR_GE, service: { theatre: 'nw-europe', armies: { br: 'free-french', ge: 'german' } } } as Partial<ScenarioDef>;
    const { engine, state } = game(pieces, { scenario: ff, dice: [1, 1] });
    expect(attackOf(act(engine, state, fire(['b1'], [], 'uG6')).events).cowered).toBe(true);
  });

  it('the Starter Kit has no such immunity (SK1 3.2; only a card SSR exempts)', () => {
    const pieces: PieceSpec[] = [{ id: 'b1', def: 'br.458', side: 'br', hex: 'uG4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG6' }];
    const { engine, state } = game(pieces, { asl: false, scenario: BR_GE, dice: [1, 1] });
    expect(attackOf(act(engine, state, fire(['b1'], [], 'uG6')).events).cowered).toBe(true);
  });

  it('a Green MMC in the FG makes it two columns, though the other firer is immune (A19.33 "even in conjunction with other troops")', () => {
    const { engine, state } = game(britishFg('br.436'), { scenario: BR_GE, dice: [1, 1] });
    const t = act(engine, state, fire(['b1', 'b2'], [], 'uG6'));
    expect(attackOf(t.events)).toMatchObject({ cowered: true, cowerShift: 2 });
    expect(cowerEvent(t.events)?.units).toEqual(['b2']);
  });
});

describe('A7.9: Random Selection of the unit(s) a cowering Fire Group marks, with all its SW', () => {
  const pieces: PieceSpec[] = [
    { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uG4' },
    { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g1' },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uG4' },
    { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g2' },
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'uG6' },
  ];

  it('the highest dr is marked with all its SW (its LMG did not fire); the other\'s MMG keeps ROF by the colored dr', () => {
    // IFT 2,2 (colored 2 ≤ the MMG's ROF 2); Random Selection g1 3, g2 5.
    const { engine, state } = game(pieces, { dice: [2, 2, 3, 5] });
    const t = act(engine, state, fire(['g1', 'g2'], ['mmg'], 'uG6'));
    expect(attackOf(t.events).cowered).toBe(true);
    expect(cowerEvent(t.events)).toEqual({ units: ['g2'], sw: ['lmg'], among: ['g1', 'g2'] });
    expect(rof(t.events)).toMatchObject({ kept: [{ sw: 'mmg' }], lost: [] });
    expect(t.state.pieces['lmg']!.tags['fire']).toBe('prep');
    expect(t.state.pieces['mmg']!.tags['fire']).toBeUndefined();
    // The MMG fires again this PFPh on its kept ROF; the LMG may not.
    const again = game(pieces, { dice: [2, 2, 3, 5, 6, 5] });
    const t1 = act(again.engine, again.state, fire(['g1', 'g2'], ['mmg'], 'uG6'));
    expect(() => act(again.engine, t1.state, fire([], ['lmg'], 'uG6'))).toThrow();
    expect(() => act(again.engine, t1.state, fire([], ['mmg'], 'uG6'))).not.toThrow();
  });

  it('a tie for the highest dr marks both (A.9), and the MMG loses its ROF with its holder', () => {
    const { engine, state } = game(pieces, { dice: [2, 2, 4, 4] });
    const t = act(engine, state, fire(['g1', 'g2'], ['mmg'], 'uG6'));
    expect(cowerEvent(t.events)?.units).toEqual(['g1', 'g2']);
    expect(rof(t.events)).toMatchObject({ kept: [], lost: [{ sw: 'mmg', why: 'cowered' }] });
    expect(t.state.pieces['mmg']!.tags['fire']).toBe('prep');
    expect(t.state.pieces['lmg']!.tags['fire']).toBe('prep');
  });

  it('in the DFPh the selected unit\'s unfired LMG is marked Final Fire; the other unit\'s MMG keeps ROF', () => {
    const { engine, state } = game(pieces, { scenario: { ...GE_RU, firstSide: 'ru' }, startPhase: 'DFPh', dice: [2, 2, 3, 5] });
    const t = act(engine, state, fire(['g1', 'g2'], ['mmg'], 'uG6'));
    expect(cowerEvent(t.events)?.units).toEqual(['g2']);
    expect(t.state.pieces['lmg']!.tags['fire']).toBe('final');
    expect(rof(t.events)).toMatchObject({ kept: [{ sw: 'mmg' }] });
  });

  it('the Starter Kit marks every firer with all its SW and takes the ROF of every SW (SK1 3.2, 3.3.1; A7.9): no selection', () => {
    const { engine, state } = game(pieces, { asl: false, dice: [2, 2] });
    const t = act(engine, state, fire(['g1', 'g2'], ['mmg'], 'uG6'));
    expect(cowerEvent(t.events)).toBeUndefined();
    expect(rof(t.events)).toMatchObject({ kept: [], lost: [{ sw: 'mmg', why: 'cowered' }] });
    // The 4-6-7's LMG did not fire, but its holder cowered: marked with it (SK silent; A7.9 "regardless of whether it was using its inherent FP").
    expect(t.state.pieces['lmg']!.tags['fire']).toBe('prep');
  });

  it('A9.12: a SW fired by a leader is exempt; the squad firing with him is the one marked', () => {
    const lead: PieceSpec[] = [
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uG4' },
      { id: 'L', def: 'ge.L81', side: 'ge', hex: 'uG4' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'L' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uG6' },
    ];
    // IFT 1,1: colored 1 ≤ the LMG's ROF 1.
    const { engine, state } = game(lead, { dice: [1, 1] });
    const t = act(engine, state, fire(['g1'], ['lmg'], 'uG6'));
    expect(attackOf(t.events).cowered).toBe(true);
    expect(cowerEvent(t.events)).toEqual({ units: ['g1'], sw: [], among: ['g1'] });
    expect(rof(t.events)).toMatchObject({ kept: [{ sw: 'lmg' }], lost: [] });
    expect(t.state.pieces['lmg']!.tags['fire']).toBeUndefined();
  });

  it('a leader firing a SW alone never cowers (A7.9 SMC, A9.12)', () => {
    const lead: PieceSpec[] = [{ id: 'L', def: 'ge.L81', side: 'ge', hex: 'uG4' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'L' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uG6' }];
    const { engine, state } = game(lead, { dice: [1, 1] });
    expect(attackOf(act(engine, state, fire([], ['lmg'], 'uG6')).events).cowered).toBe(false);
  });

  it('across turns: after a cowered Prep Fire every unit and SW moves and fires normally in its next Player Turn', () => {
    const { engine, state } = game([...pieces, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uI5' }], { dice: [2, 2, 3, 5] });
    const t = act(engine, state, fire(['g1', 'g2'], ['mmg'], 'uG6'));
    expect(t.state.pieces['lmg']!.tags['fire']).toBe('prep');
    const next = until(engine, until(engine, t.state, 'RPh', 'ru'), 'PFPh', 'ge');
    for (const id of ['g1', 'g2', 'mmg', 'lmg']) {
      expect(next.pieces[id]!.tags['fire']).toBeUndefined();
      expect(next.pieces[id]!.tags['rofFired']).toBeUndefined();
    }
    // The squads and both MGs may fire again (at a Russian that may be gone: the IFT results are random after the first).
    const d = engine.currentDecision(next)!;
    expect(engine.validate(next, { side: 'ge', decisionId: d.id, ...fire(['g1', 'g2'], ['mmg', 'lmg'], 'uI5') } as never)).toBeNull();
  });
});
