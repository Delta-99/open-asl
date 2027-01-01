import { describe, expect, it } from 'vitest';
import { vehicleMgDefs, vehicleUsNumber, type VehicleDef } from '@asl/rules';
import { CHAPTER_H, chapterHFields, withListedSa } from '../src/chapterH';
import { COUNTERS } from '../src';
import { BRITISH_CREWED } from '../src/counters';

const v = (id: string) => COUNTERS[id] as VehicleDef;
const vehicles = Object.values(COUNTERS).filter((d): d is VehicleDef => d.kind === 'vehicle');

/**
 * Where the counter and the Chapter H Listing disagree on a flag both print: the counter decides, as it does in play.
 * - A truck's Listing AF cell is blank where the counter prints the unarmored ★ (D1.21: soft-skinned).
 * - The M8 AC counter is OT where the Listing's OT cell is blank. (The NKL-26's OT, which only the Listing marks, is merged
 *   from the Listing: `openTopped` in its entry.)
 */
const KNOWN_DIFFS: Record<string, string[]> = {
  'ge.opel': ['unarmored'],
  'ge.sdkfz7': ['unarmored'],
  'ge.sdkfz11': ['unarmored'],
  'ru.ZIS5': ['unarmored'],
  'am.ton212': ['unarmored'],
  'br.cwt15': ['unarmored'],
  'am.M8AC': ['openTopped'],
};

describe('Chapter H vehicle data', () => {
  it('covers every vehicle counter, and names no counter that does not exist', () => {
    for (const d of vehicles) expect(CHAPTER_H[BRITISH_CREWED[d.id] ?? d.id], d.id).toBeDefined();
    for (const id of Object.keys(CHAPTER_H)) expect(COUNTERS[id]?.kind, id).toBe('vehicle');
  });

  it('cites every value: a Vehicle Note, a Listing row or a D rule', () => {
    for (const [id, h] of Object.entries(CHAPTER_H)) {
      expect(h.note ?? h.noteMissing, id).toBeTruthy();
      for (const [field, val] of Object.entries(h))
        if (val && typeof val === 'object' && 'value' in val) expect((val as { cite: string }).cite, `${id} ${field}`).toMatch(/^(H-[a-z]{2} |H1\.|D\d)/);
    }
  });

  it('agrees with the counter on what both print, but for the listed differences', () => {
    for (const [id, h] of Object.entries(CHAPTER_H)) {
      const d = v(id);
      const l = h.listing;
      if (!l) continue;
      const pairs: [string, boolean, boolean][] = [
        ['gyro', !!d.gyro, !!l.gyro],
        ['schuerzen', !!d.schuerzen, !!l.schuerzen],
        ['radioless', !!d.radioless, !!l.radioless],
        ['openTopped', !!d.openTopped, !!l.openTopped],
        ['unarmored', !!d.unarmored, !!l.unarmored],
        ['partiallyArmored', !!d.partiallyArmored, !!l.partiallyArmored],
      ];
      const diffs = pairs.filter(([, a, b]) => a !== b).map(([f]) => f);
      expect(diffs, id).toEqual(KNOWN_DIFFS[id] ?? []);
    }
  });

  it('fills the vehicle definitions: class, weight, optional armament, Riders, ESB', () => {
    expect(v('ge.pzivh')).toMatchObject({ vehicleClass: 'MT', weight: 25, riders: 'class', esbDrm: 2, noteLetters: ['B', 'S'] });
    expect(v('ge.pzivh').optionalArmament).toEqual([{ weapon: 'AAMG', fp: 2, from: '1944', to: '1945', rf: 1.3 }]);
    expect(v('ge.spw2511')).toMatchObject({ vehicleClass: 'ht', riders: 'smcOnly' });
    expect(v('br.carra')).toMatchObject({ vehicleClass: 'APC', riders: 'carrier' });
    expect(v('ge.sdkfz2')).toMatchObject({ vehicleClass: 'ht', riders: 'crewOrHs' });
    expect(v('ru.NKL26')).toMatchObject({ vehicleClass: 'aerosan', riders: 'aerosan', partiallyArmored: 'sideRear' });
    expect(v('am.LVT4')).toMatchObject({ vehicleClass: 'APC', amphibious: 'amphibian', waterMp: 3 });
    expect(v('am.M4dd')).toMatchObject({ amphibious: 'DD' });
    expect(v('ge.pzivj').opTank).toBe(true);
    // The ® with a dated Vehicle Note (D14.1): the T-34 M41 is radio-equipped from 1943 (Russian Note C), the Type 95 HA-GO
    // from 1945 (Japanese Note C); the BT-7 M37's ® has no date.
    expect(v('ru.T34M41')).toMatchObject({ radioless: true, radiolessNote: true, radioFrom: { year: 1943 } });
    expect(v('ja.ty95hago')).toMatchObject({ radioless: true, radioFrom: { year: 1945 } });
    expect(v('ru.BT7M37').radioless).toBe(true);
    expect(v('ru.BT7M37').radioFrom).toBeUndefined();
    expect(v('ge.pzvie').sa).toMatch(/^M7/);
    expect(v('x.cycle1').riders).toBe('motorcycle');
    // Riders ride "on the outside of an AFV" (ASLRB D6.2): an unarmored truck or halftrack carries SMC as Passengers instead.
    for (const id of ['ge.opel', 'ge.sdkfz7', 'ge.sdkfz11', 'ge.kfz120', 'ru.ZIS5', 'am.ton212', 'am.DUKW', 'br.cwt15']) expect(v(id).riders).toBeUndefined();
    // ESB (D2.5) is a tracked vehicle's: none for an armored car or a truck.
    expect(v('am.M8AC').esbDrm).toBeUndefined();
    expect(v('ge.opel').esbDrm).toBeUndefined();
    // A vehicle with no optional armament has none.
    expect(v('ru.T34M41').optionalArmament).toBeUndefined();
    expect(chapterHFields('no.such')).toEqual({});
  });

  it('gives the counter\'s ordnance SA only where the Listing\'s SA column lists it, with its Vehicle Note\'s B# (D1.34, D3.7)', () => {
    expect(v('am.M3MT').saGun).toEqual({ mount: 'B', type: 'AT', caliber: 75, ammo: { he: true, ap: true }, b: 11 });
    expect(v('am.M3MT').ma).toMatchObject({ caliber: 37, barrel: 'LL', b: 11, rof: 1 });
    expect(withListedSa('no.such', { saGun: v('am.M3MT').saGun })).toEqual({});
    // The Marder III(t)H: ★T (D1.22) and the (t) chassis' zero ESB DRM (German Multi-Applicable Note E).
    expect(v('ge.mardiiih')).toMatchObject({ partiallyArmored: 'turretRear', openTopped: true, esbDrm: 0, vehicleClass: 'TD' });
    // The PzKpfw III(Fl): its MA is a turret FT, FP 30, X11 (D1.3, D1.8).
    expect(v('ge.pziiifl')).toMatchObject({ ft: { mount: 'T', fp: 30, range: 1, x: 11, ma: true }, turret: '1MT', vehicleClass: 'MT', variant: true });
    expect(v('ge.pziiifl').ma).toBeUndefined();
  });

  it('makes no MA non-functioning for an Overrun (D7.11): no vehicle in the game carries a note that says so (no 94*, Sturmtiger or U.S. Note V)', () => {
    expect(Object.keys(CHAPTER_H).filter((id) => v(id)?.ovrMaNotFunctioning)).toEqual([]);
    expect(chapterHFields('x', undefined)).toEqual({});
    // Where an entry sets it, the definition carries it.
    const saved = CHAPTER_H['ge.pzivh']!;
    CHAPTER_H['ge.pzivh'] = { ...saved, ovrMaNotFunctioning: { value: true, cite: 'D7.11' } };
    try {
      expect(chapterHFields('ge.pzivh')).toMatchObject({ ovrMaNotFunctioning: true });
    } finally {
      CHAPTER_H['ge.pzivh'] = saved;
    }
  });

  it('gives the Carrier A, alone, a BMG MA that may be repositioned as an AAMG (British Vehicle Note 64)', () => {
    expect(vehicles.filter((d) => d.bmgAsAamg).map((d) => d.id)).toEqual(['br.carra']);
    expect(v('br.carra')).toMatchObject({ maMg: { mg: 'bmg' }, mg: { bmg: 2 } });
  });

  it('gives the SPW 251/sMG\'s CMG its range of 16 (German Vehicle Note 58), every other vehicular MG the normal range', () => {
    expect(vehicles.filter((d) => d.mgRange).map((d) => d.id)).toEqual(['ge.spw251mg']);
    const mgs = (id: string) => Object.fromEntries(vehicleMgDefs(v(id)).map((d) => [d.id, d]));
    expect(mgs('ge.spw251mg')).toMatchObject({ 'ge.spw251mg.cmg': { range: 16, fp: 7 }, 'ge.spw251mg.aamg': { range: 8, fp: 3 } });
    expect(mgs('ge.pzivh')['ge.pzivh.cmg']).toMatchObject({ range: 12 });
  });

  it('gives the M8 AC its Gyrostabilizer (the Listing\'s G, D11.1) where the VASL counter back omits it', () => {
    expect(v('am.M8AC')).toMatchObject({ gyro: true, reverseCost: 4 });
  });

  it('keeps the counter values the Starter Kit reads (crew Morale, smoke, T#)', () => {
    // The Tiger's ML:9 and M7 mine dischargers are kept apart from its crew Morale and sD (D11.4, H German K).
    expect(v('ge.pzvie')).toMatchObject({ mineDischargers: 7, crewMoralePrinted: 9 });
    expect(v('ge.pzvie').crewMorale).not.toBe(9);
    // The SdKfz 7 prints T-4 (C10.1: it tows any Gun of M# ≥ -4).
    expect(v('ge.sdkfz7').tow).toBe(-4);
  });

  it('gives the new vehicle types their movement types and the Chapter H data their rules read (D12, D15, D16, D17)', () => {
    // D17.1: an Aerosan is "a sixth type of vehicle for land movement", not Fully Tracked (the white ski bar).
    for (const id of ['ru.NKL26', 'ru.RF8GAZ98']) expect(v(id), id).toMatchObject({ tracked: false, movementType: 'aerosan', vehicleClass: 'aerosan' });
    // D12.1, D12.5: wagons and sledges move by the Horse Drawn column; D15.1: motorcycles by the Motorcycle column.
    expect(v('x.wagon')).toMatchObject({ tracked: false, movementType: 'horseDrawn' });
    expect(v('x.wagon').sledge).toBeUndefined();
    expect(v('x.sledge')).toMatchObject({ movementType: 'horseDrawn', sledge: true, tow: 6 });
    expect(v('x.cycle2')).toMatchObject({ movementType: 'motorcycle', motorcycle: { size: 2, sidecar: false, m: 10, targetDrm: -1 } });
    expect(v('x.sidecar3')).toMatchObject({ movementType: 'motorcycle', pp: 3, motorcycle: { size: 3, sidecar: true, m: 9 } });
    // German Note 95: the Kfz 1/20's +3 Target Size in a Water Obstacle (D16.3's +2 otherwise).
    expect(v('ge.kfz120').waterTargetDrm).toBe(3);
    expect(v('am.DUKW').waterTargetDrm).toBeUndefined();
    // U.S. Note 51: the LVT4's ramp, and its AAMG as three MG (MA 6 FP, two 4 FP secondaries).
    expect(v('am.LVT4')).toMatchObject({ rampPassengers: true, mg: { aamg: 6, aamgSecondary: [4, 4] } });
    expect(v('am.DUKW').rampPassengers).toBeUndefined();
    // Russian Note Q (the NKL-26: Stun = Recall) and Notes 47.2/47.3 (the AAMG arcs); the NKL-26 is OT by its Listing.
    expect(v('ru.NKL26')).toMatchObject({ stunRecall: true, aamgArc: 'notRearVca', openTopped: true });
    expect(v('ru.RF8GAZ98')).toMatchObject({ aamgArc: 'sideCenterlines' });
    expect(v('ru.RF8GAZ98').stunRecall).toBeUndefined();
    // U.S. Note 54: the Jeep, a vehicle of ≤ 2 tons an LVT4 may carry (Note 51).
    expect(v('am.Jeep')).toMatchObject({ movementType: 'truck', unarmored: true, weight: 1.5, mp: 37, pp: 9, tow: 10, cs: 2, groundPressure: 'low', targetSize: 'verySmall' });
  });

  it('defines the Horse counters (A13.1, A13.32, A13.34) and the bicycles, SW of one PP (D15.8, D15.82)', () => {
    for (const size of [1, 2, 3] as const) {
      expect(COUNTERS[`x.horse${size}`]).toMatchObject({ kind: 'horse', size, mf: 12 });
      expect(COUNTERS[`x.bicycle${size}`]).toMatchObject({ kind: 'sw', type: 'Bicycle', pp: 1, bicycle: { size } });
    }
  });

  it('carries the 3-in. mortar Carrier\'s dm mortar as its inherent SW, Removed as the 76mm mortar of the date (British Vehicle Note 67, British Ordnance Note 2)', () => {
    expect(v('br.carr3in')).toMatchObject({ carriedSw: [{ kind: 'MTR76' }], maDismantled: true });
    expect(v('br.carr3in').removable).toEqual([{ weapon: 'AAMG', sw: 'LMG' }, { weapon: 'carried', sw: 'MTR76', dm: true }]);
    expect(COUNTERS['br.MTR76s']).toMatchObject({ kind: 'gun', caliber: 76, minRange: 6, maxRange: 36 });
    expect(COUNTERS['br.MTR76']).toMatchObject({ kind: 'gun', caliber: 76, minRange: 3, maxRange: 63 });
  });

  it('gives a vehicle its US# (A1.6): 4, or 5 when a large or very large target', () => {
    expect(vehicleUsNumber(v('ge.pzivh'))).toBe(4);
    expect(vehicleUsNumber(v('ge.pzvie'))).toBe(v('ge.pzvie').targetSize === 'large' || v('ge.pzvie').targetSize === 'veryLarge' ? 5 : 4);
    expect(vehicleUsNumber({ ...v('ge.pzivh'), targetSize: 'large' })).toBe(5);
    expect(vehicleUsNumber({ ...v('ge.pzivh'), targetSize: 'small' })).toBe(4);
  });
});
