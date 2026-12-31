import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { ESB_EVENT, aslCoreModules, esbDrm, moveState, piecesModule, playerTurnLeftovers, turnModule, type HexTerrainSpec, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Excessive Speed Breakdown (ASLRB D2.5) on Open Ground of board u: a tracked vehicle (a halftrack too) seeks up to a fourth
 * (FRD) of its printed MP once per MPh; +1 per MP sought (FRD; FRU for a red MP allotment) and the manufacturer's DRM; a
 * Final DR ≤ 11 gains them, ≥ 12 Immobilizes it. NA after an ALL-MP entry (D2.7).
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const game = (def: string, opts: { asl?: boolean; terrain?: Record<string, HexTerrainSpec> } = {}) =>
  makeEngine({ board: 'u', terrain: { ...MAP, ...opts.terrain }, scenario: GE_FIRST, modules: opts.asl === false ? SK : ASL, startPhase: 'MPh', pieces: [{ id: 'v', def, side: 'ge', hex: 'uE9', tags: { vca: 0, ca: 0 } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uZ10' }] });
const esbs = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'vmove.esb').map((a) => a['mp'] as number);
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
const left = (engine: Engine, s: GameState) => {
  const ms = moveState(engine.env(s))!;
  return ms.allowance['v']! - ms.spent['v']!;
};
const T34 = COUNTERS['ru.T34M43'] as VehicleDef;

describe('ASLRB D2.5 Excessive Speed Breakdown (full ASL)', () => {
  it('a tracked tank may seek 1 to a fourth (FRD) of its 16 MP, in halves too; a truck none; the Starter Kit has no ESB', () => {
    const { engine, state } = game('ru.T34M43');
    const s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(esbs(engine, s)).toEqual([1, 2, 3, 4]);
    expect(refusal(engine, s, { type: 'vmove.esb', mp: 5 })).toMatch(/At most 4 MP/);
    expect(refusal(engine, s, { type: 'vmove.esb', mp: 2.5 })).toBeNull();
    const truck = game('ge.opel');
    const t = act(truck.engine, truck.state, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(esbs(truck.engine, t)).toEqual([]);
    expect(refusal(truck.engine, t, { type: 'vmove.esb', mp: 1 })).toMatch(/Only a tracked vehicle/);
    const ht = game('ge.spw2511');
    expect(esbs(ht.engine, act(ht.engine, ht.state, { type: 'vmove.start', vehicle: 'v' }).state)).toEqual([1, 2, 3, 4]);
    const sk = game('ru.T34M43', { asl: false });
    expect(sk.engine.legalActions(act(sk.engine, sk.state, { type: 'vmove.start', vehicle: 'v' }).state, 'ge').some((a) => a.type === 'vmove.esb')).toBe(false);
  });

  it('the DRM: +1 per MP sought, FRD (FRU for a red MP allotment), and the manufacturer\'s (Russian +1, German +2, U.S. 0, French +3)', () => {
    const black = { ...T34, redMp: false, esbDrm: undefined };
    expect(esbDrm(black, 2.5)).toBe(2 + 1);
    expect(esbDrm({ ...black, redMp: true }, 2.5)).toBe(3 + 1);
    expect(esbDrm({ ...black, nationality: 'ge' }, 2)).toBe(4);
    expect(esbDrm({ ...black, nationality: 'am' }, 2)).toBe(2);
    expect(esbDrm({ ...black, nationality: 'fr' }, 2)).toBe(5);
    // The piece name's letter is the maker: a Lend-Lease Sherman III(a) in Russian hands is U.S. (0), a JgdPz 38(t) Czech (0).
    expect(esbDrm({ ...black, name: 'Sherman III(a)' }, 2)).toBe(2);
    expect(esbDrm({ ...black, nationality: 'ge', name: 'JgdPz 38(t)' }, 2)).toBe(2);
    expect(esbDrm({ ...black, nationality: 'ge', name: 'StuG IIIG (L)' }, 2)).toBe(4);
    // A Listing's value wins.
    expect(esbDrm({ ...black, nationality: 'ge', esbDrm: 1 }, 2)).toBe(3);
  });

  it('a Final DR ≤ 11 gains the MP for the rest of the MPh; once per MPh', () => {
    const { engine, state } = game('ru.T34M43');
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(left(engine, s)).toBe(15);
    engine.forceDice(3, 4);
    const r = act(engine, s, { type: 'vmove.esb', mp: 3 });
    // DR 7 + 3 (three MP) + 1 (Russian) = 11: gained.
    expect(r.events.find((e) => e.type === ESB_EVENT)?.payload, JSON.stringify(r.events.find((e) => e.type === ESB_EVENT)?.payload)).toMatchObject({ mp: 3, drm: 4, final: 11, result: 'gained' });
    s = r.state;
    expect(left(engine, s)).toBe(18);
    expect(esbs(engine, s)).toEqual([]);
    expect(refusal(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(/once per MPh/);
  });

  it('a Final DR ≥ 12 Immobilizes it where it is; next Player Turn it may not start, and nothing is left over', () => {
    const { engine, state } = game('ru.T34M43');
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    s = act(engine, s, { type: 'move.step', to: engine.legalActions(s, 'ge').find((a) => a.type === 'move.step')!['to'] as string }).state;
    const at = s.pieces['v']!.loc;
    engine.forceDice(5, 5);
    const r = act(engine, s, { type: 'vmove.esb', mp: 2 });
    expect(r.events.find((e) => e.type === ESB_EVENT)?.payload).toMatchObject({ final: 13, result: 'immobilized' });
    s = r.state;
    expect(s.pieces['v']!.tags['immob']).toBe(true);
    expect(s.pieces['v']!.loc).toEqual(at);
    // It had entered a new hex: still a moving target this MPh/DFPh.
    expect(s.pieces['v']!.tags['movingTarget']).toBe(true);
    expect(moveState(engine.env(s))).toBeFalsy();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(refusal(engine, s, { type: 'vmove.start', vehicle: 'v' })).toMatch(/Immobilized/);
  });

  it('NA for a Recalled AFV (D5.341)', () => {
    const { engine, state } = makeEngine({ board: 'u', terrain: MAP, scenario: GE_FIRST, modules: ASL, startPhase: 'MPh', pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE9', tags: { vca: 0, ca: 0, recall: true } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uZ10' }] });
    const s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(esbs(engine, s)).toEqual([]);
    expect(refusal(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(/Recalled/);
  });

  it('NA after an ALL-MP entry into woods (D2.7)', () => {
    const probe = game('ru.T34M43');
    const s0 = act(probe.engine, probe.state, { type: 'vmove.start', vehicle: 'v' }).state;
    const ahead = probe.engine.legalActions(s0, 'ge').find((a) => a.type === 'move.step')!['to'] as string;
    const { engine, state } = game('ru.T34M43', { terrain: { [ahead]: { terrain: 'woods' } } });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    engine.forceDice(2, 3);
    s = act(engine, s, { type: 'move.step', to: ahead, declared: left(engine, s) }).state;
    if (!moveState(engine.env(s))) return expect.fail('the all-MP entry ended the move');
    expect(refusal(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(/D2\.7/);
  });
});

describe('ASLRB D2.4: ESB to pay the Stopping MP', () => {
  it('a tank with no MP left may still try ESB, then stop with the MP it gains', () => {
    const { engine, state } = game('ru.T34M43');
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    // 15 MP left: spend them all hull-turning in place (1 MP a hexspine).
    for (let i = 0; i < 15 && left(engine, s) > 0; i++) s = act(engine, s, { type: 'vmove.turn', vca: (Number(s.pieces['v']!.tags['vca']) + 1) % 6 }).state;
    expect(left(engine, s)).toBe(0);
    expect(esbs(engine, s)).toEqual([1, 2, 3, 4]);
    engine.forceDice(1, 1);
    s = act(engine, s, { type: 'vmove.esb', mp: 1 }).state;
    expect(left(engine, s)).toBe(1);
    s = act(engine, s, { type: 'vmove.stop' }).state;
    expect(s.pieces['v']!.tags['motion']).toBeUndefined();
  });
});

describe('ASLRB D2.7 and E3.752: no ESB after a Drift crossing', () => {
  const drifted = (drift: boolean) =>
    makeEngine({
      board: 'u',
      terrain: MAP,
      scenario: { ...GE_FIRST, ssr: drift ? [{ module: 'drifts', params: { hexsides: [['uE9', 'uE8']] } as never, text: 'Drift' }] : [] },
      modules: ASL,
      startPhase: 'MPh',
      pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE9', tags: { vca: 0, ca: 0 } } as PieceSpec, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uZ10' }],
    });
  it('the Drift took ALL its MP: ESB is refused with the reason and not offered; with no Drift it is; the next MPh it moves and may ESB', () => {
    const { engine, state } = drifted(true);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(esbs(engine, s)).toEqual([1, 2, 3, 4]);
    engine.forceDice(1, 1);
    s = act(engine, s, { type: 'move.step', to: 'uE8' }).state;
    expect(s.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uE8' });
    expect(left(engine, s)).toBe(0);
    expect(refusal(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(/ALL MP spent crossing a Drift.*ASLRB D2\.7, E3\.752/);
    expect(esbs(engine, s)).toEqual([]);
    const plain = drifted(false);
    let p = act(plain.engine, plain.state, { type: 'vmove.start', vehicle: 'v' }).state;
    p = act(plain.engine, p, { type: 'move.step', to: 'uE8' }).state;
    expect(esbs(plain.engine, p)).toEqual([1, 2, 3, 4]);
    // It ends its move there, and the next German MPh it moves on.
    s = act(engine, s, { type: 'vmove.end' }).state;
    s = playTo(engine, s, 'ge', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(esbs(engine, s)).toEqual([1, 2, 3, 4]);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(true);
  });
});
