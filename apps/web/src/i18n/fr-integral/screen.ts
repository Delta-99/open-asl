import type { TranslationOf } from '..';
import type { screen as english } from '../en/screen';

/** The fully French text of the game screen (src/GameScreen), where it differs from the traditional French. */
export const screen = {
  'screen.fortLeft.foxholes': {
    one: 'capacité en trous d’homme pour {count} groupe de combat',
    other: 'capacité en trous d’homme pour {count} groupes de combat',
  },
  'screen.entryMp.enterHex': 'Entrée dans l’hexagone',
  'screen.entryMp.help':
    'Déclarez le total de points de mouvement pour entrer dans l’hexagone sans vous arrêter ({rule})',
  'screen.entryMp.destination': 'Hexagone de destination',
  'screen.entryMp.chooseHex': 'Choisir l’hexagone',
  'screen.entryMp.option': '{hex} (min. {cost} PM)',
  'screen.entryMp.total': 'Total des PM d’entrée',
  'screen.entryMp.mp': 'PM',
  'screen.rout.noShelter':
    'Aucun hexagone de bâtiment ou de bois n’est à portée en cette phase de déroute : il n’y a donc pas de FIN DE DÉROUTE à rejoindre. L’unité peut dérouter vers n’importe quel hexagone qui l’éloigne de l’ennemi (cliquez sur un hexagone orange), et le terrain dégagé à la vue d’un ennemi capable de tirer entraîne l’interdiction.',
  'screen.rout.reasonAdjacent': 'dans un hexagone adjacent à {enemy} en {hex}',
  'screen.rout.reasonOpenGround':
    'en terrain dégagé, dans la ligne de vue et à portée de {enemy} en {hex}',
  'screen.rout.cannotLowCrawl': '{unit} ne peut pas entrer en {hex} en rampant',
  'screen.cc.pillboxAcross':
    'Unités en casemate contre unités à l’extérieur : combat rapproché à travers la casemate, sans mêlée ; les unités à l’extérieur peuvent partir, celles de l’intérieur ne peuvent qu’en sortir par la progression (B30.6).',
  'screen.cc.pillboxScreened':
    'Les unités de la casemate ne participent pas : elles sont couvertes par {unit}, à l’extérieur (B30.6).',
  'screen.setup.weaponNeedsUnit':
    'Une arme doit être placée avec une unité de son groupe : placez d’abord une unité dans cet hexagone',
  'screen.setup.missingCarrier': 'Aucune unité ne peut porter {weapon} en {hex}. Rien n’a bougé.',
  'screen.setup.pickFirst': 'Sélectionnez d’abord un pion dans le bandeau, puis cliquez sur un hexagone vert',
  'screen.setup.waitOffboard': 'Les unités qui entrent ce tour attendent hors carte : cliquez sur un hexagone vert au-delà du bord par lequel elles entrent',
  'screen.setupLevel.pickedHint': '{who} {where}. Seul cet hexagone change. Tous les pions sont ensuite désélectionnés.',
  'screen.setup.confirm': 'Confirmer la mise en place',
  'screen.setup.heldForStart':
    'Votre mise en place est figée au début de la partie ({time}). D’ici là, c’est un brouillon que votre adversaire peut consulter, et vous pouvez la modifier.',
  'screen.setup.heldUnbooked':
    'Votre mise en place est figée au début de la partie. D’ici là, c’est un brouillon que vous pouvez modifier.',
  'screen.setup.setDcFirst':
    'Posez d’abord les charges de démolition (« Poser la charge » dans le panneau des ordres), ou reprenez-les',
  'screen.setup.reserveHint':
    '{units} unité(s) et {sw} arme(s) de soutien restent en réserve et entrent au tour {turn}',
  'screen.setup.autoPlaceHint': 'Mettre les unités restantes dans des hexagones autorisés',
  'screen.setup.gunNeedsCa':
    'Le canon doit avoir un arc de tir : choisissez un sommet d’hexagone sur la carte',
  'screen.setup.gunCa': 'Arc de tir : {spine} · choisissez un sommet d’hexagone sur la carte',
  'screen.setup.inTheOpenHint':
    'Annuler le placement initial caché : le canon et son équipage sont placés sur la carte, où l’ennemi peut les voir',
  'screen.setup.hipHintFull':
    'Le canon et son équipage restent hors de la carte jusqu’à ce qu’ils agissent, soient découverts, ou qu’une unité ennemie en bon ordre les voie hors d’un terrain de dissimulation (A12.34)',
  'screen.setup.notEmplacedHint':
    'Un canon n’est pas obligé d’être placé en emplacement : il n’a alors pas le modificateur de terrain d’emplacement et ne peut pas utiliser le placement initial caché (C11.3, A12.34)',
  'screen.setup.emplacedHint':
    'Le canon est de nouveau placé en emplacement, comme l’est par défaut un canon qui y a droit (C11.3)',
  'screen.setup.hipNotEmplaced':
    'Un canon placé sans emplacement ne peut pas utiliser le placement initial caché (A12.34)',
  'screen.setup.hipCarried':
    'Un canon en remorque ou embarqué est dans son véhicule : il n’est pas caché à part',
  'screen.setup.hookSetupHint':
    'Le canon commence en remorque, en avant-train et jamais en emplacement ; son véhicule le remorque dès sa première phase de mouvement (C10.1, C11.3)',
  'screen.setup.porteeSetup': 'Charger le {gun} sur le {vehicle}',
  'screen.setup.porteeSetupHint':
    'Le canon commence transporté sur le véhicule, son arc de tir vers l’avant ou l’arrière du véhicule (C10.5, C10.53)',
  'screen.setup.porteeFacingHint':
    'Un canon embarqué a pour arc de tir l’arc du véhicule ou son arrière (C10.53)',
  'screen.setup.deploy': 'Déployer {unit} en deux demi-groupes',
  'screen.setup.deployHint':
    'Remplacer ce groupe de combat par deux demi-groupes : le premier garde son hexagone et ses armes, le second rejoint le bandeau ({rule})',
  'screen.vehicle.repairMa': 'Armement principal de {vehicle}',
  'screen.vehicle.repairHint':
    'Un 1 au jet d’un dé répare l’arme ; un 6 la met définitivement hors service ({rule})',
  'screen.vehicle.buttonUp': 'Protéger l’équipage',
  'screen.vehicle.goCe': 'Exposer l’équipage',
  'screen.vehicle.buIcon': 'Fermé',
  'screen.vehicle.ceIcon': 'Exposé',
  'screen.vehicle.repairChitMa': 'Réparer l’armement principal',
  'screen.fort.roadblockTip':
    'Barrage routier {where} : un mur de pierre en travers du côté d’hexagone. Obstacle à la ligne de vue d’un demi-niveau ; +2 de modificateur de terrain dans chacun des deux hexagones (avantage du mur) ; +1 facteur de mouvement à l’infanterie pour le franchir ; aucun véhicule ne le franchit ; retiré par un déblaiement, par une charge de démolition posée au travers ou par une élimination directe obtenue avec une munition hautement explosive (B29.2–B29.5)',
  'screen.fort.roadblockTipHidden':
    'Barrage routier {where} (caché) : un mur de pierre en travers du côté d’hexagone. Obstacle à la ligne de vue d’un demi-niveau ; +2 de modificateur de terrain dans chacun des deux hexagones (avantage du mur) ; +1 facteur de mouvement à l’infanterie pour le franchir ; aucun véhicule ne le franchit ; retiré par un déblaiement, par une charge de démolition posée au travers ou par une élimination directe obtenue avec une munition hautement explosive (B29.2–B29.5)',
  'screen.fort.beltNotHexGrain':
    '{from} et {to} ne sont pas sur le même alignement des hexagones (B28.46)',
  'screen.fort.beltNotAltGrain':
    '{from} et {to} ne sont pas sur le même alignement alterné des hexagones (B28.46)',
  'screen.fort.roadblockHexside': 'Barrage routier sur ce côté d’hexagone (B29.1)',
  'screen.fort.pillboxCa': 'Arc de tir de la casemate {arc} (B30.1)',
  'screen.fort.beltNotGrain':
    '{from} et {to} ne sont ni sur le même alignement des hexagones ni sur le même alignement alterné des hexagones (B28.46)',
  'screen.wire.drBeneath': '{unit} a obtenu {dr} : sous les barbelés ({mf} mouv.)',
  'screen.wire.drOnTop': '{unit} a obtenu {dr} : sur les barbelés ({mf} mouv.)',
  'screen.pass.keepRof': 'Garder la cadence',
  'screen.pass.toNoSw': 'à {unit} (sans arme de soutien)',
  'screen.yourCall.hwOthers':
    'Tirez sur les unités de la vague humaine ici, ou passez d’abord à {hexes} (clic droit dessus) ; passez pour poursuivre',
  'screen.yourCall.hw': 'Tirez sur les unités de la vague humaine ici, ou passez',
  'screen.yourCall.moveOverAssault':
    'Leur mouvement s’achève là (mouvement d’assaut : pas de modificateur de tir sur mouvement hors assaut) : dernière occasion de tirer sur eux, ou passez',
  'screen.yourCall.dffTitle': 'Tir défensif initial · {at}',
  'screen.yourCall.dffWire':
    'Jets d’un dé pour sortir des barbelés : {drs}. Tirez sur eux maintenant, ou passez (B26.4)',
  'screen.yourCall.dffGoingBeneath':
    'Des unités ennemies entrent dans le retranchement ({name}) : +2 de modificateur de terrain, plus de modificateur de tir sur mouvement à découvert une fois dedans ; tirez sur elles maintenant, ou passez',
  'screen.yourCall.dffClimbingOut':
    'Des unités ennemies sortent du retranchement ({name}) : pas de modificateur de terrain au-dessus, modificateur de tir sur mouvement à découvert en terrain dégagé ; tirez sur elles maintenant, ou passez',
  'screen.yourCall.dffMovingAssault':
    'Des unités ennemies se déplacent en mouvement d’assaut (pas de modificateur de tir sur mouvement hors assaut) : tirez sur elles maintenant, ou passez pour les laisser poursuivre',
  'screen.yourCall.dffMovingBeneath':
    'Des unités ennemies se déplacent dans le retranchement ({name} ; +2 de modificateur de terrain) : tirez sur elles maintenant, ou passez pour les laisser poursuivre',
  'screen.yourCall.dffMovingAssaultBeneath':
    'Des unités ennemies se déplacent en mouvement d’assaut (pas de modificateur de tir sur mouvement hors assaut) dans le retranchement ({name} ; +2 de modificateur de terrain) : tirez sur elles maintenant, ou passez pour les laisser poursuivre',
  'screen.yourCall.rofTitle':
    'Garder la cadence de tir, ou laisser la puissance de feu résiduelle ?',
  'screen.yourCall.rof':
    'Garder la cadence de tir, ou y renoncer pour la puissance de feu résiduelle en {at}',
  'screen.yourCall.motionTitle': 'En mouvement : quelle orientation ?',
  'screen.facing.hullMoving':
    '1 point de mouvement, 2 et un test d’enlisement en bois ou dans un bâtiment',
  'screen.facing.turretMoving':
    'gratuit, d’autant que vous voulez, une fois par point de mouvement dépensé',
  'screen.facing.hullMotion':
    'gratuit avec le statut « en mouvement » ; d’abord un test d’enlisement en bois ou dans un bâtiment',
  'screen.facing.turretMotion': 'gratuit avec le statut « en mouvement »',
  'screen.fortify.outsideSetup': 'Ce bâtiment est hors de votre zone de mise en place',
  'screen.fortify.clickBuilding': 'Cliquez sur un hexagone de bâtiment',
  'screen.fortify.confirmLocations': {
    one: 'Fortifier {count} emplacement, puis placer les unités',
    other: 'Fortifier {count} emplacements, puis placer les unités',
  },
  'screen.fire.noUnits': 'Aucune unité dans le groupe de tir',
  'screen.fire.severalLevels':
    'Unités ennemies sur plusieurs niveaux : clic droit sur l’hexagone pour choisir l’emplacement',
  'screen.fire.severalVehicles':
    'Plusieurs véhicules ennemis ici : clic droit sur l’hexagone pour choisir celui à viser',
  'screen.fire.severalAfvsFt':
    'Plusieurs blindés ici : clic droit sur l’hexagone pour choisir celui qu’attaque le lance-flammes',
  'screen.fire.caveHint':
    'L’emplacement de grotte est une cible à part entière : une attaque de charge de démolition ou de lance-flammes sans panne contre une grotte sans unité ennemie non démoralisée l’élimine, comme toute élimination directe obtenue par munition hautement explosive, charge de démolition ou lance-flammes',
  'screen.fire.caveHintRule':
    'L’emplacement de grotte est une cible à part entière ({rule}) : une attaque de charge de démolition ou de lance-flammes sans panne contre une grotte sans unité ennemie non démoralisée l’élimine, comme toute élimination directe obtenue par munition hautement explosive, charge de démolition ou lance-flammes',
  'screen.fire.possiblePillboxHint':
    'Une attaque sur la table des tirs d’infanterie contre une casemate qu’on ne vous a pas montrée mais que vous ne pouvez pas exclure : s’il y en a une et que l’attaque passe par son arc de tir, un test de fixation ou mieux (ou un résultat que sa modification de défense a annulé) la révèle et attaque son contenu ; hors de son arc de tir, les tirs d’armes légères, de mitrailleuses et en équivalent infanterie sont impossibles. Le résultat s’affiche de la même façon, qu’il y ait une casemate ou non (B30.7, B30.113, A12.33)',
  'screen.snap.none': 'Pas de tir au jugé ici (A8.15)',
  'screen.snap.at':
    'Tir au jugé sur {hexside} (½ puissance de feu, ni modificateur de terrain, ni hors assaut, ni à découvert)',
  'screen.snap.hint':
    'Tracé vers tout le côté d’hexagone {hexside} franchi par la pile (ses deux coins) : tir de zone, pas de modificateur de terrain de l’hexagone où elle entre, ni modificateur de tir sur mouvement hors assaut ou à découvert, pas de puissance de feu résiduelle (A8.15).',
  'screen.snap.hintLeftOut':
    'Tracé vers tout le côté d’hexagone {hexside} franchi par la pile (ses deux coins) : tir de zone, pas de modificateur de terrain de l’hexagone où elle entre, ni modificateur de tir sur mouvement hors assaut ou à découvert, pas de puissance de feu résiduelle (A8.15). {units} ne peut pas tirer au jugé et reste hors du tir.',
  'screen.snap.previewHint':
    'Afficher d’abord dans le panneau la puissance de feu, la colonne et les modificateurs aux dés du tir au jugé',
  'screen.spray.previewHint':
    'Afficher d’abord dans le panneau la puissance de feu, la colonne et les modificateurs aux dés de chaque emplacement',
  'screen.spray.hint':
    'Attaquer cet emplacement et un emplacement voisin avec un seul jet de deux dés (A9.5)',
  'screen.firePreview.selectFirers': 'Sélectionnez les tireurs (unités ou armes de soutien)',
  'screen.firePreview.snap':
    'Tir au jugé sur {hexside} : ½ puissance de feu (tir de zone), ni modificateur de terrain, ni hors assaut, ni à découvert ; tracé vers les deux coins du côté d’hexagone',
  'screen.firePreview.losLater':
    'La ligne de vue et les gênes visuelles sont vérifiées au moment du tir',
  'screen.firePreview.firesWeapon':
    '{unit} tire avec son arme, pas avec sa propre puissance de feu ({rule})',
  'screen.firePreview.heroFiresWeapon':
    '{unit} tire avec son arme, pas avec sa propre puissance de feu (A15.23)',
  'screen.firePreview.leftOutMarked':
    'Hors du tir : {units} (marqueur de tir initial déjà posé : {why})',
  'screen.routHover.endViaMines':
    'la déroute peut finir ici, mais seulement en traversant un champ de mines connu : elle n’est pas obligée de passer par là (B28.413)',
  'screen.routHover.overstacked':
    '+{mf} mouv. de surempilement (A5.11 ; un abri même en surempilement, A10.51)',
  'screen.routHover.overstackedEndHere':
    'la déroute peut finir ici ; +{mf} mouv. de surempilement (A5.11 ; un abri même en surempilement, A10.51)',
  'screen.routHover.overstackedEndViaMines':
    'la déroute peut finir ici, mais seulement en traversant un champ de mines connu : elle n’est pas obligée de passer par là (B28.413) ; +{mf} mouv. de surempilement (A5.11 ; un abri même en surempilement, A10.51)',
  'screen.dcHover.choose': 'Poser la charge de démolition : cliquez pour choisir {locs}',
  'screen.dcHover.place': 'Poser la charge de démolition ici : {mf} mouv.',
  'screen.dcHover.placeVsAfv':
    'Poser la charge de démolition ici : {mf} mouv., contre {afv} (test avant attaque contre un blindé d’abord)',
  'screen.moveHover.friendlyVehicle':
    '{hex} : {mp} PM, reste {left}. {vehicle} s’y trouve : repartez avant la fin de la phase de mouvement, ou l’un des deux sera retourné côté épave (SK4 3.3.2)',
  'screen.canister.vertex': 'Mitraille au sommet {vertex} : aperçu',
  'screen.canister.vertexTurn': 'Mitraille au sommet {vertex} (en pivotant le canon) : aperçu',
  'screen.canister.fire': 'Tirer la mitraille sur {vertex}',
  'screen.canister.turnFire': 'Pivoter le canon et tirer la mitraille sur {vertex}',
  'screen.canister.fireHint':
    'Pas de jet pour toucher : un seul jet de deux dés sur la table des tirs d’infanterie attaque chaque emplacement du sommet',
  'screen.canister.preview': 'Aperçu de la mitraille sur {vertex}',
  'screen.canister.none': 'Aucun sommet de mitraille ici',
  'screen.canister.noneHint':
    'La mitraille se tire sur un sommet à deux côtés d’hexagone : choisissez l’un des coins numérotés',
  'screen.bypass.traceTo': 'Tracer la ligne de vue de {hex} vers le coin {corner}',
  'screen.bypass.bypass':
    'Contourner {hex} le long de {along} jusqu’au coin {corner} · {mf} mouv. (reste {left})',
  'screen.bypass.onRound':
    'Poursuivre autour de {hex} le long de {along} jusqu’au coin {corner} · {mf} mouv. (reste {left})',
  'screen.bypass.tag': '{mf} mouv.',
  'screen.bypass.tagMore': '+{mf} mouv.',
  'screen.bypass.hint':
    '{text}. Pas de modificateur de terrain d’obstacle à cet endroit ; tir sur mouvement à découvert là où l’ennemi voit un coin en terrain dégagé. La pile ne peut pas finir son mouvement en contournement (A4.32)',
  'screen.bypass.centre': 'Centre de l’hexagone',
  'screen.bypass.centreHint':
    'Le point central : bloqué, sauf si la ligne de vue traverse un côté d’hexagone que la pile a contourné pour l’atteindre (A4.34)',
  'screen.bypass.cornerHint':
    'Le coin où se rejoignent {hexes} : un coin d’un côté d’hexagone longé par la pile (A4.34). Une seule vérification de ligne de vue, faite quand tous les hexagones qui tirent ont choisi (A6.11)',
  'screen.cz.putOnTopHint':
    'Le pion du dessus est ce qu’un ennemi sans ligne de vue sur cette pile en voit (A12.16) ; action gratuite',
  'screen.cz.drop': 'Retirer la dissimulation',
  'screen.cz.dropHintFull':
    'Révéler ces unités à l’ennemi (A12.14 : le propriétaire peut retirer toute dissimulation à tout moment de l’un ou l’autre tour de joueur)',
  'screen.cz.ordersHint':
    'Comment cette pile et ses unités cachées répondent aux fenêtres « ? » quand on ne vous demande rien (A12.14, A12.32, A12.41, A10.533)',
  'screen.cz.smc': 'Pion individuel',
  'screen.cz.overrun': 'Écrasement de {who} ({mf} mouv.)',
  'screen.cz.overrunHint':
    'Écrasement par l’infanterie sans autres facteurs de mouvement que ceux de l’entrée (A4.15 ; FAQ sur A4.15 et A12.15) : le test de tâche normal de l’écrasement ici ; en cas d’échec, la pile est ramenée en arrière et son mouvement s’achève. En cas de réussite, {who} peut s’esquiver ou doit combattre ; toute autre unité réelle ici doit d’abord être révélée, puis la pile est repoussée comme d’habitude (A12.15)',
  'screen.cz.goBackHint':
    'Pile repoussée en {hex} : les facteurs de mouvement y sont dépensés et la phase de mouvement se termine ; la pile perd son « ? » (A12.15)',
  'screen.cz.stripHint':
    'Une de vos unités dissimulées ou cachées voit ce « ? » agir à 16 hexagones ou moins : elle est montrée un instant (en gardant son « ? ») et l’unité en mouvement perd son « ? » (A12.14)',
  'screen.bombard.hint':
    'Cliquez sur la carte pour choisir la zone à bombarder : un plateau entier, ou deux demi-plateaux adjacents ({count} zones). Cliquez de nouveau pour parcourir les zones qui contiennent cet hexagone.',
  'screen.bombard.hintChosen':
    '{area} : {count} hexagones, en rouge. Six jets d’un dé épargneront les rangées qu’ils désignent ; chaque autre hexagone subit ses tests. Cliquez de nouveau pour une autre zone contenant cet hexagone.',
  'screen.bombard.fireHint':
    'Lancer le bombardement : six jets d’un dé épargnent leurs rangées, puis chaque autre hexagone de la zone subit ses tests (C1.81, C1.82)',
  'screen.bombard.notInArea':
    'Cet hexagone n’est dans aucune zone que le bombardement peut couvrir (C1.81)',
  'screen.boreSight.hint':
    'En tant que défenseur du scénario, vous pouvez faire un pointage préréglé sur un emplacement pour chaque canon, armement principal de véhicule, mitrailleuse moyenne, mitrailleuse lourde et mortier léger ({count} ici, en orange) : choisissez-en un sur la carte, puis cliquez sur un emplacement vert. Un tir de son propre équipage sur celui-ci reçoit le cas M -2 (C6.4-C6.42)',
  'screen.boreSight.hintPicked':
    '{weapon} : cliquez sur un emplacement vert pour y faire le pointage préréglé (hors de son hexagone, dans sa ligne de vue, à sa portée normale, 16 hexagones au plus) ; cliquez sur un autre hexagone orange pour une autre arme (C6.42)',
  'screen.boreSight.recorded':
    'Pointages préréglés (vous seul les voyez tant qu’ils ne sont pas revendiqués) : {list}',
  'screen.boreSight.badge': 'Pointage {weapon}',
  'screen.boreSight.clearHint': 'Effacer l’emplacement de pointage préréglé de cette arme',
  'screen.boreSight.chooseGreen': 'Cliquez sur un emplacement vert pour l’arme choisie',
  'screen.boreSight.pickWeapon': 'Choisissez d’abord une arme : cliquez sur un hexagone orange',
  'screen.boreSight.done': 'Pointage préréglé terminé',
  'screen.sniper.chooseGreenTied':
    'Choisissez un hexagone vert : un hexagone équidistant au modificateur de terrain le plus bas (A14.21)',
  'screen.sniper.chooseGreen': 'Choisissez un hexagone vert (A14.2)',
  'screen.sniper.orders': 'Consignes du tireur d’élite…',
  'screen.sniper.ordersHint':
    'Comment votre camp répond aux fenêtres de tireur d’élite quand on ne vous demande rien : l’abandon de votre propre tireur d’élite, la révélation et le test de tireur d’élite contre le tireur d’élite ennemi (A14.2, A14.21, A14.4)',
  'screen.search.searchedHint':
    'Fouillé : cliquez pour l’exclure (tout hexagone accessible peut l’être, y compris en terrain dégagé ou l’hexagone qu’on vient de quitter ; A12.152)',
  'screen.search.confirmHint': '{label} : chaque emplacement de chacun est révélé (A12.152)',
  'screen.search.leaveOutExactly': {
    one: 'Exclure exactement {count} hexagone : le jet final d’un dé (A12.152)',
    other: 'Exclure exactement {count} hexagones : le jet final d’un dé (A12.152)',
  },
  'screen.search.theirChoice': '{side} : choix des hex à fouiller · 1 dé : {dr}, {n} exclus',
  'screen.mopUp.chooseGuard': 'Reddition : choisissez son gardien (A12.153)',
  'screen.mopUp.addHint':
    'Ajouter {unit} : l’unité déclare aussi et passe en tâche exclusive (A12.153)',
  'screen.mopUp.okHint': 'Nettoyer ensemble : chacune passe en tâche exclusive (A12.153)',
  'screen.mopUp.outOfReach': {
    one: 'Nettoyer avec… · {count} emplacement au sol hors de portée',
    other: 'Nettoyer avec… · {count} emplacements au sol hors de portée',
  },
  'screen.mopUp.allInReach': 'Nettoyer avec… · tous les emplacements à portée',
  'screen.mopUp.groupHint': 'Choisissez le pion de plusieurs hommes qui déclare (A12.153)',
  'screen.throw.noMol': 'Pas de cocktail Molotov : retour au groupe de tir (Échap)',
  'screen.setDc.leaderAssists': 'Charge posée : un chef assiste-t-il ?',
  'screen.setDc.whoSets': 'Charge posée : qui la pose ?',
  'screen.setDc.badge': 'Charge posée',
  'screen.setDc.badgeAt': 'Charge posée ({loc})',
  'screen.setDc.detonatorHint':
    '{unit} fait sauter la charge posée en {loc} : de 2 à 6 hexagones de distance dans la ligne de vue, sur un test de tâche normal, pendant une phase de tir amie ou en tir défensif initial (A23.7) ; noté sur la fiche de votre camp, invisible pour l’ennemi',
  'screen.setDc.whoDetonates': 'Charge posée : qui la fait sauter ?',
  'screen.setDc.detonatorLine': '▸ fait sauter la charge posée en {hex} · {range} hex',
  'screen.setDc.keeps': '{unit} garde le déclenchement de la charge posée',
  'screen.setDc.keepsHint':
    'Noter que ce demi-groupe, et non l’autre, peut faire sauter la charge posée en {loc} : l’autre demi-groupe ne le peut jamais (FAQ sur A23.7)',
  'screen.setDc.toLoc': 'Charge posée : en {loc}',
  'screen.setDc.toLocHint':
    'La charge de démolition est posée dans cet emplacement à la place (A23.7)',
  'screen.setDc.chooseDetonator': 'Charge posée : choisir son détonateur…',
  'screen.setDc.chooseDetonatorHint':
    'Cliquez ensuite sur la poignée de l’unité qui la fait sauter (A23.7)',
  'screen.setDc.inTheOpen': 'Charge posée : placement à découvert',
  'screen.setDc.hidden': 'Charge posée : placement caché',
  'screen.setDc.inTheOpenHint': 'L’ennemi la voit dès le début (A23.7)',
  'screen.setDc.hiddenHint':
    'Personne d’autre ne la voit jusqu’à ce qu’elle soit fouillée ou qu’elle saute (A23.72, A12.3)',
  'screen.setDc.takeBack': 'Charge posée : reprendre',
  'screen.oba.pending': '✸ {mission} : tombe au début de la phase de tir d’exploitation',
  'screen.lane.chip': 'Puissance {fp} en {hex}',
  'screen.lane.placeHint': 'Placer la ligne de tir rasant {lane} ici : {fp} (A9.22)',
  'screen.lane.leftHint':
    'Les hexagones du côté gauche de l’alignement alterné des hexagones (A9.221)',
  'screen.lane.rightHint':
    'Les hexagones du côté droit de l’alignement alterné des hexagones (A9.221)',
  'screen.latw.desperation': 'Souffle arrière : puissance 1 sur tous ici',
  'screen.rcl.backblastZone': 'Zone de souffle arrière : unités amies en tâche exclusive (C12.3)',
  'screen.moveBadge.smokeTried': '{badge} · Fumée tentée',
  'screen.moveBadge.smokeTriedSome': '{badge} · Fumée tentée {tried}/{of}',
  'screen.ccWithdraw.tagCx': 'N{level} · épuisé',
  'screen.ccWithdraw.hint': 'Se replier au niveau {level} de {hex} (A11.21)',
  'screen.ccWithdraw.hintCx': 'Se replier au niveau {level} de {hex} (devient épuisé) (A11.21)',
  'screen.surrender.takePrisoner': 'faire prisonnier · place restante : taille {room}',
  'screen.routMap.levelTag': 'N{level} · {mf} mouv.',
  'screen.routMap.levelHint':
    'Désigner le niveau {level} de {hex} comme destination : {mf} mouv. (A10.51)',
  'screen.routMap.up': 'Monter l’escalier de {hex} (B23.4)',
  'screen.routMap.down': 'Descendre l’escalier de {hex} (B23.4)',
  'screen.routMap.upCrawl': 'Monter l’escalier de {hex} (B23.4) : ramper d’un emplacement (A10.52)',
  'screen.routMap.downCrawl':
    'Descendre l’escalier de {hex} (B23.4) : ramper d’un emplacement (A10.52)',
  'screen.smoke.wp': 'Phosphore',
  'screen.smoke.smoke': 'Fumée',
  'screen.smoke.wpGlyph': 'P',
  'screen.smoke.smokeGlyph': 'F',
  'screen.smoke.throwerNext':
    '{unit} : {kind}, facteur de capacité fumigène {exponent}, 1 dé ≤ {need} : lance ensuite ; cliquez sur un hexagone orange',
  'screen.smoke.throwerHint':
    '{unit} : {kind}, facteur de capacité fumigène {exponent}, 1 dé ≤ {need} : cliquez pour qu’il lance ensuite',
  'screen.smoke.throwTag': 'LANCER · {mf} MOUV.',
  'screen.smoke.throwHint':
    'Les lancer ensemble pour {mf} facteur(s) de mouvement de toute la pile ; le défenseur peut alors tirer sur elle (A4.2, A8.1). Échap annule le plan',
  'screen.smoke.noWpThrower': 'Aucune unité de la pile ne peut lancer de phosphore blanc',
  'screen.smoke.noSmokeThrower': 'Aucune unité de la pile ne peut lancer de fumée',
  'screen.smoke.intoLoc': '{kind} en {loc} · {mf} mouv.',
  'screen.smoke.intoLocUp': '{kind} en {loc} · {mf} mouv. · en haut',
  'screen.smoke.places': 'un jet d’un dé ≤ {need} la place',
  'screen.smoke.placesUp':
    'un jet d’un dé ≤ {need} la place ; puis un second jet d’un dé de 1–3 la met là-haut, de 4–6 dans l’emplacement même de la pile (A24.1)',
  'screen.smoke.reach':
    'Les grenades {kind} ne vont que dans l’hexagone de la pile ou dans un hexagone adjacent ({rule})',
  'screen.dash.clickRoad':
    'Cliquez sur l’hexagone de route pour traverser vers {hex}, sur un coin numéroté pour faire un bond en contournement, ou sur un autre hexagone orange au-delà de la route (A4.63)',
  'screen.dash.clickAmber':
    'Cliquez sur un hexagone orange au-delà de la route pour y faire un bond (A4.63)',
  'screen.dash.bypassText':
    'Bond en contournement de {road} par {along}, en traversant la route, vers {to} · {mf} mouv.',
  'screen.dash.bypassTag': '{n} · Cont. {mf} mouv.',
  'screen.dash.bypassHint':
    '{text}. Dans l’emplacement de route à ce coin : le tir initial contre la pile y est un tir de zone (cas J pour l’artillerie), sans modificateur de terrain d’obstacle (A4.63, A4.34)',
  'screen.ovr.placeSmc':
    'Placez-le dans l’un des hexagones orange : un emplacement accessible adjacent, sans aucune de vos unités, ni champ de mines, ni barbelés, ni terrain dégagé tant qu’il en reste un autre (A4.151)',
  'screen.ovr.none': 'Pas d’écrasement par l’infanterie ici',
  'screen.hw.clickHelp':
    'Cliquez sur un hexagone ennemi pour la cible, sur l’un de vos hexagones pour cocher ses unités, ou sur un pion de direction de vague humaine pour l’alignement des hexagones',
  'screen.hw.severalLocations':
    'Plusieurs emplacements à cet endroit : choisissez-en un sur la roue (clic droit sur l’hexagone)',
  'screen.banzai.clickHelp':
    'Cliquez sur un hexagone ennemi pour la cible, ou sur l’un de vos hexagones pour cocher ses unités',
  'screen.dcWheel.title': 'Charge de démolition sur {hex}',
  'screen.dcWheel.dmCa': '+{dm} arc',
  'screen.dcWheel.dmNca': '+{dm} hors arc',
  'screen.dcWheel.pillbox': 'Charge sur la casemate en {hex} ({dm}, {mf} mouv.)',
  'screen.dcWheel.pillboxHintCa':
    'Posée contre la casemate : elle attaque son contenu pendant la phase de tir d’exploitation avec la modification de défense de l’arc de tir, et au moins une élimination directe au jet original (son numéro +2) élimine la casemate (B30.31, B30.92)',
  'screen.dcWheel.pillboxHintNca':
    'Posée contre la casemate : elle attaque son contenu pendant la phase de tir d’exploitation avec la modification de défense hors de l’arc de tir, et au moins une élimination directe au jet original (son numéro +2) élimine la casemate (B30.31, B30.92)',
  'screen.dcWheel.intoLoc': 'Charge en {loc}',
  'screen.dcWheel.onHill': 'Charge sur {hex} (la colline)',
  'screen.dcWheel.onLoc': 'Charge sur {hex} ({loc})',
  'screen.dcWheel.locHint':
    'Poser la charge de démolition dans cet emplacement : elle attaque tout ce qui s’y trouve pendant la phase de tir d’exploitation',
  'screen.dcWheel.onHexMf': 'Charge sur {hex} · {mf} mouv.',
  'screen.dcWheel.placeHint':
    'Poser la charge de démolition dans l’emplacement : elle attaque tout ce qui s’y trouve pendant la phase de tir d’exploitation (puissance de feu 30)',
  'screen.dcWheel.placeHintFortified':
    'Poser la charge de démolition dans l’emplacement : elle attaque tout ce qui s’y trouve pendant la phase de tir d’exploitation (puissance de feu 30, modificateur de terrain de la fortification)',
  'screen.dcWheel.breach': 'Brèche {hex}/{from} · 1 mouv.',
  'screen.dcWheel.breachHintKnown':
    'Poser la charge de démolition contre le côté d’hexagone : pendant la phase de tir d’exploitation, un test de moral normal ou mieux ouvre la brèche et le même jet de deux dés attaque les unités à l’intérieur en tir de zone ; l’infanterie peut ensuite entrer par là (B23.9221)',
  'screen.dcWheel.breachHint':
    'Poser la charge de démolition contre le côté d’hexagone sans savoir si l’emplacement est fortifié : pendant la phase de tir d’exploitation, le jet de deux dés applique le modificateur de terrain de fortification ; un test de moral normal ou mieux ouvre une brèche dans un emplacement fortifié et le révèle, ou révèle qu’il n’est pas fortifié ; le même jet attaque les unités à l’intérieur en tir de zone (B23.9221)',
  'screen.moveWheel.bunker': 'Par la tranchée jusqu’au bunker ({mf} mouv.)',
  'screen.moveWheel.bunkerHint':
    'Comme si le bunker était une tranchée : un facteur de mouvement, ni modificateur de tir sur mouvement hors assaut ou à découvert, ni tir au jugé (B30.8, B27.54)',
  'screen.moveWheel.intoMf': 'Entrer en {hex} ({mf} mouv.)',
  'screen.moveWheel.groundHint': 'Au sol de l’hexagone, hors de la casemate',
  'screen.moveWheel.minimumMoveHint':
    'Un seul hexagone pour toute la phase de mouvement, quel qu’en soit le coût ; le coût entier compte comme dépensé (A4.134)',
  'screen.advance.beneathHint':
    'Dedans d’emblée, même s’il est tenu par l’ennemi : la capacité se compte par camp (B27.44, A4.7)',
  'screen.woodsEntry.noBog': 'pas de test d’enlisement (pile de leurres)',
  'screen.woodsEntry.bog': 'Test d’enlisement, {drm} aux dés',
  'screen.woodsEntry.half': 'Entrer à la moitié des points de mouvement ({mp} PM)',
  'screen.woodsEntry.halfHint': '{bog} ; il reste ensuite {left} point(s) de mouvement ({rule})',
  'screen.woodsEntry.all': 'Entrer avec tous les points de mouvement ({mp} PM)',
  'screen.woodsEntry.allHint':
    '{bog} ; utilise tous les points de mouvement qui lui restent, et peut encore s’arrêter ({rule})',
  'screen.pushWheel.push': 'Pousser {where}({mf} mouv., modif. {drm})',
  'screen.pushWheel.lowAmmo':
    'Placer « munitions basses » sur {gun}, puis pousser {where}({mf} mouv., modif. {drm})',
  'screen.pushWheel.pushHint': 'Faites le jet de déplacement à bras pour cet hexagone.',
  'screen.pushWheel.lowAmmoHint':
    'Un marqueur de munitions basses est placé sur le canon avant le jet : -2 à ce jet de déplacement à bras et à tous les suivants, et son facteur de panne devient un facteur d’élimination avec un nouveau facteur de panne inférieur d’un (C10.3, D3.71).',
  'screen.roadOrWoods.road': 'Par la route ({mf} mouv.)',
  'screen.roadOrWoods.orchardRoadHint':
    'Garde le bonus de route. Contre le tir défensif initial : -1 (à découvert) de la part d’un tireur dont la ligne de vue reste sur la route dans cet hexagone ({rule} Verger-route)',
  'screen.roadOrWoods.orchard': 'Dans le verger ({mf} mouv.)',
  'screen.roadOrWoods.orchardHint':
    'Pas de terrain dégagé : pas de modificateur de tir sur mouvement à découvert ; renonce au bonus de route ({rule})',
  'screen.roadOrWoods.roadRoutHint':
    'Interdiction possible ici, sauf si l’ennemi voit l’hexagone à travers ses arbres ({rule})',
  'screen.roadOrWoods.roadHint':
    'Garde le bonus de route. Contre le tir défensif initial : pas de modificateur de terrain de bois et -1 (à découvert), sauf si le tireur voit l’hexagone à travers ses arbres ({rule})',
  'screen.roadOrWoods.woods': 'Dans les bois ({mf} mouv.)',
  'screen.roadOrWoods.woodsRoutHint': 'Pas d’interdiction possible ici ({rule})',
  'screen.roadOrWoods.woodsHint':
    '+1 de modificateur de terrain de bois contre le tir défensif initial ; renonce au bonus de route ({rule})',
  'screen.firstFire.wireExit':
    'Des unités ennemies ont fait leur jet d’un dé de sortie des barbelés en {where} : {drs} (B26.4).',
  'screen.firstFire.roadblock':
    'Des unités ennemies franchissent le barrage routier {roadblock} pour entrer en {where} (+1 facteur de mouvement ; +2 de modificateur de terrain du mur contre un tireur sans avantage du mur sur lui, B29.3, B9.31).',
  'screen.firstFire.goingBeneath':
    'Des unités ennemies entrent dans le retranchement ({name}) en {where} (+2 de modificateur de terrain et plus de modificateur de tir sur mouvement à découvert une fois dedans, B27.3, B27.42).',
  'screen.firstFire.climbingOut':
    'Des unités ennemies sortent du retranchement ({name}) en {where} (pas de modificateur de terrain au-dessus ; modificateur de tir sur mouvement à découvert en terrain dégagé, B27.42).',
  'screen.firstFire.movingBeneath':
    'Des unités ennemies se déplacent en {where} dans le retranchement ({name} ; +2 de modificateur de terrain, pas de modificateur de tir sur mouvement à découvert).',
  'screen.firstFire.unitsMovingBeneath': {
    one: 'Mouvement ennemi en {where} dans le retranchement ({name} ; +2 de modificateur de terrain, pas de modificateur de tir sur mouvement à découvert) : {units}.',
    other:
      'Mouvement ennemi en {where} dans le retranchement ({name} ; +2 de modificateur de terrain, pas de modificateur de tir sur mouvement à découvert) : {units}.',
  },
  'screen.firstFire.hwOver':
    'Impulsion de vague humaine terminée : vous pouvez tirer sur les unités de la vague humaine dans chaque emplacement où elles se trouvent (D14.32), un à la fois : un tir à bout portant triple obligatoire là où elles sont entrées dans votre emplacement passe avant tout autre (A8.312), le reste dans l’ordre de votre choix. Maintenant : {hex}. Passez quand vous avez fini ici.',
  'screen.firstFire.hwOverOthers':
    'Impulsion de vague humaine terminée : vous pouvez tirer sur les unités de la vague humaine dans chaque emplacement où elles se trouvent (D14.32), un à la fois : un tir à bout portant triple obligatoire là où elles sont entrées dans votre emplacement passe avant tout autre (A8.312), le reste dans l’ordre de votre choix. Maintenant : {hex} ; pour tirer d’abord sur {hexes}, faites un clic droit sur cet hexagone. Passez quand vous avez fini ici.',
  'screen.firstFire.banzaiOver':
    'Impulsion Banzai terminée : vous pouvez tirer sur n’importe laquelle des unités Banzai (SK4 8.1.8.6), un hexagone à la fois. Maintenant : {hex}. Passez quand vous avez fini ici.',
  'screen.firstFire.banzaiOverOthers':
    'Impulsion Banzai terminée : vous pouvez tirer sur n’importe laquelle des unités Banzai (SK4 8.1.8.6), un hexagone à la fois. Maintenant : {hex} ; pour tirer d’abord sur {hexes}, déclarez vos tireurs et faites un clic droit sur cet hexagone. Passez quand vous avez fini ici.',
  'screen.firstFire.ending':
    'Des unités ennemies se sont arrêtées en {hex} avec du mouvement en réserve : c’est votre dernière occasion de tirer sur elles à cet endroit avant qu’une autre unité ne bouge ({rule}). Sélectionnez vos tireurs (Maj-clic sur les hexagones, cochez les unités), puis faites un clic droit sur la pile (ou un appui long) : {fire} Ou passez.',
  'screen.firstFire.select':
    'Sélectionnez vos tireurs (Maj-clic sur les hexagones, cochez les unités), puis faites un clic droit sur la pile en mouvement (ou un appui long) : {fire} Ou passez et laissez-les poursuivre.',
  'screen.firstFire.motionHint':
    'Un véhicule peut aussi tenter de prendre le statut « en mouvement » au lieu de tirer ({rule}) : un jet d’un dé inférieur ou égal aux points de mouvement dépensés par l’unité qui se déplace dans sa ligne de vue lui donne ce statut et lui permet de changer d’orientation.',
  'screen.firstFire.motionAttempt':
    'Tentative de mise en mouvement : {vehicle} {arrow} 1 dé ≤ {mp}',
  'screen.firstFire.rofChoice':
    'Cadence de tir conservée : {weapons}. Elle reste sans marqueur et peut tirer à nouveau, en {hex} autant de fois que les points de mouvement dépensés là le permettent puis à chaque nouveau point, ou renoncez à la cadence de tir pour laisser plutôt la puissance de feu résiduelle de l’attaque en {hex} ({rule}). Passer conserve la cadence de tir.',
  'screen.beneath.enterMf': 'Entrer en {hex} ({mf} mouv.)',
  'screen.beneath.onTopHint':
    'Au-dessus du retranchement ({name}) : tir initial et modificateur de tir sur mouvement à découvert comme d’habitude',
  'screen.beneath.alongTrench': 'Par la tranchée jusqu’en {hex} ({mf} mouv.)',
  'screen.beneath.goBeneath': 'Entrer et descendre dans le retranchement ({name}, {mf} mouv.)',
  'screen.beneath.alongTrenchHint':
    'Tranchées reliées : un facteur de mouvement quel que soit le terrain, à l’abri de bout en bout, ni modificateur de tir sur mouvement hors assaut ou à découvert, ni tir au jugé (B27.54)',
  'screen.beneath.goBeneathHint':
    'Une seule dépense : pas de tir initial entre-temps, +2 de modificateur de terrain et pas de modificateur de tir sur mouvement à découvert une fois dedans ; la puissance de feu résiduelle et les tirs au jugé frappent encore à l’entrée (B27.4)',
  'screen.minefield.enterMf': 'Entrer en {hex} (attaque des mines) · {cost} mouv.',
  'screen.minefield.enterMp': 'Entrer en {hex} (attaque des mines) · {cost} PM',
  'screen.minefield.enterHint':
    'Le champ de mines attaque la pile à l’entrée, puis de nouveau à la sortie (B28.41)',
  'screen.minefield.tb': 'Entrer par le passage frayé (2× mouv., pas d’attaque, −1 au tir initial)',
  'screen.minefield.tbCost':
    'Entrer par le passage frayé (2× mouv., pas d’attaque, −1 au tir initial) · {cost}',
  'screen.minefield.tbVehicle': 'Entrer par le passage frayé (2× PM, pas d’attaque)',
  'screen.minefield.tbVehicleCost': 'Entrer par le passage frayé (2× PM, pas d’attaque) · {cost}',
  'screen.minefield.tbHint':
    'Deux fois le coût normal à travers un côté d’hexagone de passage frayé, sans attaque du champ de mines (B28.61, B13.4212)',
  'screen.minefield.clear':
    'Entrer et déblayer (tous les facteurs de mouvement, tâche exclusive, passage frayé partiel)',
  'screen.minefield.tbToward': 'Passage frayé en sortie vers {hex}',
  'screen.minefield.tbTowardSide': 'Passage frayé en sortie vers le côté d’hexagone {side}',
  'screen.minefield.tbTowardHint':
    'Si le déblaiement réussit, un passage frayé du côté d’hexagone vers {hex} jusqu’à celui-ci',
  'screen.minefield.clearHint':
    'Sans attaque : tous les facteurs de mouvement dépensés pour entrer, tâche exclusive ; un jet final de deux dés ≤ 2 à la fin de la phase de combat rapproché place le passage frayé (B24.74)',
  'screen.routWheel.groundHint':
    'Au sol de l’hexagone, hors de la casemate : interdiction possible selon son terrain',
  'screen.routWheel.beneath': 'Dérouter dans le retranchement ({name}, +{mf} mouv.)',
  'screen.routWheel.beneathHint':
    'Les facteurs de mouvement supplémentaires sont payés à l’entrée : pas d’interdiction dans cet hexagone (B27.41)',
  'screen.routWheel.pillbox': 'Dérouter dans la casemate (+{mf} mouv., pas d’interdiction ici)',
  'screen.routWheel.pillboxHint':
    'Un bâtiment pour la déroute : l’hexagone et la casemate en une seule dépense, donc pas d’interdiction dans cet hexagone ; ses facteurs de mouvement ne comptent pas pour le bâtiment le plus proche (B30.5, B30.41, A10.531)',
  'screen.routWheel.onTopHint':
    'À travers l’hexagone, au-dessus du retranchement ({name}) : interdiction possible selon son terrain',
  'screen.routWheel.connectionHint':
    'Sa seule action de la phase : la déroute s’y termine (S70, règle spéciale 2)',
  'screen.routWheel.caveHint': 'Dans l’emplacement de grotte (S70, règle spéciale 2)',
  'screen.routWheel.outOfPillbox': 'Sortir de la casemate en déroute · 1 mouv.',
  'screen.routWheel.intoPillbox': 'Dérouter dans la casemate · 1 mouv.',
  'screen.routWheel.outOfPillboxHint': 'Au sol de l’hexagone, puis plus loin (B30.4)',
  'screen.routWheel.intoPillboxHint':
    'Un bâtiment pour la déroute et le ralliement : une unité démoralisée à l’intérieur n’est jamais forcée de dérouter (B30.5)',
  'screen.routWheel.stairsUp': 'Monter l’escalier au niveau {level} · {mf} mouv. (B23.4)',
  'screen.routWheel.stairsDown': 'Descendre l’escalier au niveau {level} · {mf} mouv. (B23.4)',
  'screen.routWheel.stairsDownGround': 'Descendre l’escalier · {mf} mouv. (B23.4)',
  'screen.routWheel.stairsHint':
    'Une étape de déroute vers un autre emplacement de cet hexagone (A10.51 : la déroute se fait par emplacement ; B23.4 : l’escalier)',
  'screen.routWheel.stopHereHint': 'Finir la déroute dans cet hexagone de bâtiment ou de bois',
  'screen.routWheel.endHereHint':
    'Réduction en demi-groupe par le champ de mines : l’unité peut poursuivre sa déroute ou la finir ici (B28.413)',
  'screen.routWheel.wire': 'Jet d’un dé de sortie des barbelés (passer sous les barbelés)',
  'screen.routWheel.wireHint':
    'Un dé : autant de facteurs de mouvement de déroute pour passer dessous ; au-delà des facteurs restants, l’unité reste bloquée sur les barbelés (B26.41)',
  'screen.routWheel.intoHint': 'La déroute continue dans cet hexagone',
  'screen.routWheel.routOn': 'Dérouter plus loin… cliquez sur un hexagone orange',
  'screen.routWheel.notReachedEnds':
    'L’unité n’a pas atteint d’hexagone de bâtiment ou de bois où elle peut finir ({ends}, marqués FIN DE DÉROUTE) : les hexagones orange sont ceux où elle peut aller ensuite',
  'screen.routWheel.notReached':
    'L’unité n’a pas atteint d’hexagone de bâtiment ou de bois où elle peut finir (marqués FIN DE DÉROUTE) : les hexagones orange sont ceux où elle peut aller ensuite',
  'screen.routWheel.inPillbox':
    'Pas de déroute obligatoire : dans une casemate (B30.5) ; l’unité peut tout de même recevoir un marqueur de moral désespéré',
  'screen.routWheel.noHex': 'Aucun hexagone où dérouter',
  'screen.routWheel.alone': 'Dérouter sans chef… cliquez sur un hexagone',
  'screen.routWheel.clickHex': 'Dérouter… cliquez sur un hexagone',
  'screen.routWheel.clickHexHint':
    'Sélectionnez l’unité ; les hexagones orange sont ceux où elle peut aller, cliquez sur l’un d’eux',
  'screen.routWheel.withLeader': 'Dérouter avec {leader}… cliquez sur un hexagone',
  'screen.routWheel.withLeaderHint':
    'Le chef déroute avec elle : son modificateur aide le test de moral d’interdiction, mais il meurt si celui-ci échoue',
  'screen.routWheel.withLeaderWoundedHint':
    'Le chef déroute avec elle : son modificateur aide le test de moral d’interdiction, mais il meurt si celui-ci échoue ; il est blessé, donc les deux ne déroutent que jusqu’où portent ses trois facteurs de mouvement ({rule})',
  'screen.routWheel.withLeaderShortHint':
    'Le chef déroute avec elle : son modificateur aide le test de moral d’interdiction, mais il meurt si celui-ci échoue ; son arme de soutien (ou une blessure) lui coûte des facteurs de mouvement, et les deux ne déroutent que jusqu’où portent ses facteurs de mouvement (A10.711, A4.42, A17.2)',
  'screen.routWheel.lowCrawl': 'Ramper',
  'screen.routWheel.lowCrawlHint': 'Le clic pour dérouter fait ramper l’unité',
  'screen.routWheel.selectHint':
    'Sélectionnez ici la première unité démoralisée et un chef pour l’accompagner ({rule} : les unités déroutent une par une)',
  'screen.loc.connection': 'l’emplacement de connexion',
  'screen.preview.hint':
    'Afficher d’abord dans le panneau la puissance de feu, la colonne et les modificateurs aux dés',
  'screen.preview.pillboxOnly': 'N’affecte que la casemate (B30.34). {hint}',
  'screen.preview.outsideOnly': 'N’affecte que les unités hors de la casemate (B30.34). {hint}',
  'screen.preview.sprayLoc': '{hex} : puissance {fp} → col. {column} · modif. {drm}',
  'screen.preview.headline': 'Puissance {fp} → col. {column} · modif. {drm}',
  'screen.preview.residualOnly':
    'aucune unité en mouvement ici : puissance de feu résiduelle seulement (A9.52)',
  'screen.connection.into': 'En {loc} · tous les facteurs de mouvement',
  'screen.connection.intoHint': 'Elles ressortent dissimulées (S70, règle spéciale 2)',
  'screen.move.cancelHint':
    'Aucun facteur de mouvement dépensé pour l’instant : elles peuvent encore se déplacer plus tard dans la phase',
  'screen.scenarioChoice.resolveHint':
    'Choisissez « Lancer le dé » ou « Pas ce tour-ci » dans le panneau des ordres avant de poursuivre la phase.',
  'screen.gun.turnAndFire': 'Tourner la tourelle et tirer sur cet hexagone',
  'screen.gun.fireHere': 'Tirer sur cet hexagone',
  'screen.gun.turnAndFireHint':
    'La cible est hors de l’arc de tir de la tourelle : la tourelle tourne d’abord (modificateur au jet pour toucher)',
  'screen.gun.fireHereHint': 'Lancer le jet pour toucher contre cet hexagone',
  'screen.gun.previewHint':
    'Afficher d’abord dans le panneau le seuil pour toucher et les modificateurs aux dés',
  'screen.bff.fireMgs': 'Faire tirer les mitrailleuses sur cet hexagone',
  'screen.bff.fireMgsHint':
    'Moitié de la puissance de feu pendant la phase de mouvement, un quart tant que le véhicule n’est pas stoppé ; toute mitrailleuse dont l’arc ne couvre pas la cible reste muette ({rule})',
  'screen.bff.cancel': 'Annuler le tir des mitrailleuses',
  'screen.bff.group': 'Tir après déplacement…',
  'screen.bff.groupHint':
    'Tirer en mouvement : l’armement principal à +{from} à +{to} selon les points de mouvement dépensés dans la ligne de vue de la cible (arrêtez-vous d’abord, sinon le dé le plus bas compte double) ; les mitrailleuses à moitié de la puissance de feu, un quart tant que le véhicule n’est pas stoppé',
  'screen.bff.mgsHint':
    'Moitié de la puissance de feu pendant la phase de mouvement (un quart tant que le véhicule n’est pas stoppé) ; cliquez ensuite sur l’hexagone cible. Faire tirer les mitrailleuses fait renoncer à la phase de tir d’exploitation.',
  'screen.bff.mgsHintMany':
    'Moitié de la puissance de feu pendant la phase de mouvement (un quart tant que le véhicule n’est pas stoppé) ; cliquez ensuite sur l’hexagone cible. Faire tirer les mitrailleuses fait renoncer à la phase de tir d’exploitation. Toute mitrailleuse dont l’arc ne couvre pas la cible reste muette.',
  'screen.bff.mgs': 'Mitrailleuses ({mgs})…',
  'screen.setupLevel.pillbox': {
    one: 'Placer dans la casemate (place pour {count} groupe de combat)',
    other: 'Placer dans la casemate (place pour {count} groupes de combat)',
  },
  'screen.setupLevel.inCave':
    'dans l’emplacement de grotte, sous le pion de grotte (+2 de modificateur de terrain ; S70, règle spéciale 2)',
  'screen.setupLevel.inPillbox': 'dans la casemate, un emplacement à part entière (B30.1, B30.111)',
  'screen.setup.concealLevel': '{label} : niveau {level}',
  'screen.setup.concealGround': '{label} : niveau du sol',
  'screen.setupLevel.onLevel': 'au niveau {level} du bâtiment (pion de niveau, B23.421)',
  'screen.setupHide.ssr': 'Règles spéc.',
  'screen.setupHide.fieldPhone': 'C1.23 : un téléphone de campagne et son observateur',
  'screen.setupHide.showUnit':
    'Montrer {unit} et ses armes : les unités cachées sont placées sur la carte quand elles tirent ou se déplacent, ou qu’une unité ennemie entre ou tente d’entrer dans l’hexagone ({rule})',
  'screen.setupHide.hideUnit':
    'Cacher {unit} et ses armes : les unités cachées sont placées sur la carte quand elles tirent ou se déplacent, ou qu’une unité ennemie entre ou tente d’entrer dans l’hexagone ({rule})',
  'screen.setupHide.showStack':
    'Montrer cette pile et ses armes : les unités cachées sont placées sur la carte quand elles tirent ou se déplacent, ou qu’une unité ennemie entre ou tente d’entrer dans l’hexagone ({rule})',
  'screen.setupHide.hideStack':
    'Cacher cette pile et ses armes : les unités cachées sont placées sur la carte quand elles tirent ou se déplacent, ou qu’une unité ennemie entre ou tente d’entrer dans l’hexagone ({rule})',
  'screen.setupHide.gunHip':
    '{hint} ; un canon se cache en placement initial caché avec son équipage (SK4 6.4), hors quota',
  'screen.setupHide.gunHipFull':
    '{hint} ; un canon en emplacement se cache en placement initial caché avec son équipage servant (A12.34), hors du quota',
  'screen.setupHide.quota': {
    one: '{hint} ; {se} sur {count} équivalent groupe caché pour l’instant',
    other: '{hint} ; {se} sur {count} équivalents groupe cachés pour l’instant',
  },
  'screen.fortSetup.knownMinesHint':
    'Un champ de mines connu ou leurre est placé sur la carte (B28.45, B28.47)',
  'screen.fortSetup.minesHint':
    'Un champ de mines est noté, jamais placé sur la carte tant qu’il n’attaque pas (B28.1)',
  'screen.fortSetup.hiddenHint':
    'Invisible jusqu’à ce qu’une unité ennemie en bon ordre ait une ligne de vue sur la fortification à 16 hexagones ou moins (à n’importe quelle portée hors d’un terrain de dissimulation), qu’une unité à l’intérieur perde sa dissimulation, ou que son modificateur de terrain soit revendiqué (A12.33)',
  'screen.fortSetup.roadblockSide': 'Barrage routier : choisir le côté d’hexagone…',
  'screen.fortSetup.roadblockSideHint':
    'Le côté d’hexagone de route qu’il bloque : choisissez-en un sur la carte (B29.1)',
  'screen.fortSetup.pillboxFaceHint':
    'Arc de tir : {arc} · choisissez un sommet d’hexagone sur la carte (B30.1)',
  'screen.fortSetup.pillboxFaceHintNone':
    'Arc de tir : aucun pour l’instant · choisissez un sommet d’hexagone sur la carte (B30.1)',
  'screen.setupBeneath.inFoxhole': {
    one: 'Placer dans le trou d’homme (place pour {count} groupe de combat)',
    other: 'Placer dans le trou d’homme (place pour {count} groupes de combat)',
  },
  'screen.setupBeneath.whereOnTopWire': 'sur le pion, à l’extérieur (B26.4)',
  'screen.setupBeneath.whereBeneathWire': 'sous les barbelés (B26.4)',
  'screen.setupBeneath.whereOnTopFoxhole': 'sur le pion, à l’extérieur (B27.1, B27.12)',
  'screen.setupBeneath.whereInFoxhole': {
    one: 'dans le trou d’homme (place pour {count} groupe de combat) (B27.1, B27.12)',
    other: 'dans le trou d’homme (place pour {count} groupes de combat) (B27.1, B27.12)',
  },
  'screen.setupBeneath.whereOnTopTrench': 'sur le pion, à l’extérieur (B27.51)',
  'screen.setupBeneath.whereBeneath': 'dans le retranchement ({name}) (B27.51)',
  'screen.setupBeneath.vehicleOnTopHint':
    'De nouveau au-dessus : il peut se déplacer, mais un véhicule chenillé fait un test d’enlisement s’il change d’arc de tir du véhicule dans un hexagone de tranchée (B27.55)',
  'screen.setupBeneath.vehicleBeneathHint':
    'Dans le retranchement ({name}) : en défilement de caisse, ne bouge jamais (ni points de mouvement de démarrage, ni changement d’arc de tir du véhicule, ni statut « en mouvement »), en dehors de sa capacité pour l’infanterie (B27.51, B27.52)',
  'screen.dummy.notTerrain':
    'Terrain non listé en rouge sur la table des terrains : aucun « ? » de l’ordre de bataille ne peut y être placé (A12.12)',
  'screen.dummy.outside': '{why} (A2.9)',
  'screen.dummy.big58Here':
    'Une pile leurre de ⅝" se trouve ici : elle n’accepte aucun « ? » de ½" (A12.11)',
  'screen.dummy.notEnoughOb': 'Plus assez de « ? » : l’ordre de bataille en donne {total}',
  'screen.dummy.notEnoughObStack':
    'Plus assez de « ? » : l’ordre de bataille en donne {total}, et une pile leurre en demande deux (A12.1 note 18)',
  'screen.dummy.addHint':
    'Un « ? » sans rien dessous : il se déplace comme s’il couvrait une vraie unité jusqu’à ce que l’ennemi le démasque (A12.11)',
  'screen.dummy.loneBack': 'Un « ? » ne peut pas rester seul : les deux repartent (A12.1 note 18)',
  'screen.dummy.notEnoughEnteringStack':
    'Plus assez de « ? » : les forces qui entrent en apportent {total}, et une pile leurre en demande deux (A12.1 note 18)',
  'screen.dummy.addEnteringHint':
    'Un « ? » de l’ordre de bataille sans rien dessous, qui entre avec ces renforts ce tour-ci seulement (A12.11)',
  'screen.dummy.big58Alone':
    'Une pile leurre de ⅝" n’accepte aucun autre « ? » ni aucune unité dessous dans son emplacement (A12.11)',
  'screen.dummy.add58VehicleHint':
    'Deux « ? » de ⅝" sans rien dessous, qui se font passer pour un véhicule ; ils entrent avec ces renforts ce tour-ci seulement (A12.11, A12.2)',
  'screen.dummy.add58Hint': 'Un « ? » de ⅝" de plus sur la pile (A12.11)',
  'screen.vehicleSetup.vcaHint':
    'Arc de tir du véhicule : {spine} · choisissez un sommet d’hexagone sur la carte',
  'screen.vehicleSetup.tcaHint':
    'Arc de tir de la tourelle : {spine} · choisissez un sommet d’hexagone sur la carte',
  'screen.vehicleSetup.ceHint':
    'Équipage exposé : il voit et tire mieux (pas de +1 d’équipage protégé pour toucher, coût de route à ½ point de mouvement) mais peut être touché (+2 aux dés) ; équipage protégé : à l’abri des tirs, sauf de ceux qui atteignent le blindé ({rule})',
  'screen.vehicleSetup.digInHint':
    'Un blindé enterré ne quitte jamais son hexagone de mise en place et ne change jamais d’arc de tir du véhicule ; +{drm} au jet pour toucher contre lui, et tout coup au but sur la caisse est un échec ({rule})',
  'screen.vehicleMove.smokeMortarHere': 'Mortier fumigène ici (sM{n})',
  'screen.vehicleMove.smokeMortarHereHint':
    'Un jet de deux dés ≤ {n} (+1 équipage protégé, +2 tant que le véhicule n’est pas stoppé, plus toute gêne visuelle sur le trajet) place ici une fumée dispersée (+2) pour 1 point de mouvement ; un échec ne coûte rien ({rule})',
  'screen.vehicleMove.endMoversDelayHint':
    '{mover} dépense ici en attente les points de mouvement qui lui restent et finit son mouvement ; ce véhicule peut ensuite se déplacer',
  'screen.vehicleMove.movesAsHint':
    'Une pile leurre de 5/8" qui se fait passer pour un véhicule roule comme un type de véhicule de votre camp encore en jeu (A12.11)',
  'screen.vehicleMove.start': 'Démarrer (1 PM)',
  'screen.vehicleMove.startAgain': 'Redémarrer (1 PM)',
  'screen.vehicleMove.carryOn': 'continuer (en mouvement)',
  'screen.vehicleMove.startLower': 'démarrer (1 PM)',
  'screen.vehicleMove.bogHint':
    'Tentative de sortie d’enlisement : dé coloré × dé blanc en points de mouvement pour démarrer ; un 5 coloré embourbe, un 6 immobilise (SK4 7.6)',
  'screen.vehicleMove.redMpHint':
    'Points de mouvement rouges : un jet de deux dés de fiabilité mécanique à chaque démarrage ({rule})',
  'screen.vehicleMove.startHint':
    'Cliquez ensuite sur un hexagone vert devant ; tournez la caisse pour aller ailleurs',
  'screen.vehicleMove.stayPut': 'rester sur place (pas de point de mouvement de démarrage)',
  'screen.towing.limberHint':
    'Son équipage le met en avant-train pour le remorquer (C10.2) : aucun des deux ne peut tirer pendant le reste du tour de joueur ; choisissez ensuite son arc de tir sur la carte (l’axe actuel le conserve)',
  'screen.towing.unlimberHint':
    'Son équipage le met en batterie pour tirer de nouveau normalement (C10.2) : aucun des deux ne peut tirer pendant le reste du tour de joueur ; choisissez ensuite son arc de tir sur la carte',
  'screen.towing.hookHint':
    'La moitié des points de mouvement du véhicule, les deux tiers pour un facteur de mise en mouvement cerclé (C10.11) ; effectué après le tir défensif initial, si l’équipage est toujours non cloué et en bon ordre ; canon, équipage et véhicule sont alors en tâche exclusive. Choisissez l’arc de tir du canon sur la carte',
  'screen.towing.unhookHint':
    'La moitié des points de mouvement du véhicule, les deux tiers pour un facteur de mise en mouvement cerclé (C10.12) : un équipage ou un demi-groupe à bord descend avec le canon, qui est en tâche exclusive et ne peut pas être poussé ce tour de joueur. Choisissez son arc de tir sur la carte',
  'screen.towing.abandonHint':
    'L’équipage intégré évacue en bon ordre et le véhicule est abandonné (D5.41) ; ses passagers descendent sous lui',
  'screen.towing.abandonUnhookHint':
    'L’équipage évacue et dételle au passage le canon remorqué (D5.41, C10.12) ; choisissez l’arc de tir du canon sur la carte',
  'screen.towing.portee': 'Charger {gun} sur {vehicle}',
  'screen.towing.porteeHint':
    'L’équipage dépense toute sa phase de mouvement (C10.51) ; s’il est toujours non cloué et en bon ordre, le canon est chargé dans le véhicule, orienté vers l’avant, et l’équipage et le véhicule sont en tâche exclusive',
  'screen.towing.porteeRear': 'Charger {gun} sur {vehicle}, orienté vers l’arrière',
  'screen.towing.porteeRearHint':
    'Comme un chargement sur le véhicule, le canon orienté vers l’arrière du véhicule (C10.53)',
  'screen.towing.unporteeHint':
    'L’équipage dépense toute sa phase de mouvement (C10.51) pour poser le canon à côté du véhicule',
  'screen.towing.reenterHint':
    'L’équipage dépense toute sa phase de mouvement et devient l’équipage intégré du véhicule (D5.42) ; le véhicule pourra se déplacer au prochain tour de joueur',
  'screen.towing.reenterHookHint':
    'Comme y entrer, en attelant aussi le canon (D5.42, C10.11) ; choisissez l’arc de tir du canon sur la carte',
  'screen.passengers.boardHint':
    'Un facteur de mouvement pour monter (D6.4) : ils sont à bord à la fin du mouvement, s’ils sont toujours non cloués et en bon ordre ; le véhicule conserve un quart de ses points de mouvement pour chaque facteur de mouvement qui leur reste',
  'screen.passengers.unloadHint':
    'Débarquer {units} sous le véhicule (D6.5) : un quart de ses points de mouvement ; ils peuvent continuer avec ce qui reste de quatre facteurs de mouvement avant que toute autre unité se déplace',
  'screen.passengers.routBeneathHint':
    'Un passager démoralisé peut rester à bord, libre des obligations de déroute, ou dérouter sous son véhicule stoppé, ce qui prend toute sa déroute (D6.1, D5.311)',
  'screen.vehicleMove.stayPutHint':
    'Commencer sa phase de mouvement stoppé, là où il se trouve : attendre, pointer la tourelle, faire un tir après déplacement ou utiliser son dispositif fumigène, puis démarrer (1 point de mouvement) ou finir son mouvement (D3.3 ; SK4 3.3.2.2)',
  'screen.vehicleMove.stayPutHintAsl':
    'Commencer sa phase de mouvement stoppé, là où il se trouve : attendre, pointer la tourelle, faire un tir après déplacement ou utiliser son dispositif fumigène, puis démarrer (1 point de mouvement) ou finir son mouvement (D3.3)',
  'screen.vehicleMove.wreckHint':
    'Un seul véhicule par camp peut finir la phase de mouvement dans un hexagone : faites-en repartir un, ou retournez-en un côté épave (SK4 3.3.2)',
  'screen.vehicleMove.enterAll': 'Entrer avec tous les points de mouvement ({mp} PM)',
  'screen.vehicleMove.enterAllHint':
    'Dépenser tous les points de mouvement restants pour entrer dans cet hexagone sans s’arrêter, afin que le véhicule puisse finir son mouvement avec le statut « en mouvement » ({rule})',
  'screen.vehicleMove.stop': 'S’arrêter (1 PM)',
  'screen.vehicleMove.stopHint':
    'Un véhicule stoppé peut attendre, et redémarre pour 1 point de mouvement',
  'screen.vehicleMove.delayHint':
    'Dépenser des points de mouvement sans bouger : une seule occasion de tir défensif initial pour toute l’attente ; ces points comptent pour le modificateur du tir après déplacement ({rule}). S fait attendre 1 point de mouvement ; le panneau latéral accepte n’importe quel nombre.',
  'screen.vehicleMove.delayMp': '{n} PM',
  'screen.vehicleMove.delayMpHint': 'Attendre ici {n} point(s) de mouvement (reste {left})',
  'screen.vehicleMove.delayAll': 'Les {n} PM',
  'screen.vehicleMove.delayAllHint':
    'Attendre ici avec le reste des points de mouvement, puis finir le mouvement',
  'screen.vehicleMove.hullNote':
    '1 point de mouvement par sommet d’hexagone (2 et un test d’enlisement en bois ou dans un bâtiment)',
  'screen.vehicleMove.turretNote': 'gratuit à chaque dépense de points de mouvement',
  'screen.vehicleMove.vcaHint':
    'Arc de tir du véhicule : {spine} · choisissez un sommet d’hexagone sur la carte',
  'screen.vehicleMove.tcaHint':
    'Arc de tir de la tourelle : {spine} · choisissez un sommet d’hexagone sur la carte',
  'screen.vehicleMove.smokeMortar': 'Mortier fumigène (sM{n})',
  'screen.vehicleMove.smokeMortarHint':
    'Faites un clic droit sur un hexagone situé à 1 à 3 hexagones, dans la ligne de vue et l’arc de tir de la tourelle du blindé, et choisissez « Mortier fumigène ici » ({rule})',
  'screen.vehicleMove.smokeDispenserHint':
    'Un jet de deux dés ≤ {n} (+1 équipage protégé) place une fumée dispersée (+2) dans cet hexagone pour 1 point de mouvement ; un échec ne coûte rien ({rule})',
  'screen.vehicleMove.exitMp': 'Sortir de la carte · {mp} PM',
  'screen.vehicleMove.exitEdgeHint':
    'Quitter la carte par ce bord (ou : cliquez sur l’hexagone au-delà)',
  'screen.vehicleMove.endInMotion': 'Finir le mouvement (statut « en mouvement »)',
  'screen.vehicleMove.endStoppedHint':
    'Les points de mouvement restants sont dépensés ici en attente',
  'screen.vehicleMove.endInMotionHint':
    'Un véhicule qui ne s’arrête pas garde le statut « en mouvement »',
  'screen.vehicleMove.endShortOf': 'Finir le mouvement en mouvement, avant {hex}',
  'screen.vehicleMove.endShortOfHint':
    '{why}. Sans les points de mouvement pour entrer dans l’hexagone souhaité, un véhicule peut finir son mouvement en restant en mouvement ({rule})',
  'screen.dcCharge.group': 'Charge de démolition contre…',
  'screen.dcCharge.entryHint':
    'Une charge Banzai isolée contre le blindé ; si l’unité est encore non démoralisée dans son hexagone après le tir défensif initial, elle l’attaque en combat rapproché avec une valeur de combat rapproché de 5 et -3 aux dés, et la charge de démolition est consommée (règle spéciale 2). L’unité doit voir le blindé : c’est vérifié à la déclaration',
  'screen.dcCharge.groupHint':
    'Une charge Banzai isolée contre un blindé ennemi, par une unité qui possède une charge de démolition (règle spéciale 2)',
  'screen.infantryMove.manhandle': 'Déplacement à bras de {gun}',
  'screen.infantryMove.manhandleMany': 'Déplacement à bras de {gun} ({n})',
  'screen.infantryMove.manhandleHint':
    'Pousser le canon hexagone par hexagone : facteurs de mouvement doublés, un jet de deux dés contre le facteur de mise en mouvement {m} à chaque hexagone ; mouvement hasardeux',
  'screen.infantryMove.doubleTime': 'Pas de charge (épuisé)',
  'screen.infantryMove.doubleTimeHint':
    'Facteurs de mouvement supplémentaires ; les unités deviennent épuisées',
  'screen.infantryMove.assaultHint':
    'Un seul hexagone ; pas de bonus de tir défensif initial contre ce mouvement',
  'screen.infantryMove.dashNoRoad': 'Aucun hexagone de route à côté de cette pile (A4.63)',
  'screen.infantryMove.dashHint':
    'À travers la route jusqu’à un emplacement de l’autre côté, les deux entrées d’hexagone dans la limite des facteurs de mouvement : cliquez ensuite sur un hexagone d’arrivée orange. Le tir initial contre la pile sur la route est un tir de zone, artillerie +2 (cas J), pour chaque tireur pour qui aucune des deux extrémités n’est en terrain dégagé (A4.63)',
  'screen.infantryMove.removeMines':
    'Retirer les mines antichar (1 facteur de mouvement ; retirées à la fin de la phase de mouvement)',
  'screen.infantryMove.removeMinesHint':
    'L’infanterie qui n’est alors ni clouée ni démoralisée les retire à la fin de la phase de mouvement (B28.53)',
  'screen.infantryMove.wire': 'Passer sous les barbelés (jet d’un dé de sortie des barbelés)',
  'screen.infantryMove.wireHint':
    'Chaque unité sur les barbelés lance un dé et dépense autant de facteurs de mouvement pour passer dessous (sans modificateur de commandement) ; un jet supérieur à ses facteurs de mouvement restants la laisse bloquée sur les barbelés pour cette phase de mouvement. Le DÉFENSEUR voit le jet avant de tirer (B26.4)',
  'screen.infantryMove.lateDoubleTime': 'Pas de charge maintenant…',
  'screen.infantryMove.lateDoubleTimeHint':
    'Un facteur de mouvement de plus, et un marqueur d’épuisement immédiatement (sa capacité de transport réduite de un) pour le reste du mouvement (A4.5)',
  'screen.infantryMove.goOnWithHint':
    'Les autres ({rest}) attendent ici et se déplacent ensuite, en gardant leurs facteurs de mouvement restants',
  'screen.infantryMove.endResumedHint':
    'Arrêt ici de {units} pour cette phase, avec les facteurs de mouvement restants ; cliquez plutôt sur un hexagone pour poursuivre leur mouvement',
  'screen.infantryMove.cancelHint':
    'Aucun facteur de mouvement dépensé pour l’instant : mouvement encore possible plus tard dans la phase pour {units}',
  'screen.infantryMove.exitHint': 'Quitter la carte pour des points de victoire de sortie',
  'screen.split.dummiesFirstHint':
    'Une pile leurre de {n} « ? » s’en va et reçoit son propre nouveau « ? » ; {stay} restent (A12.11 ; FAQ : 3 en 2 + 2)',
  'screen.split.dummiesHint':
    'Une pile leurre de {n} « ? » s’en va ; {stay} restent (A12.11 ; FAQ : 3 en 2 + 2)',
  'screen.split.asLeader': 'Se déplacer comme avec un chef (6 facteurs de mouvement)',
  'screen.split.asLeaderHint':
    'Une pile leurre se déplace comme si elle contenait une vraie unité, bonus de chef compris (A12.11) ; l’ennemi voit les facteurs de mouvement dépensés, jamais les facteurs restants (A12.16)',
  'screen.entrenchMove.into': 'Dans le retranchement ({name}, {mf} mouv.)',
  'screen.entrenchMove.outOf': 'Hors du retranchement ({name}, {mf} mouv.)',
  'screen.entrenchMove.intoHint':
    'Un facteur de mouvement à part, sur lequel le DÉFENSEUR peut tirer d’abord (A8.12) ; dedans : +2 de modificateur de terrain, pas de modificateur de tir sur mouvement à découvert (B27.3, B27.42)',
  'screen.entrenchMove.intoFreeHint':
    'Un facteur de mouvement à part, sur lequel le DÉFENSEUR peut tirer d’abord (A8.12) ; dedans : +2 de modificateur de terrain, pas de modificateur de tir sur mouvement à découvert (B27.3, B27.42). Gratuit tant que le pion est caché (A12.33)',
  'screen.entrenchMove.outOfHint':
    'Un facteur de mouvement à part, sur lequel le DÉFENSEUR peut tirer (A8.12, B27.4) ; au-dessus, le modificateur de terrain de l’hexagone s’applique, et le modificateur de tir sur mouvement à découvert en terrain dégagé',
  'screen.pillboxMove.out': 'Sortir de la casemate ({mf} mouv.)',
  'screen.pillboxMove.into': 'Entrer dans la casemate ({mf} mouv.)',
  'screen.pillboxMove.outHint':
    'Un facteur de mouvement à part, vers le sol de l’hexagone, où le DÉFENSEUR peut tirer sur la pile (B30.4, B30.33)',
  'screen.pillboxMove.intoHint':
    'Un facteur de mouvement à part, après tout tir initial sur l’hexagone (B30.4 exemple, B30.33) ; dedans : modification de défense de la casemate, dans l’arc de tir ou hors de l’arc, ligne de vue vers l’extérieur seulement par son arc de tir (B30.112, B30.113, B30.2)',
  'screen.pillboxMove.intoFreeHint':
    'Un facteur de mouvement à part, après tout tir initial sur l’hexagone (B30.4 exemple, B30.33) ; dedans : modification de défense de la casemate, dans l’arc de tir ou hors de l’arc, ligne de vue vers l’extérieur seulement par son arc de tir (B30.112, B30.113, B30.2). Gratuit tant qu’elle est cachée (A12.33)',
  'screen.pillboxMove.trench': 'Dans la tranchée ({mf} mouv.)',
  'screen.pillboxMove.trenchHint':
    'Du bunker vers la tranchée de son hexagone, comme si le bunker était une tranchée : les facteurs de mouvement de la casemate, pas de facteurs de mouvement de tranchée (B30.8)',
  'screen.stairs.level': 'Niveau {level} · {mf} mouv.',
  'screen.stairs.ground': 'Rez-de-chaussée · {mf} mouv.',
  'screen.stairs.upHint':
    'Monter l’escalier de {hex} (B23.4) ; le défenseur peut y tirer sur la pile',
  'screen.stairs.downHint':
    'Descendre l’escalier de {hex} (B23.4) ; le défenseur peut y tirer sur la pile',
  'screen.caveMove.into': 'En {loc} · {mf} mouv.',
  'screen.caveMove.connectionHint':
    'Hors de vue, noté en secret ; y entrer est la seule action de l’unité dans cette phase (S70, règle spéciale 2)',
  'screen.caveMove.intoHint':
    'Sous le pion de grotte : +2 de modificateur de terrain, pas de ligne de vue vers les collines (S70, règle spéciale 2)',
  'screen.caveMove.hill': 'Sur la colline · {mf} mouv.',
  'screen.placeDc.none': 'Aucun hexagone adjacent où poser la charge de démolition',
  'screen.placeDc.label': 'Poser une charge de démolition…',
  'screen.placeDc.hint':
    'Cliquez ensuite sur un hexagone orange : un hexagone adjacent, y compris tenu par l’ennemi. La pose coûte les facteurs de mouvement qu’il faudrait pour y entrer, dépensés dans cet hexagone : posez-la donc avant que la pile n’ait plus de facteurs de mouvement ou ne finisse son mouvement ({rule} ; si un blindé ennemi s’y trouve, c’est lui la cible : un test avant attaque contre un blindé d’abord, {ruleAfv})',
  'screen.kindle.notBurnable': '{terrain} n’est pas un terrain combustible (B25.1)',
  'screen.kindle.ablaze': 'L’emplacement est déjà en feu',
  'screen.kindle.needsLeader':
    'Seule une unité empilée avec un chef en bon ordre peut mettre le feu, ou un pion d’un seul homme isolé (B25.11)',
  'screen.kindle.noInfantry':
    'Aucune infanterie en bon ordre non clouée ici qui n’ait pas tiré dans cette phase',
  'screen.kindle.hint':
    'Tenter d’allumer des flammes ({terrain}) : numéro de mise à feu {n} ; toutes les tentatives ici sont prédésignées d’un coup (B25.11)',
  'screen.entrench.alreadyBeneath': 'Déjà dans le retranchement ({name}) (B27.11)',
  'screen.entrench.alreadyEntrenched': 'Déjà dans le retranchement (B27.11)',
  'screen.entrench.noMmc':
    'Aucun pion de plusieurs hommes en bon ordre non cloué ici qui n’ait ni tiré ni reçu de tâche dans cette phase (B27.11)',
  'screen.entrench.hint':
    'Chaque groupe de combat ou demi-groupe coché fait son propre jet de deux dés : un trou d’homme 1S sur un jet final ≤ 5 ; chaque participant est en tâche exclusive pour le tour de joueur (B27.11, A4.8)',
  'screen.entrench.hintDrm':
    'Chaque groupe de combat ou demi-groupe coché fait son propre jet de deux dés : un trou d’homme 1S sur un jet final ≤ 5 ({drms}) ; chaque participant est en tâche exclusive pour le tour de joueur (B27.11, A4.8)',
  'screen.entrench.hintGrow':
    'Chaque groupe de combat ou demi-groupe coché fait son propre jet de deux dés : un trou d’homme 1S sur un jet final ≤ 5, ce qui agrandit d’une taille le retranchement présent ici ({name}) ; chaque participant est en tâche exclusive pour le tour de joueur (B27.11, A4.8)',
  'screen.entrench.hintDrmGrow':
    'Chaque groupe de combat ou demi-groupe coché fait son propre jet de deux dés : un trou d’homme 1S sur un jet final ≤ 5 ({drms}), ce qui agrandit d’une taille le retranchement présent ici ({name}) ; chaque participant est en tâche exclusive pour le tour de joueur (B27.11, A4.8)',
  'screen.rallyName.inDm': '{unit} en {hex} (désespéré)',
  'screen.rallyName.dm': '{unit} (désespéré)',
  'screen.usmc.deploy': 'Déployer {unit} (test de tâche normal)',
  'screen.usmc.deployHint':
    'Réussir un test de tâche normal pour scinder le groupe de combat en deux demi-groupes 3-4-8 : sa seule action de la phase de ralliement (SK4 8.4)',
  'screen.usmc.recombineHint':
    'Deux demi-groupes 3-4-8 en bon ordre, avec un chef en bon ordre, deviennent un 7-6-8 : leur seule action de la phase de ralliement (SK4 8.4.1)',
  'screen.usmc.deployNtc': 'Déployer (test de tâche normal)',
  'screen.dm.group': 'Moral désespéré…',
  'screen.fireWheel.atHex': 'Tirer sur cet hexagone',
  'screen.fireWheel.banzaiHint':
    'Impulsion Banzai terminée : le défenseur peut tirer sur n’importe quel hexagone Banzai (SK4 8.1.8.6). {hex} revient après celui-ci',
  'screen.fireWheel.banzaiNow': 'Tirer maintenant sur cet hexagone Banzai',
  'screen.fireWheel.banzaiNowHint':
    'Passer d’abord à cet hexagone Banzai, puis choisir les tireurs ; {hex} revient ensuite (SK4 8.1.8.6)',
  'screen.fireWheel.blind': 'Tirer sur cet hexagone (aucun ennemi vu)',
  'screen.fireWheel.blindHint':
    'Tir de zone sur un hexagone où vous ne voyez aucun ennemi : tout ce qui y est caché est attaqué à moitié de la puissance de feu et révélé s’il est touché ({rule}) ; sinon le tir est perdu',
  'screen.fireWheel.ftAfvHint':
    'Prédésigner le blindé : un jet pour détruire sur la table des explosifs et des flammes (facteur de destruction 8, ½ à 2 hexagones, +1 exposé, +2 découvert), blindage ignoré ; à ce facteur ou moins, il est détruit (C7.5), sinon un équipage exposé subit une attaque collatérale (SK4 4.2, 7.12)',
  'screen.fireWheel.ftHexHint':
    'Une attaque sur la table des tirs d’infanterie contre l’hexagone : elle ne touche jamais un blindé à équipage protégé, seulement un équipage exposé ({rule})',
  'screen.fireWheel.atHexHint': 'Résoudre le tir déclaré contre cet hexagone',
  'screen.fireWheel.pillboxHint': 'N’affecte que la casemate (B30.34)',
  'screen.fireWheel.outsidePillboxHint': 'N’affecte que les unités hors de la casemate (B30.34)',
  'screen.fireWheel.noLeader': 'Sans chef',
  'screen.fireWheel.rofAgain': 'Refaire tirer {weapons} (cadence de tir)',
  'screen.fireWheel.rofHint':
    'L’arme seule, grâce à la cadence de tir qu’elle a gardée ; un chef qui l’a dirigée peut la diriger à nouveau ({rule})',
  'screen.fireWheel.ftPinned': 'Une unité clouée ne peut pas utiliser de lance-flammes ({rule})',
  'screen.fireWheel.ftHint':
    'Le lance-flammes tire seul, sans groupe de tir ni chef ({rule}) : choisissez la cible, puissance de feu 24 à 1 hexagone ou 12 à 2',
  'screen.fireWheel.addToGroup': 'Ajouter au groupe de tir',
  'screen.fireWheel.noLeaderUndirected': 'Sans chef (non dirigé)',
  'screen.fireWheel.addToGroupHint':
    'Tirer avec les unités déclarées (hexagones adjacents seulement)',
  'screen.fireWheel.addNoLeaderHint':
    'Pas de chef ici : un groupe de tir dirigé en demande un dans chaque hexagone',
  'screen.pf.hint':
    'Test de Panzerfaust : il faut {need}, soit un 1-3 final ; puis pour toucher : {toHit} ; charge creuse : 31 pour détruire, ou puissance de feu 16 contre une unité dans un bâtiment ; un 6 original cloue l’unité',
  'screen.pf.fireAtHex': 'Tirer au Panzerfaust sur cet hexagone',
  'screen.gunShot.atVehicleHint':
    'Lancer le jet pour toucher contre {vehicle} ; un échec de moins de {n} peut encore toucher un autre véhicule de l’hexagone (A5.132)',
  'screen.gunShot.previewHint':
    'Afficher d’abord dans le panneau le seuil pour toucher et les modificateurs',
  'screen.gunShot.turnFireAtHex': 'Tourner le canon et tirer sur cet hexagone',
  'screen.gunShot.turnHint':
    'La cible est hors de l’arc de tir : le canon tourne d’abord (modificateur au jet pour toucher)',
  'screen.gunShot.atHexHint': 'Lancer le jet pour toucher contre cet hexagone',
  'screen.reaction.kindSquad': 'groupe de combat',
  'screen.reaction.kindHs': 'demi-groupe',
  'screen.reaction.label': '{unit} : tir de réaction en combat rapproché',
  'screen.reaction.labelSff':
    '{unit} : tir de réaction en combat rapproché (tir initial subséquent)',
  'screen.reaction.labelFpf':
    '{unit} : tir de réaction en combat rapproché (tir final de protection)',
  'screen.reaction.hint':
    'D’abord le test avant attaque contre un blindé (jet de deux dés ≤ moral), puis valeur de combat rapproché {ccv} : un jet inférieur à cette valeur détruit le véhicule, un jet égal l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 si son équipage est exposé',
  'screen.reaction.hintFpf':
    'D’abord le test avant attaque contre un blindé (jet de deux dés ≤ moral), puis valeur de combat rapproché {ccv} : un jet inférieur à cette valeur détruit le véhicule, un jet égal l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 si son équipage est exposé ; tir final de protection : un test de moral normal sur le même jet',
  'screen.reaction.hintLeader':
    'Valeur de combat rapproché {ccv} : un jet de deux dés inférieur à cette valeur détruit le véhicule, un jet égal l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 si son équipage est exposé',
  'screen.reaction.hintLeaderFpf':
    'Valeur de combat rapproché {ccv} : un jet de deux dés inférieur à cette valeur détruit le véhicule, un jet égal l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 si son équipage est exposé ; tir final de protection : un test de moral normal sur le même jet',
  'screen.reaction.withLabel': '{unit} avec {leader} : tir de réaction en combat rapproché',
  'screen.reaction.atmmLabel':
    '{unit} : tir de réaction en combat rapproché avec une mine magnétique antichar',
  'screen.reaction.withAtmmLabel':
    '{unit} avec {leader} : tir de réaction en combat rapproché avec une mine magnétique antichar',
  'screen.reaction.atmmHint':
    'D’abord un test d’un dé de mine magnétique antichar (C13.7) : +1 demi-groupe/équipage, +1 épuisé, +1 véhicule non blindé ; sur 1-3, l’attaque reçoit -3 (pas sur un 12 original), un 6 original cloue (valeur de combat rapproché -1)',
  'screen.reaction.ccvLeader': '{ccv} (+1 pour le chef)',
  'screen.reaction.ccvLeaderFired': '{ccv} (+1 pour le chef) −1 (déjà tiré)',
  'screen.reaction.withHint':
    'Une seule attaque commune : d’abord le test avant attaque contre un blindé pour le {kind}, puis valeur de combat rapproché {ccv} : un jet de deux dés inférieur à cette valeur détruit le véhicule, un jet égal l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 si son équipage est exposé. Les deux sont marqués comme ayant tiré ({rule})',
  'screen.reaction.withHintLead':
    'Une seule attaque commune : d’abord le test avant attaque contre un blindé pour le {kind}, puis valeur de combat rapproché {ccv}, commandement {lead} : un jet de deux dés inférieur à cette valeur détruit le véhicule, un jet égal l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 si son équipage est exposé. Les deux sont marqués comme ayant tiré ({rule})',
  'screen.pfWay.vehicleNoBackblast':
    'Sur un véhicule · +2 au jet pour toucher (sans retour de flamme)',
  'screen.pfWay.vehicleBackblast': 'Sur un véhicule · subir le retour de flamme',
  'screen.pfWay.infantryNoBackblast':
    'Sur de l’infanterie dans un bâtiment ou un canon · +2 au jet pour toucher',
  'screen.pfWay.infantryBackblast':
    'Sur de l’infanterie dans un bâtiment ou un canon · retour de flamme',
  'screen.pfWay.desperationOnly':
    'D’ici, seulement avec la pénalité de désespoir : l’attaque du souffle arrière sur tous ceux de l’emplacement (C13.8, C13.81)',
  'screen.pfWay.pinnedBackblast':
    'Un tireur cloué ne peut pas prendre le +2 au lieu du souffle arrière (C13.8)',
  'screen.pfWay.directedHint':
    'Son modificateur de commandement s’applique au jet pour toucher ; il ne dirige aucun autre tir dans cette phase',
  'screen.pfWay.left': {
    one: '{count} tir de Panzerfaust restant dans ce scénario ; d’abord un test de Panzerfaust, jet d’un dé ≤ 3 ({rule}), puis choisissez l’hexagone cible',
    other:
      '{count} tirs de Panzerfaust restants dans ce scénario ; d’abord un test de Panzerfaust, jet d’un dé ≤ 3 ({rule}), puis choisissez l’hexagone cible',
  },
  'screen.gunFire.swFiredOwnFp':
    '{sw} a tiré dans cette phase (une arme de soutien ne peut pas faire de tir intensif) ; l’unité qui la porte peut encore tirer avec sa propre puissance de feu',
  'screen.gunFire.swFiredOwnFpToo':
    '{sw} a tiré dans cette phase (une arme de soutien ne peut pas faire de tir intensif) ; l’unité qui la porte a aussi tiré avec sa propre puissance de feu dans cette phase',
  'screen.gunFire.swHolderFirstFire':
    'L’unité qui porte {sw} reçoit le marqueur de tir initial, et {sw} avec elle ({rule}) ; une arme de soutien ne peut pas faire de tir intensif',
  'screen.gunFire.ifeFpf': '{name} : {ife} en tir final de protection',
  'screen.gunFire.ifeSff': '{name} : {ife} en tir initial subséquent',
  'screen.gunFire.rclPairHint':
    'Deux pions d’un seul homme de sa nationalité tirent au canon sans recul sans pénalité ; aucun des deux ne peut diriger d’autre tir ce tour de joueur, et aucun chef ne dirige le tir (C12.21)',
  'screen.gunFire.intensive': 'Tir intensif : {name}',
  'screen.gunFire.intensiveHint':
    'Un tir de plus après la perte de la cadence de tir : +2 au jet pour toucher, facteur de panne -2 (SK4 3.2.4)',
  'screen.gunFire.intensiveHintAsl':
    'Un tir de plus après la perte de la cadence de tir : +2 au jet pour toucher, facteur de panne -2 (C5.6)',
  'screen.gunFire.noIntensive': 'Pas de tir intensif possible : « No IF » sur le pion (SK4 3.2.4)',
  'screen.gunFire.noIntensiveAsl': 'Pas de tir intensif possible : « No IF » sur le pion (C5.6)',
  'screen.gunFire.intensiveCrewHint':
    'Son équipage porte le marqueur de tir initial : un tir intensif sur un hexagone adjacent, +2 au jet pour toucher, facteur de panne -2 (SK4 3.2.4, 3.3.3)',
  'screen.gunFire.intensiveCrewHintAsl':
    'Son équipage porte le marqueur de tir initial : un tir intensif sur un hexagone adjacent, +2 au jet pour toucher, facteur de panne -2 (A8.4, C5.6)',
  'screen.gunFire.ifeAdjacentHint':
    'Sous marqueur de tir initial : il tire sur une unité adjacente avec la moitié de sa puissance de feu en équivalent infanterie (doublée à bout portant), facteur de panne -2 ({rule})',
  'screen.gunFire.againIntensive': '{name} à nouveau (tir intensif)',
  'screen.gunFire.againIntensiveHint':
    'Un canon sous marqueur de tir initial ne tire à nouveau qu’en tir intensif ({rule})',
  'screen.gunFire.ifeFpfHint':
    'Tir final de protection comme une mitrailleuse : moitié de la puissance de feu (doublée à bout portant), facteur de panne -2 ; son équipage subit ensuite un test de moral normal sur le jet original ({rule})',
  'screen.gunFire.ifeSffHint':
    'Tir initial subséquent comme une mitrailleuse : moitié de la puissance de feu, facteur de panne -2 ; pas de tir intensif ({rule})',
  'screen.street.hint':
    'Tir de réaction en combat rapproché sur {vehicle} : d’abord le test avant attaque contre un blindé, puis une attaque en combat rapproché contre lui à -1 d’embuscade de combat de rue (+2 tant qu’il n’est pas stoppé) ; le véhicule ne riposte pas, et l’unité revient en {hex} (A11.8, D7.211)',
  'screen.street.hintLeader':
    'Tir de réaction en combat rapproché sur {vehicle} : une attaque en combat rapproché contre lui à -1 d’embuscade de combat de rue (+2 tant qu’il n’est pas stoppé) ; le véhicule ne riposte pas, et l’unité revient en {hex} (A11.8, D7.211)',
  'screen.defVehicle.motion': 'tentative de passage en mouvement',
  'screen.defVehicle.motionHint':
    'Jet d’un dé ≤ {mp} (les points ou facteurs de mouvement dépensés par l’unité qui se déplace dans la ligne de vue de ce véhicule) ; en cas de réussite, il passe en mouvement (aucun marqueur de tir nécessaire) et peut alors changer librement d’arc de tir de véhicule ou de tourelle',
  'screen.defVehicle.motionHintInMotion':
    'Jet d’un dé ≤ {mp} (les points ou facteurs de mouvement dépensés par l’unité qui se déplace dans la ligne de vue de ce véhicule) ; en cas de réussite, il passe en mouvement et peut alors changer librement d’arc de tir de véhicule ou de tourelle',
  'screen.defVehicle.smokeHint':
    'Fumée dispersée dans son propre hexagone sur un jet de deux dés inférieur ou égal à son numéro (+1 si équipage protégé) ; ce n’est pas une arme, le véhicule peut encore tirer',
  'screen.vehicleTurn.afterPfph':
    'il ne tire plus dans cette phase et ne se déplace pas pendant ce tour de joueur (C3.22)',
  'screen.vehicleTurn.note': 'sans point de mouvement ; {after}',
  'screen.vehicleTurn.hint':
    'Tourner sans point de mouvement à la fin de la phase, au lieu de tirer ({rule}) ; {after}. Choisissez un sommet d’hexagone sur la carte.',
  'screen.vehicleTurn.bothHint':
    'Tourner la caisse et la tourelle ensemble sans point de mouvement à la fin de la phase, au lieu de tirer ({rule}) ; {after}. Choisissez le sommet d’hexagone de la caisse, puis celui de la tourelle.',
  'screen.vehicleFire.mgs': 'tirer avec les mitrailleuses ({mgs})',
  'screen.vehicleFire.mgsHint':
    'Mitrailleuse de caisse par l’arc de la caisse, mitrailleuse coaxiale par l’arc de la tourelle, mitrailleuse antiaérienne seulement si l’équipage est exposé ; choisissez ensuite la cible. Une cible hors d’un arc fait d’abord tourner la caisse pour la mitrailleuse de caisse (la tourelle tourne avec elle) et la tourelle pour la mitrailleuse coaxiale ; en tir combiné, l’attaque subit le plus mauvais modificateur de changement d’arc de tir ({rule})',
  'screen.vehicleFire.ife':
    'tirer avec l’armement principal en équivalent infanterie + les mitrailleuses ({ma} équiv. inf. {ife} + {mgs})',
  'screen.vehicleFire.ifeHint':
    'Une seule attaque sur la table des tirs d’infanterie avec les puissances de feu additionnées ; la cible doit être dans l’arc de tir de l’armement principal et de chaque mitrailleuse. Choisissez ensuite la cible',
  'screen.vehicleFire.oneMg': 'tirer avec une mitrailleuse…',
  'screen.gunTurn.hintFull':
    'Arc de tir : {spine} · pivoter sans tirer à la fin de cette phase de tir, tant que l’équipage pourrait encore tirer : le canon et l’équipage ont fini de tirer pour cette phase ; en phase de tir d’appui, ils ne peuvent pas se déplacer ce tour de joueur, mais le canon peut encore tirer en phase de tir d’exploitation (C3.22).',
  'screen.motionFacing.vcaHint':
    'Arc de tir du véhicule : {spine} · choisissez un sommet d’hexagone sur la carte (Q/E)',
  'screen.motionFacing.tcaHint':
    'Arc de tir de la tourelle : {spine} · choisissez un sommet d’hexagone sur la carte (A/D)',
  'screen.motionFacing.doneHint': 'Garder cette orientation et revenir au tir défensif initial',
  'screen.motionFacing.hint':
    '{vehicle} est en mouvement et peut maintenant orienter sa caisse et sa tourelle comme il le souhaite ({rule}) : faites un clic droit dessus pour choisir un sommet d’hexagone pour chacune, ou utilisez Q/E pour la caisse et A/D pour la tourelle. En bois ou dans un bâtiment, la première rotation de la caisse impose un test d’enlisement.',
  'screen.routWire.lowCrawl': 'Ramper sous les barbelés',
  'screen.routWire.withLeaders': 'Jet d’un dé de sortie des barbelés, puis déroute avec {leaders}',
  'screen.routWire.alone': 'Jet d’un dé de sortie des barbelés, puis déroute',
  'screen.routWire.lowCrawlHint':
    'Toute la déroute : le résultat du jet d’un dé, dépensé pour passer sous les barbelés, pas plus loin (B26.4)',
  'screen.routWire.hint':
    'Un dé : autant de facteurs de mouvement de déroute pour passer dessous, le reste pour poursuivre la déroute ; au-delà des facteurs restants, l’unité reste bloquée sur les barbelés (B26.41)',
  'screen.routWire.mustHint':
    'Un dé : autant de facteurs de mouvement de déroute pour passer dessous, le reste pour poursuivre la déroute ; au-delà des facteurs restants, l’unité reste bloquée sur les barbelés et est éliminée faute de pouvoir dérouter (B26.41)',
  'screen.routWire.leadersHint':
    'Un dé chacun (le chef aussi, s’il est sur les barbelés) : autant de facteurs de mouvement de déroute pour passer dessous, le reste pour poursuivre la déroute ; au-delà des facteurs restants, blocage sur les barbelés (B26.41 ; le chef déroute avec l’unité, A10.711)',
  'screen.routWire.leadersMustHint':
    'Un dé chacun (le chef aussi, s’il est sur les barbelés) : autant de facteurs de mouvement de déroute pour passer dessous, le reste pour poursuivre la déroute ; au-delà des facteurs restants, blocage sur les barbelés et élimination faute de pouvoir dérouter (B26.41 ; le chef déroute avec l’unité, A10.711)',
  'screen.volBreak.hint':
    'L’unité se démoralise maintenant, avec un marqueur de moral désespéré, afin de dérouter pendant cette phase de déroute ; un chef ainsi démoralisé provoque un test de tâche pour perte de chef (A10.41, A10.62, A10.2)',
  'screen.volBreak.doneHint':
    'Finir l’étape de démoralisation volontaire : les déroutes commencent (A10.41)',
  'screen.prisoner.noRoom': 'Plus de place pour aucun d’entre eux (A20.51)',
  'screen.prisoner.takeHint': 'Accepter la reddition au profit de cette unité (A20.21)',
  'screen.wa.forfeit': 'Renoncer à l’avantage du mur ({unit})',
  'screen.wa.claim': 'Revendiquer l’avantage du mur ({unit})',
  'screen.wa.forfeitHint':
    'Retour au modificateur de terrain de l’hexagone ; l’ennemi d’en face peut alors revendiquer l’avantage (B9.31, B9.322)',
  'screen.wa.claimHint':
    'Le modificateur de terrain du mur contre les tirs à travers son côté d’hexagone, et pas de modificateur de terrain de l’hexagone ; prive l’ennemi d’en face de l’avantage du mur (B9.31, B9.321)',
  'screen.advanceWheel.clickHex': 'Progresser… cliquez sur un hexagone',
  'screen.advanceWheel.clickHexHint':
    'Sélectionner ces unités ; les hexagones verts sont ceux où elles peuvent progresser, cliquez sur l’un d’eux',
  'screen.advanceWheel.clickHexExitHint':
    'Sélectionner ces unités ; les hexagones verts sont ceux où elles peuvent progresser, cliquez sur l’un d’eux (l’hexagone vert au-delà du bord de carte les fait sortir)',
  'screen.advanceWheel.intoPillboxHint': 'Dans la casemate de cet hexagone : un emplacement (A4.7)',
  'screen.advanceWheel.outOfPillboxHint':
    'Hors de la casemate, en s’arrêtant dans son hexagone, même à côté de l’ennemi (B30.6)',
  'screen.advanceWheel.stairsHint':
    'Monter ou descendre l’escalier de cet hexagone : une progression d’un emplacement (A4.7, B23.422)',
  'screen.advanceWheel.bunkerHint': 'Comme si le bunker était une tranchée (B30.8)',
  'screen.advanceWheel.connectionHint': 'Hors de vue, noté en secret (S70, règle spéciale 2)',
  'screen.advanceWheel.caveHint':
    'Sous le pion de grotte : modificateur de terrain +2 (S70, règle spéciale 2)',
  'screen.ccWheel.begin': 'Engager le combat rapproché',
  'screen.ccWheel.beginHint': 'Combattre dans cet hexagone maintenant ; les autres suivent',
  'screen.sw.passHint':
    'Transférer une arme de soutien à une autre unité ici (phase de ralliement ou de progression)',
  'screen.sw.assembleHint':
    'La retourner sur sa face en état de marche : compte comme un usage d’arme de soutien dans cette phase ; elle tire à partir de la phase de tir suivante',
  'screen.sw.destroyHint':
    'Saboter une arme de soutien ou un canon pour que l’ennemi ne puisse pas s’en servir ; compte comme l’usage d’une arme (SK1 4.0 ; canons comme armes de soutien, SK4 1.2.6)',
  'screen.obaCall.hint':
    'Contact sur un jet d’un dé ≤ {contact} ; la salve tombe au début de la phase de tir d’exploitation, peut-être hors cible. L’observateur reçoit le marqueur de tir d’appui. Sa ligne de vue vers l’hexagone est vérifiée à l’appel : sans ligne de vue, la tentative de cette phase est perdue.',
  'screen.obaContact.contact': 'Contact radio ({battery})',
  'screen.obaContact.phone': 'Contact par téléphone de campagne ({battery})',
  'screen.obaContact.maintain': 'Maintenir le contact ({battery})',
  'screen.obaContact.hint':
    'Jet de deux dés ≤ {need}{drm} ; en cas de réussite, un jeton d’accès à la batterie est tiré devant les deux joueurs. Un 12 original met la radio en panne. L’observateur ne peut rien faire d’autre pendant cette phase{noMove} (C1.2, C1.6).',
  'screen.obaContact.hintMission':
    'Jet de deux dés ≤ {need}{drm} ; en cas de réussite, aucun jeton d’accès à la batterie n’est tiré, car la batterie a un coup de réglage ou un tir d’efficacité sur la carte. Un 12 original met la radio en panne. L’observateur ne peut rien faire d’autre pendant cette phase{noMove} (C1.2, C1.21, C1.6).',
  'screen.obaContact.hintPhoneMission':
    'Jet de deux dés ≤ 11{drm} ; en cas de réussite, aucun jeton d’accès à la batterie n’est tiré, car la batterie a un coup de réglage ou un tir d’efficacité sur la carte. Un 12 original élimine le téléphone de campagne. L’observateur ne peut rien faire d’autre pendant cette phase{noMove} (C1.21, C1.23, C1.6).',
  'screen.obaContact.hintPhone':
    'Jet de deux dés ≤ 11{drm} ; en cas de réussite, un jeton d’accès à la batterie est tiré devant les deux joueurs. Un 12 original élimine le téléphone de campagne. L’observateur ne peut rien faire d’autre pendant cette phase{noMove} (C1.23, C1.6).',
  'screen.obaContact.hintOffboard':
    'Le contact est automatique (C1.63) ; un jeton d’accès à la batterie est tiré devant les deux joueurs.',
  'screen.obaContact.noMove': ', ni se déplacer en phase de mouvement',
  'screen.obaContact.drm': ' ({drm} de maintien)',
  'screen.obaContact.plane': 'Avion d’observation : appeler la {battery}',
  'screen.obaContact.hintPlane':
    'Jet de deux dés ≤ {need}{drm} ; en cas de réussite, un jeton d’accès à la batterie est tiré devant les deux joueurs. L’avion doit d’abord repérer une cible (E7.61).',
  'screen.obaContact.ir': 'Contact pour une mission de tir d’obus éclairants ({battery})',
  'screen.obaContact.irHint':
    'Jet de contact aux deux dés ≤ {need}{drm}, en déclarant une mission de tir d’obus éclairants : avec l’accès, l’observateur tire un obus éclairant au lieu d’une demande de tir, trois en tout, un par phase (E1.931).',
  'screen.ir.mortar': 'Tirer un obus éclairant ({mortar})…',
  'screen.ir.mortarHint':
    'Un jet d’utilisation d’un dé ≤ 4, puis son jet pour toucher aux deux dés : choisissez l’hexagone sur la carte, puis sa méthode (E1.931, E1.932).',
  'screen.ir.oba': 'Tirer un obus éclairant…',
  'screen.ir.obaHint':
    'Obus éclairant {n} sur les trois de la mission de tir : choisissez l’hexagone sur la carte, puis sa méthode (E1.931, E1.932).',
  'screen.plane.sight': 'Avion d’observation ({battery})…',
  'screen.plane.sightHint':
    'Un test de tâche de repérage : choisissez son hexagone du bord de carte ami, puis l’hexagone de la zone d’impact prévue (E7.61).',
  'screen.plane.sightHereHint':
    'Un test de tâche de repérage depuis cet hexagone de bord : choisissez l’hexagone de la zone d’impact prévue (E7.61).',
  'screen.planeMistake.hint':
    '{battery} : une attaque par erreur tombe sur l’une des unités les plus proches dans la ligne de vue de l’avion : cliquez sur son hexagone sur la carte, ou choisissez-la ici (E7.62).',
  'screen.obaMission.group': 'Mission de tir ({battery})',
  'screen.obaMission.groupHint':
    'La demande de tir, le coup de réglage et le tir d’efficacité (C1.3-C1.4)',
  'screen.obaMission.choiceHint':
    'Avec un coup de réglage ou un tir d’efficacité sur la carte, l’une de ces options doit être choisie avant que le camp tire ou termine la phase (C1.33, C1.34)',
  'screen.obaMission.mustHint':
    'Il ne voit ni sa hauteur d’explosion ni une unité ennemie connue à côté : corrigez-le ou annulez-le (C1.335)',
  'screen.obaMission.rocketAr': 'Tir d’efficacité de roquettes…',
  'screen.obaMission.rocketArHint':
    'Cliquez sur un hexagone que l’observateur voit : la demande de tir n’est pas vérifiée pour la précision, son erreur est automatique, et un tir d’efficacité 1 tombe là où elle s’arrête, avec la zone d’impact de 19 hexagones du tir de harcèlement à pleine puissance (C1.9)',
  'screen.obaMission.rocketMissions': 'Autres missions de tir',
  'screen.obaMission.rocketMissionsHint':
    'L’artillerie à roquettes ne tire qu’en concentration explosive (C1.9)',
  'screen.obaMission.ar': 'Placer une demande de tir…',
  'screen.obaMission.arHint':
    'Cliquez sur n’importe quel hexagone de la carte. Sa ligne de vue est vérifiée une fois la demande de tir posée ; puis le jet de précision d’un dé (≤ {need}) ou un jet d’erreur aux deux dés, et le coup de réglage tombe. Ses actions d’artillerie hors carte prennent fin pour la phase (C1.3, C1.31, C1.322).',
  'screen.obaMission.leaveSr': 'Laisser le réglage',
  'screen.obaMission.leaveSrHint':
    'Le coup de réglage reste où il est ; la batterie ne fait plus rien pendant cette phase (C1.331).',
  'screen.obaMission.leaveFfe': 'Laisser le tir d’efficacité',
  'screen.obaMission.leaveFfeHint':
    'Le tir d’efficacité reste et est résolu pendant cette phase (C1.334, C1.5).',
  'screen.obaMission.ffeNow': 'Tirer sans contact',
  'screen.obaMission.ffeNowHint':
    'Pas de tentative de contact pendant cette phase : le tir d’efficacité est résolu maintenant, et un contact en cours est perdu (C1.5, C1.22).',
  'screen.obaMission.ffeWaitGroup': 'Tir d’efficacité ({battery})',
  'screen.obaMission.ffeWaitHint':
    'Le tir d’efficacité est résolu au début de cette phase : tentez d’abord le contact, ou tirez-le sans (C1.5, C1.22).',
  'screen.obaMission.correctSr': 'Corriger le réglage…',
  'screen.obaMission.correctSrHint':
    'Cliquez sur un hexagone à 18 hexagones au plus du coup de réglage pour la nouvelle demande de tir ; une erreur dévie d’au plus un hexagone par tranche de trois hexagones de correction (C1.4).',
  'screen.obaMission.correctFfe': 'Corriger le tir d’efficacité…',
  'screen.obaMission.correctFfeHint':
    'Cliquez sur un hexagone à 3 hexagones au plus du tir d’efficacité pour la nouvelle demande de tir (C1.4).',
  'screen.obaMission.correctMistaken': 'Corriger le tir de l’attaque par erreur…',
  'screen.obaMission.correctMistakenHint':
    'Cliquez sur un hexagone à 3 hexagones au plus du tir d’efficacité et plus proche de l’unité sur laquelle il est tombé, ou de la demande de tir d’origine (E7.62, C1.4).',
  'screen.obaMission.movePlane': 'Déplacer l’avion d’observation…',
  'screen.plane.move': 'Déplacer l’avion d’observation ({battery})…',
  'screen.plane.moveHint':
    'Cliquez sur l’hexagone du bord de carte ami depuis lequel il observe : ses vérifications de ligne de vue aérienne se font désormais depuis cet hexagone. Une cible déjà repérée le reste (E7.61).',
  'screen.obaMission.movePlaneHint':
    'Vous contrôlez l’avion pour cette mission de tir : cliquez sur l’hexagone du bord de carte ami du propriétaire depuis lequel il observe ; votre demande de tir de correction a besoin de sa ligne de vue depuis cet hexagone (E7.61, E7.62, C1.3).',
  'screen.obaMission.mistakenHint':
    'Un tir d’efficacité d’attaque par erreur mal placé : il doit être corrigé vers l’unité sur laquelle il est tombé ou vers la demande de tir d’origine avant d’attaquer (E7.62)',
  'screen.obaMission.correctConvertHint':
    'Conversion désignée d’avance : corrigez le coup de réglage (+1 au modificateur de précision de 7 à 12 hexagones, +2 de 13 à 18), puis il devient un tir d’efficacité 1 de la mission de tir annoncée maintenant (C1.332, C1.7).',
  'screen.obaMission.convert': 'Convertir en tir d’efficacité 1',
  'screen.obaMission.convertHint':
    'Le coup de réglage devient un tir d’efficacité 1 dans son hexagone, résolu pendant cette phase ; sa mission de tir est annoncée maintenant (C1.333, C1.5, C1.7).',
  'screen.obaMission.missionHint.he':
    'Concentration explosive : l’hexagone et les six qui l’entourent sont attaqués à la puissance de feu de la batterie (C1.5).',
  'screen.obaMission.missionHint.harass':
    'Tir de harcèlement : 19 hexagones sur la colonne de harcèlement, un tir d’efficacité bleu ; pas de gêne visuelle pour la ligne de vue (C1.72).',
  'screen.obaMission.missionHint.smoke':
    'Fumée : pas d’attaque explosive, un pion de fumée dans chaque hexagone de la zone d’impact, dispersé en phase de tir défensif (C1.71).',
  'screen.obaMission.missionHint.wp':
    'Phosphore : du phosphore blanc dans chaque hexagone de la zone d’impact ; chaque unité vulnérable qui s’y trouve effectue un test de moral normal (C1.71, C3.76).',
  'screen.obaMission.missionHint.barrage':
    'Barrage : neuf hexagones le long de la rangée d’hexagones préenregistrée, sur la colonne de puissance du barrage ; +1 de gêne visuelle ; seulement depuis un hexagone apte au barrage (E12.1, E12.5).',
  'screen.obaMission.missionHint.smokeBarrage':
    'Barrage de fumée : un pion de fumée dans chacun des neuf hexagones du barrage ; seulement depuis un hexagone apte au barrage (E12.6).',
  'screen.obaMission.missionHint.wpBarrage':
    'Barrage au phosphore : du phosphore blanc dans chacun des neuf hexagones du barrage ; seulement depuis un hexagone apte au barrage (E12.6, C1.71).',
  'screen.obaMission.preRegDirect': 'Tir d’efficacité 1 sur un hexagone préenregistré',
  'screen.obaMission.preRegDirectHint':
    'Pas de coup de réglage : la demande de tir placée sur un hexagone préenregistré devient un tir d’efficacité 1 de la mission de tir annoncée ; précis sur un jet d’un dé ≤ 4 (C1.731, C1.732).',
  'screen.obaMission.preRegNone':
    'Il ne reste aucun hexagone préenregistré à cette batterie (C1.73)',
  'screen.obaMission.cancelSr': 'Annuler le réglage',
  'screen.obaMission.cancelSrHint':
    'Le coup de réglage est retiré ; une demande de tir peut être placée de nouveau (C1.336).',
  'screen.obaMission.cancelFfe': 'Annuler le tir d’efficacité',
  'screen.obaMission.cancelFfeHint':
    'Le tir d’efficacité est retiré et la mission de tir prend fin ; il faudra tirer de nouveau pour l’accès à la batterie (C1.337, C1.35).',
  'screen.obaMission.ffeCSr': 'Remplacer l’Eff. C par un réglage',
  'screen.obaMission.ffeCSrHint':
    'Un coup de réglage prend sa place, à laisser ou à corriger (C1.341).',
  'screen.obaMission.ffeCConvert': 'Convertir l’Eff. C en Eff. 1',
  'screen.obaMission.ffeCConvertHint':
    'Un nouveau tir d’efficacité 1 dans son hexagone, de la mission de tir annoncée maintenant (C1.342, C1.7).',
  'screen.obaMission.ffeCRemove': 'Retirer l’Eff. C',
  'screen.obaMission.ffeCRemoveHint':
    'Il est retiré ; une demande de tir peut être placée (C1.343).',
  'screen.obaMission.doneHint':
    'Les actions d’artillerie hors carte de cette batterie et de son observateur sont terminées pour la phase (C1.21, C1.3, C1.322).',
  'screen.obaMission.stopPick': 'Ne plus choisir d’hexagone',
  'screen.obaMission.stopPickHint': 'Rangez la demande de tir pour l’instant (Échap)',
  'screen.obaCancel.hint':
    'La demande de tir de {battery} en {hex} n’est pas dans la ligne de vue de son observateur. Vous pouvez annuler la mission de tir en cours de cette batterie : son coup de réglage ou son tir d’efficacité est retiré et son accès à la batterie est perdu (C1.3).',
  'screen.obaCancel.cancel': 'Annuler la mission de tir',
  'screen.obaPreReg.hint':
    'Avant que l’un ou l’autre camp ne se déploie, cliquez sur la carte les hexagones que connaîtront vos batteries préenregistrées. Ils restent secrets jusqu’à ce qu’une mission de tir en utilise un (C1.73). Cliquez de nouveau sur un hexagone choisi pour le reprendre.',
  'screen.obaPreReg.recordHint': 'Enregistrer ces hexagones, en secret (C1.73)',
  'screen.obaPreReg.recordNotYet':
    'Choisissez d’abord les hexagones préenregistrés de chaque batterie',
  'screen.obaPreReg.barrage': '{hex} : hexagone de barrage ({n} sur 2)',
  'screen.obaPreReg.barrageHint':
    'Rendre cet hexagone apte au barrage : cliquez sur la carte deux hexagones adjacents à lui mais pas l’un à l’autre (E12.2). Cliquez de nouveau pour arrêter.',
  'screen.obaPreReg.barrageRocket':
    'Une batterie d’artillerie à roquettes ne peut servir à aucun type de barrage (E12.1)',
  'screen.obaPreReg.barragePicking':
    'Cliquez deux hexagones adjacents à {hex} mais pas l’un à l’autre : l’alignement de son barrage (E12.2). Tous les hexagones aptes au barrage d’une batterie ont le même alignement.',
  'screen.obaPreReg.barrageNotAdjacent':
    'Un hexagone de barrage est adjacent à l’hexagone préenregistré (E12.2)',
  'screen.obaPreReg.barrageTwo':
    'Deux hexagones de barrage : cliquez d’abord de nouveau sur l’un d’eux pour le retirer (E12.2)',
  'screen.obaPreReg.barrageAdjacentPair':
    'Les deux hexagones de barrage ne peuvent pas être adjacents l’un à l’autre (E12.2)',
  'screen.obaPreReg.barrageHalf':
    'Choisissez le second hexagone de barrage, ou retirez le premier (E12.2)',
  'screen.creepRecord.hint':
    'Avant tout déploiement, enregistrez votre barrage roulant sur la carte, en secret : son hexagone préenregistré, l’alignement de son barrage parallèle au bord par lequel entrent vos unités, son hexagone de visée sur le bord opposé le long d’une rangée d’hexagones de cet hexagone, quand il se corrige et pendant combien de tours de jeu (E12.71).',
  'screen.creepRecord.battery': '{battery} : de {hex} vers {aim}, {turns} tours de jeu',
  'screen.creepRecord.pickHex': 'Hex. préenregistré',
  'screen.creepRecord.pickHexHint':
    'Cliquez l’hexagone sur lequel il tombe d’abord ; l’hexagone de visée passe au plus proche qu’il peut avoir (E12.71)',
  'screen.creepRecord.pickGrain': 'Alignement du barrage',
  'screen.creepRecord.pickGrainHint':
    'Cliquez deux hexagones adjacents à l’hexagone préenregistré, pas l’un à l’autre, sur une ligne parallèle à votre bord d’entrée (E12.2, E12.71)',
  'screen.creepRecord.pickAim': 'Hex. de visée',
  'screen.creepRecord.pickAimHint':
    'Cliquez un hexagone du bord opposé le long d’une rangée d’hexagones ou d’une rangée alternée de l’hexagone préenregistré (E12.71)',
  'screen.creepRecord.pickingHex': 'Cliquez l’hexagone préenregistré sur la carte.',
  'screen.creepRecord.pickingGrain':
    'Cliquez les hexagones de barrage à côté de l’hexagone préenregistré ({n} sur 2).',
  'screen.creepRecord.pickingAim': 'Cliquez l’hexagone de visée sur le bord opposé.',
  'screen.creepRecord.noAim':
    'Aucun hexagone du bord opposé ne se trouve le long d’une rangée d’hexagones de cet hexagone (E12.71)',
  'screen.creepRecord.notParallel':
    'L’alignement de son barrage doit être parallèle au bord par lequel entrent vos unités (E12.71)',
  'screen.creepRecord.modeFfe12': 'Se corrige en tir d’appui et en tir défensif (« Eff. 1-2 »)',
  'screen.creepRecord.modeFfe1': 'Se corrige en tir d’appui seulement (« Eff. 1 »)',
  'screen.creepRecord.modeHint':
    'Basculer entre des corrections dans votre phase de tir d’appui seulement et dans vos phases de tir d’appui et de tir défensif (E12.71, E12.731)',
  'screen.creepRecord.turns': '{n} tours de jeu',
  'screen.creepRecord.turnsHint':
    'Les tours de jeu pendant lesquels il est utilisé, tours préliminaires compris (E12.71, E12.76)',
  'screen.creepRecord.turnsMin': 'Il est utilisé pendant au moins un tour de jeu (E12.71)',
  'screen.creepRecord.turnsMax': 'Pas plus de tours de jeu que n’en compte le scénario',
  'screen.creepRecord.recordHint': 'Enregistrer le barrage roulant, en secret (E12.71)',
  'screen.creepCorrect.hint':
    '{battery} se corrige de deux hexagones le long de sa rangée d’hexagones vers son hexagone de visée ; deux hexagones conviennent : cliquez-en un sur la carte (E12.74).',
  'screen.chit.dropHint': 'Le laisser dans cet hexagone',
  'screen.chit.destroyHint':
    'Mettre hors d’usage pour que l’ennemi ne puisse pas s’en servir ; compte comme l’utilisation d’une arme (SK1 4.0 ; les canons comme les armes de soutien, SK4 1.2.6)',
  'screen.chit.selfRallyMustHint':
    'Un commissaire politique démoralisé doit toujours tenter l’autoralliement : s’il n’est pas tenté, le jet est fait à la fin de votre phase de ralliement (A25.221)',
  'screen.pointPick.text':
    '{hex} : tracez la ligne de vue jusqu’au centre de l’hexagone ou à un coin numéroté (A4.34)',
  'screen.pointPick.centre': 'Centre de l’hexagone',
  'screen.czSettings.title': 'Dissimulation',
  'screen.czSettings.askHelp':
    'Désactivé (« Ne pas demander ») : vos ordres permanents, réglés sur la roue de chaque pile, répondent aux choix qui se posent à vos « ? » et à vos unités cachées pendant que l’adversaire attend, et votre tireur d’élite utilise chaque jet d’un dé effectif au lieu d’y renoncer pour se repositionner (A14.2). Activé : la question vous est posée, sur la carte. Un test de tireur d’élite après une attaque du tireur d’élite ennemi (A14.4) est demandé dans les deux modes ; sans réponse, il n’a pas lieu. Dans tous les cas, l’adversaire attend les mêmes quelques secondes : l’attente ne révèle rien (A12.1, note 18).',
  'screen.czSettings.searchCasualty': 'Lancer le jet d’un dé de pertes de fouille',
  'screen.czSettings.searchCasualtyHelp':
    'Votre ordre permanent quand l’ennemi fouille ou nettoie là où vous avez droit à un jet d’un dé de pertes de fouille : activé, il est fait ; désactivé, il ne l’est pas (A12.154 : il est facultatif). La fenêtre s’ouvre dans les deux cas : l’adversaire n’en apprend donc rien.',
  'screen.wreckAsk.text':
    'Chaque camp ne peut avoir qu’un seul véhicule par hexagone à la fin de la phase de mouvement. L’un de ceux-ci doit être retourné côté épave (SK4 3.3.2).',
  'screen.wreckAsk.moveOnText': 'Ou faites sortir de l’hexagone celui qui n’a pas encore bougé.',
  'screen.blaze.text':
    'L’infanterie qui se trouve dans un incendie doit en sortir avant la fin de cette phase de déroute, sinon elle est éliminée (B25.4). Les unités clouées et les unités en mêlée ne peuvent pas partir.',
  'screen.blaze.stay': 'Rester (éliminé à la fin de la phase de déroute)',
  'screen.deploySplit.text':
    'Les possessions d’un groupe de combat sont librement réparties entre ses demi-groupes quand il se déploie (A1.31). Choisissez le demi-groupe qui reçoit chaque arme ; cela ne s’applique que si le test de tâche normal est réussi.',
  'screen.deploySplit.first': 'Demi-groupe 1',
  'screen.deploySplit.second': 'Demi-groupe 2',
  'screen.deploySplit.roll': 'Lancer le test de tâche normal',
  'screen.fortConfirm.kicker': 'Mise en place',
  'screen.panel.czAnswerOnMap':
    '{title}. Répondez sur la carte en {hex} : ses choix se trouvent sur l’hexagone, entouré d’ambre.',
  'screen.panel.theirTrayHint':
    'Ce qu’il reste à poser à l’adversaire. Un pion déjà placé est estompé et indique son hexagone.',
  'screen.panel.theirFortifyLocations':
    'L’adversaire choisit ses emplacements fortifiés avant de mettre en place ses unités. Le choix est secret : rien de ce qu’il choisit n’apparaît ici, et une fortification n’est révélée que lorsqu’elle entre en jeu.',
  'screen.panel.nowMoving':
    'En mouvement : {units} en {hex}, restés là quand la pile s’est séparée, avec les facteurs de mouvement qu’il leur reste ({rule}). Cliquez sur un hexagone pour les faire avancer ; terminer le mouvement les arrête pour cette phase.',
  'screen.panel.goingOn':
    'Seuls {units} continuent : le prochain pas les emmène, et {waiting} attendent en {hex} pour se déplacer ensuite avec leurs facteurs de mouvement restants ({rule}). Cochez toutes les unités pour garder la pile groupée.',
  'screen.hwDraft.hint':
    '{leader} mène. Cliquez sur vos hexagones sur la carte pour cocher leurs unités (une chaîne d’au moins trois hexagones adjacents, deux pions de plusieurs hommes par hexagone en moyenne), sur un hexagone ennemi pour la cible (une unité doit la voir à 8 hexagones ou moins), puis sur un pion de direction de vague humaine pour l’alignement des hexagones. Déclarez-la sur la roue du chef (A25.23, A25.231).',
  'screen.hwDraft.mmc': {
    one: 'Pions de plusieurs hommes : {mmc} dans {count} hexagone (moyenne {average}).',
    other: 'Pions de plusieurs hommes : {mmc} dans {count} hexagones (moyenne {average}).',
  },
  'screen.hwDraft.grainChosen': {
    one: 'Alignement des hexagones : choisi ({count} candidat).',
    other: 'Alignement des hexagones : choisi ({count} candidats).',
  },
  'screen.hwDraft.grainDrawn': {
    one: 'Alignement des hexagones : {count} candidat tracé sur la carte.',
    other: 'Alignement des hexagones : {count} candidats tracés sur la carte.',
  },
  'screen.hwDraft.noGrain': 'Alignement des hexagones : aucun pour l’instant.',
  'screen.hwImpulse.hint':
    'Vers {hex}. Chaque unité de la vague humaine fait une seule chose par impulsion : les emplacements verts sont vers l’avant, les orange sont des emplacements latéraux occupés par une unité ennemie, un anneau rouge marque celui où elle doit entrer (A25.233) ; les actions dans l’hexagone (monter ou descendre, barbelés, retranchement) et l’abandon d’une arme de soutien sont sur sa roue. Une unité qui n’a qu’une option se déplace seule. Ensuite, le défenseur peut tirer sur chaque emplacement de la vague humaine (D14.32).',
  'screen.hwImpulse.progressNow':
    '{done} sur {total} terminées pendant cette impulsion ; maintenant {unit} (cliquez sur un autre hexagone de la vague humaine pour choisir une autre unité).',
  'screen.hwImpulse.mfLeft': '{mf} mouv. restants',
  'screen.banzaiDraft.clickTarget': 'Cliquez sur l’hexagone ennemi visé par la charge',
  'screen.banzaiDraft.hint':
    '{leader} mène. Cible : {hex}. Cochez les unités qui chargent, ou cliquez sur leurs hexagones sur la carte : une chaîne d’infanterie japonaise adjacente, en bon ordre et qui n’a pas bougé. Une seule d’entre elles doit voir la cible à 8 hexagones ou moins (SK4 8.1.8.6).',
  'screen.banzaiDraft.hintNoTarget':
    '{leader} mène. Cible : cliquez sur un hexagone ennemi sur la carte. Cochez les unités qui chargent, ou cliquez sur leurs hexagones sur la carte : une chaîne d’infanterie japonaise adjacente, en bon ordre et qui n’a pas bougé. Une seule d’entre elles doit voir la cible à 8 hexagones ou moins (SK4 8.1.8.6).',
  'screen.banzaiImpulse.hint':
    'Cible {hex}. Chaque unité avance d’un hexagone pendant cette impulsion (vers la cible, dans un hexagone ennemi qui n’en est pas plus éloigné, ou à côté d’elle) ; une unité qui a bougé attend les autres, puis l’ennemi peut tirer sur chaque hexagone Banzai avant l’impulsion suivante. {moved} sur {total} ont bougé. Cliquez sur un hexagone vert pour déplacer {unit}, ou sur un hexagone Banzai pour choisir une autre unité.',
  'screen.banzaiImpulse.hintNext':
    'Cible {hex}. Chaque unité avance d’un hexagone pendant cette impulsion (vers la cible, dans un hexagone ennemi qui n’en est pas plus éloigné, ou à côté d’elle) ; une unité qui a bougé attend les autres, puis l’ennemi peut tirer sur chaque hexagone Banzai avant l’impulsion suivante. {moved} sur {total} ont bougé. Cliquez sur un hexagone vert pour déplacer l’unité suivante, ou sur un hexagone Banzai pour choisir une autre unité.',
  'screen.banzaiImpulse.mf': '{spent}/{allowance} mouv.',
  'screen.onceDr.rule':
    'Tour de jeu {turn} : le jet d’un dé doit être < {turn}. Il ne peut être fait qu’une fois par partie ; ne pas le faire maintenant le réserve pour un tour ultérieur.',
  'screen.onceDr.roll': 'Lancer le dé',
  'screen.leaderPtc.hint':
    '{leader} : jet de deux dés +1 contre son moral ; au-dessus, il est cloué pour ce tour de joueur.',
  'screen.leaderPtc.take': 'Faire le test de fixation (+1)',
  'screen.acq.hint':
    'Les unités que {gun} avait acquises se sont séparées. Gardez le marqueur de cible acquise sur l’une d’elles ({rule}) : cliquez sur un hexagone orange, ou choisissez ici. Les autres ne sont plus acquises.',
  'screen.czRtph.hint': {
    one: 'Avant le pas de déroute ennemi : {units} voit une unité ennemie démoralisée. Une unité dissimulée est ignorée pendant la phase de déroute (SK4 8.3.4) : retirez le « ? » maintenant pour devenir une unité ennemie connue (moral désespéré, déroutes forcées, interdiction), ou gardez-le.',
    other:
      'Avant le pas de déroute ennemi : {units} voient une unité ennemie démoralisée. Une unité dissimulée est ignorée pendant la phase de déroute (SK4 8.3.4) : retirez le « ? » maintenant pour devenir une unité ennemie connue (moral désespéré, déroutes forcées, interdiction), ou gardez-le.',
  },
  'screen.czRtph.keep': 'Garder la dissimulation',
  'screen.fortifyPanel.stepLocations':
    'Étape 1 de la mise en place : choisissez d’abord les emplacements fortifiés.',
  'screen.fortifyPanel.stepBuildings':
    'Étape 1 de la mise en place : choisissez d’abord les bâtiments fortifiés.',
  'screen.fortifyPanel.locHowTo':
    'Cliquez sur un hexagone de bâtiment vert pour fortifier son niveau du sol (orange), une deuxième fois pour ajouter le niveau 1 (violet, si la maison en a un : le niveau du sol d’abord, B23.912), une troisième fois pour l’effacer.',
  'screen.fortifyPanel.exactly': {
    one: 'Exactement {count} emplacement ; choix : {chosen}.',
    other: 'Exactement {count} emplacements ; choix : {chosen}.',
  },
  'screen.fortifyPanel.upTo': {
    one: 'Jusqu’à {count} emplacement ; choix : {chosen}.',
    other: 'Jusqu’à {count} emplacements ; choix : {chosen}.',
  },
  'screen.fortifyPanel.noLoc': 'Aucun emplacement choisi pour l’instant',
  'screen.taskDialog.declare': 'Déclarer (tâche exclusive)',
  'screen.kindleDialog.need': '2 dés ≥ {need}',
  'screen.kindleDialog.needDrm': '2 dés ≥ {need} ({drms})',
  'screen.kindleDialog.molHint':
    'Un test de cocktail Molotov d’abord : s’il est réussi, +2 à ce jet de deux dés de mise à feu ; s’il échoue, la tentative continue sans modificateur ; aucun risque de démoralisation (A22.613)',
  'screen.kindleDialog.withMol': 'avec un cocktail Molotov',
  'screen.kindleDialog.director':
    '{leader} dirige (test de tâche normal d’abord ; son modificateur est inversé).',
  'screen.kindleDialog.prepFire':
    'Chaque unité cochée reçoit le marqueur de tir d’appui quel que soit le résultat ; toutes les tentatives ici sont désignées dès maintenant (B25.11).',
  'screen.entrenchDialog.terrainRoom': {
    one: '{title} : {terrain}, {name} sur place (place pour {count} groupe de combat de plus).',
    other: '{title} : {terrain}, {name} sur place (place pour {count} groupes de combat de plus).',
  },
  'screen.entrenchDialog.dig':
    'Un jet final ≤ 5 aux deux dés creuse un trou d’homme 1S et y place le creuseur.',
  'screen.entrenchDialog.digGrow':
    'Un jet final ≤ 5 aux deux dés creuse un trou d’homme 1S (en agrandissant celui-ci d’une taille) et y place le creuseur.',
  'screen.entrenchDialog.director':
    '{leader} dirige chaque jet de deux dés ici, est en tâche exclusive et s’y abrite avec les autres.',
  'screen.entrenchDialog.ti':
    'Chaque unité cochée est en tâche exclusive pour le tour de joueur quel que soit le résultat (B27.11, A4.8).',
  'screen.entrenchDialog.need': '2 dés ≤ {need}',
  'screen.entrenchDialog.needDrm': '2 dés ≤ {need} ({drms})',
  'screen.entrenchDialog.directs':
    'dirige : {drm} à chaque jet de deux dés ici ; tâche exclusive, dans le trou d’homme avec les autres (B27.11)',
  'screen.douse.hint':
    '{title} : jet de deux dés de déblaiement {drm} · ≤ 2 éteint · 3–6 gêne ce tour de joueur. Les unités sont en tâche exclusive pour le tour de joueur ; le jet est fait aussitôt, sans dépenser de facteur de mouvement, donc aucun tir ne peut l’intercepter ; un échec rapporte un marqueur de travaux (B24.72, B24.8).',
  'screen.douse.hintDrms':
    '{title} : jet de deux dés de déblaiement {drm} ({drms}) · ≤ 2 éteint · 3–6 gêne ce tour de joueur. Les unités sont en tâche exclusive pour le tour de joueur ; le jet est fait aussitôt, sans dépenser de facteur de mouvement, donc aucun tir ne peut l’intercepter ; un échec rapporte un marqueur de travaux (B24.72, B24.8).',
  'screen.douse.foughtHint':
    'Chaque unité ici a déjà combattu ces flammes, ou aucune ne peut les combattre (B24.72)',
  'screen.clearance.hexside': 'côté d’hexagone {k}',
  'screen.clearance.setDc': 'Déblaiement de la charge posée en {loc}',
  'screen.clearance.die':
    '{title} : jet final ≤ 2 aux deux dés à la fin de la phase de combat rapproché · modificateur {drm}, soit un jet de {max} ou moins.',
  'screen.clearance.dieDrms':
    '{title} : jet final ≤ 2 aux deux dés à la fin de la phase de combat rapproché · modificateur {drm} ({drms}), soit un jet de {max} ou moins.',
  'screen.clearance.ti':
    'Chaque unité cochée est en tâche exclusive pour le tour de joueur (A4.8) ; un échec rapporte un marqueur de travaux ({rule}, B24.8).',
  'screen.clearance.tiMines':
    'Chaque unité cochée est en tâche exclusive pour le tour de joueur (A4.8) ; un 12 original (11 ou 12 pour des unités inexpérimentées) inflige une réduction à chaque démineur ; un succès place un passage frayé : l’entrée par ses côtés d’hexagone coûte le double des facteurs de mouvement, à l’abri des attaques, et une fois chaque côté d’hexagone franchi, les mines disparaissent ; un échec rapporte un marqueur de travaux ({rule}, B24.8).',
  'screen.clearance.tiHazardous':
    'Chaque unité cochée est en tâche exclusive pour le tour de joueur (A4.8) ; c’est un mouvement hasardeux jusqu’au jet de deux dés : -2 aux attaques contre elles, sans les modificateurs de tir sur mouvement à découvert et hors assaut (A4.62) ; un échec rapporte un marqueur de travaux ({rule}, B24.8).',
  'screen.clearance.tiRubble':
    'Chaque unité cochée est en tâche exclusive pour le tour de joueur (A4.8) ; c’est un mouvement hasardeux jusqu’au jet de deux dés : -2 aux attaques contre elles, sans les modificateurs de tir sur mouvement à découvert et hors assaut (A4.62) ; elles dépensent tous leurs facteurs de mouvement dans l’hexagone, et un succès place un passage frayé : l’entrée par ses deux côtés d’hexagone se fait au coût d’avant les décombres ; un échec rapporte un marqueur de travaux ({rule}, B24.8).',
  'screen.clearance.trailAcross': 'Passage frayé à travers',
  'screen.clearance.hero': 'participe : -1 héros (A15.24)',
  'screen.hdChoice.hint':
    '{firer} tire sur {vehicle}. {label}. Prendre le défilement de caisse, ou plutôt le modificateur de terrain {terrain} (+{tem} au jet pour toucher, tout coup au but compte) ? (B9.36, D4.2)',
  'screen.hdChoice.inHex': 'de l’hexagone',
  'screen.hdChoice.inHexCap': 'de l’hexagone',
  'screen.hdChoice.hdHint':
    'Seul un coup sur la tourelle compte ; pas de modificateur de terrain du cas Q, pas d’avantage d’élévation (D4.2, D4.22)',
  'screen.hdChoice.temHint':
    'Le modificateur de terrain de l’hexagone comme modificateur au jet pour toucher (cas Q) ; un coup sur la caisse compte aussi (B9.36, D4.2)',
  'screen.hdChoice.tem': 'Terrain {terrain} +{tem}',
  'screen.hdChoice.temNeed': 'Terrain {terrain} +{tem} (touche sur {need} ou moins)',
  'screen.gunDuel.hint':
    '{firer} déclare un tir sur {vehicle} (modificateur de duel {drm}). Répondre par un duel de canons contre le tireur ? Le modificateur de duel le plus bas tire en premier ; en cas d’égalité, on départage aux dés, les deux jets pour toucher étant faits d’abord (C2.2401).',
  'screen.gunDuel.hintAgain':
    '{firer} déclare un autre tir sur {vehicle} (modificateur de duel {drm}, sa cadence de tir comptée). Répondre par un autre duel de canons ? La cadence de tir imprimée de chaque camp compte comme un modificateur négatif (C2.2401).',
  'screen.gunDuel.declareFirst': 'Duel de canons, {ammo} ({drm}) : tirer en premier',
  'screen.gunDuel.declareSecond': 'Duel de canons, {ammo} ({drm}) : tirer après lui',
  'screen.gunDuel.declareDrOff': 'Duel de canons, {ammo} ({drm}) : départage aux dés',
  'screen.gunDuel.declareHint':
    'Tir après déplacement sur le tireur sans changement d’arc de tir ; le tir qui part en second est annulé si son tireur est d’abord éliminé, démoralisé, secoué ou en état de choc (C2.2401)',
  'screen.gunDuel.declareMgFirst': 'Duel de canons, {mgs} ({drm}) : tirer en premier',
  'screen.gunDuel.declareMgSecond': 'Duel de canons, {mgs} ({drm}) : tirer après lui',
  'screen.gunDuel.declareMgDrOff': 'Duel de canons, {mgs} ({drm}) : départage aux dés',
  'screen.gunDuel.attackPf': 'Panzerfaust ({unit})',
  'screen.gunDuel.bffFirst': 'Duel de canons, {attack} ({drm}) : tirer en premier',
  'screen.gunDuel.bffDrOff': 'Duel de canons, {attack} ({drm}) : départage aux dés',
  'screen.gunDuel.declareBffHint':
    'Tir défensif initial sur le véhicule avant qu’il ne dépense le moindre point de mouvement ; le tir qui part en second est annulé si son tireur est d’abord éliminé, démoralisé, secoué ou en état de choc (C5.33, C2.2401)',
  'screen.gunDuel.declineBffHint': 'Le tir après déplacement du véhicule est résolu maintenant',
  'screen.gunDuel.decline': 'Pas de duel de canons',
  'screen.gunDuel.declineHint':
    'Le tir défensif initial est résolu maintenant ; le véhicule pourra encore tirer plus tard pendant son mouvement',
  'screen.multipleHit.hintRoll':
    '{weapon} a touché {target} sur des doubles originaux : deux coups au but (C3.8). Lancer le second jet de deux dés sur la table des tirs d’infanterie et utiliser l’un ou l’autre, ou garder le premier ? Un jet égal au numéro d’activation du tireur d’élite ennemi active celui-ci même s’il n’est pas utilisé (A14.1).',
  'screen.multipleHit.hintPick':
    '{weapon} a touché {target} sur des doubles originaux : deux coups au but (C3.8). Quel jet d’effets le tir utilise-t-il ?',
  'screen.multipleHit.roll': 'Lancer le second jet',
  'screen.multipleHit.rollHint':
    'Lancer un second jet de deux dés sur la table des tirs d’infanterie, puis utiliser l’un ou l’autre (C3.8)',
  'screen.multipleHit.keepHint':
    'Utiliser le premier jet sur la table des tirs d’infanterie sans en lancer de second (questions-réponses sur A14.1 et C3.8)',
  'screen.multipleHit.optionVtt': '2 dés {dr}, {location} {facing}, destruction {tk} : {result}',
  'screen.multipleHit.optionItt': '2 dés {dr} : {result}',
  'screen.multipleHit.tk.shock': 'Choc',
  'screen.multipleHit.tk.possibleShock': 'Choc possible',
  'screen.multipleHit.tk.stun': 'Secoué',
  'screen.waRph.hintAttacker':
    'Fin de la phase de ralliement : revendiquez ou abandonnez l’avantage du mur depuis le menu d’hexagone de vos unités voisines d’un barrage routier, puis continuez (l’ATTAQUANT d’abord, puis le DÉFENSEUR ; B9.322).',
  'screen.waRph.hintDefender':
    'Fin de la phase de ralliement : revendiquez ou abandonnez l’avantage du mur depuis le menu d’hexagone de vos unités voisines d’un barrage routier, puis continuez (le DÉFENSEUR, après l’ATTAQUANT ; B9.322).',
  'screen.waRph.done': 'Avantage du mur terminé',
  'screen.ovrEvade.hint':
    'Le {smc} en {hex} subit un écrasement par {units} : rester et combattre (combat rapproché aussitôt après le tir initial), ou s’esquiver, à l’abri des tirs, vers un hexagone choisi par l’ATTAQUANT (A4.151).',
  'screen.czOvr.hint':
    'La détection n’a révélé qu’un {who} en {hex} : ouvrez son menu d’hexagone pour l’écraser ou revenir en arrière (A12.15).',
  'screen.ovrPlace.hint': 'Placez le {smc} dans l’un des hexagones orange (A4.151).',
  'screen.tpbf.fallback': 'Tir à bout portant triple obligatoire (A8.312)',
  'screen.tpbf.fireSw': 'Tirer avec toutes les armes de soutien ({sw})',
  'screen.tpbf.rule':
    'Les unités de l’emplacement où l’on est entré doivent tirer d’abord (A8.312) : aucun autre tir initial, et impossible de passer, tant qu’elles ne l’ont pas fait.',
  'screen.wireDrop.hint':
    '{unit} a obtenu {dr} à son jet d’un dé de sortie des barbelés avec {mf} facteurs de mouvement restants. Laissez des armes de soutien sur les barbelés pour libérer des facteurs de mouvement, ou gardez-les : l’unité reste alors accrochée sur les barbelés pour cette phase de mouvement (B26.4).',
  'screen.breach.hintUnknown':
    'Si {hex} est un emplacement de bâtiment fortifié, le résultat d’élimination directe y fait une brèche : la ligne de tir longeait un sommet d’hexagone, choisissez donc lequel de ses deux côtés d’hexagone serait percé (B23.9221). Qu’il le soit ou non reste secret jusqu’à sa révélation (B23.911).',
  'screen.breach.hint':
    'Le résultat d’élimination directe en {hex} fait une brèche dans l’emplacement de bâtiment fortifié : la ligne de tir longeait un sommet d’hexagone, choisissez donc lequel de ses deux côtés d’hexagone est percé (B23.9221).',
  'screen.setupTray.setupHint':
    'Sélectionnez des pions dans le bandeau ou la fiche de la pile, puis cliquez sur un hexagone vert, ou glissez-les-y. Prendre une unité prend aussi ses armes. Décochez l’unité pour ne déplacer que ses armes. Cliquez plusieurs fois sur une pile pour passer d’un pion à l’autre. Ramenez ici un pion placé pour le retirer. Échap annule la sélection.',
  'screen.setupTray.setupGunHint':
    'Sélectionnez des pions dans le bandeau ou la fiche de la pile, puis cliquez sur un hexagone vert, ou glissez-les-y. Prendre une unité prend aussi ses armes. Décochez l’unité pour ne déplacer que ses armes. Cliquez plusieurs fois sur une pile pour passer d’un pion à l’autre. Ramenez ici un pion placé pour le retirer. Échap annule la sélection. Prendre un canon sélectionne aussi son équipage ; décochez l’un ou l’autre pour les séparer. Cliquez sur l’anneau autour d’un canon posé pour fixer son arc de tir.',
  'screen.setupTray.appearHint':
    'Mettez en place dans un hexagone vert chaque unité qui apparaît ce tour : les hexagones de la carte que nomme la fiche du scénario (elle y apparaît, sans bord d’entrée). Une arme va dans un hexagone avec une unité de son groupe, qui la porte alors.',
  'screen.setupTray.appearSome':
    'Les unités qui apparaissent sur la carte vont dans les hexagones verts que nomme la fiche du scénario.',
  'screen.setupTray.enterHint':
    'Mettez en place tout ce qui entre ce tour dans les hexagones hors carte le long de son bord d’entrée (en vert). Ces unités entrent de là pendant la phase de mouvement, dans les hexagones de la carte que la fiche du scénario autorise (en bleu là où elle les nomme). Une arme va dans un hexagone avec une unité de son groupe, qui la porte alors.',
  'screen.setupTray.reserve':
    'pions de plusieurs hommes (jusqu’à {mmc}), pions d’un seul homme (jusqu’à {smc}) et armes de soutien (jusqu’à {sw}) peuvent rester ici sans être placés ; ils entrent au tour {turn} par le bord {edges}.',
  'screen.setupTray.reserveLabel':
    '{label} : pions de plusieurs hommes (jusqu’à {mmc}), pions d’un seul homme (jusqu’à {smc}) et armes de soutien (jusqu’à {sw}) peuvent rester ici sans être placés ; ils entrent au tour {turn} par le bord {edges}.',
  'screen.setDcSetup.chooseDetonator':
    'Choisissez le détonateur de chaque charge posée : « Détonateur… », puis une poignée sur la carte',
  'screen.setDcSetup.chooseDetonatorPlace':
    'Choisissez le détonateur de chaque charge posée : « Détonateur… », puis une poignée sur la carte (placez d’abord l’unité : les poignées sont sur votre infanterie placée)',
  'screen.setDcSetup.title': 'Charge posée',
  'screen.setDcSetup.hint':
    '{title} ({rule} : jusqu’à {count}) : une charge de démolition posée avant le jeu dans un emplacement de votre zone de mise en place, que l’unité désignée fait sauter à partir du tour 1, à 2–6 hexagones et en ligne de vue, sur un test de tâche normal : puissance de feu 36 à -3, sans modificateur de terrain (A23.7, A23.71).',
  'screen.setDcSetup.hintHidden':
    '{title} ({rule} : jusqu’à {count}, chacune cachée si vous le souhaitez) : une charge de démolition posée avant le jeu dans un emplacement de votre zone de mise en place, que l’unité désignée fait sauter à partir du tour 1, à 2–6 hexagones et en ligne de vue, sur un test de tâche normal : puissance de feu 36 à -3, sans modificateur de terrain (A23.7, A23.71). Une charge cachée n’est vue de personne d’autre tant qu’elle n’a pas été fouillée ou qu’elle n’a pas sauté (A23.72).',
  'screen.setDcSetup.unitDc': 'Charge de démolition de {unit}',
  'screen.setDcSetup.dc': 'Ch. démol.',
  'screen.setDcSetup.setHint':
    'Cliquez ensuite sur un hexagone vert : la charge va dans son emplacement au niveau du sol (sa roue la déplace dans un autre emplacement de l’hexagone)',
  'screen.setDcSetup.clickHex': 'Cliquez sur un hexagone vert…',
  'screen.setDcSetup.set': 'Poser cette charge',
  'screen.setDcSetup.sendHint':
    'Envoyer maintenant les charges posées et leurs détonateurs ; les unités suivront à la confirmation de la mise en place',
  'screen.setDcSetup.send': 'Poser la charge',
  'screen.setupDeploy.refused': 'Déployer des groupes de combat : {why}',
  'screen.setupDeploy.quota':
    'Déployer des groupes de combat ({rule} : jusqu’à {max} sur {total}, gratuitement, sans chef ni test de tâche ; {used} scindés). Un groupe garde son hexagone et ses armes dans sa première moitié ; la seconde rejoint le bandeau ; chacune peut ensuite recevoir les armes de l’autre. « Défaire » annule une scission.',
  'screen.setupDeploy.aslHint': 'Remplacer ce groupe de combat par deux demi-groupes (A2.9)',
  'screen.setupDeploy.asl': 'Déployer en 2 demi-groupes',
  'screen.setupDeploy.rule':
    '{rule} : vous pouvez scinder jusqu’à {max} groupes de combat en deux demi-groupes chacun lors de la mise en place ({used} sur {total} scindés). Un groupe garde son hexagone et ses armes dans sa première moitié ; la seconde rejoint le bandeau. « Défaire » annule une scission.',
  'screen.setupDeploy.usmc':
    'SK4 8.4 : un 7-6-8 de l’U.S. Marine Corps en bon ordre peut se déployer en deux demi-groupes 3-4-8 lors de sa mise en place. Le groupe de combat garde son hexagone et ses armes dans sa première moitié ; la seconde rejoint le bandeau. « Défaire » annule une scission.',
  'screen.setupDeploy.skHint': 'Remplacer ce groupe de combat par deux demi-groupes',
  'screen.setupDeploy.sk': 'scinder en 2 demi-groupes',
  'screen.caFacing.hint':
    'Orientation de {unit} en {hex} : cliquez sur un segment de l’anneau autour de son hexagone pour orienter son arc de tir le long de ce sommet d’hexagone (pointez-en un pour voir l’aperçu de l’arc).',
  'screen.caFacing.turret':
    'Orientation de la tourelle de {unit} en {hex} : cliquez sur un segment de l’anneau autour de son hexagone pour orienter l’arc de tir de sa tourelle le long de ce sommet d’hexagone (pointez-en un pour voir l’aperçu de l’arc).',
  'screen.hiddenSetup.forces':
    '{rule} : {groups} se mettent en place cachés : le moteur les garde, eux et leurs armes, hors de la carte de l’ennemi jusqu’à ce qu’ils tirent ou bougent, ou qu’une unité ennemie entre ou tente d’entrer dans leur hexagone (ou les voie en terrain dégagé).',
  'screen.hiddenSetup.forcesTerrain':
    '{rule} : {groups} se mettent en place cachés partout où ils sont placés en terrain de dissimulation (jungle, bambou, kunai, palmiers, huttes), à découvert ailleurs : le moteur les garde, eux et leurs armes, hors de la carte de l’ennemi jusqu’à ce qu’ils tirent ou bougent, ou qu’une unité ennemie entre ou tente d’entrer dans leur hexagone (ou les voie en terrain dégagé).',
  'screen.hiddenSetup.quota':
    'jusqu’à {se} de pions de plusieurs hommes ({used} utilisés ; leurs chefs avec eux, les canons en placement initial caché gratuitement) peuvent se mettre en place cachés :',
  'screen.hiddenSetup.se': {
    one: '{count} équivalent groupe',
    other: '{count} équivalents groupe',
  },
  'screen.hiddenSetup.byDefaultOutside':
    'les unités placées hors terrain dégagé se mettent en place cachées avec leurs armes, hors de la carte de l’ennemi jusqu’à ce qu’elles tirent ou bougent ou qu’une unité ennemie les trouve. Faites un clic droit sur une pile et choisissez {label} pour la révéler.',
  'screen.hiddenSetup.onRequestOutside':
    'faites un clic droit sur une pile hors terrain dégagé et choisissez {label} pour la garder, avec ses armes, hors de la carte jusqu’à ce qu’elle tire ou bouge ou qu’une unité ennemie la trouve.',
  'screen.concealSetup.asl':
    'Dissimulation (A12.12) : votre ordre de bataille compte {counters} ({used} utilisés), à placer dans un terrain indiqué en rouge sur la table des terrains (un hexagone de route forestière ou de route en verger pour un véhicule, A12.2) : faites un clic droit sur une pile à cet endroit et choisissez {label}, ou ajoutez des piles de leurres (A12.11).',
  'screen.concealSetup.sk':
    'Dissimulation (SK4 8.3) : votre ordre de bataille compte {counters} ({used} utilisés), un par pile mise en place en terrain de dissimulation (jungle, palmiers, kunai, bambou, huttes, bâtiments) : faites un clic droit sur une pile à cet endroit et choisissez {label}.',
  'screen.dcPending.title': 'Pose de charge de démolition :',
  'screen.dcPending.into': '{placer} pose une charge de démolition dans {loc}.',
  'screen.dcPending.intoVehicle':
    '{placer} pose une charge de démolition dans {loc} contre {vehicle}.',
  'screen.dcPending.breach':
    '{placer} pose une charge de démolition pour percer {hex} depuis {loc}.',
  'screen.dcPending.breachVehicle':
    '{placer} pose une charge de démolition pour percer {hex} depuis {loc} contre {vehicle}.',
  'screen.dcPending.rule':
    'Elle n’est posée que si le poseur n’est toujours ni démoralisé ni cloué une fois votre tir défensif initial terminé ({rule}) : tirez sur lui maintenant pour l’en empêcher.',
  'screen.fireLane.hint':
    'Placez la ligne de tir rasant de {mg} : pointez un hexagone cerclé sur un alignement éclairé pour voir sa puissance de feu, cliquez pour le choisir (G/D choisit le côté d’un alignement alterné des hexagones), puis ✓ PLACER sur la carte. Un clic droit ou Échap l’abandonne (A9.22, A9.221).',
  'screen.rofResidual.hint':
    '{weapons} a conservé sa cadence de tir et il n’y a plus rien à viser en {hex}. Gardez la cadence de tir (l’arme reste sans marqueur et peut tirer à nouveau cette phase), ou renoncez-y pour laisser la puissance de feu résiduelle de l’attaque à la prochaine unité qui entre ({rule}).',
  'screen.rofResidual.hintYours':
    'Votre arme a conservé sa cadence de tir et il n’y a plus rien à viser en {hex}. Gardez la cadence de tir (l’arme reste sans marqueur et peut tirer à nouveau cette phase), ou renoncez-y pour laisser la puissance de feu résiduelle de l’attaque à la prochaine unité qui entre ({rule}).',
  'screen.pfPanel.aimVehicle': 'un véhicule (charge creuse, pour détruire 31)',
  'screen.pfPanel.aimInfantry':
    'de l’infanterie dans un bâtiment, ou un canon (puissance de feu 16 sur une unité)',
  'screen.pfPanel.backblast':
    'Retour de flamme sur l’hexagone (puissance de feu 1, jet d’un dé coloré)',
  'screen.pfPanel.noBackblast': '+2 au jet pour toucher, pas de retour de flamme',
  'screen.pfPanel.check': 'Test de Panzerfaust',
  'screen.pfPanel.toHit': 'Pour toucher',
  'screen.pfPanel.hintMoving':
    'Faites un clic droit sur la pile en mouvement et choisissez {label}. Le test vient d’abord : ≥ 4 ne trouve pas de Panzerfaust (l’unité n’a pas tiré et aucun tir n’est consommé), un 6 original la cloue.',
  'screen.pfPanel.hintTarget':
    'Faites un clic droit sur l’hexagone cible et choisissez {label}. Le test vient d’abord : ≥ 4 ne trouve pas de Panzerfaust (l’unité n’a pas tiré et aucun tir n’est consommé), un 6 original la cloue.',
  'screen.composer.noLeader': 'aucun chef',
  'screen.composer.readyMoving':
    'Marqué et prêt : cliquez sur la pile en mouvement pour tirer. Faites un clic droit sur une autre de vos piles pour l’ajouter au groupe de tir (en nommant son chef si le tir est dirigé), ou sur la pile qui tire pour annuler.',
  'screen.composer.readyEnemy':
    'Marqué et prêt : cliquez sur l’hexagone ennemi pour tirer. Faites un clic droit sur une autre de vos piles pour l’ajouter au groupe de tir (en nommant son chef si le tir est dirigé), ou sur la pile qui tire pour annuler.',
  'screen.composer.howToFire':
    'Faites un clic droit sur votre pile (ou un appui long) et choisissez {fire} (dirigé par un chef si vous le souhaitez), ou {gun} pour un canon. Décochez d’abord des unités dans la fiche de la pile pour ne tirer qu’avec certaines d’entre elles.',
  'screen.moveComposer.start':
    'Faites un clic droit sur une pile et choisissez {move}, ou {moveAs} pas de charge (épuisé) ou mouvement d’assaut. Cochez des unités dans la fiche de la pile pour n’en déplacer que certaines. Puis cliquez sur les hexagones verts.',
  'screen.moveComposer.exitHint':
    'Les unités quittent la carte depuis les hexagones violets : amenez une pile sur l’un d’eux, puis cliquez sur l’hexagone vert au-delà du bord de la carte pour faire sortir toute la pile.',
  'screen.moveComposer.mpLeft': 'PM restants',
  'screen.moveComposer.vca': 'Arc véhicule {spine}',
  'screen.moveComposer.delayHint':
    'Dépenser des points de mouvement sur place : une seule occasion de tir défensif initial pour toute l’attente ; ces points comptent pour le modificateur de tir après déplacement',
  'screen.moveComposer.delayAllHint': 'Dépenser ici le reste des points de mouvement en attente',
  'screen.moveComposer.mp': 'PM',
  'screen.moveComposer.bffMg':
    'Tir après déplacement avec les mitrailleuses : cliquez sur l’hexagone cible.',
  'screen.moveComposer.stoppedHint':
    '{title} faites un clic droit sur le véhicule et choisissez {start} avant de tourner la caisse ou de repartir (D2.12 : un véhicule qui n’est pas en mouvement paie un point de mouvement de démarrage pour entrer dans un hexagone ou changer d’arc de tir de véhicule).',
  'screen.moveComposer.drive':
    'Cliquez sur un hexagone vert devant pour avancer (dans l’arc de tir du véhicule).',
  'screen.moveComposer.turn':
    'Les poignées {hull} à côté du véhicule font pivoter la caisse (1 point de mouvement par sommet d’hexagone) et les poignées {turret} la tourelle (gratuit) ; vous pouvez aussi cliquer sur un hexagone voisin hors de l’arc pour tourner la caisse de ce côté, ou appuyer sur {q}/{e} et {a}/{d}.',
  'screen.moveComposer.ceBu': 'Exposé/fermé',
  'screen.moveComposer.bff': 'Tir après déplacement',
  'screen.moveComposer.delayHow':
    'À l’arrêt, il peut dépenser d’un coup autant de points de mouvement que voulu en {delay} ({s} pour 1 point, ou la ligne Attente ci-dessus) ; un véhicule qui ne s’arrête jamais finit en mouvement ({rule}).',
  'screen.moveComposer.assaultHint':
    '{rule} : un hexagone au plus, et le mouvement ne peut pas prendre tous les facteurs de mouvement d’une unité ; pas de modificateur de tir sur mouvement hors assaut contre elle',
  'screen.moveComposer.doubleTimeHint':
    '{rule} : +2 facteurs de mouvement ; les unités sont épuisées dès le début du mouvement',
  'screen.moveComposer.assault': 'Mouvement d’assaut (1 hex, 1 mouv. gardé)',
  'screen.moveComposer.doubleTime': 'Pas de charge (+2 mouv., épuisé)',
  'screen.moveComposer.mfLeft': 'Mouv. restants',
  'screen.moveComposer.roadBonus':
    '(+1 pour un pas sur route : chaque côté d’hexagone franchi jusqu’ici est une route, {rule})',
  'screen.moveComposer.smoke': 'Fumée',
  'screen.moveComposer.smokeTried': 'tenté (une fois par unité et par phase de mouvement)',
  'screen.moveComposer.woodsRoadRoad':
    'Sur la route : pas de modificateur de terrain de bois et -1 (à découvert) contre un tireur qui ne la voit pas à travers les arbres',
  'screen.moveComposer.woodsRoadWoods': 'Dans les bois : modificateur de terrain de bois +1',
  'screen.moveComposer.orchardRoadRoad':
    'Sur la route : -1 (à découvert) contre un tireur dont la ligne de vue reste sur la route',
  'screen.moveComposer.orchardRoadOrchard':
    'Dans le verger : pas de modificateur de tir sur mouvement à découvert, pas de bonus de route',
  'screen.moveComposer.bypass': {
    one: '{hex} · {sides} ({count} côté d’hex) · {cost} mouv.',
    other: '{hex} · {sides} ({count} côtés d’hex) · {cost} mouv.',
  },
  'screen.moveComposer.bypass2nd': 'un 2e côté d’hexagone ne coûte rien de plus',
  'screen.moveComposer.bypass3rd':
    'un 3e côté d’hexagone double le contournement de {hex}, soit {mf} facteurs de mouvement : +{base} (A4.31)',
  'screen.moveComposer.bypassMore':
    'les côtés d’hexagone suivants ne coûtent rien de plus (le doublement est payé)',
  'screen.moveComposer.mustLeaveEnter':
    'ne peut pas finir son mouvement en contournement (A4.32) : entrer en {hex} ({mf} facteurs de mouvement)',
  'screen.moveComposer.mustLeaveOr':
    'ne peut pas finir son mouvement en contournement (A4.32) : entrer en {hex} ({mf} facteurs de mouvement) ou aller vers {exits}',
  'screen.moveComposer.stuck': {
    one: '{units} n’a plus assez de facteurs de mouvement pour aucun hexagone depuis ici.',
    other: '{units} n’ont plus assez de facteurs de mouvement pour aucun hexagone depuis ici.',
  },
  'screen.moveComposer.exitUnitHint':
    'Quitter la carte ici (coûte les facteurs de mouvement d’entrée dans l’hexagone hors carte)',
  'screen.moveComposer.manhandle':
    'Déplacement à bras de {gun} : cliquez sur un hexagone vert pour l’y pousser (facteurs de mouvement doublés, un jet de deux dés contre le facteur de mise en mouvement {m}). Faites un clic droit sur la pile pour {end}.',
  'screen.manhandle.pushHint':
    'Le canon garde son arc de tir. Facteurs de mouvement doublés, un jet de deux dés contre son facteur de mise en mouvement ({rule})',
  'screen.moveComposer.noLaborCx': 'ni travaux ni épuisement',
  'screen.moveComposer.pushRoadblock':
    'Franchir un côté d’hexagone de barrage routier connu ajoute +2 (C10.3).',
  'screen.moveComposer.dashTo':
    'Bond vers {hex} (A4.63) : plusieurs chemins y mènent ; cliquez sur l’hexagone de route orange pour le traverser, ou sur un coin numéroté d’un hexagone bois-route ou bâtiment-route pour contourner son obstacle par un bond en contournement (FAQ sur A4.63). La pile entre aussitôt dans l’emplacement de route, et son pas suivant ne peut être que {hex}. Un autre hexagone orange change l’hexagone d’arrivée ; Échap pour revenir.',
  'screen.moveComposer.dash':
    'Bond (A4.63) : cliquez sur un hexagone orange au-delà de la route pour y déclarer le bond ; la pile entre aussitôt sur la route, et son pas suivant ne peut être que cet hexagone. Échap pour annuler.',
  'screen.moveComposer.click': 'Cliquez sur les hexagones verts pour vous déplacer.',
  'screen.moveComposer.clickExit':
    'Cliquez sur les hexagones verts pour vous déplacer ; depuis un hexagone violet, la pile peut quitter la carte : cliquez sur l’hexagone vert au-delà du bord de la carte, ou faites un clic droit sur la pile et choisissez Sortir de la carte.',
  'screen.moveComposer.menu':
    'Faites un clic droit sur la pile pour {end}, lancer de la fumée, poser une charge de démolition, récupérer une arme de soutien ou sortir de la carte.',
  'screen.moveComposer.menuLeave':
    'Faites un clic droit sur la pile pour {end}, laisser des unités en arrière (cochez-les d’abord), lancer de la fumée, poser une charge de démolition, récupérer une arme de soutien ou sortir de la carte.',
  'screen.moveComposer.smokePlan':
    'Lancer groupé, {mf} facteurs de mouvement pour toute la pile : {throws}. Le défenseur peut tirer sur la pile une fois tous les lancers faits.',
  'screen.moveComposer.smokeNext':
    'Cliquez sur l’hexagone cible {kind} (orange) pour {unit} ({kind} : jet d’un dé ≤ {need}) : 1 facteur de mouvement dans cet hexagone, 2 à côté, pour toute la pile.',
  'screen.moveComposer.smokeNextAsl':
    'Cliquez sur l’hexagone cible {kind} (orange) pour {unit} ({kind} : jet d’un dé ≤ {need}) : 1 facteur de mouvement dans l’emplacement de la pile, 2 dans tout autre, pour toute la pile.',
  'screen.moveComposer.smokeOthers':
    'D’autres unités peuvent ensuite lancer pour les mêmes facteurs de mouvement (A4.2).',
  'screen.moveComposer.smokeKinds':
    '« Fumée… » et « Phosphore… » sur la roue changent le type du prochain lancer.',
  'screen.moveComposer.smokeReach':
    'Un hexagone que les grenades ne peuvent pas atteindre en donne la raison ; Échap pour revenir au mouvement.',
  'screen.moveComposer.dcTarget':
    'Cliquez sur l’hexagone cible de la charge de démolition (orange ; un blindé ennemi qui s’y trouve est la cible).',
  'screen.routComposer.refigured':
    'Sa destination est recalculée à partir d’ici (A10.51 ; le journal dit pourquoi) : désignez la nouvelle, un hexagone en surbrillance sur la carte (un niveau de bâtiment par sa poignée) ou depuis sa roue.',
  'screen.routComposer.mayStop':
    'Elle peut terminer sa déroute ici, ou continuer tout droit vers un autre hexagone de bâtiment ou de bois ({rule}).',
  'screen.routComposer.stopWhy':
    '{why}. Cliquez sur un hexagone orange pour poursuivre la déroute.',
  'screen.routComposer.notReachedEnds':
    'Elle n’a pas atteint d’hexagone de bâtiment ou de bois où elle peut s’arrêter ({ends}, marqués FIN DE DÉROUTE) : cliquez sur un hexagone orange pour poursuivre la déroute. Passer en terrain dégagé à la vue d’un ennemi capable de tirer expose à l’interdiction.',
  'screen.routComposer.notReached':
    'Elle n’a pas atteint d’hexagone de bâtiment ou de bois où elle peut s’arrêter (marqués FIN DE DÉROUTE) : cliquez sur un hexagone orange pour poursuivre la déroute. Passer en terrain dégagé à la vue d’un ennemi capable de tirer expose à l’interdiction.',
  'screen.routComposer.endHereHint':
    'Réduction à un demi-groupe par le champ de mines : la déroute peut continuer ou s’arrêter ici (B28.413)',
  'screen.routComposer.designate':
    'Désignez d’abord sa destination (A10.51) : les destinations légales sont en surbrillance avec leurs facteurs de mouvement, un niveau de bâtiment par la poignée de son hexagone. Pointez-en une pour voir le chemin et où l’interdiction pourrait tomber ; cliquez dessus pour la désigner. L’unité doit ensuite tenter de l’atteindre : les hexagones orange sont les pas qui le permettent encore.',
  'screen.routComposer.hint':
    'Les unités marquées {must} doivent partir (en rouge sur la carte). Cliquez sur une unité démoralisée puis sur un hexagone orange pour la faire avancer d’un hexagone à la fois, ou faites un clic droit sur son hexagone. Elle doit gagner le bâtiment ou le bois le plus proche (marqué FIN DE DÉROUTE) : le chemin est à votre choix. Pointez un hexagone pour voir pourquoi il est interdit.',
  'screen.routComposer.oneAtATime':
    '{title} ({rule} ; seul un chef peut en accompagner une) : la première unité sélectionnée qui peut entrer dans l’hexagone cliqué part, et les autres attendent la fin de sa déroute.',
  'screen.routComposer.staysNoDm': 'reste — pas de moral désespéré',
  'screen.routComposer.escortHint':
    'Un chef en bon ordre peut dérouter avec l’unité : son modificateur aide pour le test de moral d’interdiction, mais il meurt si le test échoue ({rule})',
  'screen.routComposer.lowCrawlHint':
    'Une déroute d’un seul hexagone qui prend tous les facteurs de mouvement et ne peut pas subir d’interdiction ; elle doit quand même se diriger vers le bâtiment ou le bois le plus proche ({rule})',
  'screen.routComposer.lowCrawl': 'Ramper',
  'screen.routComposer.lowCrawlOn': '— un clic sur un hexagone orange y fait ramper l’unité',
  'screen.advanceComposer.hint':
    'Sélectionnez des unités (cliquez dessus, ou faites un clic droit sur la pile et choisissez {label}) et cliquez sur un hexagone vert adjacent.',
  'screen.ccComposer.hex':
    'Faites un clic droit sur un hexagone de combat rapproché (en rouge sur la carte) et choisissez {label} : {hexes}. Vous choisissez l’ordre.',
  'screen.ccComposer.announce':
    'Avant les déclarations en {hex}, annoncez dans le panneau : glissez une unité dans votre zone de repli pour qu’elle se replie de la mêlée (A11.2), un chef dans la zone solo pour qu’il attaque seul (A11.14). Une unité démoralisée doit se replier (A11.16).',
  'screen.ccComposer.withdrawInfiltration':
    'Infiltration (A11.22) : glissez une unité dans votre zone de repli (ou cliquez dessus à cet endroit), puis cliquez sur son emplacement sur la carte ; les emplacements accessibles sont en surbrillance.',
  'screen.ccComposer.withdraw':
    'Le combat rapproché est terminé : glissez une unité dans votre zone de repli (ou cliquez dessus à cet endroit), puis cliquez sur son emplacement sur la carte ; les emplacements accessibles sont en surbrillance.',
  'screen.ccComposer.arrange':
    'Avant le combat rapproché en {hex}, vous pouvez glisser un chef sur l’un de vos groupes de combat dans le panneau : il attaque et se défend avec l’unité sur laquelle il est empilé.',
  'screen.ccComposer.declareOvr':
    '{title}, en phase de mouvement : glissez vos unités et leurs cibles dans des groupes d’attaque dans le panneau, puis validez-les. Chaque unité attaque une fois et est attaquée une fois ({rule}).',
  'screen.ccComposer.ovrTitle': 'Combat rapproché d’écrasement par l’infanterie (A4.152)',
  'screen.fortList.locations': {
    one: 'Emplacement fortifié du camp {side}',
    other: 'Emplacements fortifiés du camp {side}',
  },
  'screen.fortList.ssr': '(règles spéc.)',
  'screen.decisionTitle.firstFireEnding': 'Mouvement terminé : tir défensif initial ?',
  'screen.decisionTitle.firstFire': 'Tir défensif initial ?',
  'screen.decisionTitle.rofResidual':
    'Garder la cadence de tir, ou laisser la puissance de feu résiduelle ?',
  'screen.decisionTitle.concealRtph': 'Phase de déroute : retirer la dissimulation ?',
  'screen.decisionTitle.motionFacing': 'En mouvement : quelle orientation ?',
  'screen.decisionTitle.setup': 'Mise en place du scénario',
  'screen.decisionTitle.fortifyLocsSecret': 'Fortifier des emplacements (secret)',
  'screen.decisionTitle.fortifyLocs': 'Fortifier des emplacements',
  'screen.decisionTitle.breach': 'Brèche : quel côté d’hexagone ?',
  'screen.decisionTitle.wire': 'Barbelés : laisser des points de portage dessus ?',
  'screen.decisionTitle.czOvr': 'Détection : écraser le pion d’un seul homme ou revenir ?',
  'screen.decisionTitle.ovrEvade': 'Écrasement : rester ou s’esquiver ?',
  'screen.decisionTitle.ovrPlace': 'Écrasement : où va le pion d’un seul homme ?',
  'screen.decisionTitle.boreSight': 'Emplacements de pointage préréglé (C6.42)',
  'screen.decisionTitle.bombard': 'Bombardement : désignez la zone (C1.81)',
  'screen.decisionTitle.tpbf': 'Tir à bout portant triple obligatoire (A8.312)',
  'screen.decisionTitle.scatterPlan': 'Piles et hexagones de rendez-vous',
  'screen.decisionTitle.obaCancel': 'Annuler la mission de tir ?',
  'screen.decisionTitle.obaPreReg': 'Hexagones préenregistrés',
  'screen.decisionTitle.creepRecord': 'Enregistrement du barrage roulant',
  'screen.decisionTitle.creepCorrect': 'Correction du barrage roulant',
  'screen.decisionTitle.planeMistake': 'Attaque par erreur',
  'screen.decisionTitle.ccArrange': 'Placer les chefs pour le combat rapproché',
  'screen.decisionTitle.multipleHit': 'Coups multiples : quel jet d’effets ? (C3.8)',
  'screen.decisionTitle.gunDuel': 'Duel de canons ? (C2.2401)',
  'screen.decisionTitle.hobHarden': 'Feu de l’action : aguerrissement, ou refus ? (A15.3)',
  'screen.decisionTitle.integrity':
    'Intégrité du champ de bataille : tenter de regagner un niveau d’expérience ? (A16.3)',
  'screen.decisionTitle.berserkKeep':
    'Unité furieuse : quelle arme de soutien garde-t-elle ? (A15.431)',
  'screen.reinf.bySsrHint':
    'N’entre que lorsque sa règle spéciale le fait entrer (voir les consignes de mission)',
  'screen.reinf.orderHint': '{rule} : le jet d’un dé d’ordre d’entrée décide du tour',
  'screen.reinf.chartDrHint': 'Entre sur un jet d’un dé ≤ {chart}',
  'screen.reinf.timesHint':
    'À partir du tour {from} : entre sur un jet d’un dé < {times} × le numéro du tour en cours, lancé pendant la phase de ralliement de son camp',
  'screen.reinf.turnHint':
    'À partir du tour {from} : entre sur un jet d’un dé < le numéro du tour en cours',
  'screen.reinf.turnDr': 'T{turn} 1 dé',
  'screen.reinf.fromDr': 'T{from}+ 1 dé',
  'screen.reinf.dr': '1 dé',
  'screen.reinf.setup': 'mise en place',
  'screen.reinf.secretHint': 'Leur tour et leur bord d’entrée sont secrets (règle spéciale)',
  'screen.reinf.chartHint':
    '{rule} : un jet sur {chart}, une fois la mise en place du camp {side} terminée, décide du nombre',
  'screen.reinf.chartHintAny':
    '{rule} : un jet sur une table, une fois la mise en place du camp {side} terminée, décide du nombre',
  'screen.reinf.variableHint':
    '{rule} : un jet d’un dé avant la phase de ralliement décide du nombre ({chart})',
  'screen.setupRules.within': 'À {range} hexagones ou moins de {hex} : {counts}',
  'screen.setupRules.stackingAsl':
    'Empilement : 3 équivalents groupe (cinq pions d’un seul homme = un demi-groupe) et 4 pions d’un seul homme par emplacement ; aucune unité ne peut être mise en place en surempilement, mais en cours de jeu c’est permis, avec pénalités (A2.9, A5)',
  'screen.setupRules.stacking': 'Empilement : 3 équivalents groupe et 4 chefs par hexagone',
  'screen.banzaiWheel.chargeHint':
    'Mener une chaîne d’unités adjacentes en bon ordre contre un ennemi à 8 hexagones ou moins en ligne de vue : 8 facteurs de mouvement, +1 au moral, jamais clouées, un hexagone par impulsion, droit sur la cible (SK4 8.1.8.6)',
} satisfies TranslationOf<typeof english>;
