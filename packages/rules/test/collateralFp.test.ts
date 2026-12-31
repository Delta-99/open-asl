import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import type { CounterDef } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { COUNTERS, RU_VS_GE, TABLES, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * The Collateral Attack of a MG hit on an AFV (SK4 7.12; ASLRB D.8): "Using the same original effects DR that resolved the
 * attack vs the AFV, make another attack vs the crew using the IFT firepower of the attacking weapon and ammo type". A
 * MG's IFT firepower is its own printed FP (an MMG's 4), not the 1 FP column of AP ammunition from a Gun under 37mm.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** The "All MG" row (VTT 10 at 1-6 hexes) and the MG AP To Kill row (6). */
const tables = {
  toHit: ((def, tt, range) => (def.type === 'MG' || def.type === 'ATR' ? (tt === 'VTT' && range >= 1 && range <= 12 ? { black: 10, ch: 0, red: 10, chRed: 0 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
  toKill: ((def, ammo, range) => (def.type === 'MG' || def.type === 'ATR' ? (ammo === 'AP' ? 6 : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
};
const pz = (hex: string, tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 0, ca: 0, ...tags } });
/** A 6 FP HMG, as the Starter Kit's. */
const counters = { 'ru.HMG': { ...COUNTERS['ru.MMG']!, id: 'ru.HMG', type: 'HMG', fp: 6, range: 12, rof: 3 } as CounterDef };
/** A Russian squad with a MMG (4 FP, ROF 2), or `mg`, in yK5, three hexes from the panzer in yK8. */
const game = (dice: number[], pzTags: Record<string, string | number | boolean> = { ce: true }, mg = 'ru.MMG') =>
  makeEngine({ scenario: RU_VS_GE, extra, startPhase: 'PFPh', dice, tables, counters, pieces: [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'yK5' }, { id: 'm', def: mg, side: 'ru', heldBy: 'q' }, pz('yK8', pzTags)] });
const fire = (engine: Engine, state: GameState) => act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'yK8', targetType: 'VTT' } } as never);
const toNextTurn = (engine: Engine, state: GameState) => {
  let s = state;
  for (let i = 0; i < 60 && !(s.phase === 'RPh' && s.attacker === 'ge'); i++) {
    const d = engine.currentDecision(s)!;
    s = act(engine, s, { type: d.kind === 'firstFire' ? 'defPass' : 'endPhase', side: d.owner } as never).state;
  }
  return s;
};

describe('a MG hit\'s Collateral Attack uses the MG\'s own IFT FP (SK4 7.12; ASLRB D.8)', () => {
  it('a MMG hit that does nothing to the AFV attacks its CE crew on the 4 FP column, with the same DR (+2 CE)', () => {
    // To Hit 2+3 = 5 (colored 3 > white 2: hull); To Kill 5+4 = 9 against Final TK 6 − 6 = 0: no effect on the AFV.
    const { engine, state } = game([2, 3, 5, 4]);
    const r = fire(engine, state);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'none', finalTk: 0 });
    expect(ev(r, 'sk3.collateral')[0]).toMatchObject({ target: 'pz', column: 4, drm: 2, dr: [5, 4] });
  });

  it('a HMG\'s crew attack is on its 6 FP column and the crew takes that result; the game goes on into the next Player Turn', () => {
    // To Kill 2+2 = 4: no effect (Final TK 0). Collateral: 4 + 2 CE = 6 on the 6 FP column, not the 1 FP column's.
    const { engine, state } = game([2, 3, 2, 2], { ce: true }, 'ru.HMG');
    const r = fire(engine, state);
    const col = ev(r, 'sk3.collateral')[0]!;
    expect(col).toMatchObject({ column: 6, drm: 2 });
    expect(col['result']).toEqual(TABLES.ift(6, 6));
    expect(col['result']).not.toEqual(TABLES.ift(1, 6));
    // Into the German Player Turn: the panzer is still on the board and may act.
    const s = toNextTurn(engine, r.state);
    expect(s.attacker).toBe('ge');
    expect(s.pieces['pz']).toBeDefined();
  });

  it('D.8 table note 2: an ATR hit that does nothing to the AFV attacks its CE crew on the ATR\'s own 1 FP column', () => {
    const { engine, state } = game([2, 3, 5, 4], { ce: true }, 'ru.ATR');
    const r = fire(engine, state);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'none' });
    expect(ev(r, 'sk3.collateral')[0]).toMatchObject({ target: 'pz', column: 1, drm: 2, dr: [5, 4] });
  });

  it('a BU AFV takes no Collateral Attack', () => {
    const { engine, state } = game([2, 3, 5, 4], {});
    expect(ev(fire(engine, state), 'sk3.collateral')).toHaveLength(0);
  });
});
