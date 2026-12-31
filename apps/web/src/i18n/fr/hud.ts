import type { TranslationOf } from '..';
import type { hud as english } from '../en/hud';

/** The French text of the heads-up display (src/hud): the Cote 1664 terms of ASL, as the glossary gives them. */
export const hud = {
  'hud.compassRose.title':
    '{north} · cliquez pour faire pivoter la carte (Maj-clic dans l’autre sens)',
  'hud.compassRose.label': 'Boussole : {north}. Faire pivoter la carte dans le sens horaire',
  'hud.compassRose.n': 'N',
  'hud.compassRose.e': 'E',
  'hud.compassRose.s': 'S',
  'hud.compassRose.w': 'O',
  'hud.mapDisplayMenu.units': 'Unités',
  'hud.mapDisplayMenu.statusMarkers': 'Marqueurs d’état',
  'hud.mapDisplayMenu.objectives': 'Objectifs de victoire (VC)',
  'hud.mapDisplayMenu.controlMarkers': 'Marqueurs de contrôle',
  'hud.mapDisplayMenu.title':
    'Afficher ou masquer les unités, les marqueurs d’état, les objectifs de victoire et les marqueurs de contrôle',
  'hud.mapDisplayMenu.markers': 'Marqueurs',
  'hud.mapDisplayMenu.label': 'Affichage de la carte',
  'hud.mapDisplayMenu.showOnMap': 'Afficher sur la carte',
  'hud.mapDisplayMenu.hint':
    'Maintenez T pour voir le terrain ; maintenez M pour masquer les marqueurs d’état.',
  'hud.weatherChip.ringSe': 'SE',
  'hud.weatherChip.ringS': 'S',
  'hud.weatherChip.ringSw': 'SO',
  'hud.weatherChip.ringNw': 'NO',
  'hud.weatherChip.ringN': 'N',
  'hud.weatherChip.ringNe': 'NE',
  'hud.weatherChip.southEast': 'sud-est',
  'hud.weatherChip.south': 'sud',
  'hud.weatherChip.southWest': 'sud-ouest',
  'hud.weatherChip.northWest': 'nord-ouest',
  'hud.weatherChip.north': 'nord',
  'hud.weatherChip.northEast': 'nord-est',
  'hud.weatherChip.windToward': '{wind} vers le côté d’hex {direction}',
  'hud.weatherChip.gustsLine':
    'Rafales ce tour de joueur : chaque incendie se propage sous le vent, l’un d’eux sur deux hex (ASLRB B25.651)',
  'hud.weatherChip.ecLine':
    'EC {name} ({drm} aux DR de mise à feu et de propagation du feu, sauf vers un bâtiment)',
  'hud.weatherChip.ringLine': 'DRM de propagation du feu par côté d’hex : {ring}',
  'hud.weatherChip.heavyLine':
    'Vents forts : pas de Smoke ; un incendie se propage d’office dans ses trois hex sous le vent, et jamais contre le vent (B25.63)',
  'hud.weatherChip.weather': 'Météo : {weather}',
  'hud.weatherChip.wx': 'MÉTÉO',
  'hud.weatherChip.night': 'Nuit',
  'hud.weatherChip.breeze': 'Brise',
  'hud.weatherChip.heavy': 'Vents forts',
  'hud.weatherChip.gusts': 'Rafales',
  'hud.weatherChip.ecTitle': 'Conditions climatiques : {name}',
  'hud.weatherChip.ec': 'EC {drm}',
  'hud.hud.areasGroup': '{clear} sur {total} {label} libres ({need} requis)',
  'hud.hud.areasTitle': '{groups} · cliquez pour les détails',
  'hud.hud.areasTitleLost':
    '{groups} ; équivalents squad perdus : {side} {mine}, ennemi {theirs} (il doit en perdre moins) · cliquez pour les détails',
  'hud.hud.vpTitle':
    'Points de victoire que le camp {side} a fait sortir de la carte · cliquez pour voir les unités qui composent le total',
  'hud.hud.vpTitleArmor':
    'Points de victoire que le camp {side} a fait sortir de la carte ({afv} par des AFV ; il en faut au moins {goal}) · cliquez pour voir les unités qui composent le total',
  'hud.hud.mmcTitle': 'MMC perdus par le camp {side} · cliquez pour le registre',
  'hud.hud.mmcTitleWins':
    'MMC perdus par le camp {side} (il doit en avoir perdu moins que les {other} de l’autre camp) · cliquez pour le registre',
  'hud.hud.cvpTitle':
    'Points de victoire de pertes accumulés par le camp {side} · cliquez pour voir les pions qui composent le total',
  'hud.hud.pointsTitle':
    'Points de victoire du camp {side} (gagne en fin de partie avec {goal}) · cliquez pour les sources',
  'hud.hud.areaTitle':
    'VP de l’infanterie en Good Order du camp {side}, {label} (gagne en fin de partie avec {goal}) · cliquez pour les unités',
  'hud.hud.fpPendingTitle':
    'Jugé en fin de partie : la FP que les unités en Good Order du camp {side} qui voient les {label} pourraient y diriger, contre {goal} (aucune LOS n’est vérifiée d’ici là)',
  'hud.hud.fpTitle':
    'FP que les unités en Good Order du camp {side} qui voient les {label} pourraient y diriger (gagne en fin de partie avec {goal}) · cliquez pour les unités',
  'hud.hud.afvTitle':
    '{eliminated} AFV ennemis éliminés, contre {lost} AFV perdus · le camp {side} gagne s’il en a plus · cliquez pour le registre',
  'hud.hud.afvTitleExits':
    '{eliminated} AFV ennemis éliminés + {exited} AFV amis sortis de la carte, contre {lost} AFV perdus · le camp {side} gagne s’il en a plus · cliquez pour le registre',
  'hud.hud.clear': 'Libres',
  'hud.hud.lost': 'Perdus',
  'hud.hud.vs': 'contre {n}',
  'hud.hud.mmcLost': 'MMC perdus',
  'hud.hud.fp': 'FP',
  'hud.hud.vp': 'VP',
  'hud.hud.afv': 'AFV',
  'hud.hud.cvp': 'CVP',
  'hud.hud.ratingsTitle':
    'Niveau d’expérience (ELR) et numéro d’activation du tireur d’élite (SAN) de chaque camp',
  'hud.hud.elrTitle':
    'ELR {side} {elr} : une unité qui rate un test de moral de plus que cette valeur subit une baisse de qualité',
  'hud.hud.elrTitleChanged':
    'ELR {side} {elr} sur la fiche ; désormais {now} (ASLRB A16.2, A20.4) : une unité qui rate un test de moral de plus que cette valeur subit une baisse de qualité',
  'hud.hud.elr': 'ELR',
  'hud.hud.san': 'SAN',
  'hud.hud.na': 'N/D',
  'hud.hud.sniperPinnedTitle':
    'Tireur d’élite {side} PIN : il renonce à toute autre attaque et à tout repositionnement ce tour de joueur (ASLRB A14.31)',
  'hud.hud.sniperPinned': 'PIN',
  'hud.hud.noBi': '{side} : pas de Battlefield Integrity (ASLRB A16)',
  'hud.hud.bi': 'BI',
  'hud.hud.northUp': 'Le nord est en haut',
  'hud.hud.northRight': 'Le nord est à droite',
  'hud.hud.northDown': 'Le nord est en bas',
  'hud.hud.northLeft': 'Le nord est à gauche',
  'hud.hud.northAngle': 'Le nord est à {degrees}° du haut, dans le sens horaire',
  'hud.hud.briefingTitle': 'Briefing de mission (B)',
  'hud.hud.briefing': 'Briefing ▸',
  'hud.hud.turn': 'TOUR',
  'hud.hud.turnNow': 'Tour {turn} : tour de joueur {side}',
  'hud.hud.halfTurn': 'Le tour {turn} est un demi-tour : seul le camp qui joue en premier le joue',
  'hud.hud.attacking': 'en attaque',
  'hud.hud.defending': 'en défense',
  'hud.hud.playsSide': '{player} joue le camp {side}',
  'hud.hud.obaTitle':
    'Missions de tir ({label}) restantes au camp {side} : {left} sur {total} (une mission est consommée quand le contact est établi)',
  'hud.hud.obaTitlePending':
    'Missions de tir ({label}) restantes au camp {side} : {left} sur {total} ; une mission est en route et tombera au début de l’AFPh (une mission est consommée quand le contact est établi)',
  'hud.hud.oba': 'OBA',
  'hud.hud.noQuarterAlt': 'Pas de quartier déclaré',
  'hud.hud.noQuarter': 'PAS DE QUARTIER',
  'hud.hud.ammoTitle':
    'Le camp {side} subit une pénurie de munitions (ASLRB A19.131) : un 12 original sur l’IFT avec la FP inhérente fait remplacer le MMC qui tire ; les B#/X# des SW et les Depletion Numbers baissent de un ; pas de Fire Lane',
  'hud.hud.ammoShort': 'MUN. {short}',
  'hud.hud.short': 'À COURT',
  'hud.hud.pfTitle':
    'Tirs de Panzerfaust restants au camp {side} : {left} sur {cap} pour ce scénario ({rule} ; un tir est consommé quand un test de PF en trouve un)',
  'hud.hud.pf': 'PF',
  'hud.hud.setup': 'SETUP',
  'hud.hud.phaseRPh': 'RPh',
  'hud.hud.phasePFPh': 'PFPh',
  'hud.hud.phaseMPh': 'MPh',
  'hud.hud.phaseDFPh': 'DFPh',
  'hud.hud.phaseAFPh': 'AFPh',
  'hud.hud.phaseRtPh': 'RtPh',
  'hud.hud.phaseAPh': 'APh',
  'hud.hud.phaseCCPh': 'CCPh',
  'hud.hud.endPhaseTitle': '{action} (aussi sur la roue du clic droit)',
  'hud.hud.map': 'CARTE',
  'hud.hud.rotateCcwTitle': 'Faire pivoter la carte dans le sens antihoraire ([)',
  'hud.hud.rotateCcw': 'Faire pivoter la carte dans le sens antihoraire',
  'hud.hud.rotateCwTitle': 'Faire pivoter la carte dans le sens horaire (])',
  'hud.hud.rotateCw': 'Faire pivoter la carte dans le sens horaire',
  'hud.hud.fx': 'FX',
  'hud.hud.fxFull': 'complets',
  'hud.hud.fxFast': 'rapides',
  'hud.hud.fxOff': 'coupés',
  'hud.hud.diceLogClose': 'Fermer le journal des dés (L)',
  'hud.hud.diceLogOpen': 'Journal des dés : les derniers lancers (L)',
  'hud.hud.diceLog': 'Journal des dés',
  'hud.hud.dice': 'Dés',
  'hud.hud.chartsTitle': 'Tables : IFT, To Hit, terrain et autres (C)',
  'hud.hud.charts': 'Tables',
  'hud.hud.controlsTitle': 'Commandes : clavier et souris (?)',
  'hud.hud.controls': 'Commandes',
  'hud.hud.settings': 'Réglages',
} satisfies TranslationOf<typeof english>;
