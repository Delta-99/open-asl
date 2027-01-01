import { describe, expect, it } from 'vitest';
import type { QueryEnv } from '@asl/engine';
import { basicTk, caseD, fullTkNumber, type GunDef, type ShotCtx, type VehicleDef } from '@asl/rules';
import { COUNTERS, SK1_TABLES as TABLES, TO_KILL_AP } from '../src';

/*
 * The full ASL To Kill numbers (ASLRB C7.11, C7.24, C7.31, C7.32): a Gun's Basic TK# (its 7-12 hex cell, where Case D
 * changes nothing) plus the Case D range change. Within 24 hexes they are the Starter Kit table's own cells, which print the
 * same numbers with Case D folded in; beyond it the Case D chart goes on to 79+ hexes, NA where no To Kill is possible.
 */

/** The Starter Kit table's six bands (0-1, 2, 3-6, 7-12, 13-18, 19-24), a range in each. */
const BANDS = [1, 2, 4, 8, 15, 20];
const SK_BANDS: [number, number][] = [[0, 1], [2, 2], [3, 6], [7, 12], [13, 18], [19, 24]];
const defOf = (key: string): Pick<GunDef, 'type' | 'caliber'> => ({ type: 'AT', caliber: Number(/(\d+)/.exec(key.replace(/^[a-z]+:/, ''))![1]) });

describe('The To Kill number with Case D (ASLRB C7.24, C7.31, C7.32)', () => {
  it('within 24 hexes every AP cell of the To Kill Table is its Basic TK# plus Case D', () => {
    for (const [key, row] of Object.entries(TO_KILL_AP)) {
      if (key === 'MG' || key === '12.7' || key.startsWith('ATR')) continue;
      const def = defOf(key);
      BANDS.forEach((range, i) => {
        const tkAt = (r: number) => row[SK_BANDS.findIndex(([a, b]) => r >= a && r <= b)]?.ap ?? null;
        expect(fullTkNumber(tkAt, def, 'AP', range), `${key} at ${range}`).toBe(row[i]!.ap);
      });
    }
  });

  it('and every APCR/APDS cell is its Basic TK# plus the APCR (by caliber) or the APDS row', () => {
    for (const [key, row] of Object.entries(TO_KILL_AP)) {
      if (row[3]!.special === null) continue;
      const def = defOf(key);
      const basic = row[3]!.special;
      const fits = (ammo: 'APCR' | 'APDS') => BANDS.every((range, i) => basic + caseD(ammo, def.caliber, range)! === row[i]!.special);
      if (key === '50' || key === '47L') continue;
      expect(fits('APCR') || fits('APDS'), key).toBe(true);
    }
  });

  it('the 50 APCR at 19-24 hexes: the C7.32 chart (14 - 4 = 10), not the Starter Kit cell (8)', () => {
    // The Starter Kit table prints 8 in that one cell, -6 from the Basic TK# 14, where the C7.32 APCR <= 57mm row gives -4
    // (as it does for the 50L). Full ASL follows the chart; the Starter Kit keeps its own cell.
    const row = TO_KILL_AP['50']!;
    expect(row[5]!.special).toBe(8);
    const tkAt = (r: number) => row[SK_BANDS.findIndex(([a, b]) => r >= a && r <= b)]?.special ?? null;
    expect(fullTkNumber(tkAt, { type: 'AT', caliber: 50 }, 'APCR', 20)).toBe(10);
    BANDS.slice(0, 5).forEach((range, i) => expect(fullTkNumber(tkAt, { type: 'AT', caliber: 50 }, 'APCR', range)).toBe(row[i]!.special));
  });

  it('the 47L APCR: Basic TK# 13 as C7.32 lists it with the 45LL, not the Starter Kit row it shares with the 50 (14)', () => {
    const row = TO_KILL_AP['47L']!;
    expect(row[3]!.special).toBe(14);
    const tkAt = (r: number) => row[SK_BANDS.findIndex(([a, b]) => r >= a && r <= b)]?.special ?? null;
    const def = { type: 'AT', caliber: 47, barrel: 'L', nationality: 'ja' } as const;
    // Case D APCR <= 57mm: +3, +2, +1, 0, -2, -4 over the six bands to 24 hexes, then -6 at 25-30 and NA from 31.
    expect(BANDS.map((range) => fullTkNumber(tkAt, def, 'APCR', range))).toEqual([16, 15, 14, 13, 11, 9]);
    expect(fullTkNumber(tkAt, def, 'APCR', 30)).toBe(7);
    expect(fullTkNumber(tkAt, def, 'APCR', 31)).toBeNull();
    // Its AP keeps the Starter Kit's 7-12 cell, which is the C7.31 Basic TK# 11.
    expect(fullTkNumber((r) => TABLES.toKill({ id: 'ja.AT47L', nationality: 'ja', kind: 'gun', type: 'AT', caliber: 47, barrel: 'L' } as unknown as GunDef, 'AP', r), def, 'AP', 8)).toBe(11);
  });

  it('the British 25-pounder and a 105mm Gun firing AP: C7.31 Basic TK# 13 and 14, where the Starter Kit table has no row', () => {
    const pdr = { id: 'br.AR88', nationality: 'br', kind: 'gun', type: 'ART', caliber: 88 } as unknown as GunDef;
    const how = { id: 'ge.AR105', nationality: 'ge', kind: 'gun', type: 'ART', caliber: 105 } as unknown as GunDef;
    expect(TABLES.toKill(pdr, 'AP', 8)).toBeNull();
    expect(TABLES.toKill(how, 'AP', 8)).toBeNull();
    // Case D for >= 65mm: +1 at 0-1 hex, 0 to 18 hexes, -1 at 19-24 and 25-30.
    expect([1, 8, 20, 30].map((r) => fullTkNumber((x) => TABLES.toKill(pdr, 'AP', x), pdr, 'AP', r))).toEqual([14, 13, 12, 12]);
    expect([1, 8, 20].map((r) => fullTkNumber((x) => TABLES.toKill(how, 'AP', x), how, 'AP', r))).toEqual([15, 14, 13]);
    // A German 88 (an 88L or 88LL) is not the 25-pounder.
    expect(fullTkNumber(() => null, { type: 'ART', caliber: 88, nationality: 'ge' }, 'AP', 8)).toBeNull();
  });

  it('Deliberate Immobilization reads the Basic TK# at 7-12 hexes, where Case D is 0 (C5.71, C7.11): a 20L is 6, not its 3-6 hex 7', () => {
    const env = { statics: { tables: TABLES } } as unknown as QueryEnv;
    const sc = (def: Partial<GunDef>, ammo: string) => ({ def: { kind: 'gun', type: 'AT', ...def }, ammo }) as unknown as ShotCtx;
    // C7.31 Case D for 25mm or less is +1 at 3-6 hexes; the 20L's Basic TK# is 6.
    expect(basicTk(env, sc({ nationality: 'ge', caliber: 20, barrel: 'L' }, 'AP'))).toBe(6);
    // APCR is +1 at 3-6 hexes too: the 50L's APCR Basic TK# is 17, the 47L's the C7.32 chart's 13.
    expect(basicTk(env, sc({ nationality: 'ge', caliber: 50, barrel: 'L' }, 'APCR'))).toBe(17);
    expect(basicTk(env, sc({ nationality: 'ja', caliber: 47, barrel: 'L' }, 'APCR'))).toBe(13);
    // C7.24 EX: the 50L's AP Basic TK# 13.
    expect(basicTk(env, sc({ nationality: 'ge', caliber: 50, barrel: 'L' }, 'AP'))).toBe(13);
  });

  it('the U.S. 57mm recoilless rifle fires HEAT at Basic TK# 11 (C7.33: the black 57, with the 65, 75 and 94)', () => {
    const rcl = { id: 'am.RCL57', nationality: 'am', kind: 'gun', type: 'RCL', caliber: 57 } as unknown as GunDef;
    expect(TABLES.toKill(rcl, 'HEAT', 3)).toBe(11);
  });

  it('the 76 and the 152, which the Starter Kit chart lacks, take their C7.31 Basic TK# (12, 21): the T-34 M40 and the SU-152', () => {
    for (const [id, basic] of [['ru.T34M40', 12], ['ru.SU152', 21]] as const) {
      const ma = COUNTERS[id]!.kind === 'vehicle' ? (COUNTERS[id] as VehicleDef).ma! : null;
      const def = { ...ma!, id, nationality: 'ru' } as GunDef;
      expect(TABLES.toKill(def, 'AP', 8), id).toBe(basic);
      expect(fullTkNumber((r) => TABLES.toKill(def, 'AP', r), def, 'AP', 30), id).toBe(basic - 1);
    }
  });

  it('C7.24 EX: a 50L firing AP at 25 hexes at a rear Target Facing: 13 + 1 - 2 = 12, a Final TK# of 4 against AF 8', () => {
    const def = { id: 'ge.AT50L', nationality: 'ge', kind: 'gun', type: 'AT', caliber: 50, barrel: 'L' } as unknown as GunDef;
    const tk = fullTkNumber((r) => TABLES.toKill(def, 'AP', r), def, 'AP', 25);
    expect(tk).toBe(11);
    expect(tk! + 1 - 8).toBe(4);
  });

  it('goes on beyond 24 hexes to NA: AP 37-57mm from 61 hexes, ≥ 65mm from 79; APCR ≤ 57mm from 31; APDS from 49', () => {
    expect(caseD('AP', 50, 60)).toBe(-5);
    expect(caseD('AP', 50, 61)).toBeNull();
    expect(caseD('AP', 75, 78)).toBe(-5);
    expect(caseD('AP', 75, 79)).toBeNull();
    expect(caseD('AP', 20, 55)).toBeNull();
    expect(caseD('APCR', 45, 30)).toBe(-6);
    expect(caseD('APCR', 45, 31)).toBeNull();
    expect(caseD('APCR', 75, 48)).toBe(-7);
    expect(caseD('APDS', 57, 48)).toBe(-4);
    expect(caseD('APDS', 57, 49)).toBeNull();
  });
});
