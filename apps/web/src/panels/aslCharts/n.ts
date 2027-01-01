import type { AslBlock, AslBullet, AslCell, AslItem, AslText } from './model';

/*
 * The Chapter A divider's A./G. National Capabilities Chart and Support Weapons Chart (ASLRB pp. A63-A64 and the
 * consolidated chart pages at the back). The chart's numbers are kept as data (`NCC`) and drawn into one table, so a
 * test can hold the BPV, Morale and underscores of every row the engine has a counter for equal to the counters.
 *
 * Strength factors are written as plain text and drawn with the chart's marks: `_` after a digit is the chart's
 * underscore (FP: Assault Fire, A1.21; Range: Spraying Fire, A1.22; Morale: ELR 5 / underscored Morale, A1.23) and
 * `^n` a superscript (after the FP: the Smoke Placement Exponent, A1.21; after the Morale: the broken Morale Level).
 * A Class boxed on the chart is written in brackets ("[E]"), a circled one with a circled character ("Ⓔ", "①").
 */

/** One squad type and its HS, as the chart lists it. `reduced`: the Japanese Reduced-Strength squad under it (G1.1). */
export interface NccRow {
  cls: string;
  squad: string;
  reduced?: string;
  squadBpv: number;
  hs: string;
  hsBpv: number;
}

/** A nationality's block of rows, or a sub-nationality inside it (Eritrean, Hungarian, U.S.M.C. ...). */
export interface NccGroup {
  name: AslText;
  /** The crews as printed: strength factor and, in brackets, BPV. */
  crews: string[];
  /** The Leadership Generation (LG) figure where it differs by sub-nationality. */
  lg?: string;
  rows: NccRow[];
}

export interface NccNation {
  id: string;
  groups: NccGroup[];
  /** The LG figure for every group (spans the whole nationality). */
  lg?: string;
  /** Ordnance TH# colour (red where the chart prints it red). */
  th: AslCell;
  /** OBA access, black/red chits ("8B/3R"). */
  oba: string;
  /** Final OBA Accuracy dr. */
  acc: string;
  hob: string;
  smoke: string;
  /** The heading of its MISCELLANEOUS entries, where not its first group's name. */
  miscTitle?: AslText;
  /** The MISCELLANEOUS column: footnote marks and bullets, by group heading. */
  misc: AslBlock[];
}

const red = (k: AslText): AslCell => ({ k, red: true });
const black = (k: AslText): AslCell => ({ k });
const b = (text: AslText, ref?: string, lead?: string): AslBullet => ({ text, ref, lead });

export const NCC: NccNation[] = [
  {
    id: 'ge',
    lg: '4',
    th: black('aslN.th.black'),
    oba: '8B/3R',
    acc: '≤2',
    hob: '0',
    smoke: 'Smoke',
    groups: [
      {
        name: 'aslN.nat.german',
        crews: ['2-2-8^8 (8)', '1-2-7^7 (7)'],
        rows: [
          { cls: 'SS (E)ᴬᴱ', squad: '8_^5-3_-8_^9', squadBpv: 18, hs: '3-3-8_^8', hsBpv: 7 },
          { cls: 'SS (E)', squad: '8_^3-3_-8_^9', squadBpv: 17, hs: '3-3-8_^8', hsBpv: 7 },
          { cls: 'SS (E)', squad: '6^2-5_-8_^9', squadBpv: 15, hs: '3-4-8_^8', hsBpv: 7 },
          { cls: 'SS (E)', squad: '5_^2-4_-8_^9', squadBpv: 14, hs: '2-3-8_^8', hsBpv: 6 },
          { cls: 'SS (E)', squad: '4^2-6_-8_^9', squadBpv: 14, hs: '2-4-8_^8', hsBpv: 6 },
          { cls: 'SS (E)', squad: '4-4_-7_^8', squadBpv: 8, hs: '2-3-7_^7', hsBpv: 4 },
          { cls: 'A (E)ᴬᴱ', squad: '8_^5-3_-8_^8', squadBpv: 17, hs: '3-3-8_^7', hsBpv: 6 },
          { cls: 'E', squad: '8_^3-3_-8_^8', squadBpv: 16, hs: '3-3-8_^7', hsBpv: 6 },
          { cls: '[E]', squad: '4^2-6_-8^8', squadBpv: 13, hs: '2-4-8_^7', hsBpv: 5 },
          { cls: 'Ⓔ', squad: '5_^2-4_-8^8', squadBpv: 13, hs: '2-3-8^7', hsBpv: 5 },
          { cls: '1', squad: '4^1-6_-7^7', squadBpv: 10, hs: '2-4-7^6', hsBpv: 4 },
          { cls: '[2]', squad: '5_^1-3_-7^7', squadBpv: 9, hs: '2-3-7^6', hsBpv: 3 },
          { cls: '2', squad: '4-4_-7^7', squadBpv: 7, hs: '2-3-7^6', hsBpv: 3 },
          { cls: 'C', squad: '4-3_-6^5', squadBpv: 5, hs: '2-3-6^4', hsBpv: 2 },
        ],
      },
    ],
    misc: [
      {
        bullets: [
          b('aslN.misc.ge.pf', 'C13.3'),
          b('aslN.misc.ge.atmm', 'C13.7'),
          b('aslN.misc.ge.ss'),
        ],
      },
    ],
  },
  {
    id: 'it',
    lg: '8',
    th: red('aslN.th.red'),
    oba: '7B/3R',
    acc: '≤1',
    hob: '+3',
    smoke: 'Smoke',
    groups: [
      {
        name: 'aslN.nat.italian',
        crews: ['2-2-7^7 (6)', '1-2-6^5 (5)'],
        rows: [
          { cls: 'E', squad: '4^1-4-7^7', squadBpv: 8, hs: '2-4-7^6', hsBpv: 3 },
          { cls: '[1]', squad: '3-4-7^6', squadBpv: 6, hs: '1-3-7^5', hsBpv: 2 },
          { cls: '1', squad: '3-4-6^5', squadBpv: 5, hs: '1-3-6^4', hsBpv: 2 },
          { cls: 'C', squad: '3-3-6^5', squadBpv: 3, hs: '1-2-6^4', hsBpv: 1 },
        ],
      },
      {
        name: 'aslN.nat.eritrean',
        crews: ['2-2-7^7 (6)'],
        rows: [
          { cls: '①', squad: '3-4-7^7', squadBpv: 7, hs: '1-3-7^6', hsBpv: 3 },
          { cls: '2', squad: '3-3-6^6', squadBpv: 5, hs: '1-2-6^5', hsBpv: 2 },
        ],
      },
    ],
    misc: [
      { bullets: [b('aslN.misc.it.escape', 'A20.55'), b('aslN.misc.it.oneC')] },
      { sub: 'aslN.nat.eritrean' },
      { bullets: [b('aslN.misc.it.eritrean', 'A25.66')] },
    ],
  },
  {
    id: 'fi',
    lg: '8',
    th: red('aslN.th.red'),
    oba: '39-40: 6B/3R · 41-42: 7B/3R · 43-9/44: 8B*/3R · 10/44+: 7B/3R',
    acc: '≤1',
    hob: '-1',
    smoke: '—',
    groups: [
      {
        name: 'aslN.nat.finnish',
        crews: ['2-2-8^8 (8)', '1-2-7^7 (7)'],
        rows: [
          { cls: 'E', squad: '8_-3_-8_^8', squadBpv: 17, hs: '3-3-8_^7', hsBpv: 8 },
          { cls: '1', squad: '6_-4_-8^8', squadBpv: 15, hs: '2-4-8^7', hsBpv: 7 },
          { cls: '[1]', squad: '5_-4_-8^8', squadBpv: 14, hs: '2-3-8^7', hsBpv: 6 },
          { cls: '2', squad: '4_-4-7^7', squadBpv: 10, hs: '2-3-7^6', hsBpv: 5 },
          { cls: 'G', squad: '5_-3_-8^8', squadBpv: 13, hs: '2-3-8^7', hsBpv: 6 },
          { cls: 'C', squad: '4-3-7^6', squadBpv: 6, hs: '2-2-7^5', hsBpv: 3 },
        ],
      },
    ],
    misc: [
      {
        bullets: [
          b('aslN.misc.fi.ammo', 'A25.78', '*'),
          b('aslN.misc.fi.deploy', 'A25.71'),
          b('aslN.misc.fi.selfRally', 'A25.7'),
          b('aslN.misc.fi.stealthy'),
          b('aslN.misc.fi.ski', 'E4.2'),
          b('aslN.misc.fi.leaderCreation', 'A25.71'),
          b('aslN.misc.fi.captured', 'A25.75'),
        ],
      },
    ],
  },
  {
    id: 'ax',
    lg: '6',
    th: red('aslN.th.red'),
    oba: '6B/3R',
    acc: '≤1',
    hob: '+3',
    smoke: 'Smoke',
    groups: [
      {
        name: 'aslN.nat.axisMinor',
        crews: ['2-2-7^7 (6)', '1-2-6^5 (5)'],
        rows: [
          { cls: 'E', squad: '4^1-4-7^7', squadBpv: 8, hs: '2-4-7^6', hsBpv: 3 },
          { cls: '[1]', squad: '5_^1-3-7^6', squadBpv: 9, hs: '2-2-7^5', hsBpv: 3 },
          { cls: '1', squad: '3-4-7^6', squadBpv: 6, hs: '1-3-7^5', hsBpv: 2 },
          { cls: 'C', squad: '3-3-6^5', squadBpv: 3, hs: '1-2-6^4', hsBpv: 1 },
        ],
      },
      {
        name: 'aslN.nat.hungarian',
        crews: ['2-2-7^7 (6)', '1-2-6^5 (5)'],
        rows: [
          { cls: 'E', squad: '4^1-4-7^7', squadBpv: 8, hs: '2-4-7^6', hsBpv: 3 },
          { cls: '1', squad: '3-4-7^6', squadBpv: 6, hs: '1-3-7^5', hsBpv: 2 },
          { cls: 'C', squad: '3-3-6^5', squadBpv: 3, hs: '1-2-6^4', hsBpv: 1 },
        ],
      },
    ],
    misc: [
      {
        bullets: [
          b('aslN.misc.ax.escape'),
          b('aslN.misc.ax.oneC'),
          b('aslN.misc.ax.pf', 'A25.85'),
          b('aslN.misc.ax.atmm', 'A25.87'),
        ],
      },
    ],
  },
  {
    id: 'ja',
    lg: '5',
    th: black('aslN.th.black'),
    oba: '5B/2R',
    acc: '≤1',
    hob: '+4',
    smoke: 'SMOKE',
    groups: [
      {
        name: 'aslN.nat.japanese',
        crews: ['2-2-8 (10)', '*1-2-8', '1-2-7^8 (8)'],
        rows: [
          {
            cls: 'E',
            squad: '4^2-4-8',
            reduced: '*3^2-4-8',
            squadBpv: 16,
            hs: '2-3-8^8',
            hsBpv: 7,
          },
          {
            cls: '1',
            squad: '4^1-4-7',
            reduced: '*3^1-4-7',
            squadBpv: 13,
            hs: '2-3-7^7',
            hsBpv: 6,
          },
          { cls: '2', squad: '3-4-7', reduced: '*2-3-7', squadBpv: 10, hs: '1-3-7^6', hsBpv: 4 },
          { cls: 'C', squad: '3-3-6', reduced: '*2-2-6', squadBpv: 6, hs: '1-2-6^5', hsBpv: 2 },
        ],
      },
    ],
    misc: [
      {
        bullets: [
          b('aslN.misc.ja.reduced', undefined, '*'),
          b('aslN.misc.ja.smc', 'G1.4'),
          b('aslN.misc.ja.leader', 'G1.41'),
          b('aslN.misc.ja.heroes'),
          b('aslN.misc.ja.banzai', 'G1.5'),
          b('aslN.misc.ja.stealthy', 'G1.6'),
          b('aslN.misc.ja.mg', 'G1.611'),
          b('aslN.misc.ja.na'),
          b('aslN.misc.ja.llmc', 'G1.62'),
          b('aslN.misc.ja.massacre'),
          b('aslN.misc.ja.concealment', 'G1.63'),
          b('aslN.misc.ja.hth', 'G1.64-.641'),
        ],
      },
    ],
  },
  {
    id: 'al',
    lg: '7',
    th: red('aslN.th.red'),
    oba: '6B/3R',
    acc: '≤1',
    hob: '+2',
    smoke: 'Smoke',
    groups: [
      {
        name: 'aslN.nat.alliedMinor',
        crews: ['2-2-8^7 (7)', '1-2-7^6 (5)'],
        rows: [
          { cls: 'E', squad: '4^1-5-8^7', squadBpv: 12, hs: '2-4-8^6', hsBpv: 5 },
          { cls: '1', squad: '4-5-7^6', squadBpv: 8, hs: '2-3-7^5', hsBpv: 3 },
          { cls: 'G', squad: '4-3-7^6', squadBpv: 6, hs: '2-2-7^5', hsBpv: 2 },
        ],
      },
      {
        name: 'aslN.nat.ethiopian',
        crews: ['1-2-7^7 (5)'],
        rows: [
          { cls: '[E]', squad: '3-4-7^6', squadBpv: 6, hs: '1-3-6^6', hsBpv: 3 },
          { cls: '[1]', squad: '3-3-7^6', squadBpv: 5, hs: '1-2-6^6', hsBpv: 2 },
          { cls: '①', squad: '2-3-7^6', squadBpv: 4, hs: '1-2-6^6', hsBpv: 2 },
          { cls: 'C', squad: '2-2-6^5', squadBpv: 3, hs: '1-1-5^4', hsBpv: 1 },
        ],
      },
      {
        name: 'aslN.nat.polish',
        crews: ['2-2-8^8 (8)'],
        rows: [
          { cls: 'E', squad: '4_^1-5-8^8', squadBpv: 13, hs: '2-4-8^7', hsBpv: 6 },
          { cls: '1', squad: '4_-5-7^7', squadBpv: 9, hs: '2-3-7^6', hsBpv: 4 },
        ],
      },
    ],
    misc: [
      { bullets: [b('aslN.misc.al.broken', 'A25.9'), b('aslN.misc.al.paatc', 'A25.91')] },
      { sub: 'aslN.nat.ethiopian' },
      { bullets: [b('aslN.misc.al.ethDeploy', 'A25.931'), b('aslN.misc.al.ethHw')] },
      { sub: 'aslN.nat.polish' },
      { bullets: [b('aslN.misc.al.polish')] },
    ],
  },
  {
    id: 'ru',
    lg: '8',
    th: red('aslN.th.red'),
    oba: '5B/2R',
    acc: '≤1',
    hob: '+2',
    smoke: '—',
    groups: [
      {
        name: 'aslN.nat.russian',
        crews: ['2-2-8^8 (6)', '1-2-7^7 (5)'],
        rows: [
          { cls: 'Ⓔᴬᴱ', squad: '6_^2-2_-8^8', squadBpv: 13, hs: '3-2-8^7', hsBpv: 5 },
          { cls: 'E', squad: '6_-2_-8^8', squadBpv: 12, hs: '3-2-8^7', hsBpv: 5 },
          { cls: '[E]', squad: '4-5-8^8', squadBpv: 11, hs: '2-4-8^7', hsBpv: 5 },
          { cls: '[1]', squad: '4-4-7^7', squadBpv: 7, hs: '2-3-7^6', hsBpv: 3 },
          { cls: '1', squad: '5_-2_-7^7', squadBpv: 7, hs: '2-2-7^6', hsBpv: 3 },
          { cls: '☭ (2)', squad: '6-2_-8_^9', squadBpv: 13, hs: '3-2-8_^8', hsBpv: 6 },
          { cls: 'C', squad: '4-2-6^5', squadBpv: 4, hs: '2-2-6^4', hsBpv: 1 },
        ],
      },
    ],
    misc: [
      {
        bullets: [
          b('aslN.misc.ru.massacre', 'A20.4'),
          b('aslN.misc.ru.deploy', 'A25.2'),
          b('aslN.misc.ru.entrench', 'A25.21'),
          b('aslN.misc.ru.commissars'),
          b('aslN.misc.ru.riders', 'D6.2'),
          b('aslN.misc.ru.nkvd', 'A25.25', '☭'),
        ],
      },
    ],
  },
  {
    id: 'am',
    th: black('aslN.th.american'),
    oba: '10B*/3R',
    acc: '≤2',
    hob: '0',
    smoke: 'SMOKE',
    groups: [
      {
        name: 'aslN.nat.americanArmy',
        crews: ['2-2-7^8 (7)', '1-2-6^7 (6)'],
        lg: '5.5',
        rows: [
          { cls: 'A (E)ᴬᴱ', squad: '7_^5-4_-7_^8', squadBpv: 15, hs: '3-3-7_^7', hsBpv: 6 },
          { cls: 'E', squad: '7_^3-4_-7_^8', squadBpv: 14, hs: '3-3-7_^7', hsBpv: 6 },
          { cls: '[E]', squad: '6_^3-6-7^8', squadBpv: 14, hs: '3-4-7^7', hsBpv: 6 },
          { cls: '1', squad: '6_^3-6-6^8', squadBpv: 11, hs: '3-4-6^7', hsBpv: 4 },
          { cls: '2', squad: '5_^2-4-6^7', squadBpv: 7, hs: '2-3-6^6', hsBpv: 3 },
          { cls: 'G', squad: '5_^2-3-6^7', squadBpv: 6, hs: '2-2-6^6', hsBpv: 2 },
        ],
      },
      {
        name: 'aslN.nat.earlyPa',
        crews: [],
        lg: '5.5',
        rows: [
          { cls: '2', squad: '4^1-4-7^7', squadBpv: 7, hs: '2-3-7^6', hsBpv: 3 },
          { cls: 'G', squad: '3-3-6^6', squadBpv: 4, hs: '1-2-6^5', hsBpv: 2 },
        ],
      },
      {
        name: 'aslN.nat.usmc',
        crews: ['2-2-8^8 (8)'],
        lg: '4.5',
        rows: [
          { cls: '⚓ (E)', squad: '7_^3-6_-8_^8', squadBpv: 17, hs: '3-4-8_^7', hsBpv: 7 },
          { cls: '⚓ (E)', squad: '6_^3-6-8_^8', squadBpv: 16, hs: '3-4-8_^7', hsBpv: 7 },
          { cls: '[⚓] (E)', squad: '5^2-5_-8_^8', squadBpv: 13, hs: '2-3-8_^7', hsBpv: 5 },
          { cls: '⚓⃝ (E)', squad: '†5_^2-5_-8_^8', squadBpv: 14, hs: '2-3-8_^7', hsBpv: 6 },
          { cls: '⚓ (E)', squad: '4^2-5-8_^8', squadBpv: 12, hs: '2-4-8_^7', hsBpv: 6 },
        ],
      },
    ],
    misc: [
      { bullets: [b('aslN.misc.am.ammo', 'A25.33', '*')] },
      { sub: 'aslN.nat.earlyPa' },
      { bullets: [b('aslN.misc.am.early', 'G17.2')] },
      { sub: 'aslN.nat.usmc' },
      {
        bullets: [
          b('aslN.misc.am.disruption', 'G17.1'),
          b('aslN.misc.am.selfDeploy', 'G17.11'),
          b('aslN.misc.am.crew', 'G17.13'),
          b('aslN.misc.am.stealthy', undefined, '†'),
        ],
      },
    ],
  },
  {
    id: 'br',
    lg: '5',
    th: black('aslN.th.black'),
    oba: '8B/2R',
    acc: '≤2',
    hob: '-1',
    smoke: 'Smoke · 44+: SMOKE',
    groups: [
      {
        name: 'aslN.nat.british',
        crews: ['2-2-8^8 (8)', '1-2-7^7 (7)'],
        rows: [
          { cls: 'Ⓔᴬᴱ', squad: '6_^4-4_-8_^8', squadBpv: 15, hs: '3-3-8_^7', hsBpv: 6 },
          { cls: 'E', squad: '6_^2-4_-8_^8', squadBpv: 14, hs: '3-3-8_^7', hsBpv: 6 },
          { cls: '[E]', squad: '4^2-5-8^8', squadBpv: 13, hs: '2-4-8^7', hsBpv: 5 },
          { cls: '1 [1]†', squad: '4^2-5-7^7', squadBpv: 10, hs: '2-4-7^6', hsBpv: 4 },
          { cls: '2', squad: '4-4-7^7', squadBpv: 7, hs: '2-3-7^6', hsBpv: 3 },
          { cls: 'G', squad: '4-3-6^6', squadBpv: 5, hs: '2-2-6^5', hsBpv: 2 },
        ],
      },
    ],
    misc: [
      {
        bullets: [
          b('aslN.misc.br.includes', undefined, '*'),
          b('aslN.misc.br.freeFrench', undefined, '†'),
          b('aslN.misc.br.cowering', 'A25.45'),
          b('aslN.misc.br.anzac'),
          b('aslN.misc.br.gurkha'),
        ],
      },
    ],
  },
  {
    id: 'fr',
    lg: '6',
    th: black('aslN.th.french'),
    oba: '6B/2R',
    acc: '≤1',
    hob: '+1',
    smoke: 'Smoke',
    groups: [
      {
        name: 'aslN.nat.french',
        crews: ['2-2-8^7 (7)', '1-2-7^6 (5)'],
        rows: [
          { cls: 'E', squad: '4^1-5-8^7', squadBpv: 12, hs: '2-4-8^6', hsBpv: 5 },
          { cls: '1', squad: '4-5-7^6', squadBpv: 8, hs: '2-3-7^5', hsBpv: 3 },
          { cls: 'G', squad: '4-3-7^6', squadBpv: 6, hs: '2-2-7^5', hsBpv: 2 },
        ],
      },
    ],
    misc: [{ bullets: [b('aslN.misc.fr.vichy', undefined, '*')] }],
  },
  {
    id: 'ch',
    lg: '8; 6*',
    th: red('aslN.th.red'),
    oba: '5B/2R · 6B/2R* · 5B/3R**',
    acc: '≤1',
    hob: '0',
    smoke: 'SMOKE',
    groups: [
      {
        name: 'aslN.nat.chinese',
        crews: ['2-2-7^7 (6)', '1-2-6^5 (5)'],
        rows: [
          { cls: '[E]', squad: '5^2-3_-7^8', squadBpv: 9, hs: '2-2-7^7', hsBpv: 3 },
          { cls: 'E', squad: '4^1-4-7^7', squadBpv: 8, hs: '2-3-7^6', hsBpv: 3 },
          { cls: '1', squad: '3-3-7^6', squadBpv: 5, hs: '1-2-7^5', hsBpv: 2 },
          { cls: 'C', squad: '3-3-6^5', squadBpv: 3, hs: '1-2-6^4', hsBpv: 1 },
        ],
      },
    ],
    misc: [
      {
        bullets: [
          b('aslN.misc.ch.majority537', undefined, '*'),
          b('aslN.misc.ch.majority337', 'G18.42', '**'),
          b('aslN.misc.ch.gmd'),
        ],
      },
    ],
  },
  {
    id: 'chRed',
    miscTitle: 'aslN.misc.chRedTitle',
    lg: '7',
    th: red('aslN.th.red'),
    oba: '',
    acc: '',
    hob: '+1',
    smoke: '—',
    groups: [
      {
        name: 'aslN.nat.chineseRed',
        crews: ['2-2-8^8 (7)', '1-2-7^6 (6)'],
        rows: [{ cls: '†', squad: '3-3-7_^6', squadBpv: 7, hs: '1-2-7_^5', hsBpv: 3 }],
      },
    ],
    misc: [{ bullets: [b('aslN.misc.ch.redPartisans', 'A25.24', '†'), b('aslN.misc.ch.red')] }],
  },
  {
    id: 'pa',
    lg: '7',
    th: red('aslN.th.red'),
    oba: '',
    acc: '',
    hob: '+1',
    smoke: '—',
    groups: [
      {
        name: 'aslN.nat.partisan',
        crews: [],
        rows: [{ cls: '*', squad: '3-3-7_^6', squadBpv: 6, hs: '1-2-7_^5', hsBpv: 2 }],
      },
    ],
    misc: [{ bullets: [b('aslN.misc.pa.class', 'A25.24', '*'), b('aslN.misc.pa.misc')] }],
  },
];

const SUP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/** A strength factor as the chart prints it: `_` becomes an underscore under the digit before it, `^n` a superscript. */
export const strength = (s: string): string =>
  s.replace(/\^(\d)/g, (_, d: string) => SUP[d]!).replace(/_/g, '\u0332');

function nccTable(): { head: AslCell[][]; rows: AslCell[][] } {
  const rows: AslCell[][] = [];
  for (const n of NCC) {
    const total = n.groups.reduce((s, g) => s + g.rows.length, 0);
    n.groups.forEach((g, gi) => {
      g.rows.forEach((r, ri) => {
        const row: AslCell[] = [];
        if (ri === 0) {
          row.push({ k: g.name, head: true, rows: g.rows.length });
          row.push({ v: g.crews.map(strength).join(' · '), rows: g.rows.length });
          if (n.lg === undefined) row.push({ v: g.lg ?? '', rows: g.rows.length });
          else if (gi === 0) row.push({ v: n.lg, rows: total });
        }
        row.push(
          r.cls,
          strength(r.squad) + (r.reduced ? ` · ${strength(r.reduced)}` : ''),
          String(r.squadBpv),
          strength(r.hs),
          String(r.hsBpv),
        );
        if (gi === 0 && ri === 0) {
          const th = typeof n.th === 'string' ? { v: n.th } : n.th;
          row.push(
            { ...th, rows: total },
            { v: n.oba, rows: total },
            { v: n.acc, rows: total },
            { v: n.hob, rows: total },
            { v: n.smoke, rows: total },
          );
        }
        rows.push(row);
      });
    });
  }
  return {
    head: [
      [
        { k: 'aslN.col.nationality', rows: 2 },
        { k: 'aslN.col.crew', rows: 2 },
        { v: 'LG', rows: 2 },
        { k: 'aslN.col.class', rows: 2 },
        { k: 'aslN.col.squad', rows: 2 },
        { v: 'BPV', rows: 2 },
        { v: 'HS', rows: 2 },
        { v: 'BPV', rows: 2 },
        { k: 'aslN.col.ordnance', span: 3 },
        { k: 'aslN.col.hob', rows: 2 },
        { k: 'aslN.col.smoke', rows: 2 },
      ],
      [{ k: 'aslN.col.th' }, { k: 'aslN.col.oba' }, { k: 'aslN.col.acc' }],
    ],
    rows,
  };
}

function miscBlocks(): AslBlock[] {
  const out: AslBlock[] = [];
  for (const n of NCC) {
    out.push({ sub: n.miscTitle ?? n.groups[0]!.name });
    out.push(...n.misc.filter((m) => !('sub' in m) || m.sub !== n.groups[0]!.name));
  }
  return out;
}

const SW_ROWS: string[][] = [
  ['LMG', '1A', '1B', '½ FP; C, D'],
  ['MMG', '1A', '1B', '½ FP; C, D'],
  ['HMG', '1A', '1B', '½ FP; C, D'],
  ['ATR', '1A', '1B', '1'],
  ['FT', '1E', '1B, E', '1E'],
  ['DC', '1E', '1B, E', '1E'],
  ['PIAT', '1A', '1B', '1'],
  ['BAZ/PSK', '1A', '1B', 'C, D'],
  ['Radio', 'NA', 'NA', '1'],
  ['Lt. MTR', '1A', '1B', '1C'],
  ['PF, PFk', '1A, F', '1B, F', '1F'],
  ['ATMM', '1G', '1G', '1G'],
  ['MOL', '1H', '1B, H', '1H'],
  ['MOL-P', '1A, J', '1B, J', 'C, D, K'],
  ['INF/RCL', '1A, J', '1B, J', 'M'],
];

export const NATIONALITIES_CARDS: AslItem[] = [
  {
    title: 'aslN.ncc.title',
    ref: 'A25; G',
    wide: true,
    blocks: [
      { note: 'aslN.ncc.ae' },
      { note: 'aslN.ncc.broken' },
      { table: { ...nccTable(), rowHead: false } },
      { note: 'aslN.ncc.legendUnderscore' },
      { note: 'aslN.ncc.legendExponent' },
      { note: 'aslN.ncc.legendClass' },
      { note: 'aslN.ncc.legendSymbols' },
    ],
  },
  { title: 'aslN.misc.title', ref: 'A25; G', wide: true, blocks: miscBlocks() },
  {
    title: 'aslN.sw.title',
    ref: 'A21-A24; C13',
    wide: true,
    blocks: [
      {
        table: {
          head: [
            [
              { v: 'SW', rows: 2 },
              { k: 'aslN.sw.opCap', span: 3 },
            ],
            [{ k: 'aslN.sw.squad' }, { k: 'aslN.sw.crewHs' }, { k: 'aslN.sw.smc' }],
          ],
          rows: SW_ROWS,
          rowHead: true,
        },
      },
      { sub: 'aslN.sw.notes' },
      {
        bullets: [
          { lead: 'A.', text: 'aslN.sw.noteA' },
          { lead: 'B.', text: 'aslN.sw.noteB' },
          { lead: 'C.', text: 'aslN.sw.noteC' },
          { lead: 'D.', text: 'aslN.sw.noteD' },
          { lead: 'E.', text: 'aslN.sw.noteE' },
          { lead: 'F.', text: 'aslN.sw.noteF' },
          { lead: 'G.', text: 'aslN.sw.noteG' },
          { lead: 'H.', text: 'aslN.sw.noteH' },
          { lead: 'J.', text: 'aslN.sw.noteJ' },
          { lead: 'K.', text: 'aslN.sw.noteK' },
          { lead: 'M.', text: 'aslN.sw.noteM' },
        ],
      },
      { sub: 'aslN.sw.drmTitle' },
      {
        drm: [
          { v: '+1', label: 'aslN.sw.drmHs' },
          { v: '+2', label: 'aslN.sw.drmSmc' },
          { v: '+1', label: 'aslN.sw.drmCx' },
          { v: '+1', label: 'aslN.sw.drmNonAfv' },
        ],
      },
      { note: 'aslN.sw.portage' },
    ],
  },
];
