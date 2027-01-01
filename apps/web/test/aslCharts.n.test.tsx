// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Piece, QueryEnv } from '@asl/engine';
import { CARRY_PP, hobDrm, type CounterDef, type MmcDef } from '@asl/rules';
import { COUNTERS, scenarioById, staticsFor } from '@asl/content';
import { ChartsDialog } from '../src/panels/Charts';
import { NCC, strength, type NccRow } from '../src/panels/aslCharts/n';

/*
 * The full ASL binder's "Armies & SW" section: the A./G. National Capabilities Chart and the Support Weapons Chart of the
 * Chapter A divider. The chart's squad, HS and crew rows are held equal to the engine's counters (BPV, A1.4; Morale and
 * broken Morale, A1.23; the FP, Range and Morale underscores, A1.21-.23; the Smoke Placement Exponent, A1.21), and its
 * HoB DRM column to the engine's Heat of Battle DRM (A15.1).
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
const open = () => {
  act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
  press('4');
  return host.querySelector('.ch-page-body')!;
};
const rowTexts = (page: Element) =>
  [...page.querySelectorAll('tr')].map((tr) => [...tr.children].map((c) => c.textContent?.trim()));

describe('Armies & SW (full ASL)', () => {
  it('draws the National Capabilities Chart with its marks: underscores, superscripts, spans', () => {
    const page = open();
    const text = page.textContent ?? '';
    expect(text).toContain('A./G. National Capabilities Chart');
    const rows = rowTexts(page);
    // German SS AE row: nationality, crews, LG, then the row; the ordnance columns span the German block.
    expect(rows).toContainEqual([
      'German',
      '2-2-8⁸ (8) · 1-2-7⁷ (7)',
      '4',
      'SS (E)ᴬᴱ',
      '8̲⁵-3̲-8̲⁹',
      '18',
      '3-3-8̲⁸',
      '7',
      'Black',
      '8B/3R',
      '≤2',
      '0',
      'Smoke',
    ]);
    expect(rows).toContainEqual(['C', '4-3̲-6⁵', '5', '2-3-6⁴', '2']);
    // Japanese Reduced-Strength squads under the Full-Strength ones.
    expect(rows.find((r) => r[0] === 'Japanese')?.slice(0, 8)).toEqual([
      'Japanese',
      '2-2-8 (10) · *1-2-8 · 1-2-7⁸ (8)',
      '5',
      'E',
      '4²-4-8 · *3²-4-8',
      '16',
      '2-3-8⁸',
      '7',
    ]);
    // U.S.M.C. has its own LG inside the American block.
    expect(rows.find((r) => r[0] === 'U.S.M.C.')).toEqual([
      'U.S.M.C.',
      '2-2-8⁸ (8)',
      '4.5',
      '⚓ (E)',
      '7̲³-6̲-8̲⁸',
      '17',
      '3-4-8̲⁷',
      '7',
    ]);
    expect(rows).toContainEqual([
      'Partisan',
      '',
      '7',
      '*',
      '3-3-7̲⁶',
      '6',
      '1-2-7̲⁵',
      '2',
      'Red',
      '',
      '',
      '+1',
      '—',
    ]);
    // Red TH# colours are red.
    const italianTh = [...page.querySelectorAll('td.red')].map((e) => e.textContent);
    expect(italianTh).toContain('Red');
    expect(text).toContain('If the Majority Squad Type is 3-3-7 or 3-3-6');
    expect(text).toContain('Hand-to-Hand CC & Hara-Kiri');
  });

  it('every nationality row has the same number of cells once spans are counted', () => {
    const page = open();
    const table = page.querySelector('table.ch-asl')!;
    const grid: number[] = [];
    [...table.querySelectorAll('tbody tr')].forEach((tr, ri) => {
      for (const c of tr.children) {
        const rs = Number(c.getAttribute('rowspan') ?? 1);
        const cs = Number(c.getAttribute('colspan') ?? 1);
        for (let k = 0; k < rs; k++) grid[ri + k] = (grid[ri + k] ?? 0) + cs;
      }
    });
    expect(new Set(grid)).toEqual(new Set([13]));
    expect(grid.length).toBe(
      NCC.reduce((s, n) => s + n.groups.reduce((t, g) => t + g.rows.length, 0), 0),
    );
  });

  it('draws the Support Weapons Chart with every SW row, its notes and the Case F-H drm', () => {
    const page = open();
    const rows = rowTexts(page);
    expect(rows).toContainEqual(['LMG', '1A', '1B', '½ FP; C, D']);
    expect(rows).toContainEqual(['MOL-P', '1A, J', '1B, J', 'C, D, K']);
    expect(rows).toContainEqual(['Radio', 'NA', 'NA', '1']);
    const text = page.textContent ?? '';
    expect(text).toContain('Two U.S. SMC are qualified to fire a U.S. weapon');
    expect(text).toContain('drm for Cases F, G, H');
    expect(text).toContain('5PP (A17.2)');
  });

  it("the wounded-man portage on the chart is the engine's (A17.2)", () => {
    expect(CARRY_PP).toBe(5);
  });
});

/* ---- The chart's rows against the engine's counters ---- */

interface Parsed {
  fp: number;
  fpU: boolean;
  smoke?: number;
  range: number;
  rangeU: boolean;
  morale: number;
  moraleU: boolean;
  broken?: number;
}
function parse(s: string): Parsed {
  const m = /^[*†]?(\d)(_?)(?:\^(\d))?-(\d)(_?)-(\d)(_?)(?:\^(\d))?$/.exec(s);
  if (!m) throw new Error(`unparsed strength ${s}`);
  return {
    fp: +m[1]!,
    fpU: !!m[2],
    smoke: m[3] ? +m[3] : undefined,
    range: +m[4]!,
    rangeU: !!m[5],
    morale: +m[6]!,
    moraleU: !!m[7],
    broken: m[8] ? +m[8] : undefined,
  };
}

const nation = (id: string) => NCC.find((n) => n.id === id)!;
type Pick = [engineId: string, nation: string, group: number, row: number, side: 'squad' | 'hs'];
type CrewPick = [engineId: string, nation: string, group: number, crew: number];

const ROWS: Pick[] = [
  ...(
    [
      ['ge.838.sae', 'ge.338h.sae'],
      ['ge.838.s', 'ge.338h.s'],
      ['ge.658.s', 'ge.348h.s'],
      ['ge.548.s', 'ge.238h.s'],
      ['ge.468.s', 'ge.248h.s'],
      ['ge.447.s', 'ge.237h.s'],
      ['ge.838.ae', 'ge.338h.ae'],
      ['ge.838', 'ge.338h'],
      ['ge.468', 'ge.248h'],
      ['ge.548', 'ge.238h'],
      ['ge.467', 'ge.247h'],
      ['ge.537', 'ge.237h.vg'],
      ['ge.447', 'ge.237h'],
      ['ge.436', 'ge.236h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'ge', 0, i, 'squad'],
    [h, 'ge', 0, i, 'hs'],
  ]),
  ...(
    [
      ['it.447', 'it.247h'],
      ['it.347', 'it.137h'],
      ['it.346', 'it.136h'],
      ['it.336', 'it.126h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'it', 0, i, 'squad'],
    [h, 'it', 0, i, 'hs'],
  ]),
  ...(
    [
      ['ja.448', 'ja.238h'],
      ['ja.447', 'ja.237h'],
      ['ja.347', 'ja.137h'],
      ['ja.336', 'ja.126h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'ja', 0, i, 'squad'],
    [h, 'ja', 0, i, 'hs'],
  ]),
  ...(
    [
      ['al.458', 'al.248h'],
      ['al.457', 'al.237h'],
      ['al.437', 'al.227h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'al', 0, i, 'squad'],
    [h, 'al', 0, i, 'hs'],
  ]),
  ...(
    [
      ['al.458.po', 'al.248h.po'],
      ['al.457.po', 'al.237h.po'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'al', 2, i, 'squad'],
    [h, 'al', 2, i, 'hs'],
  ]),
  ...(
    [
      ['ru.628.ae', 'ru.328h.ae'],
      ['ru.628', 'ru.328h'],
      ['ru.458', 'ru.248h'],
      ['ru.447', 'ru.237h'],
      ['ru.527', 'ru.227h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'ru', 0, i, 'squad'],
    [h, 'ru', 0, i, 'hs'],
  ]),
  ['ru.426', 'ru', 0, 6, 'squad'],
  ['ru.226h', 'ru', 0, 6, 'hs'],
  ...(
    [
      ['am.747.ae', 'am.337h.ae'],
      ['am.747', 'am.337h'],
      ['am.667', 'am.347h'],
      ['am.666', 'am.346h'],
      ['am.546', 'am.236h'],
      ['am.536', 'am.226h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'am', 0, i, 'squad'],
    [h, 'am', 0, i, 'hs'],
  ]),
  ...(
    [
      ['am.447', 'am.237h'],
      ['am.336', 'am.126h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'am', 1, i, 'squad'],
    [h, 'am', 1, i, 'hs'],
  ]),
  ...(
    [
      ['am.768', 'am.348h'],
      ['am.668', 'am.348h'],
      ['am.558p', 'am.238ph'],
      ['am.558r', 'am.238rh'],
      ['am.458', 'am.248h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'am', 2, i, 'squad'],
    [h, 'am', 2, i, 'hs'],
  ]),
  ...(
    [
      ['br.648.ae', 'br.338h.ae'],
      ['br.648', 'br.338h'],
      ['br.458', 'br.248h'],
      ['br.457', 'br.247h'],
      ['br.447', 'br.237h'],
      ['br.436', 'br.226h'],
    ] as const
  ).flatMap(([s, h], i): Pick[] => [
    [s, 'br', 0, i, 'squad'],
    [h, 'br', 0, i, 'hs'],
  ]),
];

const CREWS: CrewPick[] = [
  ['ge.228c', 'ge', 0, 0],
  ['ge.127c', 'ge', 0, 1],
  ['it.227c', 'it', 0, 0],
  ['it.126c', 'it', 0, 1],
  ['ja.228c', 'ja', 0, 0],
  ['ja.127c', 'ja', 0, 2],
  ['al.228c', 'al', 0, 0],
  ['al.127c', 'al', 0, 1],
  ['al.228c.po', 'al', 2, 0],
  ['ru.228c', 'ru', 0, 0],
  ['ru.127c', 'ru', 0, 1],
  ['am.227c', 'am', 0, 0],
  ['am.126c', 'am', 0, 1],
  ['am.228c', 'am', 2, 0],
  ['br.228c', 'br', 0, 0],
  ['br.127c', 'br', 0, 1],
];

/**
 * Where the chart and the engine's counter differ: the chart is drawn as printed and the check is skipped, named here
 * with the cell, until the engine is settled.
 */
const DISAGREE: Record<string, string> = {};

const all: Record<string, CounterDef> = {
  ...COUNTERS,
  ...staticsFor({ ...scenarioById('asl-testbed')! }).counters,
};

function chartOf(p: Parsed, bpv: number, japanese: boolean, hs: boolean) {
  return {
    fp: p.fp,
    assaultFire: p.fpU,
    smoke: p.smoke,
    range: p.range,
    // Spraying Fire is a squad's only (A7.34); the chart underscores no HS Range.
    sprayingFire: hs ? undefined : p.rangeU || undefined,
    morale: p.morale,
    elrExempt: p.moraleU,
    // A Japanese squad has no broken side (G1.1): the chart prints no broken Morale for it.
    ...(japanese && !hs ? {} : { brokenMorale: p.broken }),
    bpv,
  };
}
function engineOf(d: MmcDef, japanese: boolean, hs: boolean) {
  return {
    fp: d.fp,
    assaultFire: d.assaultFire,
    smoke: d.smoke,
    range: d.range,
    sprayingFire: hs ? undefined : d.sprayingFire,
    morale: d.morale,
    elrExempt: d.elrExempt,
    ...(japanese && !hs ? {} : { brokenMorale: d.brokenMorale }),
    bpv: d.bpv,
  };
}

describe("the National Capabilities Chart agrees with the engine's counters (A1.21-.23, A1.4)", () => {
  for (const [id, n, g, r, side] of ROWS) {
    const row: NccRow = nation(n).groups[g]!.rows[r]!;
    const cell = side === 'squad' ? row.squad : row.hs;
    const name = `${id} = ${n} "${row.cls}" ${side} ${strength(cell)} (BPV ${side === 'squad' ? row.squadBpv : row.hsBpv})`;
    const test = DISAGREE[id] ? it.skip : it;
    test(DISAGREE[id] ? `${name}: ${DISAGREE[id]}` : name, () => {
      const d = all[id] as MmcDef | undefined;
      expect(d, id).toBeDefined();
      expect(d!.kind).toBe(side);
      const hs = side === 'hs';
      expect(engineOf(d!, n === 'ja', hs)).toEqual(
        chartOf(parse(cell), hs ? row.hsBpv : row.squadBpv, n === 'ja', hs),
      );
    });
  }

  for (const [id, n, g, c] of CREWS) {
    const printed = nation(n).groups[g]!.crews[c]!;
    const test = DISAGREE[id] ? it.skip : it;
    test(`${id} = ${n} crew ${strength(printed)}${DISAGREE[id] ? `: ${DISAGREE[id]}` : ''}`, () => {
      const m = /^(\S+) \((\d+)\)$/.exec(printed)!;
      const p = parse(m[1]!);
      const d = all[id] as MmcDef;
      expect(d?.kind).toBe('crew');
      // A crew is never subject to ELR (A19.1); the chart prints no underscore for one.
      expect({
        fp: d.fp,
        range: d.range,
        morale: d.morale,
        bpv: d.bpv,
        ...(n === 'ja' ? {} : { brokenMorale: d.brokenMorale }),
      }).toEqual({
        fp: p.fp,
        range: p.range,
        morale: p.morale,
        bpv: +m[2]!,
        ...(n === 'ja' ? {} : { brokenMorale: p.broken }),
      });
    });
  }
});

describe("the HoB DRM column is the engine's Heat of Battle nationality DRM (A15.1)", () => {
  // A 1st Line squad of each nationality the engine knows by code: only the nationality DRM applies.
  const CODES: [code: string, nation: string][] = [
    ['ge', 'ge'],
    ['it', 'it'],
    ['fi', 'fi'],
    ['ja', 'ja'],
    ['al', 'al'],
    ['ru', 'ru'],
    ['am', 'am'],
    ['br', 'br'],
    ['fr', 'fr'],
  ];
  for (const [code, n] of CODES) {
    it(`${code}: ${nation(n).hob}`, () => {
      const def = {
        id: 'x',
        nationality: code,
        kind: 'squad',
        quality: '1',
        fp: 4,
        range: 4,
        morale: 7,
        brokenMorale: 7,
        selfRally: false,
        assaultFire: false,
        elrExempt: false,
      } as MmcDef;
      const piece = {
        id: 'p',
        defId: 'x',
        side: 'a',
        loc: { kind: 'hex', hex: 'A1' },
        tags: {},
      } as unknown as Piece;
      const env = {
        statics: { counters: { x: def } },
        state: { pieces: { p: piece } },
        query: (_k: string, _a: unknown, dflt: unknown) => dflt,
      } as unknown as QueryEnv;
      expect(hobDrm(env, piece, false).value).toBe(Number(nation(n).hob));
    });
  }
});
