import type { TranslationOf } from '..';
import type { board as english } from '../en/board';

/** The fully French text of the map (src/board), where it differs from the traditional French. */
export const board = {
  'board.boardView.hip': 'CACHÉ',
  'board.boardView.tabCe': 'EXPOSÉ',
  'board.boardView.tabBu': 'FERMÉ',
  'board.boardView.tabBog': 'ENLISÉ',
  'board.boardView.tabMired': 'EMBOURBÉ',
  'board.boardView.tabImm': 'IMMOB.',
  'board.boardView.tabShock': 'CHOC',
  'board.boardView.tabUk': 'DESTR. ?',
  'board.boardView.tabRecall': 'RAPPEL',
  'board.boardView.tabLowAmmo': 'À COURT',
  'board.boardView.tabMa': 'ARM. PR.',
  'board.boardView.badgeIf': 'INTENS',
  'board.boardView.badgeCapt': 'CAPT.',
  'board.boardView.badgeHaz': 'HASARD',
  'board.boardView.badgeAm': 'ASSAUT',
  'board.boardView.badgeByp': 'CONT.',
  'board.boardView.badgeSmk': 'FUMÉE',
  'board.boardView.badgeWa': 'MUR',
  'board.stackPeek.prepFire': 'Tir d’appui',
  'board.stackPeek.firstFire': 'Tir initial',
  'board.stackPeek.finalFire': 'Tir final',
  'board.stackPeek.boundingFirstFire': 'Tir après déplacement',
  'board.stackPeek.laborFlame':
    'Travaux {drm} pour la prochaine tentative d’éteindre les flammes en {hex} (B24.8)',
  'board.stackPeek.laborEntrench':
    'Travaux {drm} pour la prochaine tentative de retranchement en {hex} (B24.8)',
  'board.stackPeek.laborManhandle':
    'Travaux {drm} pour la prochaine tentative de sortir le canon de {hex} (B24.8)',
  'board.stackPeek.laborAt': 'Travaux {drm} pour la prochaine tentative en {hex} (B24.8)',
  'board.stackPeek.burningWreck':
    'épave en feu : +2 fumée, +1 facteur ou point de mouvement pour y entrer',
  'board.stackPeek.dmRemove': 'Moral désespéré (retiré à la fin de la phase de ralliement)',
  'board.stackPeek.dm': 'Moral désespéré',
  'board.stackPeek.pinned': 'cloué',
  'board.stackPeek.disrupted':
    'Désorganisé : pas d’autoralliement ; se rend à un ennemi ADJACENT en bon ordre (A19.12)',
  'board.stackPeek.fanatic':
    'Fanatique : moral +1 ({morale}), ni panique ni test avant attaque contre un blindé (A10.8)',
  'board.stackPeek.cx': 'Épuisé',
  'board.stackPeek.ma': 'Arm. princ.',
  'board.stackPeek.swFired':
    'l’arme de soutien a tiré ; la puissance de feu propre de l’unité peut encore tirer',
  'board.stackPeek.opportunityFire':
    'Tir d’opportunité : ni tir d’appui ni mouvement ; tire pendant la phase de tir d’exploitation à pleine puissance de feu (A7.25)',
  'board.stackPeek.ti':
    'Tâche exclusive : ni tir, ni mouvement, ni progression ce tour de joueur ; combat rapproché +1/-1 (A4.8)',
  'board.stackPeek.ftDcUsed':
    'a utilisé son lance-flammes ou sa charge de démolition ce tour de joueur : aucun autre lance-flammes ni charge de démolition avant le suivant (A22.3)',
  'board.stackPeek.wallAdvantage':
    'Avantage du mur : modificateur de terrain du mur contre les tirs qui traversent son côté d’hexagone, pas de modificateur de terrain de l’hexagone ; l’interdit à l’ennemi d’en face (B9.31, B9.321)',
  'board.stackPeek.vehicleBeneath':
    'dans le retranchement ({entrenchment}) : en défilement de caisse face à l’artillerie en tir direct (seul un coup sur la tourelle compte), ni points de mouvement de démarrage, ni changement d’arc de tir du véhicule, ni mise en mouvement ; la tranchée donne +2 contre le tir indirect (B27.52, D4.2)',
  'board.stackPeek.beneath':
    'dans le retranchement ({entrenchment}) : modificateur de terrain +2, pas de tir sur mouvement à découvert (B27.3)',
  'board.stackPeek.onTop':
    'sur le retranchement ({entrenchment}) : modificateur de terrain de l’hexagone (B27.1)',
  'board.stackPeek.intensiveFire': 'Tir intensif',
  'board.stackPeek.hip': 'caché (placement initial) : l’ennemi ne peut pas le voir',
  'board.stackPeek.lax':
    'Négligent : +1 à ses jets d’un dé d’embuscade, de gain de dissimulation et de fouille (A11.18)',
  'board.stackPeek.manhandled': 'déplacé à bras',
  'board.stackPeek.limbered':
    'en avant-train : ne tire que s’il peut tirer en avant-train (C10.2, C10.24)',
  'board.stackPeek.inTow':
    'en remorque : se déplace et disparaît avec son véhicule, aucun tir (C10.1)',
  'board.stackPeek.enPortee': 'embarqué : son arc de tir tourne avec le véhicule (C10.5, C10.53)',
  'board.stackPeek.preparedPosition': 'retranché (bonus de terrain)',
  'board.stackPeek.inMotion': 'en mouvement',
  'board.stackPeek.bogged': 'enlisé',
  'board.stackPeek.unconfirmedKill': 'Destruction non confirmée',
  'board.stackPeek.ce': 'Exposé',
  'board.stackPeek.bu': 'Fermé',
  'board.stackPeek.sizeVeryLarge': 'Très grande (−2 pour toucher)',
  'board.stackPeek.sizeLarge': 'Grande (−1 pour toucher)',
  'board.stackPeek.sizeSmall': 'Petite (+1 pour toucher)',
  'board.stackPeek.sizeVerySmall': 'Très petite (+2 pour toucher)',
  'board.stackPeek.mp': '{mp} PM',
  'board.stackPeek.mpRed': '{mp} PM (rouge : fiabilité mécanique)',
  'board.stackPeek.pp': 'transporte {pp} points de portage',
  'board.stackPeek.groundPressure': 'Pression au sol {gp}',
  'board.stackPeek.rowMa': 'Arm. princ.',
  'board.stackPeek.rof': 'Cadence {rof}',
  'board.stackPeek.depletion': '{ammo} (dispo. {numbers})',
  'board.stackPeek.breakdown': 'Panne {b}',
  'board.stackPeek.ife': 'Équiv. inf. {ife}',
  'board.stackPeek.bmg': 'Mitr. caisse {fp}',
  'board.stackPeek.bmgFixed': 'Mitr. caisse {fp} (fixe)',
  'board.stackPeek.cmg': 'Mitr. coax. {fp}',
  'board.stackPeek.aamg': 'Mitr. DCA {fp}',
  'board.stackPeek.rmg': 'Mitr. arr. {fp}',
  'board.stackPeek.rmgClock': 'Mitr. arr. {fp} ({clock} h par rapport à l’armement principal)',
  'board.stackPeek.rowMgs': 'Mitr.',
  'board.stackPeek.ceDrm': 'Exposé : +{drm} aux dés',
  'board.stackPeek.smokeDispensers': 'Fumée : {dispensers}',
  'board.stackPeek.path': 'sentier (1 facteur de mouvement en jungle)',
  'board.stackPeek.tem': '{tem} (terrain)',
  'board.stackPeek.rubbleGround':
    '3 facteurs de mouvement · obstacle d’un demi-niveau (décombres, B24)',
  'board.stackPeek.rubbleLevel': 'décombres de niveau {level} (B24.2)',
  'board.stackPeek.blazeLine':
    '{blaze} : fumée +3 jusqu’à {height} · on ne peut pas y entrer · les unités présentes doivent en sortir avant la fin de la prochaine phase de déroute (B25.2, B25.4)',
  'board.stackPeek.flameLine':
    '{flames} : deviennent un incendie sur un jet ≥ {spread} aux deux dés à la fin de chaque phase de tir d’exploitation, s’éteignent sur ≤ 2 ; un jet de déblaiement ≤ 2 aux deux dés les éteint (B25.151, B24.72)',
  'board.stackPeek.stoneWall':
    'un mur de pierre sur {a}–{b} : obstacle d’un demi-niveau pour la ligne de vue, modificateur de terrain +2 dans chacun des deux hexagones (avantage du mur), infanterie +1 facteur de mouvement pour le franchir, pas de véhicules (B29.2–B29.4)',
  'board.stackPeek.stoneWallExtends':
    'un mur de pierre sur {a}–{b} : obstacle d’un demi-niveau pour la ligne de vue, modificateur de terrain +2 dans chacun des deux hexagones (avantage du mur), infanterie +1 facteur de mouvement pour le franchir, pas de véhicules ; se prolonge en {hexes} (B29.2–B29.4)',
  'board.stackPeek.foxholeRoom': {
    one: 'place pour {count} groupe de combat et quatre pions d’un seul homme (B27.12)',
    other: 'place pour {count} groupes de combat et quatre pions d’un seul homme (B27.12)',
  },
  'board.stackPeek.trenchRoom': 'place pour trois groupes de combat (B27.51)',
  'board.stackPeek.pillboxRoom': {
    one: '{count} groupe de combat, +{ca} dans son arc, +{nca} hors de son arc (B30.11)',
    other: '{count} groupes de combat, +{ca} dans son arc, +{nca} hors de son arc (B30.11)',
  },
  'board.stackPeek.recorded': 'noté (B28.1)',
  'board.stackPeek.hidden': 'caché (A12.33)',
  'board.stackPeek.bunker':
    'un bunker : on y entre et on en sort depuis sa tranchée comme dans une tranchée (B30.8)',
  'board.stackPeek.occupied': 'occupée : contenu non consultable (B30.7)',
  'board.stackPeek.contentsKnown': 'contenu connu : une attaque a été menée de l’intérieur (B30.7)',
  'board.stackPeek.pillboxControl':
    'Casemate : contrôlée par le camp {side} ; le contrôle de l’hexagone exige celui de la casemate (A26.132)',
  'board.stackPeek.hthCc':
    'Combat rapproché au corps à corps : facteurs de destruction rouges (J2.31)',
  'board.stackPeek.hthMelee': 'Mêlée au corps à corps : facteurs de destruction rouges (J2.31)',
  'board.stackPeek.melee': 'Mêlée',
  'board.stackPeek.residualFp': 'Puissance de feu résiduelle de {fp}',
  'board.stackPeek.fireLane': 'Tir rasant {id}',
} satisfies TranslationOf<typeof english>;
