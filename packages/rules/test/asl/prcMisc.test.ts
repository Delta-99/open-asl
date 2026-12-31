import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, boardIllegal, isEncircled, rideIllegal, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { usNumber } from '../../src/asl/prisoners';
import { locationTargets } from '../../src/asl/sniperTarget';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Riders elsewhere in the rules: their US# (A1.6), Leader Loss (A10.2), Sniper targets (A14.22, D6.23), Encirclement of
 * an Immobile AFV's Riders (A7.7), TPBF on Riders (A7.211), and a Guard's prisoners counted when boarding or mounting (A20.51).
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { date: 'June 1944', firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = {
  'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef,
  'ge.pzvie': { ...BASE['ge.pzvie']!, riders: 'class' } as CounterDef,
};

const game = (pieces: PieceSpec[], aboard: Record<string, string>, opts: { phase?: string; first?: string } = {}) => {
  const { engine, state } = makeEngine({
    board: 'u',
    scenario: { ...GE_RU, firstSide: opts.first ?? 'ru' },
    modules: ASL,
    counters: COUNTERS,
    startPhase: opts.phase ?? 'PFPh',
    terrain: { uQ5: { terrain: 'open' }, uQ6: { terrain: 'open' }, uQ7: { terrain: 'open' } },
    pieces,
  });
  const ps = { ...state.pieces };
  for (const [u, v] of Object.entries(aboard)) ps[u] = { ...ps[u]!, loc: { kind: 'aboard', by: v, as: 'rider' } };
  return { engine, s: { ...state, pieces: ps } as GameState };
};
const tank: PieceSpec = { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'uQ5', tags: { vca: 3, ca: 3 } };

describe('A1.6: a Rider has its AFV\'s US#', () => {
  it('4 on a PzIVF2, squad or leader; 5 on a large Tiger', () => {
    const { engine, s } = game([tank, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uQ5' }, { id: 'ti', def: 'ge.pzvie', side: 'ge', hex: 'uQ6', tags: { vca: 3, ca: 3 } }, { id: 'h', def: 'ge.247', side: 'ge', hex: 'uQ6' }], { g: 'tk', l: 'tk', h: 'ti' });
    const env = engine.env(s);
    expect(usNumber(env, s.pieces['g']!)).toBe(4);
    expect(usNumber(env, s.pieces['l']!)).toBe(4);
    expect(usNumber(env, s.pieces['h']!)).toBe(5);
  });
});

describe('A10.2: Riders neither take nor cause Leader Loss checks', () => {
  it('a Rider leader\'s loss checks nobody', () => {
    const { engine, s } = game([tank, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uQ5' }], { g: 'tk', l: 'tk' });
    expect(engine.env(s).query('leaderLoss.only', { unit: 'l' }, null)).toEqual([]);
  });
});

describe('A14.22, D6.23: Riders are Sniper targets', () => {
  it('the Rider of a BU tank is a target; the tank itself is not', () => {
    const { engine, s } = game([tank, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }], { g: 'tk' });
    const ts = locationTargets(engine.env(s), 'ru', 'uQ5');
    expect(ts).toContain('g');
    expect(ts).not.toContain('tk');
  });
});

describe('A7.7: the Riders of an Immobile AFV may be Encircled', () => {
  it('an immobilized tank\'s Rider is part of the Location\'s Encirclement; a mobile one\'s is not', () => {
    const imm = game([{ ...tank, tags: { ...tank.tags, immob: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }], { g: 'tk' });
    const ext = (st: GameState): GameState => ({ ...st, ext: { ...st.ext, 'asl.encirclement': { fire: { uQ5: { side: 'ge', from: [0, 3, 1, 4] } }, upper: {} } } });
    const a = ext(imm.s);
    const encircledImm = isEncircled(imm.engine.env(a), 'g');
    const mob = game([tank, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }], { g: 'tk' });
    const b = ext(mob.s);
    expect(isEncircled(mob.engine.env(b), 'g')).toBe(false);
    expect(encircledImm).toBe(true);
  });
});

describe('A7.211: TPBF on Riders', () => {
  it('a squad in the AFV\'s Location attacks its Riders with tripled FP (4 × 3 = 12 column)', () => {
    const { engine, s } = game([tank, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ5' }], { g: 'tk' });
    engine.forceDice(5, 6, 6, 6);
    const r = act(engine, s, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uQ5' } });
    expect(r.events.find((e) => e.type === 'asl.prc.collateral')?.payload).toMatchObject({ vehicle: 'tk', column: 12, units: ['g'] });
  });
});

describe('A20.51: a Guard\'s prisoners count when boarding', () => {
  it('a 2-4-7 Guard with a prisoner squad may not board a 6 PP truck; alone it may', () => {
    const truck: CounterDef = { ...BASE['ge.truck']!, pp: 6 } as CounterDef;
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...GE_RU, firstSide: 'ge' },
      modules: ASL,
      counters: { ...COUNTERS, 'ge.truck': truck },
      startPhase: 'MPh',
      pieces: [
        { id: 'tr', def: 'ge.truck', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
        { id: 'h', def: 'ge.247', side: 'ge', hex: 'uQ5' },
        { id: 'pr', def: 'ru.447', side: 'ru', hex: 'uQ5' },
      ],
    });
    const free = act(engine, state, { type: 'move.start', units: ['h'] }).state;
    expect(boardIllegal(engine.env(free), 'tr')).toBeNull();
    const held: GameState = { ...state, pieces: { ...state.pieces, pr: { ...state.pieces['pr']!, loc: { kind: 'guarded', by: 'h' } } } };
    const s = act(engine, held, { type: 'move.start', units: ['h'] }).state;
    expect(boardIllegal(engine.env(s), 'tr')).toMatch(/with the prisoners, ASLRB A20.51/);
  });

  it('the same for Riders: a 2-4-7 Guard with a prisoner squad overfills the PzIVF2\'s Rider room; with a prisoner HS it fits, and its prisoner rides with it', () => {
    const bed = (prisoner: string) => {
      const { engine, state } = makeEngine({
        board: 'u',
        scenario: { ...GE_RU, firstSide: 'ge' },
        modules: ASL,
        counters: COUNTERS,
        startPhase: 'MPh',
        terrain: { uQ5: { terrain: 'open' }, uQ6: { terrain: 'open' } },
        pieces: [tank, { id: 'g', def: 'ge.247', side: 'ge', hex: 'uQ5' }, { id: 'pr', def: prisoner, side: 'ru', hex: 'uQ5' }],
      });
      const held: GameState = { ...state, pieces: { ...state.pieces, pr: { ...state.pieces['pr']!, loc: { kind: 'guarded', by: 'g' } } } };
      return { engine, s: act(engine, held, { type: 'move.start', units: ['g'] }).state };
    };
    // A 5 PP HS + a 10 PP prisoner squad > 14 PP of a tank's Rider room (D6.2); with a 5 PP prisoner HS, 10 PP fit.
    const full = bed('x.unarmed');
    expect(rideIllegal(full.engine.env(full.s), 'tk')).toMatch(/with the prisoners, ASLRB A20.51/);
    const half = bed('x.unarmedh');
    expect(rideIllegal(half.engine.env(half.s), 'tk')).toBeNull();
    const r = act(half.engine, half.s, { type: 'move.ride', vehicle: 'tk' }).state;
    expect(r.pieces['g']!.loc).toMatchObject({ kind: 'aboard', by: 'tk' });
    expect(r.pieces['pr']!.loc).toEqual({ kind: 'guarded', by: 'g' });
  });
});
