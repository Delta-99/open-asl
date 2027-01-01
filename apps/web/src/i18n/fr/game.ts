import type { TranslationOf } from '..';
import type { game as english } from '../en/game';

/** The French text of the game log and play (src/game): the Cote 1664 terms of ASL, as the glossary gives them. */
export const game = {
  'game.appear.appearsOn': 'apparaît en {hexes}',
  'game.routWait.stillRoutingIn':
    'Déroute en cours ({who} en {hex}) : {where} avant qu’une autre unité puisse dérouter',
  'game.routWait.stillRouting':
    'Déroute en cours ({who}) : {where} avant qu’une autre unité puisse dérouter',
  'game.routWait.goOnInto': 'il lui faut encore gagner {hexes} (FIN DE DÉROUTE)',
  'game.routWait.endFirst': 'cette déroute doit d’abord s’achever',
  'game.routWait.goOnAway': 'il lui faut encore s’éloigner de l’ennemi',
  'game.setupReserve.noCarrier':
    'Placez chaque arme de soutien, ou gardez en réserve une unité capable de la porter.',
  'game.fieldOfFireDialog.title': 'Choisir le champ de tir',
  'game.fieldOfFireDialog.kicker': 'Avant le jet · A9.21',
  'game.fieldOfFireDialog.intro':
    'La cible se trouve dans plusieurs arcs de tir. Choisissez l’arc que chaque arme conservera pour ses tirs suivants dans cette phase.',
  'game.fieldOfFireDialog.weaponIn': '{weapon} en {hex}',
  'game.fieldOfFireDialog.arc':
    'Arc passant par {hexes} (les deux rangées d’hex limites comprises)',
  'game.fieldOfFireDialog.fire': 'Tirer',
  'game.fieldOfFireDialog.cancel': 'Annuler le tir',
  'game.gameOver.concede': 'Abandon : {side}',
  'game.gameOver.noUnitsLeft': '{side} : plus aucune unité',
  'game.gameOver.nothingLeft': 'Plus rien sur la carte ne peut changer le résultat',
  'game.gameOver.endedAfterTurn': 'La partie s’est terminée après le tour {turn}',
  'game.gameOver.suddenDeath': 'Victoire immédiate au tour {turn}, {phase}',
  'game.hipEntries.comeOut': 'Se révéler sous un « ? »',
  'game.hipEntries.comeOutGround': 'Se révéler sous un « ? » (niveau du sol)',
  'game.hipEntries.comeOutLevel': 'Se révéler sous un « ? » ({level})',
  'game.hipEntries.hint':
    'Gratuit, et sans activité : vos unités cachées ici sont placées sous un « ? », sans rien montrer de plus ; le « ? » reste jusqu’à ce qu’une cause de la table de Concealment le fasse perdre (ASLRB A12.31, A12.14)',
  'game.hipEntries.windowFirst':
    'Répondez d’abord à la fenêtre « ? » ouverte : ses choix révèlent vos unités cachées là où ils s’appliquent (ASLRB A12.32)',
  'game.targetDrm.ownDrm': '{unit} : {modifiers} (DRM {drm} contre cette cible)',
  'game.targetDrm.range': '{lo} à {hi}',
  'game.smoke.driftingWp': 'WP dérivant (+1)',
  'game.smoke.dispersedWp': 'WP dispersé (+1)',
  'game.smoke.wp': 'WP (+2)',
  'game.smoke.driftingFromCounter': 'Smoke dérivante d’un marqueur SMOKE (+2)',
  'game.smoke.driftingFromBlaze': 'Smoke dérivante d’un incendie (+2)',
  'game.smoke.dispersedSmoke': 'Smoke dispersée (+2)',
  'game.smoke.smoke': 'Smoke (+3)',
  'game.smoke.smokeGrenade': 'Grenade fumigène (+2)',
  'game.smoke.smokeGrenadeOnLevel': 'Grenade fumigène (+2) au niveau {level}',
  'game.smoke.wpGrenade': 'Grenade WP (+1, quatre niveaux)',
  'game.smoke.wpGrenadeOnLevel': 'Grenade WP (+1, quatre niveaux) au niveau {level}',
  'game.vehicleEntries.withoutFiring': '{what} sans tirer (met fin à ses tirs)…',
  'game.vehicleEntries.endsItsFire': '{what} (met fin à ses tirs)…',
  'game.vehicleEntries.smokeDispenserMphOnly':
    'Seulement en phase de mouvement ({rule}) : pendant la vôtre, quand l’AFV se déplace (1 MP), ou pendant celle de l’ennemi après un mouvement dans sa LOS, en Defensive First Fire ; jamais une fois que l’AFV a tiré pendant ce tour de joueur',
  'game.vehicleEntries.turnHint':
    'Pivoter sans MP en fin de phase, au lieu de tirer ({rule}) ; {after}',
  'game.vehicleEntries.turnAndFire':
    'Pour pivoter et tirer, choisissez « {entry} » et cliquez sur la cible hors de l’arc : le tir commence par le pivotement (DRM To Hit supplémentaire pour ce changement, SK4 3.2.4).',
  'game.vehicleEntries.turnAndFireFull':
    'Pour pivoter et tirer, choisissez « {entry} » et cliquez la cible hors de l’arc : le tir le fait d’abord pivoter (DRM To Hit du Case A pour le changement, ASLRB C5.1).',
  'game.pillboxRout.chipEnd': 'FIN DE DÉROUTE +{mf} MF',
  'game.pillboxRout.chipMf': '+{mf} MF',
  'game.pillboxRout.chipBarred': 'DÉROUTE INTERDITE',
  'game.pillboxRout.farEnd':
    'Casemate : FIN DE DÉROUTE, +{mf} MF pour y entrer (ASLRB B30.5, B30.41)',
  'game.pillboxRout.barred': 'Casemate interdite : {why}',
  'game.pillboxRout.nearEnd': 'Casemate : FIN DE DÉROUTE : +{mf} MF (ASLRB B30.5, B30.41)',
  'game.pillboxRout.nearEndOneExpenditure':
    'Casemate : FIN DE DÉROUTE : +{mf} MF, entrée en une seule dépense avec l’hex : pas d’Interdiction ici (ASLRB B30.5, B30.41)',
  'game.pillboxRout.near': 'Casemate : +{mf} MF (ASLRB B30.5, B30.41)',
  'game.pillboxRout.nearOneExpenditure':
    'Casemate : +{mf} MF, entrée en une seule dépense avec l’hex : pas d’Interdiction ici (ASLRB B30.5, B30.41)',
  'game.sprayingFire.label': 'Balayer {target} et {spray}',
  'game.sprayingFire.labelWho': 'Balayer {target} et {spray} : {who}',
  'game.sprayingFire.hint':
    'Un seul DR original attaque les deux Locations : chacune à demi-FP (toujours en Area Fire), avec sa propre portée, son TEM et sa Hindrance ; panne, ROF et marqueurs de tir une seule fois (ASLRB A9.5, A7.34)',
  'game.sprayingFire.none':
    'Aucune Location adjacente à la cible ne peut être balayée avec cette arme (ASLRB A9.5)',
  'game.sprayingFire.log': '(Tir de balayage sur {first} et {second})',
  'game.dmChoice.keep': 'Garder le DM',
  'game.dmChoice.keepOverstacked': 'Garder le DM (surempilement, A10.62)',
  'game.dmChoice.keepHint':
    'Son DM est retiré à la fin de la phase de ralliement. Gardez-le pour que l’unité puisse encore dérouter pendant la phase de déroute de ce tour (son prochain ralliement se fera alors à +4)',
  'game.dmChoice.remove': 'Retirer le DM',
  'game.dmChoice.removeOverstacked': 'Retirer le DM (surempilement : elle peut le garder, A10.62)',
  'game.dmChoice.removeOverstackedHint':
    'En surempilement dans un bois ou un bâtiment, l’unité peut y garder son DM (ASLRB A10.62) : elle le garde sauf si vous le retirez. Avec le DM, elle peut dérouter pendant la phase de déroute de ce tour, mais sa prochaine tentative de ralliement se fait à +4. Retiré, le DM disparaît à la fin de la phase de ralliement',
  'game.dmChoice.removeHint':
    'L’unité garde son DM sauf si vous le retirez ({rule}) : avec le DM, elle peut dérouter pendant la phase de déroute de ce tour, mais sa prochaine tentative de ralliement se fait à +4. Retiré, le DM disparaît à la fin de la phase de ralliement',
  'game.logText.coloredDie': 'dé coloré : {value}',
  'game.logText.coloredDieKeepsRof': 'dé coloré : {value} : ROF conservée',
  'game.logText.whiteDie': 'dé blanc : {value}',
  'game.logText.whiteDieKeepsRof': 'dé blanc : {value} : ROF conservée',
  'game.logText.keepsRof': 'ROF conservée',
  'game.cz58Move.movesAs': 'Se déplace comme …',
  'game.cz58Move.noType': 'Aucun type de véhicule à imiter',
  'game.cz58Move.movesAsType': 'Se déplace comme un {type} · {mp} MP',
  'game.cz58Move.movesAsHint':
    'La pile de leurres roule comme un {type} : ses MP, ses coûts de terrain et son arc de tir ; l’ennemi voit les MP dépensés, jamais le type (ASLRB A12.11, A12.16). Cliquez ensuite sur un hex vert devant, ou pivotez d’abord',
  'game.cz58Move.mpSpent': 'MP dépensés {spent}',
  'game.cz58Move.mfSpent': 'MF dépensés {spent}',
  'game.cz58Move.mpLeft': 'MP {left}/{allowance}',
  'game.cz58Move.mfLeft': 'MF {left}/{allowance}',
  'game.cz58Move.mfEach': 'MF {left}',
  'game.gurkha.hth': 'Corps à corps (Gurkha)',
  'game.gurkha.hthHint':
    'Faire de ce combat rapproché un corps à corps tant que dure la mêlée : facteurs de destruction rouges pour les deux camps, -1 à chaque attaque d’un Gurkha armé et non PIN contre de l’infanterie ; jamais par ou contre un véhicule ou l’occupant d’une casemate (ASLRB A25.43, J2.31)',
  'game.gurkha.card':
    'Gurkha : Commando (ELR 5), furtif sauf s’il est négligent ; CC en corps à corps à son choix ; jamais désorganisé, ne se rend jamais en RtPh (ASLRB A25.43)',
  'game.gurkha.cardGreen':
    'Gurkha : furtif sauf s’il est négligent ; CC en corps à corps à son choix ; jamais désorganisé, ne se rend jamais en RtPh (ASLRB A25.43)',
  'game.gurkha.anzacGreen': 'ANZAC : bleu, donc pas furtif (ASLRB A25.44)',
  'game.gurkha.anzac': 'ANZAC : furtif tant qu’il est en Good Order (ASLRB A25.44)',
  'game.gurkha.italian':
    'Italien non élite : toujours négligent ; sa capture ne donne pas de +1, et, prisonnier, il ne s’évade jamais (ASLRB A25.63, A25.64)',
  'game.gurkha.vsItalians':
    'Face à un OB entièrement italien : moral côté démoralisé +1 (ASLRB A25.9)',
  'game.gurkha.vsItaliansMorale':
    'Face à un OB entièrement italien : moral côté démoralisé {morale}, un de plus que le {printed} imprimé (ASLRB A25.9)',
  'game.nationality.ewdInOthers':
    'Doctrine de début de guerre : dès que l’infanterie bouge, le {afv} en {hex} et {others} AFV de plus ne peuvent plus bouger pendant cette MPh ; déplacez d’abord les AFV (ASLRB A25.212)',
  'game.nationality.ewdIn':
    'Doctrine de début de guerre : dès que l’infanterie bouge, le {afv} en {hex} ne peut plus bouger pendant cette MPh ; déplacez d’abord les AFV (ASLRB A25.212)',
  'game.nationality.ewdOthers':
    'Doctrine de début de guerre : dès que l’infanterie bouge, le {afv} et {others} AFV de plus ne peuvent plus bouger pendant cette MPh ; déplacez d’abord les AFV (ASLRB A25.212)',
  'game.nationality.ewd':
    'Doctrine de début de guerre : dès que l’infanterie bouge, le {afv} ne peut plus bouger pendant cette MPh ; déplacez d’abord les AFV (ASLRB A25.212)',
  'game.nationality.ssVsRussians':
    'SS face aux Russes : seulement démoralisé, jamais désorganisé ; ne se rend jamais (ASLRB A25.11)',
  'game.nationality.ssAssaultFire': 'Assault Fire : SS en 1944-45 (ASLRB A25.11)',
  'game.nationality.lateWarSs':
    'SS de fin de guerre : moral non souligné, remplacé en cas d’échec ELR (ASLRB A25.111)',
  'game.nationality.assaultEngineer':
    'Sapeur d’assaut : élite ; son Smoke Exponent ne peut pas être augmenté (ASLRB A25.01)',
  'game.nationality.volksgrenadier':
    'Volksgrenadier : devient fanatique par aguerrissement (ASLRB A25.13)',
  'game.nationality.formation': '{formation} : Depletion Numbers +1 (ASLRB A25.11, A25.2)',
  'game.nationality.eliteFormation':
    'Formation d’élite : Depletion Numbers +1 (ASLRB A25.11, A25.2)',
  'game.victory.controlled': 'Contrôlé par : {side} (A26.1)',
  'game.victory.controlledApart':
    'Contrôlé par : {side} ; son rez-de-chaussée par {ground} (A26.11)',
  'game.victory.nobody': 'personne',
  'game.nationality.bySsr': 'Par SSR : {status}',
  'game.nationality.ssrElrUnderscored':
    'Moral souligné, mais son ELR est fixé par SSR : remplacé normalement, et non par deux HS (ASLRB A19.132)',
  'game.nationality.elrOwn': 'ELR {own}, propre à l’unité : celui du camp est {side}',
  'game.nationality.elrOwnRefs':
    'ELR {own}, propre à l’unité : celui du camp est {side} (ASLRB {refs})',
  'game.opportunityFire.unit': 'Tir d’opportunité (A7.25) : {unit}',
  'game.opportunityFire.unitNth': 'Tir d’opportunité (A7.25) : {unit} ({nth} sur {count})',
  'game.opportunityFire.all': 'Tir d’opportunité (A7.25) : toutes les unités éligibles ici',
  'game.opportunityFire.group': 'Tir d’opportunité…',
  'game.opportunityFire.groupHint':
    'Désigner des tireurs d’opportunité en PFPh : ni tir d’appui ni mouvement maintenant ; pleine FP en AFPh (ASLRB A7.25)',
  'game.opportunityFire.subUnitNth': '{unit} ({nth} sur {count})',
  'game.opportunityFire.subAll': 'Toutes les unités éligibles ici',
  'game.opportunityFire.hint':
    'Placez l’unité sous le marqueur Bounding Fire avec ses armes : ni tir d’appui ni mouvement maintenant ; en AFPh, elle tire à pleine FP, garde sa ROF multiple et peut utiliser l’Intensive Fire (ASLRB A7.25)',
  'game.opportunityFire.hintWeapons':
    'Placez l’unité sous le marqueur Bounding Fire avec ses armes : ni tir d’appui ni mouvement maintenant ; en AFPh, elle tire à pleine FP, garde sa ROF multiple et peut utiliser l’Intensive Fire (ASLRB A7.25). Avec elle : {weapons}',
  'game.opportunityFire.designated':
    '{units} : tir d’opportunité désigné ; ni tir d’appui ni mouvement, pleine FP en AFPh (ASLRB A7.25)',
  'game.integrity.tipTally': {
    one: 'Battlefield Integrity de {side} (ASLRB A16) : décompte des pertes de {tally} BPV pour une base d’Integrity de {base} ; {count} perte antérieure de base d’Integrity.',
    other:
      'Battlefield Integrity de {side} (ASLRB A16) : décompte des pertes de {tally} BPV pour une base d’Integrity de {base} ; {count} pertes antérieures de base d’Integrity.',
  },
  'game.integrity.tipCheck':
    'Quand le décompte atteint la base, le camp {side} fait aussitôt un test ; un DR final ≥ 12 abaisse son ELR d’un niveau (A16.2, A16.21).',
  'game.integrity.tipNext': 'Prochain test : {cases} (total {net}).',
  'game.integrity.tipLost':
    'ELR perdu aux tests d’Integrity : {groups} ; un niveau regagné sur un DR final de récupération ≤ 2 (A16.3).',
  'game.integrity.lostGroup': '{group} {lost} (désormais {elr})',
  'game.integrity.lostUnderlined': 'moral souligné {lost} (désormais {elr})',
  'game.integrity.cellLosses': {
    one: '{tally}/{base} · {count} perte',
    other: '{tally}/{base} · {count} pertes',
  },
  'game.integrity.reinforcements':
    'Vos renforts sont arrivés : vous pouvez tenter une fois, pendant ce tour de joueur, de regagner un niveau d’ELR (A16.3).',
  'game.integrity.reinforcementsRaise':
    'Vos renforts sont arrivés et relèvent la base d’Integrity de {added}, à {base} (A16.12) : vous pouvez tenter une fois, pendant ce tour de joueur, de regagner un niveau d’ELR (A16.3).',
  'game.integrity.hardened':
    'Un de vos leaders vient de s’aguerrir : vous pouvez tenter aussitôt de regagner un niveau d’ELR (A16.3).',
  'game.integrity.success':
    'Un DR final ≤ 2 (un DR de {dr} ou moins) regagne un niveau, ELR {elr} → {next}, et efface le DRM de +{losses} dû aux pertes de base d’Integrity.',
  'game.integrity.successNoLoss':
    'Aucun ELR perdu : une réussite (DR final ≤ 2, soit un DR de {dr} ou moins) efface seulement le DRM de +{losses} dû aux pertes de base d’Integrity (A16.3).',
  'game.integrity.regainTitle': 'Tenter de regagner un niveau d’ELR ?',
  'game.integrity.drm': 'DRM (seuls les négatifs s’appliquent) : {cases}.',
  'game.integrity.drmNone': 'DRM : aucun (seuls les DRM négatifs s’appliquent).',
  'game.integrity.once': 'Cette possibilité ne peut pas être gardée pour plus tard (A16.3).',
  'game.routDesignation.groundMf': '{mf} MF',
  'game.routDesignation.levelMf': 'niveau {level} · {mf} MF',
  'game.routDesignation.badge': 'fin de déroute · {parts}',
  'game.routDesignation.toward': 'Dérouter vers {to} · {mf} MF (A10.51)',
  'game.routDesignation.towardHint':
    'Désignez {to} comme destination : l’unité doit tenter de l’atteindre pendant cette phase de déroute (ASLRB A10.51)',
  'game.routDesignation.towardRefused': 'Dérouter vers {to} (A10.51)',
  'game.routDesignation.previewVia':
    'Déroute vers {to} : {mf} MF par {via} ; pas d’Interdiction en chemin. Cliquez pour désigner cette destination (ASLRB A10.51).',
  'game.routDesignation.previewViaInterdiction':
    'Déroute vers {to} : {mf} MF par {via} ; l’Interdiction pourrait tomber en {hexes}. Cliquez pour désigner cette destination (ASLRB A10.51).',
  'game.routDesignation.previewInterdiction':
    'Déroute vers {to} : {mf} MF ; l’Interdiction pourrait tomber en {hexes}. Cliquez pour désigner cette destination (ASLRB A10.51).',
  'game.routDesignation.preview':
    'Déroute vers {to} : {mf} MF ; pas d’Interdiction en chemin. Cliquez pour désigner cette destination (ASLRB A10.51).',
  'game.deployEntries.deploy': 'Déployer {squad}',
  'game.deployEntries.deployInto': 'Déployer {squad} en deux {hs}',
  'game.deployEntries.deployBy': 'Déployer {squad} ({director})',
  'game.deployEntries.deployIntoBy': 'Déployer {squad} en deux {hs} ({director})',
  'game.deployEntries.director': '{leader} ({drm}) : NTC ≤ {ntc}',
  'game.deployEntries.directorKeepFirst':
    '{leader} ({drm}) : NTC ≤ {ntc} · ce pion pourra faire sauter la DC posée',
  'game.deployEntries.directorKeepSecond':
    '{leader} ({drm}) : NTC ≤ {ntc} · le nouveau HS pourra faire sauter la DC posée',
  'game.deployEntries.directedBy': 'Dirigé par {director}',
  'game.deployEntries.hint':
    'NTC : DR {drm} ≤ moral {morale}. Réussi ou non, le squad et le {leader} ne font rien d’autre pendant cette RPh (ASLRB A1.31)',
  'game.deployEntries.hintKeepFirst':
    'NTC : DR {drm} ≤ moral {morale}. Réussi ou non, le squad et le {leader} ne font rien d’autre pendant cette RPh (ASLRB A1.31) ; le squad peut faire sauter une DC posée : le HS de ce pion garde cette capacité, l’autre non (Q&A sur ASLRB A23.7)',
  'game.deployEntries.hintKeepSecond':
    'NTC : DR {drm} ≤ moral {morale}. Réussi ou non, le squad et le {leader} ne font rien d’autre pendant cette RPh (ASLRB A1.31) ; le squad peut faire sauter une DC posée : le nouveau HS garde cette capacité, l’autre non (Q&A sur ASLRB A23.7)',
  'game.deployEntries.noLeader': 'Aucun leader requis (désarmé) : NTC ≤ {ntc}',
  'game.deployEntries.spotterKeepSecond':
    '{option}, le nouveau HS gardant la désignation de Spotter',
  'game.deployEntries.noLeaderKeepFirst':
    'Aucun leader requis (désarmé) : NTC ≤ {ntc} · ce pion pourra faire sauter la DC posée',
  'game.deployEntries.noLeaderKeepSecond':
    'Aucun leader requis (désarmé) : NTC ≤ {ntc} · le nouveau HS pourra faire sauter la DC posée',
  'game.deployEntries.noLeaderHint':
    'NTC : DR ≤ moral {morale}, sans leader pour le modifier. Réussi ou non, le squad ne fait rien d’autre pendant cette RPh (ASLRB A1.31 EXC, A20.5)',
  'game.deployEntries.noLeaderHintKeepFirst':
    'NTC : DR ≤ moral {morale}, sans leader pour le modifier. Réussi ou non, le squad ne fait rien d’autre pendant cette RPh (ASLRB A1.31 EXC, A20.5) ; le squad peut faire sauter une DC posée : le HS de ce pion garde cette capacité, l’autre non (Q&A sur ASLRB A23.7)',
  'game.deployEntries.noLeaderHintKeepSecond':
    'NTC : DR ≤ moral {morale}, sans leader pour le modifier. Réussi ou non, le squad ne fait rien d’autre pendant cette RPh (ASLRB A1.31 EXC, A20.5) ; le squad peut faire sauter une DC posée : le nouveau HS garde cette capacité, l’autre non (Q&A sur ASLRB A23.7)',
  'game.deployEntries.guard': 'Gardien : automatique, sans leader ni NTC',
  'game.deployEntries.guardHint':
    'Un squad gardien non démoralisé se déploie en HS à tout moment, sans leader ni NTC ; les prisonniers restent au-dessus du premier HS tant qu’il a de la place (ASLRB A20.5, A1.31 EXC)',
  'game.deployEntries.unarmedSquad': 'Squad désarmé',
  'game.deployEntries.unarmedHs': 'HS désarmé',
  'game.deployEntries.pickLeader':
    'Choisissez le leader qui dirige le NTC, ou aucun quand il n’en faut pas (ASLRB A1.31)',
  'game.deployEntries.notNow': 'Pas maintenant',
  'game.deployEntries.recombine': 'Recombiner {a} + {b}',
  'game.deployEntries.recombineInto': 'Recombiner {a} + {b} en un {squad}',
  'game.deployEntries.recombinePermits': 'Recombiner {a} + {b} ({leader} l’autorise)',
  'game.deployEntries.recombineIntoPermits':
    'Recombiner {a} + {b} en un {squad} ({leader} l’autorise)',
  'game.deployEntries.permits': '{leader} l’autorise',
  'game.deployEntries.recombineNoLeader': 'Recombiner {a} + {b} (aucun leader requis)',
  'game.deployEntries.recombineIntoNoLeader':
    'Recombiner {a} + {b} en un {squad} (aucun leader requis)',
  'game.deployEntries.noLeaderNeeded': 'Aucun leader requis',
  'game.deployEntries.recombineNoLeaderHint':
    'Leur seule action pendant cette RPh ; aucun leader n’est requis pour deux demi-squads désarmés ou deux gardiens (ASLRB A1.32 EXC). Aucune perte.',
  'game.deployEntries.recombineHint':
    'Leur seule action pendant cette RPh ; le {leader} ne peut rien faire d’autre pendant cette RPh, sauf autoriser d’autres recombinaisons ici (ASLRB A1.32). Aucune perte.',
  'game.ftTarget.concealed': 'Lance-flammes contre le « ? » 5/8" (un AFV, s’il y en a un)',
  'game.ftTarget.concealedHint':
    'Prédésignez l’AFV dissimulé qui peut se trouver dessous : un DR de To Kill avec le cas K à +2. Un véhicule présent perd son « ? » et subit l’attaque ; une pile de leurres est retirée ; tout le reste est indemne et le FT est dépensé (Q&A sur A22.34 ; ASLRB C7.344)',
  'game.ftTarget.hidden': 'Lance-flammes contre un véhicule caché (s’il y en a un)',
  'game.ftTarget.hiddenHint':
    'Utilise le FT ; si aucun véhicule n’y est caché, l’attaque est perdue. Un DR de To Kill avec le cas K à +2 est fait dans tous les cas ; un véhicule caché n’est révélé que s’il est touché (Q&A sur A22.34 ; ASLRB C7.344)',
  'game.ftTarget.longRange': '½ à longue portée',
  'game.ftTarget.ce': '+1 CE',
  'game.ftTarget.openTopped': '+2 découvert',
  'game.ftTarget.ownHexRear': 'depuis le même hex, un coup à l’arrière, ASLRB D3.2',
  'game.ftTarget.afvHint':
    'Prédésignez l’AFV : TK {tk}. Un DR de To Kill sur la table HE et flammes, blindage ignoré ; DRM +2 s’il est dissimulé, chaque Hindrance, +2 s’il est en mouvement (ASLRB C7.344, C.8) ; à TK# final ou moins, il est détruit (C7.5), sinon un équipage CE subit une attaque collatérale (A22.34)',
  'game.ftTarget.afvHintFinal':
    'Prédésignez l’AFV : {final} (TK {tk}, +1 contre l’arrière ; ASLRB C7.344, C7.21). Un DR de To Kill sur la table HE et flammes, blindage ignoré ; DRM +2 s’il est dissimulé, chaque Hindrance, +2 s’il est en mouvement (ASLRB C7.344, C.8) ; à TK# final ou moins, il est détruit (C7.5), sinon un équipage CE subit une attaque collatérale (A22.34)',
  'game.ftTarget.afvHintFinalMods':
    'Prédésignez l’AFV : {final} (TK {tk}, {mods}, +1 contre l’arrière ; ASLRB C7.344, C7.21). Un DR de To Kill sur la table HE et flammes, blindage ignoré ; DRM +2 s’il est dissimulé, chaque Hindrance, +2 s’il est en mouvement (ASLRB C7.344, C.8) ; à TK# final ou moins, il est détruit (C7.5), sinon un équipage CE subit une attaque collatérale (A22.34)',
  'game.overstacking.hexLevel': '{hex} niveau {level}',
  'game.overstacking.badge': 'SUREMPILEMENT +{n}',
  'game.overstacking.badgeLevel': 'SUREMPILEMENT +{n} niveau {level}',
  'game.overstacking.squadEquivalents': {
    one: '{count} équivalent squad',
    other: '{count} équivalents squad',
  },
  'game.overstacking.vehicles': { one: '{count} véhicule', other: '{count} véhicules' },
  'game.overstacking.hintPersonnel':
    'Surnombre de {personnel} en {where} : +{n} à chaque attaque qui en part (A5.12), -{drm} aux attaques contre son personnel (A5.131 ; en MPh, seulement contre les unités qui se déplacent, A5.13)',
  'game.overstacking.hintVehicles':
    'Surnombre de {vehicles} en {where} : +{n} à chaque attaque qui en part (A5.12) ; un tir en Vehicle Target Type qui manque de peu peut toucher un autre véhicule présent (A5.132)',
  'game.overstacking.hintBoth':
    'Surnombre de {personnel} et de {vehicles} en {where} : +{n} à chaque attaque qui en part (A5.12), -{drm} aux attaques contre son personnel (A5.131 ; en MPh, seulement contre les unités qui se déplacent, A5.13) ; un tir en Vehicle Target Type qui manque de peu peut toucher un autre véhicule présent (A5.132)',
  'game.overstacking.stepMp': '{cost} MP (+{mf} surempilement, A5.11)',
  'game.overstacking.stepMf': '{cost} MF (+{mf} surempilement, A5.11)',
  'game.overstacking.overstacks':
    'Met {hex} en surempilement ({n} de trop) : +{n} aux attaques qui en partent, -{n} aux attaques qui le visent (A5.12, A5.131)',
  'game.overstacking.enterMp':
    '{hex} en surempilement de personnel : +{mf} MP pour y entrer (A5.11)',
  'game.overstacking.enterMf':
    '{hex} en surempilement de personnel : +{mf} MF pour y entrer (A5.11)',
  'game.overstacking.advance': '{cost} MF (+{extra} surempilement, A5.11)',
  'game.overstacking.advanceCx': {
    one: '{cost} MF : {who} devient CX (A4.72)',
    other: '{cost} MF : {who} deviennent CX (A4.72)',
  },
  'game.overstacking.advanceCxExtra': {
    one: '{cost} MF (+{extra} surempilement, A5.11) : {who} devient CX (A4.72)',
    other: '{cost} MF (+{extra} surempilement, A5.11) : {who} deviennent CX (A4.72)',
  },
  'game.overstacking.strayHit':
    '{target} manqué de {by} (< {vehicles} véhicules dans l’hex) : dr de surempilement {dr} < {vehicles}, touche {hit} (A5.132)',
  'game.overstacking.strayMiss':
    '{target} manqué de {by} (< {vehicles} véhicules dans l’hex) : dr de surempilement {dr}, aucun autre véhicule touché (A5.132)',
  'game.charge.target': 'cible de charge',
  'game.charge.targetLevel': 'cible de charge · niveau {level}',
  'game.charge.hover':
    'Charger cette cible (A15.43) : {hex}. Cliquez pour la charger ; seuls les déplacements vers elle sont alors mis en évidence.',
  'game.charge.hoverLevel':
    'Charger cette cible (A15.43) : {hex} niveau {level}. Cliquez pour la charger ; seuls les déplacements vers elle sont alors mis en évidence.',
  'game.charge.keep': 'Garder {kept}',
  'game.charge.keepNone': 'Ne garder aucune SW',
  'game.charge.keepHint':
    '{who} charge avec {kept} : aucune SW de 1 PP au-delà de son IPC (ASLRB A15.431)',
  'game.charge.keepHintAbandons':
    '{who} charge avec {kept} et abandonne {abandoned} dans sa Location : aucune SW de 1 PP au-delà de son IPC (ASLRB A15.431)',
  'game.charge.keepNoneHint':
    '{who} charge sans SW : aucune SW de 1 PP au-delà de son IPC (ASLRB A15.431)',
  'game.charge.keepNoneHintAbandons':
    '{who} charge sans SW et abandonne {abandoned} dans sa Location : aucune SW de 1 PP au-delà de son IPC (ASLRB A15.431)',
  'game.charge.keepMark': 'quelles SW garder ? · roue',
  'game.charge.harden': 'S’aguerrir au lieu de charger (A15.45, A15.44)',
  'game.charge.hardenHint': {
    one: 'Aucun chemin vers une unité ennemie connue dans sa LOS : {units} n’est plus Berserk et s’aguerrit à la place (ASLRB A15.45, A15.44)',
    other:
      'Aucun chemin vers une unité ennemie connue dans leur LOS : {units} ne sont plus Berserk et s’aguerrissent à la place (ASLRB A15.45, A15.44)',
  },
  'game.counterNotes.elite': 'Élite',
  'game.counterNotes.firstLine': 'Première ligne',
  'game.counterNotes.secondLine': 'Deuxième ligne',
  'game.counterNotes.green': 'Bleu',
  'game.counterNotes.conscript': 'Conscrit',
  'game.counterNotes.ammoHe': 'HE limité',
  'game.counterNotes.ammoAp': 'AP limité',
  'game.counterNotes.ammoHeat': 'HEAT',
  'game.counterNotes.ammoApcr': 'APCR',
  'game.counterNotes.ammoApds': 'APDS',
  'game.counterNotes.ammoSmoke': 'Smoke',
  'game.counterNotes.ammoWp': 'WP',
  'game.counterNotes.jan': 'janv.',
  'game.counterNotes.feb': 'févr.',
  'game.counterNotes.mar': 'mars',
  'game.counterNotes.apr': 'avr.',
  'game.counterNotes.may': 'mai',
  'game.counterNotes.jun': 'juin',
  'game.counterNotes.jul': 'juil.',
  'game.counterNotes.aug': 'août',
  'game.counterNotes.sep': 'sept.',
  'game.counterNotes.oct': 'oct.',
  'game.counterNotes.nov': 'nov.',
  'game.counterNotes.dec': 'déc.',
  'game.counterNotes.depletionFrom': '{n} dès {year}',
  'game.counterNotes.depletionFromMonth': '{n} dès {month} {year}',
  'game.counterNotes.specialAmmo': '{ammo}, Depletion Number {steps}',
  'game.counterNotes.specialAmmoPto': '{ammo}, Depletion Number {steps} (Pacifique seulement)',
  'game.counterNotes.specialAmmoEto': '{ammo}, Depletion Number {steps} (Europe)',
  'game.counterNotes.latwToHit': 'TH {th} à portée 0–{max}',
  'game.counterNotes.repairOne': 'réparation sur un dr de 1',
  'game.counterNotes.repair': 'réparation sur un dr ≤ {repair}',
  'game.counterNotes.lightMortar': 'mortier léger de {caliber}mm',
  'game.counterNotes.rclSw':
    'canon sans recul de {caliber}mm : tire sur la table To Hit, utilisation non qualifiée par un Squad ou un Half-Squad, jamais par un SMC seul (ASLRB C12.1, C12.2)',
  'game.counterNotes.rclBackblast':
    'Backblast : ne tire jamais depuis un bâtiment, des décombres, une casemate, une grotte ou un véhicule, ni (sauf le 57mm américain) depuis un retranchement ; les unités amies de sa Location et de l’hex arrière passent en TI (ASLRB C12.23, C12.3)',
  'game.counterNotes.lightMortarBarrel': 'mortier léger de {caliber}mm ({barrel})',
  'game.counterNotes.rangeSpan': 'portée {min}–{max}',
  'game.counterNotes.range': 'portée {range}',
  'game.counterNotes.pp': '{pp} PP',
  'game.counterNotes.fp': '{fp} FP',
  'game.counterNotes.rof': 'ROF {rof}',
  'game.counterNotes.kneeMortarHe': 'HE à 1–2 hex : ROF 1, pas d’Air Burst',
  'game.counterNotes.kneeMortarWp': 'WP seulement à 1–5 hex : ROF 1, dispersé, pas d’Air Burst',
  'game.counterNotes.kneeMortarSmoke': 'Smoke seulement à 3–10 hex',
  'game.counterNotes.breakdown': 'panne B{b}',
  'game.counterNotes.breakdownLowAmmo': 'panne B{b} (cerclé : manque de munitions)',
  'game.counterNotes.removedOnRepair6': 'retrait sur un dr de réparation de 6',
  'game.counterNotes.latwTable': 'table To Hit {type} {table}',
  'game.counterNotes.latwInfantry':
    'coup au but contre de l’infanterie en bâtiment : colonne {fp} FP',
  'game.counterNotes.latwX': 'X{x} : retrait sur un DR de TH original ≥ {x}',
  'game.counterNotes.heatToKill': 'HEAT To Kill {tk}',
  'game.counterNotes.noBackblast':
    'Pas de Backblast : tire depuis l’intérieur d’un bâtiment sans pénalité',
  'game.counterNotes.backblast':
    'Backblast depuis l’intérieur d’un bâtiment : +2 To Hit ou attaque de 1 FP sur l’hex',
  'game.counterNotes.swX': 'X{x} : retrait en cas de panne',
  'game.counterNotes.gun': 'canon {type} de {caliber}mm',
  'game.counterNotes.gunBarrel': 'canon {type} de {caliber}mm ({barrel})',
  'game.counterNotes.gunIfe': 'IFE {ife} FP (tire sur l’IFT comme une MG)',
  'game.counterNotes.noHe': 'pas de HE (AP seulement)',
  'game.counterNotes.noAp': 'pas d’AP',
  'game.counterNotes.noIntensive': 'pas d’Intensive Fire',
  'game.counterNotes.manhandling': 'Manhandling M{m}',
  'game.counterNotes.mount360': 'affût 360°',
  'game.counterNotes.nonTurreted': 'sans tourelle',
  'game.counterNotes.qsu': 'mise en batterie rapide',
  'game.counterNotes.limbered': 'ne peut pas se déplacer (Limbered)',
  'game.counterNotes.gunSmall': 'petite cible',
  'game.counterNotes.gunLarge': 'grande cible',
  'game.counterNotes.gunshield': 'bouclier',
  'game.counterNotes.unknown':
    'une pile ennemie dissimulée : ses pions ne peuvent pas être examinés ({rule})',
  'game.counterNotes.morale': 'moral {morale}',
  'game.counterNotes.leadership': 'DRM de leadership {drm}',
  'game.counterNotes.selfRallies': 'autoralliement',
  'game.counterNotes.brokenMorale': 'moral côté démoralisé {morale}',
  'game.counterNotes.elrReplacement': 'remplacement ELR : {unit}',
  'game.counterNotes.moraleBroken': 'moral {morale} ({broken} côté démoralisé)',
  'game.counterNotes.assaultFire': 'Assault Fire (FP soulignée)',
  'game.counterNotes.smokeExponent': 'Smoke Exponent {smoke}',
  'game.counterNotes.selfRalliesBoxed': 'autoralliement (moral encadré)',
  'game.counterNotes.elrExempt': 'pas de remplacement ELR (moral souligné)',
  'game.counterNotes.reducesTo': 'se réduit en {unit}',
  'game.counterNotes.turretFast': 'Tourelle rapide',
  'game.counterNotes.turretSlow': 'Tourelle lente',
  'game.counterNotes.turretRestricted': 'Tourelle lente restreinte',
  'game.counterNotes.turretOneMan': 'Tourelle monoplace',
  'game.counterNotes.turretNone': 'sans tourelle (MA en caisse)',
  'game.counterNotes.sizeVeryLarge': 'très grande cible (-2 To Hit)',
  'game.counterNotes.sizeLarge': 'grande cible (-1 To Hit)',
  'game.counterNotes.sizeSmall': 'petite cible (+1 To Hit)',
  'game.counterNotes.sizeVerySmall': 'très petite cible (+2 To Hit)',
  'game.counterNotes.groundPressureLow': 'faible pression au sol',
  'game.counterNotes.groundPressureHigh': 'forte pression au sol',
  'game.counterNotes.tracked': 'AFV entièrement chenillé',
  'game.counterNotes.armoredCar': 'Voiture blindée',
  'game.counterNotes.mp': '{mp} MP',
  'game.counterNotes.mpRed': '{mp} MP (rouge : DR de fiabilité mécanique à chaque démarrage)',
  'game.counterNotes.mpRedStall':
    '{mp} MP (rouge : DR de fiabilité mécanique à chaque démarrage, cale sur 11)',
  'game.counterNotes.armor': 'AF avant {front} / flanc {side} / arrière {rear}',
  'game.counterNotes.armorTurret':
    'AF avant {front} / flanc {side} / arrière {rear} (tourelle {turretFront} / {turretSide} / {turretRear})',
  'game.counterNotes.mainArmament': 'armement principal {gun}',
  'game.counterNotes.mainArmamentRof': 'armement principal {gun}, ROF {rof}',
  'game.counterNotes.ife': 'IFE {ife} FP',
  'game.counterNotes.bmg': 'BMG {fp}',
  'game.counterNotes.bmgFixed': 'BMG {fp} (fixe)',
  'game.counterNotes.cmg': 'CMG {fp}',
  'game.counterNotes.aamg': 'AAMG {fp}',
  'game.counterNotes.rmg': 'RMG {fp}',
  'game.counterNotes.rmgClock': 'RMG {fp} ({clock} h depuis le MA)',
  'game.counterNotes.machineGuns': 'mitrailleuses {mgs}',
  'game.counterNotes.smokeDispenser': 'Smoke Discharger {dispenser}',
  'game.counterNotes.openTopped': 'Découvert',
  'game.counterNotes.crewMorale': 'moral de l’équipage {morale}',
  'game.counterNotes.ce': 'CE : DRM +{drm}',
  'game.ccWithdrawal.forced': 'Démoralisé en mêlée : doit tenter de se replier (ASLRB A11.16)',
  'game.ccWithdrawal.keeps': 'garde {sw}',
  'game.ccWithdrawal.keepsNone': 'ne garde aucune SW',
  'game.ccWithdrawal.infiltration':
    'DR original {dr} : infiltration (A11.22). {side} : repli immédiat possible pour {units}, avant toute autre attaque : glissez une unité dans la zone de repli, puis cliquez sur sa Location sur la carte ; ou restez sur place.',
  'game.ccWithdrawal.endOfCc': 'Fin du combat rapproché : {parts}.',
  'game.ccWithdrawal.must':
    '{units} : repli obligatoire maintenant (A11.2) : cliquez sur l’unité dans la zone de repli, puis sur sa Location sur la carte',
  'game.ccWithdrawal.mustBroken':
    '{units} : repli obligatoire maintenant (A11.16) : cliquez sur l’unité dans la zone de repli, puis sur sa Location sur la carte',
  'game.ccWithdrawal.ambusher':
    'les unités qui ont réussi l’Ambush peuvent se replier avant la mêlée (A11.41) : {units}',
  'game.ccWithdrawal.street':
    'les unités en combat de rue peuvent revenir dans leur Location d’origine (A11.8) : {units}',
  'game.ccWithdrawal.cx': 'CX',
  'game.ccWithdrawal.level': 'niveau {level}',
  'game.ccWithdrawal.levelCx': 'niveau {level} CX',
  'game.ccWithdrawal.markWithdraw': 'repli',
  'game.ccWithdrawal.markWithdrawParts': 'repli · {parts}',
  'game.ccWithdrawal.markReturn': 'retour',
  'game.ccWithdrawal.markReturnParts': 'retour · {parts}',
  'game.ccWithdrawal.hoverWithdraw':
    'Replier {who} ici, {to} : {why}. Cliquez pour effectuer le repli.',
  'game.ccWithdrawal.hoverWithdrawCx':
    'Replier {who} ici, {to} (l’unité devient CX, A4.72) : {why}. Cliquez pour effectuer le repli.',
  'game.ccWithdrawal.hoverReturn':
    'Ramener {who} ici, {to} : retour à sa Location d’origine (ASLRB A11.8). Cliquez pour effectuer le retour.',
  'game.ccWithdrawal.hoverReturnCx':
    'Ramener {who} ici, {to} (l’unité devient CX, A4.72) : retour à sa Location d’origine (ASLRB A11.8). Cliquez pour effectuer le retour.',
  'game.ccWithdrawal.whyInfiltration': 'Infiltration (ASLRB A11.22)',
  'game.ccWithdrawal.whyAmbush': 'Repli après Ambush (ASLRB A11.41)',
  'game.ccWithdrawal.whyMelee': 'Repli hors de la mêlée (ASLRB A11.2, A11.21)',

  'game.twins.with': '{unit} avec {sw}',
  'game.twins.noSw': '{unit}, sans SW',
  'game.twins.withNth': '{unit} avec {sw} ({nth})',
  'game.twins.nthOnly': '{unit} ({nth})',
  'game.twins.first': '1er',
  'game.twins.second': '2e',
  'game.twins.third': '3e',
  'game.twins.nth': '{n}e',
  'game.commissar.makeAgain': 'Revenir au {was}',
  'game.commissar.makeAgainHint':
    'Garde le leader {was} : l’échange contre le commissaire politique {now} est annulé (ASLRB A25.22)',
  'game.commissar.make': 'Nommer un commissaire politique {now}',
  'game.commissar.makeHint':
    'Le {was} devient commissaire politique {now} quand vous confirmez le setup : il teste en premier, +1 au moral de l’infanterie qui l’accompagne, aucun DRM d’un autre leader à cet endroit ; il la rallie sans DM, avec remplacement en cas d’échec (ASLRB A25.22-A25.222)',
  'game.commissar.selfRally': 'Autoralliement du {name} (obligatoire)',
  'game.commissar.selfRallyHint':
    'Un commissaire politique démoralisé doit toujours tenter l’autoralliement, même avec un autre leader : le jet est fait d’office à la fin de votre RPh s’il n’a pas été fait (ASLRB A25.221) ; ni immunité au DM ni remplacement pour son propre jet',
  'game.commissar.rallyAll': 'Tout rallier (commissaire politique {name})',
  'game.commissar.rallyAllHint': {
    one: 'Obligatoire : jet fait d’office à la fin de votre RPh s’il n’a pas été fait. {count} unité démoralisée ici, chacune avec son propre DR, sans DM ; une unité qui échoue est remplacée par l’unité de qualité inférieure, sinon réduite ou éliminée (ASLRB A25.222)',
    other:
      'Obligatoire : jet fait d’office à la fin de votre RPh s’il n’a pas été fait. {count} unités démoralisées ici, chacune avec son propre DR, sans DM ; une unité qui échoue est remplacée par l’unité de qualité inférieure, sinon réduite ou éliminée (ASLRB A25.222)',
  },
  'game.commissar.dutySelfRally':
    '{name} (commissaire politique) doit tenter l’autoralliement : jet fait d’office à la fin de votre RPh s’il n’a pas été fait (ASLRB A25.221)',
  'game.commissar.dutyRallyAll': {
    one: '{name} (commissaire politique) doit rallier {count} unité démoralisée de sa Location (« Tout rallier ») : jet fait d’office à la fin de votre RPh s’il n’a pas été fait, sans DM (ASLRB A25.222)',
    other:
      '{name} (commissaire politique) doit rallier {count} unités démoralisées de sa Location (« Tout rallier ») : jet fait d’office à la fin de votre RPh s’il n’a pas été fait, sans DM (ASLRB A25.222)',
  },
  'game.commissar.card':
    'Commissaire politique : teste en premier ; pas de test de perte de leader pour lui, sa perte fait tester toutes les unités présentes ; +1 au moral de l’infanterie qui l’accompagne ; aucun DRM de moral d’un autre leader ici ; doit la rallier (ASLRB A25.221, A25.222)',
  'game.commissar.cardMorale':
    'Moral {morale} (+1 commissaire politique : {name} dans cette Location)',
  'game.grenades.smoke': 'Smoke…',
  'game.grenades.wp': 'WP…',
  'game.grenades.smokeBy': 'Smoke… · {unit} dr ≤ {need}',
  'game.grenades.wpBy': 'WP… · {unit} dr ≤ {need}',
  'game.grenades.allPlanned':
    'Chaque unité qui peut lancer a un lancer prévu : LANCER sur la carte les résout',
  'game.grenades.triedEvery': 'Smoke déjà tentée par chaque unité pendant cette MPh',
  'game.grenades.triedThis': 'Smoke déjà tentée par cette unité pendant cette MPh',
  'game.grenades.adding': 'Ajoute un lancer (déjà prévus : {count}) : {hint}',
  'game.grenades.throwsSmoke': '{unit} lance (Smoke Exponent {exponent})',
  'game.grenades.throwsWp': '{unit} lance (WP Exponent {exponent})',
  'game.grenades.grenades': 'Grenades',
  'game.grenades.skHint':
    '{who} : 1 MF dans cet hex ou 2 MF dans un hex adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs. Cliquez ensuite sur un hex ambre',
  'game.grenades.skHintMore':
    '{who} : 1 MF dans cet hex ou 2 MF dans un hex adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs. Cliquez ensuite sur un hex ambre ; d’autres unités peuvent lancer pour les mêmes MF (ASLRB A4.2)',
  'game.grenades.smokeHint':
    '{who} : 1 MF dans la Location de la pile, 2 MF dans toute autre Location de cet hex ou d’un hex adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs ; un marqueur SMOKE +2, haut de deux niveaux (ASLRB A24.1, A24.4). Cliquez ensuite sur un hex ambre',
  'game.grenades.smokeHintMore':
    '{who} : 1 MF dans la Location de la pile, 2 MF dans toute autre Location de cet hex ou d’un hex adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs ; un marqueur SMOKE +2, haut de deux niveaux (ASLRB A24.1, A24.4). Cliquez ensuite sur un hex ambre ; d’autres unités peuvent lancer pour les mêmes MF (ASLRB A4.2)',
  'game.grenades.wpHint':
    '{who} : 1 MF dans la Location de la pile, 2 MF dans toute autre Location de cet hex ou d’un hex adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs ; un marqueur WP +1, haut de quatre niveaux ; chaque unité de cette Location, amie ou ennemie, subit un NMC avec son TEM en DRM négatif (ASLRB A24.3, A24.31). Cliquez ensuite sur un hex ambre',
  'game.grenades.wpHintMore':
    '{who} : 1 MF dans la Location de la pile, 2 MF dans toute autre Location de cet hex ou d’un hex adjacent, dépensés par toute la pile en mouvement, qui peut alors subir des tirs ; un marqueur WP +1, haut de quatre niveaux ; chaque unité de cette Location, amie ou ennemie, subit un NMC avec son TEM en DRM négatif (ASLRB A24.3, A24.31). Cliquez ensuite sur un hex ambre ; d’autres unités peuvent lancer pour les mêmes MF (ASLRB A4.2)',
  'game.grenades.throwSmoke': '{unit} → {loc} Smoke dr ≤ {need}',
  'game.grenades.throwWp': '{unit} → {loc} WP dr ≤ {need}',
  'game.lastSeen.when': 'Tour {turn}, {side} {phase}',
  'game.lastSeen.uninspected':
    'Hors de la LOS de vos unités au sol en Good Order : examen impossible (A12.16)',
  'game.cz58Entries.stackHere':
    'Une pile de leurres ⅝" n’admet aucun autre « ? » ni aucune unité dessous dans sa Location : cet hex a déjà une pile « ? » (ASLRB A12.11)',
  'game.cz58Entries.notEnough':
    'Plus assez de « ? » : l’OB en donne {total}, et une pile de leurres en demande deux (A12.1 note 18)',
  'game.cz58Entries.addVehicle':
    'Ajouter une pile de leurres ⅝" (2 « ? ») comme véhicule (« ? » restants : {left} sur {total})',
  'game.cz58Entries.addGun':
    'Ajouter une pile de leurres ⅝" (2 « ? ») comme canon en emplacement (« ? » restants : {left} sur {total})',
  'game.cz58Entries.addVehicleHint':
    'Deux « ? » 5/8" sans rien dessous, qui se font passer pour un véhicule : l’ennemi voit la pile comme un véhicule dissimulé, soit un « ? » 5/8" avec un arc de tir (ASLRB A12.11, A12.2) ; ce choix n’est jamais montré',
  'game.cz58Entries.addGunHint':
    'Deux « ? » 5/8" sans rien dessous, qui se font passer pour un canon en emplacement : l’ennemi voit la pile comme un canon en emplacement dissimulé, sans le TEM d’emplacement, soit un « ? » 5/8" avec un arc de tir (ASLRB A12.11, A12.2) ; ce choix n’est jamais montré',
  'game.cz58Entries.face': 'Pile de leurres ⅝" : orienter vers…',
  'game.cz58Entries.faceHint':
    'Arc de tir : {arc} · choisissez un sommet d’hex sur la carte (Q&A sur ASLRB A2.9, A12.3 & C3.2)',
  'game.cz58Entries.claimVehicle': 'Pile de leurres ⅝" : se faire plutôt passer pour un véhicule',
  'game.cz58Entries.claimGun':
    'Pile de leurres ⅝" : se faire plutôt passer pour un canon en emplacement',
  'game.cz58Entries.claimVehicleHint':
    'Elle se fait passer pour l’instant pour un canon en emplacement ; l’ennemi la voit alors comme un véhicule dissimulé, soit un « ? » 5/8" avec un arc de tir (ASLRB A12.11, A12.2). Vous seul connaissez ce choix',
  'game.cz58Entries.claimGunHint':
    'Elle se fait passer pour l’instant pour un véhicule ; l’ennemi la voit alors comme un canon en emplacement dissimulé, sans le TEM d’emplacement, soit un « ? » 5/8" avec un arc de tir (ASLRB A12.11, A12.2). Vous seul connaissez ce choix',
  'game.cz58Entries.more':
    'Ajouter un « ? » ⅝" à la pile de leurres (« ? » restants : {left} sur {total})',
  'game.cz58Entries.noneLeft': 'Plus de « ? » : l’OB en donne {total}',
  'game.cz58Entries.moreHint':
    'Une pile plus haute : l’ennemi voit sa hauteur, jamais ce qu’elle cache (ASLRB A12.11)',
  'game.cz58Entries.less': 'Reprendre un « ? » ⅝"',
  'game.cz58Entries.lessBoth':
    'Un « ? » ne peut pas rester seul : les deux sont repris (A12.1 note 18)',
  'game.cz58Entries.lessOne': 'Un « ? » revient dans le bandeau',
  'game.cz58Entries.makeSmall': 'Passer ce « ? » en ½"',
  'game.cz58Entries.makeBig': 'Passer ce « ? » en ⅝"',
  'game.cz58Entries.bigByItself':
    'Ce « ? » est ⅝" de lui-même : la pile contient un canon ou un véhicule, dont il montre l’arc de tir (ASLRB A12.2)',
  'game.cz58Entries.backToSmall': 'Revenir à un « ? » ½"',
  'game.cz58Entries.makeBigHint':
    'Un « ? » de l’OB peut être un pion ⅝" à la place (ASLRB A12.2) : l’ennemi voit un « ? » ⅝" avec un arc de tir, comme sur un canon ou un véhicule ; orientez-le sur la carte',
  'game.cz58Entries.bigFace': '« ? » ⅝" : orienter vers…',
  'game.cz58Entries.bigFaceHint':
    'Arc de tir : {arc} · choisissez un sommet d’hex sur la carte ; un « ? » ⅝" en montre un, quoi qu’il cache (ASLRB A12.2 ; Q&A sur A2.9, A12.3 & C3.2)',
  'game.cz58Entries.ne': 'NE',
  'game.cz58Entries.e': 'E',
  'game.cz58Entries.se': 'SE',
  'game.cz58Entries.sw': 'SO',
  'game.cz58Entries.w': 'O',
  'game.cz58Entries.nw': 'NO',
  'game.cz58Entries.bigArc': '⅝", arc de tir {arc}',
  'game.cz58Entries.ownVehicle':
    'Pile de leurres ⅝" se faisant passer pour un véhicule, arc de tir {arc} (vous seul connaissez ce choix)',
  'game.cz58Entries.ownGun':
    'Pile de leurres ⅝" se faisant passer pour un canon en emplacement, arc de tir {arc} (vous seul connaissez ce choix)',
  'game.cz58Entries.concealNone': 'Dissimuler (plus aucun « ? »)',
  'game.cz58Entries.conceal': 'Dissimuler (« ? » restants : {left} sur {total})',
  'game.cz58Entries.noneToPlace':
    'Aucun « ? » à placer : l’OB de ce camp n’en donne aucun (ASLRB A12.12)',
  'game.cz58Entries.skNoneToPlace': 'Aucun pion « ? » : l’OB de ce camp n’en donne aucun',
  'game.cz58Entries.noneLeftRule': 'Plus de « ? » : l’OB en donne {total} (ASLRB A12.12)',
  'game.cz58Entries.skNoneLeft': 'Plus de pions « ? » : l’OB en donne {total}',
  'game.cz58Entries.skNotTerrain':
    'Pas un terrain de Concealment (SK4 8.3) : un pion « ? » de l’OB ne peut être placé que dans la jungle, les palmiers, le kunai, les bambous, les huttes ou les bâtiments',
  'game.cz58Entries.skCovers':
    'Un seul pion de Concealment couvre toute cette pile ; les unités qu’aucun ennemi ne voit sont de toute façon dissimulées une fois le setup des deux camps terminé',
  'game.cz58Entries.notTerrain':
    'Ce terrain n’est pas listé en rouge dans la table des terrains : aucun « ? » de l’OB ne peut y être placé (ASLRB A12.12) ; pour un véhicule, un hex bois-route ou verger-route compte (A12.2)',
  'game.cz58Entries.coversVehicle':
    'Un seul « ? » de l’OB couvre toute cette pile : un « ? » ⅝" avec l’arc de tir du véhicule (VCA) ; son statut BU/CE et l’arc de tir de sa tourelle (TCA) restent secrets (ASLRB A12.12, A12.2)',
  'game.cz58Entries.covers': 'Un seul « ? » de l’OB couvre toute cette pile (ASLRB A12.12)',
  'game.searchEntries.search': 'Fouiller… · 1 MF',
  'game.searchEntries.searchHint':
    'drm {drm} ({parts}). Le dr final donne le nombre, parmi les {n} hex accessibles, de ceux que vous choisissez de NE PAS fouiller ; {own} est toujours fouillé. Le mouvement s’arrête ici et la pile est en TI jusqu’à la fin du tour de joueur (ASLRB A12.152)',
  'game.searchEntries.searchHintNoDrm':
    'drm : aucun. Le dr final donne le nombre, parmi les {n} hex accessibles, de ceux que vous choisissez de NE PAS fouiller ; {own} est toujours fouillé. Le mouvement s’arrête ici et la pile est en TI jusqu’à la fin du tour de joueur (ASLRB A12.152)',
  'game.searchEntries.confirm': { one: '✓ Fouiller {count} hex', other: '✓ Fouiller {count} hex' },
  'game.searchEntries.leaveOutTitle':
    'Fouille, dr {dr} · à exclure {leaveOut} · choisis {chosen}/{leaveOut}',
  'game.searchEntries.mopUpHintOpen':
    'Non contrôlés : {ranges} (chacun à 2 hex au plus). L’unité passe en TI (ni tir, ni mouvement, ni progression pendant ce tour de joueur) ; les unités cachées dans le bâtiment sont placées sous des « ? », les leurres retirés ; bâtiment sécurisé s’il ne reste aucun « ? » : contrôle de chaque Location, reddition des unités démoralisées (ASLRB A12.153)',
  'game.searchEntries.mopUpHintControlled':
    'Chaque Location au sol est contrôlée. L’unité passe en TI (ni tir, ni mouvement, ni progression pendant ce tour de joueur) ; les unités cachées dans le bâtiment sont placées sous des « ? », les leurres retirés ; bâtiment sécurisé s’il ne reste aucun « ? » : contrôle de chaque Location, reddition des unités démoralisées (ASLRB A12.153)',
  'game.searchEntries.mopUpWith': 'Nettoyer avec…',
  'game.searchEntries.mopUpWithHint':
    '{why}. Ajoutez sur la carte d’autres MMC du bâtiment jusqu’à ce que chaque Location au sol que vous ne contrôlez pas soit à deux hex au plus de l’un d’eux. {base}',
  'game.searchEntries.mopUp': 'Nettoyer {building} · TI',
  'game.searchEntries.noUnit': 'Aucune unité choisie',
  'game.searchEntries.guard':
    'Faire de cette unité le gardien de {unit}, qui se rend (ASLRB A12.153 « unités au choix de l’ATTAQUANT dans ce bâtiment », A20.5)',
  'game.searchEntries.guardFirst':
    'Plus grande capacité de garde restante. Faire de cette unité le gardien de {unit}, qui se rend (ASLRB A12.153 « unités au choix de l’ATTAQUANT dans ce bâtiment », A20.5)',
  'game.searchEntries.guardUnknown':
    'Faire de cette unité le gardien de l’unité qui se rend (ASLRB A12.153 « unités au choix de l’ATTAQUANT dans ce bâtiment », A20.5)',
  'game.searchEntries.guardFirstUnknown':
    'Plus grande capacité de garde restante. Faire de cette unité le gardien de l’unité qui se rend (ASLRB A12.153 « unités au choix de l’ATTAQUANT dans ce bâtiment », A20.5)',
  'game.searchEntries.nothingFound': 'RIEN TROUVÉ',
  'game.searchEntries.shown': 'EN VUE : {units}',
  'game.searchEntries.dummiesRemoved': 'LEURRES RETIRÉS',
  'game.searchEntries.minefield': 'CHAMP DE MINES',
  'game.searchEntries.dummyMinefield': 'CHAMP DE MINES FACTICE',
  'game.searchEntries.fortified': 'FORTIFIÉ',
  'game.searchEntries.secured': 'SÉCURISÉ',
  'game.searchEntries.notSecured': 'NON SÉCURISÉ : IL RESTE UN « ? »',
  'game.searchEntries.hiddenPlaced': 'UNITÉS CACHÉES SOUS « ? »',
  'game.locationTasks.blaze': 'Un incendie ne peut pas être éteint (ASLRB B25.7)',
  'game.locationTasks.flameBeforeMove':
    'Les flammes se combattent avant tout mouvement de pile (ASLRB B24.72)',
  'game.locationTasks.flameNeedsMmc':
    'Il faut ici un MMC en Good Order, non PIN, qui n’a ni bougé ni tiré pendant ce tour de joueur (ASLRB B24.72)',
  'game.locationTasks.fightFire': 'Combattre les flammes…{where}',
  'game.locationTasks.fightFireHint':
    'Un DR de déblaiement pour chaque unité participante : ≤ 2 éteint les flammes, 3–6 les entrave pendant ce tour de joueur ; les unités sont en TI (ASLRB B24.72)',
  'game.locationTasks.minesBeforeMove':
    'Le déblaiement d’un champ de mines se déclare avant tout mouvement de pile (ou en y entrant avec tous ses MF : cliquez sur l’hex pendant le mouvement) (ASLRB B24.74)',
  'game.locationTasks.minesOwnMph':
    'Les champs de mines se déblaient pendant votre propre MPh (ASLRB B24.74)',
  'game.locationTasks.rubbleOwnMph':
    'Les décombres se déblaient pendant votre propre MPh (ASLRB B24.71)',
  'game.locationTasks.clearanceBeforeMove':
    'Le déblaiement se déclare avant tout mouvement de pile (ASLRB B24.73, B24.76)',
  'game.locationTasks.notYourPhase': 'Ce n’est pas votre phase de déblaiement',
  'game.locationTasks.clearanceNeedsMmc':
    'Il faut ici un MMC en Good Order, non PIN, qui n’a ni bougé ni tiré pendant ce tour de joueur (ASLRB B24.7)',
  'game.locationTasks.clearWire': 'Déblayer les barbelés…',
  'game.locationTasks.clearRubble': 'Déblayer les décombres (Trail Break)…',
  'game.locationTasks.clearMines': 'Déblayer le champ de mines (Trail Break)…',
  'game.locationTasks.clearSetDc': 'Désamorcer la DC posée{where}…',
  'game.locationTasks.removeRoadblock': 'Retirer le barrage routier ({hexsides})…',
  'game.locationTasks.setDcHint':
    'Désamorçage de la DC posée en {loc} : infanterie en Good Order, non PIN, présente ici et n’ayant ni bougé ni tiré pendant ce tour de joueur ; un DR final ≤ 2 à la fin de la CCPh la retire (-1 par héros participant) ; chaque unité cochée est en TI pendant le tour de joueur (A4.8) ; chaque camp peut désamorcer une DC posée dont il a connaissance (ASLRB B24.75, A23.72)',
  'game.locationTasks.minesHint':
    'Aucun MF, donc pas de First Fire ; TI ; un DR final ≤ 2 à la fin de la CCPh place un Trail Break entre deux côtés d’hex de votre choix ; un DR original de 12 (11–12 si inexpérimenté) inflige une réduction aux unités qui déblaient (ASLRB B24.74)',
  'game.locationTasks.rubbleHint':
    'Dépense tous ses MF dans l’hex en mouvement hasardeux (-2 aux attaques contre ces unités, pas de FFMO/FFNAM) ; un DR final ≤ 2 à la fin de la CCPh place un Trail Break entre deux côtés d’hex de votre choix (ASLRB B24.71)',
  'game.locationTasks.clearanceHint':
    'DR final ≤ 2 à la fin de la CCPh ; chaque unité cochée est en TI pendant le tour de joueur (A4.8) (ASLRB {rule})',
  'game.locationTasks.roadblockHint':
    'DR final ≤ 2 à la fin de la CCPh ; chaque unité cochée est en TI pendant le tour de joueur (A4.8) ; mouvement hasardeux : -2 aux attaques contre ces unités, pas de FFMO/FFNAM (A4.62) (ASLRB {rule})',
  'game.endPhaseGuard.commissarSelfRally': {
    one: '{count} commissaire politique démoralisé doit tenter l’autoralliement (ASLRB A25.221). Ce n’est pas facultatif : terminer la phase de ralliement fait son jet maintenant.',
    other:
      '{count} commissaires politiques démoralisés doivent tenter l’autoralliement (ASLRB A25.221). Ce n’est pas facultatif : terminer la phase de ralliement fait leurs jets maintenant.',
  },
  'game.endPhaseGuard.commissarRallyAll': {
    one: 'Un commissaire politique doit rallier {count} unité démoralisée de sa Location (« Tout rallier », ASLRB A25.222). Ce n’est pas facultatif : terminer la phase de ralliement fait son jet maintenant, sans DM ; une unité qui échoue est remplacée, réduite ou éliminée.',
    other:
      'Un commissaire politique doit rallier {count} unités démoralisées de sa Location (« Tout rallier », ASLRB A25.222). Ce n’est pas facultatif : terminer la phase de ralliement fait leurs jets maintenant, sans DM ; une unité qui échoue est remplacée, réduite ou éliminée.',
  },
  'game.endPhaseGuard.notRallied': {
    one: '{count} unité démoralisée n’a pas tenté de se rallier ce tour-ci. La tentative de ralliement est facultative ({rule}), mais une unité qui reste démoralisée ne peut ni tirer, ni se déplacer, ni progresser, et doit dérouter loin de l’ennemi.',
    other:
      '{count} unités démoralisées n’ont pas tenté de se rallier ce tour-ci. La tentative de ralliement est facultative ({rule}), mais une unité qui reste démoralisée ne peut ni tirer, ni se déplacer, ni progresser, et doit dérouter loin de l’ennemi.',
  },
  'game.endPhaseGuard.keepDm': {
    one: '{count} unité démoralisée garde son marqueur DM. Hors des bois et des bâtiments, une unité démoralisée peut garder son DM ({rule}) : elle peut ainsi encore dérouter pendant la phase de déroute de ce tour, mais sa prochaine tentative de ralliement se fait à +4. Pour le retirer, faites un clic droit sur l’hex de l’unité et choisissez « Retirer le DM » (aussi dans le menu de l’unité, dans la pile).',
    other:
      '{count} unités démoralisées gardent leur marqueur DM. Hors des bois et des bâtiments, une unité démoralisée peut garder son DM ({rule}) : elle peut ainsi encore dérouter pendant la phase de déroute de ce tour, mais sa prochaine tentative de ralliement se fait à +4. Pour le retirer, faites un clic droit sur l’hex de l’une d’elles et choisissez « Retirer le DM » (aussi dans le menu de l’unité, dans la pile).',
  },
  'game.endPhaseGuard.endRphRoll': 'Terminer la phase de ralliement et faire les jets ?',
  'game.endPhaseGuard.endRph': 'Terminer quand même la phase de ralliement ?',
  'game.endPhaseGuard.commissarTitle': 'Un commissaire politique doit rallier',
  'game.endPhaseGuard.rallyDmTitle':
    'Des unités démoralisées pourraient encore se rallier, et certaines gardent leur DM',
  'game.endPhaseGuard.rallyTitle': 'Des unités démoralisées pourraient encore se rallier',
  'game.endPhaseGuard.dmTitle': {
    one: 'Une unité démoralisée garde son DM',
    other: 'Des unités démoralisées gardent leur DM',
  },
  'game.endPhaseGuard.offBoardMph': {
    one: '{count} renfort est encore hors carte. Il peut encore entrer pendant la phase de progression, mais d’un seul hex, et toute unité qui n’est pas entrée à la fin de ce tour est éliminée ({rule}).',
    other:
      '{count} renforts sont encore hors carte. Ils peuvent encore entrer pendant la phase de progression, mais d’un seul hex, et toute unité qui n’est pas entrée à la fin de ce tour est éliminée ({rule}).',
  },
  'game.endPhaseGuard.offBoardLater': {
    one: '{count} renfort est encore hors carte. Le scénario lui permet d’entrer à ce tour ou à un tour ultérieur : il peut donc attendre hors carte.',
    other:
      '{count} renforts sont encore hors carte. Le scénario leur permet d’entrer à ce tour ou à un tour ultérieur : ils peuvent donc attendre hors carte.',
  },
  'game.endPhaseGuard.notMoved': {
    one: '{count} unité sur la carte n’a pas bougé.',
    other: '{count} unités sur la carte n’ont pas bougé.',
  },
  'game.endPhaseGuard.motion': {
    one: '{count} véhicule en Motion doit dépenser des MP pendant cette phase, ne serait-ce que pour s’arrêter ({rule}).',
    other:
      '{count} véhicules en Motion doivent dépenser des MP pendant cette phase, ne serait-ce que pour s’arrêter ({rule}).',
  },
  'game.endPhaseGuard.endMph': 'Terminer quand même la phase de mouvement ?',
  'game.endPhaseGuard.notEnteredTitle': 'Des renforts ne sont pas entrés',
  'game.endPhaseGuard.notMovedTitle': 'Des unités n’ont pas bougé',
  'game.endPhaseGuard.oppTitle': 'Des unités en tir d’opportunité n’ont pas tiré',
  'game.endPhaseGuard.oppNotFired': {
    one: '{count} unité ou arme désignée pour le tir d’opportunité n’a pas tiré. Elle perd cette possibilité : tous les marqueurs Bounding Fire sont retirés à la fin de l’AFPh (ASLRB A3.5, A7.25).',
    other:
      '{count} unités ou armes désignées pour le tir d’opportunité n’ont pas tiré. Elles perdent cette possibilité : tous les marqueurs Bounding Fire sont retirés à la fin de l’AFPh (ASLRB A3.5, A7.25).',
  },
  'game.endPhaseGuard.endAfph': 'Terminer quand même la phase de tir d’exploitation ?',
  'game.endPhaseGuard.eliminatedTitle': 'Des renforts vont être éliminés',
  'game.endPhaseGuard.offBoardAph': {
    one: '{count} renfort est encore hors carte. C’est la dernière phase où il peut entrer : une unité qui n’est pas entrée à la fin de la phase de progression de son tour d’entrée est éliminée ({rule}).',
    other:
      '{count} renforts sont encore hors carte. C’est la dernière phase où ils peuvent entrer : une unité qui n’est pas entrée à la fin de la phase de progression de son tour d’entrée est éliminée ({rule}).',
  },
  'game.endPhaseGuard.endAphLose': 'Terminer la phase de progression et les perdre ?',
  'game.endPhaseGuard.noAdvanceTitle': 'Aucune unité n’a progressé',
  'game.endPhaseGuard.couldAdvance': {
    one: '{count} unité pourrait encore progresser d’un hex ({rule}), et aucune n’a progressé pendant cette phase. La progression est facultative, mais c’est le seul moyen d’engager un combat rapproché ce tour-ci.',
    other:
      '{count} unités pourraient encore progresser d’un hex ({rule}), et aucune n’a progressé pendant cette phase. La progression est facultative, mais c’est le seul moyen d’engager un combat rapproché ce tour-ci.',
  },
  'game.endPhaseGuard.endAphNoAdvance': 'Terminer la phase de progression sans progresser ?',
  'game.session.restoreFailed': 'Impossible de restaurer la partie enregistrée : {error}',
  'game.session.replayFailed':
    'La partie enregistrée ne se rejoue pas avec les règles actuelles : {error}',
  'game.session.noDecision': 'Aucune décision en attente',
  'game.session.engineError': 'Erreur du moteur : {error}',
  'game.session.watching': 'Vous regardez cette partie',
  'game.session.over': 'La partie est terminée',
  'game.session.waiting': 'En attente de l’autre joueur',
  'game.session.loading': 'La position est encore en cours de chargement',
  'game.session.noView': 'Cette partie n’a pas de vue pour vous.',
  'game.logEntries.noModifiers': 'aucun modificateur',
  'game.logEntries.rowAfter': 'Après',
  'game.logEntries.rowCheck': 'Test',
  'game.logEntries.rowMove': 'Mouvement',
  'game.logEntries.rowThen': 'Puis',
  'game.logEntries.rowCc': 'CC',
  'game.logEntries.rowEnd': 'Fin',
  'game.logEntries.rowNotes': 'Notes',
  'game.logEntries.collapse': 'Replier',
  'game.logEntries.turn': 'Tour {turn}',
  'game.logEntries.showModifiersLos': 'Afficher tous les modificateurs, et la LOS sur la carte',
  'game.logEntries.showModifiers': 'Afficher tous les modificateurs',
  'game.logEntries.hideLos': 'Masquer la LOS',
  'game.logEntries.showShotLos': 'Afficher la LOS de ce tir sur la carte',
  'game.logEntries.showInterdictionLos': 'Afficher la LOS de l’Interdiction sur la carte',
  'game.fireSelection.leaderFinal':
    'Un leader marqué Final Fire ne peut pas utiliser de SW ({rule})',
  'game.fireSelection.destroyHintAsl':
    'Mettre hors d’usage pour que l’ennemi ne puisse pas s’en servir : cela compte comme une utilisation de SW, et un héros perd alors sa propre FP pour cette phase (ASLRB A9.73, A15.23)',
  'game.fireSelection.offboardNoFire':
    'Les unités hors carte ne peuvent pas tirer : elles ne peuvent que se déplacer, en MPh, jusqu’à leur entrée sur la carte ({rule})',
  'game.fireSelection.notAdjacent':
    'Pas adjacent au Fire Group : chaque hex qui tire doit être adjacent à un autre contenant un squad, un HS ou un équipage ({rule}). Ajoutez d’abord une pile intermédiaire',
  'game.heatOfBattle.hero': 'héros {numbers}',
  'game.heatOfBattle.woundedHero': 'héros blessé {numbers}',
  'game.heatOfBattle.hardenFanatic': 'Aguerrissement : fanatique (A15.3, A10.8)',
  'game.heatOfBattle.harden': 'Aguerrissement : {from} → {to} (A15.3)',
  'game.heatOfBattle.fanaticHint':
    'L’unité devient fanatique (moral +1, ASLRB A10.8) et, si elle est démoralisée ou PIN, se rallie ; un nouvel aguerrissement ne lui donne pas de statut supérieur (A15.3)',
  'game.heatOfBattle.exchanged':
    'L’unité est échangée contre un {to} non démoralisé, non PIN, de même taille, qui garde son statut de tir et de mouvement (A15.3)',
  'game.heatOfBattle.exchangedLeader':
    'Le leader est échangé contre un {to} non démoralisé, non PIN, qui garde son statut de tir et de mouvement (A15.3)',
  'game.heatOfBattle.refuse': 'Refuser l’aguerrissement (A15.3)',
  'game.heatOfBattle.refuseHint':
    'L’aguerrissement peut être refusé : l’unité reste telle quelle (ASLRB A15.3)',
  'game.heatOfBattle.hardenMark': 'S’aguerrir ? · roue',
  'game.heatOfBattle.directed': 'Dirigé par le {leader} héroïque : {drm} (A7.531)',
  'game.heatOfBattle.directedHint':
    'Son DRM de leadership dirige le Fire Group de sa Location ; son -1 héroïque ne s’applique alors pas (ASLRB A15.21, A7.531)',
  'game.heatOfBattle.heroic': '{leader} héroïque : -1 (A15.24)',
  'game.heatOfBattle.heroicHint':
    'Il tire avec sa FP inhérente dans l’attaque et lui donne -1 pour le héros, où que soit le Fire Group ; pas de DRM de leadership dans ce cas (ASLRB A15.21, A15.24)',
  'game.heatOfBattle.carried': 'Être porté par le {carrier} (5 PP, A17.2)',
  'game.heatOfBattle.carriedWho': '{wounded} : être porté par le {carrier} (5 PP, A17.2)',
  'game.heatOfBattle.carriedHint':
    'Le {carrier} le porte pour cinq PP : ils se déplacent en une seule pile avec ses MF, sa charge augmentant de cinq PP (un MF de moins par PP au-delà de son IPC) ; le bonus de 2 MF du leader s’applique toujours (ASLRB A17.2, A4.42)',
  'game.heatOfBattle.berserkLine': 'Berserk : moral 10, 8 MF ; charge au début de sa MPh (A15.4)',
  'game.heatOfBattle.heroLine': 'Héros : -1 à toute attaque à laquelle il participe (A15.24)',
  'game.heatOfBattle.heroicLine':
    'Héros : -1 à toute attaque à laquelle il participe (A15.24) ; il dirige avec son leadership ou tire avec son DRM héroïque, jamais les deux (A15.21)',
  'game.heatOfBattle.carriedLine': 'porté par le {carrier} (A17.2)',
  'game.heatOfBattle.carryingLine': 'porte le blessé {wounded} : 5 PP (A17.2)',
  'game.heatOfBattle.leadership': 'Leadership {leader} (A15.21)',
  'game.heatOfBattle.chipHeroicHint':
    'Son -1 héroïque s’applique à cette attaque au lieu de son DRM de leadership (ASLRB A15.21, A15.24). Cliquez pour utiliser plutôt son leadership',
  'game.heatOfBattle.chipLeadershipHint':
    'Son DRM de leadership s’applique à cette attaque. Cliquez pour utiliser plutôt son -1 héroïque : un leader héroïque ne peut pas cumuler les deux (ASLRB A15.21, A15.24)',
  'game.prisoners.takes':
    '{guard} : capture {units} ; capacité de garde {used} sur {capacity} US# (A20.51)',
  'game.prisoners.noRoom':
    '{guard} : aucune place pour ces prisonniers ; capacité de garde {used} sur {capacity} US# (A20.51)',
  'game.prisoners.clickAccept': '{text}. Cliquez pour accepter la reddition (A20.21).',
  'game.prisoners.enemy': 'ennemi',
  'game.prisoners.refuse': 'Refuser : pas de quartier (A20.3)',
  'game.prisoners.refuseHint':
    'La pile est éliminée, et les unités du camp {enemy} ne se rendront plus jamais à vous par la méthode de la RtPh, même désorganisées (A20.3)',
  'game.prisoners.free': 'Libérer comme désarmé : {unit}',
  'game.prisoners.freeHint':
    'Aucun gardien n’a de place pour elle : elle est libérée comme unité désarmée dans sa Location (A20.21, A20.51)',
  'game.prisoners.guard': 'Gardien : {guard} · place {room} US#',
  'game.prisoners.guardAsNow': 'Gardien : {guard} (actuel) · place {room} US#',
  'game.prisoners.guardHint':
    '{guard} garde {units} : au choix du capteur parmi les unités qui le peuvent (ASLRB A20.5)',
  'game.prisoners.rearm': 'Réarmer en {as}',
  'game.prisoners.rearmAsNow': 'Réarmer en {as} (actuel)',
  'game.prisoners.rearmHint':
    'Un squad/HS bleu ou conscrit de sa taille et de sa nationalité, au choix du propriétaire (ASLRB A20.551)',
  'game.prisoners.transfer': 'Transférer {prisoners} à {to}',
  'game.prisoners.transferHint':
    'Sur une autre unité de la Location, comme une SW (A20.5, A4.431) ; cela ne coûte à aucune des deux unités son action de RPh/APh',
  'game.prisoners.abandon': 'Abandonner {prisoners}',
  'game.prisoners.abandonHint':
    'Reste prisonnier tant qu’une unité ennemie est dans sa Location, et toujours protégé par les règles de pas de quartier et de massacre (A20.5, A20.53)',
  'game.prisoners.combine': 'Combiner deux HS prisonniers en un squad désarmé',
  'game.prisoners.automatic': 'Automatique (A20.51)',
  'game.prisoners.split': 'Scinder {squad} en deux HS',
  'game.prisoners.deploy': 'Déployer {guard} (gardien : automatique)',
  'game.prisoners.deployHint':
    'Un squad gardien non démoralisé se déploie en HS à tout moment, sans NTC (A20.5) ; les prisonniers restent sur le premier HS tant qu’il a de la place',
  'game.prisoners.massacre': 'Massacrer les prisonniers (A20.4) avec {unit} : {prisoners}',
  'game.prisoners.massacreHint':
    '{unit} les élimine au titre de son usage de SW ; ELR {enemy} +1, pas de quartier contre vous (A20.4, A20.3)',
  'game.prisoners.massacreTitle': 'Massacrer les prisonniers ?',
  'game.prisoners.massacreEliminates':
    '{unit} élimine {prisoners} (ASLRB A20.4), au titre de son usage de SW pendant cette phase.',
  'game.prisoners.massacreElr':
    'L’ELR de chaque unité du camp {enemy} augmente d’un niveau jusqu’à la fin du scénario (6 au plus).',
  'game.prisoners.massacreNoQuarter':
    'Pas de quartier : les unités du camp {enemy} ne se rendront jamais à vous par la méthode de la RtPh, même désorganisées (A20.3).',
  'game.prisoners.guarded': 'Prisonnier ({side}), gardé par {guard} (A20.5)',
  'game.prisoners.abandoned': 'Prisonnier ({side}), abandonné (A20.53)',
  'game.prisoners.unarmed':
    'Désarmé : (1) en CC seulement ; inexpérimenté ; jamais démoralisé, un MC raté entraîne une réduction (A20.5, A20.54, A19.3)',
  'game.prisoners.was': 'Était un {unit}',
  'game.prisoners.escaping': 'S’évade pendant cette CCPh (A20.55)',
  'game.prisoners.guardLine': 'Gardien de {prisoners} : {us} sur {capacity} US# (A20.51)',
  'game.prisoners.guardLineOver':
    'Gardien de {prisoners} : {us} sur {capacity} US# (A20.51) ; au-delà de son propre US# : CC seulement, pas de SW (A20.52)',
  'game.prisoners.noQuarter':
    '{side} : pas de quartier (ASLRB A20.3) : les unités du camp {enemy} ne se rendent jamais à ce camp par la méthode de la RtPh',
  'game.prisoners.noQuarterMassacre':
    '{side} : pas de quartier (ASLRB A20.3) : les unités du camp {enemy} ne se rendent jamais à ce camp par la méthode de la RtPh ; après un massacre, ELR {enemy} +1 (A20.4)',
  'game.prisoners.chooseGuardMark': 'choisir le gardien · roue',
  'game.prisoners.rearmMark': 'réarmer en · roue',
  'game.molotov.need': 'test de MOL dr ≤ {need}',
  'game.molotov.needNotes': 'test de MOL dr ≤ {need} ({notes})',
  'game.molotov.roleWithOwnFp': 'sa propre FP s’y ajoute',
  'game.molotov.roleOwnFpLeftOut': 'le MOL seul, sans sa propre FP (ASLRB A7.353)',
  'game.molotov.roleAlone': 'le MOL seul (ASLRB A22.611)',
  'game.molotov.throws':
    '{name} lance : {need} ; réussi, +4 FP après toutes les modifications (ASLRB A22.611) ; {role} ; un dr coloré de 1 place des flammes dans la Location cible, un 6 coloré démoralise le lanceur, annule sa FP et le MOL, et place des flammes dans sa propre Location (ASLRB A22.6111)',
  'game.molotov.throwsAfv':
    '{name} lance : {need} ; réussi, le DR de l’attaque est le DR de To Kill du MOL (ASLRB A22.612) ; {role} ; un dr coloré de 1 place des flammes dans la Location cible, un 6 coloré démoralise le lanceur, annule sa FP et le MOL, et place des flammes dans sa propre Location (ASLRB A22.6111)',
  'game.molotov.front': 'avant',
  'game.molotov.side': 'flanc',
  'game.molotov.rear': 'arrière',
  'game.molotov.tkSameHex': 'TK# final {tk} ({why})',
  'game.molotov.tkFacing': 'TK# final {tk} contre son {facing} depuis cet hex',
  'game.molotov.tkFacings':
    'TK# final {tk} contre son {hullFacing} (caisse) ou son {turretFacing} (tourelle) depuis cet hex',
  'game.molotov.tkHullTurret':
    'TK# final {hull} sur un coup en caisse (son {hullFacing}), {turret} sur un coup en tourelle (son {turretFacing}) ; caisse ou tourelle selon le DR (ASLRB C3.9)',
  'game.molotov.ownHexRear': 'depuis le même hex, un coup à l’arrière, ASLRB A22.612',
  'game.molotov.noThrower':
    'Aucune unité du Fire Group ne peut lancer de MOL : le MOL est une SW inhérente des unités de personnel (ASLRB A22.61)',
  'game.molotov.unitWhy': '{unit} : {why}',
  'game.molotov.chooseThrower':
    'Choisissez le lanceur sur la carte : {throwers} (ASLRB A22.611) ; un dr coloré de 1 place des flammes dans la Location cible, un 6 coloré démoralise le lanceur, annule sa FP et le MOL, et place des flammes dans sa propre Location (ASLRB A22.6111)',
  'game.molotov.throwerNeed': '{unit} dr ≤ {need}',
  'game.molotov.fire': 'Tirer avec un MOL',
  'game.molotov.onlyAfvs':
    'Seuls des AFV sont visibles ici : un MOL attaque un AFV en le prédésignant, {entries} (ASLRB A22.612) ; l’attaque sur l’IFT de « Tirer avec un MOL » vise les unités non blindées (A22.611)',
  'game.molotov.molAt': 'MOL contre {vehicle}',
  'game.molotov.molAtConcealed': 'MOL contre le « ? » 5/8" (un AFV, s’il y en a un)',
  'game.molotov.concealedHint':
    'Prédésignez l’AFV dissimulé qui peut se trouver dessous : le DR de l’attaque est un DR de To Kill du MOL sur TK {tk} (+2 découvert ou +1 CE, -2 en mouvement, +1 contre son arrière, +1 depuis plus haut ; ASLRB A22.612, C7.21, C7.22) ; un véhicule présent perd son « ? » ; une pile de leurres est retirée.',
  'game.molotov.afvHint': 'To Kill du MOL sur TK {tk} (ASLRB A22.612).',
  'game.molotov.afvHintFinal':
    '{final} : TK {tk} ; un DR d’attaque inférieur en fait une épave en feu, un DR égal l’élimine (ASLRB A22.612, C7.5) ; sinon son équipage vulnérable subit la FP des armes légères + 4 sur le même DR, et le reste de la Location la FP des armes légères.',
  'game.molotov.afvHintFinalMods':
    '{final} : TK {tk}, {mods} ; un DR d’attaque inférieur en fait une épave en feu, un DR égal l’élimine (ASLRB A22.612, C7.5) ; sinon son équipage vulnérable subit la FP des armes légères + 4 sur le même DR, et le reste de la Location la FP des armes légères.',
  'game.molotov.tagNoMol': '{unit} · PAS DE MOL',
  'game.molotov.tagNeed': '{unit} · dr ≤ {need}',
  'game.molotov.cardPrisoner': 'MOL (SW inhérente) : un prisonnier n’en a pas (ASLRB A20.5)',
  'game.molotov.cardUnarmed': 'MOL (SW inhérente) : une unité désarmée n’en a pas (ASLRB A20.551)',
  'game.molotov.cardBroken':
    'MOL (SW inhérente) : aucun tant qu’elle est démoralisée : seule une unité en Good Order en utilise un (ASLRB A22.61)',
  'game.molotov.cardMelee': 'MOL (SW inhérente) : aucun en combat rapproché (ASLRB A22.61)',
  'game.molotov.cardPinned': 'MOL (SW inhérente) : aucun tant qu’elle est PIN (ASLRB A7.8)',
  'game.molotov.cardNeed': 'dr ≤ {need}',
  'game.molotov.cardCannotPass': 'impossible à réussir',
  'game.molotov.card':
    'MOL (SW inhérente) : test de MOL {inf} contre un non-AFV, {afv} contre un AFV ({fp} FP dans une attaque PBF/TPBF, ASLRB A22.6, A22.611)',
  'game.molotov.cardUsed':
    'MOL (SW inhérente) : test de MOL {inf} contre un non-AFV, {afv} contre un AFV ({fp} FP dans une attaque PBF/TPBF, ASLRB A22.6, A22.611) ; test de MOL fait pendant cette phase : pas d’autre SW (ASLRB A22.611)',
  'game.molotov.cardDff':
    'MOL (SW inhérente) : test de MOL {inf} contre un non-AFV, {afv} contre un AFV ({fp} FP dans une attaque PBF/TPBF, ASLRB A22.6, A22.611) ; test fait en Defensive First Fire : pas de MOL en Final Fire (ASLRB A22.611)',
  'game.molotov.cardUsedDff':
    'MOL (SW inhérente) : test de MOL {inf} contre un non-AFV, {afv} contre un AFV ({fp} FP dans une attaque PBF/TPBF, ASLRB A22.6, A22.611) ; test de MOL fait pendant cette phase : pas d’autre SW (ASLRB A22.611) ; test fait en Defensive First Fire : pas de MOL en Final Fire (ASLRB A22.611)',
  'game.molotov.detailMol': 'MOL TK {tk}',
  'game.molotov.detailMolMods': 'MOL TK {tk} {mods}',
  'game.molotov.detailFt': 'Lance-flammes TK {tk}',
  'game.molotov.detailFtMods': 'Lance-flammes TK {tk} {mods}',
  'game.molotov.detailMolFinal':
    '{weapon} = TK final {final} · détruit à {final} ou moins : en dessous, épave en feu ; à égalité, éliminé (ASLRB A22.612, C7.5)',
  'game.molotov.detailMolFinalDrm':
    '{weapon} = TK final {final} · DRM {drm} · détruit à {final} ou moins : en dessous, épave en feu ; à égalité, éliminé (ASLRB A22.612, C7.5)',
  'game.molotov.detailFtFinal':
    '{weapon} = TK final {final} · détruit à {final} ou moins (ASLRB C7.5)',
  'game.molotov.detailFtFinalDrm':
    '{weapon} = TK final {final} · DRM {drm} · détruit à {final} ou moins (ASLRB C7.5)',
  'game.molotov.kindle': 'Test dr ≤ {check}, puis DR ≥ {kindle} · {chance}',
  'game.czWindowsModel.ownerStrip':
    'Un « ? » ennemi a agi à la vue de votre unité dissimulée ou cachée',
  'game.czWindowsModel.ownerDeny': 'L’ennemi peut gagner des « ? » maintenant',
  'game.czWindowsModel.ownerChecks':
    'Votre pile « ? » est attaquée hors de la LOS de toute unité ennemie en Good Order',
  'game.czWindowsModel.ownerPaatc':
    'Un véhicule ennemi entre dans la Location de vos unités « ? » ou cachées',
  'game.czWindowsModel.ownerWa': 'Un ennemi revendique le Wall Advantage contre votre pile « ? »',
  'game.czWindowsModel.ownerInterdict':
    'Des unités ennemies déroutent dans la LOS de vos piles « ? » ou des endroits où vous pouvez cacher des unités',
  'game.czWindowsModel.ownerSearchCasualty':
    'L’ennemi a fouillé ou nettoyé : vous pouvez faire un dr de pertes de fouille',
  'game.czWindowsModel.ownerForceOut':
    'Vos unités dissimulées ou cachées peuvent voir un canon ennemi caché ou un véhicule dissimulé hors d’un terrain de Concealment, ou un véhicule caché le long d’une route',
  'game.czWindowsModel.ownerSniperForfeit':
    'Votre dr de tireur d’élite est effectif : attaquez, ou renoncez-y pour déplacer le pion du tireur d’élite',
  'game.czWindowsModel.ownerSniperReveal':
    'Un tireur d’élite ennemi choisit parmi des hex équidistants selon leur TEM : vous pouvez y révéler des fortifications cachées',
  'game.czWindowsModel.ownerSniperCheck':
    'L’attaque du tireur d’élite ennemi est résolue : vos unités éligibles ici peuvent faire un test de tireur d’élite (elles passent en TI)',
  'game.czWindowsModel.waitingStrip':
    'L’ennemi peut démasquer un « ? » ou une unité cachée qui voit cela',
  'game.czWindowsModel.waitingDeny':
    'L’ennemi peut révéler des unités cachées pour vous empêcher de gagner des « ? »',
  'game.czWindowsModel.waitingChecks': 'L’ennemi déclare les tests de la pile « ? » attaquée',
  'game.czWindowsModel.waitingPaatc': 'L’ennemi peut révéler des unités ici ou faire un PAATC',
  'game.czWindowsModel.waitingWa':
    'Pile « ? » ennemie : montrer une unité ou renoncer au Wall Advantage',
  'game.czWindowsModel.waitingInterdict':
    'Les piles « ? » ou les unités cachées ennemies peuvent se démasquer pour appliquer l’Interdiction ou forcer un changement d’itinéraire',
  'game.czWindowsModel.waitingSearchCasualty': 'L’ennemi peut faire un dr de pertes de fouille',
  'game.czWindowsModel.waitingForceOut':
    'L’ennemi peut démasquer un « ? » ou une unité cachée pour forcer vos unités cachées ou dissimulées à se révéler',
  'game.czWindowsModel.waitingSniperForfeit':
    'Le dr du tireur d’élite ennemi est effectif : l’ennemi attaque, ou y renonce pour déplacer son pion de tireur d’élite',
  'game.czWindowsModel.waitingSniperReveal':
    'Votre tireur d’élite compare le TEM d’hex équidistants : l’ennemi peut y révéler des fortifications cachées',
  'game.czWindowsModel.waitingSniperCheck':
    'L’attaque de votre tireur d’élite est résolue : l’ennemi peut faire un test de tireur d’élite contre lui',
  'game.czWindowsModel.spectatorSniperForfeit':
    'Le dr du tireur d’élite du camp {owner} est effectif : ce camp attaque, ou y renonce pour déplacer son pion de tireur d’élite',
  'game.czWindowsModel.spectatorSniperReveal':
    'Le tireur d’élite du camp {enemy} compare le TEM d’hex équidistants : le camp {owner} peut y révéler des fortifications cachées',
  'game.czWindowsModel.spectatorSniperCheck':
    'L’attaque du tireur d’élite du camp {enemy} est résolue : le camp {owner} peut faire un test de tireur d’élite contre lui',
  'game.czWindowsModel.spectatorChoice': 'Choix du camp {owner} concernant les « ? »',
  'game.czWindowsModel.waitingChoice': 'Attente fixe d’un choix concernant les « ? »',
  'game.czWindowsModel.ownerChoice': 'Un choix concernant vos « ? »',
  'game.czWindowsModel.barSideSniper':
    'Attente fixe du choix du camp {side} pour son tireur d’élite',
  'game.czWindowsModel.barSide': 'Attente fixe du choix du camp {side} concernant les « ? »',
  'game.czWindowsModel.barMineSniper': 'Attente fixe de votre choix pour votre tireur d’élite',
  'game.czWindowsModel.barOtherSniper':
    'Attente fixe du choix de l’autre camp pour son tireur d’élite',
  'game.czWindowsModel.yes': 'OUI',
  'game.czWindowsModel.no': 'NON',
  'game.czWindowsModel.checksTag': { one: '{count} TEST', other: '{count} TESTS' },
  'game.czWindowsModel.checksHint': {
    one: 'Lancer {count} test de niveau de moral 7 ; une pile de leurres disparaît au premier échec ou PIN (A12.14) ; une vraie pile fait les jets de ses unités',
    other:
      'Lancer {count} tests de niveau de moral 7 ; une pile de leurres disparaît au premier échec ou PIN (A12.14) ; une vraie pile fait les jets de ses unités',
  },
  'game.czWindowsModel.stripYes':
    'Se démasquer un instant : votre unité est montrée, garde son « ? », et le « ? » ennemi est retiré (A12.14)',
  'game.czWindowsModel.stripNo': 'Garder votre « ? » : l’ennemi garde le sien',
  'game.czWindowsModel.paatcYes':
    'Révéler la pile et les unités cachées ici plutôt que de faire le PAATC (A12.41) ; rien ne se passe là où personne n’aurait à le faire',
  'game.czWindowsModel.paatcNo':
    'Faire le PAATC combiné (une pile de leurres à niveau de moral 7) ; les unités cachées qui le réussissent restent cachées (A12.41, A12.3) ; aucun jet là où personne n’aurait à le faire',
  'game.czWindowsModel.waYes':
    'Montrer un instant une unité qui n’est pas un leurre et garder le Wall Advantage (B9.324)',
  'game.czWindowsModel.waNo': 'Renoncer au Wall Advantage (B9.324)',
  'game.czWindowsModel.forceOutYes':
    'Se démasquer un instant : une de vos unités qui voit un canon ennemi caché hors d’un terrain de Concealment, un véhicule dissimulé ou un canon hors emplacement hors d’un tel terrain ou en Motion, ou un véhicule caché sur un hex bois-route ou verger-route, est montrée (elle garde son « ? » ; une unité cachée passe sous un « ? ») et l’ennemi est révélé (A12.14, A12.34, A12.2, A12.3)',
  'game.czWindowsModel.forceOutNo': 'Garder vos « ? » et vos unités cachées tels quels',
  'game.czWindowsModel.attackTag': 'ATTAQUER',
  'game.czWindowsModel.attackHint':
    'Utiliser le dr effectif : le tireur d’élite attaque (A14.2, A14.3)',
  'game.czWindowsModel.forfeitTag': 'RENONCER · DÉPLACER LE TELD',
  'game.czWindowsModel.forfeitHint':
    'Renoncer à cette attaque et déplacer le pion du tireur d’élite, en respectant les mêmes conditions de placement (A14.2)',
  'game.czWindowsModel.searchCasualtyYes':
    'Lancer le dr de pertes de fouille : un dr final ≤ 1 inflige une réduction à une unité qui fouille (A12.154) ; aucun jet là où rien n’y donne droit',
  'game.czWindowsModel.searchCasualtyNo': 'Ne faire aucun dr de pertes',
  'game.czWindowsModel.stayHiddenTag': 'RESTER CACHÉ',
  'game.czWindowsModel.denyTag': 'EMPÊCHER',
  'game.czWindowsModel.stayHiddenHint': 'Rester caché finalement',
  'game.czWindowsModel.denyHint':
    'Renoncer au HIP sous un « ? » pour empêcher l’ennemi de gagner des « ? » (A12.32)',
  'game.czWindowsModel.denyNoneTag': 'TOUS RESTENT CACHÉS',
  'game.czWindowsModel.denyNoneHint':
    'Chaque unité cachée reste cachée ; l’ennemi peut gagner des « ? » (A12.32)',
  'game.czWindowsModel.fortifiedBuilding': 'Location de bâtiment fortifié',
  'game.czWindowsModel.keepHiddenTag': 'GARDER CACHÉ',
  'game.czWindowsModel.revealTag': 'RÉVÉLER',
  'game.czWindowsModel.keepHiddenHint': 'Garder finalement caché : {what}',
  'game.czWindowsModel.revealHint':
    'Révéler {what} : son TEM compte alors dans la comparaison du tireur d’élite (A14.21, A12.33)',
  'game.czWindowsModel.revealNoneTag': 'TOUT GARDER CACHÉ',
  'game.czWindowsModel.revealNoneHint':
    'Ne rien révéler : la comparaison se fait sur ce que l’ennemi voit (A14.21)',
  'game.czWindowsModel.leaveOutTag': 'EXCLURE',
  'game.czWindowsModel.joinCheckTag': 'PARTICIPER',
  'game.czWindowsModel.leaveOutHint': '{unit} ne fait finalement pas de test de tireur d’élite',
  'game.czWindowsModel.joinCheckHint':
    '{unit} participe au test de tireur d’élite et passe en TI (A14.4, A4.8) ; un « ? » est perdu dans la LOS d’un ennemi en Good Order (A12.141)',
  'game.czWindowsModel.checkGoTag': 'TEST DE TELD · DRM {drm}',
  'game.czWindowsModel.checkGoHint':
    'Un seul DR combiné : un DR final ≤ 2 élimine le tireur d’élite ennemi, un 3 le met PIN ; chaque unité participante passe en TI (A14.4)',
  'game.czWindowsModel.checkGoHintWhy':
    'Un seul DR combiné ({why}) : un DR final ≤ 2 élimine le tireur d’élite ennemi, un 3 le met PIN ; chaque unité participante passe en TI (A14.4)',
  'game.czWindowsModel.noCheckTag': 'PAS DE TEST',
  'game.czWindowsModel.noCheckHint':
    'Ne faire aucun test de tireur d’élite : aucune unité ne passe en TI (A14.4)',
  'game.czWindowsModel.keepTag': 'GARDER « ? »',
  'game.czWindowsModel.unmaskTag': 'DÉMASQUER',
  'game.czWindowsModel.keepHint': 'Garder ce « ? »',
  'game.czWindowsModel.interdictStackHint':
    'Renoncer à ce « ? » pour appliquer l’Interdiction ou forcer un changement d’itinéraire (A10.533)',
  'game.czWindowsModel.interdictUnitHint':
    'Renoncer au HIP et devenir connu pour appliquer l’Interdiction ou forcer un changement d’itinéraire (A12.32, A10.533)',
  'game.czWindowsModel.keepAllTag': 'TOUT GARDER',
  'game.czWindowsModel.keepAllHint':
    'Garder chaque « ? » et laisser chaque unité cachée : ni Interdiction ni changement d’itinéraire de leur fait (A10.533)',
  'game.czWindowsModel.orderStrip': 'Se démasquer pour retirer les « ? »',
  'game.czWindowsModel.stackStripOn':
    'Activé : quand un « ? » ennemi que cette pile voit à 16 hex au plus agit, une vraie unité d’ici est montrée un instant (elle garde son « ? ») pour que celui de l’ennemi soit retiré (A12.14)',
  'game.czWindowsModel.stackStripOff':
    'Désactivé : quand un « ? » ennemi que cette pile voit à 16 hex au plus agit, une vraie unité d’ici est montrée un instant (elle garde son « ? ») pour que celui de l’ennemi soit retiré (A12.14)',
  'game.czWindowsModel.rollsAs': {
    one: 'Fait les jets comme {count} unité',
    other: 'Fait les jets comme {count} unités',
  },
  'game.czWindowsModel.rollsAsHint': {
    one: 'Attaquée hors de toute LOS ennemie, cette pile de leurres déclare {count} test de niveau de moral 7 (A12.14) ; cliquez pour passer à {next}',
    other:
      'Attaquée hors de toute LOS ennemie, cette pile de leurres déclare {count} tests de niveau de moral 7 (A12.14) ; cliquez pour passer à {next}',
  },
  'game.czWindowsModel.orderPaatc': 'Se révéler plutôt que faire le PAATC',
  'game.czWindowsModel.stackPaatcOn':
    'Activé : un véhicule ennemi qui entre ici trouve la pile révélée (A12.41)',
  'game.czWindowsModel.stackPaatcOff':
    'Désactivé : un véhicule ennemi qui entre ici fait faire à la pile le PAATC combiné (une pile de leurres à niveau de moral 7) (A12.41)',
  'game.czWindowsModel.orderWa': 'Se montrer pour garder le WA',
  'game.czWindowsModel.stackWaOn':
    'Activé : un ennemi qui revendique le Wall Advantage contre cette pile se voit montrer une unité qui n’est pas un leurre, et sa revendication est refusée (B9.324)',
  'game.czWindowsModel.stackWaOff':
    'Désactivé : un ennemi qui revendique le Wall Advantage contre cette pile l’obtient (B9.324)',
  'game.czWindowsModel.orderForceOut': 'Se démasquer pour débusquer',
  'game.czWindowsModel.stackForceOutOn':
    'Activé : au début de chaque RPh, une vraie unité d’ici qui voit un canon ennemi caché hors d’un terrain de Concealment, ou un véhicule dissimulé hors d’un tel terrain ou en Motion, est montrée un instant (elle garde son « ? ») et le force à se révéler (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.stackForceOutOff':
    'Désactivé : au début de chaque RPh, une vraie unité d’ici qui voit un canon ennemi caché hors d’un terrain de Concealment, ou un véhicule dissimulé hors d’un tel terrain ou en Motion, reste masquée (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.orderInterdict': 'Se démasquer pour l’Interdiction',
  'game.czWindowsModel.stackInterdictOn':
    'Activé : à l’étape de déroute ennemie, et à la fin de chaque déroute ennemie dans sa LOS, cette pile renonce à son « ? » pour appliquer l’Interdiction et forcer des changements d’itinéraire (A10.533)',
  'game.czWindowsModel.stackInterdictOff':
    'Désactivé : à l’étape de déroute ennemie, et à la fin de chaque déroute ennemie dans sa LOS, cette pile garde son « ? » (A10.533)',
  'game.czWindowsModel.hiddenStripOn':
    'Activé : cette unité cachée passe sous un « ? » et est montrée un instant quand un « ? » ennemi qu’elle voit agit (A12.14 ; Q&A sur A12.31 & A12.32)',
  'game.czWindowsModel.hiddenStripOff':
    'Désactivé : cette unité cachée reste cachée quand un « ? » ennemi qu’elle voit agit (A12.14 ; Q&A sur A12.31 & A12.32)',
  'game.czWindowsModel.hiddenForceOutOn':
    'Activé : au début de chaque RPh, cette unité cachée passe sous un « ? », est montrée un instant et force à se révéler un canon ennemi caché hors d’un terrain de Concealment, ou un véhicule dissimulé hors d’un tel terrain ou en Motion, qu’elle voit (A12.14, A12.34)',
  'game.czWindowsModel.hiddenForceOutOff':
    'Désactivé : au début de chaque RPh, cette unité cachée reste cachée face à un canon ennemi caché hors d’un terrain de Concealment, ou à un véhicule dissimulé hors d’un tel terrain ou en Motion, qu’elle voit (A12.14, A12.34)',
  'game.czWindowsModel.hiddenInterdictOn':
    'Activé : à l’étape de déroute ennemie, et à la fin de chaque déroute ennemie dans sa LOS, cette unité cachée renonce au HIP et devient connue pour appliquer l’Interdiction et forcer des changements d’itinéraire (A12.32, A10.533)',
  'game.czWindowsModel.hiddenInterdictOff':
    'Désactivé : à l’étape de déroute ennemie, et à la fin de chaque déroute ennemie dans sa LOS, cette unité cachée reste cachée (A12.32, A10.533)',
  'game.czWindowsModel.orderDeny': 'Se révéler contre le gain de « ? »',
  'game.czWindowsModel.hiddenDenyOn':
    'Activé : à la fin du tour de joueur ennemi, cette unité cachée renonce au HIP sous un « ? » pour empêcher l’ennemi de gagner des « ? » (A12.32)',
  'game.czWindowsModel.hiddenDenyOff':
    'Désactivé : à la fin du tour de joueur ennemi, cette unité cachée reste cachée (A12.32)',
  'game.czWindowsModel.hiddenPaatcOn':
    'Activé : un véhicule ennemi qui entre ici trouve cette unité cachée révélée (A12.41, A12.3)',
  'game.czWindowsModel.hiddenPaatcOff':
    'Désactivé : un véhicule ennemi qui entre ici fait faire à cette unité cachée le PAATC combiné ; si elle le réussit, elle reste cachée (A12.41, A12.3)',
  'game.czWindowsModel.unitOrder': '{unit} : {order}',
  'game.ordnance.removedOnX': 'X{x} : retrait sur un DR de TH original ≥ {x}',
  'game.ordnance.oneShot': 'un seul tir',
  'game.ordnance.malfunctionsOnB': 'B{b} : panne sur un DR de TH original ≥ {b}',
  'game.compass.n': 'N',
  'game.compass.ne': 'NE',
  'game.compass.e': 'E',
  'game.compass.se': 'SE',
  'game.compass.s': 'S',
  'game.compass.sw': 'SO',
  'game.compass.w': 'O',
  'game.compass.nw': 'NO',
  'game.ordnance.spine': 'sommet {spine}',
  'game.ordnance.awayFromMap': '{direction} environ (vers l’extérieur de la carte)',
  'game.ordnance.off': 'hors carte',
  'game.ordnance.directedBy': '{shot} · dirigé par {leader}',
  'game.ordnance.directedHint':
    '{hint} ; le DRM de leadership du {leader} modifie le DR de To Hit, et il ne dirige aucun autre tir pendant cette phase',
  'game.spotters.entry': 'Désigner un Spotter pour le {mortar}…',
  'game.spotters.entryOne': 'Désigner le {spotter} comme Spotter du {mortar}',
  'game.spotters.entrySpotted': 'Spotter du {mortar} : {spotter}',
  'game.spotters.hint':
    'Une unité en Good Order dans l’hex du mortier ou adjacente sert de Spotter : le mortier peut alors tirer sur toute cible dans la LOS du Spotter, à +2 To Hit et avec une ROF de moins, et cette observation compte comme l’utilisation d’une SW par le Spotter (ASLRB C9.3)',
  'game.spotters.none':
    'Aucune unité en Good Order dans l’hex du mortier ou adjacente ne peut être son Spotter (ASLRB C9.3)',
  'game.spotters.tag': '{unit} observe',
  'game.spotters.tagHint': 'Désigner le {unit} comme Spotter du {mortar} (ASLRB C9.3)',
  'game.spotters.pickWho': 'Qui observe pour le {mortar} ?',
  'game.spotters.spottedBy': '{shot} · observé par {spotter} (+2)',
  'game.spotters.spottedHint':
    '{hint} ; tracé depuis la LOS du {spotter} et ses Hindrances, +2 To Hit et une ROF de moins, le {spotter} utilisant une SW cette phase (ASLRB C9.3, C9.31)',
  'game.ordnance.infantry': 'Infantry',
  'game.ordnance.area': 'Area',
  'game.ordnance.ife': 'IFE',
  'game.ordnance.canister': 'Canister',
  'game.ordnance.vehicle': 'Vehicle',
  'game.ordnance.shotLabel': '{type} · {ammo}',
  'game.ordnance.shotLabelDepletion': '{type} · {ammo} (depl. {depletion})',
  'game.ordnance.noVehicle': 'Aucun véhicule ennemi en vue à viser',
  'game.ordnance.latwEffect':
    '{toHit} ; un coup au but contre de l’infanterie en bâtiment attaque sur la colonne {fp} ({critical} sur un coup critique, un 2 original) ; {removal}',
  'game.ordnance.heatTable': 'HEAT · table To Hit {type}',
  'game.ordnance.heatNoBackblast': 'HEAT · +2 To Hit (pas de Backblast)',
  'game.ordnance.heatBackblast': 'HEAT · subir le Backblast',
  'game.ordnance.buildingDrm': 'Tir depuis un bâtiment : DRM To Hit +2 ; {effect}',
  'game.ordnance.buildingBackblast':
    'Tir depuis un bâtiment : chaque occupant de cet hex subit une attaque de 1 FP sur le dr coloré, sans TEM ; {effect}',
  'game.ordnance.latwVehicleEffect':
    '{toHit} ; visez un véhicule ennemi : un coup au but fait un jet de To Kill (HEAT TK {tk}) moins le facteur de blindage touché ; coup critique sur un 2 original',
  'game.ordnance.vehicleHeat': 'Vehicle · HEAT',
  'game.ordnance.vehicleHeatNoBackblast': 'Vehicle · HEAT · +2 To Hit (pas de Backblast)',
  'game.ordnance.vehicleHeatBackblast': 'Vehicle · HEAT · subir le Backblast',
  'game.ordnance.placesWpAll':
    'place du WP (+2, dispersé +1) ; chaque unité de la Location, amies comprises, subit un NMC (sauf un AFV CT en BU)',
  'game.ordnance.placesWpHit':
    'place du WP (+2, dispersé +1) ; les unités touchées subissent un NMC',
  'game.ordnance.placesSmoke': 'place de la Smoke (+3 en PFPh, dispersée +2 en DFPh)',
  'game.ordnance.hitColumn': 'un coup au but attaque sur la colonne {column}',
  'game.ordnance.hitColumnNoRof': 'un coup au but attaque sur la colonne {column} ; pas de ROF',
  'game.ordnance.ittHint': 'Infantry Target Type : TEM sur le DR de To Hit',
  'game.ordnance.attSmokeHint': 'Area Target Type : nombres To Hit rouges',
  'game.ordnance.attHint': 'Area Target Type : nombres To Hit rouges, TEM sur l’IFT',
  'game.ordnance.gunHint': '{type} ; {effect}',
  'game.ordnance.gunHintDepletion':
    '{type} ; {effect} ; Depletion Number {depletion} : le canon en dispose sur un DR de TH original inférieur à {depletion}, pour ce seul tir sur {depletion}, jamais au-dessus (et il n’a alors pas tiré)',
  'game.ordnance.mgVehicleHint':
    'Visez un AFV ennemi sur la ligne « All MG » de la table To Hit, dans la portée normale de la MG ({range} hex) et sans FP réduite de moitié ({rule}) : un coup au but fait un jet de To Kill (TK {tk1} à 1 hex, {tk6} à 6) moins le facteur de blindage touché ; pas de coup critique',
  'game.ordnance.vehicleHint':
    'Visez un véhicule ennemi : un coup au but fait un jet de To Kill ({ammo} TK {tk1} à 1 hex, {tk6} à 6, {tk12} à 12) moins le facteur de blindage touché ; coup critique sur un 2 original',
  'game.ordnance.deliberateImmobilization': 'Véhicule · {ammo} · Deliberate Immobilization',
  'game.ordnance.deliberateImmobilizationHint':
    'Case G +5 To Hit, à 6 hex ou moins, seulement si le TK# de base ({tk}) dépasse l’AF de caisse le plus faible de la cible et qu’elle n’est ni Hull Down ni immobilisée : un coup sur la caisse l’immobilise, un coup sur la tourelle n’a aucun effet ; pas de DR To Kill, pas de DRM d’acquisition (ASLRB C5.7-C5.72)',
  'game.ordnance.mpSplit': '{shot} · un MP',
  'game.ordnance.mpSplitHint':
    'Utilise un MP dépensé ici par le véhicule, quel que soit le Case J qui en résulte, et garde les autres pour d’autres tirs (ASLRB C6.17 : p. ex. J2, J1, J1, J, J sur cinq MP) ; le tir simple utilise le moins de MP pour le meilleur Case J',
  'game.ordnance.latwWpEffect':
    'Area Target Type sur sa propre table To Hit ({toHit}) ; le TEM de la cible ne compte que dans le NMC du WP ; WP épuisé sur un DR original ≥ {depletion} (ASLRB C13.46, C8.9)',
  'game.ordnance.wpNoBackblast': 'WP (épuis. {depletion}) · +2 To Hit (sans Backblast)',
  'game.ordnance.wpBackblast': 'WP (épuis. {depletion}) · subir le Backblast',
  'game.ordnance.ifeLabel': 'IFE ({fp} FP)',
  'game.ordnance.ifeHint':
    'Sur l’IFT comme une mitrailleuse : pas de jet de To Hit, ROF réduite de 1',
  'game.ordnance.canisterLabel': 'Canister (C{depletion}, {fp} FP)',
  'game.ordnance.canisterHint':
    'Pas de jet To Hit : tiré vers un sommet d’hex à deux côtés d’hex, il attaque chaque Location de ce point sur l’IFT ; choisissez le sommet d’hex sur la carte',
  'game.sniper.sanNone':
    'Numéro d’activation du tireur d’élite : le Starter Kit n’a pas de tireur d’élite, aucun jet ne s’y rapporte donc',
  'game.sniper.san': 'Numéro d’activation du tireur d’élite {san} (ASLRB A14.1)',
  'game.sniper.sanBelow2':
    'Numéro d’activation du tireur d’élite {san} : inférieur à 2, ce camp n’a donc pas de tireur d’élite (ASLRB A14.01, A14.1)',
  'game.sniper.sanRemoved':
    'Numéro d’activation du tireur d’élite {now} ({printed} sur la fiche) : son tireur d’élite a été éliminé jusqu’à ce que le SAN tombe sous 2 ; le pion est donc retiré et ce camp ne fait plus d’attaques de tireur d’élite (ASLRB A14.1, A14.4)',
  'game.sniper.sanActive':
    'Numéro d’activation du tireur d’élite {san} : un DR original de TH, de MC, de TC, d’IFT ou de retranchement égal à ce nombre, fait par l’autre camp pendant une phase de tir ou la MPh, déclenche une attaque de tireur d’élite (ASLRB A14.1)',
  'game.sniper.sanActiveReduced':
    'Numéro d’activation du tireur d’élite {now} ; {printed} sur la fiche, désormais {now} (ASLRB A14.4) : un DR original de TH, de MC, de TC, d’IFT ou de retranchement égal à ce nombre, fait par l’autre camp pendant une phase de tir ou la MPh, déclenche une attaque de tireur d’élite (ASLRB A14.1)',
  'game.sniper.otherRepositions':
    'Le camp {side} a renoncé à un dr de tireur d’élite effectif et déplace le pion du tireur d’élite dans un hex inoccupé situé à six hex au plus du plus grand nombre possible d’hex occupés par l’ennemi, jusqu’à six (ASLRB A14.2).',
  'game.sniper.otherPlaces':
    'Le camp {side} place le pion du tireur d’élite dans un hex inoccupé situé à six hex au plus du plus grand nombre possible d’hex occupés par l’ennemi, jusqu’à six. Il apparaît sur la carte une fois placé (ASLRB A14.2).',
  'game.sniper.ruleAny': 'n’importe quel hex inoccupé, aucune unité ennemie n’étant sur la carte',
  'game.sniper.rule': {
    one: 'un hex inoccupé à six hex au plus de {count} hex occupé par l’ennemi',
    other: 'un hex inoccupé à six hex au plus de {count} hex occupés par l’ennemi',
  },
  'game.sniper.ruleMost': {
    one: 'un hex inoccupé à six hex au plus de {count} hex occupé par l’ennemi, le maximum possible',
    other:
      'un hex inoccupé à six hex au plus de {count} hex occupés par l’ennemi, le maximum possible',
  },
  'game.sniper.moveConfirm': {
    one: 'Déplacer le pion du tireur d’élite en {hex} : à six hex au plus de {count} hex occupé par l’ennemi (ASLRB A14.2)',
    other:
      'Déplacer le pion du tireur d’élite en {hex} : à six hex au plus de {count} hex occupés par l’ennemi (ASLRB A14.2)',
  },
  'game.sniper.placeConfirm': {
    one: 'Placer le pion du tireur d’élite en {hex} : à six hex au plus de {count} hex occupé par l’ennemi (ASLRB A14.2)',
    other:
      'Placer le pion du tireur d’élite en {hex} : à six hex au plus de {count} hex occupés par l’ennemi (ASLRB A14.2)',
  },
  'game.sniper.moveNote':
    'Vous renoncez à votre dr de tireur d’élite effectif : déplacez votre pion de tireur d’élite vers un hex vert, {rule} (ASLRB A14.2). Choisissez-en un, puis appuyez sur ✓ DÉPLACER LE TELD.',
  'game.sniper.placeNote':
    'Placez votre pion de tireur d’élite dans un hex vert, {rule} (ASLRB A14.2). Choisissez-en un, puis appuyez sur ✓ PLACER LE TELD.',
  'game.sniper.czStack': 'la pile « ? »',
  'game.sniper.randomSelection': 'Sélection aléatoire',
  'game.sniper.concealedUnit': 'unité dissimulée {n}',
  'game.sniper.unseenUnit': 'unité hors de vue {n}',
  'game.sniper.inherentCrew': 'l’équipage intégré de {vehicle}',
  'game.sniper.sideSniper': 'le tireur d’élite du camp {side}',
  'game.sniper.enemySniper': 'le tireur d’élite ennemi',
  'game.sniper.locLevel': '{hex} niveau {level}',
  'game.sniper.locNamed': '{hex} ({name})',
  'game.sniper.locGround': '{hex} niveau du sol',
  'game.sniper.whatHex':
    'l’hex à attaquer parmi {hexes}, équidistants et au TEM le plus bas (ASLRB A14.21)',
  'game.sniper.whatLocation': 'la Location à attaquer en {hex} (ASLRB A14.2)',
  'game.sniper.whatPick':
    'le tireur d’élite ennemi ou un équipage CE comme cible, ou la sélection aléatoire, en {location} (ASLRB A14.2)',
  'game.sniper.whatTied':
    'la cible à égalité qui subit le dr de tireur d’élite ; chacune des autres reçoit un nouveau dr de tireur d’élite (ASLRB A14.2)',
  'game.sniper.otherChooses': 'Le tireur d’élite du camp {side} choisit {what}.',
  'game.sniper.attackTag': 'ATTAQUER',
  'game.sniper.attacksHex':
    'Le tireur d’élite attaque {hex} : équidistant, avec le TEM le plus bas (ASLRB A14.21)',
  'game.sniper.chooseHex':
    'Choisissez {what} : cliquez sur un hex vert, ou sur sa poignée ◎ ATTAQUER.',
  'game.sniper.levelTag': 'NIVEAU {level}',
  'game.sniper.groundTag': 'SOL',
  'game.sniper.attack': 'Attaquer {target} (ASLRB A14.2)',
  'game.sniper.randomTag': 'SÉLECTION ALÉATOIRE',
  'game.sniper.randomHint':
    'Un dr pour chaque cible éligible de la Location ; la plus haute est attaquée, et toutes celles à égalité aussi (ASLRB A.9, A14.2)',
  'game.sniper.tiedTakes':
    '{target} subit le dr de tireur d’élite ; les autres en reçoivent chacune un nouveau (ASLRB A14.2)',
  'game.sniper.choose': 'Choisissez {what}.',
  'game.sniper.forfeitOrder': 'Renoncer à un dr effectif pour se déplacer',
  'game.sniper.forfeitPinned':
    'PIN : ce tireur d’élite renonce à toute nouvelle attaque et à tout déplacement pendant ce tour de joueur (ASLRB A14.31) ; la consigne s’applique de nouveau une fois qu’il n’est plus PIN',
  'game.sniper.forfeitOn':
    'Activé. Consigne permanente pour la fenêtre de renonciation quand elle ne vous est pas soumise (« Demander à chaque fois » vous la soumet). Activé : un dr de tireur d’élite effectif (1 ou 2) est abandonné et le pion déplacé. Désactivé : un dr de tireur d’élite effectif attaque (ASLRB A14.2)',
  'game.sniper.forfeitOff':
    'Désactivé. Consigne permanente pour la fenêtre de renonciation quand elle ne vous est pas soumise (« Demander à chaque fois » vous la soumet). Activé : un dr de tireur d’élite effectif (1 ou 2) est abandonné et le pion déplacé. Désactivé : un dr de tireur d’élite effectif attaque (ASLRB A14.2)',
  'game.sniper.revealOrder': 'Révéler les fortifications pour sa cible de remplacement',
  'game.sniper.revealNone':
    'Vous n’avez aucune fortification cachée (retranchement, casemate ou Location de bâtiment fortifié) dont la révélation pourrait ajouter le TEM (ASLRB A14.21, A12.33)',
  'game.sniper.revealOn':
    'Activé. Consigne permanente pour la fenêtre de révélation quand elle ne vous est pas soumise. Activé : quand ce tireur d’élite compare des hex équidistants, chacune de vos fortifications cachées parmi eux est révélée et son TEM compte. Désactivé : vos fortifications cachées le restent ; la comparaison se fait sur ce que l’ennemi voit (ASLRB A14.21, A12.33)',
  'game.sniper.revealOff':
    'Désactivé. Consigne permanente pour la fenêtre de révélation quand elle ne vous est pas soumise. Activé : quand ce tireur d’élite compare des hex équidistants, chacune de vos fortifications cachées parmi eux est révélée et son TEM compte. Désactivé : vos fortifications cachées le restent ; la comparaison se fait sur ce que l’ennemi voit (ASLRB A14.21, A12.33)',
  'game.sniper.checkOrder': 'Test de tireur d’élite avec chaque unité éligible',
  'game.sniper.checkOn':
    'Activé. Consigne permanente pour un test de tireur d’élite resté sans réponse : le test vous est soumis après chaque attaque effective de ce tireur d’élite. Activé : chaque unité éligible de la Location cible le fait (chacune passe en TI). Désactivé : aucun test n’est fait (ASLRB A14.4)',
  'game.sniper.checkOff':
    'Désactivé. Consigne permanente pour un test de tireur d’élite resté sans réponse : le test vous est soumis après chaque attaque effective de ce tireur d’élite. Activé : chaque unité éligible de la Location cible le fait (chacune passe en TI). Désactivé : aucun test n’est fait (ASLRB A14.4)',
  'game.demolition.drmMotion': '+2 Motion',
  'game.demolition.drmCx': '+1 lanceur CX',
  'game.demolition.drmCe': '+1 CE',
  'game.demolition.drmHullFront': '+1 avant de caisse',
  'game.demolition.drmRearOwnHex': '-1 arrière (depuis le même hex)',
  'game.demolition.drmHullRear': '-1 arrière de caisse',
  'game.demolition.drmImmobile': '-2 immobilisé',
  'game.demolition.pillboxIn': 'la casemate en {hex}',
  'game.demolition.hexLevel': '{hex} niveau {level}',
  'game.demolition.ownSpared':
    'sa propre Location, deux niveaux plus haut ou davantage, n’est pas attaquée (ASLRB A23.6 EXC)',
  'game.demolition.ownAttacked':
    'puis sa propre Location {location} est attaquée elle aussi, à +3, toutes les unités qui s’y trouvent (ASLRB A23.6)',
  'game.demolition.ownAttackedAfph':
    'puis sa propre Location {location} est attaquée elle aussi, à +3 +1, toutes les unités qui s’y trouvent (ASLRB A23.6)',
  'game.demolition.throws':
    '{name} la lance (X# {x} : un DR original ≥ {x} sur la première attaque est une panne, sans attaque ; ASLRB A23.4) : {own} ; 30 FP, ni leadership ni Hindrance (A23.1) ; une utilisation de SW, sa seule FT/DC du tour de joueur (A22.3)',
  'game.demolition.unitWhy': '{unit} : {why}',
  'game.demolition.throwerX': '{unit} X# {x}',
  'game.demolition.throwerXPosition': '{unit} X# {x}, DR de position {position}',
  'game.demolition.chooseThrower': 'Choisissez le lanceur sur la carte : {throwers}.',
  'game.demolition.thenOwn':
    'Puis la Location du lanceur est attaquée elle aussi, à +3, toutes les unités qui s’y trouvent, sauf si elle est au moins deux niveaux plus haut (ASLRB A23.6)',
  'game.demolition.thenOwnAfph':
    'Puis la Location du lanceur est attaquée elle aussi, à +3 +1, toutes les unités qui s’y trouvent, sauf si elle est au moins deux niveaux plus haut (ASLRB A23.6)',
  'game.demolition.throw': 'Lancer la DC',
  'game.demolition.plainLead':
    'La colonne 30 FP en {location}, à +2 avec son TEM, contre chaque unité ennemie qui s’y trouve ; un AFV présent n’est pas touché, sauf s’il a été prédésigné (Q&A sur A23.6).',
  'game.demolition.plainLeadAfph':
    'La colonne 30 FP en {location}, à +2 +1 (AFPh, ASLRB A23.62) avec son TEM, contre chaque unité ennemie qui s’y trouve ; un AFV présent n’est pas touché, sauf s’il a été prédésigné (Q&A sur A23.6).',
  'game.demolition.plainLeadMoving':
    'La colonne 30 FP en {location}, à +2 avec son TEM, contre chaque unité ennemie qui s’y trouve et se déplace (A8.1) ; un AFV présent n’est pas touché, sauf s’il a été prédésigné (Q&A sur A23.6).',
  'game.demolition.plainLeadAfphMoving':
    'La colonne 30 FP en {location}, à +2 +1 (AFPh, ASLRB A23.62) avec son TEM, contre chaque unité ennemie qui s’y trouve et se déplace (A8.1) ; un AFV présent n’est pas touché, sauf s’il a été prédésigné (Q&A sur A23.6).',
  'game.demolition.throwAt': 'Lancer la DC sur {vehicle}',
  'game.demolition.afvLead':
    'Prédésignez l’AFV : un DR de position {position} : ≤ 5 son AF aérien, 6–8 son AF, puis un DR To Kill contre un TK de {tk} (+1 par l’arrière) ; 9–11 un nouveau DR contre son équipage vulnérable ; ≥ 12 Area Fire contre les autres unités non blindées présentes (ASLRB A23.5, C7.346).',
  'game.demolition.afvLeadEach':
    'Prédésignez l’AFV : un DR de position (celui de chaque lanceur, sur sa poignée) : ≤ 5 son AF aérien, 6–8 son AF, puis un DR To Kill contre un TK de {tk} (+1 par l’arrière) ; 9–11 un nouveau DR contre son équipage vulnérable ; ≥ 12 Area Fire contre les autres unités non blindées présentes (ASLRB A23.5, C7.346).',
  'game.demolition.tagNoThrow': '{unit} · PAS DE LANCER',
  'game.demolition.tagX': '{unit} · X# {x}',
  'game.demolition.tagXPosition': '{unit} · X# {x} · position {drm}',
  'game.demolition.positionDr': 'DR de position {position} (ASLRB A23.5, C7.346).',
  'game.demolition.setWords1':
    'L’unité dépense tous ses MF dans cette Location, en mouvement hasardeux (-2 aux attaques contre elle, pas de FFMO/FFNAM), jamais en mouvement d’assaut ; après le Defensive First Fire contre elle, un dr ≤ son US# (squad 3, HS ou équipage 2, SMC 1) pose la DC, sauf si l’unité est alors démoralisée ou PIN.',
  'game.demolition.setWords2':
    'Cette unité seule pourra la faire sauter à partir d’un tour de joueur ultérieur, à 2–6 hex et dans sa LOS (ASLRB A23.7, A4.62, A1.6)',
  'game.demolition.setsDc': '{unit} pose la DC (dr ≤ {need}).',
  'game.demolition.setterNeed': '{unit} dr ≤ {need}',
  'game.demolition.chooseSetters': 'Choisissez sur la carte : le poseur ({setters}).',
  'game.demolition.chooseSettersLeader':
    'Choisissez sur la carte : le poseur ({setters}), puis si un leader l’aide (il y dépense tous ses MF ; son modificateur s’applique au dr).',
  'game.demolition.chooseSetterLeader':
    'Choisissez sur la carte : {unit} (dr ≤ {need}), puis si un leader l’aide (il y dépense tous ses MF ; son modificateur s’applique au dr).',
  'game.demolition.set': 'Poser la DC (tous les MF, mouvement hasardeux)',
  'game.demolition.tagNo': '{unit} · NON',
  'game.demolition.tagNeed': '{unit} · dr ≤ {need}',
  'game.demolition.setterHint': '{unit} pose la DC : dr ≤ {need} (son US#).',
  'game.demolition.tagAssists': '{unit} aide ({drm}) : dr ≤ {need}',
  'game.demolition.assistHint':
    '{leader} aide : son {drm} modifie le dr, donc {setter} pose la DC sur un dr ≤ {need} ; il y dépense lui aussi tous ses MF, en mouvement hasardeux, et n’est pas détonateur (ASLRB A23.7, A10.7 ; Q&A sur A23.7)',
  'game.demolition.tagNoLeader': 'sans leader : dr ≤ {need}',
  'game.demolition.setsAlone': '{unit} la pose seul : dr ≤ {need} (son US#)',
  'game.demolition.detonate': 'Faire sauter la DC',
  'game.demolition.detonatorNtc': '{unit} : NTC {need}',
  'game.demolition.ntc': 'un NTC',
  'game.demolition.ntcMorale': 'un NTC, DR ≤ {need} (moral {morale})',
  'game.demolition.ntcMoraleLeader': 'un NTC, DR ≤ {need} (moral {morale}, leadership {drm})',
  'game.demolition.itsDetonator': 'Son détonateur',
  'game.demolition.detonatorTakes':
    '{who} fait {ntc} ; réussi ou raté, c’est son utilisation de SW et sa seule FT/DC du tour de joueur.',
  'game.demolition.detonatePassed':
    'S’il est réussi, la DC posée attaque les unités ennemies en {location} sur la colonne 36+ (16 contre les unités dissimulées) à -3, sans TEM ; un DR + 1 par unité ennemie présente ≥ {x} est une panne ; un KIA final transforme une Location de bâtiment en décombres ; elle laisse une FP résiduelle de 12 en Defensive First Fire (ASLRB A23.7, A23.71 ; Q&A sur A23.7)',
  'game.demolition.cardBase':
    '36 FP sur l’IFT à -3, sans TEM (colonne 16 contre les unités dissimulées) ; jamais récupérée ; retirée par le déblaiement d’une DC posée (ASLRB A23.71, A23.72, B24.75)',
  'game.demolition.cardEnemy':
    'DC posée de l’ennemi : une de ses unités peut la faire sauter à 2–6 hex et dans sa LOS, sur un NTC',
  'game.demolition.cardHidden':
    'cachée à l’ennemi jusqu’à une fouille ou son explosion (ASLRB A23.72, A12.152)',
  'game.demolition.cardChoose':
    'DC posée : notez quel HS garde la capacité de la faire sauter (clic droit sur son hex) (Q&A sur ASLRB A23.7)',
  'game.demolition.cardGone':
    'DC posée : aucune unité ne peut la faire sauter, son détonateur a disparu et la capacité n’est jamais transférée (Q&A sur ASLRB A23.7)',
  'game.demolition.cardDetonator': {
    one: 'DC posée (ASLRB A23.7) : détonateur {unit} en {hex}, à {count} hex',
    other: 'DC posée (ASLRB A23.7) : détonateur {unit} en {hex}, à {count} hex',
  },
  'game.demolition.cardDetonatorNtc': {
    one: 'DC posée (ASLRB A23.7) : détonateur {unit} en {hex}, à {count} hex, NTC ≤ {need}',
    other: 'DC posée (ASLRB A23.7) : détonateur {unit} en {hex}, à {count} hex, NTC ≤ {need}',
  },
  'game.demolition.cardMalfunctionsTurn':
    'panne sur un DR + 1 par unité ennemie ici ≥ {x} · posée au tour {turn}',
  'game.demolition.cardMalfunctionsBefore':
    'panne sur un DR + 1 par unité ennemie ici ≥ {x} · posée avant la partie',
  'game.mgRules.noLanesSk': 'Pas de Fire Lane dans le Starter Kit (ASLRB A9.22)',
  'game.mgRules.laneBox': 'Fire Lane ({mg})',
  'game.mgRules.laneHint':
    'Déclarée avec cette attaque ; après les dés, placez-la selon un Hex Grain (ou un Alternate Hex Grain) passant par la cible, jusqu’à elle ou au-delà (ASLRB A9.22)',
  'game.mgRules.fire': 'Tirer',
  'game.mgRules.fireLays': {
    one: '{base} ({mgs} établit une Fire Lane)',
    other: '{base} ({mgs} établissent chacune une Fire Lane)',
  },
  'game.mgRules.directing': '{leader} dirige cette attaque',
  'game.mgRules.helps':
    '{helper} aide à servir {mg} : FP complète ; il perd son leadership pour cette phase (A9.12)',
  'game.mgRules.helpsHint':
    'Deux SMC empilés tirent avec une MG à pleine FP ; seul, un SMC tire avec elle en Area Fire ({rule})',
  'game.mgRules.fireLane': 'Tirer + Fire Lane ({mg})',
  'game.mgRules.fireLaneWith': 'Tirer + Fire Lane ({mg}) avec {helper}',
  'game.mgRules.fireWith': 'Tirer avec {mg} grâce à {helper} (FP complète)',
  'game.mgRules.fireWithBoth': 'Tirer avec {mg} : {holder} et {helper} (FP complète)',
  'game.mgRules.hexGrain': 'Hex Grain',
  'game.mgRules.altLeft': 'Alternate Hex Grain, gauche',
  'game.mgRules.altRight': 'Alternate Hex Grain, droite',
  'game.mgRules.placement': '{grain} jusqu’à {hex}',
  'game.mgRules.chip': 'FL {id} {fp}',
  'game.mgRules.pill': 'Fire Lane {id} : {fp} FP',
  'game.mgRules.pillDrm': 'Fire Lane {id} : {fp} FP, {drm}',
  'game.mgRules.peekFp':
    'Fire Lane {id} : {fp} FP de {mg} en {hex} ; attaque après la FP résiduelle de l’hex (A9.222)',
  'game.mgRules.peekFpCounter':
    'Fire Lane {id} : {fp} FP de {mg} en {hex} ; attaque après la FP résiduelle de l’hex ; son pion est ici (A9.222)',
  'game.mgRules.peekNone':
    'Fire Lane {id} : pas de FP ici (hors de la LOS ou de la portée normale de {mg}) (A9.22)',
  'game.mgRules.peekNoneCounter':
    'Fire Lane {id} : pas de FP ici (hors de la LOS ou de la portée normale de {mg}) ; son pion est ici (A9.22)',
  'game.mgRules.laneAt': 'Fire Lane {id} : {fp} FP (A9.22)',
  'game.mgRules.snap': 'Fire Lane {id} : tir au jugé sur {from}-{to} ({fp} FP, non divisée)',
  'game.mgRules.snapHint':
    'Sur le côté d’hex franchi le long de sa ligne de tir : ni TEM, ni FFNAM, ni FFMO de l’hex où l’unité entre ; sa FP n’est pas divisée par deux (ASLRB A9.221)',
  'game.mgRules.inHex': 'Fire Lane {id} : en {location} ({fp} FP)',
  'game.mgRules.inHexHint':
    'L’attaque de la Fire Lane dans la Location où l’unité entre, avec son TEM, le FFNAM et le FFMO ; appliquée si vous passez (ASLRB A9.221, A9.222)',
  'game.mgRules.arcUp': 'Champ de tir : vers le haut de la cage d’escalier seulement (A9.21)',
  'game.mgRules.arcDown': 'Champ de tir : vers le bas de la cage d’escalier seulement (A9.21)',
  'game.mgRules.arcFixed': 'Champ de tir : arc de tir fixé pour cette phase (A9.21)',
  'game.mgRules.assemble': 'Assembler {name} (A9.8)',
  'game.mgRules.dismantle': 'Démonter {name} (A9.8)',
  'game.mgRules.assembleHint':
    'La remonter : une utilisation de la SW, qui consomme toute sa ROF pour cette phase (ASLRB A9.8)',
  'game.mgRules.dismantleHint':
    'La moitié de ses PP (un mortier de 76-82mm devient une SW de cinq PP) ; elle ne peut plus tirer avant d’être remontée, mais une MMG/HMG allemande tire comme une LMG ; une utilisation de la SW pour cette phase (ASLRB A9.8)',
  'game.mgRules.malfunction': 'Mettre {name} en panne (A9.73)',
  'game.mgRules.malfunctionHint':
    'Au lieu de tirer : retournée sur sa face en panne, elle se répare comme toute autre (ASLRB A9.73)',
  'game.humanWave.open': 'Vague humaine…',
  'game.humanWave.openHint':
    'Organisez une vague humaine sur la carte : cliquez vos hex pour cocher leurs unités, puis l’hex ennemi visé, puis un pion de direction HW (ASLRB A25.23, A25.231)',
  'game.humanWave.noneNow': 'Aucune vague humaine ne peut être déclarée maintenant (ASLRB A25.23)',
  'game.humanWave.pickTarget': 'Cliquez l’hex ennemi visé par la vague humaine (ASLRB A25.23)',
  'game.humanWave.pickGrain':
    'Choisissez un Hex Grain : cliquez l’un des pions de direction HW sur la carte (ASLRB A25.231)',
  'game.humanWave.declare': {
    one: 'Déclarer la vague humaine ({mmc} MMC, {count} hex)',
    other: 'Déclarer la vague humaine ({mmc} MMC, {count} hex)',
  },
  'game.humanWave.declareHint':
    'Vers {hex} : chaque unité cochée se déplace par impulsion selon la direction HW avec 8 MF, +1 au moral et négligente pendant le tour de joueur, exemptée de PIN, de PAATC et de Heat of Battle (ASLRB A25.23-A25.234)',
  'game.humanWave.mustEnter':
    '{unit} doit entrer dans une Location contenant une unité ennemie connue (ASLRB A25.233)',
  'game.humanWave.mayNotEnter':
    '{unit} ne peut pas entrer en {hex} pendant cette impulsion : seulement dans ses Locations avant, ou dans une Location latérale contenant une unité ennemie (ASLRB A25.2311)',
  'game.humanWave.forwardTo': 'Avancer vers',
  'game.humanWave.sideTo': 'De côté vers',
  'game.humanWave.upDownTo': 'Monter/descendre vers',
  'game.humanWave.beneathWire': 'Sous les barbelés',
  'game.humanWave.outOfEntrenchment': 'Hors du retranchement',
  'game.humanWave.beneathEntrenchment': 'Dans le retranchement',
  'game.humanWave.optionWire': '{unit} : {option} (dr de sortie)',
  'game.humanWave.optionWireOnly': '{unit} : {option} (dr de sortie) (sa seule option)',
  'game.humanWave.optionCost': '{unit} : {option} · {cost} MF',
  'game.humanWave.optionCostOnly': '{unit} : {option} · {cost} MF (sa seule option)',
  'game.humanWave.forcedHint': 'Mouvement forcé vers l’unité ennemie connue (ASLRB A25.233)',
  'game.humanWave.wireHint':
    'Son propre dr de sortie des barbelés : les MF qu’il coûte deviennent ceux de l’impulsion s’ils sont les plus élevés (ASLRB B26.4, A25.232)',
  'game.humanWave.optionHint': 'Sa seule action pendant cette impulsion (ASLRB A25.232)',
  'game.humanWave.stays': '{unit} : reste sur place pendant cette impulsion',
  'game.humanWave.drop': '{unit} : abandonner {sw}',
  'game.humanWave.dropHint':
    'Abandonner une SW ne coûte aucun MF : permis pendant n’importe quelle impulsion (ASLRB D14.31)',
  'game.humanWave.fireHere': 'Tirer maintenant sur cette Location de la vague humaine',
  'game.humanWave.turnTo':
    'Passer d’abord à {hex} ; la Location que vous quittez reviendra après elle (ASLRB D14.32)',
  'game.humanWave.inTurnHint':
    '{hex} vient à son tour : une Location déjà quittée, ou retrouvée, ne se quitte pas une seconde fois (ASLRB D14.32)',
  'game.humanWave.inTurn': '{hex} vient à son tour (ASLRB D14.32)',
  'game.humanWave.impulseOverTitle':
    'Impulsion {impulse} de la vague humaine terminée : Defensive First Fire ?',
  'game.humanWave.panelTitle': 'Vague humaine — impulsion {impulse}',
  'game.humanWave.panelText1':
    'Leur vague humaine vers {hex} : chaque unité HW fait une seule chose par impulsion.',
  'game.humanWave.panelText2':
    'À la fin de chaque impulsion, vous pouvez tirer sur les unités HW dans chaque Location où elles se trouvent, une Location à la fois (ASLRB A25.23, D14.32).',
  'game.humanWave.callout':
    'Impulsion {impulse} de la vague humaine terminée · First Fire sur {at}',
  'game.humanWave.cardActive':
    'Vague humaine : 8 MF par impulsion, moral +1, négligent ; ni PIN, ni PAATC, ni Heat of Battle (ASLRB A25.23)',
  'game.humanWave.cardTurn':
    'Vague humaine pendant ce tour de joueur : moral +1 sauf si démoralisé, négligent (ASLRB A25.23)',
  'game.humanWave.cardRange':
    'Pion de portée : ne peut pas entrer dans un hex plus éloigné du Hex Grain de la HW (ASLRB A25.2321)',
  'game.movementEntries.minimumMove': {
    one: 'Mouvement minimum vers {hex} ({cost} MF) : {units} finit PIN et CX (A4.134)',
    other: 'Mouvement minimum vers {hex} ({cost} MF) : {units} finissent PIN et CX (A4.134)',
  },
  'game.movementEntries.moveInto': 'Entrer en {hex}',
  'game.movementEntries.moveIntoMf': 'Entrer en {hex} · {cost} MF',
  'game.movementEntries.moveIntoMp': 'Entrer en {hex} · {cost} MP',
  'game.movementEntries.moveIntoHint': '{movers} entrent en {hex} (un clic sur l’hex fait de même)',
  'game.movementEntries.notEnoughMf': 'MF insuffisants : coût double {cost} (A4.15)',
  'game.movementEntries.shellholeOg': 'Entrer en {hex} (comme terrain découvert)',
  'game.movementEntries.shellholeOgCost': 'Entrer en {hex} (comme terrain découvert) · {cost} MF',
  'game.movementEntries.shellholeOgHint':
    'Entrer au coût du terrain découvert au lieu de celui des trous d’obus : dans l’hex, pour le reste de cette MPh, pas de TEM de trous d’obus, et FFMO jusqu’à être PIN (B2.4, B1.13)',
  'game.movementEntries.ntc': 'NTC',
  'game.movementEntries.ntcDrm': 'NTC {drm}',
  'game.movementEntries.ntcDrmTerms': 'NTC {drm} {terms}',
  'game.movementEntries.overrun': 'Overrun sur {smc} ({ntc} ; {cost} MF)',
  'game.movementEntries.overrunLeader': '{title} : le leader fait le NTC (valable pour tous)',
  'game.movementEntries.overrunLeaderHint':
    'Un seul NTC, fait par le leader, pour chaque MMC avec lui ; s’il échoue, aucun d’eux ne peut plus bouger ni agir pendant cette phase (A4.15, A10.1)',
  'game.movementEntries.overrunEach': '{title} : chaque squad fait son propre NTC',
  'game.movementEntries.overrunEachHint':
    'Chaque MMC fait son propre NTC, avec le DRM du leader ; ceux qui échouent s’arrêtent sur place pour le reste de la phase (A4.15, A10.7)',
  'game.movementEntries.overrunHint':
    'D’abord un NTC ; s’il est réussi, l’entrée à coût double ; le SMC peut s’esquiver, sinon CC immédiat s’il reste (A4.15, A4.151, A4.152)',
  'game.movementEntries.doubleTime': 'Double Time maintenant (+1 MF, CX)',
  'game.movementEntries.doubleTimeUnit': 'Double Time maintenant : {unit} (+1 MF, CX)',
  'game.movementEntries.dashing': 'Bond vers {hex}',
  'game.movementEntries.dashingRule': 'Bond vers {hex} (A4.63)',
  'game.movementEntries.dash': 'Bond…',
  'game.movementEntries.dashHint':
    'Traverser la route vers un hex de l’autre côté : choisissez l’hex d’arrivée (coût des deux hex affiché). Le First Fire hors artillerie contre la pile sur la route est un Area Fire, l’artillerie tire à +2 (cas J), pour chaque tireur pour qui aucune des deux extrémités n’est en Open Ground (A4.63)',
  'game.movementEntries.dashNone':
    'Aucun hex d’arrivée de l’autre côté de la route depuis ici (A4.63)',
  'game.movementEntries.dashBadge': 'Bond {cost} MF',
  'game.movementEntries.dashBadgeRoads': 'Bond {cost} MF · {roads} routes',
  'game.movementEntries.dashBadgeWays': 'Bond {cost} MF · {roads} chemins',
  'game.movementEntries.openGround':
    '{hex} est en Open Ground : les avantages du bond ne valent que contre les unités qui ne le voient pas (A4.63, A10.531)',
  'game.movementEntries.via': 'par {hex} · {cost} MF',
  'game.movementEntries.dashBypassLine':
    'son pas suivant ne peut être que {hex}, l’hex d’arrivée de son bond (ASLRB A4.63)',
  'game.movementEntries.viaBypass': 'Contournement de {hex} par {along} · {cost} MF',
  'game.movementEntries.stays': '{smc} reste et combat',
  'game.movementEntries.slips': '{smc} s’esquive (l’ATTAQUANT choisit l’hex)',
  'game.movementEntries.with': '{leader} avec {sw}',
  'game.movementEntries.tpbf':
    'TPBF obligatoire (A8.312) : attaque immédiate par {required} des unités entrées en {hex} ; aucun autre First Fire tant qu’elle n’est pas faite',
  'game.describe.ammoHe': 'HE',
  'game.describe.ammoAp': 'AP',
  'game.describe.ammoHeat': 'HEAT',
  'game.describe.ammoApcr': 'APCR',
  'game.describe.ammoApds': 'APDS',
  'game.describe.ammoSmoke': 'Smoke',
  'game.describe.ammoWp': 'WP',
  'game.describe.ammoCanister': 'Canister',
  'game.describe.clearWire': 'barbelés',
  'game.describe.clearRubble': 'décombres',
  'game.describe.clearRoadblock': 'barrage routier',
  'game.describe.clearMines': 'champ de mines',
  'game.describe.clearSetDc': 'DC posée',
  'game.describe.noEffect': 'aucun effet',
  'game.describe.rofCowered':
    'l’attaque a subi un Cowering (double original, sans leader pour la diriger) et son unité est marquée',
  'game.describe.rofPinned': 'la SW d’une unité PIN ne peut pas conserver sa ROF',
  'game.describe.rofFpf': 'un Final Protective Fire ne conserve jamais la ROF',
  'game.describe.rofAfph': 'pas de cadence de tir pendant la phase de tir d’exploitation',
  'game.describe.rofFinal':
    'elle, ou l’unité qui la sert, est marquée Final Fire par un Subsequent First Fire ou un FPF : elle ne peut plus tirer ({rule})',
  'game.describe.rofFirstFired':
    'elle était marquée First Fire : son Final Fire est un tir de plus, sans ROF (ASLRB A8.41)',
  'game.describe.gunRofIntensive': 'un Intensive Fire ne conserve jamais la ROF',
  'game.describe.gunRofMalfunction': 'le canon est tombé en panne',
  'game.describe.gunRofPinned': 'le canon d’un équipage PIN ne peut pas conserver sa ROF',
  'game.describe.gunRofArea':
    'un tir sur l’Area Target Type consomme toute la ROF d’un canon (il peut encore faire un Intensive Fire)',
  'game.describe.sniperAttackCause': 'attaque de tireur d’élite, {rule}, A17.11',
  'game.describe.woundSeverity': 'Gravité de blessure ({cause})',
  'game.describe.manhandleRoll': 'Manhandling de {gun} vers {hex}',
  'game.describe.sniperAttackRule': 'Attaque de tireur d’élite ({rule})',
  'game.describe.modePrep': 'Tir d’appui',
  'game.describe.modeFirst': 'Defensive First Fire',
  'game.describe.modeSubsequentFirst': 'Subsequent First Fire',
  'game.describe.modeFpf': 'FPF',
  'game.describe.modeFinal': 'Final Fire',
  'game.describe.modeAdvancing': 'Tir d’exploitation',
  'game.describe.modeBounding': 'Bounding Fire',
  'game.describe.fire': 'Tir',
  'game.describe.hobHero': 'héros',
  'game.describe.hobHarden': 'aguerrissement',
  'game.describe.hobBerserk': 'Berserk',
  'game.describe.hobSurrender': 'reddition',
  'game.describe.hexsideSe': 'sud-est',
  'game.describe.hexsideS': 'sud',
  'game.describe.hexsideSw': 'sud-ouest',
  'game.describe.hexsideNw': 'nord-ouest',
  'game.describe.hexsideN': 'nord',
  'game.describe.hexsideNe': 'nord-est',
  'game.describe.stepReduced': 'réduit d’un échelon',
  'game.describe.wounded': 'blessé',
  'game.describe.forUnits': { one: '{label} ({count} unité)', other: '{label} ({count} unités)' },
  'game.describe.hexLevel': '{hex} niveau {level}',
  'game.describe.sniperTargetSide': 'le tireur d’élite {side}',
  'game.describe.sniperTargetEnemy': 'le tireur d’élite ennemi',
  'game.describe.sniperTargetStack': 'la pile « ? »',
  'game.describe.sniperTargetConcealed': 'unité dissimulée {n}',
  'game.describe.sniperTargetUnseen': 'unité hors de vue {n}',
  'game.describe.strengthColumn': 'colonne {column}',
  'game.describe.strengthCowered': 'colonne {from}, Cowering jusqu’à la colonne {column}',
  'game.describe.strengthCowerFinal': ', tireurs marqués Final Fire',
  'game.describe.strengthConscript': '{unit} conscrit',
  'game.describe.strengthGreen': '{unit} bleu, sans leader en Good Order avec lui',
  'game.describe.strengthCowerOne': 'Cowering d’une colonne',
  'game.describe.strengthCowerTwo': 'Cowering de deux colonnes',
  'game.describe.strengthCowerMany': 'Cowering de {shift} colonnes',
  'game.describe.strengthCowerTwoWhy': 'Cowering de deux colonnes (inexpérience : {units})',
  'game.describe.strengthCowerManyWhy': 'Cowering de {shift} colonnes (inexpérience : {units})',
  'game.describe.strengthCowerBelow':
    'colonne {from}, {cower}, sous la colonne {lowest} : aucun effet',
  'game.describe.strengthCowerTo': 'colonne {from}, {cower} jusqu’à la colonne {column}',
  'game.describe.fortifiedSecretNote':
    '+1 bâtiment fortifié (gardé secret : il n’a changé aucun résultat)',
  'game.describe.phaseTurn': 'Tour {turn} — {phase}, camp {side}',
  'game.describe.pbEliminated': 'Casemate en {hex} éliminée, avec tout son contenu : {reason}',
  'game.describe.fortRemovedMines': 'champ de mines en {hex} retiré : {reason}',
  'game.describe.fortRemovedDummyMines': 'champ de mines leurre en {hex} retiré : {reason}',
  'game.describe.fortRemoved': 'retrait de {kind} en {hex} : {reason}',
  'game.describe.clearanceDirected': '{units} (sous la direction de {director})',
  'game.describe.clearanceStart':
    'début du déblaiement ({what}) en {loc} par {units} : TI, DR à la fin de la CCPh (ASLRB {rule})',
  'game.describe.clearanceStartHazardous':
    'début du déblaiement ({what}) en {loc} par {units} : TI, DR à la fin de la CCPh, mouvement hasardeux (ASLRB {rule})',
  'game.describe.clearanceJoin':
    'participation de {units} au déblaiement ({what}) en {loc} : TI, DR à la fin de la CCPh (ASLRB {rule})',
  'game.describe.clearanceJoinHazardous':
    'participation de {units} au déblaiement ({what}) en {loc} : TI, DR à la fin de la CCPh, mouvement hasardeux (ASLRB {rule})',
  'game.describe.clearanceNoDr':
    'pas de DR de déblaiement ({what}) en {hex} : plus aucun MMC à l’ouvrage (ASLRB B24.7)',
  'game.describe.clearanceDr':
    'DR de déblaiement ({what}) en {hex} : {dice} ≤ 2 ? {result} (ASLRB {rule}, B24.8)',
  'game.describe.clearanceDrCasualty':
    'DR de déblaiement ({what}) en {hex} : {dice} ≤ 2 ? {result} ; un 12 original : réduction pour les déblayeurs (ASLRB {rule}, B24.8)',
  'game.describe.clearanceYesTb': 'oui : un Trail Break',
  'game.describe.clearanceYesRemoved': 'oui : retrait',
  'game.describe.clearanceNo': 'non',
  'game.describe.clearanceNoLabor': 'non ; travaux {labor}',
  'game.describe.tbCleared':
    'chaque côté d’hex de {hex} est traversé par un Trail Break : les décombres et le TB sont retirés (ASLRB B24.71)',
  'game.describe.tbMinefield':
    'un Trail Break à travers le champ de mines en {hex} : entrée par ses côtés d’hex au double des MF/MP, sans attaque, et sortie par ces côtés libre (ASLRB B28.61)',
  'game.describe.tbMinefieldGone': 'les Trail Breaks en {hex} ont disparu (ASLRB B24.74, B13.4211)',
  'game.describe.tbRubble':
    'un Trail Break à travers les décombres en {hex} : entrée par ses côtés d’hex au coût d’avant les décombres (ASLRB B24.71)',
  'game.describe.tbRubbleGone':
    'les Trail Breaks en {hex} disparaissent sous la chute de décombres (ASLRB B24.121)',
  'game.describe.roadblockTheHit': 'le coup au but',
  'game.describe.roadblockToHit':
    'To Hit contre le barrage routier : final {final} contre {needed}',
  'game.describe.roadblockMissed': 'barrage routier {where} : {toHit}, raté (ASLRB B29.5)',
  'game.describe.roadblockNoDr':
    'barrage routier {where} : {toHit}, pas de DR sur l’IFT : aucun KIA possible sur la colonne {column} (ASLRB A14.1) (ASLRB B29.5)',
  'game.describe.roadblockKia':
    'barrage routier {where} : {toHit}, DR IFT {dr} : KIA, retiré (ASLRB B29.5)',
  'game.describe.roadblockNoKia':
    'barrage routier {where} : {toHit}, DR IFT {dr} : pas de KIA (ASLRB B29.5)',
  'game.describe.wireDrop': '{unit} laisse {sw} sur les barbelés pour passer dessous (ASLRB B26.4)',
  'game.describe.fortGrown': 'le trou d’homme passe à {capacity}S (ASLRB B27.12)',
  'game.describe.fireNtcPassed':
    '{unit}, NTC de mise à feu : DR {dr} contre {target} : réussi (ASLRB B25.11)',
  'game.describe.fireNtcFailed':
    '{unit}, NTC de mise à feu : DR {dr} contre {target} : raté, pas de tentative (ASLRB B25.11)',
  'game.describe.kindle':
    '{unit} tente de mettre le feu à {hex} : DR {dice} contre le facteur de mise à feu {needed} : pas de feu',
  'game.describe.kindleFlame':
    '{unit} tente de mettre le feu à {hex} : DR {dice} contre le facteur de mise à feu {needed} : des flammes',
  'game.describe.kindleDirected':
    '{unit} (sous la direction de {director}) tente de mettre le feu à {hex} : DR {dice} contre le facteur de mise à feu {needed} : pas de feu',
  'game.describe.kindleDirectedFlame':
    '{unit} (sous la direction de {director}) tente de mettre le feu à {hex} : DR {dice} contre le facteur de mise à feu {needed} : des flammes',
  'game.describe.sniperEffectEliminated': 'éliminé',
  'game.describe.sniperEffectWounded': 'blessé (A17.1)',
  'game.describe.sniperEffectBroken': 'démoralisé, DM (A10.62)',
  'game.describe.sniperEffectReduced': 'réduit',
  'game.describe.sniperEffectPinned': 'PIN',
  'game.describe.sniperEffectStun': 'son équipage CE secoué (D5.34)',
  'game.describe.sniperEffectStunRecall': 'son équipage CE marqué STUN, véhicule rappelé (D5.34)',
  'game.describe.sniperEffectImmobilized': 'immobilisé (A14.33)',
  'game.describe.sniperEffectCrewBroken': 'son équipage intégré démoralisé (A14.33)',
  'game.describe.sniperEffectCrewPinned': 'son équipage intégré PIN (A14.33)',
  'game.describe.sniperEffectNone': 'aucun autre effet',
  'game.describe.sniperEffectDummy': 'une pile de leurres, éliminée',
  'game.describe.sniperEffectDummies': 'des leurres, éliminés',
  'game.describe.sniperEffectUnseen': 'aucun effet visible : le « ? » reste en place (A12.121)',
  'game.describe.sniperEffectOwnUnseen':
    '{effect} ; le « ? » reste en place, l’ennemi ne voit aucun effet (A12.121)',
  'game.describe.sniperEffectCited': '{effect} (A14.3, {rules})',
  'game.describe.sniperEffectRule': '{effect} (A14.3)',
  'game.describe.sniperAttackResult':
    'Attaque du tireur d’élite {side} (dr {dr}) sur {target} en {location} : {result}',
  'game.describe.sniperCheck':
    'Test de tireur d’élite {side} en {location} : DR {dr} : {result} (A14.4)',
  'game.describe.sniperCheckBy':
    'Test de tireur d’élite {side} en {location} par {units} (désormais TI) : DR {dr} : {result} (A14.4)',
  'game.describe.sniperCheckEliminated': 'le tireur d’élite est éliminé',
  'game.describe.sniperCheckPinned': 'le tireur d’élite est PIN',
  'game.describe.sniperPinnedByCheck':
    'Tireur d’élite {side} PIN par le test de tireur d’élite {by} (A14.4) : plus d’attaque ni de repositionnement pendant ce tour de joueur',
  'game.describe.sniperPinnedByAttack':
    'Tireur d’élite {side} PIN par le tireur d’élite {by} (A14.31) : plus d’attaque ni de repositionnement pendant ce tour de joueur',
  'game.describe.sniperUnpinned': 'Le tireur d’élite {side} n’est plus PIN (A14.31)',
  'game.describe.sniperPinnedForfeit':
    'SAN {total} : le tireur d’élite {side} est PIN et renonce à l’attaque (A14.31)',
  'game.describe.sniperEliminatedByCheck':
    'Tireur d’élite {side} éliminé par le test de tireur d’élite {by} : SAN désormais {san} (A14.4)',
  'game.describe.sniperEliminatedByCheckRemoved':
    'Tireur d’élite {side} éliminé par le test de tireur d’élite {by} : SAN désormais {san}, le pion est retiré : plus aucune attaque de tireur d’élite (A14.4, A14.1)',
  'game.describe.sniperEliminatedByAttack':
    'Tireur d’élite {side} éliminé par le tireur d’élite {by} : SAN désormais {san} (A14.4)',
  'game.describe.sniperEliminatedByAttackRemoved':
    'Tireur d’élite {side} éliminé par le tireur d’élite {by} : SAN désormais {san}, le pion est retiré : plus aucune attaque de tireur d’élite (A14.4, A14.1)',
  'game.describe.sniperDropped':
    'SAN {total} : le pion du tireur d’élite {side} a été retiré, l’attaque demandée n’a donc pas lieu (A14.1)',
  'game.describe.attackFpPart': '{unit} : {base} → {fp} FP',
  'game.describe.attackFpPartWhy': '{unit} : {base} → {fp} FP ({why})',
  'game.describe.attackAreaConcealed': {
    one: 'contre l’unité dissimulée, Area Fire : {fp} FP → colonne {column}',
    other: 'contre les unités dissimulées, Area Fire : {fp} FP → colonne {column}',
  },
  'game.describe.attackAreaConcealedNoColumn': {
    one: 'contre l’unité dissimulée, Area Fire : {fp} FP → aucune colonne',
    other: 'contre les unités dissimulées, Area Fire : {fp} FP → aucune colonne',
  },
  'game.describe.attackAreaMgLong':
    'contre l’infanterie au-delà de 16 hex, Area Fire : {fp} FP → colonne {column}',
  'game.describe.attackAreaMgLongNoColumn':
    'contre l’infanterie au-delà de 16 hex, Area Fire : {fp} FP → aucune colonne',
  'game.describe.attackDetailFp': 'FP : {mods}',
  'game.describe.attackDetailAreaFp': 'FP en Area Fire : {mods}',
  'game.describe.attackDetailDrm': 'DRM : {mods}',
  'game.describe.rowStrength': 'Puissance',
  'game.describe.rowAreaFire': 'Area Fire',
  'game.describe.rowRoll': 'Jet',
  'game.describe.rowDrmAll': 'DRM communs',
  'game.describe.rowDirected': 'Dirigé par',
  'game.describe.rowMol': 'MOL',
  'game.describe.rowResult': 'Résultat',
  'game.describe.rowStrengthValue': '{fp} FP → {strength}',
  'game.describe.rowDr': 'DR {dr}',
  'game.describe.rowDrmNone': 'aucun',
  'game.describe.rowAreaConcealed': {
    one: 'contre l’unité dissimulée : {fp} FP → colonne {column}',
    other: 'contre les unités dissimulées : {fp} FP → colonne {column}',
  },
  'game.describe.rowAreaConcealedNoColumn': {
    one: 'contre l’unité dissimulée : {fp} FP → aucune colonne',
    other: 'contre les unités dissimulées : {fp} FP → aucune colonne',
  },
  'game.describe.rowAreaMgLong':
    'contre l’infanterie au-delà de 16 hex ({rule}) : {fp} FP → colonne {column}',
  'game.describe.rowAreaMgLongNoColumn':
    'contre l’infanterie au-delà de 16 hex ({rule}) : {fp} FP → aucune colonne',
  'game.describe.setDcTitle': 'DC posée → {where}',
  'game.describe.setDcText':
    'La DC posée explose en {where} : {fp} FP → {strength}{area}, DR {dr}, DRM {drm} (sans TEM ; ASLRB A23.71)',
  'game.describe.thrownDcTitle': '{thrower} → {hex} · DC lancée',
  'game.describe.thrownDcTitleOwn': '{thrower} → Location du lanceur {hex} · DC lancée',
  'game.describe.thrownDcText':
    'DC lancée ({thrower}) sur {hex} : {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.thrownDcTextOwn':
    'DC lancée ({thrower}) sur la Location du lanceur {hex} : {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.attackTitle': '{firers} → {hex} · {kind}',
  'game.describe.residualFp': 'FP résiduelle',
  'game.describe.attackWithMol': '{mode} avec un MOL',
  'game.describe.attackSnapShot': '{kind} (tir au jugé)',
  'game.describe.attackSpraying': '{kind} (tir de balayage)',
  'game.describe.attackSnapShotAt': '{kind} (tir au jugé sur {hexes})',
  'game.describe.molThrowsAt': '{unit} le lance sur {target}',
  'game.describe.molRollToKill': 'DR {dr} : le DR To Kill du MOL',
  'game.describe.molText':
    '{mode} avec un MOL sur {target} en {hex} : DR {dr}, le DR To Kill ; pas d’attaque sur l’IFT, aucune autre unité non blindée dans sa Location (ASLRB A22.612)',
  'game.describe.molThrows':
    '{unit} le lance : +4 FP après toutes les modifications (ASLRB A22.611)',
  'game.describe.rowFiredBy': 'Tiré par',
  'game.describe.firedByPair':
    '{first} et {second} comme un MMC non qualifié (ASLRB A21.13) : B# -2, ROF diminuée de un',
  'game.describe.attackPair': '{mode} ({first} et {second} comme un MMC non qualifié, A21.13)',
  'game.describe.attackText': '{kind} sur {hex} : {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.attackFlameWp':
    'DR de flammes du WP en {loc} : {dice} contre le facteur de mise à feu {needed} : pas de feu (ASLRB A24.32)',
  'game.describe.attackFlameWpFlame':
    'DR de flammes du WP en {loc} : {dice} contre le facteur de mise à feu {needed} : des flammes (ASLRB A24.32)',
  'game.describe.attackFlame':
    'Tir {source} en {hex} : DR de flammes {dice} contre le facteur de mise à feu {needed} : pas de feu (ASLRB B25.12, B25.13)',
  'game.describe.attackFlameFlame':
    'Tir {source} en {hex} : DR de flammes {dice} contre le facteur de mise à feu {needed} : des flammes (ASLRB B25.12, B25.13)',
  'game.describe.fireFlame': 'Flammes en {loc}',
  'game.describe.fireFlameFrom': 'Flammes en {loc}, venues de {from}',
  'game.describe.fireFlameScenario': 'Flammes en {loc} (scénario)',
  'game.describe.fireFlameFromScenario': 'Flammes en {loc}, venues de {from} (scénario)',
  'game.describe.fireBlaze':
    'INCENDIE en {loc} — entrée interdite ; ses unités doivent en sortir avant la fin de la prochaine RtPh ; Smoke +3 (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeRubble':
    'INCENDIE en {loc} : décombres en feu — entrée interdite ; ses unités doivent en sortir avant la fin de la prochaine RtPh ; Smoke +3 (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeScenario':
    'INCENDIE en {loc} (scénario) — entrée interdite ; ses unités doivent en sortir avant la fin de la prochaine RtPh ; Smoke +3 (ASLRB B25.2, B25.4)',
  'game.describe.smokeDriftCounter':
    'La Smoke dérive sous le vent depuis le pion SMOKE en {loc} : Smoke dispersée (+{drm}) en {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftBlaze':
    'La Smoke dérive sous le vent depuis l’incendie en {loc} : Smoke dispersée (+{drm}) en {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftWpCounter':
    'Le WP dérive sous le vent depuis le pion SMOKE en {loc} : WP dispersé (+{drm}) en {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftWpBlaze':
    'Le WP dérive sous le vent depuis l’incendie en {loc} : WP dispersé (+{drm}) en {hexes} (ASLRB A24.61)',
  'game.describe.driftGoneCounter':
    'La dérive issue du pion SMOKE en {loc} est retirée de {hexes} : {why} (ASLRB A24.61)',
  'game.describe.driftGoneBlaze':
    'La dérive issue de l’incendie en {loc} est retirée de {hexes} : {why} (ASLRB A24.61)',
  'game.describe.driftGoneSource': 'sa source a disparu',
  'game.describe.driftGoneWind': 'le vent a changé',
  'game.describe.driftGoneDispersed':
    'sa source est dispersée : le pion de dérive le plus éloigné est retiré',
  'game.describe.flameGoneOut': 'Les flammes en {loc} sont éteintes',
  'game.describe.flameGoneRubble': 'Les flammes en {loc} sont étouffées par les décombres',
  'game.describe.flameGone': 'Les flammes en {loc} s’éteignent',
  'game.describe.blazeCheckBlaze':
    'DR d’incendie pour les flammes en {loc} : {dice} contre le facteur de propagation {needed} : incendie (ASLRB B25.151)',
  'game.describe.blazeCheckOut':
    'DR d’incendie pour les flammes en {loc} : {dice} contre le facteur de propagation {needed} : les flammes s’éteignent (ASLRB B25.151)',
  'game.describe.blazeCheckFlame':
    'DR d’incendie pour les flammes en {loc} : {dice} contre le facteur de propagation {needed} : toujours des flammes (ASLRB B25.151)',
  'game.describe.spreadGust':
    'Rafales : l’incendie en {from} se propage sous le vent vers {to} : des flammes (ASLRB B25.651)',
  'game.describe.spreadGustFar':
    'Rafales : l’incendie en {from} se propage de deux hex sous le vent vers {to} : des flammes (ASLRB B25.651)',
  'game.describe.spreadHeavy':
    'Vents forts : l’incendie en {from} se propage sous le vent vers {to} : des flammes (ASLRB B25.63)',
  'game.describe.spread':
    'Propagation du feu de {from} vers {to} : DR {dice} contre le facteur de propagation {needed} : pas de propagation (ASLRB B25.6)',
  'game.describe.spreadFlame':
    'Propagation du feu de {from} vers {to} : DR {dice} contre le facteur de propagation {needed} : des flammes (ASLRB B25.6)',
  'game.describe.gustSelect': {
    one: 'Rafales : sélection aléatoire parmi {candidates} : {chosen} se propage de deux hex (ASLRB B25.651)',
    other:
      'Rafales : sélection aléatoire parmi {candidates} : {chosen} se propagent de deux hex (ASLRB B25.651)',
  },
  'game.describe.fireEliminated': 'Éliminés dans l’incendie en {loc} : {units} (ASLRB B25.4)',
  'game.describe.fireEscapeBreak':
    '{unit} se démoralise volontairement pour sortir de l’incendie en déroute (ASLRB B25.4)',
  'game.describe.fireEscapeMove': '{unit} sort de l’incendie vers {hex} (ASLRB B25.4)',
  'game.describe.fireEscapeMoveInterdicted':
    '{unit} sort de l’incendie vers {hex}, sous le coup de l’Interdiction (ASLRB B25.4)',
  'game.describe.fireEscapeStay': '{unit} reste dans l’incendie (ASLRB B25.4)',
  'game.describe.extinguishOut':
    'Lutte contre les flammes en {loc} par {units} (TI) : DR de déblaiement {dice} : les flammes sont éteintes (ASLRB B24.72)',
  'game.describe.extinguishHampered':
    'Lutte contre les flammes en {loc} par {units} (TI) : DR de déblaiement {dice} : flammes contenues, pas d’incendie pendant ce tour de joueur (ASLRB B24.72)',
  'game.describe.extinguishNoEffect':
    'Lutte contre les flammes en {loc} par {units} (TI) : DR de déblaiement {dice} : aucun effet (ASLRB B24.72)',
  'game.describe.extinguishLabor':
    'Lutte contre les flammes en {loc} par {units} (TI) : DR de déblaiement {dice} : aucun effet ; travaux {labor} la prochaine fois (ASLRB B24.72)',
  'game.describe.rubbleCheckCollapses':
    'dr de décombres pour {loc} : {dr} contre le {kia}KIA : le bâtiment s’effondre (ASLRB B24.11)',
  'game.describe.rubbleCheckStands':
    'dr de décombres pour {loc} : {dr} contre le {kia}KIA : il tient (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneCollapses':
    'dr de décombres pour {loc} : {dr} +{drm} pierre contre le {kia}KIA : le bâtiment s’effondre (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneStands':
    'dr de décombres pour {loc} : {dr} +{drm} pierre contre le {kia}KIA : il tient (ASLRB B24.11)',
  'game.describe.rubbleWholeDown':
    'dr d’effondrement de tout l’hex pour {hex} : {dr} : tout l’hex s’effondre (ASLRB B24.11)',
  'game.describe.rubbleWholeStands':
    'dr d’effondrement de tout l’hex pour {hex} : {dr} : les niveaux inférieurs tiennent (ASLRB B24.11)',
  'game.describe.rubbleFromLevel': '{hex} à partir du niveau {level}',
  'game.describe.rubble': '{where} : décombres ({kind}) {note}',
  'game.describe.rubbleBurning': '{where} : décombres ({kind}) en feu {note}',
  'game.describe.rubbleByCollapse': '(le bâtiment en feu s’est effondré, ASLRB B25.66)',
  'game.describe.rubbleByFalling': '(chute de décombres, ASLRB B24.121)',
  'game.describe.rubbleBySsr': '(scénario)',
  'game.describe.rubbleFallsInto':
    'DR de chute de décombres depuis {hex} : dé coloré {colored}, dé blanc {white} : ils tombent par le côté d’hex {hexside} dans {to} (ASLRB B24.12)',
  'game.describe.rubbleFallsOff':
    'DR de chute de décombres depuis {hex} : dé coloré {colored}, dé blanc {white} : ils tombent par le côté d’hex {hexside}, hors de la carte (ASLRB B24.12)',
  'game.describe.rubbleStays':
    'DR de chute de décombres depuis {hex} : dé coloré {colored}, dé blanc {white} : ils restent sur place (ASLRB B24.12)',
  'game.describe.rubbleCrushed':
    'Écrasés par la chute des décombres de {hex} : {units} (ASLRB B24.11, B24.121)',
  'game.describe.rubbleBuried':
    'Ensevelis sous les décombres de {hex} : {units} (ASLRB B24.11, B24.121)',
  'game.describe.rubbleCollapse':
    'Effondrement : {chosen} (sélection aléatoire parmi {candidates}) (ASLRB B25.66)',
  'game.describe.fireLaneHexGrain': 'le Hex Grain',
  'game.describe.fireLaneAltGrainLeft': 'l’Alternate Hex Grain de gauche',
  'game.describe.fireLaneAltGrainRight': 'l’Alternate Hex Grain de droite',
  'game.describe.fireLaneFpIn': '{fp} FP en {hex}',
  'game.describe.fireLanePlaced':
    'Fire Lane {lane} ({mg}) placée selon {grain} jusqu’à {end} : {locations} (A9.22)',
  'game.describe.fireLanePlacedGaps':
    'Fire Lane {lane} ({mg}) placée selon {grain} jusqu’à {end} : {locations} ; {gaps} hors de sa LOS ou de sa portée (A9.22)',
  'game.describe.fireLaneCancelled': 'Fire Lane {lane} annulée : {reason} (A9.223)',
  'game.describe.fireLaneNone': 'Pas de Fire Lane pour {mg} : {reason}',
  'game.describe.fireLaneMalfunction':
    'Fire Lane {lane} : panne de {mg} (DR original {dr}, A9.223)',
  'game.describe.swMalfunctioned': '{unit} met volontairement {sw} en panne (A9.73)',
  'game.describe.swDestroyed': '{unit} détruit {sw} (A9.73)',
  'game.describe.swDestroyedMa': '{unit} détruit son armement principal (A9.73)',
  'game.describe.dmDismantled': '{unit} démonte {sw} (A9.8)',
  'game.describe.dmReassembled': '{unit} remonte {sw} (A9.8)',
  'game.describe.wreckBurning':
    '{vehicle} brûle : le DR To Kill {dr} vaut au plus la moitié du TK# final {limit} (C7.6)',
  'game.describe.wreckBurningFt':
    '{vehicle} brûle : le DR de destruction du FT, {dr}, est inférieur au TK# {limit} (C7.6)',
  'game.describe.wreckBurningFt2': '{vehicle} brûle : un DR To Kill original de 2 au FT (C7.344)',
  'game.describe.wreckBurningMol':
    '{vehicle} brûle : le DR de destruction du MOL, {dr}, est inférieur au TK# {limit} (A22.612)',
  'game.describe.wreckBurningArea':
    '{vehicle} brûle : le Final DR {dr} est au plus la moitié du DR K/# {limit} (C1.55)',
  'game.describe.wreckBurningCc':
    '{vehicle} brûle : le DR de CC {dr} est au plus la moitié de la CCV {limit} (A11.5)',
  'game.describe.wreckBurningCcUnlikely':
    '{vehicle} brûle : un 1 au dé après un 2 original (A11.501)',
  'game.describe.wreckBurningMines': '{vehicle} brûle : une attaque de mines A-T à 4KIA (B28.52)',
  'game.describe.wreckBurningVehicleLine':
    '{vehicle} brûle : le Final DR {dr} est au plus la moitié du Kill Number {limit} (A7.308)',
  'game.describe.wreckBurningVehicleLineUnlikely':
    '{vehicle} brûle : un 1 au dr d’Unlikely Kill (A7.309)',
  'game.describe.passengersBoarded': '{units} sont montés à bord de {vehicle} (D6.4)',
  'game.describe.gunLimbered':
    '{unit} met {gun} en avant-train : ni l’un ni l’autre ne tire plus pendant ce tour de joueur (C10.2)',
  'game.describe.gunUnlimbered':
    '{unit} met {gun} en batterie : ni l’un ni l’autre ne tire plus pendant ce tour de joueur (C10.2)',
  'game.describe.gunLimberedMany':
    '{unit} mettent {gun} en avant-train : ni le canon ni eux ne tirent plus pendant ce tour de joueur (C10.2, C10.111)',
  'game.describe.gunUnlimberedMany':
    '{unit} mettent {gun} en batterie : ni le canon ni eux ne tirent plus pendant ce tour de joueur (C10.2, C10.111)',
  'game.describe.towHooked': '{vehicle} attelle {gun} ({crew}) ; tous sont en TI (C10.11)',
  'game.describe.towHookedLoad':
    '{vehicle} attelle {gun} et embarque {crew} ; tous sont en TI (C10.11)',
  'game.describe.towHookFailed':
    '{vehicle} n’arrive pas à atteler {gun} : {crew} n’est plus adjacent, non PIN et en Good Order (D5.43)',
  'game.describe.towHookFailedMany':
    '{vehicle} n’arrive pas à atteler {gun} : {crew} ne sont plus tous adjacents, non PIN et en Good Order (D5.43)',
  'game.describe.towUnhooked': '{vehicle} dételle {gun} ; {crew} le prend en charge (C10.12)',
  'game.describe.towUnhookedMany':
    '{vehicle} dételle {gun} ; {crew} le prennent en charge (C10.12, C10.111)',
  'game.describe.towUnhookFailed':
    '{vehicle} n’arrive pas à dételer {gun} : {crew} n’est plus en état de le prendre en charge (D5.43)',
  'game.describe.towUnhookFailedMany':
    '{vehicle} n’arrive pas à dételer {gun} : {crew} ne sont plus tous en état de le prendre en charge (D5.43)',
  'game.describe.porteeLoaded': '{crew} charge {gun} en portee sur {vehicle} (C10.51)',
  'game.describe.porteeUnloaded': '{crew} décharge {gun} de {vehicle} (C10.51)',
  'game.describe.porteeFailed':
    '{crew} n’arrive pas à (dé)charger {gun} : PIN ou démoralisé pendant sa MPh (C10.51)',
  'game.describe.vehicleAbandoned': 'L’équipage de {vehicle} l’abandonne : {crew} à pied (D5.41)',
  'game.describe.vehicleAbandonedUnhook':
    'L’équipage de {vehicle} l’abandonne en dételant {gun} : {crew} à pied (D5.41)',
  'game.describe.vehicleReentered': '{crew} entre dans {vehicle} comme équipage (D5.42)',
  'game.describe.vehicleReenteredHook':
    '{crew} entre dans {vehicle} comme équipage et attelle {gun} (D5.42, C10.11)',
  'game.describe.vehicleReenterFailed':
    '{crew} n’arrive pas à entrer dans {vehicle} : PIN ou démoralisé pendant sa MPh (D5.42)',
  'game.describe.passengersUnloaded': '{units} ont débarqué sous {vehicle} (D6.5)',
  'game.describe.passengerForcedRout':
    '{unit}, démoralisé à bord du {vehicle} abandonné, fait sa déroute sous lui, sous DM (D6.1)',
  'game.describe.passengerSurvived':
    '{unit} : DR de survie {dice} ≤ CS {cs} : sort sous l’épave de {vehicle} (D6.9)',
  'game.describe.passengerLost':
    '{unit} : DR de survie {dice} > CS {cs} : perdu avec {vehicle} (D6.9)',
  'game.describe.passengerBurned': '{unit} est perdu avec l’épave en feu de {vehicle} (A7.308)',
  'game.describe.passengerCc':
    '{unit} est perdu avec {vehicle}, éliminé en combat rapproché (A11.611)',
  'game.describe.passengerNoSurvival':
    '{unit} est perdu avec {vehicle} : pas de DR de survie (D6.9)',
  'game.describe.vehicleLineKill':
    '{vehicle} sur la ligne ★ Vehicle, {column} FP : Final DR {dr} < Kill {kill}, éliminé (A7.308)',
  'game.describe.vehicleLineBurning':
    '{vehicle} sur la ligne ★ Vehicle, {column} FP : Final DR {dr} ≤ moitié du Kill {kill}, une épave en feu (A7.308)',
  'game.describe.vehicleLineImmobilized':
    '{vehicle} sur la ligne ★ Vehicle, {column} FP : Final DR {dr} = Kill {kill}, immobilisé (A7.308)',
  'game.describe.vehicleLineNone':
    '{vehicle} sur la ligne ★ Vehicle, {column} FP : Final DR {dr} > Kill {kill}, sans effet (A7.308)',
  'game.describe.vehicleLineUnlikely': '(dr d’Unlikely Kill {dr}, A7.309)',
  'game.describe.unarmoredTkKill':
    'Coup {ammo} sur {vehicle} non blindé : DR TK {dice} < {tk}, détruit (D6.71)',
  'game.describe.unarmoredTkImmobilized':
    'Coup {ammo} sur {vehicle} non blindé : DR TK {dice} = {tk}, immobilisé (D6.71)',
  'game.describe.unarmoredTkMiss':
    'Coup {ammo} sur {vehicle} non blindé : DR TK {dice} > {tk}, sans effet (D6.71, C7.311)',
  'game.describe.unarmoredTkDud':
    'Coup {ammo} sur {vehicle} non blindé : DR TK {dice}, un raté (C7.35)',
  'game.describe.generalCollateral':
    'General Collateral Attack contre l’équipage et les passagers de {vehicle} : {column} FP, DR {dr} : {result} (D.8B)',
  'game.describe.specificCollateral':
    'Specific Collateral Attack contre l’équipage et les passagers de {vehicle} : {column} FP, DR {dr} : {result} (D.8A)',
  'game.describe.wreckBurningRedCs': '(CS# rouge : -1 au DR)',
  'game.describe.crewSurvivalYes':
    '{vehicle} : DR de Crew Survival {dice} ≤ CS {cs} : son équipage survit, sous l’épave, en mouvement hasardeux (D5.6)',
  'game.describe.crewSurvivalNo':
    '{vehicle} : DR de Crew Survival {dice} > CS {cs} : son équipage est perdu (D5.6)',
  'game.describe.crewSurvivalNone':
    '{vehicle} : un cs# en minuscule ne donne à son équipage aucun DR de Crew Survival (D5.6)',
  'game.describe.immobTcPassed':
    '{vehicle} : TC d’immobilisation {dice} contre {morale} : l’équipage reste (D5.5)',
  'game.describe.immobTcFailed':
    '{vehicle} : TC d’immobilisation {dice} contre {morale} : l’équipage évacue sous le véhicule ; celui-ci est abandonné (D5.5)',
  'game.describe.immobTcWouldHave': 'Un DR original de 5 l’aurait détruit ou mis en Shock :',
  'game.describe.wreckSpreadFlame':
    '{vehicle} en feu propage le feu à {to} : DR {dice} ≥ {needed}, une Flame (B25.6)',
  'game.describe.wreckSpreadNone':
    '{vehicle} en feu ne propage pas le feu à {to} : DR {dice} < {needed} (B25.6)',
  'game.describe.wreckSpreadHeavy':
    'Heavy Winds : {vehicle} en feu propage le feu à {to}, une Flame (B25.63)',
  'game.describe.wreckSpreadGust':
    'Rafales : {vehicle} en feu propage le feu à {to}, une Flame (B25.651)',
  'game.describe.wreckBlazeGone':
    '{loc} est un Blaze : l’épave en feu de {vehicle} est retirée (B25.14)',
  'game.describe.swAssembled': '{rule} : {unit} assemble {sw}',
  'game.describe.onceDrNmcConcealment':
    'chaque MMC en Good Order non empilé avec un leader en Good Order fait un NMC',
  'game.describe.onceDrHalted':
    '{leader} et toutes les unités empilées avec lui sont arrêtés pendant le tour de jeu {turn} : aucune action hormis la déroute ou le combat rapproché',
  'game.describe.onceDrHaltedIn':
    '{leader} en {hex} et toutes les unités empilées avec lui sont arrêtés pendant le tour de jeu {turn} : aucune action hormis la déroute ou le combat rapproché',
  'game.describe.onceDrHaltedLeader':
    'le leader et toutes les unités empilées avec lui sont arrêtés pendant le tour de jeu {turn} : aucune action hormis la déroute ou le combat rapproché',
  'game.describe.onceDrSpent': 'aucun effet ; le dr est consommé',
  'game.describe.onceDr': '{rule} : dr {dr} (il faut < {turn}) — {outcome}',
  'game.describe.onceDrNmcLosesConcealment':
    'NMC {unit} : DR {dr} → {final} contre {morale} — raté : perd son Concealment',
  'game.describe.onceDrNmcFailed':
    'NMC {unit} : DR {dr} → {final} contre {morale} — raté (aucun effet)',
  'game.describe.onceDrNmcPassed': 'NMC {unit} : DR {dr} → {final} contre {morale} — réussi',
  'game.describe.onceDrRallied': {
    one: '{rule} : {units} se rallie automatiquement auprès de {leader}',
    other: '{rule} : {units} se rallient automatiquement auprès de {leader}',
  },
  'game.describe.leaderReliefCheck':
    '{rule} : {leader} ({unit}) a raté son test de moral et est relevé de son commandement : PIN pour le reste de la partie ; {replacement} entre au tour {turn}',
  'game.describe.leaderReliefMc':
    '{rule} : {leader} ({unit}) a raté un MC et est relevé de son commandement : PIN pour le reste de la partie ; {replacement} entre au tour {turn}',
  'game.describe.edgeNorth': 'nord',
  'game.describe.edgeEast': 'est',
  'game.describe.edgeSouth': 'sud',
  'game.describe.edgeWest': 'ouest',
  'game.describe.entryAfterFireReinforcements': 'renforts',
  'game.describe.entryAfterFire':
    '{rule} : première attaque de tir {firer} (tour {firedOn}) : entrée de {group} ({side}) au tour {turn}',
  'game.describe.entryAfterFireEdge':
    '{rule} : première attaque de tir {firer} (tour {firedOn}) : entrée de {group} ({side}) au tour {turn} par le bord {edge}',
  'game.describe.entryAfterFireTheir':
    '{rule} : première attaque de tir (tour {firedOn}) : entrée de {group} ({side}) au tour {turn}',
  'game.describe.entryAfterFireTheirEdge':
    '{rule} : première attaque de tir (tour {firedOn}) : entrée de {group} ({side}) au tour {turn} par le bord {edge}',
  'game.describe.reinforcementAppears': 'Renfort {side} : {units} en {hexes}',
  'game.describe.reinforcementDelayed': {
    one: 'Le renfort {side} ne peut pas apparaître : aucun hex où se placer ; attendu au tour {turn}',
    other:
      'Les renforts {side} ne peuvent pas apparaître : aucun hex où se placer ; attendus au tour {turn}',
  },
  'game.describe.reserveKept': {
    one: '{side} : {count} unité gardée en réserve, elle entre au tour {turn} par le bord {edges}',
    other:
      '{side} : {count} unités gardées en réserve, elles entrent au tour {turn} par le bord {edges}',
  },
  'game.describe.reserveKeptLabel': {
    one: '{side} : {count} unité gardée en réserve ({label}), elle entre au tour {turn} par le bord {edges}',
    other:
      '{side} : {count} unités gardées en réserve ({label}), elles entrent au tour {turn} par le bord {edges}',
  },
  'game.describe.weatherBegins': 'DR météo {dr} : {sky} commence',
  'game.describe.weatherEnds': 'DR météo {dr} : {sky} cesse',
  'game.describe.weatherNoChange': 'DR météo {dr} : pas de changement',
  'game.describe.weatherNow': 'Météo actuelle : {weather}',
  'game.describe.noLosText': '{kind} sur {hex} depuis {from} : {why} — tir perdu pour {units}',
  'game.describe.noLosTextDr':
    '{kind} sur {hex} depuis {from} : {why} — tir perdu pour {units} (DR {dr} pour la panne et la ROF)',
  'game.describe.noLosTextDrCowers':
    '{kind} sur {hex} depuis {from} : {why} — tir perdu pour {units} (DR {dr} pour la panne et la ROF, Cowering)',
  'game.describe.noLosObstructed':
    'LOS obstruée : un FT ne peut pas attaquer à longue portée à travers elle (ASLRB A22.32)',
  'game.describe.noLosBlocked': 'pas de LOS ({blockers})',
  'game.describe.noDrText':
    '{kind} sur {hex} : {fp} FP → colonne {column}, DRM {drm} : pas de DR, car même le meilleur jet ne pourrait y donner aucun résultat (ASLRB A14.1)',
  'game.describe.noDrTextNoColumn':
    '{kind} sur {hex} : {fp} FP → aucune colonne, DRM {drm} : pas de DR, car même le meilleur jet ne pourrait y donner aucun résultat (ASLRB A14.1)',
  'game.describe.resultConcealed': '? (dissimulé) : {result} (DR final {dr})',
  'game.describe.resultCritical': '{unit} : éliminé avec son canon (coup critique)',
  'game.describe.resultLine': '{unit} : {result} (DR final {dr})',
  'game.describe.resultLineOwn': '{unit} : {result} (DR final {dr} : {own})',
  'game.describe.resultLineNoCheck':
    '{unit} : {result} (DR final {dr}) — aucun effet : déjà PIN ou démoralisé (un PTC n’affecte que les unités ni démoralisées ni PIN)',
  'game.describe.resultLineOwnNoCheck':
    '{unit} : {result} (DR final {dr} : {own}) — aucun effet : déjà PIN ou démoralisé (un PTC n’affecte que les unités ni démoralisées ni PIN)',
  'game.describe.resultRow': '{unit} : DR final {dr}',
  'game.describe.resultRowNoCheck': 'aucun effet (déjà PIN ou démoralisé)',
  'game.describe.dmPlaced': '{units} : sous DM (l’attaque pouvait infliger un NMC)',
  'game.describe.rofKept':
    '{sw} conserve la ROF (dr coloré {dr} ≤ {rof}) : elle peut tirer à nouveau pendant cette phase',
  'game.describe.rofLostExceeded': '{sw} perd sa ROF : dr coloré {dr} > {rof}',
  'game.describe.rofLost': '{sw} perd sa ROF : {why}',
  'game.describe.residualHalf': 'la moitié de la colonne {column} : {half}',
  'game.describe.residualOutside': {
    one: '−{count} colonne pour un DRM de +{count} venu de l’extérieur de l’hex',
    other: '−{count} colonnes pour un DRM de +{count} venu de l’extérieur de l’hex',
  },
  'game.describe.residualAirBurst': {
    one: '+{count} colonne (Air Burst)',
    other: '+{count} colonnes (Air Burst)',
  },
  'game.describe.residualLeft': 'FP résiduelle {fp} laissée en {hex}',
  'game.describe.residualLeftWhy': 'FP résiduelle {fp} laissée en {hex} ({why})',
  'game.describe.rofDeclined': '{sw} renonce à sa ROF : FP résiduelle {fp} laissée en {hex}',
  'game.describe.vehicleStatusImmobilized': '{vehicle} est immobilisé ({by})',
  'game.describe.vehicleStatusShocked': '{vehicle} est choqué ({by})',
  'game.describe.vehicleStatusStunned': '{vehicle} est secoué ({by})',
  'game.describe.vehicleStatusStun': '{vehicle} est marqué STUN et rappelé ({by})',
  'game.describe.vehicleStatusBu': '{vehicle} passe en équipage protégé (BU) ({by})',
  'game.describe.vehicleStatusOther': '{vehicle} : {status} ({by})',
  'game.describe.vehicleCheckPasses':
    '{check} de l’équipage de {vehicle} (moral {morale}) : DR {dr} → réussi',
  'game.describe.vehicleCheckFails':
    '{check} de l’équipage de {vehicle} (moral {morale}) : DR {dr} → raté',
  'game.describe.collateralAttack':
    'Attaque collatérale sur l’équipage de {target} : colonne {column}, DR {dr} +{drm} CE → {result}',
  'game.describe.areaHitKill':
    '{vehicle} subit un coup au but ({location}) de l’Area Target Type : détruit',
  'game.describe.areaHitShock':
    '{vehicle} subit un coup au but ({location}) de l’Area Target Type : choc',
  'game.describe.areaHitImmobilized':
    '{vehicle} subit un coup au but ({location}) de l’Area Target Type : immobilisé',
  'game.describe.areaHitNone':
    '{vehicle} subit un coup au but ({location}) de l’Area Target Type : aucun effet sur l’AFV',
  'game.describe.areaHitSpared':
    '{vehicle} subit un coup au but ({location}) de l’Area Target Type : {reason}',
  'game.describe.hdHullHitTrench':
    'coup au but en caisse sur {target} : aucun effet, il est en défilement de caisse dans la tranchée (ASLRB B27.52, D4.2)',
  'game.describe.hdHullHitRoadblock':
    'coup au but en caisse sur {target} : aucun effet, il est en défilement de caisse derrière le barrage routier (ASLRB B9.36, D4.2)',
  'game.describe.caseGImmobilized':
    '{target} : coup sur la caisse, immobilisé par la tentative de Deliberate Immobilization (ASLRB C5.72)',
  'game.describe.caseGTurret':
    '{target} : coup sur la tourelle, sans effet sur une tentative de Deliberate Immobilization (ASLRB C5.72)',
  'game.describe.boreSightSet': '{weapon} fait un Bore Sighting sur {loc} (ASLRB C6.42)',
  'game.describe.boreSightCleared': '{weapon} : Bore Sighting effacé',
  'game.describe.bombardArea':
    'Bombardement par le camp {side} : {area} désignée, {count} hex (C1.81)',
  'game.describe.bombardSpared':
    'Bombardement : les six dr sont {dr} (finals {finals}) ; rangées {coords} épargnées ({spared} hex), {attacked} hex bombardés (C1.81)',
  'game.describe.bombardCheck':
    'NMC de bombardement : {what} en {hex}, DR {dr} contre {ml} : {outcome} (C1.82)',
  'game.describe.bombardWhat.building': 'le bâtiment',
  'game.describe.bombardWhat.pillbox': 'la casemate',
  'game.describe.bombardWhat.wire': 'les barbelés',
  'game.describe.bombardWhat.roadblock': 'le barrage routier',
  'game.describe.bombardWhat.mines': 'le champ de mines',
  'game.describe.bombardWhat.vehicle': 'un véhicule',
  'game.describe.bombardWhat.weapon': 'une arme',
  'game.describe.bombardWhat.dummy': 'une pile « ? »',
  'game.describe.bombardOutcome.passed': 'réussi',
  'game.describe.bombardOutcome.rubbled': 'réduit en décombres',
  'game.describe.bombardOutcome.rubbledFrom': 'réduit en décombres à partir du niveau {level}',
  'game.describe.bombardOutcome.destroyed': 'détruit avec son contenu',
  'game.describe.bombardOutcome.eliminated': 'éliminé',
  'game.describe.bombardOutcome.immobilized': 'immobilisé',
  'game.describe.bombardOutcome.malfunctioned': 'en panne',
  'game.describe.bombardDone': 'Bombardement terminé : la partie commence (C1.8)',
  'game.describe.shellholeFfe':
    'Trous d’obus en {hex} : un KIA original d’un FFE HE de 150+mm (B2.1)',
  'game.describe.shellholeBombard': 'Trous d’obus en {hex} dus au bombardement (C1.823)',
  'game.describe.boreSightDone': 'Bore Sighting noté ({side}, ASLRB C6.42)',
  'game.describe.boreSightRevealed':
    '{weapon} avait fait un Bore Sighting sur {loc} : Case M -2 (ASLRB C6.4)',
  'game.describe.boreSightLost': '{weapon} : Bore Sighting perdu, {reason} (ASLRB C6.43)',
  'game.describe.hdChosenTem':
    '{vehicle} : le TEM de l’hex est retenu à la place du défilement de caisse pour ce tir (ASLRB B9.36, D4.2)',
  'game.describe.gunDuelVehicle':
    'Gun Duel (C2.2401) : {vehicle} répond à {weapon} ; DRM de Gun Duel {vDrm} contre {dDrm} : {vehicle} tire en premier',
  'game.describe.gunDuelDefender':
    'Gun Duel (C2.2401) : {vehicle} répond à {weapon} ; DRM de Gun Duel {vDrm} contre {dDrm} : {weapon} tire en premier',
  'game.describe.gunDuelDrOffVehicle':
    'Gun Duel (C2.2401) : {vehicle} répond à {weapon} ; DRM de Gun Duel égaux ({vDrm}), DR To Hit final {vFinal} contre {dFinal} : {vehicle} tire en premier',
  'game.describe.gunDuelDrOffDefender':
    'Gun Duel (C2.2401) : {vehicle} répond à {weapon} ; DRM de Gun Duel égaux ({vDrm}), DR To Hit final {vFinal} contre {dFinal} : {weapon} tire en premier',
  'game.describe.gunDuelSimultaneous':
    'Gun Duel (C2.2401) : {vehicle} répond à {weapon} ; DRM de Gun Duel égaux ({vDrm}) et DR To Hit finals égaux ({vFinal}) : les deux tirs sont simultanés',
  'game.describe.gunDuelBffDefender':
    'Gun Duel (C5.33) : {weapon} répond au Bounding First Fire de {vehicle} ; DRM de Gun Duel {dDrm} contre {vDrm} : {weapon} tire en premier',
  'game.describe.gunDuelBffDrOffVehicle':
    'Gun Duel (C5.33) : {weapon} répond au Bounding First Fire de {vehicle} ; DRM de Gun Duel égaux ({vDrm}), Final DR {dFinal} contre {vFinal} : {vehicle} tire en premier',
  'game.describe.gunDuelBffDrOffDefender':
    'Gun Duel (C5.33) : {weapon} répond au Bounding First Fire de {vehicle} ; DRM de Gun Duel égaux ({vDrm}), Final DR {dFinal} contre {vFinal} : {weapon} tire en premier',
  'game.describe.gunDuelBffSimultaneous':
    'Gun Duel (C5.33) : {weapon} répond au Bounding First Fire de {vehicle} ; DRM de Gun Duel égaux ({vDrm}) et Final DR égaux ({vFinal}) : les deux tirs sont simultanés',
  'game.describe.gunDuelVoidVehicle':
    'Le tir de Gun Duel de {vehicle} est annulé : il ne peut plus tirer (C2.2401)',
  'game.describe.gunDuelVoidDefender':
    'Le tir de {weapon} est annulé : il ne peut plus tirer (C2.2401)',
  'game.describe.hdChosenHullDown':
    '{vehicle} : en défilement de caisse pour ce tir (ASLRB B9.36, D4.2)',
  'game.describe.rclBackblast':
    'Backblast de {weapon} en {zone} : personne n’y est touché (ASLRB C12.3, C12.31)',
  'game.describe.rclBackblastTi':
    'Backblast de {weapon} en {zone} : {units} en TI pour le reste du tour de joueur (ASLRB C12.31)',
  'game.describe.rclFlame':
    'Backblast de RCL en {hex} : DR de Flame {dice} contre Kindle # {needed} : pas de feu (ASLRB C12.4)',
  'game.describe.rclFlameFlame':
    'Backblast de RCL en {hex} : DR de Flame {dice} contre Kindle # {needed} : une Flame (ASLRB C12.4)',
  'game.describe.manhandleTi':
    '{units} : TI pour le reste du tour de joueur, la poussée est terminée (ASLRB C10.3, A4.8)',
  'game.describe.vehicleRecuperationShockRecovers':
    '{vehicle} : dr {dr} de rétablissement après choc : se rétablit',
  'game.describe.vehicleRecuperationShockUk':
    '{vehicle} : dr {dr} de rétablissement après choc : passe en Unconfirmed Kill',
  'game.describe.vehicleRecuperationShockWreck':
    '{vehicle} : dr {dr} de rétablissement après choc : devient une épave',
  'game.describe.vehicleRecuperationUkRecovers':
    '{vehicle} : dr {dr} de rétablissement après Unconfirmed Kill : se rétablit',
  'game.describe.vehicleRecuperationUkUk':
    '{vehicle} : dr {dr} de rétablissement après Unconfirmed Kill : passe en Unconfirmed Kill',
  'game.describe.vehicleRecuperationUkWreck':
    '{vehicle} : dr {dr} de rétablissement après Unconfirmed Kill : devient une épave',
  'game.describe.vehicleSmokePlaced':
    '{vehicle}, Smoke {dispenser} : DR {dr} → Smoke dispersée en {hex}',
  'game.describe.vehicleSmokeNone': '{vehicle}, Smoke {dispenser} : DR {dr} → pas de Smoke',
  'game.describe.vehicleMotionAttemptSucceeds':
    '{vehicle}, tentative de Motion : dr {dr} contre {mp} MP dans sa LOS → en Motion',
  'game.describe.vehicleMotionAttemptFails':
    '{vehicle}, tentative de Motion : dr {dr} contre {mp} MP dans sa LOS → échec',
  'game.describe.vehicleMoveBegin': '{vehicle} commence son mouvement à l’arrêt, sans démarrer',
  'game.describe.vehicleMoveOnInMotion': '{vehicle} poursuit en Motion (pas de MP de démarrage)',
  'game.describe.vehicleMoveStart': '{vehicle} démarre ({mp} MP)',
  'game.describe.vehicleMoveRestart': '{vehicle} redémarre (1 MP)',
  'game.describe.vehicleMoveStop': '{vehicle} s’arrête',
  'game.describe.vehicleMoveStopMp': '{vehicle} s’arrête (1 MP)',
  'game.describe.vehicleMoveDelay': '{vehicle} temporise ({mp} MP)',
  'game.describe.vehicleMoveTurn': {
    one: '{vehicle} pivote sa caisse de {count} sommet d’hex ({mp} MP)',
    other: '{vehicle} pivote sa caisse de {count} sommets d’hex ({mp} MP)',
  },
  'game.describe.vehicleMoveTurret': '{vehicle} oriente sa tourelle',
  'game.describe.vehicleMoveEndInMotion': '{vehicle} termine son mouvement en Motion',
  'game.describe.vehicleMoveEnd': '{vehicle} termine son mouvement',
  'game.describe.vehicleMotionTurnHull': {
    one: '{vehicle} pivote sa caisse de {count} sommet d’hex en Motion (gratuit)',
    other: '{vehicle} pivote sa caisse de {count} sommets d’hex en Motion (gratuit)',
  },
  'game.describe.vehicleMotionTurnTurret': '{vehicle} oriente sa tourelle (en Motion)',
  'game.describe.vehicleReliabilityRuns': '{vehicle} : DR {dr} de fiabilité mécanique : fonctionne',
  'game.describe.vehicleReliabilityStalls':
    '{vehicle} : DR {dr} de fiabilité mécanique : cale, {wasted} MP perdus (note M des véhicules russes)',
  'game.describe.vehicleReliabilityBreaksDown':
    '{vehicle} : DR {dr} de fiabilité mécanique : tombe en panne : immobilisé',
  'game.describe.ssrReinforcements':
    '{rule} : dr {dr} de renforts {side} → {n}× {what} entrent ce tour',
  'game.describe.ssrReinforcementsChart': 'Table du tour {turn} : {chart}',
  'game.describe.ssrEntryOrderTurn': '{group} entre au tour {turn}',
  'game.describe.ssrEntryOrderDr': '{rule} : dr {dr} d’ordre d’entrée {side} → {turns}',
  'game.describe.ssrEntryLosses': {
    one: '{rule} : dr {dr} de pertes de {group} → {count}× {from} devient {to}',
    other: '{rule} : dr {dr} de pertes de {group} → {count}× {from} deviennent {to}',
  },
  'game.describe.ssrForceChart': '{rule} : {chart} {side}, dr {dr} → {units}',
  'game.describe.ssrForceChartVp':
    '{rule} : {chart} {side}, dr {dr} → {units} ; {vp} VP pour gagner',
  'game.describe.ssrScatterSecret': '{group} en secret',
  'game.describe.ssrScatterAt': '{group} en {hex}',
  'game.describe.ssrScatterStacks': {
    one: '{group} : {count} pile',
    other: '{group} : {count} piles',
  },
  'game.describe.ssrScatter': '{rule} : hex de rendez-vous {side} choisis : {groups} ({stacks})',
  'game.describe.ssrScatterNorth': 'nord',
  'game.describe.ssrScatterNortheast': 'nord-est',
  'game.describe.ssrScatterSoutheast': 'sud-est',
  'game.describe.ssrScatterSouth': 'sud',
  'game.describe.ssrScatterSouthwest': 'sud-ouest',
  'game.describe.ssrScatterNorthwest': 'nord-ouest',
  'game.describe.ssrScatterLanded':
    '{rule} : pile {label} ({units}) — dé coloré {colored} ({direction}), dé blanc {white} → {hex}',
  'game.describe.ssrScatterLandedOff':
    '{rule} : pile {label} ({units}) — dé coloré {colored} ({direction}), dé blanc {white} → {hex} (hors de la carte : sur l’hex de bord le plus proche, PIN et CX)',
  'game.describe.ssrLengthSecret':
    '{rule} : durée de la partie choisie par {side} (secrète) : {length} tours',
  'game.describe.ssrLengthRecorded': '{rule} : durée de la partie notée en secret par {side}',
  'game.describe.ssrEntryStretchReinforcements': 'les renforts',
  'game.describe.ssrEntryStretch': 'Zone d’entrée {side} : {forces}, {label} ({from}–{to})',
  'game.describe.ssrEntryHex': 'Hex d’entrée {side} : {forces}, {label}',
  'game.describe.ssrLengthRevealed':
    '{rule} : la partie dure {length} tours — cartes en jeu : {boards}',
  'game.describe.ssrLengthRevealedRemoved':
    '{rule} : la partie dure {length} tours — cartes en jeu : {boards} · retirés de l’OB {side} : {units}',
  'game.describe.ssrReinforcementTable': '{rule} : table des renforts {side}, dr {dr} → {units}',
  'game.describe.ssrReinforcementTableNothing':
    '{rule} : table des renforts {side}, dr {dr} → rien',
  'game.describe.ssrEntryGroupsPick': '{group} au tour {turn} en {hex}',
  'game.describe.ssrEntryGroupsSecret': '{rule} : groupes d’entrée {side} (secret) : {picks}',
  'game.describe.ssrEntryGroupsPicked':
    '{rule} : groupes, tours et hex d’entrée choisis en secret par {side}',
  'game.describe.ssrLeaderPtcPinned':
    '{rule} : 1PTC {unit} : DR {dr} {drm} → {final} contre {morale} — PIN pour ce tour de joueur',
  'game.describe.ssrLeaderPtcPassed':
    '{rule} : 1PTC {unit} : DR {dr} {drm} → {final} contre {morale} — réussi',
  'game.describe.fortFoxholeDug': '{side} : trou d’homme 1S creusé en {hex} (ASLRB B27.11)',
  'game.describe.fortCounter': '{kind} {hex}',
  'game.describe.fortHidden': '{kind} {hex} (caché)',
  'game.describe.fortRecorded': '{kind} {hex} (noté)',
  'game.describe.fortPlacedOwn': 'Placés par {side} : {counters} (SSR)',
  'game.describe.fortPlaced': {
    one: '{side} : {count} pion de fortification placé (SSR)',
    other: '{side} : {count} pions de fortification placés (SSR)',
  },
  'game.describe.fortPlacedShown': {
    one: '{side} : {count} pion de fortification placé (SSR) : {counters}',
    other: '{side} : {count} pions de fortification placés (SSR) : {counters}',
  },
  'game.describe.fortPlacedSecret': {
    one: '{side} : {count} pion de fortification placé (SSR) ; caché ou noté : {secret}',
    other: '{side} : {count} pions de fortification placés (SSR) ; cachés ou notés : {secret}',
  },
  'game.describe.fortPlacedShownSecret': {
    one: '{side} : {count} pion de fortification placé (SSR) : {counters} ; caché ou noté : {secret}',
    other:
      '{side} : {count} pions de fortification placés (SSR) : {counters} ; cachés ou notés : {secret}',
  },
  'game.describe.pillboxKnownSmoke':
    'Casemate en {hex} : une SMOKE placée depuis l’intérieur rend son contenu connu de l’ennemi situé à 16 hex ou moins qui a une LOS vers elle (ASLRB B30.7)',
  'game.describe.pillboxKnownAttack':
    'Casemate en {hex} : une attaque faite depuis l’intérieur rend son contenu connu de l’ennemi situé à 16 hex ou moins qui a une LOS vers elle (ASLRB B30.7)',
  'game.describe.fortRevealedByLos': 'une unité ennemie en Good Order dans la LOS',
  'game.describe.fortRevealedByTem': 'la revendication de son TEM',
  'game.describe.fortRevealedByConcealment': 'la perte de Concealment d’une unité qui s’y trouve',
  'game.describe.fortRevealedByEntry': 'l’entrée d’une unité',
  'game.describe.fortRevealedByAttempt': 'un mouvement ennemi qu’elle bloque',
  'game.describe.fortRevealedByAttack': 'son attaque',
  'game.describe.fortRevealedBySearch': 'une fouille',
  'game.describe.fortRevealedByGrown':
    'un nouveau trou d’homme creusé là, qui remplace son pion (ASLRB B27.12)',
  'game.describe.fortRevealedByRout':
    'une unité en déroute qui y entre, hors de portée de l’Interdiction (ASLRB B27.41)',
  'game.describe.fortRevealedBySniper':
    'son propriétaire, pour la cible de remplacement d’un tireur d’élite ennemi (ASLRB A14.21)',
  'game.describe.fortRevealedByStrengthHidden':
    'une attaque du champ de mines dont le résultat devait être vérifié : sa force est dévoilée (ASLRB B28.41)',
  'game.describe.fortRevealedByStrength': 'le dévoilement de sa force (ASLRB B28.41, B28.53)',
  'game.describe.fortRevealedByMineAttack':
    'son attaque contre une unité qui entre ou qui sort : un pion de champ de mines connu, force cachée (ASLRB B28.1, B28.48)',
  'game.describe.fortRevealedByDummyFound':
    'l’entrée d’une unité : un hex non miné de la ceinture, marqué d’un leurre (ASLRB B28.47)',
  'game.describe.fortRevealed': '{kind} en {hex} : révélation par {how} (ASLRB A12.33)',
  'game.describe.fortDummiesExtra': {
    one: '{side} : dr {dr} secret de champ de mines leurre — {count} pion leurre de plus (ASLRB B28.47)',
    other:
      '{side} : dr {dr} secret de champ de mines leurre — {count} pions leurres de plus (ASLRB B28.47)',
  },
  'game.describe.fortDummiesNone':
    '{side} : dr {dr} secret de champ de mines leurre — aucun de plus (ASLRB B28.47)',
  'game.describe.fortifiedLocation': '{location} est une Location de bâtiment fortifié',
  'game.describe.fortifiedBuilding': 'Le bâtiment {hex} est fortifié',
  'game.describe.fortifiedRevealedSniper':
    '{what} (+1 TEM) : révélation par son propriétaire, pour la cible de remplacement d’un tireur d’élite ennemi (ASLRB A14.21)',
  'game.describe.fortifiedRevealedFire': '{what} (+1 TEM) : révélation par un tir sur {hex}',
  'game.describe.fortifiedRevealedAttempt':
    '{what} (+1 TEM) : révélation par une unité qui tente d’entrer en {hex}',
  'game.describe.fortifiedRevealedEntry':
    '{what} (+1 TEM) : révélation par une unité qui entre en {hex}',
  'game.describe.checkFpf':
    'NMC de FPF du tireur {unit} : DR original {dr} → {final} contre {vs} — {outcome}',
  'game.describe.checkLine': '{check} {unit} : DR {dr} → {final} contre {vs} — {outcome}',
  'game.describe.checkLineReversed':
    '{check} {unit} : DR {dr} {mod} leadership inversé → {final} contre {vs} — {outcome}',
  'game.describe.checkRowFpf': 'NMC de FPF',
  'game.describe.checkRowFpfValue': '{unit} : DR original {dr} → {final} contre {vs}',
  'game.describe.checkRowValue': '{unit} : DR {dr} → {final} contre {vs}',
  'game.describe.checkRowReason': '{unit} ({reason}) : DR {dr} → {final} contre {vs}',
  'game.describe.checkRowReasonReversed':
    '{unit} ({reason}) : DR {dr} {mod} leadership inversé → {final} contre {vs}',
  'game.describe.routInterdiction': 'Interdiction',
  'game.describe.routInterdictionBy': 'Interdiction par {units}',
  'game.describe.routNoInterdictionLowCrawl': 'pas d’Interdiction (Low Crawl)',
  'game.describe.routNoInterdictionNotOpen': 'pas d’Interdiction (pas en Open Ground)',
  'game.describe.routNoInterdictionEntrenched':
    'pas d’Interdiction (dans le retranchement, ASLRB B27.41)',
  'game.describe.routNoInterdictionNoEnemy':
    'pas d’Interdiction (aucun ennemi capable d’interdire)',
  'game.describe.routStep': 'Déroute : {unit} vers {hex} · {why}',
  'game.describe.routLowCrawl': 'Low Crawl : {unit} vers {hex} · {why}',
  'game.describe.routRefigured': 'Destination recalculée depuis {hex} (ASLRB A10.51)',
  'game.describe.routRefiguredAdjacent':
    'Destination recalculée depuis {hex} : {hex} est ADJACENT à {unit} (ASLRB A10.51)',
  'game.describe.routRefiguredInView':
    'Destination recalculée depuis {hex} : {unit} est désormais en vue (ASLRB A10.51)',
  'game.describe.swManned': '{unit} sert désormais {weapon}',
  'game.describe.swCarried': '{unit} porte désormais {weapon}',
  'game.describe.swLeft': '{weapon} reste en {hex}',
  'game.describe.czLost': 'il est parti avec la dernière unité qu’il couvrait',
  'game.describe.czLone': 'un « ? » ne peut pas rester seul (A12.1 note 18)',
  'game.describe.czCombined': 'deux piles dissimulées réunies (A12.11)',
  'game.describe.czDetected': 'un leurre découvert par détection (A12.15)',
  'game.describe.czMoved':
    'un leurre s’est déplacé à découvert sous les yeux d’un ennemi en Good Order (A12.11)',
  'game.describe.czOpen': 'un leurre en Open Ground dans la LOS ennemie (A12.11)',
  'game.describe.czAttacked': 'une pile de leurres attaquée (A12.14)',
  'game.describe.czChecks': 'une pile de leurres a raté son test au niveau de moral 7 (A12.14)',
  'game.describe.czShown': 'une pile de leurres n’a pas pu montrer d’unité réelle (A12.15)',
  'game.describe.czRemoved': 'Un « ? » retiré ({why})',
  'game.describe.pieceEliminated': '{unit} : éliminé ({reason})',
  'game.describe.acqLost': '{unit} perd son pion de cible acquise',
  'game.describe.acqLostOwnFp':
    '{unit} perd son pion de cible acquise (son détenteur a tiré avec sa propre FP, {rule})',
  'game.describe.swMalfunctions': '{weapon} tombe en panne',
  'game.describe.swMalfunctionsFixed': '{weapon} de {vehicle} : panne',
  'game.describe.repairMa': 'MA',
  'game.describe.repairMg': 'MG',
  'game.describe.repairRepaired': '{vehicle} répare {weapon} (dr {dr} de réparation)',
  'game.describe.repairDisabled':
    '{weapon} de {vehicle} : hors service définitivement (dr {dr} de réparation)',
  'game.describe.repairRecalled':
    '{weapon} de {vehicle} : hors service définitivement (rappel) (dr {dr} de réparation)',
  'game.describe.repairNone': '{weapon} de {vehicle} : toujours en panne (dr {dr} de réparation)',
  'game.describe.repairOther': '{weapon} de {vehicle} : {result} (dr {dr} de réparation)',
  'game.describe.ccAmbushBy': 'dr d’Ambush en {hex} : {rolls} → Ambush {side}',
  'game.describe.ccAmbushNone': 'dr d’Ambush en {hex} : {rolls} → pas d’Ambush',
  'game.describe.ccNoAttack': 'CC en {location} ({side}) : aucune attaque déclarée',
  'game.describe.ccTargetDrm': '{drm} contre {unit}',
  'game.describe.ccAttack':
    'CC en {location} ({side}) : {odds}, DR {dr} contre le facteur de destruction {kill} — {result}',
  'game.describe.ccAttackChart':
    'CC en {location} ({side}) : {odds}, DR {dr} contre le facteur de destruction {kill} ({chart}) — {result}',
  'game.describe.ccAttackStrength':
    'CC en {location} ({side}) : {attack} contre {defense} → {odds}, DR {dr} contre le facteur de destruction {kill} — {result}',
  'game.describe.ccAttackStrengthChart':
    'CC en {location} ({side}) : {attack} contre {defense} → {odds}, DR {dr} contre le facteur de destruction {kill} ({chart}) — {result}',
  'game.describe.randomSelectionTie': 'égalité, on relance : {rolls}',
  'game.describe.randomSelectionNext': 'suivant : {rolls}',
  'game.describe.randomSelection': '{what}, sélection aléatoire (dr le plus haut) : {rounds}',
  'game.describe.randomSelectionPicked':
    '{what}, sélection aléatoire (dr le plus haut) : {rounds} → {picked}',
  'game.describe.interdictionEliminated': 'éliminé',
  'game.describe.interdictionCasualty': 'réduction',
  'game.describe.interdictionPinned': 'PIN : la déroute s’arrête ici',
  'game.describe.interdictionPassed': 'réussi',
  'game.describe.interdiction': 'Interdiction : {unit} — NMC, DR {dr} → {outcome}',
  'game.describe.interdictionMorale':
    'Interdiction : {unit} — NMC, DR {dr} contre le moral côté démoralisé {morale} → {outcome}',
  'game.describe.interdictionEntering':
    'Interdiction : {unit} entrant en {hex} — NMC, DR {dr} → {outcome}',
  'game.describe.interdictionEnteringMorale':
    'Interdiction : {unit} entrant en {hex} — NMC, DR {dr} contre le moral côté démoralisé {morale} → {outcome}',
  'game.describe.entryDrEnters': '{force} : dr {dr} d’entrée (il faut {need}) → entre ce tour',
  'game.describe.entryDrNotEnters':
    '{force} : dr {dr} d’entrée (il faut {need}) → n’entre pas ce tour',
  'game.describe.grenadesSmokeUnseen':
    'Grenades fumigènes d’une unité hors de vue en {location} : dr {dr}',
  'game.describe.grenadesWpUnseen': 'Grenades WP d’une unité hors de vue en {location} : dr {dr}',
  'game.describe.grenadesSmokePlaced':
    'Grenades fumigènes de {unit} en {location} : dr {dr} (il faut ≤ {need}) → Smoke placée',
  'game.describe.grenadesSmokeNone':
    'Grenades fumigènes de {unit} en {location} : dr {dr} (il faut ≤ {need}) → pas de Smoke',
  'game.describe.grenadesWpPlaced':
    'Grenades WP de {unit} en {location} : dr {dr} (il faut ≤ {need}) → WP placé (+1)',
  'game.describe.grenadesWpNone':
    'Grenades WP de {unit} en {location} : dr {dr} (il faut ≤ {need}) → pas de WP',
  'game.describe.grenadeUpSmoke':
    'dr {dr} suivant (1–3 pour la placer plus haut) : la Smoke va en {location} (ASLRB A24.1)',
  'game.describe.grenadeBackSmoke':
    'dr {dr} suivant (1–3 pour la placer plus haut) : la Smoke retombe dans sa propre Location, {location} (ASLRB A24.1)',
  'game.describe.grenadeUpWp':
    'dr {dr} suivant (1–3 pour le placer plus haut) : le WP va en {location} (ASLRB A24.1)',
  'game.describe.grenadeBackWp':
    'dr {dr} suivant (1–3 pour le placer plus haut) : le WP retombe dans sa propre Location, {location} (ASLRB A24.1)',
  'game.describe.woundSeverityDr': 'dr {dr} de gravité de blessure ({cause})',
  'game.describe.woundSeveritySniper': 'dr {dr} de gravité de blessure ({cause})',
  'game.describe.rollDr': '{label} : DR {dr}',
  'game.describe.rollDrSmall': '{label} : dr {dice}',
  'game.describe.gameOverWin': 'Partie terminée — victoire du camp {side} ({reason})',
  'game.describe.gameOverDraw': 'Partie terminée — match nul ({reason})',
  'game.describe.replacedCommissarSub': '{unit} est transformé en {counter} (A25.22)',
  'game.describe.replacedCommissarCr':
    'Ralliement raté sous le commissaire politique, réduction (A25.222) : {unit} devient {counter}',
  'game.describe.replacedBecomes': '{unit} devient {counter}',
  'game.describe.replacedCr': 'Réduction : {unit} devient {counter}',
  'game.describe.replacedCommissar':
    'Ralliement raté sous le commissaire politique (A25.222) : {unit} devient {counter}',
  'game.describe.replacedRally':
    'Ralliement raté sous un leader japonais (SK4 8.1.7) : {unit} devient {counter}',
  'game.describe.deployedAsTwo': '{squad} déployé en deux {hs}',
  'game.describe.deployedAsTwoRule': '{rule} : {squad} déployé en deux {hs}',
  'game.describe.elrReplaced': 'ELR : {unit} devient {counter} (raté de {failedBy}, ELR {elr})',
  'game.describe.leaderCreated': 'Création de leader pour {unit} : dr {dr} — {leader} créé',
  'game.describe.leaderNotCreatedWhy':
    'Création de leader pour {unit} : dr {dr} — pas de leader : {why}',
  'game.describe.leaderNotCreated': 'Création de leader pour {unit} : dr {dr} — pas de leader',
  'game.describe.fortifiedLocations': 'Locations fortifiées par {side} : {locations} (SSR)',
  'game.describe.fortifiedLocationsSecret': {
    one: '{side} : {count} Location de bâtiment fortifié désignée en secret (SSR)',
    other: '{side} : {count} Locations de bâtiment fortifié désignées en secret (SSR)',
  },
  'game.describe.fortifiedBuildings': '{side} : bâtiment fortifié {buildings} (SSR)',
  'game.describe.fortifiedBuildingsSecret': {
    one: '{side} : {count} bâtiment fortifié désigné en secret (SSR)',
    other: '{side} : {count} bâtiments fortifiés désignés en secret (SSR)',
  },
  'game.describe.wireBypassRefused':
    'Barbelés en {wire} : contournement de {hex} impossible pour {units} (ASLRB B26.44) ; rien n’est dépensé et le mouvement continue',
  'game.describe.wireVehicleRefused':
    '{vehicle} trouve des barbelés en {hex} : rien n’est dépensé, et y entrer coûte ses MP de barbelés et un Bog Check (ASLRB B26.43)',
  'game.describe.entVehicleDitch':
    '{vehicle} trouve un fossé antichar en {hex} : aucun véhicule ne peut y entrer (ASLRB B27.56) ; rien n’est dépensé',
  'game.describe.entVehicleFoxhole':
    '{vehicle} trouve un trou d’homme en {hex} : entrer dans son hex coûte 2 MP de plus à une voiture blindée (ASLRB B27.43) ; rien n’est dépensé',
  'game.describe.entVehicleTrench':
    '{vehicle} trouve une tranchée en {hex} : aucun véhicule à roues ni semi-chenillé ne peut entrer dans son hex (ASLRB B27.55) ; rien n’est dépensé',
  'game.describe.fortifiedGunRefused':
    '{units} : impossible de pousser le canon dans {where}, Location de bâtiment fortifié (ASLRB B23.93) ; les MF sont dépensés sur place et le mouvement est terminé',
  'game.describe.fortifiedAdvanceRefused':
    '{where} est une Location de bâtiment fortifié tenue par un squad en Good Order non PIN : {units} reste sur place et perd sa progression (ASLRB B23.922)',
  'game.describe.fortifiedMoveRefused':
    '{where} est une Location de bâtiment fortifié tenue par un squad en Good Order non PIN : {units} s’arrête avant, ses MF sont dépensés sur place, et son mouvement est terminé (ASLRB B23.922)',
  'game.describe.breachDeclared':
    '{unit} pose une DC contre le côté d’hex {hexside} pour y ouvrir une brèche (1 MF, ASLRB B23.9221)',
  'game.describe.breachDud':
    'Tentative de brèche sur le côté d’hex {hexside} : la DC n’explose pas (DR {dr})',
  'game.describe.breachBreached':
    'Tentative de brèche sur le côté d’hex {hexside} : DR {dr} — {result} : la brèche est ouverte',
  'game.describe.breachUnfortified':
    'Tentative de brèche sur le côté d’hex {hexside} : DR {dr} — {result} : pas de brèche : {hex} n’est pas une Location de bâtiment fortifié, et la DC n’attaque qu’en Area Fire (ASLRB B23.9221)',
  'game.describe.breachHolds':
    'Tentative de brèche sur le côté d’hex {hexside} : DR {dr} — {result} : le mur tient',
  'game.describe.breachOpen':
    'Brèche : le côté d’hex {hexside} est ouvert : l’infanterie peut entrer par là (ASLRB B23.9221)',
  'game.describe.breachOpenHe':
    'Brèche : le côté d’hex {hexside} est ouvert (un KIA par HE) : l’infanterie peut entrer par là (ASLRB B23.9221)',
  'game.describe.breachOpenLevel':
    'Brèche : le côté d’hex {hexside} au niveau {level} est ouvert : l’infanterie peut entrer par là (ASLRB B23.9221)',
  'game.describe.breachOpenLevelHe':
    'Brèche : le côté d’hex {hexside} au niveau {level} est ouvert (un KIA par HE) : l’infanterie peut entrer par là (ASLRB B23.9221)',
  'game.describe.routDesignates': 'Déroute : {unit} désigne {hex} comme destination (ASLRB A10.51)',
  'game.describe.routReopened':
    'Déroute : {unit} ne peut pas finir sa déroute en {hex} à côté d’une unité ennemie qui y est devenue connue : il doit poursuivre sa déroute avec les MF qui lui restent (ASLRB A10.533, A12.32, A10.51)',
  'game.describe.volBreakRange':
    '{unit} se démoralise volontairement (A10.41) : dans la LOS et à portée normale de {by} ; DM, il peut dérouter',
  'game.describe.volBreakAdjacent':
    '{unit} se démoralise volontairement (A10.41) : ADJACENT à {by} ; DM, il peut dérouter',
  'game.describe.volBreakByCz': 'un « ? » en {hex}',
  'game.describe.volBreakRefused':
    '{unit} ne peut pas se démoraliser volontairement : le « ? » ADJACENT en {locs} ne cachait aucune unité, seulement des leurres, et un leurre ne permet aucune démoralisation volontaire (ASLRB A10.41, A12.11) ; l’unité reste en l’état',
  'game.describe.disrupted':
    '{unit} désorganisé (raté de {failedBy}, ELR {elr} ; aucune unité inférieure pour le remplacer, A19.12) : pas d’autoralliement, se rend à un ennemi ADJACENT en Good Order',
  'game.describe.gurkhaHandToHand':
    '{side} : le combat rapproché en {hex} se fait au corps à corps (Gurkhas, A25.43) : facteurs de destruction rouges pour les deux camps tant que dure la mêlée ; -1 à l’attaque d’un Gurkha armé et non PIN contre l’infanterie (J2.31)',
  'game.describe.notDisrupted':
    '{unit} seulement démoralisé (raté de {failedBy}, ELR {elr}) : {why}',
  'game.describe.surrenderRout':
    'il ne pouvait pas dérouter sans Interdiction ni Low Crawl (A20.21)',
  'game.describe.surrenderDisrupted':
    'désorganisé, il se rend même s’il a une voie de déroute (A19.12, A20.21)',
  'game.describe.surrenderEncircled':
    'encerclé, il se rend même s’il a une voie de déroute (A7.7, A20.21)',
  'game.describe.surrenderDisruptedSame':
    'désorganisé, dans une Location avec un ennemi en Good Order (A19.12)',
  'game.describe.surrenderFailure': 'sa déroute a échoué à côté de l’ennemi (A10.5, A20.21)',
  'game.describe.surrenderHeatOfBattle':
    'reddition par Heat of Battle, comme dans la même Location (A15.5, A20.21)',
  'game.describe.surrender': {
    one: '{units} en {hex} se rend : {why}',
    other: '{units} en {hex} se rendent : {why}',
  },
  'game.describe.hobBarred': '{result} impossible : {why}',
  'game.describe.hobOriginal2':
    '2 original sur le {source} de {unit} : DR de Heat of Battle {dr} = {final} : {results} ({rules})',
  'game.describe.hobOriginal2Treated':
    '2 original sur le {source} de {unit} : DR de Heat of Battle {dr} = {final} : {results} ({from} traité comme {to} : {why}) ({rules})',
  'game.describe.hobRow': 'Heat of Battle',
  'game.describe.hobRowValue': '{unit} : DR {dr} → {final}',
  'game.describe.hobHardensFanatic': '{unit} s’aguerrit : fanatique (A15.3, A10.8)',
  'game.describe.hobHardensTo': '{unit} s’aguerrit en {to} (A15.3)',
  'game.describe.hobRefusesFanatic': '{unit} refuse l’aguerrissement en fanatique (A15.3)',
  'game.describe.hobRefusesTo': '{unit} refuse l’aguerrissement en {to} (A15.3)',
  'game.describe.integrityLossReduced':
    'Décompte des pertes {side} +{bpv} BPV (réduction de {unit} en HS) : {tally} sur une base d’Integrity de {base} (A16.1, A16.11)',
  'game.describe.integrityLossCaptured':
    'Décompte des pertes {side} +{bpv} BPV (capture de {unit}) : {tally} sur une base d’Integrity de {base} (A16.1, A16.11)',
  'game.describe.integrityLossEliminated':
    'Décompte des pertes {side} +{bpv} BPV (élimination de {unit}) : {tally} sur une base d’Integrity de {base} (A16.1, A16.11)',
  'game.describe.integrityAUnit': 'une unité',
  'game.describe.integrityElr': 'ELR {from} → {to}',
  'game.describe.integrityElrLowered': 'ELR abaissé',
  'game.describe.integrityAlreadyZero': 'ELR abaissé (déjà à 0, A16.21)',
  'game.describe.integrityUnderlined': 'moral souligné',
  'game.describe.integrityNoLoss': 'pas de perte d’ELR',
  'game.describe.integrityCheck':
    'Test d’Integrity {side} : DR {dr} {cases} = {final} : {result} (A16.2)',
  'game.describe.integrityCheckLowered':
    'Test d’Integrity {side} : DR {dr} {cases} = {final} : {result} (A16.2, A16.21)',
  'game.describe.integrityRow': 'Test d’Integrity',
  'game.describe.integrityRowValue': '{side} : DR {dr} → {final}',
  'game.describe.integrityBase':
    'Renforts {side} : {bpv} BPV de MMC reçus ; base d’Integrity +{added}, portée à {base} (A16.12)',
  'game.describe.integrityBaseArmor':
    'Renforts {side} : {bpv} BPV de MMC et des blindés reçus ; base d’Integrity +{added}, portée à {base} (A16.12)',
  'game.describe.regainDeclinesHardening':
    '{side} renonce à tenter de regagner de l’ELR après l’aguerrissement d’un leader (A16.3)',
  'game.describe.regainDeclinesReinforcements':
    '{side} renonce à tenter de regagner de l’ELR à l’arrivée de renforts (A16.3)',
  'game.describe.regainAttemptHardening':
    '{side} tente de regagner de l’ELR après l’aguerrissement d’un leader : DR {dr} = {final} : {result} (A16.3)',
  'game.describe.regainAttemptReinforcements':
    '{side} tente de regagner de l’ELR à l’arrivée de renforts : DR {dr} = {final} : {result} (A16.3)',
  'game.describe.regainElrCleared':
    'ELR {from} → {to} ; le DRM de perte de base d’Integrity +{cleared} est effacé',
  'game.describe.regainNoElrLost': 'aucun ELR perdu',
  'game.describe.regainNoElrLostCleared':
    'aucun ELR perdu ; le DRM de perte de base d’Integrity +{cleared} est effacé',
  'game.describe.regainFails': 'échec',
  'game.describe.regainRow': 'Regain d’ELR',
  'game.describe.regainRowValue': '{side} : DR {dr} → {final} (≤ 2)',
  'game.describe.hobHeroCreated':
    'Heat of Battle : {unit} crée un héros (1-4-9) dans sa Location (A15.21)',
  'game.describe.hobNoHero': 'Heat of Battle : pas de héros pour {unit} (A15.21)',
  'game.describe.hobNoHeroWhy': 'Heat of Battle : pas de héros pour {unit} : {why} (A15.21)',
  'game.describe.hobHeroic':
    'Heat of Battle : {unit} devient héroïque : rallié, moral 9 ou le sien, -1 à toute attaque à laquelle il participe (A15.21, A15.24)',
  'game.describe.hobSurrenders':
    'Heat of Battle : {unit} est démoralisé et désorganisé, et se rend à {receivers} (A15.5, A19.12)',
  'game.describe.hobSurrenderNoOne':
    'Heat of Battle : {unit} est démoralisé et désorganisé ; aucun ennemi armé en Good Order ADJACENT à qui se rendre (A15.5, A19.12)',
  'game.describe.berserk':
    '{unit} devient Berserk : moral 10, 8 MF ; il charge l’ennemi connu le plus proche (A15.4, A15.43)',
  'game.describe.berserkWhy':
    '{unit} devient Berserk ({why}) : moral 10, 8 MF ; il charge l’ennemi connu le plus proche (A15.4, A15.43)',
  'game.describe.berserkTcPasses':
    '{leader} est Berserk : {unit} fait un TC Berserk : DR {dr} = {final} contre {morale} : réussi, Berserk avec lui (A15.41)',
  'game.describe.berserkTcFails':
    '{leader} est Berserk : {unit} fait un TC Berserk : DR {dr} = {final} contre {morale} : raté, reste tel quel (A15.41)',
  'game.describe.berserkEnded': '{unit} n’est plus Berserk (A15.46)',
  'game.describe.berserkEndedWhy': '{unit} n’est plus Berserk : {why} (A15.46)',
  'game.describe.chargeToEquidistant':
    'l’ennemi connu le plus proche, à égale distance en {locs} : le propriétaire en choisit un',
  'game.describe.chargeToNearest': 'l’ennemi connu le plus proche en {loc}',
  'game.describe.chargePicked': {
    one: 'Berserk : {units} charge {target}, choisi parmi les cibles à égale distance (A15.43)',
    other: 'Berserk : {units} chargent {target}, choisi parmi les cibles à égale distance (A15.43)',
  },
  'game.describe.chargeRetarget': {
    one: 'Berserk : {units} charge désormais {to}, plus proche qu’avant (A15.431)',
    other: 'Berserk : {units} chargent désormais {to}, plus proche qu’avant (A15.431)',
  },
  'game.describe.charge': {
    one: 'Berserk : {units} charge {to} (A15.43)',
    other: 'Berserk : {units} chargent {to} (A15.43)',
  },
  'game.describe.chargeMoving': {
    one: 'Berserk : {units} charge {to}, Berserk en cours de mouvement (A15.43)',
    other: 'Berserk : {units} chargent {to}, Berserk en cours de mouvement (A15.43)',
  },
  'game.describe.chargeDropped': '{unit} abandonne {sw} : {why}',
  'game.describe.chargeDroppedRule': '{unit} abandonne {sw} (A15.431)',
  'game.describe.chargeKept': '{unit} garde {sw} pour sa charge (A15.431)',
  'game.describe.chargeKeptNone': '{unit} ne garde aucune SW pour sa charge (A15.431)',
  'game.describe.molCheckNone':
    '{unit}, test de MOL : dr {roll} (un MOL sur un résultat final de 1-3, ASLRB A22.611) → pas de MOL',
  'game.describe.molCheckNoAttack':
    '{unit}, test de MOL : dr {roll} (un MOL sur un résultat final de 1-3, ASLRB A22.611) → ni MOL ni attaque : un HS, un équipage ou un SMC qui échoue ne peut pas attaquer du tout (ASLRB A22.611)',
  'game.describe.molCheckAfvNone':
    '{unit}, test de MOL : dr {roll} (un MOL sur un résultat final de 1-3, ASLRB A22.611) → pas de MOL : l’attaque, moins les 4 FP du MOL, se fait contre chaque unité non blindée de la Location (ASLRB A22.612)',
  'game.describe.molCheckFp':
    '{unit}, test de MOL : dr {roll} (un MOL sur un résultat final de 1-3, ASLRB A22.611) → MOL : +4 FP',
  'game.describe.molCheckAfv':
    '{unit}, test de MOL : dr {roll} (un MOL sur un résultat final de 1-3, ASLRB A22.611) → MOL : le DR de l’attaque est son DR To Kill contre l’AFV (ASLRB A22.612)',
  'game.describe.molCheckKindlingNone':
    '{unit}, test de MOL (mise à feu) : dr {roll} (un MOL sur un résultat final de 1-3, ASLRB A22.611) → pas de MOL : la tentative se poursuit sans DRM (ASLRB A22.613)',
  'game.describe.molCheckKindling':
    '{unit}, test de MOL (mise à feu) : dr {roll} (un MOL sur un résultat final de 1-3, ASLRB A22.611) → MOL : +2 à son DR de mise à feu (ASLRB A22.613)',
  'game.describe.dcThrow':
    '{thrower} lance une DC sur {hex} ({mode} ; X# {x}) : {drm} ; puis sa propre Location {from}, {ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowSpared':
    '{thrower} lance une DC sur {hex} ({mode} ; X# {x}) : {drm} ; sa propre Location n’est pas attaquée : {reason} (ASLRB A23.6)',
  'game.describe.dcThrowVehicle':
    '{thrower} lance une DC en {hex} sur {vehicle} ({mode} ; X# {x}) : DR de position {drm} ; puis sa propre Location {from}, {ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowVehicleSpared':
    '{thrower} lance une DC en {hex} sur {vehicle} ({mode} ; X# {x}) : DR de position {drm} ; sa propre Location n’est pas attaquée : {reason} (ASLRB A23.6)',
  'game.describe.dcMalfunction':
    'La DC lancée tombe en panne : DR {dr} ≥ X# {x} ; elle est retirée sans exploser, et rien n’est attaqué (ASLRB A23.4)',
  'game.describe.dcMalfunctionToKill':
    'La DC lancée tombe en panne : DR To Kill {dr} ≥ X# {x} ; elle est retirée sans exploser, et rien n’est attaqué (ASLRB A23.4)',
  'game.describe.dcSet':
    '{setter} pose une DC en {loc} : tous ses MF ({mf}) en mouvement hasardeux (ASLRB A23.7, A4.62)',
  'game.describe.dcSetAssisted':
    '{setter} pose une DC en {loc}, avec l’aide de {leader} : tous ses MF ({mf}) en mouvement hasardeux (ASLRB A23.7, A4.62)',
  'game.describe.dcSetDrWhy':
    '{unit} était {why} avant son dr : la DC n’est pas posée (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledSet': 'dr de pose de la DC : la DC est posée (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledNotSet':
    'dr de pose de la DC : la DC n’est pas posée (ASLRB A23.7)',
  'game.describe.dcSetDrSet':
    'Pose de la DC : dr {dr} contre US# {us} : la DC est posée (ASLRB A23.7)',
  'game.describe.dcSetDrNotSet':
    'Pose de la DC : dr {dr} contre US# {us} : la DC n’est pas posée ; elle reste avec son unité (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderSet':
    'Pose de la DC : dr {dr} {drm} ({leader}) contre US# {us} : la DC est posée (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderNotSet':
    'Pose de la DC : dr {dr} {drm} ({leader}) contre US# {us} : la DC n’est pas posée ; elle reste avec son unité (ASLRB A23.7)',
  'game.describe.dcSetPlaced': 'DC en {loc} : posée (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsr': 'DC en {loc} : posée avant la partie (ASLRB A23.7)',
  'game.describe.dcSetPlacedHidden': 'DC en {loc} : posée avant la partie, cachée (ASLRB A23.7)',
  'game.describe.dcSetPlacedDetonator':
    'DC en {loc} : posée ; détonateur {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsrDetonator':
    'DC en {loc} : posée avant la partie ; détonateur {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedHiddenDetonator':
    'DC en {loc} : posée avant la partie, cachée ; détonateur {detonator} (ASLRB A23.7)',
  'game.describe.dcSetRemoved': 'DC posée en {loc} retirée : {reason} (ASLRB A23.72)',
  'game.describe.dcSetRevealedSearch':
    'Une DC posée cachée en {loc} est révélée (fouille ; ASLRB A23.72)',
  'game.describe.dcSetRevealedDetonation':
    'Une DC posée cachée en {loc} est révélée (son explosion ; ASLRB A23.72)',
  'game.describe.dcDetonatePassed':
    '{who} fait sauter la DC posée en {loc} ({mode}) : DR de NTC {dr} — réussi : elle explose (ASLRB A23.7)',
  'game.describe.dcDetonateFailed':
    '{who} fait sauter la DC posée en {loc} ({mode}) : DR de NTC {dr} — raté : pas d’explosion ; la tentative a compté comme son utilisation de SW (ASLRB A23.7)',
  'game.describe.dcDetonateVsPassed':
    '{who} fait sauter la DC posée en {loc} ({mode}) : DR de NTC {dr} contre {morale} — réussi : elle explose (ASLRB A23.7)',
  'game.describe.dcDetonateVsFailed':
    '{who} fait sauter la DC posée en {loc} ({mode}) : DR de NTC {dr} contre {morale} — raté : pas d’explosion ; la tentative a compté comme son utilisation de SW (ASLRB A23.7)',
  'game.describe.dcDetonateItsDetonator': 'son détonateur',
  'game.describe.dcSetMalfunction':
    'La DC posée tombe en panne : DR {dr} ≥ X# {x} ; elle est retirée sans exploser (ASLRB A23.7)',
  'game.describe.dcSetMalfunctionEnemies': {
    one: 'La DC posée tombe en panne : DR {dr} +{count} (unité d’infanterie ennemie présente) ≥ X# {x} ; elle est retirée sans exploser (ASLRB A23.7)',
    other:
      'La DC posée tombe en panne : DR {dr} +{count} (unités d’infanterie ennemies présentes) ≥ X# {x} ; elle est retirée sans exploser (ASLRB A23.7)',
  },
  'game.describe.dcSetDestroyed':
    'Destruction aléatoire de SW pour la DC posée en {loc} : dr {dr} sur la colonne {column} : {result}, éliminée (ASLRB A9.74, A23.72)',
  'game.describe.dcSetSurvives':
    'Destruction aléatoire de SW pour la DC posée en {loc} : dr {dr} sur la colonne {column} : elle survit (ASLRB A9.74, A23.72)',
  'game.describe.dcDetonatorChoose':
    'Détonateur de la DC posée déployé : notez quel HS garde la capacité, {units} (Q&A sur ASLRB A23.7)',
  'game.describe.dcDetonatorRecorded':
    'Détonateur de la DC posée noté : {unit} (Q&A sur ASLRB A23.7)',
  'game.describe.dcDetonatorNone':
    'La DC posée n’a plus de détonateur : la capacité n’est jamais transférée (Q&A sur ASLRB A23.7)',
  'game.describe.molTkNegated':
    'dr coloré 6 du MOL : la tentative To Kill de {thrower} est annulée, et pas d’attaque collatérale (ASLRB A22.612)',
  'game.describe.molColoured': 'dr coloré {colored} du MOL : {what} (ASLRB A22.6111)',
  'game.describe.molColouredFlame':
    'dr coloré {colored} du MOL : {what} ; des flammes en {loc} (ASLRB A22.6111)',
  'game.describe.molColouredNoFlame':
    'dr coloré {colored} du MOL : {what} ; pas de flammes en {loc} (dr blanc {white}) (ASLRB A22.6111)',
  'game.describe.molColouredNoFlameWhy':
    'dr coloré {colored} du MOL : {what} ; pas de flammes en {loc} (dr blanc {white} : {why}) (ASLRB A22.6111)',
  'game.describe.molColouredVoidedBreaks':
    'FP de {thrower} et MOL annulés, {thrower} est démoralisé',
  'game.describe.molColouredVoidedBerserk':
    'FP de {thrower} et MOL annulés (Berserk : aucun effet)',
  'game.describe.molColouredAlight': 'le MOL embrase la cible',
  'game.describe.pfCheckFires':
    '{unit}, test de Panzerfaust : dr {roll} (un dr final de 1 à 3 trouve un PF) → a un PF et le tire',
  'game.describe.pfCheckNone':
    '{unit}, test de Panzerfaust : dr {roll} (un dr final de 1 à 3 trouve un PF) → pas de PF',
  'game.describe.pfCheckPinned':
    '{unit}, test de Panzerfaust : dr {roll} (un dr final de 1 à 3 trouve un PF) → pas de PF, PIN (6 original)',
  'game.describe.pfCheckReduced':
    '{unit} test de Panzerfaust : dr {roll} → un 6 original en étant PIN : Casualty Reduction (Berserk ou héroïque, ASLRB C13.31)',
  'game.describe.atmmPlaced':
    '{unit} test d’ATMM contre {vehicle} : dr {roll} (un final de 1-3 en place une) → -3 à l’attaque en CC',
  'game.describe.atmmNone':
    '{unit} test d’ATMM contre {vehicle} : dr {roll} → personne en position ; l’attaque en CC se poursuit sans',
  'game.describe.atmmPinned':
    '{unit} test d’ATMM contre {vehicle} : dr {roll} → un 6 original : PIN (CCV -1), l’attaque se poursuit',
  'game.describe.pfCheckBroken':
    '{unit}, test de Panzerfaust : dr {roll} (un dr final de 1 à 3 trouve un PF) → pas de PF, démoralisé (6 original alors qu’il était PIN)',
  'game.describe.rowTarget': 'Cible',
  'game.describe.rowToHit': 'To Hit',
  'game.describe.rowDrm': 'DRM',
  'game.describe.shotNoAmmo': 'pas de {ammo}',
  'game.describe.shotCriticalHit': 'COUP CRITIQUE',
  'game.describe.shotHit': 'COUP AU BUT',
  'game.describe.shotMiss': 'manqué',
  'game.describe.shotCaseKHit':
    '{result} ; le « ? » présent, avec un TH de {th} (Case K, ASLRB A12.13) : touché aussi',
  'game.describe.shotCaseKNotHit':
    '{result} ; le « ? » présent, avec un TH de {th} (Case K, ASLRB A12.13) : pas touché',
  'game.describe.shotFiredByPair':
    '{weapon} (tiré par {firer} et {helper} comme un MMC non qualifié, A21.13)',
  'game.describe.shotFiredAsLightMortar':
    '{weapon} (tiré par {firer} seul, comme mortier léger : pas de ROF multiple, C9.2)',
  'game.describe.shotSpottedBy': '{weapon} (observé par {spotter}, C9.3)',
  'game.describe.spotterDesignated': '{spotter} est le Spotter de {mortar} (C9.3)',
  'game.describe.spotterPassed':
    '{spotter} garde la désignation de Spotter de {mortar} (A1.31, C9.3)',
  'game.describe.spotterLost':
    '{mortar} a perdu son Spotter {spotter} ({reason}) : un nouveau à partir du début de la prochaine MPh de son propriétaire (C9.3)',
  'game.describe.spotterLostEliminated': 'éliminé',
  'game.describe.spotterLostBroken': 'démoralisé',
  'game.describe.spotterLostCaptured': 'capturé',
  'game.describe.spotterDue':
    'Un nouveau Spotter peut maintenant être désigné pour {mortars} (C9.3)',
  'game.describe.spotterAcqLost':
    '{mortar} perd l’acquisition obtenue par son Spotter (C9.31, C6.5)',
  'game.describe.spotterBreakdown':
    '{mortar}, désigné pour un tir d’opportunité, n’avait aucun Spotter capable d’observer ni aucune cible dans sa LOS : panne {dr} contre B{b}, {result} (C9.3)',
  'game.describe.spotterBreakdownNone': 'sans effet',
  'game.describe.spotterBreakdownMalf': 'en panne',
  'game.describe.spotterBreakdownRemoved': 'retiré',
  'game.describe.shotFiredByHero':
    '{weapon} (tiré par {firer} en héros, comme une arme capturée tirée par un équipage ennemi, A15.23)',
  'game.describe.shot':
    '{weapon} sur {target} ({type}, portée {range}) : TH {th}, DR {dr} {drm} → {final} : {result}',
  'game.describe.shotRed':
    '{weapon} sur {target} ({type}, portée {range}) : TH {th} (rouge), DR {dr} {drm} → {final} : {result}',
  'game.describe.shotIntensive':
    'Intensive Fire : {weapon} sur {target} ({type}, portée {range}) : TH {th}, DR {dr} {drm} → {final} : {result}',
  'game.describe.shotIntensiveRed':
    'Intensive Fire : {weapon} sur {target} ({type}, portée {range}) : TH {th} (rouge), DR {dr} {drm} → {final} : {result}',
  'game.describe.shotThDrm': 'DRM de TH : {notes}',
  'game.describe.shotTitle': '{weapon} → {target} · To Hit',
  'game.describe.shotTitleIntensive': '{weapon} → {target} · Intensive Fire',
  'game.describe.shotRowTarget': '{type}, portée {range}',
  'game.describe.shotRowTh': 'TH {th}',
  'game.describe.shotRowThRed': 'TH {th} (rouge)',
  'game.describe.shotRowResult': 'DR final {final} contre TH {th}',
  'game.describe.rowBasicTh': 'TH# de base',
  'game.describe.shotRowBasicTh': 'TH# de base {basic} (C3), TH# modifié {th} (C4)',
  'game.describe.shotRowBasicThNone': 'aucune modification C4',
  'game.describe.rowSubDr': 'dr suivant',
  'game.describe.shotSubDrImprobable':
    'dr {dr} : Improbable Hit (1 CH, 2 tourelle, 3 caisse, 4-6 raté ; C3.6)',
  'game.describe.shotSubDr': 'dr {dr} après le 2 original (C3.7)',
  'game.describe.shotSubDrText': ' (dr suivant {dr})',
  'game.describe.multipleHit':
    '{weapon} : Multiple Hits (C3.8) : DR d’effet {first} et {second}, le tireur utilise le DR {n}',
  'game.describe.multipleHitDeclined':
    '{weapon} : Multiple Hits (C3.8) : DR d’effet {first} ; le tireur ne lance pas le second',
  'game.describe.multipleHitForfeited':
    '{weapon} : Multiple Hits (C3.8) : le second coup, sur la caisse d’une cible Hull Down, est sans effet',
  'game.describe.depletionKept':
    '{ammo}, Depletion Number {n}, DR original {dr} : le canon dispose de {ammo} et pourra de nouveau tenter d’en tirer',
  'game.describe.depletionLast':
    '{ammo}, Depletion Number {n}, DR original {dr} : le canon dispose de {ammo} pour ce tir seulement, puis n’en a plus',
  'game.describe.depletionNever':
    '{ammo}, Depletion Number {n}, DR original {dr} : le canon n’a jamais eu de {ammo} et n’a pas tiré',
  'game.describe.depletionMalf':
    '{ammo}, Depletion Number {n}, DR original {dr} : le canon tombe en panne et n’a plus de {ammo}',
  'game.describe.depletionOther': '{ammo}, Depletion Number {n}, DR original {dr} : {result}',
  'game.describe.smokePlaced': 'Smoke placée en {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedDispersed': 'Smoke dispersée placée en {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedWp': 'WP placé en {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedWpDispersed': 'WP dispersé placé en {hex} (Hindrance +{hindrance})',
  'game.describe.wpNmc': 'WP en {location} : NMC pour {units}, TEM soustrait (ASLRB A24.31)',
  'game.describe.wpNmcCh':
    'WP en {location} : NMC pour {units}, TEM soustrait : coup critique, TEM ajouté (ASLRB A24.31)',
  'game.describe.wpNmcAirBurst':
    'WP en {location} : NMC pour {units}, TEM soustrait : Air Burst, TEM ajouté (ASLRB A24.31)',
  'game.describe.wpNmcGrenade':
    'WP en {location} : NMC pour {units}, TEM soustrait (dé coloré 6 : coup critique, TEM ajouté) (ASLRB A24.31)',
  'game.describe.wpNmcNone': 'WP en {location} : aucune unité ne subit de NMC (ASLRB A24.31)',
  'game.describe.wpHit': 'Coup au but de WP : NMC pour {units}',
  'game.describe.wpHitAirBurst': 'Coup au but de WP : NMC pour {units} ({mod}, Air Burst)',
  'game.describe.wpHitCh':
    'Coup au but de WP : NMC pour {units} ({mod}, coup critique : TEM ajouté)',
  'game.describe.wpHitTem': 'Coup au but de WP : NMC pour {units} ({mod} : TEM soustrait)',
  'game.describe.canister':
    '{weapon} tire en Canister sur {at} : DR IFT {dr}, valable aussi pour l’épuisement, la panne et la ROF',
  'game.describe.canisterNoAmmo':
    '{weapon} sur {at} : DR IFT {dr} au-dessus du Depletion Number du Canister — pas de Canister : il n’a pas tiré',
  'game.describe.noLosNoAmmo':
    '{weapon} sur {target} : pas de LOS ({blockedBy}) — et pas de munitions : aucun tir',
  'game.describe.noLosFired':
    '{weapon} sur {target} : pas de LOS ({blockedBy}) — le canon a tiré pour rien',
  'game.describe.noLosFiredDr':
    '{weapon} sur {target} : pas de LOS ({blockedBy}) — le canon a tiré pour rien (DR de TH {dr} retenu pour la panne, la disponibilité des munitions et la ROF)',
  'game.describe.gunRofKept':
    '{weapon} conserve la ROF (dr coloré {colored} ≤ {rof}) et peut tirer de nouveau pendant cette phase',
  'game.describe.gunRofLostExceeded': '{weapon} perd la ROF : dr coloré {colored} > {rof}',
  'game.describe.gunRofLost': '{weapon} perd la ROF',
  'game.describe.gunRofLostWhy': '{weapon} perd la ROF : {why}',
  'game.describe.gunRofLostNoResidualIntensive':
    '{weapon} perd la ROF : {why} ; pas de FP résiduelle (l’Intensive Fire n’en laisse pas)',
  'game.describe.gunRofLostNoResidualMalfunction':
    '{weapon} perd la ROF : {why} ; pas de FP résiduelle (une arme en panne n’en laisse pas)',
  'game.describe.acquiredHex':
    '{weapon} acquiert l’hex {hex} : pion de cible acquise -{level} placé',
  'game.describe.acquiredHexFlipped':
    '{weapon} acquiert l’hex {hex} : pion de cible acquise -{level} placé (retourné)',
  'game.describe.acquiredUnits':
    '{weapon} acquiert {units} en {hex} : pion de cible acquise -{level} placé',
  'game.describe.acquiredUnitsFlipped':
    '{weapon} acquiert {units} en {hex} : pion de cible acquise -{level} placé (retourné)',
  'game.describe.acquiredKept':
    '{weapon} garde son pion de cible acquise sur {hex} (les unités acquises se sont séparées)',
  'game.describe.acquiredKeptUnits':
    '{weapon} garde son pion de cible acquise sur {units} en {hex} (les unités acquises se sont séparées)',
  'game.describe.gunRemoved': '{gun} est retiré définitivement (DR original {dr})',
  'game.describe.gunMalfunctions': '{gun} tombe en panne (DR original {dr})',
  'game.describe.gunLowAmmo':
    '{gun} est à court de munitions (DR original {dr} ≥ son B{b} cerclé) : il tombe désormais en panne sur {next}+, et est hors service définitivement sur {b}+',
  'game.describe.ecSnow': 'Neige',
  'game.describe.ecMud': 'Boue',
  'game.describe.ecWet': 'Mouillé',
  'game.describe.ecMoist': 'Humide',
  'game.describe.ecModerate': 'Modéré',
  'game.describe.ecDry': 'Sec',
  'game.describe.ecVeryDry': 'Très sec',
  'game.describe.ecScenario': 'Conditions climatiques : {ec} (DRM {drm}) (scénario)',
  'game.describe.ecRolled': 'Conditions climatiques : {ec} (DRM {drm}) — dr {dr} (ASLRB B25.5)',
  'game.describe.ecRolledMonth':
    'Conditions climatiques : {ec} (DRM {drm}) — dr {dr} {month} pour le mois (ASLRB B25.5)',
  'game.describe.windNone': 'Pas de vent',
  'game.describe.windBreeze': 'Brise légère',
  'game.describe.windHeavy': 'Vents forts',
  'game.describe.wind': 'Vent : {force}',
  'game.describe.windToward': 'Vent : {force} vers le côté d’hex {hexside}',
  'game.describe.windWhy': 'Vent : {force} ({why})',
  'game.describe.windTowardWhy': 'Vent : {force} vers le côté d’hex {hexside} ({why})',
  'game.describe.windForceDr': 'force du vent : dr {dr} ; ASLRB B25.63',
  'game.describe.windForceDrDir': 'force du vent : dr {dr}, direction : dr {dirDr} ; ASLRB B25.63',
  'game.describe.windScenario': 'scénario',
  'game.describe.windChangeDr': 'changement de vent : dr {dr} ; ASLRB B25.65',
  'game.describe.windChangeDrDir':
    'changement de vent : dr {dr}, direction : dr {dirDr} ; ASLRB B25.65',
  'game.describe.windGusts':
    'DR de changement de vent {dr} : RAFALES pendant ce tour de joueur — chaque incendie se propage dans le sens du vent, l’un d’eux sur deux hex, la Smoke se disperse, un bâtiment en feu peut s’effondrer (ASLRB B25.651, B25.66)',
  'game.describe.windGustsToward':
    'DR de changement de vent {dr} : RAFALES pendant ce tour de joueur vers le côté d’hex {hexside} — chaque incendie se propage dans le sens du vent, l’un d’eux sur deux hex, la Smoke se disperse, un bâtiment en feu peut s’effondrer (ASLRB B25.651, B25.66)',
  'game.describe.windChanges': 'DR de changement de vent {dr} : le vent change (ASLRB B25.65)',
  'game.describe.windNoChange': 'DR de changement de vent {dr} : pas de changement',
  'game.describe.windSmokeCleared':
    'Vents forts : tous les pions Smoke sont retirés (ASLRB A24.6, B25.63)',
  'game.describe.windSmokeGusted':
    'Rafales ({phase}) : Smoke dispersée retirée, le reste retourné sur sa face dispersée (ASLRB A24.62)',
  'game.describe.entrenchDirected': '{unit} (dirigé par {director})',
  'game.describe.entrenchYes':
    '{unit} tente de se retrancher en {hex} : DR {dr} ≤ 5 ? oui : un trou d’homme {capacity}S, l’unité placée dessous ; TI pour le tour de joueur (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNo':
    '{unit} tente de se retrancher en {hex} : DR {dr} ≤ 5 ? non ; TI pour le tour de joueur (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNoLabor':
    '{unit} tente de se retrancher en {hex} : DR {dr} ≤ 5 ? non ; marqueur de travaux {labor} à la prochaine tentative ; TI pour le tour de joueur (ASLRB B27.11, A4.8)',
  'game.describe.entrenchThMissed':
    'Pas de coup au but sur {units} sous le retranchement : DR de To Hit {final} +{extra} de TEM du retranchement > {th} (ASLRB C3.32, B27.3)',
  'game.describe.entrenchBeneath': '{units} : passage sous le retranchement en {hex} {how}',
  'game.describe.entrenchOut': '{units} : sortie du retranchement en {hex} {how}',
  'game.describe.entrenchMoveMf': '({mf} MF) (ASLRB B27.4)',
  'game.describe.entrenchMoveHidden': '(aucun MF : placement caché) (ASLRB B27.4)',
  'game.describe.entrenchMoveRout': '(+{mf} MF, pas d’Interdiction à cet endroit) (ASLRB B27.41)',
  'game.describe.wireExitFree':
    '{units} : passage sous les barbelés cachés de leur camp en {hex} (aucun MF, aucun dr : ASLRB A12.33)',
  'game.describe.wireExitBeneath':
    '{unit}, sortie des barbelés en {hex} : dr {dr}, passe sous les barbelés ({mf} MF) (ASLRB B26.4)',
  'game.describe.wireExitBeneathRout':
    '{unit}, sortie des barbelés en {hex} : dr {dr}, passe sous les barbelés ({mf} MF de déroute) (ASLRB B26.41)',
  'game.describe.wireExitHung':
    '{unit}, sortie des barbelés en {hex} : dr {dr}, supérieur aux {mf} MF qui lui restent : bloqué sur les barbelés pour cette {phase} (ASLRB B26.4)',
  'game.describe.wireExitHungRout':
    '{unit}, sortie des barbelés en {hex} : dr {dr}, supérieur aux {mf} MF qui lui restent : bloqué sur les barbelés pour cette {phase} (ASLRB B26.41)',
  'game.describe.minesLeaving': 'en le quittant',
  'game.describe.minesRouting': 'en y déroutant',
  'game.describe.minesAdvancing': 'en y progressant',
  'game.describe.minesOnEntry': 'à l’entrée',
  'game.describe.minesAttack':
    'Le champ de mines en {hex} attaque {units} {way} : DR {dr}, {result} — aucun DRM (ASLRB B28.41, B28.3)',
  'game.describe.minesAttackFactors':
    'Le champ de mines en {hex} ({factors} facteurs A-P) attaque {units} {way} : DR {dr}, {result} — aucun DRM (ASLRB B28.41, B28.3)',
  'game.describe.minesApNoDr':
    'Champ de mines en {hex} : aucun DR contre {vehicle} : ses facteurs A-P ne peuvent produire aucun KIA, aucun effet sur un AFV (ASLRB B28.42, A14.1)',
  'game.describe.minesApImmobilized':
    'Le champ de mines en {hex} attaque {vehicle} : DR {dr}, un KIA : immobilisé (ASLRB B28.42)',
  'game.describe.minesApImmobilizedFactors':
    'Le champ de mines en {hex} ({factors} facteurs A-P) attaque {vehicle} : DR {dr}, un KIA : immobilisé (ASLRB B28.42)',
  'game.describe.minesApNoKia':
    'Le champ de mines en {hex} attaque {vehicle} : DR {dr}, pas de KIA : aucun effet sur un AFV (ASLRB B28.42)',
  'game.describe.minesApNoKiaFactors':
    'Le champ de mines en {hex} ({factors} facteurs A-P) attaque {vehicle} : DR {dr}, pas de KIA : aucun effet sur un AFV (ASLRB B28.42)',
  'game.describe.minesAtDrAttack':
    'Mines A-T, {vehicle} en {hex} : dr {dr} ≤ {factors} facteurs A-T : attaque (ASLRB B28.51)',
  'game.describe.minesAtDrNoAttack':
    'Mines A-T, {vehicle} en {hex} : dr {dr} : pas d’attaque (ASLRB B28.51)',
  'game.describe.minesAtImmobilized': 'immobilisé',
  'game.describe.minesAtBurningWreck': 'une épave en feu',
  'game.describe.minesAtEliminated': 'éliminé',
  'game.describe.minesAtAttack':
    'Attaque de mines A-T contre {vehicle} : DR {dr} sur la colonne 36+ : {outcome} (ASLRB B28.52)',
  'game.describe.minesAtAttackAerial':
    'Attaque de mines A-T contre {vehicle} : DR {dr} +{drm} d’AF aérien sur la colonne 36+ : {outcome} (ASLRB B28.52)',
  'game.describe.minesClearEntry':
    '{units} : entrée dans le champ de mines en {hex} avec tous les MF pour le déblayer : pas d’attaque, Trail Break partiel, TI (ASLRB B24.74)',
  'game.describe.minesRoutEnded':
    '{unit}, réduit par le champ de mines, y termine sa déroute (ASLRB B28.413)',
  'game.describe.minesRemoval':
    '{units} : 1 MF dépensé pour retirer les mines A-T en {hex} : elles disparaissent à la fin de la MPh, sauf en cas de PIN ou de démoralisation (ASLRB B28.53)',
  'game.describe.boobyTrap':
    'Piège (niveau {level}) : DR original {dr} au {check} de {unit} — réduction infligée à {victims} (ASLRB B28.9)',
  'game.describe.boobyTrapNobody':
    'Piège (niveau {level}) : DR original {dr} au {check} de {unit} — réduction infligée à personne (aucun personnel sur place) (ASLRB B28.9)',
  'game.describe.boobyTrapPtc':
    '{unit} subit le PTC pour les pièges seulement : DR {dr} (ASLRB B28.9)',
  'game.describe.woundCarry':
    '{by} porte {unit}, blessé : 5 PP, ils se déplacent en une seule pile (A17.2)',
  'game.describe.surrenderRefused':
    'Reddition refusée : élimination de {units} en {hex} ; pas de quartier (A20.3)',
  'game.describe.surrenderFreed':
    '{unit} libéré, désarmé, en {hex} : aucun gardien n’a de place pour lui (A20.21, A20.51)',
  'game.describe.prisonersBecomes':
    '{unit} devient le prisonnier de {guard} en {hex} : prisonnier, placé au-dessus de son gardien (A20.5, A20.21)',
  'game.describe.prisonersBecomesMopUp':
    '{unit} devient le prisonnier de {guard} en {hex} : prisonnier, placé au-dessus de son gardien (A20.5, nettoyage, A12.153, A20.23)',
  'game.describe.prisonersSurrenders':
    '{unit} se rend à {guard} en {hex} : prisonnier, placé au-dessus de son gardien (A20.5, A20.21)',
  'game.describe.prisonersSurrendersMopUp':
    '{unit} se rend à {guard} en {hex} : prisonnier, placé au-dessus de son gardien (A20.5, nettoyage, A12.153, A20.23)',
  'game.describe.prisonersCaptured':
    '{unit} est capturé par {guard} en {hex} : prisonnier, placé au-dessus de son gardien (A20.5, A20.22)',
  'game.describe.prisonersCapturedMopUp':
    '{unit} est capturé par {guard} en {hex} : prisonnier, placé au-dessus de son gardien (A20.5, nettoyage, A12.153, A20.23)',
  'game.describe.prisonersFreed': '{unit} en {hex} : {why}',
  'game.describe.prisonersFreedNoEnemy':
    'libéré : plus aucune unité ennemie dans sa Location, n’est plus prisonnier (A20.5)',
  'game.describe.prisonersFreedAbandoned':
    'abandonné : reste prisonnier tant qu’une unité ennemie est présente (A20.53)',
  'game.describe.prisonersFreedExcess':
    'au-delà de ce que son gardien peut garder : libre (A20.5, A20.51)',
  'game.describe.prisonersFreedEscaped': 'évadé (A20.55)',
  'game.describe.prisonersFreedVoid': 'libre (A20.221)',
  'game.describe.prisonersGuard': '{units} : désormais sous la garde de {guard} (A20.5)',
  'game.describe.prisonersGuardTransfer':
    '{units} : désormais sous la garde de {guard} (transfert, A20.5)',
  'game.describe.prisonersGuardSuccession':
    '{units} : désormais sous la garde de {guard} (l’ancien gardien a disparu, A20.5)',
  'game.describe.prisonersRearmed': '{unit}, désarmé, réarmé en {to} : {why}',
  'game.describe.prisonersNoQuarterSsr':
    'Pas de quartier : le camp {side} a déclaré ne pas faire de quartier (SSR) ; l’ennemi ne pourra jamais se rendre à lui par la méthode de la RtPh (A20.3)',
  'game.describe.prisonersNoQuarter':
    'Pas de quartier : le camp {side} a invoqué « pas de quartier » ; l’ennemi ne pourra jamais se rendre à lui par la méthode de la RtPh (A20.3)',
  'game.describe.prisonersMassacre':
    'Massacre : élimination de {units} (A20.4) ; ELR de chaque unité ennemie +1, pas de quartier',
  'game.describe.prisonersMassacreBy':
    'Massacre par {by} : élimination de {units} (A20.4) ; ELR de chaque unité ennemie +1, pas de quartier',
  'game.describe.prisonersMassacreAbandoned':
    'Massacre : élimination de {units} (A20.4, A20.53 : prisonnier abandonné tué par ceux qui l’avaient capturé) ; ELR de chaque unité ennemie +1, pas de quartier',
  'game.describe.prisonersMassacreByAbandoned':
    'Massacre par {by} : élimination de {units} (A20.4, A20.53 : prisonnier abandonné tué par ceux qui l’avaient capturé) ; ELR de chaque unité ennemie +1, pas de quartier',
  'game.describe.prisonersScrounge':
    'Glanage d’armes en {hex} : DR {dr}, {unit} réarmé en {to} (A20.552)',
  'game.describe.prisonersScroungeNothing':
    'Glanage d’armes en {hex} : DR {dr}, rien trouvé (A20.552)',
  'game.describe.prisonersFireKia':
    'Prisonnier {unit} : KIA sur la Location de son gardien, réduction (A20.54)',
  'game.describe.prisonersFireFails':
    'Prisonnier {unit} : {why} comme son gardien, DR {dr} contre {morale} : échec, réduction (jamais démoralisé, A20.54)',
  'game.describe.prisonersFirePasses':
    'Prisonnier {unit} : {why} comme son gardien, DR {dr} contre {morale} : réussi',
  'game.describe.escapeNtcPasses':
    'NTC d’évasion : {unit}, DR {dr} contre {morale} : réussi, peut attaquer son gardien (A20.55)',
  'game.describe.escapeNtcFails':
    'NTC d’évasion : {unit}, DR {dr} contre {morale} : échec, reste prisonnier (A20.55)',
  'game.describe.escapeNoNtc': 'Évasion : {unit} attaque hors de la mêlée sans NTC (A20.55)',
  'game.describe.captureVoid':
    'Capture annulée : l’unité qui l’avait capturé a été éliminée au cours du même CC ; {unit} revient à son état antérieur (A20.221)',
  'game.describe.captureChosen':
    'Le défenseur cède {unit} à la capture au facteur de destruction (A20.22)',
  'game.describe.elrSplit':
    'ELR : {unit} échoue de {failedBy} > ELR {elr} (moral souligné, A1.23) : deux {to} démoralisés (A19.13)',
  'game.describe.ammoShortageBroken': '{unit} démoralisé (pas de qualité inférieure)',
  'game.describe.ammoShortageTwo': '{unit} remplacé par deux {to}',
  'game.describe.ammoShortageOne': '{unit} remplacé par un {to}',
  'game.describe.ammoShortage': '12 original en pénurie de munitions (A19.131) : {results}',
  'game.describe.ammoShortageRandom':
    '12 original en pénurie de munitions (A19.131) : sélection aléatoire parmi {among} → {results}',
  'game.describe.cowerMarked': 'Cowering (A7.9) : marqueur de tir sur {units}',
  'game.describe.cowerMarkedSw': 'Cowering (A7.9) : marqueur de tir sur {units}, avec {sw}',
  'game.describe.cowerMarkedRandom':
    'Cowering (A7.9) : sélection aléatoire parmi {among} → marqueur de tir sur {units}',
  'game.describe.cowerMarkedRandomSw':
    'Cowering (A7.9) : sélection aléatoire parmi {among} → marqueur de tir sur {units}, avec {sw}',
  'game.describe.encircledUpper':
    'Location {loc} encerclée (niveau supérieur, A7.72) : aucun chemin vers le bas libre d’unités ennemies armées et d’incendies',
  'game.describe.encircledFromAbove': 'd’en haut',
  'game.describe.encircledFromBelow': 'd’en bas',
  'game.describe.encircledHexspine': 'le long du sommet d’hex {hexspine}',
  'game.describe.encircledHexside': 'à travers le côté d’hex {from}-{to}',
  'game.describe.encircled':
    'Location {loc} encerclée (A7.7) : tirs {fire} — moral inférieur d’un point face aux attaques, +1 aux tirs qui en partent, MF doublés pour en sortir',
  'game.describe.encircleEnded': 'La Location {loc} n’est plus encerclée : {reason}',
  'game.describe.encircleEndedUpper':
    'La Location {loc} n’est plus encerclée (niveau supérieur) : {reason}',
  'game.describe.encircleShown':
    'La Location {loc} est encerclée (A7.7) : la baisse de moral a décidé de l’issue d’un test à cet endroit',
  'game.describe.sniperPlaced': 'Pion de tireur d’élite {side} placé en {hex} (SAN {san}, A14.2)',
  'game.describe.sniperActivated':
    'SAN {total} : une attaque du tireur d’élite {side} est déclenchée (A14.1)',
  'game.describe.sniperDrEffective': 'Tireur d’élite {side}, dr {dr} : efficace (A14.2)',
  'game.describe.sniperDrNoEffect': 'Tireur d’élite {side}, dr {dr} : sans effet (A14.2)',
  'game.describe.sniperForfeit':
    'Le tireur d’élite {side} renonce à l’attaque du dr {dr} pour se repositionner (A14.2)',
  'game.describe.sniperRepositioned':
    'Pion de tireur d’élite {side} repositionné de {from} à {to} ({rule})',
  'game.describe.sniperMovedOn':
    'Pion de tireur d’élite {side} déplacé vers l’hex le plus proche ayant une cible, de {from} à {to} ({rule})',
  'game.describe.sniperMoved': 'Pion de tireur d’élite {side} déplacé de {from} à {to} ({rule})',
  'game.describe.sniperLocated': {
    one: 'Tireur d’élite {side}, DR de Location aléatoire {coloured} (coloré : côté d’hex {hexside}) + {count} (blanc : {count} hex) depuis {from} → {to} (A14.2, C1.31)',
    other:
      'Tireur d’élite {side}, DR de Location aléatoire {coloured} (coloré : côté d’hex {hexside}) + {count} (blanc : {count} hex) depuis {from} → {to} (A14.2, C1.31)',
  },
  'game.describe.sniperLocatedOff': {
    one: 'Tireur d’élite {side}, DR de Location aléatoire {coloured} (coloré : côté d’hex {hexside}) + {count} (blanc : {count} hex) depuis {from} → hors de la carte : aucune cible (A14.2, C1.31)',
    other:
      'Tireur d’élite {side}, DR de Location aléatoire {coloured} (coloré : côté d’hex {hexside}) + {count} (blanc : {count} hex) depuis {from} → hors de la carte : aucune cible (A14.2, C1.31)',
  },
  'game.describe.sniperNoEligible':
    'La pile « ? » en {loc} ne contient aucune cible admissible pour le tireur d’élite (A14.22, A14.23)',
  'game.describe.sniperCompared':
    'Hex équidistants, DRM de TEM/SMOKE le plus bas dans l’hex : {hexes} → {lowest} (A14.21)',
  'game.describe.sniperDummy':
    'La pile « ? » en {loc} ne contient aucune unité : pile de leurres, éliminée (A14.23)',
  'game.describe.sniperEligible': {
    one: 'La pile « ? » en {loc} contient {count} cible admissible (A14.23)',
    other: 'La pile « ? » en {loc} contient {count} cibles admissibles (A14.23)',
  },
  'game.describe.sniperSelection': 'Sélection aléatoire : {rolls} → {chosen} (A.9, A14.2)',
  'game.describe.sniperAttacks': 'Le tireur d’élite {side} attaque {targets} en {loc} (A14.2)',
  'game.describe.sniperAttacksMany':
    'Le tireur d’élite {side} attaque {targets} en {loc} (les autres, chacune avec un nouveau dr de tireur d’élite) (A14.2)',
  'game.describe.sniperTieEffective':
    'Nouveau dr {dr} du tireur d’élite contre {target} : efficace (A14.2)',
  'game.describe.sniperTieNoEffect':
    'Nouveau dr {dr} du tireur d’élite contre {target} : sans effet (A14.2)',
  'game.describe.sniperNoTarget':
    'Le tireur d’élite {side} ne trouve aucune cible admissible sur la carte (A14.21)',
  'game.describe.toKillNoNumber':
    '{weapon} touche {target} ({location} {facing}) : {ammo} n’a pas de TK#',
  'game.describe.molToKillEliminated':
    'To Kill du MOL contre {target} ({location} {facing}), lancé par {thrower} : TK {tk} ({notes}), DR de l’attaque {dr} → éliminé (DR = TK# final, ASLRB C7.5)',
  'game.describe.molToKillBurning':
    'To Kill du MOL contre {target} ({location} {facing}), lancé par {thrower} : TK {tk} ({notes}), DR de l’attaque {dr} → épave en feu (ASLRB C7.6)',
  'game.describe.molToKillNoEffect':
    'To Kill du MOL contre {target} ({location} {facing}), lancé par {thrower} : TK {tk} ({notes}), DR de l’attaque {dr} → sans effet',
  'game.describe.toKillEliminatedFinalTk': 'éliminé (DR = TK# final, ASLRB C7.5)',
  'game.describe.toKillBurns': 'en feu',
  'game.describe.toKillDestroyed': 'détruit',
  'game.describe.toKillImmobilized': 'immobilisé',
  'game.describe.toKillShock': 'choc',
  'game.describe.toKillStunRecall': 'STUN',
  'game.describe.toKillStun': 'secoué',
  'game.describe.toKillPossibleShocked': 'choc possible (choqué)',
  'game.describe.toKillPossibleHolds': 'choc possible (l’équipage tient bon)',
  'game.describe.toKillDud': 'non explosé',
  'game.describe.ftToKill':
    'To Kill du lance-flammes contre {target} : TK {tk} ({notes}), DR {dr} → {result}',
  'game.describe.ftToKillAspect':
    'To Kill du lance-flammes contre {target} ({location} {facing}) : TK {tk} ({notes}), DR {dr} → {result}',
  'game.describe.ftToKillDrm':
    'To Kill du lance-flammes contre {target} : TK {tk} ({notes}), DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.ftToKillAspectDrm':
    'To Kill du lance-flammes contre {target} ({location} {facing}) : TK {tk} ({notes}), DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.toKill':
    'To Kill contre {target} : {location} {facing} AF {af}, {ammo} TK {tk} − {af} = {final}, DR {dr} → {result}',
  'game.describe.toKillCh':
    'To Kill contre {target} : {location} {facing} AF {af}, {ammo} CH ×2 TK {tk} − {af} = {final}, DR {dr} → {result}',
  'game.describe.vehicleWrecked': '{vehicle} est détruit ({by})',
  'game.describe.paatcAdvance': 'pour progresser dans sa Location',
  'game.describe.paatcDc': 'pour placer la DC',
  'game.describe.paatcReaction': 'CC Reaction Fire',
  'game.describe.paatcPasses':
    '{unit}, PAATC contre {vehicle} ({reason} ; moral {morale}) : DR {dr} → réussi',
  'game.describe.paatcFails':
    '{unit}, PAATC contre {vehicle} ({reason} ; moral {morale}) : DR {dr} → échec : PIN',
  'game.describe.ccVehicleDestroyed': 'DÉTRUIT',
  'game.describe.ccVehicleImmobilized': 'immobilisé',
  'game.describe.ccVehicleCasualty': '12 original : réduction pour l’attaquant',
  'game.describe.ccVehicle': 'CC : {attackers} contre {vehicle} : CCV {ccv}, DR {dr} → {result}',
  'game.describe.ccVehicleThird':
    'CC : {attackers} contre {vehicle} : CCV {ccv}, DR {dr}, troisième dé {third} → {result}',
  'game.describe.ccVehicleReaction':
    'CC Reaction Fire : {attackers} contre {vehicle} : CCV {ccv}, DR {dr} → {result}',
  'game.describe.ccVehicleReactionThird':
    'CC Reaction Fire : {attackers} contre {vehicle} : CCV {ccv}, DR {dr}, troisième dé {third} → {result}',
  'game.describe.ccWithdrawForced':
    '{unit} est démoralisé et doit se replier hors de la mêlée (A11.16)',
  'game.describe.ccWithdrawAttempt': '{unit} tentera de se replier hors de la mêlée (A11.2)',
  'game.describe.ccAttacksAlone': '{unit} attaque seul (A11.14)',
  'game.describe.ccDropped':
    'abandon dans la Location pour respecter l’IPC : {units} (A11.21, A4.43)',
  'game.describe.ccAnnounces': 'CC en {location}, le camp {side} annonce : {parts}',
  'game.describe.ccInfiltration':
    '{dr} original : infiltration (A11.22) en {hex} : le camp {side} peut replier {units} immédiatement',
  'game.describe.ccWithdrawalAnnounced': 'repli hors de la mêlée (A11.2)',
  'game.describe.ccWithdrawalBroken': 'repli hors de la mêlée, démoralisé (A11.16)',
  'game.describe.ccWithdrawalInfiltration': 'infiltration (A11.22)',
  'game.describe.ccWithdrawalAmbush': 'repli après Ambush (A11.41)',
  'game.describe.ccWithdrawalStreet': 'retour après un combat de rue (A11.8)',
  'game.describe.ccWithdrawal': 'repli',
  'game.describe.ccWithdrew': 'Repli de {units} en {to} : {why}',
  'game.describe.ccReturned': 'Retour de {units} en {to} : {why}',
  'game.describe.ccWithdrewHidden':
    'Repli de {units} en {to}, où se trouvait une unité ennemie cachée : élimination (A11.21)',
  'game.describe.ccWithdrewHiddenRevealed':
    'Repli de {units} en {to}, où se trouvait une unité ennemie cachée : élimination (A11.21) ; placement de {revealed} sur la carte',
  'game.describe.ccWithdrewMines':
    '{units} : l’attaque du champ de mines à la sortie arrête le repli vers {to} (B28.412)',
  'game.describe.ccLeftBehind': '{text} (restent sur place : {units})',
  'game.describe.ccFailureToRout':
    '{units} en {hex} : repli hors de la mêlée impossible pour une unité démoralisée : élimination faute de pouvoir dérouter (A11.16)',
  'game.describe.ccSwLost':
    'Élimination de {sw} avec {unit} (dr coloré {colored}, dr {dr} ≤ facteur de destruction {kill} ; A11.13)',
  'game.describe.ccSwSurvives':
    '{sw} survit à l’élimination de {unit} (dr coloré {colored}, dr {dr} > facteur de destruction {kill} ; A11.13)',
  'game.describe.streetFightStays':
    '{unit} engage un combat de rue contre {vehicle} en {road} depuis {from} (CC Reaction Fire, A11.8) : sur les barbelés à cet endroit, il reste sur place',
  'game.describe.streetFightBack':
    '{unit} engage un combat de rue contre {vehicle} en {road} depuis {from} (CC Reaction Fire, A11.8), puis revient',
  'game.describe.dcPlacementThrown':
    'DR de position de la DC lancée contre {vehicle} (ASLRB C7.346) : DR {dr} = {final} → {result}',
  'game.describe.dcPlacement': 'Placement de la DC contre {vehicle} : DR {dr} = {final} → {result}',
  'game.describe.dcPlacementAerial':
    'position optimale : contre l’AF aérien {af} (TK 16, ASLRB C7.346)',
  'game.describe.dcPlacementArmor': 'contre le blindage (TK 16)',
  'game.describe.dcPlacementCrew': 'attaque à pleine puissance contre l’équipage CE seulement',
  'game.describe.dcPlacementArea':
    'Area Fire contre les autres unités de la Location : l’AFV est épargné',
  'game.describe.radiolessMayLeave':
    '{vehicle} sans radio : DR {dr} contre ≤ {need} → peut quitter son hex pendant cette MPh',
  'game.describe.radiolessMayNotLeave':
    '{vehicle} sans radio : DR {dr} contre ≤ {need} → ne peut pas quitter son hex pendant cette MPh',
  'game.describe.radiolessRuleMayLeave':
    '{vehicle} sans radio ({rule}) : DR {dr} contre ≤ {need} → peut quitter son hex pendant cette MPh',
  'game.describe.radiolessRuleMayNotLeave':
    '{vehicle} sans radio ({rule}) : DR {dr} contre ≤ {need} → ne peut pas quitter son hex pendant cette MPh',
  'game.describe.immobilizationImmobilized':
    '{vehicle} entre en {hex} : DR {dr} contre ≥ {atLeast} → immobilisé',
  'game.describe.immobilizationCarriesOn':
    '{vehicle} entre en {hex} : DR {dr} contre ≥ {atLeast} → continue',
  'game.describe.immobilizationRuleImmobilized':
    '{vehicle} entre en {hex} ({rule}) : DR {dr} contre ≥ {atLeast} → immobilisé',
  'game.describe.immobilizationRuleCarriesOn':
    '{vehicle} entre en {hex} ({rule}) : DR {dr} contre ≥ {atLeast} → continue',
  'game.describe.ssrSniperHit':
    'Attaque de tireur d’élite sur {hex} : dr {dr} → {target} : {effect}',
  'game.describe.ssrSniperNoEffect': 'Attaque de tireur d’élite sur {hex} : dr {dr} → sans effet',
  'game.describe.ssrSniperRuleHit':
    'Attaque de tireur d’élite ({rule}) sur {hex} : dr {dr} → {target} : {effect}',
  'game.describe.ssrSniperRuleNoEffect':
    'Attaque de tireur d’élite ({rule}) sur {hex} : dr {dr} → sans effet',
  'game.describe.obaContact':
    '{label} ({rule}) : {observer} demande une mission de tir sur {hex} : dr {dr} contre ≤ {need} → contact, elle tombera au début de l’AFPh (il en reste {left})',
  'game.describe.obaNoContact':
    '{label} ({rule}) : {observer} demande une mission de tir sur {hex} : dr {dr} contre ≤ {need} → pas de contact',
  'game.describe.obaNoLos':
    '{label} ({rule}) : {observer} demande une mission de tir sur {hex} mais n’a pas de LOS vers cet hex : pas de contact, la tentative de cette phase est perdue',
  'game.describe.obaLandedOnTarget':
    '{label} ({rule}) tombe : dr {dr} → sur la cible en {target} ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
  'game.describe.obaLandedOnTargetDirection':
    '{label} ({rule}) tombe : dr {dr}, direction : dr {directionDr} → sur la cible en {target} ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
  'game.describe.obaLandedScatter': {
    one: '{label} ({rule}) tombe : dr {dr} → à {count} hex de {target}, direction {toward}, en {landing} ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
    other:
      '{label} ({rule}) tombe : dr {dr} → à {count} hex de {target}, direction {toward}, en {landing} ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
  },
  'game.describe.obaLandedScatterDirection': {
    one: '{label} ({rule}) tombe : dr {dr}, direction : dr {directionDr} → à {count} hex de {target}, direction {toward}, en {landing} ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
    other:
      '{label} ({rule}) tombe : dr {dr}, direction : dr {directionDr} → à {count} hex de {target}, direction {toward}, en {landing} ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
  },
  'game.describe.obaLandedOffMap': {
    one: '{label} ({rule}) tombe : dr {dr} → à {count} hex de {target}, direction {toward}, hors de la carte ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
    other:
      '{label} ({rule}) tombe : dr {dr} → à {count} hex de {target}, direction {toward}, hors de la carte ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
  },
  'game.describe.obaLandedOffMapDirection': {
    one: '{label} ({rule}) tombe : dr {dr}, direction : dr {directionDr} → à {count} hex de {target}, direction {toward}, hors de la carte ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
    other:
      '{label} ({rule}) tombe : dr {dr}, direction : dr {directionDr} → à {count} hex de {target}, direction {toward}, hors de la carte ; chaque unité de cet hex et des six hex qui l’entourent est attaquée',
  },
  'game.describe.stukaAttack': 'Attaque de Stuka sur {hex} : DR de To Hit {dr}',
  'game.describe.stukaAttackInfantry':
    'Attaque de Stuka sur {hex} : DR de To Hit {dr} → touche l’infanterie',
  'game.describe.stukaAttackRule': 'Attaque de Stuka ({rule}) sur {hex} : DR de To Hit {dr}',
  'game.describe.stukaAttackRuleInfantry':
    'Attaque de Stuka ({rule}) sur {hex} : DR de To Hit {dr} → touche l’infanterie',
  'game.describe.stukaAfv': '{vehicle} (DR final {final}) : {result}',
  'game.describe.stukaAfvToKill':
    '{vehicle} (DR final {final}, To Kill {dr} contre {tk}) : {result}',
  'game.describe.secretSwRevealed': '{holder} se révèle en possession de {weapon}',
  'game.describe.secretSwFired':
    '{holder} se révèle en possession de {weapon} (en l’utilisant pour tirer)',
  'game.describe.secretSwBroken':
    '{holder} se révèle en possession de {weapon} (lors de sa démoralisation)',
  'game.describe.secretSwFound':
    '{holder} se révèle en possession de {weapon} (lors de sa découverte par une unité ennemie)',
  'game.describe.secretSwUnpossessed':
    '{holder} se révèle en possession de {weapon} (ne l’a plus en sa possession)',
  'game.describe.secretSwHolderUnknown': 'Une unité',
  'game.describe.digInHullHit': 'coup au but sur la caisse de {target}, enterré : manqué',
  'game.describe.digInHullHitRule':
    'coup au but sur la caisse de {target}, enterré ({rule}) : manqué',
  'game.describe.vehicleBogCheckBogged': '{vehicle}, Bog Check en {hex} : DR {dr} → enlisé',
  'game.describe.vehicleBogCheckPasses': '{vehicle}, Bog Check en {hex} : DR {dr} → réussi',
  'game.describe.vehicleUnbogFreed':
    '{vehicle}, sortie de Bog : dé coloré {colored} × dé blanc {white}{mod} → libéré ({mp} MP pour démarrer)',
  'game.describe.vehicleUnbogMired':
    '{vehicle}, sortie de Bog : dé coloré {colored} × dé blanc {white}{mod} → embourbé',
  'game.describe.vehicleUnbogImmobilized':
    '{vehicle}, sortie de Bog : dé coloré {colored} × dé blanc {white}{mod} → immobilisé',
  'game.describe.footUnbog': {
    one: '{units} dépense quatre MF pour aider {vehicle} à sortir du Bog : {drm} au dr coloré de son prochain DR de Bog Removal (Vehicle Note L)',
    other: '{units} dépensent quatre MF pour aider {vehicle} à sortir du Bog : {drm} au dr coloré de son prochain DR de Bog Removal (Vehicle Note L)',
  },
  'game.describe.routShellholeOg': '{hex} comme terrain découvert ({mf} MF, ASLRB B2.4)',
  'game.describe.vehicleCeExposed': '{vehicle} passe en équipage exposé',
  'game.describe.vehicleCeButtonsUp': '{vehicle} passe en équipage protégé',
  'game.describe.gunCaToFire': {
    one: '{gun} pivote de {count} sommet d’hex pour tirer',
    other: '{gun} pivote de {count} sommets d’hex pour tirer',
  },
  'game.describe.gunCaNoAmmo': {
    one: '{gun} pivote en arrière de {count} sommet d’hex : faute de munitions, il n’a jamais pivoté',
    other:
      '{gun} pivote en arrière de {count} sommets d’hex : faute de munitions, il n’a jamais pivoté',
  },
  'game.describe.gunCaPushed': {
    one: '{gun} pivote de {count} sommet d’hex en étant poussé',
    other: '{gun} pivote de {count} sommets d’hex en étant poussé',
  },
  'game.describe.gunCaLimber': {
    one: '{gun} pivote de {count} sommet d’hex lors de sa mise en avant-train ou en batterie',
    other: '{gun} pivote de {count} sommets d’hex lors de sa mise en avant-train ou en batterie',
  },
  'game.describe.gunCaTow': {
    one: '{gun} pivote de {count} sommet d’hex lorsqu’il est attelé ou dételé',
    other: '{gun} pivote de {count} sommets d’hex lorsqu’il est attelé ou dételé',
  },
  'game.describe.gunCaVehicle': {
    one: '{gun} pivote de {count} sommet d’hex avec son véhicule (en portee)',
    other: '{gun} pivote de {count} sommets d’hex avec son véhicule (en portee)',
  },
  'game.describe.gunCaEndOfPhase': {
    one: '{gun} pivote de {count} sommet d’hex (fin de la phase de tir : il ne peut plus bouger pendant ce tour de joueur)',
    other:
      '{gun} pivote de {count} sommets d’hex (fin de la phase de tir : il ne peut plus bouger pendant ce tour de joueur)',
  },
  'game.describe.vehicleFaced':
    '{vehicle} fait pivoter {parts} sans MP (fin de la phase de tir : il ne tire plus pendant cette phase)',
  'game.describe.vehicleFacedNoMove':
    '{vehicle} fait pivoter {parts} sans MP (fin de la phase de tir : il ne tire plus pendant cette phase et ne bouge pas pendant ce tour de joueur)',
  'game.describe.vehicleFacedHull': 'sa caisse',
  'game.describe.vehicleFacedTurret': 'sa tourelle',
  'game.describe.vehicleFacedHullAndTurret': 'sa caisse et sa tourelle',
  'game.describe.gunCaptured': '{gun} capturé par {by}',
  'game.describe.gunDestroyed': '{gun} détruit ({reason})',
  'game.describe.gunDirectHitElim':
    'Coup direct : {gun} subit le {result} au DR {dr}, éliminé avec l’infanterie qui le sert (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitMalf':
    'Coup direct : {gun} subit le K au DR {dr}, en panne, et l’infanterie qui le sert subit une Casualty Reduction (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitCh':
    'Coup critique : {gun} détruit avec l’infanterie qui le sert (ASLRB C3.7, C11.4)',
  'game.describe.gunThMissed':
    'Manqués selon leur propre nombre To Hit ({th} pour le tir) : {missed} (ASLRB C11.2)',
  'game.describe.gunThMissedUnit': '{unit} (+{extra})',
  'game.describe.gunThMissedConcealed':
    'les unités dissimulées (+{extra} Target Size et emplacement, ASLRB A12.2)',
  'game.describe.gunRandomKia':
    '{gun} : dr de destruction du canon {dr} : KIA, éliminé (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomK':
    '{gun} : dr de destruction du canon {dr} : K, en panne (éliminé s’il l’était déjà) (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomNone':
    '{gun} : dr de destruction du canon {dr} : sans effet (ASLRB A9.74, C11.6)',
  'game.describe.gunEmplacementLost':
    '{gun} perd son emplacement : {unit} a renoncé au Wall Advantage (ASLRB C11.3, B9.322)',
  'game.describe.gunManhandleLowAmmo':
    '{gun} : un marqueur Low Ammo est placé dessus avant de le pousser (-2)',
  'game.describe.gunManhandleMoved':
    'Manhandling de {gun} vers {hex} : DR {dr} contre M{m} — déplacé, peut continuer',
  'game.describe.gunManhandleStopped':
    'Manhandling de {gun} vers {hex} : DR {dr} contre M{m} — déplacé, puis arrêté',
  'game.describe.gunManhandleNotMoved':
    'Manhandling de {gun} vers {hex} : DR {dr} contre M{m} — pas de déplacement',
  'game.describe.exitedPrisonerDouble':
    '{unit}, sorti comme prisonnier, compte à nouveau en fin de partie ({vp} VP, A26.23)',
  'game.describe.exitedPrisoner':
    '{unit} quitte la carte comme prisonnier de {guard} ({vp} VP de sortie pour le camp qui l’a capturé, doublés en fin de partie, A26.23)',
  'game.describe.exited': '{unit} sort de la carte',
  'game.describe.exitedVp': '{unit} sort de la carte ({vp} VP)',
  'game.describe.usmcDeployPassed':
    'NTC de {unit} pour se déployer : DR {dr} contre {morale} — réussi : deux {halves}',
  'game.describe.usmcDeployPassedHalfSquads':
    'NTC de {unit} pour se déployer : DR {dr} contre {morale} — réussi : deux demi-squads',
  'game.describe.usmcDeployFailed':
    'NTC de {unit} pour se déployer : DR {dr} contre {morale} — échec (SK4 8.4)',
  'game.describe.deployPassed':
    'Déploiement de {unit} sous la direction de {leader} : NTC {dr} contre {morale} — réussi : deux {halves} (ASLRB A1.31)',
  'game.describe.deployFailed':
    'Déploiement de {unit} sous la direction de {leader} : NTC {dr} contre {morale} — échec : {squad} et {leader} n’entreprennent aucune autre action pendant cette RPh (ASLRB A1.31)',
  'game.describe.deployOffboardPassed':
    'Déploiement de {unit} (hors carte) sous la direction de {leader} : NTC {dr} contre {morale} — réussi : deux {halves} (ASLRB A1.31)',
  'game.describe.deployOffboardFailed':
    'Déploiement de {unit} (hors carte) sous la direction de {leader} : NTC {dr} contre {morale} — échec : {squad} et {leader} n’entreprennent aucune autre action pendant cette RPh (ASLRB A1.31)',
  'game.describe.deployNoLeaderPassed':
    'Déploiement de {unit} sans leader : NTC {dr} contre {morale} — réussi : deux {halves} (ASLRB A1.31 EXC)',
  'game.describe.deployNoLeaderFailed':
    'Déploiement de {unit} sans leader : NTC {dr} contre {morale} — échec : {squad} n’entreprend aucune autre action pendant cette RPh (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderPassed':
    'Déploiement de {unit} (hors carte) sans leader : NTC {dr} contre {morale} — réussi : deux {halves} (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderFailed':
    'Déploiement de {unit} (hors carte) sans leader : NTC {dr} contre {morale} — échec : {squad} n’entreprend aucune autre action pendant cette RPh (ASLRB A1.31 EXC)',
  'game.describe.deployHalfSquads': 'demi-squads',
  'game.describe.deployTheSquad': 'le Squad',
  'game.describe.moveMinimum': {
    one: '{units} effectue un mouvement minimum vers {hex} ({cost} MF) : PIN et CX une fois terminé le First Fire contre lui (ASLRB A4.134)',
    other:
      '{units} effectuent un mouvement minimum vers {hex} ({cost} MF) : PIN et CX une fois terminé le First Fire contre eux (ASLRB A4.134)',
  },
  'game.describe.moveDoubleTime': '{units} : Double Time (+1 MF) : CX (ASLRB A4.5)',
  'game.describe.moveDashBypass': {
    one: '{units} fait un bond de {from} à {to} en contournant {road}, le long de ses côtés d’hex communs avec {along} (ASLRB A4.63, A4.3)',
    other:
      '{units} font un bond de {from} à {to} en contournant {road}, le long de ses côtés d’hex communs avec {along} (ASLRB A4.63, A4.3)',
  },
  'game.describe.moveDash': {
    one: '{units} fait un bond de {from} à {to} en traversant {road} (ASLRB A4.63)',
    other: '{units} font un bond de {from} à {to} en traversant {road} (ASLRB A4.63)',
  },
  'game.describe.ovrNtcPasses': 'NTC d’OVR de {unit} : {dr} contre {morale} — réussi (ASLRB A4.15)',
  'game.describe.ovrNtcFails':
    'NTC d’OVR de {unit} : {dr} contre {morale} — échec : plus de mouvement ni d’action pendant cette phase (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderPasses':
    'NTC d’OVR de {unit} (pour sa pile) : {dr} contre {morale} — réussi (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderFails':
    'NTC d’OVR de {unit} (pour sa pile) : {dr} contre {morale} — échec : plus de mouvement ni d’action pendant cette phase (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrAnswerStays': '{smc} reste pour affronter l’Overrun (ASLRB A4.151)',
  'game.describe.ovrAnswerSlips': '{smc} s’esquive devant l’Overrun (ASLRB A4.151)',
  'game.describe.ovrSlipped': '{smc} s’esquive vers {hex}, sans subir de tir (ASLRB A4.151)',
  'game.describe.tpbfMandatory': 'TPBF obligatoire en {hex} : {units} (ASLRB A8.312)',
  'game.describe.ovrCcEliminatedGoOn':
    'CC pendant la MPh en {hex} : {smc} est éliminé ; poursuite possible pour {units} avec les MF restants (ASLRB A4.152)',
  'game.describe.ovrCcEliminated':
    'CC pendant la MPh en {hex} : {smc} est éliminé ; personne ne poursuit son mouvement (ASLRB A4.152)',
  'game.describe.ovrCcCapturedGoOn':
    'CC pendant la MPh en {hex} : {smc} est capturé ; poursuite possible pour {units} avec les MF restants (ASLRB A4.152)',
  'game.describe.ovrCcCaptured':
    'CC pendant la MPh en {hex} : {smc} est capturé ; personne ne poursuit son mouvement (ASLRB A4.152)',
  'game.describe.ovrCcMelee':
    'CC pendant la MPh en {hex} : {smc} survit : mêlée, nouveau CC pendant la CCPh (ASLRB A4.152)',
  'game.describe.ovrCcSurvives': 'CC pendant la MPh en {hex} : {smc} survit (ASLRB A4.152)',
  'game.describe.recombined':
    'deux {halves} se recombinent en {squad} sous la direction de {leader} : aucune perte (ASLRB A1.32)',
  'game.describe.recombinedHalfSquads':
    'deux demi-squads se recombinent en {squad} sous la direction de {leader} : aucune perte (ASLRB A1.32)',
  'game.describe.recombinedNoLeader':
    'deux {halves} se recombinent en {squad} sans qu’un leader soit nécessaire : aucune perte (ASLRB A1.32 EXC)',
  'game.describe.recombinedHalfSquadsNoLeader':
    'deux demi-squads se recombinent en {squad} sans qu’un leader soit nécessaire : aucune perte (ASLRB A1.32 EXC)',
  'game.describe.usmcRecombined':
    '{squad} : deux demi-squads se recombinent sous la direction de {leader} (SK4 8.4.1)',
  'game.describe.banzaiDeclaredVehicle':
    'Banzai ! {leader} charge seul {vehicle} en {hex} avec sa DC (SSR 2 : dans son hex après le Defensive First Fire, une attaque de CC à CCV 5, -3)',
  'game.describe.banzaiDeclared':
    'Banzai ! {leader} mène {units} vers {hex} (SK4 8.1.8.6 : 8 MF, +1 au moral, un hex par impulsion)',
  'game.describe.banzaiStep': '{unit} charge {from} → {to} ({cost} MF, impulsion {impulse})',
  'game.describe.banzaiImpulseOver':
    'Fin de l’impulsion {impulse} : {mf} MF décomptés à chaque unité Banzai ; le défenseur peut tirer sur chaque hex Banzai',
  'game.describe.banzaiImpulse':
    'Impulsion Banzai {impulse} : {units} avancent chacun d’un hex, puis le défenseur peut tirer (SK4 8.1.8.6)',
  'game.describe.banzaiOut': '{unit} quitte la charge Banzai : {why}',
  'game.describe.banzaiTpbf':
    '{firers} : tir à bout portant triple obligatoire contre {unit}, qui entre en {hex} (SK4 8.1.8.7)',
  'game.describe.banzaiEnded': 'La charge Banzai est terminée',
  'game.describe.humanWaveDeclared':
    'Vague humaine ! {leader} mène {units} depuis {hexes} vers {hex} (ASLRB A25.23 : 8 MF, +1 au moral, unités négligentes, une Location par impulsion)',
  'game.describe.humanWaveImpulse':
    'Impulsion de vague humaine {impulse} : {units} agissent chacun une fois, puis le défenseur peut tirer sur chaque Location (ASLRB D14.31, D14.32)',
  'game.describe.humanWaveImpulseOver':
    'Fin de l’impulsion {impulse} : {mf} MF décomptés à chaque unité HW (ASLRB D14.31)',
  'game.describe.humanWaveStepWire':
    '{unit} tente de passer sous les barbelés en {to} (impulsion {impulse})',
  'game.describe.humanWaveStepWireOnly':
    '{unit} tente de passer sous les barbelés en {to} (impulsion {impulse}, sa seule option)',
  'game.describe.humanWaveStepAbove': '{unit} sort du retranchement en {to} (impulsion {impulse})',
  'game.describe.humanWaveStepAboveOnly':
    '{unit} sort du retranchement en {to} (impulsion {impulse}, sa seule option)',
  'game.describe.humanWaveStepBelow':
    '{unit} passe sous le retranchement en {to} (impulsion {impulse})',
  'game.describe.humanWaveStepBelowOnly':
    '{unit} passe sous le retranchement en {to} (impulsion {impulse}, sa seule option)',
  'game.describe.humanWaveStepSurge':
    '{unit} déferle {from} → {to} ({cost} MF, impulsion {impulse})',
  'game.describe.humanWaveStepSurgeOnly':
    '{unit} déferle {from} → {to} ({cost} MF, impulsion {impulse}, sa seule option)',
  'game.describe.humanWaveStepSurgeForced':
    '{unit} déferle {from} → {to} ({cost} MF, impulsion {impulse}, contraint d’aller vers l’ennemi (ASLRB A25.233))',
  'game.describe.humanWaveStepSurgeOnlyForced':
    '{unit} déferle {from} → {to} ({cost} MF, impulsion {impulse}, sa seule option, contraint d’aller vers l’ennemi (ASLRB A25.233))',
  'game.describe.humanWaveStays': '{unit} reste sur place (ASLRB A25.2322) : {why}',
  'game.describe.humanWaveOut': '{unit} n’est plus une unité HW : {why} (ASLRB A25.234)',
  'game.describe.humanWaveMinimumMove':
    '{unit}, blessé, a dépensé son dernier MF en mouvement minimum : PIN et CX (ASLRB A25.232, A4.134)',
  'game.describe.humanWavePtcExempt':
    '{unit} ne subit pas de PTC : une unité HW est exemptée des résultats PIN (ASLRB A25.23)',
  'game.describe.humanWaveEnded': 'La vague humaine est terminée : {why}',
  'game.describe.jaStepReduced': 'Réduction d’échelon (SK4 8.1.2) : {unit} devient {to}',
  'game.describe.jaStepReducedBroken':
    'Réduction d’échelon (SK4 8.1.2) : {unit} devient {to}, démoralisé',
  'game.describe.jaLeaderPtc': 'PTC de {unit} : un Leader japonais ne subit pas de PTC (SK4 8.1.7)',
  'game.describe.jaLeaderDies': '{unit} meurt de sa blessure au lieu d’être démoralisé (SK4 8.1.7)',
  'game.describe.jaLeaderWounded': '{unit} est blessé au lieu d’être démoralisé (SK4 8.1.7)',
  'game.describe.jaHandToHand':
    'Combat rapproché au corps à corps en {hex} (SK4 8.1.8.4) : facteurs de destruction augmentés de deux, -1 pour chaque attaque japonaise',
  'game.describe.concealedWhySetup': 'un pion de Concealment prévu par l’OB',
  'game.describe.concealedWhySetupUnseen': 'hors de vue de toute unité ennemie',
  'game.describe.concealedWhyReinforcement': 'renforts entrants mis en place dissimulés',
  'game.describe.concealedWhyEndOfTurn':
    'hors de la LOS de tout ennemi non démoralisé, en terrain de Concealment, à la fin du tour de joueur',
  'game.describe.concealedWhyHip': 'unité cachée placée dissimulée sur la carte',
  'game.describe.concealedWhyHipAct':
    'unité cachée placée sur la carte sous un « ? » pour agir (ASLRB A12.31, A12.14)',
  'game.describe.concealedWhyComeOut': 'unité cachée apparue sous un « ? » (ASLRB A12.31)',
  'game.describe.concealed': 'Concealment gagné par {units} : {why}',
  'game.describe.concealedIn': 'Concealment gagné par {units} en {hex} : {why}',
  'game.describe.concealmentCounter': 'Un pion de Concealment {side}',
  'game.describe.concealmentCounterIn': 'Un pion de Concealment {side} en {hex}',
  'game.describe.concealLostWhyCcReaction':
    'attaque en CC Reaction Fire dans la LOS d’un ennemi en Good Order (ASLRB A12.141, D7.21)',
  'game.describe.concealLostWhySniper':
    'cible d’un dr de tireur d’élite dans la LOS d’un ennemi en Good Order (ASLRB A12.121, Case A/E ; A14.3)',
  'game.describe.concealLostWhyDetected': 'révélation par la détection (ASLRB A12.15)',
  'game.describe.concealLostWhySetupUnseen': 'mise en place hors de vue',
  'game.describe.concealLostWhyEndOfTurn': 'hors de vue à la fin de son tour de joueur',
  'game.describe.concealLostWhyFire': 'tir dans la LOS d’un ennemi en Good Order',
  'game.describe.concealLostWhyRcl':
    'a tiré au canon sans recul dans la LOS d’un ennemi en Good Order, à n’importe quelle portée (ASLRB C12.22)',
  'game.describe.concealLostWhyHit': 'résultat d’une attaque subi',
  'game.describe.concealLostWhySmoke': 'tentative de Smoke',
  'game.describe.concealLostWhyDc': 'tentative de placement de DC',
  'game.describe.concealLostWhyDcThrow':
    'lancer d’une DC dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyDcSet':
    'pose d’une DC dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMoved': 'déplacement sans mouvement d’assaut dans une LOS ennemie',
  'game.describe.concealLostWhyOpen': 'en Open Ground dans une LOS ennemie',
  'game.describe.concealLostWhyEntered': 'une unité ennemie a tenté d’entrer dans son hex',
  'game.describe.concealLostWhyEntering':
    'tentative d’entrer dans un hex occupé par un ennemi dissimulé ou caché ({rule})',
  'game.describe.concealLostWhyCa': 'changement de l’arc de tir de son canon ou de son véhicule',
  'game.describe.concealLostWhyTransfer': 'prise d’une arme',
  'game.describe.concealLostWhyDeploy': 'déploiement',
  'game.describe.concealLostWhyRecombine': 'recombinaison',
  'game.describe.concealLostWhyLeadership': 'usage de son modificateur de leadership',
  'game.describe.concealLostWhyBroken': 'démoralisation',
  'game.describe.concealLostWhyWounded': 'blessure',
  'game.describe.concealLostWhyReduced': 'réduction subie (ASLRB A12.14)',
  'game.describe.concealLostWhyVoluntary': 'abandon volontaire',
  'game.describe.concealLostWhyCc': 'engagement en combat rapproché',
  'game.describe.concealLostWhyMelee': 'fin de la CCPh avec un ennemi non démoralisé dans son hex',
  'game.describe.concealLostWhySearched':
    'dans une Location fouillée avec succès (ASLRB A12.152, Case A/F)',
  'game.describe.concealLostWhySearch':
    'fouille dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMopUp':
    'nettoyage déclaré dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyBerserk':
    'passage en Berserk dans la LOS d’un ennemi en Good Order (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyOverstacked':
    'en surempilement dans la LOS d’un ennemi en Good Order (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyCaptured': 'capture (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyIfe':
    'son canon a utilisé l’IFE dans la LOS d’un ennemi en Good Order (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyRange0':
    'son canon a tiré à portée nulle dans la LOS d’un ennemi en Good Order (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyOpportunity':
    'désignation comme tireur d’opportunité dans la LOS d’un ennemi en Good Order (ASLRB A12.14)',
  'game.describe.concealLostWhyTc':
    'test de tâche dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyLltc':
    'test pour perte de Leader dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyEntrench':
    'tentative de retranchement dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyKindle':
    'tentative de mise à feu dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyPf':
    'test de PF dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMol':
    'test de MOL dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyClearance':
    'tentative de déblaiement dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhySniperCheck':
    'test de tireur d’élite dans la LOS d’un ennemi en Good Order (ASLRB A12.141, Case C ; A14.4)',
  'game.describe.concealLostWhyCaseH':
    'hors du terrain de Concealment dans la LOS d’un ennemi en Good Order (ASLRB A12.2, Case H)',
  'game.describe.concealLostWhyMotion':
    'en Motion dans la LOS d’un ennemi en Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyVehicleHit':
    'véhicule touché par l’artillerie dans la LOS d’un ennemi en Good Order (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhyImmobilized':
    'immobilisé par des mines A-T dans la LOS d’un ennemi en Good Order (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhySmokeDispenser':
    'usage de son Smoke Dispenser dans la LOS d’un ennemi en Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyWpNmc':
    'NMC de WP subi dans la LOS d’un ennemi en Good Order (ASLRB A24.31, A12.14, Case A/E)',
  'game.describe.concealLostWhyWreck':
    'réduit à l’état d’épave : une épave n’a pas d’équipage (ASLRB A12.1)',
  'game.describe.concealLostWhyPushed':
    'poussée de son canon dans la LOS d’un ennemi en Good Order (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyVehicleMoved':
    'dépense de MP dans la LOS d’un ennemi en Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealmentLost': 'Concealment perdu : {units} ({why})',
  'game.describe.concealmentLostIn': 'Concealment perdu : {units} en {hex} ({why})',
  'game.describe.dummyWhySearched':
    'dans une Location fouillée avec succès (ASLRB A12.152, Case A/F)',
  'game.describe.dummyWhyMoppedUp': 'dans un bâtiment nettoyé (ASLRB A12.153, Case A/F)',
  'game.describe.dummyWhyDetected': 'aucune unité réelle à révéler (ASLRB A12.15)',
  'game.describe.dummyWhyDetection':
    'le « ? » en mouvement ne pouvait montrer aucune unité réelle (ASLRB A12.15)',
  'game.describe.dummyWhyAttacked':
    'un PTC ou pire dans la LOS d’un ennemi en Good Order (ASLRB A12.14, Case A)',
  'game.describe.dummyWhyChecks': 'échec à un test de niveau de moral 7 (ASLRB A12.14)',
  'game.describe.dummyWhyWp':
    'un NMC de WP dans la LOS d’un ennemi en Good Order (ASLRB A24.31, A12.14, Case A)',
  'game.describe.dummyWhyBypass':
    'une unité ennemie y a terminé sa MPh en contournement (ASLRB A12.151)',
  'game.describe.dummyWhyMines': 'aucune unité réelle à montrer au champ de mines (ASLRB A12.11)',
  'game.describe.dummyWhyOpen':
    'entrée en Open Ground dans la LOS d’un ennemi en Good Order (ASLRB A12.11)',
  'game.describe.dummyWhyMoved':
    'mouvement autre que d’assaut dans la LOS d’un ennemi en Good Order (ASLRB A12.11)',
  'game.describe.dummyWhyNotEntered': 'pas entré en jeu avant la fin de l’APh (ASLRB A12.11)',
  'game.describe.dummyWhyVoluntary': 'retiré par son propriétaire (ASLRB A12.14)',
  'game.describe.dummyWhyPaatc': 'échec à son PAATC (ASLRB A12.41)',
  'game.describe.dummyWhyCc': 'les leurres sont retirés avant la désignation du CC (ASLRB A11.19)',
  'game.describe.dummyWhyVehicleMoved':
    'dépense de MP, comme le véhicule qu’il prétend être, dans la LOS d’un ennemi en Good Order (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyCaseH':
    'se faisant passer pour un véhicule, hors du terrain de Concealment, dans la LOS d’un ennemi en Good Order (ASLRB A12.11, A12.2, Case H)',
  'game.describe.dummyWhyMotion':
    'se faisant passer pour un véhicule en Motion, dans la LOS d’un ennemi en Good Order (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyStrip':
    'une unité ennemie dissimulée a été montrée pour l’y contraindre (ASLRB A12.14)',
  'game.describe.dummyWhyHit':
    'une pile de leurres 5/8" touchée par l’artillerie (Q&A sur ASLRB A12.11 & D4.2)',
  'game.describe.dummyWhyHindrance':
    'sa Hindrance d’AFV aurait modifié une attaque, et il ne pouvait montrer aucun AFV (ASLRB D9.4)',
  'game.describe.dummyWhyVolBreak':
    'une unité ennemie ADJACENTE a déclaré une démoralisation volontaire à cause de lui, et il ne cachait aucune unité (ASLRB A10.41, A12.11)',
  'game.describe.dummyRemovedBeneath':
    '{hex} : retrait de {n} « ? » de leurre, sous le « ? » couvrant des unités réelles : {why}',
  'game.describe.dummyRemovedBeneathThe':
    '{hex} : retrait du « ? » de leurre placé sous le « ? » couvrant des unités réelles : {why}',
  'game.describe.dummyRemovedCount': {
    one: '{hex} : retrait de {count} « ? » de leurre : {why}',
    other: '{hex} : retrait de {count} « ? » de leurre (une pile de leurres) : {why}',
  },
  'game.describe.dummyRemovedStack':
    '{hex} : retrait des « ? » de leurre (une pile de leurres) : {why}',
  'game.describe.ftUnseenHidden':
    '{ft} attaque tout véhicule caché en {hex} : DR de To Kill, qu’il y en ait un ou non (+2 Case K ; ASLRB A22.34, C7.344)',
  'game.describe.ftUnseenCz':
    '{ft} désigne d’avance le « ? » 5/8" en {hex} comme un AFV (+2 Case K ; ASLRB A22.34, C7.344)',
  'game.describe.czNoVehicle':
    'Le coup au but sur le « ? » 5/8" en {hex} ne touche aucun véhicule : il n’y en a pas (ASLRB C3.31)',
  'game.describe.czShownWhyStrip': 'pour retirer un « ? » ennemi (ASLRB A12.14)',
  'game.describe.czShownWhyWa': 'pour conserver le Wall Advantage (ASLRB B9.324)',
  'game.describe.czShownWhyMines': 'à un champ de mines où il entre (ASLRB A12.11)',
  'game.describe.czShownWhyCc': 'son facteur de force en combat rapproché (ASLRB A11.19)',
  'game.describe.czShownWhyForceOut':
    'pour forcer un canon ennemi caché ou un véhicule dissimulé à se révéler (ASLRB A12.14, A12.34, A12.2)',
  'game.describe.czShownWhyPaatc':
    'un véhicule entrant dans la Location d’un ennemi dissimulé, avant le PAATC que cela impose (ASLRB A12.41, A12.15)',
  'game.describe.czShownWhyHindrance':
    'sa Hindrance d’AFV modifie une attaque : pas une pile de leurres (ASLRB D9.4)',
  'game.describe.czShownWhyDemanded': 'une unité autre qu’un leurre exigée, ASLRB A12.15',
  'game.describe.czShownKeeps': 'Un « ? » en {hex} montre un {unit} et garde son « ? » ({why})',
  'game.describe.searchCzStack': 'Une pile « ? » du camp {side}',
  'game.describe.searchEvery':
    'Fouille de {who} en {hex} (1 MF) : dr {dr}, drm {drm}, final {final} : tous les hex accessibles sont fouillés ; TI jusqu’à la fin du tour de joueur (ASLRB A12.152)',
  'game.describe.searchOwn':
    'Fouille de {who} en {hex} (1 MF) : dr {dr}, drm {drm}, final {final} : seul son propre hex est fouillé ; TI jusqu’à la fin du tour de joueur (ASLRB A12.152)',
  'game.describe.searchLeftOut': {
    one: 'Fouille de {who} en {hex} (1 MF) : dr {dr}, drm {drm}, final {final} : {count} hex laissé de côté ; TI jusqu’à la fin du tour de joueur (ASLRB A12.152)',
    other:
      'Fouille de {who} en {hex} (1 MF) : dr {dr}, drm {drm}, final {final} : {count} hex laissés de côté ; TI jusqu’à la fin du tour de joueur (ASLRB A12.152)',
  },
  'game.describe.searchHexes': 'Hex fouillés : {searched} (ASLRB A12.152)',
  'game.describe.searchHexesLeftOut':
    'Hex fouillés : {searched} ; laissés de côté : {left} (ASLRB A12.152)',
  'game.describe.dummiesRemoved': 'retrait de {n} « ? » de leurre',
  'game.describe.searchFoundHidden':
    'un {unit} caché, placé sous un « ? » et révélé (A12.31, Case A/F)',
  'game.describe.searchFoundHiddenLevel':
    'un {unit} caché au niveau {level}, placé sous un « ? » et révélé (A12.31, Case A/F)',
  'game.describe.searchFoundUnitLevel': '{unit} (niveau {level})',
  'game.describe.searchFoundLose': {
    one: '{units} perd son « ? » (Case A/F)',
    other: '{units} perdent leur « ? » (Case A/F)',
  },
  'game.describe.searchFoundMines': 'un champ de mines : sa présence, force inconnue (B28.48)',
  'game.describe.searchFoundDummyMines': 'un champ de mines leurre, retiré (B28.47)',
  'game.describe.searchFoundFort': 'fortification cachée révélée : {fort} (A12.33)',
  'game.describe.searchFoundFortifiedLevel':
    'le niveau {level} est une Location fortifiée (B23.911)',
  'game.describe.searchFoundFortifiedGround':
    'le niveau du sol est une Location fortifiée (B23.911)',
  'game.describe.searchFoundSetDc': 'une DC posée cachée, révélée (A23.72)',
  'game.describe.searchFoundSetDcLevel': 'une DC posée cachée au niveau {level}, révélée (A23.72)',
  'game.describe.searchFound': '{hex} : {found}',
  'game.describe.searchFoundNothing': '{hex} : rien trouvé',
  'game.describe.searchCasualtyReduction': 'réduction infligée à {victims}',
  'game.describe.searchCasualty':
    'Pertes de fouille, camp {side} : dr {dr}, drm {drm}, final {final} : {result} (ASLRB A12.154)',
  'game.describe.searchCasualtyUndecided':
    'Pertes de fouille, camp {side} : dr {dr} (drm non affiché : il n’a pas décidé du résultat) : {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualty':
    'Pertes de nettoyage, camp {side} : dr {dr}, drm {drm}, final {final} : {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualtyUndecided':
    'Pertes de nettoyage, camp {side} : dr {dr} (drm non affiché : il n’a pas décidé du résultat) : {result} (ASLRB A12.154)',
  'game.describe.mopUp': {
    one: '{units} nettoie {building} : TI jusqu’à la fin du tour de joueur (ASLRB A12.153)',
    other: '{units} nettoient {building} : TI jusqu’à la fin du tour de joueur (ASLRB A12.153)',
  },
  'game.describe.mopUpPlaced': 'unités cachées placées sous un « ? » en {hexes}',
  'game.describe.mopUpSecured':
    'sécurisé : contrôle du camp {side} sur le bâtiment et toutes ses Locations',
  'game.describe.mopUpFortified': '{hex} est une Location fortifiée (B23.911)',
  'game.describe.mopUpSurrender': {
    one: '{count} unité démoralisée se rend',
    other: '{count} unités démoralisées se rendent',
  },
  'game.describe.mopUpNotSecured': 'non sécurisé : une unité dissimulée reste',
  'game.describe.mopUpResult': '{results} (ASLRB A12.153)',
  'game.describe.mopUpNoGuard':
    '{unit} ne peut pas se rendre : aucune unité du bâtiment n’a la place de le garder (ASLRB A20.51)',
  'game.describe.czOvr':
    'La détection ne révèle que {smc} en {hex} : l’ATTAQUANT tente un OVR d’infanterie, et toute autre unité réelle présente doit être révélée (ASLRB A12.15, A4.15)',
  'game.describe.bounceDetected':
    '{units} : refoulement depuis {hex} par la détection : perte du « ? » et fin de la MPh sur place, où les MF sont dépensés (ASLRB A12.15)',
  'game.describe.bounceConcealed':
    '{units} : arrêt devant {hex}, qui ne contenait qu’une pile dissimulée (SK4 8.3.2) ; les MF sont dépensés sur place',
  'game.describe.hutWhyKia': 'un résultat KIA à l’intérieur',
  'game.describe.hutWhyAfvEntered': '{afv} y est entré',
  'game.describe.hutWhyAfvLeft': '{afv} en est sorti',
  'game.describe.hutWhyAfvTurned': '{afv} a pivoté à l’intérieur',
  'game.describe.hutCollapsed': 'La hutte en {hex} s’effondre ({why}) : plus de TEM désormais',
  'game.describe.hutPtcPinned': '{unit}, PTC contre 8 : DR {dr} → PIN',
  'game.describe.hutPtcPasses': '{unit}, PTC contre 8 : DR {dr} → réussi',
  'game.describe.bambooEntered':
    '{units} dans les bambous de {hex} : tous les MF dépensés (+1 pour le Defensive First Fire) ; CX et PIN une fois le tir terminé',
  'game.describe.hipWhyFire': 'il a tiré',
  'game.describe.hipWhyCa': 'il a changé son arc de tir',
  'game.describe.hipWhyMoved': 'il s’est déplacé',
  'game.describe.hipWhySeen':
    'un ennemi en Good Order à 16 hex ou moins a une LOS vers lui en Open Ground',
  'game.describe.hipWhyEntered': 'une unité ennemie a tenté d’entrer dans son hex',
  'game.describe.hipWhyHit': 'une attaque l’a affecté',
  'game.describe.hipWhyAdvanced': 'une unité ennemie a progressé dans son hex',
  'game.describe.hipWhyManhandle': 'il a été déplacé par Manhandling',
  'game.describe.hipWhyBerserk':
    'il est passé Berserk dans la LOS d’un ennemi en Good Order (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyOverstacked':
    'il est en surempilement dans la LOS d’un ennemi en Good Order (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyVoluntary':
    'révélé plutôt que de subir le PAATC qu’impose l’entrée d’un véhicule ennemi dans sa Location (ASLRB A12.41, A12.3)',
  'game.describe.hipWhyPaatc':
    'échec au PAATC qu’impose l’entrée d’un véhicule ennemi dans sa Location, et PIN (ASLRB A12.41, A12.3)',
  'game.describe.hipWhySearch': 'trouvé par une fouille (ASLRB A12.152)',
  'game.describe.hipWhyWpNmc': 'du WP a été placé dans sa Location (ASLRB A24.31, A12.3)',
  'game.describe.hipWhyCaseH':
    'sur la route, hors du terrain de Concealment, dans la LOS d’un ennemi en Good Order (ASLRB A12.2, A12.3, Case H)',
  'game.describe.hipCzPlaced':
    'Un « ? » est placé en {hex} : une unité cachée hors du terrain de Concealment s’y trouve dans la LOS d’une unité terrestre ennemie en Good Order (ASLRB A12.34)',
  'game.describe.hipBeneathCz':
    '{unit} caché en {hex} passe sous un « ? » : hors du terrain de Concealment, il est dans la LOS d’une unité terrestre ennemie en Good Order (ASLRB A12.34)',
  'game.describe.hipRevealed': '{unit} caché révélé en {hex} : {why}',
  'game.describe.c1obaContact': '{battery} : {what} DR {dr}{drm}, il faut ≤ {need} : {result}',
  'game.describe.c1obaContactBy':
    '{battery} : {by} fait un DR de {what} {dr}{drm}, il faut ≤ {need} : {result}',
  'game.describe.c1obaContactAuto':
    '{battery} : l’observateur hors carte établit le Contact (automatique, C1.63)',
  'game.describe.c1obaWhatContact': 'Radio Contact',
  'game.describe.c1obaWhatMaintenance': 'Maintenance',
  'game.describe.c1obaWhatPhone': 'Field Phone Contact',
  'game.describe.c1obaMade': 'Contact',
  'game.describe.c1obaMaintained': 'Contact maintenu',
  'game.describe.c1obaFailed': 'pas de Contact',
  'game.describe.c1obaBroke': '12 original : la radio tombe en panne (C1.22)',
  'game.describe.c1obaPhoneBroke': '12 original : le Field Phone est éliminé (C1.23)',
  'game.describe.c1obaDrawBlack': '{battery} : jeton de Battery Access tiré : noir, Access (C1.21)',
  'game.describe.c1obaDrawRed':
    '{battery} : jeton de Battery Access tiré : rouge, pas d’Access (C1.21)',
  'game.describe.c1obaDrawLost':
    '{battery} : deuxième jeton rouge tiré : Battery Access perdu pour le scénario (C1.21)',
  'game.describe.c1obaDrawExtra':
    '{battery} : jeton supplémentaire tiré ({chit}) et remélangé dans la pioche (C1.21, C1.211)',
  'game.describe.c1obaChitBlack': 'noir',
  'game.describe.c1obaChitRed': 'rouge',
  'game.describe.c1obaLostVoluntary':
    '{battery} : Contact abandonné volontairement ({why}) : Battery Access perdu (C1.22)',
  'game.describe.c1obaLostInvoluntary':
    '{battery} : Contact perdu ({why}) ; Battery Access conservé (C1.22)',
  'game.describe.c1obaWhyNoRoll': 'aucun jet au début de la phase',
  'game.describe.c1obaWhyRout': 'l’observateur a accompagné une déroute, A10.711',
  'game.describe.c1obaWhyGone': 'l’observateur n’est plus là',
  'game.describe.c1obaWhyNotGoodOrder': 'l’observateur n’est plus en Good Order, C1.61',
  'game.describe.c1obaWhyRadio': 'l’observateur n’a pas de radio en état de marche',
  'game.describe.c1obaLineCut':
    '{battery} : la ligne du Field Phone est coupée et le téléphone retiré (C1.23)',
  'game.describe.e12CreepBlack':
    '{battery} : le tirage d’Access du Creeping Barrage est noir : il commence au premier tour de jeu (E12.72)',
  'game.describe.e12CreepTiming':
    '{battery} : le tirage d’Access du Creeping Barrage est rouge ; dr de Timing {dr} : {n} tour(s) d’avant-partie (E12.72)',
  'game.describe.e12CreepExchanged':
    '{battery} : ses tours d’avant-partie terminés, le jeton rouge est échangé contre un noir (E12.72)',
  'game.describe.e12CreepPreGame': '{battery} : tour d’avant-partie {n}, {phase} (E12.72)',
  'game.describe.e12CreepLiftTurns':
    '{battery} : le Creeping Barrage se lève (Lift), ses {n} tours de jeu écoulés (E12.76)',
  'game.describe.e12CreepLiftNone':
    '{battery} : le Creeping Barrage se lève (Lift) : aucun hex plus proche de son Aiming Hex vers lequel le corriger (E12.76)',
  'game.describe.e1IrUsageOk': '{weapon} : dr d’utilisation IR {dr} : réussi (E1.931)',
  'game.describe.e1IrUsageFail': '{weapon} : dr d’utilisation IR {dr} : échec, pas d’IR (E1.931)',
  'game.describe.e1IrMalf': '{weapon} : DR To Hit d’IR {dr} ≥ B{b} : panne, pas d’IR (E1.932)',
  'game.describe.e1IrFired': {
    one: '{weapon} : IR par la méthode {method} sur {from} ; DR {white}+{coloured} : {count} hex vers {hex} (E1.932)',
    other:
      '{weapon} : IR par la méthode {method} sur {from} ; DR {white}+{coloured} : {count} hex vers {hex} (E1.932)',
  },
  'game.describe.e1IrDone':
    '{battery} : Fire Mission IR terminée ; {n} jeton(s) noir(s) remis dans la pioche (E1.931)',
  'game.describe.e1Gunflash': 'Gunflash en {hexes} (E1.8)',
  'game.describe.e1ClearedFlash':
    'Fin de l’AFPh : les Gunflashes de First Fire et de Final Fire sont retirés (E1.8)',
  'game.describe.e1ClearedTurn':
    'Nouveau tour de joueur : les Gunflashes et les IR sont retirés (E1.8, E1.923)',
  'game.describe.e7Sighted':
    '{battery} : Observation Plane au-dessus de {edge} : DR de Sighting TC {dr}{drm} = {final} : cible repérée vers {hex} (E7.61)',
  'game.describe.e7NotSighted':
    '{battery} : Observation Plane au-dessus de {edge} : DR de Sighting TC {dr}{drm} = {final} : aucune cible repérée vers {hex} (E7.61)',
  'game.describe.e7MistakeTail': ' ; une Mistaken Attack (E7.62)',
  'game.describe.e7RecallTail': ' ; l’avion est rappelé (Recall) à la fin de la phase (E7.31)',
  'game.describe.e7EdgeOwn':
    '{battery} : l’Observation Plane observe désormais depuis {hex} (E7.61)',
  'game.describe.e7Edge':
    '{battery} : le camp {side} déplace l’Observation Plane en {hex} pour sa Mistaken Attack (E7.62)',
  'game.describe.e7Recall': '{battery} : l’Observation Plane est rappelé (Recall) (E7.31)',
  'game.describe.e7Mistake': '{battery} : Mistaken Attack sur {unit} en {hex} (E7.62)',
  'game.describe.c1obaAr': '{battery} : AR placé en {hex} (C1.3)',
  'game.describe.c1obaArCorrect': '{battery} : AR placé en {hex} pour une correction (C1.4)',
  'game.describe.c1obaArMistaken':
    '{battery} : l’AR {side} en {hex} corrige le FFE de la Mistaken Attack (E7.62)',
  'game.describe.c1obaNoLos':
    '{battery} : pas de LOS vers {hex} ; l’AR est retiré et l’observateur a terminé pour la phase (C1.3)',
  'game.describe.c1obaAccHit':
    '{battery} : Accuracy dr {dr}{drm}, il faut ≤ {need} : précis (C1.3)',
  'game.describe.c1obaAccMiss':
    '{battery} : Accuracy dr {dr}{drm}, il faut ≤ {need} : imprécis (C1.3)',
  'game.describe.c1obaAccImpossible':
    '{battery} : drm{drm} contre ≤ {need} ; il ne peut pas être précis, donc pas de dr (C1.4)',
  'game.describe.c1obaAccNever': '{battery} : l’OBA russe n’est jamais précis (A25.212)',
  'game.describe.c1obaAccRocket':
    '{battery} : la Rocket OBA n’a pas d’Accuracy dr ; son erreur est automatique (C1.9)',
  'game.describe.c1obaAccMust':
    '{battery} : il devait être corrigé, donc pas d’Accuracy dr (C1.335)',
  'game.describe.c1obaError': {
    one: '{battery} : Error DR coloré {coloured}, blanc {white} : {count} hex vers le côté d’hex {coloured}, jusqu’en {to} (C1.31)',
    other:
      '{battery} : Error DR coloré {coloured}, blanc {white} : {count} hex vers le côté d’hex {coloured}, jusqu’en {to} (C1.31)',
  },
  'game.describe.c1obaErrorCreep':
    '{battery} : dr d’erreur {dr} : un hex vers le côté d’hex {dr}, jusqu’en {to} (E12.74)',
  'game.describe.c1obaOffMap': 'un hex hors de la carte',
  'game.describe.c1obaSr': '{battery} : le SR tombe en {hex}',
  'game.describe.c1obaSrNoConvert':
    '{battery} : le SR tombe en {hex} ; il reste un SR, faute d’y remplir les conditions pour le convertir (C1.332, C1.333)',
  'game.describe.c1obaSrFromFfeC': '{battery} : le FFE:C est remplacé par un SR en {hex} (C1.341)',
  'game.describe.c1obaFfeType': '{battery} : FFE:1 ({mission}) en {hex} (C1.333, C1.7)',
  'game.describe.c1obaFfeDirect':
    '{battery} : FFE:1 ({mission}) en {hex}, sans SR : son AR était dans un hex Pre-Registered (C1.731)',
  'game.describe.c1obaFfeMistaken':
    '{battery} : FFE:1 ({mission}) en {hex}, une Mistaken Attack sans SR (E7.62)',
  'game.describe.c1obaFfeRocket':
    '{battery} : FFE:1 ({mission}) en {hex}, là où son AR s’est arrêté : la Rocket OBA ne place pas de SR (C1.9)',
  'game.describe.c1obaPreReg': '{battery} : l’AR en {hex} est dans un hex Pre-Registered (C1.73)',
  'game.describe.c1obaPreRegDirect':
    '{battery} : l’AR en {hex} est dans un hex Pre-Registered ; un FFE:1 de {mission} y tombe directement (C1.731)',
  'game.describe.c1obaAccPreRegHit':
    '{battery} : Accuracy dr {dr}, il faut ≤ 4 dans un hex Pre-Registered : précis (C1.732)',
  'game.describe.c1obaAccPreRegMiss':
    '{battery} : Accuracy dr {dr}, il faut ≤ 4 dans un hex Pre-Registered : imprécis (C1.732)',
  'game.describe.c1obaErrorHalved': {
    one: '{battery} : Error DR coloré {coloured}, blanc {white} divisé par deux : {count} hex vers le côté d’hex {coloured}, jusqu’en {to} (C1.31, C1.732)',
    other:
      '{battery} : Error DR coloré {coloured}, blanc {white} divisé par deux : {count} hex vers le côté d’hex {coloured}, jusqu’en {to} (C1.31, C1.732)',
  },
  'game.describe.c1obaFfeSmoke':
    '{battery} : {stage} en {hex} résolu : SMOKE en {smoke} ; {barred} hex exclu(s) (C1.71)',
  'game.describe.c1obaFfeWp':
    '{battery} : {stage} en {hex} résolu : WP en {smoke} ; {rolls} (C1.71, C3.76)',
  'game.describe.c1obaFfeMoved': '{battery} : le FFE est corrigé vers {hex} (C1.4)',
  'game.describe.c1obaFfeFire':
    '{battery} : {stage} en {hex} résolu, {fp} FP par hex : {rolls} (C1.5)',
  'game.describe.c1obaFfeFireNone':
    '{battery} : {stage} en {hex} résolu : rien à attaquer dans la Blast Area (C1.5)',
  'game.describe.c1obaFfeRoll': '{hex} DR {dr}{ch} : {results}',
  'game.describe.c1obaFfeCh': ' (coup critique)',
  'game.describe.c1obaFfeFlip': '{battery} : le FFE en {hex} devient {to} (C1.5)',
  'game.describe.c1obaFfeEnter':
    '{battery} : le FFE attaque les unités qui entrent en {hex} : DR {dr}, final {final}, {result} (C1.51)',
  'game.describe.c1obaLeftSr': '{battery} : le SR est laissé en place (C1.331)',
  'game.describe.c1obaLeftFfe': '{battery} : le FFE est laissé en place (C1.334)',
  'game.describe.c1obaRemoved': '{battery} : ses pions AR/SR/FFE sont retirés',
  'game.describe.c1obaRemovedMistaken':
    '{battery} : le FFE:C de la Mistaken Attack est retiré : cette Fire Mission est terminée (E7.62)',
  'game.describe.c1obaCancelled':
    '{battery} : la Fire Mission est annulée ; le Battery Access est perdu',
  'game.describe.c1obaKept': '{battery} : l’adversaire laisse la Fire Mission se poursuivre (C1.3)',
  'game.logText.wordsColoredDr': 'dr coloré',
  'game.logText.wordsDr': 'dr blanc|dr|troisième dé',
  'game.logText.wordsColored': 'dé coloré',
  'game.logText.wordsWhite': 'dé blanc',
  'game.logText.wordsKeepsRof': 'conserve la ROF (',
} satisfies TranslationOf<typeof english>;
