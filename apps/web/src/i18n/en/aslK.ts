import type { Catalog } from '..';

/** The English text of the full ASL charts (src/panels/aslCharts), chapter-divider set K. */
export const aslK = {
  // Shared table words.
  'aslK.armored': 'Armored target',
  'aslK.basicTk': 'Basic TK#',
  'aslK.finalTk': 'Final TK#',
  'aslK.gunSize': 'Gun size',
  'aslK.modRange': 'Modification / Range',
  'aslK.caseD': 'Case D TK# change',
  'aslK.na': 'NA.',

  // Nationality colours of the Gun-size listings.
  'aslK.nat.italian': 'Italian.',
  'aslK.nat.grant': 'Grant Gun.',
  'aslK.nat.british88': 'British 88 (25 pdr).',
  'aslK.nat.australian88': 'Australian 88* (Baby 25 pdr).',
  'aslK.nat.japanese75': 'Japanese 75* Year-38 Type.',
  'aslK.nat.russianJapanese': 'Russian/Japanese.',
  'aslK.nat.russian': 'Russian.',
  'aslK.nat.us': 'U.S.',

  // C7.31 AP To Kill Table.
  'aslK.ap.title': 'AP To Kill Table',
  'aslK.ap.at': 'Must be within Normal Range and not firing halved FP.',
  'aslK.ap.f': 'Fighter MG armament, by year.',
  'aslK.ap.cal50': '.50 Cal MG.',
  'aslK.ap.atrRed':
    'Red ATR (TK 6): Russian, Finnish, Japanese, and Allied & Axis Minor/Italian 20L ATRs only; any other ATR uses TK 5.',
  'aslK.ap.unarmored': 'Unarmored target: Final TK# (double if Critical Hit)',
  'aslK.ap.vehicleLine': '★ Vehicle line on the IFT',

  // C7.32 APCR/APDS To Kill Table.
  'aslK.apcr.title': 'APCR/APDS To Kill Table',
  'aslK.apcr.d': 'A D before the Gun size: APDS, using the APDS Case D row.',
  'aslK.apcr.underscore': 'Underscored on the counter: HE NA.',
  'aslK.apcr.unarmored': 'Unarmored target: use the AP To Kill Table.',

  // C7.33 HEAT To Kill Table.
  'aslK.heat.title': 'HEAT To Kill Table',
  'aslK.heat.dates':
    'Barrel length is not listed: the Basic TK# applies to any Gun of that caliber able to fire HEAT (H# on the counter). Dates: first availability of PFk, PSK and PF.',
  'aslK.heat.unarmoredLead': 'Unarmored target:',
  'aslK.heat.unarmored': 'Final TK# 11 (22 if Critical Hit).',
  'aslK.heat.pfRangeLead': 'PF range:',
  'aslK.heat.pfRange': 'Aug 43+: 1; June 44+: 2; 45+: 3 (Germans only); Finns: 1. PFk range: 1.',

  // C7.34 HE and Flame To Kill Table.
  'aslK.he.title': 'HE and Flame To Kill Table',
  'aslK.he.noMortars':
    'No mortars. Use the highest caliber column not above the Gun\u2019s caliber.',
  'aslK.he.armored': 'Armored target: Basic TK#',
  'aslK.he.unarmored': 'Unarmored target: Final TK# ¹',
  'aslK.he.vehicleIft': '★ Vehicle line on the IFT',
  'aslK.he.afNa': 'The target\u2019s AF is NA.',
  'aslK.he.caseD': 'NA [EXC: FT].',
  'aslK.he.n1': 'Double if Critical Hit [EXC: DC, FT, MOL].',
  'aslK.he.n234':
    'The only TK# modifiers are +1 if Rear Target Facing, and those in the note below.',
  'aslK.he.n2': 'Half if at Long Range; +1 if CE and +2 if OT. DRM: see C7.344.',
  'aslK.he.n3': '+1 if CE CT or +2 if OT; −2 vs a Moving Target; +1/+2 for Elevation Advantage.',
  'aslK.he.n4': '+1 if OT; double if Critical Hit.',

  // C7.2 / C7.11.
  'aslK.mod.title': 'Obtaining Modified TK#',
  'aslK.mod.sub': 'Basic TK# modifications',
  'aslK.mod.a': 'Rear Target Facing: +1 to the Basic TK#.',
  'aslK.mod.b': 'Aerial/DC/MOL Elevation Advantage: Basic TK# +1; +2 if OT.',
  'aslK.mod.c': 'Critical Hit: Basic TK# × 2.',
  'aslK.mod.d': 'Range: AP, APCR/APDS and FT only.',
  'aslK.final.title': 'Obtaining Final TK#',
  'aslK.final.sub': 'Armor Factor (AF)',
  'aslK.final.aerial': 'Aerial AF',
  'aslK.final.star': '* Not for an AFV vs Mines if any of its hull AF is 0.',
  'aslK.final.subtract': 'Subtract the AF from the Modified TK# to get the Final TK#.',
  'aslK.final.aerialNote':
    'Aerial AF: used vs an Aircraft or Underbelly Hit, and as the A-T Mine DRM (B28.52).',

  // D3.2 Target Facing.
  'aslK.facing.title': 'Target Facing',
  'aslK.facing.lead': 'When fire originates in the same hex (Case E; C5.5):',
  'aslK.facing.facing': 'Target Facing',
  'aslK.facing.colored': 'TH DR colored dr',
  'aslK.facing.rear': 'Rear Target Facing',
  'aslK.facing.side': 'Side Target Facing',
  'aslK.facing.front': 'Front Target Facing',

  // C1.55 Indirect Fire vs AFV.
  'aslK.c155.title': 'Indirect Fire vs AFV IFT DRM',
  'aslK.c155.af4': 'All AF ≤ 4',
  'aslK.c155.ot': 'OT AFV',
  'aslK.c155.af8': 'All AF ≥ 8',

  // C7.35 Dud, D4.3 Underbelly Hit.
  'aslK.dud.title': 'Dud',
  'aslK.dud.text': 'Any Original 12 TK DR has no effect.',
  'aslK.underbelly.title': 'Underbelly Hit',
  'aslK.underbelly.text': 'A Turret Hit becomes a hull bottom hit; use the Aerial AF.',

  // C7.346 DC Placement vs AFV.
  'aslK.dc.title': 'DC Placement vs AFV DR',
  'aslK.dc.dr': 'Placement DR',
  'aslK.dc.result': 'Result',
  'aslK.dc.aerial': 'Use the Aerial AF',
  'aslK.dc.af': 'Use the AF',
  'aslK.dc.collateral': 'Specific Collateral Attack only *',
  'aslK.dc.area': 'Area Fire attack vs non-armored units only',
  'aslK.dc.star': '* Requires a new Effects DR.',
  'aslK.dc.drm': 'DRM',
  'aslK.dc.moving': 'Motion/Non-Stopped AFV, or concealed target',
  'aslK.dc.thrown': 'Thrown DC (+3 if Thrown from a Non-Stopped/Motion Conveyance)',
  'aslK.dc.cx': 'CX',
  'aslK.dc.front': 'Placed/Thrown through the hull front Target Facing',
  'aslK.dc.ce': 'AFV target is CE',
  'aslK.dc.afph': 'Thrown in the AFPh (not as Opportunity Fire)',
  'aslK.dc.rear': 'Placed/Thrown through the hull rear Target Facing',
  'aslK.dc.immobile': 'Immobile or OT AFV target (each)',
  'aslK.dc.bypass': 'Vehicle target is in Bypass in the same hex',
  'aslK.dc.elevation': 'Elevation Advantage Case B, as applicable',

  // Destruction tables.
  'aslK.uvd.title': 'Unarmored Vehicle Destruction Table',
  'aslK.uvd.dr': 'Final Effects DR',
  'aslK.uvd.bomb': 'Bomb/Ordnance Direct Fire',
  'aslK.uvd.ft': 'FT/MOL',
  'aslK.uvd.ap': 'A-P Mine/Non-Ordnance/Indirect Fire/DC',
  'aslK.uvd.at': 'A-T Mine ¹',
  'aslK.uvd.half': '≤ half',
  'aslK.uvd.lt': '<',
  'aslK.uvd.eq': '=',
  'aslK.uvd.compare':
    'Compare the Final Effects DR with: the TK# (Bomb/Ordnance Direct Fire); the IFT # on the ★ Vehicle line (FT/MOL, A-P Mine/Non-Ordnance/Indirect Fire/DC); the 1KIA DR (A-T Mine); the CCV (CC).',
  'aslK.uvd.n1': 'A result above KIA eliminates the vehicle.',
  'aslK.afv.title': 'AFV Destruction Table',
  'aslK.afv.bomb': 'Bomb/Direct Fire ᶜ',
  'aslK.afv.indirect': 'Indirect Fire ᴱ',
  'aslK.afv.ap': 'A-P Mines ᴳ',
  'aslK.afv.at': 'A-T Mines ᴳ',
  'aslK.afv.half': 'ᴬ ≤ half',
  'aslK.afv.lt': 'ᴬ <',
  'aslK.afv.eq': '=',
  'aslK.afv.he': 'HE: 1 > Final TK# / K',
  'aslK.afv.nonHe': 'Non-HE ᴮ: 1 > Final TK#',
  'aslK.afv.compare':
    'Compare the Final Effects DR with: the TK# (Bomb/Direct Fire, DC, FT/MOL, MG); the DR needed for a K result on the IFT (Indirect Fire); the DR needed for a 1KIA (Mines); the CCV (CC).',
  'aslK.afv.nA':
    '−1 DRM to the Final To Kill DR for the Burning Wreck determination (only) if the AFV has a red CS#.',
  'aslK.afv.nB': 'Includes HEAT.',
  'aslK.afv.nC': 'Includes Aerial Fire.',
  'aslK.afv.nD': 'Requires a Position DR.',
  'aslK.afv.nE': 'Use the Original IFT DR for the Hit Location.',
  'aslK.afv.nF': 'Includes 12.7mm and 15mm, and Aerial Fire.',
  'aslK.afv.nG': 'If the AFV\u2019s lowest hull AF is 0, treat it as an unarmored vehicle.',
  'aslK.afv.nK': 'The DR required for a K result on the IFT.',
  'aslK.afv.n1kia': 'The DR required for a 1KIA result on the IFT.',
  'aslK.afv.nHT': 'Im on a Hull Hit; Sh on a Turret Hit.',

  // Offboard Artillery Firepower Chart.
  'aslK.obaFp.title': 'Offboard Artillery Firepower Chart',
  'aslK.obaFp.caliber': 'Gun caliber size',
  'aslK.obaFp.conc': 'HE Concentration (100%)',
  'aslK.obaFp.ch': 'Critical Hit (doubled)',
  'aslK.obaFp.harass': 'Harassing Fire (33%)',
  'aslK.obaFp.barrage': 'Barrage (one column to the left)',
  'aslK.obaFp.noba': 'NOBA \u201cLOF\u201d hexes (50%)',
  'aslK.obaFp.note':
    'Harassing Fire and Barrage are NA for NOBA and U.S. 60mm mortars. Brackets: U.S. 60mm mortars.',

  // C1 Offboard Artillery Player Aid: Radio Contact, Battery Access, Accuracy.
  'aslK.radio.title': 'Radio Contact',
  'aslK.radio.text':
    'Made by the Observer at the start of any friendly PFPh or DFPh: a DR ≤ the Radio Contact value on the radio/field phone counter achieves Radio Contact.',
  'aslK.radio.offboard': 'Radio Contact is automatic for an Offboard (non-Aerial) Observer.',
  'aslK.radio.observer':
    'Onboard Observer: any Good Order leader with a functioning radio or field phone, or an OP tank (H1.46) or Observation Plane (E7.6).',
  'aslK.radio.maint': 'Currently has Radio Contact (Maintenance)',
  'aslK.radio.mortar': 'Maintenance of 70+mm/80+mm battalion mortar OBA',
  'aslK.radio.pto': 'PTO radio (not a field phone or Observation Plane)',
  'aslK.access.title': 'Attempt Battery Access',
  'aslK.access.draw':
    'Draw one chit from your OBA Draw Pile and remove it permanently [EXC: NOBA or IR]. A black chit gains Access.',
  'aslK.access.pile':
    'Each battery\u2019s Draw Pile is assembled before play: the OBA Access column of the National Capabilities Chart (Chapter A./G. divider) gives its black and red chits; NOBA always has 5 black/2 red. A battery may also receive:',
  'aslK.access.preReg': 'Black chit if Pre-Registered',
  'aslK.access.plentiful': 'Black chit if Plentiful Ammunition',
  'aslK.access.scarce': 'Red chit if Scarce Ammunition',
  'aslK.access.f': 'Observation Plane: see note f.',
  'aslK.acc.title': 'Accuracy dr',
  'aslK.acc.accurate': 'Accurate if dr',
  'aslK.acc.preReg': 'Pre-Registered hex',
  'aslK.acc.gba': 'German, British or American onboard Observers, and any Shore Fire-Control Party',
  'aslK.acc.others': 'All others',
  'aslK.acc.drm': 'Die roll modifiers',
  'aslK.acc.sr712': 'SR corrected 7-12 hexes',
  'aslK.acc.sr1318': 'SR corrected 13-18 hexes',
  'aslK.acc.hindrance':
    'Cumulative Hindrance of SMOKE in the Observer\u2019s hex and of Hindrances along the LOF from Observer to AR',
  'aslK.acc.hindranceExc': 'EXC: Hindrance drm are NA when the AR is in a Pre-Registered hex.',
  'aslK.acc.shipboard': 'Shipboard Observer',
  'aslK.acc.surf': 'NOBA in Heavy Surf',
  'aslK.acc.mandatory': 'Accuracy is NA if the Correction was mandatory.',

  // Contact and Access flowchart.
  'aslK.ca.title': 'Contact and Access',
  'aslK.ca.s1': 'Is Radio Contact established or maintained? Yes: step 2. No: step 5.',
  'aslK.ca.s2': 'Is a SR or FFE:2 on board? Yes: go to the SR (B) or FFE:2 procedure. No: step 3.',
  'aslK.ca.s3': 'Chit draw (for IR, see the IR procedure). Red: No Access (note b). Black: step 4.',
  'aslK.ca.s4':
    'Is a non-NOBA FFE:C on board? Yes: go to the FFE:C procedure. No: go to A (remove any SR or FFE:C and place an AR).',
  'aslK.ca.s5':
    'No Radio Contact: is a SR or FFE:2 on board? No: end OBA actions for this module for this turn (Access lost). Yes: step 6.',
  'aslK.ca.s6':
    'Is this absence of Contact voluntary? Yes: Access lost; remove the counters. No: step 7.',
  'aslK.ca.s7':
    'A SR stays (Access kept). A FFE:2 is resolved and flipped to FFE:C, which is removed at the end of the next RPh (Access expired).',

  // A: Artillery Request and Spotting Round placement.
  'aslK.ar.title': 'Artillery Request (AR) and Spotting Round (SR) placement',
  'aslK.ar.lead': 'A: remove any SR or FFE:C and place an AR (note r).',
  'aslK.ar.s1':
    'Does the Observer have LOS to a Location (note a) in the AR hex? No: Access lost; remove the AR. Yes: step A2.',
  'aslK.ar.s2':
    'If enemy units are in or adjacent to the AR hex, are all of them unknown (note d) to the Observer? Yes: extra chit draw (note c); red: Access lost, remove the AR; black: step A3. No: step A3.',
  'aslK.ar.s3':
    'Is the AR in a Pre-Registered hex of its battery (or directed by a Shipboard Observer), and do you wish to place a FFE:1 (note g)? Yes: step A5. No: step A4.',
  'aslK.ar.s4':
    'Place a SR in the AR hex and make an Accuracy dr; if not accurate, make a Direction/Extent of Error DR (note e). The SR is in place (note r; Access kept).',
  'aslK.ar.s5':
    'Place a FFE:1 in the AR hex, announce the type of Fire Mission and make an Accuracy dr; if not accurate, make a Direction/Extent of Error DR (note e). Resolve the FFE:1 and replace it with a FFE:2 (Access kept).',

  // B: Converting and/or Correcting a SR.
  'aslK.sr.title': 'Converting and/or Correcting a SR',
  'aslK.sr.lead': 'The Observer has Radio Contact, Battery Access and a SR counter on board.',
  'aslK.sr.s1': 'Do you wish to Cancel your SR? Yes: go to A. No: step B2.',
  'aslK.sr.s2':
    'Does the Observer have LOS to the Blast Height? Yes: step B3. No: Correction is mandatory unless the SR is Cancelled; Cancel: go to A; Correct: step B6.',
  'aslK.sr.s3': 'Do you wish to move (Correct) the SR? Yes: step B5. No: step B4.',
  'aslK.sr.s4':
    'Do you wish to Convert the SR in place? No: the SR is in place (Access kept). Yes: step B9.',
  'aslK.sr.s5':
    'Convert the SR to FFE:1 after Correction, or only Correct it? Conversion is NA if a FFE:C is on board. To Convert, announce aloud that you will Convert the SR to a FFE:1.',
  'aslK.sr.s6': 'Place an AR within 18 hexes of the SR hex, not in the SR hex (note r).',
  'aslK.sr.s7':
    'Does the Observer have LOS to a Location (note a) in the AR hex? No: remove the AR (Access kept). Yes: if enemy units are in or adjacent to the AR hex and all are unknown (note d) to the Observer, make an extra chit draw (note c); red: Access lost, remove the AR/SR.',
  'aslK.sr.s8':
    'Place the SR in the AR hex and make an Accuracy dr; if not accurate, make a Direction/Extent of Error DR, its maximum Extent being the distance of the Correction divided by 3, FRU (note e).',
  'aslK.sr.s9':
    'The SR is in place and the action ends (Access kept), unless you declared that the SR would Convert to FFE:1: then continue (note r).',
  'aslK.sr.s10':
    'Does the Observer have LOS to the Base Level of the SR hex, or else LOS to its Blast Height and to a Known (note d) enemy unit in or adjacent to the SR\u2019s hex? No: the SR remains unconverted (Access kept). Yes: step B11.',
  'aslK.sr.s11':
    'If enemy units are in or adjacent to the SR hex and all are unknown (note d) to the Observer, make an extra chit draw (note c); red: Access lost, remove the SR. Otherwise Convert to FFE:1, resolve it and replace it with a FFE:2 (Access kept).',

  // FFE:2 Correction and Fire.
  'aslK.ffe2.title': 'FFE:2 Correction and Fire',
  'aslK.ffe2.lead': 'The Observer has Radio Contact, Battery Access and a FFE:2 counter on board.',
  'aslK.ffe2.s1': 'Do you wish to Cancel your FFE:2? Yes: Access lost; remove the FFE. No: step 2.',
  'aslK.ffe2.s2':
    'Disregarding SMOKE, does the Observer have LOS to the Base Level of the FFE hex? If not, does he have LOS (disregarding SMOKE) to the Blast Height and to a Location in or adjacent to the FFE hex that does or did contain a Known (note d) enemy unit during this FFE\u2019s current Fire Mission? Yes: step 3. No: step 4.',
  'aslK.ffe2.s3':
    'Do you wish to move (Correct) the FFE:2 (note h)? No: resolve the FFE:2 and flip it to FFE:C (Access expired; the FFE:C stays on board for the next OBA action). Yes: step 4.',
  'aslK.ffe2.s4': 'Does the Observer have LOS to the Blast Height? Yes: step 6. No: step 5.',
  'aslK.ffe2.s5':
    'You must Correct the FFE:2 (mandatory Correction) or Cancel the Fire Mission. Cancel: Access lost; remove the FFE. Correct: step 6.',
  'aslK.ffe2.s6': 'Place an AR within 3 hexes of the FFE:2 (notes i, r).',
  'aslK.ffe2.s7':
    'Does the Observer have LOS to a Location (note a) in the AR hex? No: remove the AR; at the opponent\u2019s option, Cancel the Fire Mission (Access lost) or resolve the FFE:2 in place and flip it to FFE:C (Access expired). Yes: step 8.',
  'aslK.ffe2.s8':
    'If enemy units are in or adjacent to the AR hex, are all of them unknown (note d) to the Observer? Yes: extra chit draw (note c); red: Access lost, remove the FFE; black: step 9. No: step 9.',
  'aslK.ffe2.s9':
    'Place the FFE:2 in the AR hex and make an Accuracy dr; if not accurate, make a Direction/Extent of Error DR: the maximum Extent of Error for a FFE:2 Correction is one hex unless the Correction is mandatory. Resolve the FFE:2 and flip it to FFE:C (Access expired; the FFE:C stays on board for the next OBA action).',

  // FFE:C Procedures.
  'aslK.ffec.title': 'FFE:C Procedures',
  'aslK.ffec.lead': 'The Observer has Radio Contact, Battery Access and a FFE:C counter on board.',
  'aslK.ffec.s1':
    'Did the Observer have LOS to the FFE\u2019s Blast Height during the current phase before achieving Access? No: go to A. Yes: step 2.',
  'aslK.ffec.s2':
    'Do you desire to Convert to FFE:1 in the hex? Yes: step 3. No: do you desire an AR or a SR? AR: go to A; SR: go to B.',
  'aslK.ffec.s3':
    'Does the Observer have LOS to the Base Level of the FFE:C hex? Yes: step 5. No: step 4.',
  'aslK.ffec.s4':
    'Does the Observer have LOS to any Location (note a) in or adjacent to its hex that contains a Known (to him) enemy unit? Yes: step 5. No: you may not Convert the FFE:C to a FFE:1; Convert it to a SR (go to B) or place an AR (go to A).',
  'aslK.ffec.s5':
    'If enemy units are in or adjacent to the FFE:C hex, are all of them unknown (note d) to the Observer? Yes: extra chit draw (note c); red: Access lost, remove the FFE:C; black: step 6. No: step 6.',
  'aslK.ffec.s6':
    'Convert the FFE:C to FFE:1, resolve it and replace it with a FFE:2 (Access kept).',

  // Illuminating Rounds with OBA.
  'aslK.ir.title': 'Firing Illuminating Rounds (IR) with OBA',
  'aslK.ir.lead': 'The Observer has Radio Contact and Battery Access (note z).',
  'aslK.ir.s1':
    'Does the Observer have LOS to a Gunflash and/or Known enemy unit, and desire a halved Extent of Error? Yes: place the IR in the target hex or along the Observer\u2019s LOS to it, and make a Random Direction DR with the white Extent of Error dr halved. No: place the IR in any hex exactly six (or a multiple of six) hexes from the Observer and make a Random Direction DR.',
  'aslK.ir.s2':
    'Was Access obtained this Player Turn? Yes: the IR is removed at the end of the CCPh; place the FFE:2 counter offboard (Access kept). No: the IR is removed at the end of the CCPh; flip the FFE:2 counter to FFE:C (Access expired; removed at the end of the next RPh).',
  'aslK.ir.z': 'z: an IR Mission must be declared before drawing for Battery Access.',

  // Rocket OBA.
  'aslK.rocket.title': 'Rocket OBA',
  'aslK.rocket.lead': 'The Observer has Radio Contact and Battery Access.',
  'aslK.rocket.s1': 'Place an AR.',
  'aslK.rocket.s2':
    'Does the Observer have LOS to a Location (note a) in the AR hex? No: Access lost; remove the AR. Yes: step 3.',
  'aslK.rocket.s3':
    'If enemy units are in or adjacent to the AR hex, are all of them unknown to the Observer? Yes: extra chit draw; red: Access lost, remove the AR; black: step 4. No: step 4.',
  'aslK.rocket.s4':
    'Rocketry is inaccurate: it never gets an Accuracy dr; Error is automatic. Make a Direction/Extent of Error DR (note e). No SR is placed, and no FFE is subject to Correction. Resolve the FFE:1 and replace it with a FFE:2 (Access kept).',
  'aslK.rocket.s5':
    'With the FFE:2 on board: do you desire to Cancel it? Yes: Access lost; remove the FFE:2; the module has ended. No: step 6.',
  'aslK.rocket.s6':
    'Disregarding SMOKE, does the Observer have LOS to the Base Level of the FFE hex, or else LOS (disregarding SMOKE) to a Location in or adjacent to the FFE hex that does or did contain a Known (note d) enemy unit during this FFE\u2019s current Fire Mission? No: Access lost; remove the FFE:2; the module has ended. Yes: resolve the FFE:2 and flip it to FFE:C, removed at the end of the next RPh when the module ends.',

  // Player Aid notes.
  'aslK.obaNotes.title': 'Offboard Artillery Player Aid notes',
  'aslK.obaNotes.a': 'Location here always means a non-Aerial Location.',
  'aslK.obaNotes.b':
    'If this is the second \u201cpermanently\u201d removed red chit, Battery Access is lost for the rest of the scenario.',
  'aslK.obaNotes.c':
    'These extra chits, drawn when all enemy units in or adjacent to the AR/SR/FFE placement hex are unknown to the Observer, are not \u201cpermanently\u201d removed from the Draw Pile.',
  'aslK.obaNotes.d':
    'A Known enemy unit is an unconcealed enemy unit the Observer has LOS to. Concealed units in non-Concealment Terrain [EXC: night, Winter Camouflage] and in the Observer\u2019s LOS are always Known to him for his OBA actions.',
  'aslK.obaNotes.e':
    'The Extent of Error dr is halved (FRU) in a Pre-Registered hex or when directed by a Shipboard Observer; it is always full if the Correction is mandatory.',
  'aslK.obaNotes.f':
    'An Observation Plane must first have passed a Sighting TC against a target in the planned seven-hex Blast Area of a hypothetical Concentration since Access was last gained. If the target is HIP/Concealed, an extra black chit draw is also needed when the Sighting TC is passed.',
  'aslK.obaNotes.g': 'You must choose FFE:1 if a Barrage is desired.',
  'aslK.obaNotes.h': 'A Barrage FFE:2 already in a Pre-Registered hex cannot be Corrected.',
  'aslK.obaNotes.i':
    'A Barrage AR may be placed only in or adjacent to its Pre-Registered hex, unless the FFE:2 is already adjacent: then the AR may be placed only in the Pre-Registered hex.',
  'aslK.obaNotes.r':
    'If a NOBA battery\u2019s AR/SR is placed (or lands) in a Reverse Slope hex, or its FFE Blast Area lies wholly in Reverse Slope hexes, that counter is removed and the Fire Mission (if any) Cancelled [EXC: in a non-immune upper-level building Location also in the Observer\u2019s LOS, or if firing IR]. A Shipboard Observer may place an AR only in or adjacent to a Known (to him) enemy ground unit, and must make an extra chit draw if a Known (to him) friendly ground unit is within six hexes of that AR.',
  'aslK.obaNotes.colorTitle': 'Outcomes (the flowcharts\u2019 colours)',
  'aslK.obaNotes.kept': 'Access kept:',
  'aslK.obaNotes.keptText': 'Access retained.',
  'aslK.obaNotes.lost': 'Access lost:',
  'aslK.obaNotes.lostText': 'the battery\u2019s Access ends.',
  'aslK.obaNotes.expiredRph': 'Access expired:',
  'aslK.obaNotes.expiredRphText': 'the FFE:C is removed at the end of the next RPh.',
  'aslK.obaNotes.expiredNext': 'Access expired, FFE:C on board:',
  'aslK.obaNotes.expiredNextText': 'the FFE:C stays on board for the next OBA action.',
} as const satisfies Catalog;
