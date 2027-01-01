import type { AslItem } from './model';

/*
 * The Advanced Sequence of Play (ASOP, rev.), every phase and numbered Step, as the ASLRB prints it at the back of the
 * rulebook, after the Chapter A divider's A3 Sequence of Play summary. The letter after a Step number names who acts
 * (A ATTACKER, D DEFENDER, B both); each Step's rule numbers are listed beside it.
 */

export const SEQUENCE_CARDS: AslItem[] = [
  {
    title: 'aslS.intro.title',
    blocks: [
      {
        bullets: [
          { text: 'aslS.intro.parts' },
          { text: 'aslS.intro.order' },
          { text: 'aslS.intro.conflict' },
          { text: 'aslS.intro.exclusive' },
          {
            text: 'aslS.intro.sniper',
            lead: '†',
            ref: 'A14.1; A14.4; E1.72; E1.76; G12.603; G14.261; RB SSR CG8; ABtF SSR CG8; BRT SSR CG8; KGP SSR CG16; PB SSR CG13',
          },
        ],
      },
    ],
    ref: 'ASOP',
  },
  {
    title: 'aslS.a3.title',
    blocks: [
      {
        table: {
          head: [['', { k: 'aslS.a3.phase' }, 'SAN', { k: 'aslS.a3.dual' }]],
          rowHead: true,
          rows: [
            ['1', { k: 'aslS.a3.rph' }, '', '✓'],
            ['2', { k: 'aslS.a3.pfph' }, '*', ''],
            ['3', { k: 'aslS.a3.mph' }, '*', ''],
            ['', { k: 'aslS.a3.dff' }, '', ''],
            ['4', { k: 'aslS.a3.dfph' }, '*', ''],
            ['', { k: 'aslS.a3.dfinal' }, '', ''],
            ['5', { k: 'aslS.a3.afph' }, '*', ''],
            ['6', { k: 'aslS.a3.rtph' }, '', '✓'],
            ['7', { k: 'aslS.a3.aph' }, '', ''],
            ['8', { k: 'aslS.a3.ccph' }, '', '✓'],
          ],
        },
      },
      { note: 'aslS.a3.san' },
    ],
    ref: 'A3',
  },
  {
    title: 'aslS.pre.title',
    wide: true,
    blocks: [
      { note: 'aslS.pre.n' },
      {
        bullets: [
          {
            text: 'aslS.pre.g01',
            ref: 'A16; B10.211; C13.311; E1–E2; E4–E12; footnotes A18/C5/C9',
          },
          { text: 'aslS.pre.g02' },
          { text: 'aslS.pre.g03', ref: 'G13.91' },
          {
            text: 'aslS.pre.g04',
            lead: 'DYO',
            ref: 'E3; F11.2; G16.2; O11.618 (RB); P8.617; R9.62161',
          },
          { text: 'aslS.pre.g05', ref: 'B20.4/B21.122; B21.121; B16.6; G16.2' },
          { text: 'aslS.pre.g06', lead: 'DYO', ref: 'G2.1' },
          { text: 'aslS.pre.g07', lead: 'DYO', ref: 'G8.1' },
          { text: 'aslS.pre.g08', lead: 'DYO', ref: 'G13.91' },
          { text: 'aslS.pre.g09', lead: 'DYO', ref: 'G13.92' },
          { text: 'aslS.pre.g10', lead: 'DYO', ref: 'G13.93' },
          {
            text: 'aslS.pre.g11',
            lead: 'DYO',
            ref: 'G1.66–.664; G11.99; G12.9; G14.261–.262; G14.6; G14.69; G14.74; G15.3; G17.15–.152; G18.8–.831',
          },
          { text: 'aslS.pre.g12', lead: 'DYO', ref: 'H1' },
          { text: 'aslS.pre.g13', lead: 'DYO', ref: 'A16.1; G14.24' },
          { text: 'aslS.pre.g14', ref: 'A25.22; G18.31; O11.6206' },
          { text: 'aslS.pre.g15' },
          { text: 'aslS.pre.g16', ref: 'D3.41' },
          { text: 'aslS.pre.g17', lead: 'DYO', ref: 'G13.95' },
          { text: 'aslS.pre.g18' },
          { text: 'aslS.pre.g19', ref: 'C1.211; G14.63' },
          { text: 'aslS.pre.g20', ref: 'C1.73; E12.71; C1.63; E7.61; G14.68; E12.2; E12.71' },
          { text: 'aslS.pre.g21', ref: 'E9.12' },
          { text: 'aslS.pre.g22', lead: 'DYO', ref: 'F11.3' },
          {
            text: 'aslS.pre.g23',
            lead: 'DYO',
            ref: 'E1.11; see also E1.15/E3.5/E3.71; BRT SSR CG10; KGP SSR CG5; PB SSR CG4; R9.62162',
          },
          {
            text: 'aslS.pre.g24',
            lead: 'DYO',
            ref: 'B25.5; F11.4; G16.3; O11.618; see also E3.3; E3.4; E3.6; E3.713; E3.72; E3.73; E3.74; F11.6111; R9.62163',
          },
          { text: 'aslS.pre.g25', ref: 'G13.95' },
          {
            text: 'aslS.pre.g26',
            lead: '‡',
            ref: 'A2.9; A5.5; A25.2; A25.61; A25.7; G14.311; G17.11; G18.2',
          },
          {
            text: 'aslS.pre.g27',
            lead: '‡',
            ref: 'A2.9; A2.51; A9.8; A2.3; A5.1; G2.2; G3.1; A12.12; B20.91; D4.221; B23.93; B30.111; C2.7; A2.52; D2.4; G14.21; G14.23; P8.4; O11.6194b',
          },
          {
            text: 'aslS.pre.g28',
            lead: '‡',
            ref: 'A12.3; A5.5; A12.33; E1.16; G.2; A12.34; G3.4; B28.1; B28.531; G1.613; F.7–.7C; G14.501; C1.23; E1.2; E1.95; G1.631–.632; G1.422; G1.6121; G11.32–.321',
          },
          { text: 'aslS.pre.g29', ref: 'C6.41–.42; RB SSR CG5; KGP SSR CG12' },
          { text: 'aslS.pre.g30', lead: '‡', ref: 'D4.22–.221' },
          { text: 'aslS.pre.g31', lead: '‡', ref: 'B9.322' },
          { text: 'aslS.pre.g32', lead: '‡', ref: 'D16.8' },
          { text: 'aslS.pre.g33', ref: 'E1.21' },
          { text: 'aslS.pre.g34', lead: '‡', ref: 'E1.4–.411; O11.6194b' },
          { text: 'aslS.pre.g35', lead: '‡', ref: 'G18.6' },
          { text: 'aslS.pre.g36', ref: 'G13.95' },
          { text: 'aslS.pre.g37', ref: 'E1.23' },
          { text: 'aslS.pre.g38', lead: 'DYO', ref: 'G13.96; G14.561' },
          { text: 'aslS.pre.g39', lead: 'DYO', ref: 'G13.97' },
          { text: 'aslS.pre.g40', lead: 'DYO', ref: 'G13.98; see also G13.448' },
          { text: 'aslS.pre.g41' },
          { text: 'aslS.pre.g42' },
          { text: 'aslS.pre.g43', ref: 'G14.62' },
          { text: 'aslS.pre.g44', ref: 'G14.561' },
          {
            text: 'aslS.pre.g45',
            lead: 'DYO',
            ref: 'B25.63, F11.5, G16.4 (see also G13.448), O11.6241 or P9.62164; B25.64',
          },
          { text: 'aslS.pre.g46', lead: 'DYO', ref: 'E3.31; E3.311' },
          { text: 'aslS.pre.g47', ref: 'F11.701; F11.77' },
          { text: 'aslS.pre.g48', ref: 'A12.33; E1.16; G.2; A12.12' },
          {
            text: 'aslS.pre.g49',
            ref: 'A14.2; ABtF SSR CG8; BRT SSR CG8; KGP SSR CG16; PB SSR CG13; RB SSR CG8',
          },
          { text: 'aslS.pre.g50', ref: 'C1.8–.823; G14.7–.73' },
          { text: 'aslS.pre.g51', ref: 'E12.72; E12.72–.74' },
          { text: 'aslS.pre.g52' },
        ],
      },
    ],
    ref: 'ASOP',
  },
  {
    title: 'aslS.rph.title',
    blocks: [
      { bullets: [{ text: 'aslS.rph.one', ref: 'A9.72; A10.7; A4.44' }] },
      { sub: 'aslS.rph.s1' },
      {
        bullets: [
          {
            text: 'aslS.rph.s111',
            lead: '1.11A',
            ref: 'E7.2; A2.51–.52; D16.8; E1.41; E8.1; E9.1–.11; G1.664/G14.23',
          },
          {
            text: 'aslS.rph.s112',
            lead: '1.12A',
            ref: 'B25.65; B25.66; E1.12; E2.4; E3.312; E3.51/E3.71; F11.76–.77; G13.448; G16.2; B25.651; F11.74; G11.8',
          },
          { text: 'aslS.rph.s113', lead: '1.13B', ref: 'A1.32; G10.3; G10.11; G10.31' },
          { text: 'aslS.rph.s114', lead: '1.14B', ref: 'A4.44; D6.31; G.5; E4.21' },
        ],
      },
      { sub: 'aslS.rph.s2' },
      {
        bullets: [
          { text: 'aslS.rph.s121', lead: '1.21A', ref: 'A1.31; G17.11; D10.5' },
          {
            text: 'aslS.rph.s122',
            lead: '1.22B',
            ref: 'A9.72; D3.7; A4.431; A13.33; A20.5; E4.21',
          },
          {
            text: 'aslS.rph.s123',
            lead: '1.23B',
            ref: 'A10.6; A25.222; G1.41; ABtF SSR CG14; BRT SSR CG14; KGP SSR CG18; RB SSR CG17; A10.63; A18.11',
          },
          { text: 'aslS.rph.s124', lead: '1.24A', ref: 'E9.12' },
        ],
      },
      { sub: 'aslS.rph.s3' },
      {
        bullets: [
          { text: 'aslS.rph.s131', lead: '1.31B', ref: 'C7.42; A10.62' },
          { text: 'aslS.rph.s132', lead: '1.32B' },
        ],
      },
    ],
  },
  {
    title: 'aslS.pfph.title',
    blocks: [
      { sub: 'aslS.pfph.s1' },
      {
        bullets: [
          { text: 'aslS.pfph.s211', lead: '2.11A', ref: 'A24.4; G17.41; E1.91–.921; F11.74' },
          {
            text: 'aslS.pfph.s212',
            lead: '2.12A',
            ref: 'C8.5–.51; E1.91; E1.93–.932; C9.3; C13.51; A24.32; C13.57',
          },
          {
            text: 'aslS.radio',
            lead: '2.13A',
            ref: 'C1.2; G.7; C1.63; E12.77; C1.34; E7.61; C1.21; G14.63; C1.3; C1.3–.31; C1.731/E1.931; C1.9; C1.34–.343; G14.671',
          },
          {
            text: 'aslS.pfph.s214',
            lead: '2.14A',
            ref: 'C1.33–.337; C1.35–.4; E12.73–.74; E12.76; E12.771; C1.9',
          },
          {
            text: 'aslS.pfph.s215',
            lead: '2.15A',
            ref: 'C1.71; E12.51; E1.91; E1.93–.932; C3.76; G14.65; A24.32; C1.5; C1.52–.56; B2.1/B6.331/B25.13/B24.11/G13.7; B26.52/B29.5/B30.92/G14.56; B28.62/G9.72/G14.56; E1.952/F8.41; E11.533; G14.66–.661',
          },
        ],
      },
      { sub: 'aslS.pfph.s2' },
      {
        bullets: [
          {
            text: 'aslS.pfph.s221',
            lead: '2.21A',
            ref: 'A12.153; A12.154; A25.21; B27.11; F.1B; G3.5; G13.3; G13.82; B25.11',
          },
          { text: 'aslS.pfph.s222', lead: '2.22A', ref: 'C9.3; E7.52; A7.25; E1.921; A9.73; A9.8' },
          { text: 'aslS.limber', lead: '2.23A', ref: 'C10.21' },
        ],
      },
      { sub: 'aslS.pfph.s3' },
      { bullets: [{ text: 'aslS.ca', lead: '2.31A', ref: 'C3.22; E7.5' }] },
    ],
  },
  {
    title: 'aslS.mph.title',
    blocks: [
      { note: 'aslS.mph.n' },
      { sub: 'aslS.mph.s1' },
      {
        bullets: [
          { text: 'aslS.mph.s311', lead: '3.11A', ref: 'C9.3' },
          { text: 'aslS.mph.s312', lead: '3.12D', ref: 'E1.91–.921' },
          { text: 'aslS.mph.s313', lead: '3.13A', ref: 'E8.2' },
        ],
      },
      { sub: 'aslS.mph.s2' },
      {
        bullets: [
          { text: 'aslS.mph.s321', lead: '3.21A', ref: 'A15.43' },
          {
            text: 'aslS.mph.s322',
            lead: '3.22A',
            ref: 'A7.8; A4.1; D2.1; A4.43; E1.21; E1.53–.531; E1.53; G2.22; G3.21; G13.83; A4.5; A4.61; A4.63; B8.4; B11.4; A13.62/A25.23/G18.61; G1.5; E6; G18.6; A13.36; D12.4; E11.52; E11.2; D14.2; D14.23; B28.7; G13.442/G13.4423; D5.41–.42',
          },
          { text: 'aslS.mph.s323', lead: '3.23A' },
        ],
      },
      { sub: 'aslS.mph.s3' },
      {
        bullets: [
          { text: 'aslS.mph.s331', lead: '3.31A', ref: 'A15.43–.431; A15.45; G13.491' },
          {
            text: 'aslS.mph.s332',
            lead: '3.32A',
            ref: 'B8.41; D2.51; D8.3; G12.211–.212; E1.53–.531; G2.22; G3.21; G13.83; A4.15–.152; A4.5; C10.3; E5.2; A23.3; A23.7; G12.12; A13.31; D6.4–.5; D12.2; D15.41; G12.4–.45; G13.443; A4.44; E4.21; A4.43; A20.53; B24.71; B24.73; B24.74; B24.75; B24.76; G2.7; G9.71; O1.5; B24.72; C10.11; C10.12; A24.1; D13.35; D13; A24.31; A24.32; B9.322; G1.421; G1.424; A13.36; A13.6; D8.2–.23; D5.341; G14.232; G14.33; C5.3; C8.6; D3.3; D7.1; E7.51–.512; G12.5; D10.42; D2.5; D4.22; D5.33; D9.31; D12.4/D15.46; A12.14–.15; A12.2; A12.33; A12.41–.42; E11.531; B11.41; E6.1/E6.5; B11.43; G9.41; E4.2; F11.74–.741; D16.11; E5.23/G12.3; G12.21; G13.446; G13.4222; G13.44–.4423; G13.447',
          },
          { text: 'aslS.mph.s333', lead: '3.33A', ref: 'E8.211' },
          { text: 'aslS.mph.s334', lead: '3.34A', ref: 'E9.2' },
          {
            text: 'aslS.mph.s335',
            lead: '3.35D',
            ref: 'A8.22; A9.22; A24.31; C1.51–.53; C1.55–.56; C1.72; C1.9; G12.5; G14.65–.661; B28.41–.412; B28.42–.52; B28.531; G14.53; E1.921; E11.532; G.8',
          },
          {
            text: 'aslS.mph.s336',
            lead: '3.36D',
            ref: 'A8.1; A8.3; A8.31; A8.15; A9.22; A23.6; D7.2; E7.3–.4/G17.4–.42; A8.2; G11.82; C13.57–.58; G1.421; D2.401; D13.2; E7.51; E7.5; E11.532',
          },
          { text: 'aslS.mph.s337', lead: '3.37D', ref: 'E7.51–.512; E8.21–.211' },
          { text: 'aslS.mph.s338', lead: '3.38D', ref: 'E9.3–.33; E7.5–.512' },
        ],
      },
      { sub: 'aslS.mph.s4' },
      {
        bullets: [
          {
            text: 'aslS.mph.s341',
            lead: '3.41A',
            ref: 'A12.152; E1.95/1.953; G1.63; A12.154; A4.32; B8.42; A20.552; G17.14; D2.4',
          },
          { text: 'aslS.mph.s342', lead: '3.42A', ref: 'E8.211; E8.22; E8.23' },
          { text: 'aslS.mph.s343', lead: '3.43A', ref: 'E9.4; E9.42' },
        ],
      },
      { sub: 'aslS.mph.s5' },
      {
        bullets: [
          { text: 'aslS.mph.s351', lead: '3.51A', ref: 'B25.4; E8.232; E9.42; D10.42; E9.7' },
          { text: 'aslS.mph.s352', lead: '3.52A', ref: 'A15.46' },
          { text: 'aslS.mph.s353', lead: '3.53B', ref: 'A8.2; A9.223; A24.11; G11.85' },
        ],
      },
    ],
  },
  {
    title: 'aslS.dfph.title',
    blocks: [
      { sub: 'aslS.dfph.s1' },
      {
        bullets: [
          {
            text: 'aslS.dfph.s411',
            lead: '4.11D',
            ref: 'C8.5; E1.91; E1.93–.932; A24.31; C13.51; A24.32; C13.57',
          },
          {
            text: 'aslS.radio',
            lead: '4.12D',
            ref: 'C1.2; G.7; C1.63; E12.77; C1.34; E7.61; C1.21; G14.63; C1.3; C1.3–.31; C1.731/E1.931; C1.9; C1.34–.343; G14.671',
          },
          {
            text: 'aslS.dfph.s413',
            lead: '4.13D',
            ref: 'E12.731; C1.33–.337; C1.35–.4; E12.74; E12.771; C1.9',
          },
          {
            text: 'aslS.dfph.s414',
            lead: '4.14D',
            ref: 'C1.71; E12.51; E1.91; E1.93–.932; C3.76; G14.65; A24.32; C1.5; C1.52–.56; B2.1/B6.33/B25.13/B24.11/G13.7; B26.52/B29.5/B30.92/G14.56; B28.62/G9.72/G14.56; E1.952/F8.41; E11.533; G14.66–.661',
          },
        ],
      },
      { sub: 'aslS.dfph.s2' },
      {
        bullets: [
          {
            text: 'aslS.dfph.s421',
            lead: '4.21D',
            ref: 'C9.3; E7.52; A8.4; E1.921; E7.3; E7.4; G17.4–.42; E7.51–.512; E7.5; B24.73; B24.75; B24.76; G2.7; G9.71; B24.72–.721; E11.533; A9.73; A9.8',
          },
          { text: 'aslS.limber', lead: '4.22D', ref: 'C10.21' },
        ],
      },
      { sub: 'aslS.dfph.s3' },
      {
        bullets: [
          { text: 'aslS.ca', lead: '4.31D', ref: 'C3.22; E7.5' },
          { text: 'aslS.dfph.s432', lead: '4.32D', ref: 'A3.4; E1.8' },
        ],
      },
    ],
  },
  {
    title: 'aslS.afph.title',
    blocks: [
      { sub: 'aslS.afph.s1' },
      {
        bullets: [
          { text: 'aslS.afph.s511', lead: '5.11B', ref: 'A24.61; G11.851' },
          { text: 'aslS.afph.s512', lead: '5.12A', ref: 'C8.6; A24.31; A24.32' },
          { text: 'aslS.afph.s513', lead: '5.13A', ref: 'B25.651; G11.8' },
        ],
      },
      { sub: 'aslS.afph.s2' },
      {
        bullets: [
          { text: 'aslS.afph.s521', lead: '5.21A', ref: 'E8.4' },
          {
            text: 'aslS.afph.s522',
            lead: '5.22A',
            ref: 'B8.43; A7.25; A7.36; C5.2; C10.21; A23.4; C7.346',
          },
          { text: 'aslS.afph.s523', lead: '5.23A', ref: 'A15.46' },
        ],
      },
      { sub: 'aslS.afph.s3' },
      {
        bullets: [
          { text: 'aslS.afph.s531', lead: '5.31B', ref: 'B25.6; B25.651' },
          { text: 'aslS.afph.s532', lead: '5.32B', ref: 'B25.15–.151' },
          { text: 'aslS.afph.s533', lead: '5.33B', ref: 'E1.8' },
        ],
      },
    ],
  },
  {
    title: 'aslS.rtph.title',
    blocks: [
      { bullets: [{ text: 'aslS.rtph.order', ref: 'A3.6' }] },
      { sub: 'aslS.rtph.s1' },
      {
        bullets: [
          { text: 'aslS.rtph.s611', lead: '6.11B', ref: 'A10.41; A10.62' },
          { text: 'aslS.rtph.s612', lead: '6.12B', ref: 'A19.12; E2.1' },
        ],
      },
      { sub: 'aslS.rtph.s2' },
      {
        bullets: [
          {
            text: 'aslS.rtph.s621',
            lead: '6.21B',
            ref: 'A10.5–.52; A19.12; E1.54; G14.41; A10.711; E4.2; A20.21/A20.3; E2.1; A10.5; A20.21; A10.53; G9.41; E1.95; C1.51–.53; C1.71–.72; C1.9; E12.5; G14.65–.661; B28.41–.413; E11.532',
          },
        ],
      },
      { sub: 'aslS.rtph.s3' },
      { bullets: [{ text: 'aslS.rtph.s631', lead: '6.31B', ref: 'B25.4' }] },
    ],
  },
  {
    title: 'aslS.aph.title',
    blocks: [
      { sub: 'aslS.aph.s1' },
      {
        bullets: [
          { text: 'aslS.aph.s711', lead: '7.11A', ref: 'A4.431; A20.5; E4.21' },
          { text: 'aslS.aph.s712', lead: '7.12A', ref: 'G1.421' },
          { text: 'aslS.surf', lead: '7.13A', ref: 'G13.442/G13.4423' },
        ],
      },
      { sub: 'aslS.aph.s2' },
      {
        bullets: [
          {
            text: 'aslS.aph.s721',
            lead: '7.21A',
            ref: 'A4.7; A11.6; A4.72/G9.41; B11.432; E4.2; D5.33; B9.322; B8.42; B8.44; E1.95',
          },
          { text: 'aslS.aph.s722', lead: '7.22A', ref: 'B21.121/E5.23/E6.2; G13.444; G13.734' },
          { text: 'aslS.aph.s723', lead: '7.23D', ref: 'B21.121/E5.23/E6.2; G13.734' },
          { text: 'aslS.aph.s724', lead: '7.24A', ref: 'E5.23; G13.442/G13.4423' },
          {
            text: 'aslS.aph.s725',
            lead: '7.25B',
            ref: 'C1.51–.53; C1.71–.72; C1.9; E12.5; G14.65–.661; B28.41–.412; G14.53; E6.21; E11.532',
          },
          { text: 'aslS.aph.s726', lead: '7.26A', ref: 'E9.6' },
        ],
      },
    ],
  },
  {
    title: 'aslS.ccph.title',
    blocks: [
      { note: 'aslS.ccph.n' },
      { sub: 'aslS.ccph.s1' },
      {
        bullets: [
          { text: 'aslS.ccph.s811', lead: '8.11B', ref: 'A11.19' },
          { text: 'aslS.ccph.s812', lead: '8.12B', ref: 'A11.4; G.6; A11.8; E1.77' },
          { text: 'aslS.ccph.s813', lead: '8.13D', ref: 'G1.421' },
          { text: 'aslS.ccph.s814', lead: '8.14B', ref: 'A11.3; A20.55; A21.2' },
          { text: 'aslS.ccph.s815', lead: '8.15B', ref: 'A11.16; A11.2; A4.43' },
          { text: 'aslS.ccph.s816', lead: '8.16B', ref: 'A11.14; A11.12' },
        ],
      },
      { sub: 'aslS.ccph.s2' },
      {
        bullets: [
          {
            text: 'aslS.ccph.s821',
            lead: '8.21B',
            ref: 'A11.3–.34; A11.12; G13.495; A25.43; G1.64; G18.62; J2.31; SSR RB11; A11.52; A20.22; A12.31; A11.19',
          },
          { text: 'aslS.ccph.s822', lead: '8.22B', ref: 'C13.7; G1.4231' },
          { text: 'aslS.ccph.s823', lead: '8.23B', ref: 'G1.641' },
          {
            text: 'aslS.ccph.s824',
            lead: '8.24B',
            ref: 'A11.21–.22; C1.51–.53; C1.71–.72; C1.9; E12.5; G14.65–.661; B28.41–.412; E11.533; E1.95; G9.41; A15.46',
          },
          { text: 'aslS.ccph.s825', lead: '8.25B', ref: 'E2.1; G1.621; G18.71' },
        ],
      },
      { sub: 'aslS.ccph.s3' },
      { bullets: [{ text: 'aslS.ccph.s831', lead: '8.31B', ref: 'A21.2; G18.6' }] },
      { sub: 'aslS.ccph.s4' },
      {
        bullets: [
          { text: 'aslS.ccph.s841', lead: '8.41B', ref: 'E7.22–.226' },
          {
            text: 'aslS.ccph.s842',
            lead: '8.42B',
            ref: 'B24.7; B28.7; G2.7; G9.71; O1.5; B24.8; B8.63',
          },
          { text: 'aslS.ccph.s843', lead: '8.43B', ref: 'E10.3; G10.11; D5.34; G12.111; G14.33' },
          {
            text: 'aslS.ccph.s844',
            lead: '8.44A',
            ref: 'A12.12–.122; E1.32; E3.712; F11.601; G1.63; ABtF SSR CG12; BRT SSR CG11; KGP SSR CG11; PB SSR CG10; RB SSR CG15',
          },
          { text: 'aslS.ccph.s845', lead: '8.45B', ref: 'E1.923; E1.933; E1.74' },
        ],
      },
    ],
  },
];
