import type { TranslationOf } from '..';
import type { match as english } from '../en/match';

/** The French text of the match (src/match): the Cote 1664 terms of ASL, as the glossary gives them. */
export const match = {
  'match.abandoned.abandoned': 'Partie annulée.',
  'match.abandoned.aPlayer': 'Un joueur',
  'match.abandoned.closedYou':
    'Vous avez clos la partie : son enregistrement ne se rejoue plus avec les règles actuelles. Elle n’a pas de résultat.',
  'match.abandoned.closed':
    '{name} a clos la partie : son enregistrement ne se rejoue plus avec les règles actuelles. Elle n’a pas de résultat.',
  'match.abandoned.concededYou':
    'Vous avez abandonné avant que la partie n’arrive à mi-parcours. Elle a donc été annulée : pas de vainqueur, pas de changement de classement, rien dans l’historique des batailles et pas de compte rendu de partie.',
  'match.abandoned.conceded':
    '{name} a abandonné avant que la partie n’arrive à mi-parcours. Elle a donc été annulée : pas de vainqueur, pas de changement de classement, rien dans l’historique des batailles et pas de compte rendu de partie.',
  'match.abandoned.claimedYou':
    'Vous avez réclamé la victoire au temps avant que la partie n’arrive à mi-parcours. Elle a donc été annulée : pas de vainqueur, pas de changement de classement, rien dans l’historique des batailles et pas de compte rendu de partie.',
  'match.abandoned.claimed':
    '{name} a réclamé la victoire au temps avant que la partie n’arrive à mi-parcours. Elle a donc été annulée : pas de vainqueur, pas de changement de classement, rien dans l’historique des batailles et pas de compte rendu de partie.',
  'match.useDevFixture.begun': 'Jeu d’essai « {id} » non chargé : la partie a déjà commencé.',
  'match.recordingRuntime.loadFailed':
    'Impossible de charger les règles de cette partie ({status})',
  'match.recordingRuntime.integrity': 'Échec du contrôle d’intégrité du moteur de règles : {id}',
  'match.matchBar.yourMove': 'À vous de jouer',
  'match.matchBar.waitingFor': 'En attente de {name}',
  'match.matchBar.timeUp': 'Temps écoulé',
  'match.matchBar.seconds': '{n} s',
  'match.matchBar.outOfTime': 'temps écoulé',
  'match.publicReplay.reading': 'Lecture de l’enregistrement…',
  'match.publicReplay.unavailable': 'Relecture indisponible',
  'match.publicReplay.private': 'Cette partie est privée ou n’existe plus.',
  'match.publicReplay.readingPosition': 'Lecture de la position…',
  'match.publicReplay.watching': 'Vous regardez cette partie',
  'match.publicReplay.live': 'En direct · ce que voient les deux joueurs',
  'match.usePersistedGame.locked':
    'Cette carte n’est plus synchronisée avec la partie enregistrée.',
  'match.replayTimeline.noReplay':
    'La partie enregistrée ne se rejoue pas avec les règles actuelles : {reason}',
  'match.replayTimeline.noReconstruct':
    'Impossible de reconstituer la partie enregistrée : {reason}',
  'match.waitingRoom.victory': 'Victoire : {side}',
  'match.waitingRoom.draw': 'Match nul',
  'match.waitingRoom.withdrawn': 'La place libre a été retirée.',
  'match.waitingRoom.headWaiting': '{match} EN ATTENTE',
  'match.waitingRoom.headOnline': '{match} EN LIGNE',
  'match.waitingRoom.headMatch': 'PARTIE',
  'match.waitingRoom.lobby': '← Salon',
  'match.waitingRoom.table': 'Table',
  'match.waitingRoom.or': ' ou ',
  'match.waitingRoom.byLot': 'Camps tirés au sort à l’arrivée de l’adversaire',
  'match.waitingRoom.openSeat': 'place libre · en attente d’un adversaire',
  'match.waitingRoom.waiting': 'En attente d’un adversaire',
  'match.waitingRoom.clock':
    'Cadence : {clock} · {blurb}. La carte s’ouvre pour les deux joueurs dès que quelqu’un prend la place libre. Vous pouvez retourner au salon ; la place reste affichée.',
  'match.waitingRoom.over': 'Partie terminée',
  'match.waitingRoom.aar': 'Compte rendu de partie',
  'match.waitingRoom.withdraw': 'Retirer la place libre',
  'match.waitingRoom.briefing': 'Présentation de la mission',
  'match.useUndoRequest.kicker': 'Défaire',
  'match.useUndoRequest.askTitle': 'Demander à défaire ?',
  'match.useUndoRequest.askText': 'Demander à votre adversaire de défaire la dernière action ?',
  'match.useUndoRequest.cancel': 'Annuler',
  'match.useUndoRequest.ask': 'Demander',
  'match.useUndoRequest.waitingTitle': 'En attente de la décision de l’adversaire',
  'match.useUndoRequest.waitingText':
    '{name} doit décider d’accepter ou non de défaire votre action. Vous pouvez annuler la demande et poursuivre votre tour.',
  'match.useUndoRequest.cancelRequest': 'Annuler la demande',
  'match.useUndoRequest.allowedText': '{name} a accepté. Votre dernière action a été défaite.',
  'match.useUndoRequest.refusedText':
    '{name} a refusé. L’action est maintenue, et vous ne pourrez plus demander à la défaire avant qu’une autre action soit jouée.',
  'match.useUndoRequest.movedOn':
    'La partie a continué avant que votre adversaire ne réponde. L’action est maintenue.',
  'match.useUndoRequest.allowedTitle': 'Demande acceptée',
  'match.useUndoRequest.refusedTitle': 'Demande refusée',
  'match.useUndoRequest.ok': 'OK',
  'match.useUndoRequest.allowTitle': 'Autoriser {name} à défaire sa dernière action ?',
  'match.useUndoRequest.allowText':
    'L’action est défaite et {name} reprend juste avant elle. Les dés ne changent pas : la rejouer donne les mêmes jets.',
  'match.useUndoRequest.refuse': 'Refuser',
  'match.useUndoRequest.allow': 'Autoriser',
  'match.replayBoard.readOnly': 'Relecture en lecture seule',
  'match.replayBoard.setup': 'Setup',
  'match.replayBoard.where': 'Tour {turn} · {phase} ({side})',
  'match.replayBoard.live': 'Enregistrement en direct',
  'match.replayBoard.toolbar': 'Relecture',
  'match.replayBoard.step': 'Étape {step} sur {last}',
  'match.replayBoard.olderRules': 'la suite de l’enregistrement demande des règles plus anciennes',
  'match.replayBoard.startTip': 'Début (Origine)',
  'match.replayBoard.start': 'Début',
  'match.replayBoard.prevTurnTip': 'Tour de joueur précédent (Maj+←)',
  'match.replayBoard.prevTurn': 'Tour de joueur précédent',
  'match.replayBoard.backTip': 'Étape précédente (←)',
  'match.replayBoard.back': 'Étape précédente',
  'match.replayBoard.pauseTip': 'Pause (Espace)',
  'match.replayBoard.playTip': 'Lecture (Espace)',
  'match.replayBoard.pause': 'Pause',
  'match.replayBoard.play': 'Lecture',
  'match.replayBoard.forwardTip': 'Étape suivante (→)',
  'match.replayBoard.forward': 'Étape suivante',
  'match.replayBoard.nextTurnTip': 'Tour de joueur suivant (Maj+→)',
  'match.replayBoard.nextTurn': 'Tour de joueur suivant',
  'match.replayBoard.endTip': 'Fin (Fin)',
  'match.replayBoard.end': 'Fin',
  'match.replayBoard.speed': 'Vitesse de lecture',
  'match.replayBoard.position': 'Position dans la relecture',
  'match.replayBoard.turnTip': 'Tour {turn} · {side}',
  'match.matchRoute.noSuchMatch': 'Partie introuvable.',
  'match.matchRoute.unknownScenario': 'Scénario inconnu : {id}.',
  'match.matchRoute.unpacking': 'Préparation de la carte…',
  'match.matchRoute.unavailable': 'Partie indisponible',
  'match.matchRoute.noComputer': 'Pas d’IA adverse',
  'match.matchRoute.noComputerText': 'Cette version d’Open ASL n’a pas d’IA adverse.',
  'match.matchRoute.notYours': 'Pas votre table',
  'match.matchRoute.notYoursComputer':
    'Les parties contre {computer} se jouent sur l’écran de leur propriétaire.',
  'match.matchRoute.notYoursHotseat':
    'Les parties en local se jouent sur l’écran de leur propriétaire.',
  'match.matchRoute.backToLobby': 'Retour au salon',
  'match.matchRoute.privateNote':
    'C’était une partie privée. Les parties publiques reçoivent un compte rendu partageable, avec les pertes, la chance aux dés et les temps forts.',
  'match.matchRoute.notRecorded': 'Le résultat n’a pas été enregistré : {reason}.',
  'match.matchRoute.tellUs': 'Signalez-le-nous sur {support} et nous pourrons le rétablir.',
  'match.matchRoute.siteCanRestore': 'Les responsables de ce site peuvent le rétablir.',
  'match.matchRoute.olderRules': 'Enregistrée avec d’anciennes règles',
  'match.matchRoute.eitherCanEnd':
    'Chacun des deux joueurs peut y mettre fin. Elle ne compte pas : pas de résultat, pas de changement de classement.',
  'match.matchRoute.endMatch': 'Mettre fin à cette partie',
  'match.matchRoute.savedUnavailable': 'Partie enregistrée indisponible',
  'match.matchRoute.preserved':
    'Votre enregistrement est conservé. Rechargez la page pour réessayer.',
  'match.matchRoute.oldRules':
    'Cette partie a été enregistrée par une version antérieure des règles et ne peut pas être reprise.',
  'match.matchRoute.devFixture': 'Jeu d’essai : {error}',
  'match.matchRoute.notSaved': 'Non enregistré : {error}',
  'match.matchRoute.resultNotRecorded': 'Résultat non enregistré : {error}',
  'match.matchRoute.concedeFromSecondHalf': 'à partir de la seconde moitié du tour {turn}',
  'match.matchRoute.concedeFromTurn': 'à partir du tour {turn}',
  'match.matchRoute.backToCampaign': 'Retour à la campagne',
  'match.matchRoute.vsComputer': '{side} contre {computer} {computerSide}',
  'match.matchRoute.thinking': 'Réflexion de {computer}…',
  'match.matchRoute.yourMoveLast': 'À vous de jouer · dernier coup : {move}',
  'match.matchRoute.speedTip': 'Vitesse à laquelle les coups de {computer} sont joués',
  'match.matchRoute.slow': 'Lente',
  'match.matchRoute.normal': 'Normale',
  'match.matchRoute.fast': 'Rapide',
  'match.matchRoute.campaignConcedeTip':
    'Une bataille de campagne ne peut pas être abandonnée avant que la moitié de ses tours de joueur aient été joués',
  'match.matchRoute.concede': 'Abandonner',
  'match.matchRoute.stripFold': 'Replier la barre de la partie sur le joueur qui a la main',
  'match.matchRoute.stripUnfold': 'Afficher toute la barre de la partie',
  'match.matchRoute.concedeGame': 'Abandonner la partie ?',
  'match.matchRoute.surrender': 'Reddition',
  'match.matchRoute.campaignConcede':
    '{lost} Elle ne pourra pas être rejouée : la campagne passe à la bataille suivante, celle-ci ne rapporte rien, et l’ennemi bénéficiera de sa clause d’équilibrage lors de la prochaine bataille, sauf si vous la rachetez. Elle compte tout de même comme une bataille livrée pour les couronnes et le ruban de campagne.',
  'match.matchRoute.lostForGood': 'Cette bataille sera définitivement perdue.',
  'match.matchRoute.computerConcede':
    'La partie s’arrête ici et ne pourra pas être reprise. Une partie contre {computer} n’est pas comptabilisée : rien n’est donc enregistré, quelle que soit l’issue.',
  'match.matchRoute.keepFighting': 'Continuer le combat',
  'match.matchRoute.stalledTitle': 'Échec du démarrage de {computer}',
  'match.matchRoute.siteUpdated': 'Site mis à jour',
  'match.matchRoute.stalledText':
    'Open ASL a été mis à jour depuis le chargement de cette page, qui ne peut plus démarrer {computer}. Rechargez la page pour reprendre la partie là où vous l’avez laissée.',
  'match.matchRoute.reload': 'Recharger la page',
  'match.matchRoute.outOfStep': 'Désynchronisation',
  'match.matchRoute.updatedTitle': 'Mise à jour du jeu prête',
  'match.matchRoute.updatedText':
    'Les règles du jeu ont été mises à jour pendant que cette carte était ouverte. Continuez depuis votre position enregistrée avec les règles à jour. Le dernier coup non enregistré devra être rejoué.',
  'match.matchRoute.failedTitle': 'Le coup n’a pas pu être enregistré',
  'match.matchRoute.failedText':
    'Le dernier coup n’a pas pu être enregistré. Votre partie enregistrée reste disponible. Rouvrez-la pour continuer ; inutile de l’abandonner.',
  'match.matchRoute.movedTitle': 'Jouée ailleurs',
  'match.matchRoute.movedText':
    'Cette partie a été jouée sur un autre écran depuis l’ouverture de celui-ci. Cette carte ne correspond plus à la partie enregistrée, et rien de ce qui a été fait ici depuis n’a été enregistré.',
  'match.matchRoute.endedTitle': 'Terminée ailleurs',
  'match.matchRoute.endedText':
    'Cette partie a été terminée sur un autre écran. Cette carte ne correspond plus à la partie enregistrée.',
  'match.matchRoute.continue': 'Continuer la partie enregistrée',
  'match.matchRoute.pickUp': 'Reprendre la partie',
  'match.matchRoute.seeEnd': 'Voir la fin de la partie',
  'match.matchRoute.yourOpponent': 'Votre adversaire',
  'match.matchRoute.scored': 'Comptabilisée',
  'match.matchRoute.scoredElo': 'Comptabilisée · ±{delta} Elo',
  'match.matchRoute.scoring': 'Comptabilisation…',
  'match.matchRoute.sending': 'Envoi de vos ordres…',
  'match.matchRoute.tableChat': 'Discussion de table',
  'match.matchRoute.vsOpponent': '{side} contre {opponent}',
  'match.matchRoute.watching': 'En spectateur',
  'match.matchRoute.passTip':
    'Son délai de First Fire a expiré : passez à sa place et continuez à jouer',
  'match.matchRoute.pass': 'Passer à sa place',
  'match.matchRoute.claimTip':
    'Son temps est écoulé : vous pouvez réclamer la victoire par forfait',
  'match.matchRoute.claim': 'Réclamer la victoire',
  'match.matchRoute.refused': 'Ordre refusé : {error}',
  'match.matchRoute.claimTitle': 'Réclamer la victoire ?',
  'match.matchRoute.outOfTime': 'Temps écoulé',
  'match.matchRoute.ranOut': '{name} n’a plus de temps.',
  'match.matchRoute.claimScores':
    'Réclamer la victoire l’enregistre comme une victoire par forfait du camp {side}.',
  'match.matchRoute.claimAbandons':
    'La partie n’est pas encore à mi-parcours, si bien que réclamer la victoire maintenant l’annule : pas de vainqueur, pas de changement de classement, rien dans l’historique des batailles et pas de compte rendu de partie.',
  'match.matchRoute.claimWait':
    'Rien ne se passe tant que vous ne réclamez pas : vous pouvez attendre aussi longtemps que vous le souhaitez.',
  'match.matchRoute.keepWaiting': 'Continuer d’attendre',
  'match.matchRoute.concedeMatch': 'Abandonner la partie ?',
  'match.matchRoute.concedeAbandons':
    'La partie n’est pas encore à mi-parcours, si bien qu’abandonner maintenant l’annule : pas de vainqueur, pas de changement de classement, rien dans l’historique des batailles et pas de compte rendu de partie, pour aucun des deux joueurs.',
  'match.matchRoute.concedeFriendly':
    'La partie est enregistrée comme une victoire amicale du camp {side}. Vous gagnez tout de même l’XP de participation, mais le classement et le bilan des parties classées ne changent pas.',
  'match.matchRoute.concedeRanked':
    'La partie est enregistrée comme une victoire classée du camp {side}. Votre classement et votre bilan enregistrent la défaite.',
} satisfies TranslationOf<typeof english>;
