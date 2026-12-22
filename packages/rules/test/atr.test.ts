import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { attackFp, buildAttack, ordnanceOf } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { RU_VS_GE, TABLES, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * Anti-Tank Rifles (SK4 4.4.4): a SW that attacks vehicles on the Vehicle Target Type of the To Hit
 * chart's ATR row and the AP To Kill Table, 12 hexes at most; vs Infantry a 1 FP SW on the IFT that
 * may join a Fire Group, with no long range and no Residual FP; normal breakdown on a 12.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** The chart's "All ATR" row (VTT 10 at 1-6 hexes, 8 at 7-12) and the Russian ATR AP To Kill row (8 at 0-1 hexes, 7 at 2...). */
const tables = {
  toHit: ((def, tt, range) => (def.type === 'ATR' ? (tt === 'VTT' && range >= 1 && range <= 12 ? { black: range <= 6 ? 10 : 8, ch: 2, red: range <= 6 ? 10 : 8, chRed: 2 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
  toKill: ((def, ammo, range) => (def.type === 'ATR' ? (ammo === 'AP' ? (range <= 1 ? 8 : 7) : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
};
function game(pieces: PieceSpec[], dice: number[] = [], startPhase = 'PFPh') {
  return makeEngine({ scenario: RU_VS_GE, extra, startPhase, dice, tables, pieces });
}
const atrGame = (target: string, dice: number[] = [], others: PieceSpec[] = []) =>
  game([{ id: 'q', def: 'ru.447', side: 'ru', hex: 'yK5' }, { id: 'a', def: 'ru.ATR', side: 'ru', heldBy: 'q' }, ...others, { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: target, tags: { vca: 0, ca: 0 } }], dice);
const illegal = (engine: Engine, state: GameState, shot: Record<string, unknown>) => engine.env(state).query('ordnance.illegal', { shot: shot as never, mode: 'prep', side: 'ru' }, null);

describe('Anti-Tank Rifles (SK4 4.4.4)', () => {
  it('is SW ordnance on the Vehicle Target Type only, AP, 12 hexes at most', () => {
    const { engine, state } = atrGame('yK8');
    const env = engine.env(state);
    expect(ordnanceOf(env, state.pieces['a']!)).toMatchObject({ type: 'ATR', light: true, maxRange: 12, ammo: { he: false, ap: true }, b: 12 });
    expect(illegal(engine, state, { weapon: 'a', target: 'yK8', targetType: 'VTT' })).toBeNull();
    expect(illegal(engine, state, { weapon: 'a', target: 'yK8', targetType: 'ITT' })).not.toBeNull();
    const far = atrGame('yY5');
    expect(illegal(far.engine, far.state, { weapon: 'a', target: 'yY5', targetType: 'VTT' })).toMatch(/maximum range/);
  });

  it('a hit rolls on the AP To Kill Table less the Armor Factor; no ROF, no acquisition', () => {
    // TH DR 3 hits (TH 10, +1 BU); hull front (white ≥ colored), TK 7 - AF 6 = 1: DR 12 no effect.
    const { engine, state } = atrGame('yK8', [2, 1, 6, 6]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'a', target: 'yK8', targetType: 'VTT' } });
    expect(ev(r, 'sk2.ordnance.shot')[0]).toMatchObject({ outcome: 'hit', ammo: 'AP', range: 3 });
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ tk: 7, af: 6 });
    expect(ev(r, 'sk2.ordnance.rof')).toHaveLength(0);
    expect(r.state.pieces['a']!.tags['acq']).toBeUndefined();
  });

  it('fires on the IFT with its unit as 1 FP, never beyond 12 hexes', () => {
    const { engine, state } = game([
      { id: 'q', def: 'ru.447', side: 'ru', hex: 'yK5' },
      { id: 'a', def: 'ru.ATR', side: 'ru', heldBy: 'q' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK8' },
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yY5' },
    ]);
    const env = engine.env(state);
    expect(env.query('fire.illegal', { decl: { units: ['q'], sw: ['a'], target: 'yK8' }, mode: 'prep', side: 'ru' }, null)).toBeNull();
    expect(attackFp(env, buildAttack(env, { units: ['q'], sw: ['a'], target: 'yK8' }, 'prep', 'ru'))).toBe(5);
    expect(env.query('fire.illegal', { decl: { units: [], sw: ['a'], target: 'yY5' }, mode: 'prep', side: 'ru' }, null)).toMatch(/out of range/);
  });
});

describe('an ATR is no Subsequent First Fire weapon (SK4 3.3.1; ASLRB A8.3, A8.31)', () => {
  // SK4 3.3.1: a unit marked First Fire may fire again "with its own FP and/or MG"; ASLRB A8.3: "Only Small Arms [EXC:
  // MOL], MG, and IFE can be used as Subsequent First Fire", Small Arms being inherent FP (Index); FPF is one of its
  // options (A8.31). A German squad moves zI4 → zJ4 toward a Russian 8-1 in zK5 holding an ATR.
  const defend = (atrHolder: 'l' | 'q', marks: Record<string, string> = {}) =>
    makeEngine({
      board: 'z',
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      extra,
      tables,
      startPhase: 'MPh',
      dice: [4, 3, 4, 3, 4, 3, 4, 3],
      pieces: [
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zI4' },
        { id: 'l', def: 'ru.L81', side: 'ru', hex: 'zK5', tags: marks['l'] ? { fire: marks['l'] } : {} },
        { id: 'q', def: 'ru.447', side: 'ru', hex: 'zK5', tags: marks['q'] ? { fire: marks['q'] } : {} },
        { id: 'a', def: 'ru.ATR', side: 'ru', heldBy: atrHolder, tags: marks['a'] ? { fire: marks['a'] } : {} },
      ],
    });
  const step = (engine: Engine, state: GameState) => {
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ4' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    return s;
  };
  const atrShots = (engine: Engine, s: GameState) => engine.legalActions(s, 'ru').filter((a) => a.type === 'defFire' && (a['decl'] as { sw: string[] }).sw.includes('a'));

  it('an ATR that First Fired is neither offered nor allowed to fire again in the MPh', () => {
    const { engine, state } = defend('l', { a: 'first' });
    const s = step(engine, state);
    expect(atrShots(engine, s)).toEqual([]);
    expect(() => act(engine, s, { type: 'defFire', decl: { units: [], sw: ['a'], target: 'zJ4' } })).toThrow(/Subsequent First Fire/);
    // The squad beside it, unmarked, still First Fires.
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'defFire' && (a['decl'] as { units: string[] }).units.includes('q'))).toBe(true);
  });

  it('a squad marked First Fire may not fire its unfired ATR in its Subsequent First Fire', () => {
    // Its ATR, unfired, may still First Fire on its own (a squad fires one SW apart from its own FP, SK1 4.0).
    const { engine, state } = defend('q', { q: 'first' });
    const s = step(engine, state);
    expect(atrShots(engine, s).every((a) => (a['decl'] as { units: string[] }).units.length === 0)).toBe(true);
    expect(() => act(engine, s, { type: 'defFire', decl: { units: ['q'], sw: ['a'], target: 'zJ4' } })).toThrow(/Subsequent First Fire/);
    const own = act(engine, s, { type: 'defFire', decl: { units: ['q'], sw: [], target: 'zJ4' } }).state;
    expect(own.pieces['q']!.tags['fire']).toBe('final');
  });

  it('an unmarked ATR First Fires and is marked First Fire; the next Player Turn clears it and it fires again', () => {
    const { engine, state } = defend('l');
    let s = step(engine, state);
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['a'], target: 'zJ4' } }).state;
    expect(s.pieces['a']!.tags['fire']).toBe('first');
    // On through the German Player Turn into the Russian one: the marker is gone and the ATR Prep Fires.
    let i = 0;
    while (!(s.attacker === 'ru' && s.phase === 'PFPh')) {
      const d = engine.currentDecision(s)!;
      const type = d.kind === 'firstFire' ? 'defPass' : 'endPhase';
      s = engine.submit(s, { type, side: d.owner, decisionId: d.id } as never).state;
      if (++i > 200) throw new Error(`stuck in ${s.phase}`);
    }
    expect(s.pieces['a']!.tags['fire']).toBeUndefined();
    expect(engine.env(s).query('fire.illegal', { decl: { units: [], sw: ['a'], target: 'zJ4' } as never, mode: 'prep', side: 'ru' }, null)).toBeNull();
  });
});
