import type { AslCard, AslCell, AslDrm, AslItem, AslText } from './model';

/*
 * Chapter C divider (ASLRB C3-C6 To Hit chart, the C2-C3 hit and ROF boxes, C6.5, C8, C10.3, C11.6, and the chapter's
 * opening C.1-C.9 definitions). The C7 To Kill tables and C1 Offboard Artillery are in the To Kill section (k.ts).
 * The C3 and C4 numbers are held equal to the engine's (asl/toHitTable.ts) by test/aslCharts.c.test.tsx.
 */

const k = (key: AslText): AslCell => ({ k: key });
const red = (v: string): AslCell => ({ v, red: true });

/** The C3/C4 range bands. */
export const C3_BANDS = [
  '0-6',
  '7-12',
  '13-18',
  '19-24',
  '25-30',
  '31-36',
  '37-42',
  '43-48',
  '49-54',
  '> 54',
];

/** C3 Basic TH#: [black, red] per band on the Vehicle and Infantry Target Types; red only on the Area Target Type. */
export const C3_VEHICLE: [string, string][] = [
  ['10', '10'],
  ['9', '8'],
  ['8', '7'],
  ['7', '6'],
  ['6', '5'],
  ['6', '4'],
  ['5', '3'],
  ['4', '2'],
  ['3', '1'],
  ['2', '0'],
];
export const C3_INFANTRY: [string, string][] = [
  ['8', '8'],
  ['7', '6'],
  ['6', '5'],
  ['5', '4'],
  ['4', '3'],
  ['3', '2'],
  ['2', '1'],
  ['1', '0'],
  ['0', '−1'],
  ['−1', '−2'],
];
export const C3_AREA = ['7', '7', '8', '8', '7', '7', '6', '6', '5', '5'];

/** C4 Basic TH# modifications by band, keyed by the row they print on. */
export const C4_ROWS: Record<'star' | 'l' | 'll' | 'apcr' | 'smoke' | 'le57' | 'le40', string[]> = {
  star: ['0', '0', '−1', '−1', '−1', '−1', '−1', '−1', '−1', '−1'],
  l: ['0', '0', '+1', '+1', '+1', '+1', '+1', '+1', '+1', '+1'],
  ll: ['0', '0', '+1', '+1', '+2', '+2', '+2', '+2', '+2', '+2'],
  apcr: ['0', '0', '−1', '−1', '−2', '−2', '−3', '−3', '−4', '−4'],
  smoke: ['+2', '+2', '0', '0', '0', '0', '0', '0', '0', '0'],
  le57: ['0', '0', '−1', '−1', '−2', '−2', '−3', '−3', '−4', '−4'],
  le40: ['0', '0', '−1', '−1', '−1', '−1', '−1', '−1', '−1', '−1'],
};

const toHit: AslCard = {
  title: 'aslC.c3.title',
  ref: 'C3, C4',
  wide: true,
  blocks: [
    {
      table: {
        head: [[k('aslC.c3.targetRange'), ...C3_BANDS.map((b) => ({ v: b, span: 2 }))]],
        rows: [
          [k('aslC.c3.vehicle'), ...C3_VEHICLE.flatMap(([b, r]): AslCell[] => [b, red(r)])],
          [k('aslC.c3.infantry'), ...C3_INFANTRY.flatMap(([b, r]): AslCell[] => [b, red(r)])],
          [k('aslC.c3.area'), ...C3_AREA.map((r): AslCell => ({ v: r, red: true, span: 2 }))],
        ],
        rowHead: true,
        crosshair: true,
      },
    },
    { note: 'aslC.c3.colours' },
    { note: 'aslC.c3.atrMg' },
    { sub: 'aslC.c4.title' },
    {
      table: {
        head: [[k('aslC.c3.targetRange'), ...C3_BANDS]],
        rows: [
          [k('aslC.c4.star'), ...C4_ROWS.star],
          [k('aslC.c4.l'), ...C4_ROWS.l],
          [k('aslC.c4.ll'), ...C4_ROWS.ll],
          ['APDS/APCR', ...C4_ROWS.apcr],
          [k('aslC.c4.smoke'), ...C4_ROWS.smoke],
          [k('aslC.c4.le57'), ...C4_ROWS.le57],
          [k('aslC.c4.le40'), ...C4_ROWS.le40],
        ],
        rowHead: true,
        crosshair: true,
      },
    },
    { note: 'aslC.c4.sum' },
    { note: 'aslC.c4.beyond' },
  ],
};

const c5: AslDrm[] = [
  { v: '+1/+2/+3', label: 'aslC.c5.a', ref: 'C5.1', note: 'aslC.c5.aNote' },
  { v: '+2', label: 'aslC.c5.b', ref: 'C5.2', note: 'aslC.c5.bNote' },
  { v: 'B +1/+2/+3', label: 'aslC.c5.c', ref: 'C5.3', note: 'aslC.c5.cNote' },
  { v: 'C +1', label: 'aslC.c5.c1', ref: 'C5.31', note: 'aslC.mark.dagL' },
  { v: 'C +2', label: 'aslC.c5.c2', ref: 'C5.32', note: 'aslC.mark.dagL' },
  { v: '+2', label: 'aslC.c5.c3', ref: 'C5.34', note: 'aslC.mark.dagL' },
  { v: 'C +1 / ×2', label: 'aslC.c5.c4', ref: 'C5.35', note: 'aslC.c5.c4Note' },
  { v: '+2', label: 'aslC.c5.d', ref: 'C5.4', note: 'aslC.c5.dNote' },
  { v: '+2', label: 'aslC.c5.e', ref: 'C5.5', note: 'aslC.c5.eNote' },
  { v: '+2', label: 'aslC.c5.f', ref: 'C5.6', note: 'aslC.c5.fNote' },
  { v: '+5', label: 'aslC.c5.g', ref: 'C5.7', note: 'aslC.c5.gNote' },
  { v: '+2', label: 'aslC.c5.h', ref: 'C5.8', note: 'aslC.c5.hNote' },
  { v: '+1', label: 'aslC.c5.i', ref: 'C5.9', note: 'aslC.c5.iNote' },
  { group: 'aslC.c5.other' },
  { v: '+1', label: 'aslC.c5.overstacked', ref: 'A5.12', note: 'aslC.mark.l' },
  { v: '+1', label: 'aslC.c5.encircled', ref: 'A7.7', note: 'aslC.mark.l' },
  { v: '+1', label: 'aslC.c5.cx', ref: 'A4.51', note: 'aslC.mark.l' },
  { v: '+2', label: 'aslC.c5.spotted', ref: 'C9.31' },
  { v: '+1', label: 'aslC.c5.bypassChange', ref: 'D2.321' },
  {
    vText: 'aslC.v.caseA',
    label: 'aslC.c5.bypassSide',
    ref: 'D2.321',
    note: 'aslC.c5.bypassSideNote',
  },
  { v: '+1', label: 'aslC.c5.stun', ref: 'D5.34', note: 'aslC.c5.stunNote' },
  { v: '+1', label: 'aslC.c5.ocean', ref: 'G13.445', note: 'aslC.mark.l' },
  { v: '+x', label: 'aslC.c5.leadership', ref: 'A7.531', note: 'aslC.mark.l' },
];

const c6: AslDrm[] = [
  { v: '+2', label: 'aslC.c6.j', ref: 'C6.1', note: 'aslC.mark.atL' },
  { v: 'J +1', label: 'aslC.c6.j1', ref: 'C6.1', note: 'aslC.mark.l' },
  { v: 'J +2', label: 'aslC.c6.j2', ref: 'C6.1', note: 'aslC.c6.j2Note' },
  { v: '−1', label: 'aslC.c6.j3', ref: 'C6.13', note: 'aslC.c6.j34Note' },
  { v: '−1', label: 'aslC.c6.j4', ref: 'C6.14', note: 'aslC.c6.j34Note' },
  { v: '+2', label: 'aslC.c6.k', ref: 'C6.2', note: 'aslC.mark.atL' },
  { v: '−2', label: 'aslC.c6.l', ref: 'C6.3', note: 'aslC.c6.lNote' },
  { v: '−2', label: 'aslC.c6.m', ref: 'C6.4', note: 'aslC.c6.mNote' },
  { vText: 'aslC.v.acq', label: 'aslC.c6.n', ref: 'C6.5', note: 'aslC.c6.nNote' },
  { v: '−2', label: 'aslC.c6.o', ref: 'C6.6', note: 'aslC.c6.oNote' },
  { v: '−2…+2', label: 'aslC.c6.p', ref: 'C6.7', note: 'aslC.c6.pNote' },
  { vText: 'aslC.v.tem', label: 'aslC.c6.q', ref: 'C6.8', note: 'aslC.mark.dagAtL' },
  { vText: 'aslC.v.hindrance', label: 'aslC.c6.r', ref: 'C6.9, E3.1', note: 'aslC.mark.atL' },
  { group: 'aslC.c5.other' },
  { v: '−1', label: 'aslC.c6.overstacked', ref: 'A5.131', note: 'aslC.mark.atL' },
  { v: '−1', label: 'aslC.c6.motorcyclist', ref: 'D15.5', note: 'aslC.mark.atL' },
  { v: '−2', label: 'aslC.c6.cavalry', ref: 'A13.5', note: 'aslC.mark.atL' },
  { vText: 'aslC.v.height', label: 'aslC.c6.cliff', ref: 'G11.86', note: 'aslC.c6.cliffNote' },
  { v: '+2', label: 'aslC.c6.wading', ref: 'G13.422', note: 'aslC.mark.atL' },
  { v: '+1', label: 'aslC.c6.ocean', ref: 'G13.445', note: 'aslC.mark.l' },
];

export const ORDNANCE_CARDS: AslItem[] = [
  toHit,
  { title: 'aslC.c5.title', ref: 'C5', blocks: [{ drm: c5 }, { note: 'aslC.mark.legend' }] },
  { title: 'aslC.c6.title', ref: 'C6', blocks: [{ drm: c6 }, { note: 'aslC.mark.legend' }] },
  {
    title: 'aslC.c36.title',
    ref: 'C3.6',
    blocks: [
      { note: 'aslC.c36.lead' },
      {
        table: {
          rowHead: true,
          head: [['dr', '1', '2', '3', '4-6']],
          rows: [
            [
              k('aslC.c116.result'),
              'CH',
              k('aslC.c36.turret'),
              k('aslC.c36.hull'),
              k('aslC.c36.miss'),
            ],
          ],
        },
      },
    ],
  },
  {
    title: 'aslC.c37.title',
    ref: 'C3.7',
    blocks: [
      {
        bullets: [
          { leadText: 'aslC.c37.areaVehicle', text: 'aslC.c37.areaVehicleText' },
          { leadText: 'aslC.c37.infantry', text: 'aslC.c37.infantryText' },
          { leadText: 'aslC.c37.ffe', text: 'aslC.c37.ffeText' },
        ],
      },
    ],
  },
  { title: 'aslC.c38.title', ref: 'C3.8', blocks: [{ note: 'aslC.c38.text' }] },
  {
    title: 'aslC.c39.title',
    ref: 'C3.9',
    blocks: [
      {
        bullets: [
          { leadText: 'aslC.c39.turret', text: 'aslC.c39.turretText' },
          { leadText: 'aslC.c39.hull', text: 'aslC.c39.hullText' },
        ],
      },
    ],
  },
  {
    title: 'aslC.c25.title',
    ref: 'C2.5',
    blocks: [{ note: 'aslC.c25.text' }, { note: 'aslC.c25.exc' }],
  },
  { title: 'aslC.c26.title', ref: 'C2.6', blocks: [{ note: 'aslC.c26.text' }] },
  {
    title: 'aslC.c221.title',
    ref: 'C2.21',
    blocks: [
      {
        bullets: [
          { leadText: 'aslC.c221.over', text: 'aslC.c221.overText' },
          { leadText: 'aslC.c221.under', text: 'aslC.c221.underText' },
        ],
      },
    ],
  },
  {
    title: 'aslC.lowered.title',
    blocks: [
      {
        bullets: [
          { text: 'aslC.lowered.ife', ref: 'C2.29' },
          { text: 'aslC.lowered.captured', ref: 'A21.12' },
          { text: 'aslC.lowered.conditional', ref: 'C2.5' },
          { text: 'aslC.lowered.spotted', ref: 'C9.31' },
          { text: 'aslC.lowered.h9', ref: 'German Ordnance Note B' },
        ],
      },
    ],
  },
  {
    title: 'aslC.lost.title',
    blocks: [
      {
        bullets: [
          { text: 'aslC.lost.residual', ref: 'A8.23' },
          { text: 'aslC.lost.areaTarget', ref: 'C3.33' },
          { text: 'aslC.lost.afph', ref: 'C5.2, A9.2' },
          { text: 'aslC.lost.pinned', ref: 'C5.4' },
          { text: 'aslC.lost.subsequent', ref: 'A8.3' },
          { text: 'aslC.lost.zeroRof', ref: 'C2.5' },
        ],
      },
    ],
  },
  {
    title: 'aslC.c65.title',
    ref: 'C6.5',
    wide: true,
    blocks: [
      { note: 'aslC.c65.lead' },
      {
        bullets: [
          { text: 'aslC.c65.leaves' },
          { text: 'aslC.c65.ca' },
          { text: 'aslC.c65.other' },
          { text: 'aslC.c65.malf' },
          { text: 'aslC.c65.crew' },
          { text: 'aslC.c65.los' },
        ],
      },
      { note: 'aslC.c65.areaLead' },
      {
        bullets: [
          { text: 'aslC.c65.stab', ref: 'C6.55' },
          { text: 'aslC.c65.follow', ref: 'C6.521' },
        ],
      },
    ],
  },
  {
    title: 'aslC.c84.title',
    ref: 'C8.4',
    blocks: [
      {
        table: {
          head: [[k('aslC.c84.size'), k('aslC.c84.fp')]],
          rows: [
            ['37mm', '12'],
            ['57mm', '16'],
            ['75mm', '20'],
            ['105mm', '24'],
          ],
          rowHead: true,
        },
      },
    ],
  },
  {
    title: 'aslC.c831.title',
    ref: 'C8.31',
    wide: true,
    blocks: [
      {
        table: {
          head: [
            [
              { v: 'AP¹', span: 2 },
              { v: 'HEAT', span: 3 },
              { k: 'aslC.c831.other', rows: 2 },
            ],
            ['< 37mm²', '≥ 37mm', 'BAZ/PIAT', 'PSK/PFk⁴/H#[9]³ ⁴', 'PF⁴'],
          ],
          rows: [['1', '2', '8', '12', '16', k('aslC.c831.otherText')]],
        },
      },
      {
        bullets: [
          { lead: '¹', text: 'aslC.c831.n1' },
          { lead: '²', text: 'aslC.c831.n2' },
          { lead: '³', text: 'aslC.c831.n3' },
          { lead: '⁴', text: 'aslC.c831.n4' },
        ],
      },
    ],
  },
  {
    title: 'aslC.c103.title',
    ref: 'C10.3',
    blocks: [
      { note: 'aslC.c103.lead' },
      {
        drm: [
          { v: '+x', label: 'aslC.c103.x', note: 'aslC.c103.xNote' },
          { v: '+y', label: 'aslC.c103.y' },
          { v: '+3', label: 'aslC.c103.mud' },
          { v: '−1', label: 'aslC.c103.extra', note: 'aslC.c103.extraNote' },
          { v: '−2', label: 'aslC.c103.road' },
          { v: '−2', label: 'aslC.c103.lowAmmo' },
          { v: '−1/−2', label: 'aslC.c103.labor', ref: 'B24.8' },
        ],
      },
      {
        bullets: [
          { lead: 'DR > M#:', text: 'aslC.c103.fail' },
          { lead: 'DR = M#:', text: 'aslC.c103.stop' },
          { lead: 'DR < M#:', text: 'aslC.c103.go' },
        ],
      },
    ],
  },
  {
    title: 'aslC.c116.title',
    ref: 'C11.6',
    wide: true,
    blocks: [
      { note: 'aslC.c116.n1' },
      {
        table: {
          head: [[k('aslC.c116.result'), k('aslC.c116.ordnance'), k('aslC.c116.mg'), 'DC']],
          rows: [
            [k('aslC.c116.kia'), 'Elim³', k('aslC.c116.random'), 'Elim'],
            [k('aslC.c116.k'), 'Malf-CR⁵', 'NA', 'Malf-CR'],
            ['= CH', 'Elim', 'NA', 'NA'],
          ],
          rowHead: true,
        },
      },
      {
        bullets: [
          { lead: 'Elim:', text: 'aslC.c116.elim' },
          { lead: 'Malf-CR:', text: 'aslC.c116.malf' },
          { leadText: 'aslC.c116.random', text: 'aslC.c116.randomText' },
          { lead: '²', text: 'aslC.c116.n2' },
          { lead: '³', text: 'aslC.c116.n3' },
          { lead: '⁴', text: 'aslC.c116.n4' },
          { lead: '⁵', text: 'aslC.c116.n5' },
        ],
      },
    ],
  },
  {
    title: 'aslC.basics.title',
    ref: 'C.1-C.9',
    wide: true,
    blocks: [
      {
        bullets: [
          { leadText: 'aslC.basics.c1', text: 'aslC.basics.c1Text', ref: 'C.1' },
          { leadText: 'aslC.basics.c2', text: 'aslC.basics.c2Text', ref: 'C.2' },
          { leadText: 'aslC.basics.c3', text: 'aslC.basics.c3Text', ref: 'C.3' },
          { leadText: 'aslC.basics.c4', text: 'aslC.basics.c4Text', ref: 'C.4' },
          { leadText: 'aslC.basics.c5', text: 'aslC.basics.c5Text', ref: 'C.5' },
          { leadText: 'aslC.basics.c6', text: 'aslC.basics.c6Text', ref: 'C.6' },
          { leadText: 'aslC.basics.c7', text: 'aslC.basics.c7Text', ref: 'C.7' },
          { leadText: 'aslC.basics.c8', text: 'aslC.basics.c8Text', ref: 'C.8' },
          { leadText: 'aslC.basics.c9', text: 'aslC.basics.c9Text', ref: 'C.9' },
        ],
      },
    ],
  },
];
