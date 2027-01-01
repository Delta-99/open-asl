import type { Catalog } from '..';

/**
 * The English text of the full ASL chart binder's own frame (src/panels/aslCharts): its section tabs and the cards
 * drawn from the engine's tables. Each chapter's charts have their own catalog (aslA.ts ...).
 */
export const aslCharts = {
  'aslCharts.tab.fire': 'Infantry Fire',
  'aslCharts.tab.fireBlurb': 'IFT, FP and DRM, Fire Lanes',
  'aslCharts.tab.cc': 'Close Combat',
  'aslCharts.tab.ccBlurb': 'CCT, CC DRM, Ambush',
  'aslCharts.tab.infantry': 'Infantry',
  'aslCharts.tab.infantryBlurb': 'Concealment, HoB, leaders, Sniper',
  'aslCharts.tab.nationalities': 'Armies & SW',
  'aslCharts.tab.nationalitiesBlurb': 'National Capabilities, SW chart',
  'aslCharts.tab.terrain': 'Terrain',
  'aslCharts.tab.terrainBlurb': 'B Terrain Chart, Fire, Clearance',
  'aslCharts.tab.ordnance': 'Ordnance',
  'aslCharts.tab.ordnanceBlurb': 'To Hit, C4-C6 DRM, hits',
  'aslCharts.tab.toKill': 'To Kill & OBA',
  'aslCharts.tab.toKillBlurb': 'C7 To Kill, facing, artillery',
  'aslCharts.tab.vehicles': 'Vehicles',
  'aslCharts.tab.vehiclesBlurb': 'Movement, Bog, OVR, vehicle fire',
  'aslCharts.tab.misc': 'Miscellaneous',
  'aslCharts.tab.miscBlurb': 'Night, weather, air, water',
  'aslCharts.tab.sequence': 'Sequence',
  'aslCharts.tab.sequenceBlurb': 'Advanced Sequence of Play',

  'aslCharts.ift.title': 'Infantry Fire Table (IFT)',
  'aslCharts.ift.fp': 'FP',
  'aslCharts.ift.dr': 'DR',
  'aslCharts.ift.he': 'HE',
  'aslCharts.cct.title': 'Close Combat Table (CCT)',
  'aslCharts.cct.odds': 'Odds',
  'aslCharts.cct.kill': 'Kill #',
  'aslCharts.cct.hth': 'Hand-to-Hand Kill #',
} as const satisfies Catalog;
