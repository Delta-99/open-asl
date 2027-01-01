import type { ScenarioDef } from '@asl/rules';
import { NORTH_RIGHT, boardOf, cardMap } from './common';

// ------------------------------------------------------------------ H Escape from Velikiye Luki

/**
 * Boards 4, 2 and 3 from west to east: 4 and 3 with their numbers bottom right (the card's north is their east), 2 the other
 * way up (its number top left). The card's west edge is board 4's row 1, its east edge board 3's row 10.
 */
const H_BOARDS: ScenarioDef['boards'] = [
  { board: '4', position: '0,0' },
  { board: '2', position: '0,1', rotation: 180 },
  { board: '3', position: '0,2' },
];
const H_MAP = cardMap(H_BOARDS, NORTH_RIGHT);

/** "Set up on boards 2/3": every hex of both, by its name on the map. */
export const H_RU_SETUP = [...H_MAP.hexes()].map((h) => h.id).filter((h) => boardOf(h) === '2' || boardOf(h) === '3').sort();

/** SSR 1's night rules (E1): the Germans the Scenario Attacker with two Cloaking counters per squad (E1.411). */
const H_NIGHT = { baseNvr: 6, cloud: 'none', moon: 'none', attacker: 'ge', majority: { ge: 'normal', ru: 'normal' }, cloakPerSquad: 2 };

/** ASL H Escape from Velikiye Luki (Velikiye Luki, Russia, 12 January 1943). */
export const ASL_CLASSIC_H: ScenarioDef = {
  id: 'asl-classic-h',
  ruleset: 'full-asl',
  service: { theatre: 'eastern-front' },
  product: 'asl-classic',
  number: 'H',
  title: 'H Escape from Velikiye Luki',
  place: 'Velikiye Luki, Russia',
  date: '12 January 1943',
  history:
    'During the fatal winter of 1943, the German disaster was not confined to Stalingrad alone. All along the line, Russians were cutting off pockets of Germans. At Velikiye Luki, the entire 277th Infantry Regiment was in dire straits. Surrounded and with further relief efforts abandoned, it was over for the 277th. The Russians were tightening the vise. Elements of four rifle regiments with massive artillery and armor support had broken the perimeter and were now slaughtering what remained of the unit. While the headquarters was being overrun, the German commander gave the order for all who could save themselves to do so. As night fell, isolated groups of Germans headed for friendly lines some ten miles distant.',
  aftermath:
    'The weakest part of the Soviet corridor lay to the southwest in the area of the 129th Rifle Regiment. There, a few groups were able to escape the ever-tightening noose—although they emerged in no way resembling a combat formation, but rather by ones and twos. Company A of the 2nd Battalion, in their attempt, lost everyone save a single squad and a handful of officers. Technically, it was a disaster of the first magnitude, but the fact that someone had survived made it a source, albeit a small one, of considerable hope for those who would face the same plight in the months ahead.',
  victoryText: 'The Germans win immediately by exiting ≥ 8 VP off the west edge.',
  photo: { src: 'scenarios/asl-classic-h.jpg' },
  notes: ['Engine note: the Turn Record Chart prints the Russian MMC BPV [91], but Battlefield Integrity (ASLRB A16) is not used: the Germans begin with five squads, fewer than the ten it needs.'],
  boards: H_BOARDS,
  compass: NORTH_RIGHT,
  turns: 10,
  halfFinalTurn: true,
  month: 1,
  ec: 'snow',
  weather: { ground: 'snow', wind: { from: 'W', force: 'calm' } },
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 4, setupFirst: true },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 2 },
  ],
  forces: [
    {
      id: 'ru',
      group: 'Elements of 3rd Battalion, 129th Rifle Regiment',
      side: 'ru',
      units: [
        { def: 'ru.447', count: 1, withSw: ['ru.MMG'] },
        { def: 'ru.447', count: 3, withSw: ['ru.LMG'] },
        { def: 'ru.447', count: 9 },
        { def: 'ru.L91', count: 1 },
        { def: 'ru.L80', count: 1 },
      ],
      setup: { kind: 'area', description: 'Set up on boards 2/3', hexes: H_RU_SETUP },
    },
    {
      id: 'ge',
      group: 'Elements of Company 1, Battalion II, Infantry Regiment 277',
      side: 'ge',
      units: [
        { def: 'ge.467', count: 4, withSw: ['ge.LMG'] },
        { def: 'ge.467', count: 1 },
        { def: 'ge.L102', count: 1 },
        { def: 'ge.L91', count: 1 },
        { def: 'ge.L81', count: 1 },
      ],
      setup: { kind: 'enter', turn: 1, edge: 'E', description: 'Enter on Turn 1 along the east edge' },
    },
  ],
  victory: [{ kind: 'exitVp', side: 'ge', edge: 'W', vp: 8, immediate: true }],
  ssr: [
    {
      module: 'night',
      params: H_NIGHT,
      text: 'EC are Snow (E3.7), with Ground Snow (E3.72) and no wind at start. Night rules (E1.) are in effect. Base NVR is 6 with no Cloud cover and No Moon. The Germans are the Scenario Attacker [EXC: the Germans receive two cloaking counters per squad instead of one; E1.411]. The Russians are the Scenario Defender. The Majority Squad Type of both sides is Normal. All German units are Stealthy while all Russian units are Lax.',
    },
    { module: 'winter-camouflage', params: {}, text: 'All units have Winter Camouflage (E3.712).' },
    // SSR 1's Stealthy and Lax units (ASLRB A11.17, A11.18).
    { module: 'stealthy', params: { side: 'ge' }, part: true },
    { module: 'lax', params: { side: 'ru' }, part: true },
    // The Turn Record Chart prints the Russians' bracketed BPV [91], but the Germans begin with five squads: Battlefield
    // Integrity is never used where a side begins with fewer than ten squad-equivalents (ASLRB A16).
  ],
  balance: [
    {
      side: 'ru',
      text: 'The Russians may use HIP for ≤ 2 squad-equivalents (in addition to HIP capability granted by E1.2).',
      changes: [{ op: 'patchSsr', index: 0, params: { extraHip: 2 } }],
    },
    { side: 'ge', text: 'Add two cloaking counters to the German OB.', changes: [{ op: 'patchSsr', index: 0, params: { extraCloaks: 2 } }] },
  ],
};
