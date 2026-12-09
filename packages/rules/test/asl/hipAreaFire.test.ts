import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import type { IftResult } from '../../src/common/statics';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, fixtureIft, makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView } from './helpers';

/*
 * Area Fire against a hidden unit (ASLRB A12.3: "Hidden Status is considered the equal of concealment except as otherwise
 * specified"; A12.13: "All fire and CC vs a concealed unit are halved as Area Fire [EXC: Residual FP, OBA, ordnance, Sniper,
 * and minefield attacks]. Ordnance attacks apply the Case K To Hit DRM instead ... The effects of Area Fire for concealment
 * are cumulative with other causes of Area Fire"; its EX: "In the case of a hidden unit, the owner ... must make these
 * calculations mentally and reveal the unit if affected"; A7.23 halves each firer's FP). A9.4: a MG beyond 16 hexes treats
 * unconcealed Infantry as concealed, the same halving, never a second one (the A12.14 EX: 6 FP at 18 hexes is 1½ FP).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
/** The IFT's first columns as printed, so a halving shows. */
const IFT: Record<number, string[]> = {
  1: ['1KIA', 'K/1', '1MC', '1MC', 'NMC', 'PTC'],
  2: ['2KIA', '1KIA', 'K/1', '1MC', '1MC', 'NMC', 'PTC'],
  4: ['2KIA', '1KIA', 'K/2', '2MC', '1MC', '1MC', 'NMC', 'PTC'],
};
function realIft(column: number, dr: number): IftResult {
  const row = IFT[column];
  if (!row) return fixtureIft(column, dr);
  const cell = row[Math.max(0, dr)];
  if (!cell) return { kind: 'none' };
  const n = Number(/^\D*(\d+)/.exec(cell)?.[1] ?? 0);
  if (cell.endsWith('KIA')) return { kind: 'KIA', n };
  if (cell.startsWith('K/')) return { kind: 'K', n };
  if (cell.endsWith('MC') && n) return { kind: 'MC', n };
  return { kind: cell as 'NMC' | 'PTC' };
}
const COUNTERS: Record<string, CounterDef> = {
  [CZ_DEF_ID]: CZ_DEF,
  'ru.HMG': { id: 'ru.HMG', nationality: 'ru', kind: 'sw', type: 'HMG', fp: 6, range: 16, pp: 5, rof: 3, b: 11, repair: 3 } as CounterDef,
};
/** The card lets the German hide in S5 (A12.3), so a shot there may find a hidden unit whether or not one is there. */
const scenario = (hip: string): Partial<ScenarioDef> =>
  ({
    firstSide: 'ru',
    sides: [
      { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
      { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    ],
    forces: [{ id: 'ge', side: 'ge', units: [], setup: { kind: 'area', description: 'test', hexes: [hip] } }],
    ssr: [{ module: 'hidden-units', params: { side: 'ge', quota: 1 }, text: 'HIP' }],
  }) as Partial<ScenarioDef>;
function bed(pieces: PieceSpec[], o: { modules?: RuleModule[]; dice?: number[]; hip?: string } = {}) {
  return makeEngine({
    board: 'u',
    scenario: scenario(o.hip ?? 'uS5'),
    modules: o.modules ?? ASL,
    counters: COUNTERS,
    startPhase: 'PFPh',
    terrain: { uS5: { terrain: 'woods' }, uF5: { terrain: 'woods' } },
    tables: { ift: realIft },
    dice: [...(o.dice ?? [1, 2]), ...Array(60).fill(6)],
    pieces,
  }) as { engine: Engine; state: GameState };
}
/** A Russian HMG directed by an 8-1 in A5, eighteen hexes from S5 (board u is open ground between). */
const HMG: PieceSpec[] = [
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA5' },
  { id: 'hmg', def: 'ru.HMG', side: 'ru', heldBy: 'r' },
  { id: 'L', def: 'ru.L81', side: 'ru', hex: 'uA5' },
];
const FAR: PieceSpec = { id: 'far', def: 'ge.467', side: 'ge', hex: 'uGG1' };
const HMG_FIRE = { type: 'fire', decl: { units: [], sw: ['hmg'], target: 'uS5', directors: ['L'] } };
const ge = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, tags });
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const resultOf = (events: GameEvent[], unit: string) => of(events, 'sk1.fire.result').find((r) => r['unit'] === unit)?.['result'];

describe('A12.3 with A12.13: an attack on a hidden unit is Area Fire, as on a concealed one', () => {
  it('A9.4 and the A12.14 EX: a HMG at 18 hexes attacks a hidden squad at 1½ FP, as a concealed one, not halved twice', () => {
    // Original DR 3, +1 woods, -1 leadership: Final 3 on the 1 column (1½ FP) is a 1MC. Halved a second time the 1½ FP
    // would be off the IFT and the squad would not be attacked at all.
    const fire = (pieces: PieceSpec[]) => {
      const { engine, state } = bed(pieces);
      return act(engine, state, HMG_FIRE);
    };
    const hidden = fire([...HMG, FAR, ge('h', 'uS5', { hip: true })]);
    const concealed = fire([...HMG, FAR, ge('h', 'uS5', { concealed: true }), { id: 'q', def: CZ_DEF_ID, side: 'ge', hex: 'uS5' }]);
    expect(resultOf(concealed.events, 'h')).toEqual({ kind: 'MC', n: 1 });
    expect(resultOf(hidden.events, 'h')).toEqual({ kind: 'MC', n: 1 });
  });

  it('a hidden squad beside a Known one: the same DR on two columns, the Known squad on the 4 FP column, the hidden one on 2 (the A12.13 EX)', () => {
    // A Russian 4-4-7 in H5 fires at F5 (woods), two hexes: Original DR 4, +1 woods: Final 5 is a 1MC on 4 FP, a NMC on 2 FP.
    const { engine, state } = bed([{ id: 'w', def: 'ru.447', side: 'ru', hex: 'uH5' }, ge('k', 'uF5'), ge('h', 'uF5', { hip: true }), FAR], { hip: 'uF5', dice: [1, 3] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['w'], sw: [], target: 'uF5' } });
    expect(resultOf(t.events, 'k')).toEqual({ kind: 'MC', n: 1 });
    expect(resultOf(t.events, 'h')).toEqual({ kind: 'NMC' });
  });

  it('the Starter Kit keeps its own reading (SK4 6.4): the column halved', () => {
    const { engine, state } = bed([...HMG, FAR, ge('h', 'uS5', { hip: true })], { modules: SK, dice: [1, 2] });
    const env = engine.env(state);
    expect(env.query('hip.areaFire', { attack: { side: 'ru' } as never, unit: 'h' }, true)).toBe(true);
  });
});

describe('A12.13 with A12.3: ordnance at a Location of Known and hidden units, one To Hit DR and Case K for the hidden', () => {
  // An 88L in K9 at four hexes from K5 (woods): To Hit 8, +1 woods; Case K makes a concealed or hidden unit's number 6 (C6.2).
  const shoot = (hidden: boolean, dice: number[]) => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
      modules: ASL,
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF },
      terrain: { zK5: { terrain: 'woods' } },
      dice,
      pieces: [
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'zK9' },
        { id: 'g88', def: 'ge.AA88L', side: 'ge', heldBy: 'c' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5' },
        ...(hidden ? [{ id: 'r2', def: 'ru.458', side: 'ru', hex: 'zK5', tags: { hip: true } }] : []),
      ],
    }) as { engine: Engine; state: GameState };
    return { engine, state, t: act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'g88', target: 'zK5', targetType: 'ITT' } } as never) };
  };
  const attacked = (events: GameEvent[]) => of(events, 'sk1.fire.result').map((r) => r['unit'] as string).sort();

  it('a Final DR of 7 hits the Known squad only: the hidden one is not attacked and stays hidden; the shot reports no Case K', () => {
    const { t } = shoot(true, [3, 3, 6, 6, 6, 6, 6, 6]);
    expect(of(t.events, 'sk2.ordnance.shot')[0]).toMatchObject({ th: 8, outcome: 'hit' });
    expect(of(t.events, 'sk2.ordnance.shot')[0]!['caseK']).toBeUndefined();
    expect(attacked(t.events)).toEqual(['r1']);
    expect(t.state.pieces['r2']!.tags['hip']).toBe(true);
  });

  it('a Final DR of 5 meets Case K: both are attacked, on one IFT DR', () => {
    const { t } = shoot(true, [2, 2, 6, 6, 6, 6, 6, 6]);
    expect(attacked(t.events)).toEqual(['r1', 'r2']);
  });

  it('twins: the hidden squad there or not, the German and a spectator see the same shot up to its result', () => {
    const a = shoot(true, [3, 3, 6, 6, 6, 6, 6, 6]);
    const b = shoot(false, [3, 3, 6, 6, 6, 6, 6, 6]);
    for (const v of ['ge', null]) {
      expect(seatView(a.engine, a.state, v)).toBe(seatView(b.engine, b.state, v));
      expect(seatStream(a.engine, a.state, a.t.events as LoggedEvent[], v)).toBe(seatStream(b.engine, b.state, b.t.events as LoggedEvent[], v));
      expect(seatView(a.engine, a.t.state, v)).toBe(seatView(b.engine, b.t.state, v));
    }
  });
});

describe('twins: the attack reads the same whatever the firer cannot see (A12.13 EX, A12.3, A12.1 footnote 18)', () => {
  const VIEWERS = ['ru', null] as const;
  it('a HMG beyond 16 hexes at a Location where a hidden squad is or is not: the same report, FP and column, to the end', () => {
    // Original DR 11: no result on any column, so nothing is revealed.
    const A = bed([...HMG, FAR], { dice: [5, 6] });
    const B = bed([...HMG, FAR, ge('h', 'uS5', { hip: true })], { dice: [5, 6] });
    const ta = act(A.engine, A.state, HMG_FIRE);
    const tb = act(B.engine, B.state, HMG_FIRE);
    expect(of(tb.events, 'sk1.fire.attack')[0]!['mgLong']).toBeUndefined();
    for (const v of VIEWERS) {
      expect(seatView(A.engine, A.state, v)).toBe(seatView(B.engine, B.state, v));
      expect(seatStream(A.engine, A.state, ta.events as LoggedEvent[], v)).toBe(seatStream(B.engine, B.state, tb.events as LoggedEvent[], v));
      expect(seatView(A.engine, ta.state, v)).toBe(seatView(B.engine, tb.state, v));
    }
  });

  it('a "?" stack over a squad, or a Dummy stack: the same Area Fire report (½ FP vs the concealed units), to the end of a shot with no result', () => {
    const cz = (id: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ge', hex: 'uS5' });
    // A Russian 4-4-7 in N5, five hexes off: Long Range, 2 FP; ½ vs the concealed units, 1 FP.
    const shooter: PieceSpec = { id: 'r', def: 'ru.447', side: 'ru', hex: 'uN5' };
    const A2 = bed([shooter, FAR, cz('q1'), ge('c1', 'uS5', { concealed: true })], { dice: [5, 6] });
    const B2 = bed([shooter, FAR, cz('q1'), cz('q2')], { dice: [5, 6] });
    const fire = { type: 'fire', decl: { units: ['r'], sw: [], target: 'uS5' } };
    const ta = act(A2.engine, A2.state, fire);
    const tb = act(B2.engine, B2.state, fire);
    expect(of(tb.events, 'sk1.fire.attack')[0]!['area']).toBeDefined();
    for (const v of VIEWERS) {
      expect(seatView(A2.engine, A2.state, v)).toBe(seatView(B2.engine, B2.state, v));
      expect(seatStream(A2.engine, A2.state, ta.events as LoggedEvent[], v)).toBe(seatStream(B2.engine, B2.state, tb.events as LoggedEvent[], v));
      expect(seatView(A2.engine, ta.state, v)).toBe(seatView(B2.engine, tb.state, v));
    }
  });
});
