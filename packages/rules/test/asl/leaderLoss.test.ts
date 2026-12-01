import { designateFor } from './helpers';
import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { P as MP, eliminate, type FlushFn } from '../../src/sk1/morale';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Leader Loss in full ASL (ASLRB A10.2, A10.21, A10.22, A7.8). The target Location is the stone building uJ3; a German
 * 4-6-7 in uK5 fires at it (the fixture IFT's 4 column: DR 2 +3 TEM is 5, a NMC).
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const AM_GE: Partial<ScenarioDef> = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const GE_AM: Partial<ScenarioDef> = { ...AM_GE, firstSide: 'ge' };
const COUNTERS: Record<string, CounterDef> = {
  'am.L101': { id: 'am.L101', nationality: 'am', kind: 'leader', morale: 10, brokenMorale: 10, leadership: -1, selfRally: true } as CounterDef,
  'am.L92': { id: 'am.L92', nationality: 'am', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -2, selfRally: true } as CounterDef,
  // A squad whose broken side is 9 (the A10.2 EX's SS squad).
  'ge.658': { id: 'ge.658', nationality: 'ge', kind: 'squad', quality: 'E', fp: 6, range: 5, morale: 8, brokenMorale: 9, selfRally: false, assaultFire: false, elrExempt: false } as CounterDef,
  'ge.448': { id: 'ge.448', nationality: 'ge', kind: 'squad', quality: 'E', fp: 4, range: 4, morale: 8, brokenMorale: 8, selfRally: false, assaultFire: false, elrExempt: false } as CounterDef,
};
const TERRAIN: Record<string, HexTerrainSpec> = { uJ3: { terrain: 'building-stone' }, uK5: { terrain: 'building-stone' }, uG7: { terrain: 'woods' } };

/** Test-only: a unit is eliminated "by ... any other cause" (A10.2), and the Leader Loss checks are made. */
const testKill: RuleModule = {
  id: 'test.kill',
  install(r) {
    r.action<Action & { unit: string }>({
      type: 'test.kill',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        eliminate(ctx, a.unit, 'test');
        ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
      },
    });
  },
};

function game(pieces: PieceSpec[], opts: { asl?: boolean; dice?: number[]; startPhase?: string; scenario?: Partial<ScenarioDef>; hexMarkers?: Record<string, Record<string, unknown>> } = {}) {
  return makeEngine({ board: 'u', terrain: TERRAIN, scenario: opts.scenario ?? AM_GE, modules: opts.asl === false ? SK : ASL, extra: [testKill], startPhase: opts.startPhase ?? 'DFPh', pieces, counters: COUNTERS, ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers } : {}) });
}
type Check = { unit: string; reason: string; final: number; target: number; outcome: string; kind: string };
const checks = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as Check);
const fireAtJ3 = { type: 'fire', decl: { units: ['g1'], sw: [], target: 'uJ3' } };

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
      legal.find((x) => x.type === 'rally.done' || x.type === 'rout.volBreakDone' || x.type === 'advance.done') ??
      legal.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('move') && !x.type.startsWith('advance.') && !x.type.startsWith('rout.volBreak') && x.type !== 'defFire') ??
      legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

describe('A10.2, A10.22: leaders check in order of Morale and lend only to a leader of lower Morale', () => {
  it('A10.22 EX: a 10-2 checks first and the 9-1 passes his NMC with the -2 (on 10: 8)', () => {
    const { engine, state } = game([{ id: 'l10', def: 'am.L102', side: 'am', hex: 'uJ3' }, { id: 'l9', def: 'am.L91', side: 'am', hex: 'uJ3' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uK5' }], { dice: [1, 1, 4, 5, 5, 5] });
    const cs = checks(act(engine, state, fireAtJ3).events);
    expect(cs.map((c) => c.unit)).toEqual(['l10', 'l9']);
    expect(cs[1]).toMatchObject({ final: 8, outcome: 'passed' });
  });

  it('A10.2: a 10-1 checks before a 9-2 and lends him his -1; the Starter Kit has the 9-2 first, who cannot lend to a 10-1', () => {
    const pieces: PieceSpec[] = [{ id: 'l10', def: 'am.L101', side: 'am', hex: 'uJ3' }, { id: 'l9', def: 'am.L92', side: 'am', hex: 'uJ3' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uK5' }];
    const asl = game(pieces, { dice: [1, 1, 4, 4, 5, 4] });
    const a = checks(act(asl.engine, asl.state, fireAtJ3).events);
    expect(a.map((c) => c.unit)).toEqual(['l10', 'l9']);
    expect(a[1]).toMatchObject({ final: 8, outcome: 'passed' });
    const sk = game(pieces, { asl: false, dice: [1, 1, 4, 4, 5, 4] });
    const s = checks(act(sk.engine, sk.state, fireAtJ3).events);
    expect(s.map((c) => c.unit)).toEqual(['l9', 'l10']);
    expect(s[1]).toMatchObject({ final: 9, outcome: 'passed' });
  });
});

describe('A10.2: who takes a Leader Loss check', () => {
  it('A10.2 EX: a 9-1 eliminated: the broken 4-6-7 takes the LLMC, the broken squad of Morale 9 does not', () => {
    const { engine, state } = game(
      [
        { id: 'l9', def: 'ge.L91', side: 'ge', hex: 'uJ3' },
        { id: 'g7', def: 'ge.467', side: 'ge', hex: 'uJ3', tags: { broken: true } },
        { id: 'ss', def: 'ge.658', side: 'ge', hex: 'uJ3', tags: { broken: true } },
      ],
      { scenario: GE_AM, startPhase: 'PFPh', dice: [2, 2] },
    );
    const t = act(engine, state, { type: 'test.kill', unit: 'l9' });
    expect(checks(t.events).map((c) => [c.unit, c.reason, c.outcome])).toEqual([['g7', 'LLMC', 'passed']]);
    // A LLMC is no attack: the broken 4-6-7 that passes it is not made DM (A10.62).
    expect(t.state.pieces['g7']!.tags['dm']).toBeUndefined();
  });

  it('A10.2: a unit on the level above takes no LLMC for a leader lost at ground level', () => {
    const house: Record<string, HexTerrainSpec> = { uJ3: { terrain: 'building-stone', buildingId: 'u-T', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 } };
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: house,
      scenario: GE_AM,
      modules: ASL,
      extra: [testKill],
      startPhase: 'PFPh',
      dice: [2, 2, 2, 2],
      counters: COUNTERS,
      pieces: [
        { id: 'l9', def: 'ge.L91', side: 'ge', hex: 'uJ3' },
        { id: 'down', def: 'ge.467', side: 'ge', hex: 'uJ3' },
        { id: 'up', def: 'ge.467', side: 'ge', hex: 'uJ3', level: 1 },
      ],
    });
    const cs = checks(act(engine, state, { type: 'test.kill', unit: 'l9' }).events);
    expect(cs.map((c) => c.unit)).toEqual(['down']);
  });

  it('A10.2, A11.141: units locked in Melee neither take nor cause a Leader Loss check outside the CCPh; the Starter Kit has them check', () => {
    const pieces: PieceSpec[] = [
      { id: 'l9', def: 'ge.L91', side: 'ge', hex: 'uJ3' },
      { id: 'g7', def: 'ge.467', side: 'ge', hex: 'uJ3' },
      { id: 'a1', def: 'am.666', side: 'am', hex: 'uJ3' },
    ];
    const asl = game(pieces, { scenario: GE_AM, startPhase: 'PFPh', dice: [2, 2], hexMarkers: { uJ3: { melee: true } } });
    expect(checks(act(asl.engine, asl.state, { type: 'test.kill', unit: 'l9' }).events)).toEqual([]);
    const sk = game(pieces, { asl: false, scenario: GE_AM, startPhase: 'PFPh', dice: [2, 2], hexMarkers: { uJ3: { melee: true } } });
    expect(checks(act(sk.engine, sk.state, { type: 'test.kill', unit: 'l9' }).events).map((c) => c.unit)).toEqual(['g7']);
  });

  it('A10.2: a leader lost while routing: the routing squad takes the LLMC, a broken squad in the hex that is not routing does not', () => {
    // Board u is Open Ground but for woods in G7: the 4-6-7 and its 8-1 rout from G4 toward it; G5 holds another broken squad.
    const pieces: PieceSpec[] = [
      { id: 'r1', def: 'ge.467', side: 'ge', hex: 'uG4', tags: { broken: true, dm: true } },
      { id: 'l8', def: 'ge.L81', side: 'ge', hex: 'uG4' },
      { id: 'x', def: 'ge.447', side: 'ge', hex: 'uG5', tags: { broken: true } },
    ];
    for (const asl of [true, false]) {
      const { engine, state } = game(pieces, { asl, scenario: GE_AM, startPhase: 'RtPh', dice: [2, 2, 2, 2] });
      const step = { type: 'rout.step', unit: 'r1', to: 'uG5', leaders: ['l8'] };
      const s = act(engine, designateFor(engine, state, 'r1', step), step).state;
      const cs = checks(act(engine, s, { type: 'test.kill', unit: 'l8' }).events);
      expect(cs.map((c) => c.unit).sort()).toEqual(asl ? ['r1'] : ['r1', 'x']);
    }
  });
});

describe('A10.2, A7.8: the LLTC of a leader Replaced, and no pin on a LLMC', () => {
  // Open Ground in uJ4: an American 4-4-7 in uJ6 fires 4 FP, the fixture IFT's 4 column: DR 1+2 is a 2MC.
  const pieces: PieceSpec[] = [{ id: 'l9', def: 'ge.L91', side: 'ge', hex: 'uJ4' }, { id: 's8', def: 'ge.448', side: 'ge', hex: 'uJ4' }, { id: 'a1', def: 'am.447', side: 'am', hex: 'uJ6' }];
  const fire = { type: 'fire', decl: { units: ['a1'], sw: [], target: 'uJ4' } };

  it('a 9-1 failing a 2MC by more than his ELR is Replaced by an 8-1 first: the 4-4-8 (Morale 8) takes no LLTC (official Q&A to A10.2)', () => {
    // The 9-1 fails on 6+5 (+2): 13, by 4 > ELR 3; the 4-4-8 passes on 1+1.
    const { engine, state } = game(pieces, { scenario: GE_AM, dice: [1, 2, 6, 5, 1, 1, 1, 1] });
    const t = act(engine, state, fire);
    expect(t.state.pieces['l9']).toMatchObject({ defId: 'ge.L81', tags: { broken: true } });
    expect(checks(t.events).map((c) => [c.unit, c.reason])).toEqual([
      ['l9', expect.any(String)],
      ['s8', expect.any(String)],
    ]);
  });

  it('the Starter Kit queues the LLTC with the 9-1 before his Replacement: the 4-4-8 takes it', () => {
    const { engine, state } = game(pieces, { asl: false, scenario: GE_AM, dice: [1, 2, 6, 5, 1, 1, 1, 1] });
    const t = act(engine, state, fire);
    expect(checks(t.events).map((c) => c.reason)).toContain('LLTC');
  });

  it('A7.8: a LLMC passed by exactly the Morale does not pin; the Starter Kit pins (SK1 3.2.1)', () => {
    // An 8-0 eliminated: the unbroken 4-6-7 (Morale 7) takes a LLMC (no DRM) and rolls 3+4.
    const ps: PieceSpec[] = [{ id: 'l8', def: 'ge.L80', side: 'ge', hex: 'uJ3' }, { id: 'g7', def: 'ge.467', side: 'ge', hex: 'uJ3' }];
    for (const asl of [true, false]) {
      const { engine, state } = game(ps, { asl, scenario: GE_AM, startPhase: 'PFPh', dice: [3, 4] });
      const t = act(engine, state, { type: 'test.kill', unit: 'l8' });
      expect(checks(t.events)[0]).toMatchObject({ unit: 'g7', reason: 'LLMC', final: 7, outcome: asl ? 'passed' : 'pinned' });
      expect(t.state.pieces['g7']!.tags['pinned']).toBe(asl ? undefined : true);
    }
  });

  it('across turns: after the 10-2 lent to the 9-1, both move and fire in their next Player Turn, and no Leader Loss state is left', () => {
    const { engine, state } = game([{ id: 'l10', def: 'am.L102', side: 'am', hex: 'uJ3' }, { id: 'l9', def: 'am.L91', side: 'am', hex: 'uJ3' }, { id: 'a7', def: 'am.666', side: 'am', hex: 'uJ3' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uK5' }], { dice: [1, 1, 4, 5, 6, 5, 2, 2] });
    let s = act(engine, state, fireAtJ3).state;
    expect(s.ext['sk1.leaderLoss']).toBeUndefined();
    s = until(engine, s, 'PFPh', 'am');
    const legal = engine.legalActions(s, 'am');
    expect(legal.some((a) => a.type === 'fire' && (a['decl'] as { units: string[] }).units.includes('a7'))).toBe(true);
    s = until(engine, s, 'MPh', 'am');
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('l9'))).toBe(true);
    expect(s.pieces['l9']!.tags['pinned']).toBeUndefined();
  });
});
