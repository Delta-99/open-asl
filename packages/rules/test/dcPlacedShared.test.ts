import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, concealmentModule, piecesModule, sk2CoreModules, sk3CoreModules, turnModule } from '../src';
import { sk1CoreModules } from '../src/sk1';
import { RU_VS_GE, act, fixtureIft, makeEngine, type PieceSpec } from './fixtures';

/*
 * A Placed DC (SK1/SK4 4.3; ASLRB A23.3) in both rulesets:
 * - its Area Fire against concealed units is judged when it becomes operably Placed (SK4 8.3.2 "units that were concealed at
 *   the time the DC was operably placed"; ASLRB A23.1 and the A23.3 EX; Q&A [Perry Cocke] to A23.1), unit by unit;
 * - a DC Position DR of 12 or more against an AFV attacks the other units in its Location as Area Fire (ASLRB C7.346 note @;
 *   the ASLSK chart's "Area Attack vs non-Armored units only").
 */

const SSR = { module: 'concealment', params: {}, text: 'Concealment is in effect (SK4 8.3)' };
const SK: RuleModule[] = [...sk2CoreModules, ...sk3CoreModules, concealmentModule];
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const ASL_SIDES = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

type Rules = 'sk' | 'asl';
const p = (rules: Rules, h: string) => `${rules === 'sk' ? 'y' : 'z'}${h}`;
/** A German MPh: g1 beside a stone building K5, g2 two hexes off; the pieces given in K5. */
function game(rules: Rules, inK5: PieceSpec[], dice: number[], extraPieces: PieceSpec[] = []) {
  const pieces: PieceSpec[] = [
    { id: 'g1', def: 'ge.467', side: 'ge', hex: p(rules, 'K4') },
    { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'g1' },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: p(rules, 'K2') },
    ...inK5,
    ...extraPieces,
  ];
  const terrain = { [p(rules, 'K5')]: { terrain: 'building-stone', buildingId: 'b-K5' } };
  return rules === 'sk'
    ? makeEngine({ scenario: { ...RU_VS_GE, firstSide: 'ge', ssr: [SSR] }, extra: SK, terrain, startPhase: 'MPh', pieces, dice })
    : makeEngine({ board: 'z', scenario: ASL_SIDES, modules: ASL, startPhase: 'MPh', pieces, counters: { [CZ_DEF_ID]: CZ_DEF }, terrain, dice });
}
const ru = (rules: Rules, id: string, concealed: boolean): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex: p(rules, 'K5'), ...(concealed ? { tags: { concealed: true } } : {}) });
const cz = (rules: Rules, id: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ru', hex: p(rules, 'K5') });
const pass = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const results = (events: LoggedEvent[]) => Object.fromEntries(events.filter((e) => e.type === 'sk1.fire.result').map((e) => [(e.payload as { unit: string }).unit, (e.payload as { result: { kind: string } }).result.kind]));

/**
 * g1 Places its DC in K5 (`r2Fires`: r2 First Fires at it first, losing its "?"), ends its move; g2 steps to K3 (`r1Fires`:
 * r1 First Fires at it, losing its "?" after the DC was operably Placed); then on to the AFPh, whose events are returned.
 */
function play(rules: Rules, inK5: PieceSpec[], o: { r1Fires?: boolean; r2Fires?: boolean }, dice: number[]) {
  const { engine, state } = game(rules, inK5, dice);
  let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
  s = act(engine, s, { type: 'move.placeDc', dc: 'dc', target: p(rules, 'K5') }).state;
  if (o.r2Fires) s = act(engine, s, { type: 'defFire', decl: { units: ['r2'], sw: [], target: p(rules, 'K4') } }).state;
  s = pass(engine, s);
  expect(s.pieces['dc']!.tags['dcPlaced']).toBe(true);
  const operable = s.pieces['dc']!.tags['dcVsConcealed'];
  s = pass(engine, act(engine, s, { type: 'move.end' }).state);
  s = act(engine, s, { type: 'move.start', units: ['g2'] }).state;
  s = act(engine, s, { type: 'move.step', to: p(rules, 'K3') }).state;
  if (o.r1Fires) s = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: p(rules, 'K3') } }).state;
  s = pass(engine, s);
  s = pass(engine, act(engine, s, { type: 'move.end' }).state);
  for (let i = 0; i < 4 && s.phase !== 'DFPh'; i++) s = act(engine, s, { type: 'endPhase' }).state;
  expect(s.phase).toBe('DFPh');
  const t = act(engine, s, { type: 'endPhase' });
  expect(t.state.phase).toBe('AFPh');
  return { operable, t, before: s };
}

describe('a Placed DC against concealed units: judged when it becomes operably Placed (SK4 8.3.2; ASLRB A23.1)', () => {
  // The DC's DR 3+3 +3 stone building = 9: on the 30 column a K, on the 12 column (15 FP, Area Fire) a NMC.
  it('the two columns differ on that DR', () => expect([fixtureIft(30, 9).kind, fixtureIft(12, 9).kind]).toEqual(['K', 'NMC']));
  for (const rules of ['sk', 'asl'] as const) {
    const label = rules === 'sk' ? 'SK' : 'ASL';
    const czs = (n: number) => (rules === 'asl' ? Array.from({ length: n }, (_, i) => cz(rules, `q${i}`)) : []);

    it(`${label}: a unit concealed when the DC became operably Placed is attacked as Area Fire though it lost its "?" since`, () => {
      // r1 First Fires (DR 12) at g2 after the placement is complete.
      const { operable, t, before } = play(rules, [ru(rules, 'r1', true), ...czs(1)], { r1Fires: true }, [6, 6, 3, 3, ...Array(20).fill(6)]);
      expect(operable).toBe('r1');
      expect(before.pieces['r1']!.tags['concealed']).toBeUndefined();
      expect(results(t.events)).toEqual({ r1: 'NMC' });
    });

    it(`${label}: a unit that lost its "?" to First Fire at the placer before the DC was operably Placed is attacked at full FP (Q&A to A23.1)`, () => {
      const { operable, t } = play(rules, [ru(rules, 'r2', true), ...czs(1)], { r2Fires: true }, [6, 6, 3, 3, ...Array(20).fill(6)]);
      expect(operable).toBeUndefined();
      expect(results(t.events)).toEqual({ r2: 'K' });
    });

    it(`${label}: a mixed Location: the one concealed when the DC was operably Placed at half FP, the other at full, on one DR (A12.13)`, () => {
      const { operable, t } = play(rules, [ru(rules, 'r1', true), ru(rules, 'r2', true), ...czs(2)], { r2Fires: true, r1Fires: true }, [6, 6, 6, 6, 3, 3, ...Array(20).fill(6)]);
      expect(operable).toBe('r1');
      expect(results(t.events)).toEqual({ r1: 'NMC', r2: 'K' });
    });

    it(`${label}: a unit still concealed at the explosion is attacked as Area Fire; the record goes with the DC`, () => {
      const { t } = play(rules, [ru(rules, 'r1', true), ...czs(1)], {}, [3, 3, ...Array(20).fill(6)]);
      expect(results(t.events)).toEqual({ r1: 'NMC' });
      expect(t.state.pieces['dc']!.loc).toEqual({ kind: 'eliminated' });
    });
  }
});

describe('a DC Position DR of 12 or more: Area Fire on the other units in the AFV\'s Location (ASLRB C7.346; ASLSK chart "Area Attack")', () => {
  /** g1 north of a north-facing T-34 in M5 (+1 hull front), a Russian squad with it; PAATC 3+3, Position DR 6+5 +1 = 12. */
  function afvGame(rules: Rules, concealed: boolean, dice: number[]) {
    const pieces: PieceSpec[] = [
      { id: 'g1', def: 'ge.467', side: 'ge', hex: p(rules, 'M4') },
      { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'g1' },
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: p(rules, 'M5'), tags: { vca: 0, ca: 0 } },
      { id: 'r', def: 'ru.447', side: 'ru', hex: p(rules, 'M5'), ...(concealed ? { tags: { concealed: true } } : {}) },
      ...(concealed && rules === 'asl' ? [{ id: 'q0', def: CZ_DEF_ID, side: 'ru', hex: p(rules, 'M5') }] : []),
    ];
    const all = [3, 3, 6, 5, ...dice, ...Array(20).fill(6)];
    const { engine, state } =
      rules === 'sk'
        ? makeEngine({ scenario: { ...RU_VS_GE, firstSide: 'ge', ssr: [SSR] }, extra: SK, startPhase: 'MPh', pieces, dice: all })
        : makeEngine({ board: 'z', scenario: ASL_SIDES, modules: ASL, startPhase: 'MPh', pieces, counters: { [CZ_DEF_ID]: CZ_DEF }, dice: all });
    let s = pass(engine, act(engine, state, { type: 'move.start', units: ['g1'] }).state);
    s = pass(engine, act(engine, s, { type: 'move.placeDc', dc: 'dc', target: p(rules, 'M5'), vehicle: 't34' }).state);
    expect(s.pieces['dc']!.tags).toMatchObject({ dcPlaced: true, dcVehicle: 't34' });
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    for (let i = 0; i < 4 && s.phase !== 'DFPh'; i++) s = act(engine, s, { type: 'endPhase' }).state;
    const t = act(engine, s, { type: 'endPhase' });
    expect(t.state.phase).toBe('AFPh');
    const ev = (type: string) => t.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
    return { t, ev };
  }

  for (const rules of ['sk', 'asl'] as const) {
    const label = rules === 'sk' ? 'SK' : 'ASL';
    it(`${label}: the AFV is spared and the squad is attacked with 15 FP (the 12 column), its result on that column`, () => {
      // The Location attack's DR 3+3 +1 for the cover of the AFV = 7, on the 12 column rather than the 30.
      expect(fixtureIft(12, 7).kind).not.toBe(fixtureIft(30, 7).kind);
      const { t, ev } = afvGame(rules, false, [3, 3]);
      expect(ev('sk3.dcPlacement')[0]).toMatchObject({ final: 12, result: 'area' });
      const attack = ev('sk1.fire.attack')[0]!;
      expect(attack).toMatchObject({ fp: 15, column: 12 });
      expect((attack['explain'] as { id: string }[]).map((x) => x.id)).toContain('sk1.dc.area');
      expect(results(t.events)).toEqual({ r: fixtureIft(12, 7).kind });
      expect(t.state.pieces['t34']!.loc).toEqual({ kind: 'hex', hex: p(rules, 'M5') });
      expect(ev('sk3.toKill')).toEqual([]);
    });

    it(`${label}: a squad concealed when the DC was operably Placed is attacked halved again (7.5 FP, the 6 column; ASLRB A7.23)`, () => {
      expect(fixtureIft(6, 7).kind).not.toBe(fixtureIft(12, 7).kind);
      const { t } = afvGame(rules, true, [3, 3]);
      expect(results(t.events)).toEqual({ r: fixtureIft(6, 7).kind });
    });
  }
});
