import type { AslCard, AslCell, AslDrm, AslItem, AslText } from './model';

/*
 * Chapter A divider (ASLRB pp. A63+ and the back of the binder): Infantry Fire, Close Combat and the infantry tables.
 * The IFT and the CCT themselves are drawn from the engine (`engine` cards); every other table of the divider is here.
 * The National Capabilities Chart and the Support Weapons Chart are in n.ts.
 */

const k = (key: AslText): AslCell => ({ k: key });
const red = (key: AslText): AslCell => ({ k: key, red: true });
const head = (key: AslText, span?: number): AslCell => ({
  k: key,
  head: true,
  ...(span ? { span } : {}),
});

// ------------------------------------------------------------------------------------------------------ IFT / IIFT

/**
 * The Incremental IFT (A7.37), column by column: FP, the ★ Vehicle number, the HE size (mm, "—" none), the weapons the
 * chart heads it with, and its results from Final DR ≤ 0 upward. "(PTC)" is a PTC the chart highlights in blue as
 * conditional (A7.37 designer's note). After ":" come the symbols printed under a result, as codes of IFT_SYMBOLS
 * (r red •, R red ‡, k black •, K black ‡, u blue •, G green ‡, g green •, o orange •, O orange ‡).
 * The standard columns (`std`) are the IFT's own (A7): test/aslCharts.a.test.tsx holds them equal to the engine's IFT.
 */
export interface IiftColumn {
  fp: string;
  ve: string;
  mm: string;
  std?: boolean;
  label?: AslText;
  cells: string;
}
export const IIFT: IiftColumn[] = [
  {
    fp: '1',
    ve: '3',
    mm: '20',
    std: true,
    label: 'aslA.col.atr.short',
    cells: '1KIA K/1 1MC 1MC NMC PTC',
  },
  { fp: '1½', ve: '3', mm: '25', cells: '1KIA K/1 K/1:r 1MC NMC PTC' },
  { fp: '2', ve: '4', mm: '30', std: true, cells: '2KIA 1KIA K/1:r 1MC 1MC NMC PTC' },
  { fp: '2½', ve: '4', mm: '—', cells: '2KIA 1KIA K/2:r 2MC 1MC NMC PTC' },
  { fp: '3', ve: '4', mm: '—', cells: '2KIA 1KIA K/2:r 2MC 1MC NMC PTC (PTC)' },
  { fp: '3½', ve: '4', mm: '—', cells: '2KIA 1KIA K/2:r 2MC 1MC NMC NMC (PTC)' },
  {
    fp: '4',
    ve: '5',
    mm: '37',
    std: true,
    label: 'aslA.col.mol',
    cells: '2KIA 1KIA K/2:r 2MC 1MC 1MC NMC PTC',
  },
  { fp: '4½', ve: '5', mm: '—', cells: '2KIA 1KIA K/2:r 2MC 2MC 1MC NMC PTC' },
  { fp: '5', ve: '5', mm: '45', cells: '2KIA 1KIA K/2:r 2MC 2MC 1MC NMC PTC (PTC)' },
  {
    fp: '6',
    ve: '6',
    mm: '50',
    std: true,
    label: 'aslA.col.ap.short',
    cells: '3KIA 2KIA 1KIA:kRr K/2:r 2MC 1MC 1MC NMC PTC',
  },
  { fp: '7', ve: '6', mm: '57', cells: '3KIA 2KIA 1KIA:kRr K/2:r 2MC 2MC 1MC NMC PTC (PTC)' },
  {
    fp: '8',
    ve: '7',
    mm: '60',
    std: true,
    label: 'aslA.col.ap.short',
    cells: '3KIA 2KIA 1KIA:kRr K/2:r 2MC 2MC 1MC 1MC NMC PTC',
  },
  { fp: '9', ve: '7', mm: '—', cells: '3KIA 2KIA 1KIA:kRr K/3:r 3MC 2MC 1MC 1MC NMC PTC' },
  { fp: '10', ve: '7', mm: '65', cells: '3KIA 2KIA 1KIA:kRr K/3:r 3MC 2MC 1MC 1MC NMC PTC (PTC)' },
  { fp: '11', ve: '7', mm: '—', cells: '3KIA 2KIA 1KIA:kRr K/3:r 3MC 2MC 1MC 1MC 1MC NMC (PTC)' },
  {
    fp: '12',
    ve: '8',
    mm: '70',
    std: true,
    label: 'aslA.col.ap12.short',
    cells: '3KIA 2KIA 1KIA:ukRr K/3:Gr 3MC 2MC 2MC 1MC 1MC NMC PTC',
  },
  { fp: '13', ve: '8', mm: '—', cells: '3KIA 2KIA 1KIA:ukRr K/3:Gr 3MC 3MC 2MC 1MC 1MC NMC PTC' },
  { fp: '14', ve: '8', mm: '75', cells: '3KIA 2KIA 1KIA:ukRr K/3:Gr 3MC 3MC 2MC 2MC 1MC NMC PTC' },
  {
    fp: '15',
    ve: '8',
    mm: '—',
    cells: '4KIA 3KIA 2KIA:ukRr 1KIA:Gr K/3:Gr 3MC 2MC 2MC 1MC NMC PTC (PTC)',
  },
  {
    fp: '16',
    ve: '9',
    mm: '80',
    std: true,
    label: 'aslA.col.pf',
    cells: '4KIA 3KIA 2KIA:uKRr 1KIA:ukRr K/3:Gr 3MC 2MC 2MC 1MC 1MC NMC PTC',
  },
  {
    fp: '17',
    ve: '9',
    mm: '85',
    cells: '4KIA 3KIA 2KIA:uKRr 1KIA:ukRr K/3:Gr 3MC 2MC 2MC 2MC 1MC NMC PTC',
  },
  {
    fp: '18',
    ve: '9',
    mm: '88',
    cells: '4KIA 3KIA 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC NMC PTC',
  },
  {
    fp: '19',
    ve: '9',
    mm: '95',
    cells: '4KIA 3KIA 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC NMC NMC (PTC)',
  },
  {
    fp: '20',
    ve: '10',
    mm: '100',
    std: true,
    label: 'aslA.col.c75',
    cells: '4KIA 3KIA 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC 1MC NMC PTC',
  },
  {
    fp: '21',
    ve: '10',
    mm: '105',
    cells: '4KIA 3KIA 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 3MC 2MC 2MC 1MC NMC PTC',
  },
  {
    fp: '22',
    ve: '10',
    mm: '107',
    cells: '4KIA 3KIA 2KIA:uKRr 1KIA:ukRr 1KIA:ukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC NMC PTC',
  },
  {
    fp: '23',
    ve: '10',
    mm: '—',
    cells: '5KIA 4KIA 3KIA:uKRr 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC NMC PTC',
  },
  {
    fp: '24',
    ve: '11',
    mm: '120',
    std: true,
    label: 'aslA.col.c105',
    cells: '5KIA 4KIA 3KIA:uKRr 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC 1MC NMC PTC',
  },
  {
    fp: '25',
    ve: '11',
    mm: '—',
    cells: '5KIA 4KIA 3KIA:uKRr 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 2MC 2MC 2MC 1MC NMC PTC',
  },
  {
    fp: '26',
    ve: '11',
    mm: '128',
    cells: '5KIA 4KIA 3KIA:uKRr 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 3MC 2MC 2MC 1MC NMC PTC',
  },
  {
    fp: '27',
    ve: '11',
    mm: '—',
    cells: '5KIA 4KIA 3KIA:uKRr 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 4MC 3MC 2MC 2MC 1MC NMC PTC (PTC)',
  },
  {
    fp: '28',
    ve: '11',
    mm: '140',
    cells:
      '5KIA 4KIA 3KIA:uKRr 2KIA:uKRr 1KIA:ukRr K/4:Gr K/4:Gr 4MC 3MC 2MC 2MC 1MC NMC NMC (PTC)',
  },
  {
    fp: '29',
    ve: '11',
    mm: '—',
    cells:
      '5KIA 4KIA 4KIA:uKRr 3KIA:uKRr 2KIA:uKRr 1KIA:ukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC NMC NMC (PTC)',
  },
  {
    fp: '30',
    ve: '12',
    mm: '150',
    std: true,
    label: 'aslA.col.dc',
    cells:
      '6KIA 5KIA 4KIA:guKRr 3KIA:guKRr 2KIA:guKRr 1KIA:gukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC 1MC NMC PTC',
  },
  {
    fp: '31',
    ve: '12',
    mm: '160',
    cells:
      '6KIA 5KIA 4KIA:guKRr 3KIA:guKRr 2KIA:guKRr 1KIA:gukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC 1MC NMC PTC (PTC)',
  },
  {
    fp: '32',
    ve: '12',
    mm: '170',
    cells:
      '6KIA 5KIA 4KIA:guKRr 3KIA:guKRr 2KIA:guKRr 1KIA:gukRr K/4:Gr 4MC 3MC 3MC 2MC 2MC 1MC NMC PTC (PTC)',
  },
  {
    fp: '33',
    ve: '12',
    mm: '—',
    cells:
      '6KIA 5KIA 4KIA:guKRr 3KIA:guKRr 2KIA:guKRr 1KIA:gukRr K/4:Gr 4MC 4MC 3MC 2MC 2MC 1MC NMC NMC (PTC)',
  },
  {
    fp: '34',
    ve: '12',
    mm: '183',
    cells:
      '6KIA 5KIA 4KIA:guKRr 3KIA:guKRr 2KIA:guKRr 1KIA:gukRr K/4:Gr K/4:Gr 4MC 3MC 2MC 2MC 1MC 1MC NMC (PTC)',
  },
  {
    fp: '35',
    ve: '13',
    mm: '—',
    cells:
      '6KIA 5KIA 4KIA:guKRr 3KIA:guKRr 3KIA:guKRr 2KIA:guKRr 1KIA:gukRr K/4:Gr 4MC 3MC 2MC 2MC 1MC 1MC NMC (PTC)',
  },
  {
    fp: '36+',
    ve: '13',
    mm: '200+',
    std: true,
    label: 'aslA.col.at.short',
    cells:
      '7KIA 6KIA 5KIA:guKRro 4KIA:guKRro 3KIA:guKRro 2KIA:guKRro 1KIA:gukRro K/4:GrO 4MC:O 3MC:O 2MC:O 2MC:O 1MC:O 1MC:O NMC:O PTC:O',
  },
];

/** The IFT/IIFT result symbols (A7), in the order the chart prints them under a result. */
export const IFT_SYMBOLS: {
  code: string;
  key: AslText;
  text: AslText;
  ref: string;
  red?: boolean;
}[] = [
  { code: 'r', key: 'aslA.sym.r', text: 'aslA.sym.r.text', ref: 'B25.12', red: true },
  { code: 'R', key: 'aslA.sym.R', text: 'aslA.sym.R.text', ref: 'B25.13', red: true },
  { code: 'k', key: 'aslA.sym.k', text: 'aslA.sym.k.text', ref: 'B24.11' },
  { code: 'K', key: 'aslA.sym.K', text: 'aslA.sym.K.text', ref: 'B24.11' },
  { code: 'u', key: 'aslA.sym.u', text: 'aslA.sym.u.text', ref: 'B28.62; B26.52' },
  { code: 'G', key: 'aslA.sym.G', text: 'aslA.sym.G.text', ref: 'B28.62' },
  { code: 'g', key: 'aslA.sym.g', text: 'aslA.sym.g.text', ref: 'B2.1' },
  { code: 'o', key: 'aslA.sym.o', text: 'aslA.sym.o.text', ref: 'B28.52' },
  { code: 'O', key: 'aslA.sym.O', text: 'aslA.sym.O.text', ref: 'B28.52' },
];

/** The IIFT's DR rows: ≤ 0 … ≥ 15. */
const DR_ROWS = Array.from({ length: 16 }, (_, i) =>
  i === 0 ? '≤ 0' : i === 15 ? '≥ 15' : String(i),
);

/** One column's cells by Final DR (0 … 15): its result ("" none) and symbol codes. */
export function iiftCells(col: IiftColumn): { result: string; symbols: string }[] {
  const out = col.cells.split(' ').map((c) => {
    const [result, symbols = ''] = c.split(':') as [string, string?];
    return { result, symbols };
  });
  while (out.length < 16) out.push({ result: '', symbols: '' });
  return out;
}

/** "2 3 4" → "2–4"; the DRs of one column printing a symbol (they are always consecutive on the chart). */
function drRange(drs: number[]): string {
  if (!drs.length) return '';
  const lo = drs[0]!;
  const hi = drs[drs.length - 1]!;
  return lo === hi ? String(lo) : `${lo}–${hi}`;
}

/** For each symbol, per column, the Original DR(s) printing it. */
export function symbolRanges(cols: IiftColumn[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const s of IFT_SYMBOLS)
    out[s.code] = cols.map((c) =>
      drRange(
        iiftCells(c)
          .map((cell, dr) => (cell.symbols.includes(s.code) ? dr : -1))
          .filter((dr) => dr >= 0),
      ),
    );
  return out;
}

const resultTone = (r: string): Exclude<AslCell, string>['tone'] => {
  if (!r) return undefined;
  if (r.endsWith('KIA')) return 'KIA';
  if (r.startsWith('K/')) return 'K';
  if (r.endsWith('MC') && r !== 'NMC') return 'MC';
  if (r === 'NMC') return 'NMC';
  return 'PTC';
};

function symbolCard(
  title: AslText,
  cols: IiftColumn[],
  ref: string,
  extra: AslText[] = [],
): AslCard {
  const ranges = symbolRanges(cols);
  return {
    title,
    ref,
    wide: cols.length > 11,
    blocks: [
      { bullets: IFT_SYMBOLS.map((s) => ({ leadText: s.key, text: s.text, ref: s.ref })) },
      { note: 'aslA.sym.foot' },
      ...extra.map((note) => ({ note })),
      { sub: 'aslA.sym.lead' },
      {
        table: {
          head: [[head('aslA.sym.head'), ...cols.map((c) => ({ v: c.fp, head: true }))]],
          rows: IFT_SYMBOLS.map((s) => [
            { k: s.key, red: s.red },
            ...ranges[s.code]!.map((r) => r || '—'),
          ]),
          rowHead: true,
          crosshair: true,
        },
      },
    ],
  };
}

const IFT_STANDARD = IIFT.filter((c) => c.std);

const IFT_COLUMNS_CARD: AslCard = {
  title: 'aslA.iftCols.title',
  ref: 'A7, A7.308',
  blocks: [
    {
      table: {
        head: [
          [
            head('aslA.iftCols.fp'),
            head('aslA.iftCols.he'),
            head('aslA.iftCols.ve'),
            head('aslA.iftCols.uses'),
          ],
        ],
        rows: [
          ['1', '20', '3', k('aslA.col.atr')],
          ['2', '30', '4', ''],
          ['4', '37', '5', k('aslA.col.mol')],
          ['6', '50', '6', k('aslA.col.ap')],
          ['8', '60', '7', k('aslA.col.ap')],
          ['12', '70', '8', k('aslA.col.ap12')],
          ['16', '80', '9', k('aslA.col.pf')],
          ['20', '100', '10', k('aslA.col.c75')],
          ['24', '120', '11', k('aslA.col.c105')],
          ['30', '150', '12', k('aslA.col.dc')],
          ['36+', '200+', '13', { k: 'aslA.col.at' }],
        ],
        rowHead: true,
      },
    },
    { note: 'aslA.iftCols.veNote' },
    { note: 'aslA.iftCols.cNote' },
  ],
};

const FP_MODIFIERS: AslDrm[] = [
  { v: '×½', label: 'aslA.fpm.area', ref: 'A7.23', note: 'aslA.fn.a' },
  { label: 'aslA.fpm.area.dash', ref: 'A4.63' },
  { label: 'aslA.fpm.area.pinned', ref: 'A7.8', note: 'aslA.fn.bc' },
  { label: 'aslA.fpm.area.spray', ref: 'A9.5; A7.34', note: 'aslA.fn.bc' },
  { label: 'aslA.fpm.area.conc', ref: 'A12.13; A9.4' },
  { label: 'aslA.fpm.area.crest', ref: 'B20.94' },
  { label: 'aslA.fpm.area.marsh', ref: 'B16.32' },
  { label: 'aslA.fpm.area.stream', ref: 'B20.6' },
  { label: 'aslA.fpm.area.ford', ref: 'B21.42', note: 'aslA.fn.bc' },
  { v: '×½', label: 'aslA.fpm.att', ref: 'C3.33' },
  { v: 'FRU & +1', label: 'aslA.fpm.assault', ref: 'A7.36', note: 'aslA.fpm.assault.note' },
  { v: '×½', label: 'aslA.fpm.bounding', ref: 'A7.24/D3.31', note: 'aslA.fn.ade' },
  { vText: 'aslA.fpm.barrage.v', label: 'aslA.fpm.barrage', ref: 'E12.5' },
  { v: '×½', label: 'aslA.fpm.boat', ref: 'E5.5', note: 'aslA.fn.f' },
  { vText: 'aslA.fpm.ch.v', label: 'aslA.fpm.ch', ref: 'C3.71', note: 'aslA.fn.e' },
  { vText: 'aslA.fpm.cower.v', label: 'aslA.fpm.cower', ref: 'A7.9', note: 'aslA.fn.ae' },
  { v: '×⅓', label: 'aslA.fpm.harass', ref: 'C1.72' },
  { v: '×½', label: 'aslA.fpm.heFord', ref: 'B21.41; C3.53', note: 'aslA.fn.f' },
  { v: '×½', label: 'aslA.fpm.heMarsh', ref: 'B16.31' },
  { v: '×½', label: 'aslA.fpm.long', ref: 'A7.22; A22.1', note: 'aslA.fn.ac' },
  { v: '×½', label: 'aslA.fpm.snowMine', ref: 'B28.3', note: 'aslA.fn.f' },
  { v: '×½', label: 'aslA.fpm.motion', ref: 'D2.42', note: 'aslA.fpm.motion.note' },
  { label: 'aslA.fpm.motion.rider', ref: 'D6.22; D15.6', note: 'aslA.fn.b' },
  { label: 'aslA.fpm.motion.pass', ref: 'D6.1; D6.72; E5.4', note: 'aslA.fn.b' },
  { v: '×½', label: 'aslA.fpm.mounted', ref: 'D6.22', note: 'aslA.fn.b' },
  { label: 'aslA.fpm.mounted.rider', ref: 'A13.4; D6.22; D15.6' },
  { label: 'aslA.fpm.mounted.pass', ref: 'D6.1; D6.72; E5.4', note: 'aslA.fn.ae' },
  { v: '×½', label: 'aslA.fpm.ovr', ref: 'D7.11', note: 'aslA.fn.c' },
  { v: '×2', label: 'aslA.fpm.pbf', ref: 'A7.21', note: 'aslA.fn.ade' },
  { v: '×½', label: 'aslA.fpm.sand', ref: 'F7.4', note: 'aslA.fpm.sand.note' },
  { v: '×½', label: 'aslA.fpm.swim', ref: 'E6.3', note: 'aslA.fpm.swim.note' },
  { v: '×3', label: 'aslA.fpm.tpbf', ref: 'A7.21; A7.211', note: 'aslA.fn.ade' },
];

const IFT_DRM: AslDrm[] = [
  { v: '−1', label: 'aslA.drm.bicycle', ref: 'D15.85', note: 'aslA.fn.a' },
  { v: '−2', label: 'aslA.drm.cavalry', ref: 'A13.5', note: 'aslA.fn.af' },
  { v: '+1', label: 'aslA.drm.cx', ref: 'A4.51', note: 'aslA.drm.cx.note' },
  { v: '+1', label: 'aslA.drm.encircled', ref: 'A7.7', note: 'aslA.fn.a' },
  { v: '+1', label: 'aslA.drm.wire', ref: 'B26.31', note: 'aslA.fn.a' },
  { v: '−1', label: 'aslA.drm.ffmo', ref: 'A4.6', note: 'aslA.fn.a' },
  { v: '−2', label: 'aslA.drm.haz', ref: 'A4.62', note: 'aslA.fn.af' },
  { label: 'aslA.drm.haz.setDc', ref: 'A23.7' },
  { label: 'aslA.drm.haz.sewer', ref: 'B8.3' },
  { label: 'aslA.drm.haz.climb', ref: 'B11.42/B23.424' },
  { label: 'aslA.drm.haz.ford', ref: 'B21.41' },
  { label: 'aslA.drm.haz.manhandle', ref: 'C10.3' },
  { label: 'aslA.drm.haz.prc', ref: 'D5.6; D6.9' },
  { label: 'aslA.drm.haz.para', ref: 'E9.3' },
  { label: 'aslA.drm.haz.clear', ref: 'B24.71-.72; B24.76' },
  { v: '−1', label: 'aslA.drm.payload', ref: 'C.7' },
  { label: 'aslA.drm.payload.mm' },
  { label: 'aslA.drm.payload.fp' },
  { v: '+x', label: 'aslA.drm.hind', ref: 'A6.7/E3.1/F11.6', note: 'aslA.drm.hind.note' },
  { v: '±x', label: 'aslA.drm.leader', ref: 'A7.531/A15.24', note: 'aslA.fn.ade' },
  { v: '+1', label: 'aslA.drm.snowMine', ref: 'E3.732', note: 'aslA.fn.f' },
  { v: '−1', label: 'aslA.drm.motorcycle', ref: 'D15.5', note: 'aslA.fn.af' },
  { v: '+1', label: 'aslA.drm.overFirer', ref: 'A5.12', note: 'aslA.fn.a' },
  { v: '−1', label: 'aslA.drm.overTarget', ref: 'A5.131', note: 'aslA.drm.overTarget.note' },
  { v: '−1', label: 'aslA.drm.ovrOg', ref: 'D7.15', note: 'aslA.fn.c' },
  { v: '+2', label: 'aslA.drm.ovrMotion', ref: 'D7.12', note: 'aslA.fn.c' },
  { v: '−1', label: 'aslA.drm.ft', ref: 'A22.4' },
  { v: '−3', label: 'aslA.drm.setDc', ref: 'A23.71' },
  { v: '+x', label: 'aslA.drm.tem', ref: 'A7.6', note: 'aslA.drm.tem.note' },
  { v: '+2', label: 'aslA.drm.thrown', ref: 'A23.6', note: 'aslA.drm.thrown.note' },
];

const IIFT_CARD: AslCard = {
  title: 'aslA.iift.title',
  ref: 'A7.37',
  wide: true,
  blocks: [
    {
      table: {
        head: [
          [
            { v: '' },
            ...IIFT.map((c): AslCell =>
              c.label ? { k: c.label, head: true } : { v: '', head: true },
            ),
          ],
          ['★', ...IIFT.map((c) => c.ve)],
          ['mm', ...IIFT.map((c) => c.mm)],
          [head('aslA.iift.dr'), ...IIFT.map((c): AslCell => ({ v: c.fp, head: true }))],
        ],
        rows: DR_ROWS.map((dr, i) => [
          dr,
          ...IIFT.map((c): AslCell => {
            const r = iiftCells(c)[i]!.result;
            return r ? { v: r, tone: resultTone(r.replace(/[()]/g, '')) } : '';
          }),
        ]),
        rowHead: true,
        crosshair: true,
      },
    },
    { note: 'aslA.iift.note.std' },
    { note: 'aslA.iift.note.ptc' },
    { note: 'aslA.iift.note.same' },
  ],
};

/**
 * The IIFT (A7.37, optional) and its symbols. Not on the Fire page while the game offers no Incremental IFT option; add
 * IIFT_CARDS to FIRE_CARDS after the IFT cards when it does.
 */
export const IIFT_CARDS: AslItem[] = [
  IIFT_CARD,
  symbolCard('aslA.sym.iiftTitle', IIFT, 'A7.37', ['aslA.sym.iiftNote']),
];

export const FIRE_CARDS: AslItem[] = [
  { engine: 'ift' },
  IFT_COLUMNS_CARD,
  symbolCard('aslA.sym.title', IFT_STANDARD, 'A7'),
  { title: 'aslA.fpm.title', ref: 'A7', blocks: [{ drm: FP_MODIFIERS }, { note: 'aslA.fn.key' }] },
  { title: 'aslA.drm.title', ref: 'A7', blocks: [{ drm: IFT_DRM }, { note: 'aslA.fn.key' }] },
  {
    title: 'aslA.fl.title',
    ref: 'A9.22',
    blocks: [
      { note: 'aslA.fl.declare' },
      { sub: 'aslA.fl.notAllowed' },
      {
        bullets: [
          { text: 'aslA.fl.na.marked' },
          { text: 'aslA.fl.na.range' },
          { text: 'aslA.fl.na.level', ref: 'B.5' },
          { text: 'aslA.fl.na.tpbf' },
          { text: 'aslA.fl.na.pinned' },
          { text: 'aslA.fl.na.go' },
        ],
      },
      { sub: 'aslA.fl.cancelled' },
      {
        bullets: [
          { text: 'aslA.fl.c.cower' },
          { text: 'aslA.fl.c.malf' },
          { text: 'aslA.fl.c.manning' },
          { text: 'aslA.fl.c.mph' },
          { text: 'aslA.fl.c.enemy' },
        ],
      },
      { note: 'aslA.fl.go' },
      { note: 'aslA.fl.place' },
      { sub: 'aslA.fl.rfp' },
      { note: 'aslA.fl.rfp.text' },
      { sub: 'aslA.fl.hind' },
      {
        table: {
          head: [[head('aslA.fl.hard'), head('aslA.fl.soft')]],
          rows: [[k('aslA.fl.hardList'), k('aslA.fl.softList')]],
        },
      },
      { note: 'aslA.fl.fn1' },
      { note: 'aslA.fl.fn2' },
      { sub: 'aslA.fl.misc' },
      {
        bullets: [
          { text: 'aslA.fl.m.halve' },
          { text: 'aslA.fl.m.deir' },
          { text: 'aslA.fl.m.cave' },
          { text: 'aslA.fl.m.level' },
          { text: 'aslA.fl.m.drm' },
        ],
      },
    ],
  },
  {
    title: 'aslA.mol.title',
    ref: 'A22.6',
    blocks: [
      { note: 'aslA.mol.avail' },
      {
        table: {
          head: [[head('aslA.mol.check'), head('aslA.mol.result')]],
          rows: [
            ['≤ 3', k('aslA.mol.success')],
            ['≥ 4', k('aslA.mol.noEffect')],
          ],
          rowHead: true,
        },
      },
      { sub: 'aslA.mol.drm' },
      {
        drm: [
          { v: '+1', label: 'aslA.mol.hs' },
          { v: '+2', label: 'aslA.mol.smc' },
          { v: '+1', label: 'aslA.mol.cx' },
          { v: '+1', label: 'aslA.mol.nonAfv' },
        ],
      },
      { note: 'aslA.mol.checkNote' },
      { sub: 'aslA.mol.ift' },
      {
        bullets: [
          { text: 'aslA.mol.ift.fp' },
          { text: 'aslA.mol.ift.six' },
          { text: 'aslA.mol.ift.one' },
        ],
      },
      { note: 'aslA.mol.ift.note' },
      { note: 'aslA.mol.uses' },
      {
        bullets: [
          { leadText: 'aslA.mol.lead1', text: 'aslA.mol.u1' },
          { leadText: 'aslA.mol.lead2', text: 'aslA.mol.u2' },
          { text: 'aslA.mol.u2drm' },
          { leadText: 'aslA.mol.lead3', text: 'aslA.mol.u3' },
        ],
      },
    ],
  },
  {
    title: 'aslA.wound.title',
    ref: 'A17',
    blocks: [
      { sub: 'aslA.wound.when' },
      {
        bullets: [
          { text: 'aslA.wound.k', ref: 'A7.302, A14.3' },
          { text: 'aslA.wound.cc', ref: 'A11.11' },
          { text: 'aslA.wound.fate', ref: 'A10.64' },
        ],
      },
      {
        table: {
          head: [[head('aslA.wound.dr'), { v: '', head: true }]],
          rows: [
            ['1–4', k('aslA.wound.wounded')],
            ['≥ 5', k('aslA.wound.kia')],
          ],
          rowHead: true,
        },
      },
      { note: 'aslA.wound.drm' },
      { note: 'aslA.wound.counter' },
    ],
  },
  { title: 'aslA.ff.title', ref: 'A8.10', blocks: [{ note: 'aslA.ff.text' }] },
];

// ------------------------------------------------------------------------------------------------------ Close Combat

export const CC_CARDS: AslItem[] = [
  { engine: 'cct' },
  {
    title: 'aslA.cct.title',
    ref: 'A11.11',
    blocks: [
      { note: 'aslA.cct.red' },
      {
        bullets: [
          { leadText: 'aslA.cct.seq', text: 'aslA.cct.seq.text' },
          { leadText: 'aslA.cct.ccv', text: 'aslA.cct.ccv.text', ref: 'A11.5' },
        ],
      },
      { sub: 'aslA.cct.ccvMods' },
      {
        drm: [
          { v: '+1', label: 'aslA.cct.ae' },
          { v: '−1', label: 'aslA.cct.inexp' },
          { v: '+1', label: 'aslA.cct.smc' },
          { v: '−1', label: 'aslA.cct.halved' },
        ],
      },
    ],
  },
  {
    title: 'aslA.ccm.title',
    ref: 'A11.11',
    blocks: [
      {
        drm: [
          { v: '−1', label: 'aslA.ccm.ambush', ref: 'A11.4', note: 'aslA.ccm.ambush.note' },
          { v: '−2', label: 'aslA.ccm.crest', note: 'aslA.ccm.bySame2' },
          { v: '−1', label: 'aslA.ccm.cx', note: 'aslA.ccm.bySame1' },
          { v: '+1', label: 'aslA.ccm.capture', note: 'aslA.ccm.capture.note' },
          { v: '−2', label: 'aslA.ccm.withdraw', ref: 'A11.2', note: 'aslA.ccm.withdraw.note' },
          { v: '−2', label: 'aslA.ccm.broken', ref: 'A11.16' },
          { v: '−1', label: 'aslA.ccm.gurkha', ref: 'A25.43; G1.64' },
          { v: '×½', label: 'aslA.ccm.concealed', ref: 'A11.19' },
          { v: '×½', label: 'aslA.ccm.guard' },
          { v: '+1', label: 'aslA.ccm.overBy', ref: 'A5.12' },
          { v: '−1', label: 'aslA.ccm.overVs', ref: 'A5.131' },
          { v: '−1', label: 'aslA.ccm.bank', ref: 'G8.212; G9.21', note: 'aslA.ccm.bySame1' },
          { v: '+1', label: 'aslA.ccm.narrow', ref: 'B31.132' },
          { v: '−1', label: 'aslA.ccm.g1862', ref: 'G18.62' },
          { v: '−2', label: 'aslA.ccm.boat', ref: 'E5.6', note: 'aslA.ccm.bySame2' },
          { v: '+x/−1', label: 'aslA.ccm.leader', ref: 'A11.141; A15.24' },
          { group: 'aslA.ccm.vehGroup' },
          { v: '−3', label: 'aslA.ccm.atmm', ref: 'C13.7' },
          { v: '+2', label: 'aslA.ccm.motion', ref: 'A11.51' },
          { v: '−2', label: 'aslA.ccm.ot', ref: 'A11.61' },
          { v: '−1', label: 'aslA.ccm.ce', ref: 'A11.61' },
          { v: '−1', label: 'aslA.ccm.noMg', ref: 'A11.51' },
          { v: '−3', label: 'aslA.ccm.unarmored', ref: 'A11.51' },
          { v: '+1', label: 'aslA.ccm.escort', ref: 'A11.51', note: 'aslA.ccm.escort.note' },
          { v: '−1', label: 'aslA.ccm.immobile', ref: 'A11.61' },
          { label: 'aslA.ccm.two', ref: 'A11.501', note: 'aslA.ccm.two.note' },
        ],
      },
    ],
  },
  {
    title: 'aslA.amb.title',
    ref: 'A11.4',
    blocks: [
      { note: 'aslA.amb.rule' },
      {
        drm: [
          { v: '+2', label: 'aslA.amb.cav' },
          { v: '+2', label: 'aslA.amb.bank' },
          { v: '+1', label: 'aslA.amb.bu' },
          { v: '+1', label: 'aslA.amb.cx' },
          { v: '+1', label: 'aslA.amb.lax' },
          { v: '+1', label: 'aslA.amb.panji' },
          { v: '+1', label: 'aslA.amb.jungle' },
          { v: '+x', label: 'aslA.amb.leader' },
          { v: '−1', label: 'aslA.amb.stealthy' },
          { v: '−2', label: 'aslA.amb.concealed' },
        ],
      },
    ],
  },
];

// ------------------------------------------------------------------------------------------------------ Infantry

/** The Concealment Loss/Gain Table (A12.121): per unit type, the loss letters (red on the chart) and the gain letter. */
const CLG: { unit: AslText; lost: string[]; gained: string[] }[] = [
  {
    unit: 'aslA.clg.inf',
    lost: ['ABCD', 'ABCD', 'E', 'E', 'F', 'F'],
    gained: ['[NA]', '[NA]', 'I', '[NA]', 'J', 'K'],
  },
  {
    unit: 'aslA.clg.gun',
    lost: ['ACDG', 'ACDG', 'AG', 'AG', 'F', 'F'],
    gained: ['[NA]', '[NA]', '[NA]', '[NA]', 'J', 'K'],
  },
  {
    unit: 'aslA.clg.veh',
    lost: ['ABCD', 'H', 'AB', 'H', 'F', 'F'],
    gained: ['[NA]', '[NA]', '[NA]', '[NA]', 'J', 'K'],
  },
  {
    unit: 'aslA.clg.fort',
    lost: ['HL', 'HL', 'L', 'HL', 'L', 'L'],
    gained: ['[NA]', '[NA]', '[NA]', '[NA]', '[NA]', '[NA]'],
  },
];

const CLG_CARD: AslCard = {
  title: 'aslA.clg.title',
  ref: 'A12.121',
  wide: true,
  blocks: [
    {
      table: {
        head: [
          [{ k: 'aslA.clg.corner', rows: 3, span: 2 }, head('aslA.clg.range', 6)],
          [
            { v: '≤ 16', head: true, span: 2 },
            { v: '≥ 17', head: true, span: 2 },
            head('aslA.clg.none', 2),
          ],
          [
            head('aslA.clg.in'),
            head('aslA.clg.out'),
            head('aslA.clg.in'),
            head('aslA.clg.out'),
            head('aslA.clg.in'),
            head('aslA.clg.out'),
          ],
        ],
        rows: CLG.flatMap((u) => [
          [
            { k: u.unit, head: true, rows: 2 },
            red('aslA.clg.lost'),
            ...u.lost.map((v): AslCell => ({ v, red: true })),
          ],
          [k('aslA.clg.gained'), ...u.gained],
        ]),
      },
    },
    {
      bullets: [
        { lead: '[NA]', text: 'aslA.clg.NA' },
        ...(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'] as const).map((l) => ({
          lead: l,
          text: `aslA.clg.${l}` as AslText,
        })),
      ],
    },
  ],
};

/** A18.2's bands, as the chart prints them (final dr → leader). */
export const LEADER_CREATION: [string, AslCell][] = [
  ['≥ 7', k('aslA.lc.none')],
  ['6', '6+1'],
  ['4, 5', '7-0'],
  ['2, 3', '8-0'],
  ['≤ 1', '8-1'],
];

/** A15.1's results, as the chart prints them (Final DR → result). */
export const HEAT_OF_BATTLE: [string, AslText][] = [
  ['≤ 6', 'aslA.hob.hero'],
  ['5–8', 'aslA.hob.harden'],
  ['9–11', 'aslA.hob.berserk'],
  ['≥ 12', 'aslA.hob.surrender'],
];

/** The MF/PP Chart (A4): IPC, then MF at 0 … 10 PP. */
const MF_PP: [AslText, string, string[]][] = [
  ['aslA.mf.smc', '[1]', ['6', '6', '5', '—', '—', '—', '—', '—', '—', '—', '—']],
  ['aslA.mf.cxSmc', '[0]', ['8/7', '7/6', '6/5', '—', '—', '—', '—', '—', '—', '—', '—']],
  ['aslA.mf.smcSmc', '[2]', ['6', '6', '6', '—', '—', '—', '—', '—', '—', '—', '—']],
  ['aslA.mf.mmc', '[3]', ['4', '4', '4', '4', '3', '2', '1', '0', '0', '0', '0']],
  ['aslA.mf.cxMmc', '[2]', ['6/5', '6/5', '6/5', '5/4', '4/3', '3/2', '2/1', '1/0', '0', '0', '0']],
  ['aslA.mf.mmcHero', '[4]', ['4', '4', '4', '4', '4', '3', '2', '1', '0', '0', '0']],
  [
    'aslA.mf.cxMmcHero',
    '[3]',
    ['6/5', '6/5', '6/5', '6/5', '5/4', '4/3', '3/2', '2/1', '1/0', '0', '0'],
  ],
  ['aslA.mf.mmcLeader', '[4]', ['6', '6', '6', '6', '6', '5', '4', '3', '2', '1', '0']],
  [
    'aslA.mf.cxMmcLeader',
    '[3]',
    ['6/6', '6/6', '6/6', '6/6', '6/6', '6/5', '5/4', '4/3', '3/2', '2/1', '1/0'],
  ],
  [
    'aslA.mf.cxMmcCxLeader',
    '[2]',
    ['8/7', '8/7', '8/7', '7/6', '6/5', '5/4', '4/3', '3/2', '2/1', '1/0', '0'],
  ],
];

export const INFANTRY_CARDS: AslItem[] = [
  CLG_CARD,
  {
    title: 'aslA.cdrm.title',
    ref: 'A12.122',
    blocks: [
      {
        drm: [
          { v: '+X', label: 'aslA.cdrm.us' },
          { v: '+Z', label: 'aslA.cdrm.leader' },
          { v: '+1', label: 'aslA.cdrm.lax' },
          { v: '−Y', label: 'aslA.cdrm.tem' },
          { v: '−1', label: 'aslA.cdrm.stealthy' },
          { v: '−2', label: 'aslA.cdrm.japanese', ref: 'G1.63' },
        ],
      },
    ],
  },
  {
    title: 'aslA.search.title',
    ref: 'A12.152',
    blocks: [
      { note: 'aslA.search.dr' },
      {
        drm: [
          { v: '−1', label: 'aslA.search.stealthy' },
          { v: '−1', label: 'aslA.search.hs' },
          { v: '+x', label: 'aslA.search.leader' },
          { v: '+1', label: 'aslA.search.lax' },
          { v: '+2', label: 'aslA.search.japanese', ref: 'G1.63' },
        ],
      },
      { note: 'aslA.search.casualties' },
    ],
  },
  {
    title: 'aslA.hob.title',
    ref: 'A15.1',
    blocks: [
      { note: 'aslA.hob.when' },
      {
        table: {
          head: [[head('aslA.hob.dr'), head('aslA.hob.result')]],
          rows: HEAT_OF_BATTLE.map(([dr, r]) => [dr, k(r)]),
          rowHead: true,
        },
      },
      { note: 'aslA.hob.s1' },
      { note: 'aslA.hob.s2' },
      { note: 'aslA.hob.b1' },
      { note: 'aslA.hob.b2' },
      {
        drm: [
          { v: '−1', label: 'aslA.hob.elite' },
          { v: '+1', label: 'aslA.hob.broken' },
          { v: '+1', label: 'aslA.hob.french' },
          { v: '+2', label: 'aslA.hob.russian' },
          { v: '+3', label: 'aslA.hob.italian' },
          { v: '+4', label: 'aslA.hob.japanese' },
        ],
      },
    ],
  },
  {
    title: 'aslA.lc.title',
    ref: 'A18.2',
    blocks: [
      { note: 'aslA.lc.when' },
      {
        table: {
          head: [[head('aslA.lc.dr'), head('aslA.lc.leader')]],
          rows: LEADER_CREATION.map(([dr, l]) => [dr, l]),
          rowHead: true,
        },
      },
      {
        drm: [
          { v: '−1', label: 'aslA.lc.nat' },
          { v: '−1', label: 'aslA.lc.afv' },
          { v: '−1', label: 'aslA.lc.ml8' },
          { v: '+1', label: 'aslA.lc.ml6' },
          { v: '+1', label: 'aslA.lc.broken' },
          { v: '+1', label: 'aslA.lc.ru' },
        ],
      },
    ],
  },
  {
    title: 'aslA.sniper.title',
    ref: 'A14.3',
    blocks: [
      {
        bullets: [
          { lead: 'dr 1:', text: 'aslA.sniper.dr1' },
          { lead: '2:', text: 'aslA.sniper.dr2' },
          { lead: '≥ 3:', text: 'aslA.sniper.dr3' },
        ],
      },
      { note: 'aslA.sniper.check' },
    ],
  },
  {
    title: 'aslA.mf.title',
    ref: 'A4',
    wide: true,
    blocks: [
      {
        table: {
          head: [
            [
              head('aslA.mf.units'),
              head('aslA.mf.ipc'),
              ...Array.from({ length: 11 }, (_, i): AslCell => ({ v: `${i}pp`, head: true })),
            ],
          ],
          rows: MF_PP.map(([unit, ipc, mf]) => [k(unit), ipc, ...mf]),
          rowHead: true,
          crosshair: true,
        },
      },
      { note: 'aslA.mf.n1' },
      { note: 'aslA.mf.n2' },
      { note: 'aslA.mf.n3' },
      { note: 'aslA.mf.n4' },
    ],
  },
  {
    title: 'aslA.ovs.title',
    ref: 'A5.132',
    blocks: [{ note: 'aslA.ovs.text' }, { note: 'aslA.ovs.note' }],
  },
  {
    title: 'aslA.ctl.title',
    ref: 'A26.1',
    blocks: [
      {
        table: {
          head: [
            [{ v: '' }, head('aslA.ctl.location'), head('aslA.ctl.hex'), head('aslA.ctl.building')],
          ],
          rows: [
            [k('aslA.ctl.mmc'), k('aslA.ctl.yes'), k('aslA.ctl.yesB'), k('aslA.ctl.yesC')],
            [k('aslA.ctl.veh'), k('aslA.ctl.yesD'), k('aslA.ctl.yesDE'), k('aslA.ctl.no')],
          ],
          rowHead: true,
        },
      },
      {
        bullets: (['A', 'B', 'C', 'D', 'E'] as const).map((l) => ({
          lead: l,
          text: `aslA.ctl.${l}` as AslText,
        })),
      },
      { sub: 'aslA.ctl.other' },
      {
        bullets: [
          { text: 'aslA.ctl.o.setup' },
          { text: 'aslA.ctl.o.bypass' },
          { text: 'aslA.ctl.o.dff' },
          { text: 'aslA.ctl.o.rowhouse' },
          { text: 'aslA.ctl.o.kindle' },
          { text: 'aslA.ctl.o.pillbox' },
          { text: 'aslA.ctl.o.cave' },
          { text: 'aslA.ctl.o.building' },
        ],
      },
    ],
  },
  {
    title: 'aslA.vp.title',
    ref: 'A26.2-.23',
    blocks: [
      {
        drm: [
          { group: 'aslA.vp.infantry' },
          { v: '2VP', label: 'aslA.vp.squad' },
          { v: '2VP', label: 'aslA.vp.crew', note: 'aslA.vp.crew.note' },
          { v: '1VP', label: 'aslA.vp.hs', note: 'aslA.vp.hs.note' },
          { v: '1VP', label: 'aslA.vp.leader', note: 'aslA.vp.fn1' },
          { v: '1VP', label: 'aslA.vp.hero', ref: 'G14.42' },
          { group: 'aslA.vp.vehicles' },
          { v: '2VP', label: 'aslA.vp.plane' },
          { v: '2VP', label: 'aslA.vp.gun' },
          { v: '1VP', label: 'aslA.vp.vehicle', note: 'aslA.vp.vehicle.note' },
          { v: '1VP', label: 'aslA.vp.lc', note: 'aslA.vp.lc.note' },
        ],
      },
      { sub: 'aslA.vp.desert' },
      { note: 'aslA.vp.desert.text' },
      { sub: 'aslA.vp.cvp' },
      { note: 'aslA.vp.cvp.text' },
      { note: 'aslA.vp.fn2' },
      { note: 'aslA.vp.fn3' },
      { note: 'aslA.vp.fn4' },
    ],
  },
  {
    title: 'aslA.bi.title',
    ref: 'A16',
    blocks: [
      { note: 'aslA.bi.rule' },
      {
        drm: [
          { v: '+1', label: 'aslA.bi.base' },
          { v: '+1', label: 'aslA.bi.enemyArmor' },
          { v: '+1', label: 'aslA.bi.noLeader' },
          { v: '+x', label: 'aslA.bi.leader' },
          { v: '−1', label: 'aslA.bi.friendArmor' },
        ],
      },
      { note: 'aslA.bi.regain' },
    ],
  },
  {
    title: 'aslA.seq.title',
    ref: 'A3',
    blocks: [
      {
        bullets: [
          { lead: '1.', text: 'aslA.seq.rph' },
          { lead: '2.*', text: 'aslA.seq.pfph' },
          { lead: '3.*', text: 'aslA.seq.mph' },
          { lead: '4.*', text: 'aslA.seq.dfph' },
          { lead: '5.*', text: 'aslA.seq.afph' },
          { lead: '6.', text: 'aslA.seq.rtph' },
          { lead: '7.', text: 'aslA.seq.aph' },
          { lead: '8.', text: 'aslA.seq.ccph' },
        ],
      },
      { note: 'aslA.seq.san' },
    ],
  },
  { engine: 'commissar' },
  { engine: 'humanWave' },
];
