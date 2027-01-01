import type { TranslationOf } from '..';
import type { game as english } from '../en/game';

/** The fully French text of the game log and its prompts (src/game), where it differs from the traditional French. */
export const game = {
  'game.fieldOfFireDialog.arc':
    'Arc passant par {hexes} (les deux rangées d’hexagones limites comprises)',
  'game.hipEntries.hint':
    'Gratuit, et sans activité : vos unités cachées ici sont placées sous un « ? », sans rien montrer de plus ; le « ? » reste jusqu’à ce qu’une cause de la table de dissimulation le fasse perdre (A12.31, A12.14)',
  'game.hipEntries.windowFirst':
    'Répondez d’abord à la fenêtre « ? » ouverte : ses choix révèlent vos unités cachées là où ils s’appliquent (A12.32)',
  'game.targetDrm.ownDrm': '{unit} : {modifiers} ({drm} aux dés contre cette cible)',
  'game.smoke.driftingWp': 'Phosphore dérivant (+1)',
  'game.smoke.dispersedWp': 'Phosphore dispersé (+1)',
  'game.smoke.wp': 'Phosphore (+2)',
  'game.smoke.driftingFromCounter': 'Fumée dérivante d’un marqueur de fumée (+2)',
  'game.smoke.driftingFromBlaze': 'Fumée dérivante d’un incendie (+2)',
  'game.smoke.dispersedSmoke': 'Fumée dispersée (+2)',
  'game.smoke.smoke': 'Fumée (+3)',
  'game.smoke.wpGrenade': 'Grenade au phosphore (+1, quatre niveaux)',
  'game.smoke.wpGrenadeOnLevel': 'Grenade au phosphore (+1, quatre niveaux) au niveau {level}',
  'game.vehicleEntries.smokeDispenserMphOnly':
    'Seulement en phase de mouvement ({rule}) : pendant la vôtre, quand le blindé se déplace (1 point de mouvement), ou pendant celle de l’ennemi après un mouvement dans sa ligne de vue, en tir défensif initial ; jamais une fois que le blindé a tiré pendant ce tour de joueur',
  'game.vehicleEntries.turnHint':
    'Pivoter sans point de mouvement en fin de phase, au lieu de tirer ({rule}) ; {after}',
  'game.vehicleEntries.turnAndFire':
    'Pour pivoter et tirer, choisissez « {entry} » et cliquez sur la cible hors de l’arc : le tir commence par le pivotement (modificateur supplémentaire au jet pour toucher, dû à ce changement, SK4 3.2.4).',
  'game.vehicleEntries.turnAndFireFull':
    'Pour pivoter et tirer, choisissez « {entry} » et cliquez la cible hors de l’arc : le tir le fait d’abord pivoter (modificateur pour toucher du cas A pour le changement, C5.1).',
  'game.pillboxRout.chipEnd': 'FIN DE DÉROUTE +{mf} mouv.',
  'game.pillboxRout.chipMf': '+{mf} mouv.',
  'game.pillboxRout.farEnd': 'Casemate : FIN DE DÉROUTE, +{mf} mouv. pour y entrer (B30.5, B30.41)',
  'game.pillboxRout.nearEnd': 'Casemate : FIN DE DÉROUTE : +{mf} mouv. (B30.5, B30.41)',
  'game.pillboxRout.nearEndOneExpenditure':
    'Casemate : FIN DE DÉROUTE : +{mf} mouv., entrée en une seule dépense avec l’hexagone : pas d’interdiction ici (B30.5, B30.41)',
  'game.pillboxRout.near': 'Casemate : +{mf} mouv. (B30.5, B30.41)',
  'game.pillboxRout.nearOneExpenditure':
    'Casemate : +{mf} mouv., entrée en une seule dépense avec l’hexagone : pas d’interdiction ici (B30.5, B30.41)',
  'game.sprayingFire.hint':
    'Un seul jet original des deux dés attaque les deux emplacements : chacun à demi-puissance de feu (toujours en tir de zone), avec sa propre portée, son modificateur de terrain et sa gêne visuelle ; panne, cadence de tir et marqueurs de tir une seule fois (A9.5, A7.34)',
  'game.sprayingFire.none':
    'Aucun emplacement adjacent à la cible ne peut être balayé avec cette arme (A9.5)',
  'game.dmChoice.keep': 'Garder le marqueur de moral désespéré',
  'game.dmChoice.keepOverstacked': 'Garder le marqueur de moral désespéré (surempilement, A10.62)',
  'game.dmChoice.keepHint':
    'Son marqueur de moral désespéré est retiré à la fin de la phase de ralliement. Gardez-le pour que l’unité puisse encore dérouter pendant la phase de déroute de ce tour (son prochain ralliement se fera alors à +4)',
  'game.dmChoice.remove': 'Retirer le marqueur de moral désespéré',
  'game.dmChoice.removeOverstacked':
    'Retirer le marqueur de moral désespéré (surempilement : elle peut le garder, A10.62)',
  'game.dmChoice.removeOverstackedHint':
    'En surempilement dans un bois ou un bâtiment, l’unité peut y garder son marqueur de moral désespéré (A10.62) : elle le garde sauf si vous le retirez. En moral désespéré, elle peut dérouter pendant la phase de déroute de ce tour, mais sa prochaine tentative de ralliement se fait à +4. Retiré, le marqueur disparaît à la fin de la phase de ralliement',
  'game.dmChoice.removeHint':
    'L’unité garde son marqueur de moral désespéré sauf si vous le retirez ({rule}) : en moral désespéré, elle peut dérouter pendant la phase de déroute de ce tour, mais sa prochaine tentative de ralliement se fait à +4. Retiré, le marqueur disparaît à la fin de la phase de ralliement',
  'game.logText.coloredDieKeepsRof': 'dé coloré : {value} : cadence de tir conservée',
  'game.logText.whiteDieKeepsRof': 'dé blanc : {value} : cadence de tir conservée',
  'game.logText.keepsRof': 'cadence de tir conservée',
  'game.cz58Move.movesAsType': 'Se déplace comme un {type} · {mp} PM',
  'game.cz58Move.movesAsHint':
    'La pile de leurres roule comme un {type} : ses points de mouvement, ses coûts de terrain et son arc de tir ; l’ennemi voit les points de mouvement dépensés, jamais le type (A12.11, A12.16). Cliquez ensuite sur un hexagone vert devant, ou pivotez d’abord',
  'game.cz58Move.mpSpent': 'PM dépensés {spent}',
  'game.cz58Move.mfSpent': 'Mouv. dépensés {spent}',
  'game.cz58Move.mpLeft': 'PM {left}/{allowance}',
  'game.cz58Move.mfLeft': 'Mouv. {left}/{allowance}',
  'game.cz58Move.mfEach': 'Mouv. {left}',
  'game.gurkha.hthHint':
    'Faire de ce combat rapproché un corps à corps tant que dure la mêlée : facteurs de destruction rouges pour les deux camps, -1 à chaque attaque d’un Gurkha armé et non cloué contre de l’infanterie ; jamais par ou contre un véhicule ou l’occupant d’une casemate (A25.43, J2.31)',
  'game.gurkha.card':
    'Gurkha : Commando (niveau d’expérience 5), furtif sauf s’il est négligent ; combat rapproché en corps à corps à son choix ; jamais désorganisé, ne se rend jamais en phase de déroute (A25.43)',
  'game.gurkha.cardGreen':
    'Gurkha : furtif sauf s’il est négligent ; combat rapproché en corps à corps à son choix ; jamais désorganisé, ne se rend jamais en phase de déroute (A25.43)',
  'game.gurkha.anzacGreen': 'ANZAC : bleu, donc pas furtif (A25.44)',
  'game.gurkha.anzac': 'ANZAC : furtif tant qu’il est en bon ordre (A25.44)',
  'game.gurkha.italian':
    'Italien non élite : toujours négligent ; sa capture ne donne pas de +1, et, prisonnier, il ne s’évade jamais (A25.63, A25.64)',
  'game.gurkha.vsItalians':
    'Face à un ordre de bataille entièrement italien : moral côté démoralisé +1 (A25.9)',
  'game.gurkha.vsItaliansMorale':
    'Face à un ordre de bataille entièrement italien : moral côté démoralisé {morale}, un de plus que le {printed} imprimé (A25.9)',
  'game.nationality.ewdInOthers':
    'Doctrine de début de guerre : dès que l’infanterie bouge, le {afv} en {hex} et les autres blindés ({others}) ne peuvent plus bouger pendant cette phase de mouvement ; déplacez d’abord les blindés (A25.212)',
  'game.nationality.ewdIn':
    'Doctrine de début de guerre : dès que l’infanterie bouge, le {afv} en {hex} ne peut plus bouger pendant cette phase de mouvement ; déplacez d’abord les blindés (A25.212)',
  'game.nationality.ewdOthers':
    'Doctrine de début de guerre : dès que l’infanterie bouge, le {afv} et les autres blindés ({others}) ne peuvent plus bouger pendant cette phase de mouvement ; déplacez d’abord les blindés (A25.212)',
  'game.nationality.ewd':
    'Doctrine de début de guerre : dès que l’infanterie bouge, le {afv} ne peut plus bouger pendant cette phase de mouvement ; déplacez d’abord les blindés (A25.212)',
  'game.nationality.ssVsRussians':
    'SS face aux Russes : seulement démoralisé, jamais désorganisé ; ne se rend jamais (A25.11)',
  'game.nationality.ssAssaultFire': 'Tir d’assaut : SS en 1944-45 (A25.11)',
  'game.nationality.lateWarSs':
    'SS de fin de guerre : moral non souligné, remplacé en cas d’échec lié au niveau d’expérience (A25.111)',
  'game.nationality.assaultEngineer':
    'Sapeur d’assaut : élite ; son facteur de capacité fumigène ne peut pas être augmenté (A25.01)',
  'game.nationality.volksgrenadier':
    'Volksgrenadier : devient fanatique par aguerrissement (A25.13)',
  'game.nationality.formation': '{formation} : facteurs de disponibilité +1 (A25.11, A25.2)',
  'game.nationality.eliteFormation':
    'Formation d’élite : facteurs de disponibilité +1 (A25.11, A25.2)',
  'game.nationality.bySsr': 'Par règle spéciale de scénario : {status}',
  'game.nationality.ssrElrUnderscored':
    'Moral souligné, mais son niveau d’expérience est fixé par règle spéciale de scénario : remplacé normalement, et non par deux demi-groupes (A19.132)',
  'game.nationality.elrOwn':
    'Niveau d’expérience {own}, propre à l’unité : celui du camp est {side}',
  'game.nationality.elrOwnRefs':
    'Niveau d’expérience {own}, propre à l’unité : celui du camp est {side} ({refs})',
  'game.opportunityFire.groupHint':
    'Désigner des tireurs d’opportunité pendant la phase de tir d’appui : ni tir d’appui ni mouvement maintenant ; pleine puissance de feu en phase de tir d’exploitation (A7.25)',
  'game.opportunityFire.hint':
    'Placez l’unité sous le marqueur de tir après déplacement avec ses armes : ni tir d’appui ni mouvement maintenant ; en phase de tir d’exploitation, elle tire à pleine puissance de feu, garde sa cadence de tir multiple et peut utiliser le tir intensif (A7.25)',
  'game.opportunityFire.hintWeapons':
    'Placez l’unité sous le marqueur de tir après déplacement avec ses armes : ni tir d’appui ni mouvement maintenant ; en phase de tir d’exploitation, elle tire à pleine puissance de feu, garde sa cadence de tir multiple et peut utiliser le tir intensif (A7.25). Avec elle : {weapons}',
  'game.opportunityFire.designated':
    '{units} : tir d’opportunité désigné ; ni tir d’appui ni mouvement, pleine puissance de feu en phase de tir d’exploitation (A7.25)',
  'game.integrity.tipTally': {
    one: 'Intégrité du champ de bataille de {side} (A16) : décompte des pertes de {tally} points de valeur de base pour une base d’intégrité de {base} ; {count} perte antérieure de base d’intégrité.',
    other:
      'Intégrité du champ de bataille de {side} (A16) : décompte des pertes de {tally} points de valeur de base pour une base d’intégrité de {base} ; {count} pertes antérieures de base d’intégrité.',
  },
  'game.integrity.tipCheck':
    'Quand le décompte atteint la base, le camp {side} fait aussitôt un test ; un jet final des deux dés ≥ 12 abaisse son niveau d’expérience d’un cran (A16.2, A16.21).',
  'game.integrity.tipLost':
    'Niveau d’expérience perdu aux tests d’intégrité : {groups} ; un niveau regagné sur un jet final de récupération des deux dés ≤ 2 (A16.3).',
  'game.integrity.reinforcements':
    'Vos renforts sont arrivés : vous pouvez tenter une fois, pendant ce tour de joueur, de regagner un niveau d’expérience (A16.3).',
  'game.integrity.reinforcementsRaise':
    'Vos renforts sont arrivés et relèvent la base d’intégrité de {added}, à {base} (A16.12) : vous pouvez tenter une fois, pendant ce tour de joueur, de regagner un niveau d’expérience (A16.3).',
  'game.integrity.hardened':
    'Un de vos chefs vient de s’aguerrir : vous pouvez tenter aussitôt de regagner un niveau d’expérience (A16.3).',
  'game.integrity.success':
    'Un jet final des deux dés ≤ 2 (soit {dr} ou moins aux dés) regagne un cran, niveau d’expérience {elr} → {next}, et efface le modificateur de +{losses} dû aux pertes de base d’intégrité.',
  'game.integrity.successNoLoss':
    'Aucun niveau d’expérience perdu : une réussite (jet final des deux dés ≤ 2, soit {dr} ou moins aux dés) efface seulement le modificateur de +{losses} dû aux pertes de base d’intégrité (A16.3).',
  'game.integrity.regainTitle': 'Tenter de regagner un niveau d’expérience ?',
  'game.integrity.drm': 'Modificateurs (seuls les négatifs s’appliquent) : {cases}.',
  'game.integrity.drmNone':
    'Modificateurs : aucun (seuls les modificateurs négatifs s’appliquent).',
  'game.routDesignation.groundMf': '{mf} mouv.',
  'game.routDesignation.levelMf': 'niveau {level} · {mf} mouv.',
  'game.routDesignation.toward': 'Dérouter vers {to} · {mf} mouv. (A10.51)',
  'game.routDesignation.towardHint':
    'Désignez {to} comme destination : l’unité doit tenter de l’atteindre pendant cette phase de déroute (A10.51)',
  'game.routDesignation.previewVia':
    'Déroute vers {to} : {mf} mouv., par {via} ; pas d’interdiction en chemin. Cliquez pour désigner cette destination (A10.51).',
  'game.routDesignation.previewViaInterdiction':
    'Déroute vers {to} : {mf} mouv., par {via} ; l’interdiction pourrait tomber en {hexes}. Cliquez pour désigner cette destination (A10.51).',
  'game.routDesignation.previewInterdiction':
    'Déroute vers {to} : {mf} mouv. ; l’interdiction pourrait tomber en {hexes}. Cliquez pour désigner cette destination (A10.51).',
  'game.routDesignation.preview':
    'Déroute vers {to} : {mf} mouv. ; pas d’interdiction en chemin. Cliquez pour désigner cette destination (A10.51).',
  'game.deployEntries.director': '{leader} ({drm}) : test normal ≤ {ntc}',
  'game.deployEntries.directorKeepFirst':
    '{leader} ({drm}) : test normal ≤ {ntc} · ce pion pourra faire sauter la charge posée',
  'game.deployEntries.directorKeepSecond':
    '{leader} ({drm}) : test normal ≤ {ntc} · le nouveau demi-groupe pourra faire sauter la charge posée',
  'game.deployEntries.hint':
    'Test de tâche normal : jet des deux dés {drm} ≤ moral {morale}. Réussi ou non, le groupe de combat et le {leader} ne font rien d’autre pendant cette phase de ralliement (A1.31)',
  'game.deployEntries.hintKeepFirst':
    'Test de tâche normal : jet des deux dés {drm} ≤ moral {morale}. Réussi ou non, le groupe de combat et le {leader} ne font rien d’autre pendant cette phase de ralliement (A1.31) ; le groupe peut faire sauter une charge posée : le demi-groupe de ce pion garde cette capacité, l’autre non (FAQ sur A23.7)',
  'game.deployEntries.hintKeepSecond':
    'Test de tâche normal : jet des deux dés {drm} ≤ moral {morale}. Réussi ou non, le groupe de combat et le {leader} ne font rien d’autre pendant cette phase de ralliement (A1.31) ; le groupe peut faire sauter une charge posée : le nouveau demi-groupe garde cette capacité, l’autre non (FAQ sur A23.7)',
  'game.deployEntries.noLeader': 'Aucun chef requis (désarmé) : test normal ≤ {ntc}',
  'game.deployEntries.spotterKeepSecond':
    '{option}, le nouveau demi-groupe gardant la désignation d’observateur',
  'game.deployEntries.noLeaderKeepFirst':
    'Aucun chef requis (désarmé) : test normal ≤ {ntc} · ce pion pourra faire sauter la charge posée',
  'game.deployEntries.noLeaderKeepSecond':
    'Aucun chef requis (désarmé) : test normal ≤ {ntc} · le nouveau demi-groupe pourra faire sauter la charge posée',
  'game.deployEntries.noLeaderHint':
    'Test de tâche normal : jet des deux dés ≤ moral {morale}, sans chef pour le modifier. Réussi ou non, le groupe de combat ne fait rien d’autre pendant cette phase de ralliement (A1.31 exception, A20.5)',
  'game.deployEntries.noLeaderHintKeepFirst':
    'Test de tâche normal : jet des deux dés ≤ moral {morale}, sans chef pour le modifier. Réussi ou non, le groupe de combat ne fait rien d’autre pendant cette phase de ralliement (A1.31 exception, A20.5) ; le groupe peut faire sauter une charge posée : le demi-groupe de ce pion garde cette capacité, l’autre non (FAQ sur A23.7)',
  'game.deployEntries.noLeaderHintKeepSecond':
    'Test de tâche normal : jet des deux dés ≤ moral {morale}, sans chef pour le modifier. Réussi ou non, le groupe de combat ne fait rien d’autre pendant cette phase de ralliement (A1.31 exception, A20.5) ; le groupe peut faire sauter une charge posée : le nouveau demi-groupe garde cette capacité, l’autre non (FAQ sur A23.7)',
  'game.deployEntries.guard': 'Gardien : automatique, sans chef ni test de tâche',
  'game.deployEntries.guardHint':
    'Un groupe de combat gardien non démoralisé se déploie en demi-groupes à tout moment, sans chef ni test de tâche normal ; les prisonniers restent au-dessus du premier demi-groupe tant qu’il a de la place (A20.5, A1.31 exception)',
  'game.deployEntries.unarmedSquad': 'Groupe de combat désarmé',
  'game.deployEntries.unarmedHs': 'Demi-groupe désarmé',
  'game.deployEntries.pickLeader':
    'Choisissez le chef qui dirige le test de tâche normal, ou aucun quand il n’en faut pas (A1.31)',
  'game.deployEntries.recombineNoLeader': 'Recombiner {a} + {b} (aucun chef requis)',
  'game.deployEntries.recombineIntoNoLeader':
    'Recombiner {a} + {b} en un {squad} (aucun chef requis)',
  'game.deployEntries.noLeaderNeeded': 'Aucun chef requis',
  'game.deployEntries.recombineNoLeaderHint':
    'Leur seule action pendant cette phase de ralliement ; aucun chef n’est requis pour deux demi-groupes désarmés ou deux gardiens (A1.32 exception). Aucune perte.',
  'game.deployEntries.recombineHint':
    'Leur seule action pendant cette phase de ralliement ; le {leader} ne peut rien faire d’autre pendant cette phase, sauf autoriser d’autres recombinaisons ici (A1.32). Aucune perte.',
  'game.ftTarget.concealed': 'Lance-flammes contre le « ? » 5/8" (un blindé, s’il y en a un)',
  'game.ftTarget.concealedHint':
    'Prédésignez le blindé dissimulé qui peut se trouver dessous : un jet de deux dés pour détruire avec le cas K à +2. Un véhicule présent perd son « ? » et subit l’attaque ; une pile de leurres est retirée ; tout le reste est indemne et le lance-flammes est dépensé (FAQ sur A22.34 ; C7.344)',
  'game.ftTarget.hiddenHint':
    'Utilise le lance-flammes ; si aucun véhicule n’y est caché, l’attaque est perdue. Un jet de deux dés pour détruire avec le cas K à +2 est fait dans tous les cas ; un véhicule caché n’est révélé que s’il est touché (FAQ sur A22.34 ; C7.344)',
  'game.ftTarget.ce': '+1 exposé',
  'game.ftTarget.ownHexRear': 'depuis le même hexagone, un coup à l’arrière, D3.2',
  'game.ftTarget.afvHint':
    'Prédésignez le blindé : facteur de destruction {tk}. Un jet de deux dés pour détruire sur la table des munitions hautement explosives et des flammes, blindage ignoré ; modificateurs : +2 s’il est dissimulé, chaque gêne visuelle, +2 s’il est en mouvement (C7.344, C.8) ; au facteur de destruction final ou moins, il est détruit (C7.5), sinon un équipage exposé subit une attaque collatérale (A22.34)',
  'game.ftTarget.afvHintFinal':
    'Prédésignez le blindé : {final} (facteur de destruction {tk}, +1 contre l’arrière ; C7.344, C7.21). Un jet de deux dés pour détruire sur la table des munitions hautement explosives et des flammes, blindage ignoré ; modificateurs : +2 s’il est dissimulé, chaque gêne visuelle, +2 s’il est en mouvement (C7.344, C.8) ; au facteur de destruction final ou moins, il est détruit (C7.5), sinon un équipage exposé subit une attaque collatérale (A22.34)',
  'game.ftTarget.afvHintFinalMods':
    'Prédésignez le blindé : {final} (facteur de destruction {tk}, {mods}, +1 contre l’arrière ; C7.344, C7.21). Un jet de deux dés pour détruire sur la table des munitions hautement explosives et des flammes, blindage ignoré ; modificateurs : +2 s’il est dissimulé, chaque gêne visuelle, +2 s’il est en mouvement (C7.344, C.8) ; au facteur de destruction final ou moins, il est détruit (C7.5), sinon un équipage exposé subit une attaque collatérale (A22.34)',
  'game.overstacking.squadEquivalents': {
    one: '{count} équivalent groupe',
    other: '{count} équivalents groupe',
  },
  'game.overstacking.hintPersonnel':
    'Surnombre de {personnel} en {where} : +{n} à chaque attaque qui en part (A5.12), -{drm} aux attaques contre son personnel (A5.131 ; en phase de mouvement, seulement contre les unités qui se déplacent, A5.13)',
  'game.overstacking.hintVehicles':
    'Surnombre de {vehicles} en {where} : +{n} à chaque attaque qui en part (A5.12) ; un tir en type de cible véhicule qui manque de peu peut toucher un autre véhicule présent (A5.132)',
  'game.overstacking.hintBoth':
    'Surnombre de {personnel} et de {vehicles} en {where} : +{n} à chaque attaque qui en part (A5.12), -{drm} aux attaques contre son personnel (A5.131 ; en phase de mouvement, seulement contre les unités qui se déplacent, A5.13) ; un tir en type de cible véhicule qui manque de peu peut toucher un autre véhicule présent (A5.132)',
  'game.overstacking.stepMp': '{cost} PM (+{mf} surempilement, A5.11)',
  'game.overstacking.stepMf': '{cost} mouv. (+{mf} surempilement, A5.11)',
  'game.overstacking.enterMp':
    '{hex} en surempilement de personnel : +{mf} en points de mouvement pour y entrer (A5.11)',
  'game.overstacking.enterMf':
    '{hex} en surempilement de personnel : +{mf} mouv. pour y entrer (A5.11)',
  'game.overstacking.advance': '{cost} mouv. (+{extra} surempilement, A5.11)',
  'game.overstacking.advanceCx': {
    one: '{cost} mouv. : {who} devient épuisé (A4.72)',
    other: '{cost} mouv. : {who} deviennent épuisés (A4.72)',
  },
  'game.overstacking.advanceCxExtra': {
    one: '{cost} mouv. (+{extra} surempilement, A5.11) : {who} devient épuisé (A4.72)',
    other: '{cost} mouv. (+{extra} surempilement, A5.11) : {who} deviennent épuisés (A4.72)',
  },
  'game.overstacking.strayHit':
    '{target} manqué de {by} (< {vehicles} véhicules dans l’hexagone) : jet d’un dé de surempilement {dr} < {vehicles}, touche {hit} (A5.132)',
  'game.overstacking.strayMiss':
    '{target} manqué de {by} (< {vehicles} véhicules dans l’hexagone) : jet d’un dé de surempilement {dr}, aucun autre véhicule touché (A5.132)',
  'game.charge.keepNone': 'Ne garder aucune arme de soutien',
  'game.charge.keepHint':
    '{who} charge avec {kept} : aucune arme de soutien de 1 point de portage au-delà de sa capacité de transport (A15.431)',
  'game.charge.keepHintAbandons':
    '{who} charge avec {kept} et abandonne {abandoned} dans son emplacement : aucune arme de soutien de 1 point de portage au-delà de sa capacité de transport (A15.431)',
  'game.charge.keepNoneHint':
    '{who} charge sans arme de soutien : aucune arme de soutien de 1 point de portage au-delà de sa capacité de transport (A15.431)',
  'game.charge.keepNoneHintAbandons':
    '{who} charge sans arme de soutien et abandonne {abandoned} dans son emplacement : aucune arme de soutien de 1 point de portage au-delà de sa capacité de transport (A15.431)',
  'game.charge.keepMark': 'quelles armes de soutien garder ? · roue',
  'game.charge.hardenHint': {
    one: 'Aucun chemin vers une unité ennemie connue dans sa ligne de vue : {units} n’est plus furieux et s’aguerrit à la place (A15.45, A15.44)',
    other:
      'Aucun chemin vers une unité ennemie connue dans leur ligne de vue : {units} ne sont plus furieux et s’aguerrissent à la place (A15.45, A15.44)',
  },
  'game.counterNotes.ammoHe': 'Explosif limité',
  'game.counterNotes.ammoAp': 'Perforant limité',
  'game.counterNotes.ammoHeat': 'Charge creuse',
  'game.counterNotes.ammoApcr': 'Noyau dur',
  'game.counterNotes.ammoApds': 'Sabot',
  'game.counterNotes.ammoSmoke': 'Fumée',
  'game.counterNotes.ammoWp': 'Phosphore',
  'game.counterNotes.specialAmmo': '{ammo}, facteur de disponibilité {steps}',
  'game.counterNotes.specialAmmoPto':
    '{ammo}, facteur de disponibilité {steps} (Pacifique seulement)',
  'game.counterNotes.specialAmmoEto': '{ammo}, facteur de disponibilité {steps} (Europe)',
  'game.counterNotes.latwToHit': 'Toucher {th} à portée 0–{max}',
  'game.counterNotes.repairOne': 'réparation sur un jet d’un dé de 1',
  'game.counterNotes.repair': 'réparation sur un jet d’un dé ≤ {repair}',
  'game.counterNotes.rclSw':
    'canon sans recul de {caliber}mm : tire sur la table pour toucher, utilisation non qualifiée par un groupe de combat ou un demi-groupe, jamais par un pion d’un seul homme isolé (C12.1, C12.2)',
  'game.counterNotes.rclBackblast':
    'Souffle arrière : ne tire jamais depuis un bâtiment, des décombres, une casemate, une grotte ou un véhicule, ni (sauf le 57mm américain) depuis un retranchement ; les unités amies de son emplacement et de l’hexagone arrière passent en tâche exclusive (C12.23, C12.3)',
  'game.counterNotes.pp': 'Portage {pp}',
  'game.counterNotes.fp': 'Puissance {fp}',
  'game.counterNotes.rof': 'Cadence {rof}',
  'game.counterNotes.kneeMortarHe': 'Explosif à 1–2 hex : cadence 1, pas de déflagration aérienne',
  'game.counterNotes.kneeMortarWp':
    'Phosphore seulement à 1–5 hex : cadence 1, dispersé, pas de déflagration aérienne',
  'game.counterNotes.kneeMortarSmoke': 'Fumée seulement à 3–10 hex',
  'game.counterNotes.breakdown': 'panne {b}',
  'game.counterNotes.breakdownLowAmmo': 'panne {b} (cerclé : manque de munitions)',
  'game.counterNotes.removedOnRepair6': 'retrait sur un 6 au jet de réparation d’un dé',
  'game.counterNotes.latwTable': 'table pour toucher {type} {table}',
  'game.counterNotes.latwInfantry':
    'coup au but contre de l’infanterie en bâtiment : colonne de puissance de feu {fp}',
  'game.counterNotes.latwX': 'Élimination {x} : retrait sur un jet original pour toucher ≥ {x}',
  'game.counterNotes.heatToKill': 'Charge creuse, pour détruire {tk}',
  'game.counterNotes.noBackblast':
    'Pas de retour de flamme : tire depuis l’intérieur d’un bâtiment sans pénalité',
  'game.counterNotes.backblast':
    'Retour de flamme depuis l’intérieur d’un bâtiment : +2 pour toucher ou attaque de puissance de feu 1 sur l’hexagone',
  'game.counterNotes.swX': 'Élimination {x} : retrait en cas de panne',
  'game.counterNotes.gunIfe':
    'Équiv. inf. {ife} (tire sur la table des tirs d’infanterie comme une mitrailleuse)',
  'game.counterNotes.noHe': 'pas d’explosif (perforant seulement)',
  'game.counterNotes.noAp': 'pas de perforant',
  'game.counterNotes.noIntensive': 'pas de tir intensif',
  'game.counterNotes.manhandling': 'Déplacement à bras, facteur {m}',
  'game.counterNotes.limbered': 'ne peut pas se déplacer (attelé)',
  'game.counterNotes.leadership': 'modificateur de commandement {drm}',
  'game.counterNotes.elrReplacement': 'remplacement lié au niveau d’expérience : {unit}',
  'game.counterNotes.assaultFire': 'Tir d’assaut (puissance de feu soulignée)',
  'game.counterNotes.smokeExponent': 'Facteur de capacité fumigène {smoke}',
  'game.counterNotes.elrExempt': 'pas de remplacement lié au niveau d’expérience (moral souligné)',
  'game.counterNotes.turretNone': 'sans tourelle (armement principal en caisse)',
  'game.counterNotes.sizeVeryLarge': 'très grande cible (-2 pour toucher)',
  'game.counterNotes.sizeLarge': 'grande cible (-1 pour toucher)',
  'game.counterNotes.sizeSmall': 'petite cible (+1 pour toucher)',
  'game.counterNotes.sizeVerySmall': 'très petite cible (+2 pour toucher)',
  'game.counterNotes.tracked': 'Blindé entièrement chenillé',
  'game.counterNotes.mp': '{mp} PM',
  'game.counterNotes.mpRed':
    '{mp} PM (rouge : jet de deux dés de fiabilité mécanique à chaque démarrage)',
  'game.counterNotes.mpRedStall':
    '{mp} PM (rouge : jet de deux dés de fiabilité mécanique à chaque démarrage, cale sur 11)',
  'game.counterNotes.armor': 'blindage avant {front} / flanc {side} / arrière {rear}',
  'game.counterNotes.armorTurret':
    'blindage avant {front} / flanc {side} / arrière {rear} (tourelle {turretFront} / {turretSide} / {turretRear})',
  'game.counterNotes.mainArmamentRof': 'armement principal {gun}, cadence {rof}',
  'game.counterNotes.ife': 'Équiv. inf. {ife}',
  'game.counterNotes.bmg': 'Mitr. caisse {fp}',
  'game.counterNotes.bmgFixed': 'Mitr. caisse {fp} (fixe)',
  'game.counterNotes.cmg': 'Mitr. coax. {fp}',
  'game.counterNotes.aamg': 'Mitr. DCA {fp}',
  'game.counterNotes.rmg': 'Mitr. arr. {fp}',
  'game.counterNotes.rmgClock': 'Mitr. arr. {fp} ({clock} h depuis l’armement principal)',
  'game.counterNotes.smokeDispenser': 'Lance-pots fumigènes {dispenser}',
  'game.counterNotes.ce': 'Équipage exposé : modificateur +{drm}',
  'game.ccWithdrawal.forced': 'Démoralisé en mêlée : doit tenter de se replier (A11.16)',
  'game.ccWithdrawal.keepsNone': 'ne garde aucune arme de soutien',
  'game.ccWithdrawal.infiltration':
    'Jet original {dr} : infiltration (A11.22). {side} : repli immédiat possible pour {units}, avant toute autre attaque : glissez une unité dans la zone de repli, puis cliquez sur son emplacement sur la carte ; ou restez sur place.',
  'game.ccWithdrawal.must':
    '{units} : repli obligatoire maintenant (A11.2) : cliquez sur l’unité dans la zone de repli, puis sur son emplacement sur la carte',
  'game.ccWithdrawal.mustBroken':
    '{units} : repli obligatoire maintenant (A11.16) : cliquez sur l’unité dans la zone de repli, puis sur son emplacement sur la carte',
  'game.ccWithdrawal.ambusher':
    'les unités qui ont réussi l’embuscade peuvent se replier avant la mêlée (A11.41) : {units}',
  'game.ccWithdrawal.street':
    'les unités en combat de rue peuvent revenir dans leur emplacement d’origine (A11.8) : {units}',
  'game.ccWithdrawal.cx': 'Épuisé',
  'game.ccWithdrawal.levelCx': 'niveau {level}, épuisé',
  'game.ccWithdrawal.hoverWithdrawCx':
    'Replier {who} ici, {to} (l’unité devient épuisée, A4.72) : {why}. Cliquez pour effectuer le repli.',
  'game.ccWithdrawal.hoverReturn':
    'Ramener {who} ici, {to} : retour à son emplacement d’origine (A11.8). Cliquez pour effectuer le retour.',
  'game.ccWithdrawal.hoverReturnCx':
    'Ramener {who} ici, {to} (l’unité devient épuisée, A4.72) : retour à son emplacement d’origine (A11.8). Cliquez pour effectuer le retour.',
  'game.ccWithdrawal.whyInfiltration': 'Infiltration (A11.22)',
  'game.ccWithdrawal.whyAmbush': 'Repli après embuscade (A11.41)',
  'game.ccWithdrawal.whyMelee': 'Repli hors de la mêlée (A11.2, A11.21)',
  'game.twins.noSw': '{unit}, sans arme de soutien',
  'game.commissar.makeAgainHint':
    'Garde le chef {was} : l’échange contre le commissaire politique {now} est annulé (A25.22)',
  'game.commissar.makeHint':
    'Le {was} devient commissaire politique {now} quand vous confirmez la mise en place : il teste en premier, +1 au moral de l’infanterie qui l’accompagne, aucun modificateur d’un autre chef à cet endroit ; il la rallie sans moral désespéré, avec remplacement en cas d’échec (A25.22-A25.222)',
  'game.commissar.selfRallyHint':
    'Un commissaire politique démoralisé doit toujours tenter l’autoralliement, même avec un autre chef : le jet est fait d’office à la fin de votre phase de ralliement s’il n’a pas été fait (A25.221) ; ni immunité au moral désespéré ni remplacement pour son propre jet',
  'game.commissar.rallyAllHint': {
    one: 'Obligatoire : jet fait d’office à la fin de votre phase de ralliement s’il n’a pas été fait. {count} unité démoralisée ici, chacune avec son propre jet de deux dés, sans moral désespéré ; une unité qui échoue est remplacée par l’unité de qualité inférieure, sinon réduite ou éliminée (A25.222)',
    other:
      'Obligatoire : jet fait d’office à la fin de votre phase de ralliement s’il n’a pas été fait. {count} unités démoralisées ici, chacune avec son propre jet de deux dés, sans moral désespéré ; une unité qui échoue est remplacée par l’unité de qualité inférieure, sinon réduite ou éliminée (A25.222)',
  },
  'game.commissar.dutySelfRally':
    '{name} (commissaire politique) doit tenter l’autoralliement : jet fait d’office à la fin de votre phase de ralliement s’il n’a pas été fait (A25.221)',
  'game.commissar.dutyRallyAll': {
    one: '{name} (commissaire politique) doit rallier {count} unité démoralisée de son emplacement (« Tout rallier ») : jet fait d’office à la fin de votre phase de ralliement s’il n’a pas été fait, sans moral désespéré (A25.222)',
    other:
      '{name} (commissaire politique) doit rallier {count} unités démoralisées de son emplacement (« Tout rallier ») : jet fait d’office à la fin de votre phase de ralliement s’il n’a pas été fait, sans moral désespéré (A25.222)',
  },
  'game.commissar.card':
    'Commissaire politique : teste en premier ; ne passe jamais de test de moral pour perte de chef, sa perte fait tester toutes les unités présentes ; +1 au moral de l’infanterie qui l’accompagne ; aucun modificateur de moral d’un autre chef ici ; doit la rallier (A25.221, A25.222)',
  'game.commissar.cardMorale':
    'Moral {morale} (+1 commissaire politique : {name} dans cet emplacement)',
  'game.grenades.smoke': 'Fumée…',
  'game.grenades.wp': 'Phosphore…',
  'game.grenades.smokeBy': 'Fumée… · {unit} 1 dé ≤ {need}',
  'game.grenades.wpBy': 'Phosphore… · {unit} 1 dé ≤ {need}',
  'game.grenades.triedEvery': 'Fumée déjà tentée par chaque unité pendant cette phase de mouvement',
  'game.grenades.triedThis': 'Fumée déjà tentée par cette unité pendant cette phase de mouvement',
  'game.grenades.throwsSmoke': '{unit} lance (facteur de capacité fumigène {exponent})',
  'game.grenades.throwsWp': '{unit} lance (facteur de capacité en phosphore blanc {exponent})',
  'game.grenades.skHint':
    '{who} : 1 facteur de mouvement dans cet hexagone ou 2 dans un hexagone adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs. Cliquez ensuite sur un hexagone ambre',
  'game.grenades.skHintMore':
    '{who} : 1 facteur de mouvement dans cet hexagone ou 2 dans un hexagone adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs. Cliquez ensuite sur un hexagone ambre ; d’autres unités peuvent lancer pour les mêmes facteurs de mouvement (A4.2)',
  'game.grenades.smokeHint':
    '{who} : 1 facteur de mouvement dans l’emplacement de la pile, 2 dans tout autre emplacement de cet hexagone ou d’un hexagone adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs ; un marqueur de fumée +2, haut de deux niveaux (A24.1, A24.4). Cliquez ensuite sur un hexagone ambre',
  'game.grenades.smokeHintMore':
    '{who} : 1 facteur de mouvement dans l’emplacement de la pile, 2 dans tout autre emplacement de cet hexagone ou d’un hexagone adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs ; un marqueur de fumée +2, haut de deux niveaux (A24.1, A24.4). Cliquez ensuite sur un hexagone ambre ; d’autres unités peuvent lancer pour les mêmes facteurs de mouvement (A4.2)',
  'game.grenades.wpHint':
    '{who} : 1 facteur de mouvement dans l’emplacement de la pile, 2 dans tout autre emplacement de cet hexagone ou d’un hexagone adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs ; un marqueur de phosphore blanc +1, haut de quatre niveaux ; chaque unité de cet emplacement, amie ou ennemie, subit un test de moral normal avec son modificateur de terrain appliqué en négatif (A24.3, A24.31). Cliquez ensuite sur un hexagone ambre',
  'game.grenades.wpHintMore':
    '{who} : 1 facteur de mouvement dans l’emplacement de la pile, 2 dans tout autre emplacement de cet hexagone ou d’un hexagone adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs ; un marqueur de phosphore blanc +1, haut de quatre niveaux ; chaque unité de cet emplacement, amie ou ennemie, subit un test de moral normal avec son modificateur de terrain appliqué en négatif (A24.3, A24.31). Cliquez ensuite sur un hexagone ambre ; d’autres unités peuvent lancer pour les mêmes facteurs de mouvement (A4.2)',
  'game.grenades.throwSmoke': '{unit} → {loc} fumée 1 dé ≤ {need}',
  'game.grenades.throwWp': '{unit} → {loc} phosphore 1 dé ≤ {need}',
  'game.lastSeen.uninspected':
    'Hors de la ligne de vue de vos unités au sol en bon ordre : examen impossible (A12.16)',
  'game.cz58Entries.stackHere':
    'Une pile de leurres ⅝" n’admet aucun autre « ? » ni aucune unité dessous dans son emplacement : cet hexagone a déjà une pile « ? » (A12.11)',
  'game.cz58Entries.notEnough':
    'Plus assez de « ? » : l’ordre de bataille en donne {total}, et une pile de leurres en demande deux (A12.1 note 18)',
  'game.cz58Entries.addVehicleHint':
    'Deux « ? » 5/8" sans rien dessous, qui se font passer pour un véhicule : l’ennemi voit la pile comme un véhicule dissimulé, soit un « ? » 5/8" avec un arc de tir (A12.11, A12.2) ; ce choix n’est jamais montré',
  'game.cz58Entries.addGunHint':
    'Deux « ? » 5/8" sans rien dessous, qui se font passer pour un canon en emplacement : l’ennemi voit la pile comme un canon en emplacement dissimulé, sans le modificateur de terrain dû à l’emplacement, soit un « ? » 5/8" avec un arc de tir (A12.11, A12.2) ; ce choix n’est jamais montré',
  'game.cz58Entries.faceHint':
    'Arc de tir : {arc} · choisissez un sommet d’hexagone sur la carte (FAQ sur A2.9, A12.3 & C3.2)',
  'game.cz58Entries.claimVehicleHint':
    'Elle se fait passer pour l’instant pour un canon en emplacement ; l’ennemi la voit alors comme un véhicule dissimulé, soit un « ? » 5/8" avec un arc de tir (A12.11, A12.2). Vous seul connaissez ce choix',
  'game.cz58Entries.claimGunHint':
    'Elle se fait passer pour l’instant pour un véhicule ; l’ennemi la voit alors comme un canon en emplacement dissimulé, sans le modificateur de terrain dû à l’emplacement, soit un « ? » 5/8" avec un arc de tir (A12.11, A12.2). Vous seul connaissez ce choix',
  'game.cz58Entries.noneLeft': 'Plus de « ? » : l’ordre de bataille en donne {total}',
  'game.cz58Entries.moreHint':
    'Une pile plus haute : l’ennemi voit sa hauteur, jamais ce qu’elle cache (A12.11)',
  'game.cz58Entries.bigByItself':
    'Ce « ? » est ⅝" de lui-même : la pile contient un canon ou un véhicule, dont il montre l’arc de tir (A12.2)',
  'game.cz58Entries.makeBigHint':
    'Un « ? » de l’ordre de bataille peut être un pion ⅝" à la place (A12.2) : l’ennemi voit un « ? » ⅝" avec un arc de tir, comme sur un canon ou un véhicule ; orientez-le sur la carte',
  'game.cz58Entries.bigFaceHint':
    'Arc de tir : {arc} · choisissez un sommet d’hexagone sur la carte ; un « ? » ⅝" en montre un, quoi qu’il cache (A12.2 ; FAQ sur A2.9, A12.3 & C3.2)',
  'game.cz58Entries.noneToPlace':
    'Aucun « ? » à placer : l’ordre de bataille de ce camp n’en donne aucun (A12.12)',
  'game.cz58Entries.skNoneToPlace':
    'Aucun pion « ? » : l’ordre de bataille de ce camp n’en donne aucun',
  'game.cz58Entries.noneLeftRule': 'Plus de « ? » : l’ordre de bataille en donne {total} (A12.12)',
  'game.cz58Entries.skNoneLeft': 'Plus de pions « ? » : l’ordre de bataille en donne {total}',
  'game.cz58Entries.skNotTerrain':
    'Pas un terrain de dissimulation (SK4 8.3) : un pion « ? » de l’ordre de bataille ne peut être placé que dans la jungle, les palmiers, le kunai, les bambous, les huttes ou les bâtiments',
  'game.cz58Entries.skCovers':
    'Un seul pion de dissimulation couvre toute cette pile ; les unités qu’aucun ennemi ne voit sont de toute façon dissimulées une fois la mise en place des deux camps terminée',
  'game.cz58Entries.notTerrain':
    'Ce terrain n’est pas listé en rouge dans la table des terrains : aucun « ? » de l’ordre de bataille ne peut y être placé (A12.12) ; pour un véhicule, un hexagone bois-route ou verger-route compte (A12.2)',
  'game.cz58Entries.coversVehicle':
    'Un seul « ? » de l’ordre de bataille couvre toute cette pile : un « ? » ⅝" avec l’arc de tir du véhicule ; son statut (équipage protégé ou exposé) et l’arc de tir de sa tourelle restent secrets (A12.12, A12.2)',
  'game.cz58Entries.covers':
    'Un seul « ? » de l’ordre de bataille couvre toute cette pile (A12.12)',
  'game.searchEntries.search': 'Fouiller… · 1 mouv.',
  'game.searchEntries.searchHint':
    'Modificateur du jet d’un dé : {drm} ({parts}). Le jet final d’un dé donne le nombre, parmi les {n} hexagones accessibles, de ceux que vous choisissez de NE PAS fouiller ; {own} est toujours fouillé. Le mouvement s’arrête ici et la pile est en tâche exclusive jusqu’à la fin du tour de joueur (A12.152)',
  'game.searchEntries.searchHintNoDrm':
    'Modificateur du jet d’un dé : aucun. Le jet final d’un dé donne le nombre, parmi les {n} hexagones accessibles, de ceux que vous choisissez de NE PAS fouiller ; {own} est toujours fouillé. Le mouvement s’arrête ici et la pile est en tâche exclusive jusqu’à la fin du tour de joueur (A12.152)',
  'game.searchEntries.leaveOutTitle':
    'Fouille, 1 dé : {dr} · à exclure {leaveOut} · choisis {chosen}/{leaveOut}',
  'game.searchEntries.mopUpHintOpen':
    'Non contrôlés : {ranges} (chacun à 2 hexagones au plus). L’unité passe en tâche exclusive (ni tir, ni mouvement, ni progression pendant ce tour de joueur) ; les unités cachées dans le bâtiment sont placées sous des « ? », les leurres retirés ; bâtiment sécurisé s’il ne reste aucun « ? » : contrôle de chaque emplacement, reddition des unités démoralisées (A12.153)',
  'game.searchEntries.mopUpHintControlled':
    'Chaque emplacement au sol est contrôlé. L’unité passe en tâche exclusive (ni tir, ni mouvement, ni progression pendant ce tour de joueur) ; les unités cachées dans le bâtiment sont placées sous des « ? », les leurres retirés ; bâtiment sécurisé s’il ne reste aucun « ? » : contrôle de chaque emplacement, reddition des unités démoralisées (A12.153)',
  'game.searchEntries.mopUpWithHint':
    '{why}. Ajoutez sur la carte d’autres pions de plusieurs hommes du bâtiment jusqu’à ce que chaque emplacement au sol que vous ne contrôlez pas soit à deux hexagones au plus de l’un d’eux. {base}',
  'game.searchEntries.mopUp': 'Nettoyer {building} · tâche excl.',
  'game.searchEntries.guard':
    'Faire de cette unité le gardien de {unit}, qui se rend (A12.153 « unités au choix de l’ATTAQUANT dans ce bâtiment », A20.5)',
  'game.searchEntries.guardFirst':
    'Plus grande capacité de garde restante. Faire de cette unité le gardien de {unit}, qui se rend (A12.153 « unités au choix de l’ATTAQUANT dans ce bâtiment », A20.5)',
  'game.searchEntries.guardUnknown':
    'Faire de cette unité le gardien de l’unité qui se rend (A12.153 « unités au choix de l’ATTAQUANT dans ce bâtiment », A20.5)',
  'game.searchEntries.guardFirstUnknown':
    'Plus grande capacité de garde restante. Faire de cette unité le gardien de l’unité qui se rend (A12.153 « unités au choix de l’ATTAQUANT dans ce bâtiment », A20.5)',
  'game.locationTasks.blaze': 'Un incendie ne peut pas être éteint (B25.7)',
  'game.locationTasks.flameBeforeMove':
    'Les flammes se combattent avant tout mouvement de pile (B24.72)',
  'game.locationTasks.flameNeedsMmc':
    'Il faut ici un pion de plusieurs hommes en bon ordre, non cloué, qui n’a ni bougé ni tiré pendant ce tour de joueur (B24.72)',
  'game.locationTasks.fightFireHint':
    'Un jet de déblaiement des deux dés pour chaque unité participante : ≤ 2 éteint les flammes, 3–6 les entrave pendant ce tour de joueur ; les unités sont en tâche exclusive (B24.72)',
  'game.locationTasks.minesBeforeMove':
    'Le déblaiement d’un champ de mines se déclare avant tout mouvement de pile (ou en y entrant avec tous ses facteurs de mouvement : cliquez sur l’hexagone pendant le mouvement) (B24.74)',
  'game.locationTasks.minesOwnMph':
    'Les champs de mines se déblaient pendant votre propre phase de mouvement (B24.74)',
  'game.locationTasks.rubbleOwnMph':
    'Les décombres se déblaient pendant votre propre phase de mouvement (B24.71)',
  'game.locationTasks.clearanceBeforeMove':
    'Le déblaiement se déclare avant tout mouvement de pile (B24.73, B24.76)',
  'game.locationTasks.clearanceNeedsMmc':
    'Il faut ici un pion de plusieurs hommes en bon ordre, non cloué, qui n’a ni bougé ni tiré pendant ce tour de joueur (B24.7)',
  'game.locationTasks.clearRubble': 'Déblayer les décombres (passage frayé)…',
  'game.locationTasks.clearMines': 'Déblayer le champ de mines (passage frayé)…',
  'game.locationTasks.clearSetDc': 'Désamorcer la charge posée{where}…',
  'game.locationTasks.setDcHint':
    'Désamorçage de la charge posée en {loc} : infanterie en bon ordre, non clouée, présente ici et n’ayant ni bougé ni tiré pendant ce tour de joueur ; un jet final des deux dés ≤ 2 à la fin de la phase de combat rapproché la retire (-1 par héros participant) ; chaque unité cochée est en tâche exclusive pendant le tour de joueur (A4.8) ; chaque camp peut désamorcer une charge posée dont il a connaissance (B24.75, A23.72)',
  'game.locationTasks.minesHint':
    'Aucun facteur de mouvement, donc pas de tir initial ; tâche exclusive ; un jet final des deux dés ≤ 2 à la fin de la phase de combat rapproché place un passage frayé entre deux côtés d’hexagone de votre choix ; un jet original de 12 (11–12 si inexpérimenté) inflige une réduction aux unités qui déblaient (B24.74)',
  'game.locationTasks.rubbleHint':
    'Dépense tous ses facteurs de mouvement dans l’hexagone en mouvement hasardeux (-2 aux attaques contre ces unités, pas de modificateur de tir sur mouvement à découvert ni hors assaut) ; un jet final des deux dés ≤ 2 à la fin de la phase de combat rapproché place un passage frayé entre deux côtés d’hexagone de votre choix (B24.71)',
  'game.locationTasks.clearanceHint':
    'Jet final des deux dés ≤ 2 à la fin de la phase de combat rapproché ; chaque unité cochée est en tâche exclusive pendant le tour de joueur (A4.8) ({rule})',
  'game.locationTasks.roadblockHint':
    'Jet final des deux dés ≤ 2 à la fin de la phase de combat rapproché ; chaque unité cochée est en tâche exclusive pendant le tour de joueur (A4.8) ; mouvement hasardeux : -2 aux attaques contre ces unités, pas de modificateur de tir sur mouvement à découvert ni hors assaut (A4.62) ({rule})',
  'game.endPhaseGuard.commissarSelfRally': {
    one: '{count} commissaire politique démoralisé doit tenter l’autoralliement (A25.221). Ce n’est pas facultatif : terminer la phase de ralliement fait son jet maintenant.',
    other:
      '{count} commissaires politiques démoralisés doivent tenter l’autoralliement (A25.221). Ce n’est pas facultatif : terminer la phase de ralliement fait leurs jets maintenant.',
  },
  'game.endPhaseGuard.commissarRallyAll': {
    one: 'Un commissaire politique doit rallier {count} unité démoralisée de son emplacement (« Tout rallier », A25.222). Ce n’est pas facultatif : terminer la phase de ralliement fait son jet maintenant, sans moral désespéré ; une unité qui échoue est remplacée, réduite ou éliminée.',
    other:
      'Un commissaire politique doit rallier {count} unités démoralisées de son emplacement (« Tout rallier », A25.222). Ce n’est pas facultatif : terminer la phase de ralliement fait leurs jets maintenant, sans moral désespéré ; une unité qui échoue est remplacée, réduite ou éliminée.',
  },
  'game.endPhaseGuard.keepDm': {
    one: '{count} unité démoralisée garde son marqueur de moral désespéré. Hors des bois et des bâtiments, une unité démoralisée peut rester en moral désespéré ({rule}) : elle peut ainsi encore dérouter pendant la phase de déroute de ce tour, mais sa prochaine tentative de ralliement se fait à +4. Pour retirer le marqueur, faites un clic droit sur l’hexagone de l’unité et choisissez « Retirer le marqueur de moral désespéré » (aussi dans le menu de l’unité, dans la pile).',
    other:
      '{count} unités démoralisées gardent leur marqueur de moral désespéré. Hors des bois et des bâtiments, une unité démoralisée peut rester en moral désespéré ({rule}) : elle peut ainsi encore dérouter pendant la phase de déroute de ce tour, mais sa prochaine tentative de ralliement se fait à +4. Pour retirer le marqueur, faites un clic droit sur l’hexagone de l’une d’elles et choisissez « Retirer le marqueur de moral désespéré » (aussi dans le menu de l’unité, dans la pile).',
  },
  'game.endPhaseGuard.rallyDmTitle':
    'Des unités démoralisées pourraient encore se rallier, et certaines gardent leur marqueur de moral désespéré',
  'game.endPhaseGuard.dmTitle': {
    one: 'Une unité démoralisée garde son marqueur de moral désespéré',
    other: 'Des unités démoralisées gardent leur marqueur de moral désespéré',
  },
  'game.endPhaseGuard.offBoardMph': {
    one: '{count} renfort est encore hors carte. Il peut encore entrer pendant la phase de progression, mais d’un seul hexagone, et toute unité qui n’est pas entrée à la fin de ce tour est éliminée ({rule}).',
    other:
      '{count} renforts sont encore hors carte. Ils peuvent encore entrer pendant la phase de progression, mais d’un seul hexagone, et toute unité qui n’est pas entrée à la fin de ce tour est éliminée ({rule}).',
  },
  'game.endPhaseGuard.motion': {
    one: '{count} véhicule en mouvement doit dépenser des points de mouvement pendant cette phase, ne serait-ce que pour s’arrêter ({rule}).',
    other:
      '{count} véhicules en mouvement doivent dépenser des points de mouvement pendant cette phase, ne serait-ce que pour s’arrêter ({rule}).',
  },
  'game.endPhaseGuard.oppNotFired': {
    one: '{count} unité ou arme désignée pour le tir d’opportunité n’a pas tiré. Elle perd cette possibilité : tous les marqueurs de tir après déplacement sont retirés à la fin de la phase de tir d’exploitation (A3.5, A7.25).',
    other:
      '{count} unités ou armes désignées pour le tir d’opportunité n’ont pas tiré. Elles perdent cette possibilité : tous les marqueurs de tir après déplacement sont retirés à la fin de la phase de tir d’exploitation (A3.5, A7.25).',
  },
  'game.endPhaseGuard.couldAdvance': {
    one: '{count} unité pourrait encore progresser d’un hexagone ({rule}), et aucune n’a progressé pendant cette phase. La progression est facultative, mais c’est le seul moyen d’engager un combat rapproché ce tour-ci.',
    other:
      '{count} unités pourraient encore progresser d’un hexagone ({rule}), et aucune n’a progressé pendant cette phase. La progression est facultative, mais c’est le seul moyen d’engager un combat rapproché ce tour-ci.',
  },
  'game.logEntries.rowCc': 'Combat rappr.',
  'game.logEntries.showModifiersLos':
    'Afficher tous les modificateurs, et la ligne de vue sur la carte',
  'game.logEntries.hideLos': 'Masquer la ligne de vue',
  'game.logEntries.showShotLos': 'Afficher la ligne de vue de ce tir sur la carte',
  'game.logEntries.showInterdictionLos': 'Afficher la ligne de vue de l’interdiction sur la carte',
  'game.fireSelection.leaderFinal':
    'Un chef portant le marqueur de tir final ne peut pas utiliser d’arme de soutien ({rule})',
  'game.fireSelection.destroyHintAsl':
    'Mettre hors d’usage pour que l’ennemi ne puisse pas s’en servir : cela compte comme une utilisation d’arme de soutien, et un héros perd alors sa propre puissance de feu pour cette phase (A9.73, A15.23)',
  'game.fireSelection.offboardNoFire':
    'Les unités hors carte ne peuvent pas tirer : elles ne peuvent que se déplacer, en phase de mouvement, jusqu’à leur entrée sur la carte ({rule})',
  'game.fireSelection.notAdjacent':
    'Pas adjacent au groupe de tir : chaque hexagone qui tire doit être adjacent à un autre contenant un groupe de combat, un demi-groupe ou un équipage ({rule}). Ajoutez d’abord une pile intermédiaire',
  'game.heatOfBattle.fanaticHint':
    'L’unité devient fanatique (moral +1, A10.8) et, si elle est démoralisée ou clouée, se rallie ; un nouvel aguerrissement ne lui donne pas de statut supérieur (A15.3)',
  'game.heatOfBattle.exchanged':
    'L’unité est échangée contre un {to} non démoralisé, non cloué, de même taille, qui garde son statut de tir et de mouvement (A15.3)',
  'game.heatOfBattle.exchangedLeader':
    'Le chef est échangé contre un {to} non démoralisé, non cloué, qui garde son statut de tir et de mouvement (A15.3)',
  'game.heatOfBattle.refuseHint':
    'L’aguerrissement peut être refusé : l’unité reste telle quelle (A15.3)',
  'game.heatOfBattle.directedHint':
    'Son modificateur de commandement dirige le groupe de tir de son emplacement ; son -1 héroïque ne s’applique alors pas (A15.21, A7.531)',
  'game.heatOfBattle.heroicHint':
    'Il tire avec sa puissance de feu inhérente dans l’attaque et lui donne -1 pour le héros, où que soit le groupe de tir ; pas de modificateur de commandement dans ce cas (A15.21, A15.24)',
  'game.heatOfBattle.carried': 'Être porté par le {carrier} (5 points de portage, A17.2)',
  'game.heatOfBattle.carriedWho':
    '{wounded} : être porté par le {carrier} (5 points de portage, A17.2)',
  'game.heatOfBattle.carriedHint':
    'Le {carrier} le porte pour cinq points de portage : ils se déplacent en une seule pile avec ses facteurs de mouvement, sa charge augmentant de cinq points de portage (un facteur de mouvement de moins par point de portage au-delà de sa capacité de transport) ; le bonus de 2 facteurs de mouvement du chef s’applique toujours (A17.2, A4.42)',
  'game.heatOfBattle.berserkLine':
    'Furieux : moral 10, 8 facteurs de mouvement ; charge au début de sa phase de mouvement (A15.4)',
  'game.heatOfBattle.heroicLine':
    'Héros : -1 à toute attaque à laquelle il participe (A15.24) ; il dirige avec son commandement ou tire avec son modificateur héroïque, jamais les deux (A15.21)',
  'game.heatOfBattle.carryingLine': 'porte le blessé {wounded} : 5 points de portage (A17.2)',
  'game.heatOfBattle.leadership': 'Commandement {leader} (A15.21)',
  'game.heatOfBattle.chipHeroicHint':
    'Son -1 héroïque s’applique à cette attaque au lieu de son modificateur de commandement (A15.21, A15.24). Cliquez pour utiliser plutôt son commandement',
  'game.heatOfBattle.chipLeadershipHint':
    'Son modificateur de commandement s’applique à cette attaque. Cliquez pour utiliser plutôt son -1 héroïque : un chef héroïque ne peut pas cumuler les deux (A15.21, A15.24)',
  'game.prisoners.takes':
    '{guard} : capture {units} ; capacité de garde {used} sur {capacity} (taille d’unité, A20.51)',
  'game.prisoners.noRoom':
    '{guard} : aucune place pour ces prisonniers ; capacité de garde {used} sur {capacity} (taille d’unité, A20.51)',
  'game.prisoners.refuseHint':
    'La pile est éliminée, et les unités du camp {enemy} ne se rendront plus jamais à vous par la méthode de la phase de déroute, même désorganisées (A20.3)',
  'game.prisoners.freeHint':
    'Aucun gardien n’a de place pour elle : elle est libérée comme unité désarmée dans son emplacement (A20.21, A20.51)',
  'game.prisoners.guard': 'Gardien : {guard} · place {room} (taille d’unité)',
  'game.prisoners.guardAsNow': 'Gardien : {guard} (actuel) · place {room} (taille d’unité)',
  'game.prisoners.guardHint':
    '{guard} garde {units} : au choix du capteur parmi les unités qui le peuvent (A20.5)',
  'game.prisoners.rearmHint':
    'Un groupe de combat ou demi-groupe bleu ou conscrit de sa taille et de sa nationalité, au choix du propriétaire (A20.551)',
  'game.prisoners.transferHint':
    'Sur une autre unité de l’emplacement, comme une arme de soutien (A20.5, A4.431) ; cela ne coûte à aucune des deux unités son action de phase de ralliement ou de progression',
  'game.prisoners.abandonHint':
    'Reste prisonnier tant qu’une unité ennemie est dans son emplacement, et toujours protégé par les règles de pas de quartier et de massacre (A20.5, A20.53)',
  'game.prisoners.combine': 'Combiner deux demi-groupes prisonniers en un groupe de combat désarmé',
  'game.prisoners.split': 'Scinder {squad} en deux demi-groupes',
  'game.prisoners.deployHint':
    'Un groupe de combat gardien non démoralisé se déploie en demi-groupes à tout moment, sans test de tâche normal (A20.5) ; les prisonniers restent sur le premier demi-groupe tant qu’il a de la place',
  'game.prisoners.massacreHint':
    '{unit} les élimine au titre de son usage d’arme de soutien ; niveau d’expérience du camp {enemy} +1, pas de quartier contre vous (A20.4, A20.3)',
  'game.prisoners.massacreEliminates':
    '{unit} élimine {prisoners} (A20.4), au titre de son usage d’arme de soutien pendant cette phase.',
  'game.prisoners.massacreElr':
    'Le niveau d’expérience de chaque unité du camp {enemy} augmente d’un cran jusqu’à la fin du scénario (6 au plus).',
  'game.prisoners.massacreNoQuarter':
    'Pas de quartier : les unités du camp {enemy} ne se rendront jamais à vous par la méthode de la phase de déroute, même désorganisées (A20.3).',
  'game.prisoners.unarmed':
    'Désarmé : (1) en combat rapproché seulement ; inexpérimenté ; jamais démoralisé, un test de moral raté entraîne une réduction (A20.5, A20.54, A19.3)',
  'game.prisoners.escaping': 'S’évade pendant cette phase de combat rapproché (A20.55)',
  'game.prisoners.guardLine':
    'Gardien de {prisoners} : {us} sur {capacity} (taille d’unité, A20.51)',
  'game.prisoners.guardLineOver':
    'Gardien de {prisoners} : {us} sur {capacity} (taille d’unité, A20.51) ; au-delà de sa propre taille d’unité : combat rapproché seulement, pas d’arme de soutien (A20.52)',
  'game.prisoners.noQuarter':
    '{side} : pas de quartier (A20.3) : les unités du camp {enemy} ne se rendent jamais à ce camp par la méthode de la phase de déroute',
  'game.prisoners.noQuarterMassacre':
    '{side} : pas de quartier (A20.3) : les unités du camp {enemy} ne se rendent jamais à ce camp par la méthode de la phase de déroute ; après un massacre, niveau d’expérience du camp {enemy} +1 (A20.4)',
  'game.molotov.need': 'test de Molotov, 1 dé ≤ {need}',
  'game.molotov.needNotes': 'test de Molotov, 1 dé ≤ {need} ({notes})',
  'game.molotov.roleWithOwnFp': 'sa propre puissance de feu s’y ajoute',
  'game.molotov.roleOwnFpLeftOut':
    'le cocktail Molotov seul, sans sa propre puissance de feu (A7.353)',
  'game.molotov.roleAlone': 'le cocktail Molotov seul (A22.611)',
  'game.molotov.throws':
    '{name} lance : {need} ; réussi, +4 en puissance de feu après toutes les modifications (A22.611) ; {role} ; un 1 au dé coloré place des flammes dans l’emplacement cible, un 6 coloré démoralise le lanceur, annule sa puissance de feu et le cocktail Molotov, et place des flammes dans son propre emplacement (A22.6111)',
  'game.molotov.throwsAfv':
    '{name} lance : {need} ; réussi, le jet de deux dés de l’attaque sert de jet pour détruire du cocktail Molotov (A22.612) ; {role} ; un 1 au dé coloré place des flammes dans l’emplacement cible, un 6 coloré démoralise le lanceur, annule sa puissance de feu et le cocktail Molotov, et place des flammes dans son propre emplacement (A22.6111)',
  'game.molotov.tkSameHex': 'Facteur de destruction final {tk} ({why})',
  'game.molotov.tkFacing':
    'Facteur de destruction final {tk} contre son {facing} depuis cet hexagone',
  'game.molotov.tkFacings':
    'Facteur de destruction final {tk} contre son {hullFacing} (caisse) ou son {turretFacing} (tourelle) depuis cet hexagone',
  'game.molotov.tkHullTurret':
    'Facteur de destruction final {hull} sur un coup en caisse (son {hullFacing}), {turret} sur un coup en tourelle (son {turretFacing}) ; caisse ou tourelle selon le jet des deux dés (C3.9)',
  'game.molotov.ownHexRear': 'depuis le même hexagone, un coup à l’arrière, A22.612',
  'game.molotov.noThrower':
    'Aucune unité du groupe de tir ne peut lancer de cocktail Molotov : c’est une arme de soutien inhérente des unités de personnel (A22.61)',
  'game.molotov.chooseThrower':
    'Choisissez le lanceur sur la carte : {throwers} (A22.611) ; un 1 au dé coloré place des flammes dans l’emplacement cible, un 6 coloré démoralise le lanceur, annule sa puissance de feu et le cocktail Molotov, et place des flammes dans son propre emplacement (A22.6111)',
  'game.molotov.throwerNeed': '{unit} 1 dé ≤ {need}',
  'game.molotov.fire': 'Tirer avec un cocktail Molotov',
  'game.molotov.onlyAfvs':
    'Seuls des blindés sont visibles ici : un cocktail Molotov attaque un blindé en le prédésignant, {entries} (A22.612) ; l’attaque sur la table des tirs d’infanterie de « Tirer avec un cocktail Molotov » vise les unités non blindées (A22.611)',
  'game.molotov.molAt': 'Cocktail Molotov contre {vehicle}',
  'game.molotov.molAtConcealed':
    'Cocktail Molotov contre le « ? » 5/8" (un blindé, s’il y en a un)',
  'game.molotov.concealedHint':
    'Prédésignez le blindé dissimulé qui peut se trouver dessous : le jet de deux dés de l’attaque sert de jet pour détruire du cocktail Molotov, sur un facteur de destruction de {tk} (+2 découvert ou +1 équipage exposé, -2 en mouvement, +1 contre son arrière, +1 depuis plus haut ; A22.612, C7.21, C7.22) ; un véhicule présent perd son « ? » ; une pile de leurres est retirée.',
  'game.molotov.afvHint':
    'Jet pour détruire du cocktail Molotov sur un facteur de destruction de {tk} (A22.612).',
  'game.molotov.afvHintFinal':
    '{final} : facteur de destruction {tk} ; un jet d’attaque inférieur en fait une épave en feu, un jet égal l’élimine (A22.612, C7.5) ; sinon son équipage vulnérable subit la puissance de feu des armes légères + 4 sur le même jet, et le reste de l’emplacement la puissance de feu des armes légères.',
  'game.molotov.afvHintFinalMods':
    '{final} : facteur de destruction {tk}, {mods} ; un jet d’attaque inférieur en fait une épave en feu, un jet égal l’élimine (A22.612, C7.5) ; sinon son équipage vulnérable subit la puissance de feu des armes légères + 4 sur le même jet, et le reste de l’emplacement la puissance de feu des armes légères.',
  'game.molotov.tagNoMol': '{unit} · PAS DE MOLOTOV',
  'game.molotov.tagNeed': '{unit} · 1 dé ≤ {need}',
  'game.molotov.cardPrisoner':
    'Cocktail Molotov (arme de soutien inhérente) : un prisonnier n’en a pas (A20.5)',
  'game.molotov.cardUnarmed':
    'Cocktail Molotov (arme de soutien inhérente) : une unité désarmée n’en a pas (A20.551)',
  'game.molotov.cardBroken':
    'Cocktail Molotov (arme de soutien inhérente) : aucun tant qu’elle est démoralisée : seule une unité en bon ordre en utilise un (A22.61)',
  'game.molotov.cardMelee':
    'Cocktail Molotov (arme de soutien inhérente) : aucun en combat rapproché (A22.61)',
  'game.molotov.cardPinned':
    'Cocktail Molotov (arme de soutien inhérente) : aucun tant qu’elle est clouée (A7.8)',
  'game.molotov.cardNeed': '1 dé ≤ {need}',
  'game.molotov.card':
    'Cocktail Molotov (arme de soutien inhérente) : test de Molotov {inf} contre une cible non blindée, {afv} contre un blindé (puissance de feu {fp} dans une attaque à bout portant, simple ou triple, A22.6, A22.611)',
  'game.molotov.cardUsed':
    'Cocktail Molotov (arme de soutien inhérente) : test de Molotov {inf} contre une cible non blindée, {afv} contre un blindé (puissance de feu {fp} dans une attaque à bout portant, simple ou triple, A22.6, A22.611) ; test de Molotov fait pendant cette phase : pas d’autre arme de soutien (A22.611)',
  'game.molotov.cardDff':
    'Cocktail Molotov (arme de soutien inhérente) : test de Molotov {inf} contre une cible non blindée, {afv} contre un blindé (puissance de feu {fp} dans une attaque à bout portant, simple ou triple, A22.6, A22.611) ; test fait en tir défensif initial : pas de cocktail Molotov en tir final (A22.611)',
  'game.molotov.cardUsedDff':
    'Cocktail Molotov (arme de soutien inhérente) : test de Molotov {inf} contre une cible non blindée, {afv} contre un blindé (puissance de feu {fp} dans une attaque à bout portant, simple ou triple, A22.6, A22.611) ; test de Molotov fait pendant cette phase : pas d’autre arme de soutien (A22.611) ; test fait en tir défensif initial : pas de cocktail Molotov en tir final (A22.611)',
  'game.molotov.detailMol': 'Molotov, détruire {tk}',
  'game.molotov.detailMolMods': 'Molotov, détruire {tk} {mods}',
  'game.molotov.detailFt': 'Lance-flammes, détruire {tk}',
  'game.molotov.detailFtMods': 'Lance-flammes, détruire {tk} {mods}',
  'game.molotov.detailMolFinal':
    '{weapon} = facteur de destruction final {final} · détruit à {final} ou moins : en dessous, épave en feu ; à égalité, éliminé (A22.612, C7.5)',
  'game.molotov.detailMolFinalDrm':
    '{weapon} = facteur de destruction final {final} · modificateurs {drm} · détruit à {final} ou moins : en dessous, épave en feu ; à égalité, éliminé (A22.612, C7.5)',
  'game.molotov.detailFtFinal':
    '{weapon} = facteur de destruction final {final} · détruit à {final} ou moins (C7.5)',
  'game.molotov.detailFtFinalDrm':
    '{weapon} = facteur de destruction final {final} · modificateurs {drm} · détruit à {final} ou moins (C7.5)',
  'game.molotov.kindle': 'Test 1 dé ≤ {check}, puis 2 dés ≥ {kindle} · {chance}',
  'game.czWindowsModel.ownerChecks':
    'Votre pile « ? » est attaquée hors de la ligne de vue de toute unité ennemie en bon ordre',
  'game.czWindowsModel.ownerPaatc':
    'Un véhicule ennemi entre dans l’emplacement de vos unités « ? » ou cachées',
  'game.czWindowsModel.ownerWa': 'Un ennemi revendique l’avantage du mur contre votre pile « ? »',
  'game.czWindowsModel.ownerInterdict':
    'Des unités ennemies déroutent dans la ligne de vue de vos piles « ? » ou des endroits où vous pouvez cacher des unités',
  'game.czWindowsModel.ownerSearchCasualty':
    'L’ennemi a fouillé ou nettoyé : vous pouvez faire un jet d’un dé de pertes de fouille',
  'game.czWindowsModel.ownerForceOut':
    'Vos unités dissimulées ou cachées peuvent voir un canon ennemi caché ou un véhicule dissimulé hors d’un terrain de dissimulation, ou un véhicule caché le long d’une route',
  'game.czWindowsModel.ownerSniperForfeit':
    'Votre jet d’un dé de tireur d’élite est effectif : attaquez, ou renoncez-y pour déplacer le pion du tireur d’élite',
  'game.czWindowsModel.ownerSniperReveal':
    'Un tireur d’élite ennemi choisit parmi des hexagones équidistants selon leur modificateur de terrain : vous pouvez y révéler des fortifications cachées',
  'game.czWindowsModel.ownerSniperCheck':
    'L’attaque du tireur d’élite ennemi est résolue : vos unités éligibles ici peuvent faire un test de tireur d’élite (elles passent en tâche exclusive)',
  'game.czWindowsModel.waitingPaatc':
    'L’ennemi peut révéler des unités ici ou faire un test avant attaque contre un blindé',
  'game.czWindowsModel.waitingWa':
    'Pile « ? » ennemie : montrer une unité ou renoncer à l’avantage du mur',
  'game.czWindowsModel.waitingInterdict':
    'Les piles « ? » ou les unités cachées ennemies peuvent se démasquer pour appliquer l’interdiction ou forcer un changement d’itinéraire',
  'game.czWindowsModel.waitingSearchCasualty':
    'L’ennemi peut faire un jet d’un dé de pertes de fouille',
  'game.czWindowsModel.waitingSniperForfeit':
    'Le jet d’un dé du tireur d’élite ennemi est effectif : l’ennemi attaque, ou y renonce pour déplacer son pion de tireur d’élite',
  'game.czWindowsModel.waitingSniperReveal':
    'Votre tireur d’élite compare le modificateur de terrain d’hexagones équidistants : l’ennemi peut y révéler des fortifications cachées',
  'game.czWindowsModel.spectatorSniperForfeit':
    'Le jet d’un dé du tireur d’élite du camp {owner} est effectif : ce camp attaque, ou y renonce pour déplacer son pion de tireur d’élite',
  'game.czWindowsModel.spectatorSniperReveal':
    'Le tireur d’élite du camp {enemy} compare le modificateur de terrain d’hexagones équidistants : le camp {owner} peut y révéler des fortifications cachées',
  'game.czWindowsModel.checksHint': {
    one: 'Lancer {count} test de niveau de moral 7 ; une pile de leurres disparaît au premier échec ou dès qu’elle est clouée (A12.14) ; une vraie pile fait les jets de ses unités',
    other:
      'Lancer {count} tests de niveau de moral 7 ; une pile de leurres disparaît au premier échec ou dès qu’elle est clouée (A12.14) ; une vraie pile fait les jets de ses unités',
  },
  'game.czWindowsModel.paatcYes':
    'Révéler la pile et les unités cachées ici plutôt que de faire le test avant attaque contre un blindé (A12.41) ; rien ne se passe là où personne n’aurait à le faire',
  'game.czWindowsModel.paatcNo':
    'Faire le test combiné avant attaque contre un blindé (une pile de leurres à niveau de moral 7) ; les unités cachées qui le réussissent restent cachées (A12.41, A12.3) ; aucun jet là où personne n’aurait à le faire',
  'game.czWindowsModel.waYes':
    'Montrer un instant une unité qui n’est pas un leurre et garder l’avantage du mur (B9.324)',
  'game.czWindowsModel.waNo': 'Renoncer à l’avantage du mur (B9.324)',
  'game.czWindowsModel.forceOutYes':
    'Se démasquer un instant : une de vos unités qui voit un canon ennemi caché hors d’un terrain de dissimulation, un véhicule dissimulé ou un canon hors emplacement hors d’un tel terrain ou en mouvement, ou un véhicule caché sur un hexagone bois-route ou verger-route, est montrée (elle garde son « ? » ; une unité cachée passe sous un « ? ») et l’ennemi est révélé (A12.14, A12.34, A12.2, A12.3)',
  'game.czWindowsModel.attackHint':
    'Utiliser le jet d’un dé effectif : le tireur d’élite attaque (A14.2, A14.3)',
  'game.czWindowsModel.searchCasualtyYes':
    'Lancer le jet d’un dé de pertes de fouille : un jet final ≤ 1 inflige une réduction à une unité qui fouille (A12.154) ; aucun jet là où rien n’y donne droit',
  'game.czWindowsModel.searchCasualtyNo': 'Ne faire aucun jet de pertes',
  'game.czWindowsModel.denyHint':
    'Renoncer au placement initial caché sous un « ? » pour empêcher l’ennemi de gagner des « ? » (A12.32)',
  'game.czWindowsModel.fortifiedBuilding': 'Emplacement de bâtiment fortifié',
  'game.czWindowsModel.revealHint':
    'Révéler {what} : son modificateur de terrain compte alors dans la comparaison du tireur d’élite (A14.21, A12.33)',
  'game.czWindowsModel.joinCheckHint':
    '{unit} participe au test de tireur d’élite et passe en tâche exclusive (A14.4, A4.8) ; un « ? » est perdu dans la ligne de vue d’un ennemi en bon ordre (A12.141)',
  'game.czWindowsModel.checkGoTag': 'TEST DE TELD · MODIF. {drm}',
  'game.czWindowsModel.checkGoHint':
    'Un seul jet combiné des deux dés : un jet final ≤ 2 élimine le tireur d’élite ennemi, un 3 le cloue ; chaque unité participante passe en tâche exclusive (A14.4)',
  'game.czWindowsModel.checkGoHintWhy':
    'Un seul jet combiné des deux dés ({why}) : un jet final ≤ 2 élimine le tireur d’élite ennemi, un 3 le cloue ; chaque unité participante passe en tâche exclusive (A14.4)',
  'game.czWindowsModel.noCheckHint':
    'Ne faire aucun test de tireur d’élite : aucune unité ne passe en tâche exclusive (A14.4)',
  'game.czWindowsModel.interdictStackHint':
    'Renoncer à ce « ? » pour appliquer l’interdiction ou forcer un changement d’itinéraire (A10.533)',
  'game.czWindowsModel.interdictUnitHint':
    'Renoncer au placement initial caché et devenir connu pour appliquer l’interdiction ou forcer un changement d’itinéraire (A12.32, A10.533)',
  'game.czWindowsModel.keepAllHint':
    'Garder chaque « ? » et laisser chaque unité cachée : ni interdiction ni changement d’itinéraire de leur fait (A10.533)',
  'game.czWindowsModel.stackStripOn':
    'Activé : quand un « ? » ennemi que cette pile voit à 16 hexagones au plus agit, une vraie unité d’ici est montrée un instant (elle garde son « ? ») pour que celui de l’ennemi soit retiré (A12.14)',
  'game.czWindowsModel.stackStripOff':
    'Désactivé : quand un « ? » ennemi que cette pile voit à 16 hexagones au plus agit, une vraie unité d’ici est montrée un instant (elle garde son « ? ») pour que celui de l’ennemi soit retiré (A12.14)',
  'game.czWindowsModel.rollsAsHint': {
    one: 'Attaquée hors de toute ligne de vue ennemie, cette pile de leurres déclare {count} test de niveau de moral 7 (A12.14) ; cliquez pour passer à {next}',
    other:
      'Attaquée hors de toute ligne de vue ennemie, cette pile de leurres déclare {count} tests de niveau de moral 7 (A12.14) ; cliquez pour passer à {next}',
  },
  'game.czWindowsModel.orderPaatc': 'Se révéler plutôt que faire le test antichar',
  'game.czWindowsModel.stackPaatcOff':
    'Désactivé : un véhicule ennemi qui entre ici fait faire à la pile le test combiné avant attaque contre un blindé (une pile de leurres à niveau de moral 7) (A12.41)',
  'game.czWindowsModel.orderWa': 'Se montrer pour garder l’avantage du mur',
  'game.czWindowsModel.stackWaOn':
    'Activé : un ennemi qui revendique l’avantage du mur contre cette pile se voit montrer une unité qui n’est pas un leurre, et sa revendication est refusée (B9.324)',
  'game.czWindowsModel.stackWaOff':
    'Désactivé : un ennemi qui revendique l’avantage du mur contre cette pile l’obtient (B9.324)',
  'game.czWindowsModel.stackForceOutOn':
    'Activé : au début de chaque phase de ralliement, une vraie unité d’ici qui voit un canon ennemi caché hors d’un terrain de dissimulation, ou un véhicule dissimulé hors d’un tel terrain ou en mouvement, est montrée un instant (elle garde son « ? ») et le force à se révéler (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.stackForceOutOff':
    'Désactivé : au début de chaque phase de ralliement, une vraie unité d’ici qui voit un canon ennemi caché hors d’un terrain de dissimulation, ou un véhicule dissimulé hors d’un tel terrain ou en mouvement, reste masquée (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.orderInterdict': 'Se démasquer pour l’interdiction',
  'game.czWindowsModel.stackInterdictOn':
    'Activé : à l’étape de déroute ennemie, et à la fin de chaque déroute ennemie dans sa ligne de vue, cette pile renonce à son « ? » pour appliquer l’interdiction et forcer des changements d’itinéraire (A10.533)',
  'game.czWindowsModel.stackInterdictOff':
    'Désactivé : à l’étape de déroute ennemie, et à la fin de chaque déroute ennemie dans sa ligne de vue, cette pile garde son « ? » (A10.533)',
  'game.czWindowsModel.hiddenStripOn':
    'Activé : cette unité cachée passe sous un « ? » et est montrée un instant quand un « ? » ennemi qu’elle voit agit (A12.14 ; FAQ sur A12.31 & A12.32)',
  'game.czWindowsModel.hiddenStripOff':
    'Désactivé : cette unité cachée reste cachée quand un « ? » ennemi qu’elle voit agit (A12.14 ; FAQ sur A12.31 & A12.32)',
  'game.czWindowsModel.hiddenForceOutOn':
    'Activé : au début de chaque phase de ralliement, cette unité cachée passe sous un « ? », est montrée un instant et force à se révéler un canon ennemi caché hors d’un terrain de dissimulation, ou un véhicule dissimulé hors d’un tel terrain ou en mouvement, qu’elle voit (A12.14, A12.34)',
  'game.czWindowsModel.hiddenForceOutOff':
    'Désactivé : au début de chaque phase de ralliement, cette unité cachée reste cachée face à un canon ennemi caché hors d’un terrain de dissimulation, ou à un véhicule dissimulé hors d’un tel terrain ou en mouvement, qu’elle voit (A12.14, A12.34)',
  'game.czWindowsModel.hiddenInterdictOn':
    'Activé : à l’étape de déroute ennemie, et à la fin de chaque déroute ennemie dans sa ligne de vue, cette unité cachée renonce au placement initial caché et devient connue pour appliquer l’interdiction et forcer des changements d’itinéraire (A12.32, A10.533)',
  'game.czWindowsModel.hiddenInterdictOff':
    'Désactivé : à l’étape de déroute ennemie, et à la fin de chaque déroute ennemie dans sa ligne de vue, cette unité cachée reste cachée (A12.32, A10.533)',
  'game.czWindowsModel.hiddenDenyOn':
    'Activé : à la fin du tour de joueur ennemi, cette unité cachée renonce au placement initial caché sous un « ? » pour empêcher l’ennemi de gagner des « ? » (A12.32)',
  'game.czWindowsModel.hiddenPaatcOff':
    'Désactivé : un véhicule ennemi qui entre ici fait faire à cette unité cachée le test combiné avant attaque contre un blindé ; si elle le réussit, elle reste cachée (A12.41, A12.3)',
  'game.ordnance.removedOnX':
    'Facteur d’élimination {x} : retrait sur un jet original pour toucher ≥ {x}',
  'game.ordnance.malfunctionsOnB':
    'Facteur de panne {b} : panne sur un jet original pour toucher ≥ {b}',
  'game.ordnance.directedHint':
    '{hint} ; le modificateur de commandement du {leader} modifie le jet pour toucher, et il ne dirige aucun autre tir pendant cette phase',
  'game.spotters.entry': 'Désigner un observateur pour le {mortar}…',
  'game.spotters.entryOne': 'Désigner le {spotter} comme observateur du {mortar}',
  'game.spotters.entrySpotted': 'Observateur du {mortar} : {spotter}',
  'game.spotters.hint':
    'Une unité en bon ordre dans l’hexagone du mortier ou adjacente sert d’observateur : le mortier peut alors tirer sur toute cible dans la ligne de vue de l’observateur, à +2 pour toucher et avec une cadence de tir de moins, et cette observation compte comme l’utilisation d’une arme de soutien par l’observateur (C9.3)',
  'game.spotters.none':
    'Aucune unité en bon ordre dans l’hexagone du mortier ou adjacente ne peut être son observateur (C9.3)',
  'game.spotters.tagHint': 'Désigner le {unit} comme observateur du {mortar} (C9.3)',
  'game.spotters.spottedHint':
    '{hint} ; tracé depuis la ligne de vue du {spotter} et ses gênes visuelles, +2 pour toucher et une cadence de tir de moins, le {spotter} utilisant une arme de soutien cette phase (C9.3, C9.31)',
  'game.ordnance.infantry': 'Infanterie',
  'game.ordnance.area': 'Zone',
  'game.ordnance.ife': 'Équiv. inf.',
  'game.ordnance.canister': 'Mitraille',
  'game.ordnance.vehicle': 'Véhicule',
  'game.ordnance.shotLabelDepletion': '{type} · {ammo} (dispo. {depletion})',
  'game.ordnance.heatTable': 'Charge creuse · table pour toucher {type}',
  'game.ordnance.heatNoBackblast': 'Charge creuse · +2 pour toucher (pas de retour de flamme)',
  'game.ordnance.heatBackblast': 'Charge creuse · subir le retour de flamme',
  'game.ordnance.buildingDrm': 'Tir depuis un bâtiment : +2 au jet pour toucher ; {effect}',
  'game.ordnance.buildingBackblast':
    'Tir depuis un bâtiment : chaque occupant de cet hexagone subit une attaque de puissance de feu 1 sur le jet du dé coloré, sans modificateur de terrain ; {effect}',
  'game.ordnance.latwVehicleEffect':
    '{toHit} ; visez un véhicule ennemi : un coup au but fait un jet pour détruire (charge creuse, facteur de destruction {tk}) moins le facteur de blindage touché ; coup critique sur un 2 original',
  'game.ordnance.vehicleHeat': 'Véhicule · charge creuse',
  'game.ordnance.vehicleHeatNoBackblast':
    'Véhicule · charge creuse · +2 pour toucher (pas de retour de flamme)',
  'game.ordnance.vehicleHeatBackblast': 'Véhicule · charge creuse · subir le retour de flamme',
  'game.ordnance.placesWpAll':
    'place du phosphore blanc (+2, dispersé +1) ; chaque unité de l’emplacement, amies comprises, subit un test de moral normal (sauf un blindé couvert à équipage protégé)',
  'game.ordnance.placesWpHit':
    'place du phosphore blanc (+2, dispersé +1) ; les unités touchées subissent un test de moral normal',
  'game.ordnance.placesSmoke':
    'place de la fumée (+3 en phase de tir d’appui, dispersée +2 en phase de tir défensif)',
  'game.ordnance.hitColumnNoRof':
    'un coup au but attaque sur la colonne {column} ; pas de cadence de tir',
  'game.ordnance.ittHint':
    'Type de cible infanterie : modificateur de terrain sur le jet pour toucher',
  'game.ordnance.attSmokeHint': 'Type de cible zone : nombres pour toucher rouges',
  'game.ordnance.attHint':
    'Type de cible zone : nombres pour toucher rouges, modificateur de terrain sur la table des tirs d’infanterie',
  'game.ordnance.gunHintDepletion':
    '{type} ; {effect} ; facteur de disponibilité {depletion} : le canon en dispose sur un jet original pour toucher inférieur à {depletion}, pour ce seul tir sur {depletion}, jamais au-dessus (et il n’a alors pas tiré)',
  'game.ordnance.mgVehicleHint':
    'Visez un blindé ennemi sur la ligne « toutes mitrailleuses » de la table pour toucher, dans la portée normale de la mitrailleuse ({range} hexagones) et sans puissance de feu réduite de moitié ({rule}) : un coup au but fait un jet pour détruire (facteur de destruction {tk1} à 1 hexagone, {tk6} à 6) moins le facteur de blindage touché ; pas de coup critique',
  'game.ordnance.vehicleHint':
    'Visez un véhicule ennemi : un coup au but fait un jet pour détruire ({ammo}, facteur de destruction {tk1} à 1 hexagone, {tk6} à 6, {tk12} à 12) moins le facteur de blindage touché ; coup critique sur un 2 original',
  'game.ordnance.deliberateImmobilization': 'Véhicule · {ammo} · immobilisation délibérée',
  'game.ordnance.deliberateImmobilizationHint':
    'Cas G +5 pour toucher, à 6 hexagones ou moins, seulement si le facteur de destruction de base ({tk}) dépasse le blindage de caisse le plus faible de la cible et qu’elle n’est ni en défilement de caisse ni immobilisée : un coup sur la caisse l’immobilise, un coup sur la tourelle n’a aucun effet ; pas de jet pour détruire, pas de modificateur d’acquisition (C5.7-C5.72)',
  'game.ordnance.mpSplit': '{shot} · un point de mouvement',
  'game.ordnance.mpSplitHint':
    'Utilise un point de mouvement dépensé ici par le véhicule, quel que soit le cas J qui en résulte, et garde les autres pour d’autres tirs (C6.17 : p. ex. J2, J1, J1, J, J sur cinq points de mouvement) ; le tir simple utilise le moins de points de mouvement pour le meilleur cas J',
  'game.ordnance.latwWpEffect':
    'Type de cible zone sur sa propre table pour toucher ({toHit}) ; le modificateur de terrain de la cible ne compte que dans le test de moral normal du phosphore ; phosphore épuisé sur un jet original de deux dés ≥ {depletion} (C13.46, C8.9)',
  'game.ordnance.wpNoBackblast':
    'Phosphore (épuis. {depletion}) · +2 pour toucher (sans souffle arrière)',
  'game.ordnance.wpBackblast': 'Phosphore (épuis. {depletion}) · subir le souffle arrière',
  'game.ordnance.ifeLabel': 'Équiv. inf. (puissance {fp})',
  'game.ordnance.ifeHint':
    'Sur la table des tirs d’infanterie comme une mitrailleuse : pas de jet pour toucher, cadence de tir réduite de 1',
  'game.ordnance.canisterLabel': 'Mitraille (C{depletion}, puissance {fp})',
  'game.ordnance.canisterHint':
    'Pas de jet pour toucher : tirée vers un sommet d’hexagone à deux côtés d’hexagone, elle attaque chaque emplacement de ce point sur la table des tirs d’infanterie ; choisissez le sommet d’hexagone sur la carte',
  'game.sniper.san': 'Numéro d’activation du tireur d’élite {san} (A14.1)',
  'game.sniper.sanBelow2':
    'Numéro d’activation du tireur d’élite {san} : inférieur à 2, ce camp n’a donc pas de tireur d’élite (A14.01, A14.1)',
  'game.sniper.sanRemoved':
    'Numéro d’activation du tireur d’élite {now} ({printed} sur la fiche) : son tireur d’élite a été éliminé jusqu’à ce que ce numéro tombe sous 2 ; le pion est donc retiré et ce camp ne fait plus d’attaques de tireur d’élite (A14.1, A14.4)',
  'game.sniper.sanActive':
    'Numéro d’activation du tireur d’élite {san} : un jet original des deux dés (pour toucher, de test de moral, de test de tâche, de table des tirs d’infanterie ou de retranchement) égal à ce nombre, fait par l’autre camp pendant une phase de tir ou la phase de mouvement, déclenche une attaque de tireur d’élite (A14.1)',
  'game.sniper.sanActiveReduced':
    'Numéro d’activation du tireur d’élite {now} ; {printed} sur la fiche, désormais {now} (A14.4) : un jet original des deux dés (pour toucher, de test de moral, de test de tâche, de table des tirs d’infanterie ou de retranchement) égal à ce nombre, fait par l’autre camp pendant une phase de tir ou la phase de mouvement, déclenche une attaque de tireur d’élite (A14.1)',
  'game.sniper.otherRepositions':
    'Le camp {side} a renoncé à un jet d’un dé de tireur d’élite effectif et déplace le pion du tireur d’élite dans un hexagone inoccupé situé à six hexagones au plus du plus grand nombre possible d’hexagones occupés par l’ennemi, jusqu’à six (A14.2).',
  'game.sniper.otherPlaces':
    'Le camp {side} place le pion du tireur d’élite dans un hexagone inoccupé situé à six hexagones au plus du plus grand nombre possible d’hexagones occupés par l’ennemi, jusqu’à six. Il apparaît sur la carte une fois placé (A14.2).',
  'game.sniper.ruleAny':
    'n’importe quel hexagone inoccupé, aucune unité ennemie n’étant sur la carte',
  'game.sniper.rule': {
    one: 'un hexagone inoccupé à six hexagones au plus de {count} hexagone occupé par l’ennemi',
    other: 'un hexagone inoccupé à six hexagones au plus de {count} hexagones occupés par l’ennemi',
  },
  'game.sniper.ruleMost': {
    one: 'un hexagone inoccupé à six hexagones au plus de {count} hexagone occupé par l’ennemi, le maximum possible',
    other:
      'un hexagone inoccupé à six hexagones au plus de {count} hexagones occupés par l’ennemi, le maximum possible',
  },
  'game.sniper.moveConfirm': {
    one: 'Déplacer le pion du tireur d’élite en {hex} : à six hexagones au plus de {count} hexagone occupé par l’ennemi (A14.2)',
    other:
      'Déplacer le pion du tireur d’élite en {hex} : à six hexagones au plus de {count} hexagones occupés par l’ennemi (A14.2)',
  },
  'game.sniper.placeConfirm': {
    one: 'Placer le pion du tireur d’élite en {hex} : à six hexagones au plus de {count} hexagone occupé par l’ennemi (A14.2)',
    other:
      'Placer le pion du tireur d’élite en {hex} : à six hexagones au plus de {count} hexagones occupés par l’ennemi (A14.2)',
  },
  'game.sniper.moveNote':
    'Vous renoncez à votre jet d’un dé de tireur d’élite effectif : déplacez votre pion de tireur d’élite vers un hexagone vert, {rule} (A14.2). Choisissez-en un, puis appuyez sur ✓ DÉPLACER LE TELD.',
  'game.sniper.placeNote':
    'Placez votre pion de tireur d’élite dans un hexagone vert, {rule} (A14.2). Choisissez-en un, puis appuyez sur ✓ PLACER LE TELD.',
  'game.sniper.whatHex':
    'l’hexagone à attaquer parmi {hexes}, équidistants et au modificateur de terrain le plus bas (A14.21)',
  'game.sniper.whatLocation': 'l’emplacement à attaquer en {hex} (A14.2)',
  'game.sniper.whatPick':
    'le tireur d’élite ennemi ou un équipage exposé comme cible, ou la sélection aléatoire, en {location} (A14.2)',
  'game.sniper.whatTied':
    'la cible à égalité qui subit le jet d’un dé de tireur d’élite ; chacune des autres reçoit un nouveau jet d’un dé de tireur d’élite (A14.2)',
  'game.sniper.attacksHex':
    'Le tireur d’élite attaque {hex} : équidistant, avec le modificateur de terrain le plus bas (A14.21)',
  'game.sniper.chooseHex':
    'Choisissez {what} : cliquez sur un hexagone vert, ou sur sa poignée ◎ ATTAQUER.',
  'game.sniper.attack': 'Attaquer {target} (A14.2)',
  'game.sniper.randomHint':
    'Un jet d’un dé pour chaque cible éligible de l’emplacement ; la plus haute est attaquée, et toutes celles à égalité aussi (A.9, A14.2)',
  'game.sniper.tiedTakes':
    '{target} subit le jet d’un dé de tireur d’élite ; les autres en reçoivent chacune un nouveau (A14.2)',
  'game.sniper.forfeitOrder': 'Renoncer à un jet effectif d’un dé pour se déplacer',
  'game.sniper.forfeitPinned':
    'Cloué : ce tireur d’élite renonce à toute nouvelle attaque et à tout déplacement pendant ce tour de joueur (A14.31) ; la consigne s’applique de nouveau une fois qu’il n’est plus cloué',
  'game.sniper.forfeitOn':
    'Activé. Consigne permanente pour la fenêtre de renonciation quand elle ne vous est pas soumise (« Demander à chaque fois » vous la soumet). Activé : un jet d’un dé de tireur d’élite effectif (1 ou 2) est abandonné et le pion déplacé. Désactivé : un jet d’un dé de tireur d’élite effectif attaque (A14.2)',
  'game.sniper.forfeitOff':
    'Désactivé. Consigne permanente pour la fenêtre de renonciation quand elle ne vous est pas soumise (« Demander à chaque fois » vous la soumet). Activé : un jet d’un dé de tireur d’élite effectif (1 ou 2) est abandonné et le pion déplacé. Désactivé : un jet d’un dé de tireur d’élite effectif attaque (A14.2)',
  'game.sniper.revealNone':
    'Vous n’avez aucune fortification cachée (retranchement, casemate ou emplacement de bâtiment fortifié) dont la révélation pourrait ajouter le modificateur de terrain (A14.21, A12.33)',
  'game.sniper.revealOn':
    'Activé. Consigne permanente pour la fenêtre de révélation quand elle ne vous est pas soumise. Activé : quand ce tireur d’élite compare des hexagones équidistants, chacune de vos fortifications cachées parmi eux est révélée et son modificateur de terrain compte. Désactivé : vos fortifications cachées le restent ; la comparaison se fait sur ce que l’ennemi voit (A14.21, A12.33)',
  'game.sniper.revealOff':
    'Désactivé. Consigne permanente pour la fenêtre de révélation quand elle ne vous est pas soumise. Activé : quand ce tireur d’élite compare des hexagones équidistants, chacune de vos fortifications cachées parmi eux est révélée et son modificateur de terrain compte. Désactivé : vos fortifications cachées le restent ; la comparaison se fait sur ce que l’ennemi voit (A14.21, A12.33)',
  'game.sniper.checkOn':
    'Activé. Consigne permanente pour un test de tireur d’élite resté sans réponse : le test vous est soumis après chaque attaque effective de ce tireur d’élite. Activé : chaque unité éligible de l’emplacement cible le fait (chacune passe en tâche exclusive). Désactivé : aucun test n’est fait (A14.4)',
  'game.sniper.checkOff':
    'Désactivé. Consigne permanente pour un test de tireur d’élite resté sans réponse : le test vous est soumis après chaque attaque effective de ce tireur d’élite. Activé : chaque unité éligible de l’emplacement cible le fait (chacune passe en tâche exclusive). Désactivé : aucun test n’est fait (A14.4)',
  'game.demolition.drmMotion': '+2 en mouvement',
  'game.demolition.drmCx': '+1 lanceur épuisé',
  'game.demolition.drmCe': '+1 exposé',
  'game.demolition.ownSpared':
    'son propre emplacement, deux niveaux plus haut ou davantage, n’est pas attaqué (A23.6 exception)',
  'game.demolition.ownAttacked':
    'puis son propre emplacement {location} est attaqué lui aussi, à +3, toutes les unités qui s’y trouvent (A23.6)',
  'game.demolition.ownAttackedAfph':
    'puis son propre emplacement {location} est attaqué lui aussi, à +3 +1, toutes les unités qui s’y trouvent (A23.6)',
  'game.demolition.throws':
    '{name} la lance (facteur d’élimination {x} : un jet original des deux dés ≥ {x} sur la première attaque est une panne, sans attaque ; A23.4) : {own} ; puissance de feu 30, ni commandement ni gêne visuelle (A23.1) ; une utilisation d’arme de soutien, son seul lance-flammes ou sa seule charge de démolition du tour de joueur (A22.3)',
  'game.demolition.throwerX': '{unit} élim. {x}',
  'game.demolition.throwerXPosition': '{unit} élim. {x}, modif. de position {position}',
  'game.demolition.thenOwn':
    'Puis l’emplacement du lanceur est attaqué lui aussi, à +3, toutes les unités qui s’y trouvent, sauf s’il est au moins deux niveaux plus haut (A23.6)',
  'game.demolition.thenOwnAfph':
    'Puis l’emplacement du lanceur est attaqué lui aussi, à +3 +1, toutes les unités qui s’y trouvent, sauf s’il est au moins deux niveaux plus haut (A23.6)',
  'game.demolition.throw': 'Lancer la charge de démolition',
  'game.demolition.plainLead':
    'La colonne de puissance de feu 30 en {location}, à +2 avec son modificateur de terrain, contre chaque unité ennemie qui s’y trouve ; un blindé présent n’est pas touché, sauf s’il a été prédésigné (FAQ sur A23.6).',
  'game.demolition.plainLeadAfph':
    'La colonne de puissance de feu 30 en {location}, à +2 +1 (phase de tir d’exploitation, A23.62) avec son modificateur de terrain, contre chaque unité ennemie qui s’y trouve ; un blindé présent n’est pas touché, sauf s’il a été prédésigné (FAQ sur A23.6).',
  'game.demolition.plainLeadMoving':
    'La colonne de puissance de feu 30 en {location}, à +2 avec son modificateur de terrain, contre chaque unité ennemie qui s’y trouve et se déplace (A8.1) ; un blindé présent n’est pas touché, sauf s’il a été prédésigné (FAQ sur A23.6).',
  'game.demolition.plainLeadAfphMoving':
    'La colonne de puissance de feu 30 en {location}, à +2 +1 (phase de tir d’exploitation, A23.62) avec son modificateur de terrain, contre chaque unité ennemie qui s’y trouve et se déplace (A8.1) ; un blindé présent n’est pas touché, sauf s’il a été prédésigné (FAQ sur A23.6).',
  'game.demolition.throwAt': 'Lancer la charge de démolition sur {vehicle}',
  'game.demolition.afvLead':
    'Prédésignez le blindé : un jet de position aux deux dés {position} : ≤ 5 son blindage aérien, 6–8 son facteur de blindage, puis un jet pour détruire contre un facteur de destruction de {tk} (+1 par l’arrière) ; 9–11 un nouveau jet des deux dés contre son équipage vulnérable ; ≥ 12 tir de zone contre les autres unités non blindées présentes (A23.5, C7.346).',
  'game.demolition.afvLeadEach':
    'Prédésignez le blindé : un jet de position aux deux dés (celui de chaque lanceur, sur sa poignée) : ≤ 5 son blindage aérien, 6–8 son facteur de blindage, puis un jet pour détruire contre un facteur de destruction de {tk} (+1 par l’arrière) ; 9–11 un nouveau jet des deux dés contre son équipage vulnérable ; ≥ 12 tir de zone contre les autres unités non blindées présentes (A23.5, C7.346).',
  'game.demolition.tagX': '{unit} · élim. {x}',
  'game.demolition.tagXPosition': '{unit} · élim. {x} · position {drm}',
  'game.demolition.positionDr': 'Jet de position aux deux dés : {position} (A23.5, C7.346).',
  'game.demolition.setWords1':
    'L’unité dépense tous ses facteurs de mouvement dans cet emplacement, en mouvement hasardeux (-2 aux attaques contre elle, sans modificateur à découvert ni hors assaut), jamais en mouvement d’assaut ; après le tir défensif initial contre elle, un jet d’un dé ≤ son facteur de taille d’unité (groupe de combat 3, demi-groupe ou équipage 2, pion d’un seul homme 1) pose la charge de démolition, sauf si l’unité est alors démoralisée ou clouée.',
  'game.demolition.setWords2':
    'Cette unité seule pourra la faire sauter à partir d’un tour de joueur ultérieur, à 2–6 hexagones et dans sa ligne de vue (A23.7, A4.62, A1.6)',
  'game.demolition.setsDc': '{unit} pose la charge de démolition (jet d’un dé ≤ {need}).',
  'game.demolition.setterNeed': '{unit} 1 dé ≤ {need}',
  'game.demolition.chooseSettersLeader':
    'Choisissez sur la carte : le poseur ({setters}), puis si un chef l’aide (il y dépense tous ses facteurs de mouvement ; son modificateur s’applique au jet d’un dé).',
  'game.demolition.chooseSetterLeader':
    'Choisissez sur la carte : {unit} (jet d’un dé ≤ {need}), puis si un chef l’aide (il y dépense tous ses facteurs de mouvement ; son modificateur s’applique au jet d’un dé).',
  'game.demolition.set':
    'Poser la charge de démolition (tous ses facteurs de mouvement, mouvement hasardeux)',
  'game.demolition.tagNeed': '{unit} · 1 dé ≤ {need}',
  'game.demolition.setterHint':
    '{unit} pose la charge de démolition : jet d’un dé ≤ {need} (son facteur de taille d’unité).',
  'game.demolition.tagAssists': '{unit} aide ({drm}) : 1 dé ≤ {need}',
  'game.demolition.assistHint':
    '{leader} aide : son {drm} modifie le jet d’un dé, donc {setter} pose la charge sur un jet d’un dé ≤ {need} ; il y dépense lui aussi tous ses facteurs de mouvement, en mouvement hasardeux, et n’est pas détonateur (A23.7, A10.7 ; FAQ sur A23.7)',
  'game.demolition.tagNoLeader': 'sans chef : 1 dé ≤ {need}',
  'game.demolition.setsAlone':
    '{unit} la pose seul : jet d’un dé ≤ {need} (son facteur de taille d’unité)',
  'game.demolition.detonate': 'Faire sauter la charge posée',
  'game.demolition.detonatorNtc': '{unit} : test normal {need}',
  'game.demolition.ntc': 'un test de tâche normal',
  'game.demolition.ntcMorale':
    'un test de tâche normal, jet des deux dés ≤ {need} (moral {morale})',
  'game.demolition.ntcMoraleLeader':
    'un test de tâche normal, jet des deux dés ≤ {need} (moral {morale}, commandement {drm})',
  'game.demolition.detonatorTakes':
    '{who} fait {ntc} ; réussi ou raté, c’est son utilisation d’arme de soutien et son seul lance-flammes ou sa seule charge de démolition du tour de joueur.',
  'game.demolition.detonatePassed':
    'S’il est réussi, la charge posée attaque les unités ennemies en {location} sur la colonne 36+ (16 contre les unités dissimulées) à -3, sans modificateur de terrain ; un jet des deux dés + 1 par unité ennemie présente ≥ {x} est une panne ; un résultat final d’élimination directe transforme un emplacement de bâtiment en décombres ; elle laisse une puissance de feu résiduelle de 12 en tir défensif initial (A23.7, A23.71 ; FAQ sur A23.7)',
  'game.demolition.cardBase':
    'Puissance de feu 36 sur la table des tirs d’infanterie à -3, sans modificateur de terrain (colonne 16 contre les unités dissimulées) ; jamais récupérée ; retirée par le déblaiement d’une charge posée (A23.71, A23.72, B24.75)',
  'game.demolition.cardEnemy':
    'Charge posée de l’ennemi : une de ses unités peut la faire sauter à 2–6 hexagones et dans sa ligne de vue, sur un test de tâche normal',
  'game.demolition.cardHidden':
    'cachée à l’ennemi jusqu’à une fouille ou son explosion (A23.72, A12.152)',
  'game.demolition.cardChoose':
    'Charge posée : notez quel demi-groupe garde la capacité de la faire sauter (clic droit sur son hexagone) (FAQ sur A23.7)',
  'game.demolition.cardGone':
    'Charge posée : aucune unité ne peut la faire sauter, son détonateur a disparu et la capacité n’est jamais transférée (FAQ sur A23.7)',
  'game.demolition.cardDetonator': {
    one: 'Charge posée (A23.7) : détonateur {unit} en {hex}, à {count} hexagone',
    other: 'Charge posée (A23.7) : détonateur {unit} en {hex}, à {count} hexagones',
  },
  'game.demolition.cardDetonatorNtc': {
    one: 'Charge posée (A23.7) : détonateur {unit} en {hex}, à {count} hexagone, test de tâche normal ≤ {need}',
    other:
      'Charge posée (A23.7) : détonateur {unit} en {hex}, à {count} hexagones, test de tâche normal ≤ {need}',
  },
  'game.demolition.cardMalfunctionsTurn':
    'panne sur un jet des deux dés + 1 par unité ennemie ici ≥ {x} · posée au tour {turn}',
  'game.demolition.cardMalfunctionsBefore':
    'panne sur un jet des deux dés + 1 par unité ennemie ici ≥ {x} · posée avant la partie',
  'game.mgRules.noLanesSk': 'Pas de ligne de tir rasant dans le Starter Kit (A9.22)',
  'game.mgRules.laneBox': 'Tir rasant ({mg})',
  'game.mgRules.laneHint':
    'Déclarée avec cette attaque ; après les dés, placez-la selon un alignement des hexagones (ou un alignement alterné des hexagones) passant par la cible, jusqu’à elle ou au-delà (A9.22)',
  'game.mgRules.fireLays': {
    one: '{base} ({mgs} établit une ligne de tir rasant)',
    other: '{base} ({mgs} établissent chacune une ligne de tir rasant)',
  },
  'game.mgRules.helps':
    '{helper} aide à servir {mg} : puissance de feu complète ; il perd son commandement pour cette phase (A9.12)',
  'game.mgRules.helpsHint':
    'Deux pions d’un seul homme empilés tirent avec une mitrailleuse à pleine puissance de feu ; seul, un pion d’un seul homme tire avec elle en tir de zone ({rule})',
  'game.mgRules.fireLane': 'Tirer + tir rasant ({mg})',
  'game.mgRules.fireLaneWith': 'Tirer + tir rasant ({mg}) avec {helper}',
  'game.mgRules.fireWith': 'Tirer avec {mg} grâce à {helper} (puissance complète)',
  'game.mgRules.fireWithBoth': 'Tirer avec {mg} : {holder} et {helper} (puissance complète)',
  'game.mgRules.hexGrain': 'Alignement des hexagones',
  'game.mgRules.altLeft': 'Alignement alterné des hexagones, gauche',
  'game.mgRules.altRight': 'Alignement alterné des hexagones, droite',
  'game.mgRules.chip': 'Tir rasant {id} {fp}',
  'game.mgRules.pill': 'Tir rasant {id} : puissance {fp}',
  'game.mgRules.pillDrm': 'Tir rasant {id} : puissance {fp}, {drm}',
  'game.mgRules.peekFp':
    'Ligne de tir rasant {id} : puissance de feu {fp} de {mg} en {hex} ; attaque après la puissance de feu résiduelle de l’hexagone (A9.222)',
  'game.mgRules.peekFpCounter':
    'Ligne de tir rasant {id} : puissance de feu {fp} de {mg} en {hex} ; attaque après la puissance de feu résiduelle de l’hexagone ; son pion est ici (A9.222)',
  'game.mgRules.peekNone':
    'Ligne de tir rasant {id} : pas de puissance de feu ici (hors de la ligne de vue ou de la portée normale de {mg}) (A9.22)',
  'game.mgRules.peekNoneCounter':
    'Ligne de tir rasant {id} : pas de puissance de feu ici (hors de la ligne de vue ou de la portée normale de {mg}) ; son pion est ici (A9.22)',
  'game.mgRules.laneAt': 'Ligne de tir rasant {id} : puissance de feu {fp} (A9.22)',
  'game.mgRules.snap':
    'Ligne de tir rasant {id} : tir au jugé sur {from}-{to} (puissance de feu {fp}, non divisée)',
  'game.mgRules.snapHint':
    'Sur le côté d’hexagone franchi le long de sa ligne de tir : ni modificateur de terrain, ni modificateur hors assaut ou à découvert de l’hexagone où l’unité entre ; sa puissance de feu n’est pas divisée par deux (A9.221)',
  'game.mgRules.inHex': 'Ligne de tir rasant {id} : en {location} (puissance de feu {fp})',
  'game.mgRules.inHexHint':
    'L’attaque de la ligne de tir rasant dans l’emplacement où l’unité entre, avec son modificateur de terrain et les modificateurs hors assaut et à découvert ; appliquée si vous passez (A9.221, A9.222)',
  'game.mgRules.assembleHint':
    'La remonter : une utilisation de l’arme de soutien, qui consomme toute sa cadence de tir pour cette phase (A9.8)',
  'game.mgRules.dismantleHint':
    'La moitié de ses points de portage (un mortier de 76-82mm devient une arme de soutien de cinq points de portage) ; elle ne peut plus tirer avant d’être remontée, mais une mitrailleuse moyenne ou lourde allemande tire comme une mitrailleuse légère ; une utilisation de l’arme de soutien pour cette phase (A9.8)',
  'game.mgRules.malfunctionHint':
    'Au lieu de tirer : retournée sur sa face en panne, elle se répare comme toute autre (A9.73)',
  'game.humanWave.openHint':
    'Organisez une vague humaine sur la carte : cliquez vos hexagones pour cocher leurs unités, puis l’hexagone ennemi visé, puis un pion de direction de vague humaine (A25.23, A25.231)',
  'game.humanWave.noneNow': 'Aucune vague humaine ne peut être déclarée maintenant (A25.23)',
  'game.humanWave.pickTarget': 'Cliquez l’hexagone ennemi visé par la vague humaine (A25.23)',
  'game.humanWave.pickGrain':
    'Choisissez un alignement des hexagones : cliquez l’un des pions de direction de vague humaine sur la carte (A25.231)',
  'game.humanWave.declare': {
    one: 'Déclarer la vague humaine ({mmc} pions collectifs, {count} hexagone)',
    other: 'Déclarer la vague humaine ({mmc} pions collectifs, {count} hexagones)',
  },
  'game.humanWave.declareHint':
    'Vers {hex} : chaque unité cochée se déplace par impulsion selon la direction de la vague humaine avec 8 facteurs de mouvement, +1 au moral et négligente pendant le tour de joueur, exemptée de l’état cloué, du test avant attaque contre un blindé et du feu de l’action (A25.23-A25.234)',
  'game.humanWave.mustEnter':
    '{unit} doit entrer dans un emplacement contenant une unité ennemie connue (A25.233)',
  'game.humanWave.mayNotEnter':
    '{unit} ne peut pas entrer en {hex} pendant cette impulsion : seulement dans ses emplacements avant, ou dans un emplacement latéral contenant une unité ennemie (A25.2311)',
  'game.humanWave.optionWire': '{unit} : {option} (jet de sortie d’un dé)',
  'game.humanWave.optionWireOnly': '{unit} : {option} (jet de sortie d’un dé) (sa seule option)',
  'game.humanWave.optionCost': '{unit} : {option} · {cost} mouv.',
  'game.humanWave.optionCostOnly': '{unit} : {option} · {cost} mouv. (sa seule option)',
  'game.humanWave.forcedHint': 'Mouvement forcé vers l’unité ennemie connue (A25.233)',
  'game.humanWave.wireHint':
    'Son propre jet d’un dé de sortie des barbelés : les facteurs de mouvement qu’il coûte deviennent ceux de l’impulsion s’ils sont les plus élevés (B26.4, A25.232)',
  'game.humanWave.optionHint': 'Sa seule action pendant cette impulsion (A25.232)',
  'game.humanWave.dropHint':
    'Abandonner une arme de soutien ne coûte aucun facteur de mouvement : permis pendant n’importe quelle impulsion (D14.31)',
  'game.humanWave.fireHere': 'Tirer maintenant sur cet emplacement de la vague humaine',
  'game.humanWave.turnTo':
    'Passer d’abord à {hex} ; l’emplacement que vous quittez reviendra après lui (D14.32)',
  'game.humanWave.inTurnHint':
    '{hex} vient à son tour : un emplacement déjà quitté, ou retrouvé, ne se quitte pas une seconde fois (D14.32)',
  'game.humanWave.inTurn': '{hex} vient à son tour (D14.32)',
  'game.humanWave.impulseOverTitle':
    'Impulsion {impulse} de la vague humaine terminée : tir défensif initial ?',
  'game.humanWave.panelText1':
    'Leur vague humaine vers {hex} : chaque unité de la vague fait une seule chose par impulsion.',
  'game.humanWave.panelText2':
    'À la fin de chaque impulsion, vous pouvez tirer sur les unités de la vague dans chaque emplacement où elles se trouvent, un emplacement à la fois (A25.23, D14.32).',
  'game.humanWave.callout':
    'Impulsion {impulse} de la vague humaine terminée · tir initial sur {at}',
  'game.humanWave.cardActive':
    'Vague humaine : 8 facteurs de mouvement par impulsion, moral +1, négligent ; ni cloué, ni test avant attaque contre un blindé, ni feu de l’action (A25.23)',
  'game.humanWave.cardTurn':
    'Vague humaine pendant ce tour de joueur : moral +1 sauf si démoralisé, négligent (A25.23)',
  'game.humanWave.cardRange':
    'Pion de portée : ne peut pas entrer dans un hexagone plus éloigné de l’alignement des hexagones de la vague humaine (A25.2321)',
  'game.movementEntries.minimumMove': {
    one: 'Mouvement minimum vers {hex} ({cost} facteurs de mouvement) : {units} finit cloué et épuisé (A4.134)',
    other:
      'Mouvement minimum vers {hex} ({cost} facteurs de mouvement) : {units} finissent cloués et épuisés (A4.134)',
  },
  'game.movementEntries.moveIntoMf': 'Entrer en {hex} · {cost} mouv.',
  'game.movementEntries.moveIntoMp': 'Entrer en {hex} · {cost} PM',
  'game.movementEntries.moveIntoHint':
    '{movers} entrent en {hex} (un clic sur l’hexagone fait de même)',
  'game.movementEntries.notEnoughMf':
    'Facteurs de mouvement insuffisants : coût double {cost} (A4.15)',
  'game.movementEntries.shellholeOgCost':
    'Entrer en {hex} (comme terrain découvert) · {cost} mouv.',
  'game.movementEntries.shellholeOgHint':
    'Entrer au coût du terrain découvert au lieu de celui des trous d’obus : dans l’hexagone, pour le reste de cette phase de mouvement, pas de modificateur de terrain de trous d’obus, et tir sur mouvement à découvert jusqu’à être cloué (B2.4, B1.13)',
  'game.movementEntries.ntc': 'Test normal',
  'game.movementEntries.ntcDrm': 'Test normal {drm}',
  'game.movementEntries.ntcDrmTerms': 'Test normal {drm} {terms}',
  'game.movementEntries.overrun': 'Écrasement de {smc} ({ntc} ; {cost} mouv.)',
  'game.movementEntries.overrunLeader':
    '{title} : le chef fait le test de tâche normal (valable pour tous)',
  'game.movementEntries.overrunLeaderHint':
    'Un seul test de tâche normal, fait par le chef, pour chaque pion de plusieurs hommes avec lui ; s’il échoue, aucun d’eux ne peut plus bouger ni agir pendant cette phase (A4.15, A10.1)',
  'game.movementEntries.overrunEach':
    '{title} : chaque groupe de combat fait son propre test de tâche normal',
  'game.movementEntries.overrunEachHint':
    'Chaque pion de plusieurs hommes fait son propre test de tâche normal, avec le modificateur du chef ; ceux qui échouent s’arrêtent sur place pour le reste de la phase (A4.15, A10.7)',
  'game.movementEntries.overrunHint':
    'D’abord un test de tâche normal ; s’il est réussi, l’entrée à coût double ; le pion d’un seul homme peut s’esquiver, sinon combat rapproché immédiat s’il reste (A4.15, A4.151, A4.152)',
  'game.movementEntries.doubleTime': 'Pas de charge maintenant (+1 mouv., épuisé)',
  'game.movementEntries.doubleTimeUnit': 'Pas de charge maintenant : {unit} (+1 mouv., épuisé)',
  'game.movementEntries.dashHint':
    'Traverser la route vers un hexagone de l’autre côté : choisissez l’hexagone d’arrivée (coût des deux hexagones affiché). Le tir initial hors artillerie contre la pile sur la route est un tir de zone, l’artillerie tire à +2 (cas J), pour chaque tireur pour qui aucune des deux extrémités n’est en terrain dégagé (A4.63)',
  'game.movementEntries.dashNone':
    'Aucun hexagone d’arrivée de l’autre côté de la route depuis ici (A4.63)',
  'game.movementEntries.dashBadge': 'Bond {cost} mouv.',
  'game.movementEntries.dashBadgeRoads': 'Bond {cost} mouv. · {roads} routes',
  'game.movementEntries.dashBadgeWays': 'Bond {cost} mouv. · {roads} chemins',
  'game.movementEntries.openGround':
    '{hex} est en terrain dégagé : les avantages du bond ne valent que contre les unités qui ne le voient pas (A4.63, A10.531)',
  'game.movementEntries.via': 'par {hex} · {cost} mouv.',
  'game.movementEntries.dashBypassLine':
    'son pas suivant ne peut être que {hex}, l’hexagone d’arrivée de son bond (A4.63)',
  'game.movementEntries.viaBypass': 'Contournement de {hex} par {along} · {cost} mouv.',
  'game.movementEntries.slips': '{smc} s’esquive (l’ATTAQUANT choisit l’hexagone)',
  'game.movementEntries.tpbf':
    'Tir à bout portant triple obligatoire (A8.312) : attaque immédiate par {required} des unités entrées en {hex} ; aucun autre tir initial tant qu’elle n’est pas faite',
  'game.describe.ammoHe': 'Explosif',
  'game.describe.ammoAp': 'Perforant',
  'game.describe.ammoHeat': 'Charge creuse',
  'game.describe.ammoApcr': 'Noyau dur',
  'game.describe.ammoApds': 'Sabot',
  'game.describe.ammoSmoke': 'Fumée',
  'game.describe.ammoWp': 'Phosphore',
  'game.describe.ammoCanister': 'Mitraille',
  'game.describe.clearSetDc': 'charge posée',
  'game.describe.rofCowered':
    'l’attaque a cédé à la panique (double original, sans chef pour la diriger) et son unité est marquée',
  'game.describe.rofPinned':
    'l’arme de soutien d’une unité clouée ne peut pas conserver sa cadence de tir',
  'game.describe.rofFpf': 'un tir final de protection ne conserve jamais la cadence de tir',
  'game.describe.rofFinal':
    'elle, ou l’unité qui la sert, porte le marqueur de tir final après un tir initial subséquent ou un tir final de protection : elle ne peut plus tirer ({rule})',
  'game.describe.rofFirstFired':
    'elle portait le marqueur de tir initial : son tir final est un tir de plus, sans cadence de tir (A8.41)',
  'game.describe.gunRofIntensive': 'un tir intensif ne conserve jamais la cadence de tir',
  'game.describe.gunRofPinned':
    'le canon d’un équipage cloué ne peut pas conserver sa cadence de tir',
  'game.describe.gunRofArea':
    'un tir sur le type de cible zone consomme toute la cadence de tir d’un canon (il peut encore faire un tir intensif)',
  'game.describe.manhandleRoll': 'Déplacement à bras de {gun} vers {hex}',
  'game.describe.modeFirst': 'Tir défensif initial',
  'game.describe.modeSubsequentFirst': 'Tir initial subséquent',
  'game.describe.modeFpf': 'Tir final de protection',
  'game.describe.modeFinal': 'Tir final',
  'game.describe.modeBounding': 'Tir après déplacement',
  'game.describe.hobBerserk': 'furieux',
  'game.describe.strengthCowered': 'colonne {from}, recul par panique jusqu’à la colonne {column}',
  'game.describe.strengthCowerFinal': ', tireurs sous marqueur de tir final',
  'game.describe.strengthGreen': '{unit} bleu, sans chef en bon ordre avec lui',
  'game.describe.strengthCowerOne': 'recul d’une colonne par panique',
  'game.describe.strengthCowerTwo': 'recul de deux colonnes par panique',
  'game.describe.strengthCowerMany': 'recul de {shift} colonnes par panique',
  'game.describe.strengthCowerTwoWhy':
    'recul de deux colonnes par panique (inexpérience : {units})',
  'game.describe.strengthCowerManyWhy':
    'recul de {shift} colonnes par panique (inexpérience : {units})',
  'game.describe.clearanceStart':
    'début du déblaiement ({what}) en {loc} par {units} : tâche exclusive, jet des deux dés à la fin de la phase de combat rapproché ({rule})',
  'game.describe.clearanceStartHazardous':
    'début du déblaiement ({what}) en {loc} par {units} : tâche exclusive, jet des deux dés à la fin de la phase de combat rapproché, mouvement hasardeux ({rule})',
  'game.describe.clearanceJoin':
    'participation de {units} au déblaiement ({what}) en {loc} : tâche exclusive, jet des deux dés à la fin de la phase de combat rapproché ({rule})',
  'game.describe.clearanceJoinHazardous':
    'participation de {units} au déblaiement ({what}) en {loc} : tâche exclusive, jet des deux dés à la fin de la phase de combat rapproché, mouvement hasardeux ({rule})',
  'game.describe.clearanceNoDr':
    'pas de jet de déblaiement aux deux dés ({what}) en {hex} : plus aucun pion de plusieurs hommes à l’ouvrage (B24.7)',
  'game.describe.clearanceDr':
    'Jet de déblaiement aux deux dés ({what}) en {hex} : {dice} ≤ 2 ? {result} ({rule}, B24.8)',
  'game.describe.clearanceDrCasualty':
    'Jet de déblaiement aux deux dés ({what}) en {hex} : {dice} ≤ 2 ? {result} ; un 12 original : réduction pour les déblayeurs ({rule}, B24.8)',
  'game.describe.clearanceYesTb': 'oui : un passage frayé',
  'game.describe.tbCleared':
    'chaque côté d’hexagone de {hex} est traversé par un passage frayé : les décombres et le passage frayé sont retirés (B24.71)',
  'game.describe.tbMinefield':
    'un passage frayé à travers le champ de mines en {hex} : entrée par ses côtés d’hexagone au double des facteurs ou points de mouvement, sans attaque, et sortie par ces côtés libre (B28.61)',
  'game.describe.tbMinefieldGone': 'les passages frayés en {hex} ont disparu (B24.74, B13.4211)',
  'game.describe.tbRubble':
    'un passage frayé à travers les décombres en {hex} : entrée par ses côtés d’hexagone au coût d’avant les décombres (B24.71)',
  'game.describe.tbRubbleGone':
    'les passages frayés en {hex} disparaissent sous la chute de décombres (B24.121)',
  'game.describe.roadblockToHit':
    'Pour toucher contre le barrage routier : final {final} contre {needed}',
  'game.describe.roadblockMissed': 'barrage routier {where} : {toHit}, raté (B29.5)',
  'game.describe.roadblockNoDr':
    'barrage routier {where} : {toHit}, pas de jet des deux dés sur la table des tirs d’infanterie : aucune élimination directe possible sur la colonne {column} (A14.1) (B29.5)',
  'game.describe.roadblockKia':
    'barrage routier {where} : {toHit}, jet des deux dés {dr} sur la table des tirs d’infanterie : élimination directe, retiré (B29.5)',
  'game.describe.roadblockNoKia':
    'barrage routier {where} : {toHit}, jet des deux dés {dr} sur la table des tirs d’infanterie : pas d’élimination directe (B29.5)',
  'game.describe.wireDrop': '{unit} laisse {sw} sur les barbelés pour passer dessous (B26.4)',
  'game.describe.fortGrown': 'le trou d’homme passe à {capacity}S (B27.12)',
  'game.describe.fireNtcPassed':
    '{unit}, test de tâche normal de mise à feu : jet des deux dés {dr} contre {target} : réussi (B25.11)',
  'game.describe.fireNtcFailed':
    '{unit}, test de tâche normal de mise à feu : jet des deux dés {dr} contre {target} : raté, pas de tentative (B25.11)',
  'game.describe.kindle':
    '{unit} tente de mettre le feu à {hex} : jet des deux dés {dice} contre le facteur de mise à feu {needed} : pas de feu',
  'game.describe.kindleFlame':
    '{unit} tente de mettre le feu à {hex} : jet des deux dés {dice} contre le facteur de mise à feu {needed} : des flammes',
  'game.describe.kindleDirected':
    '{unit} (sous la direction de {director}) tente de mettre le feu à {hex} : jet des deux dés {dice} contre le facteur de mise à feu {needed} : pas de feu',
  'game.describe.kindleDirectedFlame':
    '{unit} (sous la direction de {director}) tente de mettre le feu à {hex} : jet des deux dés {dice} contre le facteur de mise à feu {needed} : des flammes',
  'game.describe.sniperEffectBroken': 'démoralisé, moral désespéré (A10.62)',
  'game.describe.sniperEffectPinned': 'cloué',
  'game.describe.sniperEffectStun': 'son équipage exposé secoué (D5.34)',
  'game.describe.sniperEffectStunRecall': 'son équipage exposé secoué, véhicule rappelé (D5.34)',
  'game.describe.sniperEffectCrewPinned': 'son équipage intégré cloué (A14.33)',
  'game.describe.sniperAttackResult':
    'Attaque du tireur d’élite {side} (jet d’un dé : {dr}) sur {target} en {location} : {result}',
  'game.describe.sniperCheck':
    'Test de tireur d’élite {side} en {location} : jet des deux dés {dr} : {result} (A14.4)',
  'game.describe.sniperCheckBy':
    'Test de tireur d’élite {side} en {location} par {units} (désormais en tâche exclusive) : jet des deux dés {dr} : {result} (A14.4)',
  'game.describe.sniperCheckPinned': 'le tireur d’élite est cloué',
  'game.describe.sniperPinnedByCheck':
    'Tireur d’élite {side} cloué par le test de tireur d’élite {by} (A14.4) : plus d’attaque ni de repositionnement pendant ce tour de joueur',
  'game.describe.sniperPinnedByAttack':
    'Tireur d’élite {side} cloué par le tireur d’élite {by} (A14.31) : plus d’attaque ni de repositionnement pendant ce tour de joueur',
  'game.describe.sniperUnpinned': 'Le tireur d’élite {side} n’est plus cloué (A14.31)',
  'game.describe.sniperPinnedForfeit':
    'Numéro d’activation {total} : le tireur d’élite {side} est cloué et renonce à l’attaque (A14.31)',
  'game.describe.sniperEliminatedByCheck':
    'Tireur d’élite {side} éliminé par le test de tireur d’élite {by} : numéro d’activation désormais {san} (A14.4)',
  'game.describe.sniperEliminatedByCheckRemoved':
    'Tireur d’élite {side} éliminé par le test de tireur d’élite {by} : numéro d’activation désormais {san}, le pion est retiré : plus aucune attaque de tireur d’élite (A14.4, A14.1)',
  'game.describe.sniperEliminatedByAttack':
    'Tireur d’élite {side} éliminé par le tireur d’élite {by} : numéro d’activation désormais {san} (A14.4)',
  'game.describe.sniperEliminatedByAttackRemoved':
    'Tireur d’élite {side} éliminé par le tireur d’élite {by} : numéro d’activation désormais {san}, le pion est retiré : plus aucune attaque de tireur d’élite (A14.4, A14.1)',
  'game.describe.sniperDropped':
    'Numéro d’activation {total} : le pion du tireur d’élite {side} a été retiré, l’attaque demandée n’a donc pas lieu (A14.1)',
  'game.describe.attackFpPart': '{unit} : puissance de feu {base} → {fp}',
  'game.describe.attackFpPartWhy': '{unit} : puissance de feu {base} → {fp} ({why})',
  'game.describe.attackAreaConcealed': {
    one: 'contre l’unité dissimulée, tir de zone : puissance de feu {fp} → colonne {column}',
    other: 'contre les unités dissimulées, tir de zone : puissance de feu {fp} → colonne {column}',
  },
  'game.describe.attackAreaConcealedNoColumn': {
    one: 'contre l’unité dissimulée, tir de zone : puissance de feu {fp} → aucune colonne',
    other: 'contre les unités dissimulées, tir de zone : puissance de feu {fp} → aucune colonne',
  },
  'game.describe.attackAreaMgLong':
    'contre l’infanterie au-delà de 16 hexagones, tir de zone : puissance de feu {fp} → colonne {column}',
  'game.describe.attackAreaMgLongNoColumn':
    'contre l’infanterie au-delà de 16 hexagones, tir de zone : puissance de feu {fp} → aucune colonne',
  'game.describe.attackDetailFp': 'Puissance de feu : {mods}',
  'game.describe.attackDetailAreaFp': 'Puissance de feu en tir de zone : {mods}',
  'game.describe.attackDetailDrm': 'Modificateurs : {mods}',
  'game.describe.rowAreaFire': 'Tir de zone',
  'game.describe.rowDrmAll': 'Modificateurs communs',
  'game.describe.rowMol': 'Molotov',
  'game.describe.rowStrengthValue': 'Puissance {fp} → {strength}',
  'game.describe.rowDr': '2 dés : {dr}',
  'game.describe.rowAreaConcealed': {
    one: 'contre l’unité dissimulée : puissance {fp} → colonne {column}',
    other: 'contre les unités dissimulées : puissance {fp} → colonne {column}',
  },
  'game.describe.rowAreaConcealedNoColumn': {
    one: 'contre l’unité dissimulée : puissance {fp} → aucune colonne',
    other: 'contre les unités dissimulées : puissance {fp} → aucune colonne',
  },
  'game.describe.rowAreaMgLong':
    'contre l’infanterie au-delà de 16 hexagones ({rule}) : puissance {fp} → colonne {column}',
  'game.describe.rowAreaMgLongNoColumn':
    'contre l’infanterie au-delà de 16 hexagones ({rule}) : puissance {fp} → aucune colonne',
  'game.describe.setDcTitle': 'Charge posée → {where}',
  'game.describe.setDcText':
    'La charge posée explose en {where} : puissance de feu {fp} → {strength}{area}, jet des deux dés {dr}, modificateur {drm} (sans modificateur de terrain ; A23.71)',
  'game.describe.thrownDcTitle': '{thrower} → {hex} · charge lancée',
  'game.describe.thrownDcTitleOwn': '{thrower} → emplacement du lanceur {hex} · charge lancée',
  'game.describe.thrownDcText':
    'Charge lancée ({thrower}) sur {hex} : puissance de feu {fp} → {strength}{area}, jet des deux dés {dr}, modificateur {drm}',
  'game.describe.thrownDcTextOwn':
    'Charge lancée ({thrower}) sur l’emplacement du lanceur {hex} : puissance de feu {fp} → {strength}{area}, jet des deux dés {dr}, modificateur {drm}',
  'game.describe.residualFp': 'Puissance de feu résiduelle',
  'game.describe.attackWithMol': '{mode} avec un cocktail Molotov',
  'game.describe.molRollToKill': 'Jet des deux dés {dr} : le jet pour détruire du cocktail Molotov',
  'game.describe.molText':
    '{mode} avec un cocktail Molotov sur {target} en {hex} : jet des deux dés {dr}, le jet pour détruire ; pas d’attaque sur la table des tirs d’infanterie, aucune autre unité non blindée dans son emplacement (A22.612)',
  'game.describe.molThrows':
    '{unit} le lance : +4 de puissance de feu après toutes les modifications (A22.611)',
  'game.describe.firedByPair':
    '{first} et {second} comme un pion de plusieurs hommes non qualifié (A21.13) : facteur de panne -2, cadence de tir diminuée de un',
  'game.describe.attackPair':
    '{mode} ({first} et {second} comme un pion de plusieurs hommes non qualifié, A21.13)',
  'game.describe.attackText':
    '{kind} sur {hex} : puissance de feu {fp} → {strength}{area}, jet des deux dés {dr}, modificateur {drm}',
  'game.describe.attackFlameWp':
    'Jet de flammes aux deux dés du phosphore blanc en {loc} : {dice} contre le facteur de mise à feu {needed} : pas de feu (A24.32)',
  'game.describe.attackFlameWpFlame':
    'Jet de flammes aux deux dés du phosphore blanc en {loc} : {dice} contre le facteur de mise à feu {needed} : des flammes (A24.32)',
  'game.describe.attackFlame':
    'Tir {source} en {hex} : jet de flammes aux deux dés {dice} contre le facteur de mise à feu {needed} : pas de feu (B25.12, B25.13)',
  'game.describe.attackFlameFlame':
    'Tir {source} en {hex} : jet de flammes aux deux dés {dice} contre le facteur de mise à feu {needed} : des flammes (B25.12, B25.13)',
  'game.describe.fireBlaze':
    'INCENDIE en {loc} — entrée interdite ; ses unités doivent en sortir avant la fin de la prochaine phase de déroute ; fumée +3 (B25.2, B25.4)',
  'game.describe.fireBlazeRubble':
    'INCENDIE en {loc} : décombres en feu — entrée interdite ; ses unités doivent en sortir avant la fin de la prochaine phase de déroute ; fumée +3 (B25.2, B25.4)',
  'game.describe.fireBlazeScenario':
    'INCENDIE en {loc} (scénario) — entrée interdite ; ses unités doivent en sortir avant la fin de la prochaine phase de déroute ; fumée +3 (B25.2, B25.4)',
  'game.describe.smokeDriftCounter':
    'La fumée dérive sous le vent depuis le pion de fumée en {loc} : fumée dispersée (+{drm}) en {hexes} (A24.61)',
  'game.describe.smokeDriftBlaze':
    'La fumée dérive sous le vent depuis l’incendie en {loc} : fumée dispersée (+{drm}) en {hexes} (A24.61)',
  'game.describe.smokeDriftWpCounter':
    'Le phosphore blanc dérive sous le vent depuis le pion de fumée en {loc} : phosphore blanc dispersé (+{drm}) en {hexes} (A24.61)',
  'game.describe.smokeDriftWpBlaze':
    'Le phosphore blanc dérive sous le vent depuis l’incendie en {loc} : phosphore blanc dispersé (+{drm}) en {hexes} (A24.61)',
  'game.describe.driftGoneCounter':
    'La dérive issue du pion de fumée en {loc} est retirée de {hexes} : {why} (A24.61)',
  'game.describe.driftGoneBlaze':
    'La dérive issue de l’incendie en {loc} est retirée de {hexes} : {why} (A24.61)',
  'game.describe.blazeCheckBlaze':
    'Jet d’incendie aux deux dés pour les flammes en {loc} : {dice} contre le facteur de propagation {needed} : incendie (B25.151)',
  'game.describe.blazeCheckOut':
    'Jet d’incendie aux deux dés pour les flammes en {loc} : {dice} contre le facteur de propagation {needed} : les flammes s’éteignent (B25.151)',
  'game.describe.blazeCheckFlame':
    'Jet d’incendie aux deux dés pour les flammes en {loc} : {dice} contre le facteur de propagation {needed} : toujours des flammes (B25.151)',
  'game.describe.spreadGust':
    'Rafales : l’incendie en {from} se propage sous le vent vers {to} : des flammes (B25.651)',
  'game.describe.spreadGustFar':
    'Rafales : l’incendie en {from} se propage de deux hexagones sous le vent vers {to} : des flammes (B25.651)',
  'game.describe.spreadHeavy':
    'Vents forts : l’incendie en {from} se propage sous le vent vers {to} : des flammes (B25.63)',
  'game.describe.spread':
    'Propagation du feu de {from} vers {to} : jet des deux dés {dice} contre le facteur de propagation {needed} : pas de propagation (B25.6)',
  'game.describe.spreadFlame':
    'Propagation du feu de {from} vers {to} : jet des deux dés {dice} contre le facteur de propagation {needed} : des flammes (B25.6)',
  'game.describe.gustSelect': {
    one: 'Rafales : sélection aléatoire parmi {candidates} : {chosen} se propage de deux hexagones (B25.651)',
    other:
      'Rafales : sélection aléatoire parmi {candidates} : {chosen} se propagent de deux hexagones (B25.651)',
  },
  'game.describe.fireEliminated': 'Éliminés dans l’incendie en {loc} : {units} (B25.4)',
  'game.describe.fireEscapeBreak':
    '{unit} se démoralise volontairement pour sortir de l’incendie en déroute (B25.4)',
  'game.describe.fireEscapeMove': '{unit} sort de l’incendie vers {hex} (B25.4)',
  'game.describe.fireEscapeMoveInterdicted':
    '{unit} sort de l’incendie vers {hex}, sous le coup de l’interdiction (B25.4)',
  'game.describe.fireEscapeStay': '{unit} reste dans l’incendie (B25.4)',
  'game.describe.extinguishOut':
    'Lutte contre les flammes en {loc} par {units} (tâche exclusive) : jet de déblaiement aux deux dés {dice} : les flammes sont éteintes (B24.72)',
  'game.describe.extinguishHampered':
    'Lutte contre les flammes en {loc} par {units} (tâche exclusive) : jet de déblaiement aux deux dés {dice} : flammes contenues, pas d’incendie pendant ce tour de joueur (B24.72)',
  'game.describe.extinguishNoEffect':
    'Lutte contre les flammes en {loc} par {units} (tâche exclusive) : jet de déblaiement aux deux dés {dice} : aucun effet (B24.72)',
  'game.describe.extinguishLabor':
    'Lutte contre les flammes en {loc} par {units} (tâche exclusive) : jet de déblaiement aux deux dés {dice} : aucun effet ; travaux {labor} la prochaine fois (B24.72)',
  'game.describe.rubbleCheckCollapses':
    'Jet d’un dé de décombres pour {loc} : {dr} contre le résultat « {kia} élim. » : le bâtiment s’effondre (B24.11)',
  'game.describe.rubbleCheckStands':
    'Jet d’un dé de décombres pour {loc} : {dr} contre le résultat « {kia} élim. » : il tient (B24.11)',
  'game.describe.rubbleCheckStoneCollapses':
    'Jet d’un dé de décombres pour {loc} : {dr} +{drm} pierre contre le résultat « {kia} élim. » : le bâtiment s’effondre (B24.11)',
  'game.describe.rubbleCheckStoneStands':
    'Jet d’un dé de décombres pour {loc} : {dr} +{drm} pierre contre le résultat « {kia} élim. » : il tient (B24.11)',
  'game.describe.rubbleWholeDown':
    'Jet d’un dé d’effondrement de tout l’hexagone pour {hex} : {dr} : tout l’hexagone s’effondre (B24.11)',
  'game.describe.rubbleWholeStands':
    'Jet d’un dé d’effondrement de tout l’hexagone pour {hex} : {dr} : les niveaux inférieurs tiennent (B24.11)',
  'game.describe.rubbleByCollapse': '(le bâtiment en feu s’est effondré, B25.66)',
  'game.describe.rubbleByFalling': '(chute de décombres, B24.121)',
  'game.describe.rubbleFallsInto':
    'Jet des deux dés de chute de décombres depuis {hex} : dé coloré {colored}, dé blanc {white} : ils tombent par le côté d’hexagone {hexside} dans {to} (B24.12)',
  'game.describe.rubbleFallsOff':
    'Jet des deux dés de chute de décombres depuis {hex} : dé coloré {colored}, dé blanc {white} : ils tombent par le côté d’hexagone {hexside}, hors de la carte (B24.12)',
  'game.describe.rubbleStays':
    'Jet des deux dés de chute de décombres depuis {hex} : dé coloré {colored}, dé blanc {white} : ils restent sur place (B24.12)',
  'game.describe.rubbleCrushed':
    'Écrasés par la chute des décombres de {hex} : {units} (B24.11, B24.121)',
  'game.describe.rubbleBuried': 'Ensevelis sous les décombres de {hex} : {units} (B24.11, B24.121)',
  'game.describe.rubbleCollapse':
    'Effondrement : {chosen} (sélection aléatoire parmi {candidates}) (B25.66)',
  'game.describe.fireLaneHexGrain': 'l’alignement des hexagones',
  'game.describe.fireLaneAltGrainLeft': 'l’alignement alterné des hexagones de gauche',
  'game.describe.fireLaneAltGrainRight': 'l’alignement alterné des hexagones de droite',
  'game.describe.fireLaneFpIn': 'puissance de feu {fp} en {hex}',
  'game.describe.fireLanePlaced':
    'Ligne de tir rasant {lane} ({mg}) placée selon {grain} jusqu’à {end} : {locations} (A9.22)',
  'game.describe.fireLanePlacedGaps':
    'Ligne de tir rasant {lane} ({mg}) placée selon {grain} jusqu’à {end} : {locations} ; {gaps} hors de sa ligne de vue ou de sa portée (A9.22)',
  'game.describe.fireLaneCancelled': 'Ligne de tir rasant {lane} annulée : {reason} (A9.223)',
  'game.describe.fireLaneNone': 'Pas de ligne de tir rasant pour {mg} : {reason}',
  'game.describe.fireLaneMalfunction':
    'Ligne de tir rasant {lane} : panne de {mg} (jet original des deux dés {dr}, A9.223)',
  'game.describe.wreckBurning':
    '{vehicle} brûle : le jet pour détruire de {dr} vaut au plus la moitié du facteur de destruction final {limit} (C7.6)',
  'game.describe.wreckBurningFt':
    '{vehicle} brûle : le jet de destruction du lance-flammes, {dr}, est inférieur au facteur de destruction {limit} (C7.6)',
  'game.describe.wreckBurningFt2':
    '{vehicle} brûle : un jet original pour détruire de 2 au lance-flammes (C7.344)',
  'game.describe.wreckBurningMol':
    '{vehicle} brûle : le jet de destruction du cocktail Molotov, {dr}, est inférieur au facteur de destruction {limit} (A22.612)',
  'game.describe.wreckBurningArea':
    '{vehicle} brûle : le jet final {dr} est au plus la moitié du seuil de destruction {limit} (C1.55)',
  'game.describe.wreckBurningCc':
    '{vehicle} brûle : le jet de combat rapproché {dr} est au plus la moitié de la valeur de combat rapproché {limit} (A11.5)',
  'game.describe.wreckBurningMines':
    '{vehicle} brûle : une attaque de mines antichars à 4 élim. (B28.52)',
  'game.describe.wreckBurningVehicleLine':
    '{vehicle} brûle : le jet final {dr} est au plus la moitié du seuil de destruction {limit} (A7.308)',
  'game.describe.wreckBurningVehicleLineUnlikely':
    '{vehicle} brûle : un 1 au jet d’un dé de destruction improbable (A7.309)',
  'game.describe.towHooked':
    '{vehicle} attelle {gun} ({crew}) ; tous sont en tâche exclusive (C10.11)',
  'game.describe.towHookedLoad':
    '{vehicle} attelle {gun} et embarque {crew} ; tous sont en tâche exclusive (C10.11)',
  'game.describe.towHookFailed':
    '{vehicle} n’arrive pas à atteler {gun} : {crew} n’est plus adjacent, non cloué et en bon ordre (D5.43)',
  'game.describe.towHookFailedMany':
    '{vehicle} n’arrive pas à atteler {gun} : {crew} ne sont plus tous adjacents, non cloués et en bon ordre (D5.43)',
  'game.describe.porteeLoaded': '{crew} charge {gun} sur {vehicle} (C10.51)',
  'game.describe.porteeFailed':
    '{crew} n’arrive pas à (dé)charger {gun} : cloué ou démoralisé pendant sa phase de mouvement (C10.51)',
  'game.describe.vehicleReenterFailed':
    '{crew} n’arrive pas à entrer dans {vehicle} : cloué ou démoralisé pendant sa phase de mouvement (D5.42)',
  'game.describe.passengerForcedRout':
    '{unit}, démoralisé à bord du {vehicle} abandonné, fait sa déroute sous lui, en moral désespéré (D6.1)',
  'game.describe.passengerSurvived':
    '{unit} : jet de survie {dice} ≤ survie {cs} : sort sous l’épave de {vehicle} (D6.9)',
  'game.describe.passengerLost':
    '{unit} : jet de survie {dice} > survie {cs} : perdu avec {vehicle} (D6.9)',
  'game.describe.passengerNoSurvival':
    '{unit} est perdu avec {vehicle} : pas de jet de survie (D6.9)',
  'game.describe.vehicleLineKill':
    '{vehicle} sur la ligne ★ véhicule, puissance {column} : jet final {dr} < destruction {kill}, éliminé (A7.308)',
  'game.describe.vehicleLineBurning':
    '{vehicle} sur la ligne ★ véhicule, puissance {column} : jet final {dr} ≤ moitié de la destruction {kill}, une épave en feu (A7.308)',
  'game.describe.vehicleLineImmobilized':
    '{vehicle} sur la ligne ★ véhicule, puissance {column} : jet final {dr} = destruction {kill}, immobilisé (A7.308)',
  'game.describe.vehicleLineNone':
    '{vehicle} sur la ligne ★ véhicule, puissance {column} : jet final {dr} > destruction {kill}, sans effet (A7.308)',
  'game.describe.vehicleLineUnlikely': '(jet d’un dé de destruction improbable {dr}, A7.309)',
  'game.describe.unarmoredTkKill':
    'Coup {ammo} sur {vehicle} non blindé : jet pour détruire {dice} < {tk}, détruit (D6.71)',
  'game.describe.unarmoredTkImmobilized':
    'Coup {ammo} sur {vehicle} non blindé : jet pour détruire {dice} = {tk}, immobilisé (D6.71)',
  'game.describe.unarmoredTkMiss':
    'Coup {ammo} sur {vehicle} non blindé : jet pour détruire {dice} > {tk}, sans effet (D6.71, C7.311)',
  'game.describe.unarmoredTkDud':
    'Coup {ammo} sur {vehicle} non blindé : jet pour détruire {dice}, un raté (C7.35)',
  'game.describe.generalCollateral':
    'Attaque collatérale générale contre l’équipage et les passagers de {vehicle} : puissance {column}, jet de deux dés {dr} : {result} (D.8B)',
  'game.describe.specificCollateral':
    'Attaque collatérale spécifique contre l’équipage et les passagers de {vehicle} : puissance {column}, jet de deux dés {dr} : {result} (D.8A)',
  'game.describe.wreckBurningRedCs': '(chiffre de survie rouge : -1 aux dés)',
  'game.describe.crewSurvivalYes':
    '{vehicle} : jet de survie de l’équipage {dice} ≤ survie {cs} : son équipage survit, sous l’épave, en mouvement hasardeux (D5.6)',
  'game.describe.crewSurvivalNo':
    '{vehicle} : jet de survie de l’équipage {dice} > survie {cs} : son équipage est perdu (D5.6)',
  'game.describe.crewSurvivalNone':
    '{vehicle} : un chiffre de survie en minuscule ne donne à son équipage aucun jet de survie (D5.6)',
  'game.describe.immobTcPassed':
    '{vehicle} : test de tâche d’immobilisation {dice} contre {morale} : l’équipage reste (D5.5)',
  'game.describe.immobTcFailed':
    '{vehicle} : test de tâche d’immobilisation {dice} contre {morale} : l’équipage évacue sous le véhicule ; celui-ci est abandonné (D5.5)',
  'game.describe.immobTcWouldHave':
    'Un jet original de 5 aux deux dés l’aurait détruit ou mis en état de choc :',
  'game.describe.wreckSpreadFlame':
    '{vehicle} en feu propage le feu à {to} : jet de deux dés {dice} ≥ {needed}, une flamme (B25.6)',
  'game.describe.wreckSpreadNone':
    '{vehicle} en feu ne propage pas le feu à {to} : jet de deux dés {dice} < {needed} (B25.6)',
  'game.describe.wreckSpreadHeavy':
    'Vents violents : {vehicle} en feu propage le feu à {to}, une flamme (B25.63)',
  'game.describe.wreckSpreadGust':
    'Rafales : {vehicle} en feu propage le feu à {to}, une flamme (B25.651)',
  'game.describe.wreckBlazeGone':
    '{loc} est un incendie : l’épave en feu de {vehicle} est retirée (B25.14)',
  'game.describe.onceDrNmcConcealment':
    'chaque pion de plusieurs hommes en bon ordre non empilé avec un chef en bon ordre fait un test de moral normal',
  'game.describe.onceDrHaltedLeader':
    'le chef et toutes les unités empilées avec lui sont arrêtés pendant le tour de jeu {turn} : aucune action hormis la déroute ou le combat rapproché',
  'game.describe.onceDrSpent': 'aucun effet ; le jet d’un dé est consommé',
  'game.describe.onceDr': '{rule} : jet d’un dé {dr} (il faut < {turn}) — {outcome}',
  'game.describe.onceDrNmcLosesConcealment':
    'Test de moral normal de {unit} : jet des deux dés {dr} → {final} contre {morale} — raté : perd sa dissimulation',
  'game.describe.onceDrNmcFailed':
    'Test de moral normal de {unit} : jet des deux dés {dr} → {final} contre {morale} — raté (aucun effet)',
  'game.describe.onceDrNmcPassed':
    'Test de moral normal de {unit} : jet des deux dés {dr} → {final} contre {morale} — réussi',
  'game.describe.leaderReliefCheck':
    '{rule} : {leader} ({unit}) a raté son test de moral et est relevé de son commandement : cloué pour le reste de la partie ; {replacement} entre au tour {turn}',
  'game.describe.leaderReliefMc':
    '{rule} : {leader} ({unit}) a raté un test de moral et est relevé de son commandement : cloué pour le reste de la partie ; {replacement} entre au tour {turn}',
  'game.describe.reinforcementDelayed': {
    one: 'Le renfort {side} ne peut pas apparaître : aucun hexagone où se placer ; attendu au tour {turn}',
    other:
      'Les renforts {side} ne peuvent pas apparaître : aucun hexagone où se placer ; attendus au tour {turn}',
  },
  'game.describe.weatherBegins': 'Jet de météo aux deux dés {dr} : {sky} commence',
  'game.describe.weatherEnds': 'Jet de météo aux deux dés {dr} : {sky} cesse',
  'game.describe.weatherNoChange': 'Jet de météo aux deux dés {dr} : pas de changement',
  'game.describe.noLosTextDr':
    '{kind} sur {hex} depuis {from} : {why} — tir perdu pour {units} (jet des deux dés {dr} pour la panne et la cadence de tir)',
  'game.describe.noLosTextDrCowers':
    '{kind} sur {hex} depuis {from} : {why} — tir perdu pour {units} (jet des deux dés {dr} pour la panne et la cadence de tir, panique)',
  'game.describe.noLosObstructed':
    'Ligne de vue obstruée : un lance-flammes ne peut pas attaquer à longue portée à travers elle (A22.32)',
  'game.describe.noLosBlocked': 'pas de ligne de vue ({blockers})',
  'game.describe.noDrText':
    '{kind} sur {hex} : puissance de feu {fp} → colonne {column}, modificateur {drm} : pas de jet des deux dés, car même le meilleur jet ne pourrait y donner aucun résultat (A14.1)',
  'game.describe.noDrTextNoColumn':
    '{kind} sur {hex} : puissance de feu {fp} → aucune colonne, modificateur {drm} : pas de jet des deux dés, car même le meilleur jet ne pourrait y donner aucun résultat (A14.1)',
  'game.describe.resultConcealed': '? (dissimulé) : {result} (jet final des deux dés {dr})',
  'game.describe.resultLine': '{unit} : {result} (jet final des deux dés {dr})',
  'game.describe.resultLineOwn': '{unit} : {result} (jet final des deux dés {dr} : {own})',
  'game.describe.resultLineNoCheck':
    '{unit} : {result} (jet final des deux dés {dr}) — aucun effet : déjà cloué ou démoralisé (un test de fixation n’affecte que les unités ni démoralisées ni clouées)',
  'game.describe.resultLineOwnNoCheck':
    '{unit} : {result} (jet final des deux dés {dr} : {own}) — aucun effet : déjà cloué ou démoralisé (un test de fixation n’affecte que les unités ni démoralisées ni clouées)',
  'game.describe.resultRow': '{unit} : jet final des deux dés {dr}',
  'game.describe.resultRowNoCheck': 'aucun effet (déjà cloué ou démoralisé)',
  'game.describe.dmPlaced':
    '{units} : en moral désespéré (l’attaque pouvait infliger un test de moral normal)',
  'game.describe.rofKept':
    '{sw} conserve sa cadence de tir (jet du dé coloré {dr} ≤ {rof}) : elle peut tirer à nouveau pendant cette phase',
  'game.describe.rofLostExceeded': '{sw} perd sa cadence de tir : jet du dé coloré {dr} > {rof}',
  'game.describe.rofLost': '{sw} perd sa cadence de tir : {why}',
  'game.describe.residualOutside': {
    one: '−{count} colonne pour un modificateur de +{count} venu de l’extérieur de l’hexagone',
    other: '−{count} colonnes pour un modificateur de +{count} venu de l’extérieur de l’hexagone',
  },
  'game.describe.residualAirBurst': {
    one: '+{count} colonne (déflagration aérienne)',
    other: '+{count} colonnes (déflagration aérienne)',
  },
  'game.describe.residualLeft': 'Puissance de feu résiduelle {fp} laissée en {hex}',
  'game.describe.residualLeftWhy': 'Puissance de feu résiduelle {fp} laissée en {hex} ({why})',
  'game.describe.rofDeclined':
    '{sw} renonce à sa cadence de tir : puissance de feu résiduelle {fp} laissée en {hex}',
  'game.describe.vehicleStatusStun': '{vehicle} est secoué et rappelé ({by})',
  'game.describe.vehicleStatusBu': '{vehicle} passe en équipage protégé ({by})',
  'game.describe.vehicleCheckPasses':
    '{check} de l’équipage de {vehicle} (moral {morale}) : jet des deux dés {dr} → réussi',
  'game.describe.vehicleCheckFails':
    '{check} de l’équipage de {vehicle} (moral {morale}) : jet des deux dés {dr} → raté',
  'game.describe.collateralAttack':
    'Attaque collatérale sur l’équipage de {target} : colonne {column}, jet des deux dés {dr} +{drm} exposé → {result}',
  'game.describe.areaHitKill':
    '{vehicle} subit un coup au but ({location}) du type de cible zone : détruit',
  'game.describe.areaHitShock':
    '{vehicle} subit un coup au but ({location}) du type de cible zone : choc',
  'game.describe.areaHitImmobilized':
    '{vehicle} subit un coup au but ({location}) du type de cible zone : immobilisé',
  'game.describe.areaHitNone':
    '{vehicle} subit un coup au but ({location}) du type de cible zone : aucun effet sur le blindé',
  'game.describe.areaHitSpared':
    '{vehicle} subit un coup au but ({location}) du type de cible zone : {reason}',
  'game.describe.hdHullHitTrench':
    'coup au but en caisse sur {target} : aucun effet, il est en défilement de caisse dans la tranchée (B27.52, D4.2)',
  'game.describe.hdHullHitRoadblock':
    'coup au but en caisse sur {target} : aucun effet, il est en défilement de caisse derrière le barrage routier (B9.36, D4.2)',
  'game.describe.caseGImmobilized':
    '{target} : coup sur la caisse, immobilisé par la tentative d’immobilisation délibérée (C5.72)',
  'game.describe.caseGTurret':
    '{target} : coup sur la tourelle, sans effet sur une tentative d’immobilisation délibérée (C5.72)',
  'game.describe.boreSightSet': '{weapon} fait un pointage préréglé sur {loc} (C6.42)',
  'game.describe.boreSightCleared': '{weapon} : pointage préréglé effacé',
  'game.describe.bombardArea':
    'Bombardement par le camp {side} : {area} désignée, {count} hexagones (C1.81)',
  'game.describe.bombardSpared':
    'Bombardement : les six jets d’un dé sont {dr} (finals {finals}) ; rangées {coords} épargnées ({spared} hexagones), {attacked} hexagones bombardés (C1.81)',
  'game.describe.bombardCheck':
    'Test de moral normal de bombardement : {what} en {hex}, jet de deux dés {dr} contre {ml} : {outcome} (C1.82)',
  'game.describe.shellholeFfe':
    'Trous d’obus en {hex} : une élimination directe originale d’un tir d’efficacité explosif de 150+mm (B2.1)',
  'game.describe.boreSightDone': 'Pointage préréglé noté ({side}, C6.42)',
  'game.describe.boreSightRevealed':
    '{weapon} avait fait un pointage préréglé sur {loc} : cas M -2 (C6.4)',
  'game.describe.boreSightLost': '{weapon} : pointage préréglé perdu, {reason} (C6.43)',
  'game.describe.hdChosenTem':
    '{vehicle} : le modificateur de terrain de l’hexagone est retenu à la place du défilement de caisse pour ce tir (B9.36, D4.2)',
  'game.describe.gunDuelVehicle':
    'Duel de canons (C2.2401) : {vehicle} répond à {weapon} ; modificateurs de duel {vDrm} contre {dDrm} : {vehicle} tire en premier',
  'game.describe.gunDuelDefender':
    'Duel de canons (C2.2401) : {vehicle} répond à {weapon} ; modificateurs de duel {vDrm} contre {dDrm} : {weapon} tire en premier',
  'game.describe.gunDuelDrOffVehicle':
    'Duel de canons (C2.2401) : {vehicle} répond à {weapon} ; modificateurs de duel égaux ({vDrm}), jet final pour toucher {vFinal} contre {dFinal} : {vehicle} tire en premier',
  'game.describe.gunDuelDrOffDefender':
    'Duel de canons (C2.2401) : {vehicle} répond à {weapon} ; modificateurs de duel égaux ({vDrm}), jet final pour toucher {vFinal} contre {dFinal} : {weapon} tire en premier',
  'game.describe.gunDuelSimultaneous':
    'Duel de canons (C2.2401) : {vehicle} répond à {weapon} ; modificateurs de duel égaux ({vDrm}) et jets finals pour toucher égaux ({vFinal}) : les deux tirs sont simultanés',
  'game.describe.gunDuelBffDefender':
    'Duel de canons (C5.33) : {weapon} répond au tir après déplacement de {vehicle} ; modificateurs de duel {dDrm} contre {vDrm} : {weapon} tire en premier',
  'game.describe.gunDuelBffDrOffVehicle':
    'Duel de canons (C5.33) : {weapon} répond au tir après déplacement de {vehicle} ; modificateurs de duel égaux ({vDrm}), jet final {dFinal} contre {vFinal} : {vehicle} tire en premier',
  'game.describe.gunDuelBffDrOffDefender':
    'Duel de canons (C5.33) : {weapon} répond au tir après déplacement de {vehicle} ; modificateurs de duel égaux ({vDrm}), jet final {dFinal} contre {vFinal} : {weapon} tire en premier',
  'game.describe.gunDuelBffSimultaneous':
    'Duel de canons (C5.33) : {weapon} répond au tir après déplacement de {vehicle} ; modificateurs de duel égaux ({vDrm}) et jets finals égaux ({vFinal}) : les deux tirs sont simultanés',
  'game.describe.gunDuelVoidVehicle':
    'Le tir en duel de canons de {vehicle} est annulé : il ne peut plus tirer (C2.2401)',
  'game.describe.hdChosenHullDown': '{vehicle} : en défilement de caisse pour ce tir (B9.36, D4.2)',
  'game.describe.rclBackblast':
    'Souffle arrière de {weapon} en {zone} : personne n’y est touché (C12.3, C12.31)',
  'game.describe.rclBackblastTi':
    'Souffle arrière de {weapon} en {zone} : {units} en tâche exclusive pour le reste du tour de joueur (C12.31)',
  'game.describe.rclFlame':
    'Souffle arrière du canon sans recul en {hex} : jet de flamme aux deux dés {dice} contre seuil d’inflammation {needed} : pas de feu (C12.4)',
  'game.describe.rclFlameFlame':
    'Souffle arrière du canon sans recul en {hex} : jet de flamme aux deux dés {dice} contre seuil d’inflammation {needed} : une flamme (C12.4)',
  'game.describe.manhandleTi':
    '{units} : tâche exclusive pour le reste du tour de joueur, la poussée est terminée (C10.3, A4.8)',
  'game.describe.vehicleRecuperationShockRecovers':
    '{vehicle} : jet d’un dé {dr} de rétablissement après choc : se rétablit',
  'game.describe.vehicleRecuperationShockUk':
    '{vehicle} : jet d’un dé {dr} de rétablissement après choc : passe en destruction non confirmée',
  'game.describe.vehicleRecuperationShockWreck':
    '{vehicle} : jet d’un dé {dr} de rétablissement après choc : devient une épave',
  'game.describe.vehicleRecuperationUkRecovers':
    '{vehicle} : jet d’un dé {dr} de rétablissement après destruction non confirmée : se rétablit',
  'game.describe.vehicleRecuperationUkUk':
    '{vehicle} : jet d’un dé {dr} de rétablissement après destruction non confirmée : reste en destruction non confirmée',
  'game.describe.vehicleRecuperationUkWreck':
    '{vehicle} : jet d’un dé {dr} de rétablissement après destruction non confirmée : devient une épave',
  'game.describe.vehicleSmokePlaced':
    '{vehicle}, fumée {dispenser} : jet des deux dés {dr} → fumée dispersée en {hex}',
  'game.describe.vehicleSmokeNone':
    '{vehicle}, fumée {dispenser} : jet des deux dés {dr} → pas de fumée',
  'game.describe.vehicleMotionAttemptSucceeds':
    '{vehicle}, tentative de passage en mouvement : jet d’un dé {dr} contre {mp} PM dans sa ligne de vue → en mouvement',
  'game.describe.vehicleMotionAttemptFails':
    '{vehicle}, tentative de passage en mouvement : jet d’un dé {dr} contre {mp} PM dans sa ligne de vue → échec',
  'game.describe.vehicleMoveOnInMotion':
    '{vehicle} poursuit en mouvement (pas de point de mouvement de démarrage)',
  'game.describe.vehicleMoveStart': '{vehicle} démarre ({mp} PM)',
  'game.describe.vehicleMoveRestart': '{vehicle} redémarre (1 PM)',
  'game.describe.vehicleMoveStopMp': '{vehicle} s’arrête (1 PM)',
  'game.describe.vehicleMoveDelay': '{vehicle} temporise ({mp} PM)',
  'game.describe.vehicleMoveTurn': {
    one: '{vehicle} pivote sa caisse de {count} sommet d’hexagone ({mp} PM)',
    other: '{vehicle} pivote sa caisse de {count} sommets d’hexagone ({mp} PM)',
  },
  'game.describe.vehicleMoveEndInMotion': '{vehicle} termine son déplacement en mouvement',
  'game.describe.vehicleMotionTurnHull': {
    one: '{vehicle} pivote sa caisse de {count} sommet d’hexagone en mouvement (gratuit)',
    other: '{vehicle} pivote sa caisse de {count} sommets d’hexagone en mouvement (gratuit)',
  },
  'game.describe.vehicleMotionTurnTurret': '{vehicle} oriente sa tourelle (en mouvement)',
  'game.describe.vehicleReliabilityRuns':
    '{vehicle} : jet des deux dés {dr} de fiabilité mécanique : fonctionne',
  'game.describe.vehicleReliabilityStalls':
    '{vehicle} : jet des deux dés {dr} de fiabilité mécanique : cale, {wasted} PM perdus (note M des véhicules russes)',
  'game.describe.vehicleReliabilityBreaksDown':
    '{vehicle} : jet des deux dés {dr} de fiabilité mécanique : tombe en panne : immobilisé',
  'game.describe.ssrReinforcements':
    '{rule} : jet d’un dé {dr} de renforts {side} → {n}× {what} entrent ce tour',
  'game.describe.ssrEntryOrderDr': '{rule} : jet d’un dé {dr} d’ordre d’entrée {side} → {turns}',
  'game.describe.ssrEntryLosses': {
    one: '{rule} : jet d’un dé {dr} de pertes de {group} → {count}× {from} devient {to}',
    other: '{rule} : jet d’un dé {dr} de pertes de {group} → {count}× {from} deviennent {to}',
  },
  'game.describe.ssrForceChart': '{rule} : {chart} {side}, jet d’un dé {dr} → {units}',
  'game.describe.ssrForceChartVp':
    '{rule} : {chart} {side}, jet d’un dé {dr} → {units} ; {vp} points de victoire pour gagner',
  'game.describe.ssrScatter':
    '{rule} : hexagones de rendez-vous {side} choisis : {groups} ({stacks})',
  'game.describe.ssrScatterLandedOff':
    '{rule} : pile {label} ({units}) — dé coloré {colored} ({direction}), dé blanc {white} → {hex} (hors de la carte : sur l’hexagone de bord le plus proche, unités clouées et épuisées)',
  'game.describe.ssrEntryHex': 'Hexagone d’entrée {side} : {forces}, {label}',
  'game.describe.ssrLengthRevealedRemoved':
    '{rule} : la partie dure {length} tours — cartes en jeu : {boards} · retirés de l’ordre de bataille {side} : {units}',
  'game.describe.ssrReinforcementTable':
    '{rule} : table des renforts {side}, jet d’un dé {dr} → {units}',
  'game.describe.ssrReinforcementTableNothing':
    '{rule} : table des renforts {side}, jet d’un dé {dr} → rien',
  'game.describe.ssrEntryGroupsPicked':
    '{rule} : groupes, tours et hexagones d’entrée choisis en secret par {side}',
  'game.describe.ssrLeaderPtcPinned':
    '{rule} : test de fixation +1 de {unit} : jet des deux dés {dr} {drm} → {final} contre {morale} — cloué pour ce tour de joueur',
  'game.describe.ssrLeaderPtcPassed':
    '{rule} : test de fixation +1 de {unit} : jet des deux dés {dr} {drm} → {final} contre {morale} — réussi',
  'game.describe.fortFoxholeDug': '{side} : trou d’homme 1S creusé en {hex} (B27.11)',
  'game.describe.fortPlacedOwn': 'Placés par {side} : {counters} (règle spéciale de scénario)',
  'game.describe.fortPlaced': {
    one: '{side} : {count} pion de fortification placé (règle spéciale de scénario)',
    other: '{side} : {count} pions de fortification placés (règle spéciale de scénario)',
  },
  'game.describe.fortPlacedShown': {
    one: '{side} : {count} pion de fortification placé (règle spéciale de scénario) : {counters}',
    other:
      '{side} : {count} pions de fortification placés (règle spéciale de scénario) : {counters}',
  },
  'game.describe.fortPlacedSecret': {
    one: '{side} : {count} pion de fortification placé (règle spéciale de scénario) ; caché ou noté : {secret}',
    other:
      '{side} : {count} pions de fortification placés (règle spéciale de scénario) ; cachés ou notés : {secret}',
  },
  'game.describe.fortPlacedShownSecret': {
    one: '{side} : {count} pion de fortification placé (règle spéciale de scénario) : {counters} ; caché ou noté : {secret}',
    other:
      '{side} : {count} pions de fortification placés (règle spéciale de scénario) : {counters} ; cachés ou notés : {secret}',
  },
  'game.describe.pillboxKnownSmoke':
    'Casemate en {hex} : une fumée placée depuis l’intérieur rend son contenu connu de l’ennemi situé à 16 hexagones ou moins qui a une ligne de vue vers elle (B30.7)',
  'game.describe.pillboxKnownAttack':
    'Casemate en {hex} : une attaque faite depuis l’intérieur rend son contenu connu de l’ennemi situé à 16 hexagones ou moins qui a une ligne de vue vers elle (B30.7)',
  'game.describe.fortRevealedByLos': 'une unité ennemie en bon ordre dans la ligne de vue',
  'game.describe.fortRevealedByTem': 'la revendication de son modificateur de terrain',
  'game.describe.fortRevealedByConcealment': 'la perte de dissimulation d’une unité qui s’y trouve',
  'game.describe.fortRevealedByGrown':
    'un nouveau trou d’homme creusé là, qui remplace son pion (B27.12)',
  'game.describe.fortRevealedByRout':
    'une unité en déroute qui y entre, hors de portée de l’interdiction (B27.41)',
  'game.describe.fortRevealedBySniper':
    'son propriétaire, pour la cible de remplacement d’un tireur d’élite ennemi (A14.21)',
  'game.describe.fortRevealedByStrengthHidden':
    'une attaque du champ de mines dont le résultat devait être vérifié : sa force est dévoilée (B28.41)',
  'game.describe.fortRevealedByStrength': 'le dévoilement de sa force (B28.41, B28.53)',
  'game.describe.fortRevealedByMineAttack':
    'son attaque contre une unité qui entre ou qui sort : un pion de champ de mines connu, force cachée (B28.1, B28.48)',
  'game.describe.fortRevealedByDummyFound':
    'l’entrée d’une unité : un hexagone non miné de la ceinture, marqué d’un leurre (B28.47)',
  'game.describe.fortRevealed': '{kind} en {hex} : révélation par {how} (A12.33)',
  'game.describe.fortDummiesExtra': {
    one: '{side} : jet d’un dé {dr} secret de champ de mines leurre — {count} pion leurre de plus (B28.47)',
    other:
      '{side} : jet d’un dé {dr} secret de champ de mines leurre — {count} pions leurres de plus (B28.47)',
  },
  'game.describe.fortDummiesNone':
    '{side} : jet d’un dé {dr} secret de champ de mines leurre — aucun de plus (B28.47)',
  'game.describe.fortifiedLocation': '{location} est un emplacement de bâtiment fortifié',
  'game.describe.fortifiedRevealedSniper':
    '{what} (modificateur de terrain +1) : révélation par son propriétaire, pour la cible de remplacement d’un tireur d’élite ennemi (A14.21)',
  'game.describe.fortifiedRevealedFire':
    '{what} (modificateur de terrain +1) : révélation par un tir sur {hex}',
  'game.describe.fortifiedRevealedAttempt':
    '{what} (modificateur de terrain +1) : révélation par une unité qui tente d’entrer en {hex}',
  'game.describe.fortifiedRevealedEntry':
    '{what} (modificateur de terrain +1) : révélation par une unité qui entre en {hex}',
  'game.describe.checkFpf':
    'Test de moral normal du tir final de protection pour le tireur {unit} : jet original des deux dés {dr} → {final} contre {vs} — {outcome}',
  'game.describe.checkLine':
    '{check} {unit} : jet des deux dés {dr} → {final} contre {vs} — {outcome}',
  'game.describe.checkLineReversed':
    '{check} {unit} : jet des deux dés {dr} {mod} commandement inversé → {final} contre {vs} — {outcome}',
  'game.describe.checkRowFpf': 'Moral normal (tir protect.)',
  'game.describe.checkRowFpfValue': '{unit} : 2 dés, jet original {dr} → {final} contre {vs}',
  'game.describe.checkRowValue': '{unit} : 2 dés {dr} → {final} contre {vs}',
  'game.describe.checkRowReason': '{unit} ({reason}) : 2 dés {dr} → {final} contre {vs}',
  'game.describe.checkRowReasonReversed':
    '{unit} ({reason}) : 2 dés {dr} {mod} commandement inversé → {final} contre {vs}',
  'game.describe.routNoInterdictionLowCrawl': 'pas d’interdiction (en rampant)',
  'game.describe.routNoInterdictionNotOpen': 'pas d’interdiction (pas en terrain dégagé)',
  'game.describe.routNoInterdictionEntrenched':
    'pas d’interdiction (dans le retranchement, B27.41)',
  'game.describe.routNoInterdictionNoEnemy':
    'pas d’interdiction (aucun ennemi capable d’interdire)',
  'game.describe.routLowCrawl': 'Déroute en rampant : {unit} vers {hex} · {why}',
  'game.describe.routRefigured': 'Destination recalculée depuis {hex} (A10.51)',
  'game.describe.routRefiguredAdjacent':
    'Destination recalculée depuis {hex} : {hex} est ADJACENT à {unit} (A10.51)',
  'game.describe.routRefiguredInView':
    'Destination recalculée depuis {hex} : {unit} est désormais en vue (A10.51)',
  'game.describe.czMoved':
    'un leurre s’est déplacé à découvert sous les yeux d’un ennemi en bon ordre (A12.11)',
  'game.describe.czOpen': 'un leurre en terrain dégagé dans la ligne de vue ennemie (A12.11)',
  'game.describe.acqLostOwnFp':
    '{unit} perd son pion de cible acquise (son détenteur a tiré avec sa propre puissance de feu, {rule})',
  'game.describe.repairMa': 'Arm. princ.',
  'game.describe.repairMg': 'Mitrailleuse',
  'game.describe.repairRepaired': '{vehicle} répare {weapon} (jet d’un dé {dr} de réparation)',
  'game.describe.repairDisabled':
    '{weapon} de {vehicle} : hors service définitivement (jet d’un dé {dr} de réparation)',
  'game.describe.repairRecalled':
    '{weapon} de {vehicle} : hors service définitivement (rappel) (jet d’un dé {dr} de réparation)',
  'game.describe.repairNone':
    '{weapon} de {vehicle} : toujours en panne (jet d’un dé {dr} de réparation)',
  'game.describe.repairOther': '{weapon} de {vehicle} : {result} (jet d’un dé {dr} de réparation)',
  'game.describe.ccAmbushBy': 'Jet d’un dé d’embuscade en {hex} : {rolls} → embuscade {side}',
  'game.describe.ccAmbushNone': 'Jet d’un dé d’embuscade en {hex} : {rolls} → pas d’embuscade',
  'game.describe.ccNoAttack': 'Combat rapproché en {location} ({side}) : aucune attaque déclarée',
  'game.describe.ccAttack':
    'Combat rapproché en {location} ({side}) : {odds}, jet des deux dés {dr} contre le facteur de destruction {kill} — {result}',
  'game.describe.ccAttackChart':
    'Combat rapproché en {location} ({side}) : {odds}, jet des deux dés {dr} contre le facteur de destruction {kill} ({chart}) — {result}',
  'game.describe.ccAttackStrength':
    'Combat rapproché en {location} ({side}) : {attack} contre {defense} → {odds}, jet des deux dés {dr} contre le facteur de destruction {kill} — {result}',
  'game.describe.ccAttackStrengthChart':
    'Combat rapproché en {location} ({side}) : {attack} contre {defense} → {odds}, jet des deux dés {dr} contre le facteur de destruction {kill} ({chart}) — {result}',
  'game.describe.randomSelection':
    '{what}, sélection aléatoire (jet d’un dé le plus haut) : {rounds}',
  'game.describe.randomSelectionPicked':
    '{what}, sélection aléatoire (jet d’un dé le plus haut) : {rounds} → {picked}',
  'game.describe.interdictionPinned': 'cloué : la déroute s’arrête ici',
  'game.describe.interdiction':
    'Interdiction : {unit} — test de moral normal, jet des deux dés {dr} → {outcome}',
  'game.describe.interdictionMorale':
    'Interdiction : {unit} — test de moral normal, jet des deux dés {dr} contre le moral côté démoralisé {morale} → {outcome}',
  'game.describe.interdictionEntering':
    'Interdiction : {unit} entrant en {hex} — test de moral normal, jet des deux dés {dr} → {outcome}',
  'game.describe.interdictionEnteringMorale':
    'Interdiction : {unit} entrant en {hex} — test de moral normal, jet des deux dés {dr} contre le moral côté démoralisé {morale} → {outcome}',
  'game.describe.entryDrEnters':
    '{force} : jet d’un dé {dr} d’entrée (il faut {need}) → entre ce tour',
  'game.describe.entryDrNotEnters':
    '{force} : jet d’un dé {dr} d’entrée (il faut {need}) → n’entre pas ce tour',
  'game.describe.grenadesSmokeUnseen':
    'Grenades fumigènes d’une unité hors de vue en {location} : jet d’un dé {dr}',
  'game.describe.grenadesWpUnseen':
    'Grenades au phosphore blanc d’une unité hors de vue en {location} : jet d’un dé {dr}',
  'game.describe.grenadesSmokePlaced':
    'Grenades fumigènes de {unit} en {location} : jet d’un dé {dr} (il faut ≤ {need}) → fumée placée',
  'game.describe.grenadesSmokeNone':
    'Grenades fumigènes de {unit} en {location} : jet d’un dé {dr} (il faut ≤ {need}) → pas de fumée',
  'game.describe.grenadesWpPlaced':
    'Grenades au phosphore blanc de {unit} en {location} : jet d’un dé {dr} (il faut ≤ {need}) → phosphore blanc placé (+1)',
  'game.describe.grenadesWpNone':
    'Grenades au phosphore blanc de {unit} en {location} : jet d’un dé {dr} (il faut ≤ {need}) → pas de phosphore blanc',
  'game.describe.grenadeUpSmoke':
    'Nouveau jet d’un dé {dr} (1–3 pour la placer plus haut) : la fumée va en {location} (A24.1)',
  'game.describe.grenadeBackSmoke':
    'Nouveau jet d’un dé {dr} (1–3 pour la placer plus haut) : la fumée retombe dans son propre emplacement, {location} (A24.1)',
  'game.describe.grenadeUpWp':
    'Nouveau jet d’un dé {dr} (1–3 pour le placer plus haut) : le phosphore blanc va en {location} (A24.1)',
  'game.describe.grenadeBackWp':
    'Nouveau jet d’un dé {dr} (1–3 pour le placer plus haut) : le phosphore blanc retombe dans son propre emplacement, {location} (A24.1)',
  'game.describe.woundSeverityDr': 'Gravité de blessure : jet d’un dé {dr} ({cause})',
  'game.describe.woundSeveritySniper': 'Gravité de blessure : jet d’un dé {dr} ({cause})',
  'game.describe.rollDr': '{label} : jet de deux dés {dr}',
  'game.describe.rollDrSmall': '{label} : jet d’un dé {dice}',
  'game.describe.replacedRally':
    'Ralliement raté sous un chef japonais (SK4 8.1.7) : {unit} devient {counter}',
  'game.describe.elrReplaced':
    'Niveau d’expérience : {unit} devient {counter} (raté de {failedBy}, niveau d’expérience {elr})',
  'game.describe.leaderCreated': 'Création de chef pour {unit} : jet d’un dé {dr} — {leader} créé',
  'game.describe.leaderNotCreatedWhy':
    'Création de chef pour {unit} : jet d’un dé {dr} — pas de chef : {why}',
  'game.describe.leaderNotCreated': 'Création de chef pour {unit} : jet d’un dé {dr} — pas de chef',
  'game.describe.fortifiedLocations':
    'Emplacements fortifiés par {side} : {locations} (règle spéciale de scénario)',
  'game.describe.fortifiedLocationsSecret': {
    one: '{side} : {count} emplacement de bâtiment fortifié désigné en secret (règle spéciale de scénario)',
    other:
      '{side} : {count} emplacements de bâtiment fortifié désignés en secret (règle spéciale de scénario)',
  },
  'game.describe.fortifiedBuildings':
    '{side} : bâtiment fortifié {buildings} (règle spéciale de scénario)',
  'game.describe.fortifiedBuildingsSecret': {
    one: '{side} : {count} bâtiment fortifié désigné en secret (règle spéciale de scénario)',
    other: '{side} : {count} bâtiments fortifiés désignés en secret (règle spéciale de scénario)',
  },
  'game.describe.wireBypassRefused':
    'Barbelés en {wire} : contournement de {hex} impossible pour {units} (B26.44) ; rien n’est dépensé et le mouvement continue',
  'game.describe.wireVehicleRefused':
    '{vehicle} trouve des barbelés en {hex} : rien n’est dépensé, et y entrer coûte ses points de mouvement de barbelés et un test d’enlisement (B26.43)',
  'game.describe.entVehicleDitch':
    '{vehicle} trouve un fossé antichar en {hex} : aucun véhicule ne peut y entrer (B27.56) ; rien n’est dépensé',
  'game.describe.entVehicleFoxhole':
    '{vehicle} trouve un trou d’homme en {hex} : entrer dans son hexagone coûte 2 points de mouvement de plus à une voiture blindée (B27.43) ; rien n’est dépensé',
  'game.describe.entVehicleTrench':
    '{vehicle} trouve une tranchée en {hex} : aucun véhicule à roues ni semi-chenillé ne peut entrer dans son hexagone (B27.55) ; rien n’est dépensé',
  'game.describe.fortifiedGunRefused':
    '{units} : impossible de pousser le canon dans {where}, emplacement de bâtiment fortifié (B23.93) ; les facteurs de mouvement sont dépensés sur place et le mouvement est terminé',
  'game.describe.fortifiedAdvanceRefused':
    '{where} est un emplacement de bâtiment fortifié tenu par un groupe de combat en bon ordre non cloué : {units} reste sur place et perd sa progression (B23.922)',
  'game.describe.fortifiedMoveRefused':
    '{where} est un emplacement de bâtiment fortifié tenu par un groupe de combat en bon ordre non cloué : {units} s’arrête avant, ses facteurs de mouvement sont dépensés sur place, et son mouvement est terminé (B23.922)',
  'game.describe.breachDeclared':
    '{unit} pose une charge de démolition contre le côté d’hexagone {hexside} pour y ouvrir une brèche (1 facteur de mouvement, B23.9221)',
  'game.describe.breachDud':
    'Tentative de brèche sur le côté d’hexagone {hexside} : la charge de démolition n’explose pas (jet de deux dés {dr})',
  'game.describe.breachBreached':
    'Tentative de brèche sur le côté d’hexagone {hexside} : jet de deux dés {dr} — {result} : la brèche est ouverte',
  'game.describe.breachUnfortified':
    'Tentative de brèche sur le côté d’hexagone {hexside} : jet de deux dés {dr} — {result} : pas de brèche : {hex} n’est pas un emplacement de bâtiment fortifié, et la charge de démolition n’attaque qu’en tir de zone (B23.9221)',
  'game.describe.breachHolds':
    'Tentative de brèche sur le côté d’hexagone {hexside} : jet de deux dés {dr} — {result} : le mur tient',
  'game.describe.breachOpen':
    'Brèche : le côté d’hexagone {hexside} est ouvert : l’infanterie peut entrer par là (B23.9221)',
  'game.describe.breachOpenHe':
    'Brèche : le côté d’hexagone {hexside} est ouvert (une élimination directe par munition hautement explosive) : l’infanterie peut entrer par là (B23.9221)',
  'game.describe.breachOpenLevel':
    'Brèche : le côté d’hexagone {hexside} au niveau {level} est ouvert : l’infanterie peut entrer par là (B23.9221)',
  'game.describe.breachOpenLevelHe':
    'Brèche : le côté d’hexagone {hexside} au niveau {level} est ouvert (une élimination directe par munition hautement explosive) : l’infanterie peut entrer par là (B23.9221)',
  'game.describe.routDesignates': 'Déroute : {unit} désigne {hex} comme destination (A10.51)',
  'game.describe.routReopened':
    'Déroute : {unit} ne peut pas finir sa déroute en {hex} à côté d’une unité ennemie qui y est devenue connue : il doit poursuivre sa déroute avec les facteurs de mouvement qui lui restent (A10.533, A12.32, A10.51)',
  'game.describe.volBreakRange':
    '{unit} se démoralise volontairement (A10.41) : dans la ligne de vue et à portée normale de {by} ; en moral désespéré, il peut dérouter',
  'game.describe.volBreakAdjacent':
    '{unit} se démoralise volontairement (A10.41) : ADJACENT à {by} ; en moral désespéré, il peut dérouter',
  'game.describe.volBreakRefused':
    '{unit} ne peut pas se démoraliser volontairement : le « ? » ADJACENT en {locs} ne cachait aucune unité, seulement des leurres, et un leurre ne permet aucune démoralisation volontaire (A10.41, A12.11) ; l’unité reste en l’état',
  'game.describe.disrupted':
    '{unit} désorganisé (raté de {failedBy}, niveau d’expérience {elr} ; aucune unité inférieure pour le remplacer, A19.12) : pas d’autoralliement, se rend à un ennemi ADJACENT en bon ordre',
  'game.describe.gurkhaHandToHand':
    '{side} : le combat rapproché en {hex} se fait au corps à corps (Gurkhas, A25.43) : facteurs de destruction rouges pour les deux camps tant que dure la mêlée ; -1 à l’attaque d’un Gurkha armé et non cloué contre l’infanterie (J2.31)',
  'game.describe.notDisrupted':
    '{unit} seulement démoralisé (raté de {failedBy}, niveau d’expérience {elr}) : {why}',
  'game.describe.surrenderRout':
    'il ne pouvait pas dérouter sans subir d’interdiction ni ramper (A20.21)',
  'game.describe.surrenderDisruptedSame':
    'désorganisé, dans un emplacement avec un ennemi en bon ordre (A19.12)',
  'game.describe.surrenderHeatOfBattle':
    'reddition dans le feu de l’action, comme dans le même emplacement (A15.5, A20.21)',
  'game.describe.hobOriginal2':
    '2 original sur le {source} de {unit} : jet du feu de l’action {dr} = {final} : {results} ({rules})',
  'game.describe.hobOriginal2Treated':
    '2 original sur le {source} de {unit} : jet du feu de l’action {dr} = {final} : {results} ({from} traité comme {to} : {why}) ({rules})',
  'game.describe.hobRow': 'Feu de l’action',
  'game.describe.hobRowValue': '{unit} : 2 dés {dr} → {final}',
  'game.describe.integrityLossReduced':
    'Décompte des pertes {side} +{bpv} points de valeur de base (réduction de {unit} en demi-groupe) : {tally} sur une base d’intégrité de {base} (A16.1, A16.11)',
  'game.describe.integrityLossCaptured':
    'Décompte des pertes {side} +{bpv} points de valeur de base (capture de {unit}) : {tally} sur une base d’intégrité de {base} (A16.1, A16.11)',
  'game.describe.integrityLossEliminated':
    'Décompte des pertes {side} +{bpv} points de valeur de base (élimination de {unit}) : {tally} sur une base d’intégrité de {base} (A16.1, A16.11)',
  'game.describe.integrityElr': 'Expérience {from} → {to}',
  'game.describe.integrityElrLowered': 'Niveau d’expérience abaissé',
  'game.describe.integrityAlreadyZero': 'Niveau d’expérience abaissé (déjà à 0, A16.21)',
  'game.describe.integrityNoLoss': 'pas de perte de niveau d’expérience',
  'game.describe.integrityCheck':
    'Test d’intégrité {side} : jet de deux dés {dr} {cases} = {final} : {result} (A16.2)',
  'game.describe.integrityCheckLowered':
    'Test d’intégrité {side} : jet de deux dés {dr} {cases} = {final} : {result} (A16.2, A16.21)',
  'game.describe.integrityRow': 'Test d’intégrité',
  'game.describe.integrityRowValue': '{side} : 2 dés {dr} → {final}',
  'game.describe.integrityBase':
    'Renforts {side} reçus : {bpv} points de valeur de base en pions de plusieurs hommes ; base d’intégrité +{added}, portée à {base} (A16.12)',
  'game.describe.integrityBaseArmor':
    'Renforts {side} reçus : {bpv} points de valeur de base en pions de plusieurs hommes, et des blindés ; base d’intégrité +{added}, portée à {base} (A16.12)',
  'game.describe.regainDeclinesHardening':
    '{side} renonce à tenter de regagner son niveau d’expérience après l’aguerrissement d’un chef (A16.3)',
  'game.describe.regainDeclinesReinforcements':
    '{side} renonce à tenter de regagner son niveau d’expérience à l’arrivée de renforts (A16.3)',
  'game.describe.regainAttemptHardening':
    '{side} tente de regagner son niveau d’expérience après l’aguerrissement d’un chef : jet de deux dés {dr} = {final} : {result} (A16.3)',
  'game.describe.regainAttemptReinforcements':
    '{side} tente de regagner son niveau d’expérience à l’arrivée de renforts : jet de deux dés {dr} = {final} : {result} (A16.3)',
  'game.describe.regainElrCleared':
    'Niveau d’expérience {from} → {to} ; le modificateur de perte de base d’intégrité +{cleared} est effacé',
  'game.describe.regainNoElrLost': 'aucun niveau d’expérience perdu',
  'game.describe.regainNoElrLostCleared':
    'aucun niveau d’expérience perdu ; le modificateur de perte de base d’intégrité +{cleared} est effacé',
  'game.describe.regainRow': 'Regain d’expérience',
  'game.describe.regainRowValue': '{side} : 2 dés {dr} → {final} (≤ 2)',
  'game.describe.hobHeroCreated':
    'Feu de l’action : {unit} crée un héros (1-4-9) dans son emplacement (A15.21)',
  'game.describe.hobNoHero': 'Feu de l’action : pas de héros pour {unit} (A15.21)',
  'game.describe.hobNoHeroWhy': 'Feu de l’action : pas de héros pour {unit} : {why} (A15.21)',
  'game.describe.hobHeroic':
    'Feu de l’action : {unit} devient héroïque : rallié, moral 9 ou le sien, -1 à toute attaque à laquelle il participe (A15.21, A15.24)',
  'game.describe.hobSurrenders':
    'Feu de l’action : {unit} est démoralisé et désorganisé, et se rend à {receivers} (A15.5, A19.12)',
  'game.describe.hobSurrenderNoOne':
    'Feu de l’action : {unit} est démoralisé et désorganisé ; aucun ennemi armé en bon ordre ADJACENT à qui se rendre (A15.5, A19.12)',
  'game.describe.berserk':
    '{unit} devient furieux : moral 10, 8 facteurs de mouvement ; il charge l’ennemi connu le plus proche (A15.4, A15.43)',
  'game.describe.berserkWhy':
    '{unit} devient furieux ({why}) : moral 10, 8 facteurs de mouvement ; il charge l’ennemi connu le plus proche (A15.4, A15.43)',
  'game.describe.berserkTcPasses':
    '{leader} est furieux : {unit} fait un test de tâche pour devenir furieux : jet de deux dés {dr} = {final} contre {morale} : réussi, furieux avec lui (A15.41)',
  'game.describe.berserkTcFails':
    '{leader} est furieux : {unit} fait un test de tâche pour devenir furieux : jet de deux dés {dr} = {final} contre {morale} : raté, reste tel quel (A15.41)',
  'game.describe.berserkEnded': '{unit} n’est plus furieux (A15.46)',
  'game.describe.berserkEndedWhy': '{unit} n’est plus furieux : {why} (A15.46)',
  'game.describe.chargePicked': {
    one: '{units}, furieux, charge {target}, choisi parmi les cibles à égale distance (A15.43)',
    other: '{units}, furieux, chargent {target}, choisi parmi les cibles à égale distance (A15.43)',
  },
  'game.describe.chargeRetarget': {
    one: '{units}, furieux, charge désormais {to}, plus proche qu’avant (A15.431)',
    other: '{units}, furieux, chargent désormais {to}, plus proche qu’avant (A15.431)',
  },
  'game.describe.charge': {
    one: '{units}, furieux, charge {to} (A15.43)',
    other: '{units}, furieux, chargent {to} (A15.43)',
  },
  'game.describe.chargeMoving': {
    one: '{units}, devenu furieux en cours de mouvement, charge {to} (A15.43)',
    other: '{units}, devenus furieux en cours de mouvement, chargent {to} (A15.43)',
  },
  'game.describe.chargeKeptNone': '{unit} ne garde aucune arme de soutien pour sa charge (A15.431)',
  'game.describe.molCheckNone':
    '{unit}, test de cocktail Molotov : jet d’un dé {roll} (un cocktail Molotov sur un résultat final de 1-3, A22.611) → pas de cocktail Molotov',
  'game.describe.molCheckNoAttack':
    '{unit}, test de cocktail Molotov : jet d’un dé {roll} (un cocktail Molotov sur un résultat final de 1-3, A22.611) → ni cocktail Molotov ni attaque : un demi-groupe, un équipage ou un pion d’un seul homme qui échoue ne peut pas attaquer du tout (A22.611)',
  'game.describe.molCheckAfvNone':
    '{unit}, test de cocktail Molotov : jet d’un dé {roll} (un cocktail Molotov sur un résultat final de 1-3, A22.611) → pas de cocktail Molotov : l’attaque, moins les 4 points de puissance de feu du cocktail Molotov, se fait contre chaque unité non blindée de l’emplacement (A22.612)',
  'game.describe.molCheckFp':
    '{unit}, test de cocktail Molotov : jet d’un dé {roll} (un cocktail Molotov sur un résultat final de 1-3, A22.611) → cocktail Molotov : +4 de puissance de feu',
  'game.describe.molCheckAfv':
    '{unit}, test de cocktail Molotov : jet d’un dé {roll} (un cocktail Molotov sur un résultat final de 1-3, A22.611) → cocktail Molotov : le jet de deux dés de l’attaque est son jet pour détruire contre le blindé (A22.612)',
  'game.describe.molCheckKindlingNone':
    '{unit}, test de cocktail Molotov (mise à feu) : jet d’un dé {roll} (un cocktail Molotov sur un résultat final de 1-3, A22.611) → pas de cocktail Molotov : la tentative se poursuit sans modificateur (A22.613)',
  'game.describe.molCheckKindling':
    '{unit}, test de cocktail Molotov (mise à feu) : jet d’un dé {roll} (un cocktail Molotov sur un résultat final de 1-3, A22.611) → cocktail Molotov : +2 à son jet de mise à feu (A22.613)',
  'game.describe.dcThrow':
    '{thrower} lance une charge de démolition sur {hex} ({mode} ; facteur d’élimination {x}) : {drm} ; puis son propre emplacement {from}, {ownDrm} (A23.6)',
  'game.describe.dcThrowSpared':
    '{thrower} lance une charge de démolition sur {hex} ({mode} ; facteur d’élimination {x}) : {drm} ; son propre emplacement n’est pas attaqué : {reason} (A23.6)',
  'game.describe.dcThrowVehicle':
    '{thrower} lance une charge de démolition en {hex} sur {vehicle} ({mode} ; facteur d’élimination {x}) : jet de position {drm} ; puis son propre emplacement {from}, {ownDrm} (A23.6)',
  'game.describe.dcThrowVehicleSpared':
    '{thrower} lance une charge de démolition en {hex} sur {vehicle} ({mode} ; facteur d’élimination {x}) : jet de position {drm} ; son propre emplacement n’est pas attaqué : {reason} (A23.6)',
  'game.describe.dcMalfunction':
    'La charge de démolition lancée tombe en panne : jet de deux dés {dr} ≥ facteur d’élimination {x} ; elle est retirée sans exploser, et rien n’est attaqué (A23.4)',
  'game.describe.dcMalfunctionToKill':
    'La charge de démolition lancée tombe en panne : jet pour détruire {dr} ≥ facteur d’élimination {x} ; elle est retirée sans exploser, et rien n’est attaqué (A23.4)',
  'game.describe.dcSet':
    '{setter} pose une charge de démolition en {loc} : tous ses facteurs de mouvement ({mf}) en mouvement hasardeux (A23.7, A4.62)',
  'game.describe.dcSetAssisted':
    '{setter} pose une charge de démolition en {loc}, avec l’aide de {leader} : tous ses facteurs de mouvement ({mf}) en mouvement hasardeux (A23.7, A4.62)',
  'game.describe.dcSetDrWhy':
    '{unit} était {why} avant son jet d’un dé : la charge de démolition n’est pas posée (A23.7)',
  'game.describe.dcSetDrUnrolledSet':
    'Jet d’un dé pour poser la charge de démolition : la charge est posée (A23.7)',
  'game.describe.dcSetDrUnrolledNotSet':
    'Jet d’un dé pour poser la charge de démolition : la charge n’est pas posée (A23.7)',
  'game.describe.dcSetDrSet':
    'Pose de la charge de démolition : jet d’un dé {dr} contre facteur de taille d’unité {us} : la charge est posée (A23.7)',
  'game.describe.dcSetDrNotSet':
    'Pose de la charge de démolition : jet d’un dé {dr} contre facteur de taille d’unité {us} : la charge n’est pas posée ; elle reste avec son unité (A23.7)',
  'game.describe.dcSetDrLeaderSet':
    'Pose de la charge de démolition : jet d’un dé {dr} {drm} ({leader}) contre facteur de taille d’unité {us} : la charge est posée (A23.7)',
  'game.describe.dcSetDrLeaderNotSet':
    'Pose de la charge de démolition : jet d’un dé {dr} {drm} ({leader}) contre facteur de taille d’unité {us} : la charge n’est pas posée ; elle reste avec son unité (A23.7)',
  'game.describe.dcSetPlaced': 'Charge de démolition en {loc} : posée (A23.7)',
  'game.describe.dcSetPlacedSsr': 'Charge de démolition en {loc} : posée avant la partie (A23.7)',
  'game.describe.dcSetPlacedHidden':
    'Charge de démolition en {loc} : posée avant la partie, cachée (A23.7)',
  'game.describe.dcSetPlacedDetonator':
    'Charge de démolition en {loc} : posée ; détonateur {detonator} (A23.7)',
  'game.describe.dcSetPlacedSsrDetonator':
    'Charge de démolition en {loc} : posée avant la partie ; détonateur {detonator} (A23.7)',
  'game.describe.dcSetPlacedHiddenDetonator':
    'Charge de démolition en {loc} : posée avant la partie, cachée ; détonateur {detonator} (A23.7)',
  'game.describe.dcSetRemoved': 'Charge de démolition posée en {loc} retirée : {reason} (A23.72)',
  'game.describe.dcSetRevealedSearch':
    'Une charge de démolition posée cachée en {loc} est révélée (fouille ; A23.72)',
  'game.describe.dcSetRevealedDetonation':
    'Une charge de démolition posée cachée en {loc} est révélée (son explosion ; A23.72)',
  'game.describe.dcDetonatePassed':
    '{who} fait sauter la charge de démolition posée en {loc} ({mode}) : test de tâche normal, jet de deux dés {dr} — réussi : elle explose (A23.7)',
  'game.describe.dcDetonateFailed':
    '{who} fait sauter la charge de démolition posée en {loc} ({mode}) : test de tâche normal, jet de deux dés {dr} — raté : pas d’explosion ; la tentative a compté comme son utilisation d’arme de soutien (A23.7)',
  'game.describe.dcDetonateVsPassed':
    '{who} fait sauter la charge de démolition posée en {loc} ({mode}) : test de tâche normal, jet de deux dés {dr} contre {morale} — réussi : elle explose (A23.7)',
  'game.describe.dcDetonateVsFailed':
    '{who} fait sauter la charge de démolition posée en {loc} ({mode}) : test de tâche normal, jet de deux dés {dr} contre {morale} — raté : pas d’explosion ; la tentative a compté comme son utilisation d’arme de soutien (A23.7)',
  'game.describe.dcSetMalfunction':
    'La charge de démolition posée tombe en panne : jet de deux dés {dr} ≥ facteur d’élimination {x} ; elle est retirée sans exploser (A23.7)',
  'game.describe.dcSetMalfunctionEnemies': {
    one: 'La charge de démolition posée tombe en panne : jet de deux dés {dr} +{count} (unité d’infanterie ennemie présente) ≥ facteur d’élimination {x} ; elle est retirée sans exploser (A23.7)',
    other:
      'La charge de démolition posée tombe en panne : jet de deux dés {dr} +{count} (unités d’infanterie ennemies présentes) ≥ facteur d’élimination {x} ; elle est retirée sans exploser (A23.7)',
  },
  'game.describe.dcSetDestroyed':
    'Destruction aléatoire d’arme de soutien pour la charge de démolition posée en {loc} : jet d’un dé {dr} sur la colonne {column} : {result}, éliminée (A9.74, A23.72)',
  'game.describe.dcSetSurvives':
    'Destruction aléatoire d’arme de soutien pour la charge de démolition posée en {loc} : jet d’un dé {dr} sur la colonne {column} : elle survit (A9.74, A23.72)',
  'game.describe.dcDetonatorChoose':
    'Détonateur de la charge de démolition posée déployé : notez quel demi-groupe garde la capacité, {units} (FAQ sur A23.7)',
  'game.describe.dcDetonatorRecorded':
    'Détonateur de la charge de démolition posée noté : {unit} (FAQ sur A23.7)',
  'game.describe.dcDetonatorNone':
    'La charge de démolition posée n’a plus de détonateur : la capacité n’est jamais transférée (FAQ sur A23.7)',
  'game.describe.molTkNegated':
    'jet du dé coloré 6 du cocktail Molotov : la tentative pour détruire de {thrower} est annulée, et pas d’attaque collatérale (A22.612)',
  'game.describe.molColoured': 'jet du dé coloré {colored} du cocktail Molotov : {what} (A22.6111)',
  'game.describe.molColouredFlame':
    'jet du dé coloré {colored} du cocktail Molotov : {what} ; des flammes en {loc} (A22.6111)',
  'game.describe.molColouredNoFlame':
    'jet du dé coloré {colored} du cocktail Molotov : {what} ; pas de flammes en {loc} (jet du dé blanc {white}) (A22.6111)',
  'game.describe.molColouredNoFlameWhy':
    'jet du dé coloré {colored} du cocktail Molotov : {what} ; pas de flammes en {loc} (jet du dé blanc {white} : {why}) (A22.6111)',
  'game.describe.molColouredVoidedBreaks':
    'Puissance de feu de {thrower} et cocktail Molotov annulés, {thrower} est démoralisé',
  'game.describe.molColouredVoidedBerserk':
    'Puissance de feu de {thrower} et cocktail Molotov annulés (furieux : aucun effet)',
  'game.describe.molColouredAlight': 'le cocktail Molotov embrase la cible',
  'game.describe.pfCheckFires':
    '{unit}, test de Panzerfaust : jet d’un dé {roll} (un jet final de 1 à 3 trouve un Panzerfaust) → a un Panzerfaust et le tire',
  'game.describe.pfCheckNone':
    '{unit}, test de Panzerfaust : jet d’un dé {roll} (un jet final de 1 à 3 trouve un Panzerfaust) → pas de Panzerfaust',
  'game.describe.pfCheckPinned':
    '{unit}, test de Panzerfaust : jet d’un dé {roll} (un jet final de 1 à 3 trouve un Panzerfaust) → pas de Panzerfaust, cloué (6 original)',
  'game.describe.pfCheckReduced':
    '{unit} test de Panzerfaust : jet d’un dé {roll} → un 6 original en étant cloué : réduction par perte (furieux ou héroïque, C13.31)',
  'game.describe.atmmPlaced':
    '{unit} test de mine antichar magnétique contre {vehicle} : jet d’un dé {roll} (un final de 1-3 en place une) → -3 à l’attaque en combat rapproché',
  'game.describe.atmmNone':
    '{unit} test de mine antichar magnétique contre {vehicle} : jet d’un dé {roll} → personne en position ; l’attaque en combat rapproché se poursuit sans',
  'game.describe.atmmPinned':
    '{unit} test de mine antichar magnétique contre {vehicle} : jet d’un dé {roll} → un 6 original : cloué (valeur de combat rapproché -1), l’attaque se poursuit',
  'game.describe.pfCheckBroken':
    '{unit}, test de Panzerfaust : jet d’un dé {roll} (un jet final de 1 à 3 trouve un Panzerfaust) → pas de Panzerfaust, démoralisé (6 original alors qu’il était cloué)',
  'game.describe.rowToHit': 'Pour toucher',
  'game.describe.rowDrm': 'Modificateurs',
  'game.describe.shotCaseKHit':
    '{result} ; le « ? » présent, avec un seuil pour toucher de {th} (cas K, A12.13) : touché aussi',
  'game.describe.shotCaseKNotHit':
    '{result} ; le « ? » présent, avec un seuil pour toucher de {th} (cas K, A12.13) : pas touché',
  'game.describe.shotFiredByPair':
    '{weapon} (tiré par {firer} et {helper} comme un pion de plusieurs hommes non qualifié, A21.13)',
  'game.describe.shotFiredAsLightMortar':
    '{weapon} (tiré par {firer} seul, comme mortier léger : pas de cadence de tir multiple, C9.2)',
  'game.describe.spotterDesignated': '{spotter} est l’observateur de {mortar} (C9.3)',
  'game.describe.spotterPassed':
    '{spotter} garde la désignation d’observateur de {mortar} (A1.31, C9.3)',
  'game.describe.spotterLost':
    '{mortar} a perdu son observateur {spotter} ({reason}) : un nouveau à partir du début de la prochaine phase de mouvement de son propriétaire (C9.3)',
  'game.describe.spotterDue':
    'Un nouvel observateur peut maintenant être désigné pour {mortars} (C9.3)',
  'game.describe.spotterAcqLost':
    '{mortar} perd l’acquisition obtenue par son observateur (C9.31, C6.5)',
  'game.describe.spotterBreakdown':
    '{mortar}, désigné pour un tir d’opportunité, n’avait aucun observateur capable d’observer ni aucune cible dans sa ligne de vue : panne {dr} contre facteur de panne {b}, {result} (C9.3)',
  'game.describe.shot':
    '{weapon} sur {target} ({type}, portée {range}) : seuil pour toucher {th}, jet de deux dés {dr} {drm} → {final} : {result}',
  'game.describe.shotRed':
    '{weapon} sur {target} ({type}, portée {range}) : seuil pour toucher {th} (rouge), jet de deux dés {dr} {drm} → {final} : {result}',
  'game.describe.shotIntensive':
    'Tir intensif : {weapon} sur {target} ({type}, portée {range}) : seuil pour toucher {th}, jet de deux dés {dr} {drm} → {final} : {result}',
  'game.describe.shotIntensiveRed':
    'Tir intensif : {weapon} sur {target} ({type}, portée {range}) : seuil pour toucher {th} (rouge), jet de deux dés {dr} {drm} → {final} : {result}',
  'game.describe.shotThDrm': 'Modificateurs pour toucher : {notes}',
  'game.describe.shotTitle': '{weapon} → {target} · pour toucher',
  'game.describe.shotTitleIntensive': '{weapon} → {target} · tir intensif',
  'game.describe.shotRowTh': 'Toucher {th}',
  'game.describe.shotRowThRed': 'Toucher {th} (rouge)',
  'game.describe.shotRowResult': 'jet final {final} contre seuil {th}',
  'game.describe.rowBasicTh': 'Seuil de base',
  'game.describe.shotRowBasicTh':
    'Seuil pour toucher de base {basic} (C3), seuil modifié {th} (C4)',
  'game.describe.rowSubDr': 'jet d’un dé suivant',
  'game.describe.shotSubDrImprobable':
    'jet d’un dé {dr} : coup improbable (1 coup critique, 2 tourelle, 3 caisse, 4-6 raté ; C3.6)',
  'game.describe.shotSubDr': 'jet d’un dé {dr} après le 2 original (C3.7)',
  'game.describe.shotSubDrText': ' (jet d’un dé suivant {dr})',
  'game.describe.multipleHit':
    '{weapon} : coups multiples (C3.8) : jets d’effet aux deux dés {first} et {second}, le tireur utilise le jet {n}',
  'game.describe.multipleHitDeclined':
    '{weapon} : coups multiples (C3.8) : jet d’effet aux deux dés {first} ; le tireur ne lance pas le second',
  'game.describe.multipleHitForfeited':
    '{weapon} : coups multiples (C3.8) : le second coup, sur la caisse d’une cible en défilement de caisse, est sans effet',
  'game.describe.depletionKept':
    '{ammo}, facteur de disponibilité {n}, jet original {dr} : le canon dispose de {ammo} et pourra de nouveau tenter d’en tirer',
  'game.describe.depletionLast':
    '{ammo}, facteur de disponibilité {n}, jet original {dr} : le canon dispose de {ammo} pour ce tir seulement, puis n’en a plus',
  'game.describe.depletionNever':
    '{ammo}, facteur de disponibilité {n}, jet original {dr} : le canon n’a jamais eu de {ammo} et n’a pas tiré',
  'game.describe.depletionMalf':
    '{ammo}, facteur de disponibilité {n}, jet original {dr} : le canon tombe en panne et n’a plus de {ammo}',
  'game.describe.depletionOther':
    '{ammo}, facteur de disponibilité {n}, jet original {dr} : {result}',
  'game.describe.smokePlaced': 'Fumée placée en {hex} (gêne visuelle +{hindrance})',
  'game.describe.smokePlacedDispersed':
    'Fumée dispersée placée en {hex} (gêne visuelle +{hindrance})',
  'game.describe.smokePlacedWp': 'Phosphore blanc placé en {hex} (gêne visuelle +{hindrance})',
  'game.describe.smokePlacedWpDispersed':
    'Phosphore blanc dispersé placé en {hex} (gêne visuelle +{hindrance})',
  'game.describe.wpNmc':
    'Phosphore blanc en {location} : test de moral normal pour {units}, modificateur de terrain soustrait (A24.31)',
  'game.describe.wpNmcCh':
    'Phosphore blanc en {location} : test de moral normal pour {units}, modificateur de terrain soustrait : coup critique, modificateur de terrain ajouté (A24.31)',
  'game.describe.wpNmcAirBurst':
    'Phosphore blanc en {location} : test de moral normal pour {units}, modificateur de terrain soustrait : déflagration aérienne, modificateur de terrain ajouté (A24.31)',
  'game.describe.wpNmcGrenade':
    'Phosphore blanc en {location} : test de moral normal pour {units}, modificateur de terrain soustrait (dé coloré 6 : coup critique, modificateur de terrain ajouté) (A24.31)',
  'game.describe.wpNmcNone':
    'Phosphore blanc en {location} : aucune unité ne subit de test de moral normal (A24.31)',
  'game.describe.wpHit': 'Coup au but de phosphore blanc : test de moral normal pour {units}',
  'game.describe.wpHitAirBurst':
    'Coup au but de phosphore blanc : test de moral normal pour {units} ({mod}, déflagration aérienne)',
  'game.describe.wpHitCh':
    'Coup au but de phosphore blanc : test de moral normal pour {units} ({mod}, coup critique : modificateur de terrain ajouté)',
  'game.describe.wpHitTem':
    'Coup au but de phosphore blanc : test de moral normal pour {units} ({mod} : modificateur de terrain soustrait)',
  'game.describe.canister':
    '{weapon} tire à mitraille sur {at} : jet de deux dés sur la table des tirs d’infanterie {dr}, valable aussi pour l’épuisement, la panne et la cadence de tir',
  'game.describe.canisterNoAmmo':
    '{weapon} sur {at} : jet de deux dés {dr} au-dessus du seuil d’épuisement de la mitraille — pas de mitraille : il n’a pas tiré',
  'game.describe.noLosNoAmmo':
    '{weapon} sur {target} : pas de ligne de vue ({blockedBy}) — et pas de munitions : aucun tir',
  'game.describe.noLosFired':
    '{weapon} sur {target} : pas de ligne de vue ({blockedBy}) — le canon a tiré pour rien',
  'game.describe.noLosFiredDr':
    '{weapon} sur {target} : pas de ligne de vue ({blockedBy}) — le canon a tiré pour rien (jet pour toucher {dr} retenu pour la panne, la disponibilité des munitions et la cadence de tir)',
  'game.describe.gunRofKept':
    '{weapon} conserve sa cadence de tir (jet du dé coloré {colored} ≤ {rof}) et peut tirer de nouveau pendant cette phase',
  'game.describe.gunRofLostExceeded':
    '{weapon} perd sa cadence de tir : jet du dé coloré {colored} > {rof}',
  'game.describe.gunRofLost': '{weapon} perd sa cadence de tir',
  'game.describe.gunRofLostWhy': '{weapon} perd sa cadence de tir : {why}',
  'game.describe.gunRofLostNoResidualIntensive':
    '{weapon} perd sa cadence de tir : {why} ; pas de puissance de feu résiduelle (le tir intensif n’en laisse pas)',
  'game.describe.gunRofLostNoResidualMalfunction':
    '{weapon} perd sa cadence de tir : {why} ; pas de puissance de feu résiduelle (une arme en panne n’en laisse pas)',
  'game.describe.acquiredHex':
    '{weapon} acquiert l’hexagone {hex} : pion de cible acquise -{level} placé',
  'game.describe.acquiredHexFlipped':
    '{weapon} acquiert l’hexagone {hex} : pion de cible acquise -{level} placé (retourné)',
  'game.describe.gunRemoved': '{gun} est retiré définitivement (jet original {dr})',
  'game.describe.gunMalfunctions': '{gun} tombe en panne (jet original {dr})',
  'game.describe.gunLowAmmo':
    '{gun} est à court de munitions (jet original {dr} ≥ son facteur de panne {b} cerclé) : il tombe désormais en panne sur {next} ou plus, et est hors service définitivement sur {b} ou plus',
  'game.describe.ecScenario': 'Conditions climatiques : {ec} (modificateur {drm}) (scénario)',
  'game.describe.ecRolled':
    'Conditions climatiques : {ec} (modificateur {drm}) — jet d’un dé {dr} (B25.5)',
  'game.describe.ecRolledMonth':
    'Conditions climatiques : {ec} (modificateur {drm}) — jet d’un dé {dr} {month} pour le mois (B25.5)',
  'game.describe.windToward': 'Vent : {force} vers le côté d’hexagone {hexside}',
  'game.describe.windTowardWhy': 'Vent : {force} vers le côté d’hexagone {hexside} ({why})',
  'game.describe.windForceDr': 'force du vent : jet d’un dé {dr} ; B25.63',
  'game.describe.windForceDrDir':
    'force du vent : jet d’un dé {dr}, direction : jet d’un dé {dirDr} ; B25.63',
  'game.describe.windChangeDr': 'changement de vent : jet d’un dé {dr} ; B25.65',
  'game.describe.windChangeDrDir':
    'changement de vent : jet d’un dé {dr}, direction : jet d’un dé {dirDr} ; B25.65',
  'game.describe.windGusts':
    'Jet de changement de vent {dr} : RAFALES pendant ce tour de joueur — chaque incendie se propage dans le sens du vent, l’un d’eux sur deux hexagones, la fumée se disperse, un bâtiment en feu peut s’effondrer (B25.651, B25.66)',
  'game.describe.windGustsToward':
    'Jet de changement de vent {dr} : RAFALES pendant ce tour de joueur vers le côté d’hexagone {hexside} — chaque incendie se propage dans le sens du vent, l’un d’eux sur deux hexagones, la fumée se disperse, un bâtiment en feu peut s’effondrer (B25.651, B25.66)',
  'game.describe.windChanges': 'Jet de changement de vent {dr} : le vent change (B25.65)',
  'game.describe.windNoChange': 'Jet de changement de vent {dr} : pas de changement',
  'game.describe.windSmokeCleared':
    'Vents forts : tous les pions de fumée sont retirés (A24.6, B25.63)',
  'game.describe.windSmokeGusted':
    'Rafales ({phase}) : fumée dispersée retirée, le reste retourné sur sa face dispersée (A24.62)',
  'game.describe.entrenchYes':
    '{unit} tente de se retrancher en {hex} : jet de deux dés {dr} ≤ 5 ? oui : un trou d’homme {capacity}S, l’unité placée dessous ; tâche exclusive pour le tour de joueur (B27.11, A4.8)',
  'game.describe.entrenchNo':
    '{unit} tente de se retrancher en {hex} : jet de deux dés {dr} ≤ 5 ? non ; tâche exclusive pour le tour de joueur (B27.11, A4.8)',
  'game.describe.entrenchNoLabor':
    '{unit} tente de se retrancher en {hex} : jet de deux dés {dr} ≤ 5 ? non ; marqueur de travaux {labor} à la prochaine tentative ; tâche exclusive pour le tour de joueur (B27.11, A4.8)',
  'game.describe.entrenchThMissed':
    'Pas de coup au but sur {units} sous le retranchement : jet pour toucher {final} +{extra} de modificateur de terrain du retranchement > {th} (C3.32, B27.3)',
  'game.describe.entrenchMoveMf': '({mf} mouv.) (B27.4)',
  'game.describe.entrenchMoveHidden': '(aucun facteur de mouvement : placement caché) (B27.4)',
  'game.describe.entrenchMoveRout': '(+{mf} mouv., pas d’interdiction à cet endroit) (B27.41)',
  'game.describe.wireExitFree':
    '{units} : passage sous les barbelés cachés de leur camp en {hex} (aucun facteur de mouvement, aucun jet d’un dé : A12.33)',
  'game.describe.wireExitBeneath':
    '{unit}, sortie des barbelés en {hex} : jet d’un dé {dr}, passe sous les barbelés ({mf} mouv.) (B26.4)',
  'game.describe.wireExitBeneathRout':
    '{unit}, sortie des barbelés en {hex} : jet d’un dé {dr}, passe sous les barbelés ({mf} mouv. de déroute) (B26.41)',
  'game.describe.wireExitHung':
    '{unit}, sortie des barbelés en {hex} : jet d’un dé {dr}, supérieur à ses facteurs de mouvement restants ({mf}) : bloqué sur les barbelés pour cette {phase} (B26.4)',
  'game.describe.wireExitHungRout':
    '{unit}, sortie des barbelés en {hex} : jet d’un dé {dr}, supérieur à ses facteurs de mouvement restants ({mf}) : bloqué sur les barbelés pour cette {phase} (B26.41)',
  'game.describe.minesAttack':
    'Le champ de mines en {hex} attaque {units} {way} : jet de deux dés {dr}, {result} — aucun modificateur (B28.41, B28.3)',
  'game.describe.minesAttackFactors':
    'Le champ de mines en {hex} ({factors} facteurs antipersonnel) attaque {units} {way} : jet de deux dés {dr}, {result} — aucun modificateur (B28.41, B28.3)',
  'game.describe.minesApNoDr':
    'Champ de mines en {hex} : aucun jet de deux dés contre {vehicle} : ses facteurs antipersonnel ne peuvent produire aucune élimination directe, aucun effet sur un blindé (B28.42, A14.1)',
  'game.describe.minesApImmobilized':
    'Le champ de mines en {hex} attaque {vehicle} : jet de deux dés {dr}, une élimination directe : immobilisé (B28.42)',
  'game.describe.minesApImmobilizedFactors':
    'Le champ de mines en {hex} ({factors} facteurs antipersonnel) attaque {vehicle} : jet de deux dés {dr}, une élimination directe : immobilisé (B28.42)',
  'game.describe.minesApNoKia':
    'Le champ de mines en {hex} attaque {vehicle} : jet de deux dés {dr}, pas d’élimination directe : aucun effet sur un blindé (B28.42)',
  'game.describe.minesApNoKiaFactors':
    'Le champ de mines en {hex} ({factors} facteurs antipersonnel) attaque {vehicle} : jet de deux dés {dr}, pas d’élimination directe : aucun effet sur un blindé (B28.42)',
  'game.describe.minesAtDrAttack':
    'Mines antichar, {vehicle} en {hex} : jet d’un dé {dr} ≤ {factors} facteurs antichar : attaque (B28.51)',
  'game.describe.minesAtDrNoAttack':
    'Mines antichar, {vehicle} en {hex} : jet d’un dé {dr} : pas d’attaque (B28.51)',
  'game.describe.minesAtAttack':
    'Attaque de mines antichar contre {vehicle} : jet de deux dés {dr} sur la colonne 36+ : {outcome} (B28.52)',
  'game.describe.minesAtAttackAerial':
    'Attaque de mines antichar contre {vehicle} : jet de deux dés {dr} +{drm} de blindage aérien sur la colonne 36+ : {outcome} (B28.52)',
  'game.describe.minesClearEntry':
    '{units} : entrée dans le champ de mines en {hex} avec tous les facteurs de mouvement pour le déblayer : pas d’attaque, passage frayé partiel, tâche exclusive (B24.74)',
  'game.describe.minesRoutEnded':
    '{unit}, réduit par le champ de mines, y termine sa déroute (B28.413)',
  'game.describe.minesRemoval':
    '{units} : 1 facteur de mouvement dépensé pour retirer les mines antichar en {hex} : elles disparaissent à la fin de la phase de mouvement, sauf si les unités sont clouées ou démoralisées (B28.53)',
  'game.describe.boobyTrap':
    'Piège (niveau {level}) : jet original {dr} au {check} de {unit} — réduction infligée à {victims} (B28.9)',
  'game.describe.boobyTrapNobody':
    'Piège (niveau {level}) : jet original {dr} au {check} de {unit} — réduction infligée à personne (aucun personnel sur place) (B28.9)',
  'game.describe.boobyTrapPtc':
    '{unit} subit le test de fixation pour les pièges seulement : jet de deux dés {dr} (B28.9)',
  'game.describe.woundCarry':
    '{by} porte {unit}, blessé : 5 points de portage, ils se déplacent en une seule pile (A17.2)',
  'game.describe.prisonersFreedNoEnemy':
    'libéré : plus aucune unité ennemie dans son emplacement, n’est plus prisonnier (A20.5)',
  'game.describe.prisonersNoQuarterSsr':
    'Pas de quartier : le camp {side} a déclaré ne pas faire de quartier (règle spéciale de scénario) ; l’ennemi ne pourra jamais se rendre à lui par la méthode de la phase de déroute (A20.3)',
  'game.describe.prisonersNoQuarter':
    'Pas de quartier : le camp {side} a invoqué « pas de quartier » ; l’ennemi ne pourra jamais se rendre à lui par la méthode de la phase de déroute (A20.3)',
  'game.describe.prisonersMassacre':
    'Massacre : élimination de {units} (A20.4) ; niveau d’expérience de chaque unité ennemie +1, pas de quartier',
  'game.describe.prisonersMassacreBy':
    'Massacre par {by} : élimination de {units} (A20.4) ; niveau d’expérience de chaque unité ennemie +1, pas de quartier',
  'game.describe.prisonersMassacreAbandoned':
    'Massacre : élimination de {units} (A20.4, A20.53 : prisonnier abandonné tué par ceux qui l’avaient capturé) ; niveau d’expérience de chaque unité ennemie +1, pas de quartier',
  'game.describe.prisonersMassacreByAbandoned':
    'Massacre par {by} : élimination de {units} (A20.4, A20.53 : prisonnier abandonné tué par ceux qui l’avaient capturé) ; niveau d’expérience de chaque unité ennemie +1, pas de quartier',
  'game.describe.prisonersScrounge':
    'Glanage d’armes en {hex} : jet de deux dés {dr}, {unit} réarmé en {to} (A20.552)',
  'game.describe.prisonersScroungeNothing':
    'Glanage d’armes en {hex} : jet de deux dés {dr}, rien trouvé (A20.552)',
  'game.describe.prisonersFireKia':
    'Prisonnier {unit} : élimination directe sur l’emplacement de son gardien, réduction (A20.54)',
  'game.describe.prisonersFireFails':
    'Prisonnier {unit} : {why} comme son gardien, jet de deux dés {dr} contre {morale} : échec, réduction (jamais démoralisé, A20.54)',
  'game.describe.prisonersFirePasses':
    'Prisonnier {unit} : {why} comme son gardien, jet de deux dés {dr} contre {morale} : réussi',
  'game.describe.escapeNtcPasses':
    'Test de tâche normal d’évasion : {unit}, jet de deux dés {dr} contre {morale} : réussi, peut attaquer son gardien (A20.55)',
  'game.describe.escapeNtcFails':
    'Test de tâche normal d’évasion : {unit}, jet de deux dés {dr} contre {morale} : échec, reste prisonnier (A20.55)',
  'game.describe.escapeNoNtc':
    'Évasion : {unit} attaque hors de la mêlée sans test de tâche normal (A20.55)',
  'game.describe.captureVoid':
    'Capture annulée : l’unité qui l’avait capturé a été éliminée au cours du même combat rapproché ; {unit} revient à son état antérieur (A20.221)',
  'game.describe.elrSplit':
    'Niveau d’expérience : {unit} échoue de {failedBy} > niveau d’expérience {elr} (moral souligné, A1.23) : deux {to} démoralisés (A19.13)',
  'game.describe.cowerMarked': 'Panique (A7.9) : marqueur de tir sur {units}',
  'game.describe.cowerMarkedSw': 'Panique (A7.9) : marqueur de tir sur {units}, avec {sw}',
  'game.describe.cowerMarkedRandom':
    'Panique (A7.9) : sélection aléatoire parmi {among} → marqueur de tir sur {units}',
  'game.describe.cowerMarkedRandomSw':
    'Panique (A7.9) : sélection aléatoire parmi {among} → marqueur de tir sur {units}, avec {sw}',
  'game.describe.encircledUpper':
    'Emplacement {loc} encerclé (niveau supérieur, A7.72) : aucun chemin vers le bas libre d’unités ennemies armées et d’incendies',
  'game.describe.encircledHexspine': 'le long du sommet d’hexagone {hexspine}',
  'game.describe.encircledHexside': 'à travers le côté d’hexagone {from}-{to}',
  'game.describe.encircled':
    'Emplacement {loc} encerclé (A7.7) : tirs {fire} — moral inférieur d’un point face aux attaques, +1 aux tirs qui en partent, facteurs de mouvement doublés pour en sortir',
  'game.describe.encircleEnded': 'L’emplacement {loc} n’est plus encerclé : {reason}',
  'game.describe.encircleEndedUpper':
    'L’emplacement {loc} n’est plus encerclé (niveau supérieur) : {reason}',
  'game.describe.encircleShown':
    'L’emplacement {loc} est encerclé (A7.7) : la baisse de moral a décidé de l’issue d’un test à cet endroit',
  'game.describe.sniperPlaced':
    'Pion de tireur d’élite {side} placé en {hex} (numéro du tireur d’élite {san}, A14.2)',
  'game.describe.sniperActivated':
    'Numéro du tireur d’élite {total} : une attaque du tireur d’élite {side} est déclenchée (A14.1)',
  'game.describe.sniperDrEffective': 'Tireur d’élite {side}, jet d’un dé {dr} : efficace (A14.2)',
  'game.describe.sniperDrNoEffect': 'Tireur d’élite {side}, jet d’un dé {dr} : sans effet (A14.2)',
  'game.describe.sniperForfeit':
    'Le tireur d’élite {side} renonce à l’attaque (jet d’un dé {dr}) pour se repositionner (A14.2)',
  'game.describe.sniperMovedOn':
    'Pion de tireur d’élite {side} déplacé vers l’hexagone le plus proche ayant une cible, de {from} à {to} ({rule})',
  'game.describe.sniperLocated': {
    one: 'Tireur d’élite {side}, jet d’emplacement aléatoire {coloured} (coloré : côté d’hexagone {hexside}) + {count} (blanc : {count} hexagone) depuis {from} → {to} (A14.2, C1.31)',
    other:
      'Tireur d’élite {side}, jet d’emplacement aléatoire {coloured} (coloré : côté d’hexagone {hexside}) + {count} (blanc : {count} hexagones) depuis {from} → {to} (A14.2, C1.31)',
  },
  'game.describe.sniperLocatedOff': {
    one: 'Tireur d’élite {side}, jet d’emplacement aléatoire {coloured} (coloré : côté d’hexagone {hexside}) + {count} (blanc : {count} hexagone) depuis {from} → hors de la carte : aucune cible (A14.2, C1.31)',
    other:
      'Tireur d’élite {side}, jet d’emplacement aléatoire {coloured} (coloré : côté d’hexagone {hexside}) + {count} (blanc : {count} hexagones) depuis {from} → hors de la carte : aucune cible (A14.2, C1.31)',
  },
  'game.describe.sniperCompared':
    'Hexagones équidistants, modificateur de terrain ou de fumée le plus bas dans l’hexagone : {hexes} → {lowest} (A14.21)',
  'game.describe.sniperAttacksMany':
    'Le tireur d’élite {side} attaque {targets} en {loc} (les autres, chacune avec un nouveau jet d’un dé du tireur d’élite) (A14.2)',
  'game.describe.sniperTieEffective':
    'Nouveau jet d’un dé {dr} du tireur d’élite contre {target} : efficace (A14.2)',
  'game.describe.sniperTieNoEffect':
    'Nouveau jet d’un dé {dr} du tireur d’élite contre {target} : sans effet (A14.2)',
  'game.describe.toKillNoNumber':
    '{weapon} touche {target} ({location} {facing}) : {ammo} n’a pas de facteur de destruction',
  'game.describe.molToKillEliminated':
    'Jet pour détruire du cocktail Molotov contre {target} ({location} {facing}), lancé par {thrower} : facteur de destruction {tk} ({notes}), jet de deux dés de l’attaque {dr} → éliminé (jet de deux dés = facteur de destruction final, C7.5)',
  'game.describe.molToKillBurning':
    'Jet pour détruire du cocktail Molotov contre {target} ({location} {facing}), lancé par {thrower} : facteur de destruction {tk} ({notes}), jet de deux dés de l’attaque {dr} → épave en feu (C7.6)',
  'game.describe.molToKillNoEffect':
    'Jet pour détruire du cocktail Molotov contre {target} ({location} {facing}), lancé par {thrower} : facteur de destruction {tk} ({notes}), jet de deux dés de l’attaque {dr} → sans effet',
  'game.describe.toKillEliminatedFinalTk':
    'éliminé (jet de deux dés = facteur de destruction final, C7.5)',
  'game.describe.toKillStunRecall': 'SECOUÉ',
  'game.describe.ftToKill':
    'Jet pour détruire du lance-flammes contre {target} : facteur de destruction {tk} ({notes}), jet de deux dés {dr} → {result}',
  'game.describe.ftToKillAspect':
    'Jet pour détruire du lance-flammes contre {target} ({location} {facing}) : facteur de destruction {tk} ({notes}), jet de deux dés {dr} → {result}',
  'game.describe.ftToKillDrm':
    'Jet pour détruire du lance-flammes contre {target} : facteur de destruction {tk} ({notes}), jet de deux dés {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.ftToKillAspectDrm':
    'Jet pour détruire du lance-flammes contre {target} ({location} {facing}) : facteur de destruction {tk} ({notes}), jet de deux dés {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.toKill':
    'Jet pour détruire contre {target} : {location} {facing} facteur de blindage {af}, {ammo} facteur de destruction {tk} − {af} = {final}, jet de deux dés {dr} → {result}',
  'game.describe.toKillCh':
    'Jet pour détruire contre {target} : {location} {facing} facteur de blindage {af}, {ammo} coup critique ×2 facteur de destruction {tk} − {af} = {final}, jet de deux dés {dr} → {result}',
  'game.describe.paatcAdvance': 'pour progresser dans son emplacement',
  'game.describe.paatcDc': 'pour placer la charge de démolition',
  'game.describe.paatcReaction': 'Tir de réaction en combat rapproché',
  'game.describe.paatcPasses':
    '{unit}, test avant attaque contre le blindé {vehicle} ({reason} ; moral {morale}) : jet de deux dés {dr} → réussi',
  'game.describe.paatcFails':
    '{unit}, test avant attaque contre le blindé {vehicle} ({reason} ; moral {morale}) : jet de deux dés {dr} → échec : cloué',
  'game.describe.ccVehicle':
    'Combat rapproché : {attackers} contre {vehicle} : valeur de combat rapproché {ccv}, jet de deux dés {dr} → {result}',
  'game.describe.ccVehicleThird':
    'Combat rapproché : {attackers} contre {vehicle} : valeur de combat rapproché {ccv}, jet de deux dés {dr}, troisième dé {third} → {result}',
  'game.describe.ccVehicleReaction':
    'Tir de réaction en combat rapproché : {attackers} contre {vehicle} : valeur de combat rapproché {ccv}, jet de deux dés {dr} → {result}',
  'game.describe.ccVehicleReactionThird':
    'Tir de réaction en combat rapproché : {attackers} contre {vehicle} : valeur de combat rapproché {ccv}, jet de deux dés {dr}, troisième dé {third} → {result}',
  'game.describe.ccDropped':
    'abandon dans l’emplacement pour respecter la capacité de transport : {units} (A11.21, A4.43)',
  'game.describe.ccAnnounces': 'Combat rapproché en {location}, le camp {side} annonce : {parts}',
  'game.describe.ccWithdrawalAmbush': 'repli après embuscade (A11.41)',
  'game.describe.ccSwLost':
    'Élimination de {sw} avec {unit} (jet du dé coloré {colored}, jet d’un dé {dr} ≤ facteur de destruction {kill} ; A11.13)',
  'game.describe.ccSwSurvives':
    '{sw} survit à l’élimination de {unit} (jet du dé coloré {colored}, jet d’un dé {dr} > facteur de destruction {kill} ; A11.13)',
  'game.describe.streetFightStays':
    '{unit} engage un combat de rue contre {vehicle} en {road} depuis {from} (tir de réaction en combat rapproché, A11.8) : sur les barbelés à cet endroit, il reste sur place',
  'game.describe.streetFightBack':
    '{unit} engage un combat de rue contre {vehicle} en {road} depuis {from} (tir de réaction en combat rapproché, A11.8), puis revient',
  'game.describe.dcPlacementThrown':
    'Jet de position de la charge de démolition lancée contre {vehicle} (C7.346) : jet de deux dés {dr} = {final} → {result}',
  'game.describe.dcPlacement':
    'Placement de la charge de démolition contre {vehicle} : jet de deux dés {dr} = {final} → {result}',
  'game.describe.dcPlacementAerial':
    'position optimale : contre le blindage aérien {af} (facteur de destruction 16, C7.346)',
  'game.describe.dcPlacementArmor': 'contre le blindage (facteur de destruction 16)',
  'game.describe.dcPlacementCrew': 'attaque à pleine puissance contre l’équipage exposé seulement',
  'game.describe.dcPlacementArea':
    'Tir de zone contre les autres unités de l’emplacement : le blindé est épargné',
  'game.describe.radiolessMayLeave':
    '{vehicle} sans radio : jet de deux dés {dr} contre ≤ {need} → peut quitter son hexagone pendant cette phase de mouvement',
  'game.describe.radiolessMayNotLeave':
    '{vehicle} sans radio : jet de deux dés {dr} contre ≤ {need} → ne peut pas quitter son hexagone pendant cette phase de mouvement',
  'game.describe.radiolessRuleMayLeave':
    '{vehicle} sans radio ({rule}) : jet de deux dés {dr} contre ≤ {need} → peut quitter son hexagone pendant cette phase de mouvement',
  'game.describe.radiolessRuleMayNotLeave':
    '{vehicle} sans radio ({rule}) : jet de deux dés {dr} contre ≤ {need} → ne peut pas quitter son hexagone pendant cette phase de mouvement',
  'game.describe.immobilizationImmobilized':
    '{vehicle} entre en {hex} : jet de deux dés {dr} contre ≥ {atLeast} → immobilisé',
  'game.describe.immobilizationCarriesOn':
    '{vehicle} entre en {hex} : jet de deux dés {dr} contre ≥ {atLeast} → continue',
  'game.describe.immobilizationRuleImmobilized':
    '{vehicle} entre en {hex} ({rule}) : jet de deux dés {dr} contre ≥ {atLeast} → immobilisé',
  'game.describe.immobilizationRuleCarriesOn':
    '{vehicle} entre en {hex} ({rule}) : jet de deux dés {dr} contre ≥ {atLeast} → continue',
  'game.describe.ssrSniperHit':
    'Attaque de tireur d’élite sur {hex} : jet d’un dé {dr} → {target} : {effect}',
  'game.describe.ssrSniperNoEffect':
    'Attaque de tireur d’élite sur {hex} : jet d’un dé {dr} → sans effet',
  'game.describe.ssrSniperRuleHit':
    'Attaque de tireur d’élite ({rule}) sur {hex} : jet d’un dé {dr} → {target} : {effect}',
  'game.describe.ssrSniperRuleNoEffect':
    'Attaque de tireur d’élite ({rule}) sur {hex} : jet d’un dé {dr} → sans effet',
  'game.describe.obaContact':
    '{label} ({rule}) : {observer} demande une mission de tir sur {hex} : jet d’un dé {dr} contre ≤ {need} → contact, elle tombera au début de la phase de tir d’exploitation (il en reste {left})',
  'game.describe.obaNoContact':
    '{label} ({rule}) : {observer} demande une mission de tir sur {hex} : jet d’un dé {dr} contre ≤ {need} → pas de contact',
  'game.describe.obaNoLos':
    '{label} ({rule}) : {observer} demande une mission de tir sur {hex} mais n’a pas de ligne de vue vers cet hexagone : pas de contact, la tentative de cette phase est perdue',
  'game.describe.obaLandedOnTarget':
    '{label} ({rule}) tombe : jet d’un dé {dr} → sur la cible en {target} ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
  'game.describe.obaLandedOnTargetDirection':
    '{label} ({rule}) tombe : jet d’un dé {dr}, direction : jet d’un dé {directionDr} → sur la cible en {target} ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
  'game.describe.obaLandedScatter': {
    one: '{label} ({rule}) tombe : jet d’un dé {dr} → à {count} hexagone de {target}, direction {toward}, en {landing} ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
    other:
      '{label} ({rule}) tombe : jet d’un dé {dr} → à {count} hexagones de {target}, direction {toward}, en {landing} ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
  },
  'game.describe.obaLandedScatterDirection': {
    one: '{label} ({rule}) tombe : jet d’un dé {dr}, direction : jet d’un dé {directionDr} → à {count} hexagone de {target}, direction {toward}, en {landing} ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
    other:
      '{label} ({rule}) tombe : jet d’un dé {dr}, direction : jet d’un dé {directionDr} → à {count} hexagones de {target}, direction {toward}, en {landing} ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
  },
  'game.describe.obaLandedOffMap': {
    one: '{label} ({rule}) tombe : jet d’un dé {dr} → à {count} hexagone de {target}, direction {toward}, hors de la carte ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
    other:
      '{label} ({rule}) tombe : jet d’un dé {dr} → à {count} hexagones de {target}, direction {toward}, hors de la carte ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
  },
  'game.describe.obaLandedOffMapDirection': {
    one: '{label} ({rule}) tombe : jet d’un dé {dr}, direction : jet d’un dé {directionDr} → à {count} hexagone de {target}, direction {toward}, hors de la carte ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
    other:
      '{label} ({rule}) tombe : jet d’un dé {dr}, direction : jet d’un dé {directionDr} → à {count} hexagones de {target}, direction {toward}, hors de la carte ; chaque unité de cet hexagone et des six hexagones qui l’entourent est attaquée',
  },
  'game.describe.stukaAttack': 'Attaque de Stuka sur {hex} : jet pour toucher {dr}',
  'game.describe.stukaAttackInfantry':
    'Attaque de Stuka sur {hex} : jet pour toucher {dr} → touche l’infanterie',
  'game.describe.stukaAttackRule': 'Attaque de Stuka ({rule}) sur {hex} : jet pour toucher {dr}',
  'game.describe.stukaAttackRuleInfantry':
    'Attaque de Stuka ({rule}) sur {hex} : jet pour toucher {dr} → touche l’infanterie',
  'game.describe.stukaAfv': '{vehicle} (jet final {final}) : {result}',
  'game.describe.stukaAfvToKill':
    '{vehicle} (jet final {final}, jet pour détruire {dr} contre {tk}) : {result}',
  'game.describe.footUnbog': {
    one: '{units} dépense quatre points de mouvement pour aider {vehicle} à se désenliser : {drm} au dé de couleur de son prochain jet de désenlisement (note de véhicule L)',
    other: '{units} dépensent quatre points de mouvement pour aider {vehicle} à se désenliser : {drm} au dé de couleur de son prochain jet de désenlisement (note de véhicule L)',
  },
  'game.describe.routShellholeOg': '{hex} comme terrain découvert ({mf} points de mouvement, B2.4)',
  'game.describe.vehicleBogCheckBogged':
    '{vehicle}, test d’enlisement en {hex} : jet de deux dés {dr} → enlisé',
  'game.describe.vehicleBogCheckPasses':
    '{vehicle}, test d’enlisement en {hex} : jet de deux dés {dr} → réussi',
  'game.describe.vehicleUnbogFreed':
    '{vehicle}, sortie d’enlisement : dé coloré {colored} × dé blanc {white}{mod} → libéré ({mp} PM pour démarrer)',
  'game.describe.vehicleUnbogMired':
    '{vehicle}, sortie d’enlisement : dé coloré {colored} × dé blanc {white}{mod} → embourbé',
  'game.describe.vehicleUnbogImmobilized':
    '{vehicle}, sortie d’enlisement : dé coloré {colored} × dé blanc {white}{mod} → immobilisé',
  'game.describe.gunCaToFire': {
    one: '{gun} pivote de {count} sommet d’hexagone pour tirer',
    other: '{gun} pivote de {count} sommets d’hexagone pour tirer',
  },
  'game.describe.gunCaNoAmmo': {
    one: '{gun} pivote en arrière de {count} sommet d’hexagone : faute de munitions, il n’a jamais pivoté',
    other:
      '{gun} pivote en arrière de {count} sommets d’hexagone : faute de munitions, il n’a jamais pivoté',
  },
  'game.describe.gunCaPushed': {
    one: '{gun} pivote de {count} sommet d’hexagone en étant poussé',
    other: '{gun} pivote de {count} sommets d’hexagone en étant poussé',
  },
  'game.describe.gunCaLimber': {
    one: '{gun} pivote de {count} sommet d’hexagone lors de sa mise en avant-train ou en batterie',
    other:
      '{gun} pivote de {count} sommets d’hexagone lors de sa mise en avant-train ou en batterie',
  },
  'game.describe.gunCaTow': {
    one: '{gun} pivote de {count} sommet d’hexagone lorsqu’il est attelé ou dételé',
    other: '{gun} pivote de {count} sommets d’hexagone lorsqu’il est attelé ou dételé',
  },
  'game.describe.gunCaVehicle': {
    one: '{gun} pivote de {count} sommet d’hexagone avec son véhicule (embarqué)',
    other: '{gun} pivote de {count} sommets d’hexagone avec son véhicule (embarqué)',
  },
  'game.describe.gunCaEndOfPhase': {
    one: '{gun} pivote de {count} sommet d’hexagone (fin de la phase de tir : il ne peut plus bouger pendant ce tour de joueur)',
    other:
      '{gun} pivote de {count} sommets d’hexagone (fin de la phase de tir : il ne peut plus bouger pendant ce tour de joueur)',
  },
  'game.describe.vehicleFaced':
    '{vehicle} fait pivoter {parts} sans point de mouvement (fin de la phase de tir : il ne tire plus pendant cette phase)',
  'game.describe.vehicleFacedNoMove':
    '{vehicle} fait pivoter {parts} sans point de mouvement (fin de la phase de tir : il ne tire plus pendant cette phase et ne bouge pas pendant ce tour de joueur)',
  'game.describe.gunDirectHitElim':
    'Coup direct : {gun} subit le {result} aux deux dés {dr}, éliminé avec l’infanterie qui le sert (C11.4, C11.6)',
  'game.describe.gunDirectHitMalf':
    'Coup direct : {gun} subit une réduction aux deux dés {dr}, en panne, et l’infanterie qui le sert subit une réduction par perte (C11.4, C11.6)',
  'game.describe.gunDirectHitCh':
    'Coup critique : {gun} détruit avec l’infanterie qui le sert (C3.7, C11.4)',
  'game.describe.gunThMissed':
    'Manqués selon leur propre seuil pour toucher ({th} pour le tir) : {missed} (C11.2)',
  'game.describe.gunThMissedConcealed':
    'les unités dissimulées (+{extra} taille de cible et emplacement, A12.2)',
  'game.describe.gunRandomKia':
    '{gun} : jet d’un dé de destruction du canon {dr} : élimination directe, éliminé (A9.74, C11.6)',
  'game.describe.gunRandomK':
    '{gun} : jet d’un dé de destruction du canon {dr} : réduction, en panne (éliminé s’il l’était déjà) (A9.74, C11.6)',
  'game.describe.gunRandomNone':
    '{gun} : jet d’un dé de destruction du canon {dr} : sans effet (A9.74, C11.6)',
  'game.describe.gunEmplacementLost':
    '{gun} perd son emplacement : {unit} a renoncé à l’avantage du mur (C11.3, B9.322)',
  'game.describe.gunManhandleLowAmmo':
    '{gun} : un marqueur de munitions basses est placé dessus avant de le pousser (-2)',
  'game.describe.gunManhandleMoved':
    'Déplacement à bras de {gun} vers {hex} : jet de deux dés {dr} contre facteur de mise en mouvement {m} — déplacé, peut continuer',
  'game.describe.gunManhandleStopped':
    'Déplacement à bras de {gun} vers {hex} : jet de deux dés {dr} contre facteur de mise en mouvement {m} — déplacé, puis arrêté',
  'game.describe.gunManhandleNotMoved':
    'Déplacement à bras de {gun} vers {hex} : jet de deux dés {dr} contre facteur de mise en mouvement {m} — pas de déplacement',
  'game.describe.exitedPrisonerDouble':
    '{unit}, sorti comme prisonnier, compte à nouveau en fin de partie ({vp} points de victoire, A26.23)',
  'game.describe.exitedPrisoner':
    '{unit} quitte la carte comme prisonnier de {guard} ({vp} points de victoire de sortie pour le camp qui l’a capturé, doublés en fin de partie, A26.23)',
  'game.describe.exitedVp': '{unit} sort de la carte ({vp} PV)',
  'game.describe.usmcDeployPassed':
    'Test de tâche normal de {unit} pour se déployer : jet de deux dés {dr} contre {morale} — réussi : deux {halves}',
  'game.describe.usmcDeployPassedHalfSquads':
    'Test de tâche normal de {unit} pour se déployer : jet de deux dés {dr} contre {morale} — réussi : deux demi-groupes',
  'game.describe.usmcDeployFailed':
    'Test de tâche normal de {unit} pour se déployer : jet de deux dés {dr} contre {morale} — échec (SK4 8.4)',
  'game.describe.deployPassed':
    'Déploiement de {unit} sous la direction de {leader} : test de tâche normal, jet de deux dés {dr} contre {morale} — réussi : deux {halves} (A1.31)',
  'game.describe.deployFailed':
    'Déploiement de {unit} sous la direction de {leader} : test de tâche normal, jet de deux dés {dr} contre {morale} — échec : {squad} et {leader} n’entreprennent aucune autre action pendant cette phase de ralliement (A1.31)',
  'game.describe.deployOffboardPassed':
    'Déploiement de {unit} (hors carte) sous la direction de {leader} : test de tâche normal, jet de deux dés {dr} contre {morale} — réussi : deux {halves} (A1.31)',
  'game.describe.deployOffboardFailed':
    'Déploiement de {unit} (hors carte) sous la direction de {leader} : test de tâche normal, jet de deux dés {dr} contre {morale} — échec : {squad} et {leader} n’entreprennent aucune autre action pendant cette phase de ralliement (A1.31)',
  'game.describe.deployNoLeaderPassed':
    'Déploiement de {unit} sans chef : test de tâche normal, jet de deux dés {dr} contre {morale} — réussi : deux {halves} (A1.31 exception)',
  'game.describe.deployNoLeaderFailed':
    'Déploiement de {unit} sans chef : test de tâche normal, jet de deux dés {dr} contre {morale} — échec : {squad} n’entreprend aucune autre action pendant cette phase de ralliement (A1.31 exception)',
  'game.describe.deployOffboardNoLeaderPassed':
    'Déploiement de {unit} (hors carte) sans chef : test de tâche normal, jet de deux dés {dr} contre {morale} — réussi : deux {halves} (A1.31 exception)',
  'game.describe.deployOffboardNoLeaderFailed':
    'Déploiement de {unit} (hors carte) sans chef : test de tâche normal, jet de deux dés {dr} contre {morale} — échec : {squad} n’entreprend aucune autre action pendant cette phase de ralliement (A1.31 exception)',
  'game.describe.deployHalfSquads': 'demi-groupes',
  'game.describe.deployTheSquad': 'le groupe de combat',
  'game.describe.moveMinimum': {
    one: '{units} effectue un mouvement minimum vers {hex} ({cost} mouv.) : cloué et épuisé une fois terminé le tir initial contre lui (A4.134)',
    other:
      '{units} effectuent un mouvement minimum vers {hex} ({cost} mouv.) : cloués et épuisés une fois terminé le tir initial contre eux (A4.134)',
  },
  'game.describe.moveDoubleTime': '{units} : pas de charge (+1 mouv.) : épuisement (A4.5)',
  'game.describe.moveDashBypass': {
    one: '{units} fait un bond de {from} à {to} en contournant {road}, le long de ses côtés d’hexagone communs avec {along} (A4.63, A4.3)',
    other:
      '{units} font un bond de {from} à {to} en contournant {road}, le long de ses côtés d’hexagone communs avec {along} (A4.63, A4.3)',
  },
  'game.describe.moveDash': {
    one: '{units} fait un bond de {from} à {to} en traversant {road} (A4.63)',
    other: '{units} font un bond de {from} à {to} en traversant {road} (A4.63)',
  },
  'game.describe.ovrNtcPasses':
    'Test de tâche normal d’écrasement de {unit} : {dr} contre {morale} — réussi (A4.15)',
  'game.describe.ovrNtcFails':
    'Test de tâche normal d’écrasement de {unit} : {dr} contre {morale} — échec : plus de mouvement ni d’action pendant cette phase (A10.1) (A4.15)',
  'game.describe.ovrNtcLeaderPasses':
    'Test de tâche normal d’écrasement de {unit} (pour sa pile) : {dr} contre {morale} — réussi (A4.15)',
  'game.describe.ovrNtcLeaderFails':
    'Test de tâche normal d’écrasement de {unit} (pour sa pile) : {dr} contre {morale} — échec : plus de mouvement ni d’action pendant cette phase (A10.1) (A4.15)',
  'game.describe.ovrAnswerStays': '{smc} reste pour affronter l’écrasement (A4.151)',
  'game.describe.ovrAnswerSlips': '{smc} s’esquive devant l’écrasement (A4.151)',
  'game.describe.ovrSlipped': '{smc} s’esquive vers {hex}, sans subir de tir (A4.151)',
  'game.describe.tpbfMandatory':
    'Tir à bout portant triple obligatoire en {hex} : {units} (A8.312)',
  'game.describe.ovrCcEliminatedGoOn':
    'Combat rapproché pendant la phase de mouvement en {hex} : {smc} est éliminé ; poursuite possible pour {units} avec les facteurs de mouvement restants (A4.152)',
  'game.describe.ovrCcEliminated':
    'Combat rapproché pendant la phase de mouvement en {hex} : {smc} est éliminé ; personne ne poursuit son mouvement (A4.152)',
  'game.describe.ovrCcCapturedGoOn':
    'Combat rapproché pendant la phase de mouvement en {hex} : {smc} est capturé ; poursuite possible pour {units} avec les facteurs de mouvement restants (A4.152)',
  'game.describe.ovrCcCaptured':
    'Combat rapproché pendant la phase de mouvement en {hex} : {smc} est capturé ; personne ne poursuit son mouvement (A4.152)',
  'game.describe.ovrCcMelee':
    'Combat rapproché pendant la phase de mouvement en {hex} : {smc} survit : mêlée, nouveau combat rapproché pendant la phase de combat rapproché (A4.152)',
  'game.describe.ovrCcSurvives':
    'Combat rapproché pendant la phase de mouvement en {hex} : {smc} survit (A4.152)',
  'game.describe.recombined':
    'deux {halves} se recombinent en {squad} sous la direction de {leader} : aucune perte (A1.32)',
  'game.describe.recombinedHalfSquads':
    'deux demi-groupes se recombinent en {squad} sous la direction de {leader} : aucune perte (A1.32)',
  'game.describe.recombinedNoLeader':
    'deux {halves} se recombinent en {squad} sans qu’un chef soit nécessaire : aucune perte (A1.32 exception)',
  'game.describe.recombinedHalfSquadsNoLeader':
    'deux demi-groupes se recombinent en {squad} sans qu’un chef soit nécessaire : aucune perte (A1.32 exception)',
  'game.describe.usmcRecombined':
    '{squad} : deux demi-groupes se recombinent sous la direction de {leader} (SK4 8.4.1)',
  'game.describe.banzaiDeclaredVehicle':
    'Banzai ! {leader} charge seul {vehicle} en {hex} avec sa charge de démolition (règle spéciale de scénario 2 : dans son hexagone après le tir défensif initial, une attaque de combat rapproché avec une valeur de combat rapproché de 5, -3)',
  'game.describe.banzaiDeclared':
    'Banzai ! {leader} mène {units} vers {hex} (SK4 8.1.8.6 : 8 facteurs de mouvement, +1 au moral, un hexagone par impulsion)',
  'game.describe.banzaiStep': '{unit} charge {from} → {to} ({cost} mouv., impulsion {impulse})',
  'game.describe.banzaiImpulseOver':
    'Fin de l’impulsion {impulse} : {mf} mouv. décomptés à chaque unité Banzai ; le défenseur peut tirer sur chaque hexagone Banzai',
  'game.describe.banzaiImpulse':
    'Impulsion Banzai {impulse} : {units} avancent chacun d’un hexagone, puis le défenseur peut tirer (SK4 8.1.8.6)',
  'game.describe.humanWaveDeclared':
    'Vague humaine ! {leader} mène {units} depuis {hexes} vers {hex} (A25.23 : 8 facteurs de mouvement, +1 au moral, unités négligentes, un emplacement par impulsion)',
  'game.describe.humanWaveImpulse':
    'Impulsion de vague humaine {impulse} : {units} agissent chacun une fois, puis le défenseur peut tirer sur chaque emplacement (D14.31, D14.32)',
  'game.describe.humanWaveImpulseOver':
    'Fin de l’impulsion {impulse} : {mf} mouv. décomptés à chaque unité de vague humaine (D14.31)',
  'game.describe.humanWaveStepSurge':
    '{unit} déferle {from} → {to} ({cost} mouv., impulsion {impulse})',
  'game.describe.humanWaveStepSurgeOnly':
    '{unit} déferle {from} → {to} ({cost} mouv., impulsion {impulse}, sa seule option)',
  'game.describe.humanWaveStepSurgeForced':
    '{unit} déferle {from} → {to} ({cost} mouv., impulsion {impulse}, contraint d’aller vers l’ennemi (A25.233))',
  'game.describe.humanWaveStepSurgeOnlyForced':
    '{unit} déferle {from} → {to} ({cost} mouv., impulsion {impulse}, sa seule option, contraint d’aller vers l’ennemi (A25.233))',
  'game.describe.humanWaveStays': '{unit} reste sur place (A25.2322) : {why}',
  'game.describe.humanWaveOut': '{unit} n’est plus une unité de vague humaine : {why} (A25.234)',
  'game.describe.humanWaveMinimumMove':
    '{unit}, blessé, a dépensé son dernier facteur de mouvement en mouvement minimum : cloué et épuisé (A25.232, A4.134)',
  'game.describe.humanWavePtcExempt':
    '{unit} ne subit pas de test de fixation : une unité de vague humaine ne peut pas être clouée (A25.23)',
  'game.describe.jaLeaderPtc':
    'Test de fixation de {unit} : un chef japonais ne subit pas de test de fixation (SK4 8.1.7)',
  'game.describe.concealedWhySetup': 'un pion de dissimulation prévu par l’ordre de bataille',
  'game.describe.concealedWhyEndOfTurn':
    'hors de la ligne de vue de tout ennemi non démoralisé, en terrain de dissimulation, à la fin du tour de joueur',
  'game.describe.concealedWhyHipAct':
    'unité cachée placée sur la carte sous un « ? » pour agir (A12.31, A12.14)',
  'game.describe.concealedWhyComeOut': 'unité cachée apparue sous un « ? » (A12.31)',
  'game.describe.concealed': 'Dissimulation gagnée par {units} : {why}',
  'game.describe.concealedIn': 'Dissimulation gagnée par {units} en {hex} : {why}',
  'game.describe.concealmentCounter': 'Un pion de dissimulation {side}',
  'game.describe.concealmentCounterIn': 'Un pion de dissimulation {side} en {hex}',
  'game.describe.concealLostWhyCcReaction':
    'attaque en tir de réaction en combat rapproché dans la ligne de vue d’un ennemi en bon ordre (A12.141, D7.21)',
  'game.describe.concealLostWhySniper':
    'cible d’un jet d’un dé de tireur d’élite dans la ligne de vue d’un ennemi en bon ordre (A12.121, cas A/E ; A14.3)',
  'game.describe.concealLostWhyDetected': 'révélation par la détection (A12.15)',
  'game.describe.concealLostWhyFire': 'tir dans la ligne de vue d’un ennemi en bon ordre',
  'game.describe.concealLostWhyRcl':
    'a tiré au canon sans recul dans la ligne de vue d’un ennemi en bon ordre, à n’importe quelle portée (C12.22)',
  'game.describe.concealLostWhySmoke': 'tentative de fumée',
  'game.describe.concealLostWhyDc': 'tentative de placement de charge de démolition',
  'game.describe.concealLostWhyDcThrow':
    'lancer d’une charge de démolition dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyDcSet':
    'pose d’une charge de démolition dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyMoved':
    'déplacement sans mouvement d’assaut dans une ligne de vue ennemie',
  'game.describe.concealLostWhyOpen': 'en terrain dégagé dans une ligne de vue ennemie',
  'game.describe.concealLostWhyEntered': 'une unité ennemie a tenté d’entrer dans son hexagone',
  'game.describe.concealLostWhyEntering':
    'tentative d’entrer dans un hexagone occupé par un ennemi dissimulé ou caché ({rule})',
  'game.describe.concealLostWhyLeadership': 'usage de son modificateur de commandement',
  'game.describe.concealLostWhyReduced': 'réduction subie (A12.14)',
  'game.describe.concealLostWhyMelee':
    'fin de la phase de combat rapproché avec un ennemi non démoralisé dans son hexagone',
  'game.describe.concealLostWhySearched':
    'dans un emplacement fouillé avec succès (A12.152, cas A/F)',
  'game.describe.concealLostWhySearch':
    'fouille dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyMopUp':
    'nettoyage déclaré dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyBerserk':
    'passage à l’état furieux dans la ligne de vue d’un ennemi en bon ordre (A12.14, cas A/E)',
  'game.describe.concealLostWhyOverstacked':
    'en surempilement dans la ligne de vue d’un ennemi en bon ordre (A12.14, cas A/E)',
  'game.describe.concealLostWhyCaptured': 'capture (A12.121, cas A)',
  'game.describe.concealLostWhyIfe':
    'son canon a utilisé la puissance de feu en équivalent infanterie dans la ligne de vue d’un ennemi en bon ordre (A12.121, cas G)',
  'game.describe.concealLostWhyRange0':
    'son canon a tiré à portée nulle dans la ligne de vue d’un ennemi en bon ordre (A12.121, cas G)',
  'game.describe.concealLostWhyOpportunity':
    'désignation comme tireur d’opportunité dans la ligne de vue d’un ennemi en bon ordre (A12.14)',
  'game.describe.concealLostWhyTc':
    'test de tâche dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyLltc':
    'test pour perte de chef dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyEntrench':
    'tentative de retranchement dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyKindle':
    'tentative de mise à feu dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyPf':
    'test de Panzerfaust dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyMol':
    'test de cocktail Molotov dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhyClearance':
    'tentative de déblaiement dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C)',
  'game.describe.concealLostWhySniperCheck':
    'test de tireur d’élite dans la ligne de vue d’un ennemi en bon ordre (A12.141, cas C ; A14.4)',
  'game.describe.concealLostWhyCaseH':
    'hors du terrain de dissimulation dans la ligne de vue d’un ennemi en bon ordre (A12.2, cas H)',
  'game.describe.concealLostWhyMotion':
    'en mouvement dans la ligne de vue d’un ennemi en bon ordre (A12.2, cas B)',
  'game.describe.concealLostWhyVehicleHit':
    'véhicule touché par l’artillerie dans la ligne de vue d’un ennemi en bon ordre (A12.2, cas A)',
  'game.describe.concealLostWhyImmobilized':
    'immobilisé par des mines antichar dans la ligne de vue d’un ennemi en bon ordre (A12.2, cas A)',
  'game.describe.concealLostWhySmokeDispenser':
    'usage de son lance-pots fumigènes dans la ligne de vue d’un ennemi en bon ordre (A12.2, cas B)',
  'game.describe.concealLostWhyWpNmc':
    'test de moral normal dû au phosphore blanc subi dans la ligne de vue d’un ennemi en bon ordre (A24.31, A12.14, cas A/E)',
  'game.describe.concealLostWhyWreck':
    'réduit à l’état d’épave : une épave n’a pas d’équipage (A12.1)',
  'game.describe.concealLostWhyPushed':
    'poussée de son canon dans la ligne de vue d’un ennemi en bon ordre (A12.121, cas A)',
  'game.describe.concealLostWhyVehicleMoved':
    'dépense de points de mouvement dans la ligne de vue d’un ennemi en bon ordre (A12.2, cas B)',
  'game.describe.concealmentLost': 'Dissimulation perdue : {units} ({why})',
  'game.describe.concealmentLostIn': 'Dissimulation perdue : {units} en {hex} ({why})',
  'game.describe.dummyWhySearched': 'dans un emplacement fouillé avec succès (A12.152, cas A/F)',
  'game.describe.dummyWhyMoppedUp': 'dans un bâtiment nettoyé (A12.153, cas A/F)',
  'game.describe.dummyWhyDetected': 'aucune unité réelle à révéler (A12.15)',
  'game.describe.dummyWhyDetection':
    'le « ? » en mouvement ne pouvait montrer aucune unité réelle (A12.15)',
  'game.describe.dummyWhyAttacked':
    'un test de fixation ou pire dans la ligne de vue d’un ennemi en bon ordre (A12.14, cas A)',
  'game.describe.dummyWhyChecks': 'échec à un test de niveau de moral 7 (A12.14)',
  'game.describe.dummyWhyWp':
    'un test de moral normal dû au phosphore blanc dans la ligne de vue d’un ennemi en bon ordre (A24.31, A12.14, cas A)',
  'game.describe.dummyWhyBypass':
    'une unité ennemie y a terminé sa phase de mouvement en contournement (A12.151)',
  'game.describe.dummyWhyMines': 'aucune unité réelle à montrer au champ de mines (A12.11)',
  'game.describe.dummyWhyOpen':
    'entrée en terrain dégagé dans la ligne de vue d’un ennemi en bon ordre (A12.11)',
  'game.describe.dummyWhyMoved':
    'mouvement autre que d’assaut dans la ligne de vue d’un ennemi en bon ordre (A12.11)',
  'game.describe.dummyWhyNotEntered':
    'pas entré en jeu avant la fin de la phase de progression (A12.11)',
  'game.describe.dummyWhyVoluntary': 'retiré par son propriétaire (A12.14)',
  'game.describe.dummyWhyPaatc': 'échec à son test avant attaque contre un blindé (A12.41)',
  'game.describe.dummyWhyCc':
    'les leurres sont retirés avant la désignation du combat rapproché (A11.19)',
  'game.describe.dummyWhyVehicleMoved':
    'dépense de points de mouvement, comme le véhicule qu’il prétend être, dans la ligne de vue d’un ennemi en bon ordre (A12.11, A12.2, cas B)',
  'game.describe.dummyWhyCaseH':
    'se faisant passer pour un véhicule, hors du terrain de dissimulation, dans la ligne de vue d’un ennemi en bon ordre (A12.11, A12.2, cas H)',
  'game.describe.dummyWhyMotion':
    'se faisant passer pour un véhicule en mouvement, dans la ligne de vue d’un ennemi en bon ordre (A12.11, A12.2, cas B)',
  'game.describe.dummyWhyStrip':
    'une unité ennemie dissimulée a été montrée pour l’y contraindre (A12.14)',
  'game.describe.dummyWhyHit':
    'une pile de leurres 5/8" touchée par l’artillerie (FAQ sur A12.11 & D4.2)',
  'game.describe.dummyWhyHindrance':
    'sa gêne visuelle de blindé aurait modifié une attaque, et il ne pouvait montrer aucun blindé (D9.4)',
  'game.describe.dummyWhyVolBreak':
    'une unité ennemie ADJACENTE a déclaré une démoralisation volontaire à cause de lui, et il ne cachait aucune unité (A10.41, A12.11)',
  'game.describe.ftUnseenHidden':
    '{ft} attaque tout véhicule caché en {hex} : jet pour détruire, qu’il y en ait un ou non (+2 cas K ; A22.34, C7.344)',
  'game.describe.ftUnseenCz':
    '{ft} désigne d’avance le « ? » 5/8" en {hex} comme un blindé (+2 cas K ; A22.34, C7.344)',
  'game.describe.czNoVehicle':
    'Le coup au but sur le « ? » 5/8" en {hex} ne touche aucun véhicule : il n’y en a pas (C3.31)',
  'game.describe.czShownWhyStrip': 'pour retirer un « ? » ennemi (A12.14)',
  'game.describe.czShownWhyWa': 'pour conserver l’avantage du mur (B9.324)',
  'game.describe.czShownWhyMines': 'à un champ de mines où il entre (A12.11)',
  'game.describe.czShownWhyCc': 'son facteur de force en combat rapproché (A11.19)',
  'game.describe.czShownWhyForceOut':
    'pour forcer un canon ennemi caché ou un véhicule dissimulé à se révéler (A12.14, A12.34, A12.2)',
  'game.describe.czShownWhyPaatc':
    'un véhicule entrant dans l’emplacement d’un ennemi dissimulé, avant le test avant attaque contre un blindé que cela impose (A12.41, A12.15)',
  'game.describe.czShownWhyHindrance':
    'sa gêne visuelle de blindé modifie une attaque : pas une pile de leurres (D9.4)',
  'game.describe.czShownWhyDemanded': 'une unité autre qu’un leurre exigée, A12.15',
  'game.describe.searchEvery':
    'Fouille de {who} en {hex} (1 facteur de mouvement) : jet d’un dé {dr}, modificateur {drm}, final {final} : tous les hexagones accessibles sont fouillés ; tâche exclusive jusqu’à la fin du tour de joueur (A12.152)',
  'game.describe.searchOwn':
    'Fouille de {who} en {hex} (1 facteur de mouvement) : jet d’un dé {dr}, modificateur {drm}, final {final} : seul son propre hexagone est fouillé ; tâche exclusive jusqu’à la fin du tour de joueur (A12.152)',
  'game.describe.searchLeftOut': {
    one: 'Fouille de {who} en {hex} (1 facteur de mouvement) : jet d’un dé {dr}, modificateur {drm}, final {final} : {count} hexagone laissé de côté ; tâche exclusive jusqu’à la fin du tour de joueur (A12.152)',
    other:
      'Fouille de {who} en {hex} (1 facteur de mouvement) : jet d’un dé {dr}, modificateur {drm}, final {final} : {count} hexagones laissés de côté ; tâche exclusive jusqu’à la fin du tour de joueur (A12.152)',
  },
  'game.describe.searchHexes': 'Hexagones fouillés : {searched} (A12.152)',
  'game.describe.searchHexesLeftOut':
    'Hexagones fouillés : {searched} ; laissés de côté : {left} (A12.152)',
  'game.describe.searchFoundHidden':
    'un {unit} caché, placé sous un « ? » et révélé (A12.31, cas A/F)',
  'game.describe.searchFoundHiddenLevel':
    'un {unit} caché au niveau {level}, placé sous un « ? » et révélé (A12.31, cas A/F)',
  'game.describe.searchFoundLose': {
    one: '{units} perd son « ? » (cas A/F)',
    other: '{units} perdent leur « ? » (cas A/F)',
  },
  'game.describe.searchFoundFortifiedLevel':
    'le niveau {level} est un emplacement fortifié (B23.911)',
  'game.describe.searchFoundFortifiedGround':
    'le niveau du sol est un emplacement fortifié (B23.911)',
  'game.describe.searchFoundSetDc': 'une charge de démolition posée cachée, révélée (A23.72)',
  'game.describe.searchFoundSetDcLevel':
    'une charge de démolition posée cachée au niveau {level}, révélée (A23.72)',
  'game.describe.searchCasualty':
    'Pertes de fouille, camp {side} : jet d’un dé {dr}, modificateur {drm}, final {final} : {result} (A12.154)',
  'game.describe.searchCasualtyUndecided':
    'Pertes de fouille, camp {side} : jet d’un dé {dr} (modificateur non affiché : il n’a pas décidé du résultat) : {result} (A12.154)',
  'game.describe.mopUpCasualty':
    'Pertes de nettoyage, camp {side} : jet d’un dé {dr}, modificateur {drm}, final {final} : {result} (A12.154)',
  'game.describe.mopUpCasualtyUndecided':
    'Pertes de nettoyage, camp {side} : jet d’un dé {dr} (modificateur non affiché : il n’a pas décidé du résultat) : {result} (A12.154)',
  'game.describe.mopUp': {
    one: '{units} nettoie {building} : tâche exclusive jusqu’à la fin du tour de joueur (A12.153)',
    other:
      '{units} nettoient {building} : tâche exclusive jusqu’à la fin du tour de joueur (A12.153)',
  },
  'game.describe.mopUpSecured':
    'sécurisé : contrôle du camp {side} sur le bâtiment et tous ses emplacements',
  'game.describe.mopUpFortified': '{hex} est un emplacement fortifié (B23.911)',
  'game.describe.mopUpResult': '{results} (A12.153)',
  'game.describe.mopUpNoGuard':
    '{unit} ne peut pas se rendre : aucune unité du bâtiment n’a la place de le garder (A20.51)',
  'game.describe.czOvr':
    'La détection ne révèle que {smc} en {hex} : l’ATTAQUANT tente un écrasement par l’infanterie, et toute autre unité réelle présente doit être révélée (A12.15, A4.15)',
  'game.describe.bounceDetected':
    '{units} : refoulement depuis {hex} par la détection : perte du « ? » et fin de la phase de mouvement sur place, où les facteurs de mouvement sont dépensés (A12.15)',
  'game.describe.bounceConcealed':
    '{units} : arrêt devant {hex}, qui ne contenait qu’une pile dissimulée (SK4 8.3.2) ; les facteurs de mouvement sont dépensés sur place',
  'game.describe.hutWhyKia': 'un résultat d’élimination directe à l’intérieur',
  'game.describe.hutCollapsed':
    'La hutte en {hex} s’effondre ({why}) : plus de modificateur de terrain désormais',
  'game.describe.hutPtcPinned': '{unit}, test de fixation contre 8 : jet de deux dés {dr} → cloué',
  'game.describe.hutPtcPasses': '{unit}, test de fixation contre 8 : jet de deux dés {dr} → réussi',
  'game.describe.bambooEntered':
    '{units} dans les bambous de {hex} : tous les facteurs de mouvement dépensés (+1 pour le tir défensif initial) ; chaque unité est épuisée et clouée une fois le tir terminé',
  'game.describe.hipWhySeen':
    'un ennemi en bon ordre à 16 hexagones ou moins a une ligne de vue vers lui en terrain dégagé',
  'game.describe.hipWhyEntered': 'une unité ennemie a tenté d’entrer dans son hexagone',
  'game.describe.hipWhyAdvanced': 'une unité ennemie a progressé dans son hexagone',
  'game.describe.hipWhyManhandle': 'il a été déplacé à bras',
  'game.describe.hipWhyBerserk':
    'il est devenu furieux dans la ligne de vue d’un ennemi en bon ordre (A12.14, A12.3)',
  'game.describe.hipWhyOverstacked':
    'il est en surempilement dans la ligne de vue d’un ennemi en bon ordre (A12.14, A12.3)',
  'game.describe.hipWhyVoluntary':
    'révélé plutôt que de subir le test avant attaque contre un blindé qu’impose l’entrée d’un véhicule ennemi dans son emplacement (A12.41, A12.3)',
  'game.describe.hipWhyPaatc':
    'échec au test avant attaque contre un blindé qu’impose l’entrée d’un véhicule ennemi dans son emplacement, et cloué (A12.41, A12.3)',
  'game.describe.hipWhySearch': 'trouvé par une fouille (A12.152)',
  'game.describe.hipWhyWpNmc':
    'du phosphore blanc a été placé dans son emplacement (A24.31, A12.3)',
  'game.describe.hipWhyCaseH':
    'sur la route, hors du terrain de dissimulation, dans la ligne de vue d’un ennemi en bon ordre (A12.2, A12.3, cas H)',
  'game.describe.hipCzPlaced':
    'Un « ? » est placé en {hex} : une unité cachée hors du terrain de dissimulation s’y trouve dans la ligne de vue d’une unité terrestre ennemie en bon ordre (A12.34)',
  'game.describe.hipBeneathCz':
    '{unit} caché en {hex} passe sous un « ? » : hors du terrain de dissimulation, il est dans la ligne de vue d’une unité terrestre ennemie en bon ordre (A12.34)',
  'game.describe.c1obaContact':
    '{battery} : {what}, jet de deux dés {dr}{drm}, il faut ≤ {need} : {result}',
  'game.describe.c1obaContactBy':
    '{battery} : {by} fait un jet de deux dés de {what} {dr}{drm}, il faut ≤ {need} : {result}',
  'game.describe.c1obaContactAuto':
    '{battery} : l’observateur hors carte établit le contact (automatique, C1.63)',
  'game.describe.c1obaWhatContact': 'Contact radio',
  'game.describe.c1obaWhatMaintenance': 'Maintien',
  'game.describe.c1obaWhatPhone': 'Contact par téléphone de campagne',
  'game.describe.c1obaFailed': 'pas de contact',
  'game.describe.c1obaPhoneBroke': '12 original : le téléphone de campagne est éliminé (C1.23)',
  'game.describe.c1obaDrawBlack':
    '{battery} : jeton d’accès à la batterie tiré : noir, accès (C1.21)',
  'game.describe.c1obaDrawRed':
    '{battery} : jeton d’accès à la batterie tiré : rouge, pas d’accès (C1.21)',
  'game.describe.c1obaDrawLost':
    '{battery} : deuxième jeton rouge tiré : accès à la batterie perdu pour le scénario (C1.21)',
  'game.describe.c1obaLostVoluntary':
    '{battery} : contact abandonné volontairement ({why}) : accès à la batterie perdu (C1.22)',
  'game.describe.c1obaLostInvoluntary':
    '{battery} : contact perdu ({why}) ; accès à la batterie conservé (C1.22)',
  'game.describe.c1obaWhyNotGoodOrder': 'l’observateur n’est plus en bon ordre, C1.61',
  'game.describe.c1obaLineCut':
    '{battery} : la ligne du téléphone de campagne est coupée et le téléphone retiré (C1.23)',
  'game.describe.e12CreepBlack':
    '{battery} : le tirage d’accès du barrage roulant est noir : il commence au premier tour de jeu (E12.72)',
  'game.describe.e12CreepTiming':
    '{battery} : le tirage d’accès du barrage roulant est rouge ; jet d’un dé de délai {dr} : {n} tour(s) d’avant-partie (E12.72)',
  'game.describe.e12CreepLiftTurns':
    '{battery} : le barrage roulant se lève, ses {n} tours de jeu écoulés (E12.76)',
  'game.describe.e12CreepLiftNone':
    '{battery} : le barrage roulant se lève : aucun hexagone plus proche de son hexagone de visée vers lequel le corriger (E12.76)',
  'game.describe.e1IrUsageOk':
    '{weapon} : jet d’un dé d’utilisation de l’obus éclairant {dr} : réussi (E1.931)',
  'game.describe.e1IrUsageFail':
    '{weapon} : jet d’un dé d’utilisation de l’obus éclairant {dr} : échec, pas d’obus éclairant (E1.931)',
  'game.describe.e1IrMalf':
    '{weapon} : jet pour toucher aux deux dés de l’obus éclairant {dr} ≥ facteur de panne {b} : panne, pas d’obus éclairant (E1.932)',
  'game.describe.e1IrFired': {
    one: '{weapon} : obus éclairant par la méthode {method} sur {from} ; 2 dés {white}+{coloured} : {count} hexagone vers {hex} (E1.932)',
    other:
      '{weapon} : obus éclairant par la méthode {method} sur {from} ; 2 dés {white}+{coloured} : {count} hexagones vers {hex} (E1.932)',
  },
  'game.describe.e1IrDone':
    '{battery} : mission de tir d’obus éclairants terminée ; {n} jeton(s) noir(s) remis dans la pioche (E1.931)',
  'game.describe.e1Gunflash': 'Lueur de départ en {hexes} (E1.8)',
  'game.describe.e1ClearedFlash':
    'Fin de la phase de tir d’exploitation : les lueurs de départ du tir initial et du tir final sont retirées (E1.8)',
  'game.describe.e1ClearedTurn':
    'Nouveau tour de joueur : les lueurs de départ et les obus éclairants sont retirés (E1.8, E1.923)',
  'game.describe.e7Sighted':
    '{battery} : avion d’observation au-dessus de {edge} : test de tâche de repérage aux deux dés {dr}{drm} = {final} : cible repérée vers {hex} (E7.61)',
  'game.describe.e7NotSighted':
    '{battery} : avion d’observation au-dessus de {edge} : test de tâche de repérage aux deux dés {dr}{drm} = {final} : aucune cible repérée vers {hex} (E7.61)',
  'game.describe.e7MistakeTail': ' ; une attaque par erreur (E7.62)',
  'game.describe.e7RecallTail': ' ; l’avion est rappelé à la fin de la phase (E7.31)',
  'game.describe.e7EdgeOwn':
    '{battery} : l’avion d’observation observe désormais depuis {hex} (E7.61)',
  'game.describe.e7Edge':
    '{battery} : le camp {side} déplace l’avion d’observation en {hex} pour son attaque par erreur (E7.62)',
  'game.describe.e7Recall': '{battery} : l’avion d’observation est rappelé (E7.31)',
  'game.describe.e7Mistake': '{battery} : attaque par erreur sur {unit} en {hex} (E7.62)',
  'game.describe.c1obaAr': '{battery} : demande de tir placée en {hex} (C1.3)',
  'game.describe.c1obaArCorrect':
    '{battery} : demande de tir placée en {hex} pour une correction (C1.4)',
  'game.describe.c1obaArMistaken':
    '{battery} : la demande de tir {side} en {hex} corrige le tir d’efficacité de l’attaque par erreur (E7.62)',
  'game.describe.c1obaNoLos':
    '{battery} : pas de ligne de vue vers {hex} ; la demande de tir est retirée et l’observateur a terminé pour la phase (C1.3)',
  'game.describe.c1obaAccHit':
    '{battery} : jet de précision d’un dé {dr}{drm}, il faut ≤ {need} : précis (C1.3)',
  'game.describe.c1obaAccMiss':
    '{battery} : jet de précision d’un dé {dr}{drm}, il faut ≤ {need} : imprécis (C1.3)',
  'game.describe.c1obaAccImpossible':
    '{battery} : modif. {drm} contre ≤ {need} ; il ne peut pas être précis, donc pas de jet d’un dé (C1.4)',
  'game.describe.c1obaAccNever':
    '{battery} : l’artillerie hors carte russe n’est jamais précise (A25.212)',
  'game.describe.c1obaAccRocket':
    '{battery} : l’artillerie à roquettes n’a pas de jet de précision ; son erreur est automatique (C1.9)',
  'game.describe.c1obaAccMust':
    '{battery} : il devait être corrigé, donc pas de jet de précision (C1.335)',
  'game.describe.c1obaError': {
    one: '{battery} : jet d’erreur aux deux dés, coloré {coloured}, blanc {white} : {count} hexagone vers le côté d’hexagone {coloured}, jusqu’en {to} (C1.31)',
    other:
      '{battery} : jet d’erreur aux deux dés, coloré {coloured}, blanc {white} : {count} hexagones vers le côté d’hexagone {coloured}, jusqu’en {to} (C1.31)',
  },
  'game.describe.c1obaErrorCreep':
    '{battery} : jet d’un dé d’erreur {dr} : un hexagone vers le côté d’hexagone {dr}, jusqu’en {to} (E12.74)',
  'game.describe.c1obaOffMap': 'un hexagone hors de la carte',
  'game.describe.c1obaSr': '{battery} : le coup de réglage tombe en {hex}',
  'game.describe.c1obaSrNoConvert':
    '{battery} : le coup de réglage tombe en {hex} ; il reste un coup de réglage, faute d’y remplir les conditions pour le convertir (C1.332, C1.333)',
  'game.describe.c1obaSrFromFfeC':
    '{battery} : le tir d’efficacité C est remplacé par un coup de réglage en {hex} (C1.341)',
  'game.describe.c1obaFfeType':
    '{battery} : tir d’efficacité 1 ({mission}) en {hex} (C1.333, C1.7)',
  'game.describe.c1obaFfeDirect':
    '{battery} : tir d’efficacité 1 ({mission}) en {hex}, sans coup de réglage : sa demande de tir était dans un hexagone préenregistré (C1.731)',
  'game.describe.c1obaFfeMistaken':
    '{battery} : tir d’efficacité 1 ({mission}) en {hex}, une attaque par erreur sans coup de réglage (E7.62)',
  'game.describe.c1obaFfeRocket':
    '{battery} : tir d’efficacité 1 ({mission}) en {hex}, là où sa demande de tir s’est arrêtée : l’artillerie à roquettes ne place pas de coup de réglage (C1.9)',
  'game.describe.c1obaPreReg':
    '{battery} : la demande de tir en {hex} est dans un hexagone préenregistré (C1.73)',
  'game.describe.c1obaPreRegDirect':
    '{battery} : la demande de tir en {hex} est dans un hexagone préenregistré ; un tir d’efficacité 1 de {mission} y tombe directement (C1.731)',
  'game.describe.c1obaAccPreRegHit':
    '{battery} : jet de précision d’un dé {dr}, il faut ≤ 4 dans un hexagone préenregistré : précis (C1.732)',
  'game.describe.c1obaAccPreRegMiss':
    '{battery} : jet de précision d’un dé {dr}, il faut ≤ 4 dans un hexagone préenregistré : imprécis (C1.732)',
  'game.describe.c1obaErrorHalved': {
    one: '{battery} : jet d’erreur aux deux dés, coloré {coloured}, blanc {white} divisé par deux : {count} hexagone vers le côté d’hexagone {coloured}, jusqu’en {to} (C1.31, C1.732)',
    other:
      '{battery} : jet d’erreur aux deux dés, coloré {coloured}, blanc {white} divisé par deux : {count} hexagones vers le côté d’hexagone {coloured}, jusqu’en {to} (C1.31, C1.732)',
  },
  'game.describe.c1obaFfeSmoke':
    '{battery} : {stage} en {hex} résolu : fumée en {smoke} ; {barred} hexagone(s) exclu(s) (C1.71)',
  'game.describe.c1obaFfeWp':
    '{battery} : {stage} en {hex} résolu : phosphore en {smoke} ; {rolls} (C1.71, C3.76)',
  'game.describe.c1obaFfeMoved': '{battery} : le tir d’efficacité est corrigé vers {hex} (C1.4)',
  'game.describe.c1obaFfeFire':
    '{battery} : {stage} en {hex} résolu, puissance {fp} par hexagone : {rolls} (C1.5)',
  'game.describe.c1obaFfeFireNone':
    '{battery} : {stage} en {hex} résolu : rien à attaquer dans la zone d’impact (C1.5)',
  'game.describe.c1obaFfeRoll': '{hex} 2 dés {dr}{ch} : {results}',
  'game.describe.c1obaFfeFlip': '{battery} : le tir d’efficacité en {hex} devient {to} (C1.5)',
  'game.describe.c1obaFfeEnter':
    '{battery} : le tir d’efficacité attaque les unités qui entrent en {hex} : jet de deux dés {dr}, final {final}, {result} (C1.51)',
  'game.describe.c1obaLeftSr': '{battery} : le coup de réglage est laissé en place (C1.331)',
  'game.describe.c1obaLeftFfe': '{battery} : le tir d’efficacité est laissé en place (C1.334)',
  'game.describe.c1obaRemoved':
    '{battery} : ses pions de demande de tir, de réglage et d’efficacité sont retirés',
  'game.describe.c1obaRemovedMistaken':
    '{battery} : le tir d’efficacité C de l’attaque par erreur est retiré : cette mission de tir est terminée (E7.62)',
  'game.describe.c1obaCancelled':
    '{battery} : la mission de tir est annulée ; l’accès à la batterie est perdu',
  'game.describe.c1obaKept':
    '{battery} : l’adversaire laisse la mission de tir se poursuivre (C1.3)',
  'game.logText.wordsColoredDr': 'jet du dé coloré|jet d’un dé coloré',
  'game.logText.wordsDr':
    'jet du dé blanc|jet d’un dé|Jet d’un dé|jet d’un dé :|1 dé :|1 dé|troisième dé|troisième dé :',
  'game.logText.wordsKeepsRof':
    'conserve la cadence de tir (|conserve sa cadence de tir (|conserve la cadence (|conserve sa cadence (',
} satisfies TranslationOf<typeof english>;
