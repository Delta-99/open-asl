import type { Catalog } from '..';

/** The English text of the full ASL charts (src/panels/aslCharts), chapter-divider set C. */
export const aslC = {
  // Row-marker notes shared by the C5/C6 lists (the divider's L, @, †, G and S markers).
  'aslC.mark.l': 'Applies to LATW.',
  'aslC.mark.s': 'NA to SW.',
  'aslC.mark.g': 'NA to non-mortar SW.',
  'aslC.mark.dag': 'NA when using the Area Target Type.',
  'aslC.mark.at': 'Applies to Aerial attacks.',
  'aslC.mark.atL': 'Applies to LATW and Aerial attacks.',
  'aslC.mark.dagL': 'NA when using the Area Target Type. Applies to LATW.',
  'aslC.mark.dagAtL': 'NA when using the Area Target Type. Applies to LATW and Aerial attacks.',
  'aslC.mark.legend':
    'A row that applies to LATW does so even when the LATW uses its own To Hit Table; one that applies to Aerial attacks also modifies aircraft attacks.',

  // C3 To Hit Table and C4.
  'aslC.c3.title': 'To Hit Table',
  'aslC.c3.targetRange': 'Target Type / Range',
  'aslC.c3.vehicle': 'Vehicle •',
  'aslC.c3.infantry': 'Infantry (Other)',
  'aslC.c3.area': 'Area (Mortar, SMOKE)',
  'aslC.c3.colours':
    'Black numbers left, red numbers right; the Area Target Type has red numbers only.',
  'aslC.c3.atrMg': '• ATR and MG counters use the black TH# unless captured.',
  'aslC.c4.title': 'C4 Gun & Ammo Basic TH# modifications',
  'aslC.c4.star': '* Weapon',
  'aslC.c4.l': 'L Weapon',
  'aslC.c4.ll': 'LL Weapon',
  'aslC.c4.smoke': 'SMOKE',
  'aslC.c4.le57': '≤ 57mm',
  'aslC.c4.le40': '≤ 40mm',
  'aslC.c4.sum': 'All are cumulative and turn the Basic TH# into the Modified TH# (C4.5).',
  'aslC.c4.beyond':
    'The ≤ 57mm and APDS/APCR modifications are −1 per 12 hexes or fraction beyond 12, so they keep growing past 60 hexes (C4.2, C4.3).',

  // C5 Firer-based DRM.
  'aslC.c5.title': 'Firer-based Hit Determination DRM',
  'aslC.c5.a': 'A. Firer outside CA, per hexspine changed',
  'aslC.c5.aNote':
    'Per hexspine: T +1/+1/+1; ST +2/+1/+1; NT +3/+1/+1; ×2 if the firer is in woods/building/rubble. NA to Bounding First Fire. NA to SW.',
  'aslC.c5.b': 'B. Fire in AFPh without entering a hex in that Player Turn',
  'aslC.c5.bNote': '+3 if in woods/building/rubble.',
  'aslC.c5.c': 'C. Bounding Firer',
  'aslC.c5.cNote': 'Case B plus: Stabilized Gun +1; T/ST +2; NT +3. Applies to LATW.',
  'aslC.c5.c1': 'C¹. Bounding First Firer, Restricted Aim (2.5–3 MP in LOS of target)',
  'aslC.c5.c2': 'C². Bounding First Firer, Limited Aim (≤ 2 MP in LOS of target)',
  'aslC.c5.c3':
    'C³. Firing LATW in AFPh / Backblast weapon from rubble or ground-level building (each)',
  'aslC.c5.c4': 'C⁴. Motion/Non-Stopped Firer',
  'aslC.c5.c4Note':
    'Stabilized Gun: Case C/C¹/C² +1. Other: Case C/C¹/C² and double the lower dr. NA when using the Area Target Type. Applies to LATW.',
  'aslC.c5.d': 'D. Pinned Firer/Spotter',
  'aslC.c5.dNote': 'Multiple ROF and Case F are NA. Applies to LATW.',
  'aslC.c5.e': 'E. Fire within hex',
  'aslC.c5.eNote':
    '×2 if in woods/building/rubble; Cases J³, J⁴, L and M are NA. NA when using the Area Target Type. NA to SW.',
  'aslC.c5.f': 'F. Intensive Fire',
  'aslC.c5.fNote':
    'B# −2. NA with Case B or D, in the AFPh, or for a stunned or pinned firer. NA to SW.',
  'aslC.c5.g': 'G. Deliberate Immobilization',
  'aslC.c5.gNote':
    'Hull Hit required. Range ≤ 6 hexes; Case N is NA. NA when using the Area Target Type. Applies to LATW.',
  'aslC.c5.h': 'H. Captured/Non-qualified Infantry',
  'aslC.c5.hNote': 'B# −2; red TH#. +4 if both apply. Applies to LATW.',
  'aslC.c5.i': 'I. Buttoned Up AFV',
  'aslC.c5.iNote': 'MA/SA only; an RST/1MT must be BU to fire its MA.',
  'aslC.c5.other': 'Other',
  'aslC.c5.overstacked': 'Overstacked: per vehicle/squad overstack',
  'aslC.c5.encircled': 'Encircled',
  'aslC.c5.cx': 'CX',
  'aslC.c5.spotted': 'Spotted Fire',
  'aslC.c5.bypassChange': 'Bypass TCA change to/through side Target Facing',
  'aslC.c5.bypassSide': 'Bypass TCA equals side Target Facing',
  'aslC.c5.bypassSideNote': 'Unless Case N applies.',
  'aslC.c5.stun': 'Stun: per Stun result',
  'aslC.c5.stunNote': 'Also G12.111, G14.33 and KGP SSR12.',
  'aslC.c5.ocean': 'Firer in Ocean during Heavy Surf, attack resolved on the IFT',
  'aslC.c5.leadership': 'Leadership',

  // C6 Target-based DRM.
  'aslC.c6.title': 'Target-based Hit Determination DRM',
  'aslC.c6.j': 'J. Moving/Motion Vehicle (C.8) or Dashing Infantry',
  'aslC.c6.j1': 'J¹. Defensive First Fire vs Moving Vehicle (≤ 3 MP in firer’s LOS)',
  'aslC.c6.j2': 'J². Defensive First Fire vs Moving Vehicle (≤ 1 MP in firer’s LOS)',
  'aslC.c6.j2Note': 'J¹ is NA. Applies to LATW.',
  'aslC.c6.j3': 'J³. FFNAM',
  'aslC.c6.j4': 'J⁴. FFMO',
  'aslC.c6.j34Note': 'Case J is NA. Applies to LATW and Aerial attacks.',
  'aslC.c6.k': 'K. vs Concealed Target (or Area Fire; C.4)',
  'aslC.c6.l': 'L. Point Blank Range',
  'aslC.c6.lNote':
    'Two-hex range: −1. NA vs a Non-Stopped/Motion target or by such a firer. NA when using the Area Target Type.',
  'aslC.c6.m': 'M. Bore Sighted Location',
  'aslC.c6.mNote': 'Case N and Case E are NA.',
  'aslC.c6.n': 'N. Acquired Target',
  'aslC.c6.nNote': 'NA with Case G. NA to non-mortar SW.',
  'aslC.c6.o': 'O. Target using Hazardous Movement',
  'aslC.c6.oNote': 'All Case J are NA. Applies to LATW and Aerial attacks.',
  'aslC.c6.p': 'P. Target Size Modifier',
  'aslC.c6.pNote': 'Per Vehicle/Gun Target counter. Applies to LATW and Aerial attacks.',
  'aslC.c6.q': 'Q. TEM',
  'aslC.c6.r': 'R. LOS/LV Hindrance',
  'aslC.c6.overstacked': 'vs Overstacked Personnel: per overstacked squad',
  'aslC.c6.motorcyclist': 'vs Motorcyclist',
  'aslC.c6.cavalry': 'vs Cavalry',
  'aslC.c6.cliff': 'Aerial attack vs Upper-Cliff-cave or its contents',
  'aslC.c6.cliffNote': 'Height above Base/Crest Level. Applies to Aerial attacks.',
  'aslC.c6.wading': 'vs Wading Vehicle',
  'aslC.c6.ocean': 'Target in Ocean during Heavy Surf, attack resolved on the IFT',
  'aslC.v.acq': 'Counter',
  'aslC.v.tem': 'TEM',
  'aslC.v.hindrance': 'Hindrance',
  'aslC.v.height': 'Height',
  'aslC.v.caseA': 'Case A',

  // C3.6-C3.9.
  'aslC.c36.title': 'Improbable Hits',
  'aslC.c36.lead': 'On an Original TH DR of 2, roll a subsequent dr:',
  'aslC.c36.turret': 'Turret',
  'aslC.c36.hull': 'Hull',
  'aslC.c36.miss': 'Miss',
  'aslC.c37.title': 'Critical Hits',
  'aslC.c37.areaVehicle': 'Area/Vehicle Target Type:',
  'aslC.c37.areaVehicleText': 'Original TH DR of 2. NA for Deliberate Immobilization or MG TK.',
  'aslC.c37.infantry': 'Infantry Target Type:',
  'aslC.c37.infantryText':
    'Final TH DR < half the Modified TH#, or a TH DR of 2 and a subsequent dr of 1 or ≤ half the Modified TH#.',
  'aslC.c37.ffe': 'FFE:',
  'aslC.c37.ffeText': 'Original IFT DR of 2.',
  'aslC.c38.title': 'Multiple Hits',
  'aslC.c38.text':
    'Gun ≤ 40mm, or with U.S./British/Russian Multi-Applicable Vehicle Note R or Chinese Vehicle Note 7: any non-Critical Hit TH DR of doubles gives a choice of two resolution DR.',
  'aslC.c39.title': 'Location of Vehicular Hit',
  'aslC.c39.turret': 'Turret Hit:',
  'aslC.c39.turretText': 'TH DR coloured dr < white dr.',
  'aslC.c39.hull': 'Hull Hit:',
  'aslC.c39.hullText': 'TH DR coloured dr ≥ white dr.',

  // C2 cards.
  'aslC.c25.title': 'Conditional ROF',
  'aslC.c25.text':
    'A non-vehicular NT Gun lowers its ROF by 1 for its next shot in the same phase after a CA change.',
  'aslC.c25.exc': 'EXC: 76–82mm Mortar.',
  'aslC.c26.title': 'Gun Elevation/Depression',
  'aslC.c26.text':
    'Range must be ≥ the elevation difference, unless the Gun is AA capable or a MTR.',
  'aslC.c221.title': 'Gun Size',
  'aslC.c221.over': 'Overscore:',
  'aslC.c221.overText': 'AP NA.',
  'aslC.c221.under': 'Underscore:',
  'aslC.c221.underText': 'HE NA.',
  'aslC.lowered.title': 'Lowered ROF',
  'aslC.lowered.ife': 'IFE',
  'aslC.lowered.captured': 'Captured/non-Qualified Use',
  'aslC.lowered.conditional': 'Conditional ROF',
  'aslC.lowered.spotted': 'Spotted Mortar Fire',
  'aslC.lowered.h9': 'Using H#[9]',
  'aslC.lost.title': 'Lost ROF',
  'aslC.lost.residual': 'Placement of Residual FP',
  'aslC.lost.areaTarget': 'Non-Mortar using the Area Target Type',
  'aslC.lost.afph': 'Non-Opportunity Fire in AFPh',
  'aslC.lost.pinned': 'Pinned',
  'aslC.lost.subsequent': 'Subsequent First Fire',
  'aslC.lost.zeroRof': '0 ROF Gun using Conditional ROF; place an Intensive Fire counter',

  // C6.5 Acquisition loss.
  'aslC.c65.title': 'Acquisition Loss',
  'aslC.c65.lead': 'A Gun’s Acquired Target counter is removed if:',
  'aslC.c65.leaves':
    'the Gun leaves its hex, or uses Bounding First Fire vs its already-acquired target [EXC: Gyrostabilizer; C6.55];',
  'aslC.c65.ca':
    'the Gun changes its CA without firing on its already-acquired target during the current phase;',
  'aslC.c65.other':
    'the Gun (or its CMG, unless in a separate turret) fires at a different target;',
  'aslC.c65.malf': 'the Gun malfunctions, fires SMOKE or Canister, or uses IFE;',
  'aslC.c65.crew':
    'the Gun’s manning Infantry becomes broken, stunned or shocked, or fires inherent FP/SW;',
  'aslC.c65.los': 'the target is no longer in the Gun’s LOS (see also C6.15).',
  'aslC.c65.areaLead': 'An Area Target Acquired counter (only) is also removed if:',
  'aslC.c65.stab':
    'a Stabilized Gun declares Bounding First Fire vs its already-acquired hex without having lost LOS to it; a ½" Acquired Target counter replaces it before the attack;',
  'aslC.c65.follow': 'it cannot follow a unit that enters a new hex; that unit must be reacquired.',

  // C8.
  'aslC.c84.title': 'Canister FP',
  'aslC.c84.size': 'Gun Size',
  'aslC.c84.fp': 'IFT FP',
  'aslC.c831.title': 'HE Equivalency',
  'aslC.c831.other': 'Other Ordnance',
  'aslC.c831.otherText': 'IFT column to the left of the Gun’s normal HE FP',
  'aslC.c831.n1':
    'No AP-type attack can leave Residual FP. An ATR can use AP HE Equivalency only if it is 20mm.',
  'aslC.c831.n2': 'Includes all APCR/APDS/ATR, but not MG (including 12.7mm and 15mm).',
  'aslC.c831.n3': 'As used by German 37mm AT and AA Guns.',
  'aslC.c831.n4': 'PF/PFk/H#[9] cannot leave Residual FP.',

  // C10.3 Manhandling.
  'aslC.c103.title': 'Gun Manhandling Number modifications',
  'aslC.c103.lead':
    'Pushed by a Good Order crew at double its normal MF cost; the Gun moves into each hex it attempts to enter on a Final DR ≤ its M#.',
  'aslC.c103.x': 'x is the positive TEM of the hexside crossed plus that of the hex entered',
  'aslC.c103.xNote': 'LOS Hindrance, SMOKE, Height Advantage and FFMO/FFNAM are NA.',
  'aslC.c103.y': 'y is the pushing unit’s MF expenditure for the hex entered',
  'aslC.c103.mud': 'Pushing into/from mud or deep snow',
  'aslC.c103.extra': 'Per extra pushing Crew/HS (−2 per squad)',
  'aslC.c103.extraNote': 'Maximum DRM −4.',
  'aslC.c103.road': 'Crossing a road hexside, except in mud/deep snow',
  'aslC.c103.lowAmmo': 'Low Ammo counter placed on Gun prior to DR',
  'aslC.c103.labor': 'Per Labor Status',
  'aslC.c103.fail': 'move fails.',
  'aslC.c103.stop': 'move succeeds; no further movement allowed.',
  'aslC.c103.go': 'move succeeds; may continue moving.',

  // C11.6 Gun destruction.
  'aslC.c116.title': 'Gun Destruction Table',
  'aslC.c116.result': 'Result',
  'aslC.c116.ordnance': 'Ordnance/Bomb/OBA',
  'aslC.c116.mg': 'MG/IFE/Small Arms/FT²/MOL²/OVR',
  'aslC.c116.kia': '≤ Final⁴ KIA',
  'aslC.c116.k': '= Final⁴ K',
  'aslC.c116.random': 'Random SW/Gun Dest',
  'aslC.c116.elim': 'Gun and manning Infantry are eliminated.',
  'aslC.c116.malf': 'Gun is malfunctioned; manning Infantry suffers Casualty Reduction.',
  'aslC.c116.randomText': 'Check for Random SW/Gun Destruction (A9.74).',
  'aslC.c116.n1':
    'In tow or being (un)hooked, a Gun can only be destroyed if its vehicle is Eliminated (C10.1–.12).',
  'aslC.c116.n2': 'Gunshield is NA to an FT/MOL-only attack (C11.51).',
  'aslC.c116.n3':
    'If Personnel are in the Location, unpossessed Guns check for Random SW/Gun Destruction if a KIA is achieved via Indirect Fire.',
  'aslC.c116.n4': 'Before the Gunshield DRM is applied (C11.4).',
  'aslC.c116.n5': 'K result = Elim if AP was fired (C11.52).',

  // C.1-C.9.
  'aslC.basics.title': 'Ordnance definitions',
  'aslC.basics.c1': 'Indirect Fire',
  'aslC.basics.c1Text':
    'Onboard ordnance uses Direct Fire To Hit procedures (or IFE if capable). Indirect Fire references cover OBA and mortars, but onboard mortars roll on the To Hit Table like Direct Fire; onboard ordnance never uses the SR/FFE process.',
  'aslC.basics.c2': 'Ordnance',
  'aslC.basics.c2Text':
    'A weapon that must secure a hit on a To Hit Table before resolving it on the IFT or To Kill Table. A Gun using IFE is not ordnance while doing so (C2.29).',
  'aslC.basics.c3': 'To Hit/Effects DRM',
  'aslC.basics.c3Text':
    'No TEM, Hindrance or other DRM affects both the To Hit DR and the Effects DR [EXC: CH; C3.71].',
  'aslC.basics.c4': 'Ordnance Area Fire',
  'aslC.basics.c4Text':
    'Never halves a hit’s FP. Area Fire from the target’s status uses Case K; AFPh fire uses Case B/C; an AFPh shot vs a concealed target uses B/C plus K; Area Fire from the firer’s status (Pinned, LATW in shallow stream) uses Case D. See also C3.53.',
  'aslC.basics.c5': 'Vertex Aiming Point',
  'aslC.basics.c5Text':
    'Fire traced to a vertex (a Snap Shot to a whole hexside; A8.15): range is to the hex containing the target, not a closer hex sharing the vertex (C.5A); a CA-limited firer needs that hex wholly in its CA (C.5B). That hex holds the obstacle bypassed, or is the hex the target would stay in if affected (Snap Shot, Rowhouse Bypass B23.71, Underbelly Hit D4.3), or the lower side of a cliff hexside being Climbed (B11.42) (C.5C).',
  'aslC.basics.c6': 'HE use on IFT',
  'aslC.basics.c6Text':
    'A Gun or OBA firing HE uses the highest FP column whose Minimum Gun Caliber Size is ≤ its own: 100mm or 105mm (or 100+mm OBA) the 20 FP column, 90mm (or 80+mm OBA) the 16.',
  'aslC.basics.c7': 'Heavy Payload',
  'aslC.basics.c7Text':
    'An OBA or bomb hit ≥ 250mm uses the 36 FP column, −1 DRM per 50mm beyond 200mm (FRD); halved, the 16 FP column with half that DRM (FRD). A CH giving > 36 FP uses the 36+ column, −1 DRM per whole 8 FP beyond 36. Never for a FG. Rubble (B24) and pillbox elimination use the DR after the bonus DRM [EXC: CH; C3.73].',
  'aslC.basics.c8': 'Moving Vehicular Target',
  'aslC.basics.c8Text':
    'Moving for To Hit/Effects only if this Player Turn it entered a new hex, used VBM (D2.3) or began its MPh in Motion (D2.4), or is in Motion; a Stopped vehicle too after any of the first three. Other MP use (loading, Bog removal, VCA change) alone does not make it moving, though it allows Defensive First Fire.',
  'aslC.basics.c9': 'Undeclared Target Type',
  'aslC.basics.c9Text':
    'A To Hit DR made without naming a Target Type uses the topmost one legal vs that hex: Vehicle, then Infantry, then Area.',
} as const satisfies Catalog;
