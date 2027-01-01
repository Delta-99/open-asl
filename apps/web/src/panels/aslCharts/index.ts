import { CC_CARDS, FIRE_CARDS, INFANTRY_CARDS } from './a';
import { TERRAIN_CARDS } from './b';
import { ORDNANCE_CARDS } from './c';
import { VEHICLE_CARDS } from './d';
import { MISC_CARDS } from './e';
import { TO_KILL_CARDS } from './k';
import type { AslTab } from './model';
import { NATIONALITIES_CARDS } from './n';
import { SEQUENCE_CARDS } from './s';

/** The full ASL binder's sections, in the order of the rulebook's chapters. */
export const ASL_TABS: AslTab[] = [
  { id: 'fire', name: 'aslCharts.tab.fire', blurb: 'aslCharts.tab.fireBlurb', cards: FIRE_CARDS },
  { id: 'cc', name: 'aslCharts.tab.cc', blurb: 'aslCharts.tab.ccBlurb', cards: CC_CARDS },
  { id: 'infantry', name: 'aslCharts.tab.infantry', blurb: 'aslCharts.tab.infantryBlurb', cards: INFANTRY_CARDS },
  { id: 'nationalities', name: 'aslCharts.tab.nationalities', blurb: 'aslCharts.tab.nationalitiesBlurb', cards: NATIONALITIES_CARDS },
  { id: 'terrain', name: 'aslCharts.tab.terrain', blurb: 'aslCharts.tab.terrainBlurb', cards: TERRAIN_CARDS },
  { id: 'ordnance', name: 'aslCharts.tab.ordnance', blurb: 'aslCharts.tab.ordnanceBlurb', cards: ORDNANCE_CARDS },
  { id: 'toKill', name: 'aslCharts.tab.toKill', blurb: 'aslCharts.tab.toKillBlurb', cards: TO_KILL_CARDS },
  { id: 'vehicles', name: 'aslCharts.tab.vehicles', blurb: 'aslCharts.tab.vehiclesBlurb', cards: VEHICLE_CARDS },
  { id: 'misc', name: 'aslCharts.tab.misc', blurb: 'aslCharts.tab.miscBlurb', cards: MISC_CARDS },
  { id: 'sequence', name: 'aslCharts.tab.sequence', blurb: 'aslCharts.tab.sequenceBlurb', cards: SEQUENCE_CARDS },
];
