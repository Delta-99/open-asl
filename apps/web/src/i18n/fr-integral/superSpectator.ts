import type { TranslationOf } from '..';
import type { superSpectator as english } from '../en/superSpectator';

/** The fully French text of the spectator view (src/superSpectator), where it differs from the traditional French. */
export const superSpectator = {
  'superSpectator.fullView.whyHidden': 'unités cachées en jeu, A12.1 note 18',
  'superSpectator.fullView.whyConcealment': 'dissimulation en jeu, A12.1 note 18',
  'superSpectator.fullView.endOfSetup': 'Vue complète : fin de la mise en place ({why})',
  'superSpectator.checks.modeFirst': 'Tir défensif initial',
  'superSpectator.checks.modeSubsequentFirst': 'Tir initial subséquent',
  'superSpectator.checks.modeFpf': 'Tir final de protection',
  'superSpectator.checks.modeFinal': 'Tir final',
  'superSpectator.checks.outPinned': 'cloué : ne peut pas diriger le tir',
  'superSpectator.checks.noLosFrom': 'Pas de ligne de vue depuis {hex} : {reason}',
  'superSpectator.checks.noToHit': 'Aucun seuil pour toucher à cette portée ou contre cette cible',
  'superSpectator.ssCheckCard.clearHindrance': 'Dégagée · gêne visuelle +{hindrance}',
  'superSpectator.ssCheckCard.fp': 'Puissance',
  'superSpectator.ssCheckCard.drm': 'Modif.',
  'superSpectator.ssCheckCard.ptcOrBetter': 'Test de fixation ou mieux',
  'superSpectator.ssCheckCard.pin': 'Cloué',
  'superSpectator.ssCheckCard.infantryTarget': 'Cible infanterie',
  'superSpectator.ssCheckCard.areaTarget': 'Cible zone',
  'superSpectator.ssCheckCard.vehicleTarget': 'Cible véhicule',
  'superSpectator.ssCheckCard.toHit': 'Pour toucher',
  'superSpectator.ssCheckCard.noLos': 'Pas de ligne de vue : {reason}',
  'superSpectator.ssCheckCard.tk': 'Détruire {tk}',
  'superSpectator.ssControls.toolLos': 'Ligne de vue',
  'superSpectator.ssControls.hintLook':
    'Cliquez sur un hexagone pour examiner sa pile ; glissez pour déplacer la vue.',
  'superSpectator.ssControls.hintPing':
    'Cliquez sur un hexagone pour le signaler aux autres commentateurs (Ctrl+clic le signale avec n’importe quel outil).',
  'superSpectator.ssControls.hintLos':
    'Cliquez sur l’hexagone d’où regarder, puis sur l’hexagone à regarder.',
  'superSpectator.ssControls.hintShot':
    'Cliquez sur l’hexagone qui tire (Maj+clic en ajoute d’autres), puis sur l’hexagone cible, vide ou non.',
  'superSpectator.ssControls.hintMove':
    'Glissez une pile vers un autre hexagone (Maj+glisser ne prend que son pion du dessus), ou cliquez sur un hexagone pour lister ses pions et déplacer ou retirer chacun d’eux. Seuls les commentateurs le voient.',
  'superSpectator.ssControls.putDown': {
    one: 'Cliquez sur l’hexagone où le poser.',
    other: 'Cliquez sur l’hexagone où poser les {count}.',
  },
  'superSpectator.ssControls.listCounters': 'Cliquez sur un hexagone pour lister ses pions.',
  'superSpectator.ssControls.losFrom': 'Depuis {hex} : choisissez l’hexagone à regarder',
  'superSpectator.ssControls.rawFp': 'Puissance brute',
  'superSpectator.ssControls.dangerHint':
    'Un camp à la fois : la puissance de feu que son ennemi peut amener sur chaque hexagone, sur toute la carte.',
  'superSpectator.ssControls.pickTarget': '{firers} → choisissez l’hexagone cible',
  'superSpectator.ssControls.areaFire':
    'Tir de zone (contre des unités dissimulées : moitié de la puissance de feu)',
  'superSpectator.ssControls.toHitCheck': 'Vérification pour toucher',
  'superSpectator.ssControls.iftAttack': 'Attaque sur la table des tirs d’infanterie',
  'superSpectator.ssControls.toHit': 'Pour toucher : {weapon}',
  'superSpectator.ssBoard.setup': 'Mise en place',
  'superSpectator.ssBoard.fpReach': 'Puissance de feu pouvant atteindre chaque hexagone ({side})',
  'superSpectator.ssBoard.breakChance':
    'Probabilité qu’un groupe de combat en bon ordre ({side}, moral {morale}) placé là soit démoralisé ou pire : modificateur de terrain, gêne visuelle et chefs pris en compte',
  'superSpectator.ssBoard.firstFire': 'Tir défensif initial',
  'superSpectator.ssBoard.swIncluded': '{mode}, armes de soutien comprises',
  'superSpectator.ssBoard.hoverFp': '{hex} : puissance {fp} depuis {sources}',
  'superSpectator.ssBoard.hoverSource': '{hex} puissance {fp} {drm} ({chance})',
} satisfies TranslationOf<typeof english>;
