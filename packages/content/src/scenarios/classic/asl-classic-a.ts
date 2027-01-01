import type { ScenarioBalance, ScenarioDef, ScenarioForce, VictoryCondition } from '@asl/rules';
import { buildingAt, buildingHexesOf } from '../areas';

/*
 * ASL Scenario A, The Guards Counterattack (Stalingrad, 6 October 1942). Board 1 upright (its number beside A10 at the
 * bottom left), hexrows A-P only. Every group sets up in the building the card names; the Russians move first.
 */

const inBuilding = (hex: string) => ({ kind: 'area' as const, description: `In building ${hex}`, hexes: buildingHexesOf('1', `1${hex}`) });

const GE_GROUP = 'Company H, 389th Infantry Regiment';
const RU_GROUP = 'Elements of the 308th Rifle Division';
const GUARDS_GROUP = 'Elements of 2nd Battalion, 37th Guards Division';

/** The German groups, one per building (C SSR 2 sets them up as in A). */
export const A_GE_FORCES: ScenarioForce[] = [
  { id: 'a-ge-f5', group: GE_GROUP, side: 'ge', units: [{ def: 'ge.467', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.467', count: 2 }, { def: 'ge.L91', count: 1 }], setup: inBuilding('F5') },
  { id: 'a-ge-k5', group: GE_GROUP, side: 'ge', units: [{ def: 'ge.467', count: 2, withSw: ['ge.LMG'] }, { def: 'ge.467', count: 1 }, { def: 'ge.L80', count: 1 }], setup: inBuilding('K5') },
  { id: 'a-ge-i7', group: GE_GROUP, side: 'ge', units: [{ def: 'ge.467', count: 2, withSw: ['ge.LMG'] }, { def: 'ge.467', count: 1 }, { def: 'ge.L92', count: 1 }], setup: inBuilding('I7') },
  { id: 'a-ge-m7', group: GE_GROUP, side: 'ge', units: [{ def: 'ge.467', count: 1, withSw: ['ge.MMG'] }, { def: 'ge.467', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.467', count: 1 }, { def: 'ge.L81', count: 1 }], setup: inBuilding('M7') },
  { id: 'a-ge-m9', group: GE_GROUP, side: 'ge', units: [{ def: 'ge.467', count: 1, withSw: ['ge.HMG'] }, { def: 'ge.L81', count: 1 }], setup: inBuilding('M9') },
];

/** The Russian groups (the 9-0 is a Commissar, ASLRB A25.22). */
export const A_RU_FORCES: ScenarioForce[] = [
  { id: 'a-ru-n4', group: RU_GROUP, side: 'ru', units: [{ def: 'ru.447', count: 4 }, { def: 'ru.L90c', count: 1 }], setup: inBuilding('N4') },
  { id: 'a-ru-j2', group: RU_GROUP, side: 'ru', units: [{ def: 'ru.447', count: 1, withSw: ['ru.MMG'] }, { def: 'ru.L91', count: 1 }], setup: inBuilding('J2') },
  { id: 'a-ru-m2', group: RU_GROUP, side: 'ru', units: [{ def: 'ru.447', count: 3 }], setup: inBuilding('M2') },
  { id: 'a-ru-n2', group: RU_GROUP, side: 'ru', units: [{ def: 'ru.447', count: 1 }], setup: inBuilding('N2') },
  { id: 'a-ru-guards', group: GUARDS_GROUP, side: 'ru', units: [{ def: 'ru.628', count: 12 }, { def: 'ru.L102', count: 1 }], setup: { kind: 'area', description: 'set up in building F3', hexes: buildingHexesOf('1', '1F3') } },
];

/** The buildings the Germans occupy at the start, and the Russians' own stone buildings (N2 is wooden). */
export const A_GERMAN_BUILDINGS = ['1F5', '1K5', '1I7', '1M7', '1M9'].map((h) => buildingAt('1', h));
export const A_RUSSIAN_STONE_BUILDINGS = ['1N4', '1J2', '1M2', '1F3'].map((h) => buildingAt('1', h));

export const A_VICTORY_TEXT =
  'The Russians win at game end if they Control ≥ 2 more buildings initially occupied by the Germans than they lose of their own initially-held stone buildings to German Control and/or have a favorable 3:1 ratio (Russian to German) of unbroken squad-equivalents.';

/** "and/or": either condition wins for the Russians; neither, and the Germans win. */
export const A_VICTORY: VictoryCondition = {
  kind: 'any',
  side: 'ru',
  of: [
    { kind: 'controlSwing', side: 'ru', taken: A_GERMAN_BUILDINGS, held: A_RUSSIAN_STONE_BUILDINGS, margin: 2, takenLabel: 'buildings initially occupied by the Germans', heldLabel: 'Russian initially-held stone buildings' },
    { kind: 'squadRatio', side: 'ru', ratio: 3 },
  ],
};

/** Balance (A, B and C alike): sewers for the Russians (ASLRB B8.1, B8.4), a Hero for the Germans (A15.2). */
export const sewerBalance = (text: string): ScenarioBalance => ({ side: 'ru', text, changes: [{ op: 'addSsr', module: 'sewers', params: { sides: ['ru'] }, text }] });
export const heroBalance = (forces: string[]): ScenarioBalance => ({ side: 'ge', text: 'Add one Hero to any German group.', changes: [{ op: 'addUnitsToAnyForce', forces, def: 'ge.hero', count: 1 }] });

export const EC_MODERATE = 'EC are Moderate, with no wind at start.';
/** "No wind at start" (ASLRB B25.6): the wind's force is calm; its direction is set when a wind first rises. */
export const NO_WIND = { wind: { from: 'W' as const, force: 'calm' as const } };

export const ASL_CLASSIC_A: ScenarioDef = {
  id: 'asl-classic-a',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front', battle: 'stalingrad' },
  product: 'asl-classic',
  number: 'A',
  title: 'A The Guards Counterattack',
  place: 'Stalingrad, Russia',
  date: '6 October 1942',
  history:
    'After an extremely successful summer campaign, the Germans came upon the Volga fortress of Stalingrad. Here the Red army had dug in and was determined to make a stand. Sensing total victory, the Germans threw more and ever more troops into the fighting. But for the first time in the war, German infantry found the Russians their equal. Rebuffed by stiff resistance, the Germans committed crack assault engineers. Gradually, the Germans cleared one block, then another—only to lose them again to sudden Russian counterattacks. By October 5, the Germans had almost taken the key Dzerhezinsky Tractor Works. However, the fighting had been so heavy that the line troops occupying the surrounding area were exceptionally weak from the previous week’s combat. At that point, the Russians counterattacked with their crack 37th Guards to break the ring the Germans had thrown around the factory and reinforce the desperate defenders.',
  victoryText: A_VICTORY_TEXT,
  photo: { src: 'scenarios/asl-classic-a.jpg' },
  notes: ['(Only hexrows A-P are playable)'],
  boards: [{ board: '1', position: '0,0', columns: ['A', 'P'] }],
  turns: 5,
  halfFinalTurn: false,
  month: 10,
  ec: 'moderate',
  weather: NO_WIND,
  firstSide: 'ru',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 6, setupFirst: true },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 6 },
  ],
  forces: [...A_GE_FORCES, ...A_RU_FORCES],
  victory: [A_VICTORY],
  ssr: [{ module: 'weather-rule', text: EC_MODERATE }],
  balance: [heroBalance(A_GE_FORCES.map((f) => f.id!)), sewerBalance('Allow Sewer Movement by Russian units.')],
};
