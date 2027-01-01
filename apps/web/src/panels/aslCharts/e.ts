import type { AslBullet, AslCell, AslItem, AslText } from './model';

/*
 * Chapter E divider: Night, Interrogation, Weather, Air Support and Gliders, with the Chapter E tables the rules print
 * beside it (E1.11 NVR Table, the E3 Subarctic Weather Chart, E8.22 glider Landing drm, E10.3 Ammo Replenishment) and
 * the Chapter E rows of the Chapter K Scenario Aid Card (Fog, Wind Change DR Summary). Numbers and rule numbers are
 * the divider's.
 */

const k = (key: AslText): AslCell => ({ k: key });
const h = (key: AslText): AslCell => ({ k: key, head: true });
const b = (text: AslText, ref?: string): AslBullet => (ref ? { text, ref } : { text });

/** The weather results of the E3 weather charts. */
const W = {
  clear: k('aslE.w.clear'),
  cg: k('aslE.w.clearGusty'),
  oc: k('aslE.w.overcast'),
  oc2: k('aslE.w.overcast2'),
  gusty: k('aslE.w.gusty'),
  mud: k('aslE.w.mud'),
  mo: k('aslE.w.mudOvercast'),
  fm: k('aslE.w.fogMist'),
  fmD: k('aslE.w.fogMistDagger'),
  mist: k('aslE.w.mist'),
  snow: k('aslE.w.snow'),
  snowS: k('aslE.w.snowStar'),
  fs: k('aslE.w.fallingSnow'),
  gs: k('aslE.w.groundSnow'),
  gsFs: k('aslE.w.groundFalling'),
  gsG: k('aslE.w.groundGusty'),
  gsD: k('aslE.w.groundDrifts'),
  ds: k('aslE.w.deepSnow'),
  dsFs: k('aslE.w.deepFalling'),
  dsD: k('aslE.w.deepDrifts'),
};

export const MISC_CARDS: AslItem[] = [
  {
    title: 'aslE.sum.title',
    ref: 'E.3–E.6',
    blocks: [
      {
        bullets: [
          { leadText: 'aslE.sum.rldLead', text: 'aslE.sum.rld', ref: 'E.3' },
          { leadText: 'aslE.sum.mstLead', text: 'aslE.sum.mst', ref: 'E.4' },
          { leadText: 'aslE.sum.aerialLead', text: 'aslE.sum.aerial', ref: 'E.5' },
          { leadText: 'aslE.sum.smokeLead', text: 'aslE.sum.smoke', ref: 'E.6' },
        ],
      },
    ],
  },

  /* ---- E1 Night ---- */
  {
    title: 'aslE.nvr.title',
    ref: 'E1.11',
    blocks: [
      {
        table: {
          head: [[h('aslE.h.finalDr'), h('aslE.nvr.cloud'), h('aslE.nvr.moon')]],
          rowHead: true,
          rows: [
            ['≤ 2', k('aslE.nvr.none'), k('aslE.nvr.full')],
            ['3, 4', k('aslE.nvr.scattered'), k('aslE.nvr.half')],
            ['≥ 5', k('aslE.nvr.overcastNot'), k('aslE.nvr.noMoon')],
          ],
        },
      },
      { note: 'aslE.nvr.when' },
      { sub: 'aslE.nvr.modSub' },
      {
        table: {
          head: [
            [h('aslE.nvr.cloudHead'), h('aslE.nvr.noMoon'), h('aslE.nvr.half'), h('aslE.nvr.full')],
          ],
          rowHead: true,
          crosshair: true,
          rows: [
            [k('aslE.nvr.none'), '0', '+1', '+2'],
            [k('aslE.nvr.scattered'), '−1', '0', '+1'],
            [k('aslE.nvr.overcast'), '−2', '−1', '0'],
          ],
        },
      },
      { note: 'aslE.nvr.modNote' },
    ],
  },
  {
    title: 'aslE.nvrc.title',
    ref: 'E1.12',
    blocks: [
      {
        bullets: [
          b('aslE.nvrc.first'),
          b('aslE.nvrc.oneHex'),
          b('aslE.nvrc.limits'),
          b('aslE.nvrc.when'),
        ],
      },
      {
        drm: [
          { v: '≤ 3', label: 'aslE.nvrc.lower' },
          { v: '4', label: 'aslE.nvrc.four' },
          { v: '≥ 5', label: 'aslE.nvrc.raise' },
        ],
      },
      { note: 'aslE.nvrc.track' },
    ],
  },
  {
    title: 'aslE.los.title',
    ref: 'E1.1–.15',
    blocks: [
      { sub: 'aslE.los.fromDark' },
      {
        bullets: [
          b('aslE.los.withinNvr', 'E1.1'),
          b('aslE.los.illum', 'E1.101'),
          b('aslE.los.vehicles', 'E1.14'),
          b('aslE.los.flashBeyond', 'E1.81'),
        ],
      },
      { sub: 'aslE.los.fromLit' },
      { bullets: [b('aslE.los.illum'), b('aslE.los.flash')] },
    ],
  },
  {
    title: 'aslE.star.title',
    ref: 'E1.92–.93',
    blocks: [
      { sub: 'aslE.star.firstSub' },
      {
        bullets: [
          b('aslE.star.losEnemy'),
          b('aslE.star.vehicle'),
          b('aslE.star.gunflash'),
          b('aslE.star.ffe'),
        ],
      },
      { sub: 'aslE.star.laterSub' },
      { bullets: [b('aslE.star.pfph'), b('aslE.star.mph'), b('aslE.star.dfph')] },
      { sub: 'aslE.star.usageSub' },
      {
        drm: [
          { v: '≤ 4', label: 'aslE.star.usageLeader' },
          { v: '≤ 2', label: 'aslE.star.usageMmc' },
        ],
      },
      { sub: 'aslE.star.placeSub' },
      {
        bullets: [
          { lead: '1.', text: 'aslE.star.place1' },
          { lead: '2.', text: 'aslE.star.place2' },
          { lead: '3.', text: 'aslE.star.place3' },
        ],
      },
      { bullets: [b('aslE.star.free'), b('aslE.star.ir')] },
    ],
  },
  {
    title: 'aslE.def.title',
    ref: 'E1.16–.21',
    blocks: [
      { sub: 'aslE.def.sub' },
      {
        bullets: [
          b('aslE.def.hip'),
          b('aslE.def.fort'),
          b('aslE.def.smc'),
          b('aslE.def.concealed'),
          b('aslE.def.terrain'),
          b('aslE.def.dummy'),
          b('aslE.def.nofom'),
        ],
      },
    ],
  },
  {
    title: 'aslE.fom.title',
    ref: 'E1.21',
    blocks: [
      { sub: 'aslE.fom.sub' },
      {
        bullets: [b('aslE.fom.los'), b('aslE.fom.attacked'), b('aslE.fom.smc'), b('aslE.fom.elr')],
      },
      { note: 'aslE.fom.marker' },
    ],
  },
  {
    title: 'aslE.mph.title',
    ref: 'E1.5',
    blocks: [
      {
        bullets: [
          b('aslE.mph.mf'),
          b('aslE.mph.mp'),
          b('aslE.mph.zero'),
          b('aslE.mph.falling'),
          b('aslE.mph.lane'),
          b('aslE.mph.recovery'),
        ],
      },
    ],
  },
  {
    title: 'aslE.stray.title',
    ref: 'E1.53; 1.55',
    blocks: [
      { sub: 'aslE.stray.naSub' },
      {
        bullets: [
          b('aslE.stray.losKnown'),
          b('aslE.stray.road'),
          b('aslE.stray.sameHex'),
          b('aslE.stray.cave'),
        ],
      },
      { sub: 'aslE.stray.drSub' },
      {
        drm: [
          { v: '5–6', label: 'aslE.stray.stealthy' },
          { v: '3–6', label: 'aslE.stray.normal' },
          { v: '1–6', label: 'aslE.stray.lax' },
        ],
      },
      { bullets: [b('aslE.stray.direction'), b('aslE.stray.far')] },
      { sub: 'aslE.stray.tiSub' },
      { bullets: [b('aslE.stray.tiMove'), b('aslE.stray.tiNext'), b('aslE.stray.tiBeach')] },
      { note: 'aslE.stray.tiCounter' },
    ],
  },
  {
    title: 'aslE.jitter.title',
    ref: 'E1.55',
    blocks: [
      {
        table: {
          head: [[h('aslE.jitter.doubles'), h('aslE.h.result')]],
          rowHead: true,
          rows: [
            ['2', k('aslE.jitter.r2')],
            ['4', k('aslE.jitter.r4')],
            ['6', k('aslE.jitter.r6')],
            ['8', k('aslE.jitter.r8')],
            ['10', k('aslE.jitter.r10')],
            ['12', k('aslE.jitter.r12')],
          ],
        },
      },
    ],
  },
  {
    title: 'aslE.rout.title',
    ref: 'E1.54',
    blocks: [
      {
        bullets: [b('aslE.rout.dm'), b('aslE.rout.fail'), b('aslE.rout.crawl'), b('aslE.rout.adj')],
      },
    ],
  },
  {
    title: 'aslE.combat.title',
    ref: 'E1.7–.88',
    blocks: [
      { bullets: [b('aslE.combat.fg'), b('aslE.combat.acq'), b('aslE.combat.lv')] },
      { sub: 'aslE.combat.flashSub' },
      {
        bullets: [
          b('aslE.combat.fires'),
          b('aslE.combat.melee'),
          b('aslE.combat.mine'),
          b('aslE.combat.molft'),
          b('aslE.combat.dc'),
          b('aslE.combat.atmm'),
          b('aslE.combat.ffe'),
        ],
      },
    ],
  },
  {
    title: 'aslE.conc.title',
    ref: 'E1.3–.43',
    blocks: [
      { sub: 'aslE.conc.gainSub' },
      { bullets: [b('aslE.conc.gain')] },
      { sub: 'aslE.conc.lossSub' },
      { bullets: [b('aslE.conc.nonAssault'), b('aslE.conc.assault'), b('aslE.conc.firing')] },
      { sub: 'aslE.conc.cloakSub' },
      { bullets: [b('aslE.conc.one'), b('aslE.conc.six'), b('aslE.conc.noExtra')] },
      { sub: 'aslE.conc.lostSub' },
      {
        bullets: [
          b('aslE.conc.asConc'),
          b('aslE.conc.attack'),
          b('aslE.conc.star'),
          b('aslE.conc.sniper'),
        ],
      },
    ],
  },
  { title: 'aslE.cc.title', ref: 'E1.77', blocks: [{ bullets: [b('aslE.cc.text')] }] },
  {
    title: 'aslE.mistaken.title',
    ref: 'E1.76',
    blocks: [{ bullets: [b('aslE.mistaken.san'), b('aslE.mistaken.mg')] }],
  },
  {
    title: 'aslE.fires.title',
    ref: 'E1.94',
    blocks: [
      {
        bullets: [
          { leadText: 'aslE.fires.flameLead', text: 'aslE.fires.flame' },
          { leadText: 'aslE.fires.blazeLead', text: 'aslE.fires.blaze' },
        ],
      },
    ],
  },
  {
    title: 'aslE.recon.title',
    ref: 'E1.23',
    blocks: [
      {
        drm: [
          { v: '+1', label: 'aslE.recon.brit' },
          { v: '+1', label: 'aslE.recon.stealthy' },
          { v: '0', label: 'aslE.recon.ger' },
          { v: '−1', label: 'aslE.recon.other' },
          { v: '−1', label: 'aslE.recon.lax' },
        ],
      },
    ],
  },

  /* ---- E2 Interrogation ---- */
  {
    title: 'aslE.interr.title',
    ref: 'E2.2',
    blocks: [
      {
        table: {
          head: [[h('aslE.h.finalDR'), h('aslE.h.result')]],
          rowHead: true,
          rows: [
            ['≥ 6', k('aslE.interr.none')],
            ['5', k('aslE.interr.concealed')],
            ['4', k('aslE.interr.hip')],
            ['3', k('aslE.interr.fort')],
            ['≤ 2', k('aslE.interr.comp')],
          ],
        },
      },
      { sub: 'aslE.interr.drmSub' },
      {
        drm: [
          { v: '−1', label: 'aslE.interr.inexp' },
          { v: '−1', label: 'aslE.interr.squad' },
          { v: '+1', label: 'aslE.interr.smc' },
          { v: '+1', label: 'aslE.interr.heroic' },
          { v: '+1', label: 'aslE.interr.elite' },
          { v: '+1', label: 'aslE.interr.guard' },
        ],
      },
      { note: 'aslE.interr.note' },
    ],
  },
  {
    title: 'aslE.info.title',
    ref: 'E2.42',
    blocks: [
      {
        table: {
          head: [[h('aslE.h.dr'), h('aslE.h.result')]],
          rowHead: true,
          rows: [
            ['0', k('aslE.info.comp')],
            ['1–2', k('aslE.info.fort')],
            ['3–4', k('aslE.info.hip')],
            ['5–6', k('aslE.info.conc')],
            ['7', k('aslE.info.false')],
          ],
        },
      },
      { note: 'aslE.info.note' },
    ],
  },

  /* ---- E3 Weather ---- */
  {
    title: 'aslE.temp.title',
    ref: 'E3.',
    wide: true,
    blocks: [
      {
        table: {
          head: [
            [
              h('aslE.h.DR'),
              h('aslE.w.marMay'),
              h('aslE.w.junAug'),
              h('aslE.w.sepNov'),
              h('aslE.w.decFeb'),
            ],
          ],
          rowHead: true,
          crosshair: true,
          rows: [
            ['2', W.mud, W.oc, W.fm, W.gusty],
            ['3', W.mud, W.cg, W.cg, W.oc],
            ['4', W.cg, W.fm, W.mud, W.mo],
            ['5', W.oc, W.oc, W.oc, W.cg],
            ['6', W.clear, W.clear, W.clear, W.snow],
            ['7', W.cg, W.clear, W.clear, W.clear],
            ['8', W.clear, W.clear, W.clear, W.cg],
            ['9', W.fm, W.clear, W.cg, W.snow],
            ['10', W.mud, W.cg, W.mud, W.snow],
            ['11', W.mo, W.mud, W.mo, W.snow],
            ['12', W.snowS, W.mo, W.snowS, W.snow],
          ],
        },
      },
      { note: 'aslE.temp.note' },
    ],
  },
  {
    title: 'aslE.sub.title',
    ref: 'E3.',
    wide: true,
    blocks: [
      { note: 'aslE.sub.where' },
      {
        table: {
          head: [
            [
              h('aslE.h.DR'),
              h('aslE.w.decMarStar'),
              h('aslE.w.aprJun'),
              h('aslE.w.julSep'),
              h('aslE.w.octNov'),
            ],
          ],
          rowHead: true,
          crosshair: true,
          rows: [
            ['2', W.dsD, W.oc, W.fmD, W.fs],
            ['3', W.dsFs, W.cg, W.oc, W.mo],
            ['4', W.ds, W.clear, W.clear, W.cg],
            ['5', W.gsFs, W.clear, W.clear, W.clear],
            ['6–8', W.gs, W.clear, W.clear, W.clear],
            ['9', W.gsG, W.clear, W.clear, W.oc],
            ['10', W.gsD, W.mud, W.clear, W.mud],
            ['11', W.clear, W.mo, W.mist, W.oc2],
            ['12', W.fs, W.oc2, W.mo, W.oc2],
          ],
        },
      },
      { note: 'aslE.sub.star' },
      { note: 'aslE.sub.star2' },
      { note: 'aslE.sub.dagger' },
    ],
  },
  {
    title: 'aslE.snow.title',
    ref: 'E3.7',
    blocks: [
      {
        table: {
          head: [[h('aslE.h.finalDr'), h('aslE.h.condition')]],
          rowHead: true,
          rows: [
            ['0–1', W.fs],
            ['2', W.gs],
            ['3', W.gsFs],
            ['4', W.ds],
            ['5', W.dsFs],
            ['6', W.dsD],
            ['7', k('aslE.w.extreme')],
          ],
        },
      },
      { note: 'aslE.snow.drm' },
    ],
  },
  {
    title: 'aslE.fog.title',
    ref: 'E3.3–.311',
    blocks: [
      {
        table: {
          head: [[h('aslE.h.dr'), h('aslE.h.result')]],
          rowHead: true,
          rows: [
            ['1–5', k('aslE.fog.mistMist')],
            ['6', k('aslE.fog.fog')],
          ],
        },
      },
      { note: 'aslE.fog.moist' },
      { sub: 'aslE.fog.levelSub' },
      {
        table: {
          head: [[h('aslE.h.dr'), h('aslE.fog.level')]],
          rowHead: true,
          rows: [
            ['1', k('aslE.fog.lm1')],
            ['2', k('aslE.fog.l0')],
            ['3', k('aslE.fog.l1')],
            ['4', k('aslE.fog.l2')],
            ['5', k('aslE.fog.l3')],
            ['6', k('aslE.fog.l4')],
          ],
        },
      },
      { note: 'aslE.fog.display' },
      { sub: 'aslE.fog.densitySub' },
      {
        table: {
          head: [[h('aslE.h.dr'), h('aslE.fog.perHex')]],
          rowHead: true,
          rows: [
            ['1', '+1'],
            ['2–3', '+2'],
            ['4–6', '+3'],
          ],
        },
      },
      { note: 'aslE.fog.wind' },
    ],
  },
  {
    title: 'aslE.wind.title',
    ref: 'B25.65; E1.12, E2.4, E3.4, E3.51',
    blocks: [
      {
        table: {
          head: [[h('aslE.h.DR'), h('aslE.h.result')]],
          rows: [
            [{ v: '2', head: true }, k('aslE.wind.r2')],
            [{ v: '3', head: true }, k('aslE.wind.r3')],
            [{ v: '≤ 3', head: true }, k('aslE.wind.rLe3')],
            [{ v: '4', head: true }, k('aslE.wind.r4')],
            [{ v: '≥ 10', rows: 2, head: true }, k('aslE.wind.rGe10a')],
            [k('aslE.wind.rGe10b')],
            [{ v: '12', head: true }, k('aslE.wind.r12')],
          ],
        },
      },
      { note: 'aslE.wind.nvr' },
    ],
  },

  /* ---- E7 Air Support ---- */
  {
    title: 'aslE.air.title',
    ref: 'H1.531',
    wide: true,
    blocks: [
      {
        table: {
          head: [['', '1937', '1938', '1939-40', '1941', '1942', '1943', '1944', '1945']],
          rowHead: true,
          crosshair: true,
          rows: [
            [k('aslE.air.german'), '—', '—', '7⁵', '6*⁵', '5*⁴', '4*³', '3*³', '2*³'],
            [k('aslE.air.russian'), '—', '—', '4³', '3³', '4³', '5⁵', '6⁵', '7⁵'],
            [k('aslE.air.us'), '—', '—', '—', '2¹', '4²', '5³', '6⁴', '7⁵'],
            [k('aslE.air.british'), '—', '—', '4¹', '4¹', '5²', '5³', '6⁴', '7⁵'],
            [k('aslE.air.italian'), '—', '—', '4¹', '4²', '4²', '3²', '—', '—'],
            [k('aslE.air.japanese'), '5⁴', '5⁴', '5⁴', '5⁴', '5⁴', '4⁴', '3⁴', '2⁴'],
            [k('aslE.air.france'), '—', '—', '4¹', '4', '4', '—', '—', '—'],
            [k('aslE.air.gmd'), '5²', '4²', '3¹', '2¹', '3¹', '3¹', '4²', '5³'],
            [k('aslE.air.finland'), '—', '—', '3', '3¹', '4¹', '4¹', '6⁴', '4¹'],
          ],
        },
      },
      { note: 'aslE.air.nDagger' },
      { note: 'aslE.air.nStar' },
      { note: 'aslE.air.nAt' },
      { note: 'aslE.air.nStar2' },
      { note: 'aslE.air.nDagger2' },
      { note: 'aslE.air.nCaret' },
      { note: 'aslE.air.nAtAt' },
    ],
  },
  {
    title: 'aslE.dog.title',
    ref: 'E7.22–.221',
    blocks: [
      {
        table: {
          head: [[h('aslE.h.finalDR'), h('aslE.h.result')]],
          rowHead: true,
          rows: [
            ['≤ 4', k('aslE.dog.elim')],
            ['5', k('aslE.dog.damage')],
            ['≥ 10', k('aslE.dog.recall')],
          ],
        },
      },
      { sub: 'aslE.dog.stukaSub' },
      {
        table: {
          rowHead: true,
          rows: [
            ['cdr 6', k('aslE.dog.fbElim')],
            ['cdr 5', k('aslE.dog.fbDamaged')],
          ],
        },
      },
      { sub: 'aslE.dog.drmSub' },
      {
        drm: [
          { v: '+1', label: 'aslE.dog.stuka' },
          { v: '+1', label: 'aslE.dog.bombs' },
          { v: '+1', label: 'aslE.dog.damaged' },
          { v: '−1', label: 'aslE.dog.tDamaged' },
          { v: '−1', label: 'aslE.dog.notFb' },
          { v: '−1', label: 'aslE.dog.tBombs' },
        ],
      },
    ],
  },
  {
    title: 'aslE.sight.title',
    ref: 'E7.3',
    blocks: [
      {
        drm: [
          { v: '+X', label: 'aslE.sight.smoke', ref: 'E.6' },
          { v: '+3', label: 'aslE.sight.building' },
          { v: '+2', label: 'aslE.sight.light' },
          { v: '+1', label: 'aslE.sight.brush' },
          { v: '+1', label: 'aslE.sight.friend' },
          { v: '+1', label: 'aslE.sight.mist' },
          { v: '−1', label: 'aslE.sight.vehicle' },
          { v: '−1', label: 'aslE.sight.moved', note: 'aslE.sight.movedNote' },
          { v: '−1', label: 'aslE.sight.convoy' },
          { v: '−1', label: 'aslE.sight.attacked' },
          { v: '−2', label: 'aslE.sight.exposed' },
        ],
      },
    ],
  },

  /* ---- E8 Gliders ---- */
  {
    title: 'aslE.land.title',
    ref: 'E8.22',
    blocks: [
      { note: 'aslE.land.need' },
      {
        drm: [
          { v: '−1', label: 'aslE.land.clear' },
          { v: '+1', label: 'aslE.land.obstacle' },
        ],
      },
    ],
  },
  {
    title: 'aslE.crash.title',
    ref: 'E8.23',
    blocks: [
      {
        table: {
          head: [[h('aslE.h.finalDr'), h('aslE.h.result')]],
          rowHead: true,
          rows: [
            ['7', k('aslE.crash.damaged')],
            ['≥ 8', k('aslE.crash.elim')],
          ],
        },
      },
      {
        drm: [
          { v: '+1', label: 'aslE.crash.p1' },
          { v: '+2', label: 'aslE.crash.p2' },
          { v: '+3', label: 'aslE.crash.p3' },
        ],
      },
      { note: 'aslE.crash.at' },
      { note: 'aslE.crash.star' },
      { note: 'aslE.crash.dagger' },
      { note: 'aslE.crash.body' },
    ],
  },

  /* ---- E10 Ammo Vehicles ---- */
  {
    title: 'aslE.ammo.title',
    ref: 'E10.3',
    blocks: [
      {
        table: {
          head: [['B#', h('aslE.ammo.turns')]],
          rowHead: true,
          rows: [
            ['≤ 9', '1'],
            ['10', '2'],
            ['11', '3'],
          ],
        },
      },
      { note: 'aslE.ammo.note' },
    ],
  },
];
