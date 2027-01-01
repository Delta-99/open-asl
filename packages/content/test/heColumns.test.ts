import { describe, expect, it } from 'vitest';
import { obaFp, type CounterDef, type GunDef } from '@asl/rules';
import { SK1_TABLES, aslExtraCounters, sk3Counters, sk4Counters, withCanister } from '../src';

/*
 * C.6: "A Gun (or OBA) firing HE uses the highest FP column whose Caliber Size listing is ≤ the firing Gun/OBA's Caliber
 * Size; e.g., a 100 or 105mm Gun ... uses the 20 FP column, but a 90mm Gun ... the 16 FP column." The OBA chart gives the
 * same listing from 60mm up (`obaFp`); the Area Target Type attacks with half that FP (C3.33), a Critical Hit with double.
 */

const guns = (): GunDef[] => {
  const base = sk3Counters();
  const all: Record<string, CounterDef> = { ...sk4Counters(), ...withCanister({ ...base, ...aslExtraCounters(base) }) };
  return Object.values(all).flatMap((d) => (d.kind === 'gun' ? [d as GunDef] : d.kind === 'vehicle' && d.ma ? [{ ...d.ma, id: d.id, nationality: d.nationality } as GunDef] : [])).filter((g) => g.ammo?.he);
};
const atMost = (fp: number) => [...SK1_TABLES.iftColumns].filter((c) => c <= fp).pop()!;

describe('C.6: the IFT column of a Gun\'s HE', () => {
  it('every Gun of 60mm or more fires HE on the column its caliber lists (the 100mm+ the 20 column, 80mm+ the 16)', () => {
    const big = guns().filter((g) => g.caliber >= 60);
    expect(big.length).toBeGreaterThan(20);
    for (const g of big) {
      const fp = obaFp(g.caliber).fp;
      if (g.type !== 'MTR') expect(SK1_TABLES.gunColumn(g, 'ITT'), g.id).toBe(fp);
      // The Area Target Type: half the FP (C3.33); a Critical Hit: double, the 36 column at most (C.7 adds its DRM).
      expect(SK1_TABLES.gunColumn(g, 'ATT'), g.id).toBe(atMost(fp / 2));
      expect(SK1_TABLES.gunColumn(g, 'CH'), g.id).toBe(atMost(Math.min(36, fp * 2)));
    }
  });
});

/*
 * C6.5: Case N's ½" Acquired counter is for a Gun "of ≥ 20mm other than a mortar" (a mortar fires only on the Area Target
 * Type, so it only ever acquires a Location: `ordnance.illegal` "A Mortar must use the Area Target Type"). No Gun or
 * vehicle MA in the counter set is below 20mm but the Carrier B's 14mm BATR (British Vehicle Note Q), an ATR, which as a
 * LATW never acquires (C6.5 "[EXC: not FT or LATW]"; `packages/rules/test/asl/carrierBatr.test.ts`), and the M16 MGMC's
 * 12.7 MG MA (U.S. Vehicle Note 38), MG ordnance (A9.61), which never acquires either. So the caliber limit never removes
 * a ½" counter those exceptions have not already removed.
 */
describe('C6.5: the Guns that may place a ½" Acquired counter', () => {
  it('every Gun and vehicle MA but an ATR or a MG is of 20mm or more', () => {
    const base = sk3Counters();
    const all: Record<string, CounterDef> = { ...sk4Counters(), ...withCanister({ ...base, ...aslExtraCounters(base) }) };
    const ord = Object.values(all).flatMap((d) => (d.kind === 'gun' ? [d as GunDef] : d.kind === 'vehicle' && d.ma ? [{ ...d.ma, id: d.id } as GunDef] : []));
    expect(ord.length).toBeGreaterThan(40);
    // A MG Main Armament (the M16 MGMC's 12.7, U.S. Vehicle Note 38) fires as MG ordnance (A9.61), which never acquires.
    expect(ord.filter((g) => !(g.caliber >= 20) && g.type !== 'ATR' && g.type !== 'MG').map((g) => `${g.id} ${g.caliber}`)).toEqual([]);
    expect(ord.filter((g) => !(g.caliber >= 20)).map((g) => `${g.id} ${g.type} ${g.caliber}`).sort()).toEqual(['am.M16MGMC MG 12.7', 'br.carrb ATR 14']);
  });
});
