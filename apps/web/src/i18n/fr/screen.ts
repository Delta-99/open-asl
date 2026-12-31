import type { TranslationOf } from '..';
import type { screen as english } from '../en/screen';

/** The French text of the game screen (src/GameScreen.tsx): the Cote 1664 terms of ASL, as the glossary gives them. */
export const screen = {
  'screen.errorBoundary.what': 'l’écran de jeu',
  'screen.errorBoundary.topBar': 'la barre du haut',
  'screen.fortLeft.foxholes': {
    one: '{count} squad de capacité en trous d’homme',
    other: '{count} squads de capacité en trous d’homme',
  },
  'screen.fortLeft.trenches': {
    one: '{count} pion de tranchée',
    other: '{count} pions de tranchée',
  },
  'screen.fortLeft.ditches': {
    one: '{count} pion de fossé antichar',
    other: '{count} pions de fossé antichar',
  },
  'screen.fortLeft.wire': { one: '{count} pion de barbelés', other: '{count} pions de barbelés' },
  'screen.fortLeft.roadblocks': {
    one: '{count} barrage routier',
    other: '{count} barrages routiers',
  },
  'screen.fortLeft.pillboxes': { one: '{count} casemate', other: '{count} casemates' },
  'screen.fortLeft.apFactors': {
    one: '{count} facteur de mines antipersonnel',
    other: '{count} facteurs de mines antipersonnel',
  },
  'screen.fortLeft.apFactorsAtOnly': {
    one: '{count} facteur de mines antipersonnel (de quoi faire des mines antichar seulement)',
    other: '{count} facteurs de mines antipersonnel (de quoi faire des mines antichar seulement)',
  },
  'screen.fortLeft.apFactorsTooFew': {
    one: '{count} facteur de mines antipersonnel (trop peu pour un champ de mines)',
    other: '{count} facteurs de mines antipersonnel (trop peu pour un champ de mines)',
  },
  'screen.fortLeft.knownFactors': {
    one: '{count} facteur de champ de mines connu',
    other: '{count} facteurs de champ de mines connu',
  },
  'screen.fortLeft.knownFactorsTooFew': {
    one: '{count} facteur de champ de mines connu (trop peu pour un champ de mines)',
    other: '{count} facteurs de champ de mines connu (trop peu pour un champ de mines)',
  },
  'screen.fortLeft.dummies': {
    one: '{count} pion de champ de mines leurre',
    other: '{count} pions de champ de mines leurres',
  },
  'screen.entryMp.enterHex': 'Entrée dans l’hex',
  'screen.entryMp.help':
    'Déclarez le total de MP pour entrer dans l’hex sans vous arrêter (SK4 3.3.2)',
  'screen.entryMp.destination': 'Hex de destination',
  'screen.entryMp.chooseHex': 'Choisir l’hex',
  'screen.entryMp.option': '{hex} (min. {cost} MP)',
  'screen.entryMp.total': 'Total des MP d’entrée',
  'screen.entryMp.mp': 'MP',
  'screen.entryMp.enter': 'Entrer',
  'screen.rout.noShelter':
    'Aucun hex de bâtiment ou de bois n’est à portée en cette phase de déroute : il n’y a donc pas de FIN DE DÉROUTE à rejoindre. L’unité peut dérouter vers n’importe quel hex qui l’éloigne de l’ennemi (cliquez sur un hex orange), et l’Open Ground à la vue d’un ennemi capable de tirer entraîne l’Interdiction.',
  'screen.rout.reasonAdjacent': 'dans un hex adjacent à {enemy} en {hex}',
  'screen.rout.reasonOpenGround': 'en Open Ground, dans la LOS et à portée de {enemy} en {hex}',
  'screen.rout.cannotRoutInto': '{unit} ne peut pas dérouter en {hex}',
  'screen.rout.refused': '{unit} ne peut pas dérouter en {hex} : {why}',
  'screen.rout.refusedPillbox': '{unit} ne peut pas dérouter en {hex} : {why}. {note}',
  'screen.rout.cannotLowCrawl': '{unit} ne peut pas entrer en {hex} en Low Crawl',
  'screen.cc.pillboxAcross':
    'Unités en casemate contre unités à l’extérieur : CC à travers la casemate, sans mêlée ; les unités à l’extérieur peuvent partir, celles de l’intérieur ne peuvent qu’en sortir par la progression (ASLRB B30.6).',
  'screen.cc.pillboxScreened':
    'Les unités de la casemate ne participent pas : elles sont couvertes par {unit}, à l’extérieur (ASLRB B30.6).',
  'screen.setup.group': 'Groupe {n}',
  'screen.setup.enterBy': 'Entre au tour {turn} : {where}',
  'screen.setup.weaponNeedsUnit':
    'Une arme doit être placée avec une unité de son groupe : placez d’abord une unité dans cet hex',
  'screen.setup.missingCarrier': 'Aucune unité ne peut porter {weapon} en {hex}. Rien n’a bougé.',
  'screen.setup.pickFirst': 'Sélectionnez d’abord un pion dans le bandeau, puis cliquez sur un hex vert',
  'screen.setup.waitOffboard': 'Les unités qui entrent ce tour attendent hors carte : cliquez sur un hex vert au-delà du bord par lequel elles entrent',
  'screen.setup.noOtherCarrier': 'Aucune autre unité ici ne peut porter cette arme. Elle doit se déplacer avec son porteur.',
  'screen.setup.autoPlaceRefused': 'Impossible de placer le reste automatiquement : {why}',
  'screen.setup.autoPlaceNoFit':
    'Impossible de caser les unités restantes autour de celles déjà placées',
  'screen.setup.confirm': 'Confirmer le setup',
  'screen.setup.heldForStart':
    'Votre setup est figé au début de la partie ({time}). D’ici là, c’est un brouillon que votre adversaire peut consulter, et vous pouvez le modifier.',
  'screen.setup.heldUnbooked':
    'Votre setup est figé au début de la partie. D’ici là, c’est un brouillon que vous pouvez modifier.',
  'screen.setup.setDcFirst':
    'Posez d’abord les DC (« Poser la DC » dans le panneau des ordres), ou reprenez-les',
  'screen.setup.unitsLeft': '{n} unité(s) encore à placer',
  'screen.setup.weaponsLeft': '{n} arme(s) encore à placer',
  'screen.setup.gunsNeedCa':
    '{n} canon(s) encore sans arc de tir : cliquez sur un segment de l’anneau autour de chacun (orienter…)',
  'screen.setup.reserveHint':
    '{units} unité(s) et {sw} SW restent en réserve et entrent au tour {turn}',
  'screen.setup.lockIn': 'Verrouiller ces positions',
  'screen.setup.autoPlace': 'Placement automatique',
  'screen.setup.autoPlaceAllPlaced':
    'Tous les pions sont déjà placés : il ne reste rien à placer automatiquement',
  'screen.setup.autoPlaceHint': 'Mettre les unités restantes dans des hex autorisés',
  'screen.setup.faceGun': 'Orienter {gun} vers…',
  'screen.setup.gunNeedsCa':
    'Le canon doit avoir un arc de tir : choisissez un sommet d’hex sur la carte',
  'screen.setup.gunCa': 'Arc de tir : {spine} · choisissez un sommet d’hex sur la carte',
  'screen.setup.inTheOpen': 'Placement à découvert',
  'screen.setup.hidden': 'Placement caché',
  'screen.setup.hip': 'Placement initial caché',
  'screen.setup.inTheOpenHint':
    'Annuler le Hidden Initial Placement : le canon et son équipage sont placés sur la carte, où l’ennemi peut les voir',
  'screen.setup.hipHintFull':
    'Le canon et son équipage restent hors de la carte jusqu’à ce qu’ils agissent, soient découverts, ou qu’une unité ennemie en Good Order les voie hors d’un terrain de Concealment (ASLRB A12.34)',
  'screen.setup.hipHint':
    'Le canon et son équipage restent hors de la carte jusqu’à ce qu’ils tirent, se déplacent ou soient découverts (SK4 6.4)',
  'screen.setup.notEmplaced': 'Placer sans emplacement',
  'screen.setup.emplaced': 'Placer en emplacement',
  'screen.setup.notEmplacedHint':
    'Un canon n’est pas obligé d’être placé en emplacement : il n’a alors pas le TEM d’emplacement et ne peut pas utiliser le Hidden Initial Placement (ASLRB C11.3, A12.34)',
  'screen.setup.emplacedHint':
    'Le canon est de nouveau placé en emplacement, comme l’est par défaut un canon qui y a droit (ASLRB C11.3)',
  'screen.setup.hipNotEmplaced':
    'Un canon placé sans emplacement ne peut pas utiliser le Hidden Initial Placement (ASLRB A12.34)',
  'screen.setup.hipCarried':
    'Un canon en remorque ou en portee est dans son véhicule : il n’est pas caché à part',
  'screen.setup.hookSetup': 'Atteler le {gun} au {vehicle}',
  'screen.setup.unhookSetup': 'Placer le {gun} dételé du {vehicle}',
  'screen.setup.hookSetupHint':
    'Le canon commence en remorque, en avant-train et jamais en emplacement ; son véhicule le remorque dès sa première MPh (ASLRB C10.1, C11.3)',
  'screen.setup.unhookSetupHint': 'Le canon est de nouveau placé au sol avec son équipage',
  'screen.setup.porteeSetup': 'Charger le {gun} en portee sur le {vehicle}',
  'screen.setup.unloadPorteeSetup': 'Placer le {gun} hors du {vehicle}',
  'screen.setup.porteeSetupHint':
    'Le canon commence transporté sur le véhicule, son arc de tir vers l’avant ou l’arrière du véhicule (ASLRB C10.5, C10.53)',
  'screen.setup.unloadPorteeSetupHint': 'Le canon est de nouveau placé au sol avec son équipage',
  'screen.setup.porteeRear': 'Orienter le canon vers l’arrière du véhicule',
  'screen.setup.porteeFront': 'Orienter le canon vers l’avant du véhicule',
  'screen.setup.porteeFacingHint':
    'Un canon en portee a pour arc de tir le VCA du véhicule ou son arrière (ASLRB C10.53)',
  'screen.setup.deploy': 'Déployer {unit} en deux demi-squads',
  'screen.setup.deployHint':
    'Remplacer ce squad par deux demi-squads : le premier garde son hex et ses armes, le second rejoint le bandeau (SK4 8.4 ; ASLRB A2.9)',
  'screen.vehicle.repairMa': 'MA de {vehicle}',
  'screen.vehicle.repairHint':
    'Un dr de 1 répare l’arme ; un 6 la met définitivement hors service ({rule})',
  'screen.vehicle.chooseHint':
    'Donner des ordres à {vehicle} (le véhicule passe en haut de la pile)',
  'screen.vehicle.chooserCurrent': 'Véhicule : {vehicle}',
  'screen.vehicle.chooser': 'Quel véhicule…',
  'screen.vehicle.chooserHint':
    'Les véhicules agissent un par un : choisissez celui qui reçoit les ordres',
  'screen.vehicle.buttonUp': 'Passer en BU',
  'screen.vehicle.goCe': 'Passer en CE',
  'screen.vehicle.buIcon': 'BU',
  'screen.vehicle.ceIcon': 'CE',
  'screen.vehicle.ceHint': 'Une fois par phase ({rule})',
  'screen.vehicle.pointTurret': 'Pointer la tourelle vers…',
  'screen.vehicle.turnHull': 'Tourner la caisse vers…',
  'screen.vehicle.repairChitMa': 'Réparer le MA',
  'screen.vehicle.repairChit': 'Réparer {weapon}',
  'screen.fort.roadblockTip':
    'Barrage routier {where} : un mur de pierre en travers du côté d’hex. Obstacle de LOS d’un demi-niveau ; +2 TEM dans chacun des deux hex (Wall Advantage) ; +1 MF à l’infanterie pour le franchir ; aucun véhicule ne le franchit ; retiré par un déblaiement, par une DC posée au travers ou par un KIA d’HE (ASLRB B29.2–B29.5)',
  'screen.fort.roadblockTipHidden':
    'Barrage routier {where} (caché) : un mur de pierre en travers du côté d’hex. Obstacle de LOS d’un demi-niveau ; +2 TEM dans chacun des deux hex (Wall Advantage) ; +1 MF à l’infanterie pour le franchir ; aucun véhicule ne le franchit ; retiré par un déblaiement, par une DC posée au travers ou par un KIA d’HE (ASLRB B29.2–B29.5)',
  'screen.fort.beltNotHexGrain': '{from} et {to} ne sont pas sur un même Hex Grain (ASLRB B28.46)',
  'screen.fort.beltNotAltGrain':
    '{from} et {to} ne sont pas sur un même Alternate Hex Grain (ASLRB B28.46)',
  'screen.fort.roadTag': 'ROUTE',
  'screen.fort.roadblockHexside': 'Barrage routier sur ce côté d’hex (ASLRB B29.1)',
  'screen.fort.pillboxCa': 'Arc de tir de la casemate {arc} (ASLRB B30.1)',
  'screen.fort.beltNotGrain':
    '{from} et {to} ne sont ni sur un même Hex Grain ni sur un même Alternate Hex Grain (ASLRB B28.46)',
  'screen.act.waitForDice':
    'Attendez les dés : la dernière action est encore en cours de résolution',
  'screen.act.chooseFieldOfFire': 'Choisissez le champ de tir avant de lancer les dés',
  'screen.wire.drBeneath': '{unit} a obtenu {dr} : sous les barbelés ({mf} MF)',
  'screen.wire.drOnTop': '{unit} a obtenu {dr} : sur les barbelés ({mf} MF)',
  'screen.phase.done': 'Terminé',
  'screen.phase.end': 'Fin de phase',
  'screen.pass.pass': 'Passer',
  'screen.pass.keepRof': 'Garder la ROF',
  'screen.pass.passHint': 'Retenir le tir et les laisser poursuivre (P)',
  'screen.pass.keepRofHint': 'Garder la cadence de tir et laisser l’ennemi poursuivre (P)',
  'screen.pass.held': '{sw} ({holder})',
  'screen.pass.to': 'à {unit}',
  'screen.pass.toHas': 'à {unit} (porte déjà {has})',
  'screen.pass.toNoSw': 'à {unit} (sans SW)',
  'screen.yourCall.rallyTitle': 'Phase de ralliement · vos ralliements',
  'screen.yourCall.rallyBoth':
    'Leur phase de ralliement vous revient : ralliez vos unités démoralisées et réparez vos armes, puis Terminé',
  'screen.yourCall.rallyBroken':
    'Leur phase de ralliement vous revient : ralliez vos unités démoralisées, puis Terminé',
  'screen.yourCall.rallyMalf':
    'Leur phase de ralliement vous revient : réparez vos armes, puis Terminé',
  'screen.yourCall.rallyNothing':
    'Leur phase de ralliement vous revient : rien à rallier ni à réparer. Passez ou récupérez une arme si vous le souhaitez (SK1 3.1), puis Terminé',
  'screen.yourCall.hwTitle': 'Impulsion de vague humaine terminée · {at}',
  'screen.yourCall.hwOthers':
    'Tirez sur les unités de la HW ici, ou passez d’abord à {hexes} (clic droit dessus) ; passez pour poursuivre',
  'screen.yourCall.hw': 'Tirez sur les unités de la HW ici, ou passez',
  'screen.yourCall.banzaiTitle': 'Impulsion Banzai terminée · {at}',
  'screen.yourCall.banzaiOthers':
    'Tirez sur les unités Banzai ici, ou d’abord sur {hexes} (clic droit dessus) ; passez pour poursuivre',
  'screen.yourCall.banzai': 'Tirez sur les unités Banzai ici, ou passez',
  'screen.yourCall.moveOverTitle': 'Mouvement terminé en {at}',
  'screen.yourCall.moveOver':
    'Leur mouvement s’achève là : dernière occasion de tirer sur eux, ou passez',
  'screen.yourCall.moveOverAssault':
    'Leur mouvement s’achève là (mouvement d’assaut : pas de FFNAM) : dernière occasion de tirer sur eux, ou passez',
  'screen.yourCall.dffTitle': 'Defensive First Fire · {at}',
  'screen.yourCall.dffWire':
    'dr de sortie des barbelés : {drs}. Tirez sur eux maintenant, ou passez (ASLRB B26.4)',
  'screen.yourCall.dffGoingBeneath':
    'Des unités ennemies entrent dans le retranchement ({name}) : +2 TEM, plus de FFMO une fois dedans ; tirez sur elles maintenant, ou passez',
  'screen.yourCall.dffClimbingOut':
    'Des unités ennemies sortent du retranchement ({name}) : pas de TEM au-dessus, FFMO en Open Ground ; tirez sur elles maintenant, ou passez',
  'screen.yourCall.dffMoving':
    'Des unités ennemies se déplacent : tirez sur elles maintenant, ou passez pour les laisser poursuivre',
  'screen.yourCall.dffMovingAssault':
    'Des unités ennemies se déplacent en mouvement d’assaut (pas de FFNAM) : tirez sur elles maintenant, ou passez pour les laisser poursuivre',
  'screen.yourCall.dffMovingBeneath':
    'Des unités ennemies se déplacent dans le retranchement ({name} ; +2 TEM) : tirez sur elles maintenant, ou passez pour les laisser poursuivre',
  'screen.yourCall.dffMovingAssaultBeneath':
    'Des unités ennemies se déplacent en mouvement d’assaut (pas de FFNAM) dans le retranchement ({name} ; +2 TEM) : tirez sur elles maintenant, ou passez pour les laisser poursuivre',
  'screen.yourCall.rofTitle': 'Garder la ROF, ou laisser la FP résiduelle ?',
  'screen.yourCall.rof': 'Garder la cadence de tir, ou y renoncer pour la FP résiduelle en {at}',
  'screen.yourCall.motionTitle': 'En Motion : quelle orientation ?',
  'screen.yourCall.motion': 'Tournez la caisse et la tourelle, puis Rotation terminée',
  'screen.yourCall.endHint': 'Terminez vos ralliements et rendez la main',
  'screen.tabTitle.yourCall': '● À vous — Open ASL',
  'screen.tabTitle.yourMove': '● À vous de jouer — Open ASL',
  'screen.tabTitle.idle': 'Open ASL',
  'screen.facing.hullMoving': '1 MP, 2 et un Bog Check en bois ou dans un bâtiment',
  'screen.facing.turretMoving': 'gratuit, d’autant que vous voulez, une fois par MP dépensé',
  'screen.facing.hullMotion':
    'gratuit en Motion ; d’abord un Bog Check en bois ou dans un bâtiment',
  'screen.facing.turretMotion': 'gratuit en Motion',
  'screen.fortify.building': '{hex} ({n} hex)',
  'screen.fortify.locLevel': '{hex} niveau {level}',
  'screen.fortify.locGround': '{hex} rez-de-chaussée',
  'screen.fortify.outsideSetup': 'Ce bâtiment est hors de votre zone de setup',
  'screen.fortify.clickBuilding': 'Cliquez sur un hex de bâtiment',
  'screen.fortify.confirmLocations': {
    one: 'Fortifier {count} Location, puis placer les unités',
    other: 'Fortifier {count} Locations, puis placer les unités',
  },
  'screen.fortify.confirmBuildings': {
    one: 'Fortifier {count} bâtiment, puis placer les unités',
    other: 'Fortifier {count} bâtiments, puis placer les unités',
  },
  'screen.fortify.confirmNone': 'Ne rien fortifier, puis placer les unités',
  'screen.fortify.lockOpen': 'Verrouiller le bâtiment fortifié',
  'screen.fortify.lockSecret': 'Verrouiller les bâtiments fortifiés (secret)',
  'screen.fire.noOwner': 'aucun camp',
  'screen.fire.noUnits': 'Aucune unité dans le Fire Group',
  'screen.fire.selectFirersFirst': 'Sélectionnez d’abord vos tireurs',
  'screen.fire.entryAt': '{label} sur {loc}',
  'screen.fire.preview': 'Aperçu : {label}',
  'screen.fire.fireWeapon': 'Tirer avec {weapon}',
  'screen.fire.severalLevels':
    'Unités ennemies sur plusieurs niveaux : clic droit sur l’hex pour choisir la Location',
  'screen.fire.severalVehicles':
    'Plusieurs véhicules ennemis ici : clic droit sur l’hex pour choisir celui à viser',
  'screen.fire.severalAfvsFt':
    'Plusieurs AFV ici : clic droit sur l’hex pour choisir celui qu’attaque le lance-flammes',
  'screen.fire.noVehicle': 'Aucun véhicule ennemi à viser à cet endroit',
  'screen.fire.needsVehicleShot': 'Le tir préparé vise l’infanterie : annulez-le et choisissez le tir contre véhicule pour viser ce véhicule',
  'screen.fire.atLoc': 'Tirer sur {loc}',
  'screen.fire.atLocNames': 'Tirer sur {loc} : {names}',
  'screen.fire.caveHint':
    'La Location de grotte est une cible à part entière : une attaque de DC ou de FT sans panne contre une grotte sans unité ennemie non démoralisée l’élimine, comme tout KIA d’HE, de DC ou de FT',
  'screen.fire.caveHintRule':
    'La Location de grotte est une cible à part entière ({rule}) : une attaque de DC ou de FT sans panne contre une grotte sans unité ennemie non démoralisée l’élimine, comme tout KIA d’HE, de DC ou de FT',
  'screen.fire.possiblePillbox': 'Tirer sur une casemate possible en {hex}',
  'screen.fire.possiblePillboxHint':
    'Une attaque sur l’IFT contre une casemate qu’on ne vous a pas montrée mais que vous ne pouvez pas exclure : s’il y en a une et que l’attaque passe par son arc de tir, un PTC ou mieux (ou un résultat que sa modification de défense a annulé) la révèle et attaque son contenu ; par son NCA, les tirs d’armes légères, de MG et d’IFE sont impossibles. Le résultat s’affiche de la même façon, qu’il y ait une casemate ou non (ASLRB B30.7, B30.113, A12.33)',
  'screen.snap.none': 'Pas de tir au jugé ici (ASLRB A8.15)',
  'screen.snap.label': 'Tir au jugé',
  'screen.snap.at': 'Tir au jugé sur {hexside} (½ FP, ni TEM, ni FFNAM, ni FFMO)',
  'screen.snap.hint':
    'Tracé vers tout le côté d’hex {hexside} franchi par la pile (ses deux coins) : Area Fire, pas de TEM de l’hex où elle entre, ni FFNAM ni FFMO, pas de FP résiduelle (ASLRB A8.15).',
  'screen.snap.hintLeftOut':
    'Tracé vers tout le côté d’hex {hexside} franchi par la pile (ses deux coins) : Area Fire, pas de TEM de l’hex où elle entre, ni FFNAM ni FFMO, pas de FP résiduelle (ASLRB A8.15). {units} ne peut pas tirer au jugé et reste hors du tir.',
  'screen.snap.preview': 'Aperçu du tir au jugé',
  'screen.snap.previewHint':
    'Afficher d’abord dans le panneau la FP, la colonne et les DRM du tir au jugé',
  'screen.spray.label': 'Tir de balayage (A9.5)',
  'screen.spray.previewHint':
    'Afficher d’abord dans le panneau la FP, la colonne et les DRM de chaque Location',
  'screen.spray.hint':
    'Attaquer cette Location et une Location voisine avec un seul DR (ASLRB A9.5)',
  'screen.firePreview.selectFirers': 'Sélectionnez les tireurs (unités ou SW)',
  'screen.firePreview.snap':
    'Tir au jugé sur {hexside} : ½ FP (Area Fire), ni TEM, ni FFNAM, ni FFMO ; tracé vers les deux coins du côté d’hex',
  'screen.firePreview.losLater': 'La LOS et les Hindrances sont vérifiées au moment du tir',
  'screen.firePreview.firesWeapon': '{unit} tire avec son arme, pas avec sa propre FP (SK1 4.0)',
  'screen.firePreview.heroFiresWeapon':
    '{unit} tire avec son arme, pas avec sa propre FP (ASLRB A15.23)',
  'screen.firePreview.leftOut': 'Hors du tir : {why}',
  'screen.firePreview.leftOutUnit': 'Hors du tir : {unit} ({why})',
  'screen.firePreview.leftOutMarked':
    'Hors du tir : {units} (marqueur First Fire déjà posé : {why})',
  'screen.firePreview.leftOutRange': 'Hors du tir : {units} (hors de portée)',
  'screen.routHover.endHere': 'la déroute peut finir ici',
  'screen.routHover.endViaMines':
    'la déroute peut finir ici, mais seulement en traversant un champ de mines connu : elle n’est pas obligée de passer par là (ASLRB B28.413)',
  'screen.routHover.overstacked':
    '+{mf} MF de surempilement (ASLRB A5.11 ; un abri même en surempilement, A10.51)',
  'screen.routHover.overstackedEndHere':
    'la déroute peut finir ici ; +{mf} MF de surempilement (ASLRB A5.11 ; un abri même en surempilement, A10.51)',
  'screen.routHover.overstackedEndViaMines':
    'la déroute peut finir ici, mais seulement en traversant un champ de mines connu : elle n’est pas obligée de passer par là (ASLRB B28.413) ; +{mf} MF de surempilement (ASLRB A5.11 ; un abri même en surempilement, A10.51)',
  'screen.dcHover.hill': 'la colline',
  'screen.dcHover.choose': 'Poser la DC : cliquez pour choisir {locs}',
  'screen.dcHover.or': ' ou ',
  'screen.dcHover.place': 'Poser la DC ici : {mf} MF',
  'screen.dcHover.placeVsAfv': 'Poser la DC ici : {mf} MF, contre {afv} (PAATC d’abord)',
  'screen.moveHover.friendlyVehicle':
    '{hex} : {mp} MP, reste {left}. {vehicle} s’y trouve : repartez avant la fin de la MPh, ou l’un des deux sera retourné côté épave (SK4 3.3.2)',
  'screen.canister.vertex': 'Canister au sommet {vertex} : aperçu',
  'screen.canister.vertexTurn': 'Canister au sommet {vertex} (en pivotant le canon) : aperçu',
  'screen.canister.fire': 'Tirer le Canister sur {vertex}',
  'screen.canister.turnFire': 'Pivoter le canon et tirer le Canister sur {vertex}',
  'screen.canister.fireHint':
    'Pas de jet To Hit : un seul DR d’IFT attaque chaque Location du sommet',
  'screen.canister.preview': 'Aperçu du Canister sur {vertex}',
  'screen.canister.none': 'Aucun sommet de Canister ici',
  'screen.canister.noneHint':
    'Le Canister se tire sur un sommet à deux côtés d’hex : choisissez l’un des coins numérotés',
  'screen.bypass.traceTo': 'Tracer la LOS de {hex} vers le coin {corner}',
  'screen.bypass.mapEdge': '{hexside} (bord de carte)',
  'screen.bypass.bypass':
    'Contourner {hex} le long de {along} jusqu’au coin {corner} · {mf} MF (reste {left})',
  'screen.bypass.onRound':
    'Poursuivre autour de {hex} le long de {along} jusqu’au coin {corner} · {mf} MF (reste {left})',
  'screen.bypass.tag': '{mf} MF',
  'screen.bypass.tagMore': '+{mf} MF',
  'screen.bypass.hint':
    '{text}. Pas de TEM d’obstacle à cet endroit ; FFMO là où l’ennemi voit un coin en Open Ground. La pile ne peut pas finir son mouvement en contournement (ASLRB A4.32)',
  'screen.bypass.tracesTo': '{hex} trace vers',
  'screen.bypass.centre': 'Centre de l’hex',
  'screen.bypass.centreHint':
    'Le point central : bloqué, sauf si la LOS traverse un côté d’hex que la pile a contourné pour l’atteindre (ASLRB A4.34)',
  'screen.bypass.cornerHint':
    'Le coin où se rejoignent {hexes} : un coin d’un côté d’hex longé par la pile (ASLRB A4.34). Une seule vérification de LOS, faite quand tous les hex qui tirent ont choisi (A6.11)',
  'screen.cz.badgeTimeUp': '{badge} · Temps écoulé',
  'screen.cz.badgeLeft': '{badge} · {s} s',
  'screen.cz.timeUp':
    'Temps écoulé : le délai fixe de la fenêtre a expiré, et sa consigne permanente est jouée',
  'screen.cz.timeUpHeld':
    'Temps écoulé : le délai fixe de la fenêtre a expiré, et sa consigne permanente est jouée (ou votre réponse, si elle a atteint le serveur à temps)',
  'screen.cz.choiceHint': '{title}. {hint}',
  'screen.cz.choiceHintHeld': '{title}. {hint} · retenu jusqu’à la fermeture de la fenêtre',
  'screen.cz.putOnTop': 'Mettre {unit} sur le dessus',
  'screen.cz.putOnTopHint':
    'Le pion du dessus est ce qu’un ennemi sans LOS sur cette pile en voit (ASLRB A12.16) ; action gratuite',
  'screen.cz.drop': 'Retirer le Concealment',
  'screen.cz.dropHintFull':
    'Révéler ces unités à l’ennemi (ASLRB A12.14 : le propriétaire peut retirer tout Concealment à tout moment de l’un ou l’autre tour de joueur)',
  'screen.cz.dropHint':
    'Révéler ces unités à l’ennemi (SK4 8.3 : un « ? » peut être retiré à tout moment)',
  'screen.cz.orderHint': 'Consigne permanente. {hint}',
  'screen.cz.orders': 'Consignes permanentes…',
  'screen.cz.ordersHint':
    'Comment cette pile et ses unités cachées répondent aux fenêtres « ? » quand on ne vous demande rien (ASLRB A12.14, A12.32, A12.41, A10.533)',
  'screen.cz.smc': 'SMC',
  'screen.cz.overrun': 'Overrun sur {who} ({mf} MF)',
  'screen.cz.overrunHint':
    'OVR d’infanterie sans autres MF que ceux de l’entrée (ASLRB A4.15 ; Q&A sur A4.15 et A12.15) : le NTC d’OVR ici ; en cas d’échec, la pile est ramenée en arrière et son mouvement s’achève. En cas de réussite, {who} peut s’esquiver ou doit combattre ; toute autre unité réelle ici doit d’abord être révélée, puis la pile est repoussée comme d’habitude (ASLRB A12.15)',
  'screen.cz.goBack': 'Reculer',
  'screen.cz.goBackHint':
    'Pile repoussée en {hex} : les MF y sont dépensés et la MPh se termine ; la pile perd son « ? » (ASLRB A12.15)',
  'screen.cz.strip': 'Se démasquer pour retirer le « ? »',
  'screen.cz.stripHint':
    'Une de vos unités dissimulées ou cachées voit ce « ? » agir à 16 hex ou moins : elle est montrée un instant (en gardant son « ? ») et l’unité en mouvement perd son « ? » (A12.14)',
  'screen.sniper.moveTag': 'DÉPLACER LE TELD',
  'screen.bombard.hint':
    'Cliquez sur la carte pour choisir la zone à bombarder : un plateau entier, ou deux demi-plateaux adjacents ({count} zones). Cliquez de nouveau pour parcourir les zones qui contiennent cet hex.',
  'screen.bombard.hintChosen':
    '{area} : {count} hex, en rouge. Six dr épargneront les rangées qu’ils désignent ; chaque autre hex subit ses tests. Cliquez de nouveau pour une autre zone contenant cet hex.',
  'screen.bombard.fire': 'Bombarder {area}',
  'screen.bombard.fireNone': 'Bombarder',
  'screen.bombard.fireHint':
    'Lancer la Bombardment : six dr épargnent leurs rangées, puis chaque autre hex de la zone subit ses tests (C1.81, C1.82)',
  'screen.bombard.pickFirst': 'Choisissez d’abord la zone sur la carte',
  'screen.bombard.notInArea':
    'Cet hex n’est dans aucune zone que la Bombardment peut couvrir (C1.81)',
  'screen.bombard.areaBoard': 'plateau {board}',
  'screen.bombard.areaWest': 'les moitiés ouest des plateaux {a} et {b} (A-Q)',
  'screen.bombard.areaEast': 'les moitiés est des plateaux {a} et {b} (Q-GG)',
  'screen.bombard.areaHalves': 'demi-plateaux {list}',
  'screen.boreSight.hint':
    'En tant que défenseur du scénario, vous pouvez faire un Bore Sighting sur une Location pour chaque canon, armement principal de véhicule, MMG, HMG et mortier léger ({count} ici, en orange) : choisissez-en un sur la carte, puis cliquez sur une Location verte. Un tir de son propre équipage sur celle-ci reçoit le Case M -2 (ASLRB C6.4-C6.42)',
  'screen.boreSight.hintPicked':
    '{weapon} : cliquez sur une Location verte pour y faire le Bore Sighting (hors de son hex, dans sa LOS, à sa portée normale, 16 hex au plus) ; cliquez sur un autre hex orange pour une autre arme (ASLRB C6.42)',
  'screen.boreSight.recorded':
    'Bore Sighting (vous seul les voyez tant qu’ils ne sont pas revendiqués) : {list}',
  'screen.boreSight.recordItem': '{weapon} → {loc}',
  'screen.boreSight.badge': 'BS {weapon}',
  'screen.boreSight.clearTag': 'EFFACER',
  'screen.boreSight.clearHint': 'Effacer la Location de Bore Sighting de cette arme',
  'screen.boreSight.chooseGreen': 'Cliquez sur une Location verte pour l’arme choisie',
  'screen.boreSight.pickWeapon': 'Choisissez d’abord une arme : cliquez sur un hex orange',
  'screen.boreSight.done': 'Bore Sighting terminé',
  'screen.sniper.placeTag': 'PLACER LE TELD',
  'screen.sniper.reachBadge': {
    one: 'TELD · {count} hex occupé par l’ennemi à six hex ou moins',
    other: 'TELD · {count} hex occupés par l’ennemi à six hex ou moins',
  },
  'screen.sniper.chooseGreenTied':
    'Choisissez un hex vert : un hex équidistant au TEM le plus bas (ASLRB A14.21)',
  'screen.sniper.chooseGreen': 'Choisissez un hex vert (ASLRB A14.2)',
  'screen.sniper.orders': 'Consignes du TELD…',
  'screen.sniper.ordersHint':
    'Comment votre camp répond aux fenêtres de tireur d’élite quand on ne vous demande rien : l’abandon de votre propre tireur d’élite, la révélation et le test de tireur d’élite contre le tireur d’élite ennemi (ASLRB A14.2, A14.21, A14.4)',
  'screen.search.leftOutTag': 'EXCLU',
  'screen.search.searchTag': 'FOUILLE',
  'screen.search.leftOutHint': 'Exclu : cliquez pour le fouiller quand même',
  'screen.search.searchedHint':
    'Fouillé : cliquez pour l’exclure (tout hex accessible peut l’être, y compris en Open Ground ou l’hex qu’on vient de quitter ; ASLRB A12.152)',
  'screen.search.confirmHint': '{label} : chaque Location de chacun est révélée (ASLRB A12.152)',
  'screen.search.leaveOutExactly': {
    one: 'Exclure exactement {count} hex : le dr final (ASLRB A12.152)',
    other: 'Exclure exactement {count} hex : le dr final (ASLRB A12.152)',
  },
  'screen.search.ownAlways': '{title} · {hex} toujours',
  'screen.search.theirChoice': '{side} : choix des hex à fouiller · dr {dr}, {n} exclus',
  'screen.mopUp.theirGuard': 'Reddition : {side} choisit son gardien',
  'screen.mopUp.guardTag': 'GARDE {unit}',
  'screen.mopUp.chooseGuard': 'Reddition : choisissez son gardien (ASLRB A12.153)',
  'screen.mopUp.addTag': 'AJOUTER',
  'screen.mopUp.addHint': 'Ajouter {unit} : l’unité déclare aussi et passe en TI (ASLRB A12.153)',
  'screen.mopUp.dropTag': 'RETIRER',
  'screen.mopUp.dropHint': 'Laisser cette unité de côté',
  'screen.mopUp.okTag': 'NETTOYER',
  'screen.mopUp.okHint': 'Nettoyer ensemble : chacune passe en TI (ASLRB A12.153)',
  'screen.mopUp.cancelHint': 'Pas de nettoyage',
  'screen.mopUp.outOfReach': {
    one: 'Nettoyer avec… · {count} Location au sol hors de portée',
    other: 'Nettoyer avec… · {count} Locations au sol hors de portée',
  },
  'screen.mopUp.allInReach': 'Nettoyer avec… · toutes les Locations à portée',
  'screen.mopUp.group': 'Nettoyer…{where}',
  'screen.mopUp.unitEntry': '{unit} : {label}',
  'screen.mopUp.groupHint': 'Choisissez le MMC qui déclare (ASLRB A12.153)',
  'screen.mapHandle.cancel': 'ANNULER',
  'screen.mapHandle.place': 'PLACER',
  'screen.throw.whoThrows': '{label} : qui lance ?',
  'screen.throw.noMol': 'Pas de MOL : retour au Fire Group (Échap)',
  'screen.throw.noThrow': 'Pas de lancer (Échap)',
  'screen.setDc.noSetting': 'Pas de pose (Échap)',
  'screen.setDc.leaderAssists': 'DC posée : un leader assiste-t-il ?',
  'screen.setDc.whoSets': 'DC posée : qui la pose ?',
  'screen.setDc.badge': 'DC posée',
  'screen.setDc.badgeAt': 'DC posée ({loc})',
  'screen.setDc.badgeHidden': '{badge} · cachée',
  'screen.setDc.badgeDetonator': '{badge} · ▸ {detonator}',
  'screen.setDc.noDetonator': 'détonateur ?',
  'screen.setDc.detonatorTag': { one: '{unit} · {count} hex', other: '{unit} · {count} hex' },
  'screen.setDc.detonatorHint':
    '{unit} fait sauter la DC posée en {loc} : de 2 à 6 hex de distance dans la LOS, sur un NTC, pendant une phase de tir amie ou en Defensive First Fire (ASLRB A23.7) ; noté sur la fiche de votre camp, invisible pour l’ennemi',
  'screen.setDc.whoDetonates': 'DC posée : qui la fait sauter ?',
  'screen.setDc.detonatorLine': '▸ fait sauter la DC posée en {hex} · {range} hex',
  'screen.setDc.keeps': '{unit} garde le déclenchement de la DC posée',
  'screen.setDc.keepsHint':
    'Noter que ce HS, et non l’autre, peut faire sauter la DC posée en {loc} : l’autre HS ne le peut jamais (Q&A sur ASLRB A23.7)',
  'screen.setDc.toLoc': 'DC posée : en {loc}',
  'screen.setDc.toLocHint': 'La DC est posée dans cette Location à la place (ASLRB A23.7)',
  'screen.setDc.chooseDetonator': 'DC posée : choisir son détonateur…',
  'screen.setDc.chooseDetonatorHint':
    'Cliquez ensuite sur la poignée de l’unité qui la fait sauter (ASLRB A23.7)',
  'screen.setDc.inTheOpen': 'DC posée : placement à découvert',
  'screen.setDc.hidden': 'DC posée : placement caché',
  'screen.setDc.inTheOpenHint': 'L’ennemi la voit dès le début (ASLRB A23.7)',
  'screen.setDc.hiddenHint':
    'Personne d’autre ne la voit jusqu’à ce qu’elle soit fouillée ou qu’elle saute (ASLRB A23.72, A12.3)',
  'screen.setDc.takeBack': 'DC posée : reprendre',
  'screen.ca.turret': 'Arc de tir de la tourelle',
  'screen.ca.vehicle': 'Arc de tir du véhicule',
  'screen.ca.gun': 'Arc de tir',
  'screen.ca.spine': '{what} {spine}',
  'screen.ca.ringNote': '{what} {spine} · {note}',
  'screen.ca.ringAsNow': '{what} {spine} (actuel)',
  'screen.ca.ringNoteThen': '{what} {spine} · {note} · puis la tourelle',
  'screen.ca.ringAsNowThen': '{what} {spine} (actuel) · puis la tourelle',
  'screen.commissar.onConfirm': '★ {change} : commissaire politique à la confirmation',
  'screen.oba.pending': '✸ {mission} : tombe au début de l’AFPh',
  'screen.oba.drifted': '✸ Cible de {mission} · dérive de {distance} hex',
  'screen.oba.onTarget': '✸ Cible de {mission} · sans dérive',
  'screen.lane.chip': '{fp} FP en {hex}',
  'screen.lane.chipsGaps': '{chips} ; rien en {gaps}',
  'screen.lane.placeHint': 'Placer la Fire Lane {lane} ici : {fp} (ASLRB A9.22)',
  'screen.lane.leftGlyph': 'G',
  'screen.lane.rightGlyph': 'D',
  'screen.lane.leftTag': 'GAUCHE',
  'screen.lane.rightTag': 'DROITE',
  'screen.lane.leftHint': 'Les hex du côté gauche de l’Alternate Hex Grain (ASLRB A9.221)',
  'screen.lane.rightHint': 'Les hex du côté droit de l’Alternate Hex Grain (ASLRB A9.221)',
  'screen.lane.fieldOfFire': 'Champ de tir de {mg} (A9.21)',
  'screen.latw.desperation': 'Backblast : 1 FP sur tous ici',
  'screen.rcl.backblastZone': 'Backblast Zone : unités amies TI (C12.3)',
  'screen.moveBadge.bypass': '{badge} · CONTOURNEMENT',
  'screen.moveBadge.assault': '{badge} · MOUVEMENT D’ASSAUT',
  'screen.moveBadge.road': '{badge} +1 route',
  'screen.moveBadge.smokeTried': '{badge} · Smoke tentée',
  'screen.moveBadge.smokeTriedSome': '{badge} · Smoke tentée {tried}/{of}',
  'screen.ccWithdraw.tag': 'N{level}',
  'screen.ccWithdraw.tagCx': 'N{level} · CX',
  'screen.ccWithdraw.hint': 'Se replier au niveau {level} de {hex} (ASLRB A11.21)',
  'screen.ccWithdraw.hintCx': 'Se replier au niveau {level} de {hex} (passe en CX) (ASLRB A11.21)',
  'screen.surrender.badge': 'reddition · roue : refuser',
  'screen.surrender.badgeMany': 'redditions · roue : refuser',
  'screen.surrender.takePrisoner': 'faire prisonnier · place pour {room} US#',
  'screen.surrender.noRoom': 'plus de place',
  'screen.routMap.levelTag': 'N{level} · {mf} MF',
  'screen.routMap.levelHint':
    'Désigner le niveau {level} de {hex} comme destination : {mf} MF (ASLRB A10.51)',
  'screen.routMap.interdiction': '⚠ Interdiction possible',
  'screen.routMap.destination': 'destination',
  'screen.routMap.destinationLevel': 'destination · niveau {level}',
  'screen.routMap.endViaMines': 'fin de déroute · par un champ de mines (facultatif)',
  'screen.routMap.end': 'fin de déroute',
  'screen.routMap.upTag': 'MONTER · N{level}',
  'screen.routMap.downTag': 'DESCENDRE · N{level}',
  'screen.routMap.downGround': 'DESCENDRE',
  'screen.routMap.up': 'Monter l’escalier de {hex} (ASLRB B23.4)',
  'screen.routMap.down': 'Descendre l’escalier de {hex} (ASLRB B23.4)',
  'screen.routMap.upCrawl':
    'Monter l’escalier de {hex} (ASLRB B23.4) : un Low Crawl d’une Location (A10.52)',
  'screen.routMap.downCrawl':
    'Descendre l’escalier de {hex} (ASLRB B23.4) : un Low Crawl d’une Location (A10.52)',
  'screen.smoke.wp': 'WP',
  'screen.smoke.smoke': 'Smoke',
  'screen.smoke.wpGlyph': 'W',
  'screen.smoke.smokeGlyph': 'S',
  'screen.smoke.plannedHint': '{unit} lance {kind} en {loc} : cliquez pour annuler ce lancer',
  'screen.smoke.throwerTag': '{unit} {kind} ≤ {need}',
  'screen.smoke.throwerNext':
    '{unit} : {kind} Exponent {exponent}, dr ≤ {need} : lance ensuite ; cliquez sur un hex orange',
  'screen.smoke.throwerHint':
    '{unit} : {kind} Exponent {exponent}, dr ≤ {need} : cliquez pour qu’il lance ensuite',
  'screen.smoke.throwTag': 'LANCER · {mf} MF',
  'screen.smoke.throwHint':
    'Les lancer ensemble pour {mf} MF de toute la pile ; le défenseur peut alors tirer sur elle (ASLRB A4.2, A8.1). Échap annule le plan',
  'screen.smoke.noWpThrower': 'Aucune unité de la pile ne peut lancer de WP',
  'screen.smoke.noSmokeThrower': 'Aucune unité de la pile ne peut lancer de Smoke',
  'screen.smoke.wheelTitle': '{kind} par {unit} en {hex}',
  'screen.smoke.intoLoc': '{kind} en {loc} · {mf} MF',
  'screen.smoke.intoLocUp': '{kind} en {loc} · {mf} MF · en haut',
  'screen.smoke.places': 'un dr ≤ {need} la place',
  'screen.smoke.placesUp':
    'un dr ≤ {need} la place ; puis un second dr de 1–3 la met là-haut, de 4–6 dans la Location même de la pile (ASLRB A24.1)',
  'screen.smoke.reach':
    'Les grenades {kind} ne vont que dans l’hex de la pile ou dans un hex adjacent (SK1 3.3)',
  'screen.dash.dashing': 'Bond → {hex}',
  'screen.dash.to': 'Bond vers {hex}',
  'screen.dash.clickRoad':
    'Cliquez sur l’hex de route pour traverser vers {hex}, sur un coin numéroté pour faire un bond en contournement, ou sur un autre hex orange au-delà de la route (ASLRB A4.63)',
  'screen.dash.clickAmber':
    'Cliquez sur un hex orange au-delà de la route pour y faire un bond (ASLRB A4.63)',
  'screen.dash.bypassText':
    'Bond en contournement de {road} par {along}, en traversant la route, vers {to} · {mf} MF',
  'screen.dash.bypassTag': '{n} · Cont. {mf} MF',
  'screen.dash.bypassHint':
    '{text}. Dans la Location de route à ce coin : le First Fire contre la pile y est un Area Fire (cas J pour l’artillerie), sans TEM d’obstacle (ASLRB A4.63, A4.34)',
  'screen.ovr.placeSmc':
    'Placez-le dans l’un des hex orange : une Location accessible adjacente, sans aucune de vos unités, ni champ de mines, ni barbelés, ni Open Ground tant qu’il en reste une autre (ASLRB A4.151)',
  'screen.ovr.none': 'Pas d’OVR d’infanterie ici',
  'screen.hw.clickHelp':
    'Cliquez sur un hex ennemi pour la cible, sur l’un de vos hex pour cocher ses unités, ou sur un pion de direction de HW pour le Hex Grain',
  'screen.hw.severalLocations':
    'Plusieurs Locations à cet endroit : choisissez-en une sur la roue (clic droit sur l’hex)',
  'screen.hw.cancelDraft': 'Annuler la vague humaine',
  'screen.hw.cancelDraftHint': 'Ranger le brouillon : rien n’est déclaré',
  'screen.hw.openBy': '{label} ({leader})',
  'screen.banzai.clickHelp':
    'Cliquez sur un hex ennemi pour la cible, ou sur l’un de vos hex pour cocher ses unités',
  'screen.dcWheel.title': 'DC sur {hex}',
  'screen.dcWheel.dmCa': '+{dm} CA',
  'screen.dcWheel.dmNca': '+{dm} NCA',
  'screen.dcWheel.pillbox': 'DC sur la casemate en {hex} ({dm}, {mf} MF)',
  'screen.dcWheel.pillboxHintCa':
    'Posée contre la casemate : elle attaque son contenu pendant l’AFPh avec la modification de défense du CA, et au moins un KIA original (son numéro +2) élimine la casemate (ASLRB B30.31, B30.92)',
  'screen.dcWheel.pillboxHintNca':
    'Posée contre la casemate : elle attaque son contenu pendant l’AFPh avec la modification de défense du NCA, et au moins un KIA original (son numéro +2) élimine la casemate (ASLRB B30.31, B30.92)',
  'screen.dcWheel.intoLoc': 'DC en {loc}',
  'screen.dcWheel.onHill': 'DC sur {hex} (la colline)',
  'screen.dcWheel.onLoc': 'DC sur {hex} ({loc})',
  'screen.dcWheel.locHint':
    'Poser la DC dans cette Location : elle attaque tout ce qui s’y trouve pendant la phase de tir d’exploitation',
  'screen.dcWheel.onHexMf': 'DC sur {hex} · {mf} MF',
  'screen.dcWheel.placeHint':
    'Poser la DC dans la Location : elle attaque tout ce qui s’y trouve pendant la phase de tir d’exploitation (30 FP)',
  'screen.dcWheel.placeHintFortified':
    'Poser la DC dans la Location : elle attaque tout ce qui s’y trouve pendant la phase de tir d’exploitation (30 FP, TEM de la fortification)',
  'screen.dcWheel.breach': 'Brèche {hex}/{from} · 1 MF',
  'screen.dcWheel.breachHintKnown':
    'Poser la DC contre le côté d’hex : pendant l’AFPh, un NMC ou mieux ouvre la brèche et le même DR attaque les unités à l’intérieur en Area Fire ; l’infanterie peut ensuite entrer par là (ASLRB B23.9221)',
  'screen.dcWheel.breachHint':
    'Poser la DC contre le côté d’hex sans savoir si la Location est fortifiée : pendant l’AFPh, le DR applique le TEM de fortification ; un NMC ou mieux ouvre une brèche dans une Location fortifiée et la révèle, ou révèle qu’elle n’est pas fortifiée ; le même DR attaque les unités à l’intérieur en Area Fire (ASLRB B23.9221)',
  'screen.moveWheel.into': 'Entrée en {hex}',
  'screen.moveWheel.bunker': 'Par la tranchée jusqu’au bunker ({mf} MF)',
  'screen.moveWheel.bunkerHint':
    'Comme si le bunker était une tranchée : un MF, ni FFNAM, ni FFMO, ni tir au jugé (ASLRB B30.8, B27.54)',
  'screen.moveWheel.intoMf': 'Entrer en {hex} ({mf} MF)',
  'screen.moveWheel.groundHint': 'Au sol de l’hex, hors de la casemate',
  'screen.moveWheel.minimumMoveHint':
    'Un seul hex pour toute la MPh, quel qu’en soit le coût ; le coût entier compte comme dépensé (ASLRB A4.134)',
  'screen.advance.into': 'Progresser en {hex}',
  'screen.advance.onTop': 'Sur le retranchement ({name})',
  'screen.advance.beneath': 'Progresser dans le retranchement ({name})',
  'screen.advance.beneathHint':
    'Dedans d’emblée, même s’il est tenu par l’ennemi : la capacité se compte par camp (ASLRB B27.44, A4.7)',
  'screen.woodsEntry.noBog': 'pas de Bog Check (pile de leurres)',
  'screen.woodsEntry.bog': 'Bog Check, DRM {drm}',
  'screen.woodsEntry.half': 'Entrer à la moitié des MP ({mp} MP)',
  'screen.woodsEntry.halfHint': '{bog} ; il reste ensuite {left} MP ({rule})',
  'screen.woodsEntry.all': 'Entrer avec tous les MP ({mp} MP)',
  'screen.woodsEntry.allHint':
    '{bog} ; utilise tous les MP qui lui restent, et peut encore s’arrêter ({rule})',
  'screen.pushWheel.title': 'Pousser en {hex}',
  'screen.pushWheel.push': 'Pousser {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.lowAmmo': 'Placer Low Ammo sur {gun}, puis pousser {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.road': 'par la route ',
  'screen.pushWheel.woods': 'dans les bois ',
  'screen.pushWheel.pushHint': 'Faites le DR de Manhandling pour cet hex.',
  'screen.pushWheel.lowAmmoHint':
    'Un marqueur Low Ammo est placé sur le canon avant le DR : -2 à ce DR de Manhandling et à tous les suivants, et son B# devient un X# avec un nouveau B# inférieur d’un (ASLRB C10.3, D3.71).',
  'screen.roadOrWoods.road': 'Par la route ({mf} MF)',
  'screen.roadOrWoods.orchardRoadHint':
    'Garde le bonus de route. Contre le Defensive First Fire : -1 FFMO de la part d’un tireur dont la LOS reste sur la route dans cet hex ({rule} Orchard-Road)',
  'screen.roadOrWoods.orchard': 'Dans le verger ({mf} MF)',
  'screen.roadOrWoods.orchardHint':
    'Pas d’Open Ground : pas de FFMO ; renonce au bonus de route (SK4 1.1.1 Roads, ASLRB B3.43)',
  'screen.roadOrWoods.roadRoutHint':
    'Interdiction possible ici, sauf si l’ennemi voit l’hex à travers ses arbres ({rule})',
  'screen.roadOrWoods.roadHint':
    'Garde le bonus de route. Contre le Defensive First Fire : pas de TEM de bois et -1 FFMO, sauf si le tireur voit l’hex à travers ses arbres ({rule})',
  'screen.roadOrWoods.woods': 'Dans les bois ({mf} MF)',
  'screen.roadOrWoods.woodsRoutHint': 'Pas d’Interdiction possible ici ({rule})',
  'screen.roadOrWoods.woodsHint':
    '+1 de TEM de bois contre le Defensive First Fire ; renonce au bonus de route ({rule})',
  'screen.firstFire.wireExit':
    'Des unités ennemies ont fait leur dr de sortie des barbelés en {where} : {drs} (ASLRB B26.4).',
  'screen.firstFire.mines':
    'Des unités ennemies en mouvement en {where} ont survécu à une attaque de champ de mines {attacks}.',
  'screen.firstFire.mineLeaving': 'en quittant {hex}',
  'screen.firstFire.mineEntering': 'en entrant en {hex}',
  'screen.firstFire.minesJoin': ' et ',
  'screen.firstFire.roadblock':
    'Des unités ennemies franchissent le barrage routier {roadblock} pour entrer en {where} (+1 MF ; +2 de TEM du mur contre un tireur sans Wall Advantage sur lui, ASLRB B29.3, B9.31).',
  'screen.firstFire.goingBeneath':
    'Des unités ennemies entrent dans le retranchement ({name}) en {where} (+2 TEM et plus de FFMO une fois dedans, ASLRB B27.3, B27.42).',
  'screen.firstFire.climbingOut':
    'Des unités ennemies sortent du retranchement ({name}) en {where} (pas de TEM au-dessus ; FFMO en Open Ground, ASLRB B27.42).',
  'screen.firstFire.moving': 'Des unités ennemies se déplacent en {where}.',
  'screen.firstFire.movingBeneath':
    'Des unités ennemies se déplacent en {where} dans le retranchement ({name} ; +2 TEM, pas de FFMO).',
  'screen.firstFire.unitsMoving': {
    one: 'Mouvement ennemi en {where} : {units}.',
    other: 'Mouvement ennemi en {where} : {units}.',
  },
  'screen.firstFire.unitsMovingBeneath': {
    one: 'Mouvement ennemi en {where} dans le retranchement ({name} ; +2 TEM, pas de FFMO) : {units}.',
    other:
      'Mouvement ennemi en {where} dans le retranchement ({name} ; +2 TEM, pas de FFMO) : {units}.',
  },
  'screen.firstFire.concealedUnits': {
    one: 'une unité dissimulée',
    other: '{count} unités dissimulées',
  },
  'screen.firstFire.hwOver':
    'Impulsion de vague humaine terminée : vous pouvez tirer sur les unités de la HW dans chaque Location où elles se trouvent (ASLRB D14.32), une à la fois : un TPBF obligatoire là où elles sont entrées dans votre Location passe avant tout autre (A8.312), le reste dans l’ordre de votre choix. Maintenant : {hex}. Passez quand vous avez fini ici.',
  'screen.firstFire.hwOverOthers':
    'Impulsion de vague humaine terminée : vous pouvez tirer sur les unités de la HW dans chaque Location où elles se trouvent (ASLRB D14.32), une à la fois : un TPBF obligatoire là où elles sont entrées dans votre Location passe avant tout autre (A8.312), le reste dans l’ordre de votre choix. Maintenant : {hex} ; pour tirer d’abord sur {hexes}, faites un clic droit sur cet hex. Passez quand vous avez fini ici.',
  'screen.firstFire.banzaiOver':
    'Impulsion Banzai terminée : vous pouvez tirer sur n’importe laquelle des unités Banzai (SK4 8.1.8.6), un hex à la fois. Maintenant : {hex}. Passez quand vous avez fini ici.',
  'screen.firstFire.banzaiOverOthers':
    'Impulsion Banzai terminée : vous pouvez tirer sur n’importe laquelle des unités Banzai (SK4 8.1.8.6), un hex à la fois. Maintenant : {hex} ; pour tirer d’abord sur {hexes}, déclarez vos tireurs et faites un clic droit sur cet hex. Passez quand vous avez fini ici.',
  'screen.firstFire.ending':
    'Des unités ennemies se sont arrêtées en {hex} avec du mouvement en réserve : c’est votre dernière occasion de tirer sur elles à cet endroit avant qu’une autre unité ne bouge (SK1 3.3.1). Sélectionnez vos tireurs (Maj-clic sur les hex, cochez les unités), puis faites un clic droit sur la pile (ou un appui long) : {fire} Ou passez.',
  'screen.firstFire.select':
    'Sélectionnez vos tireurs (Maj-clic sur les hex, cochez les unités), puis faites un clic droit sur la pile en mouvement (ou un appui long) : {fire} Ou passez et laissez-les poursuivre.',
  'screen.firstFire.fire': 'Feu !',
  'screen.firstFire.motionHint':
    'Un véhicule peut aussi tenter de passer en Motion au lieu de tirer (SK4 3.3.2.1) : un dr inférieur ou égal aux MP dépensés par l’unité en mouvement dans sa LOS le met en Motion et lui permet de changer d’orientation.',
  'screen.firstFire.motionAttempt': 'Tentative de Motion : {vehicle} {arrow} dr ≤ {mp}',
  'screen.firstFire.rofChoice':
    'ROF conservée : {weapons}. Tirez à nouveau (sans marqueur), ou renoncez à la ROF pour laisser plutôt la FP résiduelle de l’attaque en {hex} (SK1 3.3.1). Passer conserve la ROF.',
  'screen.list.and': '{list} et {last}',
  'screen.beneath.enter': 'Entrer en {hex}',
  'screen.beneath.enterMf': 'Entrer en {hex} ({mf} MF)',
  'screen.beneath.onTopHint':
    'Au-dessus du retranchement ({name}) : First Fire et FFMO comme d’habitude',
  'screen.beneath.alongTrench': 'Par la tranchée jusqu’en {hex} ({mf} MF)',
  'screen.beneath.goBeneath': 'Entrer et descendre dans le retranchement ({name}, {mf} MF)',
  'screen.beneath.alongTrenchHint':
    'Tranchées reliées : un MF quel que soit le terrain, à l’abri de bout en bout, ni FFNAM, ni FFMO, ni tir au jugé (ASLRB B27.54)',
  'screen.beneath.goBeneathHint':
    'Une seule dépense : pas de First Fire entre-temps, +2 TEM et pas de FFMO une fois dedans ; la FP résiduelle et les tirs au jugé frappent encore à l’entrée (ASLRB B27.4)',
  'screen.minefield.enter': 'Entrer en {hex} (attaque des mines)',
  'screen.minefield.enterMf': 'Entrer en {hex} (attaque des mines) · {cost} MF',
  'screen.minefield.enterMp': 'Entrer en {hex} (attaque des mines) · {cost} MP',
  'screen.minefield.enterHint':
    'Le champ de mines attaque la pile à l’entrée, puis de nouveau à la sortie (ASLRB B28.41)',
  'screen.minefield.tb': 'Entrer par le TB (2× MF, pas d’attaque, −1 au First Fire)',
  'screen.minefield.tbCost': 'Entrer par le TB (2× MF, pas d’attaque, −1 au First Fire) · {cost}',
  'screen.minefield.tbVehicle': 'Entrer par le TB (2× MP, pas d’attaque)',
  'screen.minefield.tbVehicleCost': 'Entrer par le TB (2× MP, pas d’attaque) · {cost}',
  'screen.minefield.tbHint':
    'Deux fois le coût normal à travers un côté d’hex de Trail Break, sans attaque du champ de mines (ASLRB B28.61, B13.4212)',
  'screen.minefield.clear': 'Entrer et déblayer (tous les MF, TI, TB partiel)',
  'screen.minefield.notFromHere': 'Pas depuis ici',
  'screen.minefield.tbToward': 'TB en sortie vers {hex}',
  'screen.minefield.tbTowardSide': 'TB en sortie vers le côté d’hex {side}',
  'screen.minefield.tbTowardHint':
    'Si le déblaiement réussit, un Trail Break du côté d’hex vers {hex} jusqu’à celui-ci',
  'screen.minefield.clearHint':
    'Sans attaque : tous les MF dépensés pour entrer, TI ; un DR final ≤ 2 à la fin de la CCPh place le TB (ASLRB B24.74)',
  'screen.routWheel.into': 'Dérouter en {hex}',
  'screen.routWheel.groundHint':
    'Au sol de l’hex, hors de la casemate : Interdiction possible selon son terrain',
  'screen.routWheel.beneath': 'Dérouter dans le retranchement ({name}, +{mf} MF)',
  'screen.routWheel.beneathHint':
    'Les MF supplémentaires sont payés à l’entrée : pas d’Interdiction dans cet hex (ASLRB B27.41)',
  'screen.routWheel.pillbox': 'Dérouter dans la casemate (+{mf} MF, pas d’Interdiction ici)',
  'screen.routWheel.pillboxHint':
    'Un bâtiment pour la déroute : l’hex et la casemate en une seule dépense, donc pas d’Interdiction dans cet hex ; ses MF ne comptent pas pour le bâtiment le plus proche (ASLRB B30.5, B30.41, A10.531)',
  'screen.routWheel.onTopHint':
    'À travers l’hex, au-dessus du retranchement ({name}) : Interdiction possible selon son terrain',
  'screen.routWheel.intoLoc': 'Dérouter en {loc}',
  'screen.routWheel.connectionHint':
    'Sa seule action de la phase : la déroute s’y termine (S70 SSR 2)',
  'screen.routWheel.caveHint': 'Dans la Location de grotte (S70 SSR 2)',
  'screen.routWheel.outOfPillbox': 'Sortir de la casemate en déroute · 1 MF',
  'screen.routWheel.intoPillbox': 'Dérouter dans la casemate · 1 MF',
  'screen.routWheel.outOfPillboxHint': 'Au sol de l’hex, puis plus loin (ASLRB B30.4)',
  'screen.routWheel.intoPillboxHint':
    'Un bâtiment pour la déroute et le ralliement : une unité démoralisée à l’intérieur n’est jamais forcée de dérouter (ASLRB B30.5)',
  'screen.routWheel.stairsUp': 'Monter l’escalier au niveau {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDown': 'Descendre l’escalier au niveau {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDownGround': 'Descendre l’escalier · {mf} MF (B23.4)',
  'screen.routWheel.stairsHint':
    'Une étape de déroute vers une autre Location de cet hex (ASLRB A10.51 : la déroute se fait par Location ; B23.4 : l’escalier)',
  'screen.routWheel.stopHere': 'S’arrêter ici',
  'screen.routWheel.stopHereHint': 'Finir la déroute dans cet hex de bâtiment ou de bois',
  'screen.routWheel.endHere': 'Finir la déroute ici',
  'screen.routWheel.endHereHint':
    'Réduction en HS par le champ de mines : l’unité peut poursuivre sa déroute ou la finir ici (ASLRB B28.413)',
  'screen.routWheel.wire': 'dr de sortie des barbelés (passer sous les barbelés)',
  'screen.routWheel.wireHint':
    'Un dé : autant de MF de déroute pour passer dessous ; au-delà des MF restants, l’unité reste bloquée sur les barbelés (ASLRB B26.41)',
  'screen.routWheel.intoHint': 'La déroute continue dans cet hex',
  'screen.routWheel.routOn': 'Dérouter plus loin… cliquez sur un hex orange',
  'screen.routWheel.notReachedEnds':
    'L’unité n’a pas atteint d’hex de bâtiment ou de bois où elle peut finir ({ends}, marqués FIN DE DÉROUTE) : les hex orange sont ceux où elle peut aller ensuite',
  'screen.routWheel.notReached':
    'L’unité n’a pas atteint d’hex de bâtiment ou de bois où elle peut finir (marqués FIN DE DÉROUTE) : les hex orange sont ceux où elle peut aller ensuite',
  'screen.routWheel.rout': 'Faire dérouter {unit}',
  'screen.routWheel.stay': 'Rester ici',
  'screen.routWheel.mustRout': 'Doit dérouter : {reason}',
  'screen.routWheel.inPillbox':
    'Pas de déroute obligatoire : dans une casemate (ASLRB B30.5) ; l’unité peut tout de même recevoir un DM',
  'screen.routWheel.noRout': 'Ne déroute pas',
  'screen.routWheel.noHex': 'Aucun hex où dérouter',
  'screen.routWheel.noHexHint': 'Aucune déroute autorisée dans cette phase',
  'screen.routWheel.alone': 'Dérouter sans leader… cliquez sur un hex',
  'screen.routWheel.clickHex': 'Dérouter… cliquez sur un hex',
  'screen.routWheel.clickHexHint':
    'Sélectionnez l’unité ; les hex orange sont ceux où elle peut aller, cliquez sur l’un d’eux',
  'screen.routWheel.withLeader': 'Dérouter avec {leader}… cliquez sur un hex',
  'screen.routWheel.withLeaderHint':
    'Le leader déroute avec elle : son DRM aide le MC d’Interdiction, mais il meurt si celui-ci échoue',
  'screen.routWheel.withLeaderWoundedHint':
    'Le leader déroute avec elle : son DRM aide le MC d’Interdiction, mais il meurt si celui-ci échoue ; il est blessé, donc les deux ne déroutent que jusqu’où portent ses trois MF (SK1 3.6)',
  'screen.routWheel.withLeaderShortHint':
    'Le leader déroute avec elle : son DRM aide le MC d’Interdiction, mais il meurt si celui-ci échoue ; sa SW (ou une blessure) lui coûte des MF, et les deux ne déroutent que jusqu’où portent ses MF (ASLRB A10.711, A4.42, A17.2)',
  'screen.routWheel.withLeaderBarred': 'Dérouter avec {leader}',
  'screen.routWheel.mustRoutUnit': '{unit} (doit dérouter)',
  'screen.routWheel.cannotRout': 'Ne peut pas dérouter : {why}',
  'screen.routWheel.mayRout': 'Peut dérouter ou rester',
  'screen.routWheel.lowCrawl': 'Low Crawl',
  'screen.routWheel.lowCrawlHint': 'Le clic pour dérouter utilise le Low Crawl',
  'screen.routWheel.select': 'Sélectionner pour dérouter',
  'screen.routWheel.selectHint':
    'Sélectionnez ici la première unité démoralisée et un leader pour l’accompagner (SK1 3.6 : les unités déroutent une par une)',
  'screen.loc.cave': 'la grotte de {hex}',
  'screen.loc.connection': 'la Location de connexion',
  'screen.loc.pillbox': 'la casemate',
  'screen.loc.level': 'niveau {level}',
  'screen.loc.outsidePillbox': 'hors de la casemate',
  'screen.loc.ground': 'le niveau du sol',
  'screen.preview.hint': 'Afficher d’abord dans le panneau la FP, la colonne et les DRM',
  'screen.preview.attack': 'Aperçu de l’attaque',
  'screen.preview.attackAt': 'Aperçu de l’attaque · {label}',
  'screen.preview.pillbox': 'Casemate',
  'screen.preview.pillboxUnknown': 'Casemate (contenu inconnu)',
  'screen.preview.pillboxNames': 'Casemate : {names}',
  'screen.preview.outsideNames': 'Hors de la casemate : {names}',
  'screen.preview.locNames': '{loc} : {names}',
  'screen.preview.pillboxOnly': 'N’affecte que la casemate (ASLRB B30.34). {hint}',
  'screen.preview.outsideOnly':
    'N’affecte que les unités hors de la casemate (ASLRB B30.34). {hint}',
  'screen.preview.sprayLoc': '{hex} : {fp} FP → col. {column} · DRM {drm}',
  'screen.preview.headline': '{fp} FP → col. {column} · DRM {drm}',
  'screen.preview.residualOnly': 'aucune unité en mouvement ici : FP résiduelle seulement (A9.52)',
  'screen.connection.moveThese': 'Faire sortir ces {n} unités…',
  'screen.connection.moveUnit': 'Faire sortir {unit}…',
  'screen.connection.into': 'En {loc} · tous les MF',
  'screen.connection.intoHint': 'Elles ressortent dissimulées (S70 SSR 2)',
  'screen.connection.advance': 'Progresser en {loc}',
  'screen.connection.rout': 'Faire dérouter {unit} en {loc}',
  'screen.connection.setUpHere': 'Placer {unit} ici',
  'screen.connection.setUpGroup': 'Placer {n} unités ici',
  'screen.move.end': 'Finir le mouvement',
  'screen.move.cancel': 'Annuler le mouvement',
  'screen.move.cancelHint':
    'Aucun MF dépensé pour l’instant : elles peuvent encore se déplacer plus tard dans la phase',
  'screen.scenarioChoice.fallback': 'choix de scénario',
  'screen.scenarioChoice.resolveFirst': 'Résolvez d’abord {rule}',
  'screen.scenarioChoice.resolveHint':
    'Choisissez « Lancer le dr » ou « Pas ce tour-ci » dans le panneau des ordres avant de poursuivre la phase.',
  'screen.wheel.selectStack': 'Sélectionner la pile',
  'screen.wheel.selectStackHint': 'Sélectionner toutes les unités ici',
  'screen.gun.turnAndFire': 'Tourner la tourelle et tirer sur cet hex',
  'screen.gun.fireHere': 'Tirer sur cet hex',
  'screen.gun.turnAndFireHint':
    'La cible est hors de l’arc de tir de la tourelle : la tourelle tourne d’abord (DRM de To Hit)',
  'screen.gun.fireHereHint': 'Lancer le To Hit contre cet hex',
  'screen.gun.preview': 'Aperçu du tir',
  'screen.gun.previewHint': 'Afficher d’abord dans le panneau le nombre To Hit et les DRM',
  'screen.gun.cancel': 'Annuler le tir',
  'screen.bff.fireMgs': 'Faire tirer les MG sur cet hex',
  'screen.bff.fireMgsHint':
    'Moitié de la FP pendant la MPh, un quart tant que le véhicule n’est pas stoppé ; toute MG dont l’arc ne couvre pas la cible reste muette (SK4 3.3.2.2, 7.8)',
  'screen.bff.cancel': 'Annuler le tir des MG',
  'screen.bff.group': 'Bounding First Fire…',
  'screen.bff.groupHint':
    'Tirer en mouvement : le MA à +{from} à +{to} selon les MP dépensés dans la LOS de la cible (arrêtez-vous d’abord, sinon le dé le plus bas compte double) ; les MG à moitié de la FP, un quart tant que le véhicule n’est pas stoppé',
  'screen.bff.mgsHint':
    'Moitié de la FP pendant la MPh (un quart tant que le véhicule n’est pas stoppé) ; cliquez ensuite sur l’hex cible. Faire tirer les MG fait renoncer à la phase de tir d’exploitation.',
  'screen.bff.mgsHintMany':
    'Moitié de la FP pendant la MPh (un quart tant que le véhicule n’est pas stoppé) ; cliquez ensuite sur l’hex cible. Faire tirer les MG fait renoncer à la phase de tir d’exploitation. Toute MG dont l’arc ne couvre pas la cible reste muette.',
  'screen.bff.mgs': 'MG ({mgs})…',
  'screen.bff.mgOnly': '{mg} seulement…',
  'screen.setupLevel.cave': 'Placer dans la grotte',
  'screen.setupLevel.pillbox': {
    one: 'Placer dans la casemate (place pour {count} squad)',
    other: 'Placer dans la casemate (place pour {count} squads)',
  },
  'screen.setupLevel.level': 'Placer au niveau {level}',
  'screen.setupLevel.hill': 'Placer sur la colline',
  'screen.setupLevel.outsidePillbox': 'Placer hors de la casemate',
  'screen.setupLevel.ground': 'Placer au niveau du sol',
  'screen.setupLevel.hint':
    '{who} {where} ; cochez des unités dans la fiche de la pile pour n’en déplacer que certaines',
  'screen.setupLevel.pickedHint': '{who} {where}. Seul cet hex change. Tous les pions sont ensuite désélectionnés.',
  'screen.setupLevel.theseUnits': 'Ces {n} unités',
  'screen.setupLevel.inCave':
    'dans la Location de grotte, sous le pion de grotte (+2 TEM ; S70 SSR 2)',
  'screen.setupLevel.inPillbox':
    'dans la casemate, une Location à part entière (ASLRB B30.1, B30.111)',
  'screen.setup.concealLevel': '{label} : niveau {level}',
  'screen.setup.concealGround': '{label} : niveau du sol',
  'screen.setupLevel.onLevel': 'au niveau {level} du bâtiment (pion de niveau, ASLRB B23.421)',
  'screen.setupLevel.onGround': 'au niveau du sol',
  'screen.setupHide.ssr': 'SSR',
  'screen.setupHide.fieldPhone': 'ASLRB C1.23 : un Field Phone et son observateur',
  'screen.setupHide.showUnit':
    'Montrer {unit} et ses armes : les unités cachées sont placées sur la carte quand elles tirent ou se déplacent, ou qu’une unité ennemie entre ou tente d’entrer dans l’hex ({rule})',
  'screen.setupHide.hideUnit':
    'Cacher {unit} et ses armes : les unités cachées sont placées sur la carte quand elles tirent ou se déplacent, ou qu’une unité ennemie entre ou tente d’entrer dans l’hex ({rule})',
  'screen.setupHide.showStack':
    'Montrer cette pile et ses armes : les unités cachées sont placées sur la carte quand elles tirent ou se déplacent, ou qu’une unité ennemie entre ou tente d’entrer dans l’hex ({rule})',
  'screen.setupHide.hideStack':
    'Cacher cette pile et ses armes : les unités cachées sont placées sur la carte quand elles tirent ou se déplacent, ou qu’une unité ennemie entre ou tente d’entrer dans l’hex ({rule})',
  'screen.setupHide.gunHip':
    '{hint} ; un canon se cache en HIP avec son équipage (SK4 6.4), hors quota',
  'screen.setupHide.gunHipFull':
    '{hint} ; un canon en emplacement se cache en HIP avec son équipage servant (ASLRB A12.34), hors du quota',
  'screen.setupHide.quota': {
    one: '{hint} ; {se} sur {count} équivalent squad caché pour l’instant',
    other: '{hint} ; {se} sur {count} équivalents squad cachés pour l’instant',
  },
  'screen.fortSetup.inTheOpen': '{name} : placement à découvert',
  'screen.fortSetup.hidden': '{name} : placement caché',
  'screen.fortSetup.knownMinesHint':
    'Un champ de mines connu ou leurre est placé sur la carte (ASLRB B28.45, B28.47)',
  'screen.fortSetup.minesHint':
    'Un champ de mines est noté, jamais placé sur la carte tant qu’il n’attaque pas (ASLRB B28.1)',
  'screen.fortSetup.inTheOpenHint': 'Le placer sur la carte, à la vue de tous',
  'screen.fortSetup.hiddenHint':
    'Invisible jusqu’à ce qu’une unité ennemie en Good Order ait une LOS sur la fortification à 16 hex ou moins (à n’importe quelle portée hors d’un terrain de Concealment), qu’une unité à l’intérieur perde son Concealment, ou que son TEM soit revendiqué (ASLRB A12.33)',
  'screen.fortSetup.roadblockSide': 'Barrage routier : choisir le côté d’hex…',
  'screen.fortSetup.roadblockSideHint':
    'Le côté d’hex de route qu’il bloque : choisissez-en un sur la carte (ASLRB B29.1)',
  'screen.fortSetup.pillboxFace': 'Casemate : orienter vers…',
  'screen.fortSetup.pillboxFaceHint':
    'Arc de tir : {arc} · choisissez un sommet d’hex sur la carte (ASLRB B30.1)',
  'screen.fortSetup.pillboxFaceHintNone':
    'Arc de tir : aucun pour l’instant · choisissez un sommet d’hex sur la carte (ASLRB B30.1)',
  'screen.fortSetup.takeBack': 'Reprendre le pion {name}',
  'screen.fortSetup.takeBackHint': 'Retour au bandeau',
  'screen.setupBeneath.onTopWire': 'Placer sur les barbelés',
  'screen.setupBeneath.onTop': 'Placer sur le retranchement ({name})',
  'screen.setupBeneath.beneathWire': 'Placer sous les barbelés',
  'screen.setupBeneath.inFoxhole': {
    one: 'Placer dans le trou d’homme (place pour {count} squad)',
    other: 'Placer dans le trou d’homme (place pour {count} squads)',
  },
  'screen.setupBeneath.beneath': 'Placer dans le retranchement ({name})',
  'screen.setupBeneath.whereOnTopWire': 'sur le pion, à l’extérieur (ASLRB B26.4)',
  'screen.setupBeneath.whereBeneathWire': 'sous les barbelés (ASLRB B26.4)',
  'screen.setupBeneath.whereOnTopFoxhole': 'sur le pion, à l’extérieur (ASLRB B27.1, B27.12)',
  'screen.setupBeneath.whereInFoxhole': {
    one: 'dans le trou d’homme (place pour {count} squad) (ASLRB B27.1, B27.12)',
    other: 'dans le trou d’homme (place pour {count} squads) (ASLRB B27.1, B27.12)',
  },
  'screen.setupBeneath.whereOnTopTrench': 'sur le pion, à l’extérieur (ASLRB B27.51)',
  'screen.setupBeneath.whereBeneath': 'dans le retranchement ({name}) (ASLRB B27.51)',
  'screen.setupBeneath.vehicleOnTop': '{vehicle} : sur le retranchement ({name})',
  'screen.setupBeneath.vehicleBeneath': '{vehicle} : dans le retranchement ({name})',
  'screen.setupBeneath.vehicleOnTopHint':
    'De nouveau au-dessus : il peut se déplacer, mais un véhicule chenillé fait un Bog Check s’il change de VCA dans un hex de tranchée (ASLRB B27.55)',
  'screen.setupBeneath.vehicleBeneathHint':
    'Dans le retranchement ({name}) : en défilement de caisse, ne bouge jamais (ni MP de démarrage, ni changement de VCA, ni Motion), en dehors de sa capacité pour l’infanterie (ASLRB B27.51, B27.52)',
  'screen.dummy.add': 'Ajouter un « ? » leurre (reste {left} « ? » sur {total})',
  'screen.dummy.addStack': 'Ajouter une pile leurre (2 « ? ») (reste {left} « ? » sur {total})',
  'screen.dummy.notTerrain':
    'Terrain non listé en rouge sur la table des terrains : aucun « ? » de l’OB ne peut y être placé (ASLRB A12.12)',
  'screen.dummy.outside': '{why} (ASLRB A2.9)',
  'screen.dummy.big58Here':
    'Une pile leurre de ⅝" se trouve ici : elle n’accepte aucun « ? » de ½" (ASLRB A12.11)',
  'screen.dummy.notEnoughOb': 'Plus assez de « ? » : l’OB en donne {total}',
  'screen.dummy.notEnoughObStack':
    'Plus assez de « ? » : l’OB en donne {total}, et une pile leurre en demande deux (A12.1 footnote 18)',
  'screen.dummy.addHint':
    'Un « ? » sans rien dessous : il se déplace comme s’il couvrait une vraie unité jusqu’à ce que l’ennemi le démasque (ASLRB A12.11)',
  'screen.dummy.takeBack': 'Reprendre un « ? » leurre',
  'screen.dummy.loneBack':
    'Un « ? » ne peut pas rester seul : les deux repartent (A12.1 footnote 18)',
  'screen.dummy.oneBackTray': 'Un « ? » retourne au bandeau',
  'screen.dummy.oneBack': 'Un « ? » en moins',
  'screen.dummy.notEnoughEntering':
    'Plus assez de « ? » : les forces qui entrent en apportent {total}',
  'screen.dummy.notEnoughEnteringStack':
    'Plus assez de « ? » : les forces qui entrent en apportent {total}, et une pile leurre en demande deux (A12.1 footnote 18)',
  'screen.dummy.addEnteringHint':
    'Un « ? » de l’OB sans rien dessous, qui entre avec ces renforts ce tour-ci seulement (ASLRB A12.11)',
  'screen.dummy.big58Alone':
    'Une pile leurre de ⅝" n’accepte aucun autre « ? » ni aucune unité dessous dans sa Location (ASLRB A12.11)',
  'screen.dummy.add58Vehicle':
    'Ajouter une pile leurre de ⅝" (2 « ? ») comme véhicule (reste {left} « ? » sur {total})',
  'screen.dummy.add58VehicleHint':
    'Deux « ? » de ⅝" sans rien dessous, qui se font passer pour un véhicule ; ils entrent avec ces renforts ce tour-ci seulement (ASLRB A12.11, A12.2)',
  'screen.dummy.add58': 'Ajouter un « ? » de ⅝" à la pile leurre',
  'screen.dummy.noneLeftEntering': 'Plus aucun « ? » : les forces qui entrent en apportent {total}',
  'screen.dummy.add58Hint': 'Un « ? » de ⅝" de plus sur la pile (ASLRB A12.11)',
  'screen.dummy.takeBack58': 'Reprendre un « ? » de ⅝"',
  'screen.dummy.oneBack58': 'Un « ? » de ⅝" en moins',
  'screen.vehicleSetup.faceVehicle': 'Orienter {vehicle} vers…',
  'screen.vehicleSetup.face': 'Orienter vers…',
  'screen.vehicleSetup.vcaHint':
    'Arc de tir du véhicule : {spine} · choisissez un sommet d’hex sur la carte',
  'screen.vehicleSetup.tcaHint':
    'Arc de tir de la tourelle : {spine} · choisissez un sommet d’hex sur la carte',
  'screen.vehicleSetup.ceHint':
    'CE : l’équipage voit et tire mieux (pas de +1 BU au To Hit, coût de route à ½ MP) mais peut être touché (+2 DRM) ; BU : à l’abri des tirs, sauf de ceux qui atteignent l’AFV (SK4 7.7)',
  'screen.vehicleSetup.notDugIn': 'non enterré',
  'screen.vehicleSetup.digIn': 'Enterrer',
  'screen.vehicleSetup.digInHint':
    'Un AFV enterré ne quitte jamais son hex de setup et ne change jamais de VCA ; +{drm} au To Hit contre lui, et tout coup au but sur la caisse est un échec ({rule})',
  'screen.vehicleMove.smokeMortarHere': 'Smoke Mortar ici (sM{n})',
  'screen.vehicleMove.smokeMortarHereHint':
    'Un DR ≤ {n} (+1 BU, +2 tant que le véhicule n’est pas stoppé, plus toute Hindrance sur le trajet) place ici une Smoke dispersée (+2) pour 1 MP ; un échec ne coûte rien ({rule})',
  'screen.vehicleMove.moveWaiter': 'Déplacer {vehicle}',
  'screen.vehicleMove.stillMoving': {
    one: '{mover} est encore en mouvement : finissez d’abord ce mouvement',
    other: '{mover} sont encore en mouvement : finissez d’abord ce mouvement',
  },
  'screen.vehicleMove.endMovers': 'Finir le mouvement de {mover}',
  'screen.vehicleMove.endMoversHint':
    '{mover} finit son mouvement ; ce véhicule peut ensuite se déplacer',
  'screen.vehicleMove.endMoversDelayHint':
    '{mover} dépense ici en attente les MP qui lui restent et finit son mouvement ; ce véhicule peut ensuite se déplacer',
  'screen.vehicleMove.movesAs': 'Se déplace comme …',
  'screen.vehicleMove.movesAsHint':
    'Une pile leurre de 5/8" qui se fait passer pour un véhicule roule comme un type de véhicule de votre camp encore en jeu (ASLRB A12.11)',
  'screen.vehicleMove.start': 'Démarrer (1 MP)',
  'screen.vehicleMove.startAgain': 'Redémarrer (1 MP)',
  'screen.vehicleMove.carryOn': 'continuer (en Motion)',
  'screen.vehicleMove.startLower': 'démarrer (1 MP)',
  'screen.vehicleMove.bogHint':
    'Tentative de sortie de Bog : dr coloré × dr blanc en MP pour démarrer ; un 5 coloré embourbe, un 6 immobilise (SK4 7.6)',
  'screen.vehicleMove.redMpHint':
    'MP rouges : un DR de fiabilité mécanique à chaque démarrage (SK4 3.3.2)',
  'screen.vehicleMove.startHint':
    'Cliquez ensuite sur un hex vert devant ; tournez la caisse pour aller ailleurs',
  'screen.vehicleMove.stayPut': 'rester sur place (pas de MP de démarrage)',
  'screen.towing.withSmc': ' (avec {units})',
  'screen.towing.limber': 'Mettre {gun} en avant-train',
  'screen.towing.limberHint':
    'Son équipage le met en avant-train pour le remorquer (ASLRB C10.2) : aucun des deux ne peut tirer pendant le reste du tour de joueur ; choisissez ensuite son arc de tir sur la carte (l’axe actuel le conserve)',
  'screen.towing.unlimber': 'Mettre {gun} en batterie',
  'screen.towing.unlimberHint':
    'Son équipage le met en batterie pour tirer de nouveau normalement (ASLRB C10.2) : aucun des deux ne peut tirer pendant le reste du tour de joueur ; choisissez ensuite son arc de tir sur la carte',
  'screen.towing.hook': 'Atteler {gun}',
  'screen.towing.hookLoad': 'Atteler {gun} et charger son équipage',
  'screen.towing.hookHint':
    'La moitié des MP du véhicule, les deux tiers pour un M# cerclé (ASLRB C10.11) ; effectué après le Defensive First Fire, si l’équipage est toujours non PIN et en Good Order ; canon, équipage et véhicule sont alors TI. Choisissez l’arc de tir du canon sur la carte',
  'screen.towing.unhook': 'Dételer {gun}',
  'screen.towing.unhookHint':
    'La moitié des MP du véhicule, les deux tiers pour un M# cerclé (ASLRB C10.12) : un équipage ou un HS à bord descend avec le canon, qui est TI et ne peut pas être poussé ce tour de joueur. Choisissez son arc de tir sur la carte',
  'screen.towing.abandon': 'Abandonner {vehicle}',
  'screen.towing.abandonHint':
    'L’équipage intégré évacue en Good Order et le véhicule est abandonné (ASLRB D5.41) ; ses passagers descendent sous lui',
  'screen.towing.abandonUnhook': 'L’abandonner et dételer {gun}',
  'screen.towing.abandonUnhookHint':
    'L’équipage évacue et dételle au passage le canon remorqué (ASLRB D5.41, C10.12) ; choisissez l’arc de tir du canon sur la carte',
  'screen.towing.portee': 'Charger {gun} en portee sur {vehicle}',
  'screen.towing.porteeHint':
    'L’équipage dépense toute sa MPh (ASLRB C10.51) ; s’il est toujours non PIN et en Good Order, le canon est chargé dans le véhicule, orienté vers l’avant, et l’équipage et le véhicule sont TI',
  'screen.towing.porteeRear': 'Charger {gun} en portee sur {vehicle}, orienté vers l’arrière',
  'screen.towing.porteeRearHint':
    'Comme un chargement en portee, le canon orienté vers l’arrière du véhicule (ASLRB C10.53)',
  'screen.towing.unportee': 'Décharger {gun} de {vehicle}',
  'screen.towing.unporteeHint':
    'L’équipage dépense toute sa MPh (ASLRB C10.51) pour poser le canon à côté du véhicule',
  'screen.towing.reenter': 'Entrer dans {vehicle} comme équipage',
  'screen.towing.reenterHint':
    'L’équipage dépense toute sa MPh et devient l’équipage intégré du véhicule (ASLRB D5.42) ; le véhicule pourra se déplacer au prochain tour de joueur',
  'screen.towing.reenterHook': 'Entrer dans {vehicle} et atteler {gun}',
  'screen.towing.reenterHookHint':
    'Comme y entrer, en attelant aussi le canon (ASLRB D5.42, C10.11) ; choisissez l’arc de tir du canon sur la carte',
  'screen.passengers.board': 'Monter dans {vehicle}',
  'screen.passengers.boardHint':
    'Un MF pour monter (ASLRB D6.4) : ils sont à bord à la fin du mouvement, s’ils sont toujours non PIN et en Good Order ; le véhicule conserve un quart de ses MP pour chaque MF qui leur reste',
  'screen.passengers.unload': 'Débarquer les passagers',
  'screen.passengers.unloadHint':
    'Débarquer {units} sous le véhicule (ASLRB D6.5) : un quart de ses MP ; ils peuvent continuer avec ce qui reste de quatre MF avant que toute autre unité se déplace',
  'screen.passengers.routBeneath': 'Faire dérouter {unit} sous le véhicule',
  'screen.passengers.routBeneathHint':
    'Un passager démoralisé peut rester à bord, libre des obligations de déroute, ou dérouter sous son véhicule stoppé, ce qui prend toute sa déroute (ASLRB D6.1, D5.311)',
  'screen.vehicleMove.stayPutHint':
    'Commencer sa MPh stoppé, là où il se trouve : attendre, pointer la tourelle, faire un Bounding First Fire ou utiliser son dispositif fumigène, puis démarrer (1 MP) ou finir son mouvement (ASLRB D3.3 ; SK4 3.3.2.2)',
  'screen.vehicleMove.stayPutHintAsl':
    'Commencer sa MPh stoppé, là où il se trouve : attendre, pointer la tourelle, faire un Bounding First Fire ou utiliser son dispositif fumigène, puis démarrer (1 MP) ou finir son mouvement (ASLRB D3.3)',
  'screen.vehicleMove.wreck': 'retourner côté épave',
  'screen.vehicleMove.wreckHint':
    'Un seul véhicule par camp peut finir la MPh dans un hex : faites-en repartir un, ou retournez-en un côté épave (SK4 3.3.2)',
  'screen.vehicleMove.enterAll': 'Entrer avec tous les MP ({mp} MP)',
  'screen.vehicleMove.enterAllHint':
    'Dépenser tous les MP restants pour entrer dans cet hex sans s’arrêter, afin que le véhicule puisse finir son mouvement en Motion ({rule})',
  'screen.vehicleMove.stopFree': 'S’arrêter (gratuit)',
  'screen.vehicleMove.stop': 'S’arrêter (1 MP)',
  'screen.vehicleMove.stopHint': 'Un véhicule stoppé peut attendre, et redémarre pour 1 MP',
  'screen.vehicleMove.delayHint':
    'Dépenser des MP sans bouger : une seule occasion de Defensive First Fire pour toute l’attente ; ces MP comptent pour le DRM du Bounding First Fire (SK4 3.3.2.2). S fait attendre 1 MP ; le panneau latéral accepte n’importe quel nombre.',
  'screen.vehicleMove.delay': 'Attendre…',
  'screen.vehicleMove.delayMp': '{n} MP',
  'screen.vehicleMove.delayMpHint': 'Attendre ici {n} MP (reste {left})',
  'screen.vehicleMove.delayAll': 'Les {n} MP',
  'screen.vehicleMove.delayAllHint': 'Attendre ici avec le reste des MP, puis finir le mouvement',
  'screen.vehicleMove.hullNote':
    '1 MP par sommet d’hex (2 et un Bog Check en bois ou dans un bâtiment)',
  'screen.vehicleMove.turretNote': 'gratuit à chaque dépense de MP',
  'screen.vehicleMove.vcaHint': 'VCA : {spine} · choisissez un sommet d’hex sur la carte',
  'screen.vehicleMove.tcaHint': 'TCA : {spine} · choisissez un sommet d’hex sur la carte',
  'screen.vehicleMove.smokeMortar': 'Smoke Mortar (sM{n})',
  'screen.vehicleMove.smokeMortarHint':
    'Faites un clic droit sur un hex situé à 1 à 3 hex, dans la LOS et l’arc de tir de la tourelle de l’AFV, et choisissez « Smoke Mortar ici » ({rule})',
  'screen.vehicleMove.smokeDispenser': 'Dispositif fumigène ({kind}{n})',
  'screen.vehicleMove.smokeDispenserHint':
    'Un DR ≤ {n} (+1 BU) place une Smoke dispersée (+2) dans cet hex pour 1 MP ; un échec ne coûte rien ({rule})',
  'screen.vehicleMove.exit': 'Sortir de la carte',
  'screen.vehicleMove.exitHint': 'Quitter la carte',
  'screen.vehicleMove.exitMp': 'Sortir de la carte · {mp} MP',
  'screen.vehicleMove.exitEdgeHint':
    'Quitter la carte par ce bord (ou : cliquez sur l’hex au-delà)',
  'screen.vehicleMove.endStopped': 'Finir le mouvement (stoppé)',
  'screen.vehicleMove.endInMotion': 'Finir le mouvement (en Motion)',
  'screen.vehicleMove.endStoppedHint': 'Les MP restants sont dépensés ici en attente',
  'screen.vehicleMove.endInMotionHint': 'Un véhicule qui ne s’arrête pas reste en Motion',
  'screen.vehicleMove.endShortOf': 'Finir le mouvement en Motion, avant {hex}',
  'screen.vehicleMove.endShortOfHint':
    '{why}. Sans les MP pour entrer dans l’hex souhaité, un véhicule peut finir son mouvement en Motion ({rule})',
  'screen.vehicleMove.cancelHint':
    'Rien n’est encore dépensé : le véhicule peut encore agir plus tard dans la phase',
  'screen.dcCharge.group': 'Charge DC contre…',
  'screen.dcCharge.entry': '{unit} → {vehicle} en {hex}',
  'screen.dcCharge.entryHint':
    'Une charge Banzai isolée contre l’AFV ; si l’unité est encore non démoralisée dans son hex après le Defensive First Fire, elle l’attaque en CC avec une CCV de 5 et un DRM de -3, et la DC est consommée (SSR 2). L’unité doit voir l’AFV : c’est vérifié à la déclaration',
  'screen.dcCharge.groupHint':
    'Une charge Banzai isolée contre un AFV ennemi, par une unité qui possède une DC (SSR 2)',
  'screen.infantryMove.manhandle': 'Manhandling de {gun}',
  'screen.infantryMove.manhandleMany': 'Manhandling de {gun} ({n})',
  'screen.infantryMove.manhandleHint':
    'Pousser le canon hex par hex : MF doublés, un DR contre M{m} à chaque hex ; mouvement hasardeux',
  'screen.infantryMove.ewdHint': '{ewd}. {hint}',
  'screen.infantryMove.move': 'Déplacer',
  'screen.infantryMove.moveMany': 'Déplacer ({n})',
  'screen.infantryMove.moveAs': 'Déplacer en…',
  'screen.infantryMove.doubleTime': 'Double Time (CX)',
  'screen.infantryMove.doubleTimeHint': 'MF supplémentaires ; les unités passent en CX',
  'screen.infantryMove.assault': 'Mouvement d’assaut',
  'screen.infantryMove.assaultHint':
    'Un seul hex ; pas de bonus de Defensive First Fire contre ce mouvement',
  'screen.infantryMove.dashNoRoad': 'Aucun hex de route à côté de cette pile (ASLRB A4.63)',
  'screen.infantryMove.dash': 'Bond…',
  'screen.infantryMove.dashHint':
    'À travers la route jusqu’à une Location de l’autre côté, les deux entrées d’hex dans la limite des MF : cliquez ensuite sur un hex d’arrivée orange. Le First Fire contre la pile sur la route est un Area Fire, artillerie +2 (Case J), pour chaque tireur pour qui aucune des deux extrémités n’est en Open Ground (ASLRB A4.63)',
  'screen.infantryMove.removeMines':
    'Retirer les mines antichar (1 MF ; retirées à la fin de la MPh)',
  'screen.infantryMove.removeMinesHint':
    'L’infanterie qui n’est alors ni PIN ni démoralisée les retire à la fin de la MPh (ASLRB B28.53)',
  'screen.infantryMove.wire': 'Passer sous les barbelés (dr de sortie des barbelés)',
  'screen.infantryMove.wireHint':
    'Chaque unité sur les barbelés lance un dé et dépense autant de MF pour passer dessous (sans DRM de leadership) ; un dr supérieur à ses MF restants la laisse bloquée sur les barbelés pour cette MPh. Le DÉFENSEUR voit le dr avant de tirer (ASLRB B26.4)',
  'screen.infantryMove.lateDoubleTime': 'Double Time maintenant…',
  'screen.infantryMove.lateDoubleTimeHint':
    'Un MF de plus, et un pion CX immédiatement (son IPC réduit de un) pour le reste du mouvement (ASLRB A4.5)',
  'screen.infantryMove.stillMovingIn': {
    one: '{units} en {hex} est encore en mouvement : finissez d’abord ce mouvement',
    other: '{units} en {hex} sont encore en mouvement : finissez d’abord ce mouvement',
  },
  'screen.infantryMove.stillMoving': {
    one: '{units} est encore en mouvement : finissez d’abord ce mouvement',
    other: '{units} sont encore en mouvement : finissez d’abord ce mouvement',
  },
  'screen.infantryMove.endMoveIn': 'Finir le mouvement en {hex}',
  'screen.infantryMove.endOthersHint': 'Arrêt de {units} ; cette pile peut ensuite se déplacer',
  'screen.infantryMove.stopTicked': 'Arrêter {units} ici',
  'screen.infantryMove.stopTickedHint':
    'Finir leur mouvement pour cette phase ; les autres ({rest}) continuent',
  'screen.infantryMove.goOnWith': 'Continuer d’abord avec {units}',
  'screen.infantryMove.goOnWithHint':
    'Les autres ({rest}) attendent ici et se déplacent ensuite, en gardant leurs MF restants',
  'screen.infantryMove.endGroup': 'Finir le mouvement (ce groupe)',
  'screen.infantryMove.endResumedHint':
    'Arrêt ici de {units} pour cette phase, avec les MF restants ; cliquez plutôt sur un hex pour poursuivre leur mouvement',
  'screen.infantryMove.stopHere': 'S’arrêter ici…',
  'screen.infantryMove.stopHereHint':
    'Finir le mouvement d’une unité pour cette phase ; les autres continuent',
  'screen.infantryMove.cancelIn': 'Annuler le mouvement en {hex}',
  'screen.infantryMove.cancelHint':
    'Aucun MF dépensé pour l’instant : mouvement encore possible plus tard dans la phase pour {units}',
  'screen.infantryMove.exitHint': 'Quitter la carte pour des VP de sortie',
  'screen.split.ownNew': 'avec son propre nouveau « ? »',
  'screen.split.withN': 'avec {n} « ? »',
  'screen.split.ownNewHint':
    'Cette partie part sous un « ? » nouvellement créé (A12.11) ; la pile garde son « ? »',
  'screen.split.withNHint':
    'Elle prend {n} des « ? » de la pile et reçoit en plus son propre nouveau « ? » (A12.11)',
  'screen.split.unitHint': 'Détacher cette unité de la pile dissimulée (A12.11)',
  'screen.split.dummies': '{n} « ? »',
  'screen.split.dummiesFirstHint':
    'Une pile leurre de {n} « ? » s’en va et reçoit son propre nouveau « ? » ; {stay} restent (A12.11 ; Q&A : 3 en 2 + 2)',
  'screen.split.dummiesHint':
    'Une pile leurre de {n} « ? » s’en va ; {stay} restent (A12.11 ; Q&A : 3 en 2 + 2)',
  'screen.split.group': 'Détacher…',
  'screen.split.groupHint':
    'Une partie de cette pile dissimulée se déplace ; chaque partie garde un « ? » (A12.11)',
  'screen.split.asLeader': 'Se déplacer comme avec un leader (6 MF)',
  'screen.split.asLeaderHint':
    'Une pile leurre se déplace comme si elle contenait une vraie unité, bonus de leader compris (A12.11) ; l’ennemi voit les MF dépensés, jamais les MF restants (A12.16)',
  'screen.entrenchMove.into': 'Dans le retranchement ({name}, {mf} MF)',
  'screen.entrenchMove.outOf': 'Hors du retranchement ({name}, {mf} MF)',
  'screen.entrenchMove.intoHint':
    'Un MF à part, sur lequel le DÉFENSEUR peut tirer d’abord (ASLRB A8.12) ; dedans : +2 TEM, pas de FFMO (B27.3, B27.42)',
  'screen.entrenchMove.intoFreeHint':
    'Un MF à part, sur lequel le DÉFENSEUR peut tirer d’abord (ASLRB A8.12) ; dedans : +2 TEM, pas de FFMO (B27.3, B27.42). Gratuit tant que le pion est caché (A12.33)',
  'screen.entrenchMove.outOfHint':
    'Un MF à part, sur lequel le DÉFENSEUR peut tirer (ASLRB A8.12, B27.4) ; au-dessus, le TEM de l’hex s’applique, et le FFMO en Open Ground',
  'screen.pillboxMove.out': 'Sortir de la casemate ({mf} MF)',
  'screen.pillboxMove.into': 'Entrer dans la casemate ({mf} MF)',
  'screen.pillboxMove.outHint':
    'Un MF à part, vers le sol de l’hex, où le DÉFENSEUR peut tirer sur la pile (ASLRB B30.4, B30.33)',
  'screen.pillboxMove.intoHint':
    'Un MF à part, après tout First Fire sur l’hex (ASLRB B30.4 EX, B30.33) ; dedans : modification de défense CA ou NCA de la casemate, LOS vers l’extérieur seulement par son arc de tir (B30.112, B30.113, B30.2)',
  'screen.pillboxMove.intoFreeHint':
    'Un MF à part, après tout First Fire sur l’hex (ASLRB B30.4 EX, B30.33) ; dedans : modification de défense CA ou NCA de la casemate, LOS vers l’extérieur seulement par son arc de tir (B30.112, B30.113, B30.2). Gratuit tant qu’elle est cachée (A12.33)',
  'screen.pillboxMove.trench': 'Dans la tranchée ({mf} MF)',
  'screen.pillboxMove.trenchHint':
    'Du bunker vers la tranchée de son hex, comme si le bunker était une tranchée : les MF de la casemate, pas de MF de tranchée (ASLRB B30.8)',
  'screen.stairs.level': 'Niveau {level} · {mf} MF',
  'screen.stairs.ground': 'Rez-de-chaussée · {mf} MF',
  'screen.stairs.upHint':
    'Monter l’escalier de {hex} (ASLRB B23.4) ; le défenseur peut y tirer sur la pile',
  'screen.stairs.downHint':
    'Descendre l’escalier de {hex} (ASLRB B23.4) ; le défenseur peut y tirer sur la pile',
  'screen.caveMove.into': 'En {loc} · {mf} MF',
  'screen.caveMove.connectionHint':
    'Hors de vue, noté en secret ; y entrer est la seule action de l’unité dans cette phase (S70 SSR 2)',
  'screen.caveMove.intoHint':
    'Sous le pion de grotte : +2 TEM, pas de LOS vers les collines (S70 SSR 2)',
  'screen.caveMove.hill': 'Sur la colline · {mf} MF',
  'screen.caveMove.hillHint': 'Dans {hex} même, au-dessus de la grotte',
  'screen.placeDc.none': 'Aucun hex adjacent où poser la DC',
  'screen.placeDc.label': 'Poser une DC…',
  'screen.placeDc.hint':
    'Cliquez ensuite sur un hex orange : un hex adjacent, y compris tenu par l’ennemi. La pose coûte les MF qu’il faudrait pour y entrer, dépensés dans cet hex : posez-la donc avant que la pile n’ait plus de MF ou ne finisse son mouvement (SK1 4.3 ; si un AFV ennemi s’y trouve, c’est lui la cible : un PAATC d’abord, SK4 4.3)',
  'screen.locTask.where': ' (niveau {level})',
  'screen.locTask.labelWhere': '{label}{where}',
  'screen.kindle.notBurnable': '{terrain} n’est pas un terrain combustible (ASLRB B25.1)',
  'screen.kindle.ablaze': 'La Location est déjà en feu',
  'screen.kindle.needsLeader':
    'Seule une unité empilée avec un leader en Good Order peut mettre le feu, ou un SMC seul (ASLRB B25.11)',
  'screen.kindle.noInfantry':
    'Aucune infanterie en Good Order non PIN ici qui n’ait pas tiré dans cette phase',
  'screen.kindle.label': 'Mettre le feu…{where}',
  'screen.kindle.hint':
    'Tenter d’allumer des flammes ({terrain}) : numéro de mise à feu {n} ; toutes les tentatives ici sont prédésignées d’un coup (ASLRB B25.11)',
  'screen.entrench.alreadyBeneath': 'Déjà dans le retranchement ({name}) (ASLRB B27.11)',
  'screen.entrench.alreadyEntrenched': 'Déjà dans le retranchement (ASLRB B27.11)',
  'screen.entrench.noMmc':
    'Aucun MMC en Good Order non PIN ici qui n’ait ni tiré ni reçu de tâche dans cette phase (ASLRB B27.11)',
  'screen.entrench.label': 'Se retrancher…',
  'screen.entrench.hint':
    'Chaque squad ou HS coché fait son propre DR : un trou d’homme 1S sur un DR final ≤ 5 ; chaque participant est en TI pour le tour de joueur (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrm':
    'Chaque squad ou HS coché fait son propre DR : un trou d’homme 1S sur un DR final ≤ 5 ({drms}) ; chaque participant est en TI pour le tour de joueur (ASLRB B27.11, A4.8)',
  'screen.entrench.hintGrow':
    'Chaque squad ou HS coché fait son propre DR : un trou d’homme 1S sur un DR final ≤ 5, ce qui agrandit d’une taille le retranchement présent ici ({name}) ; chaque participant est en TI pour le tour de joueur (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrmGrow':
    'Chaque squad ou HS coché fait son propre DR : un trou d’homme 1S sur un DR final ≤ 5 ({drms}), ce qui agrandit d’une taille le retranchement présent ici ({name}) ; chaque participant est en TI pour le tour de joueur (ASLRB B27.11, A4.8)',
  'screen.rallyName.in': '{unit} en {hex}',
  'screen.rallyName.inDm': '{unit} en {hex} (DM)',
  'screen.rallyName.dm': '{unit} (DM)',
  'screen.rallyWheel.rallyAll': '{leader} rallie toutes les unités',
  'screen.rallyWheel.selfRally': 'Autoralliement de {unit}',
  'screen.rallyWheel.rally': '{leader} rallie {unit}',
  'screen.rallyWheel.rallyBroken': '{leader} rallie {n} unités démoralisées',
  'screen.rallyWheel.group': 'Rallier',
  'screen.usmc.deploy': 'Déployer {unit} (NTC)',
  'screen.usmc.deployHint':
    'Réussir un NTC pour scinder le squad en deux demi-squads 3-4-8 : sa seule action de la phase de ralliement (SK4 8.4)',
  'screen.usmc.recombine': 'Recombiner en un 7-6-8 ({leader})',
  'screen.usmc.recombineHint':
    'Deux demi-squads 3-4-8 en Good Order, avec un leader en Good Order, deviennent un 7-6-8 : leur seule action de la phase de ralliement (SK4 8.4.1)',
  'screen.usmc.deployNtc': 'Déployer (NTC)',
  'screen.dm.entry': '{label} : {unit}',
  'screen.dm.group': 'DM…',
  'screen.fireWheel.atHex': 'Tirer sur cet hex',
  'screen.fireWheel.banzaiHint':
    'Impulsion Banzai terminée : le défenseur peut tirer sur n’importe quel hex Banzai (SK4 8.1.8.6). {hex} revient après celui-ci',
  'screen.fireWheel.banzaiNow': 'Tirer maintenant sur cet hex Banzai',
  'screen.fireWheel.banzaiNowHint':
    'Passer d’abord à cet hex Banzai, puis choisir les tireurs ; {hex} revient ensuite (SK4 8.1.8.6)',
  'screen.fireWheel.blind': 'Tirer sur cet hex (aucun ennemi vu)',
  'screen.fireWheel.blindHint':
    'Area Fire sur un hex où vous ne voyez aucun ennemi : tout ce qui y est caché est attaqué à moitié de la FP et révélé s’il est touché ({rule}) ; sinon le tir est perdu',
  'screen.fireWheel.ftAfvHint':
    'Prédésigner l’AFV : un jet To Kill sur la table HE & Flame (TK 8, ½ à 2 hex, +1 CE, +2 découvert), blindage ignoré ; à TK ou moins, il est détruit (ASLRB C7.5), sinon un équipage CE subit une attaque collatérale (SK4 4.2, 7.12)',
  'screen.fireWheel.ftAt': 'Lance-flammes contre {vehicle}',
  'screen.fireWheel.ftHexHint':
    'Une attaque sur l’IFT contre l’hex : elle ne touche jamais un AFV en BU, seulement un équipage CE (SK4 4.2, 7.7)',
  'screen.fireWheel.atHexHint': 'Résoudre le tir déclaré contre cet hex',
  'screen.fireWheel.atPillbox': 'Tirer sur la casemate',
  'screen.fireWheel.atPillboxUnknown': 'Tirer sur la casemate (contenu inconnu)',
  'screen.fireWheel.atPillboxUnits': 'Tirer sur la casemate : {units}',
  'screen.fireWheel.atLoc': 'Tirer sur {loc} : {units}',
  'screen.fireWheel.pillboxHint': 'N’affecte que la casemate (ASLRB B30.34)',
  'screen.fireWheel.outsidePillboxHint':
    'N’affecte que les unités hors de la casemate (ASLRB B30.34)',
  'screen.fireWheel.atLocHint': 'Résoudre le tir déclaré contre {hex} seulement',
  'screen.fireWheel.fire': 'Tirer',
  'screen.fireWheel.fireN': 'Tirer ({n})',
  'screen.fireWheel.noLeader': 'Sans leader',
  'screen.fireWheel.fireHint': 'Marquer ces unités comme tireuses, puis choisir la cible',
  'screen.fireWheel.rofAgain': 'Refaire tirer {weapons} (ROF)',
  'screen.fireWheel.rofHint':
    'L’arme seule, grâce à la cadence de tir qu’elle a gardée ; un leader qui l’a dirigée peut la diriger à nouveau (SK4 1.2.3)',
  'screen.fireWheel.ftPinned': 'Une unité PIN ne peut pas utiliser de FT ({rule})',
  'screen.fireWheel.ftBy': 'Tirer au lance-flammes ({unit})',
  'screen.fireWheel.ft': 'Tirer au lance-flammes',
  'screen.fireWheel.ftHint':
    'Le FT tire seul, sans Fire Group ni leader ({rule}) : choisissez la cible, 24 FP à 1 hex ou 12 à 2',
  'screen.fireWheel.addToGroup': 'Ajouter au Fire Group',
  'screen.fireWheel.noLeaderUndirected': 'Sans leader (non dirigé)',
  'screen.fireWheel.addToGroupHint': 'Tirer avec les unités déclarées (hex adjacents seulement)',
  'screen.fireWheel.addNoLeaderHint':
    'Pas de leader ici : un Fire Group dirigé en demande un dans chaque hex',
  'screen.fireWheel.cancel': 'Annuler le tir',
  'screen.fireWheel.cancelHint': 'Retirer le marqueur de tir',
  'screen.fireWheel.cancelGun': 'Annuler le tir du canon',
  'screen.fireWheel.directedBy': 'Dirigé par {leader}',
  'screen.pf.hint':
    'Test de PF : il faut {need}, soit un 1-3 final ; puis To Hit {toHit} ; HEAT To Kill 31, ou 16 FP contre une unité dans un bâtiment ; un 6 original donne un PIN',
  'screen.pf.toHitAt': '{th} à {range}',
  'screen.pf.fireAtVehicle': 'Tirer au Panzerfaust sur {vehicle}',
  'screen.pf.fireAtHex': 'Tirer au Panzerfaust sur cet hex',
  'screen.pf.cancel': 'Annuler le Panzerfaust',
  'screen.gunShot.fireAtVehicle': 'Tirer sur {vehicle}',
  'screen.gunShot.turnFireAtVehicle': 'Tourner le canon et tirer sur {vehicle}',
  'screen.gunShot.atVehicleHint':
    'Lancer le To Hit contre {vehicle} ; un échec de moins de {n} peut encore toucher un autre véhicule de l’hex (ASLRB A5.132)',
  'screen.gunShot.previewVehicle': 'Aperçu du tir sur {vehicle}',
  'screen.gunShot.previewHint': 'Afficher d’abord dans le panneau le nombre To Hit et les DRM',
  'screen.gunShot.turnFireAtHex': 'Tourner le canon et tirer sur cet hex',
  'screen.gunShot.turnHint':
    'La cible est hors de l’arc de tir : le canon tourne d’abord (DRM de To Hit)',
  'screen.gunShot.atHexHint': 'Lancer le To Hit contre cet hex',
  'screen.gunShot.preview': 'Aperçu du tir',
  'screen.reaction.kindSquad': 'squad',
  'screen.reaction.kindHs': 'HS',
  'screen.reaction.kindCrew': 'équipage',
  'screen.reaction.label': '{unit} : CC Reaction Fire',
  'screen.reaction.labelSff': '{unit} : CC Reaction Fire (Subsequent First Fire)',
  'screen.reaction.labelFpf': '{unit} : CC Reaction Fire (Final Protective Fire)',
  'screen.reaction.ccvFired': '{ccv} −1 (déjà tiré)',
  'screen.reaction.hint':
    'PAATC d’abord (DR ≤ moral), puis CCV {ccv} : DR < CCV détruit le véhicule, = l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 s’il est CE',
  'screen.reaction.hintFpf':
    'PAATC d’abord (DR ≤ moral), puis CCV {ccv} : DR < CCV détruit le véhicule, = l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 s’il est CE ; FPF : un NMC sur le DR',
  'screen.reaction.hintLeader':
    'CCV {ccv} : DR < CCV détruit le véhicule, = l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 s’il est CE',
  'screen.reaction.hintLeaderFpf':
    'CCV {ccv} : DR < CCV détruit le véhicule, = l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 s’il est CE ; FPF : un NMC sur le DR',
  'screen.reaction.withLabel': '{unit} avec {leader} : CC Reaction Fire',
  'screen.reaction.atmmLabel': '{unit} : CC Reaction Fire avec une ATMM',
  'screen.reaction.withAtmmLabel': '{unit} avec {leader} : CC Reaction Fire avec une ATMM',
  'screen.reaction.atmmHint':
    'D’abord un dr de test d’ATMM (ASLRB C13.7) : +1 HS/équipage, +1 CX, +1 véhicule non blindé ; sur 1-3, l’attaque reçoit -3 (pas sur un 12 original), un 6 original rend PIN (CCV -1)',
  'screen.reaction.ccvLeader': '{ccv} (+1 pour le leader)',
  'screen.reaction.ccvLeaderFired': '{ccv} (+1 pour le leader) −1 (déjà tiré)',
  'screen.reaction.withHint':
    'Une seule attaque commune : PAATC d’abord pour le {kind}, puis CCV {ccv} : DR < CCV détruit le véhicule, = l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 s’il est CE. Les deux sont marqués comme ayant tiré (SK4 3.3.4, 3.8)',
  'screen.reaction.withHintLead':
    'Une seule attaque commune : PAATC d’abord pour le {kind}, puis CCV {ccv}, leadership {lead} : DR < CCV détruit le véhicule, = l’immobilise ; +2 tant qu’il n’est pas stoppé, −1 s’il est CE. Les deux sont marqués comme ayant tiré (SK4 3.3.4, 3.8)',
  'screen.pfWay.notFirePhase': 'Pas une phase de tir',
  'screen.pfWay.vehicleNoBackblast': 'Sur un véhicule · +2 au To Hit (sans Backblast)',
  'screen.pfWay.vehicleBackblast': 'Sur un véhicule · subir le Backblast',
  'screen.pfWay.vehicle': 'Sur un véhicule',
  'screen.pfWay.infantryNoBackblast':
    'Sur de l’infanterie dans un bâtiment ou un canon · +2 au To Hit',
  'screen.pfWay.infantryBackblast': 'Sur de l’infanterie dans un bâtiment ou un canon · Backblast',
  'screen.pfWay.infantry': 'Sur de l’infanterie dans un bâtiment ou un canon',
  'screen.pfWay.desperationOnly':
    'D’ici, seulement avec la pénalité de Desperation : l’attaque de Backblast sur tous ceux de la Location (ASLRB C13.8, C13.81)',
  'screen.pfWay.pinnedBackblast':
    'Un tireur PIN ne peut pas prendre le +2 au lieu du Backblast (ASLRB C13.8)',
  'screen.pfWay.directed': '{label} · dirigé par {leader}',
  'screen.pfWay.directedHint':
    'Son DRM de leadership modifie le DR de To Hit ; il ne dirige aucun autre tir dans cette phase',
  'screen.pfWay.unit': 'Panzerfaust : {unit}',
  'screen.pfWay.unitGroup': 'Panzerfaust : {unit}…',
  'screen.pfWay.left': {
    one: '{count} tir de PF restant dans ce scénario ; d’abord un test de PF, dr ≤ 3 ({rule}), puis choisissez l’hex cible',
    other:
      '{count} tirs de PF restants dans ce scénario ; d’abord un test de PF, dr ≤ 3 ({rule}), puis choisissez l’hex cible',
  },
  'screen.gunFire.atVehicle': '{name} sur un véhicule',
  'screen.gunFire.menuOne': '{label} · {shot}',
  'screen.gunFire.menu': '{label}…',
  'screen.gunFire.swFiredOwnFp':
    '{sw} a tiré dans cette phase (une SW ne peut pas faire d’Intensive Fire) ; l’unité qui la porte peut encore tirer avec sa propre FP',
  'screen.gunFire.swFiredOwnFpToo':
    '{sw} a tiré dans cette phase (une SW ne peut pas faire d’Intensive Fire) ; l’unité qui la porte a aussi tiré avec sa propre FP dans cette phase',
  'screen.gunFire.swHolderFirstFire':
    'L’unité qui porte {sw} est marquée First Fire, et {sw} avec elle ({rule}) ; une SW ne peut pas faire d’Intensive Fire',
  'screen.gunFire.ifeAdjacent': '{name} : {ife} sur une unité adjacente',
  'screen.gunFire.ifeFpf': '{name} : {ife} en FPF',
  'screen.gunFire.ifeSff': '{name} : {ife} en Subsequent First Fire',
  'screen.gunFire.fire': 'Tirer avec {name}',
  'screen.gunFire.rclPair': 'Tirer ({pair}, sans pénalité)',
  'screen.gunFire.rclPairHint':
    'Deux SMC de sa nationalité tirent au canon sans recul sans pénalité ; aucun des deux ne peut diriger d’autre tir ce tour de joueur, et aucun leader ne dirige le tir (ASLRB C12.21)',
  'screen.gunFire.intensive': 'Intensive Fire : {name}',
  'screen.gunFire.intensiveHint':
    'Un tir de plus après la perte de la ROF : +2 au To Hit, B# -2 (SK4 3.2.4)',
  'screen.gunFire.intensiveHintAsl':
    'Un tir de plus après la perte de la ROF : +2 au To Hit, B# -2 (ASLRB C5.6)',
  'screen.gunFire.noIntensive': 'Pas d’Intensive Fire possible : « No IF » sur le pion (SK4 3.2.4)',
  'screen.gunFire.noIntensiveAsl':
    'Pas d’Intensive Fire possible : « No IF » sur le pion (ASLRB C5.6)',
  'screen.gunFire.intensiveCrewHint':
    'Son équipage est marqué First Fire : un tir en Intensive Fire sur un hex adjacent, +2 au To Hit, B# -2 (SK4 3.2.4, 3.3.3)',
  'screen.gunFire.intensiveCrewHintAsl':
    'Son équipage est marqué First Fire : un tir en Intensive Fire sur un hex adjacent, +2 au To Hit, B# -2 (ASLRB A8.4, C5.6)',
  'screen.gunFire.ifeAdjacentHint':
    'Marqué First Fire : son IFE tire sur une unité adjacente à moitié de la FP (doublée en PBF), B# -2 ({rule})',
  'screen.gunFire.againIntensive': '{name} à nouveau (Intensive Fire)',
  'screen.gunFire.againIntensiveHint':
    'Un canon marqué First Fire ne tire à nouveau qu’en Intensive Fire ({rule})',
  'screen.gunFire.ifeFpfHint':
    'Final Protective Fire comme une MG : moitié de la FP (doublée en PBF), B# -2 ; son équipage subit ensuite un NMC sur le DR original ({rule})',
  'screen.gunFire.ifeSffHint':
    'Subsequent First Fire comme une MG : moitié de la FP, B# -2 ; pas d’Intensive Fire ({rule})',
  'screen.gunFire.fireHint': 'Choisissez comment le canon tire, puis choisissez la cible',
  'screen.gunFire.fireHintSw': 'Choisissez comment {sw} tire, puis choisissez la cible',
  'screen.street.label': '{unit} : combat de rue en {hex} (A11.8)',
  'screen.street.vehicle': 'le véhicule',
  'screen.street.hint':
    'CC Reaction Fire sur {vehicle} : PAATC d’abord, puis une attaque en CC contre lui à -1 d’Ambush de combat de rue (+2 tant qu’il n’est pas stoppé) ; le véhicule ne riposte pas, et l’unité revient en {hex} (ASLRB A11.8, D7.211)',
  'screen.street.hintLeader':
    'CC Reaction Fire sur {vehicle} : une attaque en CC contre lui à -1 d’Ambush de combat de rue (+2 tant qu’il n’est pas stoppé) ; le véhicule ne riposte pas, et l’unité revient en {hex} (ASLRB A11.8, D7.211)',
  'screen.defVehicle.motion': 'tentative de Motion',
  'screen.defVehicle.motionHint':
    'dr ≤ {mp} (les MP/MF dépensés par l’unité en mouvement dans la LOS de ce véhicule) ; en cas de réussite, il passe en Motion (aucun marqueur de tir nécessaire) et peut alors changer librement de VCA/TCA',
  'screen.defVehicle.motionHintInMotion':
    'dr ≤ {mp} (les MP/MF dépensés par l’unité en mouvement dans la LOS de ce véhicule) ; en cas de réussite, il passe en Motion et peut alors changer librement de VCA/TCA',
  'screen.defVehicle.smoke': 'dispositif fumigène ({kind}{n})',
  'screen.defVehicle.smokeHint':
    'Smoke dispersée dans son propre hex sur un DR inférieur ou égal à son numéro (+1 BU) ; ce n’est pas une arme, le véhicule peut encore tirer',
  'screen.vehicleTurn.afterPfph':
    'il ne tire plus dans cette phase et ne se déplace pas pendant ce tour de joueur (ASLRB C3.22)',
  'screen.vehicleTurn.after': 'il ne tire plus dans cette phase',
  'screen.vehicleTurn.partHull': 'caisse',
  'screen.vehicleTurn.partTurret': 'tourelle',
  'screen.vehicleTurn.partBoth': 'caisse et tourelle',
  'screen.vehicleTurn.turnHull': 'tourner la caisse',
  'screen.vehicleTurn.turnTurret': 'tourner la tourelle',
  'screen.vehicleTurn.turnBoth': 'tourner la caisse et la tourelle',
  'screen.vehicleTurn.note': 'sans MP ; {after}',
  'screen.vehicleTurn.hint':
    'Tourner sans MP à la fin de la phase, au lieu de tirer ({rule}) ; {after}. Choisissez un sommet d’hex sur la carte.',
  'screen.vehicleTurn.hullFirst': 'choisissez d’abord la caisse',
  'screen.vehicleTurn.bothHint':
    'Tourner la caisse et la tourelle ensemble sans MP à la fin de la phase, au lieu de tirer ({rule}) ; {after}. Choisissez le sommet d’hex de la caisse, puis celui de la tourelle.',
  'screen.vehicleTurn.withoutFiring': 'tourner sans tirer',
  'screen.vehicleFire.mg': 'tirer avec {mg}',
  'screen.vehicleFire.mgs': 'tirer avec les MG ({mgs})',
  'screen.vehicleFire.mgsHint':
    'BMG par l’arc de la caisse, CMG par l’arc de la tourelle, AAMG seulement en CE ; choisissez ensuite la cible. Une cible hors d’un arc fait d’abord tourner la caisse pour la BMG (la tourelle tourne avec elle) et la tourelle pour la CMG ; en tir combiné, l’attaque subit le plus mauvais DRM de changement d’arc de tir ({rule})',
  'screen.vehicleFire.ife': 'tirer avec l’IFE du MA + les MG ({ma} IFE {ife} + {mgs})',
  'screen.vehicleFire.ifeHint':
    'Une seule attaque sur l’IFT avec les FP additionnées ; la cible doit être dans l’arc de tir du MA et de chaque MG. Choisissez ensuite la cible',
  'screen.vehicleFire.oneMg': 'tirer avec une MG…',
  'screen.gunTurn.turn': 'Tourner {gun}',
  'screen.gunTurn.note':
    'sans tirer : met fin au tir du canon et de son équipage dans cette phase, et ils ne peuvent pas se déplacer pendant ce tour de joueur',
  'screen.gunTurn.hint':
    'Arc de tir : {spine} · tourner sans tirer : le canon et son équipage ont fini de tirer dans cette phase et ne peuvent pas se déplacer pendant ce tour de joueur (SK4 3.2.4).',
  'screen.gunTurn.hintFull':
    'Arc de tir : {spine} · pivoter sans tirer à la fin de cette phase de tir, tant que l’équipage pourrait encore tirer : le canon et l’équipage ont fini de tirer pour cette phase ; en PFPh, ils ne peuvent pas se déplacer ce tour de joueur, mais le canon peut encore tirer en AFPh (ASLRB C3.22).',
  'screen.motionFacing.vcaHint': 'VCA : {spine} · choisissez un sommet d’hex sur la carte (Q/E)',
  'screen.motionFacing.tcaHint': 'TCA : {spine} · choisissez un sommet d’hex sur la carte (A/D)',
  'screen.motionFacing.done': 'Rotation terminée',
  'screen.motionFacing.doneHint': 'Garder cette orientation et revenir au Defensive First Fire',
  'screen.motionFacing.hint':
    '{vehicle} est en Motion et peut maintenant orienter sa caisse et sa tourelle comme il le souhaite (SK4 3.3.2.1) : faites un clic droit dessus pour choisir un sommet d’hex pour chacune, ou utilisez Q/E pour la caisse et A/D pour la tourelle. En bois ou dans un bâtiment, la première rotation de la caisse impose un Bog Check.',
  'screen.routWire.lowCrawl': 'Low Crawl sous les barbelés',
  'screen.routWire.withLeaders': 'dr de sortie des barbelés, puis déroute avec {leaders}',
  'screen.routWire.alone': 'dr de sortie des barbelés, puis déroute',
  'screen.routWire.lowCrawlHint':
    'Toute la déroute : le dr dépensé pour passer sous les barbelés, pas plus loin (ASLRB B26.4)',
  'screen.routWire.hint':
    'Un dé : autant de MF de déroute pour passer dessous, le reste pour poursuivre la déroute ; au-delà des MF restants, l’unité reste bloquée sur les barbelés (ASLRB B26.41)',
  'screen.routWire.mustHint':
    'Un dé : autant de MF de déroute pour passer dessous, le reste pour poursuivre la déroute ; au-delà des MF restants, l’unité reste bloquée sur les barbelés et est éliminée faute de pouvoir dérouter (ASLRB B26.41)',
  'screen.routWire.leadersHint':
    'Un dé chacun (le leader aussi, s’il est sur les barbelés) : autant de MF de déroute pour passer dessous, le reste pour poursuivre la déroute ; au-delà des MF restants, blocage sur les barbelés (ASLRB B26.41 ; le leader déroute avec l’unité, A10.711)',
  'screen.routWire.leadersMustHint':
    'Un dé chacun (le leader aussi, s’il est sur les barbelés) : autant de MF de déroute pour passer dessous, le reste pour poursuivre la déroute ; au-delà des MF restants, blocage sur les barbelés et élimination faute de pouvoir dérouter (ASLRB B26.41 ; le leader déroute avec l’unité, A10.711)',
  'screen.volBreak.label': 'Se démoraliser volontairement : {unit}',
  'screen.volBreak.hint':
    'L’unité se démoralise maintenant, sous DM, afin de dérouter pendant cette RtPh ; un leader ainsi démoralisé provoque un LLTC (ASLRB A10.41, A10.62, A10.2)',
  'screen.volBreak.done': 'Démoralisations terminées',
  'screen.volBreak.doneHint':
    'Finir l’étape de démoralisation volontaire : les déroutes commencent (ASLRB A10.41)',
  'screen.prisoner.noRoom': 'Plus de place pour aucun d’entre eux (ASLRB A20.51)',
  'screen.prisoner.take': 'Faire prisonnier : {unit}',
  'screen.prisoner.takeHint': 'Accepter la reddition au profit de cette unité (ASLRB A20.21)',
  'screen.prisoner.massacre': 'Massacre',
  'screen.wa.forfeit': 'Renoncer au Wall Advantage ({unit})',
  'screen.wa.claim': 'Revendiquer le Wall Advantage ({unit})',
  'screen.wa.forfeitHint':
    'Retour au TEM de l’hex ; l’ennemi d’en face peut alors le revendiquer (ASLRB B9.31, B9.322)',
  'screen.wa.claimHint':
    'Le TEM du mur contre les tirs à travers son côté d’hex, et pas de TEM de l’hex ; prive l’ennemi d’en face du WA (ASLRB B9.31, B9.321)',
  'screen.advanceWheel.advance': 'Progresser…',
  'screen.advanceWheel.clickHex': 'Progresser… cliquez sur un hex',
  'screen.advanceWheel.clickHexHint':
    'Sélectionner ces unités ; les hex verts sont ceux où elles peuvent progresser, cliquez sur l’un d’eux',
  'screen.advanceWheel.clickHexExitHint':
    'Sélectionner ces unités ; les hex verts sont ceux où elles peuvent progresser, cliquez sur l’un d’eux (l’hex vert au-delà du bord de carte les fait sortir)',
  'screen.advanceWheel.intoPillbox': 'Progresser dans la casemate',
  'screen.advanceWheel.outOfPillbox': 'Progresser hors de la casemate',
  'screen.advanceWheel.intoPillboxHint': 'Dans la casemate de cet hex : une Location (ASLRB A4.7)',
  'screen.advanceWheel.outOfPillboxHint':
    'Hors de la casemate, en s’arrêtant dans son hex, même à côté de l’ennemi (ASLRB B30.6)',
  'screen.advanceWheel.up': 'Progresser au niveau {level}',
  'screen.advanceWheel.down': 'Progresser au rez-de-chaussée',
  'screen.advanceWheel.downTo': 'Progresser en descendant au niveau {level}',
  'screen.advanceWheel.stairsHint':
    'Monter ou descendre l’escalier de cet hex : une progression d’une Location (ASLRB A4.7, B23.422)',
  'screen.advanceWheel.bunker': 'Progresser par la tranchée jusqu’au bunker en {hex}',
  'screen.advanceWheel.bunkerHint': 'Comme si le bunker était une tranchée (ASLRB B30.8)',
  'screen.advanceWheel.connectionHint': 'Hors de vue, noté en secret (S70 SSR 2)',
  'screen.advanceWheel.caveHint': 'Sous le pion de grotte : +2 TEM (S70 SSR 2)',
  'screen.ccWheel.begin': 'Engager le CC',
  'screen.ccWheel.beginHint': 'Combattre dans cet hex maintenant ; les autres suivent',
  'screen.sw.pass': 'Passer un objet…',
  'screen.sw.passHint': 'Transférer une SW à une autre unité ici (RPh/APh)',
  'screen.sw.drop': 'Lâcher…',
  'screen.sw.assemble': 'Assembler {sw}',
  'screen.sw.assembleHint':
    'La retourner sur sa face en état de marche : compte comme un usage de SW dans cette phase ; elle tire à partir de la phase de tir suivante',
  'screen.sw.destroy': 'Détruire…',
  'screen.sw.destroyHint':
    'Saboter une SW ou un canon pour que l’ennemi ne puisse pas s’en servir ; compte comme l’usage d’une arme (SK1 4.0 ; canons comme SW, SK4 1.2.6)',
  'screen.sw.repair': 'Réparer…',
  'screen.obaCall.label': 'Appeler le tir de {mission} (reste {left})',
  'screen.obaCall.hint':
    'Contact sur un dr ≤ {contact} ; la salve tombe au début de l’AFPh, peut-être hors cible. L’observateur est marqué Prep Fire. Sa LOS vers l’hex est vérifiée à l’appel : sans LOS, la tentative de cette phase est perdue.',
  'screen.obaCall.oneObserver': '{label} : {observer} en {hex} observe',
  'screen.obaCall.observer': '{observer} en {hex} observe',
  'screen.obaContact.contact': 'Radio Contact ({battery})',
  'screen.obaContact.phone': 'Field Phone Contact ({battery})',
  'screen.obaContact.maintain': 'Maintenir le Contact ({battery})',
  'screen.obaContact.offboard': 'Observateur hors carte : appeler la {battery}',
  'screen.obaContact.hint':
    'DR ≤ {need}{drm} ; en cas de réussite, un jeton de Battery Access est tiré devant les deux joueurs. Un 12 original met la radio en panne. L’observateur ne peut rien faire d’autre pendant cette phase{noMove} (C1.2, C1.6).',
  'screen.obaContact.hintMission':
    'DR ≤ {need}{drm} ; en cas de réussite, aucun jeton de Battery Access n’est tiré, car la batterie a un SR ou un FFE sur la carte. Un 12 original met la radio en panne. L’observateur ne peut rien faire d’autre pendant cette phase{noMove} (C1.2, C1.21, C1.6).',
  'screen.obaContact.hintPhoneMission':
    'DR ≤ 11{drm} ; en cas de réussite, aucun jeton de Battery Access n’est tiré, car la batterie a un SR ou un FFE sur la carte. Un 12 original élimine le Field Phone. L’observateur ne peut rien faire d’autre pendant cette phase{noMove} (C1.21, C1.23, C1.6).',
  'screen.obaContact.hintPhone':
    'DR ≤ 11{drm} ; en cas de réussite, un jeton de Battery Access est tiré devant les deux joueurs. Un 12 original élimine le Field Phone. L’observateur ne peut rien faire d’autre pendant cette phase{noMove} (C1.23, C1.6).',
  'screen.obaContact.hintOffboard':
    'Le Contact est automatique (C1.63) ; un jeton de Battery Access est tiré devant les deux joueurs.',
  'screen.obaContact.noMove': ', ni se déplacer en MPh',
  'screen.obaContact.drm': ' ({drm} de Maintenance)',
  'screen.obaContact.plane': 'Observation Plane : appeler la {battery}',
  'screen.obaContact.hintPlane':
    'DR ≤ {need}{drm} ; en cas de réussite, un jeton de Battery Access est tiré devant les deux joueurs. L’avion doit d’abord repérer une cible (E7.61).',
  'screen.obaContact.ir': 'Contact pour une Fire Mission IR ({battery})',
  'screen.obaContact.irHint':
    'DR de Contact ≤ {need}{drm}, en déclarant une Fire Mission IR : avec l’Access, l’observateur tire un IR au lieu d’un AR, trois en tout, un par phase (E1.931).',
  'screen.ir.mortar': 'Tirer un IR ({mortar})…',
  'screen.ir.mortarHint':
    'Un dr d’utilisation IR ≤ 4, puis son DR To Hit : choisissez l’hex sur la carte, puis sa méthode (E1.931, E1.932).',
  'screen.ir.oba': 'Tirer un IR…',
  'screen.ir.obaHint':
    'IR {n} sur les trois de la Fire Mission IR : choisissez l’hex sur la carte, puis sa méthode (E1.931, E1.932).',
  'screen.plane.sight': 'Observation Plane ({battery})…',
  'screen.plane.sightHint':
    'Un Sighting TC : choisissez son hex du Friendly Board Edge, puis l’hex de la Blast Area prévue (E7.61).',
  'screen.plane.sightHereHint':
    'Un Sighting TC depuis cet hex de bord : choisissez l’hex de la Blast Area prévue (E7.61).',
  'screen.planeMistake.hint':
    '{battery} : une Mistaken Attack tombe sur l’une des unités les plus proches dans la LOS de l’avion : cliquez sur son hex sur la carte, ou choisissez-la ici (E7.62).',
  'screen.planeMistake.unit': '{unit} ({hex})',
  'screen.obaMission.group': 'Fire Mission ({battery})',
  'screen.obaMission.groupHint':
    'L’Artillery Request, le Spotting Round et le Fire for Effect (C1.3-C1.4)',
  'screen.obaMission.choiceHint':
    'Avec un SR ou un FFE sur la carte, l’une de ces options doit être choisie avant que le camp tire ou termine la phase (C1.33, C1.34)',
  'screen.obaMission.mustHint':
    'Il ne voit ni sa Blast Height ni une unité ennemie Known à côté : corrigez-le ou annulez-le (C1.335)',
  'screen.obaMission.rocketAr': 'FFE de roquettes…',
  'screen.obaMission.rocketArHint':
    'Cliquez sur un hex que l’observateur voit : l’AR n’est pas vérifié pour l’Accuracy, son erreur est automatique, et un FFE:1 tombe là où il s’arrête, avec la Blast Area de 19 hex du Harassing Fire à pleine FP (C1.9)',
  'screen.obaMission.rocketMissions': 'Autres Fire Missions',
  'screen.obaMission.rocketMissionsHint': 'La Rocket OBA ne tire qu’en HE Concentration (C1.9)',
  'screen.obaMission.ar': 'Placer un AR…',
  'screen.obaMission.arHint':
    'Cliquez sur n’importe quel hex de la carte. Sa LOS est vérifiée une fois l’AR posé ; puis l’Accuracy dr (≤ {need}) ou un Error DR, et le SR tombe. Ses actions d’OBA prennent fin pour la phase (C1.3, C1.31, C1.322).',
  'screen.obaMission.leaveSr': 'Laisser le SR',
  'screen.obaMission.leaveSrHint':
    'Le SR reste où il est ; la batterie ne fait plus rien pendant cette phase (C1.331).',
  'screen.obaMission.leaveFfe': 'Laisser le FFE',
  'screen.obaMission.leaveFfeHint':
    'Le FFE reste et est résolu pendant cette phase (C1.334, C1.5).',
  'screen.obaMission.ffeNow': 'Tirer le FFE sans Contact',
  'screen.obaMission.ffeNowHint':
    'Pas de tentative de Contact pendant cette phase : le FFE est résolu maintenant, et un Contact en cours est perdu (C1.5, C1.22).',
  'screen.obaMission.ffeWaitGroup': 'FFE ({battery})',
  'screen.obaMission.ffeWaitHint':
    'Le FFE est résolu au début de cette phase : tentez d’abord le Contact, ou tirez-le sans (C1.5, C1.22).',
  'screen.obaMission.correctSr': 'Corriger le SR…',
  'screen.obaMission.correctSrHint':
    'Cliquez sur un hex à 18 hex au plus du SR pour le nouvel AR ; une erreur dévie d’au plus un hex par tranche de trois hex de correction (C1.4).',
  'screen.obaMission.correctFfe': 'Corriger le FFE…',
  'screen.obaMission.correctFfeHint':
    'Cliquez sur un hex à 3 hex au plus du FFE pour le nouvel AR (C1.4).',
  'screen.obaMission.correctMistaken': 'Corriger le FFE de la Mistaken Attack…',
  'screen.obaMission.correctMistakenHint':
    'Cliquez sur un hex à 3 hex au plus du FFE et plus proche de l’unité sur laquelle il est tombé, ou de l’AR d’origine (E7.62, C1.4).',
  'screen.obaMission.movePlane': 'Déplacer l’Observation Plane…',
  'screen.plane.move': 'Déplacer l’Observation Plane ({battery})…',
  'screen.plane.moveHint':
    'Cliquez sur l’hex du Friendly Board Edge depuis lequel il observe : ses Aerial LOS Checks se font désormais depuis cet hex. Une cible déjà repérée le reste (E7.61).',
  'screen.obaMission.movePlaneHint':
    'Vous contrôlez l’avion pour cette Fire Mission : cliquez sur l’hex du Friendly Board Edge du propriétaire depuis lequel il observe ; votre AR de correction a besoin de sa LOS depuis cet hex (E7.61, E7.62, C1.3).',
  'screen.obaMission.mistakenHint':
    'Un FFE de Mistaken Attack mal placé : il doit être corrigé vers l’unité sur laquelle il est tombé ou vers l’AR d’origine avant d’attaquer (E7.62)',
  'screen.obaMission.correctConvert': 'Corriger, puis convertir…',
  'screen.obaMission.correctConvertHint':
    'Conversion désignée d’avance : corrigez le SR (+1 au drm d’Accuracy de 7 à 12 hex, +2 de 13 à 18), puis il devient un FFE:1 de la Fire Mission annoncée maintenant (C1.332, C1.7).',
  'screen.obaMission.convert': 'Convertir en FFE:1',
  'screen.obaMission.convertHint':
    'Le SR devient un FFE:1 dans son hex, résolu pendant cette phase ; sa Fire Mission est annoncée maintenant (C1.333, C1.5, C1.7).',
  'screen.obaMission.missionHint.he':
    'HE Concentration : l’hex et les six qui l’entourent sont attaqués à la FP de la batterie (C1.5).',
  'screen.obaMission.missionHint.harass':
    'Harassing Fire : 19 hex sur la colonne Harassing, un FFE bleu ; pas de Hindrance pour la LOS (C1.72).',
  'screen.obaMission.missionHint.smoke':
    'SMOKE : pas d’attaque HE, un pion SMOKE dans chaque hex de la Blast Area, dispersé en DFPh (C1.71).',
  'screen.obaMission.missionHint.wp':
    'WP : du WP dans chaque hex de la Blast Area ; chaque unité vulnérable qui s’y trouve effectue un NMC (C1.71, C3.76).',
  'screen.obaMission.missionHint.barrage':
    'Barrage : neuf hex le long du Hex Grain Pre-Registered, sur la colonne de FP du Barrage ; +1 de Hindrance ; seulement depuis un hex apte au Barrage (E12.1, E12.5).',
  'screen.obaMission.missionHint.smokeBarrage':
    'SMOKE Barrage : un pion SMOKE dans chacun des neuf hex du Barrage ; seulement depuis un hex apte au Barrage (E12.6).',
  'screen.obaMission.missionHint.wpBarrage':
    'WP Barrage : du WP dans chacun des neuf hex du Barrage ; seulement depuis un hex apte au Barrage (E12.6, C1.71).',
  'screen.obaMission.preRegDirect': 'FFE:1 sur un hex Pre-Registered',
  'screen.obaMission.preRegDirectHint':
    'Pas de SR : l’AR placé sur un hex Pre-Registered devient un FFE:1 de la Fire Mission annoncée ; précis sur un dr ≤ 4 (C1.731, C1.732).',
  'screen.obaMission.preRegNone': 'Il ne reste aucun hex Pre-Registered à cette batterie (C1.73)',
  'screen.obaMission.cancelSr': 'Annuler le SR',
  'screen.obaMission.cancelSrHint': 'Le SR est retiré ; un AR peut être placé de nouveau (C1.336).',
  'screen.obaMission.cancelFfe': 'Annuler le FFE',
  'screen.obaMission.cancelFfeHint':
    'Le FFE est retiré et la Fire Mission prend fin ; il faudra tirer de nouveau pour le Battery Access (C1.337, C1.35).',
  'screen.obaMission.ffeCSr': 'Remplacer le FFE:C par un SR',
  'screen.obaMission.ffeCSrHint': 'Un SR prend sa place, à laisser ou à corriger (C1.341).',
  'screen.obaMission.ffeCConvert': 'Convertir le FFE:C en FFE:1',
  'screen.obaMission.ffeCConvertHint':
    'Un nouveau FFE:1 dans son hex, de la Fire Mission annoncée maintenant (C1.342, C1.7).',
  'screen.obaMission.ffeCRemove': 'Retirer le FFE:C',
  'screen.obaMission.ffeCRemoveHint': 'Il est retiré ; un AR peut être placé (C1.343).',
  'screen.obaMission.done': 'Terminé pour cette phase',
  'screen.obaMission.doneHint':
    'Les actions d’OBA de cette batterie et de son observateur sont terminées pour la phase (C1.21, C1.3, C1.322).',
  'screen.obaMission.stopPick': 'Ne plus choisir d’hex',
  'screen.obaMission.stopPickHint': 'Rangez l’AR pour l’instant (Échap)',
  'screen.obaCancel.hint':
    'L’AR de {battery} en {hex} n’est pas dans la LOS de son observateur. Vous pouvez annuler la Fire Mission en cours de cette batterie : son SR ou son FFE est retiré et son Battery Access est perdu (C1.3).',
  'screen.obaCancel.cancel': 'Annuler la Fire Mission',
  'screen.obaCancel.keep': 'La laisser',
  'screen.obaPreReg.hint':
    'Avant que l’un ou l’autre camp ne se déploie, cliquez sur la carte les hex que connaîtront vos batteries Pre-Registered. Ils restent secrets jusqu’à ce qu’une Fire Mission en utilise un (C1.73). Cliquez de nouveau sur un hex choisi pour le reprendre.',
  'screen.obaPreReg.battery': '{battery} : {hexes} ({n} sur {of})',
  'screen.obaPreReg.clear': 'Effacer',
  'screen.obaPreReg.record': 'Enregistrer',
  'screen.obaPreReg.recordHint': 'Enregistrer ces hex, en secret (C1.73)',
  'screen.obaPreReg.recordNotYet': 'Choisissez d’abord les hex Pre-Registered de chaque batterie',
  'screen.obaPreReg.barrage': '{hex} : hex de Barrage ({n} sur 2)',
  'screen.obaPreReg.barrageHint':
    'Rendre cet hex apte au Barrage : cliquez sur la carte deux hex adjacents à lui mais pas l’un à l’autre (E12.2). Cliquez de nouveau pour arrêter.',
  'screen.obaPreReg.barrageRocket':
    'Une batterie d’OBA à roquettes ne peut servir à aucun type de Barrage (E12.1)',
  'screen.obaPreReg.barragePicking':
    'Cliquez deux hex adjacents à {hex} mais pas l’un à l’autre : l’alignement de son Barrage (E12.2). Tous les hex aptes au Barrage d’une batterie ont le même alignement.',
  'screen.obaPreReg.barrageNotAdjacent':
    'Un hex de Barrage est adjacent à l’hex Pre-Registered (E12.2)',
  'screen.obaPreReg.barrageTwo':
    'Deux hex de Barrage : cliquez d’abord de nouveau sur l’un d’eux pour le retirer (E12.2)',
  'screen.obaPreReg.barrageAdjacentPair':
    'Les deux hex de Barrage ne peuvent pas être adjacents l’un à l’autre (E12.2)',
  'screen.obaPreReg.barrageHalf':
    'Choisissez le second hex de Barrage, ou retirez le premier (E12.2)',
  'screen.creepRecord.hint':
    'Avant tout déploiement, enregistrez votre Creeping Barrage sur la carte, en secret : son hex Pre-Registered, l’alignement de son Barrage parallèle au bord par lequel entrent vos unités, son Aiming Hex sur le bord opposé le long d’un Hex Grain de cet hex, quand il se corrige et pendant combien de Game Turns (E12.71).',
  'screen.creepRecord.battery': '{battery} : de {hex} vers {aim}, {turns} Game Turns',
  'screen.creepRecord.pickHex': 'Hex Pre-Registered',
  'screen.creepRecord.pickHexHint':
    'Cliquez l’hex sur lequel il tombe d’abord ; l’Aiming Hex passe au plus proche qu’il peut avoir (E12.71)',
  'screen.creepRecord.pickGrain': 'Alignement du Barrage',
  'screen.creepRecord.pickGrainHint':
    'Cliquez deux hex adjacents à l’hex Pre-Registered, pas l’un à l’autre, sur une ligne parallèle à votre bord d’entrée (E12.2, E12.71)',
  'screen.creepRecord.pickAim': 'Aiming Hex',
  'screen.creepRecord.pickAimHint':
    'Cliquez un hex du bord opposé le long d’un Hex Grain ou d’un Alternate Hex Grain de l’hex Pre-Registered (E12.71)',
  'screen.creepRecord.pickingHex': 'Cliquez l’hex Pre-Registered sur la carte.',
  'screen.creepRecord.pickingGrain':
    'Cliquez les hex de Barrage à côté de l’hex Pre-Registered ({n} sur 2).',
  'screen.creepRecord.pickingAim': 'Cliquez l’Aiming Hex sur le bord opposé.',
  'screen.creepRecord.noAim':
    'Aucun hex du bord opposé ne se trouve le long d’un Hex Grain de cet hex (E12.71)',
  'screen.creepRecord.notParallel':
    'L’alignement de son Barrage doit être parallèle au bord par lequel entrent vos unités (E12.71)',
  'screen.creepRecord.modeFfe12': 'Se corrige en PFPh et en DFPh (« FFE:1-2 »)',
  'screen.creepRecord.modeFfe1': 'Se corrige en PFPh seulement (« FFE:1 »)',
  'screen.creepRecord.modeHint':
    'Basculer entre des corrections dans votre PFPh seulement et dans votre PFPh et votre DFPh (E12.71, E12.731)',
  'screen.creepRecord.turns': '{n} Game Turns',
  'screen.creepRecord.turnsHint':
    'Les Game Turns pendant lesquels il est utilisé, Game Turns préliminaires compris (E12.71, E12.76)',
  'screen.creepRecord.turnsMin': 'Il est utilisé pendant au moins un Game Turn (E12.71)',
  'screen.creepRecord.turnsMax': 'Pas plus de Game Turns que n’en compte le scénario',
  'screen.creepRecord.record': 'Enregistrer',
  'screen.creepRecord.recordHint': 'Enregistrer le Creeping Barrage, en secret (E12.71)',
  'screen.creepCorrect.hint':
    '{battery} se corrige de deux hex le long de son Hex Grain vers son Aiming Hex ; deux hex conviennent : cliquez-en un sur la carte (E12.74).',
  'screen.obaMission.notNow': 'Pas maintenant : attendez votre propre décision',
  'screen.chit.deselect': 'Désélectionner',
  'screen.chit.select': 'Sélectionner',
  'screen.chit.passTo': 'Passer à…',
  'screen.chit.drop': 'Lâcher',
  'screen.chit.dropHint': 'Le laisser dans cet hex',
  'screen.chit.destroy': 'Détruire',
  'screen.chit.destroyHint':
    'Mettre hors d’usage pour que l’ennemi ne puisse pas s’en servir ; compte comme l’utilisation d’une arme (SK1 4.0 ; les canons comme les SW, SK4 1.2.6)',
  'screen.chit.repair': 'Réparer',
  'screen.chit.selfRallyMust': 'Autoralliement (obligatoire)',
  'screen.chit.selfRallyMustHint':
    'Un commissaire politique démoralisé doit toujours tenter l’autoralliement : s’il n’est pas tenté, le jet est fait à la fin de votre RPh (ASLRB A25.221)',
  'screen.chit.selfRally': 'Autoralliement',
  'screen.chit.volBreak': 'Se démoraliser volontairement',
  'screen.chit.ralliedBy': 'Rallié par {leader}',
  'screen.chit.routed': 'A dérouté cette phase',
  'screen.chit.routedHint': 'Terminé pour cette phase de déroute',
  'screen.chit.stays': 'Reste (pas de déroute)',
  'screen.recover.byHint': 'par {unit}',
  'screen.recover.by': 'Par {unit}',
  'screen.recover.pickHint': 'Choisissez l’unité qui la portera',
  'screen.recover.group': 'Récupérer',
  'screen.deploy.group': 'Déployer…',
  'screen.deploy.recombineGroup': 'Recombiner…',
  'screen.wheelEmpty.over': 'La partie est terminée.',
  'screen.wheelEmpty.resolving': 'Les derniers résultats sont encore en cours d’affichage.',
  'screen.wheelEmpty.waiting': 'En attente du camp {side}.',
  'screen.wheelEmpty.endPhase': 'Quand vous avez terminé, {label} se trouve dans la barre du haut.',
  'screen.wheelEmpty.answer': 'Répondez dans le panneau de droite.',
  'screen.wheelEmpty.answerOnMap': 'Répondez sur la carte en {hex}, entouré d’ambre.',
  'screen.readout.offboard': 'hors carte',
  'screen.readout.control': 'contrôle {side}',
  'screen.bypassConfirm.label': 'Confirmer le contournement',
  'screen.bypassConfirm.bypass': 'Contournement',
  'screen.bypassConfirm.dash': 'Bond',
  'screen.pointPick.label': 'Choisir le point',
  'screen.pointPick.text':
    '{hex} : tracez la LOS jusqu’au centre de l’hex ou à un coin numéroté (ASLRB A4.34)',
  'screen.pointPick.centre': 'Centre de l’hex',
  'screen.dialog.cancel': 'Annuler',
  'screen.dialog.goBack': 'Revenir',
  'screen.czSettings.title': 'Concealment',
  'screen.czSettings.ask': 'Demander à chaque fois',
  'screen.czSettings.askHelp':
    'Désactivé (« Ne pas demander ») : vos ordres permanents, réglés sur la roue de chaque pile, répondent aux choix qui se posent à vos « ? » et à vos unités cachées pendant que l’adversaire attend, et votre tireur d’élite utilise chaque dr effectif au lieu d’y renoncer pour se repositionner (A14.2). Activé : la question vous est posée, sur la carte. Un test de tireur d’élite après une attaque du tireur d’élite ennemi (A14.4) est demandé dans les deux modes ; sans réponse, il n’a pas lieu. Dans tous les cas, l’adversaire attend les mêmes quelques secondes : l’attente ne révèle rien (A12.1, note 18).',
  'screen.czSettings.searchCasualty': 'Lancer le dr de pertes de fouille',
  'screen.czSettings.searchCasualtyHelp':
    'Votre ordre permanent quand l’ennemi fouille ou nettoie là où vous avez droit à un dr de pertes de fouille : activé, il est fait ; désactivé, il ne l’est pas (ASLRB A12.154 : il est facultatif). La fenêtre s’ouvre dans les deux cas : l’adversaire n’en apprend donc rien.',
  'screen.integrity.attempt': 'Tenter',
  'screen.integrity.decline': 'Refuser',
  'screen.wreckAsk.title': 'Deux véhicules en {hex}',
  'screen.wreckAsk.text':
    'Chaque camp ne peut avoir qu’un seul véhicule par hex à la fin de la phase de mouvement. L’un de ceux-ci doit être retourné côté épave (SK4 3.3.2).',
  'screen.wreckAsk.moveOnText': 'Ou faites sortir de l’hex celui qui n’a pas encore bougé.',
  'screen.wreckAsk.wreck': 'Mettre {vehicle} en épave',
  'screen.wreckAsk.wreckMoved': 'Mettre {vehicle} en épave (a bougé cette phase)',
  'screen.wreckAsk.wreckThere': 'Mettre {vehicle} en épave (déjà sur place)',
  'screen.wreckAsk.moveOn': 'En faire sortir un',
  'screen.blaze.title': 'Incendie : partir ou rester ?',
  'screen.blaze.text':
    'L’infanterie qui se trouve dans un incendie doit en sortir avant la fin de cette phase de déroute, sinon elle est éliminée (ASLRB B25.4). Les unités PIN et les unités en mêlée ne peuvent pas partir.',
  'screen.blaze.at': '{hex} · incendie',
  'screen.blaze.atLevel': '{hex} niveau {level} · incendie',
  'screen.blaze.break': 'Se démoraliser et sortir en déroute',
  'screen.blaze.moveOut': 'Sortir vers {hex}',
  'screen.blaze.stay': 'Rester (éliminé à la fin de la RtPh)',
  'screen.deploySplit.title': 'Déployer {unit} : répartir ses armes',
  'screen.deploySplit.kicker': 'Phase de ralliement',
  'screen.deploySplit.text':
    'Les possessions d’un squad sont librement réparties entre ses demi-squads quand il se déploie (ASLRB A1.31). Choisissez le demi-squad qui reçoit chaque arme ; cela ne s’applique que si le NTC est réussi.',
  'screen.deploySplit.first': 'Demi-squad 1',
  'screen.deploySplit.second': 'Demi-squad 2',
  'screen.deploySplit.roll': 'Lancer le NTC',
  'screen.fortConfirm.title': 'Pions de fortification inutilisés',
  'screen.fortConfirm.kicker': 'Setup',
  'screen.fortConfirm.text':
    'Confirmer maintenant fait perdre ce qui reste dans le bandeau ({rule}) : les pions qui ne sont pas mis en place au début du scénario ne sont pas placés plus tard.',
  'screen.fortConfirm.confirm': 'Confirmer quand même',
  'screen.fortConfirm.back': 'Retour au bandeau',
  'screen.routAsk.title': 'Dérouter en {hex} ?',
  'screen.routAsk.warn':
    '{unit} terminerait sa déroute en {hex} : impossible d’aller plus loin depuis là, et {hex} est adjacent à {enemy}.',
  'screen.routAsk.warnIn':
    '{unit} terminerait sa déroute en {hex} : impossible d’aller plus loin depuis là, et {hex} est adjacent à {enemy} en {enemyHex}.',
  'screen.routAsk.rule':
    'Une unité démoralisée qui termine la phase de déroute adjacente à une unité ennemie connue non démoralisée est éliminée pour défaut de déroute (SK1 3.6).',
  'screen.routAsk.confirm': 'Dérouter là et être éliminé',
  'screen.endAsk.offBoard': 'hors carte',
  'screen.endAsk.anyway': '{label} quand même',
  'screen.side.showWaiting': 'Afficher le panneau des ordres : la partie vous attend',
  'screen.side.show': 'Afficher le panneau des ordres',
  'screen.side.orders': 'Ordres',
  'screen.side.lobby': '← Salon',
  'screen.side.undo': 'Défaire',
  'screen.side.askUndo': 'Demander à votre adversaire d’annuler votre dernière action',
  'screen.side.hideHint': 'Masquer le panneau des ordres pour laisser plus de place à la carte',
  'screen.side.hide': 'Masquer le panneau des ordres',
  'screen.result.win': 'Victoire du camp {side}',
  'screen.result.draw': 'Partie nulle',
  'screen.resolving.who': 'Résolution',
  'screen.resolving.title': 'Les dés roulent',
  'screen.resolving.hint':
    'La carte suit les lancers à mesure qu’ils sont révélés. Les ordres reprennent une fois le dernier affiché.',
  'screen.resolving.skipHint':
    'Afficher le résultat maintenant (les lancers restent dans le journal des dés)',
  'screen.resolving.skip': 'Aller au résultat ▸',
  'screen.panel.theirOrders': 'Camp {side} — ses ordres',
  'screen.panel.waitingOrders': 'Camp {side} — en attente de ses ordres',
  'screen.panel.yourOrders': 'Camp {side} — vos ordres',
  'screen.panel.czAnswerOnMap':
    '{title}. Répondez sur la carte en {hex} : ses choix se trouvent sur l’hex, entouré d’ambre.',
  'screen.panel.theirPlaced':
    '{placed} placés jusqu’ici. Les pions de l’adversaire apparaissent à mesure qu’il les pose, estompés jusqu’à ce qu’il confirme.',
  'screen.panel.theirTray': 'Unités adverses à placer',
  'screen.panel.theirTrayHint':
    'Ce qu’il reste à poser à l’adversaire. Un pion déjà placé est estompé et indique son hex.',
  'screen.panel.theirFortifyLocations':
    'L’adversaire choisit ses Locations fortifiées avant de mettre en place ses unités. Le choix est secret : rien de ce qu’il choisit n’apparaît ici, et une fortification n’est révélée que lorsqu’elle entre en jeu.',
  'screen.panel.theirFortifyBuildings':
    'L’adversaire choisit ses bâtiments fortifiés avant de mettre en place ses unités. Le choix est secret : rien de ce qu’il choisit n’apparaît ici, et une fortification n’est révélée que lorsqu’elle entre en jeu.',
  'screen.panel.watching': 'Vous regardez cette partie.',
  'screen.panel.theyAct': 'La carte se met à jour dès que l’adversaire agit.',
  'screen.panel.nowMoving':
    'En mouvement : {units} en {hex}, restés là quand la pile s’est séparée, avec les MF qu’il leur reste (SK1 3.3). Cliquez sur un hex pour les faire avancer ; terminer le mouvement les arrête pour cette phase.',
  'screen.panel.goingOn':
    'Seuls {units} continuent : le prochain pas les emmène, et {waiting} attendent en {hex} pour se déplacer ensuite avec leurs MF restants (SK1 3.3). Cochez toutes les unités pour garder la pile groupée.',
  'screen.hwDraft.title': 'Vague humaine',
  'screen.hwDraft.hint':
    '{leader} mène. Cliquez sur vos hex sur la carte pour cocher leurs unités (une chaîne d’au moins trois hex adjacents, deux MMC par hex en moyenne), sur un hex ennemi pour la cible (une unité doit la voir à 8 hex ou moins), puis sur un pion de direction HW pour le Hex Grain. Déclarez-la sur la roue du leader (ASLRB A25.23, A25.231).',
  'screen.hwDraft.mmc': {
    one: '{mmc} MMC dans {count} hex (moyenne {average}).',
    other: '{mmc} MMC dans {count} hex (moyenne {average}).',
  },
  'screen.hwDraft.target': 'Cible : {hex}.',
  'screen.hwDraft.noTarget': 'Cible : aucune pour l’instant.',
  'screen.hwDraft.grainChosen': {
    one: 'Hex Grain : choisi ({count} candidat).',
    other: 'Hex Grain : choisi ({count} candidats).',
  },
  'screen.hwDraft.grainDrawn': {
    one: 'Hex Grain : {count} candidat tracé sur la carte.',
    other: 'Hex Grain : {count} candidats tracés sur la carte.',
  },
  'screen.hwDraft.noGrain': 'Hex Grain : aucun pour l’instant.',
  'screen.hwImpulse.title': 'Vague humaine — impulsion {n}',
  'screen.hwImpulse.hint':
    'Vers {hex}. Chaque unité HW fait une seule chose par impulsion : les Locations vertes sont vers l’avant, les orange sont des Locations latérales occupées par une unité ennemie, un anneau rouge marque celle où elle doit entrer (ASLRB A25.233) ; les actions dans l’hex (monter ou descendre, barbelés, retranchement) et l’abandon d’une SW sont sur sa roue. Une unité qui n’a qu’une option se déplace seule. Ensuite, le défenseur peut tirer sur chaque Location HW (ASLRB D14.32).',
  'screen.hwImpulse.progress': '{done} sur {total} terminées pendant cette impulsion.',
  'screen.hwImpulse.progressNow':
    '{done} sur {total} terminées pendant cette impulsion ; maintenant {unit} (cliquez sur un autre hex HW pour choisir une autre unité).',
  'screen.hwImpulse.mfLeft': '{mf} MF restants',
  'screen.hwImpulse.done': 'terminé',
  'screen.hwImpulse.stays': 'reste',
  'screen.banzaiDraft.clickTarget': 'Cliquez sur l’hex ennemi visé par la charge',
  'screen.banzaiDraft.title': 'Charge Banzai',
  'screen.banzaiDraft.hint':
    '{leader} mène. Cible : {hex}. Cochez les unités qui chargent, ou cliquez sur leurs hex sur la carte : une chaîne d’infanterie japonaise adjacente, en Good Order et qui n’a pas bougé. Une seule d’entre elles doit voir la cible à 8 hex ou moins (SK4 8.1.8.6).',
  'screen.banzaiDraft.hintNoTarget':
    '{leader} mène. Cible : cliquez sur un hex ennemi sur la carte. Cochez les unités qui chargent, ou cliquez sur leurs hex sur la carte : une chaîne d’infanterie japonaise adjacente, en Good Order et qui n’a pas bougé. Une seule d’entre elles doit voir la cible à 8 hex ou moins (SK4 8.1.8.6).',
  'screen.banzaiDraft.declare': 'Banzai !',
  'screen.banzaiImpulse.title': 'Charge Banzai — impulsion {n}',
  'screen.banzaiImpulse.hint':
    'Cible {hex}. Chaque unité avance d’un hex pendant cette impulsion (vers la cible, dans un hex ennemi qui n’en est pas plus éloigné, ou à côté d’elle) ; une unité qui a bougé attend les autres, puis l’ennemi peut tirer sur chaque hex Banzai avant l’impulsion suivante. {moved} sur {total} ont bougé. Cliquez sur un hex vert pour déplacer {unit}, ou sur un hex Banzai pour choisir une autre unité.',
  'screen.banzaiImpulse.hintNext':
    'Cible {hex}. Chaque unité avance d’un hex pendant cette impulsion (vers la cible, dans un hex ennemi qui n’en est pas plus éloigné, ou à côté d’elle) ; une unité qui a bougé attend les autres, puis l’ennemi peut tirer sur chaque hex Banzai avant l’impulsion suivante. {moved} sur {total} ont bougé. Cliquez sur un hex vert pour déplacer l’unité suivante, ou sur un hex Banzai pour choisir une autre unité.',
  'screen.banzaiImpulse.mf': '{spent}/{allowance} MF',
  'screen.banzaiImpulse.moved': 'a bougé',
  'screen.banzaiImpulse.endHint':
    'Terminer la charge de cette unité à côté de la cible (SK4 8.1.8.6)',
  'screen.banzaiImpulse.end': 'Terminer la charge ici',
  'screen.onceDr.title': 'Résolvez d’abord {rule}',
  'screen.onceDr.answerFirst': 'Répondez à ce choix avant de poursuivre la phase.',
  'screen.onceDr.rule':
    'Tour de jeu {turn} : le dr doit être < {turn}. Il ne peut être fait qu’une fois par partie ; ne pas le faire maintenant le réserve pour un tour ultérieur.',
  'screen.onceDr.ruleText': '{rule} : {text}',
  'screen.onceDr.skip': 'Pas ce tour-ci',
  'screen.onceDr.roll': 'Lancer le dr',
  'screen.leaderPtc.hint':
    '{leader} : 2d6 +1 contre son moral ; au-dessus, il est PIN pour ce tour de joueur.',
  'screen.leaderPtc.take': 'Faire le 1PTC',
  'screen.acq.hint':
    'Les unités que {gun} avait acquises se sont séparées. Gardez le marqueur de cible acquise sur l’une d’elles (SK4 6.10) : cliquez sur un hex orange, ou choisissez ici. Les autres ne sont plus acquises.',
  'screen.acq.keep': 'Le garder en {hex} : {units}',
  'screen.czRtph.hint': {
    one: 'Avant le pas de déroute ennemi : {units} voit une unité ennemie démoralisée. Une unité dissimulée est ignorée pendant la phase de déroute (SK4 8.3.4) : retirez le « ? » maintenant pour devenir une unité ennemie connue (DM, déroutes forcées, Interdiction), ou gardez-le.',
    other:
      'Avant le pas de déroute ennemi : {units} voient une unité ennemie démoralisée. Une unité dissimulée est ignorée pendant la phase de déroute (SK4 8.3.4) : retirez le « ? » maintenant pour devenir une unité ennemie connue (DM, déroutes forcées, Interdiction), ou gardez-le.',
  },
  'screen.czRtph.keep': 'Garder le Concealment',
  'screen.czRtph.drop': 'Retirer le « ? »',
  'screen.fortifyPanel.intro':
    '{step} Vos unités sont placées à l’étape suivante, une fois ce choix confirmé ; il ne pourra plus être modifié ensuite.',
  'screen.fortifyPanel.stepLocations':
    'Étape 1 du setup : choisissez d’abord les Locations fortifiées.',
  'screen.fortifyPanel.stepBuildings':
    'Étape 1 du setup : choisissez d’abord les bâtiments fortifiés.',
  'screen.fortifyPanel.locHowTo':
    'Cliquez sur un hex de bâtiment vert pour fortifier son niveau du sol (orange), une deuxième fois pour ajouter le niveau 1 (violet, si la maison en a un : le niveau du sol d’abord, ASLRB B23.912), une troisième fois pour l’effacer.',
  'screen.fortifyPanel.exactly': {
    one: 'Exactement {count} Location ; choix : {chosen}.',
    other: 'Exactement {count} Locations ; choix : {chosen}.',
  },
  'screen.fortifyPanel.upTo': {
    one: 'Jusqu’à {count} Location ; choix : {chosen}.',
    other: 'Jusqu’à {count} Locations ; choix : {chosen}.',
  },
  'screen.fortifyPanel.chosen': '{n} sur {max}',
  'screen.fortifyPanel.then': 'Puis {label} dans la barre du haut.',
  'screen.fortifyPanel.buildings': {
    one: 'Cliquez sur au plus {max} bâtiment vert pour le fortifier (cliquez à nouveau pour annuler), puis {label} dans la barre du haut.',
    other:
      'Cliquez sur au plus {max} bâtiments verts pour les fortifier (cliquez à nouveau pour annuler), puis {label} dans la barre du haut.',
  },
  'screen.fortifyPanel.open': 'La fiche du scénario impose le choix : l’autre camp le voit.',
  'screen.fortifyPanel.secret': 'Le choix reste secret jusqu’à ce qu’il entre en jeu.',
  'screen.fortifyPanel.pickLoc': 'Fortifiée : {loc}',
  'screen.fortifyPanel.pickBuilding': 'Fortifié : bâtiment {building}',
  'screen.fortifyPanel.undo': 'Défaire',
  'screen.fortifyPanel.noLoc': 'Aucune Location choisie pour l’instant',
  'screen.fortifyPanel.noBuilding': 'Aucun bâtiment choisi pour l’instant',
  'screen.taskDialog.tickOne': 'Cochez au moins une unité',
  'screen.taskDialog.directs': 'dirige',
  'screen.taskDialog.declare': 'Déclarer (TI)',
  'screen.kindleDialog.need': 'DR ≥ {need}',
  'screen.kindleDialog.needDrm': 'DR ≥ {need} ({drms})',
  'screen.kindleDialog.molHint':
    'Un test de MOL d’abord : s’il est réussi, +2 à ce DR de mise à feu ; s’il échoue, la tentative continue sans DRM ; aucun risque de démoralisation (ASLRB A22.613)',
  'screen.kindleDialog.withMol': 'avec un MOL',
  'screen.kindleDialog.title': 'Mettre le feu en {hex}',
  'screen.kindleDialog.titleLevel': 'Mettre le feu en {hex}, niveau {level}',
  'screen.kindleDialog.terrain': '{title} : {terrain}, n° de mise à feu {n}.',
  'screen.kindleDialog.director': '{leader} dirige (NTC d’abord ; son modificateur est inversé).',
  'screen.kindleDialog.prepFire':
    'Chaque unité cochée est marquée Prep Fire quel que soit le résultat ; toutes les tentatives ici sont désignées dès maintenant (ASLRB B25.11).',
  'screen.entrenchDialog.title': 'Se retrancher en {hex}',
  'screen.entrenchDialog.terrain': '{title} : {terrain}.',
  'screen.entrenchDialog.terrainEnt': '{title} : {terrain}, {name} sur place.',
  'screen.entrenchDialog.terrainRoom': {
    one: '{title} : {terrain}, {name} sur place (place pour {count} squad de plus).',
    other: '{title} : {terrain}, {name} sur place (place pour {count} squads de plus).',
  },
  'screen.entrenchDialog.dig': 'Un DR final ≤ 5 creuse un trou d’homme 1S et y place le creuseur.',
  'screen.entrenchDialog.digGrow':
    'Un DR final ≤ 5 creuse un trou d’homme 1S (en agrandissant celui-ci d’une taille) et y place le creuseur.',
  'screen.entrenchDialog.director':
    '{leader} dirige chaque DR ici, est TI et s’y abrite avec les autres.',
  'screen.entrenchDialog.ti':
    'Chaque unité cochée est TI pour le tour de joueur quel que soit le résultat (ASLRB B27.11, A4.8).',
  'screen.entrenchDialog.need': 'DR ≤ {need}',
  'screen.entrenchDialog.needDrm': 'DR ≤ {need} ({drms})',
  'screen.entrenchDialog.directs':
    'dirige : {drm} à chaque DR ici ; TI, dans le trou d’homme avec les autres (ASLRB B27.11)',
  'screen.douse.noFlame': 'Plus de flammes ici',
  'screen.douse.title': 'Combattre le feu en {hex}',
  'screen.douse.titleLevel': 'Combattre le feu en {hex}, niveau {level}',
  'screen.douse.hint':
    '{title} : DR de déblaiement {drm} · ≤ 2 éteint · 3–6 gêne ce tour de joueur. Les unités sont TI pour le tour de joueur ; le DR est fait aussitôt, sans dépenser de MF, donc aucun tir ne peut l’intercepter ; un échec rapporte un marqueur de travaux (ASLRB B24.72, B24.8).',
  'screen.douse.hintDrms':
    '{title} : DR de déblaiement {drm} ({drms}) · ≤ 2 éteint · 3–6 gêne ce tour de joueur. Les unités sont TI pour le tour de joueur ; le DR est fait aussitôt, sans dépenser de MF, donc aucun tir ne peut l’intercepter ; un échec rapporte un marqueur de travaux (ASLRB B24.72, B24.8).',
  'screen.douse.foughtHint':
    'Chaque unité ici a déjà combattu ces flammes, ou aucune ne peut les combattre (ASLRB B24.72)',
  'screen.douse.flame': 'Flammes {n}',
  'screen.douse.hampered': '(contenues)',
  'screen.douse.fought': '— déjà combattues par ces unités',
  'screen.clearance.toward': 'vers {hex}',
  'screen.clearance.hexside': 'côté d’hex {k}',
  'screen.clearance.wire': 'Dégager les barbelés en {hex}',
  'screen.clearance.rubble': 'Déblayer les décombres en {hex}',
  'screen.clearance.mines': 'Déminer le champ de mines en {hex}',
  'screen.clearance.setDc': 'Déblaiement de la DC posée en {loc}',
  'screen.clearance.roadblock': 'Retirer le barrage routier de {hex}',
  'screen.clearance.die':
    '{title} : DR final ≤ 2 à la fin de la CCPh · DRM {drm}, soit un DR de {max} ou moins.',
  'screen.clearance.dieDrms':
    '{title} : DR final ≤ 2 à la fin de la CCPh · DRM {drm} ({drms}), soit un DR de {max} ou moins.',
  'screen.clearance.ti':
    'Chaque unité cochée est TI pour le tour de joueur (ASLRB A4.8) ; un échec rapporte un marqueur de travaux (ASLRB {rule}, B24.8).',
  'screen.clearance.tiMines':
    'Chaque unité cochée est TI pour le tour de joueur (ASLRB A4.8) ; un 12 original (11 ou 12 pour des unités inexpérimentées) inflige une réduction à chaque démineur ; un succès place un Trail Break : l’entrée par ses côtés d’hex coûte le double des MF, à l’abri des attaques, et une fois chaque côté d’hex franchi, les mines disparaissent ; un échec rapporte un marqueur de travaux (ASLRB {rule}, B24.8).',
  'screen.clearance.tiHazardous':
    'Chaque unité cochée est TI pour le tour de joueur (ASLRB A4.8) ; c’est un mouvement hasardeux jusqu’au DR : -2 aux attaques contre elles, pas de FFMO/FFNAM (ASLRB A4.62) ; un échec rapporte un marqueur de travaux (ASLRB {rule}, B24.8).',
  'screen.clearance.tiRubble':
    'Chaque unité cochée est TI pour le tour de joueur (ASLRB A4.8) ; c’est un mouvement hasardeux jusqu’au DR : -2 aux attaques contre elles, pas de FFMO/FFNAM (ASLRB A4.62) ; elles dépensent tous leurs MF dans l’hex, et un succès place un Trail Break : l’entrée par ses deux côtés d’hex se fait au coût d’avant les décombres ; un échec rapporte un marqueur de travaux (ASLRB {rule}, B24.8).',
  'screen.clearance.trailAcross': 'Trail Break à travers',
  'screen.clearance.hero': 'participe : -1 héros (ASLRB A15.24)',
  'screen.hdChoice.hint':
    '{firer} tire sur {vehicle}. {label}. Prendre le défilement de caisse, ou plutôt le TEM {terrain} (+{tem} au To Hit, tout coup au but compte) ? (ASLRB B9.36, D4.2)',
  'screen.hdChoice.hullDown': 'Défilement de caisse',
  'screen.hdChoice.inHex': 'de l’hex',
  'screen.hdChoice.inHexCap': 'de l’hex',
  'screen.hdChoice.hdHint':
    'Seul un coup sur la tourelle compte ; pas de TEM du cas Q, pas de Height Advantage (ASLRB D4.2, D4.22)',
  'screen.hdChoice.hdNeed': 'Défilement de caisse (touche sur {need} ou moins)',
  'screen.hdChoice.temHint':
    'Le TEM de l’hex comme DRM de To Hit (cas Q) ; un coup sur la caisse compte aussi (ASLRB B9.36, D4.2)',
  'screen.hdChoice.tem': 'TEM {terrain} +{tem}',
  'screen.hdChoice.temNeed': 'TEM {terrain} +{tem} (touche sur {need} ou moins)',
  'screen.gunDuel.hint':
    '{firer} déclare un tir sur {vehicle} (DRM de Gun Duel {drm}). Répondre par un Gun Duel contre le tireur ? Le DRM de Gun Duel le plus bas tire en premier ; en cas d’égalité, on départage aux dés, les deux DR To Hit étant faits d’abord (ASLRB C2.2401).',
  'screen.gunDuel.hintAgain':
    '{firer} déclare un autre tir sur {vehicle} (DRM de Gun Duel {drm}, sa ROF comptée). Répondre par un autre Gun Duel ? La ROF imprimée de chaque camp compte comme un DRM négatif (ASLRB C2.2401).',
  'screen.gunDuel.declareFirst': 'Gun Duel, {ammo} ({drm}) : tirer en premier',
  'screen.gunDuel.declareSecond': 'Gun Duel, {ammo} ({drm}) : tirer après lui',
  'screen.gunDuel.declareDrOff': 'Gun Duel, {ammo} ({drm}) : départage aux dés',
  'screen.gunDuel.declareHint':
    'Bounding First Fire sur le tireur sans changement de CA ; le tir qui part en second est annulé si son tireur est d’abord éliminé, démoralisé, en Stun ou en Shock (ASLRB C2.2401)',
  'screen.gunDuel.declareMgFirst': 'Gun Duel, {mgs} ({drm}) : tirer en premier',
  'screen.gunDuel.declareMgSecond': 'Gun Duel, {mgs} ({drm}) : tirer après lui',
  'screen.gunDuel.declareMgDrOff': 'Gun Duel, {mgs} ({drm}) : départage aux dés',
  'screen.gunDuel.attackShot': '{weapon} {ammo}',
  'screen.gunDuel.attackPf': 'PF ({unit})',
  'screen.gunDuel.bffFirst': 'Gun Duel, {attack} ({drm}) : tirer en premier',
  'screen.gunDuel.bffDrOff': 'Gun Duel, {attack} ({drm}) : départage aux dés',
  'screen.gunDuel.declareBffHint':
    'Defensive First Fire sur le véhicule avant qu’il ne dépense le moindre MP ; le tir qui part en second est annulé si son tireur est d’abord éliminé, démoralisé, en Stun ou en Shock (ASLRB C5.33, C2.2401)',
  'screen.gunDuel.declineBffHint': 'Le Bounding First Fire du véhicule est résolu maintenant',
  'screen.gunDuel.decline': 'Pas de Gun Duel',
  'screen.gunDuel.declineHint':
    'Le tir de Defensive First Fire est résolu maintenant ; le véhicule pourra encore tirer plus tard pendant son mouvement',
  'screen.multipleHit.hintRoll':
    '{weapon} a touché {target} sur des doubles originaux : deux coups au but (ASLRB C3.8). Lancer le second DR sur l’IFT et utiliser l’un ou l’autre, ou garder le premier ? Un DR égal au SAN ennemi active son tireur d’élite même s’il n’est pas utilisé (A14.1).',
  'screen.multipleHit.hintPick':
    '{weapon} a touché {target} sur des doubles originaux : deux coups au but (ASLRB C3.8). Quel DR d’effets le tir utilise-t-il ?',
  'screen.multipleHit.roll': 'Lancer le second DR',
  'screen.multipleHit.rollHint':
    'Lancer un second DR sur l’IFT, puis utiliser l’un ou l’autre (ASLRB C3.8)',
  'screen.multipleHit.keep': 'Garder le premier : {option}',
  'screen.multipleHit.keepHint':
    'Utiliser le premier DR sur l’IFT sans en lancer de second (Q&A sur ASLRB A14.1 & C3.8)',
  'screen.multipleHit.useFirst': 'Premier coup : {option}',
  'screen.multipleHit.useSecond': 'Second coup : {option}',
  'screen.multipleHit.optionVtt': 'DR {dr}, {location} {facing}, TK {tk} : {result}',
  'screen.multipleHit.optionItt': 'DR {dr} : {result}',
  'screen.multipleHit.hull': 'caisse',
  'screen.multipleHit.turret': 'tourelle',
  'screen.multipleHit.tk.kill': 'destruction',
  'screen.multipleHit.tk.shock': 'Shock',
  'screen.multipleHit.tk.immobilized': 'Immobilisé',
  'screen.multipleHit.tk.possibleShock': 'Shock possible',
  'screen.multipleHit.tk.stun': 'Stun',
  'screen.multipleHit.tk.none': 'sans effet',
  'screen.multipleHit.tk.dud': 'raté',
  'screen.waRph.hintAttacker':
    'Fin de la phase de ralliement : revendiquez ou abandonnez le Wall Advantage depuis le menu d’hex de vos unités voisines d’un barrage routier, puis continuez (l’ATTAQUANT d’abord, puis le DÉFENSEUR ; ASLRB B9.322).',
  'screen.waRph.hintDefender':
    'Fin de la phase de ralliement : revendiquez ou abandonnez le Wall Advantage depuis le menu d’hex de vos unités voisines d’un barrage routier, puis continuez (le DÉFENSEUR, après l’ATTAQUANT ; ASLRB B9.322).',
  'screen.waRph.done': 'Wall Advantage terminé',
  'screen.ovrEvade.hint':
    'Le {smc} en {hex} subit un Overrun de {units} : rester et combattre (CC aussitôt après le First Fire), ou s’esquiver, à l’abri des tirs, vers un hex choisi par l’ATTAQUANT (ASLRB A4.151).',
  'screen.czOvr.hint':
    'La détection n’a révélé qu’un {who} en {hex} : ouvrez son menu d’hex pour l’écraser par un Overrun ou revenir en arrière (ASLRB A12.15).',
  'screen.ovrPlace.hint': 'Placez le {smc} dans l’un des hex orange (ASLRB A4.151).',
  'screen.tpbf.fallback': 'TPBF obligatoire (A8.312)',
  'screen.tpbf.fire': 'Tirer (obligatoire, A8.312)',
  'screen.tpbf.fireSw': 'Tirer avec toutes les SW ({sw})',
  'screen.tpbf.rule':
    'Les unités de la Location où l’on est entré doivent tirer d’abord (ASLRB A8.312) : aucun autre First Fire, et impossible de passer, tant qu’elles ne l’ont pas fait.',
  'screen.wireDrop.hint':
    '{unit} a obtenu {dr} à son dr de sortie des barbelés avec {mf} MF restants. Laissez des SW sur les barbelés pour libérer des MF, ou gardez-les : l’unité reste alors accrochée sur les barbelés pour cette MPh (ASLRB B26.4).',
  'screen.wireDrop.leave': 'Laisser {sw} sur les barbelés',
  'screen.wireDrop.keep': 'Les garder (l’unité reste accrochée)',
  'screen.breach.hintUnknown':
    'Si {hex} est une Location de bâtiment fortifié, le KIA y fait une brèche : la ligne de tir longeait un sommet d’hex, choisissez donc lequel de ses deux côtés d’hex serait percé (ASLRB B23.9221). Qu’elle le soit ou non reste secret jusqu’à sa révélation (ASLRB B23.911).',
  'screen.breach.hint':
    'Le KIA en {hex} fait une brèche dans la Location de bâtiment fortifié : la ligne de tir longeait un sommet d’hex, choisissez donc lequel de ses deux côtés d’hex est percé (ASLRB B23.9221).',
  'screen.breach.side': 'Le côté de {hex}',
  'screen.setupTray.title': 'Unités à placer',
  'screen.setupTray.setupHint':
    'Sélectionnez des pions dans le bandeau ou la fiche de la pile, puis cliquez sur un hex vert, ou glissez-les-y. Prendre une unité prend aussi ses armes. Décochez l’unité pour ne déplacer que ses armes. Cliquez plusieurs fois sur une pile pour passer d’un pion à l’autre. Ramenez ici un pion placé pour le retirer. Échap annule la sélection.',
  'screen.setupTray.setupGunHint':
    'Sélectionnez des pions dans le bandeau ou la fiche de la pile, puis cliquez sur un hex vert, ou glissez-les-y. Prendre une unité prend aussi ses armes. Décochez l’unité pour ne déplacer que ses armes. Cliquez plusieurs fois sur une pile pour passer d’un pion à l’autre. Ramenez ici un pion placé pour le retirer. Échap annule la sélection. Prendre un canon sélectionne aussi son équipage ; décochez l’un ou l’autre pour les séparer. Cliquez sur l’anneau autour d’un canon posé pour fixer son arc de tir.',
  'screen.setupTray.appearHint':
    'Mettez en place dans un hex vert chaque unité qui apparaît ce tour : les hex de la carte que nomme la fiche du scénario (elle y apparaît, sans bord d’entrée). Une arme va dans un hex avec une unité de son groupe, qui la porte alors.',
  'screen.setupTray.appearSome':
    'Les unités qui apparaissent sur la carte vont dans les hex verts que nomme la fiche du scénario.',
  'screen.setupTray.enterHint':
    'Mettez en place tout ce qui entre ce tour dans les hex hors carte le long de son bord d’entrée (en vert). Ces unités entrent de là pendant la phase de mouvement, dans les hex de la carte que la fiche du scénario autorise (en bleu là où elle les nomme). Une arme va dans un hex avec une unité de son groupe, qui la porte alors.',
  'screen.setupTray.reserve':
    'jusqu’à {mmc} MMC, {smc} SMC et {sw} SW peuvent rester ici sans être placés ; ils entrent au tour {turn} par le bord {edges}.',
  'screen.setupTray.reserveLabel':
    '{label} : jusqu’à {mmc} MMC, {smc} SMC et {sw} SW peuvent rester ici sans être placés ; ils entrent au tour {turn} par le bord {edges}.',
  'screen.setupTray.with': 'avec {unit}',
  'screen.setDcSetup.chooseDetonator':
    'Choisissez le détonateur de chaque DC posée : « Détonateur… », puis une poignée sur la carte',
  'screen.setDcSetup.chooseDetonatorPlace':
    'Choisissez le détonateur de chaque DC posée : « Détonateur… », puis une poignée sur la carte (placez d’abord l’unité : les poignées sont sur votre infanterie placée)',
  'screen.setDcSetup.title': 'DC posée',
  'screen.setDcSetup.specialRule': 'règle spéciale',
  'screen.setDcSetup.hint':
    '{title} ({rule} : jusqu’à {count}) : une DC posée avant le jeu dans une Location de votre zone de setup, que l’unité désignée fait sauter à partir du tour 1, à 2–6 hex et en LOS, sur un NTC : 36 FP à -3, sans TEM (ASLRB A23.7, A23.71).',
  'screen.setDcSetup.hintHidden':
    '{title} ({rule} : jusqu’à {count}, chacune cachée si vous le souhaitez) : une DC posée avant le jeu dans une Location de votre zone de setup, que l’unité désignée fait sauter à partir du tour 1, à 2–6 hex et en LOS, sur un NTC : 36 FP à -3, sans TEM (ASLRB A23.7, A23.71). Une DC cachée n’est vue de personne d’autre tant qu’elle n’a pas été fouillée ou qu’elle n’a pas sauté (A23.72).',
  'screen.setDcSetup.placed': 'Posée en {loc}, détonateur {detonator}',
  'screen.setDcSetup.placedHidden': 'Posée en {loc} (cachée), détonateur {detonator}',
  'screen.setDcSetup.unitDc': 'DC de {unit}',
  'screen.setDcSetup.dc': 'DC',
  'screen.setDcSetup.inLoc': 'en {loc} · ▸ {detonator}',
  'screen.setDcSetup.detonatorHint':
    'Cliquez ensuite sur la poignée de l’unité qui la fait sauter (Échap ou un clic ailleurs les ferme)',
  'screen.setDcSetup.detonator': 'Détonateur…',
  'screen.setDcSetup.hidden': 'cachée',
  'screen.setDcSetup.takeBack': 'Reprendre',
  'screen.setDcSetup.setHint':
    'Cliquez ensuite sur un hex vert : la DC va dans sa Location au niveau du sol (sa roue la déplace dans une autre Location de l’hex)',
  'screen.setDcSetup.clickHex': 'Cliquez sur un hex vert…',
  'screen.setDcSetup.set': 'Poser cette DC',
  'screen.setDcSetup.sendHint':
    'Envoyer maintenant les DC posées et leurs détonateurs ; les unités suivront à la confirmation du setup',
  'screen.setDcSetup.send': 'Poser la DC',
  'screen.setupDeploy.refused': 'Déployer des squads : {why}',
  'screen.setupDeploy.quota':
    'Déployer des squads ({rule} : jusqu’à {max} sur {total}, gratuitement, sans leader ni test de tâche ; {used} scindés). Un squad garde son hex et ses armes dans sa première moitié ; la seconde rejoint le bandeau ; chacune peut ensuite recevoir les armes de l’autre. « Défaire » annule une scission.',
  'screen.setupDeploy.unitIn': '{unit} en {hex}',
  'screen.setupDeploy.aslHint': 'Remplacer ce squad par deux demi-squads (ASLRB A2.9)',
  'screen.setupDeploy.asl': 'Déployer en 2 HS',
  'screen.setupDeploy.rule':
    '{rule} : vous pouvez scinder jusqu’à {max} squads en deux demi-squads chacun lors du setup ({used} sur {total} scindés). Un squad garde son hex et ses armes dans sa première moitié ; la seconde rejoint le bandeau. « Défaire » annule une scission.',
  'screen.setupDeploy.usmc':
    'SK4 8.4 : un 7-6-8 de l’U.S. Marine Corps en Good Order peut se déployer en deux demi-squads 3-4-8 lors de son setup. Le squad garde son hex et ses armes dans sa première moitié ; la seconde rejoint le bandeau. « Défaire » annule une scission.',
  'screen.setupDeploy.skHint': 'Remplacer ce squad par deux demi-squads',
  'screen.setupDeploy.sk': 'scinder en 2 HS',
  'screen.caFacing.hint':
    'Orientation de {unit} en {hex} : cliquez sur un segment de l’anneau autour de son hex pour orienter son arc de tir le long de ce sommet d’hex (pointez-en un pour voir l’aperçu de l’arc).',
  'screen.caFacing.turret':
    'Orientation de la tourelle de {unit} en {hex} : cliquez sur un segment de l’anneau autour de son hex pour orienter l’arc de tir de sa tourelle le long de ce sommet d’hex (pointez-en un pour voir l’aperçu de l’arc).',
  'screen.caFacing.later': 'Plus tard',
  'screen.setupGuns.entry': '{gun} en {hex} : {arc}',
  'screen.setupGuns.needsCa': 'arc de tir à fixer',
  'screen.hiddenSetup.forces':
    '{rule} : {groups} se mettent en place cachés : le moteur les garde, eux et leurs armes, hors de la carte de l’ennemi jusqu’à ce qu’ils tirent ou bougent, ou qu’une unité ennemie entre ou tente d’entrer dans leur hex (ou les voie en Open Ground).',
  'screen.hiddenSetup.forcesTerrain':
    '{rule} : {groups} se mettent en place cachés partout où ils sont placés en terrain de Concealment (jungle, bambou, kunai, palmiers, huttes), à découvert ailleurs : le moteur les garde, eux et leurs armes, hors de la carte de l’ennemi jusqu’à ce qu’ils tirent ou bougent, ou qu’une unité ennemie entre ou tente d’entrer dans leur hex (ou les voie en Open Ground).',
  'screen.hiddenSetup.list': 'Cachés : {units}.',
  'screen.hiddenSetup.lead': '{rule} : {how}',
  'screen.hiddenSetup.leadQuota': '{rule} : {quota} {how}',
  'screen.hiddenSetup.quota':
    'jusqu’à {se} de MMC ({used} utilisés ; leurs leaders avec eux, les canons en HIP gratuitement) peuvent se mettre en place cachés :',
  'screen.hiddenSetup.se': { one: '{count} équivalent squad', other: '{count} équivalents squad' },
  'screen.hiddenSetup.byDefault':
    'les unités placées se mettent en place cachées avec leurs armes, hors de la carte de l’ennemi jusqu’à ce qu’elles tirent ou bougent ou qu’une unité ennemie les trouve. Faites un clic droit sur une pile et choisissez {label} pour la révéler.',
  'screen.hiddenSetup.byDefaultOutside':
    'les unités placées hors Open Ground se mettent en place cachées avec leurs armes, hors de la carte de l’ennemi jusqu’à ce qu’elles tirent ou bougent ou qu’une unité ennemie les trouve. Faites un clic droit sur une pile et choisissez {label} pour la révéler.',
  'screen.hiddenSetup.onRequest':
    'faites un clic droit sur une pile et choisissez {label} pour la garder, avec ses armes, hors de la carte jusqu’à ce qu’elle tire ou bouge ou qu’une unité ennemie la trouve.',
  'screen.hiddenSetup.onRequestOutside':
    'faites un clic droit sur une pile hors Open Ground et choisissez {label} pour la garder, avec ses armes, hors de la carte jusqu’à ce qu’elle tire ou bouge ou qu’une unité ennemie la trouve.',
  'screen.concealSetup.asl':
    'Concealment (ASLRB A12.12) : votre OB compte {counters} ({used} utilisés), à placer dans un terrain indiqué en rouge sur la table des terrains (un hex de route forestière ou de route en verger pour un véhicule, A12.2) : faites un clic droit sur une pile à cet endroit et choisissez {label}, ou ajoutez des piles de leurres (A12.11).',
  'screen.concealSetup.sk':
    'Concealment (SK4 8.3) : votre OB compte {counters} ({used} utilisés), un par pile mise en place en terrain de Concealment (jungle, palmiers, kunai, bambou, huttes, bâtiments) : faites un clic droit sur une pile à cet endroit et choisissez {label}.',
  'screen.concealSetup.counters': { one: '{count} pion « ? »', other: '{count} pions « ? »' },
  'screen.concealSetup.conceal': 'Dissimuler',
  'screen.setupProgress.hint':
    '{placed} placés · {confirm} dans la barre du haut une fois tout posé, ou clic droit sur la carte pour confirmer ou placer automatiquement le reste.',
  'screen.setupProgress.hintReserve':
    '{placed} placés · {confirm} dans la barre du haut une fois tout posé (ou le reste gardé en réserve), ou clic droit sur la carte pour confirmer ou placer automatiquement le reste.',
  'screen.dcPending.title': 'Pose de DC :',
  'screen.dcPending.into': '{placer} pose une DC dans {loc}.',
  'screen.dcPending.intoVehicle': '{placer} pose une DC dans {loc} contre {vehicle}.',
  'screen.dcPending.breach': '{placer} pose une DC pour percer {hex} depuis {loc}.',
  'screen.dcPending.breachVehicle':
    '{placer} pose une DC pour percer {hex} depuis {loc} contre {vehicle}.',
  'screen.dcPending.rule':
    'Elle n’est posée que si le poseur n’est toujours ni démoralisé ni PIN une fois votre Defensive First Fire terminé (SK4 4.3) : tirez sur lui maintenant pour l’en empêcher.',
  'screen.fireLane.hint':
    'Placez la Fire Lane de {mg} : pointez un hex cerclé sur un alignement éclairé pour voir sa FP, cliquez pour le choisir (G/D choisit le côté d’un Hex Grain alternatif), puis ✓ PLACER sur la carte. Un clic droit ou Échap l’abandonne (ASLRB A9.22, A9.221).',
  'screen.rofResidual.hint':
    '{weapons} a conservé sa cadence de tir et il n’y a plus rien à viser en {hex}. Gardez la ROF (l’arme reste sans marqueur et peut tirer à nouveau cette phase), ou renoncez-y pour laisser la FP résiduelle de l’attaque à la prochaine unité qui entre (SK1 3.3.1).',
  'screen.rofResidual.hintYours':
    'Votre arme a conservé sa cadence de tir et il n’y a plus rien à viser en {hex}. Gardez la ROF (l’arme reste sans marqueur et peut tirer à nouveau cette phase), ou renoncez-y pour laisser la FP résiduelle de l’attaque à la prochaine unité qui entre (SK1 3.3.1).',
  'screen.pfPanel.title': 'Panzerfaust',
  'screen.pfPanel.aimingAt': 'Cible visée',
  'screen.pfPanel.aimVehicle': 'un véhicule (HEAT To Kill 31)',
  'screen.pfPanel.aimInfantry':
    'de l’infanterie dans un bâtiment, ou un canon (16 FP sur une unité)',
  'screen.pfPanel.fromBuilding': 'Depuis le bâtiment',
  'screen.pfPanel.backblast': 'Backblast sur l’hex (1 FP, dr coloré)',
  'screen.pfPanel.noBackblast': '+2 To Hit, pas de Backblast',
  'screen.pfPanel.check': 'Test de PF',
  'screen.pfPanel.needs': 'il faut {need}',
  'screen.pfPanel.toHit': 'To Hit',
  'screen.pfPanel.shotsLeft': 'Tirs restants',
  'screen.pfPanel.shotsOf': '{left} sur {cap}',
  'screen.pfPanel.hintMoving':
    'Faites un clic droit sur la pile en mouvement et choisissez {label}. Le test vient d’abord : ≥ 4 ne trouve pas de PF (l’unité n’a pas tiré et aucun tir n’est consommé), un 6 original la rend PIN.',
  'screen.pfPanel.hintTarget':
    'Faites un clic droit sur l’hex cible et choisissez {label}. Le test vient d’abord : ≥ 4 ne trouve pas de PF (l’unité n’a pas tiré et aucun tir n’est consommé), un 6 original la rend PIN.',
  'screen.composer.target': 'Cible',
  'screen.composer.firing': 'Tireurs',
  'screen.composer.directedBy': 'Dirigé par',
  'screen.composer.noLeader': 'aucun leader',
  'screen.composer.spray': '{hex} et {other} (tir de balayage, A9.5)',
  'screen.composer.readyMoving':
    'Marqué et prêt : cliquez sur la pile en mouvement pour tirer. Faites un clic droit sur une autre de vos piles pour l’ajouter au Fire Group (en nommant son leader si le tir est dirigé), ou sur la pile qui tire pour annuler.',
  'screen.composer.readyEnemy':
    'Marqué et prêt : cliquez sur l’hex ennemi pour tirer. Faites un clic droit sur une autre de vos piles pour l’ajouter au Fire Group (en nommant son leader si le tir est dirigé), ou sur la pile qui tire pour annuler.',
  'screen.composer.howToFire':
    'Faites un clic droit sur votre pile (ou un appui long) et choisissez {fire} (dirigé par un leader si vous le souhaitez), ou {gun} pour un canon. Décochez d’abord des unités dans la fiche de la pile pour ne tirer qu’avec certaines d’entre elles.',
  'screen.composer.fireGun': 'Tirer au canon…',
  'screen.composer.orPass': 'Ou passez (barre du haut ou P).',
  'screen.moveComposer.start':
    'Faites un clic droit sur une pile et choisissez {move}, ou {moveAs} Double Time (CX) ou mouvement d’assaut. Cochez des unités dans la fiche de la pile pour n’en déplacer que certaines. Puis cliquez sur les hex verts.',
  'screen.moveComposer.exitHint':
    'Les unités quittent la carte depuis les hex violets : amenez une pile sur l’un d’eux, puis cliquez sur l’hex vert au-delà du bord de la carte pour faire sortir toute la pile.',
  'screen.moveComposer.moving': 'En mouvement',
  'screen.moveComposer.mpLeft': 'MP restants',
  'screen.moveComposer.leftOf': '{left} sur {allowance}',
  'screen.moveComposer.leftOfSpent': '{left} sur {allowance} · {spent} dépensés',
  'screen.moveComposer.status': 'Statut',
  'screen.moveComposer.stopped': 'stoppé',
  'screen.moveComposer.started': 'en mouvement',
  'screen.moveComposer.notStarted': 'pas démarré',
  'screen.moveComposer.dummyAs': 'une pile de leurres ⅝" qui se déplace comme {name}',
  'screen.moveComposer.vca': 'VCA {spine}',
  'screen.moveComposer.turret': 'tourelle {spine}',
  'screen.moveComposer.delay': 'Attente',
  'screen.moveComposer.delayHint':
    'Dépenser des MP sur place : une seule occasion de Defensive First Fire pour toute l’attente ; les MP comptent pour le DRM de Bounding First Fire',
  'screen.moveComposer.delayAllHint': 'Dépenser ici le reste des MP en attente',
  'screen.moveComposer.delayAll': 'tous ({left})',
  'screen.moveComposer.mp': 'MP',
  'screen.moveComposer.go': 'Valider',
  'screen.moveComposer.bffMg': 'Bounding First Fire avec les MG : cliquez sur l’hex cible.',
  'screen.moveComposer.stoppedHint':
    '{title} faites un clic droit sur le véhicule et choisissez {start} avant de tourner la caisse ou de repartir (ASLRB D2.12 : un véhicule qui n’est pas en Motion paie un MP de démarrage pour entrer dans un hex ou changer de VCA).',
  'screen.moveComposer.stoppedTitle': 'Stoppé :',
  'screen.moveComposer.drive':
    'Cliquez sur un hex vert devant pour avancer (dans l’arc de tir du véhicule).',
  'screen.moveComposer.enterHex':
    'Quand c’est possible, utilisez {enterHex} ci-dessus pour choisir une destination et dépenser plus que le minimum en entrant (SK4 3.3.2).',
  'screen.moveComposer.turn':
    'Les poignées {hull} à côté du véhicule font pivoter la caisse (1 MP par sommet d’hex) et les poignées {turret} la tourelle (gratuit) ; vous pouvez aussi cliquer sur un hex voisin hors de l’arc pour tourner la caisse de ce côté, ou appuyer sur {q}/{e} et {a}/{d}.',
  'screen.moveComposer.hullHandles': 'CAISSE',
  'screen.moveComposer.turretHandles': 'TOURELLE',
  'screen.moveComposer.vehicleMenu':
    'Faites un clic droit sur le véhicule pour {stop}, passer {ceBu}, faire un {bff} ou {end}.',
  'screen.moveComposer.stop': 's’arrêter',
  'screen.moveComposer.ceBu': 'CE/BU',
  'screen.moveComposer.bff': 'Bounding First Fire',
  'screen.moveComposer.endTheMove': 'terminer le mouvement',
  'screen.moveComposer.delayHow':
    'À l’arrêt, il peut dépenser d’un coup autant de MP que voulu en {delay} ({s} pour 1 MP, ou la ligne Attente ci-dessus) ; un véhicule qui ne s’arrête jamais finit en Motion (SK4 3.3.2).',
  'screen.moveComposer.mode': 'Mode',
  'screen.moveComposer.assaultHint':
    'SK1 3.3 : un hex au plus, et le mouvement ne peut pas prendre tous les MF d’une unité ; pas de FFNAM contre elle',
  'screen.moveComposer.doubleTimeHint':
    'SK1 3.3 : +2 MF ; les unités sont CX dès le début du mouvement',
  'screen.moveComposer.assault': 'Mouvement d’assaut (1 hex, 1 MF gardé)',
  'screen.moveComposer.doubleTime': 'Double Time (+2 MF, CX)',
  'screen.moveComposer.mfLeft': 'MF restants',
  'screen.moveComposer.roadBonus':
    '(+1 pour un pas sur route : chaque côté d’hex franchi jusqu’ici est une route, SK1 1.1.1)',
  'screen.moveComposer.smoke': 'Smoke',
  'screen.moveComposer.smokeNotTried': 'pas encore tenté',
  'screen.moveComposer.smokeTried': 'tenté (une fois par unité et par MPh)',
  'screen.moveComposer.smokeTriedBy': 'tenté par {tried} ; encore possible pour {rest}',
  'screen.moveComposer.woodsRoad': 'Route forestière',
  'screen.moveComposer.woodsRoadRoad':
    'Sur la route : pas de TEM de bois et -1 FFMO contre un tireur qui ne la voit pas à travers les arbres',
  'screen.moveComposer.woodsRoadWoods': 'Dans les bois : +1 TEM de bois',
  'screen.moveComposer.orchardRoad': 'Route en verger',
  'screen.moveComposer.orchardRoadRoad':
    'Sur la route : -1 FFMO contre un tireur dont la LOS reste sur la route',
  'screen.moveComposer.orchardRoadOrchard': 'Dans le verger : pas de FFMO, pas de bonus de route',
  'screen.moveComposer.bypass': {
    one: '{hex} · {sides} ({count} côté d’hex) · {cost} MF',
    other: '{hex} · {sides} ({count} côtés d’hex) · {cost} MF',
  },
  'screen.moveComposer.nextIn': 'Ensuite en {hex}',
  'screen.moveComposer.bypass2nd': 'un 2e côté d’hex ne coûte rien de plus',
  'screen.moveComposer.bypass3rd':
    'un 3e côté d’hex double le contournement de {hex}, à {mf} MF : +{base} MF (ASLRB A4.31)',
  'screen.moveComposer.bypassMore':
    'les côtés d’hex suivants ne coûtent rien de plus (le doublement est payé)',
  'screen.moveComposer.mustLeave': 'Doit partir',
  'screen.moveComposer.mustLeaveEnter':
    'ne peut pas finir son mouvement en contournement (ASLRB A4.32) : entrer en {hex} ({mf} MF)',
  'screen.moveComposer.mustLeaveOr':
    'ne peut pas finir son mouvement en contournement (ASLRB A4.32) : entrer en {hex} ({mf} MF) ou aller vers {exits}',
  'screen.moveComposer.stuck': {
    one: '{units} n’a plus assez de MF pour aucun hex depuis ici.',
    other: '{units} n’ont plus assez de MF pour aucun hex depuis ici.',
  },
  'screen.moveComposer.leaveStuck': {
    one: 'La laisser ici, continuer avec {rest}',
    other: 'Les laisser ici, continuer avec {rest}',
  },
  'screen.moveComposer.exitUnitHint':
    'Quitter la carte ici (coûte les MF d’entrée dans l’hex hors carte)',
  'screen.moveComposer.manhandle':
    'Manhandling de {gun} : cliquez sur un hex vert pour l’y pousser (MF doublés, un DR contre M{m}). Faites un clic droit sur la pile pour {end}.',
  'screen.moveComposer.endItsMove': 'terminer son mouvement',
  'screen.manhandle.push': 'Pousser le canon en {hex}',
  'screen.manhandle.pushHint':
    'Le canon garde son arc de tir. MF doublés, un DR contre son M# (SK4 6.5)',
  'screen.manhandle.pushTurn': 'Pousser le canon en {hex} et le tourner',
  'screen.manhandle.pushTurnHint':
    'Choisissez son nouvel arc de tir sur l’anneau, puis la poussée est tentée : le canon ne tourne que si elle réussit (SK4 6.5)',
  'screen.manhandle.turnNote': 'le pousser en {hex} orienté ainsi, si la poussée réussit',
  'screen.moveComposer.everyPush': 'Chaque poussée ici : {drms}.',
  'screen.moveComposer.noLaborCx': 'ni travaux ni CX',
  'screen.moveComposer.pushRoadblock':
    'Franchir un côté d’hex de barrage routier connu ajoute +2 (ASLRB C10.3).',
  'screen.moveComposer.dashTo':
    'Bond vers {hex} (ASLRB A4.63) : plusieurs chemins y mènent ; cliquez sur l’hex de route orange pour le traverser, ou sur un coin numéroté d’un hex bois-route ou bâtiment-route pour contourner son obstacle par un bond en contournement (Q&A sur A4.63). La pile entre aussitôt dans la Location de route, et son pas suivant ne peut être que {hex}. Un autre hex orange change l’hex d’arrivée ; Échap pour revenir.',
  'screen.moveComposer.dash':
    'Bond (ASLRB A4.63) : cliquez sur un hex orange au-delà de la route pour y déclarer le bond ; la pile entre aussitôt sur la route, et son pas suivant ne peut être que cet hex. Échap pour annuler.',
  'screen.moveComposer.click': 'Cliquez sur les hex verts pour vous déplacer.',
  'screen.moveComposer.clickExit':
    'Cliquez sur les hex verts pour vous déplacer ; depuis un hex violet, la pile peut quitter la carte : cliquez sur l’hex vert au-delà du bord de la carte, ou faites un clic droit sur la pile et choisissez Sortir de la carte.',
  'screen.moveComposer.menu':
    'Faites un clic droit sur la pile pour {end}, lancer de la Smoke, poser une DC, récupérer une SW ou sortir de la carte.',
  'screen.moveComposer.menuLeave':
    'Faites un clic droit sur la pile pour {end}, laisser des unités en arrière (cochez-les d’abord), lancer de la Smoke, poser une DC, récupérer une SW ou sortir de la carte.',
  'screen.moveComposer.smokePlan':
    'Lancer groupé, {mf} MF pour toute la pile : {throws}. Le défenseur peut tirer sur la pile une fois tous les lancers faits.',
  'screen.moveComposer.smokeNext':
    'Cliquez sur l’hex cible {kind} (orange) pour {unit} (dr {kind} ≤ {need}) : 1 MF dans cet hex, 2 MF à côté, pour toute la pile.',
  'screen.moveComposer.smokeNextAsl':
    'Cliquez sur l’hex cible {kind} (orange) pour {unit} (dr {kind} ≤ {need}) : 1 MF dans la Location de la pile, 2 MF dans toute autre, pour toute la pile.',
  'screen.moveComposer.smokeAnother':
    'Une autre unité lance ensuite quand on clique sur sa poignée près de la pile.',
  'screen.moveComposer.smokeOthers':
    'D’autres unités peuvent ensuite lancer pour les mêmes MF (ASLRB A4.2).',
  'screen.moveComposer.smokeKinds':
    '« Smoke… » et « WP… » sur la roue changent le type du prochain lancer.',
  'screen.moveComposer.smokeReach':
    'Un hex que les grenades ne peuvent pas atteindre en donne la raison ; Échap pour revenir au mouvement.',
  'screen.moveComposer.smokeThrow':
    'LANCER, près de la pile sur la carte, effectue les lancers ; Échap les annule.',
  'screen.moveComposer.dcTarget':
    'Cliquez sur l’hex cible de la DC (orange ; un AFV ennemi qui s’y trouve est la cible).',
  'screen.rallyComposer.hint':
    'Faites un clic droit sur une pile avec des unités démoralisées pour les rallier, récupérer des armes ou transmettre des objets.',
  'screen.rallyComposer.selfRally': '{unit} peut tenter l’autoralliement',
  'screen.rallyComposer.rally': '{leader} peut rallier {unit}',
  'screen.routComposer.routing': 'En déroute',
  'screen.routComposer.refigured':
    'Sa destination est recalculée à partir d’ici (ASLRB A10.51 ; le journal dit pourquoi) : désignez la nouvelle, un hex en surbrillance sur la carte (un niveau de bâtiment par sa poignée) ou depuis sa roue.',
  'screen.routComposer.mayStop':
    'Elle peut terminer sa déroute ici, ou continuer tout droit vers un autre hex de bâtiment ou de bois (SK1 3.6).',
  'screen.routComposer.stopWhy': '{why}. Cliquez sur un hex orange pour poursuivre la déroute.',
  'screen.routComposer.notReachedEnds':
    'Elle n’a pas atteint d’hex de bâtiment ou de bois où elle peut s’arrêter ({ends}, marqués FIN DE DÉROUTE) : cliquez sur un hex orange pour poursuivre la déroute. Passer en Open Ground à la vue d’un ennemi capable de tirer expose à l’Interdiction.',
  'screen.routComposer.notReached':
    'Elle n’a pas atteint d’hex de bâtiment ou de bois où elle peut s’arrêter (marqués FIN DE DÉROUTE) : cliquez sur un hex orange pour poursuivre la déroute. Passer en Open Ground à la vue d’un ennemi capable de tirer expose à l’Interdiction.',
  'screen.routComposer.stopHere': 'S’arrêter ici',
  'screen.routComposer.endHereHint':
    'Réduction à un HS par le champ de mines : la déroute peut continuer ou s’arrêter ici (ASLRB B28.413)',
  'screen.routComposer.endHere': 'Terminer la déroute ici',
  'screen.routComposer.designate':
    'Désignez d’abord sa destination (ASLRB A10.51) : les destinations légales sont en surbrillance avec leurs MF, un niveau de bâtiment par la poignée de son hex. Pointez-en une pour voir le chemin et où l’Interdiction pourrait tomber ; cliquez dessus pour la désigner. L’unité doit ensuite tenter de l’atteindre : les hex orange sont les pas qui le permettent encore.',
  'screen.routComposer.hint':
    'Les unités marquées {must} doivent partir (en rouge sur la carte). Cliquez sur une unité démoralisée puis sur un hex orange pour la faire avancer d’un hex à la fois, ou faites un clic droit sur son hex. Elle doit gagner le bâtiment ou le bois le plus proche (marqué FIN DE DÉROUTE) : le chemin est à votre choix. Pointez un hex pour voir pourquoi il est interdit.',
  'screen.routComposer.mustRout': 'doit dérouter',
  'screen.routComposer.oneAtATime':
    '{title} (SK1 3.6 ; seul un leader peut en accompagner une) : la première unité sélectionnée qui peut entrer dans l’hex cliqué part, et les autres attendent la fin de sa déroute.',
  'screen.routComposer.oneAtATimeTitle': 'Les unités démoralisées déroutent une par une',
  'screen.routComposer.done': 'terminé',
  'screen.routComposer.notOver': 'en déroute — pas encore terminé',
  'screen.routComposer.mustRoutReason': 'doit dérouter — {reason}',
  'screen.routComposer.staysNoDm': 'reste — pas de DM',
  'screen.routComposer.staysMelee': 'reste — en mêlée',
  'screen.routComposer.mayRout': 'peut dérouter',
  'screen.routComposer.escortHint':
    'Un leader en Good Order peut dérouter avec l’unité : son DRM aide pour le MC d’Interdiction, mais il meurt si le test échoue (SK1 3.6)',
  'screen.routComposer.goesAlong': '{leader} l’accompagne',
  'screen.routComposer.noBroken': 'Aucune unité démoralisée',
  'screen.routComposer.lowCrawlHint':
    'Une déroute d’un seul hex qui prend tous les MF et ne peut pas subir d’Interdiction ; elle doit quand même se diriger vers le bâtiment ou le bois le plus proche (SK1 3.6)',
  'screen.routComposer.lowCrawl': 'Low Crawl',
  'screen.routComposer.lowCrawlOn': '— un clic sur un hex orange y fait un Low Crawl',
  'screen.advanceComposer.hint':
    'Sélectionnez des unités (cliquez dessus, ou faites un clic droit sur la pile et choisissez {label}) et cliquez sur un hex vert adjacent.',
  'screen.ccComposer.hex':
    'Faites un clic droit sur un hex de combat rapproché (en rouge sur la carte) et choisissez {label} : {hexes}. Vous choisissez l’ordre.',
  'screen.ccComposer.announce':
    'Avant les déclarations en {hex}, annoncez dans le panneau : glissez une unité dans votre zone de repli pour qu’elle se replie de la mêlée (ASLRB A11.2), un leader dans la zone solo pour qu’il attaque seul (A11.14). Une unité démoralisée doit se replier (A11.16).',
  'screen.ccComposer.withdrawInfiltration':
    'Infiltration (ASLRB A11.22) : glissez une unité dans votre zone de repli (ou cliquez dessus à cet endroit), puis cliquez sur sa Location sur la carte ; les Locations accessibles sont en surbrillance.',
  'screen.ccComposer.withdraw':
    'Le combat rapproché est terminé : glissez une unité dans votre zone de repli (ou cliquez dessus à cet endroit), puis cliquez sur sa Location sur la carte ; les Locations accessibles sont en surbrillance.',
  'screen.ccComposer.arrange':
    'Avant le combat rapproché en {hex}, vous pouvez glisser un leader sur l’un de vos squads dans le panneau : il attaque et se défend avec l’unité sur laquelle il est empilé.',
  'screen.ccComposer.declare':
    'Glissez vos unités et leurs cibles dans des groupes d’attaque dans le panneau, puis validez-les. Chaque unité attaque une fois et est attaquée une fois (SK1 3.8).',
  'screen.ccComposer.declareOvr':
    '{title}, en MPh : glissez vos unités et leurs cibles dans des groupes d’attaque dans le panneau, puis validez-les. Chaque unité attaque une fois et est attaquée une fois (SK1 3.8).',
  'screen.ccComposer.ovrTitle': 'CC d’Overrun d’infanterie (A4.152)',
  'screen.endHint.press': 'Appuyez sur {label} dans la barre du haut.',
  'screen.fortList.locations': {
    one: 'Location fortifiée du camp {side}',
    other: 'Locations fortifiées du camp {side}',
  },
  'screen.fortList.buildings': {
    one: 'Bâtiment fortifié du camp {side}',
    other: 'Bâtiments fortifiés du camp {side}',
  },
  'screen.fortList.ssr': '(SSR)',
  'screen.fortList.secret': '(secret)',
  'screen.fortList.revealed': 'révélé',
  'screen.fortList.hidden': 'caché',
  'screen.fortList.building': 'Bâtiment {building}',
  'screen.decisionTitle.firstFireEnding': 'Mouvement terminé : Defensive First Fire ?',
  'screen.decisionTitle.firstFire': 'Defensive First Fire ?',
  'screen.decisionTitle.rofResidual': 'Garder la ROF, ou laisser la FP résiduelle ?',
  'screen.decisionTitle.concealRtph': 'Phase de déroute : retirer le Concealment ?',
  'screen.decisionTitle.motionFacing': 'En Motion : quelle orientation ?',
  'screen.decisionTitle.setup': 'Setup du scénario',
  'screen.decisionTitle.appearAll': 'Mettre en place les renforts sur la carte',
  'screen.decisionTitle.offboard': 'Mettre en place les renforts hors carte',
  'screen.decisionTitle.appearSome': 'Mettre en place les renforts',
  'screen.decisionTitle.fortifyLocsSecret': 'Fortifier des Locations (secret)',
  'screen.decisionTitle.fortifyLocs': 'Fortifier des Locations',
  'screen.decisionTitle.fortifyBuilding': 'Fortifier un bâtiment',
  'screen.decisionTitle.fortifyBuildingsSecret': 'Fortifier des bâtiments (secret)',
  'screen.decisionTitle.breach': 'Brèche : quel côté d’hex ?',
  'screen.decisionTitle.wire': 'Barbelés : laisser des PP dessus ?',
  'screen.decisionTitle.czOvr': 'Détection : écraser le SMC par un Overrun ou revenir ?',
  'screen.decisionTitle.ovrEvade': 'Overrun : rester ou s’esquiver ?',
  'screen.decisionTitle.ovrPlace': 'Overrun : où va le SMC ?',
  'screen.decisionTitle.boreSight': 'Locations de Bore Sighting (C6.42)',
  'screen.decisionTitle.bombard': 'Bombardment : désignez la zone (C1.81)',
  'screen.decisionTitle.sniperPlace': 'Placer le pion du tireur d’élite (A14.2)',
  'screen.decisionTitle.sniperReposition': 'Repositionner le pion du tireur d’élite (A14.2)',
  'screen.decisionTitle.sniperChoice': 'Choisir la cible du tireur d’élite (A14.2)',
  'screen.decisionTitle.tpbf': 'TPBF obligatoire (A8.312)',
  'screen.decisionTitle.blaze': 'Incendie : partir ou rester ?',
  'screen.decisionTitle.volBreak': 'Phase de déroute : se démoraliser volontairement ? (A10.41)',
  'screen.decisionTitle.scatterPlan': 'Piles et hex de rendez-vous',
  'screen.decisionTitle.scatterRoll': 'Disperser le groupe suivant',
  'screen.decisionTitle.entryGroups': 'Groupes d’entrée (secret)',
  'screen.decisionTitle.entryTurns': 'Tours d’entrée (secret)',
  'screen.decisionTitle.secretLength': 'Durée de la partie (secret)',
  'screen.decisionTitle.entryStretch': 'Où la force entre',
  'screen.decisionTitle.ccHex': 'Ordre des combats rapprochés',
  'screen.decisionTitle.obaCancel': 'Annuler la Fire Mission ?',
  'screen.decisionTitle.obaPreReg': 'Hex Pre-Registered',
  'screen.decisionTitle.creepRecord': 'Enregistrement du Creeping Barrage',
  'screen.decisionTitle.creepCorrect': 'Correction du Creeping Barrage',
  'screen.decisionTitle.planeMistake': 'Mistaken Attack',
  'screen.decisionTitle.acq': 'Cible acquise',
  'screen.decisionTitle.ccAnnounce': 'Annoncer les replis du combat rapproché',
  'screen.decisionTitle.ccWithdraw': 'Se replier du combat rapproché',
  'screen.decisionTitle.ccArrange': 'Placer les leaders pour le combat rapproché',
  'screen.decisionTitle.ccDeclare': 'Déclarer le combat rapproché',
  'screen.decisionTitle.surrender':
    'Reddition : prendre les prisonniers, ou refuser (A20.21, A20.3)',
  'screen.decisionTitle.multipleHit': 'Multiple Hits : quel DR d’effets ? (C3.8)',
  'screen.decisionTitle.gunDuel': 'Gun Duel ? (C2.2401)',
  'screen.decisionTitle.hobHarden': 'Heat of Battle : aguerrissement, ou refus ? (A15.3)',
  'screen.decisionTitle.integrity': 'Battlefield Integrity : tenter de regagner de l’ELR ? (A16.3)',
  'screen.decisionTitle.berserkKeep': 'Berserk : quelle SW l’unité garde-t-elle ? (A15.431)',
  'screen.decisionTitle.capture': 'Capture : céder une unité (A20.22)',
  'screen.decisionTitle.escape': 'Évasion : les prisonniers tentent leur chance (A20.55)',
  'screen.decisionTitle.guard': 'Prisonniers : quelle unité les garde ? (A20.5)',
  'screen.decisionTitle.rearm': 'Se réarmer avec quel pion ? (A20.551)',
  'screen.log.title': 'Journal',
  'screen.reinf.title': 'Renforts',
  'screen.reinf.drOnTurn': '{dr} au tour {turn}',
  'screen.reinf.bySsrHint':
    'N’entre que lorsque sa règle spéciale le fait entrer (voir le briefing)',
  'screen.reinf.orderHint': '{rule} : le dr d’ordre d’entrée décide du tour',
  'screen.reinf.chartDrHint': 'Entre sur un dr ≤ {chart}',
  'screen.reinf.timesHint':
    'À partir du tour {from} : entre sur un dr < {times} × le numéro du tour en cours, lancé pendant la phase de ralliement de son camp',
  'screen.reinf.turnHint': 'À partir du tour {from} : entre sur un dr < le numéro du tour en cours',
  'screen.reinf.afterFireHint':
    '{rule} : entre au tour qui suit la première attaque de tir du camp {side}',
  'screen.reinf.turnDr': 'T{turn} dr',
  'screen.reinf.fromDr': 'T{from}+ dr',
  'screen.reinf.afterFire': 'après tir',
  'screen.reinf.turn': 'T{turn}',
  'screen.reinf.dr': 'dr',
  'screen.reinf.anyEdge': 'tout bord',
  'screen.reinf.edge': 'bord {edge}',
  'screen.reinf.setup': 'setup',
  'screen.reinf.enter': 'entrée',
  'screen.reinf.secretHint': 'Leur tour et leur bord d’entrée sont secrets (SSR)',
  'screen.reinf.secretTurn': {
    one: '{count} unité entrant à un tour secret',
    other: '{count} unités entrant à un tour secret',
  },
  'screen.reinf.secretTurnPlace': {
    one: '{count} unité entrant à un tour et à un endroit secrets',
    other: '{count} unités entrant à un tour et à un endroit secrets',
  },
  'screen.reinf.chartHint':
    '{rule} : un jet sur {chart}, une fois le setup du camp {side} terminé, décide du nombre',
  'screen.reinf.chartHintAny':
    '{rule} : un jet sur une table, une fois le setup du camp {side} terminé, décide du nombre',
  'screen.reinf.chart': 'table',
  'screen.reinf.variableHint':
    '{rule} : un dr avant la phase de ralliement décide du nombre ({chart})',
  'screen.setupRules.within': 'À {range} hex ou moins de {hex} : {counts}',
  'screen.setupRules.stackingAsl':
    'Empilement : 3 équivalents squad (cinq SMC = un HS) et 4 SMC par Location ; aucune unité ne peut être mise en place en surempilement, mais en cours de jeu c’est permis, avec pénalités (ASLRB A2.9, A5)',
  'screen.setupRules.stacking': 'Empilement : 3 équivalents squad et 4 leaders par hex',
  'screen.banzaiWheel.charge': 'Charge Banzai ({leader})',
  'screen.banzaiWheel.chargeHint':
    'Mener une chaîne d’unités adjacentes en Good Order contre un ennemi à 8 hex ou moins en LOS : 8 MF, +1 au moral, pas de PIN, un hex par impulsion, droit sur la cible (SK4 8.1.8.6)',
} satisfies TranslationOf<typeof english>;
