import type { Catalog } from '..';

/** The English text of the full ASL charts (src/panels/aslCharts), chapter-divider set D: the vehicle tables. */
export const aslD = {
  // D.1-D.8 Chapter D summary rules
  'aslD.basics.title': 'Vehicle Rules in Brief',
  'aslD.basics.listings':
    'Vehicle Listings (Chapter H) hold each vehicle’s full data. A dagger (†) points to a Vehicle Note, which takes precedence over the rule it makes an exception to.',
  'aslD.basics.animal':
    'Horse- and other animal-drawn transport is vehicular but spends MF, not MP (12.1); all other vehicles use MP. Horses, cavalry and animal-drawn transport ending in a building/woods hex in Bypass straddle the hexside facing their CAFP, as a vehicle in stationary Bypass.',
  'aslD.basics.prep':
    'A vehicle or its PRC that fires in its PFPh may neither move in the following MPh nor fire in that MPh or the AFPh (Passengers/Riders that have not fired may still unload in the MPh; 6.5).',
  'aslD.basics.ca': 'A rule naming a CA change without telling VCA from TCA applies to both.',
  'aslD.basics.secret':
    'Secret DR/dr: made for the player by the opponent, seen only by the opponent and verified later. Fake DR/dr (non-existent A-T mines, unneeded Reliability DR) are NA, secret or not.',
  'aslD.basics.cup':
    'Dice cup: roll under an opaque cup, lift it to verify. For a DR and a dr together (8.23) use two white dice and a colored die; any number of DR/dr may be resolved at once if specified in advance.',
  'aslD.basics.cards':
    'Cards: a DR deck of 36 (one 2, two 3s, three 4s, four 5s, five 6s, six 7s, five 8s, four 9s, three 10s, two Jacks for 11, one Queen for 12) and a dr deck of 24 (four each of Ace to 6), each with its own back. Draw at random and leave it face down until verified.',
  'aslD.basics.prc':
    'First Fire DRM (FFNAM, FFMO) never apply to PRC while they remain on their vehicle. Ordnance can never fire at PRC separately [EXC: motorcyclists; 15.5], but Vulnerable PRC can still be hit Collaterally (D.8).',
  'aslD.basics.mobile':
    'Mobile: able to move in its MPh, i.e. not bogged, immobilized, mired or Abandoned, and its Inherent crew not broken, Shocked or Stunned. A vehicle unable to move because it is radioless (14.23), TI or has Prep Fired is still Mobile.',
  'aslD.basics.collateral':
    'Collateral Attack: an attack on a vehicle’s Location also attacks its Vulnerable PRC, resolved separately right after the attack on the vehicle, with the attack’s IFT FP (incl. HE Equivalency; C8.31) and the same Original Effects DR [EXC: none if the vehicle is destroyed outright (5.6); Riders only if the crew/Passengers are or become Shocked (C7.42) or Stunned (5.34) (6.23); see 6.84 for crews that cannot be BU]. Multiple Hits (C3.8) cause no extra Collateral Attacks; it gains no Multiple Hit benefit and leaves no Residual FP (A8.2).',
  'aslD.basics.specific':
    'Specific: a vehicle attacked as a predesignated target (IFT or To Kill Table) but not destroyed subjects its Vulnerable PRC to a full-strength attack. Only CE DRM apply, and no other unit in the Location is affected. A Deliberate Immobilization hit never causes one.',
  'aslD.basics.general':
    'General: FP that need not predesignate the vehicle (e.g. Small Arms, OBA, Infantry or Area Target Type; A7.4) attacks its Vulnerable PRC as if they were the only target, modified normally (range, Hindrance, TEM/CE DRM). The Vulnerable PRC of every other vehicle in the Location are attacked too, each with its own CE/Motion modifiers.',

  // D.8 Collateral Attack Table
  'aslD.coll.title': 'Collateral Attack Table',
  'aslD.coll.weapon': 'Weapon',
  'aslD.coll.afv': 'Target: AFV',
  'aslD.coll.unarmored': 'Unarmored Vehicle',
  'aslD.coll.mg': 'MG/IFE/Small Arms²',
  'aslD.coll.ft': 'FT',
  'aslD.coll.dc': 'DC⁶',
  'aslD.coll.mol': 'MOL⁸',
  'aslD.coll.mines': 'A-P Mines⁹/A-T Mines¹⁰',
  'aslD.coll.area': 'OBA/Infantry and Area Target Types/Canister',
  'aslD.coll.vehicle': 'Vehicle Target Type⁴',
  'aslD.coll.key':
    'S: a Specific Collateral Attack vs the Vulnerable PRC of that vehicle. G: a General Collateral Attack vs all Vulnerable PRC in that Location.',
  'aslD.coll.n1':
    '¹ Collateral Attack is NA if the vehicle is destroyed. If the crew/Passengers are or become Stunned or Shocked, it applies only to the vehicle’s Riders.',
  'aslD.coll.n2': '² Includes an ATR used as Small Arms (C13.24), but not MG To Hit/To Kill.',
  'aslD.coll.n3':
    '³ Firing at Vulnerable PRC directly on the IFT (rather than a To Hit/To Kill DR vs the AFV) is a General Collateral Attack, since the AFV is unaffected (A7.3, A9.6-.611).',
  'aslD.coll.n4': '⁴ NA if the hit results in a Dud (C7.35).',
  'aslD.coll.n5': '⁵ NA if the target is motorcyclist(s).',
  'aslD.coll.n6':
    '⁶ NA if the DC malfunctions. If a Final Position DR (C7.346) was ≥ 9, a new DR resolves the Collateral Attack.',
  'aslD.coll.n7': '⁷ Applies as the Position DR decides (C7.346).',
  'aslD.coll.n8':
    '⁸ If the MOL Check dr (A22.611) succeeds, the Small Arms-MOL attack vs the AFV is a To Kill DR on the MOL column of the C7.34 HE & Flame To Kill Table. That same DR is a Specific Collateral Attack (Small Arms FP plus the MOL’s 4 FP) vs the AFV’s Vulnerable PRC, and a normal IFT attack (Small Arms FP only) vs all other non-armored units in its Location.',
  'aslD.coll.n9':
    '⁹ Only if the vehicle becomes immobilized; the crew (only) is not Vulnerable if the vehicle is an AFV with all hull AF > 0 (B28.43).',
  'aslD.coll.n10':
    '¹⁰ 16 FP vs the PRC (NA vs the crew if the vehicle is an AFV with all hull AF > 0; B28.52).',

  // D2 Non-terrain vehicular MP
  'aslD.mp.title': 'Non-Terrain Vehicular MP Expenditures',
  'aslD.mp.vca': 'Per hexspine change in VCA',
  'aslD.mp.vcaRough': 'Per hexspine change in VCA in woods/building/rubble terrain',
  'aslD.mp.start': 'To start if not In Motion',
  'aslD.mp.startNote': 'Red MP: Mechanical Reliability; a Start DR of 12 Immobilizes (D2.51)',
  'aslD.mp.stop': 'To stop movement',
  'aslD.mp.wreck': 'Per vehicle/wreck',
  'aslD.mp.wreckRoad': 'Per vehicle/wreck if using the road movement rate',
  'aslD.mp.excMoto': 'EXC: Motorcycles',
  'aslD.mp.road': 'Per road hex if BU or towing a Gun',
  'aslD.mp.minMove': 'Minimum Move:',
  'aslD.mp.minMoveText': 'ALL MP, ending the MPh in Motion status; VCA change and Reverse NA.',
  'aslD.mp.reverse': 'Reverse Move:',
  'aslD.mp.reverseText': 'Tracked 4 × MP Entrance cost; Truck 3 ×; AC 2 ×.',
  'aslD.mp.bypass': 'Bypass:',
  'aslD.mp.bypassText': '2 × COT per hexside other than the building/woods obstacle bypassed.',
  'aslD.mp.bypassVca': 'Bypass VCA Change:',
  'aslD.mp.bypassVcaText': '1 MP; MUST then move into the new hex/hexside.',
  'aslD.mp.hd': 'HD Maneuver Attempt:',
  'aslD.mp.hdText': 'Two extra MP following a VCA change or hex entry.',
  'aslD.mp.load': '(Un)Load Infantry:',
  'aslD.mp.loadText':
    '¼ MP allotment, and a loading vehicle may not have spent any MP (D6.4); ¼ MP per MF the Infantry spend (un)loading (D6.4-.5); ESB NA if ≥ 3 MF already spent.',
  'aslD.mp.ovr': 'OVR Attack:',
  'aslD.mp.ovrText': '¼ MP allotment (FRU) in addition to the COT to enter the hex.',
  'aslD.mp.bog': 'Bog Removal:',
  'aslD.mp.bogText': 'If freed, MP = colored dr × white dr, or ALL (× 2 if non-tracked vehicle).',
  'aslD.mp.smoke': 'Smoke Dispenser Firing:',
  'aslD.mp.smokeText': '1 MP during its own MPh, if successful.',
  'aslD.mp.hook': 'Hooking/Unhooking Guns:',
  'aslD.mp.hookText': '½ MP allotment (FRU), or ⅔ if the Gun’s M# is circled.',
  'aslD.mp.abrupt': 'Intermediate Level of Abrupt Elevation Change:',
  'aslD.mp.abruptText': '4 MP to ascend; 2 MP to descend.',
  'aslD.mp.factory': 'Fully-Tracked inside Factory:',
  'aslD.mp.factoryText': '¼ MP allotment plus a Bog Check.',
  'aslD.mp.enemyAfv': 'Entry of enemy AFV hex:',
  'aslD.mp.enemyAfvText':
    'it must be out of that AFV’s LOS, or able to destroy or Shock it with an Original TK or IFT DR of 5.',

  // D8.21 Bog Check DRM
  'aslD.bog.title': 'Bog Check DRM',
  'aslD.bog.rule': 'DR + DRM ≥ 12: the vehicle Bogs.',
  'aslD.bog.normalGp': 'Vehicle has Normal Ground Pressure',
  'aslD.bog.highGp': 'Vehicle has High Ground Pressure',
  'aslD.bog.towing': 'Vehicle is towing ordnance or a Trailer',
  'aslD.bog.towingNote': 'Ordnance: NA if a 76-107mm Mortar',
  'aslD.bog.ground': 'Ground is specified as soft, mud or snow-covered',
  'aslD.bog.groundNote':
    'Soft, mud: NA on a paved road or in a building hex. Snow-covered: NA in a building hex or on a plowed road.',
  'aslD.bog.deepSnow': 'Ground is specified as Deep Snow / vehicle is crossing a Drift',
  'aslD.bog.deepSnowNote': 'Deep Snow: NA in a building hex or on a plowed road',
  'aslD.bog.notTracked': 'Vehicle is not fully-tracked',
  'aslD.bog.truck': 'Vehicle has Truck-type MP expenditure',
  'aslD.bog.abrupt': 'Making an Abrupt Elevation Change',
  'aslD.bog.stream':
    'Exiting a Deep Stream, and the vehicle is neither amphibious nor water-proofed',
  'aslD.bog.woodsUp': 'Gaining elevation and entering woods',
  'aslD.bog.lightWoods': 'Entry of Light Woods at one-third MP allotment',
  'aslD.bog.wire': 'Moving into (changing VCA in) Wire',
  'aslD.bog.halfMp': 'Entry of woods, graveyard, wooden building or rubble at half MP allotment',
  'aslD.bog.stone': 'Entry of stone building at half MP allotment',
  'aslD.bog.factoryNote':
    '+1 instead if moving from a Factory hex to a non-rubble hex of the same Factory (B23.742)',

  // D8.3 Bog Removal
  'aslD.bogOff.title': 'Bog Removal',
  'aslD.bogOff.freed':
    'Freed on a colored dr of 1-4. Start MP = colored dr × white dr, or ALL MP (and × 2 if not tracked).',
  'aslD.bogOff.dr': 'Colored dr',
  'aslD.bogOff.result': 'Result',
  'aslD.bogOff.ok': 'Freed',
  'aslD.bogOff.mired': 'Mired',
  'aslD.bogOff.immob': 'Immobilized',
  'aslD.bogOff.miredDrm': 'Mired (Mired counter: +1 Bog dr)',
  'aslD.bogOff.assist': 'CE AFV Assistance',

  // D2.5 ESB
  'aslD.esb.title': 'Excessive Speed Breakdown DRM',
  'aslD.esb.gain': 'MP gain must be ≤ ¼ the MP allotment (FRD).',
  'aslD.esb.breakdown':
    'Breakdown: DR + MP gain + ESB DRM ≥ 12. MP gain rounds down (FRD) for a black MP allotment, up (FRU) for a red one.',
  'aslD.esb.nat': 'ESB nationality of manufacturer DRM',
  'aslD.esb.us': 'U.S. (a), Czech (t)',
  'aslD.esb.ru': 'Russian (r), all Chinese',
  'aslD.esb.br': 'British (b), German (g)',
  'aslD.esb.fr': 'French (f), Italian (i), all others',

  // D4.22 HD Maneuver Attempt
  'aslD.hd.title': 'HD Maneuver Attempt',
  'aslD.hd.cost': 'Two extra MP, plus one MP to stop.',
  'aslD.hd.dr': 'dr',
  'aslD.hd.result': 'Result',
  'aslD.hd.r1': '3 or fewer hexsides are HD',
  'aslD.hd.r2': '2 or fewer hexsides are HD',
  'aslD.hd.r3': '1 hexside is HD',
  'aslD.hd.drm': 'drm',
  'aslD.hd.bu': 'BU',
  'aslD.hd.ruCt': 'Russian CT AFV',
  'aslD.hd.leader': 'Armor Leader DRM',
  'aslD.hd.setup': 'Attempt at setup',

  // D3 AFV Phase/Motion Fire Modifiers
  'aslD.phase.title': 'AFV Phase/Motion Fire Modifiers',
  'aslD.phase.mg': 'MG',
  'aslD.phase.ft': 'FT⁹',
  'aslD.phase.ord': 'Ordnance',
  'aslD.phase.notes': 'Notes',
  'aslD.phase.pfphStop': 'PFPh, Stopped',
  'aslD.phase.pfphMotion': 'PFPh, Motion',
  'aslD.phase.mphStop': 'MPh, Stopped',
  'aslD.phase.mphMove': 'MPh, Non-Stopped',
  'aslD.phase.dfphStop': 'DFPh, Stopped',
  'aslD.phase.dfphMotion': 'DFPh, Motion',
  'aslD.phase.afphStop': 'AFPh, Stopped',
  'aslD.phase.afphMotion': 'AFPh, Motion',
  'aslD.phase.ccphStop': 'CCPh, Stopped',
  'aslD.phase.ccphMotion': 'CCPh, Motion',
  'aslD.phase.full': 'Full FP',
  'aslD.phase.noDrm': 'No DRM',
  'aslD.phase.noFire': 'Cannot fire any weapon',
  'aslD.phase.bOrC': 'B or C',
  'aslD.phase.n1': 'Area Target Type NA (C3.33); Acquisition lost unless a Stabilized Gun (C6.55).',
  'aslD.phase.n2': 'To Hit DRM Case A NA (the CA must be changed by expending MP; D3.51).',
  'aslD.phase.n3': 'To Hit DRM Case L NA.',
  'aslD.phase.n4': 'This line also applies to units using Defensive First Fire.',
  'aslD.phase.n5':
    'Ordnance uses Case B if the vehicle has not moved to a new hex and not used VBM that Player Turn; if it has moved, Case C (C5.3).',
  'aslD.phase.n6': 'Multiple ROF/Intensive Fire NA (C5.2, C5.6).',
  'aslD.phase.n7': 'Enemy Infantry not held in Melee (A11.7).',
  'aslD.phase.n8': 'The FP of a Nahverteidigungswaffe (sN) is not halved (A11.622).',
  'aslD.phase.n9': 'FT TK# unaffected.',

  // D1.8 Vehicular MG
  'aslD.mg.title': 'Vehicular MG',
  'aslD.mg.intro':
    'Listed on the counter and in the Vehicle Listing as BMG/CMG/AAMG: Bow MG FP, Coaxial MG FP, Anti-Aircraft MG FP (BMG/CMG if no AAMG). A superscript R# (e.g. R2) after the BMG or CMG FP marks a Rear MG (RMG), which fires only through the rear VCA (rear BMG) or rear TCA (rear CMG), or in its own hex. A BMG printed over a white dot is Fixed-Mount (D1.81): it cannot be Scrounged and has +1 DRM firing at a moving/Motion target.',
  'aslD.mg.range': 'Range',
  'aslD.mg.ca': 'CA',
  'aslD.mg.r8': '8 hexes',
  'aslD.mg.r12': '12 hexes*',
  'aslD.mg.vca': 'Through VCA only',
  'aslD.mg.tca': 'Through TCA only',
  'aslD.mg.any': 'No TCA/VCA restriction',
  'aslD.mg.n1':
    '¹ A non-MA BMG cannot be used vs a target if the firing vehicle is HD to the target’s position. After the phase in which its vehicle becomes bogged/immobile, a BMG may be used only vs a target in that vehicle’s hex, only during Defensive First Fire (so not in CC), only if the target is entering the hex within the VCA, and only a number of times ≤ the MF/MP the target spent to enter the hex (if the BMG is MA).',
  'aslD.mg.n2':
    '² If the MA has AA capability, so does its CMG. Firing a CMG at a non-acquired target loses the MA’s existing Acquisition. A CMG restricted to fire only through its VCA (“CMG:VCA Only” on the counter back) may not attack in CC, but does void the −1 CC DRM for an attack vs a vehicle “without manned, functioning MG armament”.',
  'aslD.mg.n3': '³ The AAMG must be manned by CE (D5.3) crew to be used [EXC: Hero; A15.23].',
  'aslD.mg.n4':
    '* A turret Rear MG has a Normal Range of eight hexes, may not be used in OVR or in the same phase the MA fires, and fires only through its rear turret Target Facing or at a target in its own hex (D3.51).',
  'aslD.mg.see': 'See D3.51 for maintaining CA and TCA/VCA penalties.',

  // D5.34-.43 Stun/Recall
  'aslD.stun.title': 'Stun / Recall',
  'aslD.stun.when': 'Stun (stun +1): occurs when',
  'aslD.stun.w1': 'A CE AFV crew that qualifies for the normal CE DRM fails a MC',
  'aslD.stun.w2': 'The CE crew of a fully armored AFV is attacked by a “2” Sniper dr',
  'aslD.stun.w3': 'An MG Final TK DR vs any AFV equals the Final TK#',
  'aslD.stun.w4': 'Falling Rubble lands on a CE CT AFV',
  'aslD.stun.results': 'Stun: results',
  'aslD.stun.r1':
    'Place a Stun counter (BU, No Repair/Fire/Move). The AFV stops at once at no cost and becomes BU (incl. Passengers).',
  'aslD.stun.r2':
    'For the rest of the Player Turn the Stunned AFV may not move, expend MP, Interdict or attack (even in CC; a Rider hero may fire the AAMG).',
  'aslD.stun.r3':
    'From the next RPh, flip the counter to its +1 side: +1 to every TH, MG/IFE/FT IFT, CC, TC/MC, Crew Survival or OVR DR.',
  'aslD.stun.rWhen': 'Stun-Recall: occurs when',
  'aslD.stun.rw1':
    'A CE AFV crew that qualifies for the normal CE DRM suffers a K/KIA or Casualty MC result',
  'aslD.stun.rw2': 'The CE crew of a fully armored AFV is attacked by a “1” Sniper dr',
  'aslD.stun.rw3': 'A 1MT AFV suffers a Stun result*',
  'aslD.stun.rw4': 'An AFV suffers a second Stun result*',
  'aslD.stun.rResults': 'Stun-Recall: results',
  'aslD.stun.rr3':
    'At the end of the CCPh, flip the counter to its Recall +1 side: +1 to every TH, MG/IFE/FT IFT, CC, TC/MC, Crew Survival or OVR DR.',
  'aslD.stun.rr4':
    'Recall eliminates any Armor Leader in that AFV [EXC: Inexperienced Crew; D3.45].',
  'aslD.stun.smc':
    '* A SMC acting as Temporary crew (A21.22) is Wounded by a Stun result (even in a 1MT AFV), and eliminated by Recall [EXC: Recall due to Disabled MA; Stunned in a 1MT AFV].',
  'aslD.stun.next': 'Recalled AFV: from its next MPh',
  'aslD.stun.n1':
    'A Recalled AFV** must try to exit the playing area along its Friendly Board Edge by the shortest route (in MP), in Motion status. ESB NA.',
  'aslD.stun.n2': 'Passengers/Riders it carries must unload as soon as possible after the Recall.',
  'aslD.stun.n3':
    'A Bogged/Immobilized/Recalled AFV must be Abandoned; the crew is no longer obliged to leave the board, but may not re-crew that AFV.',
  'aslD.stun.n4':
    '** Any vehicle whose MA and all Secondary Armament are disabled is Recalled at once, unless it has Passenger/Towing capability.',

  // C7.4 Shock/UK, printed in the same box
  'aslD.shock.title': 'Shock / Unconfirmed Kill',
  'aslD.shock.when': 'Shock: occurs when',
  'aslD.shock.w1':
    'Automatic Shock: an HE turret hit, or an FFE/DC effect DR, one more than the Final TK#/K IFT result',
  'aslD.shock.w2':
    'Automatic Shock: a turret hit TK DR equal to the Final TK#/K IFT result, on Direct, Indirect and DC attacks',
  'aslD.shock.w3':
    'Possible Shock: an AFV non-HE To Kill DR one more than the Final TK#. The AFV crew takes a NTC; failure means Shock.',
  'aslD.shock.results': 'Shock: results',
  'aslD.shock.r1':
    'Place a Shock counter (BU; recovery 1-2 OK, 3-6 flip). The AFV stops at once and becomes BU; Collateral Attack NA [EXC: vs Vulnerable Riders, as per D.8].',
  'aslD.shock.r2':
    'A Shocked AFV may not move (nor change TCA), Interdict or attack (even in CC). It needs no MP to stop.',
  'aslD.shock.r3':
    'At the end of the RPh the AFV must roll for recuperation (Δ), even if Abandoned: dr ≤ 2 removes the Shock counter; dr ≥ 3 flips it to its UK side.',
  'aslD.shock.r4':
    'An AFV under UK is still Shocked and must roll again at the end of the next RPh (UK: 1-3 OK, 4-6 Elim): dr ≤ 3 removes the UK counter; dr ≥ 4 flips the AFV to its wreck side, Crew Survival NA.',
  'aslD.shock.r5':
    'A Shocked AFV hit by another Shock result flips a UK counter back to its Shock side; already on its Shock side, no further effect.',

  // D7 Overrun Flowchart
  'aslD.ovr.title': 'Overrun Flowchart',
  'aslD.ovr.prepare': 'Vehicle prepares to enter the Defender’s Location',
  'aslD.ovr.prep1':
    'If the Location holds any Known enemy unit, any OVR must be declared before entering.',
  'aslD.ovr.prep2':
    'To OVR, the vehicle must not have Bounding First Fired (other than a prior OVR).',
  'aslD.ovr.enter': 'Vehicle enters the Defender’s Location',
  'aslD.ovr.enter1': 'Only a fully-tracked CT BU AFV may enter a building.',
  'aslD.ovr.enter2': 'Only a BU AFV may enter a non-Collapsed Hut.',
  'aslD.ovr.enter3':
    'OVR NA from Bypass [EXC: vs Bypass units], by Reverse Movement, or in a Lumberyard hex.',
  'aslD.ovr.mp': 'Expend MP for entry',
  'aslD.ovr.mpOvr': 'OVR',
  'aslD.ovr.mpOvrCost': '¼ printed MP (FRU) + COT',
  'aslD.ovr.mpNon': 'Non-OVR',
  'aslD.ovr.mpNonCost': 'COT',
  'aslD.ovr.conceal': 'Concealed Personnel in the Location must* either',
  'aslD.ovr.c1': 'Drop concealment, or',
  'aslD.ovr.c2':
    'Take one combined PAATC using the lowest Morale in the stack; leadership applies:',
  'aslD.ovr.c3': 'PAATC NA for SMC, Berserk, Fanatic, IJA.',
  'aslD.ovr.c4':
    '1PAATC if Inexperienced, non-Elite GMD Chinese, non-Elite Italians, Allied/Axis Minors.',
  'aslD.ovr.c5':
    'Dummy stacks use ML 7 for the PAATC, as printed on the ? counter. Pass: keep concealment. Fail: lose concealment and Pinned.',
  'aslD.ovr.cNote':
    '* Concealment is kept without a PAATC if the entering vehicle is “broken” (A12.1) or uses Bypass or a Woods-Road (A12.41).',
  'aslD.ovr.terrain': 'Terrain effects: check for',
  'aslD.ovr.t1': 'Bog.',
  'aslD.ovr.t2':
    'Rubble: colored dr ≤ 0 on the Bog Check DR (−1 drm each for a wooden building, a single story house).',
  'aslD.ovr.t3': 'Fall into a Cellar: an Original 6 on the Bog Check colored dr.',
  'aslD.ovr.t4': 'Hut collapse: automatic if an AFV enters; all units take a PTC.',
  'aslD.ovr.t5':
    'Place a partial Trail Break in woods, jungle or bamboo if a fully-tracked AFV is still Mobile.',
  'aslD.ovr.dff': 'Defensive First Fire',
  'aslD.ovr.dffText':
    'DFF is allowed vs this MP expenditure. DFF from outside the vehicle’s hex is performed normally; in-hex DFF options depend on whether an OVR was declared on entry (OVR Defensive Fire Options).',
  'aslD.ovr.yes': 'OVR declared',
  'aslD.ovr.y1': 'In-hex DFF: Defensive Fire Options Before OVR.',
  'aslD.ovr.y2':
    'Vehicle Elimination or Immobilization (incl. Shock, Stun and crew K/KIA/Break) does not prevent an announced OVR, but halves its FP. Pin results and effects vs Passengers/Riders (only) do not affect the OVR.',
  'aslD.ovr.y3':
    'Resolve the OVR vs the unarmored units (incl. Vulnerable PRC) in the Location (Resolve OVR).',
  'aslD.ovr.y4': 'Defensive Fire Options After OVR (Reaction Fire).',
  'aslD.ovr.no': 'No OVR declared',
  'aslD.ovr.n1': 'In-hex DFF: Defensive Fire Options with no OVR.',
  'aslD.ovr.n2':
    'If no Known enemy unit was in the Location when the vehicle entered, it may now declare an OVR if still Mobile with enough MP (go to OVR declared). DFF is allowed vs this second MP expenditure; DFF from outside the vehicle’s hex is performed normally.',
  'aslD.ovr.n3': 'No OVR: Vehicular Bounding First Fire Options.',
  'aslD.ovr.exit': 'Vehicle may exit if able',
  'aslD.ovr.e1': 'A fully-tracked AFV exiting woods, jungle or bamboo completes the Trail Break.',
  'aslD.ovr.e2': 'The vehicle must exit the Location before concluding another OVR.',
  'aslD.ovr.stay': 'Staying in the Location',
  'aslD.ovr.s1':
    'To stay in an enemy AFV’s hex, the vehicle must be able to Shock/Eliminate that AFV on an Original TK/IFT DR of 5.',
  'aslD.ovr.s2':
    'Random SW Destruction for unpossessed or non-portable SW/Guns not in a Pillbox/Entrenchment, when OVRed by a fully-tracked AFV that ends its MPh in the Location.',
  'aslD.ovr.s3':
    'Concealed/HIP units are revealed if an “unbroken” vehicle (A12.1) ends its MPh in Bypass of their Location.',
  'aslD.ovr.s4':
    'All units are marked with a CC counter and bound by TPBF Target Selection Limits [EXC: vs an Unknown unit or an unarmored vehicle with no Vulnerable PRC].',
  'aslD.ovr.s5': 'Surviving units may attack in the CCPh if able.',

  'aslD.ovrFp.title': 'Resolve OVR',
  'aslD.ovrFp.formula':
    'Vs the unarmored units (incl. Vulnerable PRC) in the Location. OVR FP = Base + FT firepower + 3/2 × [usable MG (not RMG) + IFE + Passengers of CE armored HT + ½ × (Riders + non-BU Passengers not in armored HT)].',
  'aslD.ovrFp.base': 'Base',
  'aslD.ovrFp.b4': 'AFV with usable MA other than MG/FT/IFE/ATR/MTR',
  'aslD.ovrFp.b2': 'Other AFV, unarmored bulldozer',
  'aslD.ovrFp.b1': 'Unarmored vehicle, motorcycle sidecar',
  'aslD.ovrFp.add': 'Added',
  'aslD.ovrFp.ft': 'FT firepower',
  'aslD.ovrFp.mg': 'Usable MG (not RMG) + IFE + Passengers of CE armored HT',
  'aslD.ovrFp.riders': 'Riders + non-BU Passengers not in armored HT',
  'aslD.ovrFp.f1':
    'FP halved if the vehicle is Eliminated or Immobilized (incl. Shock/Stun, crew K/KIA/Break) in DFF before the OVR.',
  'aslD.ovrFp.f2': 'OVR FP halved vs a concealed target.',
  'aslD.ovrFp.f3': 'Check for Random SW Destruction on an OVR KIA (−1 drm if fully-tracked).',
  'aslD.ovrFp.f4': 'If no Personnel are in the Location, the SW/Guns there are eliminated.',
  'aslD.ovrFp.f5':
    'A Sangar and a Gun inside it are automatically eliminated if OVRed by a fully-tracked Mobile AFV, or if the OVR result is a final KIA.',
  'aslD.ovrFp.drm': 'OVR DRM',
  'aslD.ovrFp.leader': 'Armor Leader, or Passenger Leader directing Passengers',
  'aslD.ovrFp.tem': 'TEM (NA if only FT firepower is used; D7.15); Crest TEM NA (B20.92)',
  'aslD.ovrFp.smoke': 'Smoke',
  'aslD.ovrFp.open':
    'Vs Infantry/Cavalry in Open Ground (incl. Entrenchment, Emplacement, Shellhole, vehicle, Wreck, Bridge, Wall, Hedge, Bocage, Smoke)',
  'aslD.ovrFp.motion': 'Vs Motion vehicle targets and their Vulnerable PRC',

  'aslD.ovrDf.title': 'OVR Defensive Fire Options',
  'aslD.ovrDf.before': 'Before OVR',
  'aslD.ovrDf.none': 'With no OVR',
  'aslD.ovrDf.after': 'After OVR (Reaction Fire)',
  'aslD.ovrDf.nonCc': 'Non-CC RF',
  'aslD.ovrDf.ccrf': 'CC RF',
  'aslD.ovrDf.ccrfB': 'CC RF [b]',
  'aslD.ovrDf.iftA': 'IFT [a]',
  'aslD.ovrDf.iftAq': 'IFT [a,q]',
  'aslD.ovrDf.iftAe': 'IFT [a,e]',
  'aslD.ovrDf.latwCd': 'LATW [c,d]',
  'aslD.ovrDf.latwCdq': 'LATW [c,d,q]',
  'aslD.ovrDf.latwCe': 'LATW [c,e]',
  'aslD.ovrDf.gunDio': 'Gun [d,i,o]',
  'aslD.ovrDf.gunDiq': 'Gun [d,i,q]',
  'aslD.ovrDf.gunEn': 'Gun [e,n]',
  'aslD.ovrDf.unmarked': 'Unmarked',
  'aslD.ovrDf.first': 'First Fired',
  'aslD.ovrDf.finalL': 'Final/Intensive Fired [l]',
  'aslD.ovrDf.finalLm': 'Final/Intensive Fired [l,m]',
  'aslD.ovrDf.pinned': 'Pinned',
  'aslD.ovrDf.no': 'No',
  'aslD.ovrDf.noP': 'No [p]',
  'aslD.ovrDf.foot': 'Defensive Fire footnotes',
  'aslD.ovrDf.a': 'TPBF vs an unarmored vehicle and Vulnerable PRC (incl. those BU in an OT AFV).',
  'aslD.ovrDf.b':
    'PAATC (D7.21) required vs an AFV if the unit is not exempt and has not yet taken a PAATC vs this vehicle this phase. Failing this PAATC Pins the unit and prohibits Reaction Fire [EXC: footnote m]. After a CC RF attack, mark the unit and all its SW/Guns with First/Final Fire as appropriate; if the vehicle survives, mark the defender with CC to prohibit further non-CC RF attacks.',
  'aslD.ovrDf.c':
    'Includes SW ordnance and unpinned FT, MG, DC, MOL (MOL NA for Infantry marked with First/Final Fire); PF NA in SFF/FPF.',
  'aslD.ovrDf.d':
    'Vehicle target facing by the TH colored dr: 1-2 rear, 3-4 side, 5-6 front (D3.2). Underbelly Hits (D4.3) possible vs a vehicle crossing a Wall/Bocage/Dune Crest or exiting a Depression (Gully/Stream/Wadi) via a non-Depression hexside, or vs a fully-tracked AFV OVRing a Sangar.',
  'aslD.ovrDf.e':
    'Non-CC RF uses the vehicle’s rear target facing (Underbelly Hits NA). NA if the unit is marked with CC.',
  'aslD.ovrDf.f': 'TH Case D also applies. ROF, FT, MG, MOL and DC use all NA.',
  'aslD.ovrDf.g':
    'CCV reduced by 1 because the unit was marked with First/Final Fire. Ambush vs a Bypass vehicle NA.',
  'aslD.ovrDf.h':
    'Automatic Ambush vs a Bypass vehicle (A11.8) unless the Defender possesses a SW/Gun marked with First/Final Fire (D7.211).',
  'aslD.ovrDf.i':
    'TH Case E and (if applicable) TH Case A. The Gun’s CA must change to include the hexside crossed by the entering AFV, so the shot is NA if the Gun cannot do so (fixed CA from previously firing from woods/building/rubble, Pinned crew, etc.).',
  'aslD.ovrDf.j':
    'Intensive Fire (TH Case F), one shot only, then mark with No Fire. NA for No-IF/No-Fire Guns.',
  'aslD.ovrDf.k':
    'Only for squads still able to First Fire a SW without using it as SFF/FPF. LATW marked with First Fire may not fire in SFF/FPF.',
  'aslD.ovrDf.l': 'Resolved as FPF (A8.31).',
  'aslD.ovrDf.m':
    'Reaction Fire is mandatory [EXC: vs an unarmored vehicle with no PRC], even if Pinned (D7.212).',
  'aslD.ovrDf.n':
    'Must turn CA to match the vehicle’s VCA, but TH Cases A and E are NA (D7.22). NA if the Gun cannot change CA (fixed CA from previously firing from woods/building/rubble, Pinned crew, etc.).',
  'aslD.ovrDf.o':
    'OVR Prevention (C5.64) / Non-CC Reaction Fire (D7.23). The Original TH DR acts as an NMC vs its manning Infantry; if that NMC Pins or Breaks them, the TH attempt is voided (except for any malfunction result).',
  'aslD.ovrDf.p':
    'Unless marked with Final Fire or Intensive Fire and so required to Reaction Fire per footnote m.',
  'aslD.ovrDf.q': 'The attacker may declare a Gun Duel vs this type of defensive fire (C2.2401).',

  'aslD.bff.title': 'Vehicular Bounding First Fire Options',
  'aslD.bff.stopped': 'Stopped',
  'aslD.bff.moving': 'Non-Stopped [u]',
  'aslD.bff.mg': 'MG/IFE/Passengers of CE armored HT [r,s]',
  'aslD.bff.riders': 'Riders/non-BU Passengers not in armored HT [r,s,t]',
  'aslD.bff.ft': 'FT',
  'aslD.bff.full': 'Full FP',
  'aslD.bff.ord': 'Ordnance',
  'aslD.bff.o1': 'TH Case E and C-C4 as appropriate.',
  'aslD.bff.o2': 'Area Target Type NA.',
  'aslD.bff.bypass': 'BFF from Bypass',
  'aslD.bff.p1': 'Only turreted weapons pointing toward the side TCA are available.',
  'aslD.bff.p2':
    'Case A applies [EXC: a Stabilized Gun firing at an Acquired Target, or a CMG/IFE firing at the same target as last fired on (D2.321)].',
  'aslD.bff.foot': 'BFF footnotes',
  'aslD.bff.r': 'TPBF',
  'aslD.bff.s': 'Bounding Fire',
  'aslD.bff.t': 'Mounted Fire',
  'aslD.bff.u': 'Motion Fire',
} as const satisfies Catalog;
