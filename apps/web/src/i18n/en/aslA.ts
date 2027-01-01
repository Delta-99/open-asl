import type { Catalog } from '..';

/** The English text of the full ASL charts (src/panels/aslCharts), chapter-divider set A. */
export const aslA = {
  // ---------------------------------------------------------------- IFT columns (A7, A7.308)
  'aslA.iftCols.title': 'IFT columns: weapons and ★ Vehicle line',
  'aslA.iftCols.fp': 'FP',
  'aslA.iftCols.he': 'HE (mm)',
  'aslA.iftCols.ve': '★ Vehicle',
  'aslA.iftCols.uses': 'Also attacks on this column',
  'aslA.col.atr': 'ATR; Backblast dr',
  'aslA.col.mol': 'MOL',
  'aslA.col.ap': 'A-P Minefields',
  'aslA.col.ap12': 'A-P Minefields; PFk; C37',
  'aslA.col.pf': 'PF; sN',
  'aslA.col.c75': 'C75',
  'aslA.col.c105': 'C105',
  'aslA.col.dc': 'DC',
  'aslA.col.at': 'A-T Mine; Set DC',
  'aslA.col.ap.short': 'A-P',
  'aslA.col.ap12.short': 'A-P; PFk/C37',
  'aslA.col.atr.short': 'ATR; Backblast dr',
  'aslA.col.at.short': 'A-T; Set DC',
  'aslA.iftCols.veNote':
    '★ Vehicle line: non-ordnance Direct Fire vs an unarmored vehicle or horse uses the same Final DR as vs Personnel there. Final DR < the number: eliminated (EXC: Unlikely Kill, A7.309); equal: immobilized; ≤ half of it: burning wreck and all PRC eliminated. No more vehicles affected than the column’s highest KIA #.',
  'aslA.iftCols.cNote': 'C# = Canister Firepower: Canister attacks on the column shown on the Gun.',

  // ---------------------------------------------------------------- IFT symbols
  'aslA.sym.title': 'IFT result symbols',
  'aslA.sym.iiftTitle': 'IIFT result symbols',
  'aslA.sym.head': 'Symbol',
  'aslA.sym.lead': 'Original DR on which each symbol is printed, by FP column:',
  'aslA.sym.r': '• red',
  'aslA.sym.R': '‡ red',
  'aslA.sym.k': '• black',
  'aslA.sym.K': '‡ black',
  'aslA.sym.u': '• blue',
  'aslA.sym.G': '‡ green',
  'aslA.sym.g': '• green',
  'aslA.sym.o': '• orange',
  'aslA.sym.O': '‡ orange',
  'aslA.sym.r.text': 'Original FT DR causes Pending Flame creation; DR + EC ≥ Kindling # = Flame.',
  'aslA.sym.R.text':
    'Original HE/HEAT Effects DR causes Pending Flame creation; DR + EC ≥ Kindling # = Flame.',
  'aslA.sym.k.text':
    'Original HE Effects DR ≥ 70mm causes Pending wooden rubble creation; dr ≤ Original KIA #.',
  'aslA.sym.K.text':
    'Original HE Effects DR ≥ 70mm causes Pending rubble creation; dr (+1 if stone) ≤ Original KIA #.',
  'aslA.sym.u.text':
    'Original Concentrated HE FFE/Aerial Bomb Effects DR removes an A-P/A-T minefield and/or Wire.',
  'aslA.sym.G.text':
    'Original Concentrated HE FFE/Aerial Bomb Effects DR reduces minefield strength by one column (A-P) or one factor (A-T).',
  'aslA.sym.g.text':
    'Original Concentrated HE FFE/Aerial Bomb Effects DR creates a shellhole in OG, orchard, brush and grain.',
  'aslA.sym.o.text': 'A-T Mine Attack DR eliminates an AFV* or burns a ★ vehicle†.',
  'aslA.sym.O.text': 'A-T Mine Attack DR immobilizes an AFV*, or eliminates a ★ vehicle†.',
  'aslA.sym.foot':
    '* The Aerial AF of the lowest hull AF is a +DRM. † An AFV with any 0 hull AF is a ★ vehicle.',
  'aslA.sym.iiftNote': 'The IIFT prints each ‡ as *.',

  // ---------------------------------------------------------------- IFT FP Modifiers
  'aslA.fpm.title': 'IFT FP Modifiers',
  'aslA.fpm.area': 'Area Fire; each cause',
  'aslA.fpm.area.dash': '· vs Dashing unit',
  'aslA.fpm.area.pinned': '· By Pinned firer',
  'aslA.fpm.area.spray': '· Spraying Fire',
  'aslA.fpm.area.conc': '· vs Concealed target',
  'aslA.fpm.area.crest': '· By Crest Infantry across a non-Crest-status hexside',
  'aslA.fpm.area.marsh': '· From Marsh',
  'aslA.fpm.area.stream': '· From IN Deep/Shallow stream',
  'aslA.fpm.area.ford': '· By Fording Infantry',
  'aslA.fpm.att': 'Area Target Type',
  'aslA.fpm.assault': 'Assault Fire (AFPh)',
  'aslA.fpm.assault.note': 'EXC: Opportunity Fire, Long-Range Fire',
  'aslA.fpm.bounding': 'Non-Opportunity-AFPh / Bounding (First) Fire',
  'aslA.fpm.barrage': 'Barrage FFE',
  'aslA.fpm.barrage.v': '1 standard column left',
  'aslA.fpm.boat': 'Non-ordnance / Area Target Type vs non-Beached Boat',
  'aslA.fpm.ch': 'Critical Hit (all other FP modifiers NA)',
  'aslA.fpm.ch.v': 'Normal FP ×2',
  'aslA.fpm.cower': 'Cowering',
  'aslA.fpm.cower.v': '1 standard column left (Inexperienced: 2)',
  'aslA.fpm.harass': 'Harassing Fire FFE',
  'aslA.fpm.heFord': 'HE vs Fording Infantry/Cavalry',
  'aslA.fpm.heMarsh': 'HE vs Marsh (FFMO NA)',
  'aslA.fpm.long': 'Long Range Fire',
  'aslA.fpm.snowMine': 'A-P Mine attack in Deep Snow',
  'aslA.fpm.motion': 'Motion/Non-Stopped Fire',
  'aslA.fpm.motion.note': 'a e; EXC: OVR',
  'aslA.fpm.motion.rider': '· By AFV/Sidecar Rider',
  'aslA.fpm.motion.pass': '· By vehicle/non-Beached-Boat Passenger',
  'aslA.fpm.mounted': 'Mounted Fire',
  'aslA.fpm.mounted.rider': '· By non-Charging-Cavalry (e), AFV (c) or Sidecar (e) Rider',
  'aslA.fpm.mounted.pass': '· By Passenger of other than an armored halftrack',
  'aslA.fpm.ovr': 'OVRing vehicle becomes Immobile or is eliminated before the OVR',
  'aslA.fpm.pbf': 'PBF vs target ADJACENT, or adjacent and ≤ one level higher',
  'aslA.fpm.sand': 'Ordnance/OBA vs Sand',
  'aslA.fpm.sand.note':
    'EXC: vs AFV; Vehicle Target Type; Direct Hit vs Gun; Specific Collateral Attack',
  'aslA.fpm.swim': 'vs Swimmer',
  'aslA.fpm.swim.note': 'e f; EXC: HE, IFE',
  'aslA.fpm.tpbf': 'TPBF vs same Location, or same hex vs PRC',
  'aslA.fn.key':
    'Footnotes: a not applicable to ordnance; b FT use not allowed; c DC use not allowed; d not applicable to FT; e not applicable to DC; f FFMO/FFNAM not allowed.',
  'aslA.fn.a': 'a',
  'aslA.fn.b': 'b',
  'aslA.fn.c': 'c',
  'aslA.fn.e': 'e',
  'aslA.fn.f': 'f',
  'aslA.fn.ac': 'a c',
  'aslA.fn.ae': 'a e',
  'aslA.fn.af': 'a f',
  'aslA.fn.bc': 'b c',
  'aslA.fn.ade': 'a d e',

  // ---------------------------------------------------------------- IFT DRM
  'aslA.drm.title': 'IFT DRM',
  'aslA.drm.bicycle': 'vs Bicyclist',
  'aslA.drm.cavalry': 'vs Cavalry',
  'aslA.drm.cx': 'CX firer',
  'aslA.drm.cx.note': 'a; EXC: Cavalry Charge',
  'aslA.drm.encircled': 'Encircled firer',
  'aslA.drm.wire': 'Firer on Wire',
  'aslA.drm.ffmo': 'FFMO/FFNAM; each',
  'aslA.drm.haz': 'Hazardous Movement',
  'aslA.drm.haz.setDc': '· Preparing Set DC',
  'aslA.drm.haz.sewer': '· Sewer Movement',
  'aslA.drm.haz.climb': '· Climbing/Scaling',
  'aslA.drm.haz.ford': '· Fording',
  'aslA.drm.haz.manhandle': '· Manhandling',
  'aslA.drm.haz.prc': '· PRC Survival',
  'aslA.drm.haz.para': '· Aerial Paratroops',
  'aslA.drm.haz.clear': '· Rubble/Flame/Roadblock Clearance',
  'aslA.drm.payload': 'OBA/Bomb Heavy Payload; each',
  'aslA.drm.payload.mm': '· per 50mm > 200mm (FRD)',
  'aslA.drm.payload.fp': '· CH only: per 8 FP > 36 FP (FRD)',
  'aslA.drm.hind': 'LOS/LV/DLV Hindrance',
  'aslA.drm.hind.note': 'a e; a LOS Hindrance makes FFMO NA',
  'aslA.drm.leader': 'Leader/Hero direction',
  'aslA.drm.snowMine': 'A-P/A-T Mine attack in Deep Snow',
  'aslA.drm.motorcycle': 'vs Motorcyclist',
  'aslA.drm.overFirer': 'Overstacked firer; per friendly vehicle or squad-equivalent (FRU)',
  'aslA.drm.overTarget': 'vs Overstacked Personnel; per enemy squad-equivalent (FRU)',
  'aslA.drm.overTarget.note': 'a; EXC: PRC of other than motorcycle/bicycle',
  'aslA.drm.ovrOg': 'OVR vs Infantry in Open Ground',
  'aslA.drm.ovrMotion': 'OVR vs Motion unarmored vehicle',
  'aslA.drm.ft': 'vs Personnel unit possessing FT',
  'aslA.drm.setDc': 'Set DC (and no TEM)',
  'aslA.drm.tem': 'Defender’s TEM (CH: −TEM, e)',
  'aslA.drm.tem.note':
    'a; TEM does not apply to FT (EXC: pillbox NCA TEM, A22.2) or Set DC (A23.71)',
  'aslA.drm.thrown': 'Thrown DC (+3 vs the Thrower)',
  'aslA.drm.thrown.note':
    'Both increase by one if the Thrower is Non-Stopped or Cavalry, and by one if Thrown in the AFPh as non-Opportunity Fire (A23.62)',

  // ---------------------------------------------------------------- A9.22 Fire Lanes
  'aslA.fl.title': 'Fire Lanes',
  'aslA.fl.declare':
    'A FL is declared when the Original DFF attack is announced (before it is resolved).',
  'aslA.fl.notAllowed': 'Fire Lane not allowed if:',
  'aslA.fl.na.marked': 'MG marked First/Final Fire',
  'aslA.fl.na.range': 'firing > Normal Range',
  'aslA.fl.na.level': 'different level target (EXC: Continuous Slope)',
  'aslA.fl.na.tpbf': 'MG using TPBF',
  'aslA.fl.na.pinned': 'manning Infantry Pinned',
  'aslA.fl.na.go': 'MG not Good Order*',
  'aslA.fl.cancelled': 'Fire Lane cancelled if:',
  'aslA.fl.c.cower': 'Original DFF IFT DR causes the manning Infantry Cower/SFF/FPF',
  'aslA.fl.c.malf': 'MG Malfunctioned/eliminated',
  'aslA.fl.c.manning': 'manning Infantry Pinned/broken/eliminated',
  'aslA.fl.c.mph': 'end of the current MPh',
  'aslA.fl.c.enemy': 'enemy unit enters the MG Location (EXC: unarmored vehicle with no PRC)',
  'aslA.fl.go':
    '* Good Order: fully manned by a Good Order Personnel unit; not Malfunctioned nor restricted by Ammunition Shortage (A19.131).',
  'aslA.fl.place':
    'Each MG creates a separate Fire Lane (even on the same Hex Grain/IFT DR as another) by placing a FL counter (even beyond the original DFF Location) in LOS of the manning Infantry (EXC: “soft” Hindrances NA). The MG (marked First Fired) and its manning Infantry may not Subsequent First Fire unless the FL is cancelled. Fire Lanes at night: E1.71.',
  'aslA.fl.rfp': 'Fire Lane Residual FP (FL RFP)',
  'aslA.fl.rfp.text':
    'Residual FP in every same-level (B.5) Location from the FL counter to (not including) the MG Location: one column left of the MG’s normal IFT FP (EXC: PBF doubles the reduced FP in ADJACENT Locations).',
  'aslA.fl.hind': 'FL RFP Hindrances¹',
  'aslA.fl.hard': 'Hard: + DRM to FL Residual FP attacks',
  'aslA.fl.soft': 'Soft: not added to FL placement/attack, but cancel FFMO',
  'aslA.fl.hardList':
    'Bridge, Crag, Debris, Graveyard, Light Woods, Olive Groves, Orchard, Palm Trees, Seawall, wooden pier, Wreck (/AFV)²',
  'aslA.fl.softList':
    'SMOKE, Grain, Brush, Kunai, Hut, Vineyard, Marsh, FFE, Heavy (or denser) Dust, In-season Paddy',
  'aslA.fl.fn1':
    '¹ Low Visibility (LV), Desert Low Visibility (DLV) and NVR are not a Hindrance to a FL and do not cancel FFMO.',
  'aslA.fl.fn2': '² Wreck/AFV Hindrance NA if Case J applies; see also Deir (F4.51).',
  'aslA.fl.misc': 'Miscellaneous',
  'aslA.fl.m.halve':
    'Like other Residual FP, FL RFP is not halved vs a Dashing/concealed unit and does not cower.',
  'aslA.fl.m.deir':
    'FL RFP is NA vs units in a Deir unless the FL counter is in that Deir hex or no Deir Lip hexside is crossed.',
  'aslA.fl.m.cave': 'A FL can originate from a Cave, but NOT enter one.',
  'aslA.fl.m.level':
    'FL RFP has no effect vs units ≥ ½ level lower than the FL; a ½-level Hindrance whose base hex is ≥ ½ level lower than the FL has no effect vs the FL/FL RFP.',
  'aslA.fl.m.drm': 'FL RFP is not affected by CX, Leadership, Hero or Boresighting DRM.',

  // ---------------------------------------------------------------- A22.6 Molotov Cocktails
  'aslA.mol.title': 'Molotov Cocktails',
  'aslA.mol.avail':
    'Available by SSR or DYO purchase only (DYO: 1 pt per squad gives all Personnel MOL capability).',
  'aslA.mol.check': 'Molotov Check dr (Δ)*',
  'aslA.mol.result': 'Result',
  'aslA.mol.success': 'Successful',
  'aslA.mol.noEffect': 'No Effect',
  'aslA.mol.drm': 'Molotov Check dr modifiers',
  'aslA.mol.hs': 'HS/Crew',
  'aslA.mol.smc': 'SMC',
  'aslA.mol.cx': 'CX',
  'aslA.mol.nonAfv': 'vs non-AFV',
  'aslA.mol.checkNote':
    '* Only by an unpinned, Good Order (or Berserk) Personnel unit. NA as SFF or FPF, or in both First and Final Fire (even if the MOL was not used in First Fire). Counts as use of a SW. One MOL Check per FG. The MOL must be combined with the unit’s available inherent FP (if any) and adds 4 FP to the FG after all modifications.',
  'aslA.mol.ift': 'Molotov IFT DR',
  'aslA.mol.ift.fp': 'A MOL gives the firer +4 FP; this bonus is never modified.',
  'aslA.mol.ift.six':
    'Colored dr 6: the unit breaks (one per FG); its FP and the MOL are NA; Flame placed in the thrower’s Location*.',
  'aslA.mol.ift.one': 'Colored dr 1: Flame placed in the target Location*.',
  'aslA.mol.ift.note':
    '* The Location must contain burnable terrain (Fortified Building or adverse weather: A22.6111).',
  'aslA.mol.uses':
    'After a successful MOL Check, the MOL is used in one of three ways (attack NA across a woods/orchard hexside, EXC: across a road hexside vs a unit on the road):',
  'aslA.mol.u1': 'vs Unarmored Target: must be a PBF/TPBF attack.',
  'aslA.mol.u2':
    'vs Armored Target: pre-designate the AFV. If the Check succeeds, MOL vs AFV is resolved on the C7.34 TK Table (Δ); Small Arms plus the MOL 4 FP as a Specific Collateral Attack vs Vulnerable PRC; Small Arms FP without the MOL vs all other non-armored units in the AFV’s Location.',
  'aslA.mol.u2drm':
    'TK# modifiers: +2 OT AFV or +1 CE AFV (not both); −2 vs Moving Vehicle (C.8); a same-hex MOL attack is a rear hit; TK Cases A and B can apply but AF NA.',
  'aslA.mol.u3': 'vs Terrain: +2 to the Kindling Attempt DR (B25.11); colored dr NA.',
  'aslA.mol.lead1': '1.',
  'aslA.mol.lead2': '2.',
  'aslA.mol.lead3': '3.',

  // ---------------------------------------------------------------- A17 Wounds
  'aslA.wound.title': 'Wounds',
  'aslA.wound.when': 'Wound dr after:',
  'aslA.wound.k': 'K result',
  'aslA.wound.cc': 'CC',
  'aslA.wound.fate': 'Fate',
  'aslA.wound.dr': 'dr',
  'aslA.wound.wounded': 'Wounded',
  'aslA.wound.kia': 'KIA',
  'aslA.wound.drm': 'drm: +1 if already wounded.',
  'aslA.wound.counter':
    'A wounded SMC (Wound counter): 3 MF, 0 IPC, Morale and leadership −1. A Hero (counter): −1 DRM, 3 MF, 1-3-8.',

  // ---------------------------------------------------------------- A7.37 IIFT
  'aslA.iift.title': 'Incremental IFT (IIFT)',
  'aslA.iift.dr': 'DR',
  'aslA.iift.note.std':
    'Optional. Standard IFT columns (shaded on the chart) are 1, 2, 4, 6, 8, 12, 16, 20, 24, 30 and 36+. A column shift (Cowering, Fire Lane, Barrage, HEAT HE Equivalency …) always lands on a standard column: an incremental column first shifts to the next-lower standard column, then shifts again (A7.371).',
  'aslA.iift.note.ptc':
    '(PTC): a PTC the chart highlights in blue as “conditional”: the designers suggest, as a house rule, it apply only to unconcealed units.',
  'aslA.iift.note.same':
    'FP and DRM modifiers, the ★ Vehicle line and the result symbols are used exactly as on the IFT.',

  // ---------------------------------------------------------------- A8.10 First Fire counters
  'aslA.ff.title': 'Optional First Fire counters',
  'aslA.ff.text':
    'Optional individual “FIRST FIRE—XX” counters mark separately the units and weapons making Defensive First Fire: INHERENT, SW, MA, ALL MG, CMG, BMG, AAMG, SA, MA/SA, BMG/CMG. Nothing else of Defensive Fire changes.',

  // ---------------------------------------------------------------- A11.11 CC modifiers
  'aslA.ccm.title': 'CC FP or DR Modifiers',
  'aslA.ccm.ambush': 'by Ambush (NA during Melee)',
  'aslA.ccm.ambush.note': 'vs Ambush: +1',
  'aslA.ccm.crest': 'vs Crest/ski/Truck Passengers',
  'aslA.ccm.bySame2': 'by same: +2',
  'aslA.ccm.bySame1': 'by same: +1',
  'aslA.ccm.cx': 'vs CX/TI/Wire unit/Riders',
  'aslA.ccm.capture': 'Capture Attempt',
  'aslA.ccm.capture.note': 'vs Inexperienced Infantry: −1',
  'aslA.ccm.withdraw': 'vs Withdrawing Infantry',
  'aslA.ccm.withdraw.note': 'per Covering unit: +1',
  'aslA.ccm.broken': 'vs Broken Unit',
  'aslA.ccm.gurkha':
    'by armed, unpinned Gurkha (A25.43)/Japanese (G1.64) vs Infantry/Cavalry in Hand-to-Hand CC',
  'aslA.ccm.concealed': 'vs Concealed unit',
  'aslA.ccm.guard': 'by Guarding/Motion/Pinned unit (per application)',
  'aslA.ccm.overBy': 'by Overstacked, per excess squad',
  'aslA.ccm.overVs': 'vs Overstacked, per excess squad',
  'aslA.ccm.bank': 'vs Bank unit (G8.212)/Panji unit (G9.21)',
  'aslA.ccm.narrow': 'by vehicle on Narrow Street',
  'aslA.ccm.g1862': 'by armed, unpinned Chinese MMC of G18.62 vs Personnel',
  'aslA.ccm.boat': 'vs boat/amphibious Passengers',
  'aslA.ccm.leader': 'Leadership (if not alone) / Heroic DRM',
  'aslA.ccm.vehGroup': 'vs vehicles only (CC vs a vehicle succeeds on DR ≤ CCV)',
  'aslA.ccm.atmm': 'With ATMM',
  'aslA.ccm.motion': 'vs Motion/non-stopped vehicle',
  'aslA.ccm.ot': 'vs OT/partially armored AFV',
  'aslA.ccm.ce': 'vs CE CT or abandoned AFV',
  'aslA.ccm.noMg': 'vs vehicle with no manned usable MG',
  'aslA.ccm.unarmored': 'vs unarmored vehicle',
  'aslA.ccm.escort': 'Per escorting Personnel HS/Crew',
  'aslA.ccm.escort.note': 'squad: +2',
  'aslA.ccm.immobile': 'vs Immobile AFV',
  'aslA.ccm.two': 'Original 2 DR',
  'aslA.ccm.two.note': 'dr 1: burns; 2: eliminated; 3: immobilized',

  // ---------------------------------------------------------------- CCT notes
  'aslA.cct.title': 'CCT notes: Sequential CC and CCV',
  'aslA.cct.red':
    'Red Kill Numbers apply to Hand-to-Hand CC only; NA by/vs vehicles, PRC and pillbox occupants.',
  'aslA.cct.seq': 'Sequential CC:',
  'aslA.cct.seq.text': 'Ambush, AFV, Prisoner.',
  'aslA.cct.ccv': 'CCV:',
  'aslA.cct.ccv.text': 'Squad 5, Crew 4, HS 3, SMC 2 (CC vs vehicles only: DR ≤ CCV).',
  'aslA.cct.ccvMods': 'CCV modifiers',
  'aslA.cct.ae': 'Assault Engineers',
  'aslA.cct.inexp': 'Inexperienced',
  'aslA.cct.smc': 'extra SMC',
  'aslA.cct.halved': 'halved FP (per each application)',

  // ---------------------------------------------------------------- A11.4 Ambush
  'aslA.amb.title': 'Ambush',
  'aslA.amb.rule':
    'Ambush: a final dr less than the enemy’s by at least 3 (by at least 2 if a non-illuminated ATTACKER at night).',
  'aslA.amb.cav': 'Cavalry, vehicle, pillbox',
  'aslA.amb.bank': 'Above Bank counter',
  'aslA.amb.bu': 'BU or Stunned (each)',
  'aslA.amb.cx': 'CX, Broken, Pinned (each)',
  'aslA.amb.lax': 'Lax, Berserk (each)',
  'aslA.amb.panji': 'Above Panji counter',
  'aslA.amb.jungle': 'ATTACKER in Jungle, Kunai, Bamboo',
  'aslA.amb.leader': 'Leadership if not alone',
  'aslA.amb.stealthy': 'Stealthy',
  'aslA.amb.concealed': 'Concealed',

  // ---------------------------------------------------------------- A12.121 Concealment Loss/Gain
  'aslA.clg.title': 'Concealment Loss/Gain Table (Δ)',
  'aslA.clg.corner': '“?”/HIP is lost ↗ / “?” is gained ↘',
  'aslA.clg.range': 'LOS range from the nearest Good Order or unbroken enemy ground unit',
  'aslA.clg.none': '∞ (none in LOS)',
  'aslA.clg.in': 'In Concealment Terrain',
  'aslA.clg.out': 'Not in Concealment Terrain',
  'aslA.clg.lost': '“?”/HIP lost',
  'aslA.clg.gained': '“?” gained',
  'aslA.clg.inf': 'Infantry (not manning a Gun)',
  'aslA.clg.gun': 'Emplaced Gun (and manning Infantry)',
  'aslA.clg.veh':
    'Vehicle (and PRC) / unemplaced Gun (and manning Infantry) / Cavalry / Horse / Bicycle',
  'aslA.clg.fort': 'Fortification (HIP loss/gain only)',
  'aslA.clg.NA': '“?” cannot be gained.',
  'aslA.clg.A':
    'If it becomes broken, Reduced, Wounded, berserk, overstacked or captured; uses Non-Assault Movement; attacks in CC (EXC: an Ambush that eliminates/captures its target, A11.4); is in a Location enemy Infantry/Cavalry attempt to enter in the MPh/RtPh; is forced back to its last Location by Detection (A12.15); fails a PAATC after a vehicle ends its MPh in Bypass in its Location (A12.42); is attacked with at least a PTC on the IFT (or its corresponding DR on the Vehicle line, or for OBA or an A-T Mine Immobilization result vs a vehicle) (EXC: A-P Mine attacks, B28.411); is a vehicle hit by ordnance; is in a Location successfully Searched by the enemy; is a Dummy in a building successfully Mopped Up by the enemy; fails a PAATC caused by a vehicle entering its Location (A12.41); or is attacked by a Sniper dr (A14.3) or WP NMC (A24.31).',
  'aslA.clg.B':
    'If it, its PRC or its manning Infantry moves/advances/withdraws into an Open Ground hex (A10.531), is in Motion, expends any vehicular MP/MF, fires or directs fire, or fires (not just attempts to use) a Smoke Discharger (D13.3).',
  'aslA.clg.C':
    'If it takes any other action (EXC: using a radio/field phone; Spotting; a PAATC, and Leader DRM applied to it, not caused by a vehicle entering its Location; SW/Gun repair attempts; dropping a SW; a Set DC NTC). E.g. attempting to entrench, kindling a Fire, Deploying, Recombining, a Sniper/PF/MOL/ATMM Check, rallying a broken unit, applying Leader DRM (EXC: PAATC; Armor Leader), Clearance, placing SMOKE grenades.',
  'aslA.clg.D':
    'If it, its PRC or its manning Infantry is designated an Opportunity Firer (A7.25) or changes CA; or if its manning Infantry fire their inherent FP or any SW.',
  'aslA.clg.E':
    'If it becomes broken, Reduced, berserk, Wounded or overstacked; fails a MC; is attacked with at least a PTC on the IFT (EXC: A-P Mine attack, B28.411); or is attacked by a Sniper dr (A14.3) or WP NMC (A24.31).',
  'aslA.clg.F':
    'If it becomes broken, Reduced or Wounded; fails a MC; is in a Location successfully Searched by the enemy; or is a Dummy in a building successfully Mopped Up by the enemy.',
  'aslA.clg.G':
    'If it uses IFE; or fires its Gun at range 0, at 1–16 hexes with a colored dr ≥ 5 in its Original TH DR, or at ≥ 17 hexes with a colored dr of 6 (EXC: a RCL automatically loses its “?”, C12.22). The range is from the nearest Good Order enemy ground unit to the Gun, not necessarily from the target.',
  'aslA.clg.H': 'Its “?” (or HIP, for a Fortification) is lost automatically.',
  'aslA.clg.I':
    '“?” is gained only if the unit is in Good Order and first makes a Final Concealment dr ≤ 5 (A12.122).',
  'aslA.clg.J': '“?” is gained if the unit is in Good Order.',
  'aslA.clg.K':
    '“?” is gained if the unit is in Good Order (EXC: it must first make a Final Concealment dr ≤ 5 if an unbroken enemy ground unit is within 16 hexes of it; A12.122).',
  'aslA.clg.L': 'If a unit in it loses its “?”/HIP, or if use of its protective DRM is claimed.',

  // ---------------------------------------------------------------- A12.122 Concealment drm
  'aslA.cdrm.title': 'Concealment drm',
  'aslA.cdrm.us': 'X = US# of the unit or of its possessed Gun/Horse',
  'aslA.cdrm.leader':
    'Z = Leadership of the best leader in the same Location, unless alone (A10.7)',
  'aslA.cdrm.lax': 'Lax',
  'aslA.cdrm.tem': 'Y = TEM and Hindrance DRM of the hex occupied (all hexside TEM NA)',
  'aslA.cdrm.stealthy': 'Stealthy',
  'aslA.cdrm.japanese': 'Japanese',

  // ---------------------------------------------------------------- A12.152 Searching
  'aslA.search.title': 'Searching (MMC only)',
  'aslA.search.dr': 'dr = number of hexes which CANNOT be searched.',
  'aslA.search.stealthy': 'Per Stealthy Searching unit',
  'aslA.search.hs': 'Per HS-equivalent > one HS Searching',
  'aslA.search.leader': 'Leadership factor of the best participating leader',
  'aslA.search.lax': 'Per Lax or CX Searching unit (per each condition)',
  'aslA.search.japanese': 'vs Japanese (EXC: vs building/rubble only)',
  'aslA.search.casualties': 'Search & Mopping Up casualties (A12.154): dr ≤ 1 = IFT K result.',

  // ---------------------------------------------------------------- A15.1 Heat of Battle
  'aslA.hob.title': 'Heat of Battle',
  'aslA.hob.when':
    'A DR follows any Original 2 MC/Rally DR. NA to Banzai, Berserk, Climbing, Crew, Hero, Human Wave, Panji MC, Parachute, PRC, Self-Rally, Swimming, Unarmed, Wading Infantry/Cavalry.',
  'aslA.hob.dr': 'DR',
  'aslA.hob.result': 'Result',
  'aslA.hob.hero': 'Hero Creation',
  'aslA.hob.harden': 'Battle Hardening',
  'aslA.hob.berserk': 'Berserk †',
  'aslA.hob.surrender': 'Surrender *',
  'aslA.hob.s1':
    '* Treat as Berserk if: Japanese, Gurkhas, Partisans, Fanatics, Commissars, SS vs Russians, or subject to No Quarter (A15.5).',
  'aslA.hob.s2':
    '* Treat as Battle Hardening if: Japanese in a Pillbox (G1.62) or Cave (G11.97); or the Assaulting/Evacuating side in a Beach Location or on a Pier (G14.32).',
  'aslA.hob.b1': '† Non-elite Italians/Axis Minors Surrender on a final Heat of Battle DR ≥ 10.',
  'aslA.hob.b2':
    '† Treat as Battle Hardening if: no Known enemy units in its LOS (A15.44); Japanese in a Pillbox (G1.62) or Cave (G11.97); its closest Known enemy unit is in Ocean (G13.491); the Assaulting/Evacuating side in a Beach Location or on a Pier (G14.32).',
  'aslA.hob.elite': 'Elite, British, Finnish (each)',
  'aslA.hob.broken': 'Broken, Inexperienced (each)',
  'aslA.hob.french': 'French, Partisan',
  'aslA.hob.russian': 'Russian, Allied Minor',
  'aslA.hob.italian': 'Axis Minor, Italian',
  'aslA.hob.japanese': 'Japanese',

  // ---------------------------------------------------------------- A18.2 Leader Creation
  'aslA.lc.title': 'Leader Creation (Δ)',
  'aslA.lc.when':
    'dr follows an Original 2 on the first MMC Self-Rally or any MMC CC DR (NA Finns/Japanese).',
  'aslA.lc.dr': 'dr',
  'aslA.lc.leader': 'Leader',
  'aslA.lc.none': 'None',
  'aslA.lc.nat': 'U.S., British, German',
  'aslA.lc.afv': 'vs AFV, or per odds column < 1-1',
  'aslA.lc.ml8': 'Base unit had Morale Level ≥ 8',
  'aslA.lc.ml6': 'Base unit had Morale Level ≤ 6',
  'aslA.lc.broken': 'Base unit was broken',
  'aslA.lc.ru': 'Russian, Italian, G.M.D.',

  // ---------------------------------------------------------------- A14.3 Sniper
  'aslA.sniper.title': 'Sniper Attack (Δ)',
  'aslA.sniper.dr1':
    'Eliminates a SMC, Dummy stack or (as per A14.4) Sniper; Stuns and Recalls a CE crew; breaks a MMC (or Reduces a MMC that does not break); breaks the Inherent crew of an unarmored vehicle/Partially Armored AFV; immobilizes an unarmored vehicle (A14.33).',
  'aslA.sniper.dr2':
    'Eliminates a Dummy stack; Wounds a SMC; Stuns a CE crew; pins a MMC not immune to Pin results, the Inherent crew of an unarmored vehicle/Partially Armored AFV, or a Sniper (A14.31).',
  'aslA.sniper.dr3': 'No Effect.',
  'aslA.sniper.check': 'Sniper Check DRM (A14.4): Leadership, Hero: −1; per HS: −1.',

  // ---------------------------------------------------------------- A16 Battlefield Integrity
  'aslA.bi.title': 'Battlefield Integrity',
  'aslA.bi.rule': 'ELR Level Loss if the Final Integrity Check DR ≥ 12.',
  'aslA.bi.base': 'Per Integrity Base Loss',
  'aslA.bi.enemyArmor': 'Enemy Unopposed Armor or Air Support',
  'aslA.bi.noLeader': 'Side has no Good Order leader',
  'aslA.bi.leader': 'Leadership modifier of the best Good Order leader',
  'aslA.bi.friendArmor': 'Friendly Unopposed Armor or Air Support',
  'aslA.bi.regain': 'Regaining an ELR Level: DR ≤ 2; only negative DRM apply.',

  // ---------------------------------------------------------------- A26.1 Control
  'aslA.ctl.title': 'Control',
  'aslA.ctl.location': 'Location',
  'aslA.ctl.hex': 'Hex',
  'aslA.ctl.building': 'Building',
  'aslA.ctl.mmc': 'Armed Good Order Infantry MMC (A)',
  'aslA.ctl.veh': 'Armed vehicle / its PRC',
  'aslA.ctl.yes': 'Yes',
  'aslA.ctl.yesB': 'Yes (B)',
  'aslA.ctl.yesC': 'Yes (C)',
  'aslA.ctl.yesD': 'Yes (D)',
  'aslA.ctl.yesDE': 'Yes (D, E)',
  'aslA.ctl.no': 'No',
  'aslA.ctl.A':
    'If the MMC entered or Mopped Up that Building/Hex/Location while no armed enemy ground unit (including SMC or non-bypassing armed vehicles/PRC) is in it. Armed enemy vehicles/PRC in Bypass prevent Hex and Location Control, but not Building Control (A12.153; A26.11).',
  'aslA.ctl.B':
    'If the unit is at ground level (EXC: a Bridge hex can be controlled by Good Order Infantry MMC from either the Bridge or the Depression Location, A26.131; a Pillbox hex is controlled by controlling the Pillbox Location and meeting Hex Control via note A, A26.132).',
  'aslA.ctl.C': 'The unit must be in a non-rooftop, non-subterranean level.',
  'aslA.ctl.D':
    'If not in Bypass and no armed enemy units are in the Location. Control reverts to its previous status the moment the vehicle leaves the Location (A26.12).',
  'aslA.ctl.E': 'If the vehicle’s Location is the only one in the hex.',
  'aslA.ctl.other': 'Other notes',
  'aslA.ctl.o.setup':
    'Each side controls all Buildings/Hexes/Locations in its exclusive setup area or board at scenario start.',
  'aslA.ctl.o.bypass': 'Control cannot be gained via Bypass.',
  'aslA.ctl.o.dff': 'A moving unit need not survive Defensive First Fire to claim Control.',
  'aslA.ctl.o.rowhouse':
    'Different hexes of a Rowhouse (B23.71) are one building for Building Control (A26.14); Mopping Up a Rowhouse hex applies to that hex alone, not the whole Rowhouse building (A12.153).',
  'aslA.ctl.o.kindle':
    'Control of Buildings/Hexes/Locations deliberately set on fire by Kindling (B25.11) is forfeited to the opponent (A26.16).',
  'aslA.ctl.o.pillbox': 'To Control a Pillbox Location, a unit must actually enter it (B30.91).',
  'aslA.ctl.o.cave':
    'Non-hidden Caves not occupied by Good Order IJA MMC are controlled by any ADJACENT Good Order Allied Infantry MMC (G11.94).',
  'aslA.ctl.o.building':
    'Entering an empty enemy-controlled building at ground level gains Control of that building, hex and Location; its other Locations must be entered directly (hexes at ground level) or successfully Mopped Up to gain their Control.',

  // ---------------------------------------------------------------- A26.2-.23 Victory Points
  'aslA.vp.title': 'Victory Points (VP)',
  'aslA.vp.infantry': 'Infantry',
  'aslA.vp.squad': 'Squad',
  'aslA.vp.crew': 'Crew',
  'aslA.vp.crew.note': 'EXC: Landing Craft crew = 1 VP',
  'aslA.vp.hs': 'Half-Squad',
  'aslA.vp.hs.note': 'EXC: Carrier HS are worth 2 VP when inherently present in a Carrier',
  'aslA.vp.leader': 'Leader¹ (Infantry and Armor); +1 VP per negative leadership modifier',
  'aslA.vp.hero': 'Hero, in a Seaborne Evacuation only (G14.42)',
  'aslA.vp.fn1':
    '¹ Wounded leaders count as unwounded for VP (EXC: Japanese leaders grant VP for side “face-up”).',
  'aslA.vp.vehicles': 'Vehicles and Equipment†',
  'aslA.vp.plane': 'Airplane (EXC: Gliders)',
  'aslA.vp.gun': 'Gun (non-vehicular)',
  'aslA.vp.vehicle':
    'Vehicle; +1 VP functioning MA; +1 VP per multiple of five AF (FRU) of the AFV’s single strongest AF; + PRC VP as for Infantry',
  'aslA.vp.vehicle.note': 'EXC: Motorcycle, Goliath, Boat, Glider',
  'aslA.vp.lc':
    'Landing Craft; +1 VP for ≥ one still-functioning MA; +1 VP if fully armored; +1 VP if its Inherent crew did not survive; +1 VP per multiple of 50 PP (FRU) of Passenger capacity',
  'aslA.vp.lc.note':
    'A LC and its PRC are NA for CVP/Exit VP if the LC exits the playing area carrying a Blaze counter.',
  'aslA.vp.desert': '† Vehicles and Equipment in the Desert',
  'aslA.vp.desert.text':
    'A scenario that specifies Desert Victory Points (DVP): each Gun/vehicle is worth 10% (FRU) of its printed Basic Point Value, even if dm/Malfunctioned/Disabled. EXC: U.S./German mortar halftracks (SPW 250/7, SPW 251/2; M4, M4A1, M21), British IP Carrier 3-in. Mortar, 2pdr Portee: if their Inherent MA is Removed/unloaded, DVP 2 for an AFV or 1 if unarmored; otherwise calculated normally.',
  'aslA.vp.cvp': 'Casualty VP (CVP) and Exit VP',
  'aslA.vp.cvp.text':
    'Each enemy unit captured² or eliminated³ and each friendly unit exited per the Victory Conditions is worth its normal VP value⁴.',
  'aslA.vp.fn2':
    '² A captured Chinese Gun, dm 76–82mm MTR or vehicle has its VP value quadrupled at game end.',
  'aslA.vp.fn3':
    '³ A prisoner eliminated by an attack by its own side is immediately worth double CVP to its captor.',
  'aslA.vp.fn4':
    '⁴ Vehicles under Recall and broken Personnel grant no Exit VP (EXC: broken Personnel exited in a Seaborne Evacuation grant normal VP).',

  // ---------------------------------------------------------------- A4 MF/PP chart
  'aslA.mf.title': 'MF/PP Chart',
  'aslA.mf.units': 'Unit(s)*',
  'aslA.mf.ipc': 'IPC†',
  'aslA.mf.smc': 'SMC',
  'aslA.mf.cxSmc': 'CX SMC',
  'aslA.mf.smcSmc': 'SMC w/SMC',
  'aslA.mf.mmc': 'MMC',
  'aslA.mf.cxMmc': 'CX MMC',
  'aslA.mf.mmcHero': 'MMC w/Hero',
  'aslA.mf.cxMmcHero': 'CX MMC w/Hero',
  'aslA.mf.mmcLeader': 'MMC w/Leader',
  'aslA.mf.cxMmcLeader': 'CX MMC w/Leader',
  'aslA.mf.cxMmcCxLeader': 'CX MMC w/CX Leader',
  'aslA.mf.n1': '* The first listed unit possesses all the PP.',
  'aslA.mf.n2': '† [#] is the combined IPC (SMC + MMC). Each cell is the MF of that stack.',
  'aslA.mf.n3':
    '#/#: the first number is the MF if the unit(s) declare Double Time at the beginning of their move; the second if Double Time is declared during the move.',
  'aslA.mf.n4': 'Subtract one MF from every case for Inexperienced penalties (A19.31).',

  // ---------------------------------------------------------------- A5.132
  'aslA.ovs.title': 'vs Overstacked Vehicles',
  'aslA.ovs.text':
    'A Final TH DR > the Modified TH# by less than the number of vehicles* hits another vehicle in the hex on a dr < the number of vehicles*.',
  'aslA.ovs.note': '* Excluding the firing vehicle if it is in the same hex.',

  // ---------------------------------------------------------------- A3 Sequence of Play
  'aslA.seq.title': 'Sequence of Play',
  'aslA.seq.rph': 'Rally Phase (RPh)',
  'aslA.seq.pfph': 'Prep Fire Phase (PFPh)',
  'aslA.seq.mph': 'Movement Phase (MPh); Defensive First Fire',
  'aslA.seq.dfph': 'Defensive Fire Phase (DFPh); Defensive Final Fire',
  'aslA.seq.afph': 'Advancing Fire Phase (AFPh)',
  'aslA.seq.rtph': 'Rout Phase (RtPh)',
  'aslA.seq.aph': 'Advance Phase (APh)',
  'aslA.seq.ccph': 'Close Combat Phase (CCPh)',
  'aslA.seq.san':
    '* SAN are applicable. Underlined on the chart (RPh, RtPh, CCPh): Dual Player Participation Phases.',
} as const satisfies Catalog;
