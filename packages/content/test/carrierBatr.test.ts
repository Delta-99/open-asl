import { describe, expect, it } from 'vitest';
import type { Piece } from '@asl/engine';
import { ordnanceOf, removablesOf, statics } from '@asl/rules';
import type { CounterDef, VehicleDef } from '@asl/rules';
import { COUNTERS, SK1_TABLES, newGame, scenarioById } from '../src';

/*
 * The Carrier B's BATR Main Armament (Chapter H British listing "BATR†"; British Vehicle Note Q) on the real charts: the
 * ATR row of the To Hit Table (Vehicle Target Type only) and the ATR To Kill numbers, Basic TK# 5 for a British ATR
 * (ASLRB C7.31: the red Basic TK# 6 row is the Russian, Finnish, Japanese, Italian and Dutch ATR's).
 */
const env = { statics: { counters: COUNTERS }, state: { pieces: {} } } as never;
const piece = (defId: string): Piece => ({ id: 'v', defId, side: 'br', loc: { kind: 'hex', hex: 'uQ5' }, tags: {} }) as Piece;

describe('British Vehicle Note Q: the Carrier B\'s BATR MA', () => {
  it('the counter carries it: an ATR MA, "1" Multiple ROF, "[12]TH"', () => {
    const d = COUNTERS['br.carrb'];
    expect(d?.kind === 'vehicle' && d.ma).toMatchObject({ type: 'ATR', rof: 1, maxRange: 12, ammo: { he: false, ap: true } });
  });

  it('attacks Personnel with one FP (ASLRB C13.24), and may be Scrounged/Removed as the British ATR (Note Q)', () => {
    const d = COUNTERS['br.carrb'];
    expect(d?.kind === 'vehicle' && d.ma?.ife).toBe(1);
    expect(ordnanceOf(env, piece('br.carrb'))).toMatchObject({ ife: 1 });
    expect(d?.kind === 'vehicle' && d.removable).toContainEqual({ weapon: 'MA', sw: 'ATR' });
    expect(COUNTERS['br.ATR']).toMatchObject({ kind: 'sw', type: 'ATR', fp: 1 });
  });

  it('fires on the ATR row, Vehicle Target Type only, and kills on the non-red ATR numbers', () => {
    const g = ordnanceOf(env, piece('br.carrb'))!;
    expect(g).toMatchObject({ type: 'ATR', vehicle: true, maxRange: 12 });
    expect(SK1_TABLES.gunColumn(g, 'ITT')).toBeNull();
    expect(SK1_TABLES.toHit(g, 'VTT', 2)).toEqual(SK1_TABLES.toHit({ ...g, nationality: 'ge' }, 'VTT', 2));
    // The German row (7 6 6 5): Basic TK# 5, the same as a British ATR's.
    expect(SK1_TABLES.toKill(g, 'AP', 2)).toBe(SK1_TABLES.toKill({ ...g, nationality: 'ge' }, 'AP', 2));
    expect(SK1_TABLES.toKill(g, 'AP', 2)).not.toBeNull();
    // A Japanese ATR takes the red row.
    expect(SK1_TABLES.toKill({ ...g, nationality: 'ja' }, 'AP', 2)).toBe(SK1_TABLES.toKill({ ...g, nationality: 'ru' }, 'AP', 2));
  });
});

describe('a full ASL scenario\'s counters hold the SW its vehicles\' weapons become (D6.631, D10.5, D10.51; British Vehicle Note Q)', () => {
  const { engine, state } = newGame(scenarioById('asl-testbed-transports')!, 'carrier-batr', { los: 'grid' });
  const env = engine.env(state);
  const counters = statics(env).counters;

  it('the Carrier B\'s crew may Remove its BATR as the British ATR, which a Scrounge also gives', () => {
    expect(counters['br.ATR']).toMatchObject({ kind: 'sw', type: 'ATR' });
    const carrier = Object.values(state.pieces).find((p) => p.defId === 'br.carrb')!;
    expect(removablesOf(env, carrier, 'crew')).toContainEqual(expect.objectContaining({ weapon: 'MA', sw: 'ATR', defId: 'br.ATR' }));
  });

  it('every vehicle\'s Removable weapon, inherent SW and ATR MA has its nationality\'s SW counter, where one exists', () => {
    const missing: string[] = [];
    for (const d of Object.values(counters).filter((c): c is VehicleDef & CounterDef => c.kind === 'vehicle')) {
      const nat = d.nationality;
      const kinds = [...(d.removable ?? []).map((r) => r.sw), ...(d.carriedSw ?? []).map((c) => c.kind), ...(d.ma?.type === 'ATR' ? ['ATR'] : [])];
      const ids = kinds.flatMap((k) => (k === 'BAZ' ? [43, 44, 45].map((y) => `${nat}.BAZ${y}`) : k === 'MTR76' ? [`${nat}.MTR76`, `${nat}.MTR76s`] : [k.includes('.') ? k : `${nat}.${k}`]));
      for (const id of ids) if (COUNTERS[id] && !counters[id]) missing.push(`${d.id} → ${id}`);
    }
    expect(missing).toEqual([]);
  });
});
