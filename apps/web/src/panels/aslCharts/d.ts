import type { AslCell, AslItem, AslText } from './model';

/*
 * Chapter D divider: the vehicle tables (ASLRB D.1-D.8, D1.8, D2, D2.5, D3, D4.22, D5.34-.43 with C7.4 printed in the
 * same box, D7 Overrun Flowchart, D8.21, D8.3). D3.2 Target Facing is printed with the To Kill tables (k.ts).
 */

const k = (key: AslText): AslCell => ({ k: key });
const h = (key: AslText): AslCell => ({ k: key, head: true });
const OK = '✔';

/** An Overrun Flowchart Defensive Fire Options table: CC RF, IFT, LATW, Gun columns, four status rows. */
const dfTable = (
  head: AslText[],
  rows: [AslText, AslCell, AslCell, AslCell, AslCell][],
  group?: AslCell[],
) => ({
  table: {
    head: [...(group ? [group] : []), ['', ...head.map(h)]],
    rows: rows.map(([label, ...cells]) => [k(label), ...cells]),
    rowHead: true,
  },
});

export const VEHICLE_CARDS: AslItem[] = [
  {
    title: 'aslD.basics.title',
    ref: 'D.1–D.8',
    blocks: [
      {
        bullets: [
          { lead: 'D.1', text: 'aslD.basics.listings' },
          { lead: 'D.2', text: 'aslD.basics.animal' },
          { lead: 'D.3', text: 'aslD.basics.prep' },
          { lead: 'D.4', text: 'aslD.basics.ca' },
          { lead: 'D.5', text: 'aslD.basics.secret' },
          { lead: 'D.5A', text: 'aslD.basics.cup' },
          { lead: 'D.5B', text: 'aslD.basics.cards' },
          { lead: 'D.6', text: 'aslD.basics.prc' },
          { lead: 'D.7', text: 'aslD.basics.mobile' },
          { lead: 'D.8', text: 'aslD.basics.collateral' },
          { lead: 'D.8A', text: 'aslD.basics.specific' },
          { lead: 'D.8B', text: 'aslD.basics.general' },
        ],
      },
    ],
  },
  {
    title: 'aslD.coll.title',
    ref: 'D.8',
    blocks: [
      {
        table: {
          head: [[h('aslD.coll.weapon'), h('aslD.coll.afv'), h('aslD.coll.unarmored')]],
          rows: [
            [k('aslD.coll.mg'), 'G³', 'G'],
            [k('aslD.coll.ft'), 'S', 'G'],
            [k('aslD.coll.dc'), 'S⁷', 'G'],
            [k('aslD.coll.mol'), 'S/G', 'G'],
            [k('aslD.coll.mines'), 'S', 'S'],
            [k('aslD.coll.area'), 'G', 'G'],
            [k('aslD.coll.vehicle'), 'S', 'S⁵'],
          ],
          rowHead: true,
        },
      },
      { note: 'aslD.coll.key' },
      { note: 'aslD.coll.n1' },
      { note: 'aslD.coll.n2' },
      { note: 'aslD.coll.n3' },
      { note: 'aslD.coll.n4' },
      { note: 'aslD.coll.n5' },
      { note: 'aslD.coll.n6' },
      { note: 'aslD.coll.n7' },
      { note: 'aslD.coll.n8' },
      { note: 'aslD.coll.n9' },
      { note: 'aslD.coll.n10' },
    ],
  },
  {
    title: 'aslD.mp.title',
    ref: 'D2',
    wide: true,
    blocks: [
      {
        drm: [
          { v: '1 MP', label: 'aslD.mp.vca', ref: 'D2.11' },
          { v: '2 MP', label: 'aslD.mp.vcaRough', ref: 'D2.11' },
          { v: '1 MP', label: 'aslD.mp.start', note: 'aslD.mp.startNote', ref: 'D2.12' },
          { v: '1 MP', label: 'aslD.mp.stop', ref: 'D2.13' },
          { v: '1 MP', label: 'aslD.mp.wreck', note: 'aslD.mp.excMoto', ref: 'D2.14' },
          { v: '2 MP', label: 'aslD.mp.wreckRoad', note: 'aslD.mp.excMoto', ref: 'D2.14' },
          { v: '1 MP', label: 'aslD.mp.road', ref: 'D2.16, C10.1' },
        ],
      },
      {
        bullets: [
          { leadText: 'aslD.mp.minMove', text: 'aslD.mp.minMoveText', ref: 'D2.15' },
          { leadText: 'aslD.mp.reverse', text: 'aslD.mp.reverseText', ref: 'D2.21' },
          { leadText: 'aslD.mp.bypass', text: 'aslD.mp.bypassText', ref: 'D2.3' },
          { leadText: 'aslD.mp.bypassVca', text: 'aslD.mp.bypassVcaText', ref: 'D2.33' },
          { leadText: 'aslD.mp.hd', text: 'aslD.mp.hdText', ref: 'D4.22' },
          { leadText: 'aslD.mp.load', text: 'aslD.mp.loadText', ref: 'D6.4-.5' },
          { leadText: 'aslD.mp.ovr', text: 'aslD.mp.ovrText', ref: 'D7.1' },
          { leadText: 'aslD.mp.bog', text: 'aslD.mp.bogText', ref: 'D8.3' },
          { leadText: 'aslD.mp.smoke', text: 'aslD.mp.smokeText', ref: 'D13.2' },
          { leadText: 'aslD.mp.hook', text: 'aslD.mp.hookText', ref: 'C10.11' },
          { leadText: 'aslD.mp.abrupt', text: 'aslD.mp.abruptText', ref: 'B10.51' },
          { leadText: 'aslD.mp.factory', text: 'aslD.mp.factoryText', ref: 'B23.742' },
          { leadText: 'aslD.mp.enemyAfv', text: 'aslD.mp.enemyAfvText', ref: 'D2.6' },
        ],
      },
    ],
  },
  {
    title: 'aslD.bog.title',
    ref: 'D8.21 Δ',
    blocks: [
      { note: 'aslD.bog.rule' },
      {
        drm: [
          { v: '+1', label: 'aslD.bog.normalGp' },
          { v: '+2', label: 'aslD.bog.highGp' },
          { v: '+1', label: 'aslD.bog.towing', note: 'aslD.bog.towingNote' },
          { v: '+1', label: 'aslD.bog.ground', note: 'aslD.bog.groundNote' },
          { v: '+1', label: 'aslD.bog.deepSnow', note: 'aslD.bog.deepSnowNote', ref: 'E3.752' },
          { v: '+1', label: 'aslD.bog.notTracked' },
          { v: '+1', label: 'aslD.bog.truck' },
          { v: '+1', label: 'aslD.bog.abrupt' },
          { v: '+1', label: 'aslD.bog.stream' },
          { v: '+1', label: 'aslD.bog.woodsUp' },
          { v: '+1', label: 'aslD.bog.lightWoods' },
          { v: '+2', label: 'aslD.bog.wire' },
          { v: '+3', label: 'aslD.bog.halfMp', note: 'aslD.bog.factoryNote' },
          { v: '+4', label: 'aslD.bog.stone', note: 'aslD.bog.factoryNote' },
        ],
      },
    ],
  },
  {
    title: 'aslD.bogOff.title',
    ref: 'D8.3',
    blocks: [
      { note: 'aslD.bogOff.freed' },
      {
        table: {
          head: [[h('aslD.bogOff.dr'), h('aslD.bogOff.result')]],
          rows: [
            ['1-4', k('aslD.bogOff.ok')],
            ['5', k('aslD.bogOff.mired')],
            ['6-7', k('aslD.bogOff.immob')],
          ],
          rowHead: true,
        },
      },
      {
        drm: [
          { v: '+1', label: 'aslD.bogOff.miredDrm' },
          { v: '−1', label: 'aslD.bogOff.assist' },
        ],
      },
    ],
  },
  {
    title: 'aslD.esb.title',
    ref: 'D2.5 Δ',
    blocks: [
      { note: 'aslD.esb.gain' },
      { note: 'aslD.esb.breakdown' },
      { sub: 'aslD.esb.nat' },
      {
        drm: [
          { v: '0', label: 'aslD.esb.us' },
          { v: '+1', label: 'aslD.esb.ru' },
          { v: '+2', label: 'aslD.esb.br' },
          { v: '+3', label: 'aslD.esb.fr' },
        ],
      },
    ],
  },
  {
    title: 'aslD.hd.title',
    ref: 'D4.22',
    blocks: [
      { note: 'aslD.hd.cost' },
      {
        table: {
          head: [[h('aslD.hd.dr'), h('aslD.hd.result')]],
          rows: [
            ['1', k('aslD.hd.r1')],
            ['2', k('aslD.hd.r2')],
            ['3', k('aslD.hd.r3')],
          ],
          rowHead: true,
        },
      },
      { sub: 'aslD.hd.drm' },
      {
        drm: [
          { v: '+1', label: 'aslD.hd.bu' },
          { v: '+2', label: 'aslD.hd.ruCt' },
          { v: '', label: 'aslD.hd.leader' },
          { v: '−1', label: 'aslD.hd.setup' },
        ],
      },
    ],
  },
  {
    title: 'aslD.phase.title',
    ref: 'D3',
    blocks: [
      {
        table: {
          head: [
            [
              '',
              h('aslD.phase.mg'),
              h('aslD.phase.ft'),
              h('aslD.phase.ord'),
              h('aslD.phase.notes'),
            ],
          ],
          rows: [
            [
              k('aslD.phase.pfphStop'),
              k('aslD.phase.full'),
              k('aslD.phase.full'),
              k('aslD.phase.noDrm'),
              '—',
            ],
            [k('aslD.phase.pfphMotion'), { k: 'aslD.phase.noFire', span: 3 }, ''],
            [k('aslD.phase.mphStop'), '½ FP', k('aslD.phase.full'), 'C, C¹, C²', '1, 2'],
            [k('aslD.phase.mphMove'), '¼ FP', '½ FP', 'C⁴', '1, 2, 3'],
            [
              k('aslD.phase.dfphStop'),
              k('aslD.phase.full'),
              k('aslD.phase.full'),
              k('aslD.phase.noDrm'),
              '4',
            ],
            [k('aslD.phase.dfphMotion'), '½ FP', '½ FP', 'C⁴', '1, 3, 4'],
            [k('aslD.phase.afphStop'), '½ FP', k('aslD.phase.full'), k('aslD.phase.bOrC'), '5, 6'],
            [k('aslD.phase.afphMotion'), '¼ FP', '½ FP', 'C⁴', '1, 3, 6'],
            [k('aslD.phase.ccphStop'), k('aslD.phase.full'), 'NA', 'NA', '—'],
            [k('aslD.phase.ccphMotion'), '½ FP', 'NA', 'NA', '7, 8'],
          ],
          rowHead: true,
        },
      },
      {
        bullets: [
          { lead: '1', text: 'aslD.phase.n1' },
          { lead: '2', text: 'aslD.phase.n2' },
          { lead: '3', text: 'aslD.phase.n3' },
          { lead: '4', text: 'aslD.phase.n4' },
          { lead: '5', text: 'aslD.phase.n5' },
          { lead: '6', text: 'aslD.phase.n6' },
          { lead: '7', text: 'aslD.phase.n7' },
          { lead: '8', text: 'aslD.phase.n8' },
          { lead: '9', text: 'aslD.phase.n9' },
        ],
      },
    ],
  },
  {
    title: 'aslD.mg.title',
    ref: 'D1.8',
    blocks: [
      { note: 'aslD.mg.intro' },
      {
        table: {
          head: [
            ['', { v: 'BMG¹', head: true }, { v: 'CMG²', head: true }, { v: 'AAMG³', head: true }],
          ],
          rows: [
            [k('aslD.mg.range'), k('aslD.mg.r8'), k('aslD.mg.r12'), k('aslD.mg.r8')],
            [k('aslD.mg.ca'), k('aslD.mg.vca'), k('aslD.mg.tca'), k('aslD.mg.any')],
          ],
          rowHead: true,
        },
      },
      { note: 'aslD.mg.n1' },
      { note: 'aslD.mg.n2' },
      { note: 'aslD.mg.n3' },
      { note: 'aslD.mg.n4' },
      { note: 'aslD.mg.see' },
    ],
  },
  {
    title: 'aslD.stun.title',
    ref: 'D5.34–.43',
    blocks: [
      { sub: 'aslD.stun.when' },
      {
        bullets: [
          { text: 'aslD.stun.w1' },
          { text: 'aslD.stun.w2' },
          { text: 'aslD.stun.w3' },
          { text: 'aslD.stun.w4' },
        ],
      },
      { sub: 'aslD.stun.results' },
      { bullets: [{ text: 'aslD.stun.r1' }, { text: 'aslD.stun.r2' }, { text: 'aslD.stun.r3' }] },
      { sub: 'aslD.stun.rWhen' },
      {
        bullets: [
          { text: 'aslD.stun.rw1' },
          { text: 'aslD.stun.rw2' },
          { text: 'aslD.stun.rw3' },
          { text: 'aslD.stun.rw4' },
        ],
      },
      { sub: 'aslD.stun.rResults' },
      {
        bullets: [
          { text: 'aslD.stun.r1' },
          { text: 'aslD.stun.r2' },
          { text: 'aslD.stun.rr3' },
          { text: 'aslD.stun.rr4', ref: 'D3.45' },
        ],
      },
      { note: 'aslD.stun.smc' },
      { sub: 'aslD.stun.next' },
      { bullets: [{ text: 'aslD.stun.n1' }, { text: 'aslD.stun.n2' }, { text: 'aslD.stun.n3' }] },
      { note: 'aslD.stun.n4' },
    ],
  },
  {
    title: 'aslD.shock.title',
    ref: 'C7.4',
    blocks: [
      { sub: 'aslD.shock.when' },
      {
        bullets: [{ text: 'aslD.shock.w1' }, { text: 'aslD.shock.w2' }, { text: 'aslD.shock.w3' }],
      },
      { sub: 'aslD.shock.results' },
      {
        bullets: [
          { text: 'aslD.shock.r1', ref: 'D.8' },
          { text: 'aslD.shock.r2' },
          { text: 'aslD.shock.r3' },
          { text: 'aslD.shock.r4' },
          { text: 'aslD.shock.r5' },
        ],
      },
    ],
  },
  {
    title: 'aslD.ovr.title',
    ref: 'D7',
    wide: true,
    blocks: [
      { sub: 'aslD.ovr.prepare' },
      {
        bullets: [
          { lead: '1.', text: 'aslD.ovr.prep1' },
          { lead: '1.', text: 'aslD.ovr.prep2' },
        ],
      },
      { sub: 'aslD.ovr.enter' },
      {
        bullets: [
          { lead: '2.', text: 'aslD.ovr.enter1', ref: 'B23.41' },
          { lead: '2.', text: 'aslD.ovr.enter2', ref: 'G5.4' },
          { lead: '2.', text: 'aslD.ovr.enter3', ref: 'A12.42, D7.13, B23.211' },
        ],
      },
      { sub: 'aslD.ovr.mp' },
      {
        drm: [
          { vText: 'aslD.ovr.mpOvr', label: 'aslD.ovr.mpOvrCost', ref: 'D7.1' },
          { vText: 'aslD.ovr.mpNon', label: 'aslD.ovr.mpNonCost' },
        ],
      },
      { sub: 'aslD.ovr.conceal' },
      {
        bullets: [
          { lead: '3.', text: 'aslD.ovr.c1' },
          { lead: '3.', text: 'aslD.ovr.c2', ref: 'A12.41' },
          { lead: '–', text: 'aslD.ovr.c3' },
          { lead: '–', text: 'aslD.ovr.c4' },
          { lead: '–', text: 'aslD.ovr.c5', ref: 'A11.6' },
        ],
      },
      { note: 'aslD.ovr.cNote' },
      { sub: 'aslD.ovr.terrain' },
      {
        bullets: [
          { lead: '4.', text: 'aslD.ovr.t1', ref: 'D8.2' },
          { lead: '4.', text: 'aslD.ovr.t2', ref: 'B23.41' },
          { lead: '4.', text: 'aslD.ovr.t3' },
          { lead: '4.', text: 'aslD.ovr.t4', ref: 'G5.4, G5.5' },
          { lead: '4.', text: 'aslD.ovr.t5', ref: 'B13.421' },
        ],
      },
      { sub: 'aslD.ovr.dff' },
      { bullets: [{ lead: '5.', text: 'aslD.ovr.dffText' }] },
      { sub: 'aslD.ovr.yes' },
      {
        bullets: [
          { lead: '6a.', text: 'aslD.ovr.y1' },
          { lead: '6a.', text: 'aslD.ovr.y2' },
          { lead: '6a.', text: 'aslD.ovr.y3' },
          { lead: '6a.', text: 'aslD.ovr.y4' },
        ],
      },
      { sub: 'aslD.ovr.no' },
      {
        bullets: [
          { lead: '6b.', text: 'aslD.ovr.n1' },
          { lead: '6b.', text: 'aslD.ovr.n2' },
          { lead: '6b.', text: 'aslD.ovr.n3' },
        ],
      },
      { sub: 'aslD.ovr.exit' },
      {
        bullets: [
          { lead: '7.', text: 'aslD.ovr.e1', ref: 'B13.421' },
          { lead: '7.', text: 'aslD.ovr.e2' },
        ],
      },
      { sub: 'aslD.ovr.stay' },
      {
        bullets: [
          { lead: '7.', text: 'aslD.ovr.s1', ref: 'D2.6' },
          { lead: '7.', text: 'aslD.ovr.s2', ref: 'A9.74' },
          { lead: '7.', text: 'aslD.ovr.s3', ref: 'A12.42' },
          { lead: '7.', text: 'aslD.ovr.s4', ref: 'A7.212' },
          { lead: '7.', text: 'aslD.ovr.s5' },
        ],
      },
    ],
  },
  {
    title: 'aslD.ovrFp.title',
    ref: 'D7',
    blocks: [
      { note: 'aslD.ovrFp.formula' },
      {
        drm: [
          { group: 'aslD.ovrFp.base' },
          { v: '4', label: 'aslD.ovrFp.b4' },
          { v: '2', label: 'aslD.ovrFp.b2' },
          { v: '1', label: 'aslD.ovrFp.b1' },
          { group: 'aslD.ovrFp.add' },
          { v: '+', label: 'aslD.ovrFp.ft' },
          { v: '+3/2 ×', label: 'aslD.ovrFp.mg' },
          { v: '+3/2 × ½ ×', label: 'aslD.ovrFp.riders' },
        ],
      },
      {
        bullets: [
          { text: 'aslD.ovrFp.f1' },
          { text: 'aslD.ovrFp.f2' },
          { text: 'aslD.ovrFp.f3', ref: 'A9.74' },
          { text: 'aslD.ovrFp.f4', ref: 'A9.74' },
          { text: 'aslD.ovrFp.f5', ref: 'F8.41' },
        ],
      },
      { sub: 'aslD.ovrFp.drm' },
      {
        drm: [
          { v: '', label: 'aslD.ovrFp.leader' },
          { v: '', label: 'aslD.ovrFp.tem' },
          { v: '', label: 'aslD.ovrFp.smoke' },
          { v: '−1', label: 'aslD.ovrFp.open' },
          { v: '+2', label: 'aslD.ovrFp.motion' },
        ],
      },
    ],
  },
  {
    title: 'aslD.ovrDf.title',
    ref: 'D7.2',
    wide: true,
    blocks: [
      { sub: 'aslD.ovrDf.before' },
      dfTable(
        ['aslD.ovrDf.ccrf', 'aslD.ovrDf.iftA', 'aslD.ovrDf.latwCd', 'aslD.ovrDf.gunDio'],
        [
          ['aslD.ovrDf.unmarked', k('aslD.ovrDf.no'), OK, OK, OK],
          ['aslD.ovrDf.first', k('aslD.ovrDf.no'), OK, `${OK} [k]`, `${OK} [j]`],
          ['aslD.ovrDf.finalL', k('aslD.ovrDf.no'), OK, k('aslD.ovrDf.no'), `${OK} [j]`],
          ['aslD.ovrDf.pinned', k('aslD.ovrDf.no'), OK, `${OK} [f]`, `${OK} [f]`],
        ],
      ),
      { sub: 'aslD.ovrDf.none' },
      dfTable(
        ['aslD.ovrDf.ccrfB', 'aslD.ovrDf.iftAq', 'aslD.ovrDf.latwCdq', 'aslD.ovrDf.gunDiq'],
        [
          ['aslD.ovrDf.unmarked', `${OK} [h]`, OK, OK, OK],
          ['aslD.ovrDf.first', `${OK} [g]`, OK, `${OK} [k]`, OK],
          ['aslD.ovrDf.finalL', `${OK} [g]`, OK, k('aslD.ovrDf.no'), k('aslD.ovrDf.no')],
          ['aslD.ovrDf.pinned', k('aslD.ovrDf.no'), OK, `${OK} [f]`, `${OK} [f]`],
        ],
      ),
      { sub: 'aslD.ovrDf.after' },
      dfTable(
        ['aslD.ovrDf.ccrfB', 'aslD.ovrDf.iftAe', 'aslD.ovrDf.latwCe', 'aslD.ovrDf.gunEn'],
        [
          ['aslD.ovrDf.unmarked', OK, OK, OK, OK],
          ['aslD.ovrDf.first', `${OK} [g]`, OK, `${OK} [k]`, `${OK} [l,m,o]`],
          ['aslD.ovrDf.finalLm', `${OK} [g]`, OK, OK, k('aslD.ovrDf.no')],
          ['aslD.ovrDf.pinned', k('aslD.ovrDf.noP'), OK, `${OK} [f]`, `${OK} [f]`],
        ],
        ['', '', { k: 'aslD.ovrDf.nonCc', head: true, span: 3 }],
      ),
      { sub: 'aslD.ovrDf.foot' },
      {
        bullets: [
          { lead: 'a', text: 'aslD.ovrDf.a' },
          { lead: 'b', text: 'aslD.ovrDf.b' },
          { lead: 'c', text: 'aslD.ovrDf.c' },
          { lead: 'd', text: 'aslD.ovrDf.d' },
          { lead: 'e', text: 'aslD.ovrDf.e' },
          { lead: 'f', text: 'aslD.ovrDf.f' },
          { lead: 'g', text: 'aslD.ovrDf.g' },
          { lead: 'h', text: 'aslD.ovrDf.h' },
          { lead: 'i', text: 'aslD.ovrDf.i' },
          { lead: 'j', text: 'aslD.ovrDf.j' },
          { lead: 'k', text: 'aslD.ovrDf.k' },
          { lead: 'l', text: 'aslD.ovrDf.l' },
          { lead: 'm', text: 'aslD.ovrDf.m' },
          { lead: 'n', text: 'aslD.ovrDf.n' },
          { lead: 'o', text: 'aslD.ovrDf.o' },
          { lead: 'p', text: 'aslD.ovrDf.p' },
          { lead: 'q', text: 'aslD.ovrDf.q' },
        ],
      },
    ],
  },
  {
    title: 'aslD.bff.title',
    ref: 'D3.31',
    blocks: [
      {
        table: {
          head: [['', h('aslD.bff.stopped'), h('aslD.bff.moving')]],
          rows: [
            [k('aslD.bff.mg'), '3/2 FP', '3/4 FP'],
            [k('aslD.bff.riders'), '3/4 FP', '3/8 FP'],
            [k('aslD.bff.ft'), k('aslD.bff.full'), '1/2 FP'],
          ],
          rowHead: true,
        },
      },
      { sub: 'aslD.bff.ord' },
      {
        bullets: [
          { text: 'aslD.bff.o1', ref: 'C5.5' },
          { text: 'aslD.bff.o2', ref: 'C3.33' },
        ],
      },
      { sub: 'aslD.bff.bypass' },
      {
        bullets: [
          { text: 'aslD.bff.p1', ref: 'D2.32' },
          { text: 'aslD.bff.p2', ref: 'D2.321' },
        ],
      },
      { sub: 'aslD.bff.foot' },
      {
        bullets: [
          { lead: 'r', text: 'aslD.bff.r', ref: 'A7.21' },
          { lead: 's', text: 'aslD.bff.s', ref: 'D3.31' },
          { lead: 't', text: 'aslD.bff.t', ref: 'D6.1' },
          { lead: 'u', text: 'aslD.bff.u', ref: 'D2.42' },
        ],
      },
    ],
  },
];
