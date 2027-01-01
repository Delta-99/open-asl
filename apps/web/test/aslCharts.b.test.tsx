// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { OPEN_GROUND_MF, SK4_TERRAIN } from '@asl/rules';
import { ChartsDialog } from '../src/panels/Charts';
import { TERRAIN_CHART_ROWS } from '../src/panels/aslCharts/b';
import type { AslCell, AslText } from '../src/panels/aslCharts/model';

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

/** A Terrain Chart row's cells as printed, by the key of its terrain name. */
function chartRow(name: AslText): string[] {
  const row = TERRAIN_CHART_ROWS.flat().find((r) => typeof r[0] !== 'string' && r[0]!.k === name);
  if (!row) throw new Error(`no row ${name}`);
  return row.map((c: AslCell) => (typeof c === 'string' ? c : (c.v ?? '')));
}
/** The Direct Fire TEM of a TEM cell ("+1/−1" → 1, "0*" → 0, "+3(+1*)" → 3). */
const directTem = (cell: string) => Number(cell.replace(/−/g, '-').match(/^[+-]?\d+/)![0]);
/** The Infantry MF of a cost cell ("2 R" → 2, "1½" → 1.5). */
const infantryMf = (cell: string) =>
  Number(
    cell
      .replace('½', '.5')
      .replace(/^1\.5$/, '1.5')
      .match(/^\d+(\.5)?/)![0],
  );

describe('full ASL binder: Chapter B (Terrain)', () => {
  it('shows the B Terrain Chart and the divider tables on the Terrain page', () => {
    act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
    press('5');
    const page = host.querySelector('.ch-page-body')?.textContent ?? '';
    expect(page).toContain('14.8 Olive Grove*');
    expect(page).toContain('ALL B*/Z D R');
    expect(page).toContain('Pv No Ent/HIP Mines');
    expect(page).toContain('Railroad Movement Costs Chart');
    expect(page).toContain('2 L [5 + COT B1]');
    expect(page).toContain('Kindling Numbers');
    expect(page).toContain('Stone Building/Rubble, Orchard, Olive Groves');
    expect(page).toContain('Environmental Conditions (EC)');
    expect(page).toContain('Clearance attempts');
    expect(page).toContain('Sewer emergence');
    expect(page).toContain('Smoke summary');
    expect(page).toContain('Original 12');
    expect(page).not.toMatch(/\bSK[1-4]\b/);
    // Concealment Terrain is printed in red.
    const redNames = [...host.querySelectorAll('.ch-asl th.red')].map((e) => e.textContent);
    expect(redNames).toContain('13. Woods ▲');
    expect(redNames).not.toContain('1. Open Ground');
  });

  it('every Terrain Chart row has the chart’s fifteen columns', () => {
    for (const rows of TERRAIN_CHART_ROWS)
      for (const r of rows) {
        const width = r.reduce((n, c) => n + (typeof c === 'string' ? 1 : (c.span ?? 1)), 0);
        expect(width).toBe(15);
      }
  });

  // The engine's terrain table (SK4_TERRAIN, used by full ASL games): Infantry MF, Direct Fire TEM and Kindle/Spread
  // numbers equal the chart's.
  const engineRows: [AslText, string][] = [
    ['aslB.tc.t.open', 'open'],
    ['aslB.tc.t.woods', 'woods'],
    ['aslB.tc.t.orchard', 'orchard'],
    ['aslB.tc.t.grain', 'grain'],
    ['aslB.tc.t.brush', 'brush'],
    ['aslB.tc.t.woodenBuilding', 'building-wood'],
    ['aslB.tc.t.stoneBuilding', 'building-stone'],
  ];
  for (const [name, id] of engineRows)
    it(`agrees with the engine's ${id}: Infantry MF, TEM, Kindle/Spread`, () => {
      const row = chartRow(name);
      const def = SK4_TERRAIN[id]!;
      expect(infantryMf(row[4]!)).toBe(def.mf);
      expect(directTem(row[3]!.replace('FFMO: −1*', '0'))).toBe(def.tem);
      expect(row[12]).toBe(def.fire ? `${def.fire.kindle}/${def.fire.spread}` : '—');
    });

  it('agrees with the engine on rubble (3 MF; wooden +2, stone +3 TEM) and shellholes (+1 TEM)', () => {
    const rubble = chartRow('aslB.tc.t.rubble');
    expect(infantryMf(rubble[4]!)).toBe(SK4_TERRAIN['rubble-stone']!.mf);
    expect(infantryMf(rubble[4]!)).toBe(SK4_TERRAIN['rubble-wood']!.mf);
    expect(rubble[3]).toBe('+2 or +3*');
    expect([SK4_TERRAIN['rubble-wood']!.tem, SK4_TERRAIN['rubble-stone']!.tem]).toEqual([2, 3]);
    // Rubble kindles as the building it was (B24.6): the engine gives wooden 7/8 and stone 8/9, the chart's buildings.
    expect(SK4_TERRAIN['rubble-wood']!.fire).toEqual({ kindle: 7, spread: 8 });
    expect(SK4_TERRAIN['rubble-stone']!.fire).toEqual({ kindle: 8, spread: 9 });
    const shell = chartRow('aslB.tc.t.shellholes');
    expect(directTem(shell[3]!)).toBe(SK4_TERRAIN.shellholes!.tem);
    // "1 or 2*": 2 MF into the shellhole, or 1 MF treating the hex as Open Ground (B2.4), the engine's separate step.
    expect(shell[4]).toBe('1 or 2*');
    expect([OPEN_GROUND_MF, SK4_TERRAIN.shellholes!.mf]).toEqual([1, 2]);
  });
});
