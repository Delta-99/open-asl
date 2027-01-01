// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Piece, QueryEnv } from '@asl/engine';
import { hobDrm, hobResults, type MmcDef } from '@asl/rules';
import { SK1_TABLES } from '@asl/content';
import { ChartsDialog } from '../src/panels/Charts';
import {
  HEAT_OF_BATTLE,
  IIFT,
  LEADER_CREATION,
  iiftCells,
  symbolRanges,
} from '../src/panels/aslCharts/a';
import { t } from '../src/i18n';

/*
 * The full ASL binder's Chapter A sections (Infantry Fire, Close Combat, Infantry). The tables the engine rolls against
 * are held equal to it: the A7 IFT (transcribed below from the divider, ASLRB p. A63) and the IIFT's standard columns
 * (A7.37), the A11.11 CCT and its red Hand-to-Hand Kill numbers, the A18.2 Leader Creation bands and drm, and the A15.1
 * Heat of Battle results and DRM.
 */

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
const open = (key: string) => {
  act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
  press(key);
  return host.querySelector('.ch-page-body')!;
};
const card = (page: Element, title: string) =>
  [...page.querySelectorAll('.ch-card')].find((c) => c.querySelector('h3')?.textContent === title)!;
const rows = (el: Element) =>
  [...el.querySelectorAll('tr')].map((tr) => [...tr.children].map((c) => c.textContent?.trim()));

/** The A7 IFT as printed on the divider: per FP column, results from Final DR ≤ 0 upward ("—" beyond). */
const A7_IFT: Record<number, string> = {
  1: '1KIA K/1 1MC 1MC NMC PTC',
  2: '2KIA 1KIA K/1 1MC 1MC NMC PTC',
  4: '2KIA 1KIA K/2 2MC 1MC 1MC NMC PTC',
  6: '3KIA 2KIA 1KIA K/2 2MC 1MC 1MC NMC PTC',
  8: '3KIA 2KIA 1KIA K/2 2MC 2MC 1MC 1MC NMC PTC',
  12: '3KIA 2KIA 1KIA K/3 3MC 2MC 2MC 1MC 1MC NMC PTC',
  16: '4KIA 3KIA 2KIA 1KIA K/3 3MC 2MC 2MC 1MC 1MC NMC PTC',
  20: '4KIA 3KIA 2KIA 1KIA K/4 4MC 3MC 2MC 2MC 1MC 1MC NMC PTC',
  24: '5KIA 4KIA 3KIA 2KIA 1KIA K/4 4MC 3MC 2MC 2MC 1MC 1MC NMC PTC',
  30: '6KIA 5KIA 4KIA 3KIA 2KIA 1KIA K/4 4MC 3MC 2MC 2MC 1MC 1MC NMC PTC',
  36: '7KIA 6KIA 5KIA 4KIA 3KIA 2KIA 1KIA K/4 4MC 3MC 2MC 2MC 1MC 1MC NMC PTC',
};
const a7 = (col: number, dr: number) => A7_IFT[col]!.split(' ')[dr] ?? '';
const engineIft = (col: number, dr: number) => {
  const r = SK1_TABLES.ift(col, dr);
  return r.kind === 'none'
    ? ''
    : r.kind === 'KIA'
      ? `${r.n}KIA`
      : r.kind === 'K'
        ? `K/${r.n}`
        : r.kind === 'MC'
          ? `${r.n}MC`
          : r.kind;
};

describe('Infantry Fire (A7)', () => {
  it("the engine's IFT is the A7 IFT, every cell of every column", () => {
    expect(SK1_TABLES.iftColumns).toEqual([1, 2, 4, 6, 8, 12, 16, 20, 24, 30, 36]);
    for (const col of SK1_TABLES.iftColumns)
      for (let dr = 0; dr <= 15; dr++)
        expect(engineIft(col, dr), `${col} FP, DR ${dr}`).toBe(a7(col, dr));
  });

  it('keeps the IIFT off the Fire page while play offers no Incremental IFT option (A7.37 is optional)', () => {
    act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
    press('1');
    expect(host.textContent).toContain('Infantry Fire Table (IFT)');
    expect(host.querySelector('.ch-page-body')?.textContent).not.toMatch(/Incremental IFT|IIFT/);
  });

  it("the IIFT's standard columns are the A7 IFT (A7.371)", () => {
    const std = IIFT.filter((c) => c.std);
    expect(std.map((c) => c.fp)).toEqual([
      '1',
      '2',
      '4',
      '6',
      '8',
      '12',
      '16',
      '20',
      '24',
      '30',
      '36+',
    ]);
    for (const c of std) {
      const col = parseInt(c.fp);
      iiftCells(c).forEach((cell, dr) =>
        expect(cell.result, `${c.fp} FP, DR ${dr}`).toBe(a7(col, dr)),
      );
    }
  });

  it('the IIFT has every column, 1 to 36+, each worsening as the DR rises', () => {
    expect(IIFT.map((c) => c.fp)).toEqual([
      '1',
      '1½',
      '2',
      '2½',
      '3',
      '3½',
      '4',
      '4½',
      '5',
      ...Array.from({ length: 30 }, (_, i) => String(i + 6)),
      '36+',
    ]);
    const rank = (r: string) => {
      const x = r.replace(/[()]/g, '');
      if (!x) return 0;
      if (x.endsWith('KIA')) return 100 + parseInt(x);
      if (x.startsWith('K/')) return 50 + +x.slice(2);
      if (x === 'NMC') return 2;
      if (x === 'PTC') return 1;
      return 10 + parseInt(x);
    };
    for (const c of IIFT) {
      const ranks = iiftCells(c).map((cell) => rank(cell.result));
      expect(ranks.length, c.fp).toBe(16);
      for (let i = 1; i < ranks.length; i++)
        expect(ranks[i]!, `${c.fp} FP, DR ${i}`).toBeLessThanOrEqual(ranks[i - 1]!);
    }
  });

  it('the IFT result symbols are those of the A7 divider in every standard column', () => {
    // Read from the A7 IFT: per symbol, the DRs printing it in columns 1 … 36+.
    const A7: Record<string, string[]> = {
      r: ['', '2', '2', '2–3', '2–3', '2–3', '2–4', '2–4', '2–5', '2–6', '2–7'],
      R: ['', '', '', '2', '2', '2', '2–3', '2–3', '2–4', '2–5', '2–6'],
      k: ['', '', '', '2', '2', '2', '3', '3', '4', '5', '6'],
      K: ['', '', '', '', '', '', '2', '2', '2–3', '2–4', '2–5'],
      u: ['', '', '', '', '', '2', '2–3', '2–3', '2–4', '2–5', '2–6'],
      G: ['', '', '', '', '', '3', '4', '4', '5', '6', '7'],
      g: ['', '', '', '', '', '', '', '', '', '2–5', '2–6'],
      o: ['', '', '', '', '', '', '', '', '', '', '2–6'],
      O: ['', '', '', '', '', '', '', '', '', '', '7–15'],
    };
    expect(symbolRanges(IIFT.filter((c) => c.std))).toEqual(A7);
  });

  it('shows the column weapons and ★ Vehicle line, the FP modifiers with their footnotes, the DRM and Fire Lanes', () => {
    const page = open('1');
    const cols = rows(card(page, 'IFT columns: weapons and ★ Vehicle line'));
    expect(cols).toContainEqual(['12', '70', '8', 'A-P Minefields; PFk; C37']);
    expect(cols).toContainEqual(['36+', '200+', '13', 'A-T Mine; Set DC']);
    const fpm = rows(card(page, 'IFT FP Modifiers'));
    expect(fpm).toContainEqual([
      '×3',
      'TPBF vs same Location, or same hex vs PRCa d e',
      'A7.21; A7.211',
    ]);
    expect(fpm).toContainEqual([
      'FRU & +1',
      'Assault Fire (AFPh)EXC: Opportunity Fire, Long-Range Fire',
      'A7.36',
    ]);
    const drm = rows(card(page, 'IFT DRM'));
    expect(drm).toContainEqual(['−3', 'Set DC (and no TEM)', 'A23.71']);
    expect(drm).toContainEqual(['−2', 'Hazardous Movementa f', 'A4.62']);
    expect(card(page, 'Fire Lanes').textContent).toContain(
      'one column left of the MG’s normal IFT FP',
    );
    expect(card(page, 'IFT result symbols').textContent).toContain(
      'A-T Mine Attack DR eliminates an AFV*',
    );
  });
});

describe('Close Combat (A11)', () => {
  /** The A11.11 CCT as printed: odds, black Kill #, red (Hand-to-Hand) Kill #. */
  const A11_11: [string, number, number][] = [
    ['<1-8', 0, 2],
    ['1-8', 1, 3],
    ['1-6', 2, 4],
    ['1-4', 3, 5],
    ['1-2', 4, 6],
    ['1-1', 5, 7],
    ['3-2', 6, 8],
    ['2-1', 7, 9],
    ['3-1', 8, 10],
    ['4-1', 9, 11],
    ['6-1', 10, 12],
    ['8-1', 11, 13],
    ['10-1', 12, 14],
    ['>10-1', 13, 15],
  ];

  it("the engine's CCT is the A11.11 CCT: every odds column, black and red Kill number", () => {
    expect(SK1_TABLES.ccOddsColumns.map((c) => c.replace(':', '-'))).toEqual(
      A11_11.map(([o]) => o),
    );
    for (const [odds, kill, hth] of A11_11) {
      const c = odds.replace('-', ':');
      expect(SK1_TABLES.ccKill(c), odds).toBe(kill);
      expect(SK1_TABLES.ccKillHth(c), odds).toBe(hth);
    }
  });

  it('shows the CC modifiers with the vehicle-only ones apart, CCV and Ambush', () => {
    const page = open('2');
    const ccm = rows(card(page, 'CC FP or DR Modifiers'));
    expect(ccm).toContainEqual(['−2', 'vs Withdrawing Infantryper Covering unit: +1', 'A11.2']);
    expect(ccm).toContainEqual(['vs vehicles only (CC vs a vehicle succeeds on DR ≤ CCV)']);
    expect(ccm).toContainEqual([
      '',
      'Original 2 DRdr 1: burns; 2: eliminated; 3: immobilized',
      'A11.501',
    ]);
    expect(card(page, 'CCT notes: Sequential CC and CCV').textContent).toContain(
      'Squad 5, Crew 4, HS 3, SMC 2',
    );
    expect(rows(card(page, 'Ambush'))).toContainEqual(['−2', 'Concealed', '']);
  });
});

describe('Infantry (A4, A12, A14-A18, A26)', () => {
  it("the Leader Creation bands are the engine's (A18.2)", () => {
    const band = (dr: number) =>
      LEADER_CREATION.find(([b]) => {
        if (b.startsWith('≥')) return dr >= +b.slice(2);
        if (b.startsWith('≤')) return dr <= +b.slice(2);
        return b.split(', ').map(Number).includes(dr);
      })![1];
    for (let dr = -3; dr <= 10; dr++) {
      const id = SK1_TABLES.leaderCreation('al', 7, dr);
      const m = id && /L(\d)(\d)$/.exec(id);
      const engine = m ? `${m[1]}${m[1] === '6' ? '+' : '-'}${m[2]}` : 'None';
      const chart = band(dr);
      expect(typeof chart === 'string' ? chart : t(chart.k!), `dr ${dr}`).toBe(engine);
    }
  });

  it("the Leader Creation drm are the engine's: −1 U.S./British/German, +1 Russian/Italian, +1 Morale ≤ 6, +1 broken, −1 per odds column < 1-1", () => {
    const lc = SK1_TABLES.leaderCreation;
    // A final dr of 2 creates an 8-0; of 1, an 8-1; of 3, an 8-0; so a dr of 2 shows the drm's sign.
    for (const n of ['ge', 'am', 'br']) expect(lc(n, 7, 2), n).toBe(`${n}.L81`);
    for (const n of ['ru', 'it']) expect(lc(n, 7, 3), n).toBe(`${n}.L70`);
    expect(lc('al', 6, 3)).toBe('al.L70');
    expect(lc('al', 7, 3, true)).toBe('al.L70');
    expect(lc('al', 7, 2, false, 1)).toBe('al.L81');
    expect(lc('al', 7, 2, false, 0, -1)).toBe('al.L81');
  });

  /** A stub env over one counter, every query answering its default except those given. */
  const unit = (
    d: Partial<MmcDef>,
    tags: Record<string, unknown> = {},
    answers: Record<string, unknown> = {},
  ) => {
    const def = {
      id: 'x',
      kind: 'squad',
      quality: '1',
      fp: 4,
      range: 4,
      morale: 7,
      brokenMorale: 7,
      selfRally: false,
      assaultFire: false,
      elrExempt: false,
      ...d,
    } as MmcDef;
    const piece = {
      id: 'p',
      defId: 'x',
      side: 'a',
      loc: { kind: 'hex', hex: 'A1' },
      tags,
    } as unknown as Piece;
    const env = {
      statics: { counters: { x: def } },
      state: { pieces: { p: piece } },
      query: (q: string, _a: unknown, dflt: unknown) => (q in answers ? answers[q] : dflt),
    } as unknown as QueryEnv;
    return { env, piece };
  };

  it("the Heat of Battle results are the engine's (A15.1): ≤ 6 hero, 5-8 Battle Hardening, 9-11 berserk, ≥ 12 surrender; non-elite Italians ≥ 10", () => {
    expect(HEAT_OF_BATTLE.map(([dr]) => dr)).toEqual(['≤ 6', '5–8', '9–11', '≥ 12']);
    const ge = unit({ nationality: 'ge' });
    const it_ = unit({ nationality: 'it' });
    const expected = (f: number) => [
      ...(f <= 6 ? ['hero'] : []),
      ...(f >= 5 && f <= 8 ? ['harden'] : []),
      ...(f >= 9 && f <= 11 ? ['berserk'] : []),
      ...(f >= 12 ? ['surrender'] : []),
    ];
    for (let f = -2; f <= 15; f++)
      expect(hobResults(ge.env, ge.piece, f), `Final DR ${f}`).toEqual(expected(f));
    expect(hobResults(it_.env, it_.piece, 10)).toEqual(['surrender']);
    expect(hobResults(it_.env, it_.piece, 9)).toEqual(['berserk']);
  });

  it("the Heat of Battle DRM are the engine's (A15.1)", () => {
    const drm = (
      d: Partial<MmcDef>,
      tags: Record<string, unknown> = {},
      answers: Record<string, unknown> = {},
    ) => {
      const u = unit(d, tags, answers);
      return hobDrm(u.env, u.piece, false).value;
    };
    expect(drm({ nationality: 'ge', quality: 'E' })).toBe(-1);
    expect(drm({ nationality: 'br' })).toBe(-1);
    expect(drm({ nationality: 'fi' })).toBe(-1);
    expect(drm({ nationality: 'ge' }, { broken: true })).toBe(1);
    expect(drm({ nationality: 'ge' }, {}, { 'unit.inexperienced': true })).toBe(1);
    expect(drm({ nationality: 'fr' })).toBe(1);
    expect(drm({ nationality: 'ru' })).toBe(2);
    expect(drm({ nationality: 'al' })).toBe(2);
    expect(drm({ nationality: 'it' })).toBe(3);
    expect(drm({ nationality: 'ja' })).toBe(4);
  });

  it('shows the Concealment Loss/Gain grid, the MF/PP chart, Control and the VP values', () => {
    const page = open('3');
    const clg = rows(card(page, 'Concealment Loss/Gain Table (Δ)'));
    expect(clg).toContainEqual([
      'Infantry (not manning a Gun)',
      '“?”/HIP lost',
      'ABCD',
      'ABCD',
      'E',
      'E',
      'F',
      'F',
    ]);
    expect(clg).toContainEqual(['“?” gained', '[NA]', '[NA]', 'I', '[NA]', 'J', 'K']);
    const reds = [...card(page, 'Concealment Loss/Gain Table (Δ)').querySelectorAll('td.red')].map(
      (e) => e.textContent,
    );
    expect(reds.slice(0, 7)).toEqual(['“?”/HIP lost', 'ABCD', 'ABCD', 'E', 'E', 'F', 'F']);
    const mf = rows(card(page, 'MF/PP Chart'));
    expect(mf).toContainEqual([
      'CX MMC w/Leader',
      '[3]',
      '6/6',
      '6/6',
      '6/6',
      '6/6',
      '6/6',
      '6/5',
      '5/4',
      '4/3',
      '3/2',
      '2/1',
      '1/0',
    ]);
    expect(rows(card(page, 'Control'))).toContainEqual([
      'Armed vehicle / its PRC',
      'Yes (D)',
      'Yes (D, E)',
      'No',
    ]);
    expect(rows(card(page, 'Leader Creation (Δ)'))).toContainEqual(['4, 5', '7-0']);
    expect(card(page, 'Victory Points (VP)').textContent).toContain('Carrier HS are worth 2 VP');
    expect(card(page, 'Sniper Attack (Δ)').textContent).toContain('Sniper Check DRM (A14.4)');
  });
});
