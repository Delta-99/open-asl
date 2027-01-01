import type { Catalog } from '..';

/**
 * The English text of the full ASL charts (src/panels/aslCharts), chapter-divider set N: the A./G. National
 * Capabilities Chart and the Support Weapons Chart.
 */
export const aslN = {
  'aslN.ncc.title': 'A./G. National Capabilities Chart',
  'aslN.ncc.ae': 'Superscript “ᴬᴱ” = Assault Engineer (H1.22).',
  'aslN.ncc.broken': 'The broken Morale Level is the superscript after the Morale Level.',
  'aslN.ncc.legendUnderscore':
    'Underscored FP: Assault Fire (A1.21, A7.36). Underscored Range: Spraying Fire (A1.22, A7.34). Underscored Morale: ELR 5; on ELR failure a squad is Replaced by two broken HS, a HS Disrupted (A1.23, A19.13).',
  'aslN.ncc.legendExponent': 'Superscript after the FP: Smoke Placement Exponent (A1.21, A24.1).',
  'aslN.ncc.legendClass':
    'Class: [E] = boxed on the chart; Ⓔ, ① = circled; (E) and (2) are printed in brackets.',
  'aslN.ncc.legendSymbols':
    'SS = SS rune; ☭ = NKVD (A25.25); ⚓ = U.S.M.C. emblem (plain, boxed [⚓], circled ⚓⃝).',

  'aslN.col.nationality': 'Nationality',
  'aslN.col.crew': 'Crew (BPV)',
  'aslN.col.class': 'Class',
  'aslN.col.squad': 'Squad',
  'aslN.col.ordnance': 'Ordnance',
  'aslN.col.th': 'TH# color',
  'aslN.col.oba': 'OBA access',
  'aslN.col.acc': 'Final Acc dr',
  'aslN.col.hob': 'HoB DRM',
  'aslN.col.smoke': 'Smoke grenades',

  'aslN.th.black': 'Black',
  'aslN.th.red': 'Red',
  'aslN.th.american': 'Pre-44: Red; 44+: Black',
  'aslN.th.french': 'Black (Veh: Red)',

  'aslN.nat.german': 'German',
  'aslN.nat.italian': 'Italian',
  'aslN.nat.eritrean': 'Eritrean',
  'aslN.nat.finnish': 'Finnish',
  'aslN.nat.axisMinor': 'Axis Minor',
  'aslN.nat.hungarian': 'Hungarian',
  'aslN.nat.japanese': 'Japanese',
  'aslN.nat.alliedMinor': 'Allied Minor',
  'aslN.nat.ethiopian': 'Ethiopian',
  'aslN.nat.polish': 'Polish',
  'aslN.nat.russian': 'Russian',
  'aslN.nat.americanArmy': 'American Army',
  'aslN.nat.earlyPa': 'Early (P.A.)',
  'aslN.nat.usmc': 'U.S.M.C.',
  'aslN.nat.british': 'British*',
  'aslN.nat.french': 'French*',
  'aslN.nat.chinese': 'Chinese G.M.D.',
  'aslN.nat.chineseRed': 'Red†',
  'aslN.nat.partisan': 'Partisan',

  'aslN.misc.title': 'National Capabilities: Miscellaneous',
  'aslN.misc.ge.pf': 'PF Inherent 10/43+ (8-9/43 by SSR)',
  'aslN.misc.ge.atmm': 'ATMM Inherent 1944+',
  'aslN.misc.ge.ss':
    'SS: Disrupt/RtPh-Surrender NA vs Russians (A15.5); may Massacre (A20.4); 6-5-8 squad Assault Fire 1944+ (A25.11)',
  'aslN.misc.it.escape': 'Escape NA',
  'aslN.misc.it.oneC':
    '1 & C: Surrender on HoB Final DR ≥ 10 (A15.4); Deploying NA (A25.61); +1 CC Capture DRM NA (A25.63); Lax (A25.64); 1PAATC (A25.65)',
  'aslN.misc.it.eritrean': 'PAATC; not Lax',
  'aslN.misc.fi.ammo': 'Plentiful ammo included in the OBA access',
  'aslN.misc.fi.deploy': 'Deploy (1TC) / Recombine without a leader',
  'aslN.misc.fi.selfRally': 'Self-Rally; No Cowering [EXC: Conscript]',
  'aslN.misc.fi.stealthy':
    'E & 1: Stealthy (A11.17); FT/DC use (A25.74); PF Inherent 7/44+ (6/44 by SSR), range 1 (A25.76)',
  'aslN.misc.fi.ski': 'Ski trained; donning Skis costs one MF',
  'aslN.misc.fi.leaderCreation': 'Leader Creation NA',
  'aslN.misc.fi.captured': 'Captured Use penalties NA for Russian MG [EXC: LMG in 1939; .50-cal]',
  'aslN.misc.ax.escape': 'Escape NA (A20.55) [EXC: A25.82]',
  'aslN.misc.ax.oneC':
    '1 & C: 1PAATC (A25.81); Surrender on HoB Final DR ≥ 10 (A15.4) [EXC: A25.82]',
  'aslN.misc.ax.pf':
    'PF Inherent in non-crew MMC (Romanian 3/44+; Hungarian 6/44+); range 1 before June 44, 2 thereafter',
  'aslN.misc.ax.atmm': 'ATMM Inherent in Romanian non-crew E & 1 MMC 7/43+; −2 CC DRM',
  'aslN.misc.ja.reduced': 'Reduced Strength (G1.1; G1.3)',
  'aslN.misc.ja.smc': 'SMC PTC/Pin/break NA',
  'aslN.misc.ja.leader':
    'Leader: Replacement NA; Casualty MC = eliminated; ML, rally and berserk as a Commissar',
  'aslN.misc.ja.heroes': 'T-H Heroes (G1.421) & ATMM (G1.4231)',
  'aslN.misc.ja.banzai': 'Banzai Charge',
  'aslN.misc.ja.stealthy': 'E & 1 Stealthy; C & Banzai Lax',
  'aslN.misc.ja.mg': 'MMG/HMG/ATR B# and ROF penalty',
  'aslN.misc.ja.na':
    'NA: PAATC; Escape; RtPh Surrender; Disruption (G1.2); lower ML when Encircled (G1.62); Leader Creation (G1.62)',
  'aslN.misc.ja.llmc': 'LLMC = LLTC if unbroken',
  'aslN.misc.ja.massacre': 'May Massacre (A20.4); −1 Interrogation DRM (G1.621)',
  'aslN.misc.ja.concealment': '−2 Concealment drm; enemy +2 Search drm',
  'aslN.misc.ja.hth': 'Hand-to-Hand CC & Hara-Kiri',
  'aslN.misc.al.broken': '+1 broken Morale vs Italians',
  'aslN.misc.al.paatc': '1 & G: 1PAATC',
  'aslN.misc.al.ethDeploy': '[E]: Deploy & multi-Location FG',
  'aslN.misc.al.ethHw': 'Human Wave (A25.933); Hand-to-Hand CC & MMC −1 CCV (A25.934)',
  'aslN.misc.al.polish':
    'Polish vehicle crews and Conscripts are (and other units may also be) represented by standard Allied Minor MMC',
  'aslN.misc.ru.massacre': 'May Massacre',
  'aslN.misc.ru.deploy': 'Deploying NA',
  'aslN.misc.ru.entrench': 'Entrench −1 DRM',
  'aslN.misc.ru.commissars': 'Commissars (NA 11/42+; A25.22); Human Wave (A25.23)',
  'aslN.misc.ru.riders': 'Riders 1942+',
  'aslN.misc.ru.nkvd': 'NKVD MMC',
  'aslN.misc.am.ammo':
    'Plentiful ammo included in the OBA access: deduct one Black for Normal ammo',
  'aslN.misc.am.early': 'Used vs Japanese in the Philippine Islands 12/41-5/42',
  'aslN.misc.am.disruption': 'Disruption NA',
  'aslN.misc.am.selfDeploy': '7-6-8 Self-Deploy',
  'aslN.misc.am.crew': 'Vehicle crew [EXC: LC]: Army 1-2-6⁷',
  'aslN.misc.am.stealthy': 'Stealthy (A11.17) unless parachute-marked (G17.111)',
  'aslN.misc.br.includes': 'Includes all Commonwealth & Free French',
  'aslN.misc.br.freeFrench': 'Free French',
  'aslN.misc.br.cowering': 'E & 1: No Cowering [EXC: Free French]',
  'aslN.misc.br.anzac': 'ANZAC Stealthy (A11.17) unless G (A25.44)',
  'aslN.misc.br.gurkha':
    'Gurkha: −1 CC DRM; no Disrupt/RtPh-Surrender; Commando unless G (A25.43); Stealthy (A11.17)',
  'aslN.misc.fr.vichy': 'Includes Vichy',
  'aslN.misc.ch.majority537': 'If the Majority Squad Type is 5-3-7 (G18.42; G18.8)',
  'aslN.misc.ch.majority337': 'If the Majority Squad Type is 3-3-7 or 3-3-6',
  'aslN.misc.ch.gmd':
    'Deploying NA; Lax at Night; +1 Leader Creation drm; 1 & C 1PAATC (G18.2); Human Wave (G18.5); G18.6 berserk volunteer squads [EXC: 5-3-7]',
  'aslN.misc.chRedTitle': 'Chinese Red',
  'aslN.misc.ch.redPartisans': 'Partisans; neither E nor C/G',
  'aslN.misc.ch.red':
    'No Cowering (G18.3); Commissars (G18.31); Human Wave (G18.5); G18.6 berserk volunteer squads',
  'aslN.misc.pa.class': 'Neither E nor C/G',
  'aslN.misc.pa.misc':
    'Stealthy (A11.17); may Massacre (A20.4); Disrupt & RtPh-Surrender NA (A25.24)',

  'aslN.sw.title': 'Support Weapons Chart',
  'aslN.sw.opCap': 'Operational Capabilities',
  'aslN.sw.squad': 'Squad (3 IPC)',
  'aslN.sw.crewHs': 'Crew/HS (3 IPC)',
  'aslN.sw.smc': 'SMC (1 IPC, 2PP max)',
  'aslN.sw.notes': 'Notes',
  'aslN.sw.noteA': 'May fire two by forfeiting its inherent FP.',
  'aslN.sw.noteB': 'May fire one SW, but at the cost of its inherent FP.',
  'aslN.sw.noteC': 'Any two SMC may fire it at full effect.',
  'aslN.sw.noteD': 'A hero fires it by adding 1 to the MG IFT DR (using full FP) or to the TH DR.',
  'aslN.sw.noteE': 'Use by other than elite is use of a captured SW.',
  'aslN.sw.noteF':
    'German inherent SW; needs a dr 1-3 for each use. drm: Aug-Sep 43 +1 (PFk; SSR only), 45 −1. Original dr 6: pinned (broken if already pinned).',
  'aslN.sw.noteG':
    'German inherent SW; needs a dr 1-3 for each use. Pinned: NA. Original dr 6: pinned.',
  'aslN.sw.noteH': 'Inherent SW by SSR only; needs a dr 1-3 for each use; Pinned: NA.',
  'aslN.sw.noteJ': 'Use by MMC other than a crew is non-qualified use.',
  'aslN.sw.noteK': 'Use by one SMC is non-qualified use.',
  'aslN.sw.noteM':
    'Two U.S. SMC are qualified to fire a U.S. weapon, which a U.S. hero may fire by adding 1 to the TH DR.',
  'aslN.sw.drmTitle': 'drm for Cases F, G, H',
  'aslN.sw.drmHs': 'HS / crew',
  'aslN.sw.drmSmc': 'SMC',
  'aslN.sw.drmCx': 'CX',
  'aslN.sw.drmNonAfv': 'vs non-AFV',
  'aslN.sw.portage': 'Portage costs: as the counter lists them [EXC: a wounded man: 5PP (A17.2)].',
} as const satisfies Catalog;
