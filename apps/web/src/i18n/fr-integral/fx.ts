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
  'fx.sniperBeats.effectCrewPinned': 'ÉQUIPAGE CLOUÉ',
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
  'fx.useGameFx.immobTcPassed': 'TEST DE TÂCHE RÉUSSI',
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
  'fx.oba.chit.back': 'Jeton d’accès à la batterie, face cachée',
  'fx.oba.step.ar': 'Demande',
  'fx.oba.step.sr': 'Réglage',
  'fx.oba.step.ffe1': 'Eff. 1',
  'fx.oba.step.ffe2': 'Eff. 2',
  'fx.oba.step.ffeC': 'Eff. C',
  'fx.oba.card.fp': 'Explosif, puissance 20',
  'fx.oba.card.stepsAria': 'Étapes de la mission de tir',
  'fx.oba.card.noMission': 'Aucune mission de tir',
  'fx.oba.card.missionSr': 'Coup de réglage en {hex}',
  'fx.oba.card.missionAr': 'Demande de tir en {hex}',
  'fx.oba.card.missionArDirect': '{mission} · demande de tir en {hex}',
  'fx.oba.card.missionFfe': 'Concentration explosive · {stage} en {hex}',
  'fx.oba.card.missionHarass': 'Tir de harcèlement · Eff. 1 en {hex}',
  'fx.oba.card.missionRocket': 'Artillerie à roquettes · Eff. 1 en {hex}',
  'fx.oba.card.missionSmoke': 'Concentration de fumée · Eff. 1 en {hex}',
  'fx.oba.card.missionWp': 'Concentration au phosphore · Eff. 1 en {hex}',
  'fx.oba.card.missionBarrage': 'Barrage · Eff. 1 passant par {hex}',
  'fx.oba.card.missionCreeping': 'Barrage roulant · passant par {hex}',
  'fx.oba.radio.label': 'Contact radio',
  'fx.oba.radio.phoneLabel': 'Contact par téléphone de campagne',
  'fx.oba.radio.need': '2 dés ≤ {need}',
  'fx.oba.radio.needDrm': '2 dés ≤ {need} ({drm})',
  'fx.oba.draw.kicker': 'Accès à la batterie',
  'fx.oba.draw.extraWhy':
    'Un ennemi sur la demande de tir n’est pas connu de l’observateur (C1.21)',
  'fx.oba.verdict.accessLine': 'Accès à la batterie · placez la demande de tir',
  'fx.oba.verdict.extraLine':
    'La demande de tir reste en place · le jeton est remélangé dans la pioche',
  'fx.oba.verdict.noAccessLine': 'Mission de tir annulée · Eff. C retiré',
  'fx.oba.verdict.lostLine':
    'Deuxième jeton rouge · plus d’artillerie hors carte de cette batterie',
  'fx.oba.verdict.accessLineShort': 'Accès à la batterie : placez la demande de tir.',
  'fx.oba.verdict.extraLineShort':
    'La demande de tir reste en place ; le jeton retourne dans la pioche.',
  'fx.oba.verdict.noAccessLineShort': 'Mission de tir annulée ; Eff. C retiré.',
  'fx.oba.call.contactText':
    'Clic droit sur l’observateur en T3, puis choisissez Contact radio, ou tirez normalement',
  'fx.oba.call.arTitle': 'Placer la demande de tir',
  'fx.oba.call.arText':
    'Cliquez sur un hexagone éclairé : un emplacement que l’observateur peut voir',
  'fx.oba.call.correctTitle': 'Corriger le coup de réglage',
  'fx.oba.call.correctText':
    'Cliquez sur un hexagone à 18 hexagones au plus du coup de réglage pour la nouvelle demande de tir',
  'fx.oba.call.correctFfeTitle': 'Corriger le tir d’efficacité',
  'fx.oba.call.correctFfeText':
    'Cliquez sur un hexagone à 3 hexagones au plus du tir d’efficacité pour la nouvelle demande de tir',
  'fx.oba.wheel.contact': 'Contact radio',
  'fx.oba.wheel.contactHint':
    'Jet de deux dés ≤ 8 pour joindre la batterie. L’observateur ne fait rien d’autre que de l’artillerie hors carte pendant cette phase (C1.2, C1.6).',
  'fx.oba.wheel.fireHint':
    'Tirer normalement : pas de contact radio pour cette batterie pendant cette phase',
  'fx.oba.wheel.kindle': 'Mettre le feu…',
  'fx.oba.wheel.leave': 'Laisser le réglage',
  'fx.oba.wheel.leaveHint': 'Le coup de réglage reste où il est (C1.331)',
  'fx.oba.wheel.correctHint':
    'Placez une demande de tir jusqu’à 18 hexagones pour un nouveau jet de précision d’un dé (C1.4)',
  'fx.oba.wheel.correctConvert': 'Corriger, puis tir d’efficacité',
  'fx.oba.wheel.correctConvertHint':
    'Conversion prédésignée : corrigez le coup de réglage, puis il devient un tir d’efficacité 1 du type choisi (C1.332, C1.7)',
  'fx.oba.wheel.convert': 'Convertir en tir d’efficacité 1',
  'fx.oba.wheel.convertNo':
    'L’observateur ne voit ni le niveau de base de {hex} ni un ennemi connu dans cet hexagone ou à côté (C1.333)',
  'fx.oba.wheel.cancelSr': 'Annuler le réglage',
  'fx.oba.wheel.cancelSrHint':
    'Retirer le coup de réglage ; une nouvelle demande de tir peut être placée (C1.336)',
  'fx.oba.mission.he': 'Concentration explosive',
  'fx.oba.mission.harass': 'Tir de harcèlement',
  'fx.oba.mission.smoke': 'FUMÉE',
  'fx.oba.mission.wp': 'Phosphore',
  'fx.oba.ar.noteTitle': 'Demande de tir en {hex}',
  'fx.oba.ar.knownNote': 'Un ennemi connu est ici : pas de jeton supplémentaire.',
  'fx.oba.ar.extraNote':
    'Le « ? » voisin en K5 n’est pas connu de l’observateur : un jeton supplémentaire est d’abord tiré (C1.21).',
  'fx.oba.ar.clickHint': 'Cliquez pour placer · précision : 1 dé ≤ 2',
  'fx.oba.ar.noLosTitle': 'Pas de ligne de vue vers {hex}',
  'fx.oba.ar.noLosRule': 'C1.3 : la demande de tir se place dans la ligne de vue de l’observateur',
  'fx.oba.error.accuracy': 'Précision (1 dé)',
  'fx.oba.error.errorDr': 'Erreur (2 dés)',
  'fx.oba.error.direction': 'Dé coloré {side} : côté d’hexagone {side}',
  'fx.oba.error.extent': 'Dé blanc {n} : {n} hexagones le long de la rangée d’hexagones',
  'fx.oba.error.srTitle': 'Le coup de réglage tombe en {hex}',
  'fx.oba.correct.title': 'Correction : {n} hexagones',
  'fx.oba.correct.ffeTitle': 'Correction du tir d’efficacité : {n} hexagones',
  'fx.oba.correct.cap': 'Une erreur tombe au plus à {n} hexagones de la demande de tir (orange)',
  'fx.oba.correct.convert':
    'Puis conversion en tir d’efficacité 1 · précision : modif. 1 dé +{drm}',
  'fx.oba.correct.reach': 'portée de {n} hexagones',
  'fx.oba.ffe.incomingNote': 'Eff. 1 · concentration explosive · puissance 20 dans chaque hexagone',
  'fx.oba.ffe.mc1': 'Moral +1',
  'fx.oba.ffe.mc2': 'Moral +2',
  'fx.oba.ffe.nmc': 'Moral normal',
  'fx.oba.ffe.ptc': 'Fixation',
  'fx.oba.ffe.tem': 'Terrain +{tem}',
  'fx.oba.ffe.wpNmc': 'Moral normal (phosphore)',
  'fx.oba.ffe.wpBadge': 'Phosphore',
  'fx.oba.ffe.enterTitle': 'Entrée dans la zone d’impact',
  'fx.oba.ffe.enterNote': 'Le 5-2-7 entre en P4 : le tir d’efficacité 2 l’y attaque (C1.51).',
  'fx.oba.ffe.enterSub': 'Puissance 20 · verger',
  'fx.oba.ffe.toFfe2': 'Eff. 1 → Eff. 2',
  'fx.oba.ffe.toFfeC': 'Eff. 2 → Eff. C',
  'fx.oba.ffe.toFfeCNote':
    'N’attaque que les unités qui entrent ; marque l’hexagone pour la mission suivante (C1.34).',
  'fx.oba.variant.harassTitle': 'Tir de harcèlement',
  'fx.oba.variant.harassNote':
    '19 hexagones, ⅓ de la puissance explosive, tir d’efficacité bleu (C1.72).',
  'fx.oba.variant.rocketTitle': 'Artillerie à roquettes',
  'fx.oba.variant.rocketNote':
    'Pas de coup de réglage, pas de correction ; erreur automatique ; 19 hexagones à pleine puissance de feu (C1.9).',
  'fx.oba.variant.smokeTitle': 'Concentration de fumée',
  'fx.oba.variant.smokeNote':
    'Pas d’attaque explosive : un pion de fumée dans chaque hexagone de la zone d’impact (C1.71).',
  'fx.oba.variant.wpTitle': 'Concentration au phosphore',
  'fx.oba.variant.wpNote':
    'Phosphore blanc dans chaque hexagone de la zone d’impact ; chaque unité vulnérable qui s’y trouve effectue un test de moral normal (C1.71).',
  'fx.oba.variant.smokeBarrageTitle': 'Barrage de fumée',
  'fx.oba.variant.wpBarrageTitle': 'Barrage au phosphore',
  'fx.oba.variant.barrageNote':
    'Neuf hexagones le long d’une rangée d’hexagones, une colonne de la table des tirs d’infanterie plus bas ; un pion de barrage à chaque extrémité pointe vers le tir d’efficacité (E12.11, E12.5).',
  'fx.oba.variant.creepingTitle': 'Barrage roulant',
  'fx.oba.variant.creepingNote':
    'Pas d’observateur : corrigé vers son hexagone de visée à chaque phase de tir d’appui, d’environ deux hexagones le long de sa rangée d’hexagones (E12.7).',
  'fx.oba.verdict.extraRedLine': 'La demande de tir est retirée · le jeton retourne dans la pioche',
  'fx.oba.verdict.extraRedLineShort':
    'Jeton rouge supplémentaire : la demande de tir est retirée et le jeton retourne dans la pioche.',
  'fx.oba.live.rocketName': 'Batterie d’artillerie à roquettes {side} de {caliber}mm',
  'fx.oba.bombard.title': 'Bombardement {side}',
  'fx.oba.bombard.areaLine': '{area} : {count} hexagones',
  'fx.oba.bombard.sparedLine': 'Rangées {coords} épargnées ({count} hexagones)',
  'fx.oba.bombard.impactLine': '{count} hexagones sous le barrage',
  'fx.oba.bombard.resultLine': '{count} hexagones touchés',
  'fx.oba.bombard.offDr': 'jet final d’un dé {dr}',
  'fx.oba.live.fp': 'Explosif, puissance {fp}',
  'fx.oba.live.fpDrm': 'Explosif, puissance {fp} ({drm})',
  'fx.oba.live.accessLine': 'Accès à la batterie · une demande de tir peut être placée (C1.3)',
  'fx.oba.live.accessLineShort':
    'Accès à la batterie : une demande de tir peut être placée (C1.3).',
  'fx.oba.live.arRule':
    'C1.3 : sa ligne de vue est vérifiée maintenant que la demande de tir est posée',
  'fx.oba.live.noLosLine':
    'Aucune ligne de vue de l’observateur vers un emplacement de l’hexagone : la demande de tir est retirée et ses actions d’artillerie hors carte prennent fin pour cette phase.',
  'fx.oba.live.offRed':
    'Jeton rouge : toutes les demandes de tir, coups de réglage et tirs d’efficacité de la batterie sont retirés ; la mission de tir est annulée (C1.21).',
  'fx.oba.live.offVoluntary':
    'Contact abandonné : l’accès est perdu et la mission de tir annulée (C1.22).',
  'fx.oba.live.offOpponent':
    'Pas de ligne de vue vers la demande de tir : l’adversaire annule la mission de tir ; l’accès est perdu (C1.3).',
  'fx.oba.live.offLifted': 'Le barrage roulant est levé (E12.76).',
  'fx.oba.live.barrageFireNote': '{stage} · barrage · puissance {fp} dans chacun des {n} hexagones',
  'fx.oba.live.smokeBarrageFireNote': '{stage} · {mission} dans chacun des {n} hexagones',
  'fx.oba.live.barrageRule':
    'Neuf hexagones le long de sa rangée d’hexagones, un pion de barrage à chaque extrémité ; +1 de gêne visuelle à travers lui (E12.11, E12.5)',
  'fx.oba.live.creepingRule':
    'Un barrage roulant : ni observateur ni radio ; il se corrige lui-même vers son hexagone de visée (E12.7)',
  'fx.oba.live.creepPlaced': 'Le barrage roulant tombe sur son hexagone préenregistré (E12.73).',
  'fx.oba.live.creepMoved':
    'Le barrage roulant avance de deux hexagones le long de sa rangée d’hexagones vers son hexagone de visée (E12.74).',
  'fx.oba.live.creepPreGamePfph':
    'Le barrage roulant tombe, comme en phase de tir d’appui, avant le premier tour de jeu (E12.72).',
  'fx.oba.live.creepPreGameDfph':
    'Le barrage roulant tombe de nouveau, comme en phase de tir défensif, avant le premier tour de jeu (E12.72).',
  'fx.oba.live.creepPreGameRule':
    'Ses tours d’avant-partie : le jet de délai d’un dé divisé par deux (E12.72)',
  'fx.oba.live.creepLiftTitle': 'Le barrage roulant est levé',
  'fx.oba.live.creepLiftNoCorrection':
    'Il ne reste aucun hexagone plus proche de deux hexagones de son hexagone de visée vers lequel se corriger.',
  'fx.oba.live.timingLabel': 'Délai, 1 dé (E12.72)',
  'fx.oba.live.aimTag': 'Hex. de visée',
  'fx.oba.live.offTiming': 'Délai, 1 dé {dr} : {n} tours d’avant-partie',
  'fx.oba.live.offFfeCToSr': 'Le tir d’efficacité C cède la place à un coup de réglage (C1.341).',
  'fx.oba.live.offFfeC': 'Le tir d’efficacité C est retiré (C1.343, C1.22).',
  'fx.oba.live.accNeedDrm': 'il faut ≤ {need}, modif. {drm}',
  'fx.oba.live.accDrm':
    'modif. +{drm} contre ≤ {need} : il ne peut pas être précis, pas de jet d’un dé (C1.4, exemple)',
  'fx.oba.live.accRocket':
    'Artillerie à roquettes : pas de jet de précision ; elle n’est jamais précise (C1.9)',
  'fx.oba.live.accNever': 'L’artillerie hors carte russe n’est jamais précise (A25.212)',
  'fx.oba.live.accMust': 'Il devait être corrigé : pas de jet de précision (C1.335)',
  'fx.oba.live.extent': {
    one: 'Dé blanc {n} : {count} hexagone le long de la rangée d’hexagones',
    other: 'Dé blanc {n} : {count} hexagones le long de la rangée d’hexagones',
  },
  'fx.oba.live.extentCreep': 'Un hexagone le long de la rangée d’hexagones (E12.74)',
  'fx.oba.live.srOffTitle': 'Le coup de réglage tombe hors de la carte',
  'fx.oba.live.srOffNote':
    'Laissé là où il est tombé, à côté de l’aire de jeu : pas de hauteur d’explosion, hors de la ligne de vue de l’observateur.',
  'fx.oba.live.srFromFfeC':
    'Le tir d’efficacité C devient un coup de réglage dans son hexagone ; il peut être corrigé ou laissé (C1.341).',
  'fx.oba.live.ffeTitle': 'Tir d’efficacité 1 en {hex}',
  'fx.oba.live.ffeNote':
    'Concentration explosive : l’hexagone et les six qui l’entourent forment sa zone d’impact.',
  'fx.oba.live.ffeMoved': 'Le tir d’efficacité est corrigé vers son nouvel hexagone.',
  'fx.oba.live.pickDist': '{n} hexagones du pion',
  'fx.oba.live.pickCap': 'Une erreur tombe au plus à {n} de la demande de tir (orange)',
  'fx.oba.live.pickConvert': 'Puis converti en tir d’efficacité 1 · précision : modif. 1 dé +{drm}',
  'fx.oba.live.pickAccuracy':
    'Précis sur un jet d’un dé ≤ {need}{drm}, plus les gênes visuelles le long de sa ligne de vue',
  'fx.oba.live.pickAccuracyPreReg':
    'Précis sur un jet original d’un dé ≤ 4 : ni modificateur ni gêne visuelle (C1.732)',
  'fx.oba.live.pickNoAccuracy': 'Il ne peut pas être précis : un jet d’erreur aux deux dés suit',
  'fx.oba.live.pickLos': 'Sa ligne de vue est vérifiée une fois la demande de tir posée (A6.11)',
  'fx.oba.live.pickArText':
    'Cliquez sur n’importe quel hexagone pour la demande de tir : la ligne de vue de l’observateur vers cet hexagone est vérifiée une fois la demande posée',
  'fx.oba.live.pickConvertTitle': 'Corriger le coup de réglage, puis le convertir',
  'fx.oba.live.pickStopHint': 'Ne choisir aucun hexagone pour l’instant (Échap)',
  'fx.oba.live.offSr': 'Coup de réglage en {hex}',
  'fx.oba.live.offDr': '1 dé {dr}{drm}, il faut ≤ {need}',
  'fx.oba.live.offNoDr': 'Pas de jet de précision : un jet d’erreur aux deux dés suit',
  'fx.oba.live.offRocketNoDr':
    'Artillerie à roquettes : pas de jet de précision, toujours le jet d’erreur aux deux dés (C1.9)',
  'fx.oba.live.ffeFireNote':
    '{stage} · concentration explosive · puissance {fp} dans chaque hexagone',
  'fx.oba.live.rocketFireNote':
    '{stage} · artillerie à roquettes · puissance {fp} dans chacun des 19 hexagones',
  'fx.oba.live.rocketRule':
    'Artillerie à roquettes : la zone d’impact du tir de harcèlement à pleine puissance de feu, sans coup de réglage ni correction (C1.9)',
  'fx.oba.live.ffeFireRule':
    'Toute unité de la zone d’impact, amie ou ennemie : un jet de deux dés par hexagone (C1.5)',
  'fx.oba.live.ffeNobody': 'Rien à attaquer dans la zone d’impact',
  'fx.oba.live.ffeNoResult': 'Aucun résultat dans aucun hexagone',
  'fx.oba.live.ffeBadgeNote':
    '{n} hexagones lancés, {hit} avec un résultat : chaque badge montre son jet final ; la liste, le jet final avec le jet original entre parenthèses quand ils diffèrent',
  'fx.oba.live.ffeSub': 'Colonne {column} · modif. {drm}',
  'fx.oba.live.ffeEnterMove': 'Une unité entre en {hex} : le tir d’efficacité l’y attaque (C1.51)',
  'fx.oba.live.ffeEnterAdvance':
    'Une unité progresse en {hex} : le tir d’efficacité l’y attaque (C1.51)',
  'fx.oba.live.ffeEnterRout':
    'Une unité fait sa déroute en {hex} : le tir d’efficacité l’y attaque (C1.51)',
  'fx.oba.live.ffeEnterRule':
    'Son propre jet de deux dés ; seules les unités qui entrent sont touchées (C1.51)',
  'fx.oba.live.extentHalved': {
    one: 'Blanc {n}, divisé par deux : {count} hexagone dans le sens de la rangée (C1.732)',
    other: 'Blanc {n}, divisé par deux : {count} hexagones dans le sens de la rangée (C1.732)',
  },
  'fx.oba.live.pickDirectTitle': '{mission} sur un hexagone préenregistré',
  'fx.oba.live.pickDirectText':
    'Cliquez l’un des hexagones préenregistrés cerclés : un tir d’efficacité 1 tombe directement sur la demande de tir, sans coup de réglage (C1.731)',
  'fx.oba.live.preRegAcc':
    'Hexagone préenregistré : un jet original d’un dé ≤ 4, sans modificateur de gêne visuelle (C1.732)',
  'fx.oba.live.preRegTitle': 'Hexagone préenregistré {hex}',
  'fx.oba.live.preRegNote':
    'Précis sur un jet d’un dé ≤ 4 ; une erreur tombe deux fois moins loin (C1.732).',
  'fx.oba.live.preRegDirect':
    'Pas de coup de réglage : un tir d’efficacité 1 de {mission} tombe directement sur la demande de tir (C1.731).',
  'fx.oba.live.ffeDirect':
    '{mission} sur son hexagone préenregistré, sans coup de réglage (C1.731).',
  'fx.oba.live.ffeMistaken': 'Une attaque par erreur, sans coup de réglage (E7.62).',
  'fx.oba.live.ffeRocket':
    'L’artillerie à roquettes ne place pas de coup de réglage : le tir d’efficacité 1 tombe là où sa demande de tir s’est arrêtée (C1.9).',
  'fx.oba.live.ffeNoteType': '{mission} : sa zone d’impact telle qu’elle est montrée (C1.7).',
  'fx.oba.live.smokeFireNote':
    '{stage} · fumée : pas d’attaque explosive, un pion de fumée dans chaque hexagone de la zone d’impact',
  'fx.oba.live.wpFireNote':
    '{stage} · phosphore : un jet de deux dés par hexagone, puis un test de moral normal pour chaque unité vulnérable qui s’y trouve',
  'fx.oba.live.harassFireNote':
    '{stage} · tir de harcèlement · puissance {fp} dans chacun de ses 19 hexagones',
  'fx.oba.live.harassRule':
    'Un tiers de la puissance explosive sur deux hexagones autour ; un coup critique à pleine puissance doublée (C1.72, C3.75)',
  'fx.oba.live.smokeRule':
    'Fumée pleine en phase de tir d’appui, dispersée en phase de tir défensif ; elle dérive et se dissipe comme toute autre (C1.71, C8.51)',
  'fx.oba.live.smokeBarredTitle': 'Pas de fumée ici',
  'fx.oba.live.smokeBarred':
    '{n} hexagones n’en reçoivent pas : marais, obstacle aquatique ou hexagone intérieur de bâtiment (C1.71, C8.52).',
  'fx.night.ir.gone': 'Le tireur de l’obus éclairant n’est plus sur la carte',
  'fx.night.ir.methodTitle': 'Obus éclairant en {hex} : quelle méthode ?',
  'fx.night.ir.methodText':
    'Les deux méthodes peuvent le placer ici. La méthode 2 divise par deux sa dérive en direction aléatoire ; la méthode 3 dérive du jet entier du dé blanc (E1.932).',
  'fx.night.ir.pickTitle': 'Tirer un obus éclairant : {who}',
  'fx.night.ir.pickText':
    'Cliquez l’hexagone où placer l’obus éclairant : les hexagones où il peut aller sont entourés (E1.932).',
  'fx.night.ir.hexNote': 'Obus éclairant vers {hex}',
  'fx.night.ir.method2':
    'Méthode 2 : un hexagone de lueur de départ ou d’unité ennemie connue dans la ligne de vue, ou le long de la ligne de vue vers l’un d’eux ; la dérive est divisée par deux (E1.932)',
  'fx.night.ir.method3':
    'Méthode 3 : exactement à six hexagones, ou à un multiple entier de six ; la dérive entière (E1.932)',
  'fx.night.ir.usageOk': 'Jet d’utilisation de l’obus éclairant réussi',
  'fx.night.ir.usageFail': 'Pas d’obus éclairant : le jet d’utilisation a échoué',
  'fx.night.ir.usageLine': 'Jet d’utilisation d’un dé {dr}, il faut ≤ {need} (E1.931)',
  'fx.night.ir.malf': 'Panne : pas d’obus éclairant',
  'fx.night.ir.malfLine':
    'Jet pour toucher aux deux dés {dr} ≥ facteur de panne {b} : le mortier tombe en panne ; sa lueur de départ reste (E1.932)',
  'fx.night.ir.placed': 'Obus éclairant en {hex}',
  'fx.night.ir.placedLine': {
    one: 'Méthode {method} : 2 dés {white}+{coloured} : {count} hexagone depuis {from}{halved} (E1.932)',
    other:
      'Méthode {method} : 2 dés {white}+{coloured} : {count} hexagones depuis {from}{halved} (E1.932)',
  },
  'fx.night.ir.placedLineStay':
    'Méthode {method} : 2 dés {white}+{coloured} : il reste en {from}{halved} (E1.932)',
  'fx.night.ir.missionDone': 'Mission de tir d’obus éclairants terminée',
  'fx.night.nvr': 'Vis. nuit {n}',
  'fx.night.nvrHint':
    'Portée de visibilité nocturne {n} : une unité voit un emplacement à {n} hexagones ou moins, un emplacement éclairé ou une lueur de départ (E1.1)',
  'fx.night.plane.pickEdgeTitle': 'Avion d’observation : son hexagone de bord',
  'fx.night.plane.pickEdgeText':
    'Cliquez l’hexagone du bord de carte ami depuis lequel l’avion observe (E7.61).',
  'fx.night.plane.pickTargetTitle': 'Avion d’observation au-dessus de {hex} : sa cible',
  'fx.night.plane.pickTargetText':
    'Cliquez l’hexagone de la zone d’impact prévue : l’unité ennemie la plus facile à repérer dans la ligne de vue de l’avion à l’intérieur de celle-ci est la cible (E7.61).',
  'fx.night.plane.moveTitle': 'Avion d’observation : déplacez-le pour l’attaque par erreur',
  'fx.night.plane.moveText':
    'Cliquez l’hexagone du bord de carte ami du propriétaire de l’avion depuis lequel il observe ; les hexagones où votre correction peut aller et qu’il verrait sont cerclés (E7.61, E7.62).',
  'fx.night.plane.moveSees': 'Voit {n} des {of} hexagones où la correction peut aller',
  'fx.night.plane.moveOwnTitle': 'Avion d’observation : déplacez-le',
  'fx.night.plane.moveOwnText':
    'Cliquez l’hexagone du bord de carte ami depuis lequel il observe ; ses vérifications de ligne de vue aérienne se font depuis là. Les hexagones d’unités ennemies connues qu’il verrait sont cerclés (E7.61).',
  'fx.night.plane.moveOwnSees':
    'Voit {n} des {of} hexagones où se trouvent des unités ennemies connues',
  'fx.night.plane.tcNeed': 'Test de tâche de repérage : 2 dés ≤ {need}, modif. {drm} (E7.3)',
  'fx.night.plane.label': 'Avion d’observation ({battery})',
  'fx.night.plane.tcLine':
    'Test de tâche de repérage aux deux dés {dr}{drm} = {final}, il faut ≤ {need} (E7.61)',
  'fx.night.plane.mistakeTail': ' · une attaque par erreur (E7.62)',
  'fx.night.plane.recallTail': ' · l’avion est rappelé à la fin de la phase (E7.31)',
  'fx.night.plane.recalled': 'Rappelé (E7.31)',
  'fx.night.plane.mistake': 'Attaque par erreur contre le camp {side}',
  'fx.night.plane.observer': 'Avion d’observation',
} satisfies TranslationOf<typeof english>;
