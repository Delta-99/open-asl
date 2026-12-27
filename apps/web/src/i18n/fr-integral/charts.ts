import type { TranslationOf } from '..';
import type { charts as english } from '../en/charts';

/** The fully French text of the charts and tables (src/charts), where it differs from the traditional French. */
export const charts = {
  'charts.section.fireBlurb': 'Table, modif., puissance',
  'charts.section.ccBlurb': 'facteur de destruction, corps à corps, embuscade',
  'charts.section.moraleBlurb': 'Tests de moral, ralliement, blessures, chefs',
  'charts.section.moveBlurb': 'Mouv., portage, déroute',
  'charts.section.terrainBlurb': 'Terrain, mouv., vue',
  'charts.section.gunsBlurb': 'Pour toucher, modif., armes antichars, dépl. à bras',
  'charts.section.vehiclesBlurb': 'Pour détruire, destruction de blindé, enlisement, PM',
  'charts.section.afv': 'Pion de blindé',
  'charts.common.notAllowed': 'interdit',
  'charts.common.fpColumn': 'Colonne de puissance',
  'charts.fire.iftHe': 'Explosif',
  'charts.fire.iftFp': 'Puissance',
  'charts.fire.iftDr': '2 dés',
  'charts.iftResult.mc':
    'Chaque cible effectue un test de moral, en ajoutant # au jet de deux dés.',
  'charts.iftResult.ptc':
    'Chaque cible ni démoralisée ni clouée fait un jet contre son moral ; en cas d’échec, elle est clouée.',
  'charts.iftResult.none':
    'Sans effet (les cibles démoralisées de l’hexagone peuvent tout de même recevoir un marqueur de moral désespéré).',
  'charts.iftDrm.title': 'Modificateurs de la table des tirs d’infanterie',
  'charts.iftDrm.leader': 'Chef qui dirige le tir',
  'charts.iftDrm.leaderNote':
    'Une unité ou un groupe de tir par tour de joueur ; jamais avec un lance-flammes',
  'charts.iftDrm.tem': 'Terrain de l’hexagone cible',
  'charts.iftDrm.hindrance': 'Par hexagone de gêne visuelle entre le tireur et la cible',
  'charts.iftDrm.hindranceNote':
    'Verger, céréales, broussailles ; pas l’hexagone du tireur ni celui de la cible',
  'charts.iftDrm.smoke': 'Par hexagone de fumée dans la ligne de vue ou le long de celle-ci',
  'charts.iftDrm.smokeNote': '+3 en tirant depuis un hexagone de fumée',
  'charts.iftDrm.ffmo': 'Tir sur mouvement à découvert : cible en mouvement en terrain dégagé',
  'charts.iftDrm.ffmoNote': 'Annulé par toute gêne visuelle',
  'charts.iftDrm.ffnam':
    'Tir sur mouvement hors assaut : cible en mouvement sans mouvement d’assaut',
  'charts.iftDrm.cx': 'Le tireur ou le chef qui dirige est épuisé',
  'charts.iftDrm.manhandling': 'La cible déplace un canon à bras',
  'charts.iftDrm.manhandlingNote':
    'Mouvement hasardeux : pas de tir sur mouvement à découvert ni hors assaut en plus',
  'charts.iftDrm.heightAdvantage': 'Avantage d’élévation : cible visée depuis plus bas',
  'charts.iftDrm.heightAdvantageNote':
    'Seulement sans autre modificateur de terrain positif ; pas contre les mortiers',
  'charts.iftDrm.gunshieldNote': '+1 contre les mortiers ; aucun contre un lance-flammes',
  'charts.iftDrm.losBlocked': 'Gêne visuelle + fumée totalisant +6 bloquent la ligne de vue',
  'charts.iftDrm.ffmoPhases':
    'Tir sur mouvement à découvert ou hors assaut : tir défensif initial et puissance de feu résiduelle seulement',
  'charts.iftDrm.ftNoTem': 'Le lance-flammes ignore le commandement et le modificateur de terrain',
  'charts.fpMods.title': 'Modificateurs de puissance de feu',
  'charts.fpMods.advancingFire': 'Tir en phase de tir d’exploitation',
  'charts.fpMods.pinned': 'Tireur cloué',
  'charts.fpMods.subsequentFirst': 'Tir initial subséquent',
  'charts.fpMods.finalFire':
    'Tir final d’une unité ayant fait un tir initial (cible adjacente seulement)',
  'charts.fpMods.loneSmc': 'Pion d’un seul homme isolé tirant avec une mitrailleuse',
  'charts.fpMods.longMg':
    'Mitrailleuse (arme de soutien) au-delà de 16 hexagones (un chef doit la diriger) contre de l’infanterie non démoralisée',
  'charts.fpMods.assaultFire':
    'Tir d’assaut : unité à puissance de feu soulignée en phase de tir d’exploitation',
  'charts.fpMods.assaultFireNote':
    'Ajouté en dernier, à sa propre puissance de feu ; pas au-delà de la portée normale',
  'charts.fpMods.cowering': 'Panique : doubles originaux, sans chef qui dirige le tir',
  'charts.fpMods.coweringInexperienced':
    'Panique avec un pion de plusieurs hommes inexpérimenté dans l’attaque',
  'charts.fpMods.column':
    'Tir sur la plus haute colonne qui ne dépasse pas la puissance de feu totale',
  'charts.fpMods.residual': 'Puissance de feu résiduelle : moitié de la colonne de tir, 12 au plus',
  'charts.fpMods.residualNote':
    'Une colonne de moins par modificateur positif venant de l’extérieur de l’hexagone',
  'charts.fpMods.fpf':
    'Tir final de protection : tir initial subséquent et tir à bout portant à la fois',
  'charts.fpMods.fpfNote':
    'Puis les tireurs effectuent un test de moral normal sur le même jet de deux dés',
  'charts.fireDice.cower':
    '{lead} sur un tir de pion de plusieurs hommes sans chef qui le dirige : l’attaque subit la panique.',
  'charts.fireDice.rally12': '{lead} sur un jet de ralliement : réduction.',
  'charts.fireDice.newLeader':
    '{lead} sur un premier autoralliement de pion de plusieurs hommes ou sur tout jet de combat rapproché d’un tel pion : jet pour un nouveau chef.',
  'charts.fireDice.exactPass': '{lead} d’un test de moral (jet = moral) : l’unité est clouée.',
  'charts.fireDice.elrLead': '> Expérience',
  'charts.fireDice.elr':
    '{lead} un test de moral raté de plus que le niveau d’expérience : l’unité est remplacée par une unité de moindre qualité.',
  'charts.fireDice.rofLead': 'Cadence',
  'charts.fireDice.rof':
    '{lead} dé coloré ≤ cadence de tir : l’arme peut tirer de nouveau, en phase de tir d’appui comme en phase de tir défensif ; en phase de mouvement, jusqu’à ce qu’elle ou l’unité qui la sert reçoive un marqueur de tir final (tir initial subséquent, tir final de protection).',
  'charts.fireDice.breakdownLead': 'Panne',
  'charts.fireDice.breakdown':
    '{lead} jet original ≥ facteur de panne (12 si rien n’est imprimé) : l’arme tombe en panne. −2 en tir initial subséquent ou en tir final après un tir initial.',
  'charts.fireDice.removalLead': 'Élimination',
  'charts.fireDice.removal':
    '{lead} lance-flammes retiré après un jet original ≥ 10 ; charge de démolition épuisée après son attaque.',
  'charts.fireDice.molLead': 'Molotov',
  'charts.fireDice.mol':
    '{lead} ASL complet, par règle spéciale seulement : toute unité de personnel, en tir à bout portant (simple ou triple) seulement ; d’abord un test de Molotov, jet d’un dé ≤ 3 (+1 demi-groupe ou équipage, +2 pion d’un seul homme, +1 épuisé, +1 contre une cible autre qu’un blindé), puis +4 en puissance de feu après toutes les modifications. Sur le dé coloré de l’attaque, un 1 place des flammes dans l’emplacement cible, un 6 démoralise le lanceur et annule sa puissance de feu et le cocktail Molotov (des flammes dans son propre emplacement).',
  'charts.fireDice.thrownDcLead': 'Charge lancée',
  'charts.fireDice.thrownDc':
    '{lead} ASL complet : par une unité en bon ordre non clouée (ou furieuse) dans un emplacement ADJACENT situé dans sa ligne de vue, jamais vers un niveau supérieur ni dans son propre emplacement, en phase de tir d’appui, en tir défensif initial, en phase de tir défensif ou en phase de tir d’exploitation (jamais en tir initial subséquent ni en tir final de protection, jamais par une unité sous marqueur de tir initial). Puissance de feu 30 à +2 contre la cible, puis son propre emplacement est attaqué à +3 (+1 à chacune en phase de tir d’exploitation, sauf en tir d’opportunité) ; un jet original des deux dés ≥ facteur d’élimination sur la première attaque est une panne, sans attaque ; contre un blindé désigné à l’avance, un jet de position des deux dés à +2.',
  'charts.fireDice.setDcLead': 'Charge posée',
  'charts.fireDice.setDc':
    '{lead} ASL complet : posée avec tous les facteurs de mouvement en mouvement hasardeux et un jet d’un dé ≤ facteur de taille de l’unité (modificateur du chef) ; son unité la fait sauter à partir d’un tour de joueur ultérieur, à 2–6 hexagones et dans sa ligne de vue, sur un test de tâche normal : colonne 36+ (16 contre une unité dissimulée) à -3, sans modificateur de terrain ; jet de deux dés + 1 par unité ennemie présente ≥ facteur d’élimination : panne ; une élimination directe finale réduit l’emplacement de bâtiment en décombres ; 12 de puissance de feu résiduelle en tir défensif initial. Retirée par déblaiement ; jamais récupérée.',
  'charts.fireDice.dcPositionLead': 'Position de la charge',
  'charts.fireDice.dcPosition':
    '{lead} ASL complet, contre un blindé : ≤ 5 son blindage aérien, 6–8 son facteur de blindage (facteur de destruction 16, +1 arrière), 9–11 un nouveau jet de deux dés contre son équipage vulnérable, ≥ 12 tir de zone contre les autres unités non blindées. Modificateurs : +2 lancée, +2 non stoppé/en mouvement/dissimulé, +1 avant de caisse, +1 équipage exposé, +1 épuisé, +1 lancée en phase de tir d’exploitation, -1 arrière de caisse, -2 immobile, -2 découvert, -1/-2 depuis plus haut (cas B).',
  'charts.fireDice.ftLead': 'Lance-flammes',
  'charts.fireDice.ft':
    '{lead} ASL complet : aucune attaque contre une cible située plus de deux niveaux plus haut ou plus bas, puissance de feu divisée par deux à exactement deux niveaux ; un seul lance-flammes ou une seule charge de démolition par unité et par tour de joueur.',
  'charts.fireDice.wpNmcLead': 'Test de moral normal au phosphore',
  'charts.fireDice.wpNmc':
    '{lead} ASL complet : chaque unité de l’emplacement du phosphore blanc, amie ou ennemie, effectue un test de moral normal (pas un blindé couvert sans équipage exposé ; phosphore d’artillerie tiré en tir initial sur une pile en mouvement : les unités en mouvement seulement), avec commandement et équipage exposé comme pour tout test de moral, et son modificateur de terrain soustrait ; le test d’une grenade au phosphore avec un 6 coloré, ou le phosphore d’artillerie sur un coup critique ou une déflagration aérienne, ajoute le modificateur de terrain à la place. Une unité qu’il démoralise reçoit un marqueur de moral désespéré ; le « ? » est perdu dans la ligne de vue d’un ennemi en bon ordre.',
  'charts.fireDice.wpFireLead': 'Flammes de phosphore',
  'charts.fireDice.wpFire':
    '{lead} ASL complet, conditions climatiques sèches ou très sèches : à la fin de sa phase de mouvement, le joueur qui a placé le phosphore fait un jet de deux dés de flammes pour chacun de ses emplacements de phosphore en terrain combustible : sans modificateur climatique, -1 sauf si les conditions sont très sèches, -2 dans un bâtiment.',
  'charts.fireDice.repair': '{lead} jet d’un dé ≤ # de réparation ; un 6 au dé détruit l’arme.',
  'charts.fireDice.inexperienced':
    '{lead} ou capturé : facteurs de panne et d’élimination de l’arme de soutien abaissés (−1 / −2), cadence de tir −1 si elle est capturée.',
  'charts.ccResolution.odds':
    'Le rapport est la puissance de feu de l’attaquant contre celle du défenseur ; un pion d’un seul homme compte pour 1. Pas de modificateur de terrain, pas d’arme de soutien, pas de tir à bout portant.',
  'charts.ccResolution.simultaneous':
    'Simultané, sauf en cas d’embuscade : l’ATTAQUANT déclare, le DÉFENSEUR déclare, puis toutes les attaques sont résolues.',
  'charts.ccResolution.once':
    'Aucune unité n’attaque, ni n’est attaquée, plus d’une fois par phase de combat rapproché. Unités non démoralisées des deux camps restant dans l’hexagone : mêlée.',
  'charts.hth.japanese':
    '{lead} : quand leur infanterie est l’ATTAQUANT d’un combat rapproché ou d’une mêlée, ou tend une embuscade, ce combat devient (et reste) un corps à corps.',
  'charts.hth.reverts':
    '{lead} à la table normale quand toutes les unités japonaises engagées ont subi une embuscade et/ou sont clouées.',
  'charts.hth.drmLead': '−1 aux dés',
  'charts.hth.drm':
    '{lead} à chaque attaque japonaise en corps à corps contre de l’infanterie, sauf si toute l’infanterie japonaise engagée est clouée.',
  'charts.hth.noAfv':
    'Jamais par ou contre un blindé. Une unité japonaise à effectif réduit garde la valeur de combat rapproché de son effectif complet (celle qui sert contre un blindé).',
  'charts.hthGurkha.gurkhas':
    '{lead} ASL complet : quand de l’infanterie gurkha non démoralisée est l’ATTAQUANT d’un combat rapproché ou d’une mêlée, ou tend une embuscade, le joueur gurkha peut en faire un corps à corps (l’entrée de la roue « Corps à corps (Gurkha) »), sauf si tous les Gurkhas engagés ont subi une embuscade, sont cloués ou se replient. Le combat reste un corps à corps pour les deux camps tant que dure la mêlée.',
  'charts.hthGurkha.drmLead': '−1 aux dés',
  'charts.hthGurkha.drm':
    '{lead} ASL complet : à chaque attaque gurkha en corps à corps contre de l’infanterie, sauf si tous les Gurkhas engagés sont cloués ou désarmés. Jamais par ou contre un véhicule ou l’occupant d’une casemate : ceux-ci utilisent les facteurs de destruction normaux.',
  'charts.ccDrm.title': 'Modificateurs de combat rapproché',
  'charts.ccDrm.leader':
    'Chef qui s’ajoute à l’attaque de son pion de plusieurs hommes (pas quand il est seul)',
  'charts.ccDrm.cxAttacker': 'L’attaquant est épuisé',
  'charts.ccDrm.cxTarget': 'Attaque d’une unité épuisée',
  'charts.ccDrm.ambusher': 'Attaque par l’unité en embuscade',
  'charts.ccDrm.ambushed': 'Attaque contre l’unité en embuscade',
  'charts.ccDrm.pinned': 'Puissance de feu d’une unité clouée',
  'charts.ambush.title': 'Embuscade',
  'charts.ambush.foot':
    'Vérifiée quand une unité progresse au combat rapproché dans des bois ou un bâtiment (sur tout terrain si un camp est dissimulé). Chaque camp lance un dé ; celui qui obtient au moins 3 de moins tend une embuscade et résout ses attaques en premier.',
  'charts.ambush.cx': 'Épuisé',
  'charts.ambush.pinned': 'Cloué',
  'charts.ambush.leader': 'Un chef (s’il n’est pas seul)',
  'charts.morale.leaderCreationTitle': 'Création de chef',
  'charts.morale.finalDr': 'Jet final (1 dé)',
  'charts.morale.leader': 'Chef',
  'charts.mc.break':
    'Démoralisation : retourner le pion, poser un marqueur de moral désespéré ; retirer les marqueurs « cloué » et « épuisé »',
  'charts.mc.leader': 'Modificateur du chef pour les autres, s’il a réussi sans être cloué',
  'charts.mc.leaderNote': 'Le meilleur chef teste en premier ; jamais pour lui-même',
  'charts.mc.llmc': 'Chef tué : les unités de moral inférieur effectuent un test de moral normal',
  'charts.mc.lltc':
    'Chef démoralisé : les unités de moral inférieur effectuent un test de fixation',
  'charts.mc.pinnedGroup': 'Cloué',
  'charts.mc.pinned':
    'Puissance de feu divisée par deux, pas de mouvement, pas de cadence de tir, pas de commandement',
  'charts.mc.pinnedNote': 'Retiré à la fin de la phase de combat rapproché',
  'charts.rally.foot':
    'Une tentative par unité et par tour de joueur. Les unités à moral encadré peuvent s’autorallier, et l’ATTAQUANT peut le tenter avec un autre pion de plusieurs hommes ; pas d’autoralliement aux côtés d’un chef en bon ordre (ASL A10.63).',
  'charts.rally.leader': 'Chef qui rallie',
  'charts.rally.dm': 'Sous moral désespéré',
  'charts.rally.selfRally': 'Autoralliement (un chef ne peut pas utiliser son propre modificateur)',
  'charts.rally.dmRemoved':
    'Marqueur de moral désespéré retiré à la fin de la phase de ralliement, sauf à côté d’un ennemi connu',
  'charts.commissar.setupLead': 'Mise en place',
  'charts.commissar.setup':
    '{lead} dans un scénario daté de 10/42 ou avant, un 8-0 peut devenir un commissaire politique 9-0 et un 8-1 un commissaire politique 10-0, jamais plus de commissaires que d’autres chefs ; un 8+1 seulement par l’ordre de bataille.',
  'charts.commissar.checks':
    '{lead} il effectue un test de moral en premier dans son emplacement ; jamais lui-même de test de moral ou de tâche pour perte de chef ; sa perte en impose un à chaque unité présente, quel que soit son moral.',
  'charts.commissar.morale':
    '{lead} au moral de toute autre unité d’infanterie amie de son emplacement tant qu’il n’est ni cloué ni démoralisé (sauf un commissaire ou une unité de moral 10) ; aucun modificateur d’un autre chef à leurs tests de moral, de tâche ou de ralliement.',
  'charts.commissar.rally':
    '{lead} il doit tenter de rallier chaque unité démoralisée de son emplacement (son action de phase de ralliement, lancée à la fin de cette phase si elle n’a pas été faite), sans tenir compte du moral désespéré ; une unité qui échoue est remplacée par l’unité inférieure suivante, sinon réduite ou éliminée. Démoralisé, il doit s’autorallier.',
  'charts.commissar.berserkLead': 'Furieux',
  'charts.commissar.berserk':
    '{lead} chaque unité d’infanterie amie de son emplacement devient furieuse avec lui (sauf celles immunisées contre le feu de l’action). Jamais remplacé ni désorganisé.',
  'charts.leaderDrm.group': 'Modif. 1 dé',
  'charts.leaderDrm.odds': 'Par colonne de rapport de combat rapproché sous 1-1',
  'charts.wounds.foot':
    'Blessé : 3 facteurs de mouvement, ni portage ni pas de charge, moral et commandement diminués d’un point.',
  'charts.wounds.wounded': 'Blessé : placer un marqueur de blessure',
  'charts.move.mfPpTitle': 'Facteurs de mouvement selon le portage',
  'charts.move.ppCarried': 'Points de portage',
  'charts.mfPp.aloneCx': 'Seul épuisé',
  'charts.mfPp.withLeader': 'Avec chef',
  'charts.mfPp.cxLeader': 'Épuisé + chef',
  'charts.mfPp.foot':
    'Un pion de plusieurs hommes porte 3 points de portage gratuitement (2 quand il est épuisé) et dépense 1 facteur de mouvement par point au-delà. Un chef qui se déplace avec lui ajoute son point de portage (aucun s’il est lui aussi épuisé). « Épuisé + chef » suppose que les deux sont épuisés. Pion de plusieurs hommes inexpérimenté : 1 facteur de mouvement de moins. Pion d’un seul homme : 6 facteurs de mouvement (8 épuisé), 1 point de portage gratuit, 2 au plus.',
  'charts.movement.mmcLead': '4 mouv.',
  'charts.movement.mmc':
    '{lead} pour un pion de plusieurs hommes ; 6 pour un pion d’un seul homme (3 s’il est blessé) ; 3 pour un pion de plusieurs hommes inexpérimenté.',
  'charts.movement.leaderBonusLead': '+2 mouv.',
  'charts.movement.leaderBonus':
    '{lead} pour un pion de plusieurs hommes qui commence et finit avec un chef, en se déplaçant en une seule pile.',
  'charts.movement.doubleTimeLead': 'Pas de charge',
  'charts.movement.doubleTime':
    '{lead} +2 facteurs de mouvement, déclaré au début ; l’unité devient épuisée.',
  'charts.movement.road':
    '{lead} +1 facteur de mouvement si chaque côté d’hexagone franchi pendant cette phase est une route.',
  'charts.movement.assaultMove':
    '{lead} un seul hexagone, sans dépenser tous ses facteurs de mouvement : pas de tir sur mouvement hors assaut.',
  'charts.movement.smokeLead': 'Fumée',
  'charts.movement.smoke':
    '{lead} +1 facteur de mouvement pour y entrer. Grenades : 1 dans son propre hexagone, 2 dans un hexagone adjacent ; jet d’un dé ≤ facteur de capacité fumigène.',
  'charts.movement.grenades':
    '{lead} ASL complet : dans un emplacement, 1 facteur de mouvement pour le sien, 2 pour tout autre ; vers le haut d’une cage d’escalier ou par-dessus une seule ligne de crête, seulement sur un jet d’un dé suivant de 1–3 (sinon dans son propre emplacement) ; jamais deux niveaux plus haut, jamais d’un niveau supérieur vers un autre hexagone ; pas dans les trois hexagones au vent par brise légère ; par vents forts, seulement à l’intérieur d’un bâtiment.',
  'charts.movement.wpGrenadesLead': 'Grenades au phosphore',
  'charts.movement.wpGrenades':
    '{lead} ASL complet : groupes de combat américains, et britanniques à partir de 1944 ; annoncées avant le jet d’un dé, facteur de capacité fumigène diminué de 1 (0 : aucune) ; un pion de phosphore +1 de ½ pouce, haut de quatre niveaux ; une seule tentative de FUMÉE, de l’un ou l’autre type, par unité et par phase de mouvement.',
  'charts.movement.drift':
    '{lead} ASL complet, brise légère : chaque pion de FUMÉE original de ⅝ pouce, ou incendie, dérive sous le vent d’autant de pions gris que son modificateur (phosphore gris +1 pour le phosphore), à la première phase de ralliement et à chaque phase de tir d’exploitation ; ils disparaissent avec leur source ou à un changement de vent, le plus éloigné quand sa source se disperse.',
  'charts.movement.stacking':
    '{lead} 3 groupes de combat (ou équivalent) plus 4 pions d’un seul homme par camp et par hexagone.',
  'charts.movement.advance':
    '{lead} d’un hexagone en phase de progression, y compris dans un hexagone ennemi ; l’unité devient épuisée si cela lui coûte tous ses facteurs de mouvement.',
  'charts.humanWave.declare':
    '{lead} en phase de mouvement, depuis la roue d’un chef : ≥ 1 pion de plusieurs hommes de chaque hexagone d’une chaîne de ≥ 3 hexagones adjacents (en moyenne 2 par hexagone) et un chef, en bon ordre, n’ayant pas bougé, aucun à côté d’une unité ennemie ; l’un d’eux voit la cible à 8 hexagones au plus.',
  'charts.humanWave.grainLead': 'Alignement des hexagones',
  'charts.humanWave.grain':
    '{lead} (ou alterné) passant par la cible la plus proche d’une telle unité, choisi sur la carte ; son pion de direction de vague humaine en indique le sens.',
  'charts.humanWave.impulse':
    '{lead} 8 facteurs de mouvement ; chaque unité fait une seule chose par impulsion : un emplacement avant, un emplacement latéral contenant une unité ennemie, monter ou descendre, des barbelés ou un retranchement ; elle doit entrer dans un emplacement avant contenant une unité ennemie connue. Pas de retour dans un emplacement quitté, ni dans un emplacement voisin de celui-ci.',
  'charts.humanWave.range':
    '{lead} une unité qui s’est écartée de l’alignement des hexagones porte un pion de portée de vague humaine et ne peut pas s’en éloigner davantage.',
  'charts.humanWave.fire':
    '{lead} le défenseur ne tire qu’à la fin de chaque impulsion, emplacement par emplacement, dans l’ordre de son choix ; tir à bout portant triple obligatoire contre les unités entrées dans son emplacement.',
  'charts.humanWave.status':
    '{lead} jamais clouée ; ni test avant attaque contre un blindé, ni feu de l’action, ni test de tâche pour perte de chef tant qu’elle participe à la vague humaine ; +1 au moral (sauf si elle est démoralisée) et négligente pendant le tour de joueur.',
  'charts.rout.who':
    'Seules les unités sous moral désespéré partent en déroute. Une unité démoralisée doit partir en déroute si elle est adjacente à un ennemi connu, ou en terrain dégagé où elle pourrait subir une interdiction.',
  'charts.rout.mfLead': '6 mouv.',
  'charts.rout.mf': '{lead} (3 pour un pion d’un seul homme blessé), jamais plus.',
  'charts.rout.shelter':
    'Se diriger vers les bois ou le bâtiment le plus proche à 6 facteurs de mouvement au plus, et s’y arrêter ; un abri qui n’éloigne pas de l’ennemi peut être ignoré.',
  'charts.rout.never':
    'Jamais plus près d’un ennemi connu en ligne de vue, et jamais de nouveau adjacent à un ennemi dont l’unité est déjà voisine.',
  'charts.rout.lowCrawlLead': 'Ramper',
  'charts.rout.lowCrawl':
    '{lead} un hexagone pour tous ses facteurs de mouvement ; ne peut pas subir d’interdiction.',
  'charts.rout.cannot':
    'Une unité qui doit partir en déroute et ne le peut pas est éliminée. Les armes de soutien au-delà de la capacité de portage sont d’abord abandonnées.',
  'charts.rout.interdiction':
    '{lead} déroute en terrain dégagé dans la ligne de vue et à portée normale d’un ennemi en bon ordre : test de moral normal ; un échec entraîne une réduction.',
  'charts.terrain.mf': 'Mouv.',
  'charts.terrain.tem': 'Mod. terrain',
  'charts.terrain.los': 'Vue',
  'charts.terrain.losHindrance': 'Gêne +1',
  'charts.terrainNotes.open': 'Le tir sur mouvement à découvert et l’interdiction s’appliquent.',
  'charts.terrainNotes.woods':
    'Abri pour la déroute et le ralliement. Mortiers : déflagration aérienne −1 au lieu de +1.',
  'charts.terrainNotes.orchard':
    'Inhérent : les côtés d’hexagone comptent. Pas de tir sur mouvement à découvert.',
  'charts.terrainNotes.grain':
    'De juin à septembre seulement ; terrain dégagé le reste de l’année. Pas de tir sur mouvement à découvert.',
  'charts.terrainNotes.brush': 'Pas de tir sur mouvement à découvert.',
  'charts.terrainNotes.jungle':
    'Limite d’empilement de deux équivalents groupe (plus les pions d’un seul homme), sauf si l’hexagone contient aussi une route ou un bâtiment.',
  'charts.terrainExtra.roadNotes': 'Terrain dégagé. Bonus de route de +1 facteur de mouvement.',
  'charts.terrainExtra.woodsRoadNotes':
    'Sur la route : coût de la route, pas de modificateur de terrain de bois, tir sur mouvement à découvert possible.',
  'charts.terrainExtra.orchardRoadLos': 'Gêne',
  'charts.terrainExtra.orchardRoadNotes':
    'Une ligne de vue le long de la route n’est pas gênée. Sur la route : tir sur mouvement à découvert possible ; le verger fait en revanche perdre le bonus de route.',
  'charts.terrainExtra.hillNotes':
    'Franchir une ligne de crête en montant double le coût. Une colline nue est du terrain dégagé.',
  'charts.terrainExtra.smoke': 'Fumée',
  'charts.terrainExtra.smokeNotes': 'Gêne visuelle inhérente.',
  'charts.hills.heightAdvantage': 'Avantage d’élévation : cible visée depuis un niveau inférieur',
  'charts.hills.heightAdvantageNote':
    'Seulement sans autre modificateur de terrain positif ; pas contre les mortiers. Annule le tir sur mouvement à découvert et l’interdiction.',
  'charts.hills.blocks': 'Une colline bloque la ligne de vue de toute unité qui ne s’y trouve pas',
  'charts.hills.lookingDown':
    'Vue plongeante : sortir par une ligne de crête, n’en franchir aucune autre',
  'charts.los.ownHexes': 'Les hexagones du tireur et de la cible ne bloquent jamais',
  'charts.los.blocked': 'Des gênes visuelles totalisant +6 bloquent la ligne de vue',
  'charts.los.rally': 'Bois ou bâtiment : modificateur de ralliement',
  'charts.guns.toHitTitle': 'Table pour toucher',
  'charts.guns.fpColumnSub': 'Inf. / zone / critique',
  'charts.guns.ittBand': 'Cible infanterie · seuil (critique)',
  'charts.guns.attBand': 'Cible zone · seuil',
  'charts.guns.naRanges': 'Interdit {ranges}',
  'charts.latw.title': 'Pour toucher des armes antichars légères',
  'charts.latw.latw': 'Armes antichars légères',
  'charts.latw.thByRange': 'Seuil selon la portée',
  'charts.latw.heatTk': 'Destruction ch. creuse',
  'charts.latw.backblast': 'Retour de flamme',
  'charts.latw.backblastEffect': '+2 ou puissance 1',
  'charts.thKey.hit':
    '{lead} quand le jet final pour toucher ne dépasse pas le seuil pour toucher. Coup critique sur une cible infanterie quand il ne dépasse pas le seuil de coup critique entre parenthèses ; sur une cible zone, sur un 2 original.',
  'charts.thKey.red':
    '{lead} : les nombres après la barre oblique servent pour le type de cible zone, le matériel capturé ou l’utilisation non qualifiée, et les canons russes, italiens et américains d’avant 1944.',
  'charts.thKey.fpColumnLead': 'Colonne de puissance',
  'charts.thKey.fpColumn':
    '{lead} : colonne de la table des tirs d’infanterie utilisée pour un coup au but (cible infanterie / cible zone / coup critique).',
  'charts.latwKey.ownTable':
    '{lead} une arme antichar légère utilise la table pour toucher imprimée au dos de son pion, pas celle des canons. Contre de l’infanterie, seulement quand celle-ci peut bénéficier du modificateur de terrain d’un bâtiment (ou contre un canon), sur la colonne de puissance de feu indiquée, doublée sur un coup critique (un 2 original).',
  'charts.latwKey.vehicle':
    '{lead} même seuil pour toucher, puis facteur de destruction en charge creuse moins le facteur de blindage touché ; la portée ne le modifie pas.',
  'charts.latwKey.removalLead': 'Élimination',
  'charts.latwKey.removal':
    '{lead} un Bazooka ou un Panzerschreck est retiré sur un jet original pour toucher ≥ son facteur d’élimination.',
  'charts.latwKey.piat':
    '{lead} facteur de panne 10 au lieu d’un facteur d’élimination : réparé sur un jet d’un dé de 1–2, retiré sur un 6. Plein effet pour un pion d’un seul homme ; jamais contre une unité située un niveau plus bas dans un hexagone adjacent.',
  'charts.latwKey.pfLead': 'Panzerfaust',
  'charts.latwKey.pf':
    '{lead} seuil pour toucher 10, moins 2 par hexagone ; portée 1 avant juin 1944, 2 jusqu’à la fin de 1944, 3 à partir de 1945. Un seul tir après un test de Panzerfaust ; un jet original pour toucher de 12 inflige aussi une réduction au tireur.',
  'charts.latwKey.backblastLead': 'Retour de flamme',
  'charts.latwKey.backblast':
    '{lead} un Bazooka, un Panzerschreck ou un Panzerfaust tiré depuis l’intérieur d’un bâtiment subit +2 pour toucher, ou tire sans ce malus et attaque toutes les unités de son hexagone sur la colonne de puissance de feu 1 (dé coloré, sans modificateur de terrain). Le PIAT n’en a pas.',
  'charts.thDrm.title': 'Modificateurs pour toucher',
  'charts.thDrm.afph': 'Tir en phase de tir d’exploitation (canon qui n’a pas bougé)',
  'charts.thDrm.pinned': 'Équipage cloué',
  'charts.thDrm.nonQualified':
    'Utilisation non qualifiée (tir par un groupe de combat ou un demi-groupe)',
  'charts.thDrm.cx': 'Tireur épuisé',
  'charts.thDrm.intensive': 'Tir intensif',
  'charts.thDrm.coveredArcNote':
    'Par sommet d’hexagone : affût 360° +1 chacun ; autres +3, puis +1 chacun. ×2 dans des bois ou un bâtiment.',
  'charts.thDrm.latw':
    'Arme antichar légère (Bazooka) : pour éviter le retour de flamme dans un bâtiment ; tir en phase de tir d’exploitation (chacun)',
  'charts.thDrm.tem': 'Terrain de la cible (type de cible infanterie seulement)',
  'charts.thDrm.hindrances': 'Gênes visuelles',
  'charts.thDrm.ffmo': 'Tir sur mouvement à découvert, hors assaut (chacun)',
  'charts.thDrm.acquired': 'Cible acquise (pas pour une arme antichar légère)',
  'charts.thDrm.concealed':
    'Cible dissimulée, cachée, ou tir sur un hexagone vide (fumée/phosphore : cible dissimulée seulement)',
  'charts.manhandling.title': 'Déplacement à bras des canons',
  'charts.manhandling.foot':
    'Jet de deux dés inférieur au facteur de mise en mouvement : entrer et continuer. Égal : entrer et s’arrêter. Supérieur : pas de mouvement. Coût en facteurs de mouvement doublé, pas de mouvement d’assaut, pas de bonus de route ; le canon perd son emplacement.',
  'charts.manhandling.tem': 'Modificateur de terrain de l’hexagone où l’on entre',
  'charts.manhandling.mf': 'Facteurs de mouvement dépensés pour y entrer',
  'charts.manhandling.crew': 'Par équipage ou demi-groupe supplémentaire qui aide',
  'charts.manhandling.squad': 'Par groupe de combat supplémentaire qui aide (−4 au plus)',
  'charts.manhandling.road': 'Franchissement d’un côté d’hexagone de route',
  'charts.gunProcess.infantryTargetLead': 'Cible infanterie',
  'charts.gunProcess.infantryTarget':
    '{lead}, munition explosive : le modificateur de terrain s’applique au jet pour toucher ; un coup au but attaque l’hexagone sur la colonne « cible infanterie ».',
  'charts.gunProcess.areaTargetLead': 'Cible zone',
  'charts.gunProcess.areaTarget':
    '{lead} seuil pour toucher rouge, pas de modificateur de terrain sur le jet pour toucher (il s’applique sur la table des tirs d’infanterie), puissance de feu divisée par deux ; pas à portée 0.',
  'charts.gunProcess.criticalHit':
    '{lead} puissance de feu de la munition explosive doublée ; un modificateur de terrain positif devient négatif. Détruit directement un canon.',
  'charts.gunProcess.rofLead': 'Cadence',
  'charts.gunProcess.rof':
    '{lead} perdue en tir initial subséquent, en phase de tir d’exploitation, avec un équipage cloué, ou en tir sur cible zone d’une arme autre qu’un mortier.',
  'charts.gunProcess.intensiveLead': 'Tir intensif',
  'charts.gunProcess.intensive':
    '{lead} un tir de plus après la perte de la cadence de tir : +2 pour toucher, facteur de panne −2. Pas en phase de tir d’exploitation.',
  'charts.gunProcess.malfunction':
    '{lead} jet original pour toucher ≥ facteur de panne (12 s’il n’y en a pas). Réparation sur un jet d’un dé de 1 ; un 6 retire le canon.',
  'charts.gunProcess.gunHit':
    '{lead} élimination directe : canon et équipage détruits. Réduction et test de moral : le canon tombe en panne, l’équipage est réduit. Sinon, coup à effet partiel (le bouclier s’applique).',
  'charts.gunProcess.emplaced':
    '{lead} un canon qui n’a pas bougé : modificateur de terrain +2, et il peut être placé caché.',
  'charts.vehicles.vttTitle': 'Cible véhicule · pour toucher',
  'charts.vehicles.vttBand': 'Cible véhicule · seuil (coup critique sur un 2 original)',
  'charts.vehicles.tkTitle': 'Pour détruire, munition perforante',
  'charts.vehicles.tkBand': 'Destruction (noyau dur / sabot)',
  'charts.vehicleThDrm.title': 'Modificateurs pour toucher, véhicules',
  'charts.vehicleThDrm.bounding':
    'Tir après déplacement, tourelle : plus de 3 / 2½–3 / ≤ 2 points de mouvement dépensés dans la ligne de vue de la cible',
  'charts.vehicleThDrm.boundingNote':
    'Sans tourelle +5/+6/+7. Le tir en phase de tir d’exploitation après un déplacement, et le tir d’un véhicule en mouvement, utilisent la première colonne.',
  'charts.vehicleThDrm.motion': 'Tireur non stoppé ou en mouvement : le dé le plus bas est doublé',
  'charts.vehicleThDrm.motionNote':
    'Plus +2 à 1 hexagone, +1 à 2 hexagones sur le type de cible infanterie. Pas d’acquisition.',
  'charts.vehicleThDrm.coveredArcNote':
    'Par sommet d’hexagone : tourelle +1 chacun ; tourelle lente, tourelle lente restreinte, tourelle monoplace +2 puis +1 ; sans tourelle +3 puis +1. Jamais en tir après déplacement.',
  'charts.vehicleThDrm.moving':
    'Cible en mouvement, ou ayant dépensé plus de 3 points de mouvement dans la ligne de vue du tireur',
  'charts.vehicleThDrm.movedLittle':
    'Cible ayant dépensé ≤ 3 / ≤ 1 point de mouvement dans la ligne de vue du tireur',
  'charts.vehicleThDrm.stopped': 'Véhicule stoppé à 1 / 2 hexagones',
  'charts.vehicleThDrm.stoppedNote':
    'Pas pour un tireur non stoppé ou en mouvement, pas sur le type de cible zone, pas pour une arme antichar légère autre qu’un fusil antichar.',
  'charts.vehicleThDrm.crewExposed':
    'Véhicule à équipage exposé attaqué sur la table des tirs d’infanterie (équipage seulement)',
  'charts.vehicleThDrm.sharing':
    'Infanterie partageant un hexagone avec un blindé ami ou une épave, quand aucun autre modificateur de terrain positif ne s’applique',
  'charts.afvDestruction.title': 'Table de destruction des blindés',
  'charts.afvDestruction.foot':
    'Facteur de destruction final = facteur de destruction (+1 contre l’arrière) × 2 sur un coup critique, moins le facteur de blindage de l’aspect touché. Caisse ou tourelle : dé coloré < dé blanc touche la tourelle. Un 12 original est un raté.',
  'charts.afvDestruction.equalNote':
    'Un coup de mitrailleuse égal à son facteur de destruction secoue l’équipage à la place.',
  'charts.afvDestruction.plusOne':
    'Munition explosive : immobilisé (caisse) ou choc (tourelle). Munition perforante, à noyau dur ou à charge creuse : choc possible, un test de tâche normal sur le moral de l’équipage',
  'charts.afvDestruction.crewGroup':
    'Équipage exposé : même jet sur la table des tirs d’infanterie',
  'charts.afvDestruction.stun':
    'SECOUÉ : équipage protégé pour le reste de la partie et rappelé ; +1 à ses tirs par la suite',
  'charts.afvDestruction.mcFailed': 'Moral raté',
  'charts.afvDestruction.ptcFailed': 'Fixation ratée',
  'charts.vehicleCc.foot':
    'Les attaques sont déclarées une par une (le joueur sans véhicule d’abord). Un pion de plusieurs hommes qui progresse dans l’hexagone d’un blindé ennemi, qui pose une charge de démolition sur lui ou qui lui tire dessus en tir de réaction doit d’abord réussir un test avant attaque contre un blindé : jet de deux dés ≤ moral (modificateur du chef ; +1 si inexpérimenté, italien hors élite, mineur allié ou de l’Axe) ; un échec le cloue.',
  'charts.vehicleCc.infantryGroup':
    'Infanterie contre un véhicule : jet de deux dés < valeur de combat rapproché le détruit, = l’immobilise',
  'charts.vehicleCc.ccv':
    'Valeur de combat rapproché d’un groupe de combat / équipage / demi-groupe / pion d’un seul homme ; +1 quand un pion d’un seul homme se joint à un pion de plusieurs hommes (deux unités au plus, dont un pion d’un seul homme)',
  'charts.vehicleCc.areaFire':
    'Valeur de combat rapproché par raison de tir de zone (cloué) ; tir de réaction en combat rapproché par une unité qui a déjà tiré',
  'charts.vehicleCc.crewExposed': 'contre un blindé à équipage exposé',
  'charts.vehicleCc.motion': 'contre un véhicule en mouvement ou non stoppé',
  'charts.vehicleCc.immobile':
    'contre un blindé immobile ; contre un véhicule sans mitrailleuse utilisable (une mitrailleuse de caisse compte)',
  'charts.vehicleCc.openTopped': 'contre un blindé découvert',
  'charts.vehicleCc.leadership':
    'Commandement (un pion d’un seul homme qui attaque avec le pion de plusieurs hommes) ; embuscade ∓1',
  'charts.vehicleCc.vehicleGroup':
    'Un véhicule contre de l’infanterie : puissance de feu de mitrailleuse ou en équivalent infanterie au rapport contre leur valeur de combat rapproché',
  'charts.vehicleCc.mgFp':
    'Mitrailleuse coaxiale (véhicule à tourelle), mitrailleuse antiaérienne si l’équipage est exposé, mitrailleuse arrière, puissance de feu en équivalent infanterie de tourelle ≤ 15mm ; moitié en mouvement ; rien si l’équipage est choqué ou secoué',
  'charts.vehicleCc.melee':
    'Un véhicule n’est jamais retenu en mêlée ; il retient l’infanterie ennemie sauf s’il est en mouvement, et ne tire que dans son hexagone tant qu’il y reste. Les blindés ne s’attaquent jamais entre eux en combat rapproché.',
  'charts.bog.title': 'Test d’enlisement',
  'charts.bog.foot':
    'Jet de deux dés + modificateurs ≥ 12 enlise le véhicule : il s’arrête aussitôt. Pour se libérer au début d’un mouvement ultérieur : dé coloré × dé blanc points de mouvement dépensés ; 1–4 libéré, 5 embourbé, 6 immobilisé.',
  'charts.bog.woods': 'Bois ou bâtiment en bois entrés avec la moitié des points de mouvement',
  'charts.bog.stone': 'Bâtiment en pierre entré avec la moitié des points de mouvement',
  'charts.vehicleMp.title': 'Coûts en points de mouvement des véhicules',
  'charts.vehicleMp.foot':
    'Un véhicule peut toujours avancer d’un hexagone en dépensant tous ses points de mouvement. 1 point pour démarrer, 1 pour s’arrêter ; 1 point par sommet d’hexagone de rotation de la caisse (2 et un test d’enlisement dans des bois ou un bâtiment) ; tourner la tourelle ne coûte aucun point de mouvement, le premier tir qui suit subit le modificateur de changement d’arc de tir.',
  'charts.vehicleMp.open': 'Terrain dégagé, verger, céréales (voiture blindée 3, céréales 4)',
  'charts.vehicleMp.woods':
    'Bois : la moitié de ses points de mouvement avec un test d’enlisement, ou tous les points restants (voiture blindée : tous)',
  'charts.vehicleMp.building':
    'Bâtiment : entièrement chenillé avec équipage protégé seulement, avec un test d’enlisement',
  'charts.vehicleMp.road': 'Côté d’hexagone de route, équipage exposé / protégé',
  'charts.vehicleMp.crest': 'Montée d’une ligne de crête (+2 par la route)',
  'charts.vehicleMp.crowded':
    'Par autre véhicule ou épave dans l’hexagone (+2 par la route ; doublé dans des bois) ; +1 pour la fumée',
  'charts.tkKey.apLead': 'Perforant',
  'charts.tkKey.ap':
    '{lead} le nombre noir ; munition à noyau dur ou à sabot entre parenthèses. Le 76L russe a sa propre ligne ; une mitrailleuse servant d’armement principal utilise la ligne des mitrailleuses à toute portée.',
  'charts.tkKey.heLead': 'Explosif',
  'charts.tkKey.he':
    '{lead} selon le calibre : 20+ 3, 30+ 4, 40+ 5, 50+ 6, 70+ 7, 80+ 8, 100+ 10, 120+ 12, 150+ 16. Un lance-flammes 8 (un jet égal à son facteur de destruction final détruit aussi le blindé, C7.5 ; s’il ne le détruit pas, il attaque un équipage exposé, SK4 7.12), une charge de démolition 16 (posée contre un blindé).',
  'charts.tkKey.molLead': 'Molotov',
  'charts.tkKey.mol':
    '{lead} ASL complet : 6, +2 découvert ou +1 équipage exposé, −2 contre un blindé en mouvement, +1 contre son arrière (toujours depuis son propre hexagone), +1 (découvert +2) depuis plus haut. Le jet de l’attaque sert de jet pour détruire : sous le facteur de destruction final, une épave en feu ; égal, éliminé ; sinon son équipage vulnérable subit la puissance de feu d’armes légères + 4 sur le même jet.',
  'charts.tkKey.heatLead': 'Charge creuse',
  'charts.tkKey.heat':
    '{lead} selon le calibre, sans tenir compte de la portée : 37 26, 75–76 13, 95 16, 105 15, 122 17 ; une arme antichar légère a le sien (Bazooka 43 13, Bazooka 44/45 16, PIAT 15, Panzerschreck 26, Panzerfaust 31).',
  'charts.tkKey.areaTargetLead': 'Coup au but sur cible zone',
  'charts.tkKey.areaTarget':
    '{lead} sur la table des tirs d’infanterie à la moitié de la colonne de puissance de feu, modificateur −1 contre un véhicule dont chaque facteur de blindage est ≤ 4 et +1 quand chaque facteur de blindage est ≥ 8 ; une élimination directe détruit, un résultat « réduction et test de moral » ou celui juste au-dessus inflige un choc (tourelle) ou immobilise (caisse).',
  'charts.afv.anatomyTitle': 'Anatomie d’un pion de blindé',
  'charts.afv.mgArcs': 'Directions des mitrailleuses du véhicule',
  'charts.afv.foot':
    'Ce que le recto ne montre pas (munitions spéciales, dispositifs fumigènes, survie de l’équipage) figure au verso du pion ou dans les notes de véhicule.',
  'charts.afvKey.movementExample': '13 points de mouvement, entièrement chenillé',
  'charts.afvKey.mp': 'Points de mouvement du véhicule',
  'charts.afvKey.breakdown':
    'Panne mécanique (SK : jet de deux dés de fiabilité mécanique à chaque démarrage)',
  'charts.afvKey.amphibious': 'Points de mouvement amphibies',
  'charts.afvKey.armorExample':
    'Blindage avant 8, grande cible · blindage côté/arrière 4, blindage de tourelle supérieur',
  'charts.afvKey.af': 'Facteur de blindage',
  'charts.afvKey.larger': 'Modificateur pour toucher −1 par occurrence (cible plus grande)',
  'charts.afvKey.smaller': 'Modificateur pour toucher +1 par occurrence (cible plus petite)',
  'charts.afvKey.inferior':
    'Tourelle inférieure : facteur de blindage immédiatement inférieur sur l’échelle',
  'charts.afvKey.superior':
    'Tourelle supérieure : facteur de blindage immédiatement supérieur sur l’échelle',
  'charts.afvKey.ladder': 'Échelle des facteurs de blindage : 0, 1, 2, 3, 4, 6, 8, 11, 14, 18, 26',
  'charts.afvKey.breakdownTitle': 'Panne de l’armement principal',
  'charts.afvKey.breakdownExample':
    'L’armement principal tombe en panne sur un jet pour toucher de 11+',
  'charts.afvKey.breakdownNumber':
    'Facteur de panne de l’armement principal ; rien d’imprimé signifie panne 12',
  'charts.afvKey.rofTitle': 'Cadence de tir de l’armement principal',
  'charts.afvKey.rofExample': 'Cadence de tir de l’armement principal de 1',
  'charts.afvKey.rof': 'Cadence de tir de l’armement principal',
  'charts.afvKey.multipleHits': 'Armement principal capable de coups au but multiples',
  'charts.afvKey.maExample':
    'Canon principal de 75mm, puissance de feu en équivalent infanterie de 20',
  'charts.afvKey.size': 'Calibre de l’armement principal en mm',
  'charts.afvKey.heOnly': 'Munitions explosives seulement',
  'charts.afvKey.apOnly': 'Munitions perforantes seulement',
  'charts.afvKey.specialAmmo':
    'Voir au verso du pion les munitions spéciales et leurs facteurs de disponibilité.',
  'charts.afvKey.mgExample':
    'Mitrailleuse de caisse de puissance de feu 2 et mitrailleuse antiaérienne de puissance de feu 4, pas de mitrailleuse coaxiale',
  'charts.afvKey.mgPositions': 'Mitr. caisse / coax. / DCA',
  'charts.afvKey.rearMg': 'Mitrailleuse tournée vers l’arrière',
  'charts.afvKey.mgFp': 'Facteur de puissance de feu à cette position',
  'charts.afvKey.noMg': 'Pas de mitrailleuse à cette position',
  'charts.afvKey.fixedBmg': 'Mitrailleuse de caisse fixe',
  'charts.afvKey.bmg': 'Mitrailleuse de caisse (ou arrière) : portée de 8 hexagones',
  'charts.afvKey.cmg': 'Mitrailleuse coaxiale (ou arrière) : portée de 12 hexagones',
  'charts.afvKey.aamg': 'Mitrailleuse antiaérienne : portée de 8 hexagones',
  'charts.afvKey.noRof': 'Pas de cadence de tir, sauf si la mitrailleuse est l’armement principal.',
  'charts.afvKey.mgBreakdown':
    'Facteur de panne 12 ; réparation sur un jet d’un dé de 1, un 6 original la met hors service.',
  'charts.afvKey.aamgCe': 'La mitrailleuse antiaérienne ne tire que si l’équipage est exposé.',
  'charts.afvKey.noAamg': '#/# signifie pas de mitrailleuse antiaérienne.',
  'charts.turret.ntText':
    'Pas de symbole : l’armement principal est monté en caisse et tire dans l’arc de tir du véhicule.',
  'charts.turret.t': 'Tourelle rapide',
  'charts.turret.st': 'Tourelle lente',
  'charts.turret.rst': 'Tourelle lente restreinte',
  'charts.turret.rstText':
    'Carré blanc épais. Traitée comme une tourelle lente ; ne peut tirer ni avec l’armement principal ni avec la mitrailleuse coaxiale quand l’équipage est exposé.',
  'charts.turret.oneMan': 'Tourelle monoplace',
  'charts.turret.oneManText':
    'Carré blanc épais sans coins. Traitée comme une tourelle lente restreinte ; ne peut tirer ni avec l’armement principal ni avec la mitrailleuse coaxiale quand l’équipage est exposé ; être secoué une seule fois entraîne son rappel.',
  'charts.afvRead.mpTracked': '{mp} points de mouvement, entièrement chenillé',
  'charts.afvRead.mpArmoredCar': '{mp} points de mouvement, voiture blindée',
  'charts.afvRead.redMp':
    'Points de mouvement rouges : jet de deux dés de fiabilité mécanique à chaque démarrage',
  'charts.afvRead.sizeVeryLarge': 'Très grande cible (−2 pour toucher)',
  'charts.afvRead.sizeLarge': 'Grande cible (−1 pour toucher)',
  'charts.afvRead.sizeSmall': 'Petite cible (+1 pour toucher)',
  'charts.afvRead.sizeVerySmall': 'Très petite cible (+2 pour toucher)',
  'charts.afvRead.maBreakdown': 'Panne de l’armement principal',
  'charts.afvRead.b12NonePrinted': 'Panne 12 (rien d’imprimé)',
  'charts.afvRead.maRof': 'Cadence de tir de l’armement principal',
  'charts.afvRead.mgIsMa': 'Sa {mg} est l’armement principal',
  'charts.afvRead.heAndAp': 'Explosif et perforant',
  'charts.afvRead.heOnly': 'Explosif seulement',
  'charts.afvRead.apOnly': 'Perforant seulement',
  'charts.afvRead.noHeOrAp': 'ni explosif ni perforant',
  'charts.afvRead.ife': 'Équiv. inf. {ife}',
  'charts.afvRead.noIntensive': 'pas de tir intensif',
  'charts.afvRead.ammoHe': 'Explosif',
  'charts.afvRead.ammoAp': 'Perforant',
  'charts.afvRead.ammoHeat': 'Charge creuse',
  'charts.afvRead.ammoApcr': 'Noyau dur',
  'charts.afvRead.ammoApds': 'Sabot',
  'charts.afvRead.ammoSmoke': 'Fumée',
  'charts.afvRead.ammoWp': 'Phosphore',
  'charts.afvRead.ammoCanister': 'Mitraille',
  'charts.afvRead.bmgFixed': 'Mitrailleuse de caisse fixe',
  'charts.afvRead.rearMg': 'Mitrailleuse arrière {fp}',
  'charts.afvRead.rearMgClock': 'Mitrailleuse arrière {fp} (à {clock} h de l’armement principal)',
  'charts.afvRead.vehicleNote': 'Note du véhicule',
  'charts.afvRead.crewSurvival': 'Survie de l’équipage {cs}',
  'charts.sequence.rallyRecover':
    'Récupérer les armes de soutien (jet d’un dé < 6), réparer celles qui sont en panne, transférer les armes de soutien au sein d’une pile.',
  'charts.sequence.rallySelf':
    'Autoralliement, puis ralliement par les chefs. Moral désespéré retiré là où aucun ennemi connu n’est adjacent.',
  'charts.sequence.prepFireMark':
    'Tirer et poser un marqueur de tir d’appui : ces unités ne peuvent plus se déplacer pendant ce tour.',
  'charts.sequence.prepFireGuns':
    'Les canons tirent sur la table pour toucher ; fumée d’artillerie en premier. La fumée du propriétaire est dispersée ou retirée.',
  'charts.sequence.movementStacks':
    'Déplacer une pile à la fois ; grenades fumigènes et récupération d’armes de soutien en chemin.',
  'charts.sequence.movementDefender':
    'Le DÉFENSEUR peut faire un tir défensif initial, puis un tir initial subséquent, puis un tir final de protection.',
  'charts.sequence.movementResidual':
    'La puissance de feu résiduelle attaque tout ce qui entre. Fumée de grenades retirée à la fin.',
  'charts.sequence.defensiveFinal':
    'Tir final : toute unité qui n’a pas encore tiré ; les unités sous marqueur de tir initial, seulement contre des hexagones adjacents, à puissance de feu divisée par deux.',
  'charts.sequence.defensiveCounters':
    'Pas de tir sur mouvement à découvert ni hors assaut. Marqueurs de tir initial et de tir final retirés à la fin.',
  'charts.sequence.advancingHalf':
    'Les unités qui n’ont pas fait de tir d’appui tirent à puissance de feu divisée par deux ; le tir d’assaut s’applique.',
  'charts.sequence.advancingMoved':
    'Les mitrailleuses moyennes et lourdes, canons et mortiers qui ont bougé ne peuvent pas tirer. Artillerie +2 pour toucher, pas de cadence de tir.',
  'charts.sequence.advancingCounters': 'Marqueurs de tir d’appui retirés.',
  'charts.sequence.routSteps':
    'Poser un marqueur de moral désespéré sur les unités qui doivent partir en déroute ; les unités démoralisées partent en déroute, au risque d’une interdiction.',
  'charts.sequence.advanceSteps':
    'Transférer les armes de soutien, puis avancer d’un hexagone, y compris dans un hexagone ennemi. Épuisé si cela coûte tous les facteurs de mouvement. Les canons ne bougent pas.',
  'charts.sequence.closeCombatSteps':
    'Embuscade, déclaration, résolution ; mêlée là où les deux camps restent. Marqueurs « cloué » retirés à la fin.',
  'charts.victoryPoints.infantry':
    '{lead} un groupe de combat ou un équipage, deux ; un demi-groupe, un ; un chef, un, plus un par modificateur de commandement négatif ; une réduction, un.',
  'charts.victoryPoints.vehicles':
    '{lead} un, plus un si son armement principal n’est ni en panne ni hors service, plus un par tranche de cinq de son plus fort facteur de blindage (arrondi au supérieur), plus deux pour son équipage inhérent.',
  'charts.victoryPoints.prisoners':
    '{lead} leurs points de victoire de pertes normaux vont au camp qui les a capturés tant qu’il les détient ; perdus s’ils s’évadent ou sont libérés ; doublés en fin de partie s’ils sont toujours gardés. Un prisonnier abandonné garde ses points de victoire de pertes, sans doublement.',
  'charts.victoryPoints.capturedGun':
    '{lead} récupéré par l’ennemi : deux points de victoire de pertes aussitôt pour le camp qui l’a capturé, perdus si son propriétaire le récupère, doublés en fin de partie ; détruit pendant sa capture, le camp qui l’a capturé garde les deux points normaux.',
  'charts.victoryPoints.exit':
    '{lead} les prisonniers qui quittent la carte par la zone de sortie avec leur gardien rapportent des points de victoire de sortie au camp qui les a capturés, doublés en fin de partie. Un gardien sur son bord de carte ami peut les escorter hors de la carte : aucun point de victoire, mais ils restent capturés.',
} satisfies TranslationOf<typeof english>;
