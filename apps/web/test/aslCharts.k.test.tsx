// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { caseD, fullTkNumber } from '@asl/rules';
import { TO_KILL_AP, TO_KILL_DC, TO_KILL_FT, TO_KILL_HE, TO_KILL_HEAT } from '@asl/content';
import { ChartsDialog } from '../src/panels/Charts';
import {
  AP_CASE_D,
  AP_RANGES,
  DC_TK,
  FT_TK,
  HE_ARMORED,
  HE_COLUMNS,
  HEAT_BASIC,
  SPECIAL_CASE_D,
  SPECIAL_RANGES,
  TO_KILL_CARDS,
} from '../src/panels/aslCharts/k';
import type { AslCard, AslCell } from '../src/panels/aslCharts/model';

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
/** A Case D cell as a number, NA as null. */
const cell = (s: string) => (s === 'NA' ? null : Number(s.replace('−', '-')));
/** Every range in a printed band ("13-18", "79+": checked to 90). */
const rangesOf = (band: string): number[] => {
  const [a, b] = band.endsWith('+')
    ? [Number(band.slice(0, -1)), 90]
    : band.includes('-')
      ? band.split('-').map(Number)
      : [Number(band), Number(band)];
  return Array.from({ length: b! - a! + 1 }, (_, i) => a! + i);
};

/** The Basic TK# table (the first table) of a To Kill card, as [TK#, Gun-size tokens]; the ⁹ (HE NA) mark dropped. */
function basicRows(title: string): [number, string[]][] {
  const card = TO_KILL_CARDS.find((c): c is AslCard => 'title' in c && c.title === title)!;
  const table = card.blocks.find((b) => 'table' in b) as { table: { rows: AslCell[][] } };
  return table.table.rows.map(([tk, guns]) => [
    Number(tk),
    (typeof guns === 'string' ? guns : guns!.v!).split(', ').map((g) => g.replace('⁹', '')),
  ]);
}
/** The TK# whose row lists `token` exactly (a nationality mark is part of the token). */
const tkOf = (rows: [number, string[]][], token: string) =>
  rows.find(([, g]) => g.includes(token))?.[0];

describe('full ASL To Kill section (ASLRB C7, D3.2, C1)', () => {
  it('opens on key 7 and shows the To Kill tables, Target Facing and the Offboard Artillery aid', () => {
    act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
    press('7');
    const text = host.textContent ?? '';
    for (const s of [
      'AP To Kill Table',
      'APCR/APDS To Kill Table',
      'HEAT To Kill Table',
      'HE and Flame To Kill Table',
      'Target Facing',
      'AFV Destruction Table',
      'Offboard Artillery Firepower Chart',
      'FFE:2 Correction and Fire',
      'Rocket OBA',
    ])
      expect(text).toContain(s);
    expect(text).toContain('128L, 170L');
    expect(text).toContain('36(-8)');
    expect(text).toContain('PF (Oct43)');
    // The Russian ATR row prints red.
    expect([...host.querySelectorAll('.ch-asl .red')].some((e) => e.textContent === 'ATR')).toBe(
      true,
    );
  });

  it('the C7.31 Case D rows equal the engine, every band (C7.24)', () => {
    const rows: [keyof typeof AP_CASE_D, number][] = [
      ['le25', 20],
      ['mm37to57', 47],
      ['ge65', 88],
    ];
    for (const [row, caliber] of rows)
      AP_RANGES.forEach((band, i) => {
        for (const r of rangesOf(band))
          expect(caseD('AP', caliber, r), `${row} ${band}`).toBe(cell(AP_CASE_D[row][i]!));
      });
  });

  it('the C7.32 Case D rows equal the engine, every band', () => {
    const rows: [keyof typeof SPECIAL_CASE_D, 'APCR' | 'APDS', number][] = [
      ['apcrLe57', 'APCR', 50],
      ['apcrGe75', 'APCR', 75],
      ['apds', 'APDS', 57],
    ];
    for (const [row, ammo, caliber] of rows)
      SPECIAL_RANGES.forEach((band, i) => {
        for (const r of rangesOf(band))
          expect(caseD(ammo, caliber, r), `${row} ${band}`).toBe(cell(SPECIAL_CASE_D[row][i]!));
      });
  });

  it('the C7.31 Basic TK# equals the engine 7-12 hex AP cell (where Case D is 0) for every Gun Type it holds', () => {
    const rows = basicRows('aslK.ap.title');
    for (const [key, cells] of Object.entries(TO_KILL_AP)) {
      if (key === 'MG' || key === '12.7' || key.startsWith('ATR')) continue;
      const token = key === 'ru:76L' ? '76L⁶' : key;
      expect(tkOf(rows, token), key).toBe(cells[3]!.ap);
    }
    expect(tkOf(rows, '@MG')).toBe(TO_KILL_AP.MG![3]!.ap);
    expect(tkOf(rows, '12.7')).toBe(TO_KILL_AP['12.7']![3]!.ap);
    expect(tkOf(rows, 'ATR')).toBe(TO_KILL_AP['ATR:ge']![3]!.ap);
  });

  it('the C7.32 Basic TK# equals the engine 7-12 hex APCR/APDS cell (47L aside, below)', () => {
    const rows = basicRows('aslK.apcr.title');
    for (const [key, cells] of Object.entries(TO_KILL_AP)) {
      const special = cells[3]!.special;
      if (special === null || key === '47L') continue;
      const token =
        key === 'ru:76L'
          ? '76L⁶'
          : key === '76L'
            ? '76L⁷'
            : (tkOf(rows, key) ?? null) !== null
              ? key
              : `D${key}`;
      expect(tkOf(rows, token), key).toBe(special);
    }
  });

  it('the C7.32 47L APCR Basic TK# (13) is the full ASL engine\'s, not the Starter Kit row\'s 14', () => {
    const tkAt = (r: number) => (r >= 7 && r <= 12 ? TO_KILL_AP['47L']![3]!.special : null);
    expect(fullTkNumber(tkAt, { type: 'AT', caliber: 47, barrel: 'L' }, 'APCR', 8)).toBe(tkOf(basicRows('aslK.apcr.title'), '47L'));
  });

  it('the C7.34 HE Basic TK# by caliber column, DC and FT equal the engine', () => {
    HE_COLUMNS.forEach((col, i) => {
      const caliber = Number(col.replace('+', ''));
      expect(TO_KILL_HE.find(([c]) => caliber >= c)?.[1], col).toBe(Number(HE_ARMORED[i]));
    });
    expect(TO_KILL_HE).toHaveLength(HE_COLUMNS.length);
    expect(Number(DC_TK)).toBe(TO_KILL_DC);
    expect(Number(FT_TK)).toBe(TO_KILL_FT);
  });

  it('the C7.33 HEAT Basic TK# equals the engine for every caliber it holds', () => {
    for (const [caliber, tk] of Object.entries(TO_KILL_HEAT)) {
      const row = HEAT_BASIC.find(([, guns]) => guns.split(', ').includes(caliber));
      expect(Number(row?.[0]), caliber).toBe(tk);
    }
  });
});
