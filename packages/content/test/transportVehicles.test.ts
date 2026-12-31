import { describe, expect, it } from 'vitest';
import type { VehicleDef } from '@asl/rules';
import { ASSETS, COUNTERS } from '../src';

const v = (id: string) => COUNTERS[id] as VehicleDef;

describe('trucks and unarmored tractors (ASLRB D1.5, D1.14, D1.15, D1.21, D1.7)', () => {
  it('reads the #PP, the T#, the movement type and the two ★ of an unarmored vehicle', () => {
    expect(v('ge.opel')).toMatchObject({ kind: 'vehicle', movementType: 'truck', unarmored: true, pp: 21, tow: 7, mp: 28, tracked: false, targetSize: 'normal' });
    expect(v('ru.ZIS5')).toMatchObject({ movementType: 'truck', unarmored: true, pp: 29, tow: 4, mp: 21 });
    expect(v('am.ton212')).toMatchObject({ movementType: 'truck', unarmored: true, pp: 29, tow: 5, mp: 28 });
    // A white upper ★ is a Small Target (D1.74).
    expect(v('br.cwt15')).toMatchObject({ movementType: 'truck', unarmored: true, pp: 14, tow: 9, targetSize: 'small' });
    // The SdKfz 7 prints its T# as "T-4".
    expect(v('ge.sdkfz7')).toMatchObject({ movementType: 'halftrack', unarmored: true, pp: 19, tow: -4, mp: 17 });
    expect(v('ge.sdkfz11')).toMatchObject({ movementType: 'halftrack', unarmored: true, pp: 16, tow: 6 });
  });

  it('an unarmored vehicle has every AF 0, no MA, and a lower-case cs# kept for its Passengers (D5.6)', () => {
    for (const id of ['ge.opel', 'ru.ZIS5', 'am.ton212', 'br.cwt15', 'ge.sdkfz7', 'ge.sdkfz11']) {
      const d = v(id);
      expect(d.af.hull).toEqual({ front: 0, side: 0, rear: 0 });
      expect(d.ma).toBeUndefined();
      expect(d.csPassengersOnly).toBe(true);
      expect(ASSETS.counters[id]?.front, id).toBeTruthy();
      expect(ASSETS.counters[id]?.back, id).toBeTruthy();
    }
  });

  it('no Starter Kit vehicle gains a Passenger capacity, a T# or a movement type', () => {
    for (const id of ['ge.pzivh', 'ru.T34M43', 'ge.psw2341', 'am.M8AC']) {
      const d = v(id);
      expect(d.pp).toBeUndefined();
      expect(d.tow).toBeUndefined();
      expect(d.movementType).toBeUndefined();
      expect(d.unarmored).toBeUndefined();
    }
  });
});
