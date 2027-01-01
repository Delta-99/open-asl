import type { Catalog } from '..';

/**
 * The English text of the full ASL charts (src/panels/aslCharts), chapter-divider set E: the Chapter E divider
 * (Night, Interrogation, Weather, Air Support, Gliders) and the Chapter E tables printed in the rules beside it
 * (NVR Table, Subarctic Weather Chart, glider Landing drm, Ammo Replenishment).
 */
export const aslE = {
  /* Column and row headings shared by several tables. */
  'aslE.h.dr': 'dr',
  'aslE.h.DR': 'DR',
  'aslE.h.finalDr': 'Final dr',
  'aslE.h.finalDR': 'Final DR',
  'aslE.h.drm': 'drm',
  'aslE.h.DRM': 'DRM',
  'aslE.h.result': 'Result',
  'aslE.h.condition': 'Condition',
  'aslE.h.cause': 'Cause',

  /* E. Miscellaneous (E.3-E.6). */
  'aslE.sum.title': 'Chapter E basics',
  'aslE.sum.rldLead': 'Random Location DR:',
  'aslE.sum.rld':
    'a DR as per C1.31 (the SR final placement procedure) picks a random hex, normally measured from the Sniper counter. With the Sniper eliminated, measure from a hex both players agree is within six hexes of as many ATTACKER units as possible.',
  'aslE.sum.mstLead': 'Majority Squad Type:',
  'aslE.sum.mst':
    'an OB (before setup) or stack of mixed Personnel takes the type of its most numerous squad type (Prisoners included), each unit weighted by its US#. On a tie, the type least advantageous to the owner.',
  'aslE.sum.aerialLead': 'Aerial Range:',
  'aslE.sum.aerial':
    'range to/from an Aerial target is doubled (each hex counts as two). PBF/TPBF (including TH Cases E and L) NA; halved FP for Long Range Fire is allowed.',
  'aslE.sum.smokeLead': 'Aerial LOS Hindrances:',
  'aslE.sum.smoke':
    'Level 2 SMOKE Hinders Aerial attacks/Sighting TC only in the ground target’s/firer’s hex. Level 4 SMOKE (WP, and Blazes not Dispersed by a Mild Breeze, whatever their elevation) Hinders in that hex or adjacent to it in front of and along the LOS. SMOKE in the Aerial unit’s hex never Hinders.',

  /* E1.11 NVR Table. */
  'aslE.nvr.title': 'NVR Table (DYO)',
  'aslE.nvr.cloud': 'colored dr: Cloud Cover',
  'aslE.nvr.moon': 'white dr: Moon Phase',
  'aslE.nvr.none': 'None',
  'aslE.nvr.scattered': 'Scattered',
  'aslE.nvr.overcast': 'Overcast',
  'aslE.nvr.overcastNot': 'Overcast (not Overcast Weather; E3.5)',
  'aslE.nvr.full': 'Full',
  'aslE.nvr.half': 'Half',
  'aslE.nvr.noMoon': 'No Moon',
  'aslE.nvr.when':
    'Rolled before setup, after the Weather DR (E3). Colored drm +1 in Dec, Jan, Feb. Cloud Cover is automatically Overcast in Overcast/Falling Snow weather.',
  'aslE.nvr.modSub': 'NVR Modifier (Cloud Cover × Moon Phase)',
  'aslE.nvr.cloudHead': 'Cloud Cover',
  'aslE.nvr.modNote':
    'Add the NVR Modifier to 3 (to 6 with Ground/Deep Snow) for the Base NVR of the first Player Turn.',

  /* E1.12 NVR Change. */
  'aslE.nvrc.title': 'NVR Change',
  'aslE.nvrc.first': 'No change in the first Player Turn.',
  'aslE.nvrc.oneHex':
    'One hex, unless Scattered Clouds: then a subsequent Final dr ÷3 (FRU) with a Half Moon, ÷2 (FRU) with a Full Moon.',
  'aslE.nvrc.limits': 'Minimum NVR 0, maximum 6 [EXC: 2 and 9 with Ground/Deep Snow].',
  'aslE.nvrc.when':
    'Part of the Wind Change DR in each RPh after the opening one: colored dr 6, then the white dr:',
  'aslE.nvrc.lower': 'Lowers the Base NVR',
  'aslE.nvrc.four': 'No change [EXC: raises the Base NVR before the first Starshell/IR is placed]',
  'aslE.nvrc.raise': 'Raises the Base NVR',
  'aslE.nvrc.track': 'Keep the Base NVR on the 0-9 track of the Chapter K Scenario Aid Card.',

  /* E1.1-.15 Line of Sight. */
  'aslE.los.title': 'Line of Sight at Night',
  'aslE.los.fromDark': 'From a non-Illuminated Location to:',
  'aslE.los.withinNvr': 'Units within NVR (NVR halved [FRD] from a BU AFV)',
  'aslE.los.illum': 'Illuminated Locations',
  'aslE.los.vehicles': 'Moving vehicles within 1.5× NVR (FRU), or 2× if tracked',
  'aslE.los.flashBeyond': 'Gunflashes (treated as a concealed unit if beyond NVR)',
  'aslE.los.fromLit': 'From an Illuminated Location to:',
  'aslE.los.flash': 'Gunflashes (treated as a concealed unit)',

  /* E1.92-.93 Starshells/IR. */
  'aslE.star.title': 'Starshells / IR',
  'aslE.star.firstSub': 'First time (in the PFPh, MPh or DFPh) only if:',
  'aslE.star.losEnemy': 'LOS to an enemy unit',
  'aslE.star.vehicle':
    'A moving enemy vehicle within 16 hexes (with no friendly vehicles on board)',
  'aslE.star.gunflash': 'A friendly Gunflash',
  'aslE.star.ffe': 'An enemy FFE',
  'aslE.star.laterSub':
    'Later Player Turns, only at the start of [EXC: a leader may place Starshells at any time during the phase]:',
  'aslE.star.pfph': 'PFPh (ATTACKER)',
  'aslE.star.mph': 'MPh (DEFENDER Starshells)',
  'aslE.star.dfph': 'DFPh (DEFENDER IR)',
  'aslE.star.usageSub': 'Usage dr',
  'aslE.star.usageLeader': 'Leader / CE Armor Leader; mortar IR',
  'aslE.star.usageMmc': 'MMC, CE AFV crew',
  'aslE.star.placeSub': 'Placement methods',
  'aslE.star.place1': 'In the hex (Starshells only); drifts one hex.',
  'aslE.star.place2':
    'Along the LOS to a Known enemy unit (< 9 hexes away for a Starshell); drifts ½ dr (FRU).',
  'aslE.star.place3': 'At 3 hexes (a multiple of 6 hexes for IR); drifts a full dr.',
  'aslE.star.free':
    'A successful Starshell placement does not limit the placer’s actions, place a Gunflash or cost concealment, but does cost HIP/Cloaked status.',
  'aslE.star.ir': 'A successful IR placement uses the mortar’s entire ROF and places a Gunflash.',

  /* E1.16-.21 Defense. */
  'aslE.def.title': 'Night Defense',
  'aslE.def.sub': 'Scenario Defender:',
  'aslE.def.hip': '25% (FRU) of squad equivalents (incl. HS/Japanese crews) set up HIP.',
  'aslE.def.fort':
    'Fortifications set up HIP and stay so until their TEM is used, extra MP are paid to enter/exit them in enemy LOS, or an enemy unit enters the Location.',
  'aslE.def.smc': 'SMC/SW set up with an MMC are HIP.',
  'aslE.def.concealed': 'All units set up concealed.',
  'aslE.def.terrain': 'Concealment and HIP allowed in non-Concealment Terrain.',
  'aslE.def.dummy': 'One Dummy counter per squad equivalent (incl. HS/Japanese crews).',
  'aslE.def.nofom': 'All units start without Freedom of Movement.',

  /* E1.21 Freedom of Movement. */
  'aslE.fom.title': 'Freedom of Movement',
  'aslE.fom.sub': 'Gained if:',
  'aslE.fom.los': 'LOS to a Known enemy unit',
  'aslE.fom.attacked': 'Attacked by the enemy [EXC: OBA/Sniper]',
  'aslE.fom.smc':
    'Stacked with a Good Order SMC that has Freedom of Movement at the start of the unit’s MPh',
  'aslE.fom.elr':
    'Best leader’s dr < ELR at the start of the MPh (after any attack by the Scenario Attacker)',
  'aslE.fom.marker':
    'Units not yet free are marked No Move. Once gained, it lasts the whole scenario.',

  /* E1.5 Movement Phase. */
  'aslE.mph.title': 'Night Movement',
  'aslE.mph.mf': 'Cavalry/non-Cloaked Infantry pay 1 MF extra in Concealment Terrain.',
  'aslE.mph.mp': 'Vehicles pay 1 MP extra per hexside.',
  'aslE.mph.zero':
    'With NVR 0: Double Time, the Infantry road bonus (B3.4), Gallop and spending MP [EXC: to Stop] are NA.',
  'aslE.mph.falling': '+1 DRM to Falling DR.',
  'aslE.mph.lane': 'No Fire Lane beyond NVR; a special Fire Lane at a Bore Sighted Location.',
  'aslE.mph.recovery': '+1 Recovery drm.',

  /* E1.53; 1.55 Straying. */
  'aslE.stray.title': 'Straying',
  'aslE.stray.naSub': 'Straying NA if:',
  'aslE.stray.losKnown': 'LOS to a Known enemy unit, or to a Beach/Ocean hex',
  'aslE.stray.road':
    'On or ADJACENT to a road, gully, stream, path, river bank, or an Illuminated Location',
  'aslE.stray.sameHex': 'Moving within the same hex; entering a sewer/tunnel',
  'aslE.stray.cave': 'IN a cave/cave complex',
  'aslE.stray.drSub': 'Movement DR: colored dr 6 and white dr',
  'aslE.stray.stealthy': 'Stealthy unit strays',
  'aslE.stray.normal': 'Normal unit strays',
  'aslE.stray.lax': 'Lax unit strays',
  'aslE.stray.direction':
    'A subsequent Straying DR’s colored dr gives the direction; Jitter Fire on doubles after the first attack.',
  'aslE.stray.far': 'The unit moves “as far as possible”.',
  'aslE.stray.tiSub': 'It becomes TI if:',
  'aslE.stray.tiMove': 'It cannot move one hex without Double Time, Minimum Move or ESB',
  'aslE.stray.tiNext':
    'The next Location would need climbing, a stairwell, fording, scaling or swimming; moving closer to a Known enemy unit; going offboard; entering an Illuminated Location; or an Aerosan Wreck Check',
  'aslE.stray.tiBeach': 'It gains a LOS to a Beach/Ocean hex',
  'aslE.stray.tiCounter': 'A TI unit may not Advance, move or fire; CC +1/−1.',

  /* E1.55 Jitter Fire. */
  'aslE.jitter.title': 'Jitter Fire: Straying DR doubles',
  'aslE.jitter.doubles': 'Doubles DR',
  'aslE.jitter.r2': 'Closest DEFENDER Jitter Fires',
  'aslE.jitter.r4': 'Closest DEFENDER Jitter Fires unless Stealthy',
  'aslE.jitter.r6': 'Closest DEFENDER Jitter Fires unless Stealthy or Normal',
  'aslE.jitter.r8': 'Moving unit(s) Jitter Fire unless Cloaked, Stealthy or Normal',
  'aslE.jitter.r10': 'Moving unit(s) Jitter Fire unless Cloaked or Stealthy',
  'aslE.jitter.r12': 'Moving unit(s) Jitter Fire',

  /* E1.54 Routing. */
  'aslE.rout.title': 'Night Rout',
  'aslE.rout.dm': 'DM until an Original Rally DR ≤ Morale.',
  'aslE.rout.fail': 'No elimination for Failure to Rout.',
  'aslE.rout.crawl': 'Low Crawl only (toward any terrain type).',
  'aslE.rout.adj': 'May Low Crawl ADJACENT to (but not toward) a Known enemy unit.',

  /* E1.7-.88 Combat. */
  'aslE.combat.title': 'Night Combat',
  'aslE.combat.fg': 'Multi-Location FG NA.',
  'aslE.combat.acq': 'Acquisition in Illuminated Locations only.',
  'aslE.combat.lv':
    '+1 Night LV Hindrance [EXC: NA with HA TEM, or target terrain ≥ 1 level higher than the firer].',
  'aslE.combat.flashSub': 'A Gunflash is placed in any Location where:',
  'aslE.combat.fires': 'A unit fires [EXC: a MOL/PIAT does not leave one in its own Location]',
  'aslE.combat.melee': 'A Melee exists',
  'aslE.combat.mine': 'A unit is broken/Immobilized/Reduced/eliminated by a mine attack',
  'aslE.combat.molft': 'A Location is attacked by MOL/FT',
  'aslE.combat.dc': 'A DC detonates',
  'aslE.combat.atmm': 'An ATMM damages a vehicle',
  'aslE.combat.ffe': 'In an HE FFE Blast Area (the SR can be seen by the Observer only)',

  /* E1.3-.43 Concealment/Cloaking. */
  'aslE.conc.title': 'Night Concealment / Cloaking',
  'aslE.conc.gainSub': 'Concealment gain:',
  'aslE.conc.gain': 'Automatic where a dr would be needed by day.',
  'aslE.conc.lossSub': 'Concealment loss:',
  'aslE.conc.nonAssault':
    'Non-Assault Movement: only when entering an Illuminated Location or an enemy unit’s Location.',
  'aslE.conc.assault': 'Assault Movement: only when entering an enemy unit’s Location.',
  'aslE.conc.firing': 'Firing: only when in an Illuminated Location or within enemy NVR.',
  'aslE.conc.cloakSub': 'Cloaking:',
  'aslE.conc.one': 'One Cloaking counter per squad equivalent (incl. HS/Japanese crews).',
  'aslE.conc.six': 'Six MF; road or ski bonus only; no Double Time.',
  'aslE.conc.noExtra': 'No extra MF costs for Concealment Terrain.',
  'aslE.conc.lostSub': 'Cloaking lost:',
  'aslE.conc.asConc': 'As for concealment.',
  'aslE.conc.attack': 'On making an attack [EXC: a successful Ambush].',
  'aslE.conc.star': 'On successfully placing a Starshell.',
  'aslE.conc.sniper':
    'On suffering a Sniper attack (all its units are placed onboard unconcealed).',

  /* E1.77, E1.76, E1.94. */
  'aslE.cc.title': 'Night Close Combat',
  'aslE.cc.text':
    'The ATTACKER gains Ambush with a dr 2 less than the DEFENDER’s, in non-Illuminated Locations.',
  'aslE.mistaken.title': 'Mistaken Fire',
  'aslE.mistaken.san': 'SAN 2 greater than printed.',
  'aslE.mistaken.mg': 'Using a captured MG causes an automatic SAN dr.',
  'aslE.fires.title': 'Fires at Night',
  'aslE.fires.flameLead': 'Flame:',
  'aslE.fires.flame': 'Illuminates its own Location.',
  'aslE.fires.blazeLead': 'Blaze:',
  'aslE.fires.blaze': 'its Illuminated Zone is 2× its number of blazing levels.',

  /* E1.23 Recon drm. */
  'aslE.recon.title': 'Recon drm',
  'aslE.recon.brit': 'British, Partisans, Russians, Japanese, Finns',
  'aslE.recon.stealthy': 'Stealthy',
  'aslE.recon.ger': 'Germans, U.S.',
  'aslE.recon.other': 'All other nationalities',
  'aslE.recon.lax': 'Lax',

  /* E2.2 Interrogation. */
  'aslE.interr.title': 'Interrogation Table',
  'aslE.interr.none': 'No Effect',
  'aslE.interr.concealed': 'Concealed Unit(s) Revealed',
  'aslE.interr.hip': 'HIP unit(s) Revealed*',
  'aslE.interr.fort': 'Hidden Fortification(s) Revealed*',
  'aslE.interr.comp': 'Defenses Compromised',
  'aslE.interr.inexp': 'Prisoner is Inexperienced',
  'aslE.interr.squad': 'Prisoner is a squad',
  'aslE.interr.smc': 'Prisoner is an SMC',
  'aslE.interr.heroic': 'Prisoner’s Heroic DRM',
  'aslE.interr.elite': 'Prisoner is Elite',
  'aslE.interr.guard': 'Guard is Inexperienced',
  'aslE.interr.drmSub': 'Cumulative DRM',
  'aslE.interr.note':
    '* If not applicable, take any result with a higher Final DR. Between equidistant qualifying hexes the interrogated player chooses which to reveal. Automatic Right of Inspection (A12.16), regardless of LOS, of any non-concealed unit(s).',

  /* E2.42 Information. */
  'aslE.info.title': 'Information Table',
  'aslE.info.comp': 'Defenses Compromised (E2.24)',
  'aslE.info.fort': 'Hidden Fortification(s) Revealed* (E2.23)',
  'aslE.info.hip': 'HIP Unit(s) Revealed* (E2.22)',
  'aslE.info.conc': 'Concealed Unit(s) Revealed* (E2.21)',
  'aslE.info.false': 'False Information: the affected unit(s) are TI',
  'aslE.info.note':
    '* If not applicable, take any result with a higher Final dr, up to 6. Right of Inspection (A12.16) applies regardless of LOS. Friendly Country: −1 drm; Hostile: +1 drm.',

  /* E3 weather. */
  'aslE.w.marMay': 'Mar, Apr, May',
  'aslE.w.junAug': 'Jun, Jul, Aug',
  'aslE.w.sepNov': 'Sep, Oct, Nov',
  'aslE.w.decFeb': 'Dec, Jan, Feb',
  'aslE.w.decMarStar': 'Dec, Jan, Feb, Mar*',
  'aslE.w.aprJun': 'Apr, May, Jun',
  'aslE.w.julSep': 'Jul, Aug, Sep',
  'aslE.w.octNov': 'Oct, Nov',
  'aslE.w.clear': 'Clear',
  'aslE.w.clearGusty': 'Clear & Gusty',
  'aslE.w.overcast': 'Overcast',
  'aslE.w.overcast2': 'Overcast**',
  'aslE.w.gusty': 'Gusty',
  'aslE.w.mud': 'Mud',
  'aslE.w.mudOvercast': 'Mud & Overcast',
  'aslE.w.fogMist': 'Fog/Mist',
  'aslE.w.fogMistDagger': 'Fog/Mist†',
  'aslE.w.mist': 'Mist',
  'aslE.w.snow': 'Snow',
  'aslE.w.snowStar': 'Snow*',
  'aslE.w.fallingSnow': 'Falling Snow',
  'aslE.w.groundSnow': 'Ground Snow',
  'aslE.w.groundFalling': 'Ground Snow & Falling Snow',
  'aslE.w.groundGusty': 'Ground Snow & Gusty',
  'aslE.w.groundDrifts': 'Ground Snow & Drifts',
  'aslE.w.deepSnow': 'Deep Snow',
  'aslE.w.deepFalling': 'Deep Snow & Falling Snow',
  'aslE.w.deepDrifts': 'Deep Snow & Drifts',
  'aslE.w.extreme': 'Extreme Winter (make another dr; see E3.74)',
  'aslE.temp.title': 'DYO Temperate Weather Chart',
  'aslE.temp.note': '* March & November only; otherwise treat as Overcast.',
  'aslE.sub.title': 'Subarctic Weather Chart',
  'aslE.sub.where':
    'Used instead of the DYO Temperate Weather Chart in Finland and in the Soviet Union between Leningrad and Murmansk.',
  'aslE.sub.star':
    '* Dec-Feb: after a Ground/Deep Snow result make another dr; on a dr ≥ 4 Extreme Winter (E3.74) is also in effect.',
  'aslE.sub.star2': '** Apr, Nov: Ground Snow instead of Overcast.',
  'aslE.sub.dagger': '† Make a dr per E3.3.',
  'aslE.snow.title': 'DYO Snow Chart',
  'aslE.snow.drm': 'drm: Dec-Feb +1; Mar, Nov −1.',

  /* E3.3 Fog/Mist. */
  'aslE.fog.title': 'Fog / Mist',
  'aslE.fog.mistMist': 'Mist (E3.32)',
  'aslE.fog.fog': 'Fog (E3.31)',
  'aslE.fog.moist': 'EC are automatically Moist in a scenario with Fog or Mist.',
  'aslE.fog.levelSub': 'Fog Level',
  'aslE.fog.level': 'Level Affected',
  'aslE.fog.lm1': 'Level −1 and lower',
  'aslE.fog.l0': 'Level 0 and lower',
  'aslE.fog.l1': 'Level 1 and lower',
  'aslE.fog.l2': 'Level 2 and lower',
  'aslE.fog.l3': 'Level 3 and lower',
  'aslE.fog.l4': 'Level 4 and lower',
  'aslE.fog.display':
    'Mark the Fog levels with SMOKE counters on the Fog Display Chart of the Scenario Aid Card.',
  'aslE.fog.densitySub': 'Fog Density: inherent SMOKE DRM per hex',
  'aslE.fog.perHex': 'per Hex',
  'aslE.fog.wind':
    'Fog decreases one level per Game Turn with a Mild Breeze, one level per Player Turn with Heavy Winds (Scenario Aid Card).',

  /* Wind Change DR Summary (Scenario Aid Card). */
  'aslE.wind.title': 'Wind Change DR Summary',
  'aslE.wind.nvr': 'colored dr 6 = NVR Change (E1.12)',
  'aslE.wind.r2': 'Wind Change (B25.65)',
  'aslE.wind.r3': 'Hostile-Country Attacker Information (E2.4)',
  'aslE.wind.rLe3': 'Rain/Falling Snow stops (E3.51, .71)',
  'aslE.wind.r4': 'Friendly-Country Attacker Information (E2.4)',
  'aslE.wind.rGe10a': 'Gusts occur if Gusty (E3.4)',
  'aslE.wind.rGe10b': 'Rain/Falling Snow starts or increases (E3.51, .71)',
  'aslE.wind.r12': 'Gusts; Burning Building(s) Collapse (B25.66)',

  /* H1.531 Air Support Availability. */
  'aslE.air.title': 'Air Support Availability Table',
  'aslE.air.german': 'German†',
  'aslE.air.russian': 'Russian',
  'aslE.air.us': 'U.S.',
  'aslE.air.british': 'British@',
  'aslE.air.italian': 'Italian††',
  'aslE.air.japanese': 'Japanese',
  'aslE.air.france': 'France**',
  'aslE.air.gmd': 'G.M.D.^',
  'aslE.air.finland': 'Finland@@',
  'aslE.air.nDagger':
    '† If the German player in a pre-1944 scenario rolls < the exponent, he receives one or more Stuka Dive Bombers; if he rolls equal to the exponent, one or more FB. Axis Minor Air Support Availability Number is always two less than German.††',
  'aslE.air.nStar': '* The Air Support Availability Number vs Russians is one higher.',
  'aslE.air.nAt':
    '@ Includes Commonwealth, Free French, and forces of other conquered countries fighting with British backing.',
  'aslE.air.nStar2':
    '** Includes France through June 1940, other Allied Minor Countries, and Vichy France.',
  'aslE.air.nDagger2':
    '†† An Italian or Axis Minor bomb availability dr of 1 in a 1942-43 scenario gives Stuka aircraft, not FB.',
  'aslE.air.nCaret':
    '^ G.M.D. may purchase Observation Planes (H1.532) only for OBA ≥ 100mm and only in scenarios set in 1944-45; otherwise they use Air Support normally [EXC: Napalm G18.831]. The Red Chinese may not purchase Air Support.',
  'aslE.air.nAtAt':
    '@@ Finnish Air Support is always 1939 FB [EXC: the 1944 exponent applies only June-August vs Russians; a bomb availability dr of 1 or 2 gives a German 1942 Stuka DB with bombs, 3 a German 1944 FB with bombs, 4 a German 1944 FB with no bombs, otherwise a Finnish 1939 FB with no bombs].',

  /* E7.22-.221 Dogfight. */
  'aslE.dog.title': 'Dogfight DR Summary',
  'aslE.dog.elim': 'Eliminates the target',
  'aslE.dog.damage': 'Damages the target',
  'aslE.dog.recall': 'Target has the Recall option',
  'aslE.dog.stukaSub': 'Original 11* vs a Stuka: Rear Gunner',
  'aslE.dog.fbElim': 'FB Eliminated',
  'aslE.dog.fbDamaged': 'FB Damaged',
  'aslE.dog.drmSub': 'Dogfight DRM',
  'aslE.dog.stuka': 'Firer is a Stuka',
  'aslE.dog.bombs': 'Firer has bombs',
  'aslE.dog.damaged': 'Firer is Damaged',
  'aslE.dog.tDamaged': 'Target is Damaged',
  'aslE.dog.notFb': 'Target is not a FB',
  'aslE.dog.tBombs': 'Target has bombs',

  /* E7.3 Sighting TC DRM. */
  'aslE.sight.title': 'Sighting TC DRM',
  'aslE.sight.smoke': 'SMOKE Hindrance DRM as per E.6',
  'aslE.sight.building': 'Target is in building/woods/rubble/orchard (in season)',
  'aslE.sight.light': 'Target is in Light Woods',
  'aslE.sight.brush': 'Target is in brush, grain, marsh, crag, graveyard',
  'aslE.sight.friend':
    'Target is within four hexes of a non-HIP vehicle/MMC friendly to, and in the LOS of, the aircraft',
  'aslE.sight.mist': 'Mist/Dust/Heat Haze (regardless of the Aerial Range)',
  'aslE.sight.vehicle': 'Target is vehicular, or a boat in water',
  'aslE.sight.moved':
    'Target has entered a new hex/used VBM/been in Motion during this Player Turn*',
  'aslE.sight.movedNote':
    '* Dashing, or movement wholly inside a building/trench/pillbox, does not count.',
  'aslE.sight.convoy': 'Target is part of a Convoy or Column',
  'aslE.sight.attacked': 'Target has been attacked by a friendly plane this Player Turn',
  'aslE.sight.exposed': 'Target is not entirely concealed/HIP',

  /* E8.22 Glider landing. */
  'aslE.land.title': 'Glider Landing colored drm',
  'aslE.land.need':
    'Land in the final ILH on a Final colored dr ≤ 1. Otherwise it misses by one hex per number > 1: long if the white dr ≥ 4, short if ≤ 3.',
  'aslE.land.clear':
    'Per consecutive hex along the Avenue of Approach clear of an Obstacle ≥ one level above the ILH’s Base Level (none such may lie between them and the ILH; Half-Level Obstacles and SMOKE do not count)',
  'aslE.land.obstacle':
    'Per full level above the ILH’s Base Level of the highest Obstacle in the Avenue of Approach',

  /* E8.23 Glider crash. */
  'aslE.crash.title': 'Glider Crash dr',
  'aslE.crash.damaged': 'Damaged',
  'aslE.crash.elim': 'Eliminated',
  'aslE.crash.p1':
    'Not landing in the final ILH; glider is Damaged; night landing; landing during Gusts; landing in shellholes, trench, hedge†, marsh, fordable river, Crest Line†, or a Location with a vehicle@/wreck@/previously-landed glider@',
  'aslE.crash.p2': 'Landing in orchard, stone wall†, graveyard, bocage†, Depression, roadblock†',
  'aslE.crash.p3':
    'Landing in woods, building/rubble, bridge, crag, cliff†, or a Blind Hex* as set by the Avenue of Approach',
  'aslE.crash.at': '@ +1 maximum in all.',
  'aslE.crash.star': '* Bocage does not create a Blind Hex.',
  'aslE.crash.dagger': '† Only if the glider crossed that hexside.',
  'aslE.crash.body':
    'E8.23 adds terrain of other theaters: +1 sangar, cactus hedge, huts, rice paddy (across a bank hexside), panji (across a Covered hexside), vineyard; +2 cactus patch, olive grove, palm trees, Rail Car, debris; +3 jungle, bamboo; +4 Swamp.',

  /* E10.3 Ammo Replenishment. */
  'aslE.ammo.title': 'Ammo Replenishment Table',
  'aslE.ammo.turns': 'Complete Game Turns to Replenish',
  'aslE.ammo.note':
    'The armed vehicle and its Ammo Vehicle are TI in the same or Accessible Location(s); the armed vehicle stays CE throughout.',
} as const satisfies Catalog;
