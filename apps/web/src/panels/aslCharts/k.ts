import type { AslBullet, AslCard, AslCell, AslItem, AslText } from './model';

/*
 * Chapter C divider, the To Kill page (ASLRB p. C27 and its copy in the back of the rulebook): the C7.31-C7.34 To Kill
 * Tables, Obtaining Modified and Final TK# (C7.2, C7.11), D3.2 Target Facing, C1.55 Indirect Fire vs AFV, C7.35 Dud,
 * D4.3 Underbelly Hit, C7.346 DC Placement, the Unarmored Vehicle and C7.7 AFV Destruction Tables; then all of C1
 * Offboard Artillery: the Offboard Artillery Firepower Chart (Chapter B divider) and the C1 Offboard Artillery Player
 * Aid, its flowcharts written out as numbered steps.
 *
 * The chart's colour coding of Gun sizes (nationality) becomes a superscript mark explained under the table; the red
 * Russian ATR stays red. The Case D rows and the HE/HEAT Basic TK# are held equal to the engine's tables
 * (asl/toKillTable.ts, content/tables.ts) by test/aslCharts.k.test.tsx.
 */

const k = (key: AslText): AslCell => ({ k: key });
const red = (v: string): AslCell => ({ v, red: true });

/** C7.31 Case D range bands. */
export const AP_RANGES = [
  '0-1',
  '2',
  '3-6',
  '7-12',
  '13-18',
  '19-24',
  '25-30',
  '31-36',
  '37-42',
  '43-48',
  '49-54',
  '55-60',
  '61-66',
  '67-72',
  '73-78',
  '79+',
];
/** C7.31 Case D TK# change, as printed ("NA": no To Kill possible). */
export const AP_CASE_D: Record<'le25' | 'mm37to57' | 'ge65', string[]> = {
  le25: [
    '+2',
    '+1',
    '+1',
    '0',
    '0',
    '-1',
    '-2',
    '-3',
    '-4',
    '-5',
    'NA',
    'NA',
    'NA',
    'NA',
    'NA',
    'NA',
  ],
  mm37to57: [
    '+1',
    '+1',
    '0',
    '0',
    '0',
    '-1',
    '-2',
    '-2',
    '-3',
    '-4',
    '-4',
    '-5',
    'NA',
    'NA',
    'NA',
    'NA',
  ],
  ge65: [
    '+1',
    '0',
    '0',
    '0',
    '0',
    '-1',
    '-1',
    '-2',
    '-2',
    '-3',
    '-3',
    '-4',
    '-4',
    '-5',
    '-5',
    'NA',
  ],
};
/** C7.32 Case D range bands. */
export const SPECIAL_RANGES = [
  '0-1',
  '2',
  '3-6',
  '7-12',
  '13-18',
  '19-24',
  '25-30',
  '31-36',
  '37-42',
  '43-48',
  '49+',
];
/** C7.32 Case D TK# change. */
export const SPECIAL_CASE_D: Record<'apcrLe57' | 'apcrGe75' | 'apds', string[]> = {
  apcrLe57: ['+3', '+2', '+1', '0', '-2', '-4', '-6', 'NA', 'NA', 'NA', 'NA'],
  apcrGe75: ['+3', '+2', '+1', '0', '-1', '-3', '-4', '-5', '-6', '-7', 'NA'],
  apds: ['+1', '0', '0', '0', '0', '0', '-1', '-2', '-3', '-4', 'NA'],
};

/** C7.31 Basic TK# and the Gun sizes listed above it. Marks: ¹ Italian … ⁸ Russian/Japanese (see the notes). */
const AP_BASIC: [string, AslCell][] = [
  ['4', '@MG'],
  ['4', '39F'],
  ['5', '15, ATR'],
  ['5', '42F'],
  ['5', '12.7'],
  ['6', '20L'],
  ['6', '44F'],
  ['6', red('ATR')],
  ['7', '20LL, 25LL, 37*'],
  ['8', '37, 47*, 57*, 70*'],
  ['9', '37L, 40, 57, 65*, 76*'],
  ['10', '40L, 45L, 47, 75*'],
  ['11', '37LL, 45LL, 47L, 50, 88*⁴'],
  ['12', '75*⁵, 76, 84*'],
  ['13', '50L, 75², 76L⁶, 88³, 120*'],
  ['14', '75, 105'],
  ['15', '57L, 57LL'],
  ['16', '76LL⁶'],
  ['17', '75L, 76L, 80L, 83L, 85L, 150*, 152*'],
  ['19', '77L, 200L'],
  ['20', '90L¹, 88L'],
  ['21', '90L, 105L, 150, 152, 155'],
  ['23', '75LL, 76LL'],
  ['25', '122L'],
  ['27', '88LL, 100L, 120L'],
  ['28', '150L, 155L'],
  ['32', '140L'],
  ['33', '128L, 170L'],
];

/** C7.32 Basic TK# (APCR; a D before the size: APDS). */
const APCR_BASIC: [string, string][] = [
  ['10', '37L'],
  ['12', '28LL, 45L'],
  ['13', '45LL, 47L'],
  ['14', '40LL⁹, 50, 76L⁶'],
  ['17', '50L'],
  ['18', '57LL⁹, D57L, 76LL⁶'],
  ['19', '85L'],
  ['20', '75L, 76L'],
  ['22', '76L⁷'],
  ['23', '88L'],
  ['25', 'D76LL'],
  ['27', '90L'],
];

/** C7.33 Basic TK# (HEAT, any barrel length). */
export const HEAT_BASIC: [string, string][] = [
  ['11', '57, 65, 94'],
  ['12', '70'],
  ['13', '75, 76, BAZ43'],
  ['14', '100'],
  ['15', '105, 114, PIAT'],
  ['16', '95, BAZ44+'],
  ['17', '122'],
  ['21', '150'],
  ['22', 'PFk (Aug43)'],
  ['26', '37, 40, 47, PSK (Sept43)'],
  ['31', 'PF (Oct43)'],
];

/** C7.34 HE To Kill columns (the highest listing not above the Gun's caliber), armored Basic TK#, unarmored Final TK#. */
export const HE_COLUMNS = ['20+', '30+', '40+', '50+', '70+', '80+', '100+', '120+', '150+'];
export const HE_ARMORED = ['3', '4', '5', '6', '7', '8', '10', '12', '16'];
export const HE_UNARMORED = ['6', '8', '9', '10', '12', '14', '16', '18', '20'];
export const DC_TK = '16';
export const FT_TK = '8';

const apTable: AslCard = {
  title: 'aslK.ap.title',
  ref: 'C7.31',
  wide: true,
  blocks: [
    { sub: 'aslK.armored' },
    {
      table: {
        head: [[k('aslK.basicTk'), k('aslK.gunSize')]],
        rows: AP_BASIC.map(([tk, guns]) => [tk, guns]),
        rowHead: true,
      },
    },
    {
      bullets: [
        { lead: '@', text: 'aslK.ap.at' },
        { lead: 'F', text: 'aslK.ap.f' },
        { lead: '12.7', text: 'aslK.ap.cal50' },
        { lead: 'ATR', text: 'aslK.ap.atrRed', ref: 'C7.31' },
        { lead: '¹', text: 'aslK.nat.italian' },
        { lead: '²', text: 'aslK.nat.grant' },
        { lead: '³', text: 'aslK.nat.british88' },
        { lead: '⁴', text: 'aslK.nat.australian88' },
        { lead: '⁵', text: 'aslK.nat.japanese75' },
        { lead: '⁶', text: 'aslK.nat.russianJapanese' },
      ],
    },
    { sub: 'aslK.caseD' },
    {
      table: {
        head: [[k('aslK.modRange'), ...AP_RANGES]],
        rows: [
          ['≤ 25mm', ...AP_CASE_D.le25],
          ['37-57mm', ...AP_CASE_D.mm37to57],
          ['≥ 65mm', ...AP_CASE_D.ge65],
        ],
        rowHead: true,
        crosshair: true,
      },
    },
    { sub: 'aslK.ap.unarmored' },
    {
      table: {
        head: [[k('aslK.gunSize'), k('aslK.finalTk')]],
        rows: [
          ['IFE/MG-15mm', k('aslK.ap.vehicleLine')],
          ['ATR-28mm', '7'],
          ['37-57mm', '8'],
          ['65-84mm', '9'],
          ['85-95mm', '10'],
          ['100+mm', '11'],
        ],
        rowHead: true,
      },
    },
  ],
};

const apcrTable: AslCard = {
  title: 'aslK.apcr.title',
  ref: 'C7.32',
  wide: true,
  blocks: [
    { sub: 'aslK.armored' },
    {
      table: {
        head: [[k('aslK.basicTk'), k('aslK.gunSize')]],
        rows: APCR_BASIC.map(([tk, guns]) => [tk, guns]),
        rowHead: true,
      },
    },
    {
      bullets: [
        { lead: 'D', text: 'aslK.apcr.d' },
        { lead: '⁶', text: 'aslK.nat.russian' },
        { lead: '⁷', text: 'aslK.nat.us' },
        { lead: '⁹', text: 'aslK.apcr.underscore', ref: 'C2.21' },
      ],
    },
    { note: 'aslK.apcr.unarmored' },
    { sub: 'aslK.caseD' },
    {
      table: {
        head: [[k('aslK.modRange'), ...SPECIAL_RANGES]],
        rows: [
          ['APCR ≤ 57mm', ...SPECIAL_CASE_D.apcrLe57],
          ['APCR ≥ 75mm', ...SPECIAL_CASE_D.apcrGe75],
          ['APDS (D)', ...SPECIAL_CASE_D.apds],
        ],
        rowHead: true,
        crosshair: true,
      },
    },
  ],
};

const heatTable: AslCard = {
  title: 'aslK.heat.title',
  ref: 'C7.33',
  blocks: [
    { sub: 'aslK.armored' },
    {
      table: {
        head: [[k('aslK.basicTk'), k('aslK.gunSize')]],
        rows: HEAT_BASIC.map(([tk, guns]) => [tk, guns]),
        rowHead: true,
      },
    },
    { note: 'aslK.heat.dates' },
    {
      bullets: [
        { leadText: 'aslK.heat.unarmoredLead', text: 'aslK.heat.unarmored', ref: 'C7.331' },
        { lead: 'Case D', text: 'aslK.na', ref: 'C7.332' },
        { leadText: 'aslK.heat.pfRangeLead', text: 'aslK.heat.pfRange' },
      ],
    },
  ],
};

const heTable: AslCard = {
  title: 'aslK.he.title',
  ref: 'C7.34',
  wide: true,
  blocks: [
    { note: 'aslK.he.noMortars' },
    {
      table: {
        head: [[k('aslK.gunSize'), ...HE_COLUMNS, 'DC', 'FT', 'MOL', 'MOL-P']],
        rows: [
          [k('aslK.he.armored'), ...HE_ARMORED, DC_TK, `${FT_TK}²`, '6³', '6⁴'],
          [k('aslK.he.unarmored'), ...HE_UNARMORED, { k: 'aslK.he.vehicleIft', span: 3 }, '9'],
        ],
        rowHead: true,
        crosshair: true,
      },
    },
    {
      bullets: [
        { lead: 'FT, MOL, MOL-P', text: 'aslK.he.afNa' },
        { lead: 'Case D', text: 'aslK.he.caseD' },
        { lead: '¹', text: 'aslK.he.n1' },
        { lead: '²³⁴', text: 'aslK.he.n234' },
        { lead: '²', text: 'aslK.he.n2', ref: 'C7.344' },
        { lead: '³', text: 'aslK.he.n3', ref: 'C7.22' },
        { lead: '⁴', text: 'aslK.he.n4' },
      ],
    },
  ],
};

const modifiedTk: AslCard = {
  title: 'aslK.mod.title',
  ref: 'C7.2',
  blocks: [
    { sub: 'aslK.mod.sub' },
    {
      bullets: [
        { lead: 'A.', text: 'aslK.mod.a', ref: 'C7.21' },
        { lead: 'B.', text: 'aslK.mod.b', ref: 'C7.22' },
        { lead: 'C.', text: 'aslK.mod.c', ref: 'C7.23' },
        { lead: 'D.', text: 'aslK.mod.d', ref: 'C7.24' },
      ],
    },
  ],
};

const finalTk: AslCard = {
  title: 'aslK.final.title',
  ref: 'C7.11',
  blocks: [
    { sub: 'aslK.final.sub' },
    {
      table: {
        rows: [
          ['AF', '0*', '1', '2', '3', '4', '6', '8', '11', '14', '18', '26'],
          [k('aslK.final.aerial'), '0', '0', '1', '2', '3', '3', '4', '4', '', '', ''],
        ],
        rowHead: true,
        crosshair: true,
      },
    },
    { note: 'aslK.final.star' },
    { note: 'aslK.final.subtract' },
    { note: 'aslK.final.aerialNote' },
  ],
};

const targetFacing: AslCard = {
  title: 'aslK.facing.title',
  ref: 'D3.2',
  blocks: [
    { note: 'aslK.facing.lead' },
    {
      table: {
        head: [[k('aslK.facing.facing'), k('aslK.facing.colored')]],
        rows: [
          [k('aslK.facing.rear'), '1-2'],
          [k('aslK.facing.side'), '3-4'],
          [k('aslK.facing.front'), '5-6'],
        ],
        rowHead: true,
      },
    },
  ],
};

const indirectVsAfv: AslCard = {
  title: 'aslK.c155.title',
  ref: 'C1.55',
  blocks: [
    {
      drm: [
        { v: '−1', label: 'aslK.c155.af4' },
        { v: '−1', label: 'aslK.c155.ot' },
        { v: '+1', label: 'aslK.c155.af8' },
      ],
    },
  ],
};

const dud: AslCard = {
  title: 'aslK.dud.title',
  ref: 'C7.35',
  blocks: [
    { note: 'aslK.dud.text' },
    { sub: 'aslK.underbelly.title' },
    { bullets: [{ text: 'aslK.underbelly.text', ref: 'D4.3' }] },
  ],
};

const dcPlacement: AslCard = {
  title: 'aslK.dc.title',
  ref: 'C7.346',
  blocks: [
    {
      table: {
        head: [[k('aslK.dc.dr'), k('aslK.dc.result')]],
        rows: [
          ['≤ 5', k('aslK.dc.aerial')],
          ['6-8', k('aslK.dc.af')],
          ['9-11', k('aslK.dc.collateral')],
          ['≥ 12', k('aslK.dc.area')],
        ],
        rowHead: true,
      },
    },
    { note: 'aslK.dc.star' },
    { sub: 'aslK.dc.drm' },
    {
      drm: [
        { v: '+2', label: 'aslK.dc.moving' },
        { v: '+2', label: 'aslK.dc.thrown' },
        { v: '+1', label: 'aslK.dc.cx' },
        { v: '+1', label: 'aslK.dc.front' },
        { v: '+1', label: 'aslK.dc.ce' },
        { v: '+1', label: 'aslK.dc.afph' },
        { v: '−1', label: 'aslK.dc.rear' },
        { v: '−2', label: 'aslK.dc.immobile' },
        { v: '−2', label: 'aslK.dc.bypass' },
        { v: '−1/−2', label: 'aslK.dc.elevation', ref: 'C7.22' },
      ],
    },
  ],
};

const unarmoredDestruction: AslCard = {
  title: 'aslK.uvd.title',
  wide: true,
  blocks: [
    {
      table: {
        head: [
          [
            k('aslK.uvd.dr'),
            k('aslK.uvd.bomb'),
            { k: 'aslK.uvd.ft', red: true },
            { k: 'aslK.uvd.ap', red: true },
            k('aslK.uvd.at'),
            'CC',
          ],
        ],
        rows: [
          [k('aslK.uvd.half'), 'Burn', red('Burn'), red('Burn'), 'Burn', 'Burn'],
          [k('aslK.uvd.lt'), 'Elim', red('Burn'), red('Elim'), 'Burn', 'Elim'],
          [k('aslK.uvd.eq'), 'Im', red('Elim'), red('Im'), 'Burn', 'Im'],
        ],
        rowHead: true,
        crosshair: true,
      },
    },
    { note: 'aslK.uvd.compare' },
    { bullets: [{ lead: '¹', text: 'aslK.uvd.n1', ref: 'B28.52' }] },
  ],
};

const afvDestruction: AslCard = {
  title: 'aslK.afv.title',
  ref: 'C7.7',
  wide: true,
  blocks: [
    {
      table: {
        head: [
          [
            k('aslK.uvd.dr'),
            k('aslK.afv.bomb'),
            'DCᴰ',
            'FT/MOL',
            'MGᶠ',
            { k: 'aslK.afv.indirect', red: true },
            k('aslK.afv.ap'),
            k('aslK.afv.at'),
            'CC',
          ],
        ],
        rows: [
          [k('aslK.afv.half'), 'Burn', 'Burn', 'Burn', 'Burn', red('Burn'), 'Im', 'Burn', 'Burn'],
          [k('aslK.afv.lt'), 'Elim', 'Elim', 'Burn', 'Elim', red('Elim'), 'Im', 'Elim', 'Elim'],
          [
            k('aslK.afv.eq'),
            'Imᴴ/Shᵀ',
            'Imᴴ/Shᵀ',
            'Elimᴬ',
            'Stun',
            red('Imᴴ/Shᵀ'),
            'Im',
            'Elim',
            'Im',
          ],
          [k('aslK.afv.he'), 'Imᴴ/Shᵀ', 'Imᴴ/Shᵀ', 'NA', 'NA', red('Imᴴ/Shᵀ'), 'NA', 'NA', 'NA'],
          [k('aslK.afv.nonHe'), 'P. Sh', 'NA', 'NA', 'NA', red('NA'), 'NA', 'NA', 'NA'],
        ],
        rowHead: true,
        crosshair: true,
      },
    },
    { note: 'aslK.afv.compare' },
    {
      bullets: [
        { lead: 'A', text: 'aslK.afv.nA' },
        { lead: 'B', text: 'aslK.afv.nB' },
        { lead: 'C', text: 'aslK.afv.nC' },
        { lead: 'D', text: 'aslK.afv.nD', ref: 'C7.346' },
        { lead: 'E', text: 'aslK.afv.nE', ref: 'C1.55' },
        { lead: 'F', text: 'aslK.afv.nF' },
        { lead: 'G', text: 'aslK.afv.nG' },
        { lead: 'K', text: 'aslK.afv.nK' },
        { lead: '1KIA', text: 'aslK.afv.n1kia' },
        { lead: 'H / T', text: 'aslK.afv.nHT' },
      ],
    },
  ],
};

/* ---------- C1 Offboard Artillery ---------- */

/** The Offboard Artillery Firepower Chart: caliber, HE Concentration, Critical Hit, Harassing Fire, Barrage, NOBA LOF hexes. */
const OBA_FP: string[][] = [
  ['60mm+ [U.S.]', '8 [4]', '16', '2 [NA]', '6 [NA]', '—'],
  ['70mm+', '12', '24', '4', '8', '—'],
  ['80mm+', '16', '30', '4', '12', '—'],
  ['100mm+', '20', '36', '6', '16', '8'],
  ['120mm+', '24', '36(-1)', '8', '20', '12'],
  ['150mm+', '30', '36(-3)', '8', '24', '12'],
  ['200mm+', '36', '36(-4)', '12', '30', '16'],
  ['250mm+', '36(-1)', '36(-5)', 'NA', 'NA', '16'],
  ['300mm+', '36(-2)', '36(-6)', 'NA', 'NA', '16(-1)'],
  ['350mm+', '36(-3)', '36(-7)', 'NA', 'NA', '16(-1)'],
  ['400mm+', '36(-4)', '36(-8)', 'NA', 'NA', '16(-2)'],
];

const obaFirepower: AslCard = {
  title: 'aslK.obaFp.title',
  ref: 'C1',
  wide: true,
  blocks: [
    {
      table: {
        head: [
          [
            k('aslK.obaFp.caliber'),
            k('aslK.obaFp.conc'),
            k('aslK.obaFp.ch'),
            k('aslK.obaFp.harass'),
            k('aslK.obaFp.barrage'),
            k('aslK.obaFp.noba'),
          ],
        ],
        rows: OBA_FP,
        rowHead: true,
        crosshair: true,
      },
    },
    { note: 'aslK.obaFp.note' },
  ],
};

const radioContact: AslCard = {
  title: 'aslK.radio.title',
  ref: 'C1.2',
  blocks: [
    { note: 'aslK.radio.text' },
    { note: 'aslK.radio.offboard' },
    { note: 'aslK.radio.observer' },
    {
      drm: [
        { v: '−1', label: 'aslK.radio.maint' },
        { v: '−1', label: 'aslK.radio.mortar' },
        { v: '+1', label: 'aslK.radio.pto', ref: 'G.7' },
      ],
    },
  ],
};

const batteryAccess: AslCard = {
  title: 'aslK.access.title',
  ref: 'C1.21',
  blocks: [
    { note: 'aslK.access.draw' },
    { note: 'aslK.access.pile' },
    {
      bullets: [
        { lead: '1', text: 'aslK.access.preReg', ref: 'C1.73' },
        { lead: '1', text: 'aslK.access.plentiful', ref: 'C1.211' },
        { lead: '1', text: 'aslK.access.scarce', ref: 'C1.211' },
      ],
    },
    { note: 'aslK.access.f' },
  ],
};

const accuracy: AslCard = {
  title: 'aslK.acc.title',
  ref: 'C1.3',
  blocks: [
    { sub: 'aslK.acc.accurate' },
    {
      drm: [
        { v: '≤ 4', label: 'aslK.acc.preReg' },
        { v: '≤ 2', label: 'aslK.acc.gba' },
        { v: '1', label: 'aslK.acc.others' },
      ],
    },
    { sub: 'aslK.acc.drm' },
    {
      drm: [
        { v: '+1', label: 'aslK.acc.sr712' },
        { v: '+2', label: 'aslK.acc.sr1318' },
        { v: '+x', label: 'aslK.acc.hindrance', note: 'aslK.acc.hindranceExc' },
        { v: '−1', label: 'aslK.acc.shipboard' },
        { v: '+1', label: 'aslK.acc.surf' },
      ],
    },
    { note: 'aslK.acc.mandatory' },
  ],
};

const steps = (prefix: string, keys: AslText[]): AslBullet[] =>
  keys.map((text, i) => ({ lead: `${prefix}${i + 1}`, text }));

const contactAccess: AslCard = {
  title: 'aslK.ca.title',
  ref: 'C1.2',
  blocks: [
    {
      bullets: steps('', [
        'aslK.ca.s1',
        'aslK.ca.s2',
        'aslK.ca.s3',
        'aslK.ca.s4',
        'aslK.ca.s5',
        'aslK.ca.s6',
        'aslK.ca.s7',
      ]),
    },
  ],
};

const arPlacement: AslCard = {
  title: 'aslK.ar.title',
  ref: 'C1.3',
  blocks: [
    { note: 'aslK.ar.lead' },
    { bullets: steps('A', ['aslK.ar.s1', 'aslK.ar.s2', 'aslK.ar.s3', 'aslK.ar.s4', 'aslK.ar.s5']) },
  ],
};

const srCorrect: AslCard = {
  title: 'aslK.sr.title',
  ref: 'C1.34, C1.4',
  blocks: [
    { note: 'aslK.sr.lead' },
    {
      bullets: steps('B', [
        'aslK.sr.s1',
        'aslK.sr.s2',
        'aslK.sr.s3',
        'aslK.sr.s4',
        'aslK.sr.s5',
        'aslK.sr.s6',
        'aslK.sr.s7',
        'aslK.sr.s8',
        'aslK.sr.s9',
        'aslK.sr.s10',
        'aslK.sr.s11',
      ]),
    },
  ],
};

const ffe2: AslCard = {
  title: 'aslK.ffe2.title',
  ref: 'C1.4, C1.5',
  blocks: [
    { note: 'aslK.ffe2.lead' },
    {
      bullets: steps('', [
        'aslK.ffe2.s1',
        'aslK.ffe2.s2',
        'aslK.ffe2.s3',
        'aslK.ffe2.s4',
        'aslK.ffe2.s5',
        'aslK.ffe2.s6',
        'aslK.ffe2.s7',
        'aslK.ffe2.s8',
        'aslK.ffe2.s9',
      ]),
    },
  ],
};

const ffeC: AslCard = {
  title: 'aslK.ffec.title',
  ref: 'C1.33, C1.5',
  blocks: [
    { note: 'aslK.ffec.lead' },
    {
      bullets: steps('', [
        'aslK.ffec.s1',
        'aslK.ffec.s2',
        'aslK.ffec.s3',
        'aslK.ffec.s4',
        'aslK.ffec.s5',
        'aslK.ffec.s6',
      ]),
    },
  ],
};

const ir: AslCard = {
  title: 'aslK.ir.title',
  ref: 'E1.931',
  blocks: [
    { note: 'aslK.ir.lead' },
    { bullets: steps('', ['aslK.ir.s1', 'aslK.ir.s2']) },
    { note: 'aslK.ir.z' },
  ],
};

const rocket: AslCard = {
  title: 'aslK.rocket.title',
  ref: 'C1.9',
  blocks: [
    { note: 'aslK.rocket.lead' },
    {
      bullets: steps('', [
        'aslK.rocket.s1',
        'aslK.rocket.s2',
        'aslK.rocket.s3',
        'aslK.rocket.s4',
        'aslK.rocket.s5',
        'aslK.rocket.s6',
      ]),
    },
  ],
};

const obaNotes: AslCard = {
  title: 'aslK.obaNotes.title',
  ref: 'C1',
  blocks: [
    {
      bullets: [
        { lead: 'a', text: 'aslK.obaNotes.a' },
        { lead: 'b', text: 'aslK.obaNotes.b' },
        { lead: 'c', text: 'aslK.obaNotes.c' },
        { lead: 'd', text: 'aslK.obaNotes.d' },
        { lead: 'e', text: 'aslK.obaNotes.e' },
        { lead: 'f', text: 'aslK.obaNotes.f' },
        { lead: 'g', text: 'aslK.obaNotes.g' },
        { lead: 'h', text: 'aslK.obaNotes.h' },
        { lead: 'i', text: 'aslK.obaNotes.i' },
        { lead: 'r', text: 'aslK.obaNotes.r', ref: 'G14.66' },
      ],
    },
    { sub: 'aslK.obaNotes.colorTitle' },
    {
      bullets: [
        { leadText: 'aslK.obaNotes.kept', text: 'aslK.obaNotes.keptText' },
        { leadText: 'aslK.obaNotes.lost', text: 'aslK.obaNotes.lostText' },
        { leadText: 'aslK.obaNotes.expiredRph', text: 'aslK.obaNotes.expiredRphText' },
        { leadText: 'aslK.obaNotes.expiredNext', text: 'aslK.obaNotes.expiredNextText' },
      ],
    },
  ],
};

export const TO_KILL_CARDS: AslItem[] = [
  apTable,
  apcrTable,
  heTable,
  heatTable,
  modifiedTk,
  finalTk,
  targetFacing,
  indirectVsAfv,
  dud,
  dcPlacement,
  unarmoredDestruction,
  afvDestruction,
  obaFirepower,
  radioContact,
  batteryAccess,
  accuracy,
  contactAccess,
  arPlacement,
  srCorrect,
  ffe2,
  ffeC,
  ir,
  rocket,
  obaNotes,
];
