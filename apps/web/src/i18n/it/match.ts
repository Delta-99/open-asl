import type { TranslationOf } from '..';
import type { match as english } from '../en/match';

/** The Italian text of src/match: ASL's terms of art and abbreviations stay in English. */
export const match = {
  'match.abandoned.abandoned': 'Abbandonata.',
  'match.abandoned.aPlayer': 'Un giocatore',
  'match.abandoned.closedYou':
    'Hai chiuso la partita: la sua registrazione non si riproduce più con le regole attuali. Non ha alcun risultato.',
  'match.abandoned.closed':
    '{name} ha chiuso la partita: la sua registrazione non si riproduce più con le regole attuali. Non ha alcun risultato.',
  'match.abandoned.concededYou':
    'Ti sei arreso prima che la partita arrivasse a metà, quindi è stata annullata: nessun vincitore, nessuna variazione di punteggio, niente nello storico delle battaglie e nessun rapporto post-azione.',
  'match.abandoned.conceded':
    '{name} si è arreso prima che la partita arrivasse a metà, quindi è stata annullata: nessun vincitore, nessuna variazione di punteggio, niente nello storico delle battaglie e nessun rapporto post-azione.',
  'match.abandoned.claimedYou':
    'Hai rivendicato la vittoria per tempo scaduto prima che la partita arrivasse a metà, quindi è stata annullata: nessun vincitore, nessuna variazione di punteggio, niente nello storico delle battaglie e nessun rapporto post-azione.',
  'match.abandoned.claimed':
    '{name} ha rivendicato la vittoria per tempo scaduto prima che la partita arrivasse a metà, quindi è stata annullata: nessun vincitore, nessuna variazione di punteggio, niente nello storico delle battaglie e nessun rapporto post-azione.',
  'match.useDevFixture.begun': 'Posizione di test "{id}" non caricata: la partita è già iniziata.',
  'match.recordingRuntime.loadFailed':
    'Impossibile caricare le regole di questa partita ({status})',
  'match.recordingRuntime.integrity':
    'Controllo di integrità del motore di regole non riuscito: {id}',
  'match.matchBar.yourMove': 'Tocca a te',
  'match.matchBar.waitingFor': 'In attesa di {name}',
  'match.matchBar.timeUp': 'Tempo scaduto',
  'match.matchBar.seconds': '{n} s',
  'match.matchBar.outOfTime': 'tempo scaduto',
  'match.publicReplay.reading': 'Lettura della registrazione…',
  'match.publicReplay.unavailable': 'Replay non disponibile',
  'match.publicReplay.private': 'Questa partita è privata o non esiste più.',
  'match.publicReplay.readingPosition': 'Lettura della posizione…',
  'match.publicReplay.watching': 'Stai guardando questa partita',
  'match.publicReplay.live': 'Dal vivo · ciò che vedono entrambi i giocatori',
  'match.usePersistedGame.locked': 'Questa mappa non è più allineata con la partita salvata.',
  'match.replayTimeline.noReplay':
    'La partita registrata non si riproduce con le regole attuali: {reason}',
  'match.replayTimeline.noReconstruct': 'Impossibile ricostruire la partita registrata: {reason}',
  'match.waitingRoom.victory': 'Vittoria: {side}',
  'match.waitingRoom.draw': 'Pareggio',
  'match.waitingRoom.withdrawn': 'Il posto libero è stato ritirato.',
  'match.waitingRoom.headWaiting': '{match} IN ATTESA',
  'match.waitingRoom.headOnline': '{match} ONLINE',
  'match.waitingRoom.headMatch': 'PARTITA',
  'match.waitingRoom.lobby': '← Lobby',
  'match.waitingRoom.table': 'Tavolo',
  'match.waitingRoom.or': ' o ',
  'match.waitingRoom.byLot': "Schieramenti sorteggiati all'arrivo dell'avversario",
  'match.waitingRoom.openSeat': 'posto libero · in attesa di un avversario',
  'match.waitingRoom.waiting': 'In attesa di un avversario',
  'match.waitingRoom.clock':
    'Orologio: {clock} · {blurb}. La mappa si apre per entrambi i giocatori appena qualcuno prende il posto libero. Puoi tornare alla lobby; il posto resta pubblicato.',
  'match.waitingRoom.over': 'Partita terminata',
  'match.waitingRoom.aar': 'Rapporto post-azione',
  'match.waitingRoom.withdraw': 'Ritira il posto libero',
  'match.waitingRoom.briefing': 'Briefing della missione',
  'match.useUndoRequest.kicker': 'Annulla',
  'match.useUndoRequest.askTitle': 'Chiedere di annullare?',
  'match.useUndoRequest.askText': "Chiedere al tuo avversario di annullare l'ultima azione?",
  'match.useUndoRequest.cancel': 'Annulla',
  'match.useUndoRequest.ask': 'Chiedi',
  'match.useUndoRequest.waitingTitle': "In attesa della decisione dell'avversario",
  'match.useUndoRequest.waitingText':
    "{name} sta decidendo se permettere l'annullamento. Puoi ritirare la richiesta e proseguire il tuo turno.",
  'match.useUndoRequest.cancelRequest': 'Ritira la richiesta',
  'match.useUndoRequest.allowedText':
    "{name} ha permesso l'annullamento. La tua ultima azione è stata ritirata.",
  'match.useUndoRequest.refusedText':
    "{name} ha rifiutato l'annullamento. L'azione resta valida, e non potrai chiederlo di nuovo finché non viene giocata un'altra azione.",
  'match.useUndoRequest.movedOn':
    "La partita è andata avanti prima che il tuo avversario rispondesse. L'azione resta valida.",
  'match.useUndoRequest.allowedTitle': 'Annullamento permesso',
  'match.useUndoRequest.refusedTitle': 'Annullamento rifiutato',
  'match.useUndoRequest.ok': 'OK',
  'match.useUndoRequest.allowTitle': 'Permettere a {name} di annullare la sua ultima azione?',
  'match.useUndoRequest.allowText':
    "L'azione viene ritirata e {name} riprende da prima di essa. I dadi restano quelli: rigiocarla dà gli stessi tiri.",
  'match.useUndoRequest.refuse': 'Rifiuta',
  'match.useUndoRequest.allow': 'Permetti',
  'match.replayBoard.readOnly': 'Il replay è in sola lettura',
  'match.replayBoard.setup': 'Schieramento iniziale',
  'match.replayBoard.where': 'Turno {turn} · {phase} ({side})',
  'match.replayBoard.live': 'Registrazione dal vivo',
  'match.replayBoard.toolbar': 'Replay',
  'match.replayBoard.step': 'Passo {step} di {last}',
  'match.replayBoard.olderRules': 'il resto della registrazione richiede regole precedenti',
  'match.replayBoard.startTip': 'Inizio (Home)',
  'match.replayBoard.start': 'Inizio',
  'match.replayBoard.prevTurnTip': 'Turno del giocatore precedente (Maiusc+←)',
  'match.replayBoard.prevTurn': 'Turno del giocatore precedente',
  'match.replayBoard.backTip': 'Passo indietro (←)',
  'match.replayBoard.back': 'Passo indietro',
  'match.replayBoard.pauseTip': 'Pausa (Spazio)',
  'match.replayBoard.playTip': 'Riproduci (Spazio)',
  'match.replayBoard.pause': 'Pausa',
  'match.replayBoard.play': 'Riproduci',
  'match.replayBoard.forwardTip': 'Passo avanti (→)',
  'match.replayBoard.forward': 'Passo avanti',
  'match.replayBoard.nextTurnTip': 'Turno del giocatore successivo (Maiusc+→)',
  'match.replayBoard.nextTurn': 'Turno del giocatore successivo',
  'match.replayBoard.endTip': 'Fine (Fine)',
  'match.replayBoard.end': 'Fine',
  'match.replayBoard.speed': 'Velocità di riproduzione',
  'match.replayBoard.position': 'Posizione nel replay',
  'match.replayBoard.turnTip': 'Turno {turn} · {side}',
  'match.matchRoute.noSuchMatch': 'Partita inesistente.',
  'match.matchRoute.unknownScenario': 'Scenario sconosciuto: {id}.',
  'match.matchRoute.unpacking': 'Preparazione della mappa…',
  'match.matchRoute.unavailable': 'Partita non disponibile',
  'match.matchRoute.noComputer': 'Nessun avversario computer',
  'match.matchRoute.noComputerText': 'Questa versione di Open ASL non ha un avversario computer.',
  'match.matchRoute.notYours': 'Non è il tuo tavolo',
  'match.matchRoute.notYoursComputer':
    'Le partite contro {computer} si giocano sullo schermo del loro proprietario.',
  'match.matchRoute.notYoursHotseat':
    'Le partite hot seat si giocano sullo schermo del loro proprietario.',
  'match.matchRoute.backToLobby': 'Torna alla lobby',
  'match.matchRoute.privateNote':
    'Questa era una partita privata. Le partite pubbliche ricevono un rapporto condivisibile con perdite, fortuna ai dadi e momenti salienti.',
  'match.matchRoute.notRecorded': 'Il risultato non è stato registrato: {reason}.',
  'match.matchRoute.tellUs': 'Segnalacelo su {support} e potremo ripristinarlo.',
  'match.matchRoute.siteCanRestore': 'Chi gestisce questo sito può ripristinarlo.',
  'match.matchRoute.olderRules': 'Registrata con regole precedenti',
  'match.matchRoute.eitherCanEnd':
    'Ciascun giocatore può chiuderla. Non conta nulla: nessun risultato, nessuna variazione di punteggio.',
  'match.matchRoute.endMatch': 'Chiudi questa partita',
  'match.matchRoute.savedUnavailable': 'Partita salvata non disponibile',
  'match.matchRoute.preserved': 'La tua registrazione è conservata. Ricarica per riprovare.',
  'match.matchRoute.oldRules':
    'Questa partita è stata salvata da una versione precedente delle regole e non può essere ripresa.',
  'match.matchRoute.devFixture': 'Posizione di test: {error}',
  'match.matchRoute.notSaved': 'Non salvato: {error}',
  'match.matchRoute.resultNotRecorded': 'Risultato non registrato: {error}',
  'match.matchRoute.concedeFromSecondHalf': 'dalla seconda metà del turno {turn}',
  'match.matchRoute.concedeFromTurn': 'dal turno {turn}',
  'match.matchRoute.backToCampaign': 'Torna alla campagna',
  'match.matchRoute.vsComputer': '{side} contro {computer} {computerSide}',
  'match.matchRoute.thinking': '{computer} sta pensando…',
  'match.matchRoute.yourMoveLast': 'Tocca a te · ultima mossa: {move}',
  'match.matchRoute.speedTip': 'Velocità con cui vengono mostrate le mosse di {computer}',
  'match.matchRoute.slow': 'Lenta',
  'match.matchRoute.normal': 'Normale',
  'match.matchRoute.fast': 'Rapida',
  'match.matchRoute.campaignConcedeTip':
    'Le battaglie della campagna non possono essere concesse prima che sia stata giocata metà dei loro turni del giocatore',
  'match.matchRoute.concede': 'Arrenditi',
  'match.matchRoute.stripFold': 'Riduci la barra della partita a chi tocca',
  'match.matchRoute.stripUnfold': 'Mostra tutta la barra della partita',
  'match.matchRoute.concedeGame': 'Concedere la partita?',
  'match.matchRoute.surrender': 'Resa',
  'match.matchRoute.campaignConcede':
    '{lost} Non potrà essere combattuta di nuovo: la campagna passa alla battaglia successiva, questa non dà punti, e il nemico avrà la sua clausola di bilanciamento nella prossima battaglia, a meno che tu non la riscatti. Conta comunque come battaglia combattuta per le corone e il nastrino della campagna.',
  'match.matchRoute.lostForGood': 'Questa battaglia sarà persa definitivamente.',
  'match.matchRoute.computerConcede':
    'La partita finisce qui e non potrà essere ripresa. Una partita contro {computer} non è conteggiata, quindi non viene registrato nulla in ogni caso.',
  'match.matchRoute.keepFighting': 'Continua a combattere',
  'match.matchRoute.stalledTitle': '{computer} non è riuscito ad avviarsi',
  'match.matchRoute.siteUpdated': 'Sito aggiornato',
  'match.matchRoute.stalledText':
    "Open ASL è stato aggiornato da quando questa pagina è stata caricata, e questa pagina non può più avviare {computer}. Ricarica la pagina per riprendere la partita da dove l'hai lasciata.",
  'match.matchRoute.reload': 'Ricarica la pagina',
  'match.matchRoute.outOfStep': 'Non sincronizzato',
  'match.matchRoute.updatedTitle': 'Aggiornamento del gioco pronto',
  'match.matchRoute.updatedText':
    "Le regole del gioco sono state aggiornate mentre questa mappa era aperta. Continua dalla tua posizione salvata con le regole aggiornate. L'ultima mossa non salvata dovrà essere rigiocata.",
  'match.matchRoute.failedTitle': 'Impossibile salvare la mossa',
  'match.matchRoute.failedText':
    "Non è stato possibile salvare l'ultima mossa. La tua partita salvata è ancora disponibile. Riaprila per continuare; non serve abbandonarla.",
  'match.matchRoute.movedTitle': 'Giocata altrove',
  'match.matchRoute.movedText':
    'Questa partita è stata giocata su un altro schermo da quando questo è stato aperto. Questa mappa non corrisponde più alla partita salvata, e nulla di ciò che è stato fatto qui da allora è stato salvato.',
  'match.matchRoute.endedTitle': 'Terminata altrove',
  'match.matchRoute.endedText':
    'Questa partita è stata terminata su un altro schermo. Questa mappa non corrisponde più alla partita salvata.',
  'match.matchRoute.continue': 'Continua la partita salvata',
  'match.matchRoute.pickUp': 'Riprendi la partita',
  'match.matchRoute.seeEnd': "Guarda com'è finita",
  'match.matchRoute.yourOpponent': 'Il tuo avversario',
  'match.matchRoute.scored': 'Conteggiata',
  'match.matchRoute.scoredElo': 'Conteggiata · ±{delta} Elo',
  'match.matchRoute.scoring': 'Conteggio…',
  'match.matchRoute.sending': 'Invio dei tuoi ordini…',
  'match.matchRoute.tableChat': 'Chat del tavolo',
  'match.matchRoute.vsOpponent': '{side} contro {opponent}',
  'match.matchRoute.watching': 'Spettatore',
  'match.matchRoute.passTip':
    'La sua finestra di First Fire è scaduta: passa al suo posto e continua',
  'match.matchRoute.pass': 'Passa al suo posto',
  'match.matchRoute.claimTip':
    'Il suo tempo è scaduto: puoi rivendicare la partita come vittoria a tavolino',
  'match.matchRoute.claim': 'Rivendica la vittoria',
  'match.matchRoute.refused': 'Ordine rifiutato: {error}',
  'match.matchRoute.claimTitle': 'Rivendicare la vittoria?',
  'match.matchRoute.outOfTime': 'Tempo scaduto',
  'match.matchRoute.ranOut': '{name} ha esaurito il tempo.',
  'match.matchRoute.claimScores':
    'Rivendicandola, la partita viene registrata come vittoria a tavolino per {side}.',
  'match.matchRoute.claimAbandons':
    'La partita non è ancora arrivata a metà, quindi rivendicarla ora la annulla: nessun vincitore, nessuna variazione di punteggio, niente nello storico delle battaglie e nessun rapporto post-azione.',
  'match.matchRoute.claimWait':
    'Non succede nulla finché non rivendichi: puoi continuare ad aspettare quanto vuoi.',
  'match.matchRoute.keepWaiting': 'Continua ad aspettare',
  'match.matchRoute.concedeMatch': 'Concedere la partita?',
  'match.matchRoute.concedeAbandons':
    'La partita non è ancora arrivata a metà, quindi arrendersi ora la annulla: nessun vincitore, nessuna variazione di punteggio, niente nello storico delle battaglie e nessun rapporto post-azione, per nessuno dei due giocatori.',
  'match.matchRoute.concedeFriendly':
    'La partita viene registrata come vittoria amichevole per {side}. Ottieni comunque gli XP di partecipazione, ma punteggi e bilanci delle classificate non cambiano.',
  'match.matchRoute.concedeRanked':
    'La partita viene registrata come vittoria classificata per {side}. Il tuo punteggio e il tuo bilancio registrano la sconfitta.',
} satisfies TranslationOf<typeof english>;
