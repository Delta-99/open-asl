import type { Catalog } from '..';

/** The English text of the game screen (src/GameScreen.tsx). */
export const screen = {
  /** Shown in "Something went wrong in {what}." when the game screen fails to render. */
  'screen.errorBoundary.what': 'the game screen',
  /** Where an error happened, shown in ui's "Something went wrong in {what}." */
  'screen.errorBoundary.topBar': 'the top bar',

  /** What a side forfeits by confirming its setup with fortifications unplaced: one line per pool. */
  'screen.fortLeft.foxholes': {
    one: '{count} squad of foxhole capacity',
    other: '{count} squads of foxhole capacity',
  },
  'screen.fortLeft.trenches': { one: '{count} trench counter', other: '{count} trench counters' },
  'screen.fortLeft.ditches': {
    one: '{count} A-T Ditch counter',
    other: '{count} A-T Ditch counters',
  },
  'screen.fortLeft.wire': { one: '{count} Wire counter', other: '{count} Wire counters' },
  'screen.fortLeft.roadblocks': { one: '{count} roadblock', other: '{count} roadblocks' },
  'screen.fortLeft.pillboxes': { one: '{count} pillbox', other: '{count} pillboxes' },
  'screen.fortLeft.apFactors': {
    one: '{count} A-P minefield factor',
    other: '{count} A-P minefield factors',
  },
  'screen.fortLeft.apFactorsAtOnly': {
    one: '{count} A-P minefield factor (enough for A-T mines only)',
    other: '{count} A-P minefield factors (enough for A-T mines only)',
  },
  'screen.fortLeft.apFactorsTooFew': {
    one: '{count} A-P minefield factor (too few for a minefield)',
    other: '{count} A-P minefield factors (too few for a minefield)',
  },
  'screen.fortLeft.knownFactors': {
    one: '{count} Known minefield factor',
    other: '{count} Known minefield factors',
  },
  'screen.fortLeft.knownFactorsTooFew': {
    one: '{count} Known minefield factor (too few for a minefield)',
    other: '{count} Known minefield factors (too few for a minefield)',
  },
  'screen.fortLeft.dummies': {
    one: '{count} Dummy Minefield counter',
    other: '{count} Dummy Minefield counters',
  },

  /** A vehicle's declared entry MP (SK4 3.3.2), in the orders panel. */
  'screen.entryMp.enterHex': 'Enter hex',
  'screen.entryMp.help': 'Declare the total MP for entering the hex without stopping ({rule})',
  'screen.entryMp.destination': 'Destination hex',
  'screen.entryMp.chooseHex': 'Choose hex',
  /** An option of the destination list: `cost` is the least MP the hex can be entered for. */
  'screen.entryMp.option': '{hex} (min. {cost} MP)',
  /** The same for a horse-drawn wagon or sledge, which expends MF (ASLRB D12.1). */
  'screen.entryMp.optionMf': '{hex} (min. {cost} MF)',
  'screen.entryMp.helpMf': 'Declare the total MF for entering the hex without stopping ({rule})',
  /** The MF field's placeholder (a wagon or sledge). */
  'screen.entryMp.mf': 'MF',
  'screen.entryMp.total': 'Total entry MP',
  /** The MP field's placeholder. */
  'screen.entryMp.mp': 'MP',
  'screen.entryMp.enter': 'Enter',

  /** A router with no building or woods in reach this Rout Phase (SK1 3.6). */
  'screen.rout.noShelter':
    'No building or woods hex is within reach this Rout Phase, so there is no ROUT END to make for: it may rout to any hex away from the enemy (click an amber hex), and Open Ground in the view of an enemy able to fire means Interdiction.',
  /** Why a unit must rout, shown after "Must rout:": `enemy` is the enemy unit, `hex` its hex. */
  'screen.rout.reasonAdjacent': 'adjacent to {enemy} in {hex}',
  'screen.rout.reasonOpenGround': 'in Open Ground in the LOS and range of {enemy} in {hex}',
  'screen.rout.reasonUnseen': 'a Known enemy unit you may not inspect forces it (ASLRB A10.5, A12.16)',
  'screen.rout.reasonWater': 'IN the Water Obstacle {hex}: a broken unit there must rout out (ASLRB B21.43)',
  'screen.rout.cannotRoutInto': '{unit} cannot rout into {hex}',
  /** Why a unit may not rout into a hex: `why` is the rules' reason. */
  'screen.rout.refused': '{unit} cannot rout into {hex}: {why}',
  /** The same, when a pillbox there bars the rout too: `note` says why (ASLRB B30.5). */
  'screen.rout.refusedPillbox': '{unit} cannot rout into {hex}: {why}. {note}',
  'screen.rout.cannotLowCrawl': '{unit} cannot Low Crawl into {hex}',

  /** Close Combat across a pillbox (ASLRB B30.6), in the CC panel. */
  'screen.cc.pillboxAcross':
    'Pillbox units vs units outside: CC across the pillbox, no Melee: the units outside may leave, those inside may only advance out (ASLRB B30.6).',
  /** `unit` is the friendly unit outside that screens the pillbox's units. */
  'screen.cc.pillboxScreened':
    'The units in the pillbox take no part: screened by {unit} outside (ASLRB B30.6).',

  /** A force's card in the setup tray, when the scenario does not name it: `n` counts from 1. */
  'screen.setup.group': 'Group {n}',
  /** A unit the balance adds to any one group ("Add one Hero to any German group"): it is placed with whichever it joins. */
  'screen.setup.joinsAnyGroup': 'Joins any one group',
  'screen.setup.enterBy': 'Enter on Turn {turn}: {where}',
  'screen.setup.missingCarrier': 'No eligible unit can carry {weapon} at {hex}. Nothing moved.',
  'screen.setup.pickFirst': 'Pick a counter in the tray first, then click a green hex',
  'screen.setup.waitOffboard': 'Units entering this turn wait off the map: click a green hex beyond the edge they enter by',
  'screen.setup.noOtherCarrier': 'No other eligible unit here can carry this weapon. It must move with its carrier.',
  'screen.setup.weaponNeedsUnit':
    'A weapon must be set up with a unit of its group: place one in that hex first',
  /** `why` is the rules' reason. */
  'screen.setup.autoPlaceRefused': 'Cannot auto-place the rest: {why}',
  'screen.setup.autoPlaceNoFit': 'Cannot fit the remaining units around the ones already placed',
  'screen.setup.confirm': 'Confirm setup',
  'screen.setup.heldForStart': 'Your setup is locked in when the game starts ({time}). Until then it is a draft your opponent can review, and you may change it.',
  'screen.setup.heldUnbooked': 'Your setup is locked in when the game starts. Until then it is a draft you may change.',
  'screen.setup.setDcFirst':
    'Set the DC first ("Set the DC" in the orders panel), or take them back',
  /** Why Confirm setup is not available yet: `n` counts what is left. */
  'screen.setup.unitsLeft': '{n} unit(s) still to place',
  'screen.setup.weaponsLeft': '{n} weapon(s) still to place',
  'screen.setup.gunsNeedCa':
    '{n} Gun(s) still need a Covered Arc: click a segment of the ring around each (face…)',
  /** A reserve's units and support weapons (SW) left off the map, and the turn they enter on. */
  'screen.setup.reserveHint':
    '{units} unit(s) and {sw} SW stay in reserve and enter on Turn {turn}',
  /** A unit that may join any one of several groups (a balance Hero), left unplaced: it waits for a later group's set-up. */
  'screen.setup.joinLaterHint': '{n} unit(s) left unplaced join a later group and set up in its set-up step',
  'screen.setup.lockIn': 'Lock in these positions',
  'screen.setup.autoPlace': 'Auto-place the rest',
  'screen.setup.autoPlaceAllPlaced':
    'Every counter is placed already: nothing is left to auto-place',
  'screen.setup.autoPlaceHint': 'Put the remaining units in legal hexes',
  'screen.setup.faceGun': 'Face {gun} toward…',
  'screen.setup.gunNeedsCa': 'The Gun needs a Covered Arc: pick a hexspine on the map',
  /** `spine` is the hexspine chosen. */
  'screen.setup.gunCa': 'Covered Arc: {spine} · pick a hexspine on the map',
  'screen.setup.inTheOpen': 'Set up in the open',
  'screen.setup.hidden': 'Set up hidden',
  'screen.setup.hip': 'Hidden Initial Placement',
  /** The tooltip of screen.setup.inTheOpen on a Gun marked for Hidden Initial Placement. */
  'screen.setup.inTheOpenHint': 'Undo Hidden Initial Placement: the Gun and its crew set up on the board, where the enemy can see them',
  'screen.setup.hipHintFull':
    'The Gun and its crew stay off the board until they act, are found, or out of Concealment Terrain a Good Order enemy unit sees them (ASLRB A12.34)',
  'screen.setup.hipHint':
    'The Gun and its crew stay off the board until they fire, move or are found (SK4 6.4)',
  'screen.setup.notEmplaced': 'Set up non-Emplaced',
  'screen.setup.emplaced': 'Set up Emplaced',
  'screen.setup.notEmplacedHint':
    'A Gun need not set up Emplaced: it then has no Emplacement TEM and may not use Hidden Initial Placement (ASLRB C11.3, A12.34)',
  'screen.setup.emplacedHint': 'The Gun sets up Emplaced again, as a Gun that qualifies does by default (ASLRB C11.3)',
  'screen.setup.hipNotEmplaced': 'A Gun set up non-Emplaced may not use Hidden Initial Placement (ASLRB A12.34)',
  'screen.setup.hipCarried': 'A Gun in tow or en portee lies in its vehicle: it is not hidden on its own',
  'screen.setup.hookSetup': 'Hook the {gun} up to the {vehicle}',
  'screen.setup.unhookSetup': 'Set the {gun} up unhooked from the {vehicle}',
  'screen.setup.hookSetupHint':
    'The Gun starts in tow, limbered and never Emplaced; its vehicle tows it from its first MPh (ASLRB C10.1, C11.3)',
  'screen.setup.unhookSetupHint': 'The Gun sets up on the ground with its crew again',
  'screen.setup.porteeSetup': 'Load the {gun} en portee on the {vehicle}',
  'screen.setup.unloadPorteeSetup': 'Set the {gun} up off the {vehicle}',
  'screen.setup.porteeSetupHint':
    'The Gun starts carried on the vehicle, its Covered Arc the vehicle\'s front or rear (ASLRB C10.5, C10.53)',
  'screen.setup.unloadPorteeSetupHint': 'The Gun sets up on the ground with its crew again',
  'screen.setup.porteeRear': 'Face the Gun over the vehicle\'s rear',
  'screen.setup.porteeFront': 'Face the Gun over the vehicle\'s front',
  'screen.setup.porteeFacingHint': 'A Gun en portee has the vehicle\'s VCA or its rear as its Covered Arc (ASLRB C10.53)',
  'screen.setup.deploy': 'Deploy {unit} into two half-squads',
  'screen.setup.deployHint':
    'Replace this squad with two half-squads: the first keeps its hex and weapons, the second joins the tray ({rule})',

  /** A vehicle's malfunctioned Main Armament, on the repair entry. */
  'screen.vehicle.repairMa': '{vehicle} MA',
  'screen.vehicle.repairHint': 'A dr of 1 repairs it; a 6 disables it for good ({rule})',
  /** The hint of a vehicle in the action wheel's vehicle chooser: `vehicle` is its type's name. */
  'screen.vehicle.chooseHint': 'Give orders to this {vehicle} (it comes to the top of the pile)',
  'screen.vehicle.chooserCurrent': 'Vehicle: {vehicle}',
  'screen.vehicle.chooser': 'Which vehicle…',
  'screen.vehicle.chooserHint': 'Vehicles act one at a time: pick the one to give orders to',
  'screen.vehicle.buttonUp': 'Button Up',
  'screen.vehicle.goCe': 'Go Crew Exposed',
  /** The icons of the Button Up / Crew Exposed entry in the action wheel. */
  'screen.vehicle.buIcon': 'BU',
  'screen.vehicle.ceIcon': 'CE',
  'screen.vehicle.ceHint': 'Once per phase ({rule})',
  /** Vehicle orders shared by several places in the action wheel. */
  'screen.vehicle.pointTurret': 'Point turret toward…',
  /** Added to the turret entry's hint when the AFV carries Riders. */
  'screen.vehicle.turretRidersBail': 'Turning the turret makes its Riders Bail Out (ASLRB D6.21).',
  'screen.vehicle.turnHull': 'Turn hull toward…',
  /** In a chit's own wheel, where the vehicle is already named: `weapon` is the malfunctioned MG. */
  'screen.vehicle.repairChitMa': 'Repair MA',
  'screen.vehicle.repairChit': 'Repair {weapon}',
  'screen.vehicle.repairByHero': 'Repair {weapon} (hero Rider {hero})',
  'screen.vehicle.repairByRider': 'Repair {weapon} (Rider {rider})',
  'screen.vehicle.repairByRiderNo': 'Only its crew, or a hero Rider for its AAMG, repairs a vehicle\'s weapon (ASLRB D3.7)',
  'screen.vehicle.repairByHeroHint': 'The hero Rider repairs the AAMG, whatever the crew\'s state: a dr of 1 repairs it, a 6 disables it for good (ASLRB D3.7)',

  /** The card of a roadblock under the pointer (ASLRB B29.2–B29.5): `where` names its hexside, as two hexes. */
  'screen.fort.roadblockTip':
    'Roadblock {where}: a stone wall across the hexside. Half-Level LOS obstacle; +2 TEM in either hex (Wall Advantage); Infantry +1 MF to cross; no vehicle crosses; removed by Clearance, a DC Placed through it, or an HE KIA (ASLRB B29.2–B29.5)',
  'screen.fort.roadblockTipHidden':
    'Roadblock {where} (hidden): a stone wall across the hexside. Half-Level LOS obstacle; +2 TEM in either hex (Wall Advantage); Infantry +1 MF to cross; no vehicle crosses; removed by Clearance, a DC Placed through it, or an HE KIA (ASLRB B29.2–B29.5)',
  /** A minefield belt's two end hexes are not in a line (ASLRB B28.46). */
  'screen.fort.beltNotHexGrain': '{from} and {to} are not along one Hex Grain (ASLRB B28.46)',
  'screen.fort.beltNotAltGrain':
    '{from} and {to} are not along one Alternate Hex Grain (ASLRB B28.46)',
  /** Handles of a placed roadblock (ASLRB B29.1) or pillbox (B30.1) in the setup. */
  'screen.fort.roadTag': 'ROAD',
  'screen.fort.roadblockHexside': 'Roadblock across this hexside (ASLRB B29.1)',
  /** `arc` names the pillbox's Covered Arc. */
  'screen.fort.pillboxCa': 'Pillbox Covered Arc {arc} (ASLRB B30.1)',
  'screen.fort.beltNotGrain':
    '{from} and {to} are not along one Hex Grain or Alternate Hex Grain (ASLRB B28.46)',

  'screen.act.waitForDice': 'Wait for the dice: the last action is still being resolved',
  'screen.act.chooseFieldOfFire': 'Choose the Field of Fire before rolling',

  /** One unit's Wire Exit dr (ASLRB B26.4); several are joined with "; ". */
  'screen.wire.drBeneath': '{unit} rolled {dr}: beneath the Wire ({mf} MF)',
  'screen.wire.drOnTop': '{unit} rolled {dr}: hung up on top ({mf} MF)',

  /** The button that ends the phase: "Done" in the Rally and Rout Phases. */
  'screen.phase.done': 'Done',
  'screen.phase.end': 'End phase',

  /** Declining a Defensive First Fire opportunity, or keeping a weapon's Rate of Fire. (P) is the key. */
  'screen.pass.pass': 'Pass',
  'screen.pass.keepRof': 'Keep ROF',
  'screen.pass.passHint': 'Hold fire and let them move on (P)',
  'screen.pass.keepRofHint': 'Keep the Rate of Fire and let the enemy move on (P)',
  /** Passing a SW (RPh/APh): `holder` carries it now; `has` lists what the receiving unit already carries. */
  'screen.pass.held': '{sw} ({holder})',
  'screen.pass.to': 'to {unit}',
  'screen.pass.toHas': 'to {unit} (has {has})',
  'screen.pass.toNoSw': 'to {unit} (no SW)',

  /** The "Your call" strip over the board, when the game waits on this player mid-phase: a title and a line. */
  'screen.yourCall.rallyTitle': 'Rally Phase · your rallies',
  'screen.yourCall.rallyBoth':
    'Their Rally Phase passes to you: rally your broken units and repair your weapons, then Done',
  'screen.yourCall.rallyBroken':
    'Their Rally Phase passes to you: rally your broken units, then Done',
  'screen.yourCall.rallyMalf': 'Their Rally Phase passes to you: repair your weapons, then Done',
  'screen.yourCall.rallyNothing':
    'Their Rally Phase passes to you: nothing to rally or repair. Pass or recover a weapon if you wish ({rule}), then Done',
  /** `at` is the hex. */
  'screen.yourCall.hwTitle': 'Human Wave Impulse over · {at}',
  /** `hexes` lists the other hexes still to fire at, joined with commas. */
  'screen.yourCall.hwOthers':
    'Fire at the HW Units here, or turn to {hexes} first (right-click it); pass to move on',
  'screen.yourCall.hw': 'Fire at the HW Units here, or pass',
  'screen.yourCall.banzaiTitle': 'Banzai Impulse over · {at}',
  'screen.yourCall.banzaiOthers':
    'Fire at the Banzai units here, or at {hexes} first (right-click it); pass to move on',
  'screen.yourCall.banzai': 'Fire at the Banzai units here, or pass',
  'screen.yourCall.moveOverTitle': 'Move over in {at}',
  'screen.yourCall.moveOver': 'Their move ends there: your last chance to fire at them, or pass',
  'screen.yourCall.moveOverAssault':
    'Their move ends there (Assault Movement: no FFNAM): your last chance to fire at them, or pass',
  'screen.yourCall.dffTitle': 'Defensive First Fire · {at}',
  /** `drs` lists each unit's Wire Exit dr. */
  'screen.yourCall.dffWire': 'Wire Exit dr: {drs}. Fire at them now, or pass (ASLRB B26.4)',
  /** `name` is the entrenchment (foxhole, trench…). */
  'screen.yourCall.dffGoingBeneath':
    'Enemy units are going beneath the {name} (+2 TEM, no FFMO once there): fire at them now, or pass',
  'screen.yourCall.dffClimbingOut':
    'Enemy units are climbing out of the {name} (no TEM on top, FFMO in Open Ground): fire at them now, or pass',
  'screen.yourCall.dffMoving':
    'Enemy units are moving: fire at them now, or pass to let them move on',
  'screen.yourCall.dffMovingAssault':
    'Enemy units are moving by Assault Movement (no FFNAM): fire at them now, or pass to let them move on',
  'screen.yourCall.dffMovingBeneath':
    'Enemy units are moving beneath the {name} (+2 TEM): fire at them now, or pass to let them move on',
  'screen.yourCall.dffMovingAssaultBeneath':
    'Enemy units are moving by Assault Movement (no FFNAM) beneath the {name} (+2 TEM): fire at them now, or pass to let them move on',
  'screen.yourCall.rofTitle': 'Keep ROF, or leave Residual FP?',
  'screen.yourCall.rof': 'Keep the Rate of Fire, or give it up for the Residual FP in {at}',
  'screen.yourCall.motionTitle': 'In Motion: face which way?',
  'screen.yourCall.motion': 'Turn the hull and turret, then Done turning',
  'screen.yourCall.endHint': 'Finish your rallies and hand the turn back',

  /** The browser tab's title in an online game. */
  'screen.tabTitle.yourCall': '● Your call — Open ASL',
  'screen.tabTitle.yourMove': '● Your move — Open ASL',
  'screen.tabTitle.idle': 'Open ASL',

  /** What turning a vehicle's hull or turret costs, shown with the facing ring. */
  'screen.facing.hullMoving': '1 MP, 2 and a Bog Check in woods or a building',
  'screen.facing.turretMoving': 'free, as far round as you like, once per MP spent',
  'screen.facing.hullMotion': 'free, in Motion; one Bog Check first in woods or a building',
  'screen.facing.turretMotion': 'free, in Motion',

  /** A platoon's one Motion attempt (ASLRB D14.211): `drm` the platoon's +n, `chance` a motion.succeedsOn or motion.cannotSucceed. */
  'screen.motion.attemptHintGroup':
    "One attempt for the whole platoon (ASLRB D14.211): dr {drm} ≤ {mp}, the most MP/MF the mover has spent in the LOS of any of its AFV this MPh ({chance}); success puts every AFV in Motion and each may then change its VCA/TCA",
  /** A lone vehicle's Motion attempt with a drm (ASLRB D14.23: a radioless AFV +1); `chance` as above. */
  'screen.motion.attemptHintDrm':
    "dr {drm} ≤ {mp} (the MP/MF the mover has spent in this vehicle's LOS; {chance}); success puts it in Motion and it may then change its VCA/TCA freely",
  /** `need` the highest dr that succeeds (1 to 6). */
  'screen.motion.succeedsOn': 'a dr ≤ {need} succeeds',
  'screen.motion.cannotSucceed': 'no dr can succeed now',

  /** A building to fortify that covers several hexes: `hex` is its first, `n` how many. */
  'screen.fortify.building': '{hex} ({n} hexes)',
  /** A building Location to fortify (ASLRB B23.911). */
  'screen.fortify.locLevel': '{hex} level {level}',
  'screen.fortify.locGround': '{hex} ground',
  'screen.fortify.outsideSetup': 'That building is outside your setup area',
  'screen.fortify.clickBuilding': 'Click a building hex',
  /** The button that confirms the buildings or Locations to fortify, before units are set up. */
  'screen.fortify.confirmLocations': {
    one: 'Fortify {count} Location, then set up units',
    other: 'Fortify {count} Locations, then set up units',
  },
  'screen.fortify.confirmBuildings': {
    one: 'Fortify {count} building, then set up units',
    other: 'Fortify {count} buildings, then set up units',
  },
  'screen.fortify.confirmNone': 'Fortify none, then set up units',
  'screen.fortify.lockOpen': 'Lock in the fortified building',
  'screen.fortify.lockSecret': 'Lock in the fortified buildings (secret)',

  /** A refusal when no side is to act (a spectator). */
  'screen.fire.noOwner': 'no owner',
  'screen.fire.noUnits': 'No units in the fire group',
  'screen.fire.selectFirersFirst': 'Select your firers first',
  /** A fire entry of the action wheel when the hex holds several target Locations: `label` is the entry, `loc` the Location. */
  'screen.fire.entryAt': '{label} at {loc}',
  /** A wheel entry that previews a shot in the panel: `label` is the shot's entry. */
  'screen.fire.preview': 'Preview: {label}',
  /** A weapon's Fire entry in the action wheel. */
  'screen.fire.fireWeapon': 'Fire {weapon}',
  'screen.fire.severalLevels':
    'Enemy units on more than one level: right-click the hex to choose which Location',
  'screen.fire.severalVehicles':
    'Several enemy vehicles here: right-click the hex to choose which one to aim at',
  'screen.fire.severalAfvsFt':
    'Several AFVs here: right-click the hex to choose which the Flamethrower attacks',
  'screen.fire.noVehicle': 'No enemy vehicle there to aim at',
  'screen.fire.needsVehicleShot': 'The shot lined up is at Infantry: cancel it and choose the Vehicle shot to fire at this vehicle',
  /** Fire at a Location: `names` lists the enemy units seen there. */
  'screen.fire.atLoc': 'Fire at {loc}',
  'screen.fire.atLocNames': 'Fire at {loc}: {names}',
  'screen.fire.caveHint':
    'The Cave Location is a target of its own: a DC or FT attack that does not malfunction against a Cave with no unbroken enemy unit in it eliminates it, as does any HE, DC or FT KIA',
  /** `rule` is the scenario's special rule (S70 SSR 2). */
  'screen.fire.caveHintRule':
    'The Cave Location is a target of its own ({rule}): a DC or FT attack that does not malfunction against a Cave with no unbroken enemy unit in it eliminates it, as does any HE, DC or FT KIA',
  /** Full ASL: an IFT attack at a pillbox that may be there (ASLRB B30.7). */
  'screen.fire.possiblePillbox': 'Fire at a possible pillbox in {hex}',
  'screen.fire.possiblePillboxHint':
    'An IFT attack at a pillbox you have not been shown but cannot rule out: if one is there and the attack comes through its Covered Arc, a PTC or better (or a result its Defense Modification turned to none) reveals it and attacks its contents; through its NCA, Small Arms, MG and IFE fire is NA. It reads alike whether a pillbox is there or not (ASLRB B30.7, B30.113, A12.33)',

  /** Full ASL Snap Shot (ASLRB A8.15): `hexside` names the hexside the moving stack crossed, as two hexes. */
  'screen.snap.none': 'No Snap Shot here (ASLRB A8.15)',
  'screen.snap.label': 'Snap Shot',
  'screen.snap.at': 'Snap Shot at {hexside} (½ FP, no TEM, FFNAM or FFMO)',
  'screen.snap.hint':
    'Traced to the whole {hexside} hexside the stack crossed (both corners): Area Fire, no TEM of the hex entered, no FFNAM or FFMO, no Residual FP (ASLRB A8.15).',
  /** `units` lists the support weapons that cannot make the Snap Shot. */
  'screen.snap.hintLeftOut':
    'Traced to the whole {hexside} hexside the stack crossed (both corners): Area Fire, no TEM of the hex entered, no FFNAM or FFMO, no Residual FP (ASLRB A8.15). {units} cannot make a Snap Shot and stays out.',
  'screen.snap.preview': 'Preview Snap Shot',
  'screen.snap.previewHint': "Show the Snap Shot's FP, column and DRM in the panel first",

  /** Full ASL Spraying Fire (ASLRB A9.5), in the action wheel. */
  'screen.spray.label': 'Spraying Fire (A9.5)',
  'screen.spray.previewHint': "Show each Location's FP, column and DRM in the panel first",
  'screen.spray.hint': 'Attack this Location and one beside it with one DR (ASLRB A9.5)',

  /** The fire preview in the orders panel. */
  'screen.firePreview.selectFirers': 'Select firing units or SW',
  'screen.firePreview.snap':
    'Snap Shot at {hexside}: ½ FP (Area Fire), no TEM, FFNAM or FFMO; traced to both corners of the hexside',
  'screen.firePreview.losLater': 'LOS and hindrances are checked when you fire',
  'screen.firePreview.firesWeapon': '{unit} fires its weapon, not its own FP ({rule})',
  'screen.firePreview.heroFiresWeapon': '{unit} fires its weapon, not its own FP (ASLRB A15.23)',
  /** `why` is the rules' reason a weapon stays out of the shot. */
  'screen.firePreview.leftOut': 'Left out: {why}',
  /** A unit left out of the attack; `why` is the rules' reason (a hero who used a SW this phase, ASLRB A15.23). */
  'screen.firePreview.leftOutUnit': 'Left out: {unit} ({why})',
  /** `units` lists units already marked First Fire; `why` is the rules' reason. */
  'screen.firePreview.leftOutMarked': 'Left out: {units} (already marked First Fire: {why})',
  'screen.firePreview.leftOutRange': 'Left out: {units} (out of range)',

  /** The readout under the pointer while a unit routs. */
  'screen.routHover.endHere': 'the rout may end here',
  'screen.routHover.endViaMines':
    'the rout may end here, but only through a known minefield: it need not go this way (ASLRB B28.413)',
  /** `mf` is the extra MF of entering an overstacked Location. */
  'screen.routHover.overstacked':
    '+{mf} MF overstacked (ASLRB A5.11; a shelter even if overstacked, A10.51)',
  'screen.routHover.overstackedEndHere':
    'the rout may end here; +{mf} MF overstacked (ASLRB A5.11; a shelter even if overstacked, A10.51)',
  'screen.routHover.overstackedEndViaMines':
    'the rout may end here, but only through a known minefield: it need not go this way (ASLRB B28.413); +{mf} MF overstacked (ASLRB A5.11; a shelter even if overstacked, A10.51)',

  /** Placing a DC from a moving stack: the Location to place it in, under the pointer. */
  'screen.dcHover.hill': 'the hill',
  /** `locs` lists the Locations, joined with screen.dcHover.or. */
  'screen.dcHover.choose': 'Place the DC: click to choose {locs}',
  /** The separator between the Locations of screen.dcHover.choose (spaces included). */
  'screen.dcHover.or': ' or ',
  'screen.dcHover.place': 'Place the DC here: {mf} MF',
  'screen.dcHover.placeVsAfv': 'Place the DC here: {mf} MF, against the {afv} (a PAATC first)',

  /** Starter Kit: a step into a friendly vehicle's hex (SK4 3.3.2): `mp` is the step's cost, `left` what remains. */
  'screen.moveHover.friendlyVehicle':
    '{hex}: {mp} MP, {left} left. The {vehicle} is there: move on before the MPh ends, or one of them is flipped to its wreck side (SK4 3.3.2)',

  /** Full ASL Bypass (ASLRB A4.32, A4.34): the numbered corner handles on the map. */
  /** Canister (ASLRB C8.4): `vertex` is the three hexes meeting there, "N7-O7-O8". */
  'screen.canister.vertex': 'Canister at the {vertex} vertex: preview it',
  'screen.canister.vertexTurn': 'Canister at the {vertex} vertex (turning the Gun): preview it',
  'screen.canister.fire': 'Fire Canister at {vertex}',
  'screen.canister.turnFire': 'Turn the Gun and fire Canister at {vertex}',
  'screen.canister.fireHint': 'No To Hit roll: one IFT DR attacks every Location at the vertex',
  'screen.canister.preview': 'Preview Canister at {vertex}',
  'screen.canister.none': 'No Canister vertex here',
  'screen.canister.noneHint': 'Canister is fired at a vertex two hexsides away: pick one of the numbered corners',
  'screen.bypass.traceTo': "Trace {hex}'s LOS to the {corner} corner",
  /** A hexside along the map edge, named by the offboard hex beyond it. */
  'screen.bypass.mapEdge': '{hexside} (the map edge)',
  /** `along` lists the hexsides passed, `corner` is a compass corner (NE…), `left` the MF left after. */
  'screen.bypass.bypass':
    'Bypass {hex} along {along} to the {corner} corner · {mf} MF ({left} left)',
  'screen.bypass.onRound':
    'On round {hex} along {along} to the {corner} corner · {mf} MF ({left} left)',
  /** A Bypass handle's tag: its cost, or the extra cost going further round; named Bypass, so it does not read as the hex's entry cost. */
  'screen.bypass.tag': 'Bypass {mf} MF',
  'screen.bypass.tagMore': 'Bypass +{mf} MF',
  /** `text` is screen.bypass.bypass or screen.bypass.onRound. */
  'screen.bypass.hint':
    '{text}. No obstacle TEM there; FFMO where the enemy sees an Open Ground corner. The stack may not end its move in Bypass (ASLRB A4.32)',
  /** Vehicular Bypass (D2.3): `hexside` the one straddled, `corner` the CAFP (a compass corner), `left` the MP left after. */
  'screen.vbm.bypass': 'Bypass {hex} along {hexside}, CAFP at the {corner} corner · {mp} MP ({left} left)',
  'screen.vbm.onRound': 'On in Bypass of {hex} along {hexside}, CAFP at the {corner} corner · {mp} MP ({left} left)',
  'screen.vbm.tag': 'Bypass {mp} MP',
  /** `text` is screen.vbm.bypass or screen.vbm.onRound; `rule` a rule citation. */
  'screen.vbm.hint':
    '{text}. No Bog Check for the obstacle, no woods or building TEM there; it may end its move in Bypass, and must change its VCA at the CAFP (1 MP) to go along another hexside ({rule})',
  /** The title of the wheel that asks a firing hex for its LOS point. */
  'screen.bypass.tracesTo': '{hex} traces to',
  'screen.bypass.centre': 'Hex centre',
  'screen.bypass.centreHint':
    'The centre dot: blocked unless the LOS crosses a hexside the stack bypassed to reach it (ASLRB A4.34)',
  'screen.bypass.cornerHint':
    'The corner where {hexes} meet: a corner of a hexside the stack went along (ASLRB A4.34). One LOS check, made when all firing hexes have chosen (A6.11)',

  /** A full ASL fixed window's badge on the map: `badge` names the window; `s` is the seconds left. */
  'screen.cz.badgeTimeUp': "{badge} · Time's up",
  'screen.cz.badgeLeft': '{badge} · {s}s',
  'screen.cz.timeUp':
    "Time's up: the window's fixed time has run out, and its standing order is played",
  'screen.cz.timeUpHeld':
    "Time's up: the window's fixed time has run out, and its standing order is played (or your answer, if it reached the server in time)",
  /** A window's choice on the map: `title` is the window, `hint` the choice's. */
  'screen.cz.choiceHint': '{title}. {hint}',
  'screen.cz.choiceHintHeld': '{title}. {hint} · held until the window closes',
  /** Full ASL concealment (ASLRB A12.14–A12.16): the stack's entries. */
  'screen.cz.putOnTop': 'Put {unit} on top',
  'screen.cz.putOnTopHint':
    'The top counter is what an enemy with no LOS to this stack sees of it (ASLRB A12.16); a free action',
  'screen.cz.drop': 'Drop concealment',
  'screen.cz.dropHintFull':
    'Reveal these units to the enemy (ASLRB A12.14: the owner may remove any concealment at any time during either Player Turn)',
  'screen.cz.dropHint':
    'Reveal these units to the enemy (SK4 8.3: a "?" may be dropped at any time)',
  /** `hint` is the standing order's own. */
  'screen.cz.orderHint': 'Standing order. {hint}',
  'screen.cz.orders': 'Standing orders…',
  'screen.cz.ordersHint':
    'How this stack and its hidden units answer the "?" windows when you are not asked (ASLRB A12.14, A12.32, A12.41, A10.533)',
  /** Detection revealed only a SMC (ASLRB A12.15): `who` names it, or "SMC". */
  'screen.cz.smc': 'SMC',
  'screen.cz.overrun': 'Overrun the {who} ({mf} MF)',
  'screen.cz.overrunHint':
    "Infantry OVR with no MF beyond the entry's (ASLRB A4.15; Q&A to A4.15 & A12.15): the OVR NTC here; failing it, the stack is returned and done. Passing it, the {who} may slip away or must fight; any other real unit here must be revealed first, and then the stack is forced back as usual (ASLRB A12.15)",
  'screen.cz.goBack': 'Go back',
  'screen.cz.goBackHint':
    'Forced back to {hex}: the MF are spent there and the MPh ends; the stack loses its "?" (ASLRB A12.15)',
  'screen.cz.strip': 'Unmask to strip "?"',
  'screen.cz.stripHint':
    'A concealed or hidden unit of yours sees this "?" act within 16 hexes: it is shown momentarily (keeping its "?") and the mover loses its "?" (A12.14)',

  /** Full ASL Sniper placement (ASLRB A14.2): the handle's tag and the badge of the hex pointed at. */
  'screen.sniper.moveTag': 'MOVE SNIPER',
  /** `count` is how many weapons may Bore Sight. */
  /** Bombardment before play (ASLRB C1.81). `count` the areas the firer may choose among. */
  'screen.bombard.hint': 'Click the map to choose the area to bombard: a whole board, or two adjacent halfboards ({count} areas). Click again to step through the areas holding that hex.',
  /** `area` an area name below; `count` its hexes. */
  'screen.bombard.hintChosen': '{area}: {count} hexes, in red. Six dr will spare the rows they name; every other hex takes its checks. Click again for another area holding that hex.',
  'screen.bombard.fire': 'Bombard {area}',
  'screen.bombard.fireNone': 'Bombard',
  'screen.bombard.fireHint': 'Fire the Bombardment: six dr spare their rows, then each other hex of the area takes its checks (C1.81, C1.82)',
  'screen.bombard.pickFirst': 'Choose the area on the map first',
  'screen.bombard.notInArea': 'That hex is in no area the Bombardment may cover (C1.81)',
  'screen.bombard.areaBoard': 'board {board}',
  'screen.bombard.areaWest': 'the west halves of boards {a} and {b} (A-Q)',
  'screen.bombard.areaEast': 'the east halves of boards {a} and {b} (Q-GG)',
  'screen.bombard.areaHalves': 'halfboards {list}',
  'screen.boreSight.hint':
    'As the Scenario Defender you may Bore Sight one Location for each Gun, vehicle Main Armament, MMG, HMG and light mortar ({count} here, amber): pick one on the map, then click a green Location. A shot there by its own crew takes Case M -2 (ASLRB C6.4-C6.42)',
  'screen.boreSight.hintPicked':
    '{weapon}: click a green Location to Bore Sight it (outside its hex, in its LOS, within its Normal Range, 16 hexes at most); click another amber hex for another weapon (ASLRB C6.42)',
  /** `list` is the recorded weapons and Locations, comma separated. */
  'screen.boreSight.recorded': 'Bore Sighted (only you see these until claimed): {list}',
  'screen.boreSight.recordItem': '{weapon} → {loc}',
  'screen.boreSight.badge': 'BS {weapon}',
  'screen.boreSight.clearTag': 'CLEAR',
  'screen.boreSight.clearHint': 'Clear this weapon\'s Bore Sighted Location',
  'screen.boreSight.chooseGreen': 'Click a green Location for the picked weapon',
  'screen.boreSight.pickWeapon': 'Pick a weapon first: click an amber hex',
  'screen.boreSight.done': 'Bore Sighting done',
  /** Full ASL Armor Leader assignment (ASLRB D3.41). `name` is an Armor Leader's name ("9-1 Armor Leader"). */
  'screen.armorLeader.hint': 'Put your {name} into one of your AFV: click a green hex. Only you see where he is until his leadership is used or decides a roll (ASLRB D3.41)',
  'screen.armorLeader.hintAll': 'Every Armor Leader is assigned; click Done, or clear one to move him (ASLRB D3.41)',
  /** `list` is the assignments, comma separated. */
  'screen.armorLeader.assigned': 'Assigned (secret from the enemy): {list}',
  'screen.armorLeader.pick': 'Assign {name}',
  'screen.armorLeader.clearTag': 'CLEAR',
  'screen.armorLeader.clearHint': 'Take this Armor Leader out of the AFV',
  'screen.armorLeader.chooseGreen': 'Click a green hex: an AFV of the same group that may take the Armor Leader (ASLRB D3.41)',
  'screen.armorLeader.done': 'Armor Leaders done',
  /** `vehicle` is an AFV off the map, due to enter. */
  'screen.armorLeader.into': 'Into the {vehicle} (off the map)',
  'screen.armorLeader.clearOff': 'Take him out of the {vehicle}',
  'screen.sniper.placeTag': 'PLACE SNIPER',
  'screen.sniper.reachBadge': {
    one: 'Sniper · {count} enemy-occupied hex within six',
    other: 'Sniper · {count} enemy-occupied hexes within six',
  },
  'screen.sniper.chooseGreenTied':
    'Choose a green hex: an equidistant hex with the lowest TEM (ASLRB A14.21)',
  'screen.sniper.chooseGreen': 'Choose a green hex (ASLRB A14.2)',
  'screen.sniper.orders': 'Sniper orders…',
  'screen.sniper.ordersHint':
    "How your side answers the Sniper windows when you are not asked: your own Sniper's forfeit, and the reveal and Sniper Check against the enemy Sniper (ASLRB A14.2, A14.21, A14.4)",

  /** Full ASL Searching (ASLRB A12.152): the handles on the hexes to search. */
  'screen.search.leftOutTag': 'LEFT OUT',
  'screen.search.searchTag': 'SEARCH',
  'screen.search.leftOutHint': 'Left out: click to search it after all',
  'screen.search.searchedHint':
    'Searched: click to leave it out (any Accessible hex may be, Open Ground or the hex just left too; ASLRB A12.152)',
  /** `label` is the confirm button's. */
  'screen.search.confirmHint': '{label}: every Location of each is revealed (ASLRB A12.152)',
  'screen.search.leaveOutExactly': {
    one: 'Leave out exactly {count} hex: the Final dr (ASLRB A12.152)',
    other: 'Leave out exactly {count} hexes: the Final dr (ASLRB A12.152)',
  },
  /** The badge on the searching stack's hex: `title` says what is chosen, `hex` is that hex. */
  'screen.search.ownAlways': '{title} · {hex} always',
  /** What the other seat sees: `n` hexes are left out. */
  'screen.search.theirChoice': '{side} choosing the hexes to search · dr {dr}, {n} left out',

  /** Full ASL Mopping Up (ASLRB A12.153). */
  'screen.mopUp.theirGuard': 'Surrenders: {side} choosing its Guard',
  'screen.mopUp.guardTag': 'GUARD {unit}',
  'screen.mopUp.chooseGuard': 'Surrenders: choose its Guard (ASLRB A12.153)',
  'screen.mopUp.addTag': 'ADD',
  'screen.mopUp.addHint': 'Add {unit}: it declares too, and becomes TI (ASLRB A12.153)',
  'screen.mopUp.dropTag': 'DROP',
  'screen.mopUp.dropHint': 'Leave this unit out',
  'screen.mopUp.okTag': 'MOP UP',
  'screen.mopUp.okHint': 'Mop Up together: each is TI (ASLRB A12.153)',
  'screen.mopUp.cancelHint': 'No Mopping Up',
  'screen.mopUp.outOfReach': {
    one: 'Mop Up with… · {count} ground Location out of reach',
    other: 'Mop Up with… · {count} ground Locations out of reach',
  },
  'screen.mopUp.allInReach': 'Mop Up with… · every Location in reach',
  'screen.mopUp.group': 'Mop Up…{where}',
  'screen.mopUp.unitEntry': '{unit}: {label}',
  'screen.mopUp.groupHint': 'Choose the MMC that declares (ASLRB A12.153)',

  /** Tags of the handles drawn on the map. */
  'screen.mapHandle.cancel': 'CANCEL',
  'screen.mapHandle.place': 'PLACE',

  /** Full ASL: who throws the MOL (ASLRB A22.611) or the DC (A23.6): `label` is the throw's wheel entry. */
  'screen.throw.whoThrows': '{label}: who throws it?',
  'screen.throw.noMol': 'No MOL: back to the Fire Group (Esc)',
  'screen.throw.noThrow': 'No Throw (Esc)',

  /** Full ASL Set DC (ASLRB A23.7), on the map. */
  'screen.setDc.noSetting': 'No Setting (Esc)',
  'screen.setDc.leaderAssists': 'Set DC: does a leader assist?',
  'screen.setDc.whoSets': 'Set DC: who Sets it?',
  /** The badge of a Set DC in the setup draft, built in steps: the DC, then "hidden", then its detonator. */
  'screen.setDc.badge': 'Set DC',
  /** `loc` names the Location (ground, level 1…). */
  'screen.setDc.badgeAt': 'Set DC ({loc})',
  /** `badge` is screen.setDc.badge or screen.setDc.badgeAt. */
  'screen.setDc.badgeHidden': '{badge} · hidden',
  'screen.setDc.badgeDetonator': '{badge} · ▸ {detonator}',
  /** In place of the detonator's name, when none is chosen yet. */
  'screen.setDc.noDetonator': 'detonator?',
  /** A handle on a unit that may detonate the Set DC: `count` is its range in hexes. */
  'screen.setDc.detonatorTag': { one: '{unit} · {count} hex', other: '{unit} · {count} hexes' },
  'screen.setDc.detonatorHint':
    '{unit} detonates the Set DC in {loc}: from 2–6 hexes away in LOS, on a NTC, in a friendly fire phase or Defensive First Fire (ASLRB A23.7); recorded on your side record, unseen by the enemy',
  'screen.setDc.whoDetonates': 'Set DC: who detonates it?',
  /** The line from a Set DC to its detonator (ASLRB A23.7): `range` is in hexes. */
  'screen.setDc.detonatorLine': '▸ detonates the Set DC in {hex} · {range} hexes',
  /** A HS that keeps the Set DC detonation after its squad split (Q&A to ASLRB A23.7). */
  'screen.setDc.keeps': '{unit} keeps the Set DC detonation',
  'screen.setDc.keepsHint':
    'Record that this HS, and not the other, may detonate the Set DC in {loc}: the other HS never may (Q&A to ASLRB A23.7)',
  /** The setup wheel's Set DC entries (ASLRB A23.7). */
  'screen.setDc.toLoc': 'Set DC: to {loc}',
  'screen.setDc.toLocHint': 'The DC is Set in that Location instead (ASLRB A23.7)',
  'screen.setDc.chooseDetonator': 'Set DC: choose its detonator…',
  'screen.setDc.chooseDetonatorHint':
    'Then click the handle on the unit that detonates it (ASLRB A23.7)',
  'screen.setDc.inTheOpen': 'Set DC: set up in the open',
  'screen.setDc.hidden': 'Set DC: set up hidden',
  'screen.setDc.inTheOpenHint': 'The enemy sees it from the start (ASLRB A23.7)',
  'screen.setDc.hiddenHint':
    'Seen by no one else until Searched or detonated (ASLRB A23.72, A12.3)',
  'screen.setDc.takeBack': 'Set DC: take back',

  /** The Covered Arc being chosen, on the hexspine ring around a Gun or vehicle. */
  'screen.ca.turret': 'Turret Covered Arc',
  'screen.ca.vehicle': 'Vehicle Covered Arc',
  'screen.ca.gun': 'Covered Arc',
  /** A hexspine segment of the ring: `what` is the Covered Arc's name, `spine` the hexspine. */
  'screen.ca.spine': '{what} {spine}',
  /** `note` says what the turn costs. */
  'screen.ca.ringNote': '{what} {spine} · {note}',
  'screen.ca.ringAsNow': '{what} {spine} (as now)',
  'screen.ca.ringNoteThen': '{what} {spine} · {note} · then the turret',
  'screen.ca.ringAsNowThen': '{what} {spine} (as now) · then the turret',

  /** Full ASL: a leader made a Commissar at setup (ASLRB A25.22): `change` is its rating's change, e.g. 8-0 → 9-0. */
  'screen.commissar.onConfirm': '★ {change} Commissar on Confirm',

  /** Off-board artillery on the map: `mission` names the fire mission. */
  'screen.oba.pending': '✸ {mission}: lands at the start of the AFPh',
  /** `distance` is how far the salvo drifted, in hexes. */
  'screen.oba.drifted': '✸ {mission} target · drifted {distance}',
  'screen.oba.onTarget': '✸ {mission} target · on target',

  /** Full ASL Fire Lane placement (ASLRB A9.22): the FP the lane would have in one hex. */
  'screen.lane.chip': '{fp} FP in {hex}',
  /** `chips` lists screen.lane.chip; `gaps` the hexes the lane does not reach. */
  'screen.lane.chipsGaps': '{chips}; nothing in {gaps}',
  /** `lane` is the Fire Lane's number, `fp` the list of its FP. */
  'screen.lane.placeHint': 'Place Fire Lane {lane} here: {fp} (ASLRB A9.22)',
  /** The handles of the Alternate Hex Grain's sides: a letter, a tag and a hint. */
  'screen.lane.leftGlyph': 'L',
  'screen.lane.rightGlyph': 'R',
  'screen.lane.leftTag': 'LEFT',
  'screen.lane.rightTag': 'RIGHT',
  'screen.lane.leftHint': "The Alternate Hex Grain's left-side hexes (ASLRB A9.221)",
  'screen.lane.rightHint': "The Alternate Hex Grain's right-side hexes (ASLRB A9.221)",
  /** The badge on a MG's hex: `mg` names it. */
  'screen.lane.fieldOfFire': '{mg} Field of Fire (A9.21)',
  /** On each hex of a recoilless rifle's Backblast Zone while its shot is aimed. */
  /** The chip on the hex of a LATW fired with the Backblast (Desperation) attack: everyone in its Location takes it. */
  'screen.latw.desperation': 'Backblast: 1 FP on all here',
  'screen.rcl.backblastZone': 'Backblast Zone: friendly units TI (C12.3)',

  /** The moving stack's badge on the map, built in steps: `badge` is what it says so far (its MF/MP left). */
  'screen.moveBadge.bypass': '{badge} · BYPASS',
  'screen.moveBadge.assault': '{badge} · ASSAULT MOVEMENT',
  'screen.moveBadge.road': '{badge} +1 road',
  'screen.moveBadge.smokeTried': '{badge} · smoke tried',
  /** `tried` of the stack's `of` smoke throwers have tried already this MPh. */
  'screen.moveBadge.smokeTriedSome': '{badge} · smoke tried {tried}/{of}',

  /** Full ASL CC Withdrawal into a building level (ASLRB A11.21): the handle's tag (L for level) and hint. */
  'screen.ccWithdraw.tag': 'L{level}',
  'screen.ccWithdraw.tagCx': 'L{level} · CX',
  'screen.ccWithdraw.hint': 'Withdraw into level {level} of {hex} (ASLRB A11.21)',
  'screen.ccWithdraw.hintCx': 'Withdraw into level {level} of {hex} (it becomes CX) (ASLRB A11.21)',

  /** Full ASL surrender (ASLRB A20.21): the badges on the surrendering stack and on the units that may take it. */
  'screen.surrender.badge': 'surrender · wheel: refuse',
  'screen.surrender.badgeMany': 'surrenders · wheel: refuse',
  /** `room` is the US# the receiving hex can still take. */
  'screen.surrender.takePrisoner': 'take prisoner · {room} US# room',
  'screen.surrender.noRoom': 'no room',

  /** Rout destinations on the map (ASLRB A10.51): L is for level. */
  'screen.routMap.levelTag': 'L{level} · {mf} MF',
  'screen.routMap.levelHint':
    'Designate level {level} of {hex} as its destination: {mf} MF (ASLRB A10.51)',
  'screen.routMap.interdiction': '⚠ Interdiction possible',
  'screen.routMap.destination': 'destination',
  'screen.routMap.destinationLevel': 'destination · level {level}',
  'screen.routMap.endViaMines': 'rout end · via minefield (optional)',
  'screen.routMap.end': 'rout end',
  /** The stairs handles of a routing unit's hex (ASLRB B23.4). */
  'screen.routMap.upTag': 'UP · L{level}',
  'screen.routMap.downTag': 'DOWN · L{level}',
  'screen.routMap.downGround': 'DOWN',
  'screen.routMap.up': 'Up the stairs of {hex} (ASLRB B23.4)',
  'screen.routMap.down': 'Down the stairs of {hex} (ASLRB B23.4)',
  'screen.routMap.upCrawl':
    'Up the stairs of {hex} (ASLRB B23.4): a Low Crawl of one Location (A10.52)',
  'screen.routMap.downCrawl':
    'Down the stairs of {hex} (ASLRB B23.4): a Low Crawl of one Location (A10.52)',

  /** Smoke grenades (SK1 3.3; WP, ASLRB A24.3) thrown from the moving stack. */
  'screen.smoke.wp': 'WP',
  'screen.smoke.smoke': 'Smoke',
  /** The letter on a thrower's handle. */
  'screen.smoke.wpGlyph': 'W',
  'screen.smoke.smokeGlyph': 'S',
  /** `kind` is screen.smoke.wp or screen.smoke.smoke, `loc` the target Location. */
  'screen.smoke.plannedHint': '{unit} throws {kind} into {loc}: click to take the throw back',
  /** `need` is the dr the throw needs. */
  'screen.smoke.throwerTag': '{unit} {kind} ≤ {need}',
  'screen.smoke.throwerNext':
    '{unit}: {kind} exponent {exponent}, dr ≤ {need}: throws next; click an amber hex',
  'screen.smoke.throwerHint':
    '{unit}: {kind} exponent {exponent}, dr ≤ {need}: click to have it throw next',
  'screen.smoke.throwTag': 'THROW · {mf} MF',
  'screen.smoke.throwHint':
    'Throw them together for {mf} MF of the whole stack; the defender may then fire at it (ASLRB A4.2, A8.1). Esc takes the plan back',
  'screen.smoke.noWpThrower': 'No unit in the stack may throw WP',
  'screen.smoke.noSmokeThrower': 'No unit in the stack may throw Smoke',
  /** The wheel that asks which Location of a hex the grenade goes into (ASLRB A24.1). */
  'screen.smoke.wheelTitle': '{kind} by {unit} into {hex}',
  'screen.smoke.intoLoc': '{kind} into {loc} · {mf} MF',
  'screen.smoke.intoLocUp': '{kind} into {loc} · {mf} MF · up',
  /** `need` is the dr that places the grenade. */
  'screen.smoke.places': 'dr ≤ {need} places it',
  'screen.smoke.placesUp':
    "dr ≤ {need} places it; then a subsequent dr of 1–3 puts it up there, 4–6 in the stack's own Location (ASLRB A24.1)",
  'screen.smoke.reach': "{kind} grenades go only into the stack's own hex or the next ({rule})",

  /** Full ASL Dash (ASLRB A4.63). */
  'screen.dash.dashing': 'Dashing → {hex}',
  'screen.dash.to': 'Dash to {hex}',
  'screen.dash.clickRoad':
    'Click the road hex to cross to {hex}, a numbered corner to Dash in Bypass, or another amber hex beyond the road (ASLRB A4.63)',
  'screen.dash.clickAmber': 'Click an amber hex beyond the road to Dash there (ASLRB A4.63)',
  /** A Dash in Bypass of a Woods-Road or Building-Road hex (ASLRB A4.63; Q&A to A4.63): a numbered corner of the road hex. */
  'screen.dash.bypassText': 'Dash in Bypass of {road} along {along}, crossing the road, to {to} · {mf} MF',
  /** `n` is the corner's number on the map. */
  'screen.dash.bypassTag': '{n} · Bypass {mf} MF',
  /** `text` is a bypassText. */
  'screen.dash.bypassHint':
    '{text}. In the road Location at that corner: First Fire at it there is Area Fire (Case J for ordnance), no obstacle TEM (ASLRB A4.63, A4.34)',

  /** Full ASL Infantry OVR (ASLRB A4.15). */
  'screen.ovr.placeSmc':
    'Put him in one of the amber hexes: an adjacent Accessible Location free of your units, not a minefield, Wire or Open Ground while another is left (ASLRB A4.151)',
  'screen.ovr.none': 'No Infantry OVR there',

  /** Full ASL Human Wave (ASLRB A25.23): drawing it up on the map. */
  'screen.hw.clickHelp':
    'Click an enemy hex for the target, one of your hexes to tick its units, or a HW Direction counter for the grain',
  'screen.hw.severalLocations':
    'Several Locations there: pick one on the wheel (right-click the hex)',
  /** Full ASL Human Wave (ASLRB A25.23): `label` is the "Human Wave…" entry, `leader` the leader who would lead it. */
  'screen.hw.cancelDraft': 'Cancel the Human Wave',
  'screen.hw.cancelDraftHint': 'Put the draft away: nothing is declared',
  'screen.hw.openBy': '{label} ({leader})',

  /** Full ASL Armored Assault (ASLRB D9.31): `afv` the AFV, `units` the Infantry, `rule` the citation. */
  'screen.aa.declare': 'Armored Assault with {afv}',
  'screen.aa.declareHint': '{units} move with it as one stack: +1 for the AFV, FFNAM but no FFMO; it goes no farther than they could ({rule})',
  'screen.aa.declareHintNone': 'Infantry that begin their MPh beneath the AFV may move with it ({rule})',
  'screen.aa.declareDoubleTime': 'Armored Assault with {afv} (Double Time)',
  'screen.aa.declareDoubleTimeHint': 'The Infantry Double Time: two MF more and CX, so the AFV may go farther with them ({rule}, A4.5)',
  'screen.aa.declareAssault': 'Armored Assault with {afv} (Assault Movement)',
  'screen.aa.declareAssaultHint': 'No FFNAM for the Infantry; they and the AFV go one hex at most, never with all their MF ({rule}, A4.61)',
  'screen.aa.doubleTimeNow': '{units}: Double Time now (+1 MF, CX)',
  'screen.aa.doubleTimeNowHint': 'One MF more for the Infantry with the AFV, and as far again for the AFV ({rule}, A4.5)',
  'screen.aa.noInfantry': 'No unmoved Good Order Infantry beneath this AFV',
  'screen.aa.stop': '{units}: stop here',
  /** The move panel: `left` MF of `cap` the Infantry moving with the AFV have (ASLRB D9.31). */
  'screen.aa.mfLeft': '{units}: {left} of {cap} MF (the AFV goes no farther than they could)',
  'screen.aa.mfRow': 'Infantry with it',
  'screen.aa.stopHint': 'They end their MPh here; the AFV goes on alone, no farther than they could have taken it ({rule})',
  'screen.aa.split': '{units}: go on alone after the AFV',
  'screen.aa.splitHint': 'They leave the AFV and move on with their MF left once its move is over ({rule})',
  'screen.aa.first': '{units}: move on first, the AFV after them',
  'screen.aa.firstHint': 'They leave the AFV and finish their MPh now; the AFV (and its platoon) moves on after them ({rule})',

  /** A Banzai Charge (SK4 8.1.8.6): drawing it up on the map. */
  'screen.banzai.clickHelp':
    'Click an enemy hex for the target, or one of your hexes to tick its units',

  /** The wheel of a DC placed from a moving stack (SK4 4.3; ASLRB A23.3, B30.31, B23.9221). */
  'screen.dcWheel.title': 'DC on {hex}',
  /** A pillbox's Defense Modification (ASLRB B30.31): CA or NCA. */
  'screen.dcWheel.dmCa': '+{dm} CA',
  'screen.dcWheel.dmNca': '+{dm} NCA',
  'screen.dcWheel.pillbox': 'DC on the pillbox in {hex} ({dm}, {mf} MF)',
  'screen.dcWheel.pillboxHintCa':
    'Placed against the pillbox: it attacks its contents in the AFPh with the CA Defense Modification, and an Original KIA (its number +2) at least that eliminates it (ASLRB B30.31, B30.92)',
  'screen.dcWheel.pillboxHintNca':
    'Placed against the pillbox: it attacks its contents in the AFPh with the NCA Defense Modification, and an Original KIA (its number +2) at least that eliminates it (ASLRB B30.31, B30.92)',
  'screen.dcWheel.intoLoc': 'DC into {loc}',
  'screen.dcWheel.onHill': 'DC on {hex} (the hill)',
  'screen.dcWheel.onLoc': 'DC on {hex} ({loc})',
  'screen.dcWheel.locHint':
    'Place the DC in that Location: it attacks everything there in the Advancing Fire Phase',
  'screen.dcWheel.onHexMf': 'DC on {hex} · {mf} MF',
  'screen.dcWheel.placeHint':
    'Place the DC in the Location: it attacks everything there in the Advancing Fire Phase (30 FP)',
  'screen.dcWheel.placeHintFortified':
    'Place the DC in the Location: it attacks everything there in the Advancing Fire Phase (30 FP, the fortified TEM)',
  /** `hex` is the building hex, `from` the stack's: the hexside between them. */
  'screen.dcWheel.breach': 'Breach {hex}/{from} · 1 MF',
  'screen.dcWheel.breachHintKnown':
    'Place the DC against the hexside: in the AFPh a NMC or better Breaches it and the same DR attacks the units inside as Area Fire; then Infantry may enter through it (ASLRB B23.9221)',
  'screen.dcWheel.breachHint':
    'Place the DC against the hexside, not knowing whether the Location is fortified: in the AFPh the DR takes the fortified TEM; a NMC or better Breaches a Fortified Location, and shows it, or shows that it is not fortified; the same DR attacks the units inside as Area Fire (ASLRB B23.9221)',

  /** The wheel that asks where a moving stack goes in a hex. */
  'screen.moveWheel.into': 'Into {hex}',
  'screen.moveWheel.bunker': 'Along the trench into the bunker ({mf} MF)',
  'screen.moveWheel.bunkerHint':
    'As if the bunker were a trench: one MF, no FFNAM, FFMO or Snap Shot (ASLRB B30.8, B27.54)',
  /** `mf` is the step's cost, or ? when unknown. */
  'screen.moveWheel.intoMf': 'Into {hex} ({mf} MF)',
  'screen.bridgeMove.onto': 'Onto the bridge ({mp} {unit})',
  'screen.bridgeMove.ontoHint': 'Along the road onto the bridge, a Location of its own at the road\'s level (ASLRB B6.4)',
  'screen.bridgeMove.beneath': 'Beneath the bridge ({mp} {unit})',
  'screen.bridgeMove.beneathHint': 'Down into the Depression beneath the bridge: no LOS to or from the bridge, +1 vs Indirect Fire (ASLRB B6.2, B6.32, B6.4)',
  'screen.moveWheel.groundHint': 'Onto the ground of the hex, outside the pillbox',
  'screen.moveWheel.minimumMoveHint':
    'One hex as the whole MPh, at any cost; it counts the full cost as spent (ASLRB A4.134)',

  /** Advancing into a hex with a foxhole or trench (ASLRB B27.44): `name` is the entrenchment. */
  'screen.advance.into': 'Advance into {hex}',
  'screen.advance.onTop': 'On top of the {name}',
  'screen.advance.beneath': 'Advance beneath the {name}',
  'screen.advance.beneathHint':
    'Beneath it at once, an enemy-held one included: capacity is per side (ASLRB B27.44, A4.7)',

  /** A tracked vehicle entering woods (SK4 1.1.1): at half its MP, or with all of them. */
  'screen.woodsEntry.noBog': 'no Bog Check (a Dummy stack)',
  /** `drm` is the Bog Check's DRM, signed (+1, -1). */
  'screen.woodsEntry.bog': 'Bog Check {drm} DRM',
  'screen.woodsEntry.half': 'Enter at half MP ({mp} MP)',
  /** `bog` is screen.woodsEntry.bog or screen.woodsEntry.noBog. */
  'screen.woodsEntry.halfHint': '{bog}; {left} MP left after it ({rule})',
  'screen.woodsEntry.all': 'Enter with all MP ({mp} MP)',
  'screen.woodsEntry.allHint':
    '{bog}; uses every MP it has left, and it may still stop ({rule})',

  /** Into a Woods-Road or Orchard-Road hex along the road (SK1 1.1.1, SK4 1.1.1): the road or the trees. */
  'screen.pushWheel.title': 'Push into {hex}',
  'screen.pushWheel.push': 'Push {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.lowAmmo': 'Place Low Ammo on {gun}, then push {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.road': 'along the road ',
  'screen.pushWheel.woods': 'into the woods ',
  'screen.pushWheel.pushHint': 'Make the Manhandling DR for this hex.',
  'screen.pushWheel.lowAmmoHint':
    'A Low Ammo counter goes on the Gun before the DR: -2 to this and every later Manhandling DR, and its B# becomes an X# with a new B# one less (ASLRB C10.3, D3.71).',
  'screen.roadOrWoods.road': 'Along the road ({mf} MF)',
  'screen.roadOrWoods.orchardRoadHint':
    'Keeps the road bonus. Against Defensive First Fire: -1 FFMO from a firer whose LOS stays on the road in this hex ({rule} Orchard-Road)',
  'screen.roadOrWoods.orchard': 'Into the orchard ({mf} MF)',
  'screen.roadOrWoods.orchardHint':
    'Not Open Ground: no FFMO; gives up the road bonus ({rule})',
  'screen.roadOrWoods.roadRoutHint':
    'Open to Interdiction here, unless the enemy sees the hex through its trees ({rule})',
  'screen.roadOrWoods.roadHint':
    'Keeps the road bonus. Against Defensive First Fire: no Woods TEM and -1 FFMO, unless the firer sees the hex through its trees ({rule})',
  'screen.roadOrWoods.woods': 'Into the woods ({mf} MF)',
  'screen.roadOrWoods.woodsRoutHint': 'Not open to Interdiction here ({rule})',
  'screen.roadOrWoods.woodsHint':
    '+1 Woods TEM against Defensive First Fire; gives up the road bonus ({rule})',

  /** The First Fire panel's first sentence: what the enemy stack has just done in `where` (a hex). */
  'screen.firstFire.wireExit':
    'Enemy units made their Wire Exit dr in {where}: {drs} (ASLRB B26.4).',
  /** `attacks` lists screen.firstFire.mineLeaving / mineEntering, joined with screen.firstFire.minesJoin. */
  'screen.firstFire.mines': 'Enemy units moving in {where} survived a minefield attack {attacks}.',
  'screen.firstFire.mineLeaving': 'leaving {hex}',
  'screen.firstFire.mineEntering': 'entering {hex}',
  /** The separator between minefield attacks (spaces included). */
  'screen.firstFire.minesJoin': ' and ',
  /** `roadblock` names its hexside, as two hexes. */
  'screen.firstFire.roadblock':
    'Enemy units are crossing the roadblock {roadblock} into {where} (+1 MF; the +2 wall TEM against a firer without Wall Advantage over it, ASLRB B29.3, B9.31).',
  /** `name` is the entrenchment (foxhole, trench…). */
  'screen.firstFire.goingBeneath':
    'Enemy units are going beneath the {name} in {where} (+2 TEM and no FFMO once there, ASLRB B27.3, B27.42).',
  'screen.firstFire.climbingOut':
    'Enemy units are climbing out of the {name} in {where} (no TEM on top; FFMO in Open Ground, ASLRB B27.42).',
  'screen.firstFire.moving': 'Enemy units are moving in {where}.',
  'screen.firstFire.movingBeneath':
    'Enemy units are moving in {where} beneath the {name} (+2 TEM, no FFMO).',
  /** `units` names the moving units the player knows of; `count` is how many move in all. */
  'screen.firstFire.unitsMoving': {
    one: 'Enemy {units} is moving in {where}.',
    other: 'Enemy {units} are moving in {where}.',
  },
  'screen.firstFire.unitsMovingBeneath': {
    one: 'Enemy {units} is moving in {where} beneath the {name} (+2 TEM, no FFMO).',
    other: 'Enemy {units} are moving in {where} beneath the {name} (+2 TEM, no FFMO).',
  },
  /** Moving units the player does not know (SK4 8.3), in the list of screen.firstFire.unitsMoving. */
  'screen.firstFire.concealedUnits': { one: 'a concealed unit', other: '{count} concealed units' },
  /** Defensive First Fire after a Human Wave or Banzai Impulse; `hexes` lists the other hexes, joined by ", ". */
  'screen.firstFire.hwOver':
    'Human Wave Impulse over: you may fire at the HW Units at each Location they stand in (ASLRB D14.32), one at a time: a mandatory TPBF where they entered your Location comes before any other (A8.312), the rest in any order. Now {hex}. Pass when done here.',
  'screen.firstFire.hwOverOthers':
    'Human Wave Impulse over: you may fire at the HW Units at each Location they stand in (ASLRB D14.32), one at a time: a mandatory TPBF where they entered your Location comes before any other (A8.312), the rest in any order. Now {hex}; to fire at {hexes} first, right-click that hex. Pass when done here.',
  'screen.firstFire.cwOver':
    'Cavalry Wave Impulse over: you may fire at the Cavalry at each Location it stands in (ASLRB A13.62, D14.32), one at a time: a mandatory TPBF where it entered your Location comes before any other (A8.312), the rest in any order. Now {hex}. Pass when done here.',
  'screen.firstFire.cwOverOthers':
    'Cavalry Wave Impulse over: you may fire at the Cavalry at each Location it stands in (ASLRB A13.62, D14.32), one at a time: a mandatory TPBF where it entered your Location comes before any other (A8.312), the rest in any order. Now {hex}; to fire at {hexes} first, right-click that hex. Pass when done here.',
  'screen.firstFire.banzaiOver':
    'Banzai Impulse over: you may fire at any of the Banzai units (SK4 8.1.8.6), one hex at a time. Now {hex}. Pass when done here.',
  'screen.firstFire.banzaiOverOthers':
    'Banzai Impulse over: you may fire at any of the Banzai units (SK4 8.1.8.6), one hex at a time. Now {hex}; to fire at {hexes} first, declare your firers and right-click that hex. Pass when done here.',
  /** `fire` is the bold screen.firstFire.fire. */
  'screen.firstFire.ending':
    'Enemy units have stopped in {hex} with movement left: your last chance to fire at them there before another unit moves ({rule}). Select your firers (shift-click hexes, tick units), then right-click the stack (or press and hold on it): {fire} Or pass.',
  /** Follows screen.firstFire.wireExit, mines, roadblock or their likes. */
  'screen.firstFire.select':
    'Select your firers (shift-click hexes, tick units), then right-click the moving stack (or press and hold on it): {fire} Or pass and let them move on.',
  'screen.firstFire.fire': 'Fire!',
  'screen.firstFire.motionHint':
    'Or a vehicle may try for Motion instead of firing ({rule}): dr ≤ the MP the mover has spent in its LOS puts it in Motion and lets it change its facing.',
  /** `arrow` is a decorative arrow, `mp` the MP the mover has spent in its LOS. */
  'screen.firstFire.motionAttempt': 'Motion attempt: {vehicle} {arrow} dr ≤ {mp}',
  /** As motionAttempt, with the drm to the dr (`drm`, e.g. "+3": a platoon's +n, ASLRB D14.211). */
  'screen.firstFire.motionAttemptDrm': 'Motion attempt: {vehicle} {arrow} dr {drm} ≤ {mp}',
  /** `weapons` lists the weapons that kept ROF, joined by ", ". */
  'screen.firstFire.rofChoice':
    "{weapons} kept ROF: it stays unmarked and may fire again, in {hex} as many times as the MF spent there allow and then at each new MF, or give the ROF up to leave the attack's Residual FP in {hex} instead ({rule}). Passing keeps it.",

  /** A list of names: `list` holds all but the last, joined with commas. */
  'screen.list.and': '{list} and {last}',

  /** A moving stack's step into a foxhole or trench hex (ASLRB B27.4, B27.54): `name` is the entrenchment. */
  'screen.beneath.enter': 'Enter {hex}',
  'screen.beneath.enterMf': 'Enter {hex} ({mf} MF)',
  'screen.beneath.onTopHint': 'On top of the {name}: First Fire and FFMO as usual',
  'screen.beneath.alongTrench': 'Along the trench into {hex} ({mf} MF)',
  'screen.beneath.goBeneath': 'Enter and go beneath the {name} ({mf} MF)',
  'screen.beneath.alongTrenchHint':
    'Connecting trenches: one MF whatever the terrain, beneath throughout, no FFNAM, FFMO or Snap Shot (ASLRB B27.54)',
  'screen.beneath.goBeneathHint':
    'One expenditure: no First Fire in between, +2 TEM and no FFMO once beneath; Residual FP and Snap Shots still hit on the way in (ASLRB B27.4)',

  /** A moving stack's step into a Known minefield (ASLRB B28.41, B28.61, B24.74). */
  'screen.minefield.enter': 'Enter {hex} (minefield attack)',
  /** `cost` is the step's cost, or ? when unknown. */
  'screen.minefield.enterMf': 'Enter {hex} (minefield attack) · {cost} MF',
  'screen.minefield.enterMp': 'Enter {hex} (minefield attack) · {cost} MP',
  'screen.minefield.enterHint':
    'The minefield attacks the stack on entry, and again when it leaves (ASLRB B28.41)',
  /** Along a Trail Break (TB): Infantry, or a vehicle. */
  'screen.minefield.tb': 'Enter along the TB (2× MF, no attack, −1 to First Fire)',
  'screen.minefield.tbCost': 'Enter along the TB (2× MF, no attack, −1 to First Fire) · {cost}',
  'screen.minefield.tbVehicle': 'Enter along the TB (2× MP, no attack)',
  'screen.minefield.tbVehicleCost': 'Enter along the TB (2× MP, no attack) · {cost}',
  'screen.minefield.tbHint':
    'Twice the normal cost across a Trail Break hexside, free of minefield attack (ASLRB B28.61, B13.4212)',
  'screen.minefield.clear': 'Enter and clear (all MF, TI, partial TB)',
  'screen.minefield.notFromHere': 'Not from here',
  /** The TB's second hexside, toward a hex, or by its number when no hex is there. */
  'screen.minefield.tbToward': 'TB out toward {hex}',
  'screen.minefield.tbTowardSide': 'TB out toward hexside {side}',
  'screen.minefield.tbTowardHint': 'If cleared, a Trail Break from the {hex} hexside to this one',
  'screen.minefield.clearHint':
    'Free of attack: every MF spent entering, TI; a Final DR ≤ 2 at the end of the CCPh places the TB (ASLRB B24.74)',

  /** A rout step into a foxhole, trench or pillbox hex (ASLRB B27.41, B30.5). */
  'screen.routWheel.into': 'Rout into {hex}',
  'screen.routWheel.groundHint':
    'Onto the ground of the hex, outside the pillbox: open to Interdiction as its terrain says',
  /** `name` is the entrenchment. */
  'screen.routWheel.beneath': 'Rout beneath the {name} (+{mf} MF)',
  'screen.routWheel.beneathHint':
    'The extra MF paid on entering: no Interdiction in this hex (ASLRB B27.41)',
  'screen.routWheel.pillbox': 'Rout into the pillbox (+{mf} MF, no Interdiction here)',
  'screen.routWheel.pillboxHint':
    'A building for rout: the hex and the pillbox in one expenditure, so no Interdiction in this hex; its MF does not count toward the nearest building (ASLRB B30.5, B30.41, A10.531)',
  'screen.routWheel.onTopHint':
    'Through the hex on top of the {name}: open to Interdiction as its terrain says',
  /** A rout step into a shellhole hex (ASLRB B2.4): `mf` the MF of that entry. */
  'screen.routWheel.shellhole': 'Rout into the shellhole in {hex} ({mf} MF)',
  'screen.routWheel.shellholeHint': 'In the shellhole: not Open Ground, so no Interdiction in this hex (ASLRB B2.4)',
  'screen.routWheel.shellholeOg': 'Rout into {hex} as Open Ground ({mf} MF, may be Interdicted)',
  'screen.routWheel.shellholeOgHint':
    'Entered at the Open Ground cost: Open Ground for Interdiction in this hex (ASLRB B2.4, B1.13)',
  /** `loc` is a Location's name (screen.loc). */
  'screen.routWheel.intoLoc': 'Rout into {loc}',
  'screen.routWheel.connectionHint': 'Its sole action this phase: the rout ends there (S70 SSR 2)',
  'screen.routWheel.caveHint': 'Into the Cave Location (S70 SSR 2)',
  'screen.routWheel.outOfPillbox': 'Rout out of the pillbox · 1 MF',
  'screen.routWheel.intoPillbox': 'Rout into the pillbox · 1 MF',
  'screen.routWheel.outOfPillboxHint': 'Onto the ground of the hex, then on (ASLRB B30.4)',
  'screen.routWheel.intoPillboxHint':
    'A building for rout and rally: a broken unit inside is never forced to rout (ASLRB B30.5)',
  'screen.routWheel.stairsUp': 'Up the stairs to level {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDown': 'Down the stairs to level {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDownGround': 'Down the stairs · {mf} MF (B23.4)',
  'screen.routWheel.stairsHint':
    'A rout step to another Location of this hex (ASLRB A10.51: rout is by Location; B23.4: the stairs)',
  'screen.routWheel.stopHere': 'Stop here',
  'screen.routWheel.stopHereHint': 'End the rout in this building or woods hex',
  'screen.routWheel.endHere': 'End rout here',
  'screen.routWheel.endHereHint':
    'Reduced to a HS by the minefield: it may continue its rout or end it here (ASLRB B28.413)',
  'screen.routWheel.wire': 'Wire Exit dr (get beneath the Wire)',
  'screen.routWheel.wireHint':
    'One die: that many rout MF to get beneath; above the MF left, hung up on top (ASLRB B26.41)',
  'screen.routWheel.intoHint': 'The rout goes on into this hex',
  'screen.routWheel.routOn': 'Rout on… click an amber hex',
  /** `ends` lists the ROUT END hexes, joined by screen.dcHover.or. */
  'screen.routWheel.notReachedEnds':
    'It has not reached a building or woods hex it may end in ({ends}, marked ROUT END): the amber hexes are where it may go next',
  'screen.routWheel.notReached':
    'It has not reached a building or woods hex it may end in (marked ROUT END): the amber hexes are where it may go next',
  'screen.routWheel.rout': 'Rout {unit}',
  'screen.routWheel.stay': 'Stay here',
  /** `reason` is screen.rout.reasonAdjacent or reasonOpenGround. */
  'screen.routWheel.mustRout': 'Must rout: {reason}',
  'screen.routWheel.inPillbox':
    'Not forced to rout: inside a pillbox (ASLRB B30.5); it may still be made DM',
  'screen.routWheel.noRout': 'Does not rout',
  'screen.routWheel.noHex': 'No hex to rout to',
  'screen.routWheel.noHexHint': 'No legal rout this phase',
  'screen.routWheel.alone': 'Rout alone… click a hex',
  'screen.routWheel.clickHex': 'Rout… click a hex',
  'screen.routWheel.clickHexHint': 'Select it; the amber hexes are where it may go, click one',
  'screen.routWheel.withLeader': 'Rout with {leader}… click a hex',
  'screen.routWheel.withLeaderHint':
    'The leader routs along: his DRM helps the Interdiction MC, but he dies if it fails',
  'screen.routWheel.withLeaderWoundedHint':
    'The leader routs along: his DRM helps the Interdiction MC, but he dies if it fails; he is wounded, so the two rout only as far as his three MF reach ({rule})',
  'screen.routWheel.withLeaderShortHint':
    'The leader routs along: his DRM helps the Interdiction MC, but he dies if it fails; his SW (or a wound) cost him MF, and the two rout only as far as his MF reach (ASLRB A10.711, A4.42, A17.2)',
  'screen.routWheel.withLeaderBarred': 'Rout with {leader}',
  'screen.routWheel.mustRoutUnit': '{unit} (must rout)',
  /** `why` is the rules' reason. */
  'screen.routWheel.cannotRout': 'Cannot rout: {why}',
  'screen.routWheel.mayRout': 'May rout or stay',
  'screen.routWheel.lowCrawl': 'Low Crawl',
  'screen.routWheel.lowCrawlHint': 'Click-to-rout uses Low Crawl',
  'screen.routWheel.select': 'Select to rout',
  'screen.routWheel.selectHint':
    'Select the first broken unit here and a leader to go with it ({rule}: units rout one at a time)',

  /** A Location's name, inside a sentence ("Fire at the pillbox"). */
  'screen.loc.cave': 'the Cave in {hex}',
  'screen.loc.connection': 'the Connection Location',
  'screen.loc.pillbox': 'the pillbox',
  'screen.loc.level': 'level {level}',
  'screen.loc.outsidePillbox': 'outside the pillbox',
  'screen.loc.ground': 'the ground',

  /** The wheel's "Preview attack" entries (ASLRB A2.8; a pillbox's, B30.34). */
  'screen.preview.hint': 'Show FP, column and DRM in the panel first',
  'screen.preview.attack': 'Preview attack',
  /** `label` names the target Location. */
  'screen.preview.attackAt': 'Preview attack · {label}',
  'screen.preview.pillbox': 'Pillbox',
  'screen.preview.pillboxUnknown': 'Pillbox (contents unknown)',
  /** `names` lists the enemy units seen there. */
  'screen.preview.pillboxNames': 'Pillbox: {names}',
  'screen.preview.outsideNames': 'Outside the pillbox: {names}',
  'screen.preview.locNames': '{loc}: {names}',
  /** `hint` is screen.preview.hint or screen.fire.selectFirersFirst. */
  'screen.preview.pillboxOnly': 'Affects only the pillbox (ASLRB B30.34). {hint}',
  'screen.preview.outsideOnly': 'Affects only units outside the pillbox (ASLRB B30.34). {hint}',
  /** The fire preview: `column` is the bold IFT column, `drm` the signed DRM or its range. */
  'screen.preview.sprayLoc': '{hex}: {fp} FP → {column} col · DRM {drm}',
  'screen.preview.headline': '{fp} FP → {column} col · DRM {drm}',
  'screen.preview.residualOnly': 'no moving unit here: Residual FP only (A9.52)',

  /** S70's Connection Location (SSR 2), which is on no board: its orders in the side panel. */
  'screen.connection.moveThese': 'Move these {n} out…',
  'screen.connection.moveUnit': 'Move {unit} out…',
  'screen.connection.into': 'Into {loc} · all MF',
  'screen.connection.intoHint': 'They emerge concealed (S70 SSR 2)',
  'screen.connection.advance': 'Advance into {loc}',
  'screen.connection.rout': 'Rout {unit} into {loc}',
  /** The connection box (caves, S70): set up the picked unit there. */
  'screen.connection.setUpHere': 'Set up {unit} here',
  'screen.connection.setUpGroup': 'Set up {n} units here',

  'screen.move.end': 'End move',
  'screen.move.cancel': 'Cancel move',
  'screen.move.cancelHint': 'No MF spent yet: they may still move later this phase',

  /** A scenario's once-per-turn dr choice that must be answered first (#373): `rule` names it. */
  'screen.scenarioChoice.fallback': 'scenario choice',
  'screen.scenarioChoice.resolveFirst': 'Resolve {rule} first',
  'screen.scenarioChoice.resolveHint':
    'Choose “Make the dr” or “Not this turn” in the Orders panel before continuing the phase.',

  /** The action wheel's entries common to many phases. */
  'screen.wheel.selectStack': 'Select stack',
  'screen.wheel.selectStackHint': 'Select every unit here',

  /** A Gun's shot lined up (Bounding First Fire too, SK4 3.3.2.2). */
  'screen.gun.turnAndFire': 'Turn the turret and fire at this hex',
  'screen.gun.fireHere': 'Fire at this hex',
  'screen.gun.turnAndFireHint':
    'The target is outside the Turret Covered Arc: the turret turns first (To Hit DRM)',
  'screen.gun.fireHereHint': 'Roll To Hit against this hex',
  'screen.gun.preview': 'Preview shot',
  'screen.gun.previewHint': 'Show the To Hit number and DRM in the panel first',
  'screen.gun.cancel': 'Cancel shot',

  /** A moving vehicle's MGs in Bounding First Fire (SK4 3.3.2.2, 7.8). */
  'screen.bff.fireMgs': 'Fire MGs at this hex',
  'screen.bff.fireMgsHint':
    'Half FP in the MPh, a quarter while not stopped; any MG whose arc misses the target stays silent ({rule})',
  'screen.bff.cancel': 'Cancel MG fire',
  /** Bounding First Fire (SK4 3.3.2.2): a moving vehicle's MA and MGs. */
  'screen.bff.group': 'Bounding First Fire…',
  /** `from` and `to` are the MA's To Hit DRM range. */
  'screen.bff.groupHint':
    "Fire while moving: the MA at +{from} to +{to} by MP spent in the target's LOS (stop first or the lower die counts twice); the MGs at half FP, a quarter while not stopped",
  'screen.bff.mgsHint':
    'Half FP in the MPh (a quarter while not stopped); then click the target hex. Firing the MGs forfeits the Advancing Fire Phase.',
  'screen.bff.mgsHintMany':
    'Half FP in the MPh (a quarter while not stopped); then click the target hex. Firing the MGs forfeits the Advancing Fire Phase. Any MG whose arc misses the target stays silent.',
  /** `mgs` lists the MGs with their FP (BMG 2 + CMG 2). */
  'screen.bff.mgs': 'MGs ({mgs})…',
  'screen.bff.mgOnly': '{mg} only…',
  /** Full ASL: the vehicle's Inherent FT in its MPh; `fp` its FP. */
  'screen.bff.ft': 'FT ({fp})…',
  /** The Secondary Armament (ASLRB D1.34), e.g. "SA B75". */
  'screen.bff.sa': 'SA {sa}',
  'screen.bff.ftHint': 'Bounding First Fire does not halve a FT\'s FP; Motion Fire does, while the vehicle is in Motion or has not stopped. Then click the target hex ({rule})',

  /** Full ASL: the Location of a building hex to set up in (ASLRB A2.8, B23.42; a pillbox, B30.1; S70's Cave, SSR 2). */
  'screen.setupLevel.cave': 'Set up in the Cave',
  'screen.setupLevel.pillbox': {
    one: 'Set up in the pillbox (room for {count} squad)',
    other: 'Set up in the pillbox (room for {count} squads)',
  },
  'screen.setupLevel.level': 'Set up at level {level}',
  'screen.setupLevel.hill': 'Set up on the hill',
  'screen.setupLevel.outsidePillbox': 'Set up outside the pillbox',
  'screen.setupLevel.ground': 'Set up on the ground',
  'screen.setupLevel.crest': 'Set up in Crest status facing {facing} (ASLRB A2.9, B20.9)',
  'screen.setupLevel.inDepression': 'Set up IN the Depression',
  /** `who` is a unit's name or screen.setupLevel.theseUnits; `where` one of the screen.setupLevel.in… / on… phrases. */
  'screen.setupLevel.hint': '{who} {where}; tick units in the stack card to move only some',
  'screen.setupLevel.pickedHint': '{who} {where}. Only this hex changes. All counters are then deselected.',
  'screen.setupLevel.theseUnits': 'These {n} units',
  'screen.setupLevel.inCave': 'in the Cave Location, under the Cave counter (+2 TEM; S70 SSR 2)',
  'screen.setupLevel.inPillbox': 'inside the pillbox, a Location of its own (ASLRB B30.1, B30.111)',
  'screen.setup.concealLevel': '{label}: level {level}',
  'screen.setup.concealGround': '{label}: ground level',
  'screen.setupLevel.onLevel': 'on level {level} of the building (Level counter, ASLRB B23.421)',
  'screen.setupLevel.onGround': 'on the ground level',

  /** Setting up hidden by a special rule: `rule` names it. */
  'screen.setupHide.ssr': 'SSR',
  /** The rule named when the units hiding are a Field Phone's Observer and his stack (full ASL). */
  'screen.setupHide.fieldPhone': 'ASLRB C1.23: a Field Phone and its Observer',
  'screen.setupHide.showUnit':
    'Show {unit} and its weapons: hidden units are placed on the map when they fire or move or an enemy unit enters or tries to enter the hex ({rule})',
  'screen.setupHide.hideUnit':
    'Hide {unit} and its weapons: hidden units are placed on the map when they fire or move or an enemy unit enters or tries to enter the hex ({rule})',
  'screen.setupHide.showStack':
    'Show this stack and its weapons: hidden units are placed on the map when they fire or move or an enemy unit enters or tries to enter the hex ({rule})',
  'screen.setupHide.hideStack':
    'Hide this stack and its weapons: hidden units are placed on the map when they fire or move or an enemy unit enters or tries to enter the hex ({rule})',
  /** Added to the hint above (`hint`) when the stack holds a Gun that may use HIP. */
  'screen.setupHide.gunHip':
    '{hint}; a Gun hides by HIP with its crew (SK4 6.4), free of the allowance',
  /** As screen.setupHide.gunHip, in a full ASL game. */
  'screen.setupHide.gunHipFull':
    '{hint}; an Emplaced Gun hides by HIP with its manning crew (ASLRB A12.34), free of the allowance',
  /** Added to the hint above: `se` squad equivalents of the rule's `count` are hidden so far. */
  'screen.setupHide.quota': {
    one: '{hint}; {se} of {count} squad equivalent hidden so far',
    other: '{hint}; {se} of {count} squad equivalents hidden so far',
  },

  /** Fortification counters placed in the setup (full ASL): `name` is the counter's kind. */
  'screen.fortSetup.inTheOpen': '{name}: set up in the open',
  'screen.fortSetup.hidden': '{name}: set up hidden',
  'screen.fortSetup.knownMinesHint':
    'A Known or Dummy minefield is placed on the board (ASLRB B28.45, B28.47)',
  'screen.fortSetup.minesHint':
    'A minefield is recorded, never on the board until it attacks (ASLRB B28.1)',
  'screen.fortSetup.inTheOpenHint': 'Place it on the board for all to see',
  'screen.fortSetup.hiddenHint':
    'Hidden until a Good Order enemy unit has a LOS to it within 16 hexes (at any range outside Concealment Terrain), a unit in it loses concealment, or its TEM is claimed (ASLRB A12.33)',
  'screen.fortSetup.roadblockSide': 'Roadblock: choose the hexside…',
  'screen.fortSetup.roadblockSideHint':
    'The road hexside it obstructs: pick one on the map (ASLRB B29.1)',
  'screen.fortSetup.pillboxFace': 'Pillbox: face toward…',
  'screen.fortSetup.pillboxFaceHint':
    'Covered Arc: {arc} · pick a hexspine on the map (ASLRB B30.1)',
  'screen.fortSetup.pillboxFaceHintNone':
    'Covered Arc: none yet · pick a hexspine on the map (ASLRB B30.1)',
  'screen.fortSetup.takeBack': 'Take the {name} back',
  'screen.fortSetup.takeBackHint': 'Back to the tray',

  /** Full ASL: units set up beneath a foxhole, trench or A-T Ditch, or Wire (ASLRB B27.1, B27.51, B26.4). */
  'screen.setupBeneath.onTopWire': 'Set up on top of the Wire',
  /** `name` is the counter's kind (trench, A-T Ditch…). */
  'screen.setupBeneath.onTop': 'Set up on top of the {name}',
  'screen.setupBeneath.beneathWire': 'Set up beneath the Wire',
  'screen.setupBeneath.inFoxhole': {
    one: 'Set up in the foxhole (room for {count} squad)',
    other: 'Set up in the foxhole (room for {count} squads)',
  },
  'screen.setupBeneath.beneath': 'Set up beneath the {name}',
  /** The `where` of screen.setupLevel.hint for these entries. */
  'screen.setupBeneath.whereOnTopWire': 'on top of the counter, outside it (ASLRB B26.4)',
  'screen.setupBeneath.whereBeneathWire': 'beneath the Wire (ASLRB B26.4)',
  'screen.setupBeneath.whereOnTopFoxhole':
    'on top of the counter, outside it (ASLRB B27.1, B27.12)',
  'screen.setupBeneath.whereInFoxhole': {
    one: 'in the foxhole (room for {count} squad) (ASLRB B27.1, B27.12)',
    other: 'in the foxhole (room for {count} squads) (ASLRB B27.1, B27.12)',
  },
  'screen.setupBeneath.whereOnTopTrench': 'on top of the counter, outside it (ASLRB B27.51)',
  'screen.setupBeneath.whereBeneath': 'beneath the {name} (ASLRB B27.51)',
  'screen.setupBeneath.vehicleOnTop': '{vehicle}: on top of the {name}',
  'screen.setupBeneath.vehicleBeneath': '{vehicle}: beneath the {name}',
  'screen.setupBeneath.vehicleOnTopHint':
    'Back on top: it may move, but a tracked vehicle checks for Bog changing VCA in a trench hex (ASLRB B27.55)',
  'screen.setupBeneath.vehicleBeneathHint':
    'Beneath the {name}: Hull Down, never moves (no Start MP, VCA change or Motion), outside its Infantry capacity (ASLRB B27.51, B27.52)',

  /** Full ASL Dummy "?" in the setup (ASLRB A12.11, A12.12): `left` of the OB's `total` "?" are left. */
  'screen.dummy.add': 'Add a Dummy "?" ({left} of {total} "?" left)',
  'screen.dummy.addStack': 'Add a Dummy stack (2 "?") ({left} of {total} "?" left)',
  'screen.dummy.notTerrain':
    'Not terrain listed in red on the Terrain Chart: no OB "?" may be placed there (ASLRB A12.12)',
  /** `why` is the rules' reason the hex is outside the setup area. */
  'screen.dummy.outside': '{why} (ASLRB A2.9)',
  'screen.dummy.big58Here': 'A ⅝" Dummy stack is here: it takes no ½" "?" (ASLRB A12.11)',
  'screen.dummy.notEnoughOb': 'Not enough "?" left: the OB gives {total}',
  'screen.dummy.notEnoughObStack':
    'Not enough "?" left: the OB gives {total}, and a Dummy stack needs two (A12.1 footnote 18)',
  'screen.dummy.addHint':
    'A "?" with nothing beneath it: it moves as if it held a real unit until the enemy finds it out (ASLRB A12.11)',
  'screen.dummy.takeBack': 'Take a Dummy "?" back',
  'screen.dummy.loneBack': 'A lone "?" may not stand alone: both go back (A12.1 footnote 18)',
  'screen.dummy.oneBackTray': 'One "?" back to the tray',
  'screen.dummy.oneBack': 'One "?" back',
  /** Dummies entering with reinforcements, offboard. */
  'screen.dummy.notEnoughEntering': 'Not enough "?" left: the entering forces bring {total}',
  'screen.dummy.notEnoughEnteringStack':
    'Not enough "?" left: the entering forces bring {total}, and a Dummy stack needs two (A12.1 footnote 18)',
  'screen.dummy.addEnteringHint':
    'An OB "?" with nothing beneath it, entering with these reinforcements this turn only (ASLRB A12.11)',
  'screen.dummy.big58Alone':
    'A ⅝" Dummy stack takes no other "?" and no unit beneath it in its Location (ASLRB A12.11)',
  'screen.dummy.add58Vehicle':
    'Add a ⅝" Dummy stack (2 "?") as a vehicle ({left} of {total} "?" left)',
  'screen.dummy.add58VehicleHint':
    'Two ⅝" "?" with nothing beneath, claiming to be a vehicle; entering with these reinforcements this turn only (ASLRB A12.11, A12.2)',
  'screen.dummy.add58': 'Add a ⅝" "?" to the Dummy stack',
  'screen.dummy.noneLeftEntering': 'No "?" left: the entering forces bring {total}',
  'screen.dummy.add58Hint': 'One more ⅝" "?" on the stack (ASLRB A12.11)',
  'screen.dummy.takeBack58': 'Take a ⅝" "?" back',
  'screen.dummy.oneBack58': 'One ⅝" "?" back',

  /** A vehicle's entries in the setup wheel (SK4 3.2.4, 7.7). */
  'screen.vehicleSetup.faceVehicle': 'Face {vehicle} toward…',
  'screen.vehicleSetup.face': 'Face toward…',
  /** Full ASL: an Armored Cupola's greyed hull facing entry. */
  'screen.vehicleSetup.cupolaNoHull': 'An Armored Cupola has no hull to face: only its turret turns (ASLRB D9.52)',
  /** `spine` is the hexspine chosen. */
  'screen.vehicleSetup.vcaHint': 'Vehicle Covered Arc: {spine} · pick a hexspine on the map',
  'screen.vehicleSetup.tcaHint': 'Turret Covered Arc: {spine} · pick a hexspine on the map',
  'screen.vehicleSetup.ceHint':
    'CE: the crew sees and fires better (no +1 BU To Hit, road rate ½ MP) but can be hit (+2 DRM); BU: safe from fire except as the AFV is ({rule})',
  /** A vehicle's dug-in switch: lowercase, as it may follow the vehicle's name ("M4A1: not dug in"). */
  'screen.vehicleSetup.notDugIn': 'not dug in',
  'screen.vehicleSetup.digIn': 'Dig in',
  /** `drm` is the To Hit DRM against a dug-in AFV, `rule` the special rule. */
  'screen.vehicleSetup.digInHint':
    'A dug-in AFV never moves from its setup hex or changes its VCA; +{drm} To Hit against it and any hull hit is a miss ({rule})',
  /** Full ASL: the Dug-In AFV of ASLRB D9.54; `rule` is the scenario's special rule letting the side dig in. */
  'screen.vehicleSetup.digInHintFull':
    'A Dug-In AFV never leaves its setup hex or changes its VCA, its turret free to turn; it is HD to all Direct Fire, has a +1 Target Size (unless +2), hinders no LOS, and is marked with a Vehicle Crest counter ({rule}, ASLRB D9.54)',
  /** Setting a vehicle up in Bypass of its woods/building hex (full ASL); lowercase, as these may follow its name. */
  'screen.vehicleSetup.bypass': 'set up in Bypass',
  'screen.vehicleSetup.notBypass': 'not in Bypass',
  'screen.vehicleSetup.bypassHint': 'Along a hexside of this hex, its CAFP at one end: pick the CAFP corner on the map, then the hexside ({rule})',
  /** `hexside` is the one straddled, `corner` the CAFP (a compass corner). */
  'screen.vehicleSetup.inBypassHint': 'In Bypass along {hexside}, CAFP at the {corner} corner: back to the hex centre ({rule})',
  'screen.vehicleSetup.bypassNone': 'No hexside of this hex is clear for a vehicle to straddle',
  /** Map handles: first the CAFP corner, then the far end of the hexside. */
  'screen.vehicleSetup.bypassCorner': 'CAFP at the {corner} corner',
  'screen.vehicleSetup.bypassSide': 'Along {hexside}, CAFP at the {corner} corner',

  /** A vehicle's Movement Phase (SK3, SK4 3.3.2, 7.5, 7.6). `n` in sM{n} is the Smoke Mortar's number. */
  'screen.vehicleMove.smokeMortarHere': 'Smoke Mortar here (sM{n})',
  /** `rule` (here and in the smoke hints below): `ruleCite`, the Starter Kit or the ASLRB number. */
  'screen.vehicleMove.smokeMortarHereHint':
    'DR ≤ {n} (+1 BU, +2 if it has moved this turn, any Hindrance on the way, and Case A if the turret must turn to this hex) places Dispersed Smoke (+2) here; the turret turns only if it fires; in its own MPh it costs 1 MP, a miss costs nothing ({rule})',
  'screen.vehicleMove.moveWaiter': 'Move {vehicle}',
  /** `mover` names the units still moving; `count` is how many. */
  'screen.vehicleMove.stillMoving': {
    one: '{mover} is still moving: end that move first',
    other: '{mover} are still moving: end that move first',
  },
  'screen.vehicleMove.endMovers': "End {mover}'s move",
  'screen.vehicleMove.endMoversHint': '{mover} ends its move; then this vehicle can move',
  'screen.vehicleMove.endMoversDelayHint':
    '{mover} spends the MP left here as Delay and ends its move; then this vehicle can move',
  'screen.vehicleMove.movesAs': 'Moves as …',
  'screen.vehicleMove.movesAsHint':
    'A 5/8" Dummy stack claiming a vehicle drives as one vehicle type of your side still in play (ASLRB A12.11)',
  'screen.vehicleMove.start': 'Start (1 MP)',
  'screen.vehicleMove.startAgain': 'Start again (1 MP)',
  /** A vehicle whose start costs no MP (a horse-drawn wagon or sledge, ASLRB D12.1). */
  'screen.vehicleMove.startFree': 'Start (free)',
  'screen.vehicleMove.startAgainFree': 'Start again (free)',
  /** Lowercase: these may follow the vehicle's name ("M4A1: start (1 MP)"). */
  'screen.vehicleMove.carryOn': 'carry on (in Motion)',
  'screen.vehicleMove.startLower': 'start (1 MP)',
  'screen.vehicleMove.startLowerFree': 'start (free)',
  'screen.vehicleMove.bogHint':
    'A Bog removal attempt: colored × white dr MP to start; colored 5 Mires, 6 Immobilizes (SK4 7.6)',
  'screen.vehicleMove.bogHintFull':
    'A Bog removal attempt: Original colored dr × white dr MP to start; Final colored dr 1-4 frees it, 5 Mires, 6+ Immobilizes; -1 with an assisting AFV, an Armor Leader modifies it (ASLRB D8.3)',
  'screen.vehicleMove.redMpHint': 'Red MP: a Mechanical Reliability DR each start ({rule})',
  'screen.vehicleMove.startHint': 'Then click a green hex ahead; turn the hull to go elsewhere',
  'screen.vehicleMove.stayPut': 'stay put (no start MP)',
  /** Full ASL Excessive Speed Breakdown (ASLRB D2.5). */
  'screen.vehicleMove.esb': 'Excessive Speed (ESB)',
  'screen.vehicleMove.esbHint': 'Seek up to {most} extra MP this MPh, once; a Final DR of 12 or more Immobilizes it (ASLRB D2.5)',
  'screen.vehicleMove.esbMp': '+{n} MP',
  'screen.vehicleMove.esbMpHint': 'ESB DR +{drm}: gains {n} MP on a DR of {safe} or less, else Immobilized (ASLRB D2.5)',
  /** Full ASL Reverse Movement (ASLRB D2.2-D2.24). */
  'screen.vehicleMove.reverse': 'start in Reverse (1 MP)',
  'screen.vehicleMove.reverseFree': 'start in Reverse (free)',
  'screen.vehicleMove.reverseHint':
    'Then click a green hex behind: each costs {factor}× its entry MP; going forward again costs a stop and a start (ASLRB D2.21-D2.23)',
  'screen.towing.withSmc': ' (with {units})',
  'screen.towing.limber': 'Limber {gun}',
  'screen.towing.limberHint': 'Its crew limbers it for towing (ASLRB C10.2): neither may fire for the rest of the Player Turn; then pick its Covered Arc on the map (the current spine keeps it)',
  'screen.towing.unlimber': 'Unlimber {gun}',
  'screen.towing.unlimberHint': 'Its crew unlimbers it to fire normally again (ASLRB C10.2): neither may fire for the rest of the Player Turn; then pick its Covered Arc on the map',
  'screen.towing.hook': 'Hook up {gun}',
  'screen.towing.hookLoad': 'Hook up {gun} and load its crew',
  'screen.towing.hookHint': 'Half the vehicle\'s MP, two-thirds for a circled M# (ASLRB C10.11); done after Defensive First Fire, if the crew is still unpinned and in Good Order; Gun, crew and vehicle are then TI. Pick the Gun\'s Covered Arc on the map',
  'screen.towing.unhook': 'Unhook {gun}',
  'screen.towing.unhookHint': 'Half the vehicle\'s MP, two-thirds for a circled M# (ASLRB C10.12): a crew or HS aboard gets out with the Gun, which is TI and may not be pushed this Player Turn. Pick its Covered Arc on the map',
  'screen.towing.abandon': 'Abandon {vehicle}',
  'screen.towing.abandonHint': 'The Inherent crew bails out in Good Order and the vehicle is Abandoned (ASLRB D5.41)',
  /** As abandonHint, for a vehicle carrying Passengers (ASLRB D6.1). */
  'screen.towing.abandonHintPassengers':
    'The Inherent crew bails out in Good Order and the vehicle is Abandoned (ASLRB D5.41); its Passengers stay aboard, though a broken one must rout out beneath it (ASLRB D6.1)',
  /** As abandonHint, for an AFV carrying Riders (ASLRB D6.2). */
  'screen.towing.abandonHintRiders': 'The Inherent crew bails out in Good Order and the vehicle is Abandoned (ASLRB D5.41); its Riders stay on it',
  'screen.crew.abandonWreck': 'Abandon {vehicle} and wreck it',
  'screen.crew.abandonWreckHint': 'The crew bails out and leaves the vehicle a non-burning wreck: the enemy gains its CVP, none for its crew (ASLRB D5.411)',
  'screen.crew.abandonMalf': 'Abandon it and malfunction its {weapons}',
  'screen.crew.abandonMalfHint': 'The crew bails out and malfunctions its working weapons so the enemy cannot use them (ASLRB D5.411)',
  'screen.crew.abandonScrounge': 'Abandon it and scrounge its {weapons}',
  'screen.crew.abandonScroungeHint': 'The crew bails out and scrounges at once: a dr of 1-3 takes that many of its {weapons}, without TI (a MG as a LMG, an ATR as an ATR); the vehicle is then Scrounged (ASLRB D10.5, D10.51, D10.52)',
  'screen.transport.paxCe': '{vehicle}: Passengers Crew Exposed',
  'screen.transport.paxBu': '{vehicle}: Passengers Button Up',
  'screen.transport.paxHint': 'An armored halftrack\'s Passengers are CE or BU with its crew: CE they may fire and are Vulnerable, BU they may not fire ({rule})',
  'screen.transport.abandonRemove': 'Abandon {vehicle}, taking {weapons}',
  'screen.transport.abandonRemoveHint': 'The crew bails out with the armament it may Remove, as SW; carried back in when it re-enters ({rule})',
  'screen.transport.quickDismount': '{vehicle}: crew dismounts quickly',
  'screen.transport.quickDismountSw': '{vehicle}: crew dismounts quickly with {weapons}',
  'screen.transport.quickDismountHint': 'The Carrier HS unloads for a quarter of its MP and may move on; it Removes nothing and destroys nothing ({rule})',
  'screen.transport.paxRemove': '{unit}: Remove the {weapon} as a {sw}',
  'screen.transport.paxRemoveHint': 'A Passenger Removes this armament as part of its unloading cost ({rule})',
  'screen.transport.disconnect': '{vehicle}: disconnect the trailer',
  'screen.transport.disconnectHint': 'At no MP and without losing Motion; it becomes a Churchill VII with its BMG Disabled, and the extra MP may be used at once ({rule})',
  'screen.crew.man': '{unit}: man {vehicle}',
  'screen.crew.manHint': 'It enters as a Temporary crew (a squad leaves a HS outside): the vehicle\'s MP are halved, each start needs a dr ≤ 4 (5: no move this phase, 6: Bog), and its weapons are used as captured, doubled for a HS (ASLRB D5.42, A21.22)',
  'screen.crew.manSmcHint': 'He enters as its Temporary crew (an unarmed vehicle\'s Driver): CE in an AFV it is Immobile and fires only its AAMG; otherwise it moves, or fires its BMG or CMG (CMG or MA with a one-man turret), never both in one Player Turn. Its weapons are used as captured; he Removes nothing, a Stun Wounds him and a Recall eliminates him (ASLRB A21.22, D5.343, D5.41)',
  'screen.crew.manSmcAll': '{n} SMC: man {vehicle}',
  'screen.manAtCapture.man': '{unit}: man {vehicle}',
  'screen.manAtCapture.manHint': 'It enters the captured vehicle now as its Temporary crew (a squad leaves a HS outside), dropping what it holds: the vehicle\'s MP are halved for a HS or Infantry crew and its weapons used as captured (ASLRB D5.42, A21.2, A21.22)',
  'screen.manAtCapture.driveHint': 'Captured by SMC alone, the unarmed vehicle takes one of them as its Driver: he is removed into it until it takes on a new crew or is Abandoned (ASLRB A21.21)',
  'screen.manAtCapture.leave': 'Leave it unmanned',
  'screen.manAtCapture.leaveHint': 'The vehicle stays Abandoned; Infantry may enter it as its crew at the start of a later MPh (ASLRB D5.42)',
  'screen.manAtCapture.mark': 'Man it?',
  'screen.crew.manSmcAllHint': 'Together they man it as an Infantry HS (an Infantry crew if all are heroes): its MP are halved, each start needs a dr ≤ 4, and its weapons are used as captured, doubled for a HS (ASLRB A21.22)',
  'screen.crew.scrounge': 'Scrounge {vehicle}',
  'screen.crew.scroungeAny': 'scroungeable weapons',
  'screen.crew.scroungeBy': '{unit}: scrounge {vehicle}',
  'screen.crew.rearming': ', rearming {unit}',
  'screen.crew.scroungeHint': 'The unit\'s Rally Phase action: a dr of 1-3 takes that many of its {weapons} (a MG as a LMG, an ATR as an ATR), and an AFV rearms an Unarmed unit here; the unit and what it takes are TI, and the vehicle is Scrounged whatever the dr (ASLRB D10.5, D10.51, D10.52)',
  'screen.towing.abandonUnhook': 'Abandon it and unhook {gun}',
  'screen.towing.abandonUnhookHint': 'The crew bails out and unhooks the towed Gun as it does (ASLRB D5.41, C10.12); pick the Gun\'s Covered Arc on the map',
  'screen.towing.portee': 'Load {gun} en portee on {vehicle}',
  'screen.towing.porteeHint': 'The crew spends its whole MPh (ASLRB C10.51); if still unpinned and in Good Order, the Gun goes into the vehicle facing its front, and crew and vehicle are TI',
  'screen.towing.porteeRear': 'Load {gun} en portee on {vehicle}, facing the rear',
  'screen.towing.porteeRearHint': 'As loading en portee, with the Gun facing the vehicle\'s rear (ASLRB C10.53)',
  'screen.towing.unportee': 'Unload {gun} from {vehicle}',
  'screen.towing.unporteeHint': 'The crew spends its whole MPh (ASLRB C10.51) to set the Gun down beside the vehicle',
  'screen.towing.reenter': 'Enter {vehicle} as its crew',
  'screen.towing.reenterHint': 'The crew spends its whole MPh and becomes the vehicle\'s Inherent crew (ASLRB D5.42); the vehicle may move next Player Turn',
  'screen.towing.reenterHook': 'Enter {vehicle} and hook up {gun}',
  'screen.towing.reenterHookHint': 'As entering it, and hooking the Gun up too (ASLRB D5.42, C10.11); pick the Gun\'s Covered Arc on the map',
  'screen.passengers.board': 'Board {vehicle}',
  'screen.passengers.boardHint': 'One MF to get in (ASLRB D6.4): they are aboard once the move ends, if still unpinned and in Good Order; the vehicle keeps a quarter of its MP for each MF they have left',
  'screen.footUnbog.assist': 'Help {vehicle} out of the bog ({mf} MF)',
  'screen.footUnbog.hint': 'Four MF here, declared as assisting (Vehicle Note L): {drm} to the colored dr of its next Bog Removal DR (-2 for a squad, -1 per crew or HS). Only CX units on foot assist; one squad\'s worth only',
  'screen.passengers.unload': 'Unload Passengers',
  'screen.passengers.unloadRiders': 'Unload Riders',
  'screen.passengers.unloadBoth': 'Unload Passengers and Riders',
  'screen.passengers.unloadHint': 'Unload {units} beneath the vehicle (ASLRB D6.5): a quarter of its MP; they may move on with what is left of four MF before any other unit moves',
  'screen.passengers.routBeneath': 'Rout {unit} beneath the vehicle',
  'screen.passengers.routBeneathHint': 'A broken Passenger may stay aboard, free of rout requirements, or rout beneath its Stopped vehicle, which takes its whole rout (ASLRB D6.1, D5.311)',
  'screen.vehicleMove.stayPutHint':
    'Begin its MPh stopped where it stands: Delay, point the turret, fire Bounding First Fire or use its smoke dispenser, then start (1 MP) or end its move (SK4 3.3.2.2)',
  /** The same under the full ASL rules, which cite the ASLRB. */
  'screen.vehicleMove.stayPutHintAsl':
    'Begin its MPh stopped where it stands: Delay, point the turret, fire Bounding First Fire or use its smoke dispenser, then start (1 MP) or end its move (ASLRB D3.3)',
  /** A wagon or sledge, whose start costs nothing (ASLRB D12.1). */
  'screen.vehicleMove.stayPutHintFree':
    'Begin its MPh stopped where it stands: Delay or fire Bounding First Fire, then start (free) or end its move (ASLRB D3.3, D12.1)',
  'screen.vehicleMove.wreck': 'flip to wreck',
  'screen.vehicleMove.wreckHint':
    'Only one vehicle per side may end the MPh in a hex: move one on, or wreck one (SK4 3.3.2)',
  'screen.vehicleMove.enterAll': 'Enter with all MP ({mp} MP)',
  'screen.vehicleMove.enterAllHint':
    'Spend all remaining MP entering this hex without stopping, so the vehicle can end its move in Motion ({rule})',
  'screen.vehicleMove.stopFree': 'Stop (free)',
  'screen.vehicleMove.stop': 'Stop (1 MP)',
  'screen.vehicleMove.stopHint': 'A stopped vehicle may Delay, and starts again for 1 MP',
  'screen.vehicleMove.stopHintFree': 'A stopped wagon may Delay, and starts again for free (ASLRB D12.1)',
  'screen.vehicleMove.delayHint':
    'Spend MP standing still: one Defensive First Fire chance for the whole Delay; the MP count toward the Bounding First Fire DRM ({rule}). S delays 1 MP; the side panel takes any number.',
  'screen.vehicleMove.delay': 'Delay…',
  'screen.vehicleMove.delayMp': '{n} MP',
  'screen.vehicleMove.delayMpHint': 'Delay {n} MP here ({left} left)',
  'screen.vehicleMove.delayAll': 'All {n} MP',
  'screen.vehicleMove.delayAllHint': 'Delay the rest of the MP here; then end the move',
  /** The cost shown with the hexspine ring. */
  'screen.vehicleMove.hullNote': '1 MP per hexspine (2 and a Bog Check in woods or a building)',
  /** The same for a horse-drawn wagon or sledge (ASLRB D12.1: MF rather than MP). */
  'screen.vehicleMove.hullNoteMf': '1 MF per hexspine (2 and a Bog Check in woods or a building)',
  'screen.vehicleMove.turretNote': 'free with each MP expenditure',
  'screen.vehicleMove.vcaHint': 'VCA: {spine} · pick a hexspine on the map',
  /** Turn hull greyed for a vehicle not yet started (ASLRB D2.12; SK4 3.3). */
  'screen.vehicleMove.hullStartFirst': 'Start the vehicle first (1 MP): a vehicle not in Motion pays a start MP before it changes its VCA ({rule})',
  'screen.vehicleMove.hullStartFirstFree': 'Start the vehicle first (free): a vehicle not in Motion starts before it changes its VCA (ASLRB D2.12, D12.1)',
  'screen.vehicleMove.tcaHint': 'TCA: {spine} · pick a hexspine on the map',
  'screen.vehicleMove.smokeMortar': 'Smoke Mortar (sM{n})',
  'screen.vehicleMove.smokeMortarHint':
    'Right-click a hex 1 to 3 hexes away in the AFV\'s LOS and choose "Smoke Mortar here"; outside the Turret Covered Arc the turret turns to it, paying Case A ({rule})',
  /** `kind` and `n` make the dispenser's notation (sD7, sP5…). */
  'screen.vehicleMove.smokeDispenser': 'Smoke dispenser ({kind}{n})',
  'screen.vehicleMove.smokeDispenserHint':
    'DR ≤ {n} (+1 BU) places Dispersed Smoke (+2) in this hex for 1 MP; a miss costs nothing ({rule})',
  /** Smoke Pots (ASLRB D13.33): fired only by a CE crew, so no BU DRM. */
  'screen.vehicleMove.smokePotHint':
    'DR ≤ {n} places Dispersed Smoke (+2) in this hex for 1 MP, the crew CE (ASLRB D13.33); a miss costs nothing ({rule})',
  /** Vehicular smoke grenades (full ASL, ASLRB D13.35): `need` is the dr needed, 1 or 2; `rule` the ruleCite. */
  'screen.vehicleSmoke.grenades': 'Smoke grenades (dr ≤ {need})',
  'screen.vehicleSmoke.grenadesHint':
    'One die, no DRM: ≤ {need} places a ½" Smoke counter (+2) in this Location until the end of the MPh; 1 MP if placed in its own MPh; a 6 only fails; it uses up the smoke dispenser for this Player Turn ({rule})',
  'screen.vehicleMove.exit': 'Exit the map',
  'screen.vehicleMove.exitHint': 'Leave the map',
  'screen.vehicleMove.exitMp': 'Exit the map · {mp} MP',
  'screen.vehicleMove.exitEdgeHint': 'Leave the map off this edge (also: click the hex beyond it)',
  'screen.vehicleMove.endStopped': 'End move (stopped)',
  'screen.vehicleMove.endInMotion': 'End move (in Motion)',
  'screen.vehicleMove.endStoppedHint': 'MP left are spent here as Delay',
  'screen.vehicleMove.endInMotionHint': 'A vehicle that does not stop stays in Motion',
  'screen.vehicleMove.endShortOf': 'End move in Motion, short of {hex}',
  'screen.vehicleMove.endShortOfHint': '{why}. Without the MP to enter the hex it wishes to enter, a vehicle may end its move in Motion ({rule})',
  'screen.vehicleMove.cancelHint': 'Nothing spent yet: the vehicle may still act later this phase',

  /** S71 SSR 2: a Japanese unit with a DC charges an AFV (CCV 5, -3). */
  'screen.dcCharge.group': 'DC charge at…',
  'screen.dcCharge.entry': '{unit} → {vehicle} in {hex}',
  'screen.dcCharge.entryHint':
    'A lone Banzai Charge at the AFV; unbroken in its hex after Defensive First Fire, a CC attack on it with a CCV of 5 and -3 DRM, the DC used up (SSR 2). The unit must see the AFV: that is checked when you declare',
  'screen.dcCharge.groupHint':
    'A lone Banzai Charge at an enemy AFV by a unit possessing a DC (SSR 2)',

  /** Infantry starting a move (SK1 3.3; SK4 6.5); `n` is how many units move. */
  'screen.infantryMove.manhandle': 'Manhandle {gun}',
  'screen.infantryMove.manhandleMany': 'Manhandle {gun} ({n})',
  /** `m` is the Gun's manhandling number. */
  'screen.infantryMove.manhandleHint':
    'Push the Gun hex by hex: double MF, a DR against M{m} each hex; Hazardous Movement',
  /** Early War Doctrine (ASLRB A25.212): `ewd` warns of it before the entry's own hint. */
  'screen.infantryMove.ewdHint': '{ewd}. {hint}',
  'screen.infantryMove.move': 'Move',
  'screen.infantryMove.moveMany': 'Move ({n})',
  'screen.infantryMove.moveAs': 'Move as…',
  'screen.infantryMove.doubleTime': 'Double Time (CX)',
  'screen.infantryMove.doubleTimeHint': 'Extra MF; the units become CX',
  'screen.infantryMove.assault': 'Assault Move',
  'screen.infantryMove.assaultHint': 'One hex only; no Defensive First Fire bonus against it',
  'screen.infantryMove.dashNoRoad': 'No road hex beside this stack (ASLRB A4.63)',
  'screen.infantryMove.dash': 'Dash…',
  'screen.infantryMove.dashHint':
    'Across the road to a Location on its far side, both two-hex entries within the MF: then click an amber end hex. First Fire at the stack in the road is Area Fire, ordnance +2 (Case J), for each firer to which both ends are non-Open Ground (ASLRB A4.63)',
  'screen.infantryMove.removeMines': 'Remove the A-T mines (1 MF; gone at the end of the MPh)',
  'screen.infantryMove.removeMinesHint':
    'Infantry not pinned or broken by then remove them at the end of the MPh (ASLRB B28.53)',
  'screen.infantryMove.wire': 'Get beneath the Wire (Wire Exit dr)',
  'screen.infantryMove.wireHint':
    'Each unit on top rolls one die and spends that many MF to get beneath (no leadership DRM); a dr above its MF left hangs it up on top for this MPh. The DEFENDER sees the dr before he fires (ASLRB B26.4)',
  /** Double Time for part of the stack (SK1 3.3; ASLRB A4.5, A4.51): `unit` a unit's name, `units` the names joined by ", ". */
  'screen.infantryMove.dtSome': 'Double Time some…',
  'screen.infantryMove.dtSomeHint': 'Only some of the stack Double Time; the stack moves at the MF of its slowest unit ({rule})',
  'screen.infantryMove.dtOnly': 'only {unit}',
  'screen.infantryMove.dtAllBut': 'all but {unit}',
  'screen.infantryMove.dtSomeOneHint': '{units} Double Times and becomes CX (+2 MF); the rest move with their own MF ({rule})',
  'screen.infantryMove.dtSomeManyHint': '{units} Double Time and become CX (+2 MF); the rest move with their own MF ({rule})',
  'screen.infantryMove.lateDoubleTime': 'Double Time now…',
  'screen.infantryMove.lateDoubleTimeHint':
    'One MF more, and a CX counter at once (its IPC one lower) for the rest of the move (ASLRB A4.5)',
  /** Another stack is still moving: `units` lists it (in `hex`), `count` is how many units. */
  'screen.infantryMove.stillMovingIn': {
    one: '{units} in {hex} is still moving: end that move first',
    other: '{units} in {hex} are still moving: end that move first',
  },
  'screen.infantryMove.stillMoving': {
    one: '{units} is still moving: end that move first',
    other: '{units} are still moving: end that move first',
  },
  'screen.infantryMove.endMoveIn': 'End move in {hex}',
  'screen.infantryMove.endOthersHint': '{units} stop; then this stack can move',
  /** Units ticked in the stack card stop, or go on first; `rest` lists the others. */
  'screen.infantryMove.stopTicked': 'Stop {units} here',
  'screen.infantryMove.stopTickedHint':
    'End their movement for this phase; the rest ({rest}) keep moving',
  'screen.infantryMove.goOnWith': 'Go on with {units} first',
  'screen.infantryMove.goOnWithHint': '{rest} wait here and move next, keeping their remaining MF',
  'screen.infantryMove.endGroup': 'End move (this group)',
  'screen.infantryMove.endResumedHint':
    '{units} stop here for this phase with the MF they have left; click a hex instead to move them on',
  'screen.infantryMove.stopHere': 'Stop here…',
  'screen.infantryMove.stopHereHint':
    'End one unit’s movement for this phase; the rest keep moving',
  'screen.infantryMove.cancelIn': 'Cancel move in {hex}',
  'screen.infantryMove.cancelHint': 'No MF spent yet: {units} may still move later this phase',
  'screen.infantryMove.exitHint': 'Leave the map for exit VP',

  /** Full ASL: a concealed stack splits (A12.11); `n` "?" go with the part that moves. */
  'screen.split.ownNew': 'with its own new "?"',
  'screen.split.withN': 'with {n} "?"',
  'screen.split.ownNewHint':
    'It moves off under a newly created "?" (A12.11); the stack keeps its "?"',
  'screen.split.withNHint':
    'It takes {n} of the stack\'s "?" and its own new one is added (A12.11)',
  'screen.split.unitHint': 'Split this unit off the concealed stack (A12.11)',
  'screen.split.dummies': '{n} "?"',
  /** `n` "?" move off and `stay` stay behind. */
  'screen.split.dummiesFirstHint':
    'A Dummy stack of {n} "?" moves off; {stay} stay and it gets its own new "?" (A12.11; Q&A: 3 into 2 + 2)',
  'screen.split.dummiesHint':
    'A Dummy stack of {n} "?" moves off; {stay} stay (A12.11; Q&A: 3 into 2 + 2)',
  'screen.split.group': 'Split off…',
  'screen.split.groupHint': 'Part of this concealed stack moves; each part keeps a "?" (A12.11)',
  'screen.split.asLeader': 'Move as with a leader (6 MF)',
  'screen.split.asLeaderHint':
    'A Dummy stack moves as if it held a real unit, leader bonus included (A12.11); the enemy sees MF spent, never MF left (A12.16)',

  /** Full ASL: a moving stack into or out of the foxhole or trench of its hex (ASLRB B27.4). */
  'screen.entrenchMove.into': 'Into the {name} ({mf} MF)',
  'screen.entrenchMove.outOf': 'Out of the {name} ({mf} MF)',
  'screen.entrenchMove.intoHint':
    'A separate MF the DEFENDER may fire at first (ASLRB A8.12); beneath: +2 TEM, no FFMO (B27.3, B27.42)',
  'screen.entrenchMove.intoFreeHint':
    'A separate MF the DEFENDER may fire at first (ASLRB A8.12); beneath: +2 TEM, no FFMO (B27.3, B27.42). Free while the counter is hidden (A12.33)',
  'screen.entrenchMove.outOfHint':
    'A separate MF the DEFENDER may fire at (ASLRB A8.12, B27.4); on top the hex TEM applies and FFMO in Open Ground',

  /** Full ASL: into or out of the pillbox of the stack's hex (ASLRB B30.4, B30.33), or its bunker's trench (B30.8). */
  'screen.pillboxMove.out': 'Out of the pillbox ({mf} MF)',
  'screen.pillboxMove.into': 'Into the pillbox ({mf} MF)',
  'screen.pillboxMove.outHint':
    'A MF of its own, onto the ground of the hex, where the DEFENDER may fire at the stack (ASLRB B30.4, B30.33)',
  'screen.pillboxMove.intoHint':
    "A MF of its own after any First Fire at the hex (ASLRB B30.4 EX, B30.33); inside: the pillbox's CA or NCA Defense Modification, LOS out only through its Covered Arc (B30.112, B30.113, B30.2)",
  'screen.pillboxMove.intoFreeHint':
    "A MF of its own after any First Fire at the hex (ASLRB B30.4 EX, B30.33); inside: the pillbox's CA or NCA Defense Modification, LOS out only through its Covered Arc (B30.112, B30.113, B30.2). Free while it is hidden (A12.33)",
  'screen.pillboxMove.trench': 'Into the trench ({mf} MF)',
  'screen.pillboxMove.trenchHint':
    'From the bunker beneath the trench of its hex, as if the bunker were a trench: the pillbox MF, no trench MF (ASLRB B30.8)',

  /** Full ASL: the moving stack up or down the stairs of its building hex (ASLRB B23.4). */
  'screen.stairs.level': 'Level {level} · {mf} MF',
  'screen.stairs.ground': 'Ground · {mf} MF',
  /** From Bypass into the obstacle of the same hex (ASLRB A4.3). */
  'screen.bypassMove.enter': 'Into {hex} · {mf} MF',
  'screen.bypassMove.enterHint': 'Leave Bypass and enter the obstacle of this hex: its terrain\'s full cost and TEM (ASLRB A4.3)',
  'screen.stairs.upHint':
    'Up the stairs of {hex} (ASLRB B23.4); the defender may fire at the stack there',
  'screen.stairs.downHint':
    'Down the stairs of {hex} (ASLRB B23.4); the defender may fire at the stack there',

  /** S70 caves (SSR 2): `loc` names the cave. */
  'screen.caveMove.into': 'Into {loc} · {mf} MF',
  'screen.caveMove.connectionHint':
    'Out of sight, secretly recorded; entering it is the unit’s sole action this phase (S70 SSR 2)',
  'screen.caveMove.intoHint': 'Under the Cave counter: +2 TEM, no LOS to the hills (S70 SSR 2)',
  'screen.caveMove.hill': 'Onto the hill · {mf} MF',
  'screen.caveMove.hillHint': 'Into {hex} itself, above the Cave',

  /** A moving stack's DC (SK1 4.3; SK4 4.3). */
  'screen.placeDc.none': 'No adjacent hex the DC may be placed in',
  'screen.placeDc.label': 'Place DC…',
  'screen.placeDc.hint':
    "Then click an amber hex: an adjacent hex, enemy-held ones included. Placing costs the MF entering it would, spent in this hex, so place it before the stack's MF run out or it ends its move ({rule}; an enemy AFV there is the target: a PAATC first, {ruleAfv})",

  /**
   * Full ASL tasks per Location of a hex (Kindling, Mopping Up, Entrenching, fighting a Flame): `where` follows the
   * entry's label for an upper level Location, with its leading space, and is empty at ground level.
   */
  'screen.locTask.where': ' (level {level})',
  /** `label` is the task's own entry. */
  'screen.locTask.labelWhere': '{label}{where}',

  'screen.kindle.notBurnable': '{terrain} is not Burnable Terrain (ASLRB B25.1)',
  'screen.kindle.ablaze': 'The Location is already ablaze',
  'screen.kindle.na': 'Kindling is NA in this scenario (SSR; ASLRB B25.11)',
  'screen.kindle.needsLeader':
    'Only a unit stacked with a Good Order leader may Kindle, or a SMC alone (ASLRB B25.11)',
  'screen.kindle.noInfantry': 'No unpinned Good Order Infantry here that has not fired this phase',
  'screen.kindle.label': 'Kindle…{where}',
  /** `n` is the terrain's Kindle number. */
  'screen.kindle.hint':
    'Try to start a Flame in the {terrain}: Kindle # {n}; every attempt here is predesignated at once (ASLRB B25.11)',

  /** Entrenching (ASLRB B27.11); `name` is the foxhole or trench already in the hex, `drms` lists the DRM. */
  'screen.entrench.alreadyBeneath': 'Already beneath the {name} (ASLRB B27.11)',
  'screen.entrench.alreadyEntrenched': 'Already beneath the entrenchment (ASLRB B27.11)',
  'screen.entrench.noMmc':
    'No unpinned Good Order MMC here that has not fired or been given a task this phase (ASLRB B27.11)',
  'screen.entrench.label': 'Entrench…',
  'screen.entrench.hint':
    'Each squad or HS ticked makes its own DR: a foxhole 1S on a Final DR ≤ 5; every participant is TI for the Player Turn (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrm':
    'Each squad or HS ticked makes its own DR: a foxhole 1S on a Final DR ≤ 5 ({drms}); every participant is TI for the Player Turn (ASLRB B27.11, A4.8)',
  'screen.entrench.hintGrow':
    'Each squad or HS ticked makes its own DR: a foxhole 1S on a Final DR ≤ 5, growing the {name} here by one size; every participant is TI for the Player Turn (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrmGrow':
    'Each squad or HS ticked makes its own DR: a foxhole 1S on a Final DR ≤ 5 ({drms}), growing the {name} here by one size; every participant is TI for the Player Turn (ASLRB B27.11, A4.8)',

  /** A unit in a Rally Phase list: by its hex, and with its DM counter (SK1 3.1). */
  'screen.rallyName.in': '{unit} in {hex}',
  'screen.rallyName.inDm': '{unit} in {hex} (DM)',
  'screen.rallyName.dm': '{unit} (DM)',

  /** The Rally Phase entries of the action wheel; `unit` may carry its hex and DM (screen.rallyName). */
  'screen.rallyWheel.rallyAll': '{leader} rallies all',
  'screen.rallyWheel.selfRally': 'Self-rally {unit}',
  'screen.rallyWheel.rally': '{leader} rallies {unit}',
  'screen.rallyWheel.rallyBroken': '{leader} rallies {n} broken units',
  'screen.rallyWheel.group': 'Rally',

  /** U.S. Marine Corps (SK4 8.4). */
  'screen.usmc.deploy': 'Deploy {unit} (NTC)',
  'screen.usmc.deployHint':
    'Pass a Normal Task Check to split the squad into two 3-4-8 half-squads: its sole Rally Phase action (SK4 8.4)',
  'screen.usmc.recombine': 'Recombine into a 7-6-8 ({leader})',
  'screen.usmc.recombineHint':
    'Two Good Order 3-4-8 half-squads with a Good Order leader become a 7-6-8: their sole Rally Phase action (SK4 8.4.1)',
  'screen.usmc.deployNtc': 'Deploy (NTC)',

  /** DM (SK1 3.1 g): `label` is "Remove DM" or "Keep DM". */
  'screen.dm.entry': '{label}: {unit}',
  'screen.dm.group': 'DM…',

  /** The fire entries of the action wheel. */
  'screen.fireWheel.atHex': 'Fire at this hex',
  /** `hex` is the Banzai hex whose window comes up again. */
  'screen.fireWheel.banzaiHint':
    'Banzai Impulse over: the defender may fire at any Banzai hex (SK4 8.1.8.6). {hex} comes up again after this one',
  'screen.fireWheel.banzaiNow': 'Fire at this Banzai hex now',
  'screen.fireWheel.banzaiNowHint':
    'Turn to this Banzai hex first, then pick the firers; {hex} comes up again after it (SK4 8.1.8.6)',
  'screen.fireWheel.blind': 'Fire at this hex (no enemy seen)',
  'screen.fireWheel.blindHint':
    'Area Fire at a hex where you see no enemy: anything hidden there is attacked at half FP and revealed if affected ({rule}); otherwise the fire is spent',
  'screen.fireWheel.ftAfvHint':
    'Predesignate the AFV: a To Kill roll on the HE & Flame table (TK 8, ½ at 2 hexes, +1 CE, +2 Open-Topped), armor ignored; at or below the TK it is destroyed (ASLRB C7.5), otherwise a CE crew takes a Collateral Attack (SK4 4.2, 7.12)',
  'screen.fireWheel.ftAt': 'Flamethrower at {vehicle}',
  /** `vehicle` is the wrecked vehicle's name. */
  'screen.fireWheel.ftAtWreck': 'Flamethrower at the wreck of {vehicle}',
  'screen.fireWheel.ftHexHint':
    'An IFT attack on the hex: it never harms a Buttoned Up AFV, only a CE crew ({rule})',
  'screen.fireWheel.atHexHint': 'Resolve the declared fire against this hex',
  'screen.fireWheel.atPillbox': 'Fire at the pillbox',
  'screen.fireWheel.atPillboxUnknown': 'Fire at the pillbox (contents unknown)',
  /** `units` lists the enemy units seen there. */
  'screen.fireWheel.atPillboxUnits': 'Fire at the pillbox: {units}',
  'screen.fireWheel.atLoc': 'Fire at {loc}: {units}',
  'screen.fireWheel.pillboxHint': 'Affects only the pillbox (ASLRB B30.34)',
  'screen.fireWheel.outsidePillboxHint': 'Affects only units outside the pillbox (ASLRB B30.34)',
  'screen.fireWheel.atLocHint': 'Resolve the declared fire against {hex} only',
  'screen.fireWheel.fire': 'Fire',
  'screen.fireWheel.fireN': 'Fire ({n})',
  'screen.fireWheel.noLeader': 'No leader',
  'screen.fireWheel.fireHint': 'Mark these units as firing, then pick the target',
  /** `weapons` lists the weapons firing again, joined by " + ". */
  'screen.fireWheel.rofAgain': 'Fire {weapons} again (ROF)',
  'screen.fireWheel.rofHint':
    'The weapon alone, on the Rate of Fire it kept; a leader who directed it may direct it again ({rule})',
  'screen.fireWheel.ftPinned': 'A pinned unit cannot fire a FT ({rule})',
  'screen.fireWheel.ftBy': 'Fire flamethrower ({unit})',
  'screen.fireWheel.ft': 'Fire flamethrower',
  'screen.fireWheel.ftHint':
    'The FT fires alone, with no Fire Group and no leader ({rule}): pick the target, 24 FP at 1 hex or 12 at 2',
  'screen.fireWheel.addToGroup': 'Add to fire group',
  'screen.fireWheel.noLeaderUndirected': 'No leader (undirected)',
  'screen.fireWheel.addToGroupHint': 'Fire together with the declared units (adjacent hexes only)',
  'screen.fireWheel.addNoLeaderHint':
    'No leader here: a directed fire group needs one in every hex',
  'screen.fireWheel.cancel': 'Cancel fire',
  'screen.fireWheel.cancelHint': 'Take the fire marker back off',
  'screen.fireWheel.cancelGun': 'Cancel Gun shot',
  'screen.fireWheel.directedBy': 'Directed by {leader}',

  /** Panzerfaust (SK3): `need` is the PF check's need, `toHit` the To Hit numbers by range (screen.pf.toHitAt, joined). */
  'screen.pf.hint':
    'PF check: needs {need}, a final 1-3: then To Hit {toHit}; HEAT To Kill 31, or 16 FP on one unit in a building; an original 6 pins',
  'screen.pf.toHitAt': '{th} at {range}',
  'screen.pf.fireAtVehicle': 'Fire Panzerfaust at the {vehicle}',
  'screen.pf.fireAtHex': 'Fire Panzerfaust at this hex',
  'screen.pf.cancel': 'Cancel Panzerfaust',

  /** A Gun's shot at a hex (SK4 3.3); `n` is how many vehicles are in the hex (ASLRB A5.132). */
  'screen.gunShot.fireAtVehicle': 'Fire at the {vehicle}',
  'screen.gunShot.turnFireAtVehicle': 'Turn the Gun and fire at the {vehicle}',
  'screen.gunShot.atVehicleHint':
    'Roll To Hit against the {vehicle}; a miss by less than {n} may still hit another vehicle in the hex (ASLRB A5.132)',
  'screen.gunShot.previewVehicle': 'Preview shot at the {vehicle}',
  'screen.gunShot.previewHint': 'Show the To Hit number and DRM in the panel first',
  'screen.gunShot.turnFireAtHex': 'Turn the Gun and fire at this hex',
  'screen.gunShot.turnHint':
    'The target is outside the Covered Arc: the Gun turns first (To Hit DRM)',
  'screen.gunShot.atHexHint': 'Roll To Hit against this hex',
  'screen.gunShot.preview': 'Preview shot',

  /** Full ASL: the kind of unit that takes the PAATC in a combined CC Reaction Fire, as the counter kinds are named. */
  'screen.reaction.kindSquad': 'squad',
  'screen.reaction.kindHs': 'hs',
  'screen.reaction.kindCrew': 'crew',
  /** CC Reaction Fire by Infantry in the moving vehicle's hex (SK4 3.3.4, 3.8). */
  'screen.reaction.label': '{unit}: CC Reaction Fire',
  'screen.reaction.labelSff': '{unit}: CC Reaction Fire (Subsequent First Fire)',
  'screen.reaction.labelFpf': '{unit}: CC Reaction Fire (Final Protective Fire)',
  /** `ccv` is the CCV, or screen.reaction.ccvFired. */
  'screen.reaction.ccvFired': '{ccv} −1 (already fired)',
  'screen.reaction.hint':
    'PAATC first (DR ≤ morale), then CCV {ccv}: DR < CCV destroys the vehicle, = Immobilizes; +2 while it is Non-Stopped, −1 if CE',
  'screen.reaction.hintFpf':
    'PAATC first (DR ≤ morale), then CCV {ccv}: DR < CCV destroys the vehicle, = Immobilizes; +2 while it is Non-Stopped, −1 if CE; FPF: a NMC on the DR',
  'screen.reaction.hintLeader':
    'CCV {ccv}: DR < CCV destroys the vehicle, = Immobilizes; +2 while it is Non-Stopped, −1 if CE',
  'screen.reaction.hintLeaderFpf':
    'CCV {ccv}: DR < CCV destroys the vehicle, = Immobilizes; +2 while it is Non-Stopped, −1 if CE; FPF: a NMC on the DR',
  'screen.reaction.withLabel': '{unit} with {leader}: CC Reaction Fire',
  /** CC Reaction Fire after an ATMM Check (full ASL). */
  'screen.reaction.atmmLabel': '{unit}: CC Reaction Fire with an ATMM',
  'screen.reaction.withAtmmLabel': '{unit} with {leader}: CC Reaction Fire with an ATMM',
  'screen.reaction.atmmHint':
    'ATMM Check dr first (ASLRB C13.7): +1 HS/crew, +1 CX, +1 non-armored vehicle; 1-3 gives the attack -3 (not on an Original 12), an Original 6 pins (CCV -1)',
  /** `ccv` is screen.reaction.ccvLeader or ccvLeaderFired. */
  'screen.reaction.ccvLeader': '{ccv} (+1 for the leader)',
  'screen.reaction.ccvLeaderFired': '{ccv} (+1 for the leader) −1 (already fired)',
  /** `kind` is screen.reaction.kindSquad, kindHs or kindCrew; `lead` the leader's negative leadership DRM. */
  'screen.reaction.withHint':
    'One attack together: PAATC first for the {kind}, then CCV {ccv}: DR < CCV destroys the vehicle, = Immobilizes; +2 while it is Non-Stopped, −1 if CE. Both are marked as having fired ({rule})',
  'screen.reaction.withHintLead':
    'One attack together: PAATC first for the {kind}, then CCV {ccv}, {lead} leadership: DR < CCV destroys the vehicle, = Immobilizes; +2 while it is Non-Stopped, −1 if CE. Both are marked as having fired ({rule})',

  /** Full ASL OVR Prevention (ASLRB C5.64, C5.641): a Gun in the Location a vehicle is about to Overrun. */
  'screen.ovrPrevention.title': 'Overrun into {at}: OVR Prevention',
  'screen.ovrPrevention.text': 'The {vehicle} is about to Overrun your Gun. Before the Overrun is resolved, each Gun there may fire at it once: click the hex. Or Pass.',
  'screen.ovrPrevention.textNone': 'The {vehicle} is about to Overrun this Location. Pass to let the Overrun go on.',
  'screen.ovrPrevention.fire': '{gun}: fire at the overrunning {vehicle}',
  'screen.ovrPrevention.fireAmmo': '{gun}: fire {ammo} at the overrunning {vehicle}',
  'screen.ovrPrevention.intensiveHint':
    'One more shot as Intensive Fire, the Gun turned to cover the hexside entered; its Original To Hit DR is also a NMC for the crew: pinned or broken, the shot is void. The Gun is then marked No Fire for the Player Turn ({rule})',
  'screen.ovrPrevention.plainHint':
    'A shot before the Overrun is resolved, the Gun turned to cover the hexside entered; its Original To Hit DR is also a NMC for the crew: pinned or broken, the shot is void ({rule})',
  'screen.ovrPrevention.done': '{gun} has made its OVR Prevention shot',
  'screen.ovrPrevention.pass': 'Pass',
  'screen.ovrPrevention.waiting': '{side} decides on OVR Prevention shots at {at} before the move goes on (ASLRB C5.64, A13.351)',
  'screen.ovrPrevention.passHint': 'No OVR Prevention shot: the Defensive First Fire on this expenditure, then the Overrun (ASLRB C5.64)',
  /** Full ASL Reaction Fire against an Overrun (ASLRB D7.2-D7.23). */
  'screen.ovrReaction.title': 'Overrun in {at}: Reaction Fire',
  'screen.ovrReaction.text': 'The {vehicle}\'s Overrun is resolved. Units in its Location may now attack it: CC Reaction Fire, or TPBF, ordnance, a FT or a Thrown DC, any hit on its rear Target Facing (ASLRB D7.2, D7.22). Or Pass.',
  'screen.ovrReaction.textMust': 'The {vehicle}\'s Overrun is resolved. {units} must make Reaction Fire at it (ASLRB D7.212, D7.221, D7.23): click the hex.',
  'screen.ovrReaction.cancelsLane': 'This cancels its Fire Lane {lanes} (ASLRB A9.223).',

  /** German Infantry firing a Panzerfaust (SK4 4.4.2, 4.4.3): the ways it may aim. */
  'screen.pfWay.notFirePhase': 'Not a fire phase',
  'screen.pfWay.vehicleNoBackblast': 'At a vehicle · +2 To Hit (no Backblast)',
  'screen.pfWay.vehicleBackblast': 'At a vehicle · take the Backblast',
  'screen.pfWay.vehicle': 'At a vehicle',
  'screen.pfWay.infantryNoBackblast': 'At Infantry in a building or a Gun · +2 To Hit',
  'screen.pfWay.infantryBackblast': 'At Infantry in a building or a Gun · Backblast',
  'screen.pfWay.infantry': 'At Infantry in a building or a Gun',
  /** Why the +2 way is greyed: only the Backblast attack lets it fire from here (full ASL). */
  'screen.pfWay.desperationOnly': 'From here only with the Desperation penalty: the Backblast attack on everyone in the Location (ASLRB C13.8, C13.81)',
  'screen.pfWay.pinnedBackblast': 'A pinned firer may not take the +2 instead of the Backblast (ASLRB C13.8)',
  /** `label` is one of the ways above. */
  'screen.pfWay.directed': '{label} · directed by {leader}',
  'screen.pfWay.directedHint':
    'His leadership DRM modifies the To Hit DR; he directs no other fire this phase',
  'screen.pfWay.unit': 'Panzerfaust: {unit}',
  'screen.pfWay.unitGroup': 'Panzerfaust: {unit}…',
  'screen.pfWay.left': {
    one: '{count} PF shot left this scenario; a PF check dr ≤ 3 first ({rule}), then pick the target hex',
    other:
      '{count} PF shots left this scenario; a PF check dr ≤ 3 first ({rule}), then pick the target hex',
  },

  /** A Gun's or ordnance SW's fire entries (SK4 3.2.4, 3.3.3, 6.8); `name` is the weapon (screen.gunFire.atVehicle for a MG). */
  'screen.gunFire.atVehicle': '{name} at a vehicle',
  /** A menu of one shot: `shot` names it. */
  'screen.gunFire.menuOne': '{label} · {shot}',
  'screen.gunFire.menu': '{label}…',
  'screen.gunFire.swFiredOwnFp':
    'The {sw} has fired this phase (a SW cannot use Intensive Fire); the unit holding it may still fire its own FP',
  'screen.gunFire.swFiredOwnFpToo':
    'The {sw} has fired this phase (a SW cannot use Intensive Fire); the unit holding it has fired its own FP this phase too',
  'screen.gunFire.swHolderFirstFire':
    'The unit holding the {sw} is marked First Fire, and the {sw} with it ({rule}); a SW cannot use Intensive Fire',
  /** `ife` is the IFE shot's own label. */
  'screen.gunFire.ifeAdjacent': '{name}: {ife} at an adjacent unit',
  'screen.gunFire.ifeFpf': '{name}: {ife} as FPF',
  'screen.gunFire.ifeSff': '{name}: {ife} as Subsequent First Fire',
  'screen.gunFire.fire': 'Fire {name}',
  /** Two SMC firing a recoilless rifle together; `pair` names them ("9-1 + 8-1"). */
  'screen.gunFire.rclPair': 'Fire ({pair}, no penalty)',
  'screen.gunFire.rclPairHint': 'Two SMC of its nationality fire a recoilless rifle without penalty; neither may direct other fire this Player Turn, and no leader directs the shot (ASLRB C12.21)',
  'screen.gunFire.intensive': 'Intensive Fire: {name}',
  'screen.gunFire.intensiveHint': 'One more shot after losing ROF: +2 To Hit, B# -2 (SK4 3.2.4)',
  'screen.gunFire.intensiveHintAsl': 'One more shot after losing ROF: +2 To Hit, B# -2 (ASLRB C5.6)',
  /** A Gun or AFV main armament with "No IF" on its counter (the IS-2, KV-2). */
  'screen.gunFire.noIntensive': 'It may not use Intensive Fire: "No IF" on the counter (SK4 3.2.4)',
  'screen.gunFire.noIntensiveAsl': 'It may not use Intensive Fire: "No IF" on the counter (ASLRB C5.6)',
  'screen.gunFire.intensiveCrewHint':
    'Its crew is marked First Fire: one shot as Intensive Fire at an adjacent hex, +2 To Hit, B# -2 (SK4 3.2.4, 3.3.3)',
  'screen.gunFire.intensiveCrewHintAsl':
    'Its crew is marked First Fire: one shot as Intensive Fire at an adjacent hex, +2 To Hit, B# -2 (ASLRB A8.4, C5.6)',
  'screen.gunFire.ifeAdjacentHint':
    'Marked First Fire: its IFE fires at an adjacent unit at half FP (doubled for PBF), B# -2 ({rule})',
  'screen.gunFire.againIntensive': '{name} again (Intensive)',
  'screen.gunFire.againIntensiveHint':
    'A Gun marked First Fire fires again only as Intensive Fire ({rule})',
  'screen.gunFire.ifeFpfHint':
    'Final Protective Fire like a MG: half FP (doubled for PBF), B# -2; then its crew takes a NMC on the original DR ({rule})',
  'screen.gunFire.ifeSffHint':
    'Subsequent First Fire like a MG: half FP, B# -2; not Intensive Fire ({rule})',
  'screen.gunFire.fireHint': 'Choose how the Gun fires, then pick the target',
  /** As fireHint, for a SW fired as ordnance (a LATW, a Light Mortar, a MG at a vehicle); `sw` is its name ("PSK"). */
  'screen.gunFire.fireHintSw': 'Choose how the {sw} fires, then pick the target',

  /** Full ASL Street Fighting CC Reaction Fire (ASLRB A11.8, D7.211). */
  'screen.street.label': '{unit}: Street Fight in {hex} (A11.8)',
  'screen.street.vehicle': 'vehicle',
  'screen.street.hint':
    'CC Reaction Fire on the {vehicle}: PAATC first, then a CC attack on it at -1 Street Fighting Ambush (+2 while it is Non-Stopped); the vehicle attacks nothing back, and the unit comes back to {hex} (ASLRB A11.8, D7.211)',
  'screen.street.hintLeader':
    'CC Reaction Fire on the {vehicle}: a CC attack on it at -1 Street Fighting Ambush (+2 while it is Non-Stopped); the vehicle attacks nothing back, and the unit comes back to {hex} (ASLRB A11.8, D7.211)',
  /** The vehicle in Bypass of the unit's own hex (ASLRB D2.34): the unit attacks where it is. */
  'screen.street.labelBypass': '{unit}: Street Fight the vehicle in Bypass (A11.8, D2.34)',
  'screen.street.hintBypass':
    'CC Reaction Fire on the {vehicle} in Bypass of this hex: PAATC first (not for a leader), then a CC attack on it at -1 Street Fighting Ambush (+2 while it is Non-Stopped); the vehicle attacks nothing back, and the unit stays where it is (ASLRB A11.8, D2.34, D7.211)',

  /** A defending vehicle in Defensive First Fire (SK4 3.3.2.1, 7.5); lowercase, as these may follow its name. */
  'screen.defVehicle.motion': 'Motion attempt',
  /** `mp` is the MP/MF the mover spent in the vehicle's LOS. */
  'screen.defVehicle.motionHint':
    "dr ≤ {mp} (the MP/MF the mover has spent in this vehicle's LOS); success puts it in Motion (no fire marker needed) and it may then change its VCA/TCA freely",
  'screen.defVehicle.motionHintInMotion':
    "dr ≤ {mp} (the MP/MF the mover has spent in this vehicle's LOS); success puts it in Motion and it may then change its VCA/TCA freely",
  /** `kind` and `n` make the dispenser's notation (sD7, sP5…). */
  'screen.defVehicle.smoke': 'smoke dispenser ({kind}{n})',
  /** `n` is the Smoke Mortar's number, `vehicle` the AFV that fires it. */
  'screen.defVehicle.smokeMortarHere': 'Smoke Mortar here (sM{n}): {vehicle}',
  'screen.defVehicle.smokeHint':
    'Dispersed Smoke in its own hex on a DR ≤ its number (+1 BU); not a weapon, it may still fire',
  /** Smoke Pots (ASLRB D13.33): fired only by a CE crew. */
  'screen.defVehicle.smokePotHint':
    'Dispersed Smoke in its own hex on a DR ≤ its number, the crew CE (ASLRB D13.33); not a weapon, it may still fire',

  /** A vehicle's end-of-phase turn without MP (SK4 3.3.2; ASLRB C3.22): `after` is what it costs. */
  'screen.vehicleTurn.afterPfph':
    'it fires no more this phase and does not move this Player Turn (ASLRB C3.22)',
  'screen.vehicleTurn.after': 'it fires no more this phase',
  /** The part turned, named inside the "turn without firing" group (its first letter is capitalised there). */
  'screen.vehicleTurn.partHull': 'hull',
  'screen.vehicleTurn.partTurret': 'turret',
  'screen.vehicleTurn.partBoth': 'hull and turret',
  'screen.vehicleTurn.turnHull': 'turn hull',
  'screen.vehicleTurn.turnTurret': 'turn turret',
  'screen.vehicleTurn.turnBoth': 'turn hull and turret',
  'screen.vehicleTurn.note': 'no MP; {after}',
  /** `rule`: SK4 3.3.2 in a Starter Kit game, ASLRB C3.22 in full ASL. */
  'screen.vehicleTurn.hint':
    'Turn without MP at the end of the phase, instead of firing ({rule}); {after}. Pick a hexspine on the map.',
  'screen.vehicleTurn.hullFirst': 'pick the hull first',
  'screen.vehicleTurn.bothHint':
    "Turn the hull and the turret together without MP at the end of the phase, instead of firing ({rule}); {after}. Pick the hull's hexspine, then the turret's.",
  'screen.vehicleTurn.withoutFiring': 'turn without firing',

  /** A vehicle's machine guns (SK4 7.8); lowercase, as these may follow its name. `mgs` lists them with their FP. */
  'screen.vehicleFire.mg': 'fire {mg}',
  'screen.vehicleFire.mgs': 'fire MGs ({mgs})',
  /** Full ASL: a vehicle's Inherent FT (ASLRB D1.8, D3.6); `fp` its FP. Lowercase, as it may follow the vehicle's name. */
  'screen.vehicleFire.ft': 'fire FT ({fp})',
  'screen.vehicleFire.ftHint':
    'The FT fires alone: full FP at its Normal Range, half one hex further. A bow FT fires through the hull arc, a turret FT through the turret arc; turning to fire adds the Covered Arc change DRM on the IFT. Halved while the vehicle is in Motion; then pick the target ({rule})',
  'screen.vehicleFire.mgsHint':
    'BMG through the hull arc, CMG through the turret arc, AAMG only CE; then pick the target. A target outside an arc turns the hull for the BMG (the turret riding round with it) and the turret for the CMG first; firing together, the attack pays the worst Covered Arc DRM ({rule})',
  /** `ma` is the MA's caliber, `ife` its IFE FP. */
  'screen.vehicleFire.ife': 'fire MA IFE + MGs ({ma} IFE {ife} + {mgs})',
  'screen.vehicleFire.ifeHint':
    'One attack on the IFT with the FP added together; the target must lie in the Covered Arc of the MA and every MG. Then pick the target',
  'screen.vehicleFire.oneMg': 'fire one MG…',

  /** A Gun turning its Covered Arc at the end of its fire phase without firing (SK4 3.2.4). */
  'screen.gunTurn.turn': 'Turn {gun}',
  'screen.gunTurn.note':
    "without firing: ends the Gun and crew's fire this phase, and they cannot move this Player Turn",
  'screen.gunTurn.hint':
    'Covered Arc: {spine} · turn without firing: the Gun and crew are done firing this phase and cannot move this Player Turn (SK4 3.2.4).',
  /** As screen.gunTurn.hint, in a full ASL game. */
  'screen.gunTurn.hintFull':
    'Covered Arc: {spine} · turn without firing at the end of this fire phase, while the crew could still fire it: the Gun and crew are done firing this phase; in the PFPh they cannot move this Player Turn, though the Gun may still fire in the AFPh (ASLRB C3.22).',

  /** Free turns in Motion (SK4 3.3.2.1); Q/E and A/D are the keys. */
  'screen.motionFacing.vcaHint': 'VCA: {spine} · pick a hexspine on the map (Q/E)',
  'screen.motionFacing.tcaHint': 'TCA: {spine} · pick a hexspine on the map (A/D)',
  'screen.motionFacing.done': 'Done turning',
  'screen.motionFacing.doneHint': 'Keep this facing and go back to Defensive First Fire',
  'screen.motionFacing.hint':
    '{vehicle} is in Motion and may now point its hull and turret any way it likes ({rule}): right-click it to pick a hexspine for each, or use Q/E for the hull and A/D for the turret. In woods or a building the first hull turn takes a Bog Check.',

  /** Full ASL: a broken unit on top of the Wire rolls its Wire Exit dr first (ASLRB B26.4, B26.41). */
  'screen.routWire.lowCrawl': 'Low Crawl beneath the Wire',
  /** `leaders` lists the leaders routing along. */
  'screen.routWire.withLeaders': 'Wire Exit dr, then rout with {leaders}',
  'screen.routWire.alone': 'Wire Exit dr, then rout',
  'screen.routWire.lowCrawlHint':
    'The whole rout: the dr spent getting beneath the Wire, no further (ASLRB B26.4)',
  'screen.routWire.hint':
    'One die: that many rout MF to get beneath, the rest to rout on; above the MF left, hung up on top (ASLRB B26.41)',
  'screen.routWire.mustHint':
    'One die: that many rout MF to get beneath, the rest to rout on; above the MF left, hung up on top and eliminated for Failure to Rout (ASLRB B26.41)',
  'screen.routWire.leadersHint':
    'One die each (the leader too, if on top): that many rout MF to get beneath, the rest to rout on; above the MF left, hung up on top (ASLRB B26.41; the leader routs along, A10.711)',
  'screen.routWire.leadersMustHint':
    'One die each (the leader too, if on top): that many rout MF to get beneath, the rest to rout on; above the MF left, hung up on top and eliminated for Failure to Rout (ASLRB B26.41; the leader routs along, A10.711)',

  /** Full ASL Voluntary Break (ASLRB A10.41). */
  'screen.volBreak.label': 'Break voluntarily: {unit}',
  'screen.volBreak.hint':
    'It breaks now, under DM, so as to rout this RtPh; a leader so broken causes a LLTC (ASLRB A10.41, A10.62, A10.2)',
  'screen.volBreak.done': 'Done breaking',
  'screen.volBreak.doneHint': 'End the Voluntary Break step: the routs begin (ASLRB A10.41)',

  /** Full ASL Prisoners (ASLRB A20.21, A20.51): `unit` is the receiving unit's text. */
  'screen.prisoner.noRoom': 'No room for any of them (ASLRB A20.51)',
  'screen.prisoner.take': 'Take prisoner: {unit}',
  'screen.prisoner.takeHint': 'Accept the surrender to this unit (ASLRB A20.21)',
  'screen.prisoner.massacre': 'Massacre',

  /** Full ASL Wall Advantage (ASLRB B9.31, B9.32). */
  'screen.wa.forfeit': 'Forfeit Wall Advantage ({unit})',
  'screen.wa.claim': 'Claim Wall Advantage ({unit})',
  'screen.wa.claimDrift': 'Claim Wall Advantage behind the Drift ({unit})',
  'screen.wa.forfeitDrift': 'Forfeit Wall Advantage behind the Drift ({unit})',
  'screen.wa.claimDriftHint':
    'A Drift is a hedge: its +1 TEM vs fire across its hexside and no in-hex TEM; denies WA to the enemy across (ASLRB E3.752, B9.31, B9.321)',
  'screen.wa.forfeitHint':
    'Back to the in-hex TEM; the enemy across may then claim it (ASLRB B9.31, B9.322)',
  'screen.wa.claimHint':
    'The wall TEM vs fire across its hexside and no in-hex TEM; denies WA to the enemy across (ASLRB B9.31, B9.321)',

  /** The Advance Phase entries of the action wheel. */
  'screen.advanceWheel.advance': 'Advance…',
  'screen.advanceWheel.clickHex': 'Advance… click a hex',
  'screen.advanceWheel.clickHexHint':
    'Select these units; the green hexes are where they may advance, click one',
  'screen.advanceWheel.clickHexExitHint':
    'Select these units; the green hexes are where they may advance, click one (the green hex beyond the map edge exits them)',
  'screen.advanceWheel.intoPillbox': 'Advance into the pillbox',
  'screen.advanceWheel.outOfPillbox': 'Advance out of the pillbox',
  'screen.advanceWheel.intoPillboxHint': 'Into the pillbox of this hex: one Location (ASLRB A4.7)',
  'screen.advanceWheel.outOfPillboxHint':
    'Out of the pillbox, halting in its hex, even beside the enemy (ASLRB B30.6)',
  'screen.advanceWheel.up': 'Advance up to level {level}',
  'screen.advanceWheel.down': 'Advance down to the ground',
  /** From level 2 the stairs lead to level 1, not the ground. */
  'screen.advanceWheel.downTo': 'Advance down to level {level}',
  'screen.advanceWheel.stairsHint':
    'Up or down the stairs of this hex: an advance of one Location (ASLRB A4.7, B23.422)',
  'screen.advanceWheel.bunker': 'Advance along the trench into the bunker in {hex}',
  'screen.advanceWheel.bunkerHint': 'As if the bunker were a trench (ASLRB B30.8)',
  'screen.advanceWheel.connectionHint': 'Out of sight, secretly recorded (S70 SSR 2)',
  'screen.advanceWheel.caveHint': 'Under the Cave counter: +2 TEM (S70 SSR 2)',

  'screen.ccWheel.begin': 'Begin Close Combat',
  'screen.ccWheel.beginHint': 'Fight this hex now; the others follow',

  /** Support weapons carried by units here (SK1 4.0, 5.5; SK4 1.2.6). */
  'screen.sw.pass': 'Pass item…',
  'screen.sw.passHint': 'Transfer a SW to another unit here (RPh/APh)',
  'screen.sw.drop': 'Drop…',
  'screen.sw.assemble': 'Assemble {sw}',
  'screen.sw.assembleHint':
    'Flip it to its functioning side: a use of a SW this phase; it fires from the next fire phase',
  'screen.sw.destroy': 'Destroy…',
  'screen.sw.destroyHint':
    'Wreck a SW or Gun so the enemy cannot use it; counts as using a weapon (SK1 4.0; Guns as SW, SK4 1.2.6)',
  'screen.sw.repair': 'Repair…',

  /** Off-board artillery called by a leader (SSR): `mission` names it, `left` the missions left. */
  'screen.obaCall.label': 'Call {mission} fire ({left} left)',
  /** `contact` is the Contact number, or "?". */
  'screen.obaCall.hint':
    "Contact on a dr ≤ {contact}; the salvo lands at the start of the AFPh, perhaps off target. The observer is marked Prep Fire. His LOS to the hex is checked when you call: without one, this phase's attempt is spent.",
  /** `hex` is where the observing leader stands. */
  'screen.obaCall.oneObserver': '{label}: {observer} in {hex} observes',
  'screen.obaCall.observer': '{observer} in {hex} observes',
  /** Full ASL Offboard Artillery (ASLRB C1.2, C1.22, C1.63): calling a battery at the start of the PFPh/DFPh. */
  'screen.obaContact.contact': 'Radio Contact ({battery})',
  'screen.obaContact.phone': 'Field Phone Contact ({battery})',
  'screen.obaContact.maintain': 'Maintain Contact ({battery})',
  'screen.obaContact.offboard': 'Offboard Observer: call the {battery}',
  'screen.obaContact.hint': 'DR ≤ {need}{drm}; made, a Battery Access chit is drawn in front of both players. An Original 12 breaks the radio down. The Observer may do nothing else this phase{noMove} (C1.2, C1.6).',
  'screen.obaContact.hintMission': 'DR ≤ {need}{drm}; made, no Battery Access chit is drawn, as the battery has a SR or FFE onboard. An Original 12 breaks the radio down. The Observer may do nothing else this phase{noMove} (C1.2, C1.21, C1.6).',
  'screen.obaContact.hintPhoneMission': 'DR ≤ 11{drm}; made, no Battery Access chit is drawn, as the battery has a SR or FFE onboard. An Original 12 eliminates the Field Phone. The Observer may do nothing else this phase{noMove} (C1.21, C1.23, C1.6).',
  'screen.obaContact.hintPhone': 'DR ≤ 11{drm}; made, a Battery Access chit is drawn in front of both players. An Original 12 eliminates the Field Phone. The Observer may do nothing else this phase{noMove} (C1.23, C1.6).',
  'screen.obaContact.hintOffboard': 'Contact is automatic (C1.63); a Battery Access chit is drawn in front of both players.',
  'screen.obaContact.noMove': ', nor move in the MPh',
  'screen.obaContact.drm': ' ({drm} Maintenance)',
  'screen.obaContact.plane': 'Observation Plane: call the {battery}',
  'screen.obaContact.hintPlane': 'DR ≤ {need}{drm}; made, a Battery Access chit is drawn in front of both players. The plane must first sight a target (E7.61).',
  'screen.obaContact.ir': 'Contact for an IR Fire Mission ({battery})',
  'screen.obaContact.irHint': 'Contact DR ≤ {need}{drm}, declaring an IR Fire Mission: with Access, the Observer fires an IR in place of an AR, three in all, one a phase (E1.931).',
  'screen.ir.mortar': 'Fire IR ({mortar})…',
  'screen.cloak.remove': 'Remove Cloaking',
  'screen.cloak.removeHint': 'Take the Cloaking counter off: the units stay concealed beneath a "?"; a Dummy Cloaking counter is removed (E1.4, E1.422).',
  'screen.cloak.removeN': 'Remove Cloaking counter {n}',
  'screen.cloak.breakOutGroup': 'Break out of Cloaking…',
  'screen.cloak.breakOut': 'Break {unit} out',
  'screen.cloak.breakOutHint': 'The unit leaves its Cloaking counter as a concealed unit beneath a "?" of its own; the counter keeps the rest (E1.422).',
  'screen.cloak.combine': 'Combine Cloaking counters',
  'screen.cloak.combineHint': 'The Cloaking counters here become one: their units move and advance together from now on (E1.422).',
  'screen.starshell.fire': 'Fire a Starshell ({unit})…',
  'screen.starshell.hint': 'A leader\'s Usage dr ≤ 4, an MMC\'s ≤ 2: pick the hex on the map, then its method. It Illuminates every Location within three hexes (E1.92-E1.923).',
  'screen.ir.mortarHint': 'An IR Usage dr ≤ 4, then its To Hit DR: pick the hex on the map, then its method (E1.931, E1.932).',
  'screen.ir.oba': 'Fire IR…',
  'screen.ir.obaHint': 'IR {n} of the IR Fire Mission\'s three: pick the hex on the map, then its method (E1.931, E1.932).',
  'screen.plane.sight': 'Observation Plane ({battery})…',
  'screen.plane.sightHint': 'A Sighting TC: pick its Friendly Board Edge hex, then the hex of the planned Blast Area (E7.61).',
  'screen.plane.sightHereHint': 'A Sighting TC from this edge hex: pick the hex of the planned Blast Area (E7.61).',
  'screen.planeMistake.hint': '{battery}: a Mistaken Attack falls on one of the closest units in the plane\'s LOS: click its hex on the map, or pick it here (E7.62).',
  'screen.planeMistake.unit': '{unit} ({hex})',
  'screen.obaMission.group': 'Fire Mission ({battery})',
  'screen.obaMission.groupHint': 'The Artillery Request, the Spotting Round and the Fire for Effect (C1.3-C1.4)',
  'screen.obaMission.choiceHint': 'With a SR or FFE onboard, one of these must be chosen before the side fires or ends the phase (C1.33, C1.34)',
  'screen.obaMission.mustHint': 'He sees neither its Blast Height nor a Known enemy unit beside it: Correct or Cancel it (C1.335)',
  /** Rocket OBA (ASLRB C1.9): the AR that is its FFE:1, and the Fire Missions it may not use. */
  'screen.obaMission.rocketAr': 'Rocket FFE…',
  'screen.obaMission.rocketArHint': 'Click a hex the Observer sees: the AR is not checked for Accuracy, its Error is automatic, and a FFE:1 lands where it ends, with Harassing Fire\'s 19-hex Blast Area at full FP (C1.9)',
  'screen.obaMission.rocketMissions': 'Other Fire Missions',
  'screen.obaMission.rocketMissionsHint': 'Rocket OBA fires HE Concentration only (C1.9)',
  'screen.obaMission.ar': 'Place an AR…',
  'screen.obaMission.arHint': 'Click any hex on the map. Its LOS is checked once the AR is down; then the Accuracy dr (≤ {need}) or an Error DR, and the SR lands. His OBA actions end for the phase (C1.3, C1.31, C1.322).',
  'screen.obaMission.leaveSr': 'Leave the SR',
  'screen.obaMission.leaveSrHint': 'The SR stays where it is; the battery does nothing more this phase (C1.331).',
  'screen.obaMission.leaveFfe': 'Leave the FFE',
  'screen.obaMission.leaveFfeHint': 'The FFE stays and is resolved this phase (C1.334, C1.5).',
  'screen.obaMission.ffeNow': 'Fire the FFE without Contact',
  'screen.obaMission.ffeNowHint': 'No Contact attempt this phase: the FFE is resolved now, and a Contact held is lost (C1.5, C1.22).',
  'screen.obaMission.ffeWaitGroup': 'FFE ({battery})',
  'screen.obaMission.ffeWaitHint': 'The FFE is resolved at the start of this phase: attempt Contact first, or fire it without (C1.5, C1.22).',
  'screen.obaMission.correctSr': 'Correct the SR…',
  'screen.obaMission.correctSrHint': 'Click a hex within 18 of the SR for the new AR; an error strays at most one hex for each three Corrected (C1.4).',
  'screen.obaMission.correctFfe': 'Correct the FFE…',
  'screen.obaMission.correctFfeHint': 'Click a hex within 3 of the FFE for the new AR (C1.4).',
  /** E7.62: the opponent's Correction of a Mistaken Attack's FFE that was not accurately placed. */
  'screen.obaMission.correctMistaken': 'Correct the Mistaken Attack FFE…',
  'screen.obaMission.correctMistakenHint': 'Click a hex within 3 of the FFE and nearer the unit it fell on, or the original AR (E7.62, C1.4).',
  'screen.obaMission.movePlane': 'Move the Observation Plane…',
  /** E7.61: the owner changes the plane's hex at will. */
  'screen.plane.move': 'Move the Observation Plane ({battery})…',
  'screen.plane.moveHint': 'Click the Friendly Board Edge hex it observes from: its Aerial LOS Checks are made from there from now on. A target it has sighted stays sighted (E7.61).',
  'screen.obaMission.movePlaneHint': 'You control the plane for this Fire Mission: click the owner\'s Friendly Board Edge hex it observes from; your Correction AR needs its LOS from there (E7.61, E7.62, C1.3).',
  'screen.obaMission.mistakenHint': 'A Mistaken Attack FFE not accurately placed: it must be Corrected toward the unit it fell on or the original AR before it attacks (E7.62)',
  'screen.obaMission.correctConvert': 'Correct, then Convert…',
  'screen.obaMission.correctConvertHint': 'Predesignate Conversion: Correct the SR (+1 Accuracy drm at 7-12 hexes, +2 at 13-18), then it becomes a FFE:1 of the Fire Mission named now (C1.332, C1.7).',
  'screen.obaMission.convert': 'Convert to FFE:1',
  'screen.obaMission.convertHint': 'The SR becomes a FFE:1 in its hex, resolved this phase; its Fire Mission is announced now (C1.333, C1.5, C1.7).',
  'screen.obaMission.missionHint.he': 'HE Concentration: the hex and the six around it attacked at the battery\'s FP (C1.5).',
  'screen.obaMission.missionHint.harass': 'Harassing Fire: 19 hexes at the Harassing column, a blue FFE; no LOS Hindrance (C1.72).',
  'screen.obaMission.missionHint.smoke': 'SMOKE: no HE attack, a SMOKE counter in each Blast Area hex, Dispersed in the DFPh (C1.71).',
  'screen.obaMission.missionHint.wp': 'WP: WP in each Blast Area hex; every vulnerable unit there takes a NMC (C1.71, C3.76).',
  'screen.obaMission.missionHint.barrage': 'Barrage: nine hexes along the Pre-Registered Hex Grain, on the Barrage FP column; +1 Hindrance; only from a Barrage-capable hex (E12.1, E12.5).',
  'screen.obaMission.missionHint.smokeBarrage': 'SMOKE Barrage: a SMOKE counter in each of the nine Barrage hexes; only from a Barrage-capable hex (E12.6).',
  'screen.obaMission.missionHint.wpBarrage': 'WP Barrage: WP in each of the nine Barrage hexes; only from a Barrage-capable hex (E12.6, C1.71).',
  'screen.obaMission.preRegDirect': 'FFE:1 on a Pre-Registered hex',
  'screen.obaMission.preRegDirectHint': 'No SR: the AR in a Pre-Registered hex becomes a FFE:1 of the Fire Mission named; Accurate on a dr ≤ 4 (C1.731, C1.732).',
  'screen.obaMission.preRegNone': 'No Pre-Registered hex is left to this battery (C1.73)',
  'screen.obaMission.cancelSr': 'Cancel the SR',
  'screen.obaMission.cancelSrHint': 'The SR comes off; an AR may be placed again (C1.336).',
  'screen.obaMission.cancelFfe': 'Cancel the FFE',
  'screen.obaMission.cancelFfeHint': 'The FFE comes off and the Fire Mission ends; Battery Access must be drawn for again (C1.337, C1.35).',
  'screen.obaMission.ffeCSr': 'Replace the FFE:C with a SR',
  'screen.obaMission.ffeCSrHint': 'A SR takes its place, to be left or Corrected (C1.341).',
  'screen.obaMission.ffeCConvert': 'Convert the FFE:C to FFE:1',
  'screen.obaMission.ffeCConvertHint': 'A new FFE:1 in its hex, of the Fire Mission announced now (C1.342, C1.7).',
  'screen.obaMission.ffeCRemove': 'Remove the FFE:C',
  'screen.obaMission.ffeCRemoveHint': 'It comes off; an AR may be placed (C1.343).',
  'screen.obaMission.done': 'Done for this phase',
  'screen.obaMission.doneHint': "This battery's and its Observer's OBA actions are over for the phase (C1.21, C1.3, C1.322).",
  'screen.obaMission.stopPick': 'Stop choosing a hex',
  'screen.obaMission.stopPickHint': 'Put the AR away for now (Esc)',
  'screen.obaCancel.hint': 'The {battery} AR in {hex} found no LOS from its Observer. You may Cancel that battery\'s current Fire Mission: its SR or FFE comes off and its Battery Access is lost (C1.3).',
  'screen.obaCancel.cancel': 'Cancel the Fire Mission',
  'screen.obaCancel.keep': 'Let it stand',
  'screen.obaPreReg.hint': 'Before either side sets up, click the hexes on the map your Pre-Registered batteries will know. They stay secret until a Fire Mission uses one (C1.73). Click a chosen hex again to take it back.',
  'screen.obaPreReg.battery': '{battery}: {hexes} ({n} of {of})',
  'screen.obaPreReg.clear': 'Clear',
  'screen.obaPreReg.record': 'Record',
  'screen.obaPreReg.recordHint': 'Record these hexes, secretly (C1.73)',
  'screen.obaPreReg.recordNotYet': 'Choose every battery\'s Pre-Registered hexes first',
  /** E12.2: a recorded hex made Barrage-capable: `n` of its two Barrage hexes picked. */
  'screen.obaPreReg.barrage': '{hex}: Barrage hexes ({n} of 2)',
  'screen.obaPreReg.barrageHint': 'Make this hex Barrage-capable: click two hexes adjacent to it and not to each other on the map (E12.2). Click again to stop.',
  'screen.obaPreReg.barrageRocket': 'A rocket OBA battery cannot be used for any type of Barrage (E12.1)',
  'screen.obaPreReg.barragePicking': 'Click two hexes adjacent to {hex} and not to each other: its Barrage alignment (E12.2). Every Barrage-capable hex of a battery has the same alignment.',
  'screen.obaPreReg.barrageNotAdjacent': 'A Barrage hex is adjacent to the Pre-Registered hex (E12.2)',
  'screen.obaPreReg.barrageTwo': 'Two Barrage hexes: click one again to take it off first (E12.2)',
  'screen.obaPreReg.barrageAdjacentPair': 'The two Barrage hexes may not be adjacent to each other (E12.2)',
  'screen.obaPreReg.barrageHalf': 'Pick the second Barrage hex, or take the first off (E12.2)',
  'screen.creepRecord.hint': 'Before anything is set up, record your Creeping Barrage on the map, secretly: its Pre-Registered hex, its Barrage alignment parallel to the edge your units enter along, its Aiming Hex on the opposite edge along a Hex Grain of that hex, when it Corrects and for how many Game Turns (E12.71).',
  'screen.creepRecord.battery': '{battery}: from {hex} toward {aim}, {turns} Game Turns',
  'screen.creepRecord.pickHex': 'Pre-Registered hex',
  'screen.creepRecord.pickHexHint': 'Click the hex it first falls on; the Aiming Hex moves to the nearest one it may have (E12.71)',
  'screen.creepRecord.pickGrain': 'Barrage alignment',
  'screen.creepRecord.pickGrainHint': 'Click two hexes adjacent to the Pre-Registered hex, not to each other, in a line parallel to your entry edge (E12.2, E12.71)',
  'screen.creepRecord.pickAim': 'Aiming Hex',
  'screen.creepRecord.pickAimHint': 'Click a hex on the opposite edge along a Hex Grain or Alternate Hex Grain of the Pre-Registered hex (E12.71)',
  'screen.creepRecord.pickingHex': 'Click the Pre-Registered hex on the map.',
  'screen.creepRecord.pickingGrain': 'Click the Barrage hexes beside the Pre-Registered hex ({n} of 2).',
  'screen.creepRecord.pickingAim': 'Click the Aiming Hex on the opposite edge.',
  'screen.creepRecord.noAim': 'No hex of the opposite edge lies along a Hex Grain of this hex (E12.71)',
  'screen.creepRecord.notParallel': 'Its Barrage alignment must parallel the edge your units enter along (E12.71)',
  'screen.creepRecord.modeFfe12': 'Corrects in the PFPh and DFPh ("FFE:1-2")',
  'screen.creepRecord.modeFfe1': 'Corrects in the PFPh only ("FFE:1")',
  'screen.creepRecord.modeHint': 'Switch between Corrections in your PFPh only and in your PFPh and DFPh (E12.71, E12.731)',
  'screen.creepRecord.turns': '{n} Game Turns',
  'screen.creepRecord.turnsHint': 'The Game Turns it is used, pre-Game Turns included (E12.71, E12.76)',
  'screen.creepRecord.turnsMin': 'It is used for at least one Game Turn (E12.71)',
  'screen.creepRecord.turnsMax': 'No more Game Turns than the scenario has',
  'screen.creepRecord.record': 'Record',
  'screen.creepRecord.recordHint': 'Record the Creeping Barrage, secretly (E12.71)',
  'screen.creepCorrect.hint': '{battery} Corrects two hexes along its Hex Grain toward its Aiming Hex; two hexes qualify: click one on the map (E12.74).',
  'screen.obaMission.notNow': 'Not now: wait for your own decision',

  /** The wheel of one chit in the stack card. */
  'screen.chit.deselect': 'Deselect',
  'screen.chit.select': 'Select',
  'screen.chit.passTo': 'Pass to…',
  'screen.chit.drop': 'Drop',
  'screen.chit.dropHint': 'Leave it in this hex',
  'screen.chit.destroy': 'Destroy',
  'screen.chit.destroyHint':
    'Wreck it so the enemy cannot use it; counts as using a weapon (SK1 4.0; Guns as SW, SK4 1.2.6)',
  'screen.chit.repair': 'Repair',
  'screen.chit.selfRallyMust': 'Self-Rally (must)',
  'screen.chit.selfRallyMustHint':
    'A broken Commissar must always try to Self-Rally: rolled for at the end of your RPh if not taken (ASLRB A25.221)',
  'screen.chit.selfRally': 'Self-rally',
  'screen.chit.volBreak': 'Break voluntarily',
  'screen.chit.ralliedBy': 'Rallied by {leader}',
  'screen.chit.routed': 'Routed this phase',
  'screen.chit.routedHint': 'Done for this Rout Phase',
  'screen.chit.stays': 'Stays (no rout)',

  /** Recovering a loose SW (SK1 5.5; ASLRB A21.1). */
  'screen.recover.byHint': 'by {unit}',
  'screen.recover.by': 'By {unit}',
  'screen.recover.pickHint': 'Pick the unit to carry it',
  'screen.recover.group': 'Recover',

  /** Full ASL Deploy and Recombine (ASLRB A1.31, A1.32). */
  'screen.deploy.group': 'Deploy…',
  'screen.deploy.recombineGroup': 'Recombine…',

  /** What an empty action wheel tells the player to do instead; `label` is the end-phase button's. */
  'screen.wheelEmpty.over': 'The game is over.',
  'screen.wheelEmpty.resolving': 'The last results are still being shown.',
  'screen.wheelEmpty.waiting': 'Waiting for the {side}.',
  'screen.wheelEmpty.endPhase': 'When you are finished, {label} is in the top bar.',
  'screen.wheelEmpty.answer': 'Answer in the panel on the right.',
  /** A window about a "?" in "Don't ask": nothing to answer; its standing order answers when the fixed wait ends. */
  'screen.wheelEmpty.czStanding': 'Your standing order answers when the fixed wait ends (ASLRB A12.1 footnote 18).',
  'screen.wheelEmpty.answerOnMap': 'Answer on the map at {hex}, outlined in amber.',

  /** The hex readout under the pointer. */
  'screen.readout.offboard': 'offboard',
  'screen.readout.control': '{side} control',

  'screen.bypassConfirm.label': 'Confirm Bypass',
  'screen.bypassConfirm.bypass': 'Bypass',
  /** The row of a stack in Bypass on its Dash (ASLRB A4.63); its text is game.movementEntries.dashBypassLine. */
  'screen.bypassConfirm.dash': 'Dash',

  /** Full ASL: the point of a hex the LOS is traced to (ASLRB A4.34). */
  'screen.pointPick.label': 'Choose the point',
  'screen.pointPick.text':
    '{hex}: trace the LOS to the hex centre or a numbered corner (ASLRB A4.34)',
  'screen.pointPick.centre': 'Hex centre',

  /** Buttons shared by the screen's dialogs. */
  'screen.dialog.cancel': 'Cancel',
  'screen.dialog.goBack': 'Go back',

  /** Full ASL concealment settings (ASLRB A12, A14). */
  'screen.czSettings.title': 'Concealment',
  'screen.czSettings.ask': 'Ask each time',
  'screen.czSettings.askHelp':
    'Off (“Don’t ask”): your standing orders, set on each stack’s wheel, answer the choices your “?” and hidden units face while the opponent waits, and your Sniper uses each effective dr rather than forfeit it to reposition (A14.2). On: you are asked, on the map. A Sniper Check after an enemy Sniper attack (A14.4) is asked in either mode; left unanswered, none is made. Either way the opponent waits the same few seconds, so the wait tells nothing (A12.1 footnote 18).',
  'screen.czSettings.searchCasualty': 'Roll for Search casualties',
  'screen.czSettings.searchCasualtyHelp':
    'Your standing order when the enemy Searches or Mops Up where something entitles you to a Search Casualty dr: on, it is made; off, it is not (ASLRB A12.154 “may”). The window opens either way, so the opponent learns nothing from it.',

  /** Full ASL Battlefield Integrity (ASLRB A16.3). */
  'screen.integrity.attempt': 'Attempt',
  'screen.integrity.decline': 'Decline',

  /** Two vehicles of a side in a hex at the end of the MPh (SK4 3.3.2). */
  'screen.wreckAsk.title': 'Two vehicles in {hex}',
  'screen.wreckAsk.text':
    'Each side may have only one vehicle in a hex at the end of the Movement Phase. One of these must be flipped to its wreck side (SK4 3.3.2).',
  'screen.wreckAsk.moveOnText': 'Or move the one that has not moved yet out of the hex.',
  'screen.wreckAsk.wreck': 'Wreck {vehicle}',
  'screen.wreckAsk.wreckMoved': 'Wreck {vehicle} (moved this phase)',
  'screen.wreckAsk.wreckThere': 'Wreck {vehicle} (already there)',
  'screen.wreckAsk.moveOn': 'Move one on',

  /** Infantry in a Blaze at the start of the RtPh (ASLRB B25.4). */
  'screen.blaze.title': 'Blaze: leave or stay?',
  'screen.blaze.text':
    'Infantry in a Blaze must leave by the end of this Rout Phase or be eliminated (ASLRB B25.4). Pinned units and units in Melee cannot leave.',
  'screen.blaze.at': '{hex} · Blaze',
  'screen.blaze.atLevel': '{hex} level {level} · Blaze',
  'screen.blaze.break': 'Break and rout out',
  'screen.blaze.moveOut': 'Move out to {hex}',
  'screen.blaze.stay': 'Stay (eliminated at the end of the RtPh)',

  /** Full ASL Deploy: a squad's weapons shared between its half-squads (ASLRB A1.31). */
  'screen.deploySplit.title': 'Deploy {unit}: share its weapons',
  'screen.deploySplit.kicker': 'Rally Phase',
  'screen.deploySplit.text':
    'A squad’s possessions are freely rearranged among its half-squads when it Deploys (ASLRB A1.31). Pick the half-squad each weapon goes with; this applies only if the NTC passes.',
  'screen.deploySplit.first': 'Half-squad 1',
  'screen.deploySplit.second': 'Half-squad 2',
  'screen.deploySplit.roll': 'Roll the NTC',

  /** Fortification counters left in the tray at the end of setup; `rule` is the rule granting them. */
  'screen.fortConfirm.title': 'Unused fortification counters',
  'screen.fortConfirm.kicker': 'Setup',
  'screen.fortConfirm.text':
    'Confirming now forfeits what is still in the tray ({rule}): counters not set up at the start of the scenario are not placed later.',
  'screen.fortConfirm.confirm': 'Confirm anyway',
  'screen.fortConfirm.back': 'Back to the tray',

  /** A rout step that would end beside a Known Enemy Unit (SK1 3.6). */
  'screen.routAsk.title': 'Rout into {hex}?',
  'screen.routAsk.warn':
    '{unit} would end its rout in {hex}: it could go no farther from there, and {hex} is beside {enemy}.',
  'screen.routAsk.warnIn':
    '{unit} would end its rout in {hex}: it could go no farther from there, and {hex} is beside {enemy} in {enemyHex}.',
  'screen.routAsk.rule':
    'A broken unit that ends the Rout Phase adjacent to an unbroken Known Enemy Unit is eliminated for failure to rout ({rule}).',
  'screen.routAsk.confirm': 'Rout there and be eliminated',

  /** Ending a phase with things left undone; `label` is the end-phase button's. */
  'screen.endAsk.offBoard': 'off board',
  'screen.endAsk.anyway': '{label} anyway',

  /** The orders panel on the right. */
  'screen.side.showWaiting': 'Show the orders panel: the game waits on you',
  'screen.side.show': 'Show the orders panel',
  'screen.side.orders': 'Orders',
  'screen.side.answerNeeded': 'Orders: your answer is needed',
  'screen.side.lobby': '← Lobby',
  'screen.side.undo': 'Undo',
  'screen.side.askUndo': 'Ask your opponent to take back your last action',
  'screen.side.hideHint': 'Hide the orders panel to give the map more room',
  'screen.side.hide': 'Hide the orders panel',

  'screen.result.win': '{side} win',
  'screen.result.draw': 'Draw',

  'screen.resolving.who': 'Resolving',
  'screen.resolving.title': 'The dice are rolling',
  'screen.resolving.hint':
    'The board follows the rolls as they are revealed. Orders resume once the last one is shown.',
  'screen.resolving.skipHint': 'Show the outcome now (the rolls stay in the dice log)',
  'screen.resolving.skip': 'Skip to the outcome ▸',

  /** The panel's head: `side` is the side whose decision it is. */
  'screen.panel.theirOrders': '{side} — their orders',
  'screen.panel.waitingOrders': '{side} — waiting for their orders',
  'screen.panel.yourOrders': '{side} — your orders',
  'screen.panel.czAnswerOnMap': '{title}. Answer on the map at {hex}: its choices sit on the hex, outlined in amber.',
  /** `placed` is "placed/total", in bold. */
  'screen.panel.theirPlaced':
    '{placed} placed so far. Their counters appear as they put them down, faded until they confirm.',
  'screen.panel.theirTray': 'Their units to place',
  'screen.panel.theirTrayHint':
    'What they still have to put down. A counter they have placed is dimmed and shows its hex.',
  'screen.panel.theirFortifyLocations':
    'They choose their fortified Locations before setting up their units. The choice is secret: nothing they pick is shown here, and a fortification is revealed only when it matters.',
  'screen.panel.theirFortifyBuildings':
    'They choose their fortified buildings before setting up their units. The choice is secret: nothing they pick is shown here, and a fortification is revealed only when it matters.',
  'screen.panel.watching': 'You are watching this match.',
  'screen.panel.theyAct': 'The board updates as soon as they act.',
  /** `units` lists the units (joined by ", "), `hex` where they are. */
  'screen.panel.nowMoving':
    'Now moving: {units} in {hex}, who waited there when the stack split, with the MF they have left ({rule}). Click a hex to move them on; End move stops them for this phase.',
  /** `units` go on, `waiting` stay in `hex` (both lists joined by ", "). */
  'screen.panel.goingOn':
    'Only {units} go on: the next step takes them, and {waiting} wait in {hex} to move next with their remaining MF ({rule}). Tick every unit to keep the stack together.',

  /** Full ASL Human Wave being drawn up (ASLRB A25.23, A25.231). */
  'screen.hwDraft.title': 'Human Wave',
  'screen.hwDraft.hint':
    "{leader} leads. Click your hexes on the map to tick their units (a chain of three or more adjacent hexes, an average of two MMC a hex), an enemy hex for the target (one unit must see it within 8 hexes), then a HW Direction counter for the Hex Grain. Declare it on the leader's wheel (ASLRB A25.23, A25.231).",
  /** `mmc` MMC in `count` hexes, `average` MMC a hex. */
  'screen.hwDraft.mmc': {
    one: '{mmc} MMC in {count} hex (average {average}).',
    other: '{mmc} MMC in {count} hexes (average {average}).',
  },
  'screen.hwDraft.target': 'Target: {hex}.',
  'screen.hwDraft.noTarget': 'Target: none yet.',
  'screen.hwDraft.grainChosen': {
    one: 'Hex Grain: chosen ({count} candidate).',
    other: 'Hex Grain: chosen ({count} candidates).',
  },
  'screen.hwDraft.grainDrawn': {
    one: 'Hex Grain: {count} candidate drawn on the map.',
    other: 'Hex Grain: {count} candidates drawn on the map.',
  },
  'screen.hwDraft.noGrain': 'Hex Grain: none yet.',

  /** Full ASL Human Wave under way (ASLRB A25.23-A25.234, D14.32). */
  'screen.hwImpulse.title': 'Human Wave — Impulse {n}',
  'screen.hwImpulse.hint':
    'Toward {hex}. Each HW Unit does one thing an Impulse: green Locations are Forward, amber ones Side Locations with an enemy unit, a red ring where it must go in (ASLRB A25.233); in-hex actions (up or down, Wire, an entrenchment) and dropping a SW are on its wheel. A unit with one option moves by itself. Then the defender may fire at each HW Location (ASLRB D14.32).',
  'screen.hwImpulse.progress': '{done} of {total} done this Impulse.',
  'screen.hwImpulse.progressNow':
    '{done} of {total} done this Impulse; now {unit} (click another HW hex to pick another unit).',
  /** A HW Unit's tags in the list, after its hex. */
  'screen.hwImpulse.mfLeft': '{mf} MF left',
  /** `afv` names the AFV the HW Unit Armored Assaults with (ASLRB D14.332). */
  'screen.hwImpulse.withAfv': 'with {afv}',
  /** An AFV moving with the Human Wave; `mp` is its MP left. */
  'screen.hwImpulse.afvLine': 'AFV with the Human Wave (ASLRB D14.332) · {mp} MP left',
  'screen.hwImpulse.done': 'done',
  'screen.hwImpulse.stays': 'stays',

  /** A Banzai Charge being drawn up (SK4 8.1.8.6). */
  'screen.banzaiDraft.clickTarget': 'Click the enemy hex the charge goes for',
  'screen.banzaiDraft.title': 'Banzai Charge',
  'screen.banzaiDraft.hint':
    '{leader} leads. Target: {hex}. Tick the units that charge, or click their hexes on the map: a chain of adjacent, Good Order, unmoved Japanese Infantry. Only one of them needs to see the target within 8 hexes (SK4 8.1.8.6).',
  'screen.banzaiDraft.hintNoTarget':
    '{leader} leads. Target: click an enemy hex on the map. Tick the units that charge, or click their hexes on the map: a chain of adjacent, Good Order, unmoved Japanese Infantry. Only one of them needs to see the target within 8 hexes (SK4 8.1.8.6).',
  'screen.banzaiDraft.declare': 'Banzai!',

  /** A Banzai Charge under way: `moved` of `total` units have moved this Impulse. */
  'screen.banzaiImpulse.title': 'Banzai Charge — Impulse {n}',
  'screen.banzaiImpulse.hint':
    'Target {hex}. Every unit moves one hex this Impulse (toward the target, into an enemy hex no farther from it, or next to it); a unit that has moved waits for the others, then the enemy may fire at each Banzai hex before the next Impulse. {moved} of {total} moved. Click a green hex to move {unit}, or a Banzai hex to pick another unit.',
  'screen.banzaiImpulse.hintNext':
    'Target {hex}. Every unit moves one hex this Impulse (toward the target, into an enemy hex no farther from it, or next to it); a unit that has moved waits for the others, then the enemy may fire at each Banzai hex before the next Impulse. {moved} of {total} moved. Click a green hex to move the next unit, or a Banzai hex to pick another unit.',
  'screen.banzaiImpulse.mf': '{spent}/{allowance} MF',
  'screen.banzaiImpulse.moved': 'moved',
  'screen.banzaiImpulse.endHint': "End this unit's charge next to the target (SK4 8.1.8.6)",
  'screen.banzaiImpulse.end': 'End charge here',

  /** A card's once-per-game dr (S64 SSR 2, 3): `rule` names it. */
  'screen.onceDr.title': 'Resolve {rule} first',
  'screen.onceDr.answerFirst': 'Answer this choice before continuing the phase.',
  'screen.onceDr.rule':
    'Game Turn {turn}: the dr must be < {turn}. It may be made once per game; not making it now keeps it for a later turn.',
  /** The card's rule, named, then its text. */
  'screen.onceDr.ruleText': '{rule}: {text}',
  'screen.onceDr.skip': 'Not this turn',
  'screen.onceDr.roll': 'Make the dr',

  /** A leader's PTC (S68 SSR 3). */
  'screen.leaderPtc.hint':
    '{leader}: 2d6 +1 against his morale; above it he is pinned for this Player Turn.',
  'screen.leaderPtc.take': 'Take the 1PTC',

  /** A Gun's acquired stack scattered (SK4 6.10). */
  'screen.acq.hint':
    'The units {gun} had acquired have split up. Keep the Acquired Target counter on one of them ({rule}): click an amber hex, or choose here. The others are no longer acquired.',
  /** `units` lists the enemy units in the hex. */
  'screen.acq.keep': 'Keep it in {hex}: {units}',

  /** Concealed units seeing a broken enemy before its rout step (SK4 8.3.4); `units` is a list joined by ", ". */
  'screen.czRtph.hint': {
    one: 'Before the enemy rout step: {units} sees a broken enemy unit. A concealed unit is ignored in the Rout Phase (SK4 8.3.4): drop the "?" now to be a Known Enemy Unit (DM, forced routs, Interdiction), or keep it.',
    other:
      'Before the enemy rout step: {units} see a broken enemy unit. A concealed unit is ignored in the Rout Phase (SK4 8.3.4): drop the "?" now to be a Known Enemy Unit (DM, forced routs, Interdiction), or keep it.',
  },
  'screen.czRtph.keep': 'Keep concealment',
  'screen.czRtph.drop': 'Drop the "?"',

  /** Fortified buildings or Locations chosen before setup (ASLRB B23.9); `step` is the bold first sentence. */
  'screen.fortifyPanel.intro':
    '{step} Your units are placed in the next step, once this choice is confirmed; it cannot be changed afterwards.',
  'screen.fortifyPanel.stepLocations': 'Step 1 of setup: choose the fortified Locations first.',
  'screen.fortifyPanel.stepBuildings': 'Step 1 of setup: choose the fortified buildings first.',
  'screen.fortifyPanel.locHowTo':
    'Click a green building hex to fortify its ground (amber), again to add level 1 (violet, where the house has one: the ground first, ASLRB B23.912), again to clear it.',
  /** `count` is the number of Locations allowed, `chosen` the bold screen.fortifyPanel.chosen. */
  'screen.fortifyPanel.exactly': {
    one: 'Exactly {count} Location: {chosen} chosen.',
    other: 'Exactly {count} Locations: {chosen} chosen.',
  },
  'screen.fortifyPanel.upTo': {
    one: 'Up to {count} Location: {chosen} chosen.',
    other: 'Up to {count} Locations: {chosen} chosen.',
  },
  'screen.fortifyPanel.chosen': '{n} of {max}',
  /** `label` is the confirm button's, in bold. */
  'screen.fortifyPanel.then': 'Then {label} in the top bar.',
  /** `max` is `count` in bold. */
  'screen.fortifyPanel.buildings': {
    one: 'Click up to {max} green building to fortify it (click again to undo), then {label} in the top bar.',
    other:
      'Click up to {max} green buildings to fortify them (click again to undo), then {label} in the top bar.',
  },
  'screen.fortifyPanel.open': 'The card names the choice: the other side sees it.',
  'screen.fortifyPanel.secret': 'The choice stays secret until it matters.',
  'screen.fortifyPanel.pickLoc': 'Fortified: {loc}',
  'screen.fortifyPanel.pickBuilding': 'Fortified: building {building}',
  'screen.fortifyPanel.undo': 'Undo',
  'screen.fortifyPanel.noLoc': 'No Location chosen yet',
  'screen.fortifyPanel.noBuilding': 'No building chosen yet',

  /** The Kindling, Entrenching, fire-fighting and Clearance dialogs. */
  'screen.taskDialog.tickOne': 'Tick at least one unit',
  'screen.taskDialog.directs': 'directs',
  'screen.taskDialog.declare': 'Declare (TI)',

  /** A Kindling attempt (ASLRB B25.11): `need` is the DR needed, `drms` lists the DRM. */
  'screen.kindleDialog.need': 'DR ≥ {need}',
  'screen.kindleDialog.needDrm': 'DR ≥ {need} ({drms})',
  'screen.kindleDialog.molHint':
    'A MOL Check first; on a pass +2 to this Kindling DR, on a failure the attempt goes on with no DRM; no risk of breaking (ASLRB A22.613)',
  'screen.kindleDialog.withMol': 'with a MOL',
  'screen.kindleDialog.title': 'Kindle {hex}',
  'screen.kindleDialog.titleLevel': 'Kindle {hex} level {level}',
  /** `title` is the bold title, `n` the Kindle number. */
  'screen.kindleDialog.terrain': '{title}: {terrain}, Kindle # {n}.',
  'screen.kindleDialog.director': '{leader} directs (NTC first; his modifier is reversed).',
  'screen.kindleDialog.prepFire':
    'Every unit ticked is marked Prep Fire whatever the outcome; all attempts here are predesignated now (ASLRB B25.11).',

  /** An Entrenching Attempt (ASLRB B27.11); `title` is the bold title, `name` the entrenchment already here. */
  'screen.entrenchDialog.title': 'Entrench {hex}',
  'screen.entrenchDialog.terrain': '{title}: {terrain}.',
  'screen.entrenchDialog.terrainEnt': '{title}: {terrain}, {name} here.',
  'screen.entrenchDialog.terrainRoom': {
    one: '{title}: {terrain}, {name} here (room for {count} squad more).',
    other: '{title}: {terrain}, {name} here (room for {count} squads more).',
  },
  'screen.entrenchDialog.dig': 'A Final DR ≤ 5 digs a foxhole 1S and puts the digger beneath it.',
  'screen.entrenchDialog.digGrow':
    'A Final DR ≤ 5 digs a foxhole 1S (growing this one by a size) and puts the digger beneath it.',
  'screen.entrenchDialog.director':
    '{leader} directs every DR here, is TI and goes beneath with them.',
  'screen.entrenchDialog.ti':
    'Every unit ticked is TI for the Player Turn whatever the outcome (ASLRB B27.11, A4.8).',
  'screen.entrenchDialog.need': 'DR ≤ {need}',
  'screen.entrenchDialog.needDrm': 'DR ≤ {need} ({drms})',
  /** `drm` is the leader's leadership DRM. */
  'screen.entrenchDialog.directs':
    'directs: {drm} to every DR here; TI, beneath the foxhole with them (ASLRB B27.11)',

  /** Fighting a Flame (ASLRB B24.72): `title` is the bold title, `drm` the signed DRM, `drms` lists them. */
  'screen.douse.noFlame': 'No Flame here any more',
  'screen.douse.title': 'Fight the fire in {hex}',
  'screen.douse.titleLevel': 'Fight the fire in {hex} level {level}',
  'screen.douse.hint':
    '{title}: Clearance DR {drm} · ≤ 2 extinguishes · 3–6 Hampers this Player Turn. The units are TI for the Player Turn; the DR is made at once, spending no MF, so no fire meets it; a failure earns a Labor counter (ASLRB B24.72, B24.8).',
  'screen.douse.hintDrms':
    '{title}: Clearance DR {drm} ({drms}) · ≤ 2 extinguishes · 3–6 Hampers this Player Turn. The units are TI for the Player Turn; the DR is made at once, spending no MF, so no fire meets it; a failure earns a Labor counter (ASLRB B24.72, B24.8).',
  'screen.douse.foughtHint':
    'Every unit here has fought this Flame already, or none may fight it (ASLRB B24.72)',
  'screen.douse.flame': 'Flame {n}',
  'screen.douse.hampered': '(Hampered)',
  'screen.douse.fought': '— already fought by these units',

  /** A Clearance Task (ASLRB B24.7, B24.73, B24.76): `rule` is the task's own rule. */
  'screen.clearance.toward': 'toward {hex}',
  'screen.clearance.hexside': 'hexside {k}',
  'screen.clearance.wire': 'Clear the Wire in {hex}',
  'screen.clearance.rubble': 'Clear the rubble in {hex}',
  'screen.clearance.mines': 'Clear the minefield in {hex}',
  'screen.clearance.setDc': 'Set DC Clearance in {loc}',
  'screen.clearance.drift': 'Clear the Drift from {hex}',
  'screen.clearance.roadblock': 'Remove the roadblock from {hex}',
  /** `title` is the bold title, `drm` the signed DRM, `max` the highest DR that succeeds. */
  'screen.clearance.die':
    '{title}: Final DR ≤ 2 at the end of the CCPh · DRM {drm}, so a DR of {max} or less.',
  'screen.clearance.dieDrms':
    '{title}: Final DR ≤ 2 at the end of the CCPh · DRM {drm} ({drms}), so a DR of {max} or less.',
  'screen.clearance.ti':
    'Every unit ticked is TI for the Player Turn (ASLRB A4.8); a failure earns a Labor counter (ASLRB {rule}, B24.8).',
  'screen.clearance.tiMines':
    'Every unit ticked is TI for the Player Turn (ASLRB A4.8); an Original 12 (11 or 12 if Inexperienced) Casualty Reduces every clearer; success places a Trail Break: entry across its hexsides at twice the MF free of attack, and once every hexside is crossed the mines are gone; a failure earns a Labor counter (ASLRB {rule}, B24.8).',
  'screen.clearance.tiHazardous':
    'Every unit ticked is TI for the Player Turn (ASLRB A4.8); it is Hazardous Movement until the DR: -2 to attacks on them, no FFMO/FFNAM (ASLRB A4.62); a failure earns a Labor counter (ASLRB {rule}, B24.8).',
  'screen.clearance.tiRubble':
    'Every unit ticked is TI for the Player Turn (ASLRB A4.8); it is Hazardous Movement until the DR: -2 to attacks on them, no FFMO/FFNAM (ASLRB A4.62); they spend all their MF in the hex, and success places a Trail Break: entry across its two hexsides at the pre-rubble cost; a failure earns a Labor counter (ASLRB {rule}, B24.8).',
  'screen.clearance.trailAcross': 'Trail Break across',
  'screen.clearance.hero': 'takes part: -1 hero (ASLRB A15.24)',

  /** Full ASL Underbelly Hits: `vertex` the three hexes meeting there ("K4-K5-L4"), `rule` its citation. */
  'screen.climb.upAt': 'Climb up at the {vertex} vertex',
  'screen.climb.downAt': 'Climb down at the {vertex} vertex',
  'screen.climb.hint': 'All of the stack\'s MF: the DEFENDER may First Fire at it (Hazardous Movement), then each unit\'s Falling DR moves it a level (≤ 9), leaves it (10–11) or kills it (≥ 12) (ASLRB B11.41)',
  'screen.underbelly.vertex': 'Trace the Underbelly shot to the {vertex} vertex ({rule})',
  'screen.underbelly.hint':
    '{firer} attempts an Underbelly Hit at {vehicle} as it crosses the wall. Pick the vertex of the hexside the shot is traced to, on the map: with no LOS to it the shot misses, and it holds for every later shot at this crossing ({rule})',
  /** Full ASL: a shot at a vehicle Hull Down to the firer in a hex with TEM (ASLRB B9.36, D4.2). */
  'screen.hdChoice.hint':
    '{firer} fires at {vehicle}. {label}. Take Hull Down, or the {terrain} TEM (+{tem} To Hit, every hit counts) instead? (ASLRB B9.36, D4.2)',
  'screen.hdChoice.hullDown': 'Hull Down',
  'screen.hdChoice.inHex': 'in-hex',
  'screen.hdChoice.inHexCap': 'In-hex',
  'screen.hdChoice.hdHint':
    'Only a turret hit counts; no Case Q TEM, no Height Advantage (ASLRB D4.2, D4.22)',
  /** `need` is the To Hit number. */
  'screen.hdChoice.hdNeed': 'Hull Down (hit on {need} or less)',
  'screen.hdChoice.temHint':
    'The in-hex TEM as a To Hit DRM (Case Q); a hull hit counts too (ASLRB B9.36, D4.2)',
  'screen.hdChoice.tem': '{terrain} TEM +{tem}',
  'screen.hdChoice.temNeed': '{terrain} TEM +{tem} (hit on {need} or less)',

  /**
   * Full ASL Gun Duels (ASLRB C2.2401): `firer` declared Defensive First Fire at the moving `vehicle`; `drm` is its total
   * Gun Duel DRM (Firer-Based and Acquisition To Hit DRM). A button is one Bounding First Fire answer: `ammo` and the
   * vehicle's own Gun Duel `drm`.
   */
  'screen.gunDuel.hint':
    '{firer} declares a shot at {vehicle} (Gun Duel DRM {drm}). Answer with a Gun Duel at the firer? The lower Gun Duel DRM fires first; equal ones roll off, both To Hit DR made first (ASLRB C2.2401).',
  'screen.gunDuel.hintAgain':
    '{firer} declares another shot at {vehicle} (Gun Duel DRM {drm}, its ROF counted). Answer with another Gun Duel? Each side\'s printed ROF counts as a negative DRM (ASLRB C2.2401).',
  'screen.gunDuel.declareFirst': 'Gun Duel, {ammo} ({drm}): fire first',
  'screen.gunDuel.declareSecond': 'Gun Duel, {ammo} ({drm}): fire after it',
  'screen.gunDuel.declareDrOff': 'Gun Duel, {ammo} ({drm}): roll off',
  'screen.gunDuel.declareHint': 'Bounding First Fire at the firer with no CA change; the shot that fires second is void if its firer is eliminated, broken, stunned or shocked first (ASLRB C2.2401)',
  /** `mgs`: the vehicle's MGs answering together (C2.2401 "/other-FP"). */
  'screen.gunDuel.declareMgFirst': 'Gun Duel, {mgs} ({drm}): fire first',
  'screen.gunDuel.declareMgSecond': 'Gun Duel, {mgs} ({drm}): fire after it',
  'screen.gunDuel.declareMgDrOff': 'Gun Duel, {mgs} ({drm}): roll off',
  /**
   * Full ASL C5.33: the vehicle (`vehicle`, its Gun Duel DRM `drm`) declared Bounding First Fire before spending any MP; the
   * DEFENDER may answer with an attack of a unit in the Location it fires at. `attack` names that attack.
   */
  'screen.gunDuel.hintBffAt':
    '{vehicle} declares Bounding First Fire at {target} before spending any MP (Gun Duel DRM {drm}). Declare a Gun Duel with the units it fires at? A lower Gun Duel DRM fires first; an equal one rolls off (ASLRB C5.33).',
  /** C5.33 against the Bounding First Fire of a vehicle's Passengers/Riders: `firers` the units (and SW) that fire. */
  'screen.gunDuel.hintBffPrc':
    '{firers} aboard {vehicle} declare Bounding First Fire at {target} before it spends any MP (Gun Duel DRM {drm}). Declare a Gun Duel with the units they fire at? A lower Gun Duel DRM fires first; an equal one rolls off (ASLRB C5.33).',
  /** An attack led by a leader: `leader` his name. */
  'screen.gunDuel.ledBy': '{attack} · led by {leader}',
  'screen.gunDuel.attackShot': '{weapon} {ammo}',
  'screen.gunDuel.attackPf': 'PF ({unit})',
  'screen.gunDuel.bffFirst': 'Gun Duel, {attack} ({drm}): fire first',
  'screen.gunDuel.bffDrOff': 'Gun Duel, {attack} ({drm}): roll off',
  'screen.gunDuel.declareBffHint': 'Defensive First Fire at the vehicle before it spends any MP; the shot that fires second is void if its firer is eliminated, broken, stunned or shocked first (ASLRB C5.33, C2.2401)',
  'screen.gunDuel.declineBffHint': "The vehicle's Bounding First Fire is resolved now",
  /**
   * Full ASL C5.33 with D7.21: the DEFENDER's Gun Duel attack is CC Reaction Fire at the vehicle by `units` in its Location
   * (Q&A to C2.2401, C5.33 & D7.21); `drm` is its Gun Duel DRM.
   */
  'screen.gunDuel.ccRfFirst': 'Gun Duel, CC Reaction Fire by {units} ({drm}): attack first',
  'screen.gunDuel.ccRfDrOff': 'Gun Duel, CC Reaction Fire by {units} ({drm}): roll off',
  'screen.gunDuel.ccRfHint':
    'CC Reaction Fire at the vehicle instead of its shot: the unit first takes its PAATC (failed: pinned, no Gun Duel, and the vehicle fires); CCV -1 if already marked with a First or Final Fire counter; a win voids the vehicle\'s shot only if it is eliminated, broken, stunned or shocked (ASLRB C5.33, D7.21, C2.2401)',
  'screen.gunDuel.decline': 'No Gun Duel',
  'screen.gunDuel.declineHint': 'The Defensive First Fire shot is resolved now; the vehicle may still fire later in its move',

  /**
   * Full ASL Multiple Hits (ASLRB C3.8): `weapon` scored two hits at `target`. An option is one Effects DR: `dr` the dice
   * ("3+3=6"); on a vehicle `location` (hull/turret), `facing`, `tk` the Final TK# and `result` what the DR does; on the
   * Infantry Target Type `result` the IFT results per Location.
   */
  'screen.multipleHit.hintRoll':
    '{weapon} hit {target} on Original Doubles: two hits (ASLRB C3.8). Roll the second IFT DR and use either, or keep the first? A rolled DR equal to the enemy SAN activates his Sniper even if not used (A14.1).',
  'screen.multipleHit.hintPick': '{weapon} hit {target} on Original Doubles: two hits (ASLRB C3.8). Which Effects DR does the shot use?',
  'screen.multipleHit.roll': 'Roll the second DR',
  'screen.multipleHit.rollHint': 'Roll a second IFT DR, then use either one (ASLRB C3.8)',
  'screen.multipleHit.keep': 'Keep the first: {option}',
  'screen.multipleHit.keepHint': 'Use the first IFT DR and make no second (Q&A to ASLRB A14.1 & C3.8)',
  'screen.multipleHit.useFirst': 'First hit: {option}',
  'screen.multipleHit.useSecond': 'Second hit: {option}',
  'screen.multipleHit.optionVtt': 'DR {dr}, {location} {facing}, TK {tk}: {result}',
  'screen.multipleHit.optionItt': 'DR {dr}: {result}',
  'screen.multipleHit.hull': 'hull',
  'screen.multipleHit.turret': 'turret',
  'screen.multipleHit.tk.kill': 'kill',
  'screen.multipleHit.tk.shock': 'Shock',
  'screen.multipleHit.tk.immobilized': 'Immobilized',
  'screen.multipleHit.tk.possibleShock': 'possible Shock',
  'screen.multipleHit.tk.stun': 'Stun',
  'screen.multipleHit.tk.none': 'no effect',
  'screen.multipleHit.tk.dud': 'dud',

  /** Wall Advantage at the end of the RPh (ASLRB B9.322). */
  'screen.waRph.hintAttacker':
    'End of the Rally Phase: claim or forfeit Wall Advantage from the hex menus of your units beside a wall, hedge, roadblock or Drift hexside, then go on (the ATTACKER first, then the DEFENDER; ASLRB B9.322).',
  'screen.waRph.hintDefender':
    'End of the Rally Phase: claim or forfeit Wall Advantage from the hex menus of your units beside a wall, hedge, roadblock or Drift hexside, then go on (the DEFENDER, after the ATTACKER; ASLRB B9.322).',
  'screen.waRph.done': 'Done with Wall Advantage',

  /** Full ASL Infantry OVR (ASLRB A4.151): `units` lists the overrunning units. */
  'screen.ovrEvade.hint':
    'The {smc} in {hex} is being overrun by {units}: stay and fight (CC at once after the First Fire), or slip away, free of fire, to a hex the ATTACKER picks (ASLRB A4.151).',

  'screen.czOvr.hint':
    'Detection revealed only a {who} in {hex}: open its hex menu to overrun it or go back (ASLRB A12.15).',

  'screen.ovrPlace.hint': 'Put the {smc} in one of the amber hexes (ASLRB A4.151).',

  /** Full ASL Sewer Movement by SSR (ASLRB B8.4, B8.41). */
  'screen.sewer.enter': {
    one: 'Into the sewer',
    other: 'Into the sewer ({count} units)',
  },
  'screen.sewer.enterHint': 'Sewer Movement: all MF; the stack goes beneath a "?" to a Sewer Location within three hexes. A dr of 6–7 loses it, and your opponent picks where it goes (ASLRB B8.41)',
  'screen.sewer.enterTcHint': 'Sewer Movement without the SSR\'s capability: a leader in the stack takes a 4TC first; on a failure he may do nothing else this phase (ASLRB B8.4)',
  'screen.sewer.moveOn': 'Move on through the sewer',
  'screen.sewer.moveOnHint': 'Units in a sewer must move each MPh, to a Sewer Location within three hexes; a lost stack is moved by your opponent (ASLRB B8.41)',
  /** B8.42: `final` is the Sewer Emergence Final dr so far, `result` what it gives. */
  'screen.sewerReveal.hint': 'Sewer Emergence beneath {hex}: dr {dr}, Final dr {final} ({result}). You may reveal concealed or hidden units for the asterisked drm (ASLRB B8.42).',
  /** `units` lists the units revealed; hidden ones are placed on board beneath a "?". */
  'screen.sewerReveal.reveal': 'Reveal {units}: Final dr {final} ({result})',
  'screen.sewerReveal.none': 'Reveal nothing',
  'screen.sewerReveal.emerge': 'may emerge',
  'screen.sewerReveal.wait': 'cannot emerge this turn',
  'screen.sewerReveal.discovered': 'discovered',
  'screen.sewer.destHint': 'Choose the amber hex whose Sewer Location the stack moves to (ASLRB B8.41).',
  'screen.sewer.lostHint': 'The enemy stack in the sewer at {hex} is lost: choose the amber hex whose Sewer Location it goes to (ASLRB B8.41).',
  'screen.sewer.chooseAmber': 'Choose one of the amber hexes: a Sewer Location within three hexes (ASLRB B8.41)',

  /** Mandatory TPBF (ASLRB A8.312). */
  'screen.tpbf.fallback': 'Mandatory TPBF (A8.312)',
  'screen.tpbf.fire': 'Fire (required, A8.312)',
  'screen.tpbf.fireSw': 'Fire with every SW ({sw})',
  'screen.tpbf.rule':
    'The units in the entered Location must fire first (ASLRB A8.312): no other First Fire, and no Pass, until they have.',

  /** A unit hung up on the Wire (ASLRB B26.4). */
  'screen.wireDrop.hint':
    '{unit} rolled {dr} on its Wire Exit dr with {mf} MF left. Leave SW on top of the Wire to free MF, or keep them and stay hung up on top for this MPh (ASLRB B26.4).',
  'screen.wireDrop.leave': 'Leave {sw} on the Wire',
  'screen.wireDrop.keep': 'Keep them (hung up)',

  /** A HE KIA along a hexspine Breaches a Fortified Building Location (ASLRB B23.9221). */
  'screen.breach.hintUnknown':
    'If {hex} is a Fortified Building Location, the KIA Breaches it: the line of fire ran along a hexspine, so choose which of its two hexsides would be Breached (ASLRB B23.9221). Whether it is stays secret until it is revealed (ASLRB B23.911).',
  'screen.breach.hint':
    'The KIA in {hex} Breaches the Fortified Building Location: the line of fire ran along a hexspine, so choose which of its two hexsides is Breached (ASLRB B23.9221).',
  'screen.breach.side': 'The {hex} side',

  /** The setup tray. */
  'screen.setupTray.title': 'Units to place',
  'screen.setupTray.setupHint':
    'Select counters in the tray or stack card, then click a green hex, or drag them there. Picking a unit includes its weapons. Untick the unit to move just its weapons. Click a stack repeatedly to cycle counters. Drag a placed counter back here to return it. Esc clears the selection.',
  'screen.setupTray.setupGunHint':
    'Select counters in the tray or stack card, then click a green hex, or drag them there. Picking a unit includes its weapons. Untick the unit to move just its weapons. Click a stack repeatedly to cycle counters. Drag a placed counter back here to return it. Esc clears the selection. Picking a Gun also selects its crew. Untick either to separate them. Click the ring around a placed Gun to set its Covered Arc.',
  'screen.setupTray.appearHint':
    'Set up each unit that appears this turn in a green hex: the map hexes its card names (it appears there, with no edge to enter by). A weapon goes in a hex with a unit of its group, which then carries it.',
  'screen.setupTray.appearSome':
    'Units that appear on the map go in the green map hexes their card names.',
  'screen.setupTray.enterHint':
    'Set up everything entering this turn in the offboard hexes along its entry edge (green). They enter from there in the Movement Phase, into the map hexes the card allows (blue where it names them). A weapon goes in a hex with a unit of its group, which then carries it.',
  /** Units that may be held back as a reserve; `edges` lists the edges joined by screen.dcHover.or. */
  'screen.setupTray.reserve':
    'up to {mmc} MMC, {smc} SMC and {sw} SW may be left here unplaced; they enter on Turn {turn} along the {edges} edge.',
  'screen.setupTray.reserveLabel':
    '{label}: up to {mmc} MMC, {smc} SMC and {sw} SW may be left here unplaced; they enter on Turn {turn} along the {edges} edge.',
  /** A weapon's note in the tray: the unit it is assigned to. */
  'screen.setupTray.with': 'with {unit}',

  /** Full ASL Set DC by special rule (ASLRB A23.7, A23.72); `title` is the bold "Set DC". */
  'screen.setDcSetup.chooseDetonator':
    'Choose each Set DC\'s detonator: "Detonator…", then a handle on the map',
  'screen.setDcSetup.chooseDetonatorPlace':
    'Choose each Set DC\'s detonator: "Detonator…", then a handle on the map (place the unit first: the handles are on your placed Infantry)',
  'screen.setDcSetup.title': 'Set DC',
  'screen.setDcSetup.specialRule': 'special rule',
  'screen.setDcSetup.hint':
    '{title} ({rule}: up to {count}): a DC Set before play in a Location of your setup area, detonated from Turn 1 by the unit you record, 2–6 hexes away in LOS, on a NTC: 36 FP at -3, no TEM (ASLRB A23.7, A23.71).',
  'screen.setDcSetup.hintHidden':
    '{title} ({rule}: up to {count}, each hidden if you wish): a DC Set before play in a Location of your setup area, detonated from Turn 1 by the unit you record, 2–6 hexes away in LOS, on a NTC: 36 FP at -3, no TEM (ASLRB A23.7, A23.71). A hidden one is seen by no one else until Searched or detonated (A23.72).',
  'screen.setDcSetup.placed': 'Set in {loc}, detonator {detonator}',
  'screen.setDcSetup.placedHidden': 'Set in {loc} (hidden), detonator {detonator}',
  /** A DC in the list, followed by screen.setDcSetup.inLoc or its "Set this DC" button. */
  'screen.setDcSetup.unitDc': "{unit}'s DC",
  'screen.setDcSetup.dc': 'DC',
  'screen.setDcSetup.inLoc': 'in {loc} · ▸ {detonator}',
  'screen.setDcSetup.detonatorHint':
    'Then click the handle on the unit that detonates it (Esc or a click elsewhere closes them)',
  'screen.setDcSetup.detonator': 'Detonator…',
  'screen.setDcSetup.hidden': 'hidden',
  'screen.setDcSetup.takeBack': 'Take back',
  'screen.setDcSetup.setHint':
    'Then click a green hex: the DC goes to its ground Location (its wheel moves it to another Location of the hex)',
  'screen.setDcSetup.clickHex': 'Click a green hex…',
  'screen.setDcSetup.set': 'Set this DC',
  'screen.setDcSetup.sendHint':
    'Send the Set DC and their detonators now; the units follow with Confirm setup',
  'screen.setDcSetup.send': 'Set the DC',

  /** Squads deployed while setting up (ASLRB A2.9; SK4 8.4; SSR); `max` is in bold. */
  'screen.setupDeploy.refused': 'Deploy squads: {why}',
  'screen.setupDeploy.quota':
    "Deploy squads ({rule}: up to {max} of {total}, free, without leader or Task Check; {used} split). A squad keeps its hex and weapons in its first half; the second joins the tray; either may then be given the other's weapons. Undo takes a split back.",
  'screen.setupDeploy.unitIn': '{unit} in {hex}',
  'screen.setupDeploy.aslHint': 'Replace this squad with two half-squads (ASLRB A2.9)',
  'screen.setupDeploy.asl': 'Deploy into 2 HS',
  'screen.setupDeploy.rule':
    '{rule}: you may split up to {max} squads into two half-squads each while setting up ({used} of {total} split). A squad keeps its hex and weapons in its first half; the second joins the tray. Undo takes a split back.',
  'screen.setupDeploy.usmc':
    'SK4 8.4: a Good Order U.S. Marine Corps 7-6-8 may deploy into two 3-4-8 half-squads as it sets up. The squad keeps its hex and weapons in its first half; the second joins the tray. Undo takes a split back.',
  'screen.setupDeploy.skHint': 'Replace this squad with two half-squads',
  'screen.setupDeploy.sk': 'split into 2 HS',

  /** Setting a unit's Covered Arc on the map; `unit` is the bold unit name. */
  'screen.caFacing.hint':
    'Facing {unit} in {hex}: click a segment of the ring around its hex to point its Covered Arc along that hexspine (point at one to preview the arc).',
  'screen.caFacing.turret':
    "Facing {unit}'s turret in {hex}: click a segment of the ring around its hex to point its Turret Covered Arc along that hexspine (point at one to preview the arc).",
  'screen.caFacing.later': 'Later',


  /** The Guns placed during setup: `arc` is screen.setupGuns.ca or the highlighted screen.setupGuns.needsCa. */
  'screen.setupGuns.entry': '{gun} in {hex}: {arc}',
  'screen.setupGuns.needsCa': 'needs a Covered Arc',

  /** Units set up hidden by special rule; `groups` lists the OB groups, joined by ", ". */
  'screen.hiddenSetup.forces':
    '{rule}: {groups} set up hidden: the engine keeps them and their weapons off the enemy’s map until they fire or move, or an enemy unit enters or tries to enter their hex (or sees them in Open Ground).',
  'screen.hiddenSetup.forcesTerrain':
    '{rule}: {groups} set up hidden wherever they are placed in Concealment Terrain (jungle, bamboo, kunai, palm trees, huts), openly elsewhere: the engine keeps them and their weapons off the enemy’s map until they fire or move, or an enemy unit enters or tries to enter their hex (or sees them in Open Ground).',
  /** `units` is the bold list of hidden units, each "name (hex)". */
  'screen.hiddenSetup.list': 'Hidden: {units}.',
  /** A quota of units that may set up hidden: `how` is one of the four sentences below, `quota` screen.hiddenSetup.quota. */
  'screen.hiddenSetup.lead': '{rule}: {how}',
  'screen.hiddenSetup.leadQuota': '{rule}: {quota} {how}',
  /** `se` is the bold screen.hiddenSetup.se. */
  'screen.hiddenSetup.quota':
    'up to {se} of MMC ({used} used; leaders with them, Guns by HIP free) may set up hidden:',
  'screen.hiddenSetup.se': { one: '{count} squad equivalent', other: '{count} squad equivalents' },
  /** `label` is the bold name of the hex-menu order. */
  'screen.hiddenSetup.byDefault':
    'units placed set up hidden with their weapons, off the enemy’s map until they fire or move or an enemy unit finds them. Right-click a stack and choose {label} to show it.',
  'screen.hiddenSetup.byDefaultOutside':
    'units placed outside Open Ground set up hidden with their weapons, off the enemy’s map until they fire or move or an enemy unit finds them. Right-click a stack and choose {label} to show it.',
  'screen.hiddenSetup.onRequest':
    'right-click a stack and choose {label} to keep it and its weapons off the map until it fires or moves or an enemy unit finds it.',
  'screen.hiddenSetup.onRequestOutside':
    'right-click a stack outside Open Ground and choose {label} to keep it and its weapons off the map until it fires or moves or an enemy unit finds it.',

  /** "?" counters in the OB (ASLRB A12.12; SK4 8.3): `counters` is the bold count, `label` the bold hex-menu order. */
  'screen.concealSetup.asl':
    'Concealment (ASLRB A12.12): your OB has {counters} ({used} used), placed in terrain listed in red on the Terrain Chart (a woods-road or orchard-road hex for a vehicle, A12.2): right-click a stack there and choose {label}, or add Dummy stacks (A12.11).',
  'screen.concealSetup.sk':
    'Concealment (SK4 8.3): your OB has {counters} ({used} used), one per stack set up in Concealment Terrain (jungle, palm trees, kunai, bamboo, huts, buildings): right-click a stack there and choose {label}.',
  'screen.concealSetup.counters': { one: '{count} “?” counter', other: '{count} “?” counters' },
  'screen.concealSetup.conceal': 'Conceal',

  /** `placed` is the bold "placed/total" count, `confirm` the bold Confirm setup label. */
  'screen.setupProgress.hint':
    '{placed} placed · {confirm} in the top bar once all are down, or right-click the map to confirm or auto-place the rest.',
  'screen.setupProgress.hintReserve':
    '{placed} placed · {confirm} in the top bar once all are down (or the rest are kept in reserve), or right-click the map to confirm or auto-place the rest.',

  /** A DC placement waiting for Defensive First Fire (SK4 4.3). */
  'screen.dcPending.title': 'DC placement:',
  'screen.dcPending.into': '{placer} is placing a DC into {loc}.',
  'screen.dcPending.intoVehicle': '{placer} is placing a DC into {loc} against {vehicle}.',
  'screen.dcPending.breach': '{placer} is placing a DC to Breach {hex} from {loc}.',
  'screen.dcPending.breachVehicle':
    '{placer} is placing a DC to Breach {hex} from {loc} against {vehicle}.',
  'screen.dcPending.rule':
    'It is placed only if the placer is still unbroken and unpinned once your Defensive First Fire is done ({rule}): fire at it now to stop it.',

  /** Placing a Fire Lane (ASLRB A9.22, A9.221). */
  'screen.fireLane.hint':
    "Place the {mg}'s Fire Lane: point at a ringed hex on a lit grain to see its FP, click to choose it (L/R picks an Alternate Hex Grain's side), then ✓ Place on the map. Right-click or Esc lets go (ASLRB A9.22, A9.221).",

  /** A weapon kept ROF with nothing more to fire at (SK1 3.3.1); `weapons` lists them, joined by ", ". */
  'screen.rofResidual.hint':
    "{weapons} kept its Rate of Fire and there is nothing more to fire at in {hex}. Keep the ROF (the weapon stays unmarked and may fire again this phase), or give it up to leave the attack's Residual FP there for the next unit that enters ({rule}).",
  'screen.rofResidual.hintYours':
    "Your weapon kept its Rate of Fire and there is nothing more to fire at in {hex}. Keep the ROF (the weapon stays unmarked and may fire again this phase), or give it up to leave the attack's Residual FP there for the next unit that enters ({rule}).",

  /** The Panzerfaust composer (SK3; SK4 4.4.2, 4.4.3). */
  'screen.pfPanel.title': 'Panzerfaust',
  'screen.pfPanel.aimingAt': 'Aiming at',
  'screen.pfPanel.aimVehicle': 'a vehicle (HEAT To Kill 31)',
  'screen.pfPanel.aimInfantry': 'Infantry in a building or a Gun (16 FP on one unit)',
  'screen.pfPanel.fromBuilding': 'From the building',
  'screen.pfPanel.backblast': 'Backblast on the hex (1 FP, colored dr)',
  'screen.pfPanel.noBackblast': '+2 To Hit, no Backblast',
  'screen.pfPanel.check': 'PF check',
  /** `need` is the check's need, from the rules package. */
  'screen.pfPanel.needs': 'needs {need}',
  'screen.pfPanel.toHit': 'To Hit',
  'screen.pfPanel.shotsLeft': 'Shots left',
  'screen.pfPanel.shotsOf': '{left} of {cap}',
  /** `label` is the bold hex-menu order. */
  'screen.pfPanel.hintMoving':
    'Right-click the moving stack and choose {label}. The check comes first: ≥ 4 finds no PF (the unit has not fired and no shot is used), an original 6 pins it.',
  'screen.pfPanel.hintTarget':
    'Right-click the target hex and choose {label}. The check comes first: ≥ 4 finds no PF (the unit has not fired and no shot is used), an original 6 pins it.',

  /** The fire composer's rows. */
  'screen.composer.target': 'Target',
  'screen.composer.firing': 'Firing',
  'screen.composer.directedBy': 'Directed by',
  'screen.composer.noLeader': 'no leader',
  'screen.composer.spray': '{hex} and {other} (Spraying Fire, A9.5)',
  'screen.composer.readyMoving':
    'Marked and ready: click the moving stack to shoot. Right-click another of your stacks to add it to the fire group (naming its leader if the fire is directed), or the firing stack to cancel.',
  'screen.composer.readyEnemy':
    'Marked and ready: click the enemy hex to shoot. Right-click another of your stacks to add it to the fire group (naming its leader if the fire is directed), or the firing stack to cancel.',
  /** `fire` and `gun` are the bold hex-menu orders. */
  'screen.composer.howToFire':
    'Right-click your stack (or press and hold on it) and choose {fire} (directed by a leader if you like), or {gun} for a Gun. Untick units in the stack card first to fire with only some of them.',
  'screen.composer.fireGun': 'Fire gun…',
  'screen.composer.orPass': 'Or Pass (top bar or P).',

  /** The movement composer. */
  'screen.moveComposer.start':
    'Right-click a stack and choose {move}, or {moveAs} Double Time (CX) or Assault Movement. Tick units in the stack card to move only some of them. Then click the green hexes.',
  'screen.moveComposer.exitHint':
    'Units leave the map from the violet hexes: move a stack onto one, then click the green hex beyond the map edge to exit the whole stack.',
  'screen.moveComposer.moving': 'Moving',
  'screen.moveComposer.mpLeft': 'MP left',
  'screen.moveComposer.leftOf': '{left} of {allowance}',
  'screen.moveComposer.leftOfSpent': '{left} of {allowance} · {spent} spent',
  'screen.moveComposer.status': 'Status',
  'screen.moveComposer.stopped': 'stopped',
  'screen.moveComposer.started': 'moving',
  'screen.moveComposer.notStarted': 'not started',
  /** `name` is the vehicle a Dummy stack moves as (ASLRB A12.12). */
  'screen.moveComposer.dummyAs': 'a ⅝" Dummy stack moving as a {name}',
  'screen.moveComposer.vca': 'VCA {spine}',
  'screen.moveComposer.turret': 'turret {spine}',
  'screen.moveComposer.delay': 'Delay',
  'screen.moveComposer.delayHint':
    'Spend MP standing still: one Defensive First Fire chance for the whole Delay; the MP count toward the Bounding First Fire DRM',
  'screen.moveComposer.delayAllHint': 'Delay the rest of the MP here',
  'screen.moveComposer.delayAll': 'all {left}',
  /** The Delay field's placeholder. */
  'screen.moveComposer.mp': 'MP',
  'screen.moveComposer.go': 'Go',
  'screen.moveComposer.bffMg': 'Bounding First Fire with the MGs: click the target hex.',
  /** A stopped vehicle (ASLRB D2.12): `title` and `start` are bold. */
  'screen.moveComposer.stoppedHint':
    '{title} right-click the vehicle and {start} before turning the hull or driving on (ASLRB D2.12: a vehicle not in Motion pays a start MP to enter a hex or change its VCA).',
  'screen.moveComposer.stoppedTitle': 'Stopped:',
  'screen.moveComposer.drive':
    'Click a green hex ahead to drive on (within the Vehicle Covered Arc).',
  'screen.moveComposer.driveReverse':
    'Click a green hex behind to back into (the rear Target Facing; each entry costs a multiple of its MP, ASLRB D2.21-D2.22).',
  'screen.moveComposer.inReverse': 'in Reverse',
  'screen.moveComposer.enterHex':
    'When available, use {enterHex} above to choose a destination and spend more than the minimum on entry ({rule}).',
  /** `q`, `e`, `a` and `d` are the bold keyboard keys. */
  'screen.moveComposer.turn':
    'The {hull} handles beside the vehicle turn the hull (1 MP per hexspine) and the {turret} ones the turret (free); or click a neighbouring hex outside the arc to turn the hull that way, or press {q}/{e} and {a}/{d}.',
  /** The same for a horse-drawn wagon or sledge, which has no turret and expends MF (ASLRB D12.1). */
  'screen.moveComposer.turnMf':
    'The {hull} handles beside the wagon turn it (1 MF per hexspine); or click a neighbouring hex outside the arc to turn it that way, or press {q}/{e}.',
  /** The handle labels drawn on the map. */
  'screen.moveComposer.hullHandles': 'HULL',
  'screen.moveComposer.turretHandles': 'TURRET',
  'screen.moveComposer.vehicleMenu':
    'Right-click the vehicle to {stop}, go {ceBu}, fire {bff} or {end}.',
  'screen.moveComposer.stop': 'stop',
  'screen.moveComposer.ceBu': 'CE/BU',
  'screen.moveComposer.bff': 'Bounding First Fire',
  'screen.moveComposer.endTheMove': 'end the move',
  /** `s` is the bold keyboard key. */
  'screen.moveComposer.delayHow':
    'Stopped, it may {delay} any number of MP in one go ({s} for 1 MP, or the Delay row above); a vehicle that never stops ends in Motion ({rule}).',
  'screen.moveComposer.mode': 'Mode',
  'screen.moveComposer.assaultHint':
    "{rule}: one hex at most, and the move may not take all of a unit's MF; no FFNAM against it",
  'screen.moveComposer.doubleTimeHint':
    '{rule}: +2 MF; the units are CX from the start of the move',
  'screen.moveComposer.assault': 'Assault Movement (1 hex, 1 MF kept)',
  'screen.moveComposer.doubleTime': 'Double Time (+2 MF, CX)',
  'screen.moveComposer.mfLeft': 'MF left',
  /** A moving motorcycle's Riders' basic MF (ASLRB D15.41). */
  'screen.cycles.basicMfRow': 'Riders\' basic MF',
  'screen.moveComposer.roadBonus':
    '(+1 for a road step: every hexside so far is a road, {rule})',
  'screen.moveComposer.smoke': 'Smoke',
  'screen.moveComposer.smokeNotTried': 'not tried yet',
  'screen.moveComposer.smokeTried': 'tried (once per unit per MPh)',
  /** `tried` and `rest` list units, joined by ", ". */
  'screen.moveComposer.smokeTriedBy': 'tried by {tried}; {rest} may still try',
  'screen.moveComposer.woodsRoad': 'Woods-Road',
  'screen.moveComposer.woodsRoadRoad':
    'On the road: no Woods TEM and -1 FFMO vs a firer not seeing it through the trees',
  'screen.moveComposer.woodsRoadWoods': 'In the woods: +1 Woods TEM',
  'screen.moveComposer.orchardRoad': 'Orchard-Road',
  'screen.moveComposer.orchardRoadRoad':
    'On the road: -1 FFMO vs a firer whose LOS stays on the road',
  'screen.moveComposer.orchardRoadOrchard': 'In the orchard: no FFMO, no road bonus',
  /** Bypass (ASLRB A4.3): `sides` lists the hexsides ("A1-A2"), joined by ", "; `count` counts them. */
  'screen.moveComposer.bypass': {
    one: '{hex} · {sides} ({count} hexside) · {cost} MF',
    other: '{hex} · {sides} ({count} hexsides) · {cost} MF',
  },
  'screen.moveComposer.nextIn': 'Next in {hex}',
  'screen.moveComposer.bypass2nd': 'a 2nd hexside costs nothing more',
  'screen.moveComposer.bypass3rd':
    "a 3rd hexside doubles {hex}'s Bypass to {mf} MF: +{base} MF (ASLRB A4.31)",
  'screen.moveComposer.bypassMore': 'further hexsides cost nothing more (the doubling is paid)',
  'screen.moveComposer.mustLeave': 'Must leave',
  'screen.moveComposer.mustLeaveEnter':
    'may not end its move in Bypass (ASLRB A4.32): enter {hex} ({mf} MF)',
  'screen.moveComposer.mustLeaveExits': 'may not end its move in Bypass (ASLRB A4.32): step to {exits}',
  'screen.moveComposer.mayStay': 'May stay',
  'screen.moveComposer.mayStayBypass': 'Cavalry may end its move in Bypass, as a vehicle may (ASLRB A13.3, D.2)',
  /** `exits` lists the hexes, joined by screen.dcHover.or. */
  'screen.moveComposer.mustLeaveOr':
    'may not end its move in Bypass (ASLRB A4.32): enter {hex} ({mf} MF) or step to {exits}',
  /** `units` lists the units with no MF left, joined by ", "; `count` counts them. */
  'screen.moveComposer.stuck': {
    one: '{units} has no MF left for any hex from here.',
    other: '{units} have no MF left for any hex from here.',
  },
  /** `rest` lists the other units, joined by ", "; `count` counts the units left behind. */
  'screen.moveComposer.leaveStuck': {
    one: 'Leave it here, go on with {rest}',
    other: 'Leave them here, go on with {rest}',
  },
  'screen.moveComposer.exitUnitHint':
    'Leave the map here (costs the MF of entering the offboard hex)',
  /** Manhandling a Gun: `gun` and `end` are bold, `m` the Gun's manhandling number. */
  'screen.moveComposer.manhandle':
    'Manhandling {gun}: click a green hex to push it there, as it faces or turned a new way (double MF, a DR against M{m}). Right-click the stack to {end}.',
  'screen.moveComposer.endItsMove': 'end its move',
  /** Pushing a manhandled Gun into the next hex (SK4 6.5); `hex` names it. */
  'screen.manhandle.push': 'Push the Gun into {hex}',
  'screen.manhandle.pushHint': 'The Gun keeps its Covered Arc. Double MF, a DR against its M# ({rule})',
  'screen.manhandle.pushTurn': 'Push the Gun into {hex} and turn it',
  'screen.manhandle.pushTurnHint':
    'Pick its new Covered Arc on the ring, then the push is made: the Gun turns only if the push succeeds ({rule})',
  'screen.manhandle.turnNote': 'push it into {hex} facing this way, if the push succeeds',
  /** `drms` lists the DRM every push takes, joined by ", ". */
  'screen.moveComposer.everyPush': 'Every push here: {drms}.',
  'screen.moveComposer.noLaborCx': 'no Labor, CX, helper or Low Ammo DRM',
  'screen.moveComposer.pushRoadblock': 'A known roadblock hexside crossed adds +2 (ASLRB C10.3).',
  'screen.moveComposer.dashTo':
    'Dash to {hex} (ASLRB A4.63): more than one way leads there; click the amber road hex to cross it, or a numbered corner of a Woods-Road or Building-Road hex to Dash round its obstacle in Bypass (Q&A to A4.63). The stack steps into the road Location at once, and its next step can only be {hex}. Another amber hex changes the end hex; Esc goes back.',
  'screen.moveComposer.dash':
    'Dash (ASLRB A4.63): click an amber hex beyond the road to declare the Dash there; the stack steps into the road at once, and its next step can only be that hex. Esc to cancel.',
  'screen.moveComposer.click': 'Click green hexes to move.',
  'screen.moveComposer.clickExit':
    'Click green hexes to move; from a violet hex the stack can leave the map: click the green hex beyond the map edge, or right-click the stack and choose Exit the map.',
  /** `end` is the bold screen.moveComposer.endItsMove. */
  'screen.moveComposer.menu':
    'Right-click the stack to {end}, fire Smoke, place a DC, recover a SW or exit the map.',
  'screen.moveComposer.menuLeave':
    'Right-click the stack to {end}, leave some units behind (tick them first), fire Smoke, place a DC, recover a SW or exit the map.',
  /** Smoke grenades: `throws` lists the planned throws, joined by " · ". */
  'screen.moveComposer.smokePlan':
    'Throwing together, {mf} MF for the whole stack: {throws}. The defender may fire at the stack once all are rolled.',
  /** `kind` is screen.smoke.smoke or screen.smoke.wp, `unit` the bold thrower. */
  'screen.moveComposer.smokeNext':
    'Click the {kind} target hex (amber) for {unit} ({kind} dr ≤ {need}): 1 MF in this hex, 2 MF next to it, for the whole stack.',
  'screen.moveComposer.smokeNextAsl':
    "Click the {kind} target hex (amber) for {unit} ({kind} dr ≤ {need}): 1 MF into the stack's own Location, 2 MF into any other, for the whole stack.",
  'screen.moveComposer.smokeAnother':
    'Another unit throws next when its handle by the stack is clicked.',
  'screen.moveComposer.smokeOthers': 'Other units may then throw for the same MF (ASLRB A4.2).',
  'screen.moveComposer.smokeKinds':
    'The wheel\'s "Smoke…" and "WP…" change the kind of the next throw.',
  'screen.moveComposer.smokeReach':
    'A hex the grenades cannot reach says why; Esc goes back to moving.',
  'screen.moveComposer.smokeThrow':
    'THROW, by the stack on the map, rolls them; Esc takes them back.',
  'screen.moveComposer.dcTarget':
    'Click the DC target hex (amber; an enemy AFV there is the target).',

  /** The Rally Phase composer; `unit` may carry its hex and DM (screen.rallyName). */
  'screen.rallyComposer.hint':
    'Right-click a stack with broken units to rally them, recover weapons or pass items.',
  'screen.rallyComposer.selfRally': '{unit} may self-rally',
  'screen.rallyComposer.rally': '{leader} can rally {unit}',

  /** The Rout Phase composer (SK1 3.6; ASLRB A10.5). */
  'screen.routComposer.routing': 'Routing',
  'screen.routComposer.refigured':
    'Its destination is re-figured from here (ASLRB A10.51; the log says why): designate the new one, a lit hex on the map (a building level by its handle) or from its wheel.',
  'screen.routComposer.mayStop':
    'It may end its rout here, or go straight on into another building or woods hex ({rule}).',
  /** `why` is the reason it may not stop here, without a final period. */
  'screen.routComposer.stopWhy': '{why}. Click an amber hex to rout on.',
  /** `ends` lists the ROUT END hexes it may still reach, joined by screen.dcHover.or. */
  'screen.routComposer.notReachedEnds':
    'It has not reached a building or woods hex it may end in ({ends}, marked ROUT END): click an amber hex to rout on. Open Ground in the view of an enemy able to fire means Interdiction.',
  'screen.routComposer.notReached':
    'It has not reached a building or woods hex it may end in (marked ROUT END): click an amber hex to rout on. Open Ground in the view of an enemy able to fire means Interdiction.',
  'screen.routComposer.stopHere': 'Stop here',
  'screen.routComposer.endHereHint':
    'Reduced to a HS by the minefield: it may continue its rout, or end it here (ASLRB B28.413)',
  'screen.routComposer.endHere': 'End rout here',
  'screen.routComposer.designate':
    'First designate its destination (ASLRB A10.51): the legal ones are lit with their MF, a building level by the handle on its hex. Point at one to see the way there and where Interdiction could fall; click it to designate. It must then attempt to reach it: the amber hexes are the steps that still can.',
  /** `must` is the highlighted screen.routComposer.mustRout. */
  'screen.routComposer.hint':
    'Units marked {must} have to go (red on the map). Click a broken unit and then an amber hex to walk it one hex at a time, or right-click its hex. It must make for the nearest building or woods (marked ROUT END): the way there is yours to choose. Point at a hex to see why it is barred.',
  'screen.routComposer.mustRout': 'must rout',
  /** `title` is the bold screen.routComposer.oneAtATimeTitle. */
  'screen.routComposer.oneAtATime':
    '{title} ({rule}; only a leader may go with one): the first selected that can step into the hex you click sets off, and the others wait until its rout is over.',
  'screen.routComposer.oneAtATimeTitle': 'Broken units rout one at a time',
  /** A broken unit's state in the rout list. */
  'screen.routComposer.done': 'done',
  'screen.routComposer.notOver': 'routing — not over yet',
  /** `reason` is screen.rout.reasonAdjacent or reasonOpenGround. */
  'screen.routComposer.mustRoutReason': 'must rout — {reason}',
  'screen.routComposer.staysNoDm': 'stays — no DM',
  'screen.routComposer.staysMelee': 'stays — in Melee',
  'screen.routComposer.mayRout': 'may rout',
  'screen.routComposer.escortHint':
    'A Good Order leader may rout with the unit: his DRM helps the Interdiction MC, but he dies if it fails ({rule})',
  'screen.routComposer.goesAlong': '{leader} goes along',
  'screen.routComposer.noBroken': 'No broken units',
  'screen.routComposer.lowCrawlHint':
    'A rout of one hex that takes the whole MF allotment and cannot be Interdicted; it must still head for the nearest building or woods ({rule})',
  'screen.routComposer.lowCrawl': 'Low Crawl',
  'screen.routComposer.lowCrawlOn': '— clicking an amber hex Low Crawls there',

  /** `label` is the bold hex-menu order. */
  'screen.advanceComposer.hint':
    'Select units (click them, or right-click the stack and choose {label}) and click an adjacent green hex.',

  /** Close Combat hints; `label` is the bold hex-menu order, `hexes` the CC hexes joined by ", ". */
  'screen.ccComposer.hex':
    'Right-click a Close Combat hex (red on the map) and choose {label}: {hexes}. You choose the order.',
  'screen.ccComposer.announce':
    'Before the declarations in {hex}, announce in the panel: drag a unit into your Withdraw zone to Withdraw from Melee (ASLRB A11.2), a leader into the solo zone to attack alone (A11.14). A broken unit must Withdraw (A11.16).',
  'screen.ccComposer.withdrawInfiltration':
    'Infiltration (ASLRB A11.22): drag a unit into your Withdraw zone (or click it there), then click its Location on the map; the Accessible ones are lit.',
  'screen.ccComposer.withdraw':
    'The Close Combat is over: drag a unit into your Withdraw zone (or click it there), then click its Location on the map; the Accessible ones are lit.',
  'screen.ccComposer.arrange':
    'Before the Close Combat in {hex}, you may drag a leader onto one of your squads in the panel: he attacks and defends with the unit he is stacked on.',
  'screen.ccComposer.declare':
    'Drag your units and their targets into attack groups in the panel, then lock them in. Each unit attacks once and is attacked once ({rule}).',
  /** `title` is the bold screen.ccComposer.ovrTitle. */
  'screen.ccComposer.declareOvr':
    '{title}, in the MPh: Drag your units and their targets into attack groups in the panel, then lock them in. Each unit attacks once and is attacked once ({rule}).',
  'screen.ccComposer.ovrTitle': 'Infantry Overrun CC (A4.152)',

  /** `label` is the bold top-bar button. */
  'screen.endHint.press': 'Press {label} in the top bar.',

  /** The list of fortified buildings or Locations; `side` is the bold side name. */
  'screen.fortList.locations': {
    one: '{side} fortified Location',
    other: '{side} fortified Locations',
  },
  'screen.fortList.buildings': {
    one: '{side} fortified building',
    other: '{side} fortified buildings',
  },
  'screen.fortList.ssr': '(SSR)',
  'screen.fortList.secret': '(secret)',
  'screen.fortList.revealed': 'revealed',
  'screen.fortList.hidden': 'hidden',
  'screen.fortList.building': 'Building {building}',

  /** The decision panel's title. */
  'screen.decisionTitle.firstFireEnding': 'Move over: Defensive First Fire?',
  'screen.decisionTitle.firstFire': 'Defensive First Fire?',
  'screen.decisionTitle.rofResidual': 'Keep ROF, or leave Residual FP?',
  'screen.decisionTitle.concealRtph': 'Rout Phase: drop concealment?',
  'screen.decisionTitle.motionFacing': 'In Motion: face which way?',
  'screen.decisionTitle.setup': 'Scenario setup',
  'screen.decisionTitle.appearAll': 'Set up reinforcements on the map',
  'screen.decisionTitle.offboard': 'Set up reinforcements offboard',
  'screen.decisionTitle.appearSome': 'Set up reinforcements',
  'screen.decisionTitle.fortifyLocsSecret': 'Fortify Locations (secret)',
  'screen.decisionTitle.fortifyLocs': 'Fortify Locations',
  'screen.decisionTitle.fortifyBuilding': 'Fortify a building',
  'screen.decisionTitle.fortifyBuildingsSecret': 'Fortify buildings (secret)',
  'screen.decisionTitle.breach': 'Breach: which hexside?',
  'screen.decisionTitle.wire': 'Wire: leave PP on top?',
  'screen.decisionTitle.czOvr': 'Detection: overrun the SMC or go back?',
  'screen.decisionTitle.ovrEvade': 'Overrun: stay or slip away?',
  'screen.decisionTitle.ovrPlace': 'Overrun: where does the SMC go?',
  'screen.decisionTitle.sewerReveal': 'Sewer Emergence: reveal units for the drm? (B8.42)',
  'screen.decisionTitle.sewerDest': 'Sewer Movement: where does the stack go? (B8.41)',
  'screen.decisionTitle.boreSight': 'Bore Sight Locations (C6.42)',
  'screen.decisionTitle.armorLeaders': 'Assign Armor Leaders (D3.41)',
  'screen.decisionTitle.bombard': 'Bombardment: designate the area (C1.81)',
  'screen.decisionTitle.sniperPlace': 'Place the Sniper counter (A14.2)',
  'screen.decisionTitle.sniperReposition': 'Reposition the Sniper counter (A14.2)',
  'screen.decisionTitle.sniperChoice': "Choose the Sniper's target (A14.2)",
  'screen.decisionTitle.tpbf': 'Mandatory TPBF (A8.312)',
  'screen.decisionTitle.blaze': 'Blaze: leave or stay?',
  'screen.decisionTitle.volBreak': 'Rout Phase: break voluntarily? (A10.41)',
  'screen.decisionTitle.scatterPlan': 'Stacks and rendezvous hexes',
  'screen.decisionTitle.scatterRoll': 'Scatter the next group',
  'screen.decisionTitle.entryGroups': 'Entry groups (secret)',
  'screen.decisionTitle.entryTurns': 'Entry turns (secret)',
  'screen.decisionTitle.secretLength': 'Game length (secret)',
  'screen.decisionTitle.entryStretch': 'Where the force enters',
  'screen.decisionTitle.ccHex': 'Close Combat order',
  'screen.decisionTitle.obaCancel': 'Cancel the Fire Mission?',
  'screen.decisionTitle.obaPreReg': 'Pre-Registered hexes',
  'screen.decisionTitle.creepRecord': 'Creeping Barrage record',
  'screen.decisionTitle.creepCorrect': 'Creeping Barrage Correction',
  'screen.decisionTitle.planeMistake': 'Mistaken Attack',
  'screen.decisionTitle.acq': 'Acquired Target',
  'screen.decisionTitle.ccAnnounce': 'Announce Withdrawals for Close Combat',
  'screen.decisionTitle.ccWithdraw': 'Withdraw from Close Combat',
  'screen.decisionTitle.ccArrange': 'Arrange leaders for Close Combat',
  'screen.decisionTitle.ccDeclare': 'Declare Close Combat',
  'screen.decisionTitle.surrender': 'Surrender: take the prisoners, or refuse (A20.21, A20.3)',
  'screen.decisionTitle.multipleHit': 'Multiple Hits: which Effects DR? (C3.8)',
  'screen.decisionTitle.gunDuel': 'Gun Duel? (C2.2401)',
  'screen.decisionTitle.hobHarden': 'Heat of Battle: Battle Harden, or refuse? (A15.3)',
  'screen.decisionTitle.integrity': 'Battlefield Integrity: attempt to regain ELR? (A16.3)',
  'screen.decisionTitle.berserkKeep': 'Berserk: which SW does it keep? (A15.431)',
  'screen.decisionTitle.capture': 'Capture: give up one unit (A20.22)',
  'screen.decisionTitle.escape': 'Escape: the prisoners try (A20.55)',
  'screen.decisionTitle.guard': 'Prisoners: which unit guards them? (A20.5)',
  'screen.decisionTitle.rearm': 'Rearm as which counter? (A20.551)',
  'screen.decisionTitle.manAtCapture': 'Captured vehicle: man it now? (D5.42, A21.2)',

  'screen.log.title': 'Log',

  /** The Reinforcements panel; `dr` and `turn` in one item of a provisional chart, joined by ", ". */
  'screen.reinf.title': 'Reinforcements',
  'screen.reinf.drOnTurn': '{dr} on Turn {turn}',
  'screen.reinf.bySsrHint': 'Enters only when its special rule brings it in (see the briefing)',
  'screen.reinf.orderHint': '{rule}: the order of entry dr decides the turn',
  /** `chart` lists the dr needed by turn (screen.reinf.drOnTurn). */
  'screen.reinf.chartDrHint': 'Enters on a dr ≤ {chart}',
  'screen.reinf.timesHint':
    "From Turn {from}: enters on a dr < {times} × the current Turn number, rolled in its side's Rally Phase",
  'screen.reinf.turnHint': 'From Turn {from}: enters on a dr < the current Turn number',
  'screen.reinf.afterFireHint': '{rule}: enters on the turn after the first {side} fire attack',
  /** Short labels in the "when" column: T is for Turn. */
  'screen.reinf.turnDr': 'T{turn} dr',
  'screen.reinf.fromDr': 'T{from}+ dr',
  'screen.reinf.afterFire': 'after fire',
  'screen.reinf.turn': 'T{turn}',
  'screen.reinf.dr': 'dr',
  'screen.reinf.anyEdge': 'any edge',
  /** `edge` is the edge's name ("north", "east"…). */
  'screen.reinf.edge': '{edge} edge',
  'screen.reinf.setup': 'setup',
  'screen.reinf.enter': 'enter',
  'screen.reinf.secretHint': 'Their turn and edge of entry are secret (SSR)',
  'screen.reinf.secretTurn': {
    one: '{count} unit entering at a secret turn',
    other: '{count} units entering at a secret turn',
  },
  'screen.reinf.secretTurnPlace': {
    one: '{count} unit entering at a secret turn and place',
    other: '{count} units entering at a secret turn and place',
  },
  'screen.reinf.chartHint': '{rule}: {chart} roll once the {side} side has set up decides how many',
  'screen.reinf.chartHintAny':
    '{rule}: a chart roll once the {side} side has set up decides how many',
  'screen.reinf.chart': 'chart',
  'screen.reinf.variableHint': '{rule}: a dr before the Rally Phase decides how many ({chart})',

  /** Deployment hexes with minimums (LMA9 SSR 1); `counts` lists "label have/need", joined by ", ". */
  'screen.setupRules.within': 'Within {range} hexes of {hex}: {counts}',
  'screen.setupRules.stackingAsl':
    'Stacking: 3 squad-equivalents (five SMC = a HS) and 4 SMC per Location; none may set up overstacked, in play more is allowed with penalties (ASLRB A2.9, A5)',
  'screen.setupRules.stacking': 'Stacking: 3 squad-equivalents and 4 leaders per hex',

  /** A Japanese leader's Banzai Charge in the action wheel (SK4 8.1.8.6). */
  'screen.banzaiWheel.charge': 'Banzai Charge ({leader})',
  'screen.banzaiWheel.chargeHint':
    'Lead a chain of adjacent Good Order units at an enemy within 8 hexes in LOS: 8 MF, +1 morale, no pins, one hex per Impulse, straight at the target (SK4 8.1.8.6)',
  // Full ASL HD Maneuver Attempts at setup and the HD hexsides (ASLRB D4.22, D4.221).
  'screen.hdSetup.tag': 'HD?',
  'screen.hdSetup.handleHint': 'Attempt to set {vehicle} up Hull Down behind its Crest Line: one dr ({drm}); once per AFV (ASLRB D4.221, D4.22)',
  'screen.hdSetup.hint': '{count} AFV in Crest-Line hexes may attempt to set up Hull Down: click the handle on each you want to try (ASLRB D4.221).',
  'screen.hdSetup.done': 'Hull Down attempts done',
  'screen.hdSides.hint': 'Pick where the HD counter goes: click the handle on the Crest Line hexsides the vehicle is Hull Down behind (ASLRB D4.22, D4.221).',
  // Full ASL wrecks and Bog on the wheel (ASLRB D8.3, D8.32, D10.1, D10.42).
  'screen.wreck.push': 'Push the {wreck} wreck aside',
  'screen.wreck.pushHint': 'Spend {mp} MP (half its MP allotment) here: the wreck is removed at the end of the MPh if this AFV is still Mobile; it may use the MP left ({rule})',
  'screen.wreck.assist': 'Help {vehicle} unbog',
  'screen.wreck.assistHint': 'Spend all its MP in Delay: -1 to the colored dr of that vehicle\'s Bog Removal; both are then TI this Player Turn and stay Stopped, with no CA change ({rule})',
  'screen.wreck.unhookAbandoned': 'Unhook {gun} from the Abandoned {vehicle}',
  'screen.wreck.unhookAbandonedSmc': 'Five SMC: unhook {gun} from the Abandoned {vehicle}',
  'screen.wreck.unhookAbandonedSmcNone': 'It takes five SMC, each fit to crew the Gun, to unhook it (ASLRB C10.111)',
  'screen.wreck.unhookAbandonedHint': 'Spend {mf} MF here to unhook it; crew and Gun are TI this Player Turn ({rule}). Pick the Gun\'s Covered Arc on the map',
  'screen.wreck.targetLabel': '{name} wreck (only a burn has an effect, {rule})',
  'screen.setup.aboard': 'Set up {unit} in the {vehicle}',
  'screen.setup.rideOn': 'Set up {unit} riding on the {vehicle}',
  'screen.setup.aboardHint': 'It starts play aboard, within the vehicle\'s capacity ({rule})',
  'screen.setup.aboardOffHint': 'Set it up on foot in the hex instead',
  /** The same entry once chosen: choosing it again sets the unit up on foot. */
  'screen.setup.aboardOn': '{unit} sets up in the {vehicle}: set it up on foot instead',
  'screen.setup.rideOnOn': '{unit} sets up riding on the {vehicle}: set it up on foot instead',
  /** Full ASL platoons (ASLRB D14.2): the setup wheel's toggles of two AFV placed in or beside one hex. */
  'screen.platoon.setupWith': 'Platoon: {vehicle} with {other}',
  'screen.platoon.setupWithOn': '{vehicle} is in a platoon with {other}: take {other} out',
  'screen.platoon.setupHint': 'The two (and a third joining them) start play as a platoon, moving by Impulses ({rule})',
  /** `other` is the AFV taken out. */
  'screen.platoon.setupOffHint': 'Take {other} out of the platoon; it sets up on its own',
  'screen.platoon.setupFull': 'Each is already in another platoon, or the platoon has three AFV',
  /** The AFV wheel at the start of the MPh: form, leave (ASLRB D14.2, D14.23, D14.24). */
  'screen.platoon.form': 'Form platoon',
  'screen.platoon.formWith': 'Form platoon with {others}',
  'screen.platoon.formHint': 'They move together by Impulses from now on, and leave the platoon only at the start of their MPh ({rule})',
  'screen.platoon.formNone': 'No other AFV can form a platoon with it now',
  'screen.platoon.formAllTaken': 'Every other AFV of yours on the map is already in a platoon ({rule})',
  /** `vehicle` is the nearest other AFV in no platoon; `why` the engine's reason. */
  'screen.platoon.formNotWith': 'Not with {vehicle}, the nearest AFV in no platoon: {why}',
  'screen.platoon.leave': 'Leave platoon',
  'screen.platoon.leaveHint': 'A radio-equipped AFV leaves its platoon at the start of its MPh with no NTC, and moves on its own ({rule})',
  'screen.platoon.leaveNtc': 'Leave platoon (NTC)',
  'screen.platoon.leaveNtcHint': 'Radioless: on its own it must pass a NTC (morale {morale}) on its first MP to move this MPh ({rule})',
  /** The Start entry of a radioless AFV not in a platoon (ASLRB D14.23). */
  'screen.platoon.ntcHint': 'Radioless and on its own: a NTC (morale {morale}) on its first MP; failed, it Delays all its MP where it stands ({rule})',
  'screen.vehicleMgBy.entry': 'AAMG {fp}: fired by {unit}',
  'screen.vehicleMgBy.hint': 'The Passenger fires the secondary AAMG as its SW use this phase; then click the target ({rule})',
  'screen.vehicleMgBy.heroHint': 'The hero fires the AAMG at full FP, +1 and his heroic -1, forfeiting his own FP this phase; then click the target ({rule})',
  'screen.prcFire.passengers': 'Passengers of {vehicle}: Fire',
  'screen.prcFire.riders': 'Riders on {vehicle}: Fire',
  'screen.prcFire.hint': 'They fire from the vehicle as a stack of their own, with the SW they may use; then click the target ({rule})',
  'screen.prcFire.notGoodOrder': '{unit} is not in Good Order',
  'screen.prcFire.none': 'None of them may fire now',
  'screen.prcFire.recover': '{unit}: Recover the {sw} in the vehicle',
  'screen.prcFire.recoverHint': 'One MF: a dr below 6 Recovers it ({rule})',
  'screen.prcFire.bff': 'Bounding First Fire: {firers}',
  'screen.prcFire.bffLed': 'Bounding First Fire: {firers} · led by {leader}',
  'screen.halftrackFg.withUnits': '{vehicle} MGs with the units here: Fire',
  'screen.halftrackFg.withPassengers': '{vehicle} MGs with its Passengers: Fire',
  'screen.halftrackFg.hint': 'One Fire Group of the vehicle\'s MGs and these units; then click the target ({rule})',
  'screen.halftrackFg.ledBy': '{group} · led by {leader}',
  'screen.halftrackFg.ledHint': 'The leader directs the whole Fire Group; then click the target ({rule})',
  'screen.halftrackFg.armorLeader': '{group} · Armor Leader ({drm})',
  'screen.halftrackFg.armorLeaderHint': 'The halftrack\'s Armor Leader directs its Fire Group with the other units\' FP; then click the target ({rule})',
  /** A CC attack on a wreck (ASLRB D10.1): `attackers` joined by " + ", `wreck` the original vehicle's name. */
  'screen.wreckCc.attack': 'Close Combat vs the wreck of {wreck} in the CCPh: {attackers}',
  'screen.wreckCc.hint': 'Optional, declared now and kept secret: resolved as the CCPh ends. Either side may attack a non-burning wreck, as CE and Abandoned (-1 CE, -1 Immobile, -1 no MG), no PAATC or Ambush; it can only burn ({rule})',
  'screen.wreckCc.cancelHint': 'Declared for the CCPh: choose it again to call it off ({rule})',
  'screen.carrierAa.on': '{vehicle}: AA counter on at the end of this phase',
  'screen.carrierAa.off': '{vehicle}: AA counter off at the end of this phase',
  'screen.carrierAa.cancel': '{vehicle}: leave the AA counter as it is',
  'screen.carrierAa.hint': 'Its BMG MA becomes a 2 FP AAMG with no ROF (or the AAMG the BMG again) as this phase ends, if it has not fired in it and its crew is still able ({rule})',
  'screen.carrierAa.cancelHint': 'Calls off the AA counter change declared for the end of this phase',
  /** `fp`: the attack's FP with Mounted Fire and Bounding First Fire applied as they stand now. */
  'screen.prcFire.bffHint': 'The moving vehicle\'s Passengers/Riders fire here at once as Bounding First Fire, {fp} FP; they may not unload this MPh ({rule})',
  /** A Passenger firing the moving vehicle's secondary AAMG at the hex clicked (U.S. Vehicle Note E, ASLRB D3.3). */
  'screen.vehicleMgBy.bffHint': 'The Passenger fires the secondary AAMG here at once as Bounding First Fire, its SW use this phase ({rule})',
  /** A hero Rider firing the moving AFV's AAMG at the hex clicked (ASLRB A15.23, D3.3). */
  'screen.vehicleMgBy.heroBffHint': 'The hero fires the AAMG here at once as Bounding First Fire, +1 and his heroic -1, forfeiting his own FP this phase ({rule})',
  /** Full ASL Platoon Movement by Impulses (ASLRB D14.21, D14.3, D14.31, D14.33): a member's wheel entries. */
  'screen.platoonMove.move': 'Move platoon by Impulses',
  'screen.platoonMove.moveHint': 'Each Impulse every AFV makes at most one MP expenditure; the Impulse costs all of them the most any spent ({rule})',
  'screen.platoonMove.moveAa': 'Move platoon, {units} Armored Assault with {vehicle}',
  'screen.platoonMove.moveAaHint': 'The Infantry follow their AFV into each hex it enters, paying their own MF in Impulses of their own ({rule})',
  'screen.platoonMove.moveAaDt': 'Move platoon, {units} Armored Assault with {vehicle} (Double Time)',
  'screen.platoonMove.moveAaDtHint': 'The Infantry Double Time: two MF more and CX, so the AFV may go farther with them ({rule}, A4.5)',
  'screen.platoonMove.moveAaAssault': 'Move platoon, {units} Armored Assault with {vehicle} (Assault Movement)',
  'screen.platoonMove.moveAaAssaultHint': 'No FFNAM for the Infantry; they and the AFV go one hex at most, never with all their MF ({rule}, A4.61)',
  'screen.platoonMove.act': 'Take up {vehicle} (Impulse {impulse})',
  /** A platoon member sharing its model with another: `n` is its place in the Convoy's line (or the platoon), from 1. */
  'screen.platoonMove.nth': '{vehicle} #{n}',
  'screen.platoonMove.actHint': 'Its one MP expenditure this Impulse: start, Stop, Delay, a hex or a VCA change; turret and CE/BU are free ({rule})',
  'screen.platoonMove.endImpulse': 'End Impulse {impulse}',
  'screen.platoonMove.endImpulseHint': 'Every AFV is charged {mp} MP; acted: {acted}. Then the held Bog/Mechanical Reliability DR and the opponent\'s First Fire ({rule})',
  'screen.platoonMove.none': 'none',
  /** A taken-up platoon member's wheel entry shown on another member's hex; `label` is the entry. */
  'screen.platoonMove.named': '{vehicle}: {label}',
  'screen.platoonMove.waveSitOut': 'AFV sit out Impulse {impulse}',
  'screen.platoonMove.waveSitOutHint': 'The AFV spend this Impulse where they are; it ends once the HW Units have acted, its cost the most they spent ({rule})',
  /** The platoon's progress through its Impulse; `acted`, `toAct` list AFV (or screen.platoonMove.none). */
  'screen.platoonMove.progress': 'Platoon {platoon}, Impulse {impulse}: {mp} MP so far; acted: {acted}; to act: {toAct}. End the platoon\'s move before the phase ({rule})',
  'screen.platoonMove.progressActing': 'Platoon {platoon}, Impulse {impulse}: {mp} MP so far; acting: {acting}; acted: {acted}; to act: {toAct} ({rule})',
  /** `at` names the AFV fired at now and its hex. */
  'screen.platoonWindow.title': 'Platoon Impulse {impulse} over · First Fire at {at}',
  'screen.platoonWindow.titleFinal': "Platoon's last Impulse over · First Fire at {at}",
  /** `others` lists the other AFV still open, each with its hex. */
  'screen.platoonWindow.others':
    'The AFV moving in this Impulse are one stack: fire at them in any order. To fire at {others}, right-click its hex. Pass ends your First Fire at the whole Impulse ({rule})',
  'screen.platoonWindow.last': 'Fire at this AFV, or pass: that ends your First Fire at this Impulse ({rule})',
  'screen.platoonWindow.theirs': 'The opponent may fire at the platoon, its AFV in any order; then the platoon moves on ({rule})',
  'screen.platoonWindow.fireAt': 'Fire at {vehicle} now',
  'screen.platoonWindow.fireAtHint': 'Turn to {vehicle}; the AFV you leave comes up again after it, to be fired at or passed, but may not be turned away from again ({rule})',
  'screen.platoonWindow.inTurn': 'Already turned to and left this Impulse (ASLRB D14.32)',
  'screen.platoonWindow.pass': 'Pass at the platoon',
  'screen.platoonWindow.passHint': 'No more First Fire at any AFV of this Impulse (ASLRB D14.32)',
  /** `impulse` is the Impulse number, `at` the AFV and hex. */
  'screen.platoonWindow.callout': 'Platoon Impulse {impulse} over · First Fire at {at}',
  /** Convoys (ASLRB E11): the Convoy's MPh by Impulses, and leaving it. */
  'screen.convoy.move': 'Move Convoy by Impulses ({count} vehicles)',
  'screen.convoy.moveHint': 'The Convoy moves as one multi-hex stack, one expenditure per vehicle each Impulse; one MP more per hex, two MP a road hex at least ({rule})',
  'screen.convoy.moveLead': 'Move the lead {count} vehicles of the Convoy',
  'screen.convoy.moveLeadHint': 'The vehicles behind stay a Convoy of their own and enter by the same road hex later ({rule}, E11.7)',
  'screen.convoy.leave': 'Leave the Convoy',
  'screen.convoy.leaveHint': 'It moves on its own this MPh; the vehicles ahead and behind it become two Convoys ({rule})',
  'screen.convoy.leaveNow': 'Leave the Convoy: move {vehicle} on its own',
  'screen.convoy.leaveNowHint': 'Before the next Impulse: it finishes its MPh alone first, then the Convoy goes on ({rule})',
  'screen.platoonMove.end': "End the platoon's move",
  'screen.platoonMove.endHint': 'Every AFV of the platoon ends its MPh where it is, in Motion unless Stopped; a Stopped platoon first spends its MP left in Delay, one more chance for the opponent to fire ({rule})',
} as const satisfies Catalog;
