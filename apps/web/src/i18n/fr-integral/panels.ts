import type { TranslationOf } from '..';
import type { panels as english } from '../en/panels';

/** The fully French text of the game panels (src/panels), where it differs from the traditional French. */
export const panels = {
  'panels.rofChoice.kept': '{weapon} : cadence de tir conservée',
  'panels.rofChoice.fireAgainTitle':
    'Pointer {weapon} pour un nouveau tir sur {hex} (l’arme conserve sa cadence de tir)',
  'panels.rofChoice.leave': 'Laisser plutôt une puissance de feu résiduelle de {residual}',
  'panels.rofChoice.leaveIn':
    'Laisser plutôt une puissance de feu résiduelle de {residual} en {hex}',
  'panels.rofChoice.leaveBoth':
    'Laisser plutôt une puissance de feu résiduelle de {residual} en {hex} et de {alsoResidual} en {alsoHex}',
  'panels.rofChoice.declineTitle':
    'Renoncer à la cadence de tir : {weapon} reçoit un marqueur de tir et une puissance de feu résiduelle de {residual} reste en {hex} (SK1 3.3.1)',
  'panels.rofChoice.declineTitleBoth':
    'Renoncer à la cadence de tir : {weapon} reçoit un marqueur de tir, et il reste une puissance de feu résiduelle de {residual} en {hex} et de {alsoResidual} en {alsoHex} (SK1 3.3.1 ; A8.24)',
  'panels.rofChoice.declineTitleIn':
    'Renoncer à la cadence de tir : {weapon} reçoit un marqueur de tir, et il reste une puissance de feu résiduelle de {residual} en {hex} (SK1 3.3.1 ; A8.24)',
  'panels.rofChoice.declineTitleSpray':
    'Renoncer à la cadence de tir : {weapon} reçoit un marqueur de tir, et il reste une puissance de feu résiduelle de {residual} (SK1 3.3.1 ; A8.24)',
  'panels.rofChoice.keep': 'Garder la cadence',
  'panels.connectionBox.title': 'Emplacement de connexion',
  'panels.connectionBox.empty':
    'Vide. Les unités y entrent depuis une grotte, comme seule action de leur phase de mouvement, de déroute ou de progression.',
  'panels.gameLengthPicker.recordHint':
    'Fixer la durée de la partie (secrète jusqu’à la fin de la mise en place allemande)',
  'panels.shortcuts.pass': 'Passer une occasion de tir défensif initial',
  'panels.shortcuts.markers':
    'Maintenir pour ôter les marqueurs des pions (en mouvement, équipage exposé, tir, fumée…) et lire les pions en dessous',
  'panels.shortcuts.briefing': 'Consignes de mission',
  'panels.shortcuts.charts':
    'Tables : tirs d’infanterie, combat rapproché, tir pour toucher, terrain, séquence de jeu',
  'panels.shortcuts.hull':
    'Véhicule qui se déplace : tourner la caisse d’un sommet d’hexagone dans le sens antihoraire / horaire (1 point de mouvement chaque fois ; gratuit après une tentative de mise en mouvement)',
  'panels.shortcuts.turret':
    'Véhicule qui se déplace : tourner la tourelle d’un sommet d’hexagone dans le sens antihoraire / horaire (gratuit)',
  'panels.shortcuts.delay':
    'Véhicule qui se déplace, stoppé : attendre 1 point de mouvement (le panneau latéral accepte n’importe quel nombre)',
  'panels.shortcuts.wheelHold':
    'Ouvrir la roue d’actions sur cet hexagone : maintenir le bouton immobile dessus, pour un pavé tactile sans clic secondaire',
  'panels.shortcuts.select':
    'Sélectionner votre pile, ou choisir un hexagone cible ou de destination ; un véhicule qui se déplace tourne sa caisse vers un hexagone voisin où il ne peut pas entrer',
  'panels.shortcuts.addStack': 'Ajouter une pile à la sélection (groupes de tir)',
  'panels.shortcuts.ping':
    'Signaler un hexagone : une pulsation à votre couleur, avec un carillon, que votre adversaire voit aussi (⌘ sur Mac)',
  'panels.shortcuts.pan':
    'Déplacer la carte ; pendant la mise en place, porter un pion sur un hexagone',
  'panels.shortcuts.wheelHoldTouch': 'Ouvrir la roue d’actions sur cet hexagone',
  'panels.shortcuts.selectTouch':
    'Sélectionner votre pile, ou choisir un hexagone cible ou de destination',
  'panels.shortcuts.hint':
    '« Fin de phase », « Confirmer la mise en place » et « Passer » figurent aussi dans la barre du haut quand ils s’appliquent. Le › en haut du panneau des ordres le replie pour laisser plus de place à la carte.',
  'panels.entryGroupsPicker.everyGroup':
    'Cliquez sur un hexagone de bord pour chaque groupe que vous engagez',
  'panels.entryGroupsPicker.tickFirst':
    'Cochez d’abord un groupe, puis cliquez sur l’hexagone de bord par lequel il entre',
  'panels.entryGroupsPicker.edgeOnly':
    'L’hexagone d’entrée doit se trouver le long d’un bord de carte',
  'panels.entryGroupsPicker.howTo':
    'Cochez chaque groupe que vous engagez, fixez son tour et cliquez sur l’hexagone de bord par lequel il entre (il peut entrer par cet hexagone ou à côté). Tour {turn} + tour {laterTurn} : {options}. Actuellement : {now}. Personne d’autre ne voit ce choix avant qu’un groupe se mette en place pour entrer.',
  'panels.entryGroupsPicker.pickTitle':
    'Le prochain clic sur un hexagone de bord enregistre l’entrée de ce groupe',
  'panels.entryGroupsPicker.clickEdge': 'cliquez sur un hexagone de bord…',
  'panels.entryGroupsPicker.pick': 'choisir l’hexagone',
  'panels.entryGroupsPicker.recordHint':
    'Fixer les groupes, leurs tours et leurs hexagones (secret)',
  'panels.entryStretchPicker.chooseHex': 'Choisissez l’hexagone du bord par lequel entrer',
  'panels.entryStretchPicker.everyUnitHex':
    '{forces}. Toutes les unités entrent par l’hexagone que vous choisissez.',
  'panels.entryStretchPicker.recordHex': 'Valider l’hexagone d’entrée',
  'panels.entryStretchPicker.recordHexHint':
    'Fixer l’hexagone du bord par lequel entre votre force',
  'panels.fortTray.squads': '{n} gr.',
  'panels.fortTray.foxholes':
    'Trous d’homme : capacité restante de {left} sur {total} groupes de combat (B27.1) ; la taille se choisit sur le pion posé',
  'panels.fortTray.trenches': 'Pions de tranchée : encore {left} sur {total} (B27.51)',
  'panels.fortTray.ditch': 'Pions de fossé antichar : encore {left} sur {total} (B27.56)',
  'panels.fortTray.wire': 'Barbelés : encore {left} sur {total} (B26.1)',
  'panels.fortTray.apMines':
    'Facteurs de champ de mines antipersonnel : encore {left} sur {total}, 6, 8 ou 12 par hexagone, consignés (B28.1) ; la force se choisit sur le pion posé',
  'panels.fortTray.apMinesOrAt':
    'Facteurs de champ de mines antipersonnel : encore {left} sur {total}, 6, 8 ou 12 par hexagone, consignés (B28.1) ; ou mines antichars, trois facteurs chacune (B28.5) ; la force se choisit sur le pion posé',
  'panels.fortTray.known':
    'Facteurs de champ de mines connu : encore {left} sur {total}, sur la carte, force face cachée (B28.45)',
  'panels.fortTray.dummies':
    'Pions de champ de mines leurre : encore {left} (B28.47) ; l’ennemi y voit un champ de mines connu',
  'panels.fortTray.dummiesFree':
    'Pions de champ de mines leurre : encore {left} (B28.47), un pour 24 facteurs de champ de mines connu mis en place ; l’ennemi y voit un champ de mines connu',
  'panels.fortTray.roadblocks':
    'Barrages routiers : encore {left} sur {total} ; dans un hexagone de route, en travers d’un côté d’hexagone de route choisi sur la carte (B29.1)',
  'panels.fortTray.pillbox':
    'Casemate {pillbox} : encore {left} ; en terrain dégagé, broussailles, verger, céréales ou bois, son arc de tir choisi sur la carte (B30.1)',
  'panels.fortTray.ssr': 'Règles spéc.',
  'panels.fortTray.help':
    'Cliquez sur une tuile, puis sur un hexagone vert. Caché ou à découvert : faites un clic droit sur l’hexagone (un champ de mines est toujours consigné, un champ connu ou leurre toujours sur la carte). Un barrage routier demande son côté d’hexagone de route, une casemate son arc de tir, sur la carte. Une fois posées, les unités se placent sous un pion ou à l’intérieur depuis la roue de l’hexagone. Les pions inutilisés sont perdus à la confirmation.',
  'panels.fortTray.beltTitle':
    'Deux pions connus fléchés le long d’un alignement des hexagones (ou d’un alignement alterné des hexagones) : chaque hexagone entre les deux, inclus, est un champ de mines connu dont vous consignez les mines (ou leur absence) (B28.46)',
  'panels.fortTray.beltFirst': 'Cliquez sur le premier hexagone de la ceinture.',
  'panels.fortTray.beltFrom':
    'Depuis {hex} : cliquez sur l’autre extrémité (même alignement des hexagones ou alignement alterné).',
  'panels.fortTray.zigzag':
    '{from}–{to} est sur un alignement alterné des hexagones : quel zigzag (A9.221) ?',
  'panels.fortTray.foxholeSize': {
    one: '{count}S : place pour {count} groupe de combat',
    other: '{count}S : place pour {count} groupes de combat',
  },
  'panels.fortTray.beltMinesTitle':
    'Sur la ceinture connue {belt} : consignez les mines antipersonnel de cet hexagone, ou leur absence (B28.46)',
  'panels.fortTray.noMinesTitle': 'Aucune mine dans cet hexagone de la ceinture',
  'panels.fortTray.atTitle': {
    one: '{count} facteur antichar (trois facteurs antipersonnel chacun, B28.5)',
    other: '{count} facteurs antichars (trois facteurs antipersonnel chacun, B28.5)',
  },
  'panels.fortTray.atButton': 'Antichar {n}',
  'panels.fortTray.recordedTitle':
    'Un champ de mines est consigné, jamais sur la carte avant d’attaquer (B28.1)',
  'panels.fortTray.knownTitle':
    'Un champ de mines connu ou leurre est posé sur la carte (B28.45, B28.47)',
  'panels.fortTray.hiddenTitle':
    'Faites un clic droit sur l’hexagone pour une mise en place cachée ou à découvert (A12.33)',
  'panels.gunComposer.intensive': 'Tir intensif',
  'panels.gunComposer.depletion':
    'Facteur de disponibilité {n} : le canon en dispose sur un jet pour toucher original inférieur à {n}, pour ce seul tir sur {n}, jamais au-dessus',
  'panels.gunComposer.depletionCan':
    'Épuisement {n} : le canon en a sur un jet original de deux dés sur la table des tirs d’infanterie inférieur à {n}, pour ce tir seulement sur {n}, jamais au-dessus (il n’a alors pas tiré)',
  'panels.gunComposer.th': 'Toucher {th}',
  'panels.gunComposer.drm': 'Modif. {drm}',
  'panels.gunComposer.hitsOn': 'touche sur un jet ≤ {n} aux deux dés',
  'panels.gunComposer.hitsOnCh2':
    'touche sur un jet ≤ {n} aux deux dés, coup critique sur un 2 original',
  'panels.gunComposer.hitsOnCh': 'touche sur un jet ≤ {n} aux deux dés, coup critique ≤ {ch}',
  'panels.gunComposer.iftFp': 'Un coup au but attaque sur la table des tirs d’infanterie : {fp}',
  'panels.gunComposer.fp': 'Puissance {n}',
  'panels.gunComposer.chFp': 'un coup critique avec une puissance de feu de {n}',
  'panels.gunComposer.basicTh': 'Seuil pour toucher de base {basic} (C3) · {mods}',
  'panels.gunComposer.improbable':
    'Aucun jet final ne peut toucher : un 2 original touche quand même sur un jet d’un dé suivant de 1 (coup critique), 2 (tourelle) ou 3 (caisse) (C3.6)',
  'panels.gunComposer.lowestOnly':
    'Seul un 2 original touche : coup critique seulement sur un jet d’un dé suivant de 1, sinon coup normal en caisse (coup en tourelle contre une cible en défilement de caisse ; C3.7)',
  'panels.gunComposer.originalTwoItt':
    'Un 2 original qui n’est pas un coup critique le devient sur un jet d’un dé suivant de 1 ou d’au plus {half} (C3.7)',
  'panels.gunComposer.turns': {
    one: 'Le canon pivote d’abord de {count} sommet d’hexagone pour pointer',
    other: 'Le canon pivote d’abord de {count} sommets d’hexagone pour pointer',
  },
  'panels.gunComposer.caseK':
    'Les unités sous le « ? » ne sont touchées que sur un jet ≤ {n} aux deux dés : cas K +2 (A12.13, C6.2)',
  'panels.gunComposer.concealed':
    'Cible dissimulée : ce qui se trouve sous le « ? » n’apparaît qu’à la résolution d’un coup au but (C3.31, A12.2)',
  'panels.gunComposer.deliberateImmobilization':
    'Immobilisation délibérée : un coup en caisse immobilise le véhicule, un coup en tourelle est sans effet ; pas de jet pour détruire (C5.72)',
  'panels.gunComposer.toKill':
    'Facteur de destruction {tk} (arrière +1, coup critique ×2) moins le facteur de blindage touché',
  'panels.gunComposer.toKillNone': 'Détruire —',
  'panels.gunComposer.hullAf': 'Blindage caisse avant {front} · flanc {side} · arrière {rear}',
  'panels.gunComposer.hullTurretAf':
    'Blindage caisse avant {front} · flanc {side} · arrière {rear} · blindage tourelle avant {turretFront} · flanc {turretSide} · arrière {turretRear}',
  'panels.gunComposer.finalTk':
    'Facteur de destruction final contre caisse avant {front} / flanc {side} : un jet pour détruire inférieur détruit, un jet égal immobilise (caisse) ou choque (tourelle)',
  'panels.gunComposer.finalTkTurret':
    'Facteur de destruction final contre caisse avant {front} / flanc {side} · tourelle avant {turretFront} / flanc {turretSide} : un jet pour détruire inférieur détruit, un jet égal immobilise (caisse) ou choque (tourelle)',
  'panels.gunComposer.losChecked': 'Ligne de vue et gênes visuelles vérifiées au moment du tir',
  'panels.gunComposer.canisterPick':
    'Choisissez le sommet sur la carte : les coins numérotés à deux côtés d’hexagone',
  'panels.gunComposer.canisterLoc': '{loc} : puissance {fp} → col. {column} · modif. {drm}',
  'panels.gunComposer.canisterNoLos': '{loc} : pas de ligne de vue — pas attaqué',
  'panels.gunComposer.canisterNotes': 'Mitraille, puissance {fp}',
  'panels.gunComposer.canisterUnseen':
    'Les unités cachées ou sous « ? » sont attaquées à demi-puissance ; seules les unités ennemies sont affectées',
  'panels.gunComposer.canisterFire': 'Tirer la mitraille sur {vertex}',
  'panels.gunComposer.hintCan':
    'La mitraille n’a pas de jet pour toucher : son jet de deux dés sur la table des tirs d’infanterie décide aussi de l’épuisement, de la panne et de la cadence de tir.',
  'panels.gunComposer.hintCanPick':
    'Cliquez sur un coin numéroté de la carte, ou faites un clic droit sur un hexagone voisin : tirez la mitraille sur ce sommet. Un sommet hors de l’arc de tir fait d’abord pivoter le canon, avec un modificateur sur la table des tirs d’infanterie.',
  'panels.gunComposer.hintAtt':
    'Cliquez sur l’hexagone cible (n’importe lequel : le type de cible zone n’exige pas d’ennemi), puis tirez, ou faites un clic droit dessus : {action}).',
  'panels.gunComposer.hintVtt':
    'Cliquez sur l’hexagone du véhicule ennemi pour tirer (ou faites un clic droit dessus : {action}).',
  'panels.gunComposer.hint':
    'Cliquez sur l’hexagone ennemi pour tirer (ou faites un clic droit dessus : {action}).',
  'panels.gunComposer.fireAtHex': 'Tirer sur cet hexagone',
  'panels.gunComposer.coveredArc':
    'Une cible hors de l’arc de tir fait d’abord pivoter le canon, au prix d’un malus pour toucher.',
  'panels.gunComposer.coveredArcIfe':
    'Une cible hors de l’arc de tir oblige d’abord à faire pivoter le canon, avec un modificateur sur la table des tirs d’infanterie.',
  'panels.gunComposer.noLeader': 'aucun chef',
  'panels.gunComposer.directorTitle':
    'Son modificateur de commandement s’applique au jet pour toucher ; il ne dirige aucun autre tir pendant cette phase',
  'panels.scatterPlanner.pickHex': 'Choisissez un hexagone sur la carte',
  'panels.scatterPlanner.differentHex':
    'Chaque groupe doit avoir un hexagone de rendez-vous différent',
  'panels.scatterPlanner.howTo':
    'Cliquez sur un pion, puis sur une pile (ou {newStack}) pour l’y déplacer : au plus {mmc} pions de plusieurs hommes, {smc} pions d’un seul homme et {sw} armes de soutien par pile. Cliquez ensuite sur la carte pour l’hexagone de rendez-vous de chaque groupe, puis sur {confirm} dans la barre du haut. Les dés placent alors {groups}.',
  'panels.scatterPlanner.confirmHint':
    'Fixer les piles et les hexagones de rendez-vous ; les dés placent le premier groupe',
  'panels.scatterPlanner.pickTitle':
    'Le prochain clic sur la carte fixe l’hexagone de rendez-vous de ce groupe',
  'panels.scatterPlanner.rollHint':
    'Lancez les dés pour chaque pile de {group} autour de son hexagone de rendez-vous : {action} dans la barre du haut.',
  'panels.setupTray.inHexMove':
    '{name} — en {hex} ; glissez-le pour le déplacer, ou cliquez sur l’étiquette de l’hexagone pour le reprendre',
  'panels.setupTray.inHexNoteMove':
    '{name} — en {hex} {note} ; glissez-le pour le déplacer, ou cliquez sur l’étiquette de l’hexagone pour le reprendre',
  'panels.stackInspector.noHex': 'Survolez un hexagone ou cliquez dessus.',
  'panels.stackInspector.statusDm': 'Moral désespéré',
  'panels.stackInspector.statusPinned': 'Cloué',
  'panels.stackInspector.statusCx': 'Épuisé',
  'panels.stackInspector.statusRelieved':
    'Relevé de son commandement (cloué jusqu’à la fin de la partie)',
  'panels.stackInspector.statusIntensive': 'Tir intensif',
  'panels.stackInspector.statusHip': 'Placement initial caché',
  'panels.stackInspector.statusHwRange': 'Pion de portée de vague humaine (A25.2321)',
  'panels.stackInspector.statusTi': 'Tâche exclusive',
  'panels.stackInspector.statusWa': 'Avantage du mur',
  'panels.stackInspector.statusManhandled': 'Déplacé à bras',
  'panels.stackInspector.statusPortee': 'Embarqué',
  'panels.stackInspector.statusRphAction': 'A agi pendant cette phase de ralliement',
  'panels.stackInspector.statusCe': 'Équipage exposé',
  'panels.stackInspector.statusMotion': 'En mouvement',
  'panels.stackInspector.statusBog': 'Enlisé',
  'panels.stackInspector.statusBff': 'Tir après déplacement',
  'panels.stackInspector.statusMaDisabled': 'Armement principal hors service',
  'panels.stackInspector.rallied': 'A rallié des unités pendant cette phase de ralliement',
  'panels.stackInspector.transferred':
    'A transféré une arme de soutien pendant cette phase de ralliement',
  'panels.stackInspector.deployed': 'Déploiement tenté pendant cette phase de ralliement',
  'panels.stackInspector.recombined': 'Recombinaison pendant cette phase de ralliement',
  'panels.stackInspector.unconfirmedKill': 'Destruction non confirmée',
  'panels.stackInspector.prepFire': 'Tir d’appui',
  'panels.stackInspector.firstFire': 'Tir initial',
  'panels.stackInspector.finalFire': 'Tir final',
  'panels.stackInspector.ownCzOver': {
    one: '« ? » ×{n} sur {count} unité dissimulée (A12.11)',
    other: '« ? » ×{n} sur {count} unités dissimulées (A12.11)',
  },
  'panels.stackInspector.ownCzDummiesOver': {
    one: '« ? » ×{n} ({dummies}) sur {count} unité dissimulée (A12.11)',
    other: '« ? » ×{n} ({dummies}) sur {count} unités dissimulées (A12.11)',
  },
  'panels.stackInspector.ownCzDummyStack': '« ? » ×{n} ({dummies}) : une pile de leurres (A12.11)',
  'panels.stackInspector.ownCzEmpty': '« ? » ×{n} : une pile de leurres (A12.11)',
  'panels.stackInspector.rof': 'Cadence {n}',
  'panels.stackInspector.noRof': 'pas de cadence de tir',
  'panels.stackInspector.breakdown': 'Panne {n}',
  'panels.stackInspector.pp': 'Portage {n}',
  'panels.stackInspector.mp': '{n} PM',
  'panels.stackInspector.af': 'Blindage {front}/{side}',
  'panels.stackInspector.ppCapacity': 'transporte {n} points de portage',
  'panels.stackInspector.aboardTitle':
    'À bord du véhicule en dessous : il se déplace avec lui et débarque sous lui (D6.1, D6.5)',
  'panels.stackInspector.vca': 'Arc véhicule {dir}',
  'panels.stackInspector.tca': 'Arc tourelle {dir}',
  'panels.stackInspector.ife': 'Équiv. inf. {n}',
  'panels.stackInspector.ca': 'Arc {dir}',
  'panels.stackInspector.beneath': 'sous le pion {name} (terrain +2)',
  'panels.stackInspector.room': {
    one: 'place pour {count} groupe de combat',
    other: 'place pour {count} groupes de combat',
  },
  'panels.stackInspector.concealedFull': 'Dissimulé (A12)',
  'panels.stackInspector.preparedTitle':
    'Dans sa position préparée : bonus de terrain contre les tirs jusqu’à son départ de cet hexagone, avantage jamais regagné (règle spéciale de scénario)',
  'panels.stackInspector.haltedTitle':
    'Arrêté par un jet d’un dé unique dans la partie : aucune action pendant ce tour de jeu, sauf la déroute et le combat rapproché',
  'panels.stackInspector.swFired': 'Arme de soutien : a tiré',
  'panels.stackInspector.swFiredTitle':
    'Son arme de soutien a tiré ; sa propre puissance de feu peut encore tirer pendant cette phase',
  'panels.stackInspector.san': 'Activation du tireur d’élite {san} · pas une unité (A14.01)',
  'panels.stackInspector.sniperPinnedTitle':
    'Cloué : il renonce à toute autre attaque et à tout repositionnement pendant ce tour de joueur (A14.31)',
  'panels.stackInspector.fortifiedLevel': 'Niveau {level} fortifié (terrain +1)',
  'panels.stackInspector.fortifiedGround': 'Rez-de-chaussée fortifié (terrain +1)',
  'panels.stackInspector.smokeAll': 'Fumée +{drm} au total (au plus +3)',
  'panels.stackInspector.melee': 'Mêlée',
  'panels.stackInspector.residual': 'Puissance de feu résiduelle {fp}',
  'panels.stackInspector.ownCzTitle':
    'Votre propre dissimulation : l’ennemi voit un seul pion de substitution de cette hauteur, et rien en dessous',
  'panels.stackInspector.uninspectedTitle':
    'Droit d’inspection (A12.16) : ses unités sont connues, mais pas montrées',
  'panels.stackInspector.standInTitleFull':
    'Une pile ennemie dissimulée ne peut pas être inspectée (A12.11) : tirez dessus en tir de zone, ou entrez dans l’hexagone pour savoir (A12.15)',
  'panels.stackInspector.standInTitle':
    'Une pile ennemie dissimulée ne peut pas être inspectée (SK4 8.3.2) : tirez dessus en tir de zone, ou entrez dans l’hexagone pour savoir',
  'panels.stackInspector.notKnown': 'pas une unité connue, ne peut pas être inspectée (A12.11)',
  'panels.stackInspector.caveLocation': 'Emplacement de grotte (terrain +2)',
  'panels.casualtyLedger.hexes': 'hexagones',
  'panels.casualtyLedger.titleIntegrity': 'Intégrité du champ de bataille',
  'panels.casualtyLedger.titleMmc': 'Pions coll. perdus',
  'panels.casualtyLedger.titleAfv': 'Pertes de blindés',
  'panels.casualtyLedger.integrityLosses': {
    one: '{count} perte de base d’intégrité : prochain test +{next} (A16.2, cas A)',
    other: '{count} pertes de base d’intégrité : prochain test +{next} (A16.2, cas A)',
  },
  'panels.casualtyLedger.integrityNoLoss':
    'aucune perte de base d’intégrité pour l’instant : prochain test +{next} (A16.2, cas A)',
  'panels.casualtyLedger.reducedHs': '{unit} : réduction en demi-groupe',
  'panels.casualtyLedger.vp': '{points} PV',
  'panels.casualtyLedger.cvp': '{points} PV pertes',
  'panels.casualtyLedger.fp': 'Puissance {points}',
  'panels.casualtyLedger.afv': '{points} blindés',
  'panels.casualtyLedger.mmcLost': '{points} pions coll. perdus',
  'panels.casualtyLedger.mmcHelp':
    'Groupes de combat, demi-groupes et équipages du camp {side} éliminés (une réduction en demi-groupe ne compte pas comme un pion de plusieurs hommes perdu).',
  'panels.casualtyLedger.noMmcLost': 'Aucun pion de plusieurs hommes perdu pour l’instant.',
  'panels.casualtyLedger.vpEach': '{vp} PV chacun',
  'panels.casualtyLedger.areaHelp':
    'Infanterie en bon ordre {label} : un groupe de combat ou un équipage 2 points de victoire, un demi-groupe 1, un chef 1 plus 1 par modificateur négatif.',
  'panels.casualtyLedger.noAreaUnit': 'Aucune unité en bon ordre ne s’y trouve.',
  'panels.casualtyLedger.fpPending':
    'Évalué en fin de partie : la puissance de feu des unités en bon ordre ayant une ligne de vue sur les {label}, chacune avec la meilleure attaque qu’elle pourrait faire sur l’un d’eux, contre {goal}. Aucune ligne de vue n’est vérifiée avant (A6.11).',
  'panels.casualtyLedger.fpHelp':
    'Unités en bon ordre ayant une ligne de vue sur les {label}, chacune avec la meilleure attaque qu’elle pourrait faire sur l’un d’eux.',
  'panels.casualtyLedger.areaClear': 'aucune unité du camp {side} en bon ordre',
  'panels.casualtyLedger.seLost': '{lost} équivalents groupe perdus',
  'panels.casualtyLedger.seHelp':
    'Un groupe de combat compte 1, un demi-groupe ou un équipage ½ ; un groupe réduit a perdu ½. Les chefs et les armes ne comptent pas.',
  'panels.casualtyLedger.noSquadLost': 'Aucun groupe de combat perdu pour l’instant.',
  'panels.casualtyLedger.afvHelp': 'Blindés du camp {enemy} éliminés par le camp {side}.',
  'panels.casualtyLedger.afvHelpExits':
    'Blindés du camp {enemy} éliminés par le camp {side}, et blindés du camp {side} sortis (chacun compte comme un blindé ennemi éliminé).',
  'panels.casualtyLedger.integrityTitle': 'Intégrité du champ de bataille du camp {side}',
  'panels.casualtyLedger.bpvOf': '{tally} sur {base} pts de base',
  'panels.casualtyLedger.integrityHelp':
    'La valeur de base en points des pions de plusieurs hommes perdus par le camp {side} (A16.11 : pour une réduction, le groupe de combat moins son demi-groupe ; un prisonnier, une seule fois ; jamais le déploiement, la baisse de qualité ni les prisonniers refusés ou massacrés). Quand le total atteint la base d’intégrité, on lui retire cette base et le camp fait un test (A16.1, A16.2) ; les renforts augmentent la base de 10 % de leur valeur de base en points (A16.12).',
  'panels.casualtyLedger.reducedToHs': '{unit} : réduction en demi-groupe',
  'panels.casualtyLedger.capturedPending':
    'capture de {unit} (jusqu’à la fin de son combat rapproché, A20.221)',
  'panels.casualtyLedger.bpv': '+{bpv} pts de base',
  'panels.casualtyLedger.bpvPending': '({bpv}) pts de base',
  'panels.briefing.grainInSeason': 'céréales en saison : gêne visuelle, 1½ facteur de mouvement',
  'panels.briefing.grainInSeasonSsr':
    'céréales en saison (règle spéciale de scénario) : gêne visuelle, 1½ facteur de mouvement',
  'panels.briefing.grainOpenGround': 'céréales en terrain dégagé',
  'panels.briefing.grainOpenGroundSsr': 'céréales en terrain dégagé (règle spéciale de scénario)',
  'panels.briefing.vcHexCount': '{n} hexagones',
  'panels.briefing.vcEnemyMmc': 'de pions de plusieurs hommes ennemis',
  'panels.briefing.vcUnbrokenEnemyMmc': 'de pions de plusieurs hommes ennemis non démoralisés',
  'panels.briefing.vcGoodOrderEnemyUnits': 'd’unités ennemies en bon ordre',
  'panels.briefing.vcGoodOrderEnemyMmc': 'de pions de plusieurs hommes ennemis en bon ordre',
  'panels.briefing.vcPerEnemyExit':
    '({n} de plus pour chaque pion de plusieurs hommes ennemi qui sort de la carte)',
  'panels.briefing.vcExitVp': 'ils font sortir {vp} points de victoire par le bord {edge}',
  'panels.briefing.vcExitVpFrom':
    'ils font sortir {vp} points de victoire par le bord {edge} depuis {hexes}',
  'panels.briefing.vcExitVpBetween':
    'ils font sortir {vp} points de victoire par le bord {edge} entre {from} et {to}',
  'panels.briefing.vcAfvVpAtLeast': '(au moins {vp} points de victoire en blindés)',
  'panels.briefing.vcAfvWorth': '(un blindé vaut {vp} points de victoire)',
  'panels.briefing.vcAfvWorthMa':
    '(un blindé vaut {ma} points de victoire avec un armement principal en état, {noMa} sans)',
  'panels.briefing.vcVehicleWorth': 'chaque {vehicle} vaut {vp} points de victoire',
  'panels.briefing.vcVehicleWorthMa':
    'chaque {vehicle} vaut {ma} points de victoire ({noMa} avec son armement principal en panne)',
  'panels.briefing.vcSquads': {
    one: '{count} groupe de combat (ou {hs} demi-groupes)',
    other: '{count} groupes de combat (ou {hs} demi-groupes)',
  },
  'panels.briefing.vcHalfSquad': '{n} demi-groupe',
  'panels.briefing.vcLeaders': { one: '{count} chef', other: '{count} chefs' },
  'panels.briefing.vcPerEnemyHsExit':
    '({n} demi-groupe de plus pour chaque demi-groupe ennemi qui sort)',
  'panels.briefing.vcAmassRolled':
    'ils cumulent {vp} points de victoire ({chart}, jet d’un dé : {dr}, {rule})',
  'panels.briefing.vcAmassChart':
    'ils cumulent les points de victoire que donne {chart} ({min}–{max}, tirés après la mise en place, {rule})',
  'panels.briefing.vcEliminateCvp': 'ils éliminent {cvp} points de victoire de pertes',
  'panels.briefing.vcCvpBelow': 'ils ont perdu ≤ {cvp} points de victoire de pertes',
  'panels.briefing.vcFewerMmcLost':
    'ils ont perdu moins de pions de plusieurs hommes que les {side}',
  'panels.briefing.vcOccupyGunHexes':
    'ils occupent seuls chaque hexagone contenant un canon non capturé du camp {side}',
  'panels.briefing.vcAfvLead': 'ils ont éliminé plus de blindés qu’ils n’en ont perdu',
  'panels.briefing.vcAfvLeadExits':
    'ils ont éliminé plus de blindés qu’ils n’en ont perdu (chacun de leurs blindés sortis par le bord {edge} compte comme un blindé ennemi éliminé)',
  'panels.briefing.vcSquadEquivalentsIn':
    'ils ont au moins {n} équivalents groupe non démoralisés {place}',
  'panels.briefing.vcAfvSe':
    '(chaque blindé mobile avec un armement principal en état compte pour {n})',
  'panels.briefing.vcMobileAfv':
    'au moins {n} de leurs blindés sont encore mobiles (ni éliminés ni immobilisés)',
  'panels.briefing.vcLosFirepower':
    'leurs unités en bon ordre ayant une ligne de vue sur l’un des {n} {label} peuvent ensemble appliquer une puissance de feu d’au moins {fp} contre eux',
  'panels.briefing.vcLosFirepowerNoSmoke':
    'leurs unités en bon ordre ayant une ligne de vue (sans tenir compte de la fumée) sur l’un des {n} {label} peuvent ensemble appliquer une puissance de feu d’au moins {fp} contre eux',
  'panels.briefing.vcHexes': 'hexagones',
  'panels.briefing.vcMortarFp': 'un mortier compte pour une puissance de feu de {fp}',
  'panels.briefing.vcBazookaFp':
    'un Bazooka à {range} hexagones ou moins, une puissance de feu de {fp}',
  'panels.briefing.vcNoAreaFire': 'ni tir de zone ni tir à longue portée',
  'panels.briefing.vcTpbf': 'tir dans le même hexagone triplé',
  'panels.briefing.vcLosFirepowerVersus':
    'leurs {units} en bon ordre ayant une ligne de vue sur l’un des {n} {label} peuvent appliquer contre eux au moins {margin} {fp} de plus que les unités {enemy} comptées de la même façon',
  'panels.briefing.vcUnitsInfantryMmc': 'pions collectifs d’infanterie',
  'panels.briefing.vcInherentFp': 'facteurs de puissance de feu propres',
  'panels.briefing.vcFp': 'facteurs de puissance de feu',
  'panels.briefing.vcHindranceReduces':
    'chaque modificateur de gêne autre que la fumée retire 1 facteur de puissance de feu à cette unité',
  'panels.briefing.vcPerControlledHex':
    'le total {enemy} moins {fp} facteurs de puissance de feu pour chacun de ces hexagones qu’ils contrôlent, sans descendre sous 0',
  'panels.briefing.vcVpTallyAtEnd':
    'ils ont au moins {vp} points de victoire en fin de partie ({sources})',
  'panels.briefing.vcVpTallyAnyTime':
    'ils ont au moins {vp} points de victoire à tout moment ({sources})',
  'panels.briefing.vcVpForEach': '{vp} points de victoire pour chaque {label}',
  'panels.briefing.vcVpForEachAtEnd':
    '{vp} points de victoire pour chaque {label} en fin de partie',
  'panels.briefing.vcGoodOrderVp':
    'ils ont au moins {vp} points de victoire d’infanterie en bon ordre {place} (un groupe de combat ou un équipage 2 points, un demi-groupe 1, un chef 1 plus 1 par modificateur négatif)',
  'panels.briefing.vcGoodOrderVpLeaders':
    'ils ont au moins {vp} points de victoire d’infanterie en bon ordre {place}, dont au moins {leaders} en chefs (un groupe de combat ou un équipage 2 points, un demi-groupe 1, un chef 1 plus 1 par modificateur négatif)',
  'panels.briefing.vcClearAreas':
    'aucune unité du camp {side} en bon ordre ne se trouve sur au moins {n} des {total} {label} ({areas})',
  'panels.briefing.vcClearAreasMmc':
    'aucun pion de plusieurs hommes du camp {side} en bon ordre ne se trouve sur au moins {n} des {total} {label} ({areas})',
  'panels.briefing.vcClearAreasUnbrokenMmc':
    'aucun pion de plusieurs hommes non démoralisé du camp {side} ne se trouve sur au moins {n} des {total} {label} ({areas})',
  'panels.briefing.vcFewerLosses':
    'ils ont perdu moins de groupes de combat ou d’équivalents groupe que les {side} (un demi-groupe ou un équipage compte pour moitié ; un groupe réduit en a perdu la moitié)',
  'panels.briefing.dr': '1 dé',
  'panels.briefing.vp': 'PV',
  'panels.briefing.forceChartCaption':
    '{chart} : jet fait par le moteur une fois la mise en place du camp {side} terminée, et affiché dans le journal.',
  'panels.briefing.vpRaised': 'Valeurs en points de victoire augmentées de {n} (équilibrage).',
  'panels.briefing.vpReduced': 'Valeurs en points de victoire réduites de {n} (équilibrage).',
  'panels.briefing.ssr': 'Règles spéciales',
  'panels.briefing.setUpIn': 'Mise en place en {hexes}',
  'panels.briefing.spentHalfMp': 'ayant déjà dépensé la moitié de leurs points de mouvement',
  'panels.briefing.spentMp': 'ayant déjà dépensé {n} points de mouvement',
  'panels.briefing.spentMf': 'ayant déjà dépensé {n} facteurs de mouvement',
  'panels.briefing.legendSide': 'Mise en place / bord d’entrée du camp {side}',
  'panels.briefing.hexrows': 'rangées d’hexagones {from}–{to}',
  'panels.briefing.hexesNumbered': 'hexagones numérotés {from}–{to}',
  'panels.briefing.setsUpFirst': 'Mise en place en premier : {side}',
  'panels.briefing.enterOnDr': '{force} : entre sur un jet d’un dé ≤ {dr}',
  'panels.briefing.elr': 'Expérience {elr}',
  'panels.briefing.sanTitle': 'Numéro d’activation du tireur d’élite (A14.1)',
  'panels.briefing.san': 'Activ. TELD {san}',
  'panels.briefing.dialog': 'Consignes de mission',
  'panels.closeCombat.infiltration': 'Infiltration : jet original d’un dé {dr}',
  'panels.closeCombat.arranges': 'Placement des chefs : {side}',
  'panels.closeCombat.ambushQuestion': 'Embuscade ?',
  'panels.closeCombat.ambushDr': '1 dé : {dr}',
  'panels.closeCombat.ambushBy': 'Embuscade · {side}',
  'panels.closeCombat.noAmbush': 'Pas d’embuscade',
  'panels.closeCombat.ambushHint':
    'Chaque camp lance un dé ; celui qui obtient trois de moins que l’autre tend une embuscade.',
  'panels.closeCombat.pinned': 'Cloué',
  'panels.closeCombat.onlyAmbusherWithdraws':
    'Seule l’infanterie qui tend l’embuscade peut refuser le combat rapproché en se repliant, avant sa résolution (A11.41)',
  'panels.closeCombat.captureTitle':
    'Tentative de capture (A20.22) : +1 par cible, -1 contre inexpérimenté ; sous le facteur de destruction, capture ; égal, une unité (pour un groupe de combat : un demi-groupe) au choix du défenseur',
  'panels.closeCombat.atmm': 'Mine magn.',
  'panels.closeCombat.atmmOn': 'Mine magn. : oui',
  'panels.closeCombat.atmmTitle':
    'Mine magnétique antichar (C13.7) : un test d’un dé avant l’attaque, +1 demi-groupe/équipage, +2 pion d’un seul homme, +1 épuisé, +1 véhicule non blindé ; sur 1-3, l’attaque reçoit -3 (pas sur un 12 original), un 6 original cloue l’unité (valeur de combat rapproché -1)',
  'panels.closeCombat.dr': '2 dés : {dr}',
  'panels.closeCombat.withdrawZonePick':
    '{side} · Repli : cliquez sur une unité, puis sur son emplacement',
  'panels.closeCombat.ambushWithdrawHint':
    'Repli d’embuscade (A11.41) : glissez une unité ici pour refuser le combat rapproché ; son emplacement se choisit sur la carte',
  'panels.closeCombat.chooseWithdrawal':
    'Choisissez où {unit} se replie : cliquez sur un emplacement éclairé de la carte (un niveau de bâtiment, par sa poignée).',
  'panels.closeCombat.chooseReturn':
    'Choisissez où {unit} revient : cliquez sur un emplacement éclairé de la carte (un niveau de bâtiment, par sa poignée).',
  'panels.closeCombat.escapeHint':
    'Évasion : glissez ici un prisonnier pour tenter sa chance (son test de tâche normal est lancé aussitôt, A20.55)',
  'panels.closeCombat.escapeHintMelee':
    'Évasion : glissez ici un prisonnier pour tenter sa chance (en mêlée : pas de test de tâche normal, A20.55)',
  'panels.closeCombat.captureChoiceHint':
    'Capture au facteur de destruction : cliquez sur l’unité que vous cédez (un groupe de combat cède un demi-groupe ; A20.22).',
  'panels.closeCombat.guardChoiceHint':
    'Prisonniers faits : cliquez sur l’unité de capture qui les garde (A20.5). Celle qui a le plus de place les garde tant que vous n’avez pas choisi.',
  'panels.closeCombat.hthAlt': 'Corps à corps',
  'panels.closeCombat.hth':
    'Corps à corps (J2.31) : chaque attaque ici utilise les facteurs de destruction rouges tant que dure cette mêlée ; un Gurkha armé, non cloué, qui attaque de l’infanterie a -1 (A25.43).',
  'panels.closeCombat.arrangeHint':
    'Glissez un chef sur l’un de vos groupes de combat : il attaque et défend avec l’unité sur laquelle il est empilé (SK1 3.8).',
  'panels.closeCombat.leadersArranged': 'Chefs placés',
  'panels.closeCombat.ccv': 'Val. combat {ccv}',
  'panels.closeCombat.drm': 'Modif. {drm}',
  'panels.closeCombat.ccvKill': 'jet final < {ccv} élimine, = {ccv} immobilise',
  'panels.closeCombat.kill': 'jet final < {kill} élimine, = {kill} réduction',
  'panels.closeCombat.killNotes': '{notes} : jet final < {kill} élimine, = {kill} réduction',
} satisfies TranslationOf<typeof english>;
