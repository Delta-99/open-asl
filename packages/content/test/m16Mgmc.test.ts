import { describe, expect, it } from 'vitest';
import type { Piece } from '@asl/engine';
import { ordnanceOf, type VehicleDef } from '@asl/rules';
import { COUNTERS, SK1_TABLES } from '../src';

/*
 * The M16 MGMC as the counter and Chapter H give it (U.S. Vehicle Notes 38, V, AA): a 12.7mm MG MA with IFE 24 and ROF 3,
 * "4 TK DR" on the 12.7 column of the AP To Kill Table, "[16]TH", "VCA ≤ level NA", "CE: +1SRT", "MA: AA".
 */
const env = { statics: { counters: COUNTERS }, state: { pieces: {} } } as never;
const piece: Piece = { id: 'v', defId: 'am.M16MGMC', side: 'am', loc: { kind: 'hex', hex: 'uQ5' }, tags: {} } as Piece;

describe('U.S. Vehicle Note 38: the M16 MGMC\'s data', () => {
  const d = COUNTERS['am.M16MGMC'] as VehicleDef;

  it('carries its notes as fields, none left unread', () => {
    expect(d.ma).toMatchObject({ type: 'MG', caliber: 12.7, rof: 3, ife: 24, maxRange: 16 });
    expect(d).toMatchObject({ tkDrCount: 4, vcaLevelNa: true, ceTurretSideRearDrm: 1, maAa: true, maNotRemovable: true, turret: 'T', openTopped: true });
    expect(d.counterNotes).toBeUndefined();
  });

  it('its MA fires To Hit on the All MG row to 16 hexes and kills on the 12.7 column (ASLRB A9.61, C7.31)', () => {
    const g = ordnanceOf(env, piece)!;
    expect(g).toMatchObject({ type: 'MG', caliber: 12.7, vehicle: true, maxRange: 16, ife: 24 });
    expect(SK1_TABLES.toHit(g, 'VTT', 16)).not.toBeNull();
    // The 12.7 column: Basic TK# 5 at 7-12 hexes, 6 at 3-6.
    expect(SK1_TABLES.toKill(g, 'AP', 10)).toBe(5);
    expect(SK1_TABLES.toKill(g, 'AP', 4)).toBe(6);
  });
});
