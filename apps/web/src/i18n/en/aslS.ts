import type { Catalog } from '..';

/** The English text of the full ASL charts (src/panels/aslCharts): the Advanced Sequence of Play. */
export const aslS = {
  'aslS.intro.title': 'Advanced Sequence of Play (rev.)',
  'aslS.intro.parts':
    'Each phase splits into START, DURING and END, each made of numbered Steps. The letter after a Step number names who acts: A the ATTACKER, D the DEFENDER, B both.',
  'aslS.intro.order':
    'The ASOP is the official order of actions, even where the rules give none (e.g. units that start the MPh berserk move before non-berserk ones, Steps 3.21A–3.22A). Tolerate inconsequential slips in the spirit of good sportsmanship.',
  'aslS.intro.conflict':
    'Where the body of the rules orders actions differently, the ASOP takes precedence. Actions in one Step go in any order unless stated; if they conflict, the ATTACKER goes first.',
  'aslS.intro.exclusive':
    'Mutually exclusive actions may share a Step though one unit cannot do both, and many normal restrictions go unmentioned: the normal rules for those actions still apply.',
  'aslS.intro.sniper': 'Sniper attacks/checks are possible during this phase.',
  'aslS.a3.title': 'Sequence of Play',
  'aslS.a3.phase': 'Phase',
  'aslS.a3.dual': 'Dual Player Participation',
  'aslS.a3.rph': 'Rally Phase (RPh)',
  'aslS.a3.pfph': 'Prep Fire Phase (PFPh)',
  'aslS.a3.mph': 'Movement Phase (MPh)',
  'aslS.a3.dff': 'Defensive First Fire',
  'aslS.a3.dfph': 'Defensive Fire Phase (DFPh)',
  'aslS.a3.dfinal': 'Defensive Final Fire',
  'aslS.a3.afph': 'Advancing Fire Phase (AFPh)',
  'aslS.a3.rtph': 'Rout Phase (RtPh)',
  'aslS.a3.aph': 'Advance Phase (APh)',
  'aslS.a3.ccph': 'Close Combat Phase (CCPh)',
  'aslS.a3.san': '* SAN are applicable. ✓ Dual Player Participation Phase: both players take part.',
  'aslS.pre.title': 'Pre-Game Sequence',
  'aslS.pre.n':
    'Follow in the order given; not all items apply to every scenario. Items led DYO apply only to a DYO scenario. Where the body of the rules orders things differently, this Sequence takes precedence, except in a CG Refit Phase. Items marked ‡ are repeated by the second side.',
  'aslS.pre.g01':
    'Agree which optional or house rules are in effect (Incremental IFT and the like).',
  'aslS.pre.g02': 'Determine who plays each side.',
  'aslS.pre.g03':
    'Set up the mapboard(s) and any overlays [EXC: in a DYO scenario, not the OCEAN overlays yet].',
  'aslS.pre.g04': 'Determine Weather: Temperate, Arid, Tropical, or by the module’s own table.',
  'aslS.pre.g05':
    'Ascertain Stream/River depth and River current; see also Marsh water depth (and Tropical weather, if DYO).',
  'aslS.pre.g06': 'Determine Jungle type.',
  'aslS.pre.g07': 'Determine Rice Paddy state.',
  'aslS.pre.g08': 'Check whether a Reef exists.',
  'aslS.pre.g09': 'Determine Beach Slope, if applicable.',
  'aslS.pre.g10': 'Determine Beach Width, if applicable.',
  'aslS.pre.g11': 'Check for purchase restrictions and BPV alterations.',
  'aslS.pre.g12': 'Make DYO purchases.',
  'aslS.pre.g13': 'Calculate the Battlefield Integrity Base.',
  'aslS.pre.g14': 'Choose Commissar(s) if/as allowed.',
  'aslS.pre.g15':
    'Ascertain the special limitations and capabilities of all units and Guns (National Capabilities Chart; Vehicle/Ordnance Listings and Notes).',
  'aslS.pre.g16': 'Assign armor leaders.',
  'aslS.pre.g17': 'Set up all OCEAN overlays.',
  'aslS.pre.g18':
    'Check for all other terrain changes and conditions, and implement them if/as required.',
  'aslS.pre.g19': 'Assemble all OBA Draw Piles.',
  'aslS.pre.g20':
    'Record all Pre-Registered hexes, Offboard Observer hexes [EXC: Aerial; Shipboard], Barrage Blast-Area hexes and Aiming Hexes.',
  'aslS.pre.g21':
    'Record each paratrooper Wing’s Drop Point and the single hexgrain direction that applies to all wings.',
  'aslS.pre.g22': 'Determine Time of Day, if applicable.',
  'aslS.pre.g23': 'Determine Base NVR and Cloud Cover, if applicable.',
  'aslS.pre.g24': 'Determine EC.',
  'aslS.pre.g25': 'The first side (or the side defending the beach) begins setup.',
  'aslS.pre.g26': 'Deploy squad(s) if/as allowed.',
  'aslS.pre.g27':
    'Ascertain setup limits: offboard, dm SW, Half-Hexes, stacking, “?”, Crest, HD, Guns, Motion, Seaborne Assaults, Reserves, and the rules of each Fortification type.',
  'aslS.pre.g28':
    'Employ HIP if/as allowed: HS equivalents, Fortifications, Emplaced Guns, Mines (Daisy Chain, Known, as Beach Obstacles), Field Phones, the Scenario Defender at night, Trip Flares, Japanese (T-H Hero, A-T Set DC), CCSS.',
  'aslS.pre.g29':
    'The Scenario Defender records all allowed Bore Sighting [EXC: NA in RB and in KGP, per their CG SSR].',
  'aslS.pre.g30': 'Attempt any HD Maneuver(s).',
  'aslS.pre.g31': 'May claim Wall Advantage.',
  'aslS.pre.g32': 'Note special DD tank/amphibian setup abilities.',
  'aslS.pre.g33': 'The Scenario Defender places No Move counters.',
  'aslS.pre.g34': 'The Scenario Attacker employs Cloaking [EXC: either or both sides, in RB].',
  'aslS.pre.g35': 'If the Chinese side, record its G18.6 berserk volunteer squads.',
  'aslS.pre.g36': 'The first side (or the side defending the beach) completes setup.',
  'aslS.pre.g37': 'The Scenario Attacker makes one Recon dr, if allowed.',
  'aslS.pre.g38': 'Make all allowed DYO UDT dr.',
  'aslS.pre.g39': 'Determine Tide, if applicable.',
  'aslS.pre.g40': 'Determine Surf, if applicable.',
  'aslS.pre.g41': 'The second side begins setup, repeating every item marked ‡.',
  'aslS.pre.g42': 'The second side completes setup.',
  'aslS.pre.g43': 'Record all allowed NOBA Ocean hexes.',
  'aslS.pre.g44': 'Make all allowed non-DYO UDT dr.',
  'aslS.pre.g45': 'Determine Wind Force and Direction.',
  'aslS.pre.g46': 'Determine Fog Level and Density, if applicable.',
  'aslS.pre.g47': 'Determine Dust Density, if applicable.',
  'aslS.pre.g48':
    'Reveal hidden Fortifications as LOS and range determine [EXC: night; PTO terrain], then place “?” if/as allowed.',
  'aslS.pre.g49': 'Set up Sniper counters, DEFENDER first.',
  'aslS.pre.g50': 'Conduct all allowed Bombardments.',
  'aslS.pre.g51':
    'The Scenario Attacker determines Creeping Barrage timing, if applicable, then conducts all “pre-Game Turns” if/as required.',
  'aslS.pre.g52': 'Begin the RPh of the first Player Turn.',
  'aslS.rph.title': '1. Rally Phase',
  'aslS.rph.one':
    'Only one action (attempt) per unit per RPh [EXC: repairing more than one SW/Gun; a leader rallying more than one unit; Recovery is not an action by a broken unit].',
  'aslS.rph.s1': '1.1 Start of RPh',
  'aslS.rph.s111':
    'Roll for any provisional (SSR) reinforcements, Air Support included. Set up offboard all forces due to enter this Player Turn (DD tanks, Cloaking, Gliders, Parachutes, LC).',
  'aslS.rph.s112':
    'Check for Wind Change (with Blazing building collapse, NVR change, Civilian Interrogation, Fog Level, Rain/Falling-Snow intensity, Dust, Heavy Surf; if DYO, also the Tropical weather footnotes). During Gusts, remove Vehicle Dust and Dispersed SMOKE, then flip the remaining SMOKE to its Dispersed side [EXC to both: SMOKE in a cave].',
  'aslS.rph.s113':
    'May Recombine Good Order HS if a Good Order leader is present, and/or Unarmed/Guard/Finn/Carrier HS without a leader. May place/remove Animal Pack counters in the Game Turn’s first RPh (Pack-TI). May (un)load Animal Pack Guns if halfway through the (Un)packing Period.',
  'aslS.rph.s114': 'May attempt to Recover SW/Gun(s) in the same Location (Ski-use dr).',
  'aslS.rph.s2': '1.2 During RPh',
  'aslS.rph.s121':
    'May (attempt to) Deploy Good Order squads if a Good Order leader is present, and/or Unarmed/Guard/Finn/Carrier HS/U.S.M.C. 7-6-8 without a leader. Infantry MMC may attempt to Scrounge abandoned vehicles or non-burning wrecks; place Scrounged and TI markers.',
  'aslS.rph.s122':
    'May attempt to repair SW/Gun(s)/vehicular armament. May Transfer SW/Gun(s)/Prisoner(s) (Ski-use dr).',
  'aslS.rph.s123':
    'May attempt to Rally broken units; those with a Commissar or Japanese leader that fail to Rally are replaced or eliminated. The first ATTACKER MMC Rally attempt (the first two, under some CG SSR) may be a Self-Rally/Field Promotion.',
  'aslS.rph.s124':
    'Determine each Para Wing’s final Drop Point, then place all Sticks (Parachutes) onboard in Aerial Locations.',
  'aslS.rph.s3': '1.3 End of RPh',
  'aslS.rph.s131':
    'Roll for Shocked/UK AFV recuperation; remove or flip the marker/AFV as appropriate. May/must remove DM markers from eligible broken units.',
  'aslS.rph.s132': 'May claim Wall Advantage (ATTACKER first).',
  'aslS.pfph.title': '2. Prep Fire Phase †',
  'aslS.pfph.s1': '2.1 Start of PFPh',
  'aslS.pfph.s211':
    'Remove his Dispersed SMOKE (checking for Napalm terrain Blaze/weapon destruction), then flip his SMOKE to its Dispersed side. Leaders/MMC/CE AFV may attempt to fire Starshell(s). Check for Vehicle Dust removal.',
  'aslS.pfph.s212':
    'May fire ordnance SMOKE or MTR IR, after designating a Spotter if necessary; resolve ensuing WP NMC. May fire MOL Projector(s). Check for ensuing Flame. Place Prep Fire or Gunflash counters as required.',
  'aslS.radio':
    'May attempt Radio Contact if necessary. If successful, may (must, for FFE:C) attempt (a Sighting TC and) Battery Access; if that succeeds, may place an AR and either an SR or a Pre-Registered FFE/IR, or must place a rocket AR and FFE, or remove or replace an FFE:C.',
  'aslS.pfph.s214':
    'May (must, for a Creeping Barrage FFE) Correct/Convert or Cancel an SR/FFE [EXC: rocket Correction is NA].',
  'aslS.pfph.s215':
    'May place OBA SMOKE/IR, resolving ensuing WP NMC and checking for ensuing Flame. Then resolve HE FFE, checking for shellhole/Flame/rubble creation, wire/roadblock/pillbox removal, minefield/panji removal or reduction, and sangar/trip flare elimination. Check for Column Disbandment and Reverse Slopes.',
  'aslS.pfph.s2': '2.2 During PFPh',
  'aslS.pfph.s221':
    'Infantry MMC may become TI and either Mop Up (Casualties) or attempt to entrench (Labor counter if unsuccessful). Infantry may make Kindling Attempts (an MMC needs a leader who passes an NTC); place a Prep Fire counter on each unit involved.',
  'aslS.pfph.s222':
    'May designate Spotters for MTRs that had no original Spotter. May fire non-Aerial, non-TI Good Order units and manned, functioning weapons (Heavy AA fire), placing Prep Fire or Gunflash counters as required; both sides resolve the attacks. Infantry/Cavalry may declare Opportunity Fire (Bounding Fire counter). A leader (or MMC/CE AFV, if no Starshell/IR has been fired in any previous Player Turn) may attempt to fire a Starshell. May destroy/malfunction/dismantle/reassemble SW/Gun(s).',
  'aslS.limber': 'May (un)limber Gun(s); unlimbering makes the Gun and its crew TI.',
  'aslS.pfph.s3': '2.3 End of PFPh',
  'aslS.ca':
    'May change the CA of Gun(s) now able to fire without using Intensive Fire. May designate/cancel AA mode of weapon(s) that can/do change CA thus.',
  'aslS.mph.title': '3. Movement Phase †',
  'aslS.mph.n':
    'The MPh runs on two levels: THE MPh, and each moving unit’s (or stack’s) own MPh, with its own START, DURING and END, usually followed by the START of the next unit’s MPh. All units that start THE MPh berserk complete their MPh before any non-berserk unit starts ITS MPh, and all non-berserk units that start on the ground (non-Aerial) complete theirs before any Glider/Parachute starts.',
  'aslS.mph.s1': '3.1 Start of THE MPh',
  'aslS.mph.s311': 'May designate a new mortar Spotter for one eliminated or not in Good Order.',
  'aslS.mph.s312': 'Leaders/MMC/CE AFV may attempt to fire Starshell(s).',
  'aslS.mph.s313': 'Place all Gliders onboard in their ILH, blue side up (in Aerial Locations).',
  'aslS.mph.s2': '3.2 Start of ITS MPh',
  'aslS.mph.s321':
    'Prepare to move any berserk unit/stack required to charge; then go to 3.31A [EXC: if no such berserk unit can charge, go to 3.22A].',
  'aslS.mph.s322':
    'Prepare to move any Good Order/Mobile ground unit/stack not marked with a Prep Fire, Bounding Fire or TI counter [EXC: pinned Infantry]. May drop possession of SW/Gun(s). The Scenario Defender’s best leader may make a Freedom of Movement dr. Make Movement/Straying DR if necessary. Infantry may declare Double Time for two extra MF (CX counter), or Assault Movement, Dash, Sewer entry or Climbing. Infantry/Cavalry may declare Human Wave (Banzai Charge if Japanese) or Swimming movement. G18.6 volunteer Infantry may declare berserk status. Cavalry (or a Wagon) may declare Gallop for 8 (or 4) extra MF unless the Cavalry/Horse (or Wagon) is CX. Remove a vehicle’s Motion counter if it will expend MP/MF. Check Column/Convoy/Platoon movement status. An onboard radioless AFV that will use non-Platoon movement takes an NTC unless Recalled. A Flail tank declares a TB creation attempt in a minefield hex it will enter. A Boat/non-Aground LC in Heavy Surf makes any required (un)Beaching DR. A crew abandons or enters its vehicle. Lastly, go to 3.32A [EXC: if no ground unit can/wishes to declare/conduct any 3.32A action, go to 3.23A if an Aerial Glider/Parachute exists, or to 3.5 otherwise].',
  'aslS.mph.s323':
    'Prepare to conduct Glider/Parachute movement; go to 3.37D [EXC: if no Aerial Glider exists, go to 3.34A].',
  'aslS.mph.s3': '3.3 During ITS MPh',
  'aslS.mph.s331': 'A berserk unit charges if so required; then go to 3.35D.',
  'aslS.mph.s332':
    'May move that non-TI Good Order/Mobile ground unit/stack (or must charge with that voluntarily berserk G18.6 one), after any required Sewer dr, Mechanical Reliability DR (Stall), Bog Removal DR and/or Movement/Straying DR. May conduct Infantry OVR. Infantry may declare Double Time for one extra MF (CX counter) and/or make a Manhandling DR (the pushing unit and Gun/Boat become TI; Labor counter if unsuccessful). Infantry may Place or Set DC (roll US#). Personnel (and the like, for LC) may mount/dismount a horse or vehicle. Personnel may attempt SW/Gun Recovery (Ski-use dr) and/or drop possession of SW/Gun(s)/Prisoner(s). May declare an attempt to Clear rubble, wire or mines, Set DC, or Clear a roadblock, Path, Panji Covered hexside or non-Factory Debris (the unit becomes TI). May attempt to Clear Flame (the unit becomes TI; Labor counter if unsuccessful). May hook up a Gun (Gun, Personnel and vehicle become TI) or unhook one (Gun and Infantry become TI). May attempt to place SMOKE Grenades or use a Smoke Dispenser; resolve ensuing WP NMC and check for ensuing Flame. May claim Wall Advantage. A Japanese Infantry squad/HS within 8 MF and in LOS of an enemy AFV may attempt to create a T-H Hero (DC Hero). Cavalry may declare Gallop (4 extra MF) unless the Horse is CX, and may declare a Charge while ≥ 3 hexes from and in LOS of the target (resolved in the target Location). Make Bog DR as required. A Recalled vehicle must (attempt to) exit [EXC: the Seaborne Assaulting/Evacuating side]. A vehicle may use Bounding First Fire, declare Wreck Removal, attempt ESB or an HD Maneuver, and/or place or remove a CE counter. May conduct Armored Assault. A Wagon/Motorcycle resolves any required Wreck Check dr. Units using Impulse movement expend MF/MP in their Impulse before receiving First Fire. Check for “?” loss and Column Disbandment. Infantry resolves any required Lost dr, Falling DR or Swimming TC/MC. Place a Climb counter for Infantry that successfully ascends or descends. Resolve Panji MC. May don/remove Skis. Check for creation of Vehicle Dust. A DD tank may drop screens. May (un)Beach a Boat/LC. An LC might run Aground. Check for Swamping and/or Heavy-Surf Swamping/Immobilization/(un)Beaching/Broaching. Infantry/Cavalry Wading in Heavy Surf become CX. Lastly, go to 3.35D.',
  'aslS.mph.s333': 'An Aerial Glider takes Evasive Action if necessary; then go to 3.37D.',
  'aslS.mph.s334':
    'All Aerial Parachutes drift; then go to 3.38D [EXC: if no Aerial Parachute exists, go to 3.5].',
  'aslS.mph.s335':
    'During 3.31/3.32, resolve each Residual FP, FFE and/or minefield attack against the moving ground unit/stack (only) as it occurs. A leader (or MMC/CE AFV, if no Starshell/IR has been fired in any previous Player Turn) may attempt to fire Starshell(s). Check for Column Disbandment and trip flare activation. Lastly, go to 3.36D.',
  'aslS.mph.s336':
    'During 3.31/3.32, may conduct First Fire, Subsequent First Fire or FPF against the moving ground unit/stack (Snap Shot; Fire Lane; Thrown DC; Reaction Fire; Sighting TC and FB/DB Ground Support). Place Residual FP and First/Final/Intensive/No Fire or Gunflash counters as required. Place MOL-Projector Smoke and check for ensuing Flame. A Japanese squad/HS in CC Reaction Fire position may attempt to create a T-H Hero. A DEFENDER vehicle may attempt Motion or Smoke Dispenser use. The ATTACKER may conduct Light AA fire against attacking FB/DB, placing AA/Prep/Bounding Fire or Gunflash counters as required. Check for Column Disbandment. Lastly, go to 3.41A.',
  'aslS.mph.s337':
    'May conduct Light AA First/Subsequent First Fire against an Aerial Glider, placing AA/First/Final Fire/Gunflash counters as required; then go to 3.33A (or to 3.42A if no Light AA fire occurred).',
  'aslS.mph.s338':
    'May conduct First/Subsequent First Fire against all Aerial Parachutes (Small Arms/Light AA only), placing AA/First/Final Fire/Gunflash counters as required; then go to 3.43A.',
  'aslS.mph.s4': '3.4 End of ITS MPh',
  'aslS.mph.s341':
    'Non-Bypassing Good Order Infantry/Cavalry may Search (Casualties); it becomes TI, and Defensive First/Subsequent First Fire and FPF are allowed. Broken Infantry in Bypass enter that obstacle. A sewer unit/stack makes its emergence dr. Unarmed units may attempt to Scrounge Small Arms. Place a Motion counter on qualifying vehicles, or expend a Stop MP. Place a CC counter if necessary. Lastly, go to 3.21A.',
  'aslS.mph.s342': 'The Glider lands (Landing DR; Crash dr); then go to 3.23A.',
  'aslS.mph.s343':
    'All non-German ⅝" Parachutes move one hex; all Parachutes then land, and all ½" Parachutes are flipped over (NMC/NTC); then go to 3.5.',
  'aslS.mph.s5': '3.5 End of THE MPh',
  'aslS.mph.s351':
    'Each vehicle unable to leave, and each Glider/Parachute that landed in, a terrain Blaze Location is eliminated. Resolve Wreck Removal. Air-Dropped pre-1942 German MMC may attempt to locate arms canisters.',
  'aslS.mph.s352': 'Berserk units with no Known enemy in LOS return to Good Order.',
  'aslS.mph.s353': 'Remove all Residual FP and ½" SMOKE counters [EXC: SMOKE in a cave].',
  'aslS.dfph.title': '4. Defensive Fire Phase †',
  'aslS.dfph.s1': '4.1 Start of DFPh',
  'aslS.dfph.s411':
    'May fire ordnance Dispersed SMOKE or MTR IR; resolve ensuing WP NMC. May fire MOL Projector(s). Check for ensuing Flame. Place Final/Intensive/No Fire or Gunflash counters as required.',
  'aslS.dfph.s413':
    'May (must, for a Creeping Barrage recorded as “FFE:1-2”) Correct/Convert or Cancel an SR/FFE [EXC: any such action for a Creeping Barrage recorded as “FFE:1” is NA; rocket Correction is NA].',
  'aslS.dfph.s414':
    'May place OBA Dispersed SMOKE/IR, resolving ensuing WP NMC and checking for ensuing Flame. Then resolve HE FFE, checking for shellhole/Flame/rubble creation, wire/roadblock/pillbox removal, minefield/panji removal or reduction, and sangar/trip flare elimination. Check for Column Disbandment and Reverse Slopes.',
  'aslS.dfph.s2': '4.2 During DFPh',
  'aslS.dfph.s421':
    'May designate Spotters for MTRs that had no original Spotter. May fire units not marked with a First or Final Fire counter (Heavy AA fire), and/or any marked with a First Fire counter (as Final Fire at an adjacent or same-hex target), placing AA/Final/Intensive/No Fire or Gunflash counters as required; both sides resolve these attacks. A leader (or MMC/CE AFV, if no Starshell/IR has been fired in any previous Player Turn) may attempt to fire Starshell(s). May conduct FB/DB Sighting TC and Ground Support; the ATTACKER may conduct Light AA fire, placing AA/Prep/Bounding Fire or Gunflash counters as required. May declare an attempt to Clear wire, Set DC, or Clear a roadblock, Path or Panji Covered hexside. May attempt to Clear Flame (the unit becomes TI; Labor counter if unsuccessful). Check for Column Disbandment. May destroy/malfunction/dismantle/reassemble SW/Gun(s).',
  'aslS.dfph.s3': '4.3 End of DFPh',
  'aslS.dfph.s432': 'In a daytime scenario, remove all First and Final Fire counters.',
  'aslS.afph.title': '5. Advancing Fire Phase †',
  'aslS.afph.s1': '5.1 Start of AFPh',
  'aslS.afph.s511':
    'During a Mild Breeze, place Drifting (gray) Dispersed SMOKE downwind of each Blaze, and of each white SMOKE counter, that has none [EXC: NA in a cave].',
  'aslS.afph.s512':
    'May fire ordnance Dispersed WP; resolve ensuing NMC and check for ensuing Flame.',
  'aslS.afph.s513':
    'During Gusts, remove Dispersed SMOKE, then flip the remaining SMOKE to its Dispersed side [EXC to both: NA in a cave].',
  'aslS.afph.s2': '5.2 During AFPh',
  'aslS.afph.s521': 'Place all Glider contents onboard [EXC: a vehicle/Gun and its PRC/crew].',
  'aslS.afph.s522':
    'All unbroken ground (or sewer) units/weapons not marked with a Prep/Bounding/Intensive/No Fire or TI counter may fire, non-ordnance at halved FP [EXC: DC; non-Motion FT; Opportunity Fire]; qualified squads may use Assault Fire; ordnance uses TH Case B/C [EXC: Case B is NA for Opportunity Fire]. May (un)limber Gun(s); unlimbering makes the Gun and its crew TI. Resolve Placed DC attacks.',
  'aslS.afph.s523':
    'Each berserk unit that eliminated all Known enemy units (at least one) in its Location with halved TPBF returns to Good Order.',
  'aslS.afph.s3': '5.3 End of AFPh',
  'aslS.afph.s531': 'Resolve Blaze Spread every Player Turn after its initial appearance.',
  'aslS.afph.s532': 'Resolve Flame to Blaze Spread for each unpinned Flame.',
  'aslS.afph.s533':
    'Remove all Prep Fire, Intensive Fire, No Fire and Bounding Fire counters. In a night scenario, also remove all First Fire, Final Fire and Gunflash counters.',
  'aslS.rtph.title': '6. Rout Phase',
  'aslS.rtph.order': 'ATTACKER first, then DEFENDER.',
  'aslS.rtph.s1': '6.1 Start of RtPh',
  'aslS.rtph.s611':
    'Units may Voluntarily Break. Place a DM counter on each non-DM unit/stack that must rout.',
  'aslS.rtph.s612':
    'Disrupted units in/ADJACENT to an enemy Infantry/Cavalry Location (might) Surrender (Interrogation).',
  'aslS.rtph.s2': '6.2 During RtPh',
  'aslS.rtph.s621':
    'Conduct all routs; leaders may accompany routing units. Routing units may don/remove Skis. Broken Infantry in/ADJACENT to Known enemy Infantry/Cavalry might Surrender (Interrogation). Check for Failure to Rout elimination. Resolve Interdiction/Panji MC [EXC: if using Low Crawl], and check for trip flare activation, as the enemy unit/stack routs. Resolve each FFE/minefield attack against the routing unit/stack (only) as it occurs. Check for Column Disbandment.',
  'aslS.rtph.s3': '6.3 End of RtPh',
  'aslS.rtph.s631': 'Eliminate all Infantry unable to leave terrain Blaze Locations.',
  'aslS.aph.title': '7. Advance Phase',
  'aslS.aph.s1': '7.1 Start of APh',
  'aslS.aph.s711': 'May Transfer SW/Gun(s)/Prisoner(s) (Ski-use dr).',
  'aslS.aph.s712':
    'A Japanese Infantry squad/HS ADJACENT to an enemy AFV may attempt to create a T-H Hero.',
  'aslS.surf': 'A Boat/non-Aground LC in Heavy Surf makes any required (un)Beaching DR.',
  'aslS.aph.s2': '7.2 During APh',
  'aslS.aph.s721':
    'Good Order Infantry not pinned or TI may advance (PAATC; into Difficult Terrain = CX/Panji MC). Climbing units may exchange the Climb counter for a CX counter if at the proper level. May don/remove Skis. May place/remove CE counters. May claim Wall Advantage. Sewer units may emerge (if allowed) or advance into CC with adjacent sewer units. Check for trip flare activation.',
  'aslS.aph.s722':
    'Boats/amphibians/Swimmers might drift in Moderate/Heavy Current; check for OCEAN drift in Heavy Surf [EXC to all: Pier].',
  'aslS.aph.s723': 'Boats/amphibians/Swimmers might drift in Heavy Current [EXC: Pier].',
  'aslS.aph.s724':
    'May (un)Beach Boat(s). A Boat/non-Aground LC in Heavy Surf makes any required (un)Beaching DR.',
  'aslS.aph.s725':
    'During 7.21–.24, resolve each FFE/minefield attack against the advancing/drifting unit/stack (only) as it occurs. Check for Drowning and Column Disbandment.',
  'aslS.aph.s726': 'All ⅝" Parachutes onboard are removed and replaced by their contents.',
  'aslS.ccph.title': '8. Close Combat Phase',
  'aslS.ccph.n':
    'Perform every Step under “Location’s CCPh” in one CC/Melee Location first, then in the next such Location, and so on.',
  'aslS.ccph.s1': '8.1 Start of Location’s CCPh',
  'aslS.ccph.s811':
    'Place onboard beneath a “?” all hidden items, then reveal the Strength Factors of all concealed units (eliminating Dummies).',
  'aslS.ccph.s812':
    'Resolve Ambush if the advance into CC (not Melee) was into woods/building/jungle/bamboo/kunai and/or by or against “?” (automatic ATTACKER Ambush for Street Fighting; night Ambush dr).',
  'aslS.ccph.s813':
    'A Japanese Infantry squad/HS in the same Location as an enemy AFV may attempt to create a T-H Hero.',
  'aslS.ccph.s814':
    'Check for Sequential CC if vehicles, Ambush or Prisoners are involved; Prisoners of broken Guards may declare escape attempts. Infantry may declare an attempt to capture escorted abandoned vehicles.',
  'aslS.ccph.s815':
    'May (must, if non-Disrupted/non-Guard broken Infantry) declare Withdrawal from Melee (ATTACKER first), dropping possession of any SW/Gun(s) that would prevent Withdrawal.',
  'aslS.ccph.s816': 'Declare each SMC solo or pair it with another SMC or MMC, ATTACKER first.',
  'aslS.ccph.s2': '8.2 During Location’s CCPh',
  'aslS.ccph.s821':
    'Declare the first/next sequential CC attack or, ATTACKER first, all simultaneous CC attacks if no sequential CC exists. Declare any Hand-to-Hand and/or Capture attempt. Reveal all units declared to be making/directing a CC attack.',
  'aslS.ccph.s822': '’44–45 Germans, or Japanese T-H Heroes, may make an ATMM dr.',
  'aslS.ccph.s823': 'Japanese Personnel may attempt/commit Hara-Kiri against a CC Capture attempt.',
  'aslS.ccph.s824':
    'Resolve that sequential CC attack, or all simultaneous CC attacks if no sequential CC exists. Successfully Withdrawing units enter Accessible Locations; resolve each FFE/minefield attack against the Withdrawing unit/stack (only) as it occurs, and check for Column Disbandment, trip flare activation and Panji MC. Berserk units that eliminated all Known enemy units (at least one) in the Location return to Good Order. Lastly, go to 8.21B if further sequential CC can be declared.',
  'aslS.ccph.s825': 'May Interrogate new Prisoner(s).',
  'aslS.ccph.s3': '8.3 End of Location’s CCPh',
  'aslS.ccph.s831':
    'Automatic capture of unescorted abandoned vehicles. Flip/remove the CC counter, or retain/remove the Melee counter, as appropriate. G18.6 berserk volunteer Infantry remain berserk only if in Melee.',
  'aslS.ccph.s4': '8.4 End of CCPh',
  'aslS.ccph.s841': 'Declare and resolve all Aerial Combat (sequentially; ATTACKER first).',
  'aslS.ccph.s842':
    'Resolve all non-Flame Clearance attempts; place a Labor counter if unsuccessful. Eliminate all Recovered tunnel entrances.',
  'aslS.ccph.s843':
    'Remove all TI [EXC: Ammo Replenishment; Animal-Pack] and Pin counters. Flip each Stun counter to its +1 side [EXC: cumulative Stuns]. Check for Ammo Replenishment.',
  'aslS.ccph.s844': 'Place a “?” on his qualifying non-concealed Good Order units or stacks.',
  'aslS.ccph.s845':
    'At night, remove all Starshells and IR, and all Acquisition not Illuminated by Blaze/Flame.',
} as const satisfies Catalog;
