import type { TranslationOf } from '..';
import type { match as english } from '../en/match';

/** The German text of src/match: ASL's terms of art and abbreviations stay in English. */
export const match = {
  'match.abandoned.abandoned': 'Abgebrochen.',
  'match.abandoned.aPlayer': 'Ein Spieler',
  'match.abandoned.closedYou':
    'Du hast die Partie geschlossen: ihre Aufzeichnung läuft unter den aktuellen Regeln nicht mehr. Sie hat kein Ergebnis.',
  'match.abandoned.closed':
    '{name} hat die Partie geschlossen: ihre Aufzeichnung läuft unter den aktuellen Regeln nicht mehr. Sie hat kein Ergebnis.',
  'match.abandoned.concededYou':
    'Du hast aufgegeben, bevor die Partie ihre Hälfte erreicht hatte, daher wurde sie abgebrochen: kein Sieger, keine Wertungsänderung, kein Gefechtseintrag und kein Gefechtsbericht.',
  'match.abandoned.conceded':
    '{name} hat aufgegeben, bevor die Partie ihre Hälfte erreicht hatte, daher wurde sie abgebrochen: kein Sieger, keine Wertungsänderung, kein Gefechtseintrag und kein Gefechtsbericht.',
  'match.abandoned.claimedYou':
    'Du hast den Sieg bei abgelaufener Uhr beansprucht, bevor die Partie ihre Hälfte erreicht hatte, daher wurde sie abgebrochen: kein Sieger, keine Wertungsänderung, kein Gefechtseintrag und kein Gefechtsbericht.',
  'match.abandoned.claimed':
    '{name} hat den Sieg bei abgelaufener Uhr beansprucht, bevor die Partie ihre Hälfte erreicht hatte, daher wurde sie abgebrochen: kein Sieger, keine Wertungsänderung, kein Gefechtseintrag und kein Gefechtsbericht.',
  'match.useDevFixture.begun': 'Dev-Fixture "{id}" nicht geladen: die Partie hat bereits begonnen.',
  'match.recordingRuntime.loadFailed':
    'Die Regeln dieser Partie konnten nicht geladen werden ({status})',
  'match.recordingRuntime.integrity': 'Integritätsprüfung der Regel-Engine fehlgeschlagen: {id}',
  'match.matchBar.yourMove': 'Du bist dran',
  'match.matchBar.waitingFor': 'Warte auf {name}',
  'match.matchBar.timeUp': 'Zeit abgelaufen',
  'match.matchBar.seconds': '{n} s',
  'match.matchBar.outOfTime': 'Zeit abgelaufen',
  'match.publicReplay.reading': 'Aufzeichnung wird gelesen…',
  'match.publicReplay.unavailable': 'Wiederholung nicht verfügbar',
  'match.publicReplay.private': 'Diese Partie ist privat oder existiert nicht mehr.',
  'match.publicReplay.readingPosition': 'Position wird gelesen…',
  'match.publicReplay.watching': 'Du schaust dieser Partie zu',
  'match.publicReplay.live': 'Live · was beide Spieler sehen können',
  'match.usePersistedGame.locked':
    'Diese Karte ist nicht mehr mit der gespeicherten Partie synchron.',
  'match.replayTimeline.noReplay':
    'Die aufgezeichnete Partie lässt sich unter den aktuellen Regeln nicht wiederholen: {reason}',
  'match.replayTimeline.noReconstruct':
    'Die aufgezeichnete Partie konnte nicht rekonstruiert werden: {reason}',
  'match.waitingRoom.victory': 'Sieg: {side}',
  'match.waitingRoom.draw': 'Unentschieden',
  'match.waitingRoom.withdrawn': 'Der freie Platz wurde zurückgezogen.',
  'match.waitingRoom.headWaiting': 'WARTENDE {match}',
  'match.waitingRoom.headOnline': 'ONLINE-{match}',
  'match.waitingRoom.headMatch': 'PARTIE',
  'match.waitingRoom.lobby': '← Lobby',
  'match.waitingRoom.table': 'Tisch',
  'match.waitingRoom.or': ' oder ',
  'match.waitingRoom.byLot': 'Seiten werden ausgelost, wenn der Gegner eintrifft',
  'match.waitingRoom.openSeat': 'freier Platz · warte auf einen Gegner',
  'match.waitingRoom.waiting': 'Warte auf einen Gegner',
  'match.waitingRoom.clock':
    'Uhr: {clock} · {blurb}. Die Karte öffnet sich für beide Spieler, sobald jemand den freien Platz einnimmt. Du kannst zur Lobby zurückkehren; der Platz bleibt ausgeschrieben.',
  'match.waitingRoom.over': 'Partie vorbei',
  'match.waitingRoom.aar': 'Gefechtsbericht',
  'match.waitingRoom.withdraw': 'Freien Platz zurückziehen',
  'match.waitingRoom.briefing': 'Einsatzbesprechung',
  'match.useUndoRequest.kicker': 'Rückgängig',
  'match.useUndoRequest.askTitle': 'Rückgängigmachen anfragen?',
  'match.useUndoRequest.askText': 'Deinen Gegner bitten, die letzte Aktion rückgängig zu machen?',
  'match.useUndoRequest.cancel': 'Abbrechen',
  'match.useUndoRequest.ask': 'Anfragen',
  'match.useUndoRequest.waitingTitle': 'Warte auf die Entscheidung des Gegners',
  'match.useUndoRequest.waitingText':
    '{name} entscheidet, ob das Rückgängigmachen erlaubt wird. Du kannst die Anfrage abbrechen und deinen Zug fortsetzen.',
  'match.useUndoRequest.cancelRequest': 'Anfrage abbrechen',
  'match.useUndoRequest.allowedText':
    '{name} hat zugestimmt. Deine letzte Aktion wurde zurückgenommen.',
  'match.useUndoRequest.refusedText':
    '{name} hat abgelehnt. Die Aktion bleibt bestehen und kann erst wieder angefragt werden, wenn eine weitere Aktion gespielt wurde.',
  'match.useUndoRequest.movedOn':
    'Die Partie ging weiter, bevor dein Gegner antwortete. Die Aktion bleibt bestehen.',
  'match.useUndoRequest.allowedTitle': 'Rückgängig erlaubt',
  'match.useUndoRequest.refusedTitle': 'Rückgängig abgelehnt',
  'match.useUndoRequest.ok': 'OK',
  'match.useUndoRequest.allowTitle': '{name} erlauben, die letzte Aktion rückgängig zu machen?',
  'match.useUndoRequest.allowText':
    'Die Aktion wird zurückgenommen und {name} spielt von davor weiter. Die Würfel bleiben, wie sie waren: wer sie erneut spielt, bekommt dieselben Würfe.',
  'match.useUndoRequest.refuse': 'Ablehnen',
  'match.useUndoRequest.allow': 'Erlauben',
  'match.replayBoard.readOnly': 'Die Wiederholung ist schreibgeschützt',
  'match.replayBoard.setup': 'Aufstellung',
  'match.replayBoard.where': 'Zug {turn} · {side} {phase}',
  'match.replayBoard.live': 'Live-Aufzeichnung',
  'match.replayBoard.toolbar': 'Wiederholung',
  'match.replayBoard.step': 'Schritt {step} von {last}',
  'match.replayBoard.olderRules': 'der Rest der Aufzeichnung benötigt ältere Regeln',
  'match.replayBoard.startTip': 'Anfang (Pos1)',
  'match.replayBoard.start': 'Anfang',
  'match.replayBoard.prevTurnTip': 'Vorheriger Spielerzug (Umschalt+←)',
  'match.replayBoard.prevTurn': 'Vorheriger Spielerzug',
  'match.replayBoard.backTip': 'Schritt zurück (←)',
  'match.replayBoard.back': 'Schritt zurück',
  'match.replayBoard.pauseTip': 'Pause (Leertaste)',
  'match.replayBoard.playTip': 'Abspielen (Leertaste)',
  'match.replayBoard.pause': 'Pause',
  'match.replayBoard.play': 'Abspielen',
  'match.replayBoard.forwardTip': 'Schritt vor (→)',
  'match.replayBoard.forward': 'Schritt vor',
  'match.replayBoard.nextTurnTip': 'Nächster Spielerzug (Umschalt+→)',
  'match.replayBoard.nextTurn': 'Nächster Spielerzug',
  'match.replayBoard.endTip': 'Ende (Ende)',
  'match.replayBoard.end': 'Ende',
  'match.replayBoard.speed': 'Abspielgeschwindigkeit',
  'match.replayBoard.position': 'Position in der Wiederholung',
  'match.replayBoard.turnTip': 'Zug {turn} · {side}',
  'match.matchRoute.noSuchMatch': 'Diese Partie gibt es nicht.',
  'match.matchRoute.unknownScenario': 'Unbekanntes Szenario {id}.',
  'match.matchRoute.unpacking': 'Karte wird ausgepackt…',
  'match.matchRoute.unavailable': 'Partie nicht verfügbar',
  'match.matchRoute.noComputer': 'Kein Computergegner',
  'match.matchRoute.noComputerText': 'Diese Version von Open ASL hat keinen Computergegner.',
  'match.matchRoute.notYours': 'Nicht dein Tisch',
  'match.matchRoute.notYoursComputer':
    'Partien gegen {computer} werden auf dem Bildschirm ihres Besitzers gespielt.',
  'match.matchRoute.notYoursHotseat':
    'Hot-Seat-Partien werden auf dem Bildschirm ihres Besitzers gespielt.',
  'match.matchRoute.backToLobby': 'Zurück zur Lobby',
  'match.matchRoute.privateNote':
    'Dies war eine private Partie. Öffentliche Partien erhalten einen teilbaren Bericht mit Verlusten, Würfelglück und Höhepunkten.',
  'match.matchRoute.notRecorded': 'Das Ergebnis wurde nicht gespeichert: {reason}.',
  'match.matchRoute.tellUs': 'Sag uns auf {support} Bescheid, dann können wir es wiederherstellen.',
  'match.matchRoute.siteCanRestore': 'Die Betreiber dieser Seite können es wiederherstellen.',
  'match.matchRoute.olderRules': 'Unter älteren Regeln aufgezeichnet',
  'match.matchRoute.eitherCanEnd':
    'Jeder der beiden Spieler kann sie beenden. Sie zählt nichts: kein Ergebnis, keine Wertungsänderung.',
  'match.matchRoute.endMatch': 'Diese Partie beenden',
  'match.matchRoute.savedUnavailable': 'Gespeicherte Partie nicht verfügbar',
  'match.matchRoute.preserved':
    'Deine Aufzeichnung bleibt erhalten. Lade neu, um es erneut zu versuchen.',
  'match.matchRoute.oldRules':
    'Diese Partie wurde mit einer früheren Regelversion gespeichert und kann nicht fortgesetzt werden.',
  'match.matchRoute.devFixture': 'Dev-Fixture: {error}',
  'match.matchRoute.notSaved': 'Nicht gespeichert: {error}',
  'match.matchRoute.resultNotRecorded': 'Ergebnis nicht gespeichert: {error}',
  'match.matchRoute.concedeFromSecondHalf': 'ab der zweiten Hälfte von Zug {turn}',
  'match.matchRoute.concedeFromTurn': 'ab Zug {turn}',
  'match.matchRoute.backToCampaign': 'Zurück zum Feldzug',
  'match.matchRoute.vsComputer': '{side} gegen {computer} {computerSide}',
  'match.matchRoute.thinking': '{computer} denkt nach…',
  'match.matchRoute.yourMoveLast': 'Du bist dran · zuletzt: {move}',
  'match.matchRoute.speedTip': 'Wie schnell die Züge von {computer} abgespielt werden',
  'match.matchRoute.slow': 'Langsam',
  'match.matchRoute.normal': 'Normal',
  'match.matchRoute.fast': 'Schnell',
  'match.matchRoute.campaignConcedeTip':
    'Feldzugsgefechte können nicht aufgegeben werden, bevor die Hälfte ihrer Spielerzüge gespielt ist',
  'match.matchRoute.concede': 'Aufgeben',
  'match.matchRoute.stripFold': 'Partieleiste auf die Anzeige einklappen, wer am Zug ist',
  'match.matchRoute.stripUnfold': 'Ganze Partieleiste anzeigen',
  'match.matchRoute.concedeGame': 'Partie aufgeben?',
  'match.matchRoute.surrender': 'Kapitulieren',
  'match.matchRoute.campaignConcede':
    '{lost} Es kann nicht erneut ausgefochten werden: der Feldzug geht zum nächsten Gefecht weiter, dieses bringt keine Punkte, und der Feind erhält im nächsten Gefecht seinen Ausgleich, sofern du ihn nicht freikaufst. Es zählt trotzdem als ausgefochtenes Gefecht für die Kränze und das Feldzugsband.',
  'match.matchRoute.lostForGood': 'Dieses Gefecht ist endgültig verloren.',
  'match.matchRoute.computerConcede':
    'Die Partie endet hier und kann nicht fortgesetzt werden. Eine Partie gegen {computer} wird nicht gewertet, also wird so oder so nichts gespeichert.',
  'match.matchRoute.keepFighting': 'Weiterkämpfen',
  'match.matchRoute.stalledTitle': '{computer} konnte nicht starten',
  'match.matchRoute.siteUpdated': 'Seite aktualisiert',
  'match.matchRoute.stalledText':
    'Open ASL wurde aktualisiert, seit diese Seite geladen wurde, und diese Seite kann {computer} nicht mehr starten. Lade die Seite neu, um die Partie dort fortzusetzen, wo du aufgehört hast.',
  'match.matchRoute.reload': 'Seite neu laden',
  'match.matchRoute.outOfStep': 'Nicht synchron',
  'match.matchRoute.updatedTitle': 'Spiel-Update bereit',
  'match.matchRoute.updatedText':
    'Die Spielregeln wurden aktualisiert, während diese Karte offen war. Mach mit den aktualisierten Regeln an deiner gespeicherten Position weiter. Der letzte nicht gespeicherte Zug muss erneut gespielt werden.',
  'match.matchRoute.failedTitle': 'Zug konnte nicht gespeichert werden',
  'match.matchRoute.failedText':
    'Der letzte Zug konnte nicht gespeichert werden. Deine gespeicherte Partie ist weiterhin verfügbar. Öffne sie erneut, um weiterzumachen; du musst sie nicht aufgeben.',
  'match.matchRoute.movedTitle': 'Woanders gespielt',
  'match.matchRoute.movedText':
    'Diese Partie wurde auf einem anderen Bildschirm gespielt, seit dieser geöffnet wurde. Diese Karte entspricht nicht mehr der gespeicherten Partie, und alles, was hier seitdem getan wurde, wurde nicht gespeichert.',
  'match.matchRoute.endedTitle': 'Woanders beendet',
  'match.matchRoute.endedText':
    'Diese Partie wurde auf einem anderen Bildschirm beendet. Diese Karte entspricht nicht mehr der gespeicherten Partie.',
  'match.matchRoute.continue': 'Gespeicherte Partie fortsetzen',
  'match.matchRoute.pickUp': 'Partie wieder aufnehmen',
  'match.matchRoute.seeEnd': 'Sehen, wie sie endete',
  'match.matchRoute.yourOpponent': 'Dein Gegner',
  'match.matchRoute.scored': 'Gewertet',
  'match.matchRoute.scoredElo': 'Gewertet · ±{delta} Elo',
  'match.matchRoute.scoring': 'Wird gewertet…',
  'match.matchRoute.sending': 'Deine Befehle werden gesendet…',
  'match.matchRoute.tableChat': 'Tisch-Chat',
  'match.matchRoute.vsOpponent': '{side} gegen {opponent}',
  'match.matchRoute.watching': 'Zuschauer',
  'match.matchRoute.passTip':
    'Sein First-Fire-Zeitfenster ist abgelaufen: passe für ihn und spiele weiter',
  'match.matchRoute.pass': 'Für ihn passen',
  'match.matchRoute.claimTip':
    'Seine Uhr ist abgelaufen: du kannst die Partie als Sieg durch Zeitüberschreitung beanspruchen',
  'match.matchRoute.claim': 'Sieg beanspruchen',
  'match.matchRoute.refused': 'Befehl abgelehnt: {error}',
  'match.matchRoute.claimTitle': 'Sieg beanspruchen?',
  'match.matchRoute.outOfTime': 'Zeit abgelaufen',
  'match.matchRoute.ranOut': '{name} hat keine Zeit mehr.',
  'match.matchRoute.claimScores':
    'Mit dem Anspruch wird die Partie als Sieg durch Zeitüberschreitung für {side} gewertet.',
  'match.matchRoute.claimAbandons':
    'Die Partie hat ihre Hälfte noch nicht erreicht, daher bricht ein Anspruch sie jetzt ab: kein Sieger, keine Wertungsänderung, kein Gefechtseintrag und kein Gefechtsbericht.',
  'match.matchRoute.claimWait':
    'Nichts passiert, solange du nicht beanspruchst: du kannst so lange warten, wie du willst.',
  'match.matchRoute.keepWaiting': 'Weiter warten',
  'match.matchRoute.concedeMatch': 'Partie aufgeben?',
  'match.matchRoute.concedeAbandons':
    'Die Partie hat ihre Hälfte noch nicht erreicht, daher bricht eine Aufgabe sie jetzt ab: kein Sieger, keine Wertungsänderung, kein Gefechtseintrag und kein Gefechtsbericht, für keinen der beiden Spieler.',
  'match.matchRoute.concedeFriendly':
    'Die Partie wird als freundschaftlicher Sieg für {side} gewertet. Du erhältst trotzdem Teilnahme-XP, aber Wertungen und gewertete Bilanzen ändern sich nicht.',
  'match.matchRoute.concedeRanked':
    'Die Partie wird als gewerteter Sieg für {side} gewertet. Deine Wertung und Bilanz verbuchen die Niederlage.',
} satisfies TranslationOf<typeof english>;
