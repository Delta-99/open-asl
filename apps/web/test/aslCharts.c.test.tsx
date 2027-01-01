// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { c3BasicTh, c4Mods } from '@asl/rules';
import { ChartsDialog } from '../src/panels/Charts';
import { C3_AREA, C3_INFANTRY, C3_VEHICLE, C4_ROWS } from '../src/panels/aslCharts/c';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const press = (key: string) =>
  act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key })));
/** A chart number as printed ("−1", "+2") read as a number. */
const num = (s: string) => Number(s.replace('−', '-'));

/** Both ends of each C3 range band (the last band checked at 55 and 60 hexes). */
const BAND_RANGES: [number, number][] = [
  [0, 6],
  [7, 12],
  [13, 18],
  [19, 24],
  [25, 30],
  [31, 36],
  [37, 42],
  [43, 48],
  [49, 54],
  [55, 60],
];

describe('full ASL Ordnance section (Chapter C divider)', () => {
  it('shows the C3 To Hit Table, the C5/C6 DRM and the C-divider hit, ROF and Gun tables', () => {
    act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
    press('6');
    const page = host.querySelector('.ch-page-body')?.textContent ?? '';
    for (const text of [
      'To Hit Table',
      'C4 Gun & Ammo Basic TH# modifications',
      'Firer-based Hit Determination DRM',
      'Target-based Hit Determination DRM',
      'C⁴. Motion/Non-Stopped Firer',
      'J². Defensive First Fire vs Moving Vehicle (≤ 1 MP in firer’s LOS)',
      'Improbable Hits',
      'Critical Hits',
      'Multiple Hits',
      'Location of Vehicular Hit',
      'Conditional ROF',
      'Lost ROF',
      'Acquisition Loss',
      'Canister FP',
      'HE Equivalency',
      'Gun Manhandling Number modifications',
      'Gun Destruction Table',
      'Undeclared Target Type',
    ]) {
      expect(page, text).toContain(text);
    }
    expect(page).not.toMatch(/\bSK[1-4]\b/);
    // The C3 Vehicle row: black and red numbers per band, red marked red.
    const vehicleRow = [...host.querySelectorAll('tr')].find((tr) =>
      tr.textContent?.startsWith('Vehicle •'),
    );
    const cells = [...(vehicleRow?.querySelectorAll('td') ?? [])];
    expect(cells.map((c) => c.textContent)).toEqual(C3_VEHICLE.flat());
    expect(cells.filter((c) => c.classList.contains('red')).map((c) => c.textContent)).toEqual(
      C3_VEHICLE.map(([, r]) => r),
    );
    // Canister FP by Gun size (C8.4).
    const canister = [...host.querySelectorAll('tr')]
      .filter((tr) => /^\d+mm/.test(tr.textContent ?? ''))
      .map((tr) => tr.textContent);
    expect(canister).toEqual(['37mm12', '57mm16', '75mm20', '105mm24']);
  });

  it('prints the engine’s C3 Basic TH# for every Target Type, band and colour', () => {
    BAND_RANGES.forEach((ends, i) => {
      for (const range of ends) {
        expect(c3BasicTh('VTT', range, false), `VTT black ${range}`).toBe(num(C3_VEHICLE[i]![0]));
        expect(c3BasicTh('VTT', range, true), `VTT red ${range}`).toBe(num(C3_VEHICLE[i]![1]));
        expect(c3BasicTh('ITT', range, false), `ITT black ${range}`).toBe(num(C3_INFANTRY[i]![0]));
        expect(c3BasicTh('ITT', range, true), `ITT red ${range}`).toBe(num(C3_INFANTRY[i]![1]));
        expect(c3BasicTh('ATT', range, true), `ATT ${range}`).toBe(num(C3_AREA[i]!));
      }
    });
  });

  it('prints the engine’s C4 modifications for every row and band', () => {
    // Each row isolates one modification: a 75mm Gun firing HE unless the row is about caliber or ammunition.
    const gun = (over: Record<string, unknown>) => ({
      type: 'Gun',
      caliber: 75,
      nationality: 'ru',
      ...over,
    });
    const rows: [keyof typeof C4_ROWS, Record<string, unknown>, string, string][] = [
      ['star', gun({ barrel: '*' }), 'HE', 'c4.short'],
      ['l', gun({ barrel: 'L' }), 'HE', 'c4.long'],
      ['ll', gun({ barrel: 'LL' }), 'HE', 'c4.extraLong'],
      ['apcr', gun({}), 'APCR', 'c4.apcr'],
      ['apcr', gun({}), 'APDS', 'c4.apcr'],
      ['smoke', gun({}), 'SMOKE', 'c4.smoke'],
      ['le57', gun({ caliber: 57 }), 'HE', 'c4.le57'],
      ['le40', gun({ caliber: 40 }), 'HE', 'c4.le40'],
    ];
    for (const [row, def, ammo, id] of rows) {
      BAND_RANGES.forEach((ends, i) => {
        for (const range of ends) {
          const mods = c4Mods({ def, ammo, range } as unknown as Parameters<typeof c4Mods>[0]);
          const value = mods.filter((m) => m.id === id).reduce((a, m) => a + m.value, 0);
          expect(value, `${row} ${ammo} at ${range}`).toBe(num(C4_ROWS[row][i]!));
        }
      });
    }
  });

  // The divider's "> 54" column prints −4 for ≤ 57mm and APDS/APCR at any range; C4.2/C4.3 (and the engine) take −1 per
  // 12 hexes or fraction beyond 12, so from 61 hexes the modification is −5 and grows on. The chart keeps the divider's
  // −4 and its card notes the rule.
  it.todo(
    'C4 "> 54" ≤ 57mm and APDS/APCR cells (−4) vs the engine beyond 60 hexes (−5 and more; C4.2, C4.3)',
  );
});
