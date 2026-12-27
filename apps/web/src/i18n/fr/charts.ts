import type { TranslationOf } from '..';
import type { charts as english } from '../en/charts';

/** The French text of the charts (src/panels/Charts.tsx): the Cote 1664 terms of ASL, as the glossary gives them. */
export const charts = {
  'charts.binder.title': 'Tables',
  'charts.binder.windowTitle': 'Tables · Open ASL',
  'charts.binder.kicker': 'Aide-mémoire',
  'charts.binder.sections': 'Sections des tables',
  'charts.binder.tabTitle': '{section} ({n})',
  'charts.binder.hintTurn': '{first}–{last} {back} {forward} changer de page',
  'charts.binder.hintCloseWindow': '{esc} fermer la fenêtre',
  'charts.binder.hintClose': '{c} {esc} fermer',
  'charts.binder.escKey': 'Échap',
  'charts.binder.popOut': 'Détacher',
  'charts.binder.popOutTitle':
    'Ouvrir les tables dans une fenêtre à part, à garder à côté de la partie ou sur un second écran',
  'charts.binder.close': 'Fermer',
  'charts.binder.closeWindow': 'Fermer la fenêtre',
  'charts.section.fire': 'Tir d’infanterie',
  'charts.section.fireBlurb': 'IFT, DRM, FP',
  'charts.section.cc': 'Combat rapproché',
  'charts.section.ccBlurb': 'facteur de destruction, corps à corps, Ambush',
  'charts.section.morale': 'Moral et ralliement',
  'charts.section.moraleBlurb': 'MC, ralliement, blessures, Leaders',
  'charts.section.move': 'Mouvement et déroute',
  'charts.section.moveBlurb': 'MF, PP, déroute',
  'charts.section.terrain': 'Terrain',
  'charts.section.terrainBlurb': 'TEM, MF, LOS',
  'charts.section.guns': 'Canons',
  'charts.section.gunsBlurb': 'To Hit, LATW, DRM de TH, Manhandling',
  'charts.section.vehicles': 'Véhicules',
  'charts.section.vehiclesBlurb': 'To Kill, destruction d’AFV, Bog, MP',
  'charts.section.afv': 'Pion d’AFV',
  'charts.section.afvBlurb': 'Lire un pion de véhicule',
  'charts.section.sequence': 'Séquence de jeu',
  'charts.section.sequenceBlurb': 'Phase par phase',
  'charts.common.notAllowed': 'NA',
  'charts.common.notes': 'Notes',
  'charts.common.nationality': 'Nationalité',
  'charts.common.gun': 'Canon',
  'charts.common.fpColumn': 'Colonne de FP',
  'charts.fire.iftTitle': 'Table des tirs d’infanterie',
  'charts.fire.iftHe': 'HE',
  'charts.fire.iftFp': 'FP',
  'charts.fire.iftDr': 'DR',
  'charts.fire.diceTitle': 'Dés à surveiller',
  'charts.iftResult.kia':
    '# cibles (au hasard) éliminées ; les autres sont démoralisées, ou subissent une réduction si elles l’étaient déjà.',
  'charts.iftResult.k':
    'Une cible (au hasard) subit une réduction ; toutes les autres effectuent un test de moral à +#.',
  'charts.iftResult.mc': 'Chaque cible effectue un test de moral, en ajoutant # au DR.',
  'charts.iftResult.nmc': 'Chaque cible effectue un test de moral normal.',
  'charts.iftResult.ptc':
    'Chaque cible ni démoralisée ni PIN fait un jet contre son moral ; en cas d’échec, elle est PIN.',
  'charts.iftResult.none':
    'Sans effet (les cibles démoralisées de l’hex peuvent tout de même recevoir un DM).',
  'charts.iftDrm.title': 'DRM de l’IFT',
  'charts.iftDrm.leader': 'Leader qui dirige le tir',
  'charts.iftDrm.leaderNote': 'Une unité ou un Fire Group par tour de joueur ; jamais avec un FT',
  'charts.iftDrm.tem': 'Terrain de l’hex cible',
  'charts.iftDrm.hindrance': 'Par hex de Hindrance entre le tireur et la cible',
  'charts.iftDrm.hindranceNote':
    'Verger, céréales, broussailles ; pas l’hex du tireur ni celui de la cible',
  'charts.iftDrm.smoke': 'Par hex de Smoke dans la LOS ou le long de celle-ci',
  'charts.iftDrm.smokeNote': '+3 en tirant depuis un hex de Smoke',
  'charts.iftDrm.ffmo': 'FFMO : cible en mouvement en Open Ground',
  'charts.iftDrm.ffmoNote': 'Annulé par toute Hindrance',
  'charts.iftDrm.ffnam': 'FFNAM : cible en mouvement sans mouvement d’assaut',
  'charts.iftDrm.cx': 'Le tireur ou le Leader qui dirige est CX',
  'charts.iftDrm.flamethrower': 'La cible porte un lance-flammes (chacun)',
  'charts.iftDrm.manhandling': 'La cible déplace un canon en Manhandling',
  'charts.iftDrm.manhandlingNote': 'Mouvement hasardeux : pas de FFMO/FFNAM en plus',
  'charts.iftDrm.heightAdvantage': 'Height Advantage : cible visée depuis plus bas',
  'charts.iftDrm.heightAdvantageNote': 'Seulement sans autre TEM positif ; pas contre les mortiers',
  'charts.iftDrm.emplaced': 'Canon en emplacement et son équipage',
  'charts.iftDrm.gunshield': 'Bouclier : équipage visé à travers son arc de tir',
  'charts.iftDrm.gunshieldNote': '+1 contre les mortiers ; aucun contre un FT',
  'charts.iftDrm.losBlocked': 'Hindrance + Smoke totalisant +6 bloquent la LOS',
  'charts.iftDrm.ffmoPhases': 'FFMO/FFNAM : Defensive First Fire et FP résiduelle seulement',
  'charts.iftDrm.ftNoTem': 'Le FT ignore le leadership et le TEM',
  'charts.fpMods.title': 'Modificateurs de FP',
  'charts.fpMods.pointBlank': 'Tir à bout portant : cible adjacente',
  'charts.fpMods.longRange': 'Longue portée : au-delà de la portée normale, jusqu’au double',
  'charts.fpMods.advancingFire': 'Tir en AFPh',
  'charts.fpMods.pinned': 'Tireur PIN',
  'charts.fpMods.subsequentFirst': 'Subsequent First Fire',
  'charts.fpMods.finalFire':
    'Final Fire d’une unité ayant fait un First Fire (cible adjacente seulement)',
  'charts.fpMods.loneSmc': 'SMC seul tirant avec une MG',
  'charts.fpMods.longMg':
    'MG (SW) au-delà de 16 hex (un Leader doit la diriger) contre de l’infanterie non démoralisée',
  'charts.fpMods.concealed': 'Cible dissimulée, ou canon caché',
  'charts.fpMods.assaultFire': 'Assault Fire : unité à FP soulignée en AFPh',
  'charts.fpMods.assaultFireNote':
    'Ajouté en dernier, à sa propre FP ; pas au-delà de la portée normale',
  'charts.fpMods.coweringShift': '−1 col.',
  'charts.fpMods.cowering': 'Cowering : doubles originaux, sans Leader qui dirige le tir',
  'charts.fpMods.coweringInexperiencedShift': '−2 col.',
  'charts.fpMods.coweringInexperienced': 'Cowering avec un MMC inexpérimenté dans l’attaque',
  'charts.fpMods.columnValue': 'col.',
  'charts.fpMods.column': 'Tir sur la plus haute colonne qui ne dépasse pas la FP totale',
  'charts.fpMods.halvings': 'Les divisions par deux gardent leurs fractions et se cumulent toutes',
  'charts.fpMods.residualValue': '½ col.',
  'charts.fpMods.residual': 'FP résiduelle : moitié de la colonne de tir, 12 au plus',
  'charts.fpMods.residualNote':
    'Une colonne de moins par DRM positif venant de l’extérieur de l’hex',
  'charts.fpMods.fpf': 'Final Protective Fire : SFF et PBF à la fois',
  'charts.fpMods.fpfNote': 'Puis les tireurs effectuent un NMC sur le même DR',
  'charts.fireDice.cowerLead': 'Doubles',
  'charts.fireDice.cower':
    '{lead} sur un tir de MMC sans Leader qui le dirige : l’attaque subit le Cowering.',
  'charts.fireDice.mc12':
    '{lead} sur un test de moral : réduction en plus de la démoralisation (élimination si l’unité était déjà démoralisée).',
  'charts.fireDice.rally12': '{lead} sur un DR de ralliement : réduction.',
  'charts.fireDice.newLeader':
    '{lead} sur un premier autoralliement de MMC ou sur tout DR de CC d’un MMC : jet pour un nouveau Leader.',
  'charts.fireDice.exactPassLead': 'Réussite exacte',
  'charts.fireDice.exactPass': '{lead} d’un test de moral (DR = moral) : l’unité est PIN.',
  'charts.fireDice.elrLead': '> ELR',
  'charts.fireDice.elr':
    '{lead} un MC raté de plus que l’ELR : l’unité est remplacée par une unité de moindre qualité.',
  'charts.fireDice.rofLead': 'ROF',
  'charts.fireDice.rof':
    '{lead} dé coloré ≤ ROF : l’arme peut tirer de nouveau, en PFPh comme en DFPh ; en MPh, jusqu’à ce qu’elle ou l’unité qui la sert reçoive un marqueur Final Fire (SFF, FPF).',
  'charts.fireDice.breakdownLead': 'B#',
  'charts.fireDice.breakdown':
    '{lead} DR original ≥ B# (12 si rien n’est imprimé) : l’arme tombe en panne. −2 en SFF ou en Final Fire après un First Fire.',
  'charts.fireDice.removalLead': 'X#',
  'charts.fireDice.removal':
    '{lead} FT retiré après un DR original ≥ 10 ; DC épuisée après son attaque.',
  'charts.fireDice.molLead': 'MOL',
  'charts.fireDice.mol':
    '{lead} ASL complet, par règle spéciale seulement : toute unité de personnel, en PBF/TPBF seulement ; d’abord un dr de test MOL ≤ 3 (+1 HS ou équipage, +2 SMC, +1 CX, +1 contre un non-AFV), puis +4 FP après toutes les modifications. Sur le dr coloré de l’attaque, un 1 place des flammes dans la Location cible, un 6 démoralise le lanceur et annule sa FP et le MOL (des flammes dans sa propre Location).',
  'charts.fireDice.thrownDcLead': 'DC lancée',
  'charts.fireDice.thrownDc':
    '{lead} ASL complet : par une unité en Good Order non PIN (ou Berserk) dans une Location ADJACENTE située dans sa LOS, jamais vers un niveau supérieur ni dans sa propre Location, en PFPh, DFF, DFPh ou AFPh (jamais en SFF/FPF, jamais par une unité marquée First Fire). 30 FP +2 contre la cible, puis sa propre Location est attaquée à +3 (+1 à chacune en AFPh, sauf en tir d’opportunité) ; un DR original ≥ X# sur la première attaque est une panne, sans attaque ; contre un AFV désigné à l’avance, un DR de position +2.',
  'charts.fireDice.setDcLead': 'DC posée',
  'charts.fireDice.setDc':
    '{lead} ASL complet : posée avec tous les MF en mouvement hasardeux et un dr ≤ US# (drm du Leader) ; son unité la fait sauter à partir d’un tour de joueur ultérieur, à 2–6 hex et dans sa LOS, sur un NTC : colonne 36+ (16 contre une unité dissimulée) à -3, sans TEM ; DR + 1 par unité ennemie présente ≥ X# : panne ; un KIA final réduit la Location de bâtiment en décombres ; 12 de FP résiduelle en DFF. Retirée par déblaiement ; jamais récupérée.',
  'charts.fireDice.dcPositionLead': 'Position de la DC',
  'charts.fireDice.dcPosition':
    '{lead} ASL complet, contre un AFV : ≤ 5 son AF aérien, 6–8 son AF (TK 16, +1 arrière), 9–11 un nouveau DR contre son équipage vulnérable, ≥ 12 Area Fire contre les autres unités non blindées. DRM +2 lancée, +2 non stoppé/Motion/dissimulé, +1 avant de caisse, +1 CE, +1 CX, +1 lancée en AFPh, -1 arrière de caisse, -2 immobile, -2 OT, -1/-2 depuis plus haut (cas B).',
  'charts.fireDice.ftLead': 'FT',
  'charts.fireDice.ft':
    '{lead} ASL complet : aucune attaque contre une cible située plus de deux niveaux plus haut ou plus bas, FP divisée par deux à exactement deux niveaux ; un seul FT ou une seule DC par unité et par tour de joueur.',
  'charts.fireDice.wpNmcLead': 'NMC WP',
  'charts.fireDice.wpNmc':
    '{lead} ASL complet : chaque unité de la Location du WP, amie ou ennemie, effectue un NMC (pas un AFV fermé sans CE ; WP d’artillerie tiré en First Fire sur une pile en mouvement : les unités en mouvement seulement), avec leadership et CE comme pour tout MC, et son TEM soustrait ; le NMC d’une grenade WP avec un 6 coloré, ou le WP d’artillerie sur un coup critique ou un Air Burst, ajoute le TEM à la place. Une unité qu’il démoralise reçoit un DM ; le « ? » est perdu dans la LOS d’un ennemi en Good Order.',
  'charts.fireDice.wpFireLead': 'Flammes de WP',
  'charts.fireDice.wpFire':
    '{lead} ASL complet, EC sèches ou très sèches : à la fin de sa MPh, le joueur qui a placé le WP fait un DR de flammes pour chacune de ses Locations de WP en terrain combustible : sans DRM d’EC, -1 sauf si les EC sont très sèches, -2 dans un bâtiment.',
  'charts.fireDice.repairLead': 'Réparation',
  'charts.fireDice.repair': '{lead} dr ≤ # de réparation ; un dr de 6 détruit l’arme.',
  'charts.fireDice.inexperiencedLead': 'Inexpérimenté',
  'charts.fireDice.inexperienced':
    '{lead} ou capturé : B#/X# de la SW abaissés (−1 / −2), ROF −1 si elle est capturée.',
  'charts.cc.cctTitle': 'Table de combat rapproché',
  'charts.cc.hthTitle': 'Table de corps à corps',
  'charts.cc.odds': 'Rapport',
  'charts.cc.kill': 'Facteur de destruction',
  'charts.ccResolution.belowLead': 'Inférieur',
  'charts.ccResolution.below':
    '{lead} au facteur de destruction : chaque unité attaquée est éliminée.',
  'charts.ccResolution.equalLead': 'Égal',
  'charts.ccResolution.equal':
    '{lead} au facteur de destruction : une unité attaquée (au hasard) subit une réduction.',
  'charts.ccResolution.aboveLead': 'Supérieur',
  'charts.ccResolution.above': '{lead} au facteur de destruction : sans effet.',
  'charts.ccResolution.odds':
    'Le rapport est la FP de l’attaquant contre la FP du défenseur ; un SMC compte pour 1. Pas de TEM, pas de SW, pas de PBF.',
  'charts.ccResolution.simultaneous':
    'Simultané, sauf en cas d’Ambush : l’ATTAQUANT déclare, le DÉFENSEUR déclare, puis toutes les attaques sont résolues.',
  'charts.ccResolution.once':
    'Aucune unité n’attaque, ni n’est attaquée, plus d’une fois par CCPh. Unités non démoralisées des deux camps restant dans l’hex : mêlée.',
  'charts.hth.japaneseLead': 'Japonais',
  'charts.hth.japanese':
    '{lead} : quand leur infanterie est l’ATTAQUANT d’un CC ou d’une mêlée, ou tend une Ambush, ce CC devient (et reste) un corps à corps.',
  'charts.hth.revertsLead': 'Retour',
  'charts.hth.reverts':
    '{lead} à la table normale quand toutes les unités japonaises engagées ont subi une Ambush et/ou sont PIN.',
  'charts.hth.drmLead': 'DRM −1',
  'charts.hth.drm':
    '{lead} à chaque attaque japonaise en corps à corps contre de l’infanterie, sauf si toute l’infanterie japonaise engagée est PIN.',
  'charts.hth.noAfv':
    'Jamais par ou contre un AFV. Une unité japonaise à effectif réduit garde la CCV de son effectif complet (sa valeur de combat rapproché contre un AFV).',
  'charts.hth.results':
    'Les résultats se lisent comme sur la table de combat rapproché : sous le facteur de destruction, élimination ; égal, réduction.',
  'charts.hthGurkha.gurkhasLead': 'Gurkhas',
  'charts.hthGurkha.gurkhas':
    '{lead} ASL complet : quand de l’infanterie gurkha non démoralisée est l’ATTAQUANT d’un CC ou d’une mêlée, ou tend une Ambush, le joueur gurkha peut en faire un corps à corps (l’entrée de la roue « Corps à corps (Gurkha) »), sauf si tous les Gurkhas engagés ont subi une Ambush, sont PIN ou se replient. Le combat reste un corps à corps pour les deux camps tant que dure la mêlée.',
  'charts.hthGurkha.drmLead': 'DRM −1',
  'charts.hthGurkha.drm':
    '{lead} ASL complet : à chaque attaque gurkha en corps à corps contre de l’infanterie, sauf si tous les Gurkhas engagés sont PIN ou désarmés. Jamais par ou contre un véhicule ou l’occupant d’une casemate : ceux-ci utilisent les facteurs de destruction normaux.',
  'charts.ccDrm.title': 'DRM de CC',
  'charts.ccDrm.leader': 'Leader qui s’ajoute à l’attaque de son MMC (pas quand il est seul)',
  'charts.ccDrm.broken': 'Attaque d’unités démoralisées',
  'charts.ccDrm.brokenNote': 'Les unités démoralisées ne font que se défendre',
  'charts.ccDrm.cxAttacker': 'L’attaquant est CX',
  'charts.ccDrm.cxTarget': 'Attaque d’une unité CX',
  'charts.ccDrm.ambusher': 'Attaque par l’unité en Ambush',
  'charts.ccDrm.ambushed': 'Attaque contre l’unité en Ambush',
  'charts.ccDrm.pinned': 'FP d’une unité PIN',
  'charts.ambush.title': 'Ambush',
  'charts.ambush.foot':
    'Vérifiée quand une unité progresse au CC dans des bois ou un bâtiment (sur tout terrain si un camp est dissimulé). Chaque camp lance un dr ; celui qui obtient au moins 3 de moins tend une Ambush et résout ses attaques en premier.',
  'charts.ambush.cx': 'CX',
  'charts.ambush.pinned': 'PIN',
  'charts.ambush.inexperienced': 'Inexpérimenté',
  'charts.ambush.leader': 'Un Leader (s’il n’est pas seul)',
  'charts.ambush.concealed': 'Dissimulé',
  'charts.morale.commissarTitle': 'Commissaire politique (ASL complet)',
  'charts.morale.leaderCreationTitle': 'Création de leader',
  'charts.morale.finalDr': 'dr final',
  'charts.morale.leader': 'Leader',
  'charts.morale.noLeader': 'Aucun',
  'charts.mc.title': 'Test de moral',
  'charts.mc.pass': 'Réussite : jet inférieur ou égal au moral actuel',
  'charts.mc.fail': 'échec',
  'charts.mc.break': 'Démoralisation : retourner le pion, poser un DM ; PIN et CX retirés',
  'charts.mc.breakNote': 'Unité démoralisée qui échoue : réduction à la place',
  'charts.mc.leader': 'Modificateur du Leader pour les autres, s’il a réussi sans être PIN',
  'charts.mc.leaderNote': 'Le meilleur Leader teste en premier ; jamais pour lui-même',
  'charts.mc.llmc': 'Leader tué : les unités de moral inférieur effectuent un NMC',
  'charts.mc.lltc': 'Leader démoralisé : les unités de moral inférieur effectuent un PTC',
  'charts.mc.pinnedGroup': 'PIN',
  'charts.mc.pinned': 'FP divisée par deux, pas de mouvement, pas de ROF, pas de leadership',
  'charts.mc.pinnedNote': 'Retiré à la fin de la CCPh',
  'charts.rally.title': 'Ralliement',
  'charts.rally.foot':
    'Une tentative par unité et par tour de joueur. Les unités à moral encadré peuvent s’autorallier, et l’ATTAQUANT peut le tenter avec un autre MMC ; pas d’autoralliement aux côtés d’un Leader en Good Order (ASL A10.63).',
  'charts.rally.leader': 'Leader qui rallie',
  'charts.rally.cover': 'Dans des bois ou un bâtiment',
  'charts.rally.dm': 'Sous moral désespéré (DM)',
  'charts.rally.selfRally':
    'Autoralliement (un Leader ne peut pas utiliser son propre modificateur)',
  'charts.rally.dmRemoved': 'DM retiré à la fin de la RPh, sauf à côté d’un ennemi connu',
  'charts.commissar.setupLead': 'Setup',
  'charts.commissar.setup':
    '{lead} dans un scénario daté de 10/42 ou avant, un 8-0 peut devenir un commissaire politique 9-0 et un 8-1 un commissaire politique 10-0, jamais plus de commissaires que d’autres Leaders ; un 8+1 seulement par l’OB.',
  'charts.commissar.checksLead': 'Tests',
  'charts.commissar.checks':
    '{lead} il effectue un MC en premier dans sa Location ; jamais lui-même de LLMC/LLTC ; sa perte en impose un à chaque unité présente, quel que soit son moral.',
  'charts.commissar.morale':
    '{lead} au moral de toute autre unité d’infanterie amie de sa Location tant qu’il n’est ni PIN ni démoralisé (sauf un commissaire ou une unité de moral 10) ; aucun DRM d’un autre Leader à leur MC, TC ou ralliement.',
  'charts.commissar.rallyLead': 'Ralliement',
  'charts.commissar.rally':
    '{lead} il doit tenter de rallier chaque unité démoralisée de sa Location (son action de RPh, lancée à la fin de la RPh si elle n’a pas été faite), sans DM ; une unité qui échoue est remplacée par l’unité inférieure suivante, sinon réduite ou éliminée. Démoralisé, il doit s’autorallier.',
  'charts.commissar.berserkLead': 'Berserk',
  'charts.commissar.berserk':
    '{lead} chaque unité d’infanterie amie de sa Location devient Berserk avec lui (sauf celles immunisées contre le Heat of Battle). Jamais remplacé ni désorganisé.',
  'charts.leaderDrm.group': 'drm',
  'charts.leaderDrm.majors': 'Américains, Britanniques ou Allemands',
  'charts.leaderDrm.minors': 'Russes ou Italiens',
  'charts.leaderDrm.odds': 'Par colonne de rapport de CC sous 1-1',
  'charts.leaderDrm.morale': 'Moral de l’unité créatrice ≤ 6',
  'charts.leaderDrm.broken': 'L’unité créatrice était démoralisée',
  'charts.wounds.title': 'Blessures',
  'charts.wounds.foot':
    'Blessé : 3 MF, pas de portage, pas de Double Time, moral et leadership diminués d’un point.',
  'charts.wounds.wounded': 'Blessé : placer un marqueur Wound',
  'charts.wounds.eliminated': 'Éliminé',
  'charts.wounds.already': 'Déjà blessé',
  'charts.move.humanWaveTitle': 'Vague humaine (ASL complet)',
  'charts.move.mfPpTitle': 'MF selon le portage',
  'charts.move.ppCarried': 'PP portés',
  'charts.move.movingTitle': 'Mouvement',
  'charts.move.routingTitle': 'Déroute',
  'charts.mfPp.alone': 'Seul',
  'charts.mfPp.aloneCx': 'Seul CX',
  'charts.mfPp.withLeader': 'Avec Leader',
  'charts.mfPp.cxLeader': 'CX + Leader',
  'charts.mfPp.foot':
    'Un MMC porte 3 PP gratuitement (2 quand il est CX) et dépense 1 MF par PP au-delà. Un Leader qui se déplace avec lui ajoute son 1 PP (aucun s’il est lui aussi CX). « CX + Leader » suppose que les deux sont CX. MMC inexpérimenté : 1 MF de moins. SMC : 6 MF (8 CX), 1 PP gratuit, 2 PP au plus.',
  'charts.movement.mmcLead': '4 MF',
  'charts.movement.mmc':
    '{lead} pour un MMC ; 6 MF pour un SMC (3 s’il est blessé) ; 3 MF pour un MMC inexpérimenté.',
  'charts.movement.leaderBonusLead': '+2 MF',
  'charts.movement.leaderBonus':
    '{lead} pour un MMC qui commence et finit avec un Leader, en se déplaçant en une seule pile.',
  'charts.movement.doubleTimeLead': 'Double Time',
  'charts.movement.doubleTime': '{lead} +2 MF, déclaré au début ; l’unité devient CX.',
  'charts.movement.roadLead': 'Route',
  'charts.movement.road':
    '{lead} +1 MF si chaque côté d’hex franchi pendant cette phase est une route.',
  'charts.movement.assaultMoveLead': 'Mouvement d’assaut',
  'charts.movement.assaultMove': '{lead} un seul hex, sans dépenser tous ses MF : pas de FFNAM.',
  'charts.movement.smokeLead': 'Smoke',
  'charts.movement.smoke':
    '{lead} +1 MF pour y entrer. Grenades : 1 MF dans son propre hex, 2 dans un hex adjacent ; dr ≤ Smoke Exponent.',
  'charts.movement.grenadesLead': 'Grenades',
  'charts.movement.grenades':
    '{lead} ASL complet : dans une Location, 1 MF pour la sienne, 2 MF pour toute autre ; vers le haut d’une cage d’escalier ou par-dessus une seule Crest Line, seulement sur un dr suivant de 1–3 (sinon dans sa propre Location) ; jamais deux niveaux plus haut, jamais d’un niveau supérieur vers un autre hex ; pas dans les trois hex au vent par brise légère ; par vents forts, seulement à l’intérieur d’un bâtiment.',
  'charts.movement.wpGrenadesLead': 'Grenades WP',
  'charts.movement.wpGrenades':
    '{lead} ASL complet : Squads américains, et britanniques à partir de 1944 ; annoncées avant le dr, Smoke Exponent diminué de 1 (0 : aucune) ; un pion WP +1 de ½ pouce, haut de quatre niveaux ; une seule tentative de SMOKE, de l’un ou l’autre type, par unité et par MPh.',
  'charts.movement.driftLead': 'Dérive',
  'charts.movement.drift':
    '{lead} ASL complet, brise légère : chaque pion SMOKE original de ⅝ pouce, ou incendie, dérive sous le vent d’autant de pions gris que son DRM (WP gris +1 pour le WP), à la première RPh et à chaque AFPh ; ils disparaissent avec leur source ou à un changement de vent, le plus éloigné quand sa source se disperse.',
  'charts.movement.stackingLead': 'Empilement',
  'charts.movement.stacking': '{lead} 3 Squads (ou équivalent) plus 4 SMC par camp et par hex.',
  'charts.movement.advanceLead': 'Progression',
  'charts.movement.advance':
    '{lead} d’un hex en APh, y compris dans un hex ennemi ; l’unité devient CX si cela lui coûte tous ses MF.',
  'charts.humanWave.declareLead': 'Déclaration',
  'charts.humanWave.declare':
    '{lead} en MPh, depuis la roue d’un Leader : ≥ 1 MMC de chaque hex d’une chaîne de ≥ 3 hex adjacents (en moyenne 2 MMC par hex) et un Leader, en Good Order, n’ayant pas bougé, aucun à côté d’une unité ennemie ; l’un d’eux voit la cible à 8 hex au plus.',
  'charts.humanWave.grainLead': 'Hex Grain',
  'charts.humanWave.grain':
    '{lead} (ou alterné) passant par la cible la plus proche d’une telle unité, choisi sur la carte ; son pion HW Direction en indique le sens.',
  'charts.humanWave.impulseLead': 'Impulsion',
  'charts.humanWave.impulse':
    '{lead} 8 MF ; chaque unité fait une seule chose par impulsion : une Location avant, une Location latérale contenant une unité ennemie, monter ou descendre, des barbelés ou un retranchement ; elle doit entrer dans une Location avant contenant une unité ennemie connue. Pas de retour dans une Location quittée, ni dans une Location voisine de celle-ci.',
  'charts.humanWave.rangeLead': 'Portée',
  'charts.humanWave.range':
    '{lead} une unité qui s’est écartée du Hex Grain porte un pion HW Range et ne peut pas s’en éloigner davantage.',
  'charts.humanWave.fireLead': 'Tir',
  'charts.humanWave.fire':
    '{lead} le défenseur ne tire qu’à la fin de chaque impulsion, Location par Location, dans l’ordre de son choix ; TPBF obligatoire contre les unités entrées dans sa Location.',
  'charts.humanWave.statusLead': 'Statut',
  'charts.humanWave.status':
    '{lead} pas de PIN, de PAATC, de Heat of Battle ni de LLTC tant qu’elle est une unité HW ; +1 au moral (sauf si elle est démoralisée) et négligente pendant le tour de joueur.',
  'charts.rout.who':
    'Seules les unités sous DM partent en déroute. Une unité démoralisée doit partir en déroute si elle est adjacente à un ennemi connu, ou en Open Ground où elle pourrait subir une Interdiction.',
  'charts.rout.mfLead': '6 MF',
  'charts.rout.mf': '{lead} (3 pour un SMC blessé), jamais plus.',
  'charts.rout.shelter':
    'Se diriger vers les bois ou le bâtiment le plus proche à 6 MF au plus, et s’y arrêter ; un abri qui n’éloigne pas de l’ennemi peut être ignoré.',
  'charts.rout.never':
    'Jamais plus près d’un ennemi connu en LOS, et jamais de nouveau adjacent à un ennemi dont l’unité est déjà voisine.',
  'charts.rout.lowCrawlLead': 'Low Crawl',
  'charts.rout.lowCrawl': '{lead} un hex pour tous ses MF ; ne peut pas subir d’Interdiction.',
  'charts.rout.cannot':
    'Une unité qui doit partir en déroute et ne le peut pas est éliminée. Les SW au-delà de la capacité de portage sont d’abord abandonnées.',
  'charts.rout.interdictionLead': 'Interdiction',
  'charts.rout.interdiction':
    '{lead} déroute en Open Ground dans la LOS et à portée normale d’un ennemi en Good Order : NMC ; un échec entraîne une réduction.',
  'charts.terrain.tecTitle': 'Effets du terrain',
  'charts.terrain.terrain': 'Terrain',
  'charts.terrain.mf': 'MF',
  'charts.terrain.tem': 'TEM',
  'charts.terrain.los': 'LOS',
  'charts.terrain.losHindrance': 'Hindrance +1',
  'charts.terrain.losObstacle': 'Obstacle',
  'charts.terrainNotes.open': 'FFMO et Interdiction s’appliquent.',
  'charts.terrainNotes.woods':
    'Abri pour la déroute et le ralliement. Mortiers : Air Burst −1 au lieu de +1.',
  'charts.terrainNotes.orchard': 'Inhérent : les côtés d’hex comptent. Pas de FFMO.',
  'charts.terrainNotes.grain':
    'De juin à septembre seulement ; Open Ground le reste de l’année. Pas de FFMO.',
  'charts.terrainNotes.brush': 'Pas de FFMO.',
  'charts.terrainNotes.buildingStone':
    'Abri pour la déroute et le ralliement. Pas de tir de mortier depuis l’intérieur.',
  'charts.terrainNotes.buildingWood': 'Abri pour la déroute et le ralliement.',
  'charts.terrainNotes.jungle':
    'Limite d’empilement de deux équivalents squad (plus les SMC), sauf si l’hex contient aussi une route ou un bâtiment.',
  'charts.terrainExtra.road': 'Route',
  'charts.terrainExtra.roadNotes': 'Open Ground. Bonus de route de +1 MF.',
  'charts.terrainExtra.woodsRoad': 'Bois-route',
  'charts.terrainExtra.woodsRoadNotes':
    'Sur la route : coût de la route, pas de TEM de bois, FFMO possible.',
  'charts.terrainExtra.orchardRoad': 'Verger-route',
  'charts.terrainExtra.orchardRoadLos': 'Hindrance',
  'charts.terrainExtra.orchardRoadNotes':
    'Une LOS le long de la route n’est pas gênée. Sur la route : FFMO possible ; le verger fait en revanche perdre le bonus de route.',
  'charts.terrainExtra.hill': 'Colline (en montée)',
  'charts.terrainExtra.hillNotes':
    'Franchir une Crest Line en montant double le coût. Une colline nue est de l’Open Ground.',
  'charts.terrainExtra.smoke': 'Smoke',
  'charts.terrainExtra.smokeNotes': 'Hindrance inhérente.',
  'charts.hills.title': 'Collines',
  'charts.hills.heightAdvantage': 'Height Advantage : cible visée depuis un niveau inférieur',
  'charts.hills.heightAdvantageNote':
    'Seulement sans autre TEM positif ; pas contre les mortiers. Annule FFMO et Interdiction.',
  'charts.hills.blocks': 'Une colline bloque la LOS de toute unité qui ne s’y trouve pas',
  'charts.hills.seeOver':
    'Deux unités sur des collines voient par-dessus le terrain au niveau du sol',
  'charts.hills.obstacle': 'Un obstacle d’un niveau sur une colline compte pour deux',
  'charts.hills.lookingDown':
    'Vue plongeante : sortir par une Crest Line, n’en franchir aucune autre',
  'charts.los.title': 'Ligne de vue',
  'charts.los.traced': 'Tracée de point central à point central',
  'charts.los.ownHexes': 'Les hex du tireur et de la cible ne bloquent jamais',
  'charts.los.blocked': 'Des Hindrances totalisant +6 bloquent la LOS',
  'charts.los.rally': 'Bois ou bâtiment : DRM de ralliement',
  'charts.guns.toHitTitle': 'Table To Hit',
  'charts.guns.fpColumnSub': 'ITT / ATT / CH',
  'charts.guns.ittBand': 'Infantry Target · TH# (CH#)',
  'charts.guns.attBand': 'Area Target · TH#',
  'charts.guns.naRanges': 'NA {ranges}',
  'charts.guns.firingTitle': 'Tir d’un canon',
  'charts.latw.title': 'To Hit des LATW',
  'charts.latw.latw': 'LATW',
  'charts.latw.thByRange': 'TH# selon la portée',
  'charts.latw.fpColumnSub': 'Infanterie dans un bâtiment',
  'charts.latw.removal': 'Retrait',
  'charts.latw.heatTk': 'TK HEAT',
  'charts.latw.backblast': 'Backblast',
  'charts.latw.oneShot': 'un tir',
  'charts.latw.backblastNone': 'aucun',
  'charts.latw.backblastEffect': '+2 ou 1 FP',
  'charts.thKey.hitLead': 'Coup au but',
  'charts.thKey.hit':
    '{lead} quand le DR TH final est ≤ TH#. Coup critique sur ITT quand il est ≤ CH# entre parenthèses ; sur ATT, sur un 2 original.',
  'charts.thKey.redLead': 'Rouges',
  'charts.thKey.red':
    '{lead} : les nombres après la barre oblique servent pour l’Area Target Type, le matériel capturé ou l’utilisation non qualifiée, et les canons russes, italiens et américains d’avant 1944.',
  'charts.thKey.fpColumnLead': 'Colonne de FP',
  'charts.thKey.fpColumn':
    '{lead} : colonne de l’IFT utilisée pour un coup au but (Infantry Target / Area Target / coup critique).',
  'charts.latwKey.ownTableLead': 'Table propre',
  'charts.latwKey.ownTable':
    '{lead} une LATW utilise la table To Hit imprimée au dos de son pion, pas celle des canons. Contre de l’infanterie, seulement quand celle-ci peut bénéficier du TEM d’un bâtiment (ou contre un canon), sur la colonne de FP indiquée, doublée sur un coup critique (un 2 original).',
  'charts.latwKey.vehicleLead': 'Véhicule',
  'charts.latwKey.vehicle':
    '{lead} même TH#, puis To Kill HEAT moins le facteur de blindage touché ; la portée ne le modifie pas.',
  'charts.latwKey.removalLead': 'X#',
  'charts.latwKey.removal': '{lead} un BAZ ou un PSK est retiré sur un DR TH original ≥ son X#.',
  'charts.latwKey.piatLead': 'PIAT',
  'charts.latwKey.piat':
    '{lead} B10 au lieu d’un X# : réparé sur un dr de 1–2, retiré sur un 6. Plein effet pour un SMC ; jamais contre une unité située un niveau plus bas dans un hex adjacent.',
  'charts.latwKey.pfLead': 'PF',
  'charts.latwKey.pf':
    '{lead} TH 10, moins 2 par hex ; portée 1 avant juin 1944, 2 jusqu’à la fin de 1944, 3 à partir de 1945. Un seul tir après un test de PF ; un DR TH original de 12 inflige aussi une réduction au tireur.',
  'charts.latwKey.backblastLead': 'Backblast',
  'charts.latwKey.backblast':
    '{lead} un BAZ, un PSK ou un PF tiré depuis l’intérieur d’un bâtiment subit +2 To Hit, ou tire sans ce malus et attaque toutes les unités de son hex sur la colonne 1 FP (dr coloré, sans TEM). Le PIAT n’en a pas.',
  'charts.thDrm.title': 'DRM To Hit',
  'charts.thDrm.firer': 'Tireur',
  'charts.thDrm.afph': 'Tir en AFPh (canon qui n’a pas bougé)',
  'charts.thDrm.pinned': 'Équipage PIN',
  'charts.thDrm.nonQualified': 'Utilisation non qualifiée (tir par un Squad ou un HS)',
  'charts.thDrm.captured': 'Canon capturé',
  'charts.thDrm.cx': 'Tireur CX',
  'charts.thDrm.intensive': 'Intensive Fire',
  'charts.thDrm.coveredArc': 'Changement d’arc de tir, premier tir qui suit',
  'charts.thDrm.coveredArcNote':
    'Par sommet d’hex : affût 360° +1 chacun ; autres +3, puis +1 chacun. ×2 dans des bois ou un bâtiment.',
  'charts.thDrm.latw':
    'LATW (Bazooka) : pour éviter le Backblast dans un bâtiment ; tir en AFPh (chacun)',
  'charts.thDrm.target': 'Cible',
  'charts.thDrm.tem': 'Terrain de la cible (Infantry Target Type seulement)',
  'charts.thDrm.hindrances': 'Hindrances',
  'charts.thDrm.ffmo': 'FFMO, FFNAM (chacun)',
  'charts.thDrm.acquired': 'Cible acquise (pas pour une LATW)',
  'charts.thDrm.hazardous': 'Cible en mouvement hasardeux',
  'charts.thDrm.size': 'Grande cible −1, petite cible +1',
  'charts.thDrm.concealed':
    'Cible dissimulée, cachée, ou tir sur un hex vide (Smoke/WP : cible dissimulée seulement)',
  'charts.manhandling.title': 'Manhandling des canons',
  'charts.manhandling.foot':
    'DR inférieur au M# : entrer et continuer. Égal : entrer et s’arrêter. Supérieur : pas de mouvement. Coût en MF doublé, pas de mouvement d’assaut, pas de bonus de route ; le canon perd son emplacement.',
  'charts.manhandling.tem': 'TEM de l’hex où l’on entre',
  'charts.manhandling.mf': 'MF dépensés pour y entrer',
  'charts.manhandling.crew': 'Par équipage ou HS supplémentaire qui aide',
  'charts.manhandling.squad': 'Par Squad supplémentaire qui aide (−4 au plus)',
  'charts.manhandling.road': 'Franchissement d’un côté d’hex de route',
  'charts.gunProcess.infantryTargetLead': 'Infantry Target',
  'charts.gunProcess.infantryTarget':
    '{lead} HE : le TEM s’applique au DR To Hit ; un coup au but attaque l’hex sur la colonne ITT.',
  'charts.gunProcess.areaTargetLead': 'Area Target',
  'charts.gunProcess.areaTarget':
    '{lead} TH# rouge, pas de TEM sur le DR To Hit (il s’applique sur l’IFT), FP divisée par deux ; pas à portée 0.',
  'charts.gunProcess.criticalHitLead': 'Coup critique',
  'charts.gunProcess.criticalHit':
    '{lead} FP HE doublée ; un TEM positif devient négatif. Détruit directement un canon.',
  'charts.gunProcess.rofLead': 'ROF',
  'charts.gunProcess.rof':
    '{lead} perdue en SFF, en tir d’AFPh, avec un équipage PIN, ou en tir d’Area Target d’une arme autre qu’un mortier.',
  'charts.gunProcess.intensiveLead': 'Intensive Fire',
  'charts.gunProcess.intensive':
    '{lead} un tir de plus après la perte de la ROF : +2 TH, B# −2. Pas en AFPh.',
  'charts.gunProcess.malfunctionLead': 'Panne',
  'charts.gunProcess.malfunction':
    '{lead} DR TH original ≥ B# (12 s’il n’y en a pas). Réparation sur un dr de 1 ; un dr de 6 retire le canon.',
  'charts.gunProcess.gunHitLead': 'Canon touché',
  'charts.gunProcess.gunHit':
    '{lead} KIA : canon et équipage détruits. K : le canon tombe en panne, l’équipage est réduit. Sinon, coup à effet partiel (le bouclier s’applique).',
  'charts.gunProcess.emplacedLead': 'En emplacement',
  'charts.gunProcess.emplaced':
    '{lead} un canon qui n’a pas bougé : +2 TEM, et il peut être placé caché.',
  'charts.vehicles.vttTitle': 'Vehicle Target Type · To Hit',
  'charts.vehicles.vttBand': 'Vehicle Target · TH# (coup critique sur un 2 original)',
  'charts.vehicles.tkTitle': 'To Kill AP',
  'charts.vehicles.tkBand': 'TK# (APCR / APDS)',
  'charts.vehicles.tkRow': '{gun} ({nation})',
  'charts.vehicles.polish': 'Polonais',
  'charts.vehicleThDrm.title': 'DRM To Hit, véhicules',
  'charts.vehicleThDrm.firing': 'Véhicule qui tire',
  'charts.vehicleThDrm.buttonedUp': 'Équipage protégé',
  'charts.vehicleThDrm.stunned': 'Équipage secoué (marqueur +1)',
  'charts.vehicleThDrm.bounding':
    'Bounding First Fire, tourelle : plus de 3 / 2½–3 / ≤ 2 MP dépensés dans la LOS de la cible',
  'charts.vehicleThDrm.boundingNote':
    'Sans tourelle +5/+6/+7. Le tir en AFPh après un mouvement, et le tir en Motion, utilisent la première colonne.',
  'charts.vehicleThDrm.motion': 'Tireur non stoppé ou en Motion : le dé le plus bas est doublé',
  'charts.vehicleThDrm.motionNote':
    'Plus +2 à 1 hex, +1 à 2 hex sur l’Infantry Target Type. Pas d’acquisition.',
  'charts.vehicleThDrm.coveredArc': 'Changement d’arc de tir, premier tir qui suit',
  'charts.vehicleThDrm.coveredArcNote':
    'Par sommet d’hex : T +1 chacun ; ST, RST, 1MT +2 puis +1 ; NT +3 puis +1. Jamais en Bounding First Fire.',
  'charts.vehicleThDrm.target': 'Véhicule cible',
  'charts.vehicleThDrm.size':
    'Taille de la cible : grande −1, très grande −2, petite +1, très petite +2',
  'charts.vehicleThDrm.moving':
    'Cible en Motion, ou ayant dépensé plus de 3 MP dans la LOS du tireur',
  'charts.vehicleThDrm.movedLittle': 'Cible ayant dépensé ≤ 3 / ≤ 1 MP dans la LOS du tireur',
  'charts.vehicleThDrm.stopped': 'Véhicule stoppé à 1 / 2 hex',
  'charts.vehicleThDrm.stoppedNote':
    'Pas pour un tireur non stoppé ou en Motion, pas sur l’Area Target Type, pas pour une LATW autre qu’un ATR.',
  'charts.vehicleThDrm.crewExposed':
    'Véhicule à équipage exposé attaqué sur l’IFT (équipage seulement)',
  'charts.vehicleThDrm.sharing':
    'Infanterie partageant un hex avec un AFV ami ou une épave, quand aucun autre TEM positif ne s’applique',
  'charts.afvDestruction.title': 'Table de destruction des AFV',
  'charts.afvDestruction.foot':
    'TK# final = TK# (+1 contre l’arrière) × 2 sur un coup critique, moins l’AF de l’aspect touché. Caisse ou tourelle : dé coloré < dé blanc touche la tourelle. Un 12 original est un raté.',
  'charts.afvDestruction.eliminated': 'Éliminé : le véhicule brûle et devient une épave',
  'charts.afvDestruction.equal': 'Coup à la caisse : immobilisé. Coup à la tourelle : choc',
  'charts.afvDestruction.equalNote': 'Un coup de MG égal à son TK# secoue l’équipage à la place.',
  'charts.afvDestruction.plusOne':
    'HE : immobilisé (caisse) ou choc (tourelle). AP, APCR, HEAT : choc possible, un NTC sur le moral de l’équipage',
  'charts.afvDestruction.crewGroup': 'Équipage exposé : même DR sur l’IFT',
  'charts.afvDestruction.stun':
    'STUN : équipage protégé pour le reste de la partie et rappelé ; +1 à ses tirs par la suite',
  'charts.afvDestruction.mcFailed': 'MC raté',
  'charts.afvDestruction.stunned':
    'Secoué : équipage protégé, ni mouvement ni tir pendant ce tour de joueur, puis +1 à ses tirs',
  'charts.afvDestruction.ptcFailed': 'PTC raté',
  'charts.afvDestruction.buttonedUp': 'Équipage protégé pour le reste du tour de joueur',
  'charts.vehicleCc.title': 'Combat rapproché contre des véhicules',
  'charts.vehicleCc.foot':
    'Les attaques sont déclarées une par une (le joueur sans véhicule d’abord). Un MMC qui progresse dans l’hex d’un AFV ennemi, qui pose une DC sur lui ou qui lui tire dessus en Reaction Fire doit d’abord réussir un PAATC : DR ≤ moral (DRM du Leader ; +1 si inexpérimenté, italien hors élite, mineur allié ou de l’Axe) ; un échec le rend PIN.',
  'charts.vehicleCc.infantryGroup':
    'Infanterie contre un véhicule : DR < CCV le détruit, = CCV l’immobilise',
  'charts.vehicleCc.ccv':
    'CCV d’un Squad / équipage / demi-squad / SMC ; +1 quand un SMC se joint à un MMC (deux unités au plus, dont un SMC)',
  'charts.vehicleCc.areaFire':
    'CCV par raison d’Area Fire (PIN) ; CC Reaction Fire par une unité qui a déjà tiré',
  'charts.vehicleCc.crewExposed': 'contre un AFV à équipage exposé',
  'charts.vehicleCc.motion': 'contre un véhicule en Motion ou non stoppé',
  'charts.vehicleCc.immobile':
    'contre un AFV immobile ; contre un véhicule sans MG utilisable (une BMG compte)',
  'charts.vehicleCc.openTopped': 'contre un AFV découvert',
  'charts.vehicleCc.leadership': 'Leadership (un SMC qui attaque avec le MMC) ; Ambush ∓1',
  'charts.vehicleCc.third':
    'Un 2 original qui ne pouvait pas réussir fait lancer un troisième dé : 1-2 détruit, 3 immobilisé ; un 12 original inflige une réduction à l’attaquant',
  'charts.vehicleCc.vehicleGroup':
    'Un véhicule contre de l’infanterie : FP de MG/IFE au rapport contre leur CCV',
  'charts.vehicleCc.mgFp':
    'CMG (véhicule à tourelle), AAMG si CE, RMG, IFE de tourelle ≤ 15mm ; moitié en Motion ; rien si l’équipage est choqué ou secoué',
  'charts.vehicleCc.stunned': 'Équipage secoué (marqueur +1)',
  'charts.vehicleCc.meleeGroup': 'Mêlée',
  'charts.vehicleCc.melee':
    'Un véhicule n’est jamais retenu en mêlée ; il retient l’infanterie ennemie sauf s’il est en Motion, et ne tire que dans son hex tant qu’il y reste. Les AFV ne s’attaquent jamais entre eux en CC.',
  'charts.bog.title': 'Bog Check',
  'charts.bog.foot':
    'DR + DRM ≥ 12 met le véhicule en Bog : il s’arrête aussitôt. Pour se libérer au début d’un mouvement ultérieur : dé coloré × dé blanc MP dépensés ; 1–4 libéré, 5 embourbé, 6 immobilisé.',
  'charts.bog.pressure': 'Pression au sol normale / élevée (aucun pour une pression faible)',
  'charts.bog.notTracked': 'Pas entièrement chenillé',
  'charts.bog.woods': 'Bois ou bâtiment en bois entrés avec la moitié des MP',
  'charts.bog.stone': 'Bâtiment en pierre entré avec la moitié des MP',
  'charts.bog.elevation': 'Gain d’élévation en entrant dans des bois',
  'charts.vehicleMp.title': 'Coûts en MP des véhicules',
  'charts.vehicleMp.foot':
    'Un véhicule peut toujours avancer d’un hex en dépensant tous ses MP. 1 MP pour démarrer, 1 pour s’arrêter ; 1 MP par sommet d’hex de rotation de la caisse (2 et un Bog Check dans des bois ou un bâtiment) ; tourner la tourelle ne coûte aucun MP, le premier tir qui suit subit le DRM de changement d’arc de tir.',
  'charts.vehicleMp.open': 'Open Ground, verger, céréales (voiture blindée 3, céréales 4)',
  'charts.vehicleMp.brush': 'Broussailles (voiture blindée 4)',
  'charts.vehicleMp.woodsCost': '½ / tous',
  'charts.vehicleMp.woods':
    'Bois : la moitié de ses MP avec un Bog Check, ou tous les MP restants (voiture blindée : tous)',
  'charts.vehicleMp.building':
    'Bâtiment : entièrement chenillé avec équipage protégé seulement, avec un Bog Check',
  'charts.vehicleMp.road': 'Côté d’hex de route, équipage exposé / protégé',
  'charts.vehicleMp.crest': 'Montée d’une Crest Line (+2 par la route)',
  'charts.vehicleMp.crowded':
    'Par autre véhicule ou épave dans l’hex (+2 par la route ; doublé dans des bois) ; +1 pour la Smoke',
  'charts.tkKey.apLead': 'AP',
  'charts.tkKey.ap':
    '{lead} le nombre noir ; APCR ou APDS entre parenthèses. Le 76L russe a sa propre ligne ; une MG servant de MA utilise la ligne MG à toute portée.',
  'charts.tkKey.heLead': 'HE',
  'charts.tkKey.he':
    '{lead} selon le calibre : 20+ 3, 30+ 4, 40+ 5, 50+ 6, 70+ 7, 80+ 8, 100+ 10, 120+ 12, 150+ 16. Un lance-flammes 8 (un DR égal à son TK# final détruit aussi l’AFV, ASLRB C7.5 ; s’il ne le détruit pas, il attaque un équipage CE, SK4 7.12), une DC 16 (posée contre un AFV).',
  'charts.tkKey.molLead': 'MOL',
  'charts.tkKey.mol':
    '{lead} ASL complet : 6, +2 découvert ou +1 CE, −2 contre un AFV en mouvement, +1 contre son arrière (toujours depuis son propre hex), +1 (OT +2) depuis plus haut. Le DR de l’attaque sert de DR To Kill : sous le TK# final, une épave en feu ; égal, éliminé ; sinon son équipage vulnérable subit la FP d’armes légères + 4 sur le même DR.',
  'charts.tkKey.heatLead': 'HEAT',
  'charts.tkKey.heat':
    '{lead} selon le calibre, sans tenir compte de la portée : 37 26, 75–76 13, 95 16, 105 15, 122 17 ; une LATW a le sien (BAZ43 13, BAZ44/45 16, PIAT 15, PSK 26, PF 31).',
  'charts.tkKey.areaTargetLead': 'Coup au but en Area Target',
  'charts.tkKey.areaTarget':
    '{lead} sur l’IFT à la moitié de la colonne de FP, DRM −1 contre un véhicule dont chaque AF est ≤ 4 et +1 quand chaque AF est ≥ 8 ; un KIA détruit, un résultat K ou celui juste au-dessus inflige un choc (tourelle) ou immobilise (caisse).',
  'charts.afv.anatomyTitle': 'Anatomie d’un pion d’AFV',
  'charts.afv.diagram': 'Un pion de véhicule, ses zones numérotées comme les légendes ci-dessous',
  'charts.afv.mgArcs': 'Directions des MG du véhicule',
  'charts.afv.turretTraverse': 'Rotation de la tourelle',
  'charts.afv.turretTraverseExample':
    'Le trait autour de l’illustration : cercle fin, tourelle rapide',
  'charts.afv.foot':
    'Ce que le recto ne montre pas (munitions spéciales, dispositifs fumigènes, Crew Survival) figure au verso du pion ou dans les Vehicle Notes.',
  'charts.afvKey.identifierTitle': 'Identifiant du véhicule',
  'charts.afvKey.identifierExample': 'Identifiant, pression au sol faible',
  'charts.afvKey.pressureNormal': 'Pression au sol normale',
  'charts.afvKey.pressureLow': 'Pression au sol faible',
  'charts.afvKey.pressureHigh': 'Pression au sol élevée',
  'charts.afvKey.movementTitle': 'Mouvement',
  'charts.afvKey.movementExample': '13 MP, entièrement chenillé',
  'charts.afvKey.tracked': 'Entièrement chenillé',
  'charts.afvKey.halfTrack': 'Semi-chenillé',
  'charts.afvKey.truck': 'Camion',
  'charts.afvKey.armoredCar': 'Voiture blindée',
  'charts.afvKey.airSledge': 'Traîneau à hélice',
  'charts.afvKey.mp': 'Points de mouvement (MP) du véhicule',
  'charts.afvKey.breakdown': 'Panne mécanique (SK : DR de fiabilité mécanique à chaque démarrage)',
  'charts.afvKey.amphibious': 'MP amphibies',
  'charts.afvKey.armorTitle': 'Facteurs de blindage',
  'charts.afvKey.armorExample':
    'AF avant 8, grande cible · AF côté/arrière 4, AF de tourelle supérieur',
  'charts.afvKey.af': 'Facteur de blindage (AF)',
  'charts.afvKey.larger': 'DRM To Hit −1 par occurrence (cible plus grande)',
  'charts.afvKey.smaller': 'DRM To Hit +1 par occurrence (cible plus petite)',
  'charts.afvKey.inferior': 'Tourelle inférieure : AF immédiatement inférieur sur l’échelle',
  'charts.afvKey.superior': 'Tourelle supérieure : AF immédiatement supérieur sur l’échelle',
  'charts.afvKey.unarmored': 'Non blindé',
  'charts.afvKey.ladder': 'Échelle des AF : 0, 1, 2, 3, 4, 6, 8, 11, 14, 18, 26',
  'charts.afvKey.breakdownTitle': 'Panne du MA',
  'charts.afvKey.breakdownExample': 'Le MA tombe en panne sur un DR TH de 11+',
  'charts.afvKey.breakdownNumber': 'Facteur de panne du MA ; rien d’imprimé signifie B12',
  'charts.afvKey.lowAmmo': 'Pénalité de manque de munitions',
  'charts.afvKey.rofTitle': 'Cadence de tir du MA',
  'charts.afvKey.rofExample': 'ROF du MA de 1',
  'charts.afvKey.rof': 'ROF du MA',
  'charts.afvKey.multipleHits': 'MA capable de coups au but multiples',
  'charts.afvKey.maTitle': 'Armement principal',
  'charts.afvKey.maExample': 'Canon principal de 75mm, IFE de 20',
  'charts.afvKey.size': 'Calibre du MA en mm',
  'charts.afvKey.heOnly': 'Munitions HE seulement',
  'charts.afvKey.apOnly': 'Munitions AP seulement',
  'charts.afvKey.lowVelocity': 'Faible vitesse initiale',
  'charts.afvKey.highVelocity': 'Vitesse initiale élevée',
  'charts.afvKey.veryHighVelocity': 'Très grande vitesse initiale',
  'charts.afvKey.ife': 'Puissance de feu en équivalent infanterie',
  'charts.afvKey.specialAmmo':
    'Voir au verso du pion les munitions spéciales et leurs Depletion Numbers.',
  'charts.afvKey.mgTitle': 'Mitrailleuses',
  'charts.afvKey.mgExample': 'BMG de 2 FP et AAMG de 4 FP, pas de CMG',
  'charts.afvKey.mgPositions': 'BMG / CMG / AAMG',
  'charts.afvKey.rearMg': 'MG tournée vers l’arrière',
  'charts.afvKey.mgFp': 'Facteur de FP à cet emplacement',
  'charts.afvKey.noMg': 'Pas de MG à cet emplacement',
  'charts.afvKey.fixedBmg': 'BMG fixe',
  'charts.afvKey.bmg': 'MG de caisse (ou arrière) : portée de 8 hex',
  'charts.afvKey.cmg': 'MG coaxiale (ou arrière) : portée de 12 hex',
  'charts.afvKey.aamg': 'MG antiaérienne : portée de 8 hex',
  'charts.afvKey.noRof': 'Pas de ROF, sauf si la MG est le MA.',
  'charts.afvKey.mgBreakdown':
    'DR B12 ; réparation sur un dr de 1, un 6 original la met hors service.',
  'charts.afvKey.aamgCe': 'L’AAMG ne tire que si l’équipage est CE.',
  'charts.afvKey.noAamg': '#/# signifie pas d’AAMG.',
  'charts.turret.nt': 'Sans tourelle',
  'charts.turret.ntText': 'Pas de symbole : le MA est monté en caisse et tire dans le VCA.',
  'charts.turret.t': 'Tourelle rapide (T)',
  'charts.turret.tText': 'Cercle blanc fin.',
  'charts.turret.st': 'Tourelle lente (ST)',
  'charts.turret.stText': 'Carré blanc fin.',
  'charts.turret.rst': 'Tourelle lente restreinte (RST)',
  'charts.turret.rstText':
    'Carré blanc épais. Traitée comme ST ; ne peut tirer ni avec le MA ni avec la CMG quand l’équipage est CE.',
  'charts.turret.oneMan': 'Tourelle monoplace (1MT)',
  'charts.turret.oneManText':
    'Carré blanc épais sans coins. Traitée comme RST ; ne peut tirer ni avec le MA ni avec la CMG quand l’équipage est CE ; être secoué une seule fois entraîne son rappel.',
  'charts.afvRead.title': 'Lire un pion',
  'charts.afvRead.source': 'd’après les données des pions du jeu',
  'charts.afvRead.vehicle': 'Véhicule',
  'charts.afvRead.groundPressure': 'Pression au sol',
  'charts.afvRead.pressureLow': 'Faible',
  'charts.afvRead.pressureNormal': 'Normale',
  'charts.afvRead.pressureHigh': 'Élevée',
  'charts.afvRead.identifier': 'identifiant {id}',
  'charts.afvRead.movement': 'Mouvement',
  'charts.afvRead.mpTracked': '{mp} MP, entièrement chenillé',
  'charts.afvRead.mpArmoredCar': '{mp} MP, voiture blindée',
  'charts.afvRead.redMp': 'MP rouges : DR de fiabilité mécanique à chaque démarrage',
  'charts.afvRead.stalls': '{text} (cale sur 11)',
  'charts.afvRead.armor': 'Blindage',
  'charts.afvRead.hull': 'Caisse {front} avant, {side} côté/arrière',
  'charts.afvRead.turretSuperior': 'tourelle {front}/{side} (supérieure)',
  'charts.afvRead.turretInferior': 'tourelle {front}/{side} (inférieure)',
  'charts.afvRead.sizeVeryLarge': 'Très grande cible (−2 To Hit)',
  'charts.afvRead.sizeLarge': 'Grande cible (−1 To Hit)',
  'charts.afvRead.sizeNormal': 'Cible moyenne',
  'charts.afvRead.sizeSmall': 'Petite cible (+1 To Hit)',
  'charts.afvRead.sizeVerySmall': 'Très petite cible (+2 To Hit)',
  'charts.afvRead.openTopped': 'Découvert',
  'charts.afvRead.maBreakdown': 'Panne du MA',
  'charts.afvRead.b12NonePrinted': 'B12 (rien d’imprimé)',
  'charts.afvRead.lowAmmo': 'cerclé : manque de munitions',
  'charts.afvRead.maRof': 'ROF du MA',
  'charts.afvRead.rofNone': 'Aucune',
  'charts.afvRead.mainArmament': 'Armement principal',
  'charts.afvRead.maNone': 'Aucun',
  'charts.afvRead.mgIsMa': 'Sa {mg} est le MA',
  'charts.afvRead.highVelocity': '{gun}, vitesse initiale élevée',
  'charts.afvRead.veryHighVelocity': '{gun}, très grande vitesse initiale',
  'charts.afvRead.lowVelocity': '{gun}, faible vitesse initiale',
  'charts.afvRead.heAndAp': 'HE et AP',
  'charts.afvRead.heOnly': 'HE seulement',
  'charts.afvRead.apOnly': 'AP seulement',
  'charts.afvRead.noHeOrAp': 'ni HE ni AP',
  'charts.afvRead.ife': 'IFE {ife}',
  'charts.afvRead.noIntensive': 'pas d’Intensive Fire',
  'charts.afvRead.specialAmmo': '{ammo} {steps}',
  'charts.afvRead.ammoFrom': '{n} à partir de {date}',
  'charts.afvRead.ammoTheater': '{steps} ({theater} seulement)',
  'charts.afvRead.ammoHe': 'HE',
  'charts.afvRead.ammoAp': 'AP',
  'charts.afvRead.ammoHeat': 'HEAT',
  'charts.afvRead.ammoApcr': 'APCR',
  'charts.afvRead.ammoApds': 'APDS',
  'charts.afvRead.ammoSmoke': 'Smoke',
  'charts.afvRead.ammoWp': 'WP',
  'charts.afvRead.ammoCanister': 'Canister',
  'charts.afvRead.machineGuns': 'Mitrailleuses',
  'charts.afvRead.bmgFixed': 'BMG fixe',
  'charts.afvRead.rearMg': 'MG arrière {fp}',
  'charts.afvRead.rearMgClock': 'MG arrière {fp} (à {clock} h du MA)',
  'charts.afvRead.turret': 'Tourelle',
  'charts.afvRead.smokeDispensers': 'Dispositifs fumigènes',
  'charts.afvRead.vehicleNote': 'Vehicle Note',
  'charts.afvRead.crewSurvival': 'Crew Survival {cs}',
  'charts.sequence.rally': 'Phase de ralliement',
  'charts.sequence.prepFire': 'Tir d’appui',
  'charts.sequence.movement': 'Mouvement',
  'charts.sequence.defensiveFire': 'Tir défensif',
  'charts.sequence.advancingFire': 'Tir d’exploitation',
  'charts.sequence.rout': 'Déroute',
  'charts.sequence.advance': 'Progression',
  'charts.sequence.closeCombat': 'Combat rapproché',
  'charts.sequence.turnRecord': 'Suivi des tours',
  'charts.sequence.turnAbbr': 'Tour',
  'charts.sequence.whoBothAttackerFirst': 'Les deux, ATTAQUANT d’abord',
  'charts.sequence.whoAttacker': 'ATTAQUANT',
  'charts.sequence.whoAttackerMoves': 'L’ATTAQUANT se déplace',
  'charts.sequence.whoDefender': 'DÉFENSEUR',
  'charts.sequence.whoAttackerFirst': 'ATTAQUANT d’abord',
  'charts.sequence.whoBoth': 'Les deux',
  'charts.sequence.rallyReinforcements': 'Les renforts sont placés hors carte.',
  'charts.sequence.rallyRecover':
    'Récupérer les SW (dr < 6), réparer celles qui sont en panne, transférer les SW au sein d’une pile.',
  'charts.sequence.rallySelf':
    'Autoralliement, puis ralliement par les Leaders. DM retiré là où aucun ennemi connu n’est adjacent.',
  'charts.sequence.prepFireMark':
    'Tirer et poser un marqueur Prep Fire : ces unités ne peuvent plus se déplacer pendant ce tour.',
  'charts.sequence.prepFireGuns':
    'Les canons tirent sur la table To Hit ; Smoke d’artillerie en premier. La Smoke du propriétaire est dispersée ou retirée.',
  'charts.sequence.movementStacks':
    'Déplacer une pile à la fois ; grenades fumigènes et récupération de SW en chemin.',
  'charts.sequence.movementDefender':
    'Le DÉFENSEUR peut faire un Defensive First Fire, puis un Subsequent First Fire, puis un Final Protective Fire.',
  'charts.sequence.movementResidual':
    'La FP résiduelle attaque tout ce qui entre. Smoke de grenades retirée à la fin.',
  'charts.sequence.defensiveFinal':
    'Final Fire : toute unité qui n’a pas encore tiré ; unités First Fire seulement contre des hex adjacents, à FP divisée par deux.',
  'charts.sequence.defensiveCounters':
    'Pas de FFMO ni de FFNAM. Marqueurs First Fire et Final Fire retirés à la fin.',
  'charts.sequence.advancingHalf':
    'Les unités qui n’ont pas fait de tir d’appui tirent à FP divisée par deux ; l’Assault Fire s’applique.',
  'charts.sequence.advancingMoved':
    'Les MMG/HMG, canons et mortiers qui ont bougé ne peuvent pas tirer. Artillerie +2 TH, pas de ROF.',
  'charts.sequence.advancingCounters': 'Marqueurs Prep Fire retirés.',
  'charts.sequence.routSteps':
    'Poser un DM sur les unités qui doivent partir en déroute ; les unités démoralisées partent en déroute, au risque d’une Interdiction.',
  'charts.sequence.advanceSteps':
    'Transférer les SW, puis avancer d’un hex, y compris dans un hex ennemi. CX si cela coûte tous les MF. Les canons ne bougent pas.',
  'charts.sequence.closeCombatSteps':
    'Ambush, déclaration, résolution ; mêlée là où les deux camps restent. Marqueurs PIN retirés à la fin.',
  'charts.sequence.turnRecordSteps':
    'Les camps échangent les rôles d’ATTAQUANT et de DÉFENSEUR ; le marqueur de tour avance après le second tour de joueur.',
  'charts.victoryPoints.title': 'Points de victoire (ASL complet)',
  'charts.victoryPoints.infantryLead': 'Infanterie',
  'charts.victoryPoints.infantry':
    '{lead} un squad ou un équipage, deux ; un HS, un ; un Leader, un, plus un par modificateur de leadership négatif ; une réduction, un.',
  'charts.victoryPoints.gunsLead': 'Canons',
  'charts.victoryPoints.guns': '{lead} un canon hors véhicule, deux, même démonté.',
  'charts.victoryPoints.vehiclesLead': 'Véhicules',
  'charts.victoryPoints.vehicles':
    '{lead} un, plus un si son MA n’est ni en panne ni hors service, plus un par tranche de cinq de son plus fort AF (FRU), plus deux pour son équipage inhérent.',
  'charts.victoryPoints.prisonersLead': 'Prisonniers',
  'charts.victoryPoints.prisoners':
    '{lead} leurs CVP normaux vont au camp qui les a capturés tant qu’il les détient ; perdus s’ils s’évadent ou sont libérés ; doublés en fin de partie s’ils sont toujours gardés. Un prisonnier abandonné garde ses CVP, sans doublement.',
  'charts.victoryPoints.capturedGunLead': 'Canon capturé',
  'charts.victoryPoints.capturedGun':
    '{lead} récupéré par l’ennemi : deux CVP aussitôt pour le camp qui l’a capturé, perdus si son propriétaire le récupère, doublés en fin de partie ; détruit pendant sa capture, le camp qui l’a capturé garde les deux CVP normaux.',
  'charts.victoryPoints.exitLead': 'Sortie',
  'charts.victoryPoints.exit':
    '{lead} les prisonniers qui quittent la carte par la zone de sortie avec leur gardien rapportent des VP de sortie au camp qui les a capturés, doublés en fin de partie. Un gardien sur son bord de carte ami peut les escorter hors de la carte : aucun VP, mais ils restent capturés.',
} satisfies TranslationOf<typeof english>;
