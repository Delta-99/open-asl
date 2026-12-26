import type { TranslationOf } from '..';
import type { hud as english } from '../en/hud';

/** The fully French text of the game bar (src/hud), where it differs from the traditional French. */
export const hud = {
  'hud.mapDisplayMenu.objectives': 'Objectifs de victoire',
  'hud.weatherChip.windToward': '{wind} vers le côté d’hexagone {direction}',
  'hud.weatherChip.gustsLine':
    'Rafales ce tour de joueur : chaque incendie se propage sous le vent, l’un d’eux sur deux hexagones (B25.651)',
  'hud.weatherChip.ecLine':
    'Conditions climatiques {name} ({drm} aux deux dés pour la mise à feu et la propagation du feu, sauf vers un bâtiment)',
  'hud.weatherChip.ringLine': 'Modificateur de propagation du feu par côté d’hexagone : {ring}',
  'hud.weatherChip.heavyLine':
    'Vents forts : pas de fumée ; un incendie se propage d’office dans ses trois hexagones sous le vent, et jamais contre le vent (B25.63)',
  'hud.weatherChip.ec': 'Climat {drm}',
  'hud.hud.areasTitleLost':
    '{groups} ; équivalents groupe perdus : {side} {mine}, ennemi {theirs} (il doit en perdre moins) · cliquez pour les détails',
  'hud.hud.vpTitleArmor':
    'Points de victoire que le camp {side} a fait sortir de la carte ({afv} par des blindés ; il en faut au moins {goal}) · cliquez pour voir les unités qui composent le total',
  'hud.hud.mmcTitle':
    'Pions de plusieurs hommes perdus par le camp {side} · cliquez pour le registre',
  'hud.hud.mmcTitleWins':
    'Pions de plusieurs hommes perdus par le camp {side} (il doit en avoir perdu moins que les {other} de l’autre camp) · cliquez pour le registre',
  'hud.hud.areaTitle':
    'Points de victoire de l’infanterie en bon ordre du camp {side}, {label} (gagne en fin de partie avec {goal}) · cliquez pour les unités',
  'hud.hud.fpPendingTitle':
    'Jugé en fin de partie : la puissance de feu que les unités en bon ordre du camp {side} qui voient les {label} pourraient y diriger, contre {goal} (aucune ligne de vue n’est vérifiée d’ici là)',
  'hud.hud.fpTitle':
    'Puissance de feu que les unités en bon ordre du camp {side} qui voient les {label} pourraient y diriger (gagne en fin de partie avec {goal}) · cliquez pour les unités',
  'hud.hud.afvTitle':
    '{eliminated} blindés ennemis éliminés, contre {lost} blindés perdus · le camp {side} gagne s’il en a plus · cliquez pour le registre',
  'hud.hud.afvTitleExits':
    '{eliminated} blindés ennemis éliminés + {exited} blindés amis sortis de la carte, contre {lost} blindés perdus · le camp {side} gagne s’il en a plus · cliquez pour le registre',
  'hud.hud.mmcLost': 'Pions coll. perdus',
  'hud.hud.fp': 'Puissance',
  'hud.hud.vp': 'PV',
  'hud.hud.afv': 'Blindés',
  'hud.hud.cvp': 'PV pertes',
  'hud.hud.ratingsTitle':
    'Niveau d’expérience et numéro d’activation du tireur d’élite de chaque camp',
  'hud.hud.elrTitle':
    'Niveau d’expérience {side} {elr} : une unité qui rate un test de moral de plus que cette valeur subit une baisse de qualité',
  'hud.hud.elrTitleChanged':
    'Niveau d’expérience {side} {elr} sur la fiche ; désormais {now} (A16.2, A20.4) : une unité qui rate un test de moral de plus que cette valeur subit une baisse de qualité',
  'hud.hud.elr': 'Expérience',
  'hud.hud.san': 'Activ. TELD',
  'hud.hud.sniperPinnedTitle':
    'Tireur d’élite {side} cloué : il renonce à toute autre attaque et à tout repositionnement ce tour de joueur (A14.31)',
  'hud.hud.sniperPinned': 'CLOUÉ',
  'hud.hud.noBi': '{side} : pas d’intégrité du champ de bataille (A16)',
  'hud.hud.bi': 'Intégrité',
  'hud.hud.briefingTitle': 'Consignes de mission (B)',
  'hud.hud.briefing': 'Mission ▸',
  'hud.hud.obaTitlePending':
    'Missions de tir ({label}) restantes au camp {side} : {left} sur {total} ; une mission est en route et tombera au début de la phase de tir d’exploitation (une mission est consommée quand le contact est établi)',
  'hud.hud.oba': 'Artillerie',
  'hud.hud.ammoTitle':
    'Le camp {side} subit une pénurie de munitions (A19.131) : un 12 original sur la table des tirs d’infanterie avec la puissance de feu inhérente fait remplacer le pion de plusieurs hommes qui tire ; les facteurs de panne et d’élimination des armes de soutien et les facteurs de disponibilité baissent de un ; pas de ligne de tir rasant',
  'hud.hud.pfTitle':
    'Tirs de Panzerfaust restants au camp {side} : {left} sur {cap} pour ce scénario ({rule} ; un tir est consommé quand un test de Panzerfaust en trouve un)',
  'hud.hud.pf': 'Panzerfaust',
  'hud.hud.setup': 'PLACEMENT',
  'hud.hud.phaseRPh': 'Ralliem.',
  'hud.hud.phasePFPh': 'Tir app.',
  'hud.hud.phaseMPh': 'Mouv.',
  'hud.hud.phaseDFPh': 'Tir déf.',
  'hud.hud.phaseAFPh': 'Tir expl.',
  'hud.hud.phaseRtPh': 'Déroute',
  'hud.hud.phaseAPh': 'Progr.',
  'hud.hud.phaseCCPh': 'Combat',
  'hud.hud.fx': 'Effets',
  'hud.hud.chartsTitle': 'Tables : tirs d’infanterie, tir pour toucher, terrain et autres (C)',
} satisfies TranslationOf<typeof english>;
