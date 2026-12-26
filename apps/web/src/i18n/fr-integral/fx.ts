import type { TranslationOf } from '..';
import type { fx as english } from '../en/fx';

/** The fully French text of the game effects (src/fx), where it differs from the traditional French. */
export const fx = {
  'fx.diceTray.sanTitle':
    'Le jet est égal au numéro d’activation du tireur d’élite ennemi : une attaque de tireur d’élite a lieu (A14.1)',
  'fx.diceTray.sanStrip': 'Activ. TELD {san} · {title}',
  'fx.diceTray.san': 'Activ. TELD {san}',
  'fx.diceTray.cardLabel': '{title}, activation du tireur d’élite {san}',
  'fx.phaseWheel.chitSetUp': 'PLACEMENT',
  'fx.sniperBeats.effectPinned': 'CLOUÉ',
  'fx.sniperBeats.effectStun': 'SECOUÉ',
  'fx.sniperBeats.effectStunRecall': 'SECOUÉ · RAPPEL',
  'fx.sniperBeats.sanRemoved': 'Activ. TELD {san} : pion retiré',
  'fx.sniperBeats.sanNow': 'Activ. TELD désormais {san}',
  'fx.sniperBeats.dm': 'DÉSESPÉRÉ',
  'fx.sniperBeats.pinned': 'Cloué',
  'fx.sniperBeats.sniperDr': 'Jet d’un dé du TELD',
  'fx.sniperBeats.tem': 'Terrain {drm}',
  'fx.sniperBeats.newSniperDr': 'Nouveau jet d’un dé du TELD',
  'fx.sniperBeats.checkPinned': '{roll} : TELD CLOUÉ',
  'fx.sniperBeats.sniperPinned': 'TELD CLOUÉ',
  'fx.useGameFx.kia': '{n} élim.',
  'fx.useGameFx.k': 'Réd. + moral +{n}',
  'fx.useGameFx.mc': 'Moral +{n}',
  'fx.useGameFx.lowAmmo': 'À COURT DE MUNITIONS',
  'fx.useGameFx.pinned': 'CLOUÉ',
  'fx.useGameFx.dcPlacement': 'Pose de charge de démolition dans {hex}',
  'fx.useGameFx.banzaiOver': 'Impulsion Banzai terminée · tir initial en {hex}',
  'fx.useGameFx.moveOver': 'Mouvement terminé en {hex} · dernière occasion de tir initial',
  'fx.useGameFx.defensiveFirstFire': 'Tir défensif initial · {hex}',
  'fx.useGameFx.ccArrange': 'Placer les chefs pour le combat rapproché · {hex}',
  'fx.useGameFx.sniperChoosesHex': 'Choisit parmi les hexagones équidistants (A14.21)',
  'fx.useGameFx.sniperChoosesLocation': 'Choisit l’emplacement (A14.2)',
  'fx.useGameFx.sniperChoosesTie': 'Choisit quelle cible à égalité subit le jet d’un dé (A14.2)',
  'fx.useGameFx.rof': 'Cadence',
  'fx.useGameFx.grenadeOwn': '{grenade} : dans son propre emplacement, {loc}',
  'fx.useGameFx.molNoIft':
    'pas d’attaque sur la table des tirs d’infanterie : aucune autre unité non blindée dans l’emplacement du blindé ; le jet de deux dés est le jet pour détruire du cocktail Molotov (A22.612)',
  'fx.useGameFx.fp': 'Puissance {fp}',
  'fx.useGameFx.fpMods': 'Puissance {fp} ({mods})',
  'fx.useGameFx.areaConcealed': 'contre dissimulé, tir de zone : puissance {fp} → colonne {column}',
  'fx.useGameFx.areaConcealedNone':
    'contre dissimulé, tir de zone : puissance {fp} → aucune colonne',
  'fx.useGameFx.areaMgLong':
    'contre infanterie au-delà de 16 hexagones, tir de zone : puissance {fp} → colonne {column}',
  'fx.useGameFx.areaMgLongNone':
    'contre infanterie au-delà de 16 hexagones, tir de zone : puissance {fp} → aucune colonne',
  'fx.useGameFx.drm': 'Modif. {drm}',
  'fx.useGameFx.drmMods': 'Modif. {drm} ({mods})',
  'fx.useGameFx.cowers': 'Panique',
  'fx.useGameFx.rofKeptWhy':
    'jet du dé coloré {dr} : cadence de tir conservée pour {weapons} (A9.2)',
  'fx.useGameFx.rofKept': 'Cadence de tir conservée pour {weapons}',
  'fx.useGameFx.rofLost': '{weapon} perd la cadence de tir : {why}',
  'fx.useGameFx.residualFp': 'FEU RÉSIDUEL {fp}',
  'fx.useGameFx.losObstructedFt': 'LIGNE DE VUE OBSTRUÉE : PAS DE LANCE-FLAMMES À LONGUE PORTÉE',
  'fx.useGameFx.noLos': 'PAS DE LIGNE DE VUE',
  'fx.useGameFx.ftObstructedLabel':
    'Tir sur {hex} : ligne de vue obstruée : pas de lance-flammes à longue portée',
  'fx.useGameFx.ftObstructedResult':
    'pas d’attaque : un lance-flammes ne peut pas attaquer à longue portée à travers une ligne de vue obstruée ; son jet de deux dés compte quand même pour son facteur d’élimination (A22.32)',
  'fx.useGameFx.noDr': 'PAS DE JET DE DEUX DÉS : AUCUN EFFET POSSIBLE',
  'fx.useGameFx.dm': 'Désespéré',
  'fx.useGameFx.fpfLine':
    'puis test de moral normal du tir final de protection pour les tireurs : jet original des deux dés {dr}',
  'fx.useGameFx.fpfLineMods':
    'puis test de moral normal du tir final de protection pour les tireurs : jet original des deux dés {dr} ({mods})',
  'fx.useGameFx.outcomeFpf':
    'Test de moral normal du tir final de protection : {outcome} ({final} contre {target})',
  'fx.useGameFx.wpColored6': '6 coloré : coup critique, modificateur de terrain ajouté (A24.31)',
  'fx.useGameFx.wpPlaced': 'Phosphore blanc placé en {loc} (+1)',
  'fx.useGameFx.smokePlaced': 'Fumée placée en {loc} (+2)',
  'fx.useGameFx.noWp': 'pas de phosphore blanc',
  'fx.useGameFx.noSmoke': 'pas de fumée',
  'fx.useGameFx.wp': 'Phosphore',
  'fx.useGameFx.wpNmc': 'Phosphore blanc en {loc} : test de moral normal pour {units}',
  'fx.useGameFx.wpNmcCritical':
    'Phosphore blanc en {loc} : test de moral normal pour {units}, coup critique : modificateur de terrain ajouté',
  'fx.useGameFx.wpNmcAirBurst':
    'Phosphore blanc en {loc} : test de moral normal pour {units}, déflagration aérienne : modificateur de terrain ajouté',
  'fx.useGameFx.wpNoNmc': 'Phosphore blanc en {loc} : aucune unité ne fait de test de moral normal',
  'fx.useGameFx.leaderRelieved':
    '{leader} relevé : cloué jusqu’à la fin de la partie · {replacement} entre au tour {turn} ({rule})',
  'fx.useGameFx.forceChartVp': '{units} · {vp} points de victoire pour gagner ({chart})',
  'fx.useGameFx.noLeaderCreated': 'aucun chef créé (jet d’un dé : {dr})',
  'fx.useGameFx.leaderCreatedWord': 'CHEF CRÉÉ',
  'fx.useGameFx.hobBerserk': 'FURIEUX',
  'fx.useGameFx.hobDr': 'Feu de l’action, jet de deux dés {dr} → {final}',
  'fx.useGameFx.final': 'Final : {final}',
  'fx.useGameFx.elrChange': 'Expérience {from} → {to}',
  'fx.useGameFx.elrLowered': 'Niveau d’expérience abaissé',
  'fx.useGameFx.noElrLoss': 'Pas de perte de niveau d’expérience',
  'fx.useGameFx.elrNotRegained': 'Niveau d’expérience non regagné',
  'fx.useGameFx.berserkWord': 'FURIEUX',
  'fx.useGameFx.berserk': 'furieux',
  'fx.useGameFx.berserkTcPassed':
    '{unit} : test de tâche de furie {final} contre {morale} : FURIEUX',
  'fx.useGameFx.berserkTcStays':
    '{unit} : test de tâche de furie {final} contre {morale} : inchangé',
  'fx.useGameFx.noLongerBerserk': 'PLUS FURIEUX',
  'fx.useGameFx.ntcPassed': '{unit} : test de tâche normal réussi',
  'fx.useGameFx.ntcFailed': '{unit} : test de tâche normal raté : pas de tentative de mise à feu',
  'fx.useGameFx.foxhole':
    '{unit} : il faut ≤ {need} : un TROU D’HOMME {capacity}S · tâche exclusive',
  'fx.useGameFx.noFoxhole': '{unit} : il faut ≤ {need} : non · tâche exclusive',
  'fx.useGameFx.noFoxholeLabor':
    '{unit} : il faut ≤ {need} : non · travaux {labor} · tâche exclusive',
  'fx.useGameFx.flameIn': 'Flammes en {hex} : jet de {dr} aux deux dés, il faut {needed} : FLAMMES',
  'fx.useGameFx.noFireIn':
    'Flammes en {hex} : jet de {dr} aux deux dés, il faut {needed} : pas de feu',
  'fx.useGameFx.flameInDrm':
    'Flammes en {hex} : jet de {dr} aux deux dés {drm} → final {final}, il faut {needed} : FLAMMES',
  'fx.useGameFx.noFireInDrm':
    'Flammes en {hex} : jet de {dr} aux deux dés {drm} → final {final}, il faut {needed} : pas de feu',
  'fx.useGameFx.gustSpreads2': 'RAFALE : LE FEU SE PROPAGE DE 2 HEXAGONES',
  'fx.useGameFx.rubbleStands':
    'Jet d’un dé pour les décombres {dr} contre {kia} élim. : le bâtiment tient',
  'fx.useGameFx.rubbleCollapses':
    'Jet d’un dé pour les décombres {dr} contre {kia} élim. : le bâtiment S’EFFONDRE',
  'fx.useGameFx.rubbleStandsStone':
    'Jet d’un dé pour les décombres {dr} +{drm} pierre contre {kia} élim. : le bâtiment tient',
  'fx.useGameFx.rubbleCollapsesStone':
    'Jet d’un dé pour les décombres {dr} +{drm} pierre contre {kia} élim. : le bâtiment S’EFFONDRE',
  'fx.useGameFx.ftRemoved':
    '{weapon} retiré (panne : jet original des deux dés ≥ son facteur d’élimination)',
  'fx.useGameFx.ma': 'Arm. princ.',
  'fx.useGameFx.mg': 'Mitr.',
  'fx.useGameFx.commissarReplaced':
    '{from} → {to} : remplacé sous l’autorité du commissaire politique (A25.222)',
  'fx.useGameFx.elrWord': 'Expérience',
  'fx.useGameFx.elrReplacement':
    '{from} → {to} : remplacement selon le niveau d’expérience (raté de {failedBy}, niveau {elr})',
  'fx.useGameFx.elrChip': 'expérience',
  'fx.useGameFx.noSmokeWord': 'PAS DE FUMÉE',
  'fx.useGameFx.noSmokeNotFired': 'pas de fumée (pas de tir)',
  'fx.useGameFx.smokeWord': 'FUMÉE',
  'fx.useGameFx.intensiveFire': 'Tir intensif',
  'fx.useGameFx.smoke': 'Fumée',
  'fx.useGameFx.toHit': 'Toucher {th}',
  'fx.useGameFx.toHitRed': 'Toucher {th} (rouge)',
  'fx.useGameFx.wpShot': 'Phosphore blanc placé',
  'fx.useGameFx.wpShotCritical': 'Phosphore blanc placé (coup critique)',
  'fx.useGameFx.smokeShot': 'Fumée placée',
  'fx.useGameFx.smokeShotCritical': 'Fumée placée (coup critique)',
  'fx.useGameFx.keepsRof': 'conserve la cadence de tir',
  'fx.useGameFx.gunRofKeptWhy': 'jet du dé coloré {dr} : conserve la cadence de tir (C2.24)',
  'fx.useGameFx.losesRof': 'perd la cadence de tir : {why}',
  'fx.useGameFx.manhandleDetail': 'Mise en mvt {m} · modif. {drm}',
  'fx.useGameFx.aerialAf': 'Blindage aérien',
  'fx.useGameFx.toKill': 'Pour détruire : {aim}',
  'fx.useGameFx.molToKill': 'Cocktail Molotov, pour détruire : {aim}',
  'fx.useGameFx.ftToKill': 'Lance-flammes, pour détruire : {aim}',
  'fx.useGameFx.noTkNumber': '{ammo} n’a pas de facteur de destruction',
  'fx.useGameFx.tkDetail':
    '{ammo} facteur de destruction {tk} − blindage {af} = facteur final {final} · détruit sous {final}',
  'fx.useGameFx.tkDetailCritical':
    '{ammo} coup critique ×2 facteur de destruction {tk} − blindage {af} = facteur final {final} · détruit sous {final}',
  'fx.useGameFx.tkDetailAerial':
    '{ammo} facteur de destruction {tk} − blindage aérien {af} = facteur final {final} · détruit sous {final}',
  'fx.useGameFx.tkDetailCriticalAerial':
    '{ammo} coup critique ×2 facteur de destruction {tk} − blindage aérien {af} = facteur final {final} · détruit sous {final}',
  'fx.useGameFx.stunWord': 'SECOUÉ',
  'fx.useGameFx.stun': 'Secoué',
  'fx.useGameFx.paatcPassed': 'TEST ANTICHAR RÉUSSI',
  'fx.useGameFx.paatcFailed': 'TEST ANTICHAR RATÉ · CLOUÉ',
  'fx.useGameFx.paatcLabel': 'Test antichar : {unit} contre {vehicle}',
  'fx.useGameFx.paatcMoraleDrm': 'moral {morale} · modif. {drm}',
  'fx.useGameFx.failsPinned': 'échoue : cloué',
  'fx.useGameFx.ccReactionVs': 'Tir de réaction en combat rapproché contre {vehicle}',
  'fx.useGameFx.ccvDetail': 'Val. combat {ccv} · modif. {drm}',
  'fx.useGameFx.ccvDetailThird': 'Val. combat {ccv} · modif. {drm} · troisième dé {third}',
  'fx.useGameFx.thrownDcVs': 'Charge lancée : jet de position aux deux dés contre {vehicle}',
  'fx.useGameFx.dcPlacementVs': 'Pose de charge de démolition contre {vehicle}',
  'fx.useGameFx.drmFinal': 'Modif. {drm} · {final}',
  'fx.useGameFx.againstAerialAf': 'contre le blindage aérien {af}',
  'fx.useGameFx.ceCrewOnly': 'sur l’équipage exposé seulement',
  'fx.useGameFx.afvSpared': 'Tir de zone sur les autres, le blindé est épargné',
  'fx.useGameFx.stunRecallWord': 'SECOUÉ · RAPPEL',
  'fx.useGameFx.buttonsUp': 'ÉQUIPAGE PROTÉGÉ',
  'fx.useGameFx.unconfirmedKill': 'DESTRUCTION NON CONFIRMÉE',
  'fx.useGameFx.throwsDc': 'LANCE UNE CHARGE',
  'fx.useGameFx.dc': 'Ch. démol.',
  'fx.useGameFx.setDcMalfunction':
    'PANNE : jet de {dr} aux deux dés ≥ facteur d’élimination {x} ; la charge posée est retirée, pas d’attaque',
  'fx.useGameFx.setDcMalfunctionEnemies':
    'PANNE : jet de {dr} aux deux dés +{enemies} (unités ennemies présentes) ≥ facteur d’élimination {x} ; la charge posée est retirée, pas d’attaque',
  'fx.useGameFx.dcMalfunction':
    'PANNE : jet de deux dés ≥ facteur d’élimination {x} ; la charge est retirée, pas d’attaque',
  'fx.useGameFx.setDcNtc': 'Test de tâche normal de charge posée',
  'fx.useGameFx.setDcNtcFor': 'Test de tâche normal de charge posée pour {unit}',
  'fx.useGameFx.ntcNeed': '2 dés ≤ {need} (moral {morale})',
  'fx.useGameFx.ntcNeedDrm': '2 dés ≤ {need} (moral {morale}, {drm})',
  'fx.useGameFx.detonates': 'réussit : la charge posée saute',
  'fx.useGameFx.noDetonation':
    'échoue : pas de détonation (compte quand même comme usage de l’arme de soutien)',
  'fx.useGameFx.setDcDrFor': 'jet d’un dé de charge posée pour {unit}',
  'fx.useGameFx.setDcNeed': '1 dé ≤ taille {us}',
  'fx.useGameFx.setDcNeedLeader': '1 dé ≤ taille {us} ({drm} chef)',
  'fx.useGameFx.dcSet': 'CHARGE POSÉE',
  'fx.useGameFx.notSetStays': 'NON POSÉE : l’unité garde la charge',
  'fx.useGameFx.setDcDestroyed':
    'la charge posée est détruite (destruction aléatoire d’arme de soutien)',
  'fx.useGameFx.setDcSurvives': 'la charge posée survit',
  'fx.useGameFx.mol': 'Molotov',
  'fx.useGameFx.noMolWord': 'PAS DE MOLOTOV',
  'fx.useGameFx.molCheck': 'Test de Molotov : {unit}',
  'fx.useGameFx.molCheckKindling': 'Test de Molotov : {unit} (mise à feu)',
  'fx.useGameFx.molCheckDetail':
    '1 dé : {dr} · a un cocktail Molotov sur un final de 1-3 (A22.611)',
  'fx.useGameFx.molCheckDetailDrm':
    '1 dé : {dr} {drm} ({notes}) = {final} · a un cocktail Molotov sur un final de 1-3 (A22.611)',
  'fx.useGameFx.molKindling': 'Molotov : +2 aux deux dés de mise à feu',
  'fx.useGameFx.molAfv': 'Molotov : le jet de deux dés de l’attaque est son jet pour détruire',
  'fx.useGameFx.molFp': 'Molotov : +4 de puissance de feu',
  'fx.useGameFx.noMolKindling': 'pas de Molotov : la tentative continue sans modificateur',
  'fx.useGameFx.noMolNoAttack': 'pas de Molotov : pas d’attaque',
  'fx.useGameFx.noMol': 'pas de Molotov',
  'fx.useGameFx.molThrowerBreaks': 'LANCEUR DU MOLOTOV DÉMORALISÉ',
  'fx.useGameFx.molColored6Breaks':
    'jet du dé coloré 6 : le lanceur du Molotov est démoralisé ; sa puissance de feu et le Molotov sont annulés ; {flame} (A22.6111)',
  'fx.useGameFx.molColored6':
    'jet du dé coloré 6 : sa puissance de feu et le Molotov sont annulés ; {flame} (A22.6111)',
  'fx.useGameFx.molColored1': 'jet du dé coloré 1 : {flame} (A22.6111)',
  'fx.useGameFx.molThrowerBroke':
    '6 coloré : {unit} est démoralisé ; sa puissance de feu et le Molotov sont annulés · {flame}',
  'fx.useGameFx.molThrowerBerserk':
    '6 coloré : {unit} est furieux, donc pas d’effet ; sa puissance de feu et le Molotov sont annulés · {flame}',
  'fx.useGameFx.molTkNegated':
    '6 coloré : la tentative de destruction du Molotov est annulée, pas d’attaque collatérale (A22.612)',
  'fx.useGameFx.collateral':
    'attaque collatérale sur l’équipage exposé : colonne {column} +{drm} → {result}',
  'fx.useGameFx.afvHit': 'Blindé touché ({location}) : {result}',
  'fx.useGameFx.noEffectOnAfv': 'aucun effet sur le blindé',
  'fx.useGameFx.unconfirmedKillResult': 'Destruction non confirmée',
  'fx.useGameFx.stalls': 'cale : {mp} points de mouvement perdus',
  'fx.useGameFx.bogDetail': 'Modif. {drm} · enlisement sur 12',
  'fx.useGameFx.bogDetailMods': 'Modif. {drm} ({mods}) · enlisement sur 12',
  'fx.useGameFx.bogged': 'ENLISÉ',
  'fx.useGameFx.freedMp': 'libéré ({mp} PM)',
  'fx.useGameFx.inMotion': 'EN MOUVEMENT',
  'fx.useGameFx.pfRoll': '1 dé : {dr}',
  'fx.useGameFx.pfRollDrm': '1 dé : {dr} {drm} = {final}',
  'fx.useGameFx.pfDetail': '{roll} · un final de 1-3 trouve un Panzerfaust',
  'fx.useGameFx.pfDetailNotes': '{roll} · un final de 1-3 trouve un Panzerfaust ({notes})',
  'fx.useGameFx.hasPf': 'a un Panzerfaust : le tire',
  'fx.useGameFx.noPfShot': 'pas de tir de Panzerfaust',
  'fx.useGameFx.noPfPinned': 'pas de Panzerfaust, cloué (6 original)',
  'fx.useGameFx.noPfBroken': 'pas de Panzerfaust, démoralisé (6 original en étant cloué)',
  'fx.useGameFx.noPfShotWord': 'PAS DE TIR DE PANZERFAUST',
  'fx.useGameFx.noPfPinnedWord': 'PAS DE PANZERFAUST · CLOUÉ',
  'fx.useGameFx.noPfBrokenWord': 'PAS DE PANZERFAUST · DÉMORALISÉ',
  'fx.useGameFx.dispersedSmoke': 'Fumée dispersée placée',
  'fx.useGameFx.noSmokeLower': 'pas de fumée',
  'fx.useGameFx.motionNeeds':
    'il faut ≤ {mp} (points ou facteurs de mouvement dépensés dans sa ligne de vue)',
  'fx.useGameFx.ce': 'Exposé',
  'fx.useGameFx.bu': 'Fermé',
} satisfies TranslationOf<typeof english>;
