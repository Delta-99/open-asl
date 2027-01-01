// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ChartsDialog } from '../src/panels/Charts';
import { MISC_CARDS } from '../src/panels/aslCharts/e';
import type { AslCard, AslCell } from '../src/panels/aslCharts/model';
import { aslE } from '../src/i18n/en/aslE';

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

const openMisc = () => {
  act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
  press('9');
};

/** The card whose title is `title` (an English text). */
const card = (title: string): Element => {
  const c = [...host.querySelectorAll('.ch-card')].find(
    (e) => e.querySelector('h3')?.textContent === title,
  );
  expect(c, title).toBeTruthy();
  return c!;
};
const rowsOf = (c: Element) =>
  [...c.querySelectorAll('table.ch-asl tbody tr')].map((tr) =>
    [...tr.children].map((td) => td.textContent?.trim()),
  );

describe('full ASL binder: Chapter E divider (Miscellaneous section)', () => {
  it('draws the night cards with their rule numbers (E1)', () => {
    openMisc();
    const text = host.textContent ?? '';
    for (const t of [
      'NVR Change',
      'Starshells / IR',
      'Freedom of Movement',
      'Straying',
      'Night Combat',
      'Recon drm',
    ])
      expect(text).toContain(t);
    expect(card('NVR Change').textContent).toContain('E1.12');
    expect(card('Starshells / IR').textContent).toContain('MMC, CE AFV crew');
  });

  it('prints the NVR Modifier grid of E1.11: Cloud Cover by Moon Phase', () => {
    openMisc();
    const rows = rowsOf(card('NVR Table (DYO)'));
    expect(rows).toContainEqual(['None', '0', '+1', '+2']);
    expect(rows).toContainEqual(['Scattered', '−1', '0', '+1']);
    expect(rows).toContainEqual(['Overcast', '−2', '−1', '0']);
  });

  it('prints the Jitter Fire doubles table (E1.55) and the E3 DYO Temperate Weather Chart row by row', () => {
    openMisc();
    expect(rowsOf(card('Jitter Fire: Straying DR doubles'))[5]).toEqual([
      '12',
      'Moving unit(s) Jitter Fire',
    ]);
    const weather = rowsOf(card('DYO Temperate Weather Chart'));
    expect(weather).toHaveLength(11);
    expect(weather[0]).toEqual(['2', 'Mud', 'Overcast', 'Fog/Mist', 'Gusty']);
    expect(weather[10]).toEqual(['12', 'Snow*', 'Mud & Overcast', 'Snow*', 'Snow']);
  });

  it('prints the Air Support Availability Table with its exponents (H1.531)', () => {
    openMisc();
    const rows = rowsOf(card('Air Support Availability Table'));
    expect(rows[0]).toEqual(['German†', '—', '—', '7⁵', '6*⁵', '5*⁴', '4*³', '3*³', '2*³']);
    expect(rows[8]).toEqual(['Finland@@', '—', '—', '3', '3¹', '4¹', '4¹', '6⁴', '4¹']);
  });

  it('lists the Sighting TC DRM of E7.3 and the Glider Crash dr of E8.23', () => {
    openMisc();
    expect(card('Sighting TC DRM').textContent).toContain('Target is not entirely concealed/HIP');
    expect(card('Glider Crash dr').textContent).toContain('Bocage does not create a Blind Hex.');
  });

  it('every table row has as many columns as its heading', () => {
    const width = (r: AslCell[]) =>
      r.reduce<number>((n, c) => n + (typeof c === 'string' ? 1 : (c.span ?? 1)), 0);
    for (const c of MISC_CARDS as AslCard[])
      for (const b of c.blocks) {
        if (!('table' in b) || !b.table.head) continue;
        const w = width(b.table.head[0]!);
        const rowSpans: number[] = [];
        b.table.rows.forEach((r, ri) => {
          const carried = rowSpans.filter((end) => end >= ri).length;
          expect(width(r) + carried, `${c.title} row ${ri}`).toBe(w);
          r.forEach(
            (cell) => typeof cell !== 'string' && cell.rows && rowSpans.push(ri + cell.rows - 1),
          );
        });
      }
  });

  it('holds no message with braces and every key is in the E catalog', () => {
    for (const v of Object.values(aslE)) expect(v).not.toMatch(/[{}]/);
    const keys = JSON.stringify(MISC_CARDS).match(/aslE\.[\w.]+/g) ?? [];
    for (const key of keys) expect(aslE, key).toHaveProperty([key]);
  });
});
