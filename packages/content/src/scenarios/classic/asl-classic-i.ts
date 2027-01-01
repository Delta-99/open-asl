import type { ScenarioDef, ScenarioForce } from '@asl/rules';
import { EC_MODERATE, NO_WIND } from './asl-classic-a';
import { TURNED, stackAt } from './common';

/*
 * ASL Scenario I, Buchholz Station (Buchholz, Germany, 16 December 1944). Board 4 north of board 3, both turned (their
 * numbers top right): in the boards' own frame board 3 lies above board 4, the card's north is their south, and its
 * south edge of board 3 is that board's row 1. Every unit sets up in the hex the card names.
 */

const GE_GROUP = 'Advance Company of Fusilier Regiment 27, 12th Volksgrenadier Division';
const US_GROUP = 'Company L, 3rd Battalion, 349th Infantry Regiment, 99th Infantry Division';

/** "Facing due east": the card's east is the boards' west, the hexspine between their SW and NW hexsides (ASLRB C3.2). */
export const I_DUE_EAST = 4;

const stack = (side: 'ge' | 'am', hex: string, units: ScenarioForce['units'], extra: Parameters<typeof stackAt>[2] = {}): ScenarioForce => ({
  id: `${side}-${hex.toLowerCase()}`,
  group: side === 'ge' ? GE_GROUP : US_GROUP,
  side,
  units,
  setup: stackAt(hex, units, extra),
});
/** SSR 2: "All American vehicles start in Motion facing due east." */
const moving = { motion: true as const, vca: I_DUE_EAST };

export const I_GE_FORCES: ScenarioForce[] = [
  stack('ge', '4Y10', [{ def: 'ge.447', count: 1 }]),
  stack('ge', '4Z9', [{ def: 'ge.838', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.L102', count: 1 }]),
  stack('ge', '4Z8', [{ def: 'ge.838', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.L81', count: 1 }]),
  stack('ge', '4AA8', [{ def: 'ge.838', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.L81', count: 1 }]),
  stack('ge', '4EE6', [{ def: 'ge.467', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.L80', count: 1 }]),
  stack('ge', '4EE7', [{ def: 'ge.467', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.L80', count: 1 }]),
  stack('ge', '4FF5', [{ def: 'ge.467', count: 1, withSw: ['ge.LMG'] }, { def: 'ge.L92', count: 1 }]),
  stack('ge', '4BB7', [{ def: 'ge.467', count: 1, withSw: ['ge.LMG'] }]),
  stack('ge', '4DD5', [{ def: 'ge.467', count: 1, withSw: ['ge.LMG'] }]),
  stack('ge', '4FF4', [{ def: 'ge.447', count: 1 }]),
  stack('ge', '4DD6', [{ def: 'ge.247h', count: 1, withSw: ['ge.MMG'] }]),
  stack('ge', '4CC7', [{ def: 'ge.247h', count: 1, withSw: ['ge.HMG'] }]),
];

export const I_US_FORCES: ScenarioForce[] = [
  stack('am', '3Y9', [{ def: 'am.666', count: 1, withSw: ['am.MMG'] }, { def: 'am.666', count: 1, withSw: ['am.BAZ44'] }, { def: 'am.666', count: 1 }, { def: 'am.L80', count: 1 }]),
  stack('am', '3Z6', [{ def: 'am.666', count: 1, withSw: ['am.MMG'] }, { def: 'am.666', count: 1, withSw: ['am.BAZ44'] }, { def: 'am.666', count: 1 }]),
  stack('am', '3W2', [{ def: 'am.666', count: 1, withSw: ['am.MMG'] }, { def: 'am.666', count: 1, withSw: ['am.BAZ44'] }, { def: 'am.666', count: 1 }, { def: 'am.L81', count: 1 }]),
  stack('am', '3P7', [{ def: 'am.ton212', count: 1 }], moving),
  stack('am', '3R5', [{ def: 'am.346h', count: 3 }, { def: 'am.L91', count: 1 }]),
  stack('am', '3R6', [{ def: 'am.346h', count: 1 }, { def: 'am.L92', count: 1 }, { def: 'am.L91', count: 1 }, { def: 'am.L70', count: 1 }]),
  stack('am', '3Q8', [{ def: 'am.ton212', count: 1 }], moving),
  // SSR 3: the dm .50-cal HMG sets up as a Passenger in the Jeep (`aboard`); dm as the OB shows it (`dm`).
  { ...stack('am', '3S7', [{ def: 'am.Jeep', count: 1 }, { def: 'am.HMG50', count: 1 }], moving), dm: ['am.HMG50'], aboard: { defs: ['am.HMG50'], vehicle: 'am.Jeep' } },
  stack('am', '3R7', [{ def: 'am.M3ht', count: 1 }], moving),
];

export const ASL_CLASSIC_I: ScenarioDef = {
  id: 'asl-classic-i',
  ruleset: 'full-asl',
  service: { theatre: 'nw-europe', campaign: 'ardennes-alsace' },
  product: 'asl-classic',
  number: 'I',
  title: 'I Buchholz Station',
  place: 'Buchholz, Germany',
  date: '16 December 1944',
  history:
    'The original German opening for the Battle of the Bulge was somewhat subdued. German infantry, with little armor support, was to seize key road junctions early so the armored formations could quickly pass through and exploit a breakthrough. One such place was the town of Buchholz, which sat alongside an abandoned railroad. It was held by a company of American infantry who were lined up for chow outside the town when a company of the German 27th Fusilier Regiment came down the road. Neither side expected to find the other here, and there was a dramatic moment of mutual surprise as both sides scrambled to deploy.',
  aftermath:
    'The fighting opened about 0700, but neither side was able to gain a decisive advantage. Losses were given and taken; the battle would probably go to the first side to receive reinforcements. Suprisingly, it was the Americans who were reinforced first when both Company Kand a section of M-10 TDs arrived to bolster their position. The Germans promptly withdrew. Tactically, it was a draw with moderate casualties taken by both sides. Strategically, it was another of the small American victories that would add up to the German frustration in the early hours of the Battle of the Bulge.',
  victoryText:
    'The Americans win immediately by amassing ≥ 13 Casualty VP; the Germans win immediately by amassing ≥ 13 CVP or by exiting ≥ 9 VP off the south edge of Board 3 from either 3Q1 or 3Y1. Any other result is an American victory.',
  photo: { src: 'scenarios/asl-classic-i.jpg' },
  boards: [
    { board: '3', position: '0,0' },
    { board: '4', position: '0,1' },
  ],
  compass: TURNED,
  turns: 10,
  halfFinalTurn: false,
  month: 12,
  ec: 'moderate',
  weather: NO_WIND,
  firstSide: 'ge',
  simultaneousSetup: true,
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 2 },
    { side: 'am', name: 'American', nationality: 'am', elr: 3, san: 4 },
  ],
  forces: [...I_GE_FORCES, ...I_US_FORCES],
  victory: [
    { kind: 'eliminateCvp', side: 'am', cvp: 13, immediate: true },
    {
      kind: 'any',
      side: 'ge',
      immediate: true,
      of: [
        { kind: 'eliminateCvp', side: 'ge', cvp: 13, immediate: true },
        { kind: 'exitVp', side: 'ge', edge: 'S', hexes: ['3Q1', '3Y1'], vp: 9, immediate: true },
      ],
    },
  ],
  defaultWinner: 'am',
  ssr: [
    { module: 'weather-rule', text: EC_MODERATE },
    { module: 'setup-rule', text: 'All American vehicles start in Motion facing due east.' },
    { module: 'setup-rule', text: 'The dm .50-cal HMG must set up as a Passenger in the Jeep.' },
    // The Turn Record Chart's bracketed BPV (ASLRB A16, optional).
    { module: 'battlefield-integrity', params: { bpv: { am: 115, ge: 120 } }, part: true },
  ],
  balance: [
    { side: 'am', text: 'Increase the U.S. ELR to 4.', changes: [{ op: 'setElr', side: 'am', elr: 4 }] },
    { side: 'ge', text: 'Increase the German ELR to 4.', changes: [{ op: 'setElr', side: 'ge', elr: 4 }] },
  ],
};
