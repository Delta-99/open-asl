import type { TranslationOf } from '..';
import type { game as english } from '../en/game';

/** The German text of src/game: ASL's terms of art and abbreviations stay in English. */
export const game = {
  'game.appear.appearsOn': 'erscheint auf {hexes}',
  'game.routWait.stillRoutingIn':
    '{who} in {hex} flüchtet noch: {where}, bevor eine andere Einheit flüchten darf',
  'game.routWait.stillRouting':
    '{who} flüchtet noch: {where}, bevor eine andere Einheit flüchten darf',
  'game.routWait.goOnInto': 'sie muss weiter nach {hexes} (FLUCHTZIEL)',
  'game.routWait.endFirst': 'ihre Flucht muss zuerst enden',
  'game.routWait.goOnAway': 'sie muss sich weiter vom Feind entfernen',
  'game.setupReserve.noCarrier':
    'Platziere jede Unterstützungswaffe oder halte eine Einheit in Reserve, die sie tragen kann.',
  'game.fieldOfFireDialog.title': 'Feuerbereich wählen',
  'game.fieldOfFireDialog.kicker': 'Vor dem Wurf · A9.21',
  'game.fieldOfFireDialog.intro':
    'Das Ziel liegt in mehr als einem Schussfeld. Wähle das Schussfeld, das jede Waffe für spätere Schüsse in dieser Phase behält.',
  'game.fieldOfFireDialog.weaponIn': '{weapon} in {hex}',
  'game.fieldOfFireDialog.arc': 'Schussfeld durch {hexes} (beide Grenz-Hexreihen eingeschlossen)',
  'game.fieldOfFireDialog.fire': 'Feuern',
  'game.fieldOfFireDialog.cancel': 'Schuss abbrechen',
  'game.gameOver.concede': 'Die {side} geben auf',
  'game.gameOver.noUnitsLeft': 'Die {side} haben keine Einheiten mehr',
  'game.gameOver.nothingLeft': 'Nichts mehr auf der Karte kann das Ergebnis ändern',
  'game.gameOver.endedAfterTurn': 'Die Partie endete nach Zug {turn}',
  'game.gameOver.suddenDeath': 'Sofort gewonnen in Zug {turn}, {phase}',
  'game.hipEntries.comeOut': 'Unter einem "?" hervorkommen',
  'game.hipEntries.comeOutGround': 'Unter einem "?" hervorkommen (Bodenebene)',
  'game.hipEntries.comeOutLevel': 'Unter einem "?" hervorkommen ({level})',
  'game.hipEntries.hint':
    'Kostenlos und keine Aktivität: deine versteckten Einheiten hier werden unter ein "?" gelegt und zeigen nichts weiter; das "?" bleibt, bis ein Grund der Concealment-Tabelle es kostet (ASLRB A12.31, A12.14)',
  'game.hipEntries.windowFirst':
    'Beantworte zuerst das offene "?"-Fenster: seine Optionen bringen deine versteckten Einheiten dort hervor, wo sie gelten (ASLRB A12.32)',
  'game.targetDrm.ownDrm': '{unit}: {modifiers} (DRM {drm} gegen dieses Ziel)',
  'game.targetDrm.range': '{lo} bis {hi}',
  'game.smoke.driftingWp': 'Treibendes WP (+1)',
  'game.smoke.dispersedWp': 'Ausgedünntes WP (+1)',
  'game.smoke.wp': 'WP (+2)',
  'game.smoke.driftingFromCounter': 'Treibender Smoke von einem SMOKE-Spielstein (+2)',
  'game.smoke.driftingFromBlaze': 'Treibender Smoke von einem Großbrand (+2)',
  'game.smoke.dispersedSmoke': 'Ausgedünnter Smoke (+2)',
  'game.smoke.smoke': 'Smoke (+3)',
  'game.smoke.smokeGrenade': 'Nebelgranate (+2)',
  'game.smoke.smokeGrenadeOnLevel': 'Nebelgranate (+2) auf Ebene {level}',
  'game.smoke.wpGrenade': 'WP-Granate (+1, vier Ebenen)',
  'game.smoke.wpGrenadeOnLevel': 'WP-Granate (+1, vier Ebenen) auf Ebene {level}',
  'game.vehicleEntries.withoutFiring': '{what} ohne zu feuern (beendet sein Feuer)…',
  'game.vehicleEntries.endsItsFire': '{what} (beendet sein Feuer)…',
  'game.vehicleEntries.smokeDispenserMphOnly':
    'Nur in der Movement Phase ({rule}): in deiner eigenen, wenn das AFV zieht (1 MP), oder in der des Feindes nach einer Bewegung in seiner LOS, als Defensive First Fire; nie, sobald das AFV in diesem Spielerzug gefeuert hat',
  'game.vehicleEntries.turnHint':
    'Ohne MP am Ende der Phase drehen, statt zu feuern ({rule}); {after}',
  'game.vehicleEntries.turnAndFire':
    'Zum Drehen und Feuern wähle "{entry}" und klicke das Ziel außerhalb des Schussfelds: der Schuss dreht zuerst (+To-Hit-DRM für den Wechsel, SK4 3.2.4).',
  'game.vehicleEntries.turnAndFireFull':
    'Zum Drehen und Feuern wähle "{entry}" und klicke das Ziel außerhalb des Schussfelds: der Schuss dreht zuerst (To-Hit-DRM Case A für den Wechsel, ASLRB C5.1).',
  'game.pillboxRout.chipEnd': 'FLUCHTZIEL +{mf} MF',
  'game.pillboxRout.chipMf': '+{mf} MF',
  'game.pillboxRout.chipBarred': 'FLUCHT GESPERRT',
  'game.pillboxRout.farEnd':
    'Pillbox: ein FLUCHTZIEL, +{mf} MF zum Hineingehen (ASLRB B30.5, B30.41)',
  'game.pillboxRout.barred': 'Pillbox gesperrt: {why}',
  'game.pillboxRout.nearEnd': 'Pillbox: ein FLUCHTZIEL: +{mf} MF (ASLRB B30.5, B30.41)',
  'game.pillboxRout.nearEndOneExpenditure':
    'Pillbox: ein FLUCHTZIEL: +{mf} MF, mit dem Hexfeld in einer Ausgabe betreten: hier keine Interdiction (ASLRB B30.5, B30.41)',
  'game.pillboxRout.near': 'Pillbox: +{mf} MF (ASLRB B30.5, B30.41)',
  'game.pillboxRout.nearOneExpenditure':
    'Pillbox: +{mf} MF, mit dem Hexfeld in einer Ausgabe betreten: hier keine Interdiction (ASLRB B30.5, B30.41)',
  'game.sprayingFire.label': 'Spraying Fire auf {target} und {spray}',
  'game.sprayingFire.labelWho': 'Spraying Fire auf {target} und {spray}: {who}',
  'game.sprayingFire.hint':
    'Ein Original-DR greift beide Locations an: jede mit halber FP (immer Area Fire), mit eigener Reichweite, TEM und Hindrance; Breakdown, ROF und die Feuermarker nur einmal (ASLRB A9.5, A7.34)',
  'game.sprayingFire.none':
    'Keine Location neben dem Ziel darf damit unter Spraying Fire genommen werden (ASLRB A9.5)',
  'game.sprayingFire.log': '(Spraying Fire auf {first} und {second})',
  'game.dmChoice.keep': 'DM behalten',
  'game.dmChoice.keepOverstacked': 'DM behalten (überstapelt, A10.62)',
  'game.dmChoice.keepHint':
    'Ihr DM wird am Ende der Rally Phase entfernt. Behalte ihn, damit die Einheit in der Rout Phase dieses Zuges noch flüchten darf (ihr nächstes Sammeln dann mit +4)',
  'game.dmChoice.remove': 'DM entfernen',
  'game.dmChoice.removeOverstacked': 'DM entfernen (überstapelt: sie darf ihn behalten, A10.62)',
  'game.dmChoice.removeOverstackedHint':
    'Überstapelt in Wald oder Gebäude darf sie dort ihren DM behalten (ASLRB A10.62): sie behält ihn, außer du entfernst ihn. Mit DM darf sie in der Rout Phase dieses Zuges flüchten, aber ihr nächster Sammelversuch erfolgt mit +4. Entfernt, fällt er am Ende der Rally Phase weg',
  'game.dmChoice.removeHint':
    'Sie behält ihren DM, außer du entfernst ihn ({rule}): mit DM darf sie in der Rout Phase dieses Zuges flüchten, aber ihr nächster Sammelversuch erfolgt mit +4. Entfernt, fällt er am Ende der Rally Phase weg',
  'game.logText.coloredDie': 'farbiger Würfel: {value}',
  'game.logText.coloredDieKeepsRof': 'farbiger Würfel: {value}: behält ROF',
  'game.logText.whiteDie': 'weißer Würfel: {value}',
  'game.logText.whiteDieKeepsRof': 'weißer Würfel: {value}: behält ROF',
  'game.logText.keepsRof': 'behält ROF',
  'game.logText.wordsColoredDr': 'farbiger dr|farbigen dr',
  'game.logText.wordsDr': 'weißer dr|weißen dr|dr|dritter Würfel|dritten Würfel',
  'game.logText.wordsColored': 'farbiger Würfel|farbigen Würfel',
  'game.logText.wordsWhite': 'weißer Würfel|weißen Würfel',
  'game.logText.wordsKeepsRof': 'behält ROF (',
  'game.cz58Move.movesAs': 'Bewegt sich als …',
  'game.cz58Move.noType': 'Kein Fahrzeugtyp, als der er sich bewegen kann',
  'game.cz58Move.movesAsType': 'Bewegt sich als {type} · {mp} MP',
  'game.cz58Move.movesAsHint':
    'Der Attrappenstapel fährt als {type}: dessen MP, Geländekosten und Schussfeld; der Feind sieht die ausgegebenen MP, nie den Typ (ASLRB A12.11, A12.16). Dann klicke ein grünes Hexfeld voraus oder drehe zuerst',
  'game.cz58Move.mpSpent': 'MP ausgegeben {spent}',
  'game.cz58Move.mfSpent': 'MF ausgegeben {spent}',
  'game.cz58Move.mpLeft': 'MP {left}/{allowance}',
  'game.cz58Move.mfLeft': 'MF {left}/{allowance}',
  'game.cz58Move.mfEach': 'MF {left}',
  'game.gurkha.hth': 'Mann gegen Mann (Gurkha)',
  'game.gurkha.hthHint':
    'Diesen Nahkampf zu Mann gegen Mann machen, solange sein Handgemenge dauert: die roten Vernichtungszahlen für beide Seiten, -1 auf jeden Angriff eines bewaffneten, nicht pinned Gurkha gegen Infanterie; nie von oder gegen ein Fahrzeug oder einen Pillbox-Insassen (ASLRB A25.43, J2.31)',
  'game.gurkha.card':
    'Gurkha: Commando (ELR 5), Stealthy außer bei Lax; Nahkampf Mann gegen Mann nach seiner Wahl; nie Disrupted, ergibt sich nie in der RtPh (ASLRB A25.43)',
  'game.gurkha.cardGreen':
    'Gurkha: Stealthy außer bei Lax; Nahkampf Mann gegen Mann nach seiner Wahl; nie Disrupted, ergibt sich nie in der RtPh (ASLRB A25.43)',
  'game.gurkha.anzacGreen': 'ANZAC: Green, daher nicht Stealthy (ASLRB A25.44)',
  'game.gurkha.anzac': 'ANZAC: Stealthy, solange in Good Order (ASLRB A25.44)',
  'game.gurkha.italian':
    'Nicht-elitäre Italiener: immer Lax; ihre Gefangennahme hat kein +1, und als Gefangene fliehen sie nie (ASLRB A25.63, A25.64)',
  'game.gurkha.vsItalians': 'Gegen eine rein italienische OB: gebrochene Moral +1 (ASLRB A25.9)',
  'game.gurkha.vsItaliansMorale':
    'Gegen eine rein italienische OB: gebrochene Moral {morale}, eins über der aufgedruckten {printed} (ASLRB A25.9)',
  'game.nationality.ewdInOthers':
    'Early War Doctrine: sobald Infanterie zieht, dürfen sich {afv} in {hex} und {others} weitere AFV in dieser MPh nicht bewegen; zuerst AFV bewegen (ASLRB A25.212)',
  'game.nationality.ewdIn':
    'Early War Doctrine: sobald Infanterie zieht, darf sich {afv} in {hex} in dieser MPh nicht bewegen; zuerst AFV bewegen (ASLRB A25.212)',
  'game.nationality.ewdOthers':
    'Early War Doctrine: sobald Infanterie zieht, dürfen sich {afv} und {others} weitere AFV in dieser MPh nicht bewegen; zuerst AFV bewegen (ASLRB A25.212)',
  'game.nationality.ewd':
    'Early War Doctrine: sobald Infanterie zieht, darf sich {afv} in dieser MPh nicht bewegen; zuerst AFV bewegen (ASLRB A25.212)',
  'game.nationality.ssVsRussians':
    'SS gegen Russen: nur gebrochen, nie Disrupted; ergibt sich nie (ASLRB A25.11)',
  'game.nationality.ssAssaultFire': 'Assault Fire: SS 1944-45 (ASLRB A25.11)',
  'game.nationality.lateWarSs':
    'Late War SS: nicht unterstrichen, bei ELR-Fehlschlag ersetzt (ASLRB A25.111)',
  'game.nationality.assaultEngineer':
    'Assault Engineer: Elite; sein SMOKE-Exponent darf nicht erhöht werden (ASLRB A25.01)',
  'game.nationality.volksgrenadier': 'Volksgrenadier: Fanatic bei Battle Hardening (ASLRB A25.13)',
  'game.nationality.formation': '{formation}: Depletion Numbers +1 (ASLRB A25.11, A25.2)',
  'game.nationality.eliteFormation': 'Eliteverband: Depletion Numbers +1 (ASLRB A25.11, A25.2)',
  'game.victory.controlled': 'Kontrolliert von: {side} (A26.1)',
  'game.victory.controlledApart':
    'Kontrolliert von: {side}; seine Bodenebene von {ground} (A26.11)',
  'game.victory.nobody': 'niemandem',
  'game.nationality.bySsr': 'Per SSR: {status}',
  'game.nationality.ssrElrUnderscored':
    'Unterstrichen, aber seine ELR gilt per SSR: normal ersetzt, nicht durch zwei HS (ASLRB A19.132)',
  'game.nationality.elrOwn': 'ELR {own}, die eigene: die der Seite ist {side}',
  'game.nationality.elrOwnRefs': 'ELR {own}, die eigene: die der Seite ist {side} (ASLRB {refs})',
  'game.opportunityFire.unit': 'Gelegenheitsfeuer (A7.25): {unit}',
  'game.opportunityFire.unitNth': 'Gelegenheitsfeuer (A7.25): {unit} ({nth} von {count})',
  'game.opportunityFire.all': 'Gelegenheitsfeuer (A7.25): alle hier, die dürfen',
  'game.opportunityFire.group': 'Gelegenheitsfeuer…',
  'game.opportunityFire.groupHint':
    'Schützen für Gelegenheitsfeuer in der PFPh bestimmen: jetzt kein Prep Fire und keine Bewegung; volle FP in der AFPh (ASLRB A7.25)',
  'game.opportunityFire.subUnitNth': '{unit} ({nth} von {count})',
  'game.opportunityFire.subAll': 'Alle hier, die dürfen',
  'game.opportunityFire.hint':
    'Mit ihren Waffen unter den Bounding-Fire-Marker legen: jetzt kein Prep Fire und keine Bewegung; in der AFPh feuert sie mit voller FP, behält Multiple ROF und darf Intensive Fire nutzen (ASLRB A7.25)',
  'game.opportunityFire.hintWeapons':
    'Mit ihren Waffen unter den Bounding-Fire-Marker legen: jetzt kein Prep Fire und keine Bewegung; in der AFPh feuert sie mit voller FP, behält Multiple ROF und darf Intensive Fire nutzen (ASLRB A7.25). Dazu: {weapons}',
  'game.opportunityFire.designated':
    '{units} für Gelegenheitsfeuer bestimmt: kein Prep Fire und keine Bewegung; volle FP in der AFPh (ASLRB A7.25)',
  'game.integrity.tipTally': {
    one: '{side} Battlefield Integrity (ASLRB A16): Casualty Tally {tally} BPV bei einer Integrity Base von {base}; {count} bisheriger Integrity Base Loss.',
    other:
      '{side} Battlefield Integrity (ASLRB A16): Casualty Tally {tally} BPV bei einer Integrity Base von {base}; {count} bisherige Integrity Base Losses.',
  },
  'game.integrity.tipCheck':
    'Erreicht der Tally die Base, prüft die Seite {side} sofort; ein End-DR ≥ 12 senkt ihre ELR um eins (A16.2, A16.21).',
  'game.integrity.tipNext': 'Die nächste Prüfung: {cases} (netto {net}).',
  'game.integrity.tipLost':
    'Durch Integrity Checks verlorene ELR: {groups}; eine Stufe zurück bei einem Wiedergewinnungs-End-DR ≤ 2 (A16.3).',
  'game.integrity.lostGroup': '{group} {lost} (jetzt {elr})',
  'game.integrity.lostUnderlined': 'unterstrichene Moral {lost} (jetzt {elr})',
  'game.integrity.cellLosses': {
    one: '{tally}/{base} · {count} Verlust',
    other: '{tally}/{base} · {count} Verluste',
  },
  'game.integrity.reinforcements':
    'Deine Verstärkungen sind eingetroffen: du darfst in diesem Spielerzug einmal versuchen, ELR zurückzugewinnen (A16.3).',
  'game.integrity.reinforcementsRaise':
    'Deine Verstärkungen sind eingetroffen und erhöhen die Integrity Base um {added} auf {base} (A16.12): du darfst in diesem Spielerzug einmal versuchen, ELR zurückzugewinnen (A16.3).',
  'game.integrity.hardened':
    'Einer deiner Leader hat gerade Battle Hardening erlangt: du darfst sofort versuchen, ELR zurückzugewinnen (A16.3).',
  'game.integrity.success':
    'Ein End-DR ≤ 2 (ein DR von {dr} oder weniger) gewinnt eine Stufe zurück, ELR {elr} → {next}, und löscht den Integrity-Base-Loss-DRM von +{losses}.',
  'game.integrity.successNoLoss':
    'Keine ELR verloren: ein Erfolg (End-DR ≤ 2, ein DR von {dr} oder weniger) löscht nur den Integrity-Base-Loss-DRM von +{losses} (A16.3).',
  'game.integrity.regainTitle': 'Versuchen, ELR zurückzugewinnen?',
  'game.integrity.drm': 'DRM (nur die negativen gelten): {cases}.',
  'game.integrity.drmNone': 'DRM: keiner (nur negative DRM gelten).',
  'game.integrity.once': 'Die Gelegenheit kann nicht für später aufgehoben werden (A16.3).',
  'game.routDesignation.groundMf': '{mf} MF',
  'game.routDesignation.levelMf': 'Ebene {level} · {mf} MF',
  'game.routDesignation.badge': 'Fluchtziel · {parts}',
  'game.routDesignation.toward': 'Flucht in Richtung {to} · {mf} MF (A10.51)',
  'game.routDesignation.towardHint':
    '{to} als Ziel bestimmen: sie muss versuchen, es in dieser Rout Phase zu erreichen (ASLRB A10.51)',
  'game.routDesignation.towardRefused': 'Flucht in Richtung {to} (A10.51)',
  'game.routDesignation.previewVia':
    'Flucht in Richtung {to}: {mf} MF über {via}; keine Interdiction unterwegs. Klicken, um es zu bestimmen (ASLRB A10.51).',
  'game.routDesignation.previewViaInterdiction':
    'Flucht in Richtung {to}: {mf} MF über {via}; Interdiction könnte in {hexes} fallen. Klicken, um es zu bestimmen (ASLRB A10.51).',
  'game.routDesignation.previewInterdiction':
    'Flucht in Richtung {to}: {mf} MF; Interdiction könnte in {hexes} fallen. Klicken, um es zu bestimmen (ASLRB A10.51).',
  'game.routDesignation.preview':
    'Flucht in Richtung {to}: {mf} MF; keine Interdiction unterwegs. Klicken, um es zu bestimmen (ASLRB A10.51).',
  'game.deployEntries.deploy': '{squad} aufteilen',
  'game.deployEntries.deployInto': '{squad} in zwei {hs} aufteilen',
  'game.deployEntries.deployBy': '{squad} aufteilen ({director})',
  'game.deployEntries.deployIntoBy': '{squad} in zwei {hs} aufteilen ({director})',
  'game.deployEntries.director': '{leader} ({drm}): NTC ≤ {ntc}',
  'game.deployEntries.directorKeepFirst':
    '{leader} ({drm}): NTC ≤ {ntc} · dieser Spielstein behält die Zündung der gelegten DC',
  'game.deployEntries.directorKeepSecond':
    '{leader} ({drm}): NTC ≤ {ntc} · der neue HS behält die Zündung der gelegten DC',
  'game.deployEntries.directedBy': 'Geleitet von {director}',
  'game.deployEntries.hint':
    'NTC: DR {drm} ≤ Moral {morale}. Bestanden oder nicht, der Squad und {leader} unternehmen in dieser RPh keine andere Aktion (ASLRB A1.31)',
  'game.deployEntries.hintKeepFirst':
    'NTC: DR {drm} ≤ Moral {morale}. Bestanden oder nicht, der Squad und {leader} unternehmen in dieser RPh keine andere Aktion (ASLRB A1.31); er zündet eine gelegte DC, und der HS auf diesem Spielstein behält diese Fähigkeit, der andere keine (Q&A zu ASLRB A23.7)',
  'game.deployEntries.hintKeepSecond':
    'NTC: DR {drm} ≤ Moral {morale}. Bestanden oder nicht, der Squad und {leader} unternehmen in dieser RPh keine andere Aktion (ASLRB A1.31); er zündet eine gelegte DC, und der neue HS behält diese Fähigkeit, der andere keine (Q&A zu ASLRB A23.7)',
  'game.deployEntries.noLeader': 'Kein Leader nötig (unbewaffnet): NTC ≤ {ntc}',
  'game.deployEntries.spotterKeepSecond': '{option}, der neue HS behält die Spotter-Bestimmung',
  'game.deployEntries.noLeaderKeepFirst':
    'Kein Leader nötig (unbewaffnet): NTC ≤ {ntc} · dieser Spielstein behält die Zündung der gelegten DC',
  'game.deployEntries.noLeaderKeepSecond':
    'Kein Leader nötig (unbewaffnet): NTC ≤ {ntc} · der neue HS behält die Zündung der gelegten DC',
  'game.deployEntries.noLeaderHint':
    'NTC: DR ≤ Moral {morale}, kein Leader, der ihn modifiziert. Bestanden oder nicht, der Squad unternimmt in dieser RPh keine andere Aktion (ASLRB A1.31 EXC, A20.5)',
  'game.deployEntries.noLeaderHintKeepFirst':
    'NTC: DR ≤ Moral {morale}, kein Leader, der ihn modifiziert. Bestanden oder nicht, der Squad unternimmt in dieser RPh keine andere Aktion (ASLRB A1.31 EXC, A20.5); er zündet eine gelegte DC, und der HS auf diesem Spielstein behält diese Fähigkeit, der andere keine (Q&A zu ASLRB A23.7)',
  'game.deployEntries.noLeaderHintKeepSecond':
    'NTC: DR ≤ Moral {morale}, kein Leader, der ihn modifiziert. Bestanden oder nicht, der Squad unternimmt in dieser RPh keine andere Aktion (ASLRB A1.31 EXC, A20.5); er zündet eine gelegte DC, und der neue HS behält diese Fähigkeit, der andere keine (Q&A zu ASLRB A23.7)',
  'game.deployEntries.guard': 'Wache: automatisch, ohne Leader oder NTC',
  'game.deployEntries.guardHint':
    'Ein ungebrochener Wach-Squad teilt sich jederzeit ohne Leader oder NTC in HS auf; die Gefangenen bleiben über dem ersten HS, solange er Platz hat (ASLRB A20.5, A1.31 EXC)',
  'game.deployEntries.unarmedSquad': 'Unbewaffneter Squad',
  'game.deployEntries.unarmedHs': 'Unbewaffneter HS',
  'game.deployEntries.pickLeader':
    'Wähle den Leader, der den NTC leitet, oder keinen, wo keiner nötig ist (ASLRB A1.31)',
  'game.deployEntries.notNow': 'Nicht jetzt',
  'game.deployEntries.recombine': '{a} + {b} zusammenlegen',
  'game.deployEntries.recombineInto': '{a} + {b} zu einem {squad} zusammenlegen',
  'game.deployEntries.recombinePermits': '{a} + {b} zusammenlegen ({leader} erlaubt es)',
  'game.deployEntries.recombineIntoPermits':
    '{a} + {b} zu einem {squad} zusammenlegen ({leader} erlaubt es)',
  'game.deployEntries.permits': '{leader} erlaubt es',
  'game.deployEntries.recombineNoLeader': '{a} + {b} zusammenlegen (kein Leader nötig)',
  'game.deployEntries.recombineIntoNoLeader':
    '{a} + {b} zu einem {squad} zusammenlegen (kein Leader nötig)',
  'game.deployEntries.noLeaderNeeded': 'Kein Leader nötig',
  'game.deployEntries.recombineNoLeaderHint':
    'Ihre einzige Aktion in dieser RPh; für zwei unbewaffnete Half-Squads oder zwei Wachen ist kein Leader nötig (ASLRB A1.32 EXC). Kein Verlust.',
  'game.deployEntries.recombineHint':
    'Ihre einzige Aktion in dieser RPh; {leader} darf in dieser RPh nichts anderes tun, als hier weitere Zusammenlegungen zu erlauben (ASLRB A1.32). Kein Verlust.',
  'game.ftTarget.concealed': 'Flammenwerfer auf das 5/8"-"?" (ein AFV, falls dort eines ist)',
  'game.ftTarget.concealedHint':
    'Das verdeckte AFV vorab bestimmen, das darunter sein könnte: ein To-Kill-DR mit +2 Case K. Ein Fahrzeug dort verliert sein "?" und erleidet ihn; ein Attrappenstapel wird entfernt; alles andere bleibt unversehrt und der FT ist verbraucht (Q&A zu A22.34; ASLRB C7.344)',
  'game.ftTarget.hidden': 'Flammenwerfer auf ein verstecktes Fahrzeug (falls vorhanden)',
  'game.ftTarget.hiddenHint':
    'Nutzt den FT; ist dort kein Fahrzeug versteckt, ist der Angriff verbraucht. In jedem Fall wird ein To-Kill-DR mit +2 Case K gemacht; ein verstecktes Fahrzeug wird nur aufgedeckt, wenn es betroffen ist (Q&A zu A22.34; ASLRB C7.344)',
  'game.ftTarget.longRange': '½ auf lange Reichweite',
  'game.ftTarget.ce': '+1 CE',
  'game.ftTarget.openTopped': '+2 Open-Topped',
  'game.ftTarget.ownHexRear': 'aus dem eigenen Hexfeld ein Hecktreffer, ASLRB D3.2',
  'game.ftTarget.afvHint':
    'Das AFV vorab bestimmen: TK {tk}. Ein To-Kill-DR auf der HE-&-Flammen-Tabelle, Panzerung ignoriert; DRM +2 verdeckt, je Hindrance, +2 in Bewegung (ASLRB C7.344, C.8); bei oder unter der End-TK# ist es zerstört (C7.5), sonst erleidet eine CE-Crew einen Kollateralangriff (A22.34)',
  'game.ftTarget.afvHintFinal':
    'Das AFV vorab bestimmen: {final} (TK {tk}, +1 gegen das Heck; ASLRB C7.344, C7.21). Ein To-Kill-DR auf der HE-&-Flammen-Tabelle, Panzerung ignoriert; DRM +2 verdeckt, je Hindrance, +2 in Bewegung (ASLRB C7.344, C.8); bei oder unter der End-TK# ist es zerstört (C7.5), sonst erleidet eine CE-Crew einen Kollateralangriff (A22.34)',
  'game.ftTarget.afvHintFinalMods':
    'Das AFV vorab bestimmen: {final} (TK {tk}, {mods}, +1 gegen das Heck; ASLRB C7.344, C7.21). Ein To-Kill-DR auf der HE-&-Flammen-Tabelle, Panzerung ignoriert; DRM +2 verdeckt, je Hindrance, +2 in Bewegung (ASLRB C7.344, C.8); bei oder unter der End-TK# ist es zerstört (C7.5), sonst erleidet eine CE-Crew einen Kollateralangriff (A22.34)',
  'game.overstacking.hexLevel': '{hex} Ebene {level}',
  'game.overstacking.badge': 'ÜBERSTAPELT +{n}',
  'game.overstacking.badgeLevel': 'ÜBERSTAPELT +{n} Ebene {level}',
  'game.overstacking.squadEquivalents': {
    one: '{count} Squad-Äquivalent',
    other: '{count} Squad-Äquivalente',
  },
  'game.overstacking.vehicles': { one: '{count} Fahrzeug', other: '{count} Fahrzeuge' },
  'game.overstacking.hintPersonnel':
    '{where} ist um {personnel} überstapelt: +{n} auf jeden Angriff von dort (A5.12), -{drm} auf Angriffe gegen sein Personnel (A5.131; in der MPh nur gegen die sich bewegenden Einheiten, A5.13)',
  'game.overstacking.hintVehicles':
    '{where} ist um {vehicles} überstapelt: +{n} auf jeden Angriff von dort (A5.12); ein knapp verfehlender Schuss auf Vehicle Target Type kann ein anderes Fahrzeug dort treffen (A5.132)',
  'game.overstacking.hintBoth':
    '{where} ist um {personnel} und {vehicles} überstapelt: +{n} auf jeden Angriff von dort (A5.12), -{drm} auf Angriffe gegen sein Personnel (A5.131; in der MPh nur gegen die sich bewegenden Einheiten, A5.13); ein knapp verfehlender Schuss auf Vehicle Target Type kann ein anderes Fahrzeug dort treffen (A5.132)',
  'game.overstacking.stepMp': '{cost} MP (+{mf} überstapelt, A5.11)',
  'game.overstacking.stepMf': '{cost} MF (+{mf} überstapelt, A5.11)',
  'game.overstacking.overstacks':
    'Überstapelt {hex} um {n}: +{n} auf seine Angriffe, -{n} auf Angriffe gegen es (A5.12, A5.131)',
  'game.overstacking.enterMp':
    '{hex} ist durch Personnel überstapelt: +{mf} MP zum Betreten (A5.11)',
  'game.overstacking.enterMf':
    '{hex} ist durch Personnel überstapelt: +{mf} MF zum Betreten (A5.11)',
  'game.overstacking.advance': '{cost} MF (+{extra} überstapelt, A5.11)',
  'game.overstacking.advanceCx': {
    one: '{cost} MF: {who} wird CX (A4.72)',
    other: '{cost} MF: {who} werden CX (A4.72)',
  },
  'game.overstacking.advanceCxExtra': {
    one: '{cost} MF (+{extra} überstapelt, A5.11): {who} wird CX (A4.72)',
    other: '{cost} MF (+{extra} überstapelt, A5.11): {who} werden CX (A4.72)',
  },
  'game.overstacking.strayHit':
    '{target} um {by} verfehlt (< {vehicles} Fahrzeuge im Hexfeld): Überstapelungs-dr {dr} < {vehicles} trifft {hit} (A5.132)',
  'game.overstacking.strayMiss':
    '{target} um {by} verfehlt (< {vehicles} Fahrzeuge im Hexfeld): Überstapelungs-dr {dr}, kein anderes Fahrzeug getroffen (A5.132)',
  'game.charge.target': 'Angriffsziel',
  'game.charge.targetLevel': 'Angriffsziel · Ebene {level}',
  'game.charge.hover':
    'Dieses Ziel angreifen (A15.43): {hex}. Klicken zum Angreifen; danach sind nur die Schritte dorthin beleuchtet.',
  'game.charge.hoverLevel':
    'Dieses Ziel angreifen (A15.43): {hex} Ebene {level}. Klicken zum Angreifen; danach sind nur die Schritte dorthin beleuchtet.',
  'game.charge.keep': '{kept} behalten',
  'game.charge.keepNone': 'Keine SW behalten',
  'game.charge.keepHint':
    '{who} stürmt mit {kept}: keine 1-PP-SW über die IPC hinaus (ASLRB A15.431)',
  'game.charge.keepHintAbandons':
    '{who} stürmt mit {kept} und lässt {abandoned} in seiner Location zurück: keine 1-PP-SW über die IPC hinaus (ASLRB A15.431)',
  'game.charge.keepNoneHint':
    '{who} stürmt ohne SW: keine 1-PP-SW über die IPC hinaus (ASLRB A15.431)',
  'game.charge.keepNoneHintAbandons':
    '{who} stürmt ohne SW und lässt {abandoned} in seiner Location zurück: keine 1-PP-SW über die IPC hinaus (ASLRB A15.431)',
  'game.charge.keepMark': 'welche SW behält sie? · Rad',
  'game.charge.harden': 'Battle Hardening statt Sturmangriff (A15.45, A15.44)',
  'game.charge.hardenHint': {
    one: 'Kein Weg zu einer bekannten feindlichen Einheit in seiner LOS: {units} ist nicht mehr Berserk und erlangt stattdessen Battle Hardening (ASLRB A15.45, A15.44)',
    other:
      'Kein Weg zu einer bekannten feindlichen Einheit in ihrer LOS: {units} sind nicht mehr Berserk und erlangen stattdessen Battle Hardening (ASLRB A15.45, A15.44)',
  },
  'game.counterNotes.elite': 'Elite',
  'game.counterNotes.firstLine': 'Erste Linie',
  'game.counterNotes.secondLine': 'Zweite Linie',
  'game.counterNotes.green': 'Green',
  'game.counterNotes.conscript': 'Conscript',
  'game.counterNotes.ammoHe': 'begrenztes HE',
  'game.counterNotes.ammoAp': 'begrenztes AP',
  'game.counterNotes.ammoHeat': 'HEAT',
  'game.counterNotes.ammoApcr': 'APCR',
  'game.counterNotes.ammoApds': 'APDS',
  'game.counterNotes.ammoSmoke': 'Smoke',
  'game.counterNotes.ammoWp': 'WP',
  'game.counterNotes.jan': 'Jan',
  'game.counterNotes.feb': 'Feb',
  'game.counterNotes.mar': 'Mär',
  'game.counterNotes.apr': 'Apr',
  'game.counterNotes.may': 'Mai',
  'game.counterNotes.jun': 'Jun',
  'game.counterNotes.jul': 'Jul',
  'game.counterNotes.aug': 'Aug',
  'game.counterNotes.sep': 'Sep',
  'game.counterNotes.oct': 'Okt',
  'game.counterNotes.nov': 'Nov',
  'game.counterNotes.dec': 'Dez',
  'game.counterNotes.depletionFrom': '{n} ab {year}',
  'game.counterNotes.depletionFromMonth': '{n} ab {month} {year}',
  'game.counterNotes.specialAmmo': '{ammo}, Depletion {steps}',
  'game.counterNotes.specialAmmoPto': '{ammo}, Depletion {steps} (nur Pazifik)',
  'game.counterNotes.specialAmmoEto': '{ammo}, Depletion {steps} (Europa)',
  'game.counterNotes.latwToHit': 'TH {th} auf Reichweite 0–{max}',
  'game.counterNotes.repairOne': 'Reparatur bei einem dr von 1',
  'game.counterNotes.repair': 'Reparatur bei einem dr von ≤ {repair}',
  'game.counterNotes.lightMortar': 'Leichter {caliber}mm-Mörser',
  'game.counterNotes.rclSw':
    '{caliber}mm-Rückstoßfreies Geschütz: feuert auf der To-Hit-Tabelle, nicht qualifizierte Nutzung durch einen Squad oder Half-Squad, nie durch eine einzelne SMC (ASLRB C12.1, C12.2)',
  'game.counterNotes.rclBackblast':
    'Backblast: feuert nie aus einem Gebäude, Trümmern, einer Pillbox, Höhle oder einem Fahrzeug, noch (außer dem US-57mm) aus einer Stellung; befreundete Einheiten in seiner Location und im Hexfeld dahinter werden TI (ASLRB C12.23, C12.3)',
  'game.counterNotes.lightMortarBarrel': 'Leichter {caliber}mm-({barrel})-Mörser',
  'game.counterNotes.rangeSpan': 'Reichweite {min}–{max}',
  'game.counterNotes.range': 'Reichweite {range}',
  'game.counterNotes.pp': '{pp} PP',
  'game.counterNotes.fp': '{fp} FP',
  'game.counterNotes.rof': 'ROF {rof}',
  'game.counterNotes.kneeMortarHe': 'HE auf 1–2 Hexfelder: ROF 1, kein Air Burst',
  'game.counterNotes.kneeMortarWp': 'WP nur auf 1–5 Hexfelder: ROF 1, ausgedünnt, kein Air Burst',
  'game.counterNotes.kneeMortarSmoke': 'Smoke nur auf 3–10 Hexfelder',
  'game.counterNotes.breakdown': 'Breakdown B{b}',
  'game.counterNotes.breakdownLowAmmo': 'Breakdown B{b} (eingekreist: Munition knapp)',
  'game.counterNotes.removedOnRepair6': 'bei einem Reparatur-dr von 6 entfernt',
  'game.counterNotes.latwTable': '{type} To-Hit-Tabelle {table}',
  'game.counterNotes.latwInfantry':
    'ein Treffer gegen Infanterie in einem Gebäude auf der {fp}-FP-Spalte',
  'game.counterNotes.latwX': 'X{x}: entfernt bei einem Original-TH-DR ≥ {x}',
  'game.counterNotes.heatToKill': 'HEAT To Kill {tk}',
  'game.counterNotes.noBackblast': 'Kein Backblast: feuert ohne Malus aus einem Gebäude',
  'game.counterNotes.backblast':
    'Backblast aus einem Gebäude: +2 To Hit oder ein 1-FP-Angriff auf das Hexfeld',
  'game.counterNotes.swX': 'X{x}: entfernt, wenn sie ausfällt',
  'game.counterNotes.gun': '{caliber}mm-{type}-Gun',
  'game.counterNotes.gunBarrel': '{caliber}mm-({barrel})-{type}-Gun',
  'game.counterNotes.gunIfe': 'IFE {ife} FP (feuert auf der IFT wie ein MG)',
  'game.counterNotes.noHe': 'kein HE (nur AP)',
  'game.counterNotes.noAp': 'kein AP',
  'game.counterNotes.noIntensive': 'kein Intensive Fire',
  'game.counterNotes.manhandling': 'M{m} Manhandling',
  'game.counterNotes.mount360': '360°-Lafette',
  'game.counterNotes.nonTurreted': 'ohne Turm',
  'game.counterNotes.qsu': 'Quick Set Up',
  'game.counterNotes.limbered': 'kann sich nicht bewegen (aufgeprotzt)',
  'game.counterNotes.gunSmall': 'kleines Ziel',
  'game.counterNotes.gunLarge': 'großes Ziel',
  'game.counterNotes.gunshield': 'Gunshield',
  'game.counterNotes.unknown':
    'ein verdeckter feindlicher Stapel: seine Spielsteine können nicht eingesehen werden ({rule})',
  'game.counterNotes.morale': 'Moral {morale}',
  'game.counterNotes.leadership': '{drm} Leadership-DRM',
  'game.counterNotes.selfRallies': 'sammelt sich selbst',
  'game.counterNotes.brokenMorale': 'gebrochene Moral {morale}',
  'game.counterNotes.elrReplacement': 'ELR-Ersatz {unit}',
  'game.counterNotes.moraleBroken': 'Moral {morale} ({broken} gebrochen)',
  'game.counterNotes.assaultFire': 'Assault Fire (unterstrichene FP)',
  'game.counterNotes.smokeExponent': 'Smoke Exponent {smoke}',
  'game.counterNotes.selfRalliesBoxed': 'sammelt sich selbst (umrahmte Moral)',
  'game.counterNotes.elrExempt': 'kein ELR-Ersatz (unterstrichene Moral)',
  'game.counterNotes.reducesTo': 'wird reduziert zu {unit}',
  'game.counterNotes.turretFast': 'Schneller Turm',
  'game.counterNotes.turretSlow': 'Langsamer Turm',
  'game.counterNotes.turretRestricted': 'Eingeschränkter langsamer Turm',
  'game.counterNotes.turretOneMan': 'Ein-Mann-Turm',
  'game.counterNotes.turretNone': 'ohne Turm (MA im Bug)',
  'game.counterNotes.sizeVeryLarge': 'sehr großes Ziel (-2 To Hit)',
  'game.counterNotes.sizeLarge': 'großes Ziel (-1 To Hit)',
  'game.counterNotes.sizeSmall': 'kleines Ziel (+1 To Hit)',
  'game.counterNotes.sizeVerySmall': 'sehr kleines Ziel (+2 To Hit)',
  'game.counterNotes.groundPressureLow': 'niedriger Bodendruck',
  'game.counterNotes.groundPressureHigh': 'hoher Bodendruck',
  'game.counterNotes.tracked': 'Vollketten-AFV',
  'game.counterNotes.armoredCar': 'Panzerwagen',
  'game.counterNotes.mp': '{mp} MP',
  'game.counterNotes.mpRed': '{mp} MP (rot: Mechanical-Reliability-DR bei jedem Anfahren)',
  'game.counterNotes.mpRedStall':
    '{mp} MP (rot: Mechanical-Reliability-DR bei jedem Anfahren, würgt bei 11 ab)',
  'game.counterNotes.armor': 'Panzerung vorn {front} / Seite {side} / Heck {rear}',
  'game.counterNotes.armorTurret':
    'Panzerung vorn {front} / Seite {side} / Heck {rear} (Turm {turretFront} / {turretSide} / {turretRear})',
  'game.counterNotes.mainArmament': 'Hauptbewaffnung {gun}',
  'game.counterNotes.mainArmamentRof': 'Hauptbewaffnung {gun}, ROF {rof}',
  'game.counterNotes.ife': 'IFE {ife} FP',
  'game.counterNotes.bmg': 'BMG {fp}',
  'game.counterNotes.bmgFixed': 'BMG {fp} (fest eingebaut)',
  'game.counterNotes.cmg': 'CMG {fp}',
  'game.counterNotes.aamg': 'AAMG {fp}',
  'game.counterNotes.rmg': 'RMG {fp}',
  'game.counterNotes.rmgClock': 'RMG {fp} ({clock}:00 von der MA)',
  'game.counterNotes.machineGuns': 'Maschinengewehre {mgs}',
  'game.counterNotes.smokeDispenser': 'Nebelwerfer {dispenser}',
  'game.counterNotes.openTopped': 'Open-Topped',
  'game.counterNotes.crewMorale': 'Moral der Crew {morale}',
  'game.counterNotes.ce': 'CE +{drm} DRM',
  'game.ccWithdrawal.forced': 'Im Handgemenge gebrochen: muss den Rückzug versuchen (ASLRB A11.16)',
  'game.ccWithdrawal.keeps': 'behält {sw}',
  'game.ccWithdrawal.keepsNone': 'behält keine SW',
  'game.ccWithdrawal.infiltration':
    'Original {dr}: Infiltration (A11.22). {side} dürfen {units} sofort zurückziehen, vor jedem anderen Angriff: ziehe eine in die Rückzugszone und klicke dann ihre Location auf der Karte; oder bleib.',
  'game.ccWithdrawal.endOfCc': 'Ende des Nahkampfs: {parts}.',
  'game.ccWithdrawal.must':
    '{units} müssen sich jetzt zurückziehen (A11.2): in der Rückzugszone anklicken, dann die Location auf der Karte',
  'game.ccWithdrawal.mustBroken':
    '{units} müssen sich jetzt zurückziehen (A11.16): in der Rückzugszone anklicken, dann die Location auf der Karte',
  'game.ccWithdrawal.ambusher':
    'der Ambush-Leger darf sich vor dem Handgemenge zurückziehen (A11.41): {units}',
  'game.ccWithdrawal.street':
    'Street Fighters dürfen in die Location zurückkehren, aus der sie kamen (A11.8): {units}',
  'game.ccWithdrawal.cx': 'CX',
  'game.ccWithdrawal.level': 'Ebene {level}',
  'game.ccWithdrawal.levelCx': 'Ebene {level} CX',
  'game.ccWithdrawal.markWithdraw': 'Rückzug',
  'game.ccWithdrawal.markWithdrawParts': 'Rückzug · {parts}',
  'game.ccWithdrawal.markReturn': 'Rückkehr',
  'game.ccWithdrawal.markReturnParts': 'Rückkehr · {parts}',
  'game.ccWithdrawal.hoverWithdraw':
    '{who} hierher zurückziehen, {to}: {why}. Klicken zum Zurückziehen.',
  'game.ccWithdrawal.hoverWithdrawCx':
    '{who} hierher zurückziehen, {to} (wird CX, A4.72): {why}. Klicken zum Zurückziehen.',
  'game.ccWithdrawal.hoverReturn':
    '{who} hierher zurückkehren lassen, {to}: zurück in die Location, aus der es kam (ASLRB A11.8). Klicken zum Zurückkehren.',
  'game.ccWithdrawal.hoverReturnCx':
    '{who} hierher zurückkehren lassen, {to} (wird CX, A4.72): zurück in die Location, aus der es kam (ASLRB A11.8). Klicken zum Zurückkehren.',
  'game.ccWithdrawal.whyInfiltration': 'Infiltration (ASLRB A11.22)',
  'game.ccWithdrawal.whyAmbush': 'Rückzug nach Ambush (ASLRB A11.41)',
  'game.ccWithdrawal.whyMelee': 'Rückzug aus dem Handgemenge (ASLRB A11.2, A11.21)',
  'game.twins.with': '{unit} mit {sw}',
  'game.twins.noSw': '{unit}, ohne SW',
  'game.twins.withNth': '{unit} mit {sw} ({nth})',
  'game.twins.nthOnly': '{unit} ({nth})',
  'game.twins.first': '1.',
  'game.twins.second': '2.',
  'game.twins.third': '3.',
  'game.twins.nth': '{n}.',
  'game.commissar.makeAgain': 'Wieder {was} machen',
  'game.commissar.makeAgainHint':
    'Behält den {was}-Leader: der Tausch zum {now}-Kommissar wird zurückgenommen (ASLRB A25.22)',
  'game.commissar.make': 'Zum {now}-Kommissar machen',
  'game.commissar.makeHint':
    'Der {was} wird beim Bestätigen der Aufstellung ein {now}-Kommissar: testet zuerst, +1 Moral für die Infanterie bei ihm, dort kein DRM eines anderen Leaders, sammelt sie ohne DM und mit Ersatz bei Misserfolg (ASLRB A25.22-A25.222)',
  'game.commissar.selfRally': '{name} selbst sammeln (Pflicht)',
  'game.commissar.selfRallyHint':
    'Ein gebrochener Kommissar muss immer versuchen, sich selbst zu sammeln, auch mit einem anderen Leader: wird am Ende deiner RPh gewürfelt, falls nicht ausgeführt (ASLRB A25.221); keine DM-Immunität und kein Ersatz für seinen eigenen Wurf',
  'game.commissar.rallyAll': 'Alle sammeln (Kommissar {name})',
  'game.commissar.rallyAllHint': {
    one: 'Pflicht: wird am Ende deiner RPh gewürfelt, falls nicht ausgeführt. {count} gebrochene Einheit hier, jede mit eigenem DR, ohne DM; eine, die scheitert, wird durch die nächstniedrigere Einheit ersetzt, sonst reduziert oder eliminiert (ASLRB A25.222)',
    other:
      'Pflicht: wird am Ende deiner RPh gewürfelt, falls nicht ausgeführt. {count} gebrochene Einheiten hier, jede mit eigenem DR, ohne DM; eine, die scheitert, wird durch die nächstniedrigere Einheit ersetzt, sonst reduziert oder eliminiert (ASLRB A25.222)',
  },
  'game.commissar.dutySelfRally':
    '{name} (Kommissar) muss sich selbst sammeln: wird am Ende deiner RPh gewürfelt, falls nicht ausgeführt (ASLRB A25.221)',
  'game.commissar.dutyRallyAll': {
    one: '{name} (Kommissar) muss {count} gebrochene Einheit seiner Location sammeln ("Alle sammeln"): wird am Ende deiner RPh gewürfelt, falls nicht ausgeführt, ohne DM (ASLRB A25.222)',
    other:
      '{name} (Kommissar) muss {count} gebrochene Einheiten seiner Location sammeln ("Alle sammeln"): wird am Ende deiner RPh gewürfelt, falls nicht ausgeführt, ohne DM (ASLRB A25.222)',
  },
  'game.commissar.card':
    'Kommissar: testet zuerst; kein Leader-Loss-Test für ihn, sein Verlust lässt alle hier testen; +1 Moral für die Infanterie bei ihm; hier kein DRM eines anderen Leaders auf die Moral; muss sie sammeln (ASLRB A25.221, A25.222)',
  'game.commissar.cardMorale': 'Moral {morale} (+1 Kommissar: {name} in dieser Location)',
  'game.grenades.smoke': 'Smoke…',
  'game.grenades.wp': 'WP…',
  'game.grenades.smokeBy': 'Smoke… · {unit} dr ≤ {need}',
  'game.grenades.wpBy': 'WP… · {unit} dr ≤ {need}',
  'game.grenades.allPlanned':
    'Jede Einheit, die werfen darf, hat einen Wurf geplant: WERFEN auf der Karte würfelt sie',
  'game.grenades.triedEvery': 'Smoke wurde in dieser MPh bereits von jeder Einheit versucht',
  'game.grenades.triedThis': 'Smoke wurde in dieser MPh bereits von dieser Einheit versucht',
  'game.grenades.adding': 'Fügt den {count} geplanten einen Wurf hinzu: {hint}',
  'game.grenades.throwsSmoke': '{unit} wirft (Smoke Exponent {exponent})',
  'game.grenades.throwsWp': '{unit} wirft (WP-Exponent {exponent})',
  'game.grenades.grenades': 'Granaten',
  'game.grenades.skHint':
    '{who}: 1 MF in dieses Hexfeld oder 2 MF daneben, vom ganzen sich bewegenden Stapel ausgegeben, der dann beschossen werden darf. Dann klicke ein bernsteinfarbenes Hexfeld',
  'game.grenades.skHintMore':
    '{who}: 1 MF in dieses Hexfeld oder 2 MF daneben, vom ganzen sich bewegenden Stapel ausgegeben, der dann beschossen werden darf. Dann klicke ein bernsteinfarbenes Hexfeld; andere Einheiten dürfen für dieselben MF werfen (ASLRB A4.2)',
  'game.grenades.smokeHint':
    '{who}: 1 MF in die eigene Location des Stapels, 2 MF in jede andere dieses oder des nächsten Hexfelds, vom ganzen sich bewegenden Stapel ausgegeben, der dann beschossen werden darf; ein +2-SMOKE-Spielstein, zwei Ebenen hoch (ASLRB A24.1, A24.4). Dann klicke ein bernsteinfarbenes Hexfeld',
  'game.grenades.smokeHintMore':
    '{who}: 1 MF in die eigene Location des Stapels, 2 MF in jede andere dieses oder des nächsten Hexfelds, vom ganzen sich bewegenden Stapel ausgegeben, der dann beschossen werden darf; ein +2-SMOKE-Spielstein, zwei Ebenen hoch (ASLRB A24.1, A24.4). Dann klicke ein bernsteinfarbenes Hexfeld; andere Einheiten dürfen für dieselben MF werfen (ASLRB A4.2)',
  'game.grenades.wpHint':
    '{who}: 1 MF in die eigene Location des Stapels, 2 MF in jede andere dieses oder des nächsten Hexfelds, vom ganzen sich bewegenden Stapel ausgegeben, der dann beschossen werden darf; ein +1-WP-Spielstein, vier Ebenen hoch; jede Einheit in dieser Location, Freund oder Feind, macht einen NMC mit ihrer TEM als negativem DRM (ASLRB A24.3, A24.31). Dann klicke ein bernsteinfarbenes Hexfeld',
  'game.grenades.wpHintMore':
    '{who}: 1 MF in die eigene Location des Stapels, 2 MF in jede andere dieses oder des nächsten Hexfelds, vom ganzen sich bewegenden Stapel ausgegeben, der dann beschossen werden darf; ein +1-WP-Spielstein, vier Ebenen hoch; jede Einheit in dieser Location, Freund oder Feind, macht einen NMC mit ihrer TEM als negativem DRM (ASLRB A24.3, A24.31). Dann klicke ein bernsteinfarbenes Hexfeld; andere Einheiten dürfen für dieselben MF werfen (ASLRB A4.2)',
  'game.grenades.throwSmoke': '{unit} → {loc} Smoke dr ≤ {need}',
  'game.grenades.throwWp': '{unit} → {loc} WP dr ≤ {need}',
  'game.lastSeen.when': 'Zug {turn}, {side} {phase}',
  'game.lastSeen.uninspected':
    'Außerhalb der LOS deiner Bodeneinheiten in Good Order: nicht einsehbar (A12.16)',
  'game.cz58Entries.stackHere':
    'Ein ⅝"-Attrappenstapel nimmt kein weiteres "?" und keine Einheit unter sich in seiner Location auf: dieses Hexfeld hat bereits einen "?"-Stapel (ASLRB A12.11)',
  'game.cz58Entries.notEnough':
    'Nicht genug "?" übrig: die OB gibt {total}, und ein Attrappenstapel braucht zwei (A12.1 Fußnote 18)',
  'game.cz58Entries.addVehicle':
    'Einen ⅝"-Attrappenstapel (2 "?") als Fahrzeug hinzufügen ({left} von {total} "?" übrig)',
  'game.cz58Entries.addGun':
    'Einen ⅝"-Attrappenstapel (2 "?") als Emplaced Gun hinzufügen ({left} von {total} "?" übrig)',
  'game.cz58Entries.addVehicleHint':
    'Zwei 5/8"-"?" ohne etwas darunter, die vorgeben, ein Fahrzeug zu sein: für den Feind wirkt es wie ein verdecktes Fahrzeug: ein 5/8"-"?" mit Schussfeld (ASLRB A12.11, A12.2); die Behauptung wird nie gezeigt',
  'game.cz58Entries.addGunHint':
    'Zwei 5/8"-"?" ohne etwas darunter, die vorgeben, eine Emplaced Gun zu sein: für den Feind wirkt es wie eine verdeckte Emplaced Gun, ohne Emplacement-TEM: ein 5/8"-"?" mit Schussfeld (ASLRB A12.11, A12.2); die Behauptung wird nie gezeigt',
  'game.cz58Entries.face': '⅝"-Attrappenstapel: ausrichten nach…',
  'game.cz58Entries.faceHint':
    'Schussfeld: {arc} · wähle eine Hexecke auf der Karte (Q&A zu ASLRB A2.9, A12.3 & C3.2)',
  'game.cz58Entries.claimVehicle': '⅝"-Attrappenstapel: stattdessen als Fahrzeug ausgeben',
  'game.cz58Entries.claimGun': '⅝"-Attrappenstapel: stattdessen als Emplaced Gun ausgeben',
  'game.cz58Entries.claimVehicleHint':
    'Er gibt sich jetzt als Emplaced Gun aus; für den Gegner wirkt er wie ein verdecktes Fahrzeug: ein 5/8" "?" mit Schussfeld (ASLRB A12.11, A12.2). Nur du kennst die Behauptung',
  'game.cz58Entries.claimGunHint':
    'Er gibt sich jetzt als Fahrzeug aus; für den Gegner wirkt er wie eine verdeckte Emplaced Gun, ohne Emplacement-TEM: ein 5/8" "?" mit Schussfeld (ASLRB A12.11, A12.2). Nur du kennst die Behauptung',
  'game.cz58Entries.more':
    'Ein ⅝" "?" zum Attrappenstapel hinzufügen ({left} von {total} "?" übrig)',
  'game.cz58Entries.noneLeft': 'Kein "?" mehr übrig: die OB gibt {total}',
  'game.cz58Entries.moreHint':
    'Ein höherer Stapel: der Gegner sieht seine Höhe, nie was darunter liegt (ASLRB A12.11)',
  'game.cz58Entries.less': 'Ein ⅝" "?" zurücknehmen',
  'game.cz58Entries.lessBoth':
    'Ein einzelnes "?" darf nicht allein stehen: beide gehen zurück (A12.1 Fußnote 18)',
  'game.cz58Entries.lessOne': 'Ein "?" zurück in den Vorrat',
  'game.cz58Entries.makeSmall': 'Dieses "?" zu ½" machen',
  'game.cz58Entries.makeBig': 'Dieses "?" zu ⅝" machen',
  'game.cz58Entries.bigByItself':
    'Dieses "?" ist von sich aus ⅝": der Stapel enthält eine Gun oder ein Fahrzeug, dessen Schussfeld es zeigt (ASLRB A12.2)',
  'game.cz58Entries.backToSmall': 'Zurück zu einem ½" "?"',
  'game.cz58Entries.makeBigHint':
    'Ein OB-"?" darf stattdessen ein ⅝"-Spielstein sein (ASLRB A12.2): der Gegner sieht ein ⅝" "?" mit Schussfeld, wie über einer Gun oder einem Fahrzeug; richte es auf der Karte aus',
  'game.cz58Entries.bigFace': '⅝" "?": ausrichten nach…',
  'game.cz58Entries.bigFaceHint':
    'Schussfeld: {arc} · wähle eine Hexecke auf der Karte; ein ⅝" "?" zeigt eines, was auch immer darunter liegt (ASLRB A12.2; Q&A zu A2.9, A12.3 & C3.2)',
  'game.cz58Entries.ne': 'NO',
  'game.cz58Entries.e': 'O',
  'game.cz58Entries.se': 'SO',
  'game.cz58Entries.sw': 'SW',
  'game.cz58Entries.w': 'W',
  'game.cz58Entries.nw': 'NW',
  'game.cz58Entries.bigArc': '⅝", Schussfeld {arc}',
  'game.cz58Entries.ownVehicle':
    '⅝"-Attrappenstapel, der sich als Fahrzeug ausgibt, Schussfeld {arc} (nur du kennst die Behauptung)',
  'game.cz58Entries.ownGun':
    '⅝"-Attrappenstapel, der sich als Emplaced Gun ausgibt, Schussfeld {arc} (nur du kennst die Behauptung)',
  'game.cz58Entries.concealNone': 'Verdecken (keine übrig)',
  'game.cz58Entries.conceal': 'Verdecken ({left} von {total} "?" übrig)',
  'game.cz58Entries.noneToPlace':
    'Kein "?" zu platzieren: die OB dieser Seite gibt keine (ASLRB A12.12)',
  'game.cz58Entries.skNoneToPlace': 'Keine "?"-Spielsteine: die OB dieser Seite gibt keine',
  'game.cz58Entries.noneLeftRule': 'Kein "?" mehr übrig: die OB gibt {total} (ASLRB A12.12)',
  'game.cz58Entries.skNoneLeft': 'Keine "?"-Spielsteine mehr übrig: die OB gibt {total}',
  'game.cz58Entries.skNotTerrain':
    'Kein Verdeckungsgelände (SK4 8.3): ein OB-"?"-Spielstein darf nur in Dschungel, Palmen, Kunai, Bambus, Hütten oder Gebäuden platziert werden',
  'game.cz58Entries.skCovers':
    'Ein Verdeckungsspielstein deckt diesen ganzen Stapel ab; Einheiten, die kein Gegner sehen kann, sind ohnehin verdeckt, sobald beide Seiten aufgestellt haben',
  'game.cz58Entries.notTerrain':
    'Kein Gelände, das auf der Terrain Chart rot aufgeführt ist: dort darf kein OB-"?" platziert werden (ASLRB A12.12); für ein Fahrzeug zählt ein Wald-Straßen- oder Obstgarten-Straßen-Hexfeld (A12.2)',
  'game.cz58Entries.coversVehicle':
    'Ein OB-"?" deckt diesen ganzen Stapel ab: ein ⅝" "?" mit dem VCA des Fahrzeugs; sein BU/CE-Status und TCA bleiben sein Geheimnis (ASLRB A12.12, A12.2)',
  'game.cz58Entries.covers': 'Ein OB-"?" deckt diesen ganzen Stapel ab (ASLRB A12.12)',
  'game.searchEntries.search': 'Durchsuchen… · 1 MF',
  'game.searchEntries.searchHint':
    'drm {drm} ({parts}). Der End-dr ist die Zahl der {n} zugänglichen Hexfelder, die du NICHT durchsuchen willst; {own} selbst wird immer durchsucht. Die Bewegung endet hier und der Stapel ist TI bis zum Ende des Spielerzugs (ASLRB A12.152)',
  'game.searchEntries.searchHintNoDrm':
    'Kein drm. Der End-dr ist die Zahl der {n} zugänglichen Hexfelder, die du NICHT durchsuchen willst; {own} selbst wird immer durchsucht. Die Bewegung endet hier und der Stapel ist TI bis zum Ende des Spielerzugs (ASLRB A12.152)',
  'game.searchEntries.confirm': {
    one: '✓ {count} Hex durchsuchen',
    other: '✓ {count} Hexe durchsuchen',
  },
  'game.searchEntries.leaveOutTitle':
    'Such-dr {dr} · auslassen {leaveOut} · gewählt {chosen}/{leaveOut}',
  'game.searchEntries.mopUpHintOpen':
    'Nicht kontrolliert: {ranges} (jedes innerhalb von 2 Hexfeldern). Die Einheit wird TI (kein Feuern, Bewegen oder Vorrücken in diesem Spielerzug); versteckte Einheiten im Gebäude werden unter "?" platziert, Attrappen entfernt; gesichert, wenn kein "?" übrig ist: Kontrolle über jede Location, gebrochene Einheiten kapitulieren (ASLRB A12.153)',
  'game.searchEntries.mopUpHintControlled':
    'Jede Boden-Location ist kontrolliert. Die Einheit wird TI (kein Feuern, Bewegen oder Vorrücken in diesem Spielerzug); versteckte Einheiten im Gebäude werden unter "?" platziert, Attrappen entfernt; gesichert, wenn kein "?" übrig ist: Kontrolle über jede Location, gebrochene Einheiten kapitulieren (ASLRB A12.153)',
  'game.searchEntries.mopUpWith': 'Säubern mit…',
  'game.searchEntries.mopUpWithHint':
    '{why}. Füge auf der Karte weitere MMC im Gebäude hinzu, bis jede Boden-Location, die du nicht kontrollierst, höchstens zwei Hexfelder von einer davon entfernt ist. {base}',
  'game.searchEntries.mopUp': '{building} säubern · TI',
  'game.searchEntries.noUnit': 'Keine Einheit gewählt',
  'game.searchEntries.guard':
    'Diese Einheit zur Wache des kapitulierenden {unit} machen (ASLRB A12.153 "units of the ATTACKER\'s choice inside that building", A20.5)',
  'game.searchEntries.guardFirst':
    'Meiste freie Wachkapazität. Diese Einheit zur Wache des kapitulierenden {unit} machen (ASLRB A12.153 "units of the ATTACKER\'s choice inside that building", A20.5)',
  'game.searchEntries.guardUnknown':
    'Diese Einheit zur Wache der kapitulierenden Einheit machen (ASLRB A12.153 "units of the ATTACKER\'s choice inside that building", A20.5)',
  'game.searchEntries.guardFirstUnknown':
    'Meiste freie Wachkapazität. Diese Einheit zur Wache der kapitulierenden Einheit machen (ASLRB A12.153 "units of the ATTACKER\'s choice inside that building", A20.5)',
  'game.searchEntries.nothingFound': 'NICHTS GEFUNDEN',
  'game.searchEntries.shown': '{units} AUFGEDECKT',
  'game.searchEntries.dummiesRemoved': 'ATTRAPPEN ENTFERNT',
  'game.searchEntries.minefield': 'MINENFELD',
  'game.searchEntries.dummyMinefield': 'ATTRAPPEN-MINENFELD',
  'game.searchEntries.fortified': 'BEFESTIGT',
  'game.searchEntries.secured': 'GESICHERT',
  'game.searchEntries.notSecured': 'NICHT GESICHERT: EIN "?" BLEIBT',
  'game.searchEntries.hiddenPlaced': 'VERSTECKTE EINHEITEN UNTER "?"',
  'game.locationTasks.blaze': 'Ein Großbrand kann nicht gelöscht werden (ASLRB B25.7)',
  'game.locationTasks.flameBeforeMove':
    'Eine Flamme wird bekämpft, bevor sich irgendein Stapel bewegt (ASLRB B24.72)',
  'game.locationTasks.flameNeedsMmc':
    'Erfordert hier eine nicht gepinnte MMC in Good Order, die in diesem Spielerzug weder bewegt noch gefeuert hat (ASLRB B24.72)',
  'game.locationTasks.fightFire': 'Feuer bekämpfen…{where}',
  'game.locationTasks.fightFireHint':
    'Ein Räumungs-DR für jede beteiligte Einheit: ≤ 2 löscht die Flamme, 3–6 hemmt sie in diesem Spielerzug; die Einheiten sind TI (ASLRB B24.72)',
  'game.locationTasks.minesBeforeMove':
    'Minenräumung wird erklärt, bevor sich irgendein Stapel bewegt (oder durch Betreten mit allen MF: klicke während der Bewegung auf das Hexfeld) (ASLRB B24.74)',
  'game.locationTasks.minesOwnMph':
    'Minenfelder werden in deiner eigenen MPh geräumt (ASLRB B24.74)',
  'game.locationTasks.rubbleOwnMph': 'Trümmer werden in deiner eigenen MPh geräumt (ASLRB B24.71)',
  'game.locationTasks.clearanceBeforeMove':
    'Räumung wird erklärt, bevor sich irgendein Stapel bewegt (ASLRB B24.73, B24.76)',
  'game.locationTasks.notYourPhase': 'Nicht deine Räumungsphase',
  'game.locationTasks.clearanceNeedsMmc':
    'Erfordert hier eine nicht gepinnte MMC in Good Order, die in diesem Spielerzug weder bewegt noch gefeuert hat (ASLRB B24.7)',
  'game.locationTasks.clearWire': 'Stacheldraht räumen…',
  'game.locationTasks.clearRubble': 'Trümmer räumen (Trail Break)…',
  'game.locationTasks.clearMines': 'Minenfeld räumen (Trail Break)…',
  'game.locationTasks.clearSetDc': 'Gelegte DC räumen{where}…',
  'game.locationTasks.removeRoadblock': 'Straßensperre entfernen ({hexsides})…',
  'game.locationTasks.setDcHint':
    'Räumung der gelegten DC in {loc}: nicht gepinnte Infanterie in Good Order hier, die in diesem Spielerzug weder bewegt noch gefeuert hat; ein End-DR ≤ 2 am Ende der CCPh entfernt sie (-1 je beteiligtem Held); jede angehakte Einheit ist für den Spielerzug TI (A4.8); jede Seite darf eine ihr bekannte gelegte DC räumen (ASLRB B24.75, A23.72)',
  'game.locationTasks.minesHint':
    'Keine MF, also kein First Fire; TI; ein End-DR ≤ 2 am Ende der CCPh platziert einen Trail Break über zwei Hexseiten deiner Wahl; eine Original-12 (11–12 bei Unerfahrenen) reduziert die Räumenden als Verlust (ASLRB B24.74)',
  'game.locationTasks.rubbleHint':
    'Verbraucht alle MF im Hexfeld als Hazardous Movement (-2 auf Angriffe gegen sie, kein FFMO/FFNAM); ein End-DR ≤ 2 am Ende der CCPh platziert einen Trail Break über zwei Hexseiten deiner Wahl (ASLRB B24.71)',
  'game.locationTasks.clearanceHint':
    'End-DR ≤ 2 am Ende der CCPh; jede angehakte Einheit ist für den Spielerzug TI (A4.8) (ASLRB {rule})',
  'game.locationTasks.roadblockHint':
    'End-DR ≤ 2 am Ende der CCPh; jede angehakte Einheit ist für den Spielerzug TI (A4.8); Hazardous Movement: -2 auf Angriffe gegen sie, kein FFMO/FFNAM (A4.62) (ASLRB {rule})',
  'game.endPhaseGuard.commissarSelfRally': {
    one: '{count} gebrochener Kommissar muss sich selbst sammeln (ASLRB A25.221). Das ist nicht freiwillig: das Beenden der Rally Phase würfelt jetzt für ihn.',
    other:
      '{count} gebrochene Kommissare müssen sich selbst sammeln (ASLRB A25.221). Das ist nicht freiwillig: das Beenden der Rally Phase würfelt jetzt für sie.',
  },
  'game.endPhaseGuard.commissarRallyAll': {
    one: 'Ein Kommissar muss {count} gebrochene Einheit seiner Location sammeln ("Alle sammeln", ASLRB A25.222). Das ist nicht freiwillig: das Beenden der Rally Phase würfelt jetzt für sie, ohne DM; wer scheitert, wird ersetzt, reduziert oder eliminiert.',
    other:
      'Ein Kommissar muss {count} gebrochene Einheiten seiner Location sammeln ("Alle sammeln", ASLRB A25.222). Das ist nicht freiwillig: das Beenden der Rally Phase würfelt jetzt für sie, ohne DM; wer scheitert, wird ersetzt, reduziert oder eliminiert.',
  },
  'game.endPhaseGuard.notRallied': {
    one: '{count} gebrochene Einheit hat in diesem Zug noch keinen Sammelversuch gemacht. Ein Sammelversuch ist freiwillig ({rule}), aber eine gebrochen bleibende Einheit kann weder feuern, sich bewegen noch vorrücken und muss vom Gegner weg flüchten.',
    other:
      '{count} gebrochene Einheiten haben in diesem Zug noch keinen Sammelversuch gemacht. Ein Sammelversuch ist freiwillig ({rule}), aber eine gebrochen bleibende Einheit kann weder feuern, sich bewegen noch vorrücken und muss vom Gegner weg flüchten.',
  },
  'game.endPhaseGuard.keepDm': {
    one: '{count} gebrochene Einheit behält ihren DM-Spielstein. Außerhalb von Wald und Gebäuden darf eine gebrochene Einheit DM behalten ({rule}), sie darf also in der Rout Phase dieses Zuges noch flüchten, aber ihr nächster Sammelversuch erfolgt mit +4. Um ihn zu entfernen, klicke mit der rechten Maustaste auf das Hexfeld der Einheit und wähle "DM entfernen" (auch im eigenen Menü der Einheit im Stapel).',
    other:
      '{count} gebrochene Einheiten behalten ihren DM-Spielstein. Außerhalb von Wald und Gebäuden darf eine gebrochene Einheit DM behalten ({rule}), sie darf also in der Rout Phase dieses Zuges noch flüchten, aber ihr nächster Sammelversuch erfolgt mit +4. Um ihn zu entfernen, klicke mit der rechten Maustaste auf das Hexfeld einer von ihnen und wähle "DM entfernen" (auch im eigenen Menü der Einheit im Stapel).',
  },
  'game.endPhaseGuard.endRphRoll': 'Rally Phase beenden und für sie würfeln?',
  'game.endPhaseGuard.endRph': 'Rally Phase trotzdem beenden?',
  'game.endPhaseGuard.commissarTitle': 'Ein Kommissar muss sammeln',
  'game.endPhaseGuard.rallyDmTitle':
    'Gebrochene Einheiten könnten sich noch sammeln, und einige behalten DM',
  'game.endPhaseGuard.rallyTitle': 'Gebrochene Einheiten könnten sich noch sammeln',
  'game.endPhaseGuard.dmTitle': {
    one: 'Gebrochene Einheit behält ihren DM',
    other: 'Gebrochene Einheiten behalten ihren DM',
  },
  'game.endPhaseGuard.offBoardMph': {
    one: '{count} Verstärkung ist noch außerhalb des Spielplans. Sie kann noch in der Advance Phase eintreten, aber nur ein Hexfeld tief, und jede Einheit, die bis zum Ende dieses Zuges nicht eingetreten ist, wird eliminiert ({rule}).',
    other:
      '{count} Verstärkungen sind noch außerhalb des Spielplans. Sie können noch in der Advance Phase eintreten, aber nur ein Hexfeld tief, und jede Einheit, die bis zum Ende dieses Zuges nicht eingetreten ist, wird eliminiert ({rule}).',
  },
  'game.endPhaseGuard.offBoardLater': {
    one: '{count} Verstärkung ist noch außerhalb des Spielplans. Das Szenario lässt sie in diesem oder einem späteren Zug eintreten, sie darf also außerhalb warten.',
    other:
      '{count} Verstärkungen sind noch außerhalb des Spielplans. Das Szenario lässt sie in diesem oder einem späteren Zug eintreten, sie dürfen also außerhalb warten.',
  },
  'game.endPhaseGuard.notMoved': {
    one: '{count} Einheit auf der Karte hat sich nicht bewegt.',
    other: '{count} Einheiten auf der Karte haben sich nicht bewegt.',
  },
  'game.endPhaseGuard.motion': {
    one: '{count} Fahrzeug in Motion muss in dieser Phase MP verbrauchen, und sei es nur zum Anhalten ({rule}).',
    other:
      '{count} Fahrzeuge in Motion müssen in dieser Phase MP verbrauchen, und sei es nur zum Anhalten ({rule}).',
  },
  'game.endPhaseGuard.endMph': 'Movement Phase trotzdem beenden?',
  'game.endPhaseGuard.notEnteredTitle': 'Verstärkungen sind nicht eingetreten',
  'game.endPhaseGuard.notMovedTitle': 'Einheiten haben sich nicht bewegt',
  'game.endPhaseGuard.oppTitle': 'Für Gelegenheitsfeuer bestimmte Einheiten haben nicht gefeuert',
  'game.endPhaseGuard.oppNotFired': {
    one: '{count} für Gelegenheitsfeuer bestimmte Einheit oder Waffe hat nicht gefeuert. Die Gelegenheit verfällt: jeder Bounding-Fire-Spielstein wird am Ende der AFPh entfernt (ASLRB A3.5, A7.25).',
    other:
      '{count} für Gelegenheitsfeuer bestimmte Einheiten oder Waffen haben nicht gefeuert. Die Gelegenheit verfällt: jeder Bounding-Fire-Spielstein wird am Ende der AFPh entfernt (ASLRB A3.5, A7.25).',
  },
  'game.endPhaseGuard.endAfph': 'Advancing Fire Phase trotzdem beenden?',
  'game.endPhaseGuard.eliminatedTitle': 'Verstärkungen werden eliminiert',
  'game.endPhaseGuard.offBoardAph': {
    one: '{count} Verstärkung ist noch außerhalb des Spielplans. Dies ist die letzte Phase, in der sie eintreten kann: eine Einheit, die bis zum Ende der Advance Phase ihres Eintrittszuges nicht eingetreten ist, wird eliminiert ({rule}).',
    other:
      '{count} Verstärkungen sind noch außerhalb des Spielplans. Dies ist die letzte Phase, in der sie eintreten können: eine Einheit, die bis zum Ende der Advance Phase ihres Eintrittszuges nicht eingetreten ist, wird eliminiert ({rule}).',
  },
  'game.endPhaseGuard.endAphLose': 'Advance Phase beenden und sie verlieren?',
  'game.endPhaseGuard.noAdvanceTitle': 'Keine Einheit ist vorgerückt',
  'game.endPhaseGuard.couldAdvance': {
    one: '{count} Einheit könnte noch ein Hexfeld vorrücken ({rule}), und in dieser Phase ist keine vorgerückt. Vorrücken ist freiwillig, aber der einzige Weg in den Nahkampf in diesem Zug.',
    other:
      '{count} Einheiten könnten noch ein Hexfeld vorrücken ({rule}), und in dieser Phase ist keine vorgerückt. Vorrücken ist freiwillig, aber der einzige Weg in den Nahkampf in diesem Zug.',
  },
  'game.endPhaseGuard.endAphNoAdvance': 'Advance Phase ohne Vorrücken beenden?',
  'game.session.restoreFailed':
    'Die gespeicherte Partie konnte nicht wiederhergestellt werden: {error}',
  'game.session.replayFailed':
    'Die aufgezeichnete Partie lässt sich mit den aktuellen Regeln nicht nachspielen: {error}',
  'game.session.noDecision': 'Keine Entscheidung ausstehend',
  'game.session.engineError': 'Engine-Fehler: {error}',
  'game.session.watching': 'Du siehst dieser Partie zu',
  'game.session.over': 'Die Partie ist vorbei',
  'game.session.waiting': 'Warte auf den anderen Spieler',
  'game.session.loading': 'Die Stellung wird noch geladen',
  'game.session.noView': 'Diese Partie hat keine Ansicht für dich.',
  'game.logEntries.noModifiers': 'keine Modifikatoren',
  'game.logEntries.rowAfter': 'Danach',
  'game.logEntries.rowCheck': 'Test',
  'game.logEntries.rowMove': 'Bewegung',
  'game.logEntries.rowThen': 'Dann',
  'game.logEntries.rowCc': 'CC',
  'game.logEntries.rowEnd': 'Ende',
  'game.logEntries.rowNotes': 'Notizen',
  'game.logEntries.collapse': 'Einklappen',
  'game.logEntries.turn': 'Zug {turn}',
  'game.logEntries.showModifiersLos': 'Alle Modifikatoren zeigen, und die LOS auf der Karte',
  'game.logEntries.showModifiers': 'Alle Modifikatoren zeigen',
  'game.logEntries.hideLos': 'LOS ausblenden',
  'game.logEntries.showShotLos': 'Die LOS dieses Schusses auf der Karte zeigen',
  'game.logEntries.showInterdictionLos': 'Die Interdiction-LOS auf der Karte zeigen',
  'game.fireSelection.leaderFinal':
    'Ein mit Final Fire markierter Leader kann keine SW benutzen ({rule})',
  'game.fireSelection.destroyHintAsl':
    'Zerstöre sie, damit der Gegner sie nicht nutzen kann: das zählt als SW-Einsatz, ein Held verliert dann in dieser Phase seine eigene FP (ASLRB A9.73, A15.23)',
  'game.fireSelection.offboardNoFire':
    'Einheiten außerhalb des Spielplans dürfen nicht feuern: sie dürfen nichts tun außer sich in der MPh zu bewegen, bis sie die Karte betreten ({rule})',
  'game.fireSelection.notAdjacent':
    'Nicht neben der Feuergruppe: jedes feuernde Hexfeld muss an ein anderes mit einem Squad, HS oder einer Crew angrenzen ({rule}). Füge zuerst einen Stapel dazwischen hinzu',
  'game.heatOfBattle.hero': 'Held {numbers}',
  'game.heatOfBattle.woundedHero': 'verwundeter Held {numbers}',
  'game.heatOfBattle.hardenFanatic': 'Battle Hardening: Fanatic (A15.3, A10.8)',
  'game.heatOfBattle.harden': 'Battle Hardening: {from} → {to} (A15.3)',
  'game.heatOfBattle.fanaticHint':
    'Sie wird Fanatic (Moral +1, ASLRB A10.8) und sammelt sich, falls gebrochen oder gepinnt; kein höherer Status durch weiteres Battle Hardening (A15.3)',
  'game.heatOfBattle.exchanged':
    'Sie wird gegen eine ungebrochene, ungepinnte {to} gleicher Größe getauscht und behält ihren Feuer- und Bewegungsstatus (A15.3)',
  'game.heatOfBattle.exchangedLeader':
    'Er wird gegen einen ungebrochenen, ungepinnten {to} getauscht und behält seinen Feuer- und Bewegungsstatus (A15.3)',
  'game.heatOfBattle.refuse': 'Battle Hardening ablehnen (A15.3)',
  'game.heatOfBattle.refuseHint':
    'Battle Hardening kann abgelehnt werden: die Einheit bleibt, wie sie ist (ASLRB A15.3)',
  'game.heatOfBattle.hardenMark': 'Battle Hardening? · Rad',
  'game.heatOfBattle.directed': 'Angeleitet vom heldenhaften {leader}: {drm} (A7.531)',
  'game.heatOfBattle.directedHint':
    'Sein Leadership-DRM leitet die Feuergruppe in seiner Location an; dann gilt sein heldenhafter -1 nicht (ASLRB A15.21, A7.531)',
  'game.heatOfBattle.heroic': 'Heldenhafter {leader}: -1 (A15.24)',
  'game.heatOfBattle.heroicHint':
    'Er feuert seine eigene FP im Angriff mit und gibt ihm -1 für den Helden, wo auch immer die Feuergruppe ist; dann kein Leadership-DRM (ASLRB A15.21, A15.24)',
  'game.heatOfBattle.carried': 'Von {carrier} tragen lassen (5 PP, A17.2)',
  'game.heatOfBattle.carriedWho': '{wounded}: von {carrier} tragen lassen (5 PP, A17.2)',
  'game.heatOfBattle.carriedHint':
    '{carrier} trägt ihn für fünf PP: sie bewegen sich als ein Stapel mit dessen MF, seine Traglast fünf PP mehr (ein MF weniger je PP über seiner IPC); sein Leader-Bonus von 2 MF gilt weiterhin (ASLRB A17.2, A4.42)',
  'game.heatOfBattle.berserkLine':
    'Berserk: Moral 10, 8 MF; stürmt zu Beginn seiner MPh los (A15.4)',
  'game.heatOfBattle.heroLine': 'Held: -1 auf jeden Angriff, an dem er beteiligt ist (A15.24)',
  'game.heatOfBattle.heroicLine':
    'Held: -1 auf jeden Angriff, an dem er beteiligt ist (A15.24); er leitet mit seiner Leadership an oder feuert mit seinem Helden-DRM, nie beides (A15.21)',
  'game.heatOfBattle.carriedLine': 'getragen von {carrier} (A17.2)',
  'game.heatOfBattle.carryingLine': 'trägt den verwundeten {wounded}: 5 PP (A17.2)',
  'game.heatOfBattle.leadership': 'Leadership {leader} (A15.21)',
  'game.heatOfBattle.chipHeroicHint':
    'Sein heldenhafter -1 gilt für diesen Angriff statt seines Leadership-DRM (ASLRB A15.21, A15.24). Klicke, um stattdessen seine Leadership zu nutzen',
  'game.heatOfBattle.chipLeadershipHint':
    'Sein Leadership-DRM gilt für diesen Angriff. Klicke, um stattdessen seinen heldenhaften -1 zu nutzen: ein heldenhafter Leader darf beides nicht kombinieren (ASLRB A15.21, A15.24)',
  'game.prisoners.takes':
    '{guard}: nimmt {units} gefangen; Wachkapazität {used} von {capacity} US# (A20.51)',
  'game.prisoners.noRoom':
    '{guard}: kein Platz für einen von ihnen; Wachkapazität {used} von {capacity} US# (A20.51)',
  'game.prisoners.clickAccept': '{text}. Klicke, um die Kapitulation anzunehmen (A20.21).',
  'game.prisoners.enemy': 'Gegner',
  'game.prisoners.refuse': 'Ablehnen: kein Pardon (A20.3)',
  'game.prisoners.refuseHint':
    'Der Stapel wird eliminiert, und Einheiten von {enemy} werden sich dir nie wieder nach der RtPh-Methode ergeben, auch nicht wenn Disrupted (A20.3)',
  'game.prisoners.free': 'Als unbewaffnet freilassen: {unit}',
  'game.prisoners.freeHint':
    'Keine Wache hat Platz für sie: sie wird als unbewaffnete Einheit in ihrer Location freigelassen (A20.21, A20.51)',
  'game.prisoners.guard': 'Wache: {guard} · Platz {room} US#',
  'game.prisoners.guardAsNow': 'Wache: {guard} (wie jetzt) · Platz {room} US#',
  'game.prisoners.guardHint':
    '{guard} bewacht {units}: die Wahl des Fängers unter den dazu fähigen Einheiten (ASLRB A20.5)',
  'game.prisoners.rearm': 'Wiederbewaffnen als {as}',
  'game.prisoners.rearmAsNow': 'Wiederbewaffnen als {as} (wie jetzt)',
  'game.prisoners.rearmHint':
    'Ein Green- oder Conscript-Squad/HS ihrer Größe und Nationalität, nach Wahl des Besitzers (ASLRB A20.551)',
  'game.prisoners.transfer': '{prisoners} an {to} übergeben',
  'game.prisoners.transferHint':
    'Über einer anderen Einheit in der Location, wie eine SW (A20.5, A4.431); es kostet keine der Einheiten ihre RPh-/APh-Aktion',
  'game.prisoners.abandon': '{prisoners} zurücklassen',
  'game.prisoners.abandonHint':
    'Weiterhin Gefangener, solange eine gegnerische Einheit in seiner Location ist, weiterhin durch kein Pardon und Massaker geschützt (A20.5, A20.53)',
  'game.prisoners.combine': 'Zwei gefangene HS zu einem unbewaffneten Squad zusammenlegen',
  'game.prisoners.automatic': 'Automatisch (A20.51)',
  'game.prisoners.split': '{squad} in zwei HS teilen',
  'game.prisoners.deploy': '{guard} aufteilen (Wache: automatisch)',
  'game.prisoners.deployHint':
    'Ein ungebrochener Wach-Squad teilt sich jederzeit ohne NTC in HS auf (A20.5); die Gefangenen bleiben über dem ersten HS, solange er Platz hat',
  'game.prisoners.massacre': 'Gefangene massakrieren (A20.4) durch {unit}: {prisoners}',
  'game.prisoners.massacreHint':
    '{unit} eliminiert sie als SW-Einsatz; {enemy} ELR +1, kein Pardon gegen dich (A20.4, A20.3)',
  'game.prisoners.massacreTitle': 'Gefangene massakrieren?',
  'game.prisoners.massacreEliminates':
    '{unit} eliminiert {prisoners} (ASLRB A20.4), als SW-Einsatz in dieser Phase.',
  'game.prisoners.massacreElr':
    'Die ELR jeder Einheit von {enemy} steigt für den Rest des Szenarios um eins (höchstens 6).',
  'game.prisoners.massacreNoQuarter':
    'Kein Pardon: Einheiten von {enemy} werden sich dir nie nach der RtPh-Methode ergeben, auch nicht wenn Disrupted (A20.3).',
  'game.prisoners.guarded': 'Gefangener ({side}), bewacht von {guard} (A20.5)',
  'game.prisoners.abandoned': 'Gefangener ({side}), zurückgelassen (A20.53)',
  'game.prisoners.unarmed':
    'Unbewaffnet: (1) nur im CC; unerfahren; nie gebrochen, ein nicht bestandener MC ist Verlustreduzierung (A20.5, A20.54, A19.3)',
  'game.prisoners.was': 'War ein {unit}',
  'game.prisoners.escaping': 'Flieht in dieser CCPh (A20.55)',
  'game.prisoners.guardLine': 'Wache von {prisoners}: {us} von {capacity} US# (A20.51)',
  'game.prisoners.guardLineOver':
    'Wache von {prisoners}: {us} von {capacity} US# (A20.51); über der eigenen US#: nur CC, keine SW (A20.52)',
  'game.prisoners.noQuarter':
    '{side}: kein Pardon (ASLRB A20.3): Einheiten von {enemy} ergeben sich ihnen nie nach der RtPh-Methode',
  'game.prisoners.noQuarterMassacre':
    '{side}: kein Pardon (ASLRB A20.3): Einheiten von {enemy} ergeben sich ihnen nie nach der RtPh-Methode; nach einem Massaker ELR von {enemy} +1 (A20.4)',
  'game.prisoners.chooseGuardMark': 'Wache wählen · Rad',
  'game.prisoners.rearmMark': 'wiederbewaffnen als · Rad',
  'game.molotov.need': 'MOL-Test dr ≤ {need}',
  'game.molotov.needNotes': 'MOL-Test dr ≤ {need} ({notes})',
  'game.molotov.roleWithOwnFp': 'seine eigene FP feuert mit',
  'game.molotov.roleOwnFpLeftOut': 'der MOL allein, seine eigene FP ausgelassen (ASLRB A7.353)',
  'game.molotov.roleAlone': 'der MOL allein (ASLRB A22.611)',
  'game.molotov.throws':
    '{name} wirft: {need}; bei Bestehen +4 FP nach allen Modifikationen (ASLRB A22.611); {role}; ein farbiger dr 1 setzt eine Flamme in der Ziel-Location, ein farbiger Würfel 6 bricht den Werfer, macht seine FP und den MOL wirkungslos und setzt eine Flamme in seiner eigenen (ASLRB A22.6111)',
  'game.molotov.throwsAfv':
    '{name} wirft: {need}; bei Bestehen ist der DR des Angriffs der MOL-To-Kill-DR (ASLRB A22.612); {role}; ein farbiger dr 1 setzt eine Flamme in der Ziel-Location, ein farbiger Würfel 6 bricht den Werfer, macht seine FP und den MOL wirkungslos und setzt eine Flamme in seiner eigenen (ASLRB A22.6111)',
  'game.molotov.front': 'Front',
  'game.molotov.side': 'Seite',
  'game.molotov.rear': 'Heck',
  'game.molotov.tkSameHex': 'End-TK# {tk} ({why})',
  'game.molotov.tkFacing': 'End-TK# {tk} gegen seine Zielseite {facing} von diesem Hexfeld aus',
  'game.molotov.tkFacings':
    'End-TK# {tk} gegen seine Zielseite {hullFacing} (Wanne) oder {turretFacing} (Turm) von diesem Hexfeld aus',
  'game.molotov.tkHullTurret':
    'End-TK# {hull} bei Wannentreffer (Zielseite {hullFacing}), {turret} bei Turmtreffer (Zielseite {turretFacing}); Wanne oder Turm nach dem DR (ASLRB C3.9)',
  'game.molotov.ownHexRear': 'aus dem eigenen Hexfeld ein Hecktreffer, ASLRB A22.612',
  'game.molotov.noThrower':
    'Keine Einheit der Feuergruppe kann einen MOL werfen: ein MOL ist eine eingebaute SW einer Personnel-Einheit (ASLRB A22.61)',
  'game.molotov.unitWhy': '{unit}: {why}',
  'game.molotov.chooseThrower':
    'Wähle den Werfer auf der Karte: {throwers} (ASLRB A22.611); ein farbiger dr 1 setzt eine Flamme in der Ziel-Location, ein farbiger Würfel 6 bricht den Werfer, macht seine FP und den MOL wirkungslos und setzt eine Flamme in seiner eigenen (ASLRB A22.6111)',
  'game.molotov.throwerNeed': '{unit} dr ≤ {need}',
  'game.molotov.fire': 'Mit einem MOL feuern',
  'game.molotov.onlyAfvs':
    'Dort sind nur AFVs zu sehen: ein MOL greift ein AFV an, indem es vorab bestimmt wird, {entries} (ASLRB A22.612); der IFT-Angriff von "Mit einem MOL feuern" richtet sich gegen ungepanzerte Einheiten (A22.611)',
  'game.molotov.molAt': 'MOL auf {vehicle}',
  'game.molotov.molAtConcealed': 'MOL auf das 5/8" "?" (ein AFV, falls dort eines ist)',
  'game.molotov.concealedHint':
    'Das möglicherweise darunter liegende verdeckte AFV vorab bestimmen: der DR des Angriffs ist ein MOL-To-Kill-DR auf TK {tk} (+2 Open-Topped oder +1 CE, -2 in Bewegung, +1 gegen seine Heck-Zielseite, +1 von höher; ASLRB A22.612, C7.21, C7.22); ein Fahrzeug dort verliert sein "?"; ein Attrappenstapel wird entfernt.',
  'game.molotov.afvHint': 'MOL-To-Kill auf TK {tk} (ASLRB A22.612).',
  'game.molotov.afvHintFinal':
    '{final}: TK {tk}; ein DR des Angriffs darunter ergibt ein brennendes Wrack, gleich eliminiert (ASLRB A22.612, C7.5); sonst erleidet seine verwundbare Crew die Small-Arms-FP + 4 auf denselben DR und der Rest der Location die Small-Arms-FP.',
  'game.molotov.afvHintFinalMods':
    '{final}: TK {tk}, {mods}; ein DR des Angriffs darunter ergibt ein brennendes Wrack, gleich eliminiert (ASLRB A22.612, C7.5); sonst erleidet seine verwundbare Crew die Small-Arms-FP + 4 auf denselben DR und der Rest der Location die Small-Arms-FP.',
  'game.molotov.tagNoMol': '{unit} · KEIN MOL',
  'game.molotov.tagNeed': '{unit} · dr ≤ {need}',
  'game.molotov.cardPrisoner': 'MOL (eingebaute SW): ein Gefangener hat keinen (ASLRB A20.5)',
  'game.molotov.cardUnarmed':
    'MOL (eingebaute SW): eine unbewaffnete Einheit hat keinen (ASLRB A20.551)',
  'game.molotov.cardBroken':
    'MOL (eingebaute SW): keiner, solange gebrochen: nur eine Einheit in Good Order nutzt einen (ASLRB A22.61)',
  'game.molotov.cardMelee': 'MOL (eingebaute SW): keiner im Nahkampf (ASLRB A22.61)',
  'game.molotov.cardPinned': 'MOL (eingebaute SW): keiner, solange gepinnt (ASLRB A7.8)',
  'game.molotov.cardNeed': 'dr ≤ {need}',
  'game.molotov.cardCannotPass': 'nicht zu bestehen',
  'game.molotov.card':
    'MOL (eingebaute SW): MOL-Test {inf} gegen ein Nicht-AFV, {afv} gegen ein AFV ({fp} FP bei einem PBF/TPBF-Angriff, ASLRB A22.6, A22.611)',
  'game.molotov.cardUsed':
    'MOL (eingebaute SW): MOL-Test {inf} gegen ein Nicht-AFV, {afv} gegen ein AFV ({fp} FP bei einem PBF/TPBF-Angriff, ASLRB A22.6, A22.611); hat in dieser Phase seinen MOL-Test gemacht: keine andere SW (ASLRB A22.611)',
  'game.molotov.cardDff':
    'MOL (eingebaute SW): MOL-Test {inf} gegen ein Nicht-AFV, {afv} gegen ein AFV ({fp} FP bei einem PBF/TPBF-Angriff, ASLRB A22.6, A22.611); im Defensive First Fire getestet: kein MOL im Final Fire (ASLRB A22.611)',
  'game.molotov.cardUsedDff':
    'MOL (eingebaute SW): MOL-Test {inf} gegen ein Nicht-AFV, {afv} gegen ein AFV ({fp} FP bei einem PBF/TPBF-Angriff, ASLRB A22.6, A22.611); hat in dieser Phase seinen MOL-Test gemacht: keine andere SW (ASLRB A22.611); im Defensive First Fire getestet: kein MOL im Final Fire (ASLRB A22.611)',
  'game.molotov.detailMol': 'MOL TK {tk}',
  'game.molotov.detailMolMods': 'MOL TK {tk} {mods}',
  'game.molotov.detailFt': 'Flammenwerfer TK {tk}',
  'game.molotov.detailFtMods': 'Flammenwerfer TK {tk} {mods}',
  'game.molotov.detailMolFinal':
    '{weapon} = End-TK {final} · zerstört bei {final} oder weniger: darunter ein brennendes Wrack, gleich eliminiert (ASLRB A22.612, C7.5)',
  'game.molotov.detailMolFinalDrm':
    '{weapon} = End-TK {final} · DRM {drm} · zerstört bei {final} oder weniger: darunter ein brennendes Wrack, gleich eliminiert (ASLRB A22.612, C7.5)',
  'game.molotov.detailFtFinal':
    '{weapon} = End-TK {final} · zerstört bei {final} oder weniger (ASLRB C7.5)',
  'game.molotov.detailFtFinalDrm':
    '{weapon} = End-TK {final} · DRM {drm} · zerstört bei {final} oder weniger (ASLRB C7.5)',
  'game.molotov.kindle': 'Test-dr ≤ {check}, dann DR ≥ {kindle} · {chance}',
  'game.czWindowsModel.ownerStrip':
    'Ein gegnerisches "?" hat gehandelt, wo deine verdeckte oder versteckte Einheit es sieht',
  'game.czWindowsModel.ownerDeny': 'Der Gegner darf jetzt "?" gewinnen',
  'game.czWindowsModel.ownerChecks':
    'Dein "?"-Stapel wird außerhalb jeder gegnerischen LOS in Good Order angegriffen',
  'game.czWindowsModel.ownerPaatc':
    'Ein gegnerisches Fahrzeug betritt die Location deiner "?" oder versteckten Einheiten',
  'game.czWindowsModel.ownerWa': 'Ein Gegner beansprucht Wall Advantage gegen deinen "?"-Stapel',
  'game.czWindowsModel.ownerInterdict':
    'Gegnerische Einheiten flüchten in der LOS deiner "?"-Stapel oder von Orten, an denen du Einheiten verstecken kannst',
  'game.czWindowsModel.ownerSearchCasualty':
    'Der Gegner hat durchsucht oder gesäubert: du darfst einen Durchsuchungsverlust-dr machen',
  'game.czWindowsModel.ownerForceOut':
    'Deine verdeckten oder versteckten Einheiten sehen womöglich eine gegnerische versteckte Gun oder ein verdecktes Fahrzeug außerhalb von Verdeckungsgelände, oder ein verstecktes Fahrzeug an einer Straße',
  'game.czWindowsModel.ownerSniperForfeit':
    'Dein Scharfschützen-dr ist wirksam: greife an oder verzichte, um den Scharfschützen-Spielstein zu versetzen',
  'game.czWindowsModel.ownerSniperReveal':
    'Ein gegnerischer Scharfschütze wählt unter gleich weit entfernten Hexfeldern nach ihrer TEM: du darfst dort versteckte Befestigungen aufdecken',
  'game.czWindowsModel.ownerSniperCheck':
    'Der Angriff des gegnerischen Scharfschützen ist abgehandelt: deine zulässigen Einheiten hier dürfen einen Scharfschützentest machen (sie werden TI)',
  'game.czWindowsModel.waitingStrip':
    'Der Gegner darf ein "?" oder eine versteckte Einheit demaskieren, die dies sieht',
  'game.czWindowsModel.waitingDeny':
    'Der Gegner darf versteckte Einheiten aufgeben, um dir den "?"-Gewinn zu verwehren',
  'game.czWindowsModel.waitingChecks': 'Der Gegner erklärt die Tests des angegriffenen "?"-Stapels',
  'game.czWindowsModel.waitingPaatc':
    'Der Gegner darf hier Einheiten aufdecken oder einen PAATC machen',
  'game.czWindowsModel.waitingWa':
    'Der gegnerische "?"-Stapel: eine Einheit zeigen oder auf Wall Advantage verzichten',
  'game.czWindowsModel.waitingInterdict':
    'Die gegnerischen "?"-Stapel oder versteckten Einheiten dürfen sich demaskieren, um Interdiction auszuüben oder eine Umleitung zu erzwingen',
  'game.czWindowsModel.waitingSearchCasualty':
    'Der Gegner darf einen Durchsuchungsverlust-dr machen',
  'game.czWindowsModel.waitingForceOut':
    'Der Gegner darf ein "?" oder eine versteckte Einheit demaskieren, um deine versteckten oder verdeckten Einheiten aufzudecken',
  'game.czWindowsModel.waitingSniperForfeit':
    'Der gegnerische Scharfschützen-dr ist wirksam: der Gegner greift an oder verzichtet, um seinen Scharfschützen-Spielstein zu versetzen',
  'game.czWindowsModel.waitingSniperReveal':
    'Dein Scharfschütze vergleicht die TEM gleich weit entfernter Hexfelder: der Gegner darf dort versteckte Befestigungen aufdecken',
  'game.czWindowsModel.waitingSniperCheck':
    'Der Angriff deines Scharfschützen ist abgehandelt: der Gegner darf einen Scharfschützentest gegen deinen Scharfschützen machen',
  'game.czWindowsModel.spectatorSniperForfeit':
    'Der Scharfschützen-dr von {owner} ist wirksam: die Seite {owner} greift an oder verzichtet, um ihren Scharfschützen-Spielstein zu versetzen',
  'game.czWindowsModel.spectatorSniperReveal':
    'Der Scharfschütze von {enemy} vergleicht die TEM gleich weit entfernter Hexfelder: die Seite {owner} darf dort versteckte Befestigungen aufdecken',
  'game.czWindowsModel.spectatorSniperCheck':
    'Der Angriff des Scharfschützen von {enemy} ist abgehandelt: die Seite {owner} darf einen Scharfschützentest gegen ihn machen',
  'game.czWindowsModel.spectatorChoice': 'Die Wahl der Seite {owner} zu "?"',
  'game.czWindowsModel.waitingChoice': 'Feste Wartezeit für eine Wahl zu "?"',
  'game.czWindowsModel.ownerChoice': 'Eine Wahl zu deinem "?"',
  'game.czWindowsModel.barSideSniper':
    'Feste Wartezeit für die Scharfschützen-Wahl der Seite {side}',
  'game.czWindowsModel.barSide': 'Feste Wartezeit für die Wahl der Seite {side} zu "?"',
  'game.czWindowsModel.barMineSniper': 'Feste Wartezeit für deine Scharfschützen-Wahl',
  'game.czWindowsModel.barOtherSniper':
    'Feste Wartezeit für die Scharfschützen-Wahl der anderen Seite',
  'game.czWindowsModel.yes': 'JA',
  'game.czWindowsModel.no': 'NEIN',
  'game.czWindowsModel.checksTag': { one: '{count} TEST', other: '{count} TESTS' },
  'game.czWindowsModel.checksHint': {
    one: 'Würfle {count} Test gegen Moralwert 7; ein Attrappenstapel verschwindet beim ersten Misserfolg oder Pin (A12.14); ein echter Stapel würfelt für seine Einheiten',
    other:
      'Würfle {count} Tests gegen Moralwert 7; ein Attrappenstapel verschwindet beim ersten Misserfolg oder Pin (A12.14); ein echter Stapel würfelt für seine Einheiten',
  },
  'game.czWindowsModel.stripYes':
    'Kurz demaskieren: deine Einheit wird gezeigt, behält ihr "?", und das gegnerische "?" wird entfernt (A12.14)',
  'game.czWindowsModel.stripNo': 'Dein "?" behalten: der Gegner behält seins',
  'game.czWindowsModel.paatcYes':
    'Den Stapel und die versteckten Einheiten hier aufdecken, statt den PAATC zu machen (A12.41); wo nichts ihn machen müsste, passiert nichts',
  'game.czWindowsModel.paatcNo':
    'Den gemeinsamen PAATC machen (ein Attrappenstapel mit Moralwert 7); versteckte Einheiten, die bestehen, bleiben versteckt (A12.41, A12.3); wo nichts ihn machen müsste, wird nicht gewürfelt',
  'game.czWindowsModel.waYes':
    'Kurz eine echte Einheit (keine Attrappe) zeigen und Wall Advantage behalten (B9.324)',
  'game.czWindowsModel.waNo': 'Auf Wall Advantage verzichten (B9.324)',
  'game.czWindowsModel.forceOutYes':
    'Kurz demaskieren: eine deiner Einheiten, die eine gegnerische versteckte Gun außerhalb von Verdeckungsgelände, ein verdecktes Fahrzeug oder eine nicht Emplaced Gun außerhalb davon oder in Motion, oder ein verstecktes Fahrzeug an einer Wald-Straße oder Obstgarten-Straße sieht, wird gezeigt (sie behält ihr "?"; eine versteckte kommt unter ein "?") und der Gegner wird aufgedeckt (A12.14, A12.34, A12.2, A12.3)',
  'game.czWindowsModel.forceOutNo': 'Deine "?" und versteckten Einheiten so lassen, wie sie sind',
  'game.czWindowsModel.attackTag': 'ANGRIFF',
  'game.czWindowsModel.attackHint':
    'Den wirksamen dr nutzen: der Scharfschütze greift an (A14.2, A14.3)',
  'game.czWindowsModel.forfeitTag': 'VERZICHTEN · SCHARFSCHÜTZE VERSETZEN',
  'game.czWindowsModel.forfeitHint':
    'Auf diesen Angriff verzichten und den Scharfschützen-Spielstein versetzen, unter denselben Platzierungsbedingungen (A14.2)',
  'game.czWindowsModel.searchCasualtyYes':
    'Den Durchsuchungsverlust-dr würfeln: ein End-dr ≤ 1 reduziert eine durchsuchende Einheit als Verlust (A12.154); wo nichts dazu berechtigt, wird nicht gewürfelt',
  'game.czWindowsModel.searchCasualtyNo': 'Keinen Verlust-dr machen',
  'game.czWindowsModel.stayHiddenTag': 'VERSTECKT BLEIBEN',
  'game.czWindowsModel.denyTag': 'VERWEHREN',
  'game.czWindowsModel.stayHiddenHint': 'Doch versteckt bleiben',
  'game.czWindowsModel.denyHint':
    'HIP unter einem "?" aufgeben, um dem Gegner den "?"-Gewinn zu verwehren (A12.32)',
  'game.czWindowsModel.denyNoneTag': 'ALLE BLEIBEN VERSTECKT',
  'game.czWindowsModel.denyNoneHint':
    'Jede versteckte Einheit bleibt versteckt; der Gegner darf "?" gewinnen (A12.32)',
  'game.czWindowsModel.fortifiedBuilding': 'Befestigte Gebäude-Location',
  'game.czWindowsModel.keepHiddenTag': 'VERSTECKT LASSEN',
  'game.czWindowsModel.revealTag': 'AUFDECKEN',
  'game.czWindowsModel.keepHiddenHint': '{what} doch versteckt lassen',
  'game.czWindowsModel.revealHint':
    '{what} aufdecken: ihre TEM zählt dann im Vergleich des Scharfschützen (A14.21, A12.33)',
  'game.czWindowsModel.revealNoneTag': 'ALLES VERSTECKT LASSEN',
  'game.czWindowsModel.revealNoneHint':
    'Nichts aufdecken: der Vergleich nutzt, was der Gegner sieht (A14.21)',
  'game.czWindowsModel.leaveOutTag': 'AUSLASSEN',
  'game.czWindowsModel.joinCheckTag': 'AM TEST TEILNEHMEN',
  'game.czWindowsModel.leaveOutHint': '{unit} macht doch keinen Scharfschützentest',
  'game.czWindowsModel.joinCheckHint':
    '{unit} nimmt am Scharfschützentest teil und wird TI (A14.4, A4.8); ein "?" geht in der LOS eines Gegners in Good Order verloren (A12.141)',
  'game.czWindowsModel.checkGoTag': 'SCHARFSCHÜTZENTEST · DRM {drm}',
  'game.czWindowsModel.checkGoHint':
    'Ein gemeinsamer DR: ein End-DR ≤ 2 eliminiert den gegnerischen Scharfschützen, eine 3 pinnt ihn; jede beteiligte Einheit wird TI (A14.4)',
  'game.czWindowsModel.checkGoHintWhy':
    'Ein gemeinsamer DR ({why}): ein End-DR ≤ 2 eliminiert den gegnerischen Scharfschützen, eine 3 pinnt ihn; jede beteiligte Einheit wird TI (A14.4)',
  'game.czWindowsModel.noCheckTag': 'KEIN TEST',
  'game.czWindowsModel.noCheckHint':
    'Keinen Scharfschützentest machen: keine Einheit wird TI (A14.4)',
  'game.czWindowsModel.keepTag': '"?" BEHALTEN',
  'game.czWindowsModel.unmaskTag': 'DEMASKIEREN',
  'game.czWindowsModel.keepHint': 'Dieses "?" behalten',
  'game.czWindowsModel.interdictStackHint':
    'Auf dieses "?" verzichten, um Interdiction auszuüben oder eine Umleitung zu erzwingen (A10.533)',
  'game.czWindowsModel.interdictUnitHint':
    'HIP aufgeben und bekannt werden, um Interdiction auszuüben oder eine Umleitung zu erzwingen (A12.32, A10.533)',
  'game.czWindowsModel.keepAllTag': 'ALLE BEHALTEN',
  'game.czWindowsModel.keepAllHint':
    'Jedes "?" behalten und jede versteckte Einheit versteckt lassen: keine Interdiction oder Umleitung durch sie (A10.533)',
  'game.czWindowsModel.orderStrip': 'Demaskieren, um "?" zu entfernen',
  'game.czWindowsModel.stackStripOn':
    'An: wenn ein gegnerisches "?", das dieser Stapel innerhalb von 16 Hexfeldern sieht, handelt, wird eine echte Einheit hier kurz gezeigt (sie behält ihr "?"), sodass das gegnerische entfernt wird (A12.14)',
  'game.czWindowsModel.stackStripOff':
    'Aus: wenn ein gegnerisches "?", das dieser Stapel innerhalb von 16 Hexfeldern sieht, handelt, wird eine echte Einheit hier kurz gezeigt (sie behält ihr "?"), sodass das gegnerische entfernt wird (A12.14)',
  'game.czWindowsModel.rollsAs': {
    one: 'Würfelt als {count} Einheit',
    other: 'Würfelt als {count} Einheiten',
  },
  'game.czWindowsModel.rollsAsHint': {
    one: 'Außerhalb jeder gegnerischen LOS angegriffen, erklärt dieser Attrappenstapel {count} Test gegen Moralwert 7 (A12.14); klicke für {next}',
    other:
      'Außerhalb jeder gegnerischen LOS angegriffen, erklärt dieser Attrappenstapel {count} Tests gegen Moralwert 7 (A12.14); klicke für {next}',
  },
  'game.czWindowsModel.orderPaatc': 'Aufdecken statt PAATC',
  'game.czWindowsModel.stackPaatcOn':
    'An: ein gegnerisches Fahrzeug, das hier eintritt, findet den Stapel aufgedeckt vor (A12.41)',
  'game.czWindowsModel.stackPaatcOff':
    'Aus: ein gegnerisches Fahrzeug, das hier eintritt, lässt den Stapel den gemeinsamen PAATC machen (ein Attrappenstapel mit Moralwert 7) (A12.41)',
  'game.czWindowsModel.orderWa': 'Zeigen, um WA zu behalten',
  'game.czWindowsModel.stackWaOn':
    'An: einem Gegner, der Wall Advantage gegen diesen Stapel beansprucht, wird eine echte Einheit (keine Attrappe) gezeigt und er wird abgewiesen (B9.324)',
  'game.czWindowsModel.stackWaOff':
    'Aus: ein Gegner, der Wall Advantage gegen diesen Stapel beansprucht, erhält ihn (B9.324)',
  'game.czWindowsModel.orderForceOut': 'Demaskieren, um aufzudecken',
  'game.czWindowsModel.stackForceOutOn':
    'An: zu Beginn jeder RPh wird eine echte Einheit hier, die eine gegnerische versteckte Gun außerhalb von Verdeckungsgelände oder ein verdecktes Fahrzeug außerhalb davon oder in Motion sieht, kurz gezeigt (sie behält ihr "?") und deckt es auf (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.stackForceOutOff':
    'Aus: zu Beginn jeder RPh bleibt eine echte Einheit hier, die eine gegnerische versteckte Gun außerhalb von Verdeckungsgelände oder ein verdecktes Fahrzeug außerhalb davon oder in Motion sieht, maskiert (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.orderInterdict': 'Demaskieren für Interdiction',
  'game.czWindowsModel.stackInterdictOn':
    'An: im Fluchtschritt des Gegners, und wenn jede gegnerische Flucht in seiner LOS endet, gibt dieser Stapel sein "?" auf, um Interdiction auszuüben und Umleitungen zu erzwingen (A10.533)',
  'game.czWindowsModel.stackInterdictOff':
    'Aus: im Fluchtschritt des Gegners, und wenn jede gegnerische Flucht in seiner LOS endet, behält dieser Stapel sein "?" (A10.533)',
  'game.czWindowsModel.hiddenStripOn':
    'An: diese versteckte Einheit kommt unter ein "?" und wird kurz gezeigt, wenn ein gegnerisches "?", das sie sieht, handelt (A12.14; Q&A zu A12.31 & A12.32)',
  'game.czWindowsModel.hiddenStripOff':
    'Aus: diese versteckte Einheit bleibt versteckt, wenn ein gegnerisches "?", das sie sieht, handelt (A12.14; Q&A zu A12.31 & A12.32)',
  'game.czWindowsModel.hiddenForceOutOn':
    'An: zu Beginn jeder RPh kommt diese versteckte Einheit unter ein "?", wird kurz gezeigt und deckt eine gegnerische versteckte Gun außerhalb von Verdeckungsgelände oder ein verdecktes Fahrzeug außerhalb davon oder in Motion auf, das sie sieht (A12.14, A12.34)',
  'game.czWindowsModel.hiddenForceOutOff':
    'Aus: zu Beginn jeder RPh bleibt diese versteckte Einheit versteckt vor einer gegnerischen versteckten Gun außerhalb von Verdeckungsgelände oder einem verdeckten Fahrzeug außerhalb davon oder in Motion, das sie sieht (A12.14, A12.34)',
  'game.czWindowsModel.hiddenInterdictOn':
    'An: im Fluchtschritt des Gegners, und wenn jede gegnerische Flucht in ihrer LOS endet, gibt diese versteckte Einheit HIP auf und wird bekannt, um Interdiction auszuüben und Umleitungen zu erzwingen (A12.32, A10.533)',
  'game.czWindowsModel.hiddenInterdictOff':
    'Aus: im Fluchtschritt des Gegners, und wenn jede gegnerische Flucht in ihrer LOS endet, bleibt diese versteckte Einheit versteckt (A12.32, A10.533)',
  'game.czWindowsModel.orderDeny': 'Aufdecken, um "?"-Gewinn zu verwehren',
  'game.czWindowsModel.hiddenDenyOn':
    'An: am Ende des gegnerischen Spielerzugs gibt diese versteckte Einheit HIP unter einem "?" auf, um dem Gegner den "?"-Gewinn zu verwehren (A12.32)',
  'game.czWindowsModel.hiddenDenyOff':
    'Aus: am Ende des gegnerischen Spielerzugs bleibt diese versteckte Einheit versteckt (A12.32)',
  'game.czWindowsModel.hiddenPaatcOn':
    'An: ein gegnerisches Fahrzeug, das hier eintritt, findet diese versteckte Einheit aufgedeckt vor (A12.41, A12.3)',
  'game.czWindowsModel.hiddenPaatcOff':
    'Aus: ein gegnerisches Fahrzeug, das hier eintritt, lässt diese versteckte Einheit den gemeinsamen PAATC machen; besteht sie, bleibt sie versteckt (A12.41, A12.3)',
  'game.czWindowsModel.unitOrder': '{unit}: {order}',
  'game.ordnance.removedOnX': 'X{x}: entfernt bei einem Original-TH-DR ≥ {x}',
  'game.ordnance.oneShot': 'ein Schuss',
  'game.ordnance.malfunctionsOnB': 'B{b}: fällt bei einem Original-TH-DR ≥ {b} aus',
  'game.compass.n': 'N',
  'game.compass.ne': 'NO',
  'game.compass.e': 'O',
  'game.compass.se': 'SO',
  'game.compass.s': 'S',
  'game.compass.sw': 'SW',
  'game.compass.w': 'W',
  'game.compass.nw': 'NW',
  'game.ordnance.spine': 'Hexecke {spine}',
  'game.ordnance.awayFromMap': 'etwa {direction} (von der Karte weg)',
  'game.ordnance.off': 'außerhalb',
  'game.ordnance.directedBy': '{shot} · angeleitet von {leader}',
  'game.ordnance.directedHint':
    '{hint}; der Leadership-DRM von {leader} modifiziert den To-Hit-DR, und er leitet in dieser Phase kein anderes Feuer an',
  'game.spotters.entry': 'Einen Spotter für {mortar} bestimmen…',
  'game.spotters.entryOne': '{spotter} als Spotter für {mortar} bestimmen',
  'game.spotters.entrySpotted': 'Spotter für {mortar}: {spotter}',
  'game.spotters.hint':
    'Eine Einheit in Good Order im oder neben dem Hexfeld des Mörsers spottet für ihn: der Mörser darf dann auf jedes Ziel in der LOS des Spotters feuern, mit +2 To Hit und einer ROF weniger, und das Spotten zählt als SW-Einsatz des Spotters (ASLRB C9.3)',
  'game.spotters.none':
    'Keine Einheit in Good Order im oder neben dem Hexfeld des Mörsers darf sein Spotter sein (ASLRB C9.3)',
  'game.spotters.tag': '{unit} spottet',
  'game.spotters.tagHint': '{unit} als Spotter von {mortar} bestimmen (ASLRB C9.3)',
  'game.spotters.pickWho': 'Wer spottet für {mortar}?',
  'game.spotters.spottedBy': '{shot} · gespottet von {spotter} (+2)',
  'game.spotters.spottedHint':
    '{hint}; von der LOS von {spotter} und deren Hindrances aus bestimmt, +2 To Hit und eine ROF weniger, {spotter} nutzt in dieser Phase eine SW (ASLRB C9.3, C9.31)',
  'game.ordnance.infantry': 'Infantry',
  'game.ordnance.area': 'Area',
  'game.ordnance.ife': 'IFE',
  'game.ordnance.canister': 'Canister',
  'game.ordnance.vehicle': 'Vehicle',
  'game.ordnance.shotLabel': '{type} · {ammo}',
  'game.ordnance.shotLabelDepletion': '{type} · {ammo} (Depl. {depletion})',
  'game.ordnance.noVehicle': 'Kein gegnerisches Fahrzeug in Sicht, auf das gezielt werden kann',
  'game.ordnance.latwEffect':
    '{toHit}; ein Treffer gegen Infanterie in einem Gebäude greift auf der Spalte {fp} an ({critical} bei kritischem Treffer, einer Original-2); {removal}',
  'game.ordnance.heatTable': 'HEAT · {type}-To-Hit-Tabelle',
  'game.ordnance.heatNoBackblast': 'HEAT · +2 To Hit (kein Backblast)',
  'game.ordnance.heatBackblast': 'HEAT · den Backblast hinnehmen',
  'game.ordnance.buildingDrm': 'Feuer aus einem Gebäude: +2 To-Hit-DRM; {effect}',
  'game.ordnance.buildingBackblast':
    'Feuer aus einem Gebäude: alle in diesem Hexfeld erleiden einen 1-FP-Angriff auf den farbigen dr, ohne TEM; {effect}',
  'game.ordnance.latwVehicleEffect':
    '{toHit}; auf ein gegnerisches Fahrzeug zielen: ein Treffer würfelt To Kill (HEAT TK {tk}) abzüglich des getroffenen Panzerungsfaktors; kritischer Treffer bei einer Original-2',
  'game.ordnance.vehicleHeat': 'Vehicle · HEAT',
  'game.ordnance.vehicleHeatNoBackblast': 'Vehicle · HEAT · +2 To Hit (kein Backblast)',
  'game.ordnance.vehicleHeatBackblast': 'Vehicle · HEAT · den Backblast hinnehmen',
  'game.ordnance.placesWpAll':
    'platziert WP (+2, verteilt +1); jede Einheit in der Location, auch eigene, macht einen NMC (kein zugeknöpftes CT-AFV)',
  'game.ordnance.placesWpHit':
    'platziert WP (+2, verteilt +1); getroffene Einheiten machen einen NMC',
  'game.ordnance.placesSmoke': 'platziert Smoke (+3 in der PFPh, verteilt +2 in der DFPh)',
  'game.ordnance.hitColumn': 'ein Treffer greift auf der Spalte {column} an',
  'game.ordnance.hitColumnNoRof': 'ein Treffer greift auf der Spalte {column} an; keine ROF',
  'game.ordnance.ittHint': 'Infantry Target Type: TEM auf den To-Hit-DR',
  'game.ordnance.attSmokeHint': 'Area Target Type: rote To-Hit-Zahlen',
  'game.ordnance.attHint': 'Area Target Type: rote To-Hit-Zahlen, TEM auf der IFT',
  'game.ordnance.gunHint': '{type}; {effect}',
  'game.ordnance.gunHintDepletion':
    '{type}; {effect}; Depletion Number {depletion}: die Gun hat sie bei einem Original-TH-DR unter {depletion}, nur für diesen Schuss bei {depletion}, nie darüber (und hat dann nicht gefeuert)',
  'game.ordnance.mgVehicleHint':
    'Auf ein gegnerisches AFV in der Zeile All MG der To-Hit-Tabelle zielen, innerhalb der normalen Reichweite des MG ({range} Hexfelder) und ohne halbierte FP ({rule}): ein Treffer würfelt To Kill (TK {tk1} auf 1 Hex, {tk6} auf 6) abzüglich des getroffenen Panzerungsfaktors; kein kritischer Treffer',
  'game.ordnance.vehicleHint':
    'Auf ein gegnerisches Fahrzeug zielen: ein Treffer würfelt To Kill ({ammo} TK {tk1} auf 1 Hex, {tk6} auf 6, {tk12} auf 12) abzüglich des getroffenen Panzerungsfaktors; kritischer Treffer bei einer Original-2',
  'game.ordnance.deliberateImmobilization': 'Vehicle · {ammo} · Gezielte Immobilisierung',
  'game.ordnance.deliberateImmobilizationHint':
    'Case G +5 To Hit, auf 6 Hexfelder oder weniger, nur wenn die Basis-TK# ({tk}) den niedrigsten Wannen-AF des Ziels übersteigt und es weder Hull Down noch Immobilized ist: ein Wannentreffer macht es Immobilized, ein Turmtreffer bewirkt nichts; kein To-Kill-DR, kein Acquisition-DRM (ASLRB C5.7-C5.72)',
  'game.ordnance.mpSplit': '{shot} · ein MP',
  'game.ordnance.mpSplitHint':
    'Nutzt einen MP, den das Fahrzeug hier verbraucht hat, egal welchen Case J das ergibt, und behält den Rest für weitere Schüsse (ASLRB C6.17: z. B. J2, J1, J1, J, J bei fünf MP); der einfache Schuss nutzt die wenigsten MP für den besten Case J',
  'game.ordnance.latwWpEffect':
    'Area Target Type auf ihrer eigenen To-Hit-Tabelle ({toHit}); die TEM des Ziels zählt nur beim WP-NMC; WP aufgebraucht bei einem Original-DR ≥ {depletion} (ASLRB C13.46, C8.9)',
  'game.ordnance.wpNoBackblast': 'WP (Depl. {depletion}) · +2 To Hit (kein Backblast)',
  'game.ordnance.wpBackblast': 'WP (Depl. {depletion}) · den Backblast hinnehmen',
  'game.ordnance.ifeLabel': 'IFE ({fp} FP)',
  'game.ordnance.ifeHint':
    'Auf der IFT wie ein Maschinengewehr: kein To-Hit-Wurf, ROF um eins niedriger',
  'game.ordnance.canisterLabel': 'Canister (C{depletion}, {fp} FP)',
  'game.ordnance.canisterHint':
    'Kein To-Hit-Wurf: auf eine Ecke zwei Hexseiten entfernt abgefeuert, greift sie jede Location dort auf der IFT an; wähle die Ecke auf der Karte',
  'game.sniper.sanNone':
    'Scharfschützen-Aktivierungszahl: das Starter Kit hat keine Scharfschützen, es gibt also keine, gegen die gewürfelt wird',
  'game.sniper.san': 'Scharfschützen-Aktivierungszahl {san} (ASLRB A14.1)',
  'game.sniper.sanBelow2':
    'Scharfschützen-Aktivierungszahl {san}: unter 2, diese Seite hat also keinen Scharfschützen (ASLRB A14.01, A14.1)',
  'game.sniper.sanRemoved':
    'Scharfschützen-Aktivierungszahl {now} ({printed} auf der Karte): ihr Scharfschütze wurde eliminiert, bis die SAN unter 2 fiel, daher wird der Spielstein entfernt und diese Seite macht keine weiteren Scharfschützenangriffe (ASLRB A14.1, A14.4)',
  'game.sniper.sanActive':
    'Scharfschützen-Aktivierungszahl {san}: ein gleich hoher Original-DR bei TH, MC, TC, IFT oder Eingraben, den die andere Seite in einer Feuerphase oder der MPh würfelt, löst einen Scharfschützenangriff aus (ASLRB A14.1)',
  'game.sniper.sanActiveReduced':
    'Scharfschützen-Aktivierungszahl {now}; {printed} auf der Karte, jetzt {now} (ASLRB A14.4): ein gleich hoher Original-DR bei TH, MC, TC, IFT oder Eingraben, den die andere Seite in einer Feuerphase oder der MPh würfelt, löst einen Scharfschützenangriff aus (ASLRB A14.1)',
  'game.sniper.otherRepositions':
    '{side} hat auf einen wirksamen Scharfschützen-dr verzichtet und versetzt den Scharfschützen-Spielstein in ein unbesetztes Hexfeld innerhalb von sechs Hexfeldern zu möglichst vielen vom Gegner besetzten Hexfeldern, bis zu sechs (ASLRB A14.2).',
  'game.sniper.otherPlaces':
    '{side} platziert den Scharfschützen-Spielstein in ein unbesetztes Hexfeld innerhalb von sechs Hexfeldern zu möglichst vielen vom Gegner besetzten Hexfeldern, bis zu sechs. Er erscheint auf der Karte, sobald er platziert ist (ASLRB A14.2).',
  'game.sniper.ruleAny': 'jedes unbesetzte Hexfeld, da keine gegnerische Einheit auf der Karte ist',
  'game.sniper.rule': {
    one: 'ein unbesetztes Hexfeld innerhalb von sechs Hexfeldern zu {count} vom Gegner besetzten Hexfeld',
    other:
      'ein unbesetztes Hexfeld innerhalb von sechs Hexfeldern zu {count} vom Gegner besetzten Hexfeldern',
  },
  'game.sniper.ruleMost': {
    one: 'ein unbesetztes Hexfeld innerhalb von sechs Hexfeldern zu {count} vom Gegner besetzten Hexfeld, das Maximum aller Hexfelder',
    other:
      'ein unbesetztes Hexfeld innerhalb von sechs Hexfeldern zu {count} vom Gegner besetzten Hexfeldern, das Maximum aller Hexfelder',
  },
  'game.sniper.moveConfirm': {
    one: 'Scharfschützen-Spielstein nach {hex} versetzen: innerhalb von sechs Hexfeldern zu {count} vom Gegner besetzten Hexfeld (ASLRB A14.2)',
    other:
      'Scharfschützen-Spielstein nach {hex} versetzen: innerhalb von sechs Hexfeldern zu {count} vom Gegner besetzten Hexfeldern (ASLRB A14.2)',
  },
  'game.sniper.placeConfirm': {
    one: 'Scharfschützen-Spielstein in {hex} platzieren: innerhalb von sechs Hexfeldern zu {count} vom Gegner besetzten Hexfeld (ASLRB A14.2)',
    other:
      'Scharfschützen-Spielstein in {hex} platzieren: innerhalb von sechs Hexfeldern zu {count} vom Gegner besetzten Hexfeldern (ASLRB A14.2)',
  },
  'game.sniper.moveNote':
    'Auf deinen wirksamen Scharfschützen-dr wird verzichtet: versetze deinen Scharfschützen-Spielstein in ein grünes Hexfeld, {rule} (ASLRB A14.2). Wähle eines und drücke dann ✓ SCHARFSCHÜTZE VERSETZEN.',
  'game.sniper.placeNote':
    'Platziere deinen Scharfschützen-Spielstein in ein grünes Hexfeld, {rule} (ASLRB A14.2). Wähle eines und drücke dann ✓ SCHARFSCHÜTZE PLATZIEREN.',
  'game.sniper.czStack': 'der "?"-Stapel',
  'game.sniper.randomSelection': 'Zufallsauswahl',
  'game.sniper.concealedUnit': 'verdeckte Einheit {n}',
  'game.sniper.unseenUnit': 'ungesehene Einheit {n}',
  'game.sniper.inherentCrew': 'die Inherent Crew von {vehicle}',
  'game.sniper.sideSniper': 'der Scharfschütze von {side}',
  'game.sniper.enemySniper': 'der gegnerische Scharfschütze',
  'game.sniper.locLevel': '{hex} Ebene {level}',
  'game.sniper.locNamed': '{hex} ({name})',
  'game.sniper.locGround': '{hex} Bodenebene',
  'game.sniper.whatHex':
    'das anzugreifende Hexfeld unter {hexes}, gleich weit entfernt mit der niedrigsten TEM (ASLRB A14.21)',
  'game.sniper.whatLocation': 'die anzugreifende Location in {hex} (ASLRB A14.2)',
  'game.sniper.whatPick':
    'den gegnerischen Scharfschützen oder eine CE-Crew als Ziel, oder Zufallsauswahl, in {location} (ASLRB A14.2)',
  'game.sniper.whatTied':
    'welches gleichauf liegende Ziel den Scharfschützen-dr erhält; jedes andere erhält einen neuen Scharfschützen-dr (ASLRB A14.2)',
  'game.sniper.otherChooses': 'Der Scharfschütze von {side} wählt {what}.',
  'game.sniper.attackTag': 'ANGRIFF',
  'game.sniper.attacksHex':
    'Der Scharfschütze greift {hex} an: gleich weit entfernt, mit der niedrigsten TEM (ASLRB A14.21)',
  'game.sniper.chooseHex':
    'Wähle {what}: klicke auf ein grünes Hexfeld oder seinen Griff ◎ ANGRIFF.',
  'game.sniper.levelTag': 'EBENE {level}',
  'game.sniper.groundTag': 'BODEN',
  'game.sniper.attack': '{target} angreifen (ASLRB A14.2)',
  'game.sniper.randomTag': 'ZUFALLSAUSWAHL',
  'game.sniper.randomHint':
    'Ein dr für jedes zulässige Ziel in der Location; das höchste wird angegriffen, bei Gleichstand alle gleichauf liegenden (ASLRB A.9, A14.2)',
  'game.sniper.tiedTakes':
    '{target} erhält den Scharfschützen-dr; die anderen erhalten je einen neuen (ASLRB A14.2)',
  'game.sniper.choose': 'Wähle {what}.',
  'game.sniper.forfeitOrder': 'Auf wirksamen dr verzichten, um zu versetzen',
  'game.sniper.forfeitPinned':
    'Gepinnt: dieser Scharfschütze verzichtet in diesem Spielerzug auf jeden weiteren Angriff und jede Versetzung (ASLRB A14.31); der Befehl gilt wieder, sobald er nicht mehr gepinnt ist',
  'game.sniper.forfeitOn':
    'An. Dauerbefehl für das Verzichtsfenster, wenn es dir nicht vorgelegt wird ("Jedes Mal fragen" legt es dir vor). An: auf einen wirksamen Scharfschützen-dr (1 oder 2) wird verzichtet und der Spielstein versetzt. Aus: ein wirksamer Scharfschützen-dr greift an (ASLRB A14.2)',
  'game.sniper.forfeitOff':
    'Aus. Dauerbefehl für das Verzichtsfenster, wenn es dir nicht vorgelegt wird ("Jedes Mal fragen" legt es dir vor). An: auf einen wirksamen Scharfschützen-dr (1 oder 2) wird verzichtet und der Spielstein versetzt. Aus: ein wirksamer Scharfschützen-dr greift an (ASLRB A14.2)',
  'game.sniper.revealOrder': 'Befestigungen für sein Ausweichziel aufdecken',
  'game.sniper.revealNone':
    'Du hast keine versteckte Befestigung (Verschanzung, Pillbox oder befestigte Gebäude-Location), deren TEM ein Aufdecken hinzufügen könnte (ASLRB A14.21, A12.33)',
  'game.sniper.revealOn':
    'An. Dauerbefehl für das Aufdeckfenster, wenn es dir nicht vorgelegt wird. An: wenn dieser Scharfschütze gleich weit entfernte Hexfelder vergleicht, wird jede deiner versteckten Befestigungen darunter aufgedeckt und ihre TEM zählt. Aus: deine versteckten Befestigungen bleiben versteckt; der Vergleich nutzt, was der Gegner sieht (ASLRB A14.21, A12.33)',
  'game.sniper.revealOff':
    'Aus. Dauerbefehl für das Aufdeckfenster, wenn es dir nicht vorgelegt wird. An: wenn dieser Scharfschütze gleich weit entfernte Hexfelder vergleicht, wird jede deiner versteckten Befestigungen darunter aufgedeckt und ihre TEM zählt. Aus: deine versteckten Befestigungen bleiben versteckt; der Vergleich nutzt, was der Gegner sieht (ASLRB A14.21, A12.33)',
  'game.sniper.checkOrder': 'Scharfschützentest mit jeder zulässigen Einheit',
  'game.sniper.checkOn':
    'An. Dauerbefehl für einen unbeantworteten Scharfschützentest: der Test wird dir nach jedem wirksamen Angriff dieses Scharfschützen vorgelegt. An: jede zulässige Einheit in der Ziel-Location macht ihn (jede wird TI). Aus: es wird kein Test gemacht (ASLRB A14.4)',
  'game.sniper.checkOff':
    'Aus. Dauerbefehl für einen unbeantworteten Scharfschützentest: der Test wird dir nach jedem wirksamen Angriff dieses Scharfschützen vorgelegt. An: jede zulässige Einheit in der Ziel-Location macht ihn (jede wird TI). Aus: es wird kein Test gemacht (ASLRB A14.4)',
  'game.demolition.drmMotion': '+2 Motion',
  'game.demolition.drmCx': '+1 CX-Werfer',
  'game.demolition.drmCe': '+1 CE',
  'game.demolition.drmHullFront': '+1 Wanne vorn',
  'game.demolition.drmRearOwnHex': '-1 hinten (aus dem eigenen Hexfeld)',
  'game.demolition.drmHullRear': '-1 Wanne hinten',
  'game.demolition.drmImmobile': '-2 unbeweglich',
  'game.demolition.pillboxIn': 'die Pillbox in {hex}',
  'game.demolition.hexLevel': '{hex} Ebene {level}',
  'game.demolition.ownSpared':
    'seine eigene Location, zwei oder mehr Ebenen höher, wird nicht angegriffen (ASLRB A23.6 EXC)',
  'game.demolition.ownAttacked':
    'dann wird auch seine eigene Location {location} angegriffen, +3, jede Einheit dort (ASLRB A23.6)',
  'game.demolition.ownAttackedAfph':
    'dann wird auch seine eigene Location {location} angegriffen, +3 +1, jede Einheit dort (ASLRB A23.6)',
  'game.demolition.throws':
    '{name} wirft sie (X# {x}: ein Original-DR ≥ {x} beim ersten Angriff ist ein Ausfall, kein Angriff; ASLRB A23.4): {own}; 30 FP, keine Leadership oder Hindrance (A23.1); ein SW-Einsatz, seine eine FT/DC des Spielerzugs (A22.3)',
  'game.demolition.unitWhy': '{unit}: {why}',
  'game.demolition.throwerX': '{unit} X# {x}',
  'game.demolition.throwerXPosition': '{unit} X# {x}, Positions-DR {position}',
  'game.demolition.chooseThrower': 'Wähle den Werfer auf der Karte: {throwers}.',
  'game.demolition.thenOwn':
    'Dann wird auch die eigene Location des Werfers angegriffen, +3, jede Einheit dort, außer sie liegt zwei oder mehr Ebenen höher (ASLRB A23.6)',
  'game.demolition.thenOwnAfph':
    'Dann wird auch die eigene Location des Werfers angegriffen, +3 +1, jede Einheit dort, außer sie liegt zwei oder mehr Ebenen höher (ASLRB A23.6)',
  'game.demolition.throw': 'DC werfen',
  'game.demolition.plainLead':
    'Die 30-FP-Spalte auf {location}, +2 und ihre TEM, jede gegnerische Einheit dort; ein AFV dort wird nicht beschädigt, sofern nicht vorab bestimmt (Q&A zu A23.6).',
  'game.demolition.plainLeadAfph':
    'Die 30-FP-Spalte auf {location}, +2 +1 (AFPh, ASLRB A23.62) und ihre TEM, jede gegnerische Einheit dort; ein AFV dort wird nicht beschädigt, sofern nicht vorab bestimmt (Q&A zu A23.6).',
  'game.demolition.plainLeadMoving':
    'Die 30-FP-Spalte auf {location}, +2 und ihre TEM, jede gegnerische Einheit dort, die sich bewegt (A8.1); ein AFV dort wird nicht beschädigt, sofern nicht vorab bestimmt (Q&A zu A23.6).',
  'game.demolition.plainLeadAfphMoving':
    'Die 30-FP-Spalte auf {location}, +2 +1 (AFPh, ASLRB A23.62) und ihre TEM, jede gegnerische Einheit dort, die sich bewegt (A8.1); ein AFV dort wird nicht beschädigt, sofern nicht vorab bestimmt (Q&A zu A23.6).',
  'game.demolition.throwAt': 'DC auf {vehicle} werfen',
  'game.demolition.afvLead':
    'Das AFV vorab bestimmen: ein Positions-DR {position}: ≤ 5 sein Aerial AF, 6–8 sein AF, dann ein To-Kill-DR auf TK {tk} (+1 hinten); 9–11 ein neuer DR gegen seine verwundbare Crew; ≥ 12 Area Fire gegen die anderen ungepanzerten Einheiten dort (ASLRB A23.5, C7.346).',
  'game.demolition.afvLeadEach':
    'Das AFV vorab bestimmen: ein Positions-DR (der eigene jedes Werfers, auf seinem Griff): ≤ 5 sein Aerial AF, 6–8 sein AF, dann ein To-Kill-DR auf TK {tk} (+1 hinten); 9–11 ein neuer DR gegen seine verwundbare Crew; ≥ 12 Area Fire gegen die anderen ungepanzerten Einheiten dort (ASLRB A23.5, C7.346).',
  'game.demolition.tagNoThrow': '{unit} · KEIN WURF',
  'game.demolition.tagX': '{unit} · X# {x}',
  'game.demolition.tagXPosition': '{unit} · X# {x} · Position {drm}',
  'game.demolition.positionDr': 'Positions-DR {position} (ASLRB A23.5, C7.346).',
  'game.demolition.setWords1':
    'Sie verbraucht alle ihre MF in dieser Location als Hazardous Movement (-2 auf Angriffe gegen sie, kein FFMO/FFNAM), nie als Assault Movement; nach dem Defensive First Fire auf sie legt sie die DC mit einem dr ≤ ihrer US# (Squad 3, HS oder Crew 2, SMC 1), sofern sie bis dahin nicht gebrochen oder gepinnt ist.',
  'game.demolition.setWords2':
    'Sie darf ab einem späteren Spielerzug gezündet werden, nur von dieser Einheit, aus 2–6 Hexfeldern Entfernung in LOS (ASLRB A23.7, A4.62, A1.6)',
  'game.demolition.setsDc': '{unit} legt die DC (dr ≤ {need}).',
  'game.demolition.setterNeed': '{unit} dr ≤ {need}',
  'game.demolition.chooseSetters': 'Wähle auf der Karte, wer legt ({setters}).',
  'game.demolition.chooseSettersLeader':
    'Wähle auf der Karte, wer legt ({setters}), dann ob ein Leader hilft (er verbraucht dabei alle seine MF; sein Modifikator hilft beim dr).',
  'game.demolition.chooseSetterLeader':
    'Wähle auf der Karte: {unit} (dr ≤ {need}), dann ob ein Leader hilft (er verbraucht dabei alle seine MF; sein Modifikator hilft beim dr).',
  'game.demolition.set': 'DC legen (alle MF, Hazardous Movement)',
  'game.demolition.tagNo': '{unit} · NEIN',
  'game.demolition.tagNeed': '{unit} · dr ≤ {need}',
  'game.demolition.setterHint': '{unit} legt die DC: dr ≤ {need} (ihre US#).',
  'game.demolition.tagAssists': '{unit} hilft ({drm}): dr ≤ {need}',
  'game.demolition.assistHint':
    '{leader} hilft: sein {drm} modifiziert den dr, sodass {setter} sie bei einem dr ≤ {need} legt; er verbraucht dort ebenfalls alle seine MF als Hazardous Movement und ist kein Zünder (ASLRB A23.7, A10.7; Q&A zu A23.7)',
  'game.demolition.tagNoLeader': 'kein Leader: dr ≤ {need}',
  'game.demolition.setsAlone': '{unit} legt sie allein: dr ≤ {need} (ihre US#)',
  'game.demolition.detonate': 'Gelegte DC zünden',
  'game.demolition.detonatorNtc': '{unit}: NTC {need}',
  'game.demolition.ntc': 'einen NTC',
  'game.demolition.ntcMorale': 'einen NTC, DR ≤ {need} (Moral {morale})',
  'game.demolition.ntcMoraleLeader': 'einen NTC, DR ≤ {need} (Moral {morale}, {drm} Leadership)',
  'game.demolition.itsDetonator': 'Ihr Zünder',
  'game.demolition.detonatorTakes':
    '{who} macht {ntc}; bestanden oder nicht, es ist sein SW-Einsatz und seine eine FT/DC des Spielerzugs.',
  'game.demolition.detonatePassed':
    'Bei Bestehen greift die gelegte DC die gegnerischen Einheiten in {location} auf der Spalte 36+ (16 gegen verdeckte) mit -3 an, ohne TEM; DR + 1 je gegnerischer Einheit dort ≥ {x} ist ein Ausfall; ein finales KIA macht eine Gebäude-Location zu Trümmern; sie hinterlässt 12 Residual FP im Defensive First Fire (ASLRB A23.7, A23.71; Q&A zu A23.7)',
  'game.demolition.cardBase':
    '36 FP auf der IFT mit -3, ohne TEM (Spalte 16 gegen verdeckte); nie geborgen; durch Räumung der gelegten DC entfernt (ASLRB A23.71, A23.72, B24.75)',
  'game.demolition.cardEnemy':
    'Gelegte DC des Gegners: von einer seiner Einheiten aus 2–6 Hexfeldern in LOS mit einem NTC gezündet',
  'game.demolition.cardHidden':
    'vor dem Gegner versteckt, bis sie durchsucht oder gezündet wird (ASLRB A23.72, A12.152)',
  'game.demolition.cardChoose':
    'Gelegte DC: lege fest, welcher HS ihre Zündung behält (Rechtsklick auf sein Hexfeld) (Q&A zu ASLRB A23.7)',
  'game.demolition.cardGone':
    'Gelegte DC: keine Einheit darf sie zünden, ihr Zünder ist fort und die Fähigkeit wird nie übertragen (Q&A zu ASLRB A23.7)',
  'game.demolition.cardDetonator': {
    one: 'Gelegte DC (ASLRB A23.7): Zünder {unit} in {hex}, {count} Hexfeld entfernt',
    other: 'Gelegte DC (ASLRB A23.7): Zünder {unit} in {hex}, {count} Hexfelder entfernt',
  },
  'game.demolition.cardDetonatorNtc': {
    one: 'Gelegte DC (ASLRB A23.7): Zünder {unit} in {hex}, {count} Hexfeld entfernt, NTC ≤ {need}',
    other:
      'Gelegte DC (ASLRB A23.7): Zünder {unit} in {hex}, {count} Hexfelder entfernt, NTC ≤ {need}',
  },
  'game.demolition.cardMalfunctionsTurn':
    'Ausfall bei DR + 1 je gegnerischer Einheit hier ≥ {x} · gelegt in Zug {turn}',
  'game.demolition.cardMalfunctionsBefore':
    'Ausfall bei DR + 1 je gegnerischer Einheit hier ≥ {x} · vor Spielbeginn gelegt',
  'game.mgRules.noLanesSk': 'Keine Fire Lanes im Starter Kit (ASLRB A9.22)',
  'game.mgRules.laneBox': 'Fire Lane ({mg})',
  'game.mgRules.laneHint':
    'Mit diesem Angriff erklärt; nach dem Wurf entlang einer Hex Grain (oder Alternate Hex Grain) durch das Ziel platzieren, im oder hinter ihm (ASLRB A9.22)',
  'game.mgRules.fire': 'Feuern',
  'game.mgRules.fireLays': {
    one: '{base} ({mgs} legt eine Fire Lane)',
    other: '{base} ({mgs} legen je eine Fire Lane)',
  },
  'game.mgRules.directing': '{leader} leitet diesen Angriff an',
  'game.mgRules.helps':
    '{helper} hilft beim Feuern des {mg}: volle FP; er verliert in dieser Phase seine Leadership (A9.12)',
  'game.mgRules.helpsHint':
    'Zwei gestapelte SMC feuern ein MG mit voller FP; allein feuert eine SMC es als Area Fire ({rule})',
  'game.mgRules.fireLane': 'Feuern + Fire Lane ({mg})',
  'game.mgRules.fireLaneWith': 'Feuern + Fire Lane ({mg}) mit {helper}',
  'game.mgRules.fireWith': '{mg} mit {helper} feuern (volle FP)',
  'game.mgRules.fireWithBoth': '{mg} mit {holder} und {helper} feuern (volle FP)',
  'game.mgRules.hexGrain': 'Hex Grain',
  'game.mgRules.altLeft': 'Alternate Hex Grain, links',
  'game.mgRules.altRight': 'Alternate Hex Grain, rechts',
  'game.mgRules.placement': '{grain} bis {hex}',
  'game.mgRules.chip': 'FL {id} {fp}',
  'game.mgRules.pill': 'Fire Lane {id}: {fp} FP',
  'game.mgRules.pillDrm': 'Fire Lane {id}: {fp} FP, {drm}',
  'game.mgRules.peekFp':
    'Fire Lane {id}: {fp} FP vom {mg} in {hex}; greift nach dem Residual FP des Hexfelds an (A9.222)',
  'game.mgRules.peekFpCounter':
    'Fire Lane {id}: {fp} FP vom {mg} in {hex}; greift nach dem Residual FP des Hexfelds an; ihr Spielstein liegt hier (A9.222)',
  'game.mgRules.peekNone':
    'Fire Lane {id}: hier keine FP (außerhalb der LOS oder Normalreichweite des {mg}) (A9.22)',
  'game.mgRules.peekNoneCounter':
    'Fire Lane {id}: hier keine FP (außerhalb der LOS oder Normalreichweite des {mg}); ihr Spielstein liegt hier (A9.22)',
  'game.mgRules.laneAt': 'Fire Lane {id}: {fp} FP (A9.22)',
  'game.mgRules.snap': 'Fire Lane {id}: Snap Shot auf {from}-{to} ({fp} FP, nicht halbiert)',
  'game.mgRules.snapHint':
    'An der entlang der Schusslinie überquerten Hexseite: keine TEM, kein FFNAM oder FFMO des betretenen Hexfelds; ihre FP nicht halbiert (ASLRB A9.221)',
  'game.mgRules.inHex': 'Fire Lane {id}: in {location} ({fp} FP)',
  'game.mgRules.inHexHint':
    'Der Angriff der Lane in der betretenen Location, mit ihrer TEM, FFNAM und FFMO; erfolgt, wenn du passt (ASLRB A9.221, A9.222)',
  'game.mgRules.arcUp': 'Feuerbereich: nur das Treppenhaus hinauf (A9.21)',
  'game.mgRules.arcDown': 'Feuerbereich: nur das Treppenhaus hinunter (A9.21)',
  'game.mgRules.arcFixed': 'Feuerbereich: Schussfeld in dieser Phase festgelegt (A9.21)',
  'game.mgRules.assemble': '{name} zusammensetzen (A9.8)',
  'game.mgRules.dismantle': '{name} zerlegen (A9.8)',
  'game.mgRules.assembleHint':
    'Wieder zusammensetzen: ein Einsatz der SW mit ihrer gesamten ROF in dieser Phase (ASLRB A9.8)',
  'game.mgRules.dismantleHint':
    'Halbe PP (ein 76-82mm-Mörser eine SW mit fünf PP); sie kann bis zum Zusammensetzen nicht feuern, aber ein deutsches MMG/HMG feuert als LMG; ein Einsatz der SW in dieser Phase (ASLRB A9.8)',
  'game.mgRules.malfunction': '{name} ausfallen lassen (A9.73)',
  'game.mgRules.malfunctionHint':
    'Statt zu feuern: auf die ausgefallene Seite gedreht, wird wie jede andere repariert (ASLRB A9.73)',
  'game.humanWave.open': 'Menschenwelle…',
  'game.humanWave.openHint':
    'Stelle auf der Karte eine Menschenwelle auf: klicke auf deine Hexfelder, um ihre Einheiten anzuhaken, dann auf das gegnerische Hexfeld, auf das sie zielt, dann auf einen HW-Richtungsmarker (ASLRB A25.23, A25.231)',
  'game.humanWave.noneNow': 'Jetzt kann keine Menschenwelle erklärt werden (ASLRB A25.23)',
  'game.humanWave.pickTarget':
    'Klicke auf das gegnerische Hexfeld, auf das die Menschenwelle zielt (ASLRB A25.23)',
  'game.humanWave.pickGrain':
    'Wähle eine Hex Grain: klicke auf einen der HW-Richtungsmarker auf der Karte (ASLRB A25.231)',
  'game.humanWave.declare': {
    one: 'Menschenwelle erklären ({mmc} MMC, {count} Hex)',
    other: 'Menschenwelle erklären ({mmc} MMC, {count} Hexe)',
  },
  'game.humanWave.declareHint':
    'Richtung {hex}: jede angehakte Einheit bewegt sich impulsweise entlang der HW-Richtung mit 8 MF, +1 Moral und nachlässig für den Spielerzug, befreit von Pins, PAATC und Heat of Battle (ASLRB A25.23-A25.234)',
  'game.humanWave.mustEnter':
    '{unit} muss eine Location mit einer bekannten gegnerischen Einheit betreten (ASLRB A25.233)',
  'game.humanWave.mayNotEnter':
    '{unit} darf {hex} in diesem Impuls nicht betreten: nur ihre vorderen Locations oder eine seitliche Location mit einer gegnerischen Einheit (ASLRB A25.2311)',
  'game.humanWave.forwardTo': 'Vorwärts nach',
  'game.humanWave.sideTo': 'Seitwärts nach',
  'game.humanWave.upDownTo': 'Hinauf/hinunter nach',
  'game.humanWave.beneathWire': 'Unter den Stacheldraht',
  'game.humanWave.outOfEntrenchment': 'Aus der Verschanzung',
  'game.humanWave.beneathEntrenchment': 'Unter die Verschanzung',
  'game.humanWave.optionWire': '{unit}: {option} (Ausgangs-dr)',
  'game.humanWave.optionWireOnly': '{unit}: {option} (Ausgangs-dr) (einzige Option)',
  'game.humanWave.optionCost': '{unit}: {option} · {cost} MF',
  'game.humanWave.optionCostOnly': '{unit}: {option} · {cost} MF (einzige Option)',
  'game.humanWave.forcedHint': 'Zur bekannten gegnerischen Einheit gezwungen (ASLRB A25.233)',
  'game.humanWave.wireHint':
    'Ihr eigener Stacheldraht-Ausgangs-dr: die MF, die er kostet, gelten für den Impuls, wenn sie die höchsten sind (ASLRB B26.4, A25.232)',
  'game.humanWave.optionHint': 'Ihre eine Aktion in diesem Impuls (ASLRB A25.232)',
  'game.humanWave.stays': '{unit}: bleibt in diesem Impuls',
  'game.humanWave.drop': '{unit}: {sw} fallen lassen',
  'game.humanWave.dropHint':
    'Eine SW fallen zu lassen kostet keine MF: in jedem Impuls erlaubt (ASLRB D14.31)',
  'game.humanWave.fireHere': 'Jetzt auf diese Menschenwellen-Location feuern',
  'game.humanWave.turnTo':
    'Zuerst zu {hex} wechseln; die verlassene Location kommt danach wieder an die Reihe (ASLRB D14.32)',
  'game.humanWave.inTurnHint':
    '{hex} kommt der Reihe nach dran: eine Location, die du schon verlassen hast oder zu der du zurückgekehrt bist, wird nicht erneut verlassen (ASLRB D14.32)',
  'game.humanWave.inTurn': '{hex} kommt der Reihe nach dran (ASLRB D14.32)',
  'game.humanWave.impulseOverTitle':
    'Menschenwellen-Impuls {impulse} vorbei: Defensive First Fire?',
  'game.humanWave.panelTitle': 'Menschenwelle — Impuls {impulse}',
  'game.humanWave.panelText1':
    'Ihre Menschenwelle Richtung {hex}: jede HW-Einheit tut eine Sache pro Impuls.',
  'game.humanWave.panelText2':
    'Am Ende jedes Impulses darfst du auf die HW-Einheiten in jeder Location feuern, in der sie stehen, eine Location nach der anderen (ASLRB A25.23, D14.32).',
  'game.humanWave.callout': 'Menschenwellen-Impuls {impulse} vorbei · First Fire auf {at}',
  'game.humanWave.cardActive':
    'Menschenwelle: 8 MF pro Impuls, Moral +1, nachlässig; kein Pin, PAATC oder Heat of Battle (ASLRB A25.23)',
  'game.humanWave.cardTurn':
    'Menschenwelle in diesem Spielerzug: Moral +1, sofern nicht gebrochen, nachlässig (ASLRB A25.23)',
  'game.humanWave.cardRange':
    'Entfernungsmarker: darf kein Hexfeld betreten, das weiter von der HW-Hex-Grain entfernt ist (ASLRB A25.2321)',
  'game.movementEntries.minimumMove': {
    one: 'Minimalbewegung nach {hex} ({cost} MF): {units} endet gepinnt und CX (A4.134)',
    other: 'Minimalbewegung nach {hex} ({cost} MF): {units} enden gepinnt und CX (A4.134)',
  },
  'game.movementEntries.moveInto': 'Nach {hex} bewegen',
  'game.movementEntries.moveIntoMf': 'Nach {hex} bewegen · {cost} MF',
  'game.movementEntries.moveIntoMp': 'Nach {hex} bewegen · {cost} MP',
  'game.movementEntries.moveIntoHint':
    '{movers} ziehen nach {hex} (ein Klick auf das Hexfeld bewirkt dasselbe)',
  'game.movementEntries.notEnoughMf': 'Nicht genug MF: doppelte Kosten {cost} (A4.15)',
  'game.movementEntries.shellholeOg': 'Nach {hex} bewegen (als Open Ground)',
  'game.movementEntries.shellholeOgCost': 'Nach {hex} bewegen (als Open Ground) · {cost} MF',
  'game.movementEntries.shellholeOgHint':
    'Zu den Open-Ground-Kosten statt den Granattrichter-Kosten betreten: im Hexfeld für den Rest dieser MPh keine Granattrichter-TEM, und FFMO bis zum Pin (B2.4, B1.13)',
  'game.movementEntries.ntc': 'NTC',
  'game.movementEntries.ntcDrm': 'NTC {drm}',
  'game.movementEntries.ntcDrmTerms': 'NTC {drm} {terms}',
  'game.movementEntries.overrun': '{smc} überrennen ({ntc}; {cost} MF)',
  'game.movementEntries.overrunLeader': '{title}: Leader macht den NTC (befreit alle)',
  'game.movementEntries.overrunLeaderHint':
    'Ein NTC durch den Leader für jede MMC bei ihm; scheitert er, darf keine von ihnen sich in dieser Phase noch bewegen oder handeln (A4.15, A10.1)',
  'game.movementEntries.overrunEach': '{title}: jeder Squad macht seinen eigenen NTC',
  'game.movementEntries.overrunEachHint':
    'Jede MMC macht ihren eigenen NTC, mit dem DRM des Leaders; wer scheitert, bleibt für den Rest der Phase stehen (A4.15, A10.7)',
  'game.movementEntries.overrunHint':
    'Zuerst ein NTC; bei Bestehen das Betreten zu doppelten Kosten; die SMC darf entwischen, sonst sofort CC, wenn sie bleibt (A4.15, A4.151, A4.152)',
  'game.movementEntries.doubleTime': 'Jetzt Double Time (+1 MF, CX)',
  'game.movementEntries.doubleTimeUnit': 'Jetzt Double Time: {unit} (+1 MF, CX)',
  'game.movementEntries.dashing': 'Dash nach {hex}',
  'game.movementEntries.dashingRule': 'Dash nach {hex} (A4.63)',
  'game.movementEntries.dash': 'Dash…',
  'game.movementEntries.dashHint':
    'Über die Straße zu einem Hexfeld auf der anderen Seite: wähle das Zielhexfeld (Kosten für zwei Hexfelder angezeigt). Nicht-Ordnance-First-Fire auf den Stapel auf der Straße ist Area Fire, Ordnance +2 (Case J), für jeden Schützen, für den beide Enden kein Open Ground sind (A4.63)',
  'game.movementEntries.dashNone':
    'Von hier aus kein Zielhexfeld auf der anderen Straßenseite (A4.63)',
  'game.movementEntries.dashBadge': 'Dash {cost} MF',
  'game.movementEntries.dashBadgeRoads': 'Dash {cost} MF · {roads} Straßen',
  'game.movementEntries.dashBadgeWays': 'Dash {cost} MF · {roads} Wege',
  'game.movementEntries.openGround':
    '{hex} ist Open Ground: Dash-Vorteile gelten nur gegen Einheiten, die es nicht sehen können (A4.63, A10.531)',
  'game.movementEntries.via': 'über {hex} · {cost} MF',
  'game.movementEntries.dashBypassLine':
    'sein nächster Schritt kann nur {hex} sein, das Zielhexfeld seines Dash (ASLRB A4.63)',
  'game.movementEntries.viaBypass': 'Bypass {hex} entlang {along} · {cost} MF',
  'game.movementEntries.stays': '{smc} bleibt und kämpft',
  'game.movementEntries.slips': '{smc} entwischt (der ANGREIFER wählt das Hexfeld)',
  'game.movementEntries.with': '{leader} mit {sw}',
  'game.movementEntries.tpbf':
    'Pflicht-TPBF (A8.312): {required} müssen die Einheiten, die {hex} betreten haben, sofort angreifen; bis dahin kein anderes First Fire',
  'game.describe.ammoHe': 'HE',
  'game.describe.ammoAp': 'AP',
  'game.describe.ammoHeat': 'HEAT',
  'game.describe.ammoApcr': 'APCR',
  'game.describe.ammoApds': 'APDS',
  'game.describe.ammoSmoke': 'Smoke',
  'game.describe.ammoWp': 'WP',
  'game.describe.ammoCanister': 'Canister',
  'game.describe.clearWire': 'Stacheldraht',
  'game.describe.clearRubble': 'Trümmer',
  'game.describe.clearRoadblock': 'Straßensperre',
  'game.describe.clearMines': 'Minenfeld',
  'game.describe.clearSetDc': 'gelegte DC',
  'game.describe.noEffect': 'keine Wirkung',
  'game.describe.rofCowered':
    'der Angriff ist gecowert (Original-Pasch, kein anleitender Leader) und seine Einheit wird markiert',
  'game.describe.rofPinned': 'die SW einer gepinnten Einheit kann ROF nicht behalten',
  'game.describe.rofFpf': 'Final Protective Fire behält nie ROF',
  'game.describe.rofAfph': 'keine ROF in der Advancing Fire Phase',
  'game.describe.rofFinal':
    'sie oder ihre bedienende Einheit ist durch Subsequent First Fire oder FPF mit Final Fire markiert, darf also nicht erneut feuern ({rule})',
  'game.describe.rofFirstFired':
    'sie war mit First Fire markiert, ihr Final Fire ist also ein weiterer Schuss ohne ROF (ASLRB A8.41)',
  'game.describe.gunRofIntensive': 'Intensive Fire behält nie ROF',
  'game.describe.gunRofMalfunction': 'die Gun ist ausgefallen',
  'game.describe.gunRofPinned': 'die Gun einer gepinnten Crew kann ROF nicht behalten',
  'game.describe.gunRofArea':
    'Feuer auf den Area Target Type verbraucht die gesamte ROF einer Gun (Intensive Fire bleibt möglich)',
  'game.describe.sniperAttackCause': 'Scharfschützenangriff, {rule}, A17.11',
  'game.describe.woundSeverity': 'Schwere der Verwundung ({cause})',
  'game.describe.manhandleRoll': '{gun} nach {hex} schieben',
  'game.describe.sniperAttackRule': 'Scharfschützenangriff ({rule})',
  'game.describe.modePrep': 'Prep Fire',
  'game.describe.modeFirst': 'Defensive First Fire',
  'game.describe.modeSubsequentFirst': 'Subsequent First Fire',
  'game.describe.modeFpf': 'FPF',
  'game.describe.modeFinal': 'Final Fire',
  'game.describe.modeAdvancing': 'Advancing Fire',
  'game.describe.modeBounding': 'Bounding Fire',
  'game.describe.fire': 'Feuer',
  'game.describe.hobHero': 'Held',
  'game.describe.hobHarden': 'Battle Hardening',
  'game.describe.hobBerserk': 'Berserk',
  'game.describe.hobSurrender': 'Kapitulation',
  'game.describe.hexsideSe': 'Südost',
  'game.describe.hexsideS': 'Süd',
  'game.describe.hexsideSw': 'Südwest',
  'game.describe.hexsideNw': 'Nordwest',
  'game.describe.hexsideN': 'Nord',
  'game.describe.hexsideNe': 'Nordost',
  'game.describe.stepReduced': 'um eine Stufe reduziert',
  'game.describe.wounded': 'verwundet',
  'game.describe.forUnits': {
    one: '{label} ({count} Einheit)',
    other: '{label} ({count} Einheiten)',
  },
  'game.describe.hexLevel': '{hex} Ebene {level}',
  'game.describe.sniperTargetSide': 'der Scharfschütze von {side}',
  'game.describe.sniperTargetEnemy': 'der gegnerische Scharfschütze',
  'game.describe.sniperTargetStack': 'der "?"-Stapel',
  'game.describe.sniperTargetConcealed': 'verdeckte Einheit {n}',
  'game.describe.sniperTargetUnseen': 'ungesehene Einheit {n}',
  'game.describe.strengthColumn': 'Spalte {column}',
  'game.describe.strengthCowered': 'Spalte {from}, Cowering auf Spalte {column}',
  'game.describe.strengthCowerFinal': ', Schützen mit Final Fire markiert',
  'game.describe.strengthConscript': '{unit} Conscript',
  'game.describe.strengthGreen': '{unit} Green, kein Leader in Good Order dabei',
  'game.describe.strengthCowerOne': 'Cowering um eine Spalte',
  'game.describe.strengthCowerTwo': 'Cowering um zwei Spalten',
  'game.describe.strengthCowerMany': 'Cowering um {shift} Spalten',
  'game.describe.strengthCowerTwoWhy': 'Cowering um zwei Spalten (unerfahren: {units})',
  'game.describe.strengthCowerManyWhy': 'Cowering um {shift} Spalten (unerfahren: {units})',
  'game.describe.strengthCowerBelow':
    'Spalte {from}, {cower}, unter Spalte {lowest}: keine Wirkung',
  'game.describe.strengthCowerTo': 'Spalte {from}, {cower} auf Spalte {column}',
  'game.describe.fortifiedSecretNote':
    '+1 befestigtes Gebäude (geheim gehalten: es änderte kein Ergebnis)',
  'game.describe.phaseTurn': 'Zug {turn} — {side} {phase}',
  'game.describe.pbEliminated': 'Pillbox in {hex} samt Inhalt eliminiert: {reason}',
  'game.describe.fortRemovedMines': 'Minenfeld in {hex} entfernt: {reason}',
  'game.describe.fortRemovedDummyMines': 'Attrappen-Minenfeld in {hex} entfernt: {reason}',
  'game.describe.fortRemoved': '{kind} in {hex} entfernt: {reason}',
  'game.describe.clearanceDirected': '{units} (angeleitet von {director})',
  'game.describe.clearanceStart':
    '{units} beginnen mit der Räumung: {what} in {loc}: TI, DR am Ende der CCPh (ASLRB {rule})',
  'game.describe.clearanceStartHazardous':
    '{units} beginnen mit der Räumung: {what} in {loc}: TI, DR am Ende der CCPh, Hazardous Movement (ASLRB {rule})',
  'game.describe.clearanceJoin':
    '{units} beteiligen sich an der Räumung: {what} in {loc}: TI, DR am Ende der CCPh (ASLRB {rule})',
  'game.describe.clearanceJoinHazardous':
    '{units} beteiligen sich an der Räumung: {what} in {loc}: TI, DR am Ende der CCPh, Hazardous Movement (ASLRB {rule})',
  'game.describe.clearanceNoDr':
    'kein Räumungs-DR für {what} in {hex}: keine MMC mehr dabei (ASLRB B24.7)',
  'game.describe.clearanceDr':
    'Räumungs-DR für {what} in {hex}: {dice} ≤ 2? {result} (ASLRB {rule}, B24.8)',
  'game.describe.clearanceDrCasualty':
    'Räumungs-DR für {what} in {hex}: {dice} ≤ 2? {result}; eine Original-12: Verlustreduzierung der Räumenden (ASLRB {rule}, B24.8)',
  'game.describe.clearanceYesTb': 'ja: ein Trail Break',
  'game.describe.clearanceYesRemoved': 'ja: entfernt',
  'game.describe.clearanceNo': 'nein',
  'game.describe.clearanceNoLabor': 'nein; Arbeitsmarker {labor}',
  'game.describe.tbCleared':
    'jede Hexseite von {hex} wird von einem Trail Break überquert: die Trümmer und der TB werden entfernt (ASLRB B24.71)',
  'game.describe.tbMinefield':
    'ein Trail Break durch das Minenfeld in {hex}: Betreten über seine Hexseiten zu doppelten MF/MP ohne Angriff, Verlassen über sie frei (ASLRB B28.61)',
  'game.describe.tbMinefieldGone':
    'die Trail Breaks in {hex} sind verschwunden (ASLRB B24.74, B13.4211)',
  'game.describe.tbRubble':
    'ein Trail Break durch die Trümmer in {hex}: Betreten über seine Hexseiten zu den Kosten vor den Trümmern (ASLRB B24.71)',
  'game.describe.tbRubbleGone':
    'die Trail Breaks in {hex} sind unter herabfallenden Trümmern verschwunden (ASLRB B24.121)',
  'game.describe.roadblockTheHit': 'der Treffer',
  'game.describe.roadblockToHit': 'To Hit gegen die Straßensperre: End-DR {final} gegen {needed}',
  'game.describe.roadblockMissed': 'Straßensperre {where}: {toHit}, verfehlt (ASLRB B29.5)',
  'game.describe.roadblockNoDr':
    'Straßensperre {where}: {toHit}, kein IFT-DR: auf Spalte {column} kein KIA möglich (ASLRB A14.1) (ASLRB B29.5)',
  'game.describe.roadblockKia':
    'Straßensperre {where}: {toHit}, IFT-DR {dr}: KIA, entfernt (ASLRB B29.5)',
  'game.describe.roadblockNoKia':
    'Straßensperre {where}: {toHit}, IFT-DR {dr}: kein KIA (ASLRB B29.5)',
  'game.describe.wireDrop':
    '{unit} lässt {sw} oben auf dem Stacheldraht zurück, um darunter zu gelangen (ASLRB B26.4)',
  'game.describe.fortGrown': 'das Schützenloch wächst auf {capacity}S (ASLRB B27.12)',
  'game.describe.fireNtcPassed':
    '{unit} Kindling-NTC: DR {dr} gegen {target}: bestanden (ASLRB B25.11)',
  'game.describe.fireNtcFailed':
    '{unit} Kindling-NTC: DR {dr} gegen {target}: nicht bestanden, kein Versuch (ASLRB B25.11)',
  'game.describe.kindle':
    '{unit} versucht {hex} zu entzünden: DR {dice} gegen Kindle # {needed}: kein Feuer',
  'game.describe.kindleFlame':
    '{unit} versucht {hex} zu entzünden: DR {dice} gegen Kindle # {needed}: eine Flamme',
  'game.describe.kindleDirected':
    '{unit} (angeleitet von {director}) versucht {hex} zu entzünden: DR {dice} gegen Kindle # {needed}: kein Feuer',
  'game.describe.kindleDirectedFlame':
    '{unit} (angeleitet von {director}) versucht {hex} zu entzünden: DR {dice} gegen Kindle # {needed}: eine Flamme',
  'game.describe.sniperEffectEliminated': 'eliminiert',
  'game.describe.sniperEffectWounded': 'verwundet (A17.1)',
  'game.describe.sniperEffectBroken': 'gebrochen, DM (A10.62)',
  'game.describe.sniperEffectReduced': 'durch Verlust reduziert',
  'game.describe.sniperEffectPinned': 'gepinnt',
  'game.describe.sniperEffectStun': 'seine CE-Crew Stunned (D5.34)',
  'game.describe.sniperEffectStunRecall': 'seine CE-Crew STUNned und Recalled (D5.34)',
  'game.describe.sniperEffectImmobilized': 'immobilized (A14.33)',
  'game.describe.sniperEffectCrewBroken': 'seine Inherent Crew gebrochen (A14.33)',
  'game.describe.sniperEffectCrewPinned': 'seine Inherent Crew gepinnt (A14.33)',
  'game.describe.sniperEffectNone': 'keine weitere Wirkung',
  'game.describe.sniperEffectDummy': 'ein Attrappenstapel, eliminiert',
  'game.describe.sniperEffectDummies': 'Attrappen, eliminiert',
  'game.describe.sniperEffectUnseen': 'keine sichtbare Wirkung: sie behält ihr "?" (A12.121)',
  'game.describe.sniperEffectOwnUnseen':
    '{effect}; sie behält ihr "?", der Gegner sieht keine Wirkung (A12.121)',
  'game.describe.sniperEffectCited': '{effect} (A14.3, {rules})',
  'game.describe.sniperEffectRule': '{effect} (A14.3)',
  'game.describe.sniperAttackResult':
    'Scharfschützenangriff von {side} (dr {dr}) auf {target} in {location}: {result}',
  'game.describe.sniperCheck':
    'Scharfschützentest von {side} in {location}: DR {dr}: {result} (A14.4)',
  'game.describe.sniperCheckBy':
    'Scharfschützentest von {side} in {location} durch {units} (jetzt TI): DR {dr}: {result} (A14.4)',
  'game.describe.sniperCheckEliminated': 'der Scharfschütze ist eliminiert',
  'game.describe.sniperCheckPinned': 'der Scharfschütze ist gepinnt',
  'game.describe.sniperPinnedByCheck':
    'Scharfschütze von {side} durch den Scharfschützentest von {by} gepinnt (A14.4): kein weiterer Angriff und keine Versetzung in diesem Spielerzug',
  'game.describe.sniperPinnedByAttack':
    'Scharfschütze von {side} durch den Scharfschützen von {by} gepinnt (A14.31): kein weiterer Angriff und keine Versetzung in diesem Spielerzug',
  'game.describe.sniperUnpinned': 'Scharfschütze von {side} ist nicht mehr gepinnt (A14.31)',
  'game.describe.sniperPinnedForfeit':
    'SAN {total}: der Scharfschütze von {side} ist gepinnt und verzichtet auf den Angriff (A14.31)',
  'game.describe.sniperEliminatedByCheck':
    'Scharfschütze von {side} durch den Scharfschützentest von {by} eliminiert: SAN jetzt {san} (A14.4)',
  'game.describe.sniperEliminatedByCheckRemoved':
    'Scharfschütze von {side} durch den Scharfschützentest von {by} eliminiert: SAN jetzt {san}, der Spielstein wird entfernt: keine weiteren Scharfschützenangriffe (A14.4, A14.1)',
  'game.describe.sniperEliminatedByAttack':
    'Scharfschütze von {side} durch den Scharfschützen von {by} eliminiert: SAN jetzt {san} (A14.4)',
  'game.describe.sniperEliminatedByAttackRemoved':
    'Scharfschütze von {side} durch den Scharfschützen von {by} eliminiert: SAN jetzt {san}, der Spielstein wird entfernt: keine weiteren Scharfschützenangriffe (A14.4, A14.1)',
  'game.describe.sniperDropped':
    'SAN {total}: der Scharfschützen-Spielstein von {side} wird entfernt, der ausgelöste Angriff findet also nicht statt (A14.1)',
  'game.describe.attackFpPart': '{unit}: {base} → {fp} FP',
  'game.describe.attackFpPartWhy': '{unit}: {base} → {fp} FP ({why})',
  'game.describe.attackAreaConcealed': {
    one: 'gegen die verdeckte Einheit, Area Fire: {fp} FP → Spalte {column}',
    other: 'gegen die verdeckten Einheiten, Area Fire: {fp} FP → Spalte {column}',
  },
  'game.describe.attackAreaConcealedNoColumn': {
    one: 'gegen die verdeckte Einheit, Area Fire: {fp} FP → keine Spalte',
    other: 'gegen die verdeckten Einheiten, Area Fire: {fp} FP → keine Spalte',
  },
  'game.describe.attackAreaMgLong':
    'gegen Infanterie jenseits von 16 Hexfeldern, Area Fire: {fp} FP → Spalte {column}',
  'game.describe.attackAreaMgLongNoColumn':
    'gegen Infanterie jenseits von 16 Hexfeldern, Area Fire: {fp} FP → keine Spalte',
  'game.describe.attackDetailFp': 'FP: {mods}',
  'game.describe.attackDetailAreaFp': 'Area-Fire-FP: {mods}',
  'game.describe.attackDetailDrm': 'DRM: {mods}',
  'game.describe.rowStrength': 'Stärke',
  'game.describe.rowAreaFire': 'Area Fire',
  'game.describe.rowRoll': 'Wurf',
  'game.describe.rowDrmAll': 'DRM, alle',
  'game.describe.rowDirected': 'Angeleitet',
  'game.describe.rowMol': 'MOL',
  'game.describe.rowResult': 'Ergebnis',
  'game.describe.rowStrengthValue': '{fp} FP → {strength}',
  'game.describe.rowDr': 'DR {dr}',
  'game.describe.rowDrmNone': 'keiner',
  'game.describe.rowAreaConcealed': {
    one: 'gegen die verdeckte Einheit: {fp} FP → Spalte {column}',
    other: 'gegen die verdeckten Einheiten: {fp} FP → Spalte {column}',
  },
  'game.describe.rowAreaConcealedNoColumn': {
    one: 'gegen die verdeckte Einheit: {fp} FP → keine Spalte',
    other: 'gegen die verdeckten Einheiten: {fp} FP → keine Spalte',
  },
  'game.describe.rowAreaMgLong':
    'gegen Infanterie jenseits von 16 Hexfeldern ({rule}): {fp} FP → Spalte {column}',
  'game.describe.rowAreaMgLongNoColumn':
    'gegen Infanterie jenseits von 16 Hexfeldern ({rule}): {fp} FP → keine Spalte',
  'game.describe.setDcTitle': 'Gelegte DC → {where}',
  'game.describe.setDcText':
    'Gelegte DC detoniert in {where}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm} (keine TEM; ASLRB A23.71)',
  'game.describe.thrownDcTitle': '{thrower} → {hex} · Geworfene DC',
  'game.describe.thrownDcTitleOwn': '{thrower} → Location des Werfers {hex} · Geworfene DC',
  'game.describe.thrownDcText':
    'Geworfene DC ({thrower}) auf {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.thrownDcTextOwn':
    'Geworfene DC ({thrower}) auf die Location des Werfers {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.attackTitle': '{firers} → {hex} · {kind}',
  'game.describe.residualFp': 'Residual FP',
  'game.describe.attackWithMol': '{mode} mit einem MOL',
  'game.describe.attackSnapShot': '{kind} (Snap Shot)',
  'game.describe.attackSpraying': '{kind} (Spraying Fire)',
  'game.describe.attackSnapShotAt': '{kind} (Snap Shot auf {hexes})',
  'game.describe.molThrowsAt': '{unit} wirft ihn auf {target}',
  'game.describe.molRollToKill': 'DR {dr}: der MOL-To-Kill-DR',
  'game.describe.molText':
    '{mode} mit einem MOL auf {target} in {hex}: DR {dr}, der To-Kill-DR; kein IFT-Angriff, keine andere ungepanzerte Einheit in seiner Location (ASLRB A22.612)',
  'game.describe.molThrows': '{unit} wirft ihn: +4 FP nach allen Modifikationen (ASLRB A22.611)',
  'game.describe.rowFiredBy': 'Abgefeuert von',
  'game.describe.firedByPair':
    '{first} und {second} als nicht qualifizierte MMC (ASLRB A21.13): B# -2, ROF eins weniger',
  'game.describe.attackPair': '{mode} ({first} und {second} als nicht qualifizierte MMC, A21.13)',
  'game.describe.attackText': '{kind} auf {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.attackFlameWp':
    'WP-Flammen-DR in {loc}: {dice} gegen Kindle # {needed}: kein Feuer (ASLRB A24.32)',
  'game.describe.attackFlameWpFlame':
    'WP-Flammen-DR in {loc}: {dice} gegen Kindle # {needed}: eine Flamme (ASLRB A24.32)',
  'game.describe.attackFlame':
    '{source}-Feuer in {hex}: Flammen-DR {dice} gegen Kindle # {needed}: kein Feuer (ASLRB B25.12, B25.13)',
  'game.describe.attackFlameFlame':
    '{source}-Feuer in {hex}: Flammen-DR {dice} gegen Kindle # {needed}: eine Flamme (ASLRB B25.12, B25.13)',
  'game.describe.fireFlame': 'Eine Flamme in {loc}',
  'game.describe.fireFlameFrom': 'Eine Flamme in {loc} aus {from}',
  'game.describe.fireFlameScenario': 'Eine Flamme in {loc} (Szenario)',
  'game.describe.fireFlameFromScenario': 'Eine Flamme in {loc} aus {from} (Szenario)',
  'game.describe.fireBlaze':
    'GROSSBRAND in {loc} — kein Betreten; seine Einheiten müssen es bis zum Ende der nächsten RtPh verlassen; +3 Rauch (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeRubble':
    'GROSSBRAND in {loc}: brennende Trümmer — kein Betreten; seine Einheiten müssen es bis zum Ende der nächsten RtPh verlassen; +3 Rauch (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeScenario':
    'GROSSBRAND in {loc} (Szenario) — kein Betreten; seine Einheiten müssen es bis zum Ende der nächsten RtPh verlassen; +3 Rauch (ASLRB B25.2, B25.4)',
  'game.describe.smokeDriftCounter':
    'Smoke treibt vom SMOKE-Spielstein in {loc} windabwärts: verteilter Smoke (+{drm}) in {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftBlaze':
    'Smoke treibt vom Großbrand in {loc} windabwärts: verteilter Smoke (+{drm}) in {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftWpCounter':
    'WP treibt vom SMOKE-Spielstein in {loc} windabwärts: verteilter WP (+{drm}) in {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftWpBlaze':
    'WP treibt vom Großbrand in {loc} windabwärts: verteilter WP (+{drm}) in {hexes} (ASLRB A24.61)',
  'game.describe.driftGoneCounter':
    'Der Rauchschleier vom SMOKE-Spielstein in {loc} in {hexes} wird entfernt: {why} (ASLRB A24.61)',
  'game.describe.driftGoneBlaze':
    'Der Rauchschleier vom Großbrand in {loc} in {hexes} wird entfernt: {why} (ASLRB A24.61)',
  'game.describe.driftGoneSource': 'seine Quelle ist verschwunden',
  'game.describe.driftGoneWind': 'der Wind hat gedreht',
  'game.describe.driftGoneDispersed':
    'seine Quelle ist verteilt: der am weitesten getriebene Spielstein verschwindet',
  'game.describe.flameGoneOut': 'Die Flamme in {loc} wird gelöscht',
  'game.describe.flameGoneRubble': 'Die Flamme in {loc} wird von den Trümmern erstickt',
  'game.describe.flameGone': 'Die Flamme in {loc} erlischt',
  'game.describe.blazeCheckBlaze':
    'Großbrand-DR für die Flamme in {loc}: {dice} gegen Spread # {needed}: ein Großbrand (ASLRB B25.151)',
  'game.describe.blazeCheckOut':
    'Großbrand-DR für die Flamme in {loc}: {dice} gegen Spread # {needed}: die Flamme erlischt (ASLRB B25.151)',
  'game.describe.blazeCheckFlame':
    'Großbrand-DR für die Flamme in {loc}: {dice} gegen Spread # {needed}: weiterhin eine Flamme (ASLRB B25.151)',
  'game.describe.spreadGust':
    'Böen: der Großbrand in {from} breitet sich windabwärts nach {to} aus: eine Flamme (ASLRB B25.651)',
  'game.describe.spreadGustFar':
    'Böen: der Großbrand in {from} breitet sich zwei Hexfelder windabwärts nach {to} aus: eine Flamme (ASLRB B25.651)',
  'game.describe.spreadHeavy':
    'Starker Wind: der Großbrand in {from} breitet sich windabwärts nach {to} aus: eine Flamme (ASLRB B25.63)',
  'game.describe.spread':
    'Feuerausbreitung von {from} nach {to}: DR {dice} gegen Spread # {needed}: keine Ausbreitung (ASLRB B25.6)',
  'game.describe.spreadFlame':
    'Feuerausbreitung von {from} nach {to}: DR {dice} gegen Spread # {needed}: eine Flamme (ASLRB B25.6)',
  'game.describe.gustSelect': {
    one: 'Böen: Zufallsauswahl unter {candidates}: {chosen} breitet sich zwei Hexfelder aus (ASLRB B25.651)',
    other:
      'Böen: Zufallsauswahl unter {candidates}: {chosen} breiten sich zwei Hexfelder aus (ASLRB B25.651)',
  },
  'game.describe.fireEliminated': '{units} im Großbrand in {loc} eliminiert (ASLRB B25.4)',
  'game.describe.fireEscapeBreak':
    '{unit} bricht freiwillig, um aus dem Großbrand zu flüchten (ASLRB B25.4)',
  'game.describe.fireEscapeMove': '{unit} bewegt sich aus dem Großbrand nach {hex} (ASLRB B25.4)',
  'game.describe.fireEscapeMoveInterdicted':
    '{unit} bewegt sich aus dem Großbrand nach {hex}, unter Interdiction (ASLRB B25.4)',
  'game.describe.fireEscapeStay': '{unit} bleibt im Großbrand (ASLRB B25.4)',
  'game.describe.extinguishOut':
    '{units} bekämpfen die Flamme in {loc} (TI): Räumungs-DR {dice}: die Flamme ist gelöscht (ASLRB B24.72)',
  'game.describe.extinguishHampered':
    '{units} bekämpfen die Flamme in {loc} (TI): Räumungs-DR {dice}: gehemmt: kein Großbrand in diesem Spielerzug (ASLRB B24.72)',
  'game.describe.extinguishNoEffect':
    '{units} bekämpfen die Flamme in {loc} (TI): Räumungs-DR {dice}: keine Wirkung (ASLRB B24.72)',
  'game.describe.extinguishLabor':
    '{units} bekämpfen die Flamme in {loc} (TI): Räumungs-DR {dice}: keine Wirkung; beim nächsten Mal Arbeitsmarker {labor} (ASLRB B24.72)',
  'game.describe.rubbleCheckCollapses':
    'Trümmer-dr für {loc}: {dr} gegen das {kia}KIA: das Gebäude stürzt ein (ASLRB B24.11)',
  'game.describe.rubbleCheckStands':
    'Trümmer-dr für {loc}: {dr} gegen das {kia}KIA: es bleibt stehen (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneCollapses':
    'Trümmer-dr für {loc}: {dr} +{drm} Stein gegen das {kia}KIA: das Gebäude stürzt ein (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneStands':
    'Trümmer-dr für {loc}: {dr} +{drm} Stein gegen das {kia}KIA: es bleibt stehen (ASLRB B24.11)',
  'game.describe.rubbleWholeDown':
    'Einsturz-dr für das ganze Hexfeld {hex}: {dr}: das ganze Hexfeld stürzt ein (ASLRB B24.11)',
  'game.describe.rubbleWholeStands':
    'Einsturz-dr für das ganze Hexfeld {hex}: {dr}: die unteren Ebenen bleiben stehen (ASLRB B24.11)',
  'game.describe.rubbleFromLevel': '{hex} ab Ebene {level} aufwärts',
  'game.describe.rubble': '{where} ist {kind}-Trümmer {note}',
  'game.describe.rubbleBurning': '{where} ist {kind}-Trümmer, brennend {note}',
  'game.describe.rubbleByCollapse': '(das brennende Gebäude ist eingestürzt, ASLRB B25.66)',
  'game.describe.rubbleByFalling': '(herabfallende Trümmer, ASLRB B24.121)',
  'game.describe.rubbleBySsr': '(Szenario)',
  'game.describe.rubbleFallsInto':
    'DR für herabfallende Trümmer aus {hex}: farbiger Würfel {colored}, weißer Würfel {white}: sie fallen über die Hexseite {hexside} nach {to} (ASLRB B24.12)',
  'game.describe.rubbleFallsOff':
    'DR für herabfallende Trümmer aus {hex}: farbiger Würfel {colored}, weißer Würfel {white}: sie fallen über die Hexseite {hexside} von der Karte (ASLRB B24.12)',
  'game.describe.rubbleStays':
    'DR für herabfallende Trümmer aus {hex}: farbiger Würfel {colored}, weißer Würfel {white}: sie bleiben liegen (ASLRB B24.12)',
  'game.describe.rubbleCrushed':
    '{units} von den herabfallenden Trümmern aus {hex} zerquetscht (ASLRB B24.11, B24.121)',
  'game.describe.rubbleBuried':
    '{units} unter den Trümmern von {hex} begraben (ASLRB B24.11, B24.121)',
  'game.describe.rubbleCollapse':
    'Einsturz: {chosen} (Zufallsauswahl unter {candidates}) (ASLRB B25.66)',
  'game.describe.fireLaneHexGrain': 'die Hex Grain',
  'game.describe.fireLaneAltGrainLeft': 'die linke Alternate Hex Grain',
  'game.describe.fireLaneAltGrainRight': 'die rechte Alternate Hex Grain',
  'game.describe.fireLaneFpIn': '{fp} FP in {hex}',
  'game.describe.fireLanePlaced':
    'Fire Lane {lane} ({mg}) entlang {grain} bis {end} platziert: {locations} (A9.22)',
  'game.describe.fireLanePlacedGaps':
    'Fire Lane {lane} ({mg}) entlang {grain} bis {end} platziert: {locations}; {gaps} außerhalb ihrer LOS oder Reichweite (A9.22)',
  'game.describe.fireLaneCancelled': 'Fire Lane {lane} aufgehoben: {reason} (A9.223)',
  'game.describe.fireLaneNone': 'Keine Fire Lane vom {mg}: {reason}',
  'game.describe.fireLaneMalfunction':
    'Fire Lane {lane} lässt das {mg} ausfallen (Original-DR {dr}, A9.223)',
  'game.describe.swMalfunctioned': '{unit} lässt {sw} absichtlich ausfallen (A9.73)',
  'game.describe.swDestroyed': '{unit} zerstört {sw} (A9.73)',
  'game.describe.swDestroyedMa': '{unit} zerstört seine Hauptbewaffnung (A9.73)',
  'game.describe.dmDismantled': '{unit} zerlegt {sw} (A9.8)',
  'game.describe.dmReassembled': '{unit} setzt {sw} wieder zusammen (A9.8)',
  'game.describe.wreckBurning':
    '{vehicle} brennt: End-To-Kill-DR {dr} ist höchstens die Hälfte der End-TK# {limit} (C7.6)',
  'game.describe.wreckBurningFt':
    '{vehicle} brennt: der FT-Kill-DR {dr} liegt unter der TK# {limit} (C7.6)',
  'game.describe.wreckBurningFt2': '{vehicle} brennt: ein Original-FT-To-Kill-DR von 2 (C7.344)',
  'game.describe.wreckBurningMol':
    '{vehicle} brennt: der MOL-Kill-DR {dr} liegt unter der TK# {limit} (A22.612)',
  'game.describe.wreckBurningArea':
    '{vehicle} brennt: End-DR {dr} ist höchstens die Hälfte des K/#-DR {limit} (C1.55)',
  'game.describe.wreckBurningCc':
    '{vehicle} brennt: CC-DR {dr} ist höchstens die Hälfte des CCV {limit} (A11.5)',
  'game.describe.wreckBurningCcUnlikely':
    '{vehicle} brennt: eine 1 auf dem Würfel nach einer Original-2 (A11.501)',
  'game.describe.wreckBurningMines': '{vehicle} brennt: ein 4KIA-Angriff durch A-T-Minen (B28.52)',
  'game.describe.wreckBurningVehicleLine':
    '{vehicle} brennt: End-DR {dr} ist höchstens die Hälfte der Vernichtungszahl {limit} (A7.308)',
  'game.describe.wreckBurningVehicleLineUnlikely':
    '{vehicle} brennt: eine 1 beim Unlikely-Kill-dr (A7.309)',
  'game.describe.passengersBoarded': '{units} sind in {vehicle} eingestiegen (D6.4)',
  'game.describe.gunLimbered':
    '{unit} protzt {gun} auf: keiner von beiden feuert in diesem Spielerzug noch (C10.2)',
  'game.describe.gunUnlimbered':
    '{unit} protzt {gun} ab: keiner von beiden feuert in diesem Spielerzug noch (C10.2)',
  'game.describe.gunLimberedMany':
    '{unit} protzen {gun} auf: weder die Gun noch sie feuern in diesem Spielerzug noch (C10.2, C10.111)',
  'game.describe.gunUnlimberedMany':
    '{unit} protzen {gun} ab: weder die Gun noch sie feuern in diesem Spielerzug noch (C10.2, C10.111)',
  'game.describe.towHooked': '{vehicle} kuppelt {gun} an ({crew}); alle sind TI (C10.11)',
  'game.describe.towHookedLoad':
    '{vehicle} kuppelt {gun} an und lädt {crew}; alle sind TI (C10.11)',
  'game.describe.towHookFailed':
    '{vehicle} kann {gun} nicht ankuppeln: {crew} ist nicht mehr ungepinnt und in Good Order daneben (D5.43)',
  'game.describe.towHookFailedMany':
    '{vehicle} kann {gun} nicht ankuppeln: {crew} sind nicht mehr alle ungepinnt und in Good Order daneben (D5.43)',
  'game.describe.towUnhooked': '{vehicle} kuppelt {gun} ab; {crew} übernimmt sie (C10.12)',
  'game.describe.towUnhookedMany':
    '{vehicle} kuppelt {gun} ab; {crew} übernehmen sie (C10.12, C10.111)',
  'game.describe.towUnhookFailed':
    '{vehicle} kann {gun} nicht abkuppeln: {crew} ist nicht mehr in der Lage, sie zu übernehmen (D5.43)',
  'game.describe.towUnhookFailedMany':
    '{vehicle} kann {gun} nicht abkuppeln: {crew} sind nicht mehr alle in der Lage, sie zu übernehmen (D5.43)',
  'game.describe.porteeLoaded': '{crew} lädt {gun} en portee auf {vehicle} (C10.51)',
  'game.describe.porteeUnloaded': '{crew} lädt {gun} von {vehicle} ab (C10.51)',
  'game.describe.porteeFailed':
    '{crew} kann {gun} nicht auf- bzw. abladen: in ihrer MPh gepinnt oder gebrochen (C10.51)',
  'game.describe.vehicleAbandoned': 'Die Crew von {vehicle} gibt es auf: {crew} zu Fuß (D5.41)',
  'game.describe.vehicleAbandonedUnhook':
    'Die Crew von {vehicle} gibt es auf und kuppelt {gun} ab: {crew} zu Fuß (D5.41)',
  'game.describe.vehicleReentered': '{crew} steigt als Crew in {vehicle} ein (D5.42)',
  'game.describe.vehicleReenteredHook':
    '{crew} steigt als Crew in {vehicle} ein und kuppelt {gun} an (D5.42, C10.11)',
  'game.describe.vehicleReenterFailed':
    '{crew} kann nicht in {vehicle} einsteigen: in ihrer MPh gepinnt oder gebrochen (D5.42)',
  'game.describe.passengersUnloaded': '{units} unter {vehicle} abgesessen (D6.5)',
  'game.describe.passengerForcedRout':
    '{unit}, an Bord des aufgegebenen {vehicle} gebrochen, flüchtet unter DM darunter (D6.1)',
  'game.describe.passengerSurvived':
    '{unit} Überlebens-DR {dice} ≤ CS {cs}: kommt unter dem Wrack von {vehicle} heraus (D6.9)',
  'game.describe.passengerLost':
    '{unit} Überlebens-DR {dice} > CS {cs}: mit {vehicle} verloren (D6.9)',
  'game.describe.passengerBurned':
    '{unit} geht mit dem brennenden Wrack von {vehicle} verloren (A7.308)',
  'game.describe.passengerCc':
    '{unit} geht mit {vehicle} verloren, im Nahkampf eliminiert (A11.611)',
  'game.describe.passengerNoSurvival':
    '{unit} geht mit {vehicle} verloren: kein Überlebens-DR (D6.9)',
  'game.describe.vehicleLineKill':
    '{vehicle} auf der ★-Vehicle-Zeile, {column} FP: End-DR {dr} < Kill {kill}, eliminiert (A7.308)',
  'game.describe.vehicleLineBurning':
    '{vehicle} auf der ★-Vehicle-Zeile, {column} FP: End-DR {dr} ≤ Hälfte von Kill {kill}, ein brennendes Wrack (A7.308)',
  'game.describe.vehicleLineImmobilized':
    '{vehicle} auf der ★-Vehicle-Zeile, {column} FP: End-DR {dr} = Kill {kill}, immobilized (A7.308)',
  'game.describe.vehicleLineNone':
    '{vehicle} auf der ★-Vehicle-Zeile, {column} FP: End-DR {dr} > Kill {kill}, keine Wirkung (A7.308)',
  'game.describe.vehicleLineUnlikely': '(Unlikely-Kill-dr {dr}, A7.309)',
  'game.describe.unarmoredTkKill':
    '{ammo}-Treffer auf ungepanzertes {vehicle}: TK-DR {dice} < {tk}, zerstört (D6.71)',
  'game.describe.unarmoredTkImmobilized':
    '{ammo}-Treffer auf ungepanzertes {vehicle}: TK-DR {dice} = {tk}, immobilized (D6.71)',
  'game.describe.unarmoredTkMiss':
    '{ammo}-Treffer auf ungepanzertes {vehicle}: TK-DR {dice} > {tk}, keine Wirkung (D6.71, C7.311)',
  'game.describe.unarmoredTkDud':
    '{ammo}-Treffer auf ungepanzertes {vehicle}: TK-DR {dice}, ein Blindgänger (C7.35)',
  'game.describe.generalCollateral':
    'Allgemeiner Kollateralangriff auf Crew und Passagiere von {vehicle}: {column} FP, DR {dr}: {result} (D.8B)',
  'game.describe.specificCollateral':
    'Spezifischer Kollateralangriff auf Crew und Passagiere von {vehicle}: {column} FP, DR {dr}: {result} (D.8A)',
  'game.describe.wreckBurningRedCs': '(rote CS#: -1 auf den DR)',
  'game.describe.crewSurvivalYes':
    '{vehicle} Crew-Überlebens-DR {dice} ≤ CS {cs}: seine Crew überlebt, unter dem Wrack in Hazardous Movement (D5.6)',
  'game.describe.crewSurvivalNo':
    '{vehicle} Crew-Überlebens-DR {dice} > CS {cs}: seine Crew ist verloren (D5.6)',
  'game.describe.crewSurvivalNone':
    '{vehicle}: eine kleingeschriebene cs# gibt seiner Crew keinen Crew-Überlebens-DR (D5.6)',
  'game.describe.immobTcPassed':
    '{vehicle} Immobilisierungs-TC {dice} gegen {morale}: die Crew bleibt (D5.5)',
  'game.describe.immobTcFailed':
    '{vehicle} Immobilisierungs-TC {dice} gegen {morale}: die Crew steigt darunter aus; das Fahrzeug ist aufgegeben (D5.5)',
  'game.describe.immobTcWouldHave': 'Ein Original-DR von 5 hätte es zerstört oder geschockt:',
  'game.describe.wreckSpreadFlame':
    'Das brennende {vehicle} breitet Feuer nach {to} aus: DR {dice} ≥ {needed}, eine Flamme (B25.6)',
  'game.describe.wreckSpreadNone':
    'Das brennende {vehicle} breitet kein Feuer nach {to} aus: DR {dice} < {needed} (B25.6)',
  'game.describe.wreckSpreadHeavy':
    'Starker Wind: das brennende {vehicle} breitet Feuer nach {to} aus, eine Flamme (B25.63)',
  'game.describe.wreckSpreadGust':
    'Böen: das brennende {vehicle} breitet Feuer nach {to} aus, eine Flamme (B25.651)',
  'game.describe.wreckBlazeGone':
    '{loc} ist ein Großbrand: das brennende Wrack von {vehicle} wird entfernt (B25.14)',
  'game.describe.swAssembled': '{rule}: {unit} setzt {sw} zusammen',
  'game.describe.onceDrNmcConcealment':
    'jede MMC in Good Order, die nicht mit einem Leader in Good Order gestapelt ist, macht einen NMC',
  'game.describe.onceDrHalted':
    '{leader} und jede mit ihm gestapelte Einheit sind in Spielzug {turn} angehalten: keine Aktion außer Flucht oder Nahkampf',
  'game.describe.onceDrHaltedIn':
    '{leader} in {hex} und jede mit ihm gestapelte Einheit sind in Spielzug {turn} angehalten: keine Aktion außer Flucht oder Nahkampf',
  'game.describe.onceDrHaltedLeader':
    'der Leader und jede mit ihm gestapelte Einheit sind in Spielzug {turn} angehalten: keine Aktion außer Flucht oder Nahkampf',
  'game.describe.onceDrSpent': 'keine Wirkung; der dr ist verbraucht',
  'game.describe.onceDr': '{rule}: dr {dr} (benötigt < {turn}) — {outcome}',
  'game.describe.onceDrNmcLosesConcealment':
    'NMC {unit}: DR {dr} → {final} gegen {morale} — nicht bestanden: verliert ihre Verdeckung',
  'game.describe.onceDrNmcFailed':
    'NMC {unit}: DR {dr} → {final} gegen {morale} — nicht bestanden (keine Wirkung)',
  'game.describe.onceDrNmcPassed': 'NMC {unit}: DR {dr} → {final} gegen {morale} — bestanden',
  'game.describe.onceDrRallied': {
    one: '{rule}: {units} sammelt sich automatisch neben {leader}',
    other: '{rule}: {units} sammeln sich automatisch neben {leader}',
  },
  'game.describe.leaderReliefCheck':
    '{rule}: {leader} ({unit}) hat seinen Moraltest nicht bestanden und wird abgelöst: für den Rest der Partie gepinnt; {replacement} tritt in Zug {turn} ein',
  'game.describe.leaderReliefMc':
    '{rule}: {leader} ({unit}) hat einen MC nicht bestanden und wird abgelöst: für den Rest der Partie gepinnt; {replacement} tritt in Zug {turn} ein',
  'game.describe.edgeNorth': 'Nord',
  'game.describe.edgeEast': 'Ost',
  'game.describe.edgeSouth': 'Süd',
  'game.describe.edgeWest': 'West',
  'game.describe.entryAfterFireReinforcements': 'Verstärkungen',
  'game.describe.entryAfterFire':
    '{rule}: erster Feuerangriff von {firer} (Zug {firedOn}): {side} {group} treten in Zug {turn} ein',
  'game.describe.entryAfterFireEdge':
    '{rule}: erster Feuerangriff von {firer} (Zug {firedOn}): {side} {group} treten in Zug {turn} am Kartenrand {edge} ein',
  'game.describe.entryAfterFireTheir':
    '{rule}: ihr erster Feuerangriff (Zug {firedOn}): {side} {group} treten in Zug {turn} ein',
  'game.describe.entryAfterFireTheirEdge':
    '{rule}: ihr erster Feuerangriff (Zug {firedOn}): {side} {group} treten in Zug {turn} am Kartenrand {edge} ein',
  'game.describe.reinforcementAppears': 'Verstärkung für {side} erscheint: {units} in {hexes}',
  'game.describe.reinforcementDelayed': {
    one: 'Verstärkung für {side} kann nicht erscheinen: kein Hexfeld zum Aufstellen; fällig in Zug {turn}',
    other:
      'Verstärkungen für {side} können nicht erscheinen: kein Hexfeld zum Aufstellen; fällig in Zug {turn}',
  },
  'game.describe.reserveKept': {
    one: '{side} hat {count} Einheit zurückgehalten: sie tritt in Zug {turn} am Kartenrand {edges} ein',
    other:
      '{side} hat {count} Einheiten zurückgehalten: sie treten in Zug {turn} am Kartenrand {edges} ein',
  },
  'game.describe.reserveKeptLabel': {
    one: '{side} hat {count} Einheit zurückgehalten ({label}): sie tritt in Zug {turn} am Kartenrand {edges} ein',
    other:
      '{side} hat {count} Einheiten zurückgehalten ({label}): sie treten in Zug {turn} am Kartenrand {edges} ein',
  },
  'game.describe.weatherBegins': 'Wetter-DR {dr}: {sky} beginnt',
  'game.describe.weatherEnds': 'Wetter-DR {dr}: {sky} endet',
  'game.describe.weatherNoChange': 'Wetter-DR {dr}: keine Änderung',
  'game.describe.weatherNow': 'Wetter jetzt: {weather}',
  'game.describe.noLosText': '{kind} auf {hex} aus {from}: {why} — {units} haben umsonst gefeuert',
  'game.describe.noLosTextDr':
    '{kind} auf {hex} aus {from}: {why} — {units} haben umsonst gefeuert (DR {dr} für Ausfall und ROF)',
  'game.describe.noLosTextDrCowers':
    '{kind} auf {hex} aus {from}: {why} — {units} haben umsonst gefeuert (DR {dr} für Ausfall und ROF, Cowering)',
  'game.describe.noLosObstructed':
    'LOS behindert: ein FT kann dadurch nicht auf Long Range angreifen (ASLRB A22.32)',
  'game.describe.noLosBlocked': 'keine LOS ({blockers})',
  'game.describe.noDrText':
    '{kind} auf {hex}: {fp} FP → Spalte {column}, DRM {drm}: kein DR gewürfelt, da selbst der beste Wurf dort kein Ergebnis bringen könnte (ASLRB A14.1)',
  'game.describe.noDrTextNoColumn':
    '{kind} auf {hex}: {fp} FP → keine Spalte, DRM {drm}: kein DR gewürfelt, da selbst der beste Wurf dort kein Ergebnis bringen könnte (ASLRB A14.1)',
  'game.describe.resultConcealed': '? (verdeckt): {result} (End-DR {dr})',
  'game.describe.resultCritical': '{unit}: mit ihrer Gun eliminiert (kritischer Treffer)',
  'game.describe.resultLine': '{unit}: {result} (End-DR {dr})',
  'game.describe.resultLineOwn': '{unit}: {result} (End-DR {dr}: {own})',
  'game.describe.resultLineNoCheck':
    '{unit}: {result} (End-DR {dr}) — keine Wirkung: bereits gepinnt oder gebrochen (ein PTC betrifft nur ungebrochene, ungepinnte Einheiten)',
  'game.describe.resultLineOwnNoCheck':
    '{unit}: {result} (End-DR {dr}: {own}) — keine Wirkung: bereits gepinnt oder gebrochen (ein PTC betrifft nur ungebrochene, ungepinnte Einheiten)',
  'game.describe.resultRow': '{unit}: End-DR {dr}',
  'game.describe.resultRowNoCheck': 'keine Wirkung (bereits gepinnt oder gebrochen)',
  'game.describe.dmPlaced': '{units}: unter DM gestellt (der Angriff konnte einen NMC verursachen)',
  'game.describe.rofKept':
    '{sw} behält ROF (farbiger dr {dr} ≤ {rof}): sie darf in dieser Phase erneut feuern',
  'game.describe.rofLostExceeded': '{sw} verliert ROF: farbiger dr {dr} > {rof}',
  'game.describe.rofLost': '{sw} verliert ROF: {why}',
  'game.describe.residualHalf': 'Hälfte der Spalte {column}: {half}',
  'game.describe.residualOutside': {
    one: '−{count} Spalte für +{count} DRM von außerhalb des Hexfelds',
    other: '−{count} Spalten für +{count} DRM von außerhalb des Hexfelds',
  },
  'game.describe.residualAirBurst': {
    one: '+{count} Spalte (Air Burst)',
    other: '+{count} Spalten (Air Burst)',
  },
  'game.describe.residualLeft': 'Residual FP {fp} in {hex} hinterlassen',
  'game.describe.residualLeftWhy': 'Residual FP {fp} in {hex} hinterlassen ({why})',
  'game.describe.rofDeclined':
    '{sw} verzichtet auf ihre ROF: {fp} Residual FP in {hex} hinterlassen',
  'game.describe.vehicleStatusImmobilized': '{vehicle} ist Immobilized ({by})',
  'game.describe.vehicleStatusShocked': '{vehicle} ist Shocked ({by})',
  'game.describe.vehicleStatusStunned': '{vehicle} ist Stunned ({by})',
  'game.describe.vehicleStatusStun': '{vehicle} ist STUNNED und Recalled ({by})',
  'game.describe.vehicleStatusBu': '{vehicle} knöpft zu ({by})',
  'game.describe.vehicleStatusOther': '{vehicle} {status} ({by})',
  'game.describe.vehicleCheckPasses':
    '{vehicle} Crew-{check} (Moral {morale}): DR {dr} → bestanden',
  'game.describe.vehicleCheckFails':
    '{vehicle} Crew-{check} (Moral {morale}): DR {dr} → nicht bestanden',
  'game.describe.collateralAttack':
    'Kollateralangriff auf die Crew von {target}: Spalte {column}, DR {dr} +{drm} CE → {result}',
  'game.describe.areaHitKill':
    '{vehicle} erhält einen {location}-Treffer durch Area Target Type: zerstört',
  'game.describe.areaHitShock':
    '{vehicle} erhält einen {location}-Treffer durch Area Target Type: Shock',
  'game.describe.areaHitImmobilized':
    '{vehicle} erhält einen {location}-Treffer durch Area Target Type: Immobilized',
  'game.describe.areaHitNone':
    '{vehicle} erhält einen {location}-Treffer durch Area Target Type: keine Wirkung auf das AFV',
  'game.describe.areaHitSpared':
    '{vehicle} erhält einen {location}-Treffer durch Area Target Type: {reason}',
  'game.describe.hdHullHitTrench':
    'Wannentreffer auf {target}: keine Wirkung, es ist Hull Down unter dem Graben (ASLRB B27.52, D4.2)',
  'game.describe.hdHullHitRoadblock':
    'Wannentreffer auf {target}: keine Wirkung, es ist Hull Down hinter der Straßensperre (ASLRB B9.36, D4.2)',
  'game.describe.caseGImmobilized':
    '{target}: Wannentreffer, durch den Versuch der gezielten Immobilisierung Immobilized (ASLRB C5.72)',
  'game.describe.caseGTurret':
    '{target}: Turmtreffer, keine Wirkung bei einem Versuch der gezielten Immobilisierung (ASLRB C5.72)',
  'game.describe.boreSightSet': '{weapon} schießt {loc} ein (Bore Sighting, ASLRB C6.42)',
  'game.describe.boreSightCleared': '{weapon}: Bore Sighting aufgehoben',
  'game.describe.bombardArea':
    'Bombardement durch {side}: {area} bestimmt, {count} Hexfelder (C1.81)',
  'game.describe.bombardSpared':
    'Bombardement: die sechs dr sind {dr} (End {finals}); Reihen {coords} verschont ({spared} Hexfelder), {attacked} Hexfelder bombardiert (C1.81)',
  'game.describe.bombardCheck':
    'Bombardement-NMC: {what} in {hex}, DR {dr} gegen {ml}: {outcome} (C1.82)',
  'game.describe.bombardWhat.building': 'das Gebäude',
  'game.describe.bombardWhat.pillbox': 'die Pillbox',
  'game.describe.bombardWhat.wire': 'der Stacheldraht',
  'game.describe.bombardWhat.roadblock': 'die Straßensperre',
  'game.describe.bombardWhat.mines': 'das Minenfeld',
  'game.describe.bombardWhat.vehicle': 'ein Fahrzeug',
  'game.describe.bombardWhat.weapon': 'eine Waffe',
  'game.describe.bombardWhat.dummy': 'ein "?"-Stapel',
  'game.describe.bombardOutcome.passed': 'bestanden',
  'game.describe.bombardOutcome.rubbled': 'in Trümmern',
  'game.describe.bombardOutcome.rubbledFrom': 'ab Ebene {level} aufwärts in Trümmern',
  'game.describe.bombardOutcome.destroyed': 'samt Inhalt zerstört',
  'game.describe.bombardOutcome.eliminated': 'eliminiert',
  'game.describe.bombardOutcome.immobilized': 'Immobilized',
  'game.describe.bombardOutcome.malfunctioned': 'ausgefallen',
  'game.describe.bombardDone': 'Bombardement vorbei: das Spiel beginnt (C1.8)',
  'game.describe.shellholeFfe':
    'Granattrichter in {hex}: ein Original-KIA eines 150+mm-HE-FFE (B2.1)',
  'game.describe.shellholeBombard': 'Granattrichter in {hex} durch das Bombardement (C1.823)',
  'game.describe.boreSightDone': 'Bore Sighting festgehalten ({side}, ASLRB C6.42)',
  'game.describe.boreSightRevealed':
    '{weapon} hatte {loc} eingeschossen (Bore Sighting): Case M -2 (ASLRB C6.4)',
  'game.describe.boreSightLost': '{weapon}: Bore Sighting verloren, {reason} (ASLRB C6.43)',
  'game.describe.hdChosenTem':
    '{vehicle}: für diesen Schuss wird die TEM im Hexfeld statt Hull Down genommen (ASLRB B9.36, D4.2)',
  'game.describe.gunDuelVehicle':
    'Gun Duel (C2.2401): {vehicle} antwortet {weapon}; Gun-Duel-DRM {vDrm} gegen {dDrm}: {vehicle} feuert zuerst',
  'game.describe.gunDuelDefender':
    'Gun Duel (C2.2401): {vehicle} antwortet {weapon}; Gun-Duel-DRM {vDrm} gegen {dDrm}: {weapon} feuert zuerst',
  'game.describe.gunDuelDrOffVehicle':
    'Gun Duel (C2.2401): {vehicle} antwortet {weapon}; gleicher Gun-Duel-DRM {vDrm}, End-To-Hit-DR {vFinal} gegen {dFinal}: {vehicle} feuert zuerst',
  'game.describe.gunDuelDrOffDefender':
    'Gun Duel (C2.2401): {vehicle} antwortet {weapon}; gleicher Gun-Duel-DRM {vDrm}, End-To-Hit-DR {vFinal} gegen {dFinal}: {weapon} feuert zuerst',
  'game.describe.gunDuelSimultaneous':
    'Gun Duel (C2.2401): {vehicle} antwortet {weapon}; gleicher Gun-Duel-DRM {vDrm} und gleicher End-To-Hit-DR {vFinal}: beide Schüsse erfolgen gleichzeitig',
  'game.describe.gunDuelBffDefender':
    'Gun Duel (C5.33): {weapon} antwortet auf das Bounding First Fire von {vehicle}; Gun-Duel-DRM {dDrm} gegen {vDrm}: {weapon} feuert zuerst',
  'game.describe.gunDuelBffDrOffVehicle':
    'Gun Duel (C5.33): {weapon} antwortet auf das Bounding First Fire von {vehicle}; gleicher Gun-Duel-DRM {vDrm}, End-DR {dFinal} gegen {vFinal}: {vehicle} feuert zuerst',
  'game.describe.gunDuelBffDrOffDefender':
    'Gun Duel (C5.33): {weapon} antwortet auf das Bounding First Fire von {vehicle}; gleicher Gun-Duel-DRM {vDrm}, End-DR {dFinal} gegen {vFinal}: {weapon} feuert zuerst',
  'game.describe.gunDuelBffSimultaneous':
    'Gun Duel (C5.33): {weapon} antwortet auf das Bounding First Fire von {vehicle}; gleicher Gun-Duel-DRM {vDrm} und gleicher End-DR {vFinal}: beide Schüsse erfolgen gleichzeitig',
  'game.describe.gunDuelVoidVehicle':
    'Der Gun-Duel-Schuss von {vehicle} entfällt: es kann nicht mehr feuern (C2.2401)',
  'game.describe.gunDuelVoidDefender':
    'Der Schuss von {weapon} entfällt: sie kann nicht mehr feuern (C2.2401)',
  'game.describe.hdChosenHullDown': '{vehicle}: Hull Down für diesen Schuss (ASLRB B9.36, D4.2)',
  'game.describe.rclBackblast':
    '{weapon} Backblast in {zone}: niemand dort ist betroffen (ASLRB C12.3, C12.31)',
  'game.describe.rclBackblastTi':
    '{weapon} Backblast in {zone}: {units} TI für den Rest des Spielerzugs (ASLRB C12.31)',
  'game.describe.rclFlame':
    'RCL-Backblast in {hex}: Flammen-DR {dice} gegen Kindle # {needed}: kein Feuer (ASLRB C12.4)',
  'game.describe.rclFlameFlame':
    'RCL-Backblast in {hex}: Flammen-DR {dice} gegen Kindle # {needed}: eine Flamme (ASLRB C12.4)',
  'game.describe.manhandleTi':
    '{units} TI für den Rest des Spielerzugs: das Schieben ist beendet (ASLRB C10.3, A4.8)',
  'game.describe.vehicleRecuperationShockRecovers':
    '{vehicle} Shock-Erholungs-dr {dr}: erholt sich',
  'game.describe.vehicleRecuperationShockUk':
    '{vehicle} Shock-Erholungs-dr {dr}: wird auf Unconfirmed Kill gedreht',
  'game.describe.vehicleRecuperationShockWreck': '{vehicle} Shock-Erholungs-dr {dr}: ist ein Wrack',
  'game.describe.vehicleRecuperationUkRecovers':
    '{vehicle} Unconfirmed-Kill-Erholungs-dr {dr}: erholt sich',
  'game.describe.vehicleRecuperationUkUk':
    '{vehicle} Unconfirmed-Kill-Erholungs-dr {dr}: wird auf Unconfirmed Kill gedreht',
  'game.describe.vehicleRecuperationUkWreck':
    '{vehicle} Unconfirmed-Kill-Erholungs-dr {dr}: ist ein Wrack',
  'game.describe.vehicleSmokePlaced':
    '{vehicle} {dispenser}-Rauch: DR {dr} → verteilter Smoke in {hex}',
  'game.describe.vehicleSmokeNone': '{vehicle} {dispenser}-Rauch: DR {dr} → kein Rauch',
  'game.describe.vehicleMotionAttemptSucceeds':
    '{vehicle} Motion-Versuch: dr {dr} gegen {mp} MP in seiner LOS → in Motion',
  'game.describe.vehicleMotionAttemptFails':
    '{vehicle} Motion-Versuch: dr {dr} gegen {mp} MP in seiner LOS → misslungen',
  'game.describe.vehicleMoveBegin': '{vehicle} beginnt seine Bewegung stehend, ohne anzufahren',
  'game.describe.vehicleMoveOnInMotion': '{vehicle} fährt in Motion weiter (keine Anfahr-MP)',
  'game.describe.vehicleMoveStart': '{vehicle} fährt an ({mp} MP)',
  'game.describe.vehicleMoveRestart': '{vehicle} fährt wieder an (1 MP)',
  'game.describe.vehicleMoveStop': '{vehicle} hält an',
  'game.describe.vehicleMoveStopMp': '{vehicle} hält an (1 MP)',
  'game.describe.vehicleMoveDelay': '{vehicle} verzögert {mp} MP',
  'game.describe.vehicleMoveTurn': {
    one: '{vehicle} dreht seine Wanne um {count} Hexecke ({mp} MP)',
    other: '{vehicle} dreht seine Wanne um {count} Hexecken ({mp} MP)',
  },
  'game.describe.vehicleMoveTurret': '{vehicle} richtet seinen Turm aus',
  'game.describe.vehicleMoveEndInMotion': '{vehicle} beendet seine Bewegung in Motion',
  'game.describe.vehicleMoveEnd': '{vehicle} beendet seine Bewegung',
  'game.describe.vehicleMotionTurnHull': {
    one: '{vehicle} dreht seine Wanne in Motion um {count} Hexecke (kostenlos)',
    other: '{vehicle} dreht seine Wanne in Motion um {count} Hexecken (kostenlos)',
  },
  'game.describe.vehicleMotionTurnTurret': '{vehicle} richtet seinen Turm aus (in Motion)',
  'game.describe.vehicleReliabilityRuns': '{vehicle} Mechanical-Reliability-DR {dr}: läuft',
  'game.describe.vehicleReliabilityStalls':
    '{vehicle} Mechanical-Reliability-DR {dr}: würgt ab, {wasted} MP verschwendet (russische Vehicle Note M)',
  'game.describe.vehicleReliabilityBreaksDown':
    '{vehicle} Mechanical-Reliability-DR {dr}: Panne: Immobilized',
  'game.describe.ssrReinforcements':
    '{rule}: Verstärkungs-dr {dr} für {side} → {n}× {what} treten in diesem Zug ein',
  'game.describe.ssrReinforcementsChart': 'Tabelle für Zug {turn}: {chart}',
  'game.describe.ssrEntryOrderTurn': '{group} tritt in Zug {turn} ein',
  'game.describe.ssrEntryOrderDr': '{rule}: Eintrittsreihenfolge-dr {dr} für {side} → {turns}',
  'game.describe.ssrEntryLosses': {
    one: '{rule}: Verlust-dr {dr} für {group} → {count}× {from} wird {to}',
    other: '{rule}: Verlust-dr {dr} für {group} → {count}× {from} werden {to}',
  },
  'game.describe.ssrForceChart': '{rule}: {side} {chart} dr {dr} → {units}',
  'game.describe.ssrForceChartVp': '{rule}: {side} {chart} dr {dr} → {units}; {vp} VP zum Sieg',
  'game.describe.ssrScatterSecret': '{group} geheim',
  'game.describe.ssrScatterAt': '{group} bei {hex}',
  'game.describe.ssrScatterStacks': {
    one: '{group} {count} Stapel',
    other: '{group} {count} Stapel',
  },
  'game.describe.ssrScatter':
    '{rule}: Sammelpunkt-Hexfelder für {side} gewählt: {groups} ({stacks})',
  'game.describe.ssrScatterNorth': 'Nord',
  'game.describe.ssrScatterNortheast': 'Nordost',
  'game.describe.ssrScatterSoutheast': 'Südost',
  'game.describe.ssrScatterSouth': 'Süd',
  'game.describe.ssrScatterSouthwest': 'Südwest',
  'game.describe.ssrScatterNorthwest': 'Nordwest',
  'game.describe.ssrScatterLanded':
    '{rule}: Stapel {label} ({units}) — farbiger Würfel {colored} ({direction}), weißer Würfel {white} → {hex}',
  'game.describe.ssrScatterLandedOff':
    '{rule}: Stapel {label} ({units}) — farbiger Würfel {colored} ({direction}), weißer Würfel {white} → {hex} (außerhalb der Karte: auf dem nächsten Randhexfeld, gepinnt und CX)',
  'game.describe.ssrLengthSecret': '{rule}: Spieldauer für {side} (geheim): {length} Züge',
  'game.describe.ssrLengthRecorded': '{rule}: {side} hat die Spieldauer geheim notiert',
  'game.describe.ssrEntryStretchReinforcements': 'die Verstärkungen',
  'game.describe.ssrEntryStretch':
    'Eintrittsabschnitt für {side}: {forces} treten {label} ein ({from}–{to})',
  'game.describe.ssrEntryHex': 'Eintrittshexfeld für {side}: {forces} treten {label} ein',
  'game.describe.ssrLengthRevealed':
    '{rule}: die Partie dauert {length} Züge — Spielpläne im Spiel: {boards}',
  'game.describe.ssrLengthRevealedRemoved':
    '{rule}: die Partie dauert {length} Züge — Spielpläne im Spiel: {boards} · aus der OB von {side} entfernt: {units}',
  'game.describe.ssrReinforcementTable': '{rule}: Verstärkungstabelle für {side} dr {dr} → {units}',
  'game.describe.ssrReinforcementTableNothing':
    '{rule}: Verstärkungstabelle für {side} dr {dr} → nichts',
  'game.describe.ssrEntryGroupsPick': '{group} in Zug {turn} bei {hex}',
  'game.describe.ssrEntryGroupsSecret': '{rule}: Eintrittsgruppen für {side} (geheim): {picks}',
  'game.describe.ssrEntryGroupsPicked':
    '{rule}: {side} hat Eintrittsgruppen, Züge und Hexfelder geheim gewählt',
  'game.describe.ssrLeaderPtcPinned':
    '{rule}: 1PTC {unit}: DR {dr} {drm} → {final} gegen {morale} — für diesen Spielerzug gepinnt',
  'game.describe.ssrLeaderPtcPassed':
    '{rule}: 1PTC {unit}: DR {dr} {drm} → {final} gegen {morale} — bestanden',
  'game.describe.fortFoxholeDug': '{side} hebt ein Schützenloch 1S in {hex} aus (ASLRB B27.11)',
  'game.describe.fortCounter': '{kind} {hex}',
  'game.describe.fortHidden': '{kind} {hex} (versteckt)',
  'game.describe.fortRecorded': '{kind} {hex} (notiert)',
  'game.describe.fortPlacedOwn': '{side} hat platziert: {counters} (SSR)',
  'game.describe.fortPlaced': {
    one: '{side} hat {count} Befestigungsspielstein platziert (SSR)',
    other: '{side} hat {count} Befestigungsspielsteine platziert (SSR)',
  },
  'game.describe.fortPlacedShown': {
    one: '{side} hat {count} Befestigungsspielstein platziert (SSR): {counters}',
    other: '{side} hat {count} Befestigungsspielsteine platziert (SSR): {counters}',
  },
  'game.describe.fortPlacedSecret': {
    one: '{side} hat {count} Befestigungsspielstein platziert (SSR): {secret} versteckt oder notiert',
    other:
      '{side} hat {count} Befestigungsspielsteine platziert (SSR): {secret} versteckt oder notiert',
  },
  'game.describe.fortPlacedShownSecret': {
    one: '{side} hat {count} Befestigungsspielstein platziert (SSR): {counters}; {secret} versteckt oder notiert',
    other:
      '{side} hat {count} Befestigungsspielsteine platziert (SSR): {counters}; {secret} versteckt oder notiert',
  },
  'game.describe.pillboxKnownSmoke':
    'Pillbox in {hex}: von innen platzierter SMOKE macht ihren Inhalt dem Gegner innerhalb von 16 Hexfeldern mit LOS dorthin bekannt (ASLRB B30.7)',
  'game.describe.pillboxKnownAttack':
    'Pillbox in {hex}: ein Angriff von innen macht ihren Inhalt dem Gegner innerhalb von 16 Hexfeldern mit LOS dorthin bekannt (ASLRB B30.7)',
  'game.describe.fortRevealedByLos': 'eine gegnerische Einheit in Good Order in LOS',
  'game.describe.fortRevealedByTem': 'die Inanspruchnahme seiner TEM',
  'game.describe.fortRevealedByConcealment': 'eine Einheit darin, die ihre Verdeckung verliert',
  'game.describe.fortRevealedByEntry': 'eine Einheit, die es betritt',
  'game.describe.fortRevealedByAttempt': 'eine gegnerische Bewegung, die es verhindert',
  'game.describe.fortRevealedByAttack': 'seinen Angriff',
  'game.describe.fortRevealedBySearch': 'eine Durchsuchung',
  'game.describe.fortRevealedByGrown':
    'ein dort neu ausgehobenes Schützenloch, das seinen Spielstein ersetzt (ASLRB B27.12)',
  'game.describe.fortRevealedByRout':
    'eine flüchtende Einheit, die darunter geht, außer Reichweite der Interdiction (ASLRB B27.41)',
  'game.describe.fortRevealedBySniper':
    'seinen Besitzer, für das Ausweichziel eines gegnerischen Scharfschützen (ASLRB A14.21)',
  'game.describe.fortRevealedByStrengthHidden':
    'einen Minenfeldangriff, dessen Ergebnis überprüft werden musste: seine Stärke wird gezeigt (ASLRB B28.41)',
  'game.describe.fortRevealedByStrength': 'das Zeigen seiner Stärke (ASLRB B28.41, B28.53)',
  'game.describe.fortRevealedByMineAttack':
    'seinen Angriff auf eine eintretende oder verlassende Einheit: ein Spielstein für ein bekanntes Minenfeld, Stärke verdeckt (ASLRB B28.1, B28.48)',
  'game.describe.fortRevealedByDummyFound':
    'eine Einheit, die es betritt: ein unvermintes Hexfeld des Gürtels, mit einer Attrappe markiert (ASLRB B28.47)',
  'game.describe.fortRevealed': '{kind} in {hex} aufgedeckt durch {how} (ASLRB A12.33)',
  'game.describe.fortDummiesExtra': {
    one: '{side}: geheimer Attrappen-Minenfeld-dr {dr} — {count} weiterer Attrappenspielstein (ASLRB B28.47)',
    other:
      '{side}: geheimer Attrappen-Minenfeld-dr {dr} — {count} weitere Attrappenspielsteine (ASLRB B28.47)',
  },
  'game.describe.fortDummiesNone':
    '{side}: geheimer Attrappen-Minenfeld-dr {dr} — keine zusätzlichen (ASLRB B28.47)',
  'game.describe.fortifiedLocation': '{location} ist eine befestigte Gebäude-Location',
  'game.describe.fortifiedBuilding': 'Gebäude {hex} ist befestigt',
  'game.describe.fortifiedRevealedSniper':
    '{what} (+1 TEM): von seinem Besitzer für das Ausweichziel eines gegnerischen Scharfschützen aufgedeckt (ASLRB A14.21)',
  'game.describe.fortifiedRevealedFire': '{what} (+1 TEM): durch Feuer auf {hex} aufgedeckt',
  'game.describe.fortifiedRevealedAttempt':
    '{what} (+1 TEM): durch eine Einheit aufgedeckt, die {hex} zu betreten versucht',
  'game.describe.fortifiedRevealedEntry':
    '{what} (+1 TEM): durch eine Einheit aufgedeckt, die {hex} betritt',
  'game.describe.checkFpf':
    'FPF-NMC für Schützen {unit}: Original-DR {dr} → {final} gegen {vs} — {outcome}',
  'game.describe.checkLine': '{check} {unit}: DR {dr} → {final} gegen {vs} — {outcome}',
  'game.describe.checkLineReversed':
    '{check} {unit}: DR {dr} {mod} umgekehrte Leadership → {final} gegen {vs} — {outcome}',
  'game.describe.checkRowFpf': 'FPF-NMC',
  'game.describe.checkRowFpfValue': '{unit}: Original-DR {dr} → {final} gegen {vs}',
  'game.describe.checkRowValue': '{unit}: DR {dr} → {final} gegen {vs}',
  'game.describe.checkRowReason': '{unit} ({reason}): DR {dr} → {final} gegen {vs}',
  'game.describe.checkRowReasonReversed':
    '{unit} ({reason}): DR {dr} {mod} umgekehrte Leadership → {final} gegen {vs}',
  'game.describe.routInterdiction': 'Interdiction',
  'game.describe.routInterdictionBy': 'Interdiction durch {units}',
  'game.describe.routNoInterdictionLowCrawl': 'keine Interdiction (Low Crawl)',
  'game.describe.routNoInterdictionNotOpen': 'keine Interdiction (kein Open Ground)',
  'game.describe.routNoInterdictionEntrenched':
    'keine Interdiction (unter der Verschanzung, ASLRB B27.41)',
  'game.describe.routNoInterdictionNoEnemy':
    'keine Interdiction (kein Gegner, der Interdiction ausüben kann)',
  'game.describe.routStep': 'Flucht: {unit} nach {hex} · {why}',
  'game.describe.routLowCrawl': 'Low Crawl: {unit} nach {hex} · {why}',
  'game.describe.routRefigured': 'Ziel ab {hex} neu bestimmt (ASLRB A10.51)',
  'game.describe.routRefiguredAdjacent':
    'Ziel ab {hex} neu bestimmt: {hex} ist ANGRENZEND an {unit} (ASLRB A10.51)',
  'game.describe.routRefiguredInView':
    'Ziel ab {hex} neu bestimmt: {unit} ist in Sicht gekommen (ASLRB A10.51)',
  'game.describe.swManned': '{weapon} jetzt bedient von {unit}',
  'game.describe.swCarried': '{weapon} jetzt getragen von {unit}',
  'game.describe.swLeft': '{weapon} in {hex} zurückgelassen',
  'game.describe.czLost': 'es ging mit der letzten Einheit darunter',
  'game.describe.czLone': 'ein "?" darf nicht allein stehen (A12.1 Fußnote 18)',
  'game.describe.czCombined': 'zwei verdeckte Stapel vereinigt (A12.11)',
  'game.describe.czDetected': 'eine Attrappe durch Aufspüren entdeckt (A12.15)',
  'game.describe.czMoved':
    'eine Attrappe hat sich offen vor einem Gegner in Good Order bewegt (A12.11)',
  'game.describe.czOpen': 'eine Attrappe auf Open Ground in gegnerischer LOS (A12.11)',
  'game.describe.czAttacked': 'ein Attrappenstapel angegriffen (A12.14)',
  'game.describe.czChecks':
    'ein Attrappenstapel hat seinen Test gegen Moralwert 7 nicht bestanden (A12.14)',
  'game.describe.czShown': 'ein Attrappenstapel konnte keine echte Einheit zeigen (A12.15)',
  'game.describe.czRemoved': 'Ein "?" entfernt ({why})',
  'game.describe.pieceEliminated': '{unit} eliminiert ({reason})',
  'game.describe.acqLost': '{unit} verliert ihren Zielerfassungsmarker',
  'game.describe.acqLostOwnFp':
    '{unit} verliert ihren Zielerfassungsmarker (ihr Besitzer hat seine eigene FP gefeuert, {rule})',
  'game.describe.swMalfunctions': '{weapon} fällt aus',
  'game.describe.swMalfunctionsFixed': '{weapon} von {vehicle} fällt aus',
  'game.describe.repairMa': 'MA',
  'game.describe.repairMg': 'MG',
  'game.describe.repairRepaired': '{weapon} von {vehicle} ist repariert (Reparatur-dr {dr})',
  'game.describe.repairDisabled':
    '{weapon} von {vehicle} ist endgültig unbrauchbar (Reparatur-dr {dr})',
  'game.describe.repairRecalled':
    '{weapon} von {vehicle} ist endgültig unbrauchbar (Recalled) (Reparatur-dr {dr})',
  'game.describe.repairNone': '{weapon} von {vehicle} bleibt ausgefallen (Reparatur-dr {dr})',
  'game.describe.repairOther': '{weapon} von {vehicle}: {result} (Reparatur-dr {dr})',
  'game.describe.ccAmbushBy': 'Ambush-dr in {hex}: {rolls} → Ambush durch {side}',
  'game.describe.ccAmbushNone': 'Ambush-dr in {hex}: {rolls} → kein Ambush',
  'game.describe.ccNoAttack': 'CC in {location} ({side}): kein Angriff erklärt',
  'game.describe.ccTargetDrm': '{drm} gegen {unit}',
  'game.describe.ccAttack':
    'CC in {location} ({side}): {odds}, DR {dr} gegen Kill {kill} — {result}',
  'game.describe.ccAttackChart':
    'CC in {location} ({side}): {odds}, DR {dr} gegen {chart}-Kill {kill} — {result}',
  'game.describe.ccAttackStrength':
    'CC in {location} ({side}): {attack} gegen {defense} → {odds}, DR {dr} gegen Kill {kill} — {result}',
  'game.describe.ccAttackStrengthChart':
    'CC in {location} ({side}): {attack} gegen {defense} → {odds}, DR {dr} gegen {chart}-Kill {kill} — {result}',
  'game.describe.randomSelectionTie': 'Gleichstand, neu würfeln: {rolls}',
  'game.describe.randomSelectionNext': 'nächster: {rolls}',
  'game.describe.randomSelection': '{what}, Zufallsauswahl (höchster dr): {rounds}',
  'game.describe.randomSelectionPicked':
    '{what}, Zufallsauswahl (höchster dr): {rounds} → {picked}',
  'game.describe.interdictionEliminated': 'eliminiert',
  'game.describe.interdictionCasualty': 'Verlustreduzierung',
  'game.describe.interdictionPinned': 'gepinnt: die Flucht endet hier',
  'game.describe.interdictionPassed': 'bestanden',
  'game.describe.interdiction': 'Interdiction: {unit} — NMC, DR {dr} → {outcome}',
  'game.describe.interdictionMorale':
    'Interdiction: {unit} — NMC, DR {dr} gegen gebrochene Moral {morale} → {outcome}',
  'game.describe.interdictionEntering':
    'Interdiction: {unit} beim Betreten von {hex} — NMC, DR {dr} → {outcome}',
  'game.describe.interdictionEnteringMorale':
    'Interdiction: {unit} beim Betreten von {hex} — NMC, DR {dr} gegen gebrochene Moral {morale} → {outcome}',
  'game.describe.entryDrEnters':
    '{force}: Eintritts-dr {dr} (benötigt {need}) → tritt in diesem Zug ein',
  'game.describe.entryDrNotEnters':
    '{force}: Eintritts-dr {dr} (benötigt {need}) → tritt in diesem Zug nicht ein',
  'game.describe.grenadesSmokeUnseen':
    'Rauchgranaten einer ungesehenen Einheit nach {location}: dr {dr}',
  'game.describe.grenadesWpUnseen':
    'WP-Granaten einer ungesehenen Einheit nach {location}: dr {dr}',
  'game.describe.grenadesSmokePlaced':
    'Rauchgranaten von {unit} nach {location}: dr {dr} (benötigt ≤ {need}) → Smoke platziert',
  'game.describe.grenadesSmokeNone':
    'Rauchgranaten von {unit} nach {location}: dr {dr} (benötigt ≤ {need}) → kein Smoke',
  'game.describe.grenadesWpPlaced':
    'WP-Granaten von {unit} nach {location}: dr {dr} (benötigt ≤ {need}) → WP platziert (+1)',
  'game.describe.grenadesWpNone':
    'WP-Granaten von {unit} nach {location}: dr {dr} (benötigt ≤ {need}) → kein WP',
  'game.describe.grenadeUpSmoke':
    'Folge-dr {dr} (1–3, um ihn nach oben zu bringen): der Smoke geht nach {location} (ASLRB A24.1)',
  'game.describe.grenadeBackSmoke':
    'Folge-dr {dr} (1–3, um ihn nach oben zu bringen): der Smoke geht in die eigene Location, {location} (ASLRB A24.1)',
  'game.describe.grenadeUpWp':
    'Folge-dr {dr} (1–3, um ihn nach oben zu bringen): der WP geht nach {location} (ASLRB A24.1)',
  'game.describe.grenadeBackWp':
    'Folge-dr {dr} (1–3, um ihn nach oben zu bringen): der WP geht in die eigene Location, {location} (ASLRB A24.1)',
  'game.describe.woundSeverityDr': 'Verwundungsschwere-dr {dr} ({cause})',
  'game.describe.woundSeveritySniper': 'Verwundungsschwere-dr {dr} (ein {cause})',
  'game.describe.rollDr': '{label}: DR {dr}',
  'game.describe.rollDrSmall': '{label}: dr {dice}',
  'game.describe.gameOverWin': 'Partie vorbei — {side} gewinnt ({reason})',
  'game.describe.gameOverDraw': 'Partie vorbei — Unentschieden ({reason})',
  'game.describe.replacedCommissarSub': '{unit} wird zu einem {counter} (A25.22)',
  'game.describe.replacedCommissarCr':
    'Sammeln unter dem Kommissar misslungen, Verlustreduzierung (A25.222): {unit} wird {counter}',
  'game.describe.replacedBecomes': '{unit} wird {counter}',
  'game.describe.replacedCr': 'Verlustreduzierung: {unit} wird {counter}',
  'game.describe.replacedCommissar':
    'Sammeln unter dem Kommissar misslungen (A25.222): {unit} wird {counter}',
  'game.describe.replacedRally':
    'Sammeln unter einem japanischen Leader misslungen (SK4 8.1.7): {unit} wird {counter}',
  'game.describe.deployedAsTwo': '{squad} als zwei {hs} aufgestellt',
  'game.describe.deployedAsTwoRule': '{rule}: {squad} als zwei {hs} aufgestellt',
  'game.describe.elrReplaced':
    'ELR: {unit} wird {counter} (um {failedBy} nicht bestanden, ELR {elr})',
  'game.describe.leaderCreated': 'Leader-Erzeugung für {unit}: dr {dr} — {leader} erzeugt',
  'game.describe.leaderNotCreatedWhy': 'Leader-Erzeugung für {unit}: dr {dr} — kein Leader: {why}',
  'game.describe.leaderNotCreated': 'Leader-Erzeugung für {unit}: dr {dr} — kein Leader',
  'game.describe.fortifiedLocations': '{side} hat {locations} befestigt (SSR)',
  'game.describe.fortifiedLocationsSecret': {
    one: '{side} hat geheim {count} befestigte Gebäude-Location bestimmt (SSR)',
    other: '{side} hat geheim {count} befestigte Gebäude-Locations bestimmt (SSR)',
  },
  'game.describe.fortifiedBuildings': '{side} hat Gebäude {buildings} befestigt (SSR)',
  'game.describe.fortifiedBuildingsSecret': {
    one: '{side} hat geheim {count} befestigtes Gebäude bestimmt (SSR)',
    other: '{side} hat geheim {count} befestigte Gebäude bestimmt (SSR)',
  },
  'game.describe.wireBypassRefused':
    'Stacheldraht in {wire}: {units} können {hex} nicht umgehen (ASLRB B26.44); nichts wird verbraucht und die Bewegung geht weiter',
  'game.describe.wireVehicleRefused':
    '{vehicle} stößt in {hex} auf Stacheldraht: nichts wird verbraucht, und das Betreten kostet seine Stacheldraht-MP und einen Bog Check (ASLRB B26.43)',
  'game.describe.entVehicleDitch':
    '{vehicle} stößt auf einen Panzergraben: kein Fahrzeug darf ihn betreten (ASLRB B27.56) in {hex}; nichts wird verbraucht',
  'game.describe.entVehicleFoxhole':
    '{vehicle} stößt auf ein Schützenloch: das Betreten seines Hexfelds kostet einen Panzerspähwagen 2 MP mehr (ASLRB B27.43) in {hex}; nichts wird verbraucht',
  'game.describe.entVehicleTrench':
    '{vehicle} stößt auf einen Graben: kein Radfahrzeug oder Halbkettenfahrzeug darf sein Hexfeld betreten (ASLRB B27.55) in {hex}; nichts wird verbraucht',
  'game.describe.fortifiedGunRefused':
    '{units} können die Gun nicht nach {where} schieben: eine befestigte Gebäude-Location (ASLRB B23.93); die MF werden an Ort und Stelle verbraucht und die Bewegung ist beendet',
  'game.describe.fortifiedAdvanceRefused':
    '{where} ist eine befestigte Gebäude-Location, gehalten von einem ungepinnten Squad in Good Order: {units} bleibt stehen und verliert sein Vorrücken (ASLRB B23.922)',
  'game.describe.fortifiedMoveRefused':
    '{where} ist eine befestigte Gebäude-Location, gehalten von einem ungepinnten Squad in Good Order: {units} hält vorher an, die MF an Ort und Stelle verbraucht, und seine Bewegung ist beendet (ASLRB B23.922)',
  'game.describe.breachDeclared':
    '{unit} bringt eine DC an der Hexseite {hexside} an, um eine Bresche zu schlagen (1 MF, ASLRB B23.9221)',
  'game.describe.breachDud':
    'Breschversuch an der Hexseite {hexside}: die DC detoniert nicht (DR {dr})',
  'game.describe.breachBreached':
    'Breschversuch an der Hexseite {hexside}: DR {dr} — {result}: die Hexseite hat eine Bresche',
  'game.describe.breachUnfortified':
    'Breschversuch an der Hexseite {hexside}: DR {dr} — {result}: keine Bresche: {hex} ist keine befestigte Gebäude-Location, und die DC greift nur als Area Fire an (ASLRB B23.9221)',
  'game.describe.breachHolds':
    'Breschversuch an der Hexseite {hexside}: DR {dr} — {result}: die Mauer hält',
  'game.describe.breachOpen':
    'Bresche: die Hexseite {hexside} ist offen: Infanterie darf durch sie eintreten (ASLRB B23.9221)',
  'game.describe.breachOpenHe':
    'Bresche: die Hexseite {hexside} ist offen (ein HE-KIA): Infanterie darf durch sie eintreten (ASLRB B23.9221)',
  'game.describe.breachOpenLevel':
    'Bresche: die Hexseite {hexside} auf Ebene {level} ist offen: Infanterie darf durch sie eintreten (ASLRB B23.9221)',
  'game.describe.breachOpenLevelHe':
    'Bresche: die Hexseite {hexside} auf Ebene {level} ist offen (ein HE-KIA): Infanterie darf durch sie eintreten (ASLRB B23.9221)',
  'game.describe.routDesignates': 'Flucht: {unit} bestimmt {hex} als Ziel (ASLRB A10.51)',
  'game.describe.routReopened':
    'Flucht: {unit} darf ihre Flucht nicht in {hex} neben einer dort bekannt gewordenen gegnerischen Einheit beenden: sie muss mit den verbleibenden MF weiterflüchten (ASLRB A10.533, A12.32, A10.51)',
  'game.describe.volBreakRange':
    '{unit} bricht freiwillig (A10.41): in LOS und Normalreichweite von {by}; DM, sie darf flüchten',
  'game.describe.volBreakAdjacent':
    '{unit} bricht freiwillig (A10.41): ADJACENT zu {by}; DM, darf flüchten',
  'game.describe.volBreakByCz': 'ein "?" in {hex}',
  'game.describe.volBreakRefused':
    '{unit} darf nicht freiwillig brechen: das "?" ADJACENT in {locs} verbarg keine Einheit, nur Attrappen, und eine Attrappe erlaubt kein freiwilliges Brechen (ASLRB A10.41, A12.11); die Einheit bleibt, wie sie war',
  'game.describe.disrupted':
    '{unit} zerrüttet (um {failedBy} verfehlt, ELR {elr}; keine niedrigere Einheit als Ersatz, A19.12): kein Selbst-Sammeln, ergibt sich einem ADJACENT Feind in Good Order',
  'game.describe.gurkhaHandToHand':
    '{side} führen den Nahkampf in {hex} Mann gegen Mann (Gurkhas, A25.43): rote Vernichtungszahlen für beide Seiten, solange das Handgemenge dauert; -1 auf den Angriff eines bewaffneten, nicht gepinnten Gurkha gegen Infanterie (J2.31)',
  'game.describe.notDisrupted': '{unit} nur gebrochen (um {failedBy} verfehlt, ELR {elr}): {why}',
  'game.describe.surrenderRout':
    'sie konnte nicht ohne Interdiction oder Low Crawl wegflüchten (A20.21)',
  'game.describe.surrenderDisrupted':
    'zerrüttet, ergibt sie sich trotz jedes Fluchtwegs (A19.12, A20.21)',
  'game.describe.surrenderEncircled':
    'eingekesselt, ergibt sie sich trotz jedes Fluchtwegs (A7.7, A20.21)',
  'game.describe.surrenderDisruptedSame':
    'zerrüttet, in einer Location mit einem Feind in Good Order (A19.12)',
  'game.describe.surrenderFailure': 'ihre Flucht scheiterte neben dem Feind (A10.5, A20.21)',
  'game.describe.surrenderHeatOfBattle':
    'Kapitulation durch Heat of Battle, als ob in derselben Location (A15.5, A20.21)',
  'game.describe.surrender': {
    one: '{units} in {hex} ergibt sich: {why}',
    other: '{units} in {hex} ergeben sich: {why}',
  },
  'game.describe.hobBarred': 'kein {result}: {why}',
  'game.describe.hobOriginal2':
    'Original-2 beim {source} von {unit}: Heat-of-Battle-DR {dr} = {final}: {results} ({rules})',
  'game.describe.hobOriginal2Treated':
    'Original-2 beim {source} von {unit}: Heat-of-Battle-DR {dr} = {final}: {results} ({from} behandelt als {to}: {why}) ({rules})',
  'game.describe.hobRow': 'Heat of Battle',
  'game.describe.hobRowValue': '{unit}: DR {dr} → {final}',
  'game.describe.hobHardensFanatic': '{unit} erhält Battle Hardening: Fanatic (A15.3, A10.8)',
  'game.describe.hobHardensTo': '{unit} wird durch Battle Hardening zu {to} (A15.3)',
  'game.describe.hobRefusesFanatic': '{unit} verzichtet auf Battle Hardening zu Fanatic (A15.3)',
  'game.describe.hobRefusesTo': '{unit} verzichtet auf Battle Hardening zu {to} (A15.3)',
  'game.describe.integrityLossReduced':
    'Verlustzählung {side} +{bpv} BPV ({unit} zum HS reduziert): {tally} von einer Integrity-Basis von {base} (A16.1, A16.11)',
  'game.describe.integrityLossCaptured':
    'Verlustzählung {side} +{bpv} BPV ({unit} gefangen): {tally} von einer Integrity-Basis von {base} (A16.1, A16.11)',
  'game.describe.integrityLossEliminated':
    'Verlustzählung {side} +{bpv} BPV ({unit} eliminiert): {tally} von einer Integrity-Basis von {base} (A16.1, A16.11)',
  'game.describe.integrityAUnit': 'eine Einheit',
  'game.describe.integrityElr': 'ELR {from} → {to}',
  'game.describe.integrityElrLowered': 'ELR gesenkt',
  'game.describe.integrityAlreadyZero': 'ELR gesenkt (bereits 0, A16.21)',
  'game.describe.integrityUnderlined': 'unterstrichene Moral',
  'game.describe.integrityNoLoss': 'kein ELR-Verlust',
  'game.describe.integrityCheck':
    'Integrity-Test {side}: DR {dr} {cases} = {final}: {result} (A16.2)',
  'game.describe.integrityCheckLowered':
    'Integrity-Test {side}: DR {dr} {cases} = {final}: {result} (A16.2, A16.21)',
  'game.describe.integrityRow': 'Integrity-Test',
  'game.describe.integrityRowValue': '{side}: DR {dr} → {final}',
  'game.describe.integrityBase':
    'Verstärkungen {side}: {bpv} MMC-BPV erhalten; Integrity-Basis +{added} auf {base} (A16.12)',
  'game.describe.integrityBaseArmor':
    'Verstärkungen {side}: {bpv} MMC-BPV und Panzer erhalten; Integrity-Basis +{added} auf {base} (A16.12)',
  'game.describe.regainDeclinesHardening':
    '{side} verzichtet nach dem Battle Hardening eines Leaders auf den Versuch, ELR zurückzugewinnen (A16.3)',
  'game.describe.regainDeclinesReinforcements':
    '{side} verzichtet bei Erhalt von Verstärkungen auf den Versuch, ELR zurückzugewinnen (A16.3)',
  'game.describe.regainAttemptHardening':
    '{side} versucht nach dem Battle Hardening eines Leaders, ELR zurückzugewinnen: DR {dr} = {final}: {result} (A16.3)',
  'game.describe.regainAttemptReinforcements':
    '{side} versucht bei Erhalt von Verstärkungen, ELR zurückzugewinnen: DR {dr} = {final}: {result} (A16.3)',
  'game.describe.regainElrCleared':
    'ELR {from} → {to}; der DRM +{cleared} für Integrity-Basis-Verlust entfällt',
  'game.describe.regainNoElrLost': 'kein ELR verloren',
  'game.describe.regainNoElrLostCleared':
    'kein ELR verloren; der DRM +{cleared} für Integrity-Basis-Verlust entfällt',
  'game.describe.regainFails': 'misslingt',
  'game.describe.regainRow': 'ELR zurückgewinnen',
  'game.describe.regainRowValue': '{side}: DR {dr} → {final} (≤ 2)',
  'game.describe.hobHeroCreated':
    'Heat of Battle: {unit} erzeugt einen Helden (1-4-9) in ihrer Location (A15.21)',
  'game.describe.hobNoHero': 'Heat of Battle: kein Held für {unit} (A15.21)',
  'game.describe.hobNoHeroWhy': 'Heat of Battle: kein Held für {unit}: {why} (A15.21)',
  'game.describe.hobHeroic':
    'Heat of Battle: {unit} wird heroisch: gesammelt, Moral 9 oder seine eigene, -1 auf jeden Angriff, an dem er beteiligt ist (A15.21, A15.24)',
  'game.describe.hobSurrenders':
    'Heat of Battle: {unit} ist gebrochen und zerrüttet und ergibt sich {receivers} (A15.5, A19.12)',
  'game.describe.hobSurrenderNoOne':
    'Heat of Battle: {unit} ist gebrochen und zerrüttet; kein ADJACENT bewaffneter Feind in Good Order, dem sie sich ergeben könnte (A15.5, A19.12)',
  'game.describe.berserk':
    '{unit} wird Berserk: Moral 10, 8 MF; stürmt auf den nächsten bekannten Feind los (A15.4, A15.43)',
  'game.describe.berserkWhy':
    '{unit} wird Berserk ({why}): Moral 10, 8 MF; stürmt auf den nächsten bekannten Feind los (A15.4, A15.43)',
  'game.describe.berserkTcPasses':
    '{leader} ist Berserk: {unit} legt einen Berserk-TC ab: DR {dr} = {final} gegen {morale}: bestanden, Berserk mit ihm (A15.41)',
  'game.describe.berserkTcFails':
    '{leader} ist Berserk: {unit} legt einen Berserk-TC ab: DR {dr} = {final} gegen {morale}: nicht bestanden, bleibt, wie sie ist (A15.41)',
  'game.describe.berserkEnded': '{unit} ist nicht mehr Berserk (A15.46)',
  'game.describe.berserkEndedWhy': '{unit} ist nicht mehr Berserk: {why} (A15.46)',
  'game.describe.chargeToEquidistant':
    'den nächsten bekannten Feind, gleich weit entfernt in {locs}: der Besitzer wählt einen',
  'game.describe.chargeToNearest': 'den nächsten bekannten Feind in {loc}',
  'game.describe.chargePicked': {
    one: 'Berserk: {units} stürmt auf {target} los, gewählt unter den gleich weit entfernten Zielen (A15.43)',
    other:
      'Berserk: {units} stürmen auf {target} los, gewählt unter den gleich weit entfernten Zielen (A15.43)',
  },
  'game.describe.chargeRetarget': {
    one: 'Berserk: {units} stürmt jetzt auf {to} los, näher als zuvor (A15.431)',
    other: 'Berserk: {units} stürmen jetzt auf {to} los, näher als zuvor (A15.431)',
  },
  'game.describe.charge': {
    one: 'Berserk: {units} stürmt auf {to} los (A15.43)',
    other: 'Berserk: {units} stürmen auf {to} los (A15.43)',
  },
  'game.describe.chargeMoving': {
    one: 'Berserk: {units} stürmt auf {to} los, Berserk während der Bewegung (A15.43)',
    other: 'Berserk: {units} stürmen auf {to} los, Berserk während der Bewegung (A15.43)',
  },
  'game.describe.chargeDropped': '{unit} lässt {sw} fallen: {why}',
  'game.describe.chargeDroppedRule': '{unit} lässt {sw} fallen (A15.431)',
  'game.describe.chargeKept': '{unit} behält {sw} für den Sturmangriff (A15.431)',
  'game.describe.chargeKeptNone': '{unit} behält keine SW für den Sturmangriff (A15.431)',
  'game.describe.molCheckNone':
    '{unit} MOL-Test: dr {roll} (Endergebnis 1-3 hat einen MOL, ASLRB A22.611) → kein MOL',
  'game.describe.molCheckNoAttack':
    '{unit} MOL-Test: dr {roll} (Endergebnis 1-3 hat einen MOL, ASLRB A22.611) → kein MOL und kein Angriff: ein HS, eine Crew oder ein SMC, der scheitert, darf überhaupt nicht angreifen (ASLRB A22.611)',
  'game.describe.molCheckAfvNone':
    '{unit} MOL-Test: dr {roll} (Endergebnis 1-3 hat einen MOL, ASLRB A22.611) → kein MOL: der Angriff, abzüglich der 4 FP des MOL, trifft jede ungepanzerte Einheit in der Location (ASLRB A22.612)',
  'game.describe.molCheckFp':
    '{unit} MOL-Test: dr {roll} (Endergebnis 1-3 hat einen MOL, ASLRB A22.611) → MOL: +4 FP',
  'game.describe.molCheckAfv':
    '{unit} MOL-Test: dr {roll} (Endergebnis 1-3 hat einen MOL, ASLRB A22.611) → MOL: der DR des Angriffs ist sein To-Kill-DR gegen das AFV (ASLRB A22.612)',
  'game.describe.molCheckKindlingNone':
    '{unit} MOL-Test (Anzünden): dr {roll} (Endergebnis 1-3 hat einen MOL, ASLRB A22.611) → kein MOL: der Versuch geht ohne DRM weiter (ASLRB A22.613)',
  'game.describe.molCheckKindling':
    '{unit} MOL-Test (Anzünden): dr {roll} (Endergebnis 1-3 hat einen MOL, ASLRB A22.611) → MOL: +2 auf ihren Anzünd-DR (ASLRB A22.613)',
  'game.describe.dcThrow':
    '{thrower} wirft eine DC auf {hex} ({mode}; X# {x}): {drm}; dann die eigene Location {from}, {ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowSpared':
    '{thrower} wirft eine DC auf {hex} ({mode}; X# {x}): {drm}; die eigene Location wird nicht angegriffen: {reason} (ASLRB A23.6)',
  'game.describe.dcThrowVehicle':
    '{thrower} wirft eine DC in {hex} auf {vehicle} ({mode}; X# {x}): Positions-DR {drm}; dann die eigene Location {from}, {ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowVehicleSpared':
    '{thrower} wirft eine DC in {hex} auf {vehicle} ({mode}; X# {x}): Positions-DR {drm}; die eigene Location wird nicht angegriffen: {reason} (ASLRB A23.6)',
  'game.describe.dcMalfunction':
    'Die geworfene DC fällt aus: DR {dr} ≥ X# {x}; sie wird ohne Detonation entfernt, und nichts wird angegriffen (ASLRB A23.4)',
  'game.describe.dcMalfunctionToKill':
    'Die geworfene DC fällt aus: To-Kill-DR {dr} ≥ X# {x}; sie wird ohne Detonation entfernt, und nichts wird angegriffen (ASLRB A23.4)',
  'game.describe.dcSet':
    '{setter} legt eine DC in {loc}: alle MF ({mf}) als Hazardous Movement (ASLRB A23.7, A4.62)',
  'game.describe.dcSetAssisted':
    '{setter} legt eine DC in {loc}, unterstützt von {leader}: alle MF ({mf}) als Hazardous Movement (ASLRB A23.7, A4.62)',
  'game.describe.dcSetDrWhy':
    '{unit} war vor ihrem dr {why}: die DC ist nicht gelegt (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledSet': 'dr zum Legen der DC: die DC ist gelegt (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledNotSet':
    'dr zum Legen der DC: die DC ist nicht gelegt (ASLRB A23.7)',
  'game.describe.dcSetDrSet': 'DC legen: dr {dr} gegen US# {us}: die DC ist gelegt (ASLRB A23.7)',
  'game.describe.dcSetDrNotSet':
    'DC legen: dr {dr} gegen US# {us}: die DC ist nicht gelegt; sie bleibt bei ihrer Einheit (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderSet':
    'DC legen: dr {dr} {drm} ({leader}) gegen US# {us}: die DC ist gelegt (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderNotSet':
    'DC legen: dr {dr} {drm} ({leader}) gegen US# {us}: die DC ist nicht gelegt; sie bleibt bei ihrer Einheit (ASLRB A23.7)',
  'game.describe.dcSetPlaced': 'Gelegte DC in {loc}: gelegt (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsr': 'Gelegte DC in {loc}: vor Spielbeginn gelegt (ASLRB A23.7)',
  'game.describe.dcSetPlacedHidden':
    'Gelegte DC in {loc}: vor Spielbeginn gelegt, verborgen (ASLRB A23.7)',
  'game.describe.dcSetPlacedDetonator':
    'Gelegte DC in {loc}: gelegt; Zünder {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsrDetonator':
    'Gelegte DC in {loc}: vor Spielbeginn gelegt; Zünder {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedHiddenDetonator':
    'Gelegte DC in {loc}: vor Spielbeginn gelegt, verborgen; Zünder {detonator} (ASLRB A23.7)',
  'game.describe.dcSetRemoved': 'Gelegte DC in {loc} entfernt: {reason} (ASLRB A23.72)',
  'game.describe.dcSetRevealedSearch':
    'Eine verborgene gelegte DC in {loc} wird aufgedeckt (Durchsuchen; ASLRB A23.72)',
  'game.describe.dcSetRevealedDetonation':
    'Eine verborgene gelegte DC in {loc} wird aufgedeckt (ihre Detonation; ASLRB A23.72)',
  'game.describe.dcDetonatePassed':
    '{who} zündet die gelegte DC in {loc} ({mode}): NTC-DR {dr} — bestanden: sie detoniert (ASLRB A23.7)',
  'game.describe.dcDetonateFailed':
    '{who} zündet die gelegte DC in {loc} ({mode}): NTC-DR {dr} — nicht bestanden: keine Detonation; der Versuch galt als SW-Nutzung (ASLRB A23.7)',
  'game.describe.dcDetonateVsPassed':
    '{who} zündet die gelegte DC in {loc} ({mode}): NTC-DR {dr} gegen {morale} — bestanden: sie detoniert (ASLRB A23.7)',
  'game.describe.dcDetonateVsFailed':
    '{who} zündet die gelegte DC in {loc} ({mode}): NTC-DR {dr} gegen {morale} — nicht bestanden: keine Detonation; der Versuch galt als SW-Nutzung (ASLRB A23.7)',
  'game.describe.dcDetonateItsDetonator': 'ihr Zünder',
  'game.describe.dcSetMalfunction':
    'Die gelegte DC fällt aus: DR {dr} ≥ X# {x}; sie wird ohne Detonation entfernt (ASLRB A23.7)',
  'game.describe.dcSetMalfunctionEnemies': {
    one: 'Die gelegte DC fällt aus: DR {dr} +{count} (feindliche Infanterieeinheit dort) ≥ X# {x}; sie wird ohne Detonation entfernt (ASLRB A23.7)',
    other:
      'Die gelegte DC fällt aus: DR {dr} +{count} (feindliche Infanterieeinheiten dort) ≥ X# {x}; sie wird ohne Detonation entfernt (ASLRB A23.7)',
  },
  'game.describe.dcSetDestroyed':
    'Zufällige SW-Zerstörung der gelegten DC in {loc}: dr {dr} auf der Spalte {column}: {result}, eliminiert (ASLRB A9.74, A23.72)',
  'game.describe.dcSetSurvives':
    'Zufällige SW-Zerstörung der gelegten DC in {loc}: dr {dr} auf der Spalte {column}: sie übersteht es (ASLRB A9.74, A23.72)',
  'game.describe.dcDetonatorChoose':
    'Zünder der gelegten DC bei der Aufteilung: notiere, welcher HS die Fähigkeit behält, {units} (Q&A zu ASLRB A23.7)',
  'game.describe.dcDetonatorRecorded':
    'Zünder der gelegten DC notiert: {unit} (Q&A zu ASLRB A23.7)',
  'game.describe.dcDetonatorNone':
    'Die gelegte DC hat keinen Zünder mehr: die Fähigkeit wird nie übertragen (Q&A zu ASLRB A23.7)',
  'game.describe.molTkNegated':
    'MOL farbiger dr 6: der To-Kill-Versuch von {thrower} entfällt, und kein Kollateralangriff (ASLRB A22.612)',
  'game.describe.molColoured': 'MOL farbiger dr {colored}: {what} (ASLRB A22.6111)',
  'game.describe.molColouredFlame':
    'MOL farbiger dr {colored}: {what}; eine Flamme in {loc} (ASLRB A22.6111)',
  'game.describe.molColouredNoFlame':
    'MOL farbiger dr {colored}: {what}; keine Flamme in {loc} (weißer dr {white}) (ASLRB A22.6111)',
  'game.describe.molColouredNoFlameWhy':
    'MOL farbiger dr {colored}: {what}; keine Flamme in {loc} (weißer dr {white}: {why}) (ASLRB A22.6111)',
  'game.describe.molColouredVoidedBreaks':
    'FP von {thrower} und der MOL verfallen, {thrower} bricht',
  'game.describe.molColouredVoidedBerserk':
    'FP von {thrower} und der MOL verfallen (Berserk: unbeeinflusst)',
  'game.describe.molColouredAlight': 'der MOL setzt das Ziel in Brand',
  'game.describe.pfCheckFires':
    '{unit} Panzerfaust-Test: dr {roll} (Endergebnis 1-3 findet eine PF) → hat eine PF und feuert sie ab',
  'game.describe.pfCheckNone':
    '{unit} Panzerfaust-Test: dr {roll} (Endergebnis 1-3 findet eine PF) → keine PF',
  'game.describe.pfCheckPinned':
    '{unit} Panzerfaust-Test: dr {roll} (Endergebnis 1-3 findet eine PF) → keine PF, pinned (Original-6)',
  'game.describe.pfCheckReduced':
    '{unit} Panzerfaust-Test: dr {roll} → eine Original-6 im pinned-Zustand: Verlustreduzierung (Berserk oder heroisch, ASLRB C13.31)',
  'game.describe.atmmPlaced':
    '{unit} ATMM-Test gegen {vehicle}: dr {roll} (Endergebnis 1-3 platziert eine) → -3 auf den CC-Angriff',
  'game.describe.atmmNone':
    '{unit} ATMM-Test gegen {vehicle}: dr {roll} → kein Mann in Position; der CC-Angriff geht ohne sie weiter',
  'game.describe.atmmPinned':
    '{unit} ATMM-Test gegen {vehicle}: dr {roll} → eine Original-6: pinned (CCV -1), der Angriff geht weiter',
  'game.describe.pfCheckBroken':
    '{unit} Panzerfaust-Test: dr {roll} (Endergebnis 1-3 findet eine PF) → keine PF, gebrochen (Original-6 im pinned-Zustand)',
  'game.describe.rowTarget': 'Ziel',
  'game.describe.rowToHit': 'To Hit',
  'game.describe.rowDrm': 'DRM',
  'game.describe.shotNoAmmo': 'kein {ammo}',
  'game.describe.shotCriticalHit': 'KRITISCHER TREFFER',
  'game.describe.shotHit': 'TREFFER',
  'game.describe.shotMiss': 'verfehlt',
  'game.describe.shotCaseKHit':
    '{result}; das "?" dort mit TH {th} (Case K, ASLRB A12.13): ebenfalls getroffen',
  'game.describe.shotCaseKNotHit':
    '{result}; das "?" dort mit TH {th} (Case K, ASLRB A12.13): nicht getroffen',
  'game.describe.shotFiredByPair':
    '{weapon} (abgefeuert von {firer} und {helper} als nicht qualifizierte MMC, A21.13)',
  'game.describe.shotFiredAsLightMortar':
    '{weapon} (von {firer} allein als leichter Mörser abgefeuert: keine Multiple ROF, C9.2)',
  'game.describe.shotSpottedBy': '{weapon} (gespottet von {spotter}, C9.3)',
  'game.describe.spotterDesignated': '{spotter} ist der Spotter von {mortar} (C9.3)',
  'game.describe.spotterPassed':
    '{spotter} behält die Spotter-Bestimmung für {mortar} (A1.31, C9.3)',
  'game.describe.spotterLost':
    '{mortar} hat seinen Spotter {spotter} verloren ({reason}): ein neuer ab Beginn der nächsten MPh seines Besitzers (C9.3)',
  'game.describe.spotterLostEliminated': 'eliminiert',
  'game.describe.spotterLostBroken': 'gebrochen',
  'game.describe.spotterLostCaptured': 'gefangen',
  'game.describe.spotterDue': 'Für {mortars} darf jetzt ein neuer Spotter bestimmt werden (C9.3)',
  'game.describe.spotterAcqLost':
    '{mortar} verliert die von seinem Spotter gewonnene Zielerfassung (C9.31, C6.5)',
  'game.describe.spotterBreakdown':
    '{mortar}, für Gelegenheitsfeuer bestimmt, hatte keinen Spotter, der spotten konnte, und kein Ziel in seiner LOS: Ausfall-DR {dr} gegen B{b}, {result} (C9.3)',
  'game.describe.spotterBreakdownNone': 'keine Wirkung',
  'game.describe.spotterBreakdownMalf': 'ausgefallen',
  'game.describe.spotterBreakdownRemoved': 'entfernt',
  'game.describe.shotFiredByHero':
    '{weapon} (von {firer} als Held abgefeuert, als ob erbeutet und von einer feindlichen Crew abgefeuert, A15.23)',
  'game.describe.shot':
    '{weapon} auf {target} ({type}, Entfernung {range}): TH {th}, DR {dr} {drm} → {final}: {result}',
  'game.describe.shotRed':
    '{weapon} auf {target} ({type}, Entfernung {range}): TH {th} (rot), DR {dr} {drm} → {final}: {result}',
  'game.describe.shotIntensive':
    'Intensive Fire: {weapon} auf {target} ({type}, Entfernung {range}): TH {th}, DR {dr} {drm} → {final}: {result}',
  'game.describe.shotIntensiveRed':
    'Intensive Fire: {weapon} auf {target} ({type}, Entfernung {range}): TH {th} (rot), DR {dr} {drm} → {final}: {result}',
  'game.describe.shotThDrm': 'TH-DRM: {notes}',
  'game.describe.shotTitle': '{weapon} → {target} · To Hit',
  'game.describe.shotTitleIntensive': '{weapon} → {target} · Intensive Fire',
  'game.describe.shotRowTarget': '{type}, Entfernung {range}',
  'game.describe.shotRowTh': 'TH {th}',
  'game.describe.shotRowThRed': 'TH {th} (rot)',
  'game.describe.shotRowResult': 'End-DR {final} gegen TH {th}',
  'game.describe.rowBasicTh': 'Basic TH#',
  'game.describe.shotRowBasicTh': 'Basic TH# {basic} (C3), Modified TH# {th} (C4)',
  'game.describe.shotRowBasicThNone': 'keine C4-Modifikation',
  'game.describe.rowSubDr': 'Folge-dr',
  'game.describe.shotSubDrImprobable':
    'dr {dr}: unwahrscheinlicher Treffer (1 CH, 2 Turm, 3 Wanne, 4-6 verfehlt; C3.6)',
  'game.describe.shotSubDr': 'dr {dr} nach der Original-2 (C3.7)',
  'game.describe.shotSubDrText': ' (Folge-dr {dr})',
  'game.describe.multipleHit':
    '{weapon}: Mehrfachtreffer (C3.8): Effekt-DR {first} und {second}, der Schütze verwendet DR {n}',
  'game.describe.multipleHitDeclined':
    '{weapon}: Mehrfachtreffer (C3.8): Effekt-DR {first}; der Schütze würfelt den zweiten nicht',
  'game.describe.multipleHitForfeited':
    '{weapon}: Mehrfachtreffer (C3.8): der zweite Treffer, auf die Wanne eines Hull-Down-Ziels, hat keine Wirkung',
  'game.describe.depletionKept':
    '{ammo}, Depletion Number {n}, Original-DR {dr}: die Gun hat {ammo} und darf es erneut versuchen',
  'game.describe.depletionLast':
    '{ammo}, Depletion Number {n}, Original-DR {dr}: die Gun hat {ammo} nur für diesen Schuss und ist jetzt aufgebraucht',
  'game.describe.depletionNever':
    '{ammo}, Depletion Number {n}, Original-DR {dr}: die Gun hatte nie {ammo} und hat nicht gefeuert',
  'game.describe.depletionMalf':
    '{ammo}, Depletion Number {n}, Original-DR {dr}: die Gun fällt aus und hat kein {ammo} mehr',
  'game.describe.depletionOther': '{ammo}, Depletion Number {n}, Original-DR {dr}: {result}',
  'game.describe.smokePlaced': 'Smoke in {hex} platziert (+{hindrance} Hindrance)',
  'game.describe.smokePlacedDispersed':
    'Verteilter Smoke in {hex} platziert (+{hindrance} Hindrance)',
  'game.describe.smokePlacedWp': 'WP in {hex} platziert (+{hindrance} Hindrance)',
  'game.describe.smokePlacedWpDispersed':
    'Verteilter WP in {hex} platziert (+{hindrance} Hindrance)',
  'game.describe.wpNmc':
    'WP in {location}: {units} legen einen NMC ab, TEM abgezogen (ASLRB A24.31)',
  'game.describe.wpNmcCh':
    'WP in {location}: {units} legen einen NMC ab, TEM abgezogen: kritischer Treffer, TEM addiert (ASLRB A24.31)',
  'game.describe.wpNmcAirBurst':
    'WP in {location}: {units} legen einen NMC ab, TEM abgezogen: Air Burst, TEM addiert (ASLRB A24.31)',
  'game.describe.wpNmcGrenade':
    'WP in {location}: {units} legen einen NMC ab, TEM abgezogen (eine farbige 6: kritischer Treffer, TEM addiert) (ASLRB A24.31)',
  'game.describe.wpNmcNone': 'WP in {location}: keine Einheit legt einen NMC ab (ASLRB A24.31)',
  'game.describe.wpHit': 'WP-Treffer: {units} legen einen NMC ab',
  'game.describe.wpHitAirBurst': 'WP-Treffer: {units} legen einen NMC ab ({mod}, Air Burst)',
  'game.describe.wpHitCh':
    'WP-Treffer: {units} legen einen NMC ab ({mod}, kritischer Treffer: TEM addiert)',
  'game.describe.wpHitTem': 'WP-Treffer: {units} legen einen NMC ab ({mod}: TEM abgezogen)',
  'game.describe.canister':
    '{weapon} feuert Canister auf {at}: IFT-DR {dr}, gilt auch für Depletion, Ausfall und ROF',
  'game.describe.canisterNoAmmo':
    '{weapon} auf {at}: IFT-DR {dr} über der Canister-Depletion-Number — kein Canister: es hat nicht gefeuert',
  'game.describe.noLosNoAmmo':
    '{weapon} auf {target}: keine LOS ({blockedBy}) — und keine Munition: es hat nicht gefeuert',
  'game.describe.noLosFired':
    '{weapon} auf {target}: keine LOS ({blockedBy}) — die Gun hat umsonst gefeuert',
  'game.describe.noLosFiredDr':
    '{weapon} auf {target}: keine LOS ({blockedBy}) — die Gun hat umsonst gefeuert (TH-DR {dr} zählt für Ausfall, Depletion und ROF)',
  'game.describe.gunRofKept':
    '{weapon} behält ROF (farbiger dr {colored} ≤ {rof}): darf in dieser Phase erneut feuern',
  'game.describe.gunRofLostExceeded': '{weapon} verliert ROF: farbiger dr {colored} > {rof}',
  'game.describe.gunRofLost': '{weapon} verliert ROF',
  'game.describe.gunRofLostWhy': '{weapon} verliert ROF: {why}',
  'game.describe.gunRofLostNoResidualIntensive':
    '{weapon} verliert ROF: {why}; keine Residual FP (Intensive Fire hinterlässt keine)',
  'game.describe.gunRofLostNoResidualMalfunction':
    '{weapon} verliert ROF: {why}; keine Residual FP (eine ausgefallene Waffe hinterlässt keine)',
  'game.describe.acquiredHex':
    '{weapon} erfasst Hexfeld {hex}: Zielerfassungsmarker -{level} platziert',
  'game.describe.acquiredHexFlipped':
    '{weapon} erfasst Hexfeld {hex}: Zielerfassungsmarker -{level} platziert (umgedreht)',
  'game.describe.acquiredUnits':
    '{weapon} erfasst {units} in {hex}: Zielerfassungsmarker -{level} platziert',
  'game.describe.acquiredUnitsFlipped':
    '{weapon} erfasst {units} in {hex}: Zielerfassungsmarker -{level} platziert (umgedreht)',
  'game.describe.acquiredKept':
    '{weapon} behält seinen Zielerfassungsmarker auf {hex} (die erfassten Einheiten haben sich getrennt)',
  'game.describe.acquiredKeptUnits':
    '{weapon} behält seinen Zielerfassungsmarker auf {units} in {hex} (die erfassten Einheiten haben sich getrennt)',
  'game.describe.gunRemoved': '{gun} wird dauerhaft entfernt (Original-DR {dr})',
  'game.describe.gunMalfunctions': '{gun} fällt aus (Original-DR {dr})',
  'game.describe.gunLowAmmo':
    '{gun} hat wenig Munition (Original-DR {dr} ≥ ihrer eingekreisten B{b}): fällt jetzt bei {next}+ aus und ist bei {b}+ endgültig außer Gefecht',
  'game.describe.ecSnow': 'Schnee',
  'game.describe.ecMud': 'Schlamm',
  'game.describe.ecWet': 'Nass',
  'game.describe.ecMoist': 'Feucht',
  'game.describe.ecModerate': 'Gemäßigt',
  'game.describe.ecDry': 'Trocken',
  'game.describe.ecVeryDry': 'Sehr trocken',
  'game.describe.ecScenario': 'Umweltbedingungen: {ec} ({drm} DRM) (Szenario)',
  'game.describe.ecRolled': 'Umweltbedingungen: {ec} ({drm} DRM) — dr {dr} (ASLRB B25.5)',
  'game.describe.ecRolledMonth':
    'Umweltbedingungen: {ec} ({drm} DRM) — dr {dr} {month} für den Monat (ASLRB B25.5)',
  'game.describe.windNone': 'Windstille',
  'game.describe.windBreeze': 'Leichte Brise',
  'game.describe.windHeavy': 'Starke Winde',
  'game.describe.wind': 'Wind: {force}',
  'game.describe.windToward': 'Wind: {force} in Richtung Hexseite {hexside}',
  'game.describe.windWhy': 'Wind: {force} ({why})',
  'game.describe.windTowardWhy': 'Wind: {force} in Richtung Hexseite {hexside} ({why})',
  'game.describe.windForceDr': 'Windstärke dr {dr}; ASLRB B25.63',
  'game.describe.windForceDrDir': 'Windstärke dr {dr}, Richtung dr {dirDr}; ASLRB B25.63',
  'game.describe.windScenario': 'Szenario',
  'game.describe.windChangeDr': 'Windwechsel dr {dr}; ASLRB B25.65',
  'game.describe.windChangeDrDir': 'Windwechsel dr {dr}, Richtung dr {dirDr}; ASLRB B25.65',
  'game.describe.windGusts':
    'Windwechsel-DR {dr}: BÖEN in diesem Spielerzug — jeder Brand breitet sich mit dem Wind aus, einer davon zwei Hexfelder weit, Smoke verweht, ein brennendes Gebäude kann einstürzen (ASLRB B25.651, B25.66)',
  'game.describe.windGustsToward':
    'Windwechsel-DR {dr}: BÖEN in diesem Spielerzug in Richtung Hexseite {hexside} — jeder Brand breitet sich mit dem Wind aus, einer davon zwei Hexfelder weit, Smoke verweht, ein brennendes Gebäude kann einstürzen (ASLRB B25.651, B25.66)',
  'game.describe.windChanges': 'Windwechsel-DR {dr}: der Wind dreht (ASLRB B25.65)',
  'game.describe.windNoChange': 'Windwechsel-DR {dr}: keine Änderung',
  'game.describe.windSmokeCleared':
    'Starke Winde: alle Smoke-Marker werden entfernt (ASLRB A24.6, B25.63)',
  'game.describe.windSmokeGusted':
    'Böen ({phase}): verteilter Smoke entfernt, der Rest auf die verteilte Seite umgedreht (ASLRB A24.62)',
  'game.describe.entrenchDirected': '{unit} (geführt von {director})',
  'game.describe.entrenchYes':
    '{unit} versucht, sich in {hex} einzugraben: DR {dr} ≤ 5? ja: ein Schützenloch {capacity}S, darunter; TI für den Spielerzug (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNo':
    '{unit} versucht, sich in {hex} einzugraben: DR {dr} ≤ 5? nein; TI für den Spielerzug (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNoLabor':
    '{unit} versucht, sich in {hex} einzugraben: DR {dr} ≤ 5? nein; Arbeitsmarker {labor} beim nächsten Mal; TI für den Spielerzug (ASLRB B27.11, A4.8)',
  'game.describe.entrenchThMissed':
    '{units} unter der Verschanzung nicht getroffen: To-Hit-DR {final} +{extra} TEM der Verschanzung > {th} (ASLRB C3.32, B27.3)',
  'game.describe.entrenchBeneath': '{units} gehen in {hex} unter die Verschanzung {how}',
  'game.describe.entrenchOut': '{units} klettern in {hex} aus der Verschanzung {how}',
  'game.describe.entrenchMoveMf': '({mf} MF) (ASLRB B27.4)',
  'game.describe.entrenchMoveHidden': '(keine MF: verborgen) (ASLRB B27.4)',
  'game.describe.entrenchMoveRout': '(+{mf} MF, dort keine Interdiction) (ASLRB B27.41)',
  'game.describe.wireExitFree':
    '{units} gehen in {hex} unter ihren verborgenen Stacheldraht (keine MF, kein dr: ASLRB A12.33)',
  'game.describe.wireExitBeneath':
    '{unit} Stacheldraht-Ausgangs-dr in {hex}: {dr}, unter dem Stacheldraht ({mf} MF) (ASLRB B26.4)',
  'game.describe.wireExitBeneathRout':
    '{unit} Stacheldraht-Ausgangs-dr in {hex}: {dr}, unter dem Stacheldraht ({mf} Flucht-MF) (ASLRB B26.41)',
  'game.describe.wireExitHung':
    '{unit} Stacheldraht-Ausgangs-dr in {hex}: {dr}, mehr als die verbleibenden {mf} MF: hängt für diese {phase} oben fest (ASLRB B26.4)',
  'game.describe.wireExitHungRout':
    '{unit} Stacheldraht-Ausgangs-dr in {hex}: {dr}, mehr als die verbleibenden {mf} MF: hängt für diese {phase} oben fest (ASLRB B26.41)',
  'game.describe.minesLeaving': 'beim Verlassen',
  'game.describe.minesRouting': 'bei der Flucht hinein',
  'game.describe.minesAdvancing': 'beim Vorrücken hinein',
  'game.describe.minesOnEntry': 'beim Betreten',
  'game.describe.minesAttack':
    'Minenfeld in {hex} greift {units} {way} an: DR {dr}, {result} — kein DRM (ASLRB B28.41, B28.3)',
  'game.describe.minesAttackFactors':
    'Minenfeld in {hex} ({factors} A-P-Faktoren) greift {units} {way} an: DR {dr}, {result} — kein DRM (ASLRB B28.41, B28.3)',
  'game.describe.minesApNoDr':
    'Minenfeld in {hex}: kein DR gegen {vehicle}: seine A-P-Faktoren können kein KIA erzielen, keine Wirkung auf ein AFV (ASLRB B28.42, A14.1)',
  'game.describe.minesApImmobilized':
    'Minenfeld in {hex} greift {vehicle} an: DR {dr}, ein KIA: Immobilized (ASLRB B28.42)',
  'game.describe.minesApImmobilizedFactors':
    'Minenfeld in {hex} ({factors} A-P-Faktoren) greift {vehicle} an: DR {dr}, ein KIA: Immobilized (ASLRB B28.42)',
  'game.describe.minesApNoKia':
    'Minenfeld in {hex} greift {vehicle} an: DR {dr}, kein KIA: keine Wirkung auf ein AFV (ASLRB B28.42)',
  'game.describe.minesApNoKiaFactors':
    'Minenfeld in {hex} ({factors} A-P-Faktoren) greift {vehicle} an: DR {dr}, kein KIA: keine Wirkung auf ein AFV (ASLRB B28.42)',
  'game.describe.minesAtDrAttack':
    'A-T-Minen-dr für {vehicle} in {hex}: {dr} ≤ {factors} A-T-Faktoren: ein Angriff (ASLRB B28.51)',
  'game.describe.minesAtDrNoAttack':
    'A-T-Minen-dr für {vehicle} in {hex}: {dr}: kein Angriff (ASLRB B28.51)',
  'game.describe.minesAtImmobilized': 'Immobilized',
  'game.describe.minesAtBurningWreck': 'ein brennendes Wrack',
  'game.describe.minesAtEliminated': 'eliminiert',
  'game.describe.minesAtAttack':
    'A-T-Minenangriff auf {vehicle}: DR {dr} auf der Spalte 36+: {outcome} (ASLRB B28.52)',
  'game.describe.minesAtAttackAerial':
    'A-T-Minenangriff auf {vehicle}: DR {dr} +{drm} Aerial-AF auf der Spalte 36+: {outcome} (ASLRB B28.52)',
  'game.describe.minesClearEntry':
    '{units} betreten das Minenfeld in {hex} mit allen MF, um es zu räumen: kein Angriff, ein partieller Trail Break, TI (ASLRB B24.74)',
  'game.describe.minesRoutEnded':
    '{unit}, durch das Minenfeld reduziert, beendet dort ihre Flucht (ASLRB B28.413)',
  'game.describe.minesRemoval':
    '{units} verbrauchen 1 MF, um die A-T-Minen in {hex} zu entfernen: am Ende der MPh weg, sofern nicht pinned oder gebrochen (ASLRB B28.53)',
  'game.describe.boobyTrap':
    'Sprengfalle (Stufe {level}): Original-{check}-DR {dr} von {unit} — Verlustreduzierung für {victims} (ASLRB B28.9)',
  'game.describe.boobyTrapNobody':
    'Sprengfalle (Stufe {level}): Original-{check}-DR {dr} von {unit} — Verlustreduzierung für niemanden (kein Personal dort) (ASLRB B28.9)',
  'game.describe.boobyTrapPtc':
    '{unit} legt den PTC nur für Sprengfallen ab: DR {dr} (ASLRB B28.9)',
  'game.describe.woundCarry':
    '{by} trägt den verwundeten {unit}: 5 PP, sie bewegen sich als ein Stapel (A17.2)',
  'game.describe.surrenderRefused':
    'Kapitulation abgelehnt: {units} in {hex} eliminiert; kein Pardon (A20.3)',
  'game.describe.surrenderFreed':
    '{unit} in {hex} als unbewaffnet freigelassen: keine Wache hat Platz dafür (A20.21, A20.51)',
  'game.describe.prisonersBecomes':
    '{unit} wird Gefangener von {guard} in {hex}: ein Gefangener über seiner Wache (A20.5, A20.21)',
  'game.describe.prisonersBecomesMopUp':
    '{unit} wird Gefangener von {guard} in {hex}: ein Gefangener über seiner Wache (A20.5, Säubern, A12.153, A20.23)',
  'game.describe.prisonersSurrenders':
    '{unit} ergibt sich {guard} in {hex}: ein Gefangener über seiner Wache (A20.5, A20.21)',
  'game.describe.prisonersSurrendersMopUp':
    '{unit} ergibt sich {guard} in {hex}: ein Gefangener über seiner Wache (A20.5, Säubern, A12.153, A20.23)',
  'game.describe.prisonersCaptured':
    '{unit} wird von {guard} in {hex} gefangen genommen: ein Gefangener über seiner Wache (A20.5, A20.22)',
  'game.describe.prisonersCapturedMopUp':
    '{unit} wird von {guard} in {hex} gefangen genommen: ein Gefangener über seiner Wache (A20.5, Säubern, A12.153, A20.23)',
  'game.describe.prisonersFreed': '{unit} in {hex}: {why}',
  'game.describe.prisonersFreedNoEnemy':
    'befreit: keine feindliche Einheit mehr in seiner Location, kein Gefangener mehr (A20.5)',
  'game.describe.prisonersFreedAbandoned':
    'zurückgelassen: weiterhin Gefangener, solange eine feindliche Einheit dort ist (A20.53)',
  'game.describe.prisonersFreedExcess': 'mehr, als seine Wache halten kann: frei (A20.5, A20.51)',
  'game.describe.prisonersFreedEscaped': 'entkommen (A20.55)',
  'game.describe.prisonersFreedVoid': 'frei (A20.221)',
  'game.describe.prisonersGuard': '{units} jetzt bewacht von {guard} (A20.5)',
  'game.describe.prisonersGuardTransfer': '{units} jetzt bewacht von {guard} (übergeben, A20.5)',
  'game.describe.prisonersGuardSuccession':
    '{units} jetzt bewacht von {guard} (die bisherige Wache ist weg, A20.5)',
  'game.describe.prisonersRearmed': 'Unbewaffneter {unit} wiederbewaffnet als {to}: {why}',
  'game.describe.prisonersNoQuarterSsr':
    'Kein Pardon: die Seite {side} hat Kein Pardon erklärt (SSR); ihr Feind wird sich ihr nie nach der RtPh-Methode ergeben (A20.3)',
  'game.describe.prisonersNoQuarter':
    'Kein Pardon: die Seite {side} hat Kein Pardon ausgerufen; ihr Feind wird sich ihr nie nach der RtPh-Methode ergeben (A20.3)',
  'game.describe.prisonersMassacre':
    'Massaker: {units} eliminiert (A20.4); ELR jeder feindlichen Einheit +1, kein Pardon',
  'game.describe.prisonersMassacreBy':
    'Massaker durch {by}: {units} eliminiert (A20.4); ELR jeder feindlichen Einheit +1, kein Pardon',
  'game.describe.prisonersMassacreAbandoned':
    'Massaker: {units} eliminiert (A20.4, A20.53: ein zurückgelassener Gefangener, von seinen Bewachern getötet); ELR jeder feindlichen Einheit +1, kein Pardon',
  'game.describe.prisonersMassacreByAbandoned':
    'Massaker durch {by}: {units} eliminiert (A20.4, A20.53: ein zurückgelassener Gefangener, von seinen Bewachern getötet); ELR jeder feindlichen Einheit +1, kein Pardon',
  'game.describe.prisonersScrounge':
    'Waffensuche in {hex}: DR {dr}, {unit} wiederbewaffnet als {to} (A20.552)',
  'game.describe.prisonersScroungeNothing':
    'Waffensuche in {hex}: DR {dr}, nichts gefunden (A20.552)',
  'game.describe.prisonersFireKia':
    'Gefangener {unit}: KIA auf die Location seiner Wache, Verlustreduzierung (A20.54)',
  'game.describe.prisonersFireFails':
    'Gefangener {unit}: {why} wie seine Wache, DR {dr} gegen {morale}: nicht bestanden, Verlustreduzierung (nie gebrochen, A20.54)',
  'game.describe.prisonersFirePasses':
    'Gefangener {unit}: {why} wie seine Wache, DR {dr} gegen {morale}: bestanden',
  'game.describe.escapeNtcPasses':
    'Flucht-NTC: {unit} DR {dr} gegen {morale}: bestanden, darf seine Wache angreifen (A20.55)',
  'game.describe.escapeNtcFails':
    'Flucht-NTC: {unit} DR {dr} gegen {morale}: nicht bestanden, bleibt Gefangener (A20.55)',
  'game.describe.escapeNoNtc': 'Ausbruch: {unit} greift ohne NTC aus dem Handgemenge an (A20.55)',
  'game.describe.captureVoid':
    'Gefangennahme nichtig: der Fänger wurde im selben CC eliminiert; {unit} ist wie zuvor (A20.221)',
  'game.describe.captureChosen':
    'Der Verteidiger gibt {unit} bei der Vernichtungszahl zur Gefangennahme her (A20.22)',
  'game.describe.elrSplit':
    'ELR: {unit} um {failedBy} verfehlt > ELR {elr} (unterstrichene Moral, A1.23): zwei gebrochene {to} (A19.13)',
  'game.describe.ammoShortageBroken': '{unit} gebrochen (keine niedrigere Qualität)',
  'game.describe.ammoShortageTwo': '{unit} ersetzt durch zwei {to}',
  'game.describe.ammoShortageOne': '{unit} ersetzt durch {to}',
  'game.describe.ammoShortage': 'Original-12 bei Munitionsmangel (A19.131): {results}',
  'game.describe.ammoShortageRandom':
    'Original-12 bei Munitionsmangel (A19.131): Zufallsauswahl unter {among} → {results}',
  'game.describe.cowerMarked': 'Cowering (A7.9): {units} markiert',
  'game.describe.cowerMarkedSw': 'Cowering (A7.9): {units} markiert mit {sw}',
  'game.describe.cowerMarkedRandom':
    'Cowering (A7.9): Zufallsauswahl unter {among} → {units} markiert',
  'game.describe.cowerMarkedRandomSw':
    'Cowering (A7.9): Zufallsauswahl unter {among} → {units} markiert mit {sw}',
  'game.describe.encircledUpper':
    '{loc} eingekesselt (obere Ebene, A7.72): kein Weg nach unten frei von bewaffneten feindlichen Einheiten und Bränden',
  'game.describe.encircledFromAbove': 'von oben',
  'game.describe.encircledFromBelow': 'von unten',
  'game.describe.encircledHexspine': 'entlang der Hexecke {hexspine}',
  'game.describe.encircledHexside': 'durch die Hexseite {from}-{to}',
  'game.describe.encircled':
    '{loc} eingekesselt (A7.7): Feuer {fire} — Moral um eins niedriger gegen Angriffe, +1 auf das eigene Feuer, doppelte MF zum Verlassen',
  'game.describe.encircleEnded': '{loc} nicht mehr eingekesselt: {reason}',
  'game.describe.encircleEndedUpper': '{loc} nicht mehr eingekesselt (obere Ebene): {reason}',
  'game.describe.encircleShown':
    '{loc} ist eingekesselt (A7.7): die gesenkte Moral entschied dort einen Test',
  'game.describe.sniperPlaced':
    'Scharfschützen-Marker {side} in {hex} platziert (SAN {san}, A14.2)',
  'game.describe.sniperActivated':
    'SAN {total}: ein Scharfschützenangriff von {side} wird ausgelöst (A14.1)',
  'game.describe.sniperDrEffective': 'Scharfschütze {side} dr {dr}: wirksam (A14.2)',
  'game.describe.sniperDrNoEffect': 'Scharfschütze {side} dr {dr}: keine Wirkung (A14.2)',
  'game.describe.sniperForfeit':
    'Scharfschütze {side} verzichtet auf den Angriff mit dr {dr}, um sich neu zu positionieren (A14.2)',
  'game.describe.sniperRepositioned':
    'Scharfschützen-Marker {side} von {from} nach {to} versetzt ({rule})',
  'game.describe.sniperMovedOn':
    'Scharfschützen-Marker {side} zum nächsten Hexfeld mit einem Ziel bewegt, von {from} nach {to} ({rule})',
  'game.describe.sniperMoved': 'Scharfschützen-Marker {side} von {from} nach {to} bewegt ({rule})',
  'game.describe.sniperLocated': {
    one: 'Scharfschütze {side} Random-Location-DR {coloured} (farbig: Hexseite {hexside}) + {count} (weiß: {count} Hexfeld) von {from} → {to} (A14.2, C1.31)',
    other:
      'Scharfschütze {side} Random-Location-DR {coloured} (farbig: Hexseite {hexside}) + {count} (weiß: {count} Hexfelder) von {from} → {to} (A14.2, C1.31)',
  },
  'game.describe.sniperLocatedOff': {
    one: 'Scharfschütze {side} Random-Location-DR {coloured} (farbig: Hexseite {hexside}) + {count} (weiß: {count} Hexfeld) von {from} → außerhalb der Karte: dort kein Ziel (A14.2, C1.31)',
    other:
      'Scharfschütze {side} Random-Location-DR {coloured} (farbig: Hexseite {hexside}) + {count} (weiß: {count} Hexfelder) von {from} → außerhalb der Karte: dort kein Ziel (A14.2, C1.31)',
  },
  'game.describe.sniperNoEligible':
    'Der "?"-Stapel in {loc} enthält kein zulässiges Scharfschützenziel (A14.22, A14.23)',
  'game.describe.sniperCompared':
    'Gleich weit entfernte Hexfelder, niedrigster TEM/SMOKE-DRM im Hexfeld: {hexes} → {lowest} (A14.21)',
  'game.describe.sniperDummy':
    'Der "?"-Stapel in {loc} enthält keine Einheit: ein Attrappenstapel, eliminiert (A14.23)',
  'game.describe.sniperEligible': {
    one: 'Der "?"-Stapel in {loc} enthält {count} zulässiges Ziel (A14.23)',
    other: 'Der "?"-Stapel in {loc} enthält {count} zulässige Ziele (A14.23)',
  },
  'game.describe.sniperSelection': 'Zufallsauswahl: {rolls} → {chosen} (A.9, A14.2)',
  'game.describe.sniperAttacks': 'Scharfschütze {side} greift {targets} in {loc} an (A14.2)',
  'game.describe.sniperAttacksMany':
    'Scharfschütze {side} greift {targets} in {loc} an (die anderen je mit einem neuen Scharfschützen-dr) (A14.2)',
  'game.describe.sniperTieEffective':
    'Neuer Scharfschützen-dr {dr} gegen {target}: wirksam (A14.2)',
  'game.describe.sniperTieNoEffect':
    'Neuer Scharfschützen-dr {dr} gegen {target}: keine Wirkung (A14.2)',
  'game.describe.sniperNoTarget':
    'Scharfschütze {side} findet kein zulässiges Ziel auf der Karte (A14.21)',
  'game.describe.toKillNoNumber':
    '{weapon} trifft {target} ({location} {facing}): {ammo} hat keine To-Kill-Zahl',
  'game.describe.molToKillEliminated':
    'MOL-To-Kill gegen {target} ({location} {facing}), geworfen von {thrower}: TK {tk} ({notes}), DR des Angriffs {dr} → eliminiert (DR = Final TK#, ASLRB C7.5)',
  'game.describe.molToKillBurning':
    'MOL-To-Kill gegen {target} ({location} {facing}), geworfen von {thrower}: TK {tk} ({notes}), DR des Angriffs {dr} → ein brennendes Wrack (ASLRB C7.6)',
  'game.describe.molToKillNoEffect':
    'MOL-To-Kill gegen {target} ({location} {facing}), geworfen von {thrower}: TK {tk} ({notes}), DR des Angriffs {dr} → keine Wirkung',
  'game.describe.toKillEliminatedFinalTk': 'eliminiert (DR = Final TK#, ASLRB C7.5)',
  'game.describe.toKillBurns': 'brennt',
  'game.describe.toKillDestroyed': 'zerstört',
  'game.describe.toKillImmobilized': 'Immobilized',
  'game.describe.toKillShock': 'Shock',
  'game.describe.toKillStunRecall': 'STUN',
  'game.describe.toKillStun': 'Stun',
  'game.describe.toKillPossibleShocked': 'Possible Shock (Shocked)',
  'game.describe.toKillPossibleHolds': 'Possible Shock (Besatzung hält stand)',
  'game.describe.toKillDud': 'Blindgänger',
  'game.describe.ftToKill':
    'Flammenwerfer-To-Kill gegen {target}: TK {tk} ({notes}), DR {dr} → {result}',
  'game.describe.ftToKillAspect':
    'Flammenwerfer-To-Kill gegen {target} ({location} {facing}): TK {tk} ({notes}), DR {dr} → {result}',
  'game.describe.ftToKillDrm':
    'Flammenwerfer-To-Kill gegen {target}: TK {tk} ({notes}), DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.ftToKillAspectDrm':
    'Flammenwerfer-To-Kill gegen {target} ({location} {facing}): TK {tk} ({notes}), DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.toKill':
    'To Kill gegen {target}: {location} {facing} AF {af}, {ammo} TK {tk} − {af} = {final}, DR {dr} → {result}',
  'game.describe.toKillCh':
    'To Kill gegen {target}: {location} {facing} AF {af}, {ammo} CH ×2 TK {tk} − {af} = {final}, DR {dr} → {result}',
  'game.describe.vehicleWrecked': '{vehicle} ist zerstört ({by})',
  'game.describe.paatcAdvance': 'um hineinzurücken',
  'game.describe.paatcDc': 'um die DC zu platzieren',
  'game.describe.paatcReaction': 'CC Reaction Fire',
  'game.describe.paatcPasses':
    '{unit} PAATC gegen {vehicle} ({reason}; Moral {morale}): DR {dr} → bestanden',
  'game.describe.paatcFails':
    '{unit} PAATC gegen {vehicle} ({reason}; Moral {morale}): DR {dr} → nicht bestanden: pinned',
  'game.describe.ccVehicleDestroyed': 'ZERSTÖRT',
  'game.describe.ccVehicleImmobilized': 'Immobilized',
  'game.describe.ccVehicleCasualty': 'Original-12: Verlustreduzierung für den Angreifer',
  'game.describe.ccVehicle': 'CC: {attackers} gegen {vehicle}: CCV {ccv}, DR {dr} → {result}',
  'game.describe.ccVehicleThird':
    'CC: {attackers} gegen {vehicle}: CCV {ccv}, DR {dr}, dritter Würfel {third} → {result}',
  'game.describe.ccVehicleReaction':
    'CC Reaction Fire: {attackers} gegen {vehicle}: CCV {ccv}, DR {dr} → {result}',
  'game.describe.ccVehicleReactionThird':
    'CC Reaction Fire: {attackers} gegen {vehicle}: CCV {ccv}, DR {dr}, dritter Würfel {third} → {result}',
  'game.describe.ccWithdrawForced':
    '{unit} ist gebrochen und muss sich aus dem Handgemenge lösen (A11.16)',
  'game.describe.ccWithdrawAttempt':
    '{unit} wird versuchen, sich aus dem Handgemenge zu lösen (A11.2)',
  'game.describe.ccAttacksAlone': '{unit} greift allein an (A11.14)',
  'game.describe.ccDropped':
    'in der Location zurückgelassen, um innerhalb der IPC zu bleiben: {units} (A11.21, A4.43)',
  'game.describe.ccAnnounces': 'CC in {location}, {side} kündigt an: {parts}',
  'game.describe.ccInfiltration':
    'Original-{dr}: Infiltration (A11.22) in {hex}: {side} darf {units} sofort zurückziehen',
  'game.describe.ccWithdrawalAnnounced': 'Rückzug aus dem Handgemenge (A11.2)',
  'game.describe.ccWithdrawalBroken': 'Rückzug aus dem Handgemenge, gebrochen (A11.16)',
  'game.describe.ccWithdrawalInfiltration': 'Infiltration (A11.22)',
  'game.describe.ccWithdrawalAmbush': 'Rückzug nach Ambush (A11.41)',
  'game.describe.ccWithdrawalStreet': 'zurück vom Straßenkampf (A11.8)',
  'game.describe.ccWithdrawal': 'Rückzug',
  'game.describe.ccWithdrew': '{units} zogen sich nach {to} zurück: {why}',
  'game.describe.ccReturned': '{units} kehrten nach {to} zurück: {why}',
  'game.describe.ccWithdrewHidden':
    '{units} zogen sich nach {to} zurück, wo eine verborgene feindliche Einheit war: eliminiert (A11.21)',
  'game.describe.ccWithdrewHiddenRevealed':
    '{units} zogen sich nach {to} zurück, wo eine verborgene feindliche Einheit war: eliminiert (A11.21); {revealed} auf die Karte gesetzt',
  'game.describe.ccWithdrewMines':
    '{units}: der Ausgangsangriff des Minenfelds stoppt den Rückzug nach {to} (B28.412)',
  'game.describe.ccLeftBehind': '{text} (zurückgeblieben: {units})',
  'game.describe.ccFailureToRout':
    '{units} in {hex}: gebrochen, konnten sich nicht aus dem Handgemenge lösen: wegen Fluchtunfähigkeit eliminiert (A11.16)',
  'game.describe.ccSwLost':
    '{sw} mit {unit} eliminiert (farbiger dr {colored}, dr {dr} ≤ Vernichtungszahl {kill}; A11.13)',
  'game.describe.ccSwSurvives':
    '{sw} übersteht es mit {unit} (farbiger dr {colored}, dr {dr} > Vernichtungszahl {kill}; A11.13)',
  'game.describe.streetFightStays':
    '{unit} führt Straßenkampf gegen {vehicle} in {road} von {from} aus (CC Reaction Fire, A11.8): auf dem Stacheldraht dort bleibt sie',
  'game.describe.streetFightBack':
    '{unit} führt Straßenkampf gegen {vehicle} in {road} von {from} aus (CC Reaction Fire, A11.8) und kehrt zurück',
  'game.describe.dcPlacementThrown':
    'Positions-DR der geworfenen DC gegen {vehicle} (ASLRB C7.346): DR {dr} = {final} → {result}',
  'game.describe.dcPlacement': 'DC-Platzierung gegen {vehicle}: DR {dr} = {final} → {result}',
  'game.describe.dcPlacementAerial':
    'Optimal positioniert: gegen das Aerial-AF {af} (TK 16, ASLRB C7.346)',
  'game.describe.dcPlacementArmor': 'gegen die Panzerung (TK 16)',
  'game.describe.dcPlacementCrew': 'ein Angriff mit voller Stärke nur auf die CE-Besatzung',
  'game.describe.dcPlacementArea':
    'Area Fire auf die anderen Einheiten in der Location: das AFV bleibt verschont',
  'game.describe.radiolessMayLeave':
    '{vehicle} ohne Funk: DR {dr} gegen ≤ {need} → darf in dieser MPh sein Hexfeld verlassen',
  'game.describe.radiolessMayNotLeave':
    '{vehicle} ohne Funk: DR {dr} gegen ≤ {need} → darf in dieser MPh sein Hexfeld nicht verlassen',
  'game.describe.radiolessRuleMayLeave':
    '{vehicle} ohne Funk ({rule}): DR {dr} gegen ≤ {need} → darf in dieser MPh sein Hexfeld verlassen',
  'game.describe.radiolessRuleMayNotLeave':
    '{vehicle} ohne Funk ({rule}): DR {dr} gegen ≤ {need} → darf in dieser MPh sein Hexfeld nicht verlassen',
  'game.describe.immobilizationImmobilized':
    '{vehicle} betritt {hex}: DR {dr} gegen ≥ {atLeast} → Immobilized',
  'game.describe.immobilizationCarriesOn':
    '{vehicle} betritt {hex}: DR {dr} gegen ≥ {atLeast} → fährt weiter',
  'game.describe.immobilizationRuleImmobilized':
    '{vehicle} betritt {hex} ({rule}): DR {dr} gegen ≥ {atLeast} → Immobilized',
  'game.describe.immobilizationRuleCarriesOn':
    '{vehicle} betritt {hex} ({rule}): DR {dr} gegen ≥ {atLeast} → fährt weiter',
  'game.describe.ssrSniperHit': 'Scharfschützenangriff auf {hex}: dr {dr} → {target}: {effect}',
  'game.describe.ssrSniperNoEffect': 'Scharfschützenangriff auf {hex}: dr {dr} → keine Wirkung',
  'game.describe.ssrSniperRuleHit':
    'Scharfschützenangriff ({rule}) auf {hex}: dr {dr} → {target}: {effect}',
  'game.describe.ssrSniperRuleNoEffect':
    'Scharfschützenangriff ({rule}) auf {hex}: dr {dr} → keine Wirkung',
  'game.describe.obaContact':
    '{label} ({rule}): {observer} fordert einen Feuerauftrag auf {hex} an: dr {dr} gegen ≤ {need} → Kontakt, er schlägt zu Beginn der AFPh ein (noch {left})',
  'game.describe.obaNoContact':
    '{label} ({rule}): {observer} fordert einen Feuerauftrag auf {hex} an: dr {dr} gegen ≤ {need} → kein Kontakt',
  'game.describe.obaNoLos':
    '{label} ({rule}): {observer} fordert einen Feuerauftrag auf {hex} an, hat aber keine LOS dorthin: kein Kontakt, der Versuch dieser Phase ist verbraucht',
  'game.describe.obaLandedOnTarget':
    '{label} ({rule}) schlägt ein: dr {dr} → im Ziel in {target}; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
  'game.describe.obaLandedOnTargetDirection':
    '{label} ({rule}) schlägt ein: dr {dr}, Richtung dr {directionDr} → im Ziel in {target}; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
  'game.describe.obaLandedScatter': {
    one: '{label} ({rule}) schlägt ein: dr {dr} → {count} Hexfeld {toward} von {target}, in {landing}; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
    other:
      '{label} ({rule}) schlägt ein: dr {dr} → {count} Hexfelder {toward} von {target}, in {landing}; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
  },
  'game.describe.obaLandedScatterDirection': {
    one: '{label} ({rule}) schlägt ein: dr {dr}, Richtung dr {directionDr} → {count} Hexfeld {toward} von {target}, in {landing}; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
    other:
      '{label} ({rule}) schlägt ein: dr {dr}, Richtung dr {directionDr} → {count} Hexfelder {toward} von {target}, in {landing}; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
  },
  'game.describe.obaLandedOffMap': {
    one: '{label} ({rule}) schlägt ein: dr {dr} → {count} Hexfeld {toward} von {target}, außerhalb der Karte; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
    other:
      '{label} ({rule}) schlägt ein: dr {dr} → {count} Hexfelder {toward} von {target}, außerhalb der Karte; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
  },
  'game.describe.obaLandedOffMapDirection': {
    one: '{label} ({rule}) schlägt ein: dr {dr}, Richtung dr {directionDr} → {count} Hexfeld {toward} von {target}, außerhalb der Karte; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
    other:
      '{label} ({rule}) schlägt ein: dr {dr}, Richtung dr {directionDr} → {count} Hexfelder {toward} von {target}, außerhalb der Karte; jede Einheit dort und in den sechs umliegenden Hexfeldern wird angegriffen',
  },
  'game.describe.stukaAttack': 'Stuka-Angriff auf {hex}: To-Hit-DR {dr}',
  'game.describe.stukaAttackInfantry':
    'Stuka-Angriff auf {hex}: To-Hit-DR {dr} → trifft die Infanterie',
  'game.describe.stukaAttackRule': 'Stuka-Angriff ({rule}) auf {hex}: To-Hit-DR {dr}',
  'game.describe.stukaAttackRuleInfantry':
    'Stuka-Angriff ({rule}) auf {hex}: To-Hit-DR {dr} → trifft die Infanterie',
  'game.describe.stukaAfv': '{vehicle} (End-DR {final}): {result}',
  'game.describe.stukaAfvToKill': '{vehicle} (End-DR {final}, To Kill {dr} gegen {tk}): {result}',
  'game.describe.secretSwRevealed': '{holder} besitzt aufgedeckt {weapon}',
  'game.describe.secretSwFired': '{holder} besitzt aufgedeckt {weapon} (feuert damit)',
  'game.describe.secretSwBroken': '{holder} besitzt aufgedeckt {weapon} (ist gebrochen)',
  'game.describe.secretSwFound':
    '{holder} besitzt aufgedeckt {weapon} (von einer feindlichen Einheit entdeckt)',
  'game.describe.secretSwUnpossessed': '{holder} besitzt aufgedeckt {weapon} (hat sie nicht mehr)',
  'game.describe.secretSwHolderUnknown': 'Eine Einheit',
  'game.describe.digInHullHit': 'Wannentreffer auf das eingegrabene {target}: verfehlt',
  'game.describe.digInHullHitRule':
    'Wannentreffer auf das eingegrabene {target} ({rule}): verfehlt',
  'game.describe.vehicleBogCheckBogged': '{vehicle} Bog Check in {hex}: DR {dr} → festgefahren',
  'game.describe.vehicleBogCheckPasses': '{vehicle} Bog Check in {hex}: DR {dr} → bestanden',
  'game.describe.vehicleUnbogFreed':
    '{vehicle} Bog-Befreiung: farbiger Würfel {colored} × weißer Würfel {white}{mod} → befreit ({mp} MP zum Anfahren)',
  'game.describe.vehicleUnbogMired':
    '{vehicle} Bog-Befreiung: farbiger Würfel {colored} × weißer Würfel {white}{mod} → eingesunken (Mired)',
  'game.describe.vehicleUnbogImmobilized':
    '{vehicle} Bog-Befreiung: farbiger Würfel {colored} × weißer Würfel {white}{mod} → Immobilized',
  'game.describe.footUnbog': {
    one: '{units} verbraucht vier MF, um {vehicle} aus dem Bog zu helfen: {drm} auf den farbigen dr seines nächsten Bog-Removal-DR (Vehicle Note L)',
    other: '{units} verbrauchen vier MF, um {vehicle} aus dem Bog zu helfen: {drm} auf den farbigen dr seines nächsten Bog-Removal-DR (Vehicle Note L)',
  },
  'game.describe.routShellholeOg': '{hex} als Open Ground ({mf} MF, ASLRB B2.4)',
  'game.describe.vehicleCeExposed': '{vehicle}: Besatzung exponiert (CE)',
  'game.describe.vehicleCeButtonsUp': '{vehicle}: Luken dicht (BU)',
  'game.describe.gunCaToFire': {
    one: '{gun} dreht um {count} Hexecke, um zu feuern',
    other: '{gun} dreht um {count} Hexecken, um zu feuern',
  },
  'game.describe.gunCaNoAmmo': {
    one: '{gun} dreht um {count} Hexecke zurück: keine Munition, also hat sie nie gedreht',
    other: '{gun} dreht um {count} Hexecken zurück: keine Munition, also hat sie nie gedreht',
  },
  'game.describe.gunCaPushed': {
    one: '{gun} dreht um {count} Hexecke, während sie geschoben wird',
    other: '{gun} dreht um {count} Hexecken, während sie geschoben wird',
  },
  'game.describe.gunCaLimber': {
    one: '{gun} dreht um {count} Hexecke beim Auf- oder Abprotzen',
    other: '{gun} dreht um {count} Hexecken beim Auf- oder Abprotzen',
  },
  'game.describe.gunCaTow': {
    one: '{gun} dreht um {count} Hexecke beim An- oder Abkoppeln',
    other: '{gun} dreht um {count} Hexecken beim An- oder Abkoppeln',
  },
  'game.describe.gunCaVehicle': {
    one: '{gun} dreht um {count} Hexecke mit ihrem Fahrzeug (en portee)',
    other: '{gun} dreht um {count} Hexecken mit ihrem Fahrzeug (en portee)',
  },
  'game.describe.gunCaEndOfPhase': {
    one: '{gun} dreht um {count} Hexecke (Ende der Feuerphase: sie kann sich in diesem Spielerzug nicht bewegen)',
    other:
      '{gun} dreht um {count} Hexecken (Ende der Feuerphase: sie kann sich in diesem Spielerzug nicht bewegen)',
  },
  'game.describe.vehicleFaced':
    '{vehicle} dreht {parts} ohne MP (Ende der Feuerphase: es feuert in dieser Phase nicht mehr)',
  'game.describe.vehicleFacedNoMove':
    '{vehicle} dreht {parts} ohne MP (Ende der Feuerphase: es feuert in dieser Phase nicht mehr und bewegt sich in diesem Spielerzug nicht)',
  'game.describe.vehicleFacedHull': 'seine Wanne',
  'game.describe.vehicleFacedTurret': 'seinen Turm',
  'game.describe.vehicleFacedHullAndTurret': 'seine Wanne und seinen Turm',
  'game.describe.gunCaptured': '{gun} erbeutet von {by}',
  'game.describe.gunDestroyed': '{gun} zerstört ({reason})',
  'game.describe.gunDirectHitElim':
    'Volltreffer: {gun} erleidet das {result} bei DR {dr}, eliminiert mit ihrer bedienenden Infanterie (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitMalf':
    'Volltreffer: {gun} erleidet das K bei DR {dr}, ausgefallen, und ihre bedienende Infanterie erleidet Verlustreduzierung (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitCh':
    'Kritischer Treffer: {gun} mit ihrer bedienenden Infanterie zerstört (ASLRB C3.7, C11.4)',
  'game.describe.gunThMissed':
    'Durch ihre eigene To-Hit-Zahl verfehlt ({th} für den Schuss): {missed} (ASLRB C11.2)',
  'game.describe.gunThMissedUnit': '{unit} (+{extra})',
  'game.describe.gunThMissedConcealed':
    'die verdeckten Einheiten (+{extra} Zielgröße und Emplacement, ASLRB A12.2)',
  'game.describe.gunRandomKia':
    '{gun}: Gun-Zerstörungs-dr {dr}: KIA, eliminiert (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomK':
    '{gun}: Gun-Zerstörungs-dr {dr}: K, ausgefallen (eliminiert, falls sie das schon war) (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomNone':
    '{gun}: Gun-Zerstörungs-dr {dr}: keine Wirkung (ASLRB A9.74, C11.6)',
  'game.describe.gunEmplacementLost':
    '{gun} verliert ihr Emplacement: {unit} gab den Wall Advantage auf (ASLRB C11.3, B9.322)',
  'game.describe.gunManhandleLowAmmo':
    '{gun}: vor dem Schieben wird ein Low-Ammo-Marker darauf gelegt (-2)',
  'game.describe.gunManhandleMoved':
    '{gun} per Manhandling Richtung {hex}: DR {dr} gegen M{m} — bewegt, weiter möglich',
  'game.describe.gunManhandleStopped':
    '{gun} per Manhandling Richtung {hex}: DR {dr} gegen M{m} — bewegt und angehalten',
  'game.describe.gunManhandleNotMoved':
    '{gun} per Manhandling Richtung {hex}: DR {dr} gegen M{m} — nicht bewegt',
  'game.describe.exitedPrisonerDouble':
    '{unit}, als Gefangener ausgetreten, zählt am Ende erneut ({vp} VP, A26.23)',
  'game.describe.exitedPrisoner':
    '{unit} verlässt die Karte als Gefangener von {guard} ({vp} Exit-VP für den Fänger, am Ende doppelt, A26.23)',
  'game.describe.exited': '{unit} verlässt die Karte',
  'game.describe.exitedVp': '{unit} verlässt die Karte ({vp} VP)',
  'game.describe.usmcDeployPassed':
    'NTC {unit} zum Aufteilen: DR {dr} gegen {morale} — bestanden: zwei {halves}',
  'game.describe.usmcDeployPassedHalfSquads':
    'NTC {unit} zum Aufteilen: DR {dr} gegen {morale} — bestanden: zwei Half-Squads',
  'game.describe.usmcDeployFailed':
    'NTC {unit} zum Aufteilen: DR {dr} gegen {morale} — nicht bestanden (SK4 8.4)',
  'game.describe.deployPassed':
    '{unit} teilt sich unter {leader} auf: NTC {dr} gegen {morale} — bestanden: zwei {halves} (ASLRB A1.31)',
  'game.describe.deployFailed':
    '{unit} teilt sich unter {leader} auf: NTC {dr} gegen {morale} — nicht bestanden: {squad} und {leader} handeln in dieser RPh nicht mehr (ASLRB A1.31)',
  'game.describe.deployOffboardPassed':
    '{unit} (außerhalb der Karte) teilt sich unter {leader} auf: NTC {dr} gegen {morale} — bestanden: zwei {halves} (ASLRB A1.31)',
  'game.describe.deployOffboardFailed':
    '{unit} (außerhalb der Karte) teilt sich unter {leader} auf: NTC {dr} gegen {morale} — nicht bestanden: {squad} und {leader} handeln in dieser RPh nicht mehr (ASLRB A1.31)',
  'game.describe.deployNoLeaderPassed':
    '{unit} teilt sich ohne Leader auf: NTC {dr} gegen {morale} — bestanden: zwei {halves} (ASLRB A1.31 EXC)',
  'game.describe.deployNoLeaderFailed':
    '{unit} teilt sich ohne Leader auf: NTC {dr} gegen {morale} — nicht bestanden: {squad} handelt in dieser RPh nicht mehr (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderPassed':
    '{unit} (außerhalb der Karte) teilt sich ohne Leader auf: NTC {dr} gegen {morale} — bestanden: zwei {halves} (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderFailed':
    '{unit} (außerhalb der Karte) teilt sich ohne Leader auf: NTC {dr} gegen {morale} — nicht bestanden: {squad} handelt in dieser RPh nicht mehr (ASLRB A1.31 EXC)',
  'game.describe.deployHalfSquads': 'Half-Squads',
  'game.describe.deployTheSquad': 'der Squad',
  'game.describe.moveMinimum': {
    one: '{units} macht eine Minimalbewegung nach {hex} ({cost} MF): pinned und CX, sobald das First Fire darauf vorbei ist (ASLRB A4.134)',
    other:
      '{units} machen eine Minimalbewegung nach {hex} ({cost} MF): pinned und CX, sobald das First Fire darauf vorbei ist (ASLRB A4.134)',
  },
  'game.describe.moveDoubleTime': '{units}: Double Time (+1 MF): CX (ASLRB A4.5)',
  'game.describe.moveDashBypass': {
    one: '{units} macht einen Dash von {from} im Bypass um {road} (entlang seiner Hexseiten mit {along}) nach {to} (ASLRB A4.63, A4.3)',
    other:
      '{units} machen einen Dash von {from} im Bypass um {road} (entlang seiner Hexseiten mit {along}) nach {to} (ASLRB A4.63, A4.3)',
  },
  'game.describe.moveDash': {
    one: '{units} macht einen Dash von {from} über {road} nach {to} (ASLRB A4.63)',
    other: '{units} machen einen Dash von {from} über {road} nach {to} (ASLRB A4.63)',
  },
  'game.describe.ovrNtcPasses': 'OVR-NTC {unit}: {dr} gegen {morale} — bestanden (ASLRB A4.15)',
  'game.describe.ovrNtcFails':
    'OVR-NTC {unit}: {dr} gegen {morale} — nicht bestanden: keine weitere Bewegung oder Aktion in dieser Phase (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderPasses':
    'OVR-NTC {unit} (für seinen Stapel): {dr} gegen {morale} — bestanden (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderFails':
    'OVR-NTC {unit} (für seinen Stapel): {dr} gegen {morale} — nicht bestanden: keine weitere Bewegung oder Aktion in dieser Phase (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrAnswerStays': '{smc} bleibt, um gegen den Overrun zu kämpfen (ASLRB A4.151)',
  'game.describe.ovrAnswerSlips': '{smc} weicht dem Overrun aus (ASLRB A4.151)',
  'game.describe.ovrSlipped':
    '{smc} weicht nach {hex} aus, ohne beschossen zu werden (ASLRB A4.151)',
  'game.describe.tpbfMandatory': 'Pflicht-TPBF in {hex}: {units} (ASLRB A8.312)',
  'game.describe.ovrCcEliminatedGoOn':
    'CC in der MPh in {hex}: {smc} ist eliminiert; {units} dürfen mit den restlichen MF weiterziehen (ASLRB A4.152)',
  'game.describe.ovrCcEliminated':
    'CC in der MPh in {hex}: {smc} ist eliminiert; niemand zieht weiter (ASLRB A4.152)',
  'game.describe.ovrCcCapturedGoOn':
    'CC in der MPh in {hex}: {smc} ist gefangen; {units} dürfen mit den restlichen MF weiterziehen (ASLRB A4.152)',
  'game.describe.ovrCcCaptured':
    'CC in der MPh in {hex}: {smc} ist gefangen; niemand zieht weiter (ASLRB A4.152)',
  'game.describe.ovrCcMelee':
    'CC in der MPh in {hex}: {smc} überlebt: Handgemenge, erneut CC in der CCPh (ASLRB A4.152)',
  'game.describe.ovrCcSurvives': 'CC in der MPh in {hex}: {smc} überlebt (ASLRB A4.152)',
  'game.describe.recombined':
    'zwei {halves} vereinigen sich unter {leader} zu {squad}: kein Verlust (ASLRB A1.32)',
  'game.describe.recombinedHalfSquads':
    'zwei Half-Squads vereinigen sich unter {leader} zu {squad}: kein Verlust (ASLRB A1.32)',
  'game.describe.recombinedNoLeader':
    'zwei {halves} vereinigen sich ohne nötigen Leader zu {squad}: kein Verlust (ASLRB A1.32 EXC)',
  'game.describe.recombinedHalfSquadsNoLeader':
    'zwei Half-Squads vereinigen sich ohne nötigen Leader zu {squad}: kein Verlust (ASLRB A1.32 EXC)',
  'game.describe.usmcRecombined':
    '{squad}: zwei Half-Squads vereinigen sich unter {leader} (SK4 8.4.1)',
  'game.describe.banzaiDeclaredVehicle':
    'Banzai! {leader} stürmt allein mit seiner DC auf {vehicle} in {hex} los (SSR 2: in dessen Hexfeld nach dem Defensive First Fire ein CC-Angriff mit CCV 5, -3)',
  'game.describe.banzaiDeclared':
    'Banzai! {leader} führt {units} auf {hex} (SK4 8.1.8.6: 8 MF, +1 Moral, ein Hexfeld pro Impuls)',
  'game.describe.banzaiStep': '{unit} stürmt {from} → {to} ({cost} MF, Impuls {impulse})',
  'game.describe.banzaiImpulseOver':
    'Impuls {impulse} vorbei: jeder Banzai-Einheit werden {mf} MF angerechnet; der Verteidiger darf auf jedes Banzai-Hexfeld feuern',
  'game.describe.banzaiImpulse':
    'Banzai-Impuls {impulse}: {units} bewegen sich je ein Hexfeld, dann darf der Verteidiger feuern (SK4 8.1.8.6)',
  'game.describe.banzaiOut': '{unit} verlässt den Banzai-Angriff: {why}',
  'game.describe.banzaiTpbf':
    '{firers} müssen Triple Point Blank auf {unit} feuern, die {hex} betritt (SK4 8.1.8.7)',
  'game.describe.banzaiEnded': 'Der Banzai-Angriff ist vorbei',
  'game.describe.humanWaveDeclared':
    'Menschenwelle! {leader} führt {units} von {hexes} auf {hex} (ASLRB A25.23: 8 MF, +1 Moral, nachlässig, eine Location pro Impuls)',
  'game.describe.humanWaveImpulse':
    'Menschenwellen-Impuls {impulse}: {units} handeln je einmal, dann darf der Verteidiger auf jede Location feuern (ASLRB D14.31, D14.32)',
  'game.describe.humanWaveImpulseOver':
    'Impuls {impulse} vorbei: jeder HW-Einheit werden {mf} MF angerechnet (ASLRB D14.31)',
  'game.describe.humanWaveStepWire':
    '{unit} versucht, in {to} unter den Stacheldraht zu gelangen (Impuls {impulse})',
  'game.describe.humanWaveStepWireOnly':
    '{unit} versucht, in {to} unter den Stacheldraht zu gelangen (Impuls {impulse}, einzige Option)',
  'game.describe.humanWaveStepAbove':
    '{unit} klettert in {to} aus der Verschanzung (Impuls {impulse})',
  'game.describe.humanWaveStepAboveOnly':
    '{unit} klettert in {to} aus der Verschanzung (Impuls {impulse}, einzige Option)',
  'game.describe.humanWaveStepBelow':
    '{unit} geht in {to} unter die Verschanzung (Impuls {impulse})',
  'game.describe.humanWaveStepBelowOnly':
    '{unit} geht in {to} unter die Verschanzung (Impuls {impulse}, einzige Option)',
  'game.describe.humanWaveStepSurge': '{unit} brandet {from} → {to} ({cost} MF, Impuls {impulse})',
  'game.describe.humanWaveStepSurgeOnly':
    '{unit} brandet {from} → {to} ({cost} MF, Impuls {impulse}, einzige Option)',
  'game.describe.humanWaveStepSurgeForced':
    '{unit} brandet {from} → {to} ({cost} MF, Impuls {impulse}, zum Feind gezwungen (ASLRB A25.233))',
  'game.describe.humanWaveStepSurgeOnlyForced':
    '{unit} brandet {from} → {to} ({cost} MF, Impuls {impulse}, einzige Option, zum Feind gezwungen (ASLRB A25.233))',
  'game.describe.humanWaveStays': '{unit} bleibt, wo sie ist (ASLRB A25.2322): {why}',
  'game.describe.humanWaveOut': '{unit} ist keine HW-Einheit mehr: {why} (ASLRB A25.234)',
  'game.describe.humanWaveMinimumMove':
    '{unit}, verwundet, verbrauchte seinen letzten MF als Minimalbewegung: pinned und CX (ASLRB A25.232, A4.134)',
  'game.describe.humanWavePtcExempt':
    '{unit} legt keinen PTC ab: eine HW-Einheit ist von Pin-Ergebnissen ausgenommen (ASLRB A25.23)',
  'game.describe.humanWaveEnded': 'Die Menschenwelle ist vorbei: {why}',
  'game.describe.jaStepReduced': 'Stufenreduzierung (SK4 8.1.2): {unit} wird zu {to}',
  'game.describe.jaStepReducedBroken':
    'Stufenreduzierung (SK4 8.1.2): {unit} wird zu {to}, gebrochen',
  'game.describe.jaLeaderPtc': 'PTC {unit}: ein japanischer Leader legt keinen PTC ab (SK4 8.1.7)',
  'game.describe.jaLeaderDies': '{unit} stirbt an seiner Verwundung, statt zu brechen (SK4 8.1.7)',
  'game.describe.jaLeaderWounded': '{unit} wird verwundet, statt zu brechen (SK4 8.1.7)',
  'game.describe.jaHandToHand':
    'Nahkampf Mann gegen Mann in {hex} (SK4 8.1.8.4): Vernichtungszahlen um zwei höher, -1 für jeden japanischen Angriff',
  'game.describe.concealedWhySetup': 'ein Verdeckungsmarker laut OB',
  'game.describe.concealedWhySetupUnseen': 'keine feindliche Einheit kann sie sehen',
  'game.describe.concealedWhyReinforcement': 'eintreffende Verstärkungen verdeckt aufgestellt',
  'game.describe.concealedWhyEndOfTurn':
    'am Ende des Spielerzugs außerhalb der LOS jedes ungebrochenen Feindes in Verdeckungsgelände',
  'game.describe.concealedWhyHip': 'eine verborgene Einheit verdeckt auf den Spielplan gesetzt',
  'game.describe.concealedWhyHipAct':
    'eine verborgene Einheit unter einem "?" auf den Spielplan gesetzt, um zu handeln (ASLRB A12.31, A12.14)',
  'game.describe.concealedWhyComeOut':
    'eine verborgene Einheit kam unter einem "?" hervor (ASLRB A12.31)',
  'game.describe.concealed': '{units} verdeckt: {why}',
  'game.describe.concealedIn': '{units} in {hex} verdeckt: {why}',
  'game.describe.concealmentCounter': 'Ein Verdeckungsmarker {side}',
  'game.describe.concealmentCounterIn': 'Ein Verdeckungsmarker {side} in {hex}',
  'game.describe.concealLostWhyCcReaction':
    'durch CC Reaction Fire in der LOS eines Feindes in Good Order angegriffen (ASLRB A12.141, D7.21)',
  'game.describe.concealLostWhySniper':
    'durch einen Scharfschützen-dr in der LOS eines Feindes in Good Order angegriffen (ASLRB A12.121, Case A/E; A14.3)',
  'game.describe.concealLostWhyDetected': 'durch Entdeckung aufgedeckt (ASLRB A12.15)',
  'game.describe.concealLostWhySetupUnseen': 'außer Sicht aufgestellt',
  'game.describe.concealLostWhyEndOfTurn': 'am Ende ihres Spielerzugs außer Sicht',
  'game.describe.concealLostWhyFire': 'feuerte in der LOS eines Feindes in Good Order',
  'game.describe.concealLostWhyRcl':
    'feuerte ein rückstoßfreies Geschütz in der LOS eines Feindes in Good Order, auf jede Entfernung (ASLRB C12.22)',
  'game.describe.concealLostWhyHit': 'ein Angriff hatte ein Ergebnis gegen sie',
  'game.describe.concealLostWhySmoke': 'versuchte Smoke',
  'game.describe.concealLostWhyDc': 'versuchte eine DC-Platzierung',
  'game.describe.concealLostWhyDcThrow':
    'warf eine DC in der LOS eines Feindes in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyDcSet':
    'legte eine DC in der LOS eines Feindes in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMoved': 'bewegte sich ohne Assault Move in feindlicher LOS',
  'game.describe.concealLostWhyOpen': 'in Open Ground in feindlicher LOS',
  'game.describe.concealLostWhyEntered':
    'eine feindliche Einheit versuchte, ihr Hexfeld zu betreten',
  'game.describe.concealLostWhyEntering':
    'versuchte, ein Hexfeld mit einem verdeckten oder verborgenen Feind zu betreten ({rule})',
  'game.describe.concealLostWhyCa': 'änderte das Schussfeld ihrer Gun oder ihres Fahrzeugs',
  'game.describe.concealLostWhyTransfer': 'nahm eine Waffe',
  'game.describe.concealLostWhyDeploy': 'teilte sich auf',
  'game.describe.concealLostWhyRecombine': 'vereinigte sich',
  'game.describe.concealLostWhyLeadership': 'nutzte ihren Leader-Modifikator',
  'game.describe.concealLostWhyBroken': 'brach',
  'game.describe.concealLostWhyWounded': 'wurde verwundet',
  'game.describe.concealLostWhyReduced': 'erlitt Verlustreduzierung (ASLRB A12.14)',
  'game.describe.concealLostWhyVoluntary': 'legte sie ab',
  'game.describe.concealLostWhyCc': 'trat in den Nahkampf ein',
  'game.describe.concealLostWhyMelee':
    'beendete die CCPh mit einem ungebrochenen Feind in ihrem Hexfeld',
  'game.describe.concealLostWhySearched':
    'in einer erfolgreich durchsuchten Location (ASLRB A12.152, Case A/F)',
  'game.describe.concealLostWhySearch':
    'durchsuchte in der LOS eines Feindes in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMopUp':
    'erklärte Säubern in der LOS eines Feindes in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyBerserk':
    'wurde Berserk in der LOS eines Feindes in Good Order (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyOverstacked':
    'überstapelt in der LOS eines Feindes in Good Order (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyCaptured': 'gefangen genommen (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyIfe':
    'ihre Gun nutzte IFE in der LOS eines Feindes in Good Order (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyRange0':
    'ihre Gun feuerte auf Entfernung null in der LOS eines Feindes in Good Order (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyOpportunity':
    'für Gelegenheitsfeuer bestimmt in der LOS eines Feindes in Good Order (ASLRB A12.14)',
  'game.describe.concealLostWhyTc':
    'legte einen Task Check in der LOS eines Feindes in Good Order ab (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyLltc':
    'legte einen Leader-Verlust-Test in der LOS eines Feindes in Good Order ab (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyEntrench':
    'versuchte, sich in der LOS eines Feindes in Good Order einzugraben (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyKindle':
    'versuchte, in der LOS eines Feindes in Good Order ein Feuer zu legen (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyPf':
    'legte einen PF-Test in der LOS eines Feindes in Good Order ab (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMol':
    'legte einen MOL-Test in der LOS eines Feindes in Good Order ab (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyClearance':
    'unternahm einen Räumungsversuch in der LOS eines Feindes in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhySniperCheck':
    'legte einen Scharfschützen-Test in der LOS eines Feindes in Good Order ab (ASLRB A12.141, Case C; A14.4)',
  'game.describe.concealLostWhyCaseH':
    'außerhalb von Verdeckungsgelände in der LOS eines Feindes in Good Order (ASLRB A12.2, Case H)',
  'game.describe.concealLostWhyMotion':
    'in Motion in der LOS eines Feindes in Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyVehicleHit':
    'ein Fahrzeug, von Ordnance getroffen in der LOS eines Feindes in Good Order (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhyImmobilized':
    'durch A-T-Minen Immobilized in der LOS eines Feindes in Good Order (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhySmokeDispenser':
    'setzte ihren Smoke Dispenser in der LOS eines Feindes in Good Order ein (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyWpNmc':
    'legte einen WP-NMC in der LOS eines Feindes in Good Order ab (ASLRB A24.31, A12.14, Case A/E)',
  'game.describe.concealLostWhyWreck': 'zerstört: ein Wrack hat keine Besatzung (ASLRB A12.1)',
  'game.describe.concealLostWhyPushed':
    'schob ihre Gun in der LOS eines Feindes in Good Order (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyVehicleMoved':
    'verbrauchte MP in der LOS eines Feindes in Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealmentLost': 'Verdeckung verloren: {units} ({why})',
  'game.describe.concealmentLostIn': 'Verdeckung verloren: {units} in {hex} ({why})',
  'game.describe.dummyWhySearched':
    'in einer erfolgreich durchsuchten Location (ASLRB A12.152, Case A/F)',
  'game.describe.dummyWhyMoppedUp': 'in einem gesäuberten Gebäude (ASLRB A12.153, Case A/F)',
  'game.describe.dummyWhyDetected': 'nichts Echtes dort aufzudecken (ASLRB A12.15)',
  'game.describe.dummyWhyDetection':
    'das sich bewegende "?" konnte keine echte Einheit zeigen (ASLRB A12.15)',
  'game.describe.dummyWhyAttacked':
    'ein PTC oder schlimmer in der LOS eines Feindes in Good Order (ASLRB A12.14, Case A)',
  'game.describe.dummyWhyChecks': 'einen Test gegen Moral 7 nicht bestanden (ASLRB A12.14)',
  'game.describe.dummyWhyWp':
    'ein WP-NMC in der LOS eines Feindes in Good Order (ASLRB A24.31, A12.14, Case A)',
  'game.describe.dummyWhyBypass':
    'eine feindliche Einheit beendete dort ihre MPh im Bypass (ASLRB A12.151)',
  'game.describe.dummyWhyMines':
    'es konnte dem Minenfeld keine echte Einheit zeigen (ASLRB A12.11)',
  'game.describe.dummyWhyOpen':
    'bewegte sich in Open Ground in der LOS eines Feindes in Good Order (ASLRB A12.11)',
  'game.describe.dummyWhyMoved':
    'Bewegung ohne Assault Move in der LOS eines Feindes in Good Order (ASLRB A12.11)',
  'game.describe.dummyWhyNotEntered': 'es trat bis zum Ende der APh nicht ein (ASLRB A12.11)',
  'game.describe.dummyWhyVoluntary': 'sein Besitzer entfernte es (ASLRB A12.14)',
  'game.describe.dummyWhyPaatc': 'PAATC nicht bestanden (ASLRB A12.41)',
  'game.describe.dummyWhyCc': 'Attrappen werden vor der CC-Bestimmung entfernt (ASLRB A11.19)',
  'game.describe.dummyWhyVehicleMoved':
    'verbrauchte als das Fahrzeug, das es vorgibt zu sein, MP in der LOS eines Feindes in Good Order (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyCaseH':
    'gibt sich als Fahrzeug aus, außerhalb von Verdeckungsgelände in der LOS eines Feindes in Good Order (ASLRB A12.11, A12.2, Case H)',
  'game.describe.dummyWhyMotion':
    'gibt sich als Fahrzeug in Motion aus, in der LOS eines Feindes in Good Order (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyStrip':
    'eine verdeckte feindliche Einheit wurde gezeigt, um es zu erzwingen (ASLRB A12.14)',
  'game.describe.dummyWhyHit':
    'ein 5/8"-Attrappenstapel, von Ordnance getroffen (Q&A zu ASLRB A12.11 & D4.2)',
  'game.describe.dummyWhyHindrance':
    'seine AFV-Hindrance hätte einen Angriff verändert, und es konnte kein AFV zeigen (ASLRB D9.4)',
  'game.describe.dummyWhyVolBreak':
    'eine ADJACENT feindliche Einheit erklärte seinetwegen freiwilliges Brechen, und es verbarg keine Einheit (ASLRB A10.41, A12.11)',
  'game.describe.dummyRemovedBeneath':
    '{hex}: {n} Attrappen-"?" unter dem "?" über echten Einheiten entfernt: {why}',
  'game.describe.dummyRemovedBeneathThe':
    '{hex}: das Attrappen-"?" unter dem "?" über echten Einheiten entfernt: {why}',
  'game.describe.dummyRemovedCount': {
    one: '{hex}: {count} Attrappen-"?" entfernt: {why}',
    other: '{hex}: {count} Attrappen-"?" (ein Attrappenstapel) entfernt: {why}',
  },
  'game.describe.dummyRemovedStack': '{hex}: Attrappen-"?" (ein Attrappenstapel) entfernt: {why}',
  'game.describe.ftUnseenHidden':
    '{ft} greift jedes verborgene Fahrzeug in {hex} an: ein To-Kill-DR, ob eines da ist oder nicht (+2 Case K; ASLRB A22.34, C7.344)',
  'game.describe.ftUnseenCz':
    '{ft} bestimmt das 5/8"-"?" in {hex} vorab als AFV (+2 Case K; ASLRB A22.34, C7.344)',
  'game.describe.czNoVehicle':
    'Der Treffer auf das 5/8"-"?" in {hex} trifft kein Fahrzeug: es ist keines da (ASLRB C3.31)',
  'game.describe.czShownWhyStrip': 'um ein feindliches "?" zu entfernen (ASLRB A12.14)',
  'game.describe.czShownWhyWa': 'um den Wall Advantage zu behalten (ASLRB B9.324)',
  'game.describe.czShownWhyMines': 'einem Minenfeld, das es betritt (ASLRB A12.11)',
  'game.describe.czShownWhyCc': 'seinen Stärkefaktor im Nahkampf (ASLRB A11.19)',
  'game.describe.czShownWhyForceOut':
    'um eine verborgene feindliche Gun oder ein verdecktes Fahrzeug herauszuzwingen (ASLRB A12.14, A12.34, A12.2)',
  'game.describe.czShownWhyPaatc':
    'ein Fahrzeug betritt die Location eines verdeckten Feindes, vor dem dadurch fälligen PAATC (ASLRB A12.41, A12.15)',
  'game.describe.czShownWhyHindrance':
    'seine AFV-Hindrance verändert einen Angriff: kein Attrappenstapel (ASLRB D9.4)',
  'game.describe.czShownWhyDemanded': 'eine Nicht-Attrappe verlangt, ASLRB A12.15',
  'game.describe.czShownKeeps': 'Ein "?" in {hex} zeigt {unit} und behält sein "?" ({why})',
  'game.describe.searchCzStack': 'Ein "?"-Stapel {side}',
  'game.describe.searchEvery':
    '{who} in {hex} durchsucht (1 MF): Such-dr {dr}, drm {drm}, End {final}: alle erreichbaren Hexfelder durchsucht; TI bis zum Ende des Spielerzugs (ASLRB A12.152)',
  'game.describe.searchOwn':
    '{who} in {hex} durchsucht (1 MF): Such-dr {dr}, drm {drm}, End {final}: nur das eigene Hexfeld durchsucht; TI bis zum Ende des Spielerzugs (ASLRB A12.152)',
  'game.describe.searchLeftOut': {
    one: '{who} in {hex} durchsucht (1 MF): Such-dr {dr}, drm {drm}, End {final}: {count} Hexfeld ausgelassen; TI bis zum Ende des Spielerzugs (ASLRB A12.152)',
    other:
      '{who} in {hex} durchsucht (1 MF): Such-dr {dr}, drm {drm}, End {final}: {count} Hexfelder ausgelassen; TI bis zum Ende des Spielerzugs (ASLRB A12.152)',
  },
  'game.describe.searchHexes': 'Durchsucht: {searched} (ASLRB A12.152)',
  'game.describe.searchHexesLeftOut': 'Durchsucht: {searched}; ausgelassen: {left} (ASLRB A12.152)',
  'game.describe.dummiesRemoved': '{n} Attrappen-"?" entfernt',
  'game.describe.searchFoundHidden':
    'ein verborgener {unit}, unter ein "?" gesetzt und aufgedeckt (A12.31, Case A/F)',
  'game.describe.searchFoundHiddenLevel':
    'ein verborgener {unit} auf Ebene {level}, unter ein "?" gesetzt und aufgedeckt (A12.31, Case A/F)',
  'game.describe.searchFoundUnitLevel': '{unit} (Ebene {level})',
  'game.describe.searchFoundLose': {
    one: '{units} verliert "?" (Case A/F)',
    other: '{units} verlieren "?" (Case A/F)',
  },
  'game.describe.searchFoundMines': 'ein Minenfeld: sein Vorhandensein, Stärke unbekannt (B28.48)',
  'game.describe.searchFoundDummyMines': 'ein Attrappen-Minenfeld, entfernt (B28.47)',
  'game.describe.searchFoundFort': 'eine verborgene Befestigung aufgedeckt: {fort} (A12.33)',
  'game.describe.searchFoundFortifiedLevel': 'Ebene {level} ist eine befestigte Location (B23.911)',
  'game.describe.searchFoundFortifiedGround':
    'die Bodenebene ist eine befestigte Location (B23.911)',
  'game.describe.searchFoundSetDc': 'eine verborgene gelegte DC aufgedeckt (A23.72)',
  'game.describe.searchFoundSetDcLevel':
    'eine verborgene gelegte DC auf Ebene {level} aufgedeckt (A23.72)',
  'game.describe.searchFound': '{hex}: {found}',
  'game.describe.searchFoundNothing': '{hex}: nichts gefunden',
  'game.describe.searchCasualtyReduction': 'Verlustreduzierung für {victims}',
  'game.describe.searchCasualty':
    'Durchsuchungsverlust-dr {side} {dr}, drm {drm}, End {final}: {result} (ASLRB A12.154)',
  'game.describe.searchCasualtyUndecided':
    'Durchsuchungsverlust-dr {side} {dr} (drm nicht gezeigt: er hat nicht entschieden): {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualty':
    'Säuberungsverlust-dr {side} {dr}, drm {drm}, End {final}: {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualtyUndecided':
    'Säuberungsverlust-dr {side} {dr} (drm nicht gezeigt: er hat nicht entschieden): {result} (ASLRB A12.154)',
  'game.describe.mopUp': {
    one: '{units} säubert {building}: TI bis zum Ende des Spielerzugs (ASLRB A12.153)',
    other: '{units} säubern {building}: TI bis zum Ende des Spielerzugs (ASLRB A12.153)',
  },
  'game.describe.mopUpPlaced': 'verborgene Einheiten unter ein "?" gesetzt in {hexes}',
  'game.describe.mopUpSecured':
    'gesichert: Kontrolle {side} über das Gebäude und alle seine Locations',
  'game.describe.mopUpFortified': '{hex} ist eine befestigte Location (B23.911)',
  'game.describe.mopUpSurrender': {
    one: '{count} gebrochene Einheit ergibt sich',
    other: '{count} gebrochene Einheiten ergeben sich',
  },
  'game.describe.mopUpNotSecured': 'nicht gesichert: eine verdeckte Einheit bleibt',
  'game.describe.mopUpResult': '{results} (ASLRB A12.153)',
  'game.describe.mopUpNoGuard':
    '{unit} kann sich nicht ergeben: keine Einheit im Gebäude hat Platz, um sie zu bewachen (ASLRB A20.51)',
  'game.describe.czOvr':
    'Die Entdeckung deckte in {hex} nur {smc} auf: der ANGREIFER versucht einen Infanterie-OVR, und jede andere echte Einheit dort muss aufgedeckt werden (ASLRB A12.15, A4.15)',
  'game.describe.bounceDetected':
    '{units} durch Entdeckung von {hex} zurückgewiesen: verliert ihr "?" und beendet ihre MPh, wo sie steht, die MF dort verbraucht (ASLRB A12.15)',
  'game.describe.bounceConcealed':
    '{units} vor {hex} gestoppt: es enthielt nur einen verdeckten Stapel (SK4 8.3.2), die MF werden an Ort und Stelle verbraucht',
  'game.describe.hutWhyKia': 'ein KIA-Ergebnis darin',
  'game.describe.hutWhyAfvEntered': '{afv} fuhr hinein',
  'game.describe.hutWhyAfvLeft': '{afv} fuhr hinaus',
  'game.describe.hutWhyAfvTurned': '{afv} drehte darin',
  'game.describe.hutCollapsed': 'Die Hütte in {hex} stürzt ein ({why}): ab jetzt kein TEM',
  'game.describe.hutPtcPinned': '{unit} PTC gegen 8: DR {dr} → pinned',
  'game.describe.hutPtcPasses': '{unit} PTC gegen 8: DR {dr} → bestanden',
  'game.describe.bambooEntered':
    '{units} in den Bambus von {hex}: alle MF verbraucht (+1 für Defensive First Fire); CX und pinned, sobald das Feuer vorbei ist',
  'game.describe.hipWhyFire': 'sie feuerte',
  'game.describe.hipWhyCa': 'sie änderte ihr Schussfeld',
  'game.describe.hipWhyMoved': 'sie bewegte sich',
  'game.describe.hipWhySeen':
    'ein Feind in Good Order innerhalb von 16 Hexfeldern hat LOS zu ihr in Open Ground',
  'game.describe.hipWhyEntered': 'eine feindliche Einheit versuchte, ihr Hexfeld zu betreten',
  'game.describe.hipWhyHit': 'ein Angriff wirkte sich auf sie aus',
  'game.describe.hipWhyAdvanced': 'eine feindliche Einheit rückte in ihr Hexfeld vor',
  'game.describe.hipWhyManhandle': 'es wurde per Manhandling bewegt',
  'game.describe.hipWhyBerserk':
    'sie wurde Berserk in der LOS eines Feindes in Good Order (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyOverstacked':
    'sie ist überstapelt in der LOS eines Feindes in Good Order (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyVoluntary':
    'aufgedeckt statt den PAATC abzulegen, den ein in ihre Location einfahrendes feindliches Fahrzeug verlangt (ASLRB A12.41, A12.3)',
  'game.describe.hipWhyPaatc':
    'bestand den PAATC nicht, den ein in ihre Location einfahrendes feindliches Fahrzeug verlangt, und ist pinned (ASLRB A12.41, A12.3)',
  'game.describe.hipWhySearch': 'durch Durchsuchen gefunden (ASLRB A12.152)',
  'game.describe.hipWhyWpNmc': 'WP wurde in ihrer Location platziert (ASLRB A24.31, A12.3)',
  'game.describe.hipWhyCaseH':
    'auf der Straße außerhalb von Verdeckungsgelände in der LOS eines Feindes in Good Order (ASLRB A12.2, A12.3, Case H)',
  'game.describe.hipCzPlaced':
    'Ein "?" wird in {hex} platziert: eine verborgene Einheit dort außerhalb von Verdeckungsgelände ist in der LOS einer feindlichen Bodeneinheit in Good Order (ASLRB A12.34)',
  'game.describe.hipBeneathCz':
    'Verborgene {unit} in {hex} geht unter ein "?": außerhalb von Verdeckungsgelände ist sie in der LOS einer feindlichen Bodeneinheit in Good Order (ASLRB A12.34)',
  'game.describe.hipRevealed': 'Verborgene {unit} in {hex} aufgedeckt: {why}',
  'game.describe.c1obaContact': '{battery}: {what}-DR {dr}{drm}, benötigt ≤ {need}: {result}',
  'game.describe.c1obaContactBy':
    '{battery}: {by} würfelt {what}-DR {dr}{drm}, benötigt ≤ {need}: {result}',
  'game.describe.c1obaContactAuto':
    '{battery}: der Offboard-Beobachter stellt Kontakt her (automatisch, C1.63)',
  'game.describe.c1obaWhatContact': 'Funkkontakt',
  'game.describe.c1obaWhatMaintenance': 'Aufrechterhaltung',
  'game.describe.c1obaWhatPhone': 'Feldtelefonkontakt',
  'game.describe.c1obaMade': 'Kontakt',
  'game.describe.c1obaMaintained': 'Kontakt aufrechterhalten',
  'game.describe.c1obaFailed': 'kein Kontakt',
  'game.describe.c1obaBroke': 'Original-12: das Funkgerät fällt aus (C1.22)',
  'game.describe.c1obaPhoneBroke': 'Original-12: das Feldtelefon wird eliminiert (C1.23)',
  'game.describe.c1obaDrawBlack':
    '{battery}: Batteriezugangs-Chit gezogen: schwarz, Zugang (C1.21)',
  'game.describe.c1obaDrawRed': '{battery}: Batteriezugangs-Chit gezogen: rot, kein Zugang (C1.21)',
  'game.describe.c1obaDrawLost':
    '{battery}: zweiter roter Chit gezogen: Batteriezugang für das Szenario verloren (C1.21)',
  'game.describe.c1obaDrawExtra':
    '{battery}: zusätzlicher Chit gezogen ({chit}) und zurück in den Stapel gemischt (C1.21, C1.211)',
  'game.describe.c1obaChitBlack': 'schwarz',
  'game.describe.c1obaChitRed': 'rot',
  'game.describe.c1obaLostVoluntary':
    '{battery}: Kontakt freiwillig aufgegeben ({why}): Batteriezugang verloren (C1.22)',
  'game.describe.c1obaLostInvoluntary':
    '{battery}: Kontakt verloren ({why}); Batteriezugang bleibt (C1.22)',
  'game.describe.c1obaWhyNoRoll': 'zu Beginn der Phase nicht gewürfelt',
  'game.describe.c1obaWhyRout': 'der Beobachter begleitete eine Flucht, A10.711',
  'game.describe.c1obaWhyGone': 'der Beobachter ist weg',
  'game.describe.c1obaWhyNotGoodOrder': 'der Beobachter ist nicht mehr in Good Order, C1.61',
  'game.describe.c1obaWhyRadio': 'der Beobachter hat kein funktionierendes Funkgerät',
  'game.describe.c1obaLineCut':
    '{battery}: die Feldtelefonleitung ist gekappt und das Telefon entfernt (C1.23)',
  'game.describe.e12CreepBlack':
    '{battery}: der Zugangszug der Feuerwalze ist schwarz: sie beginnt mit dem ersten Spielzug (E12.72)',
  'game.describe.e12CreepTiming':
    '{battery}: der Zugangszug der Feuerwalze ist rot; Timing-dr {dr}: {n} Spielzug/Spielzüge vor Spielbeginn (E12.72)',
  'game.describe.e12CreepExchanged':
    '{battery}: die Spielzüge vor Spielbeginn sind vorbei, der rote Chit wird gegen einen schwarzen getauscht (E12.72)',
  'game.describe.e12CreepPreGame': '{battery}: Spielzug {n} vor Spielbeginn, {phase} (E12.72)',
  'game.describe.e12CreepLiftTurns':
    '{battery}: die Feuerwalze wird aufgehoben, ihre {n} Spielzüge sind verbraucht (E12.76)',
  'game.describe.e12CreepLiftNone':
    '{battery}: die Feuerwalze wird aufgehoben: kein Hexfeld näher an ihrem Zielhexfeld zum Korrigieren (E12.76)',
  'game.describe.e1IrUsageOk': '{weapon}: IR-Nutzungs-dr {dr}: geschafft (E1.931)',
  'game.describe.e1IrUsageFail': '{weapon}: IR-Nutzungs-dr {dr}: misslungen, kein IR (E1.931)',
  'game.describe.e1IrMalf': '{weapon}: IR-To-Hit-DR {dr} ≥ B{b}: fällt aus, kein IR (E1.932)',
  'game.describe.e1IrFired': {
    one: '{weapon}: IR nach Methode {method} auf {from}; DR {white}+{coloured}: {count} Hexfeld nach {hex} (E1.932)',
    other:
      '{weapon}: IR nach Methode {method} auf {from}; DR {white}+{coloured}: {count} Hexfelder nach {hex} (E1.932)',
  },
  'game.describe.e1IrDone':
    '{battery}: IR-Feuerauftrag abgeschlossen; {n} schwarze(r) Chit(s) zurück im Stapel (E1.931)',
  'game.describe.e1Gunflash': 'Mündungsfeuer in {hexes} (E1.8)',
  'game.describe.e1ClearedFlash':
    'Ende der AFPh: die Mündungsfeuer-Marker von First und Final Fire kommen weg (E1.8)',
  'game.describe.e1ClearedTurn':
    'Ein neuer Spielerzug: Mündungsfeuer- und IR-Marker kommen weg (E1.8, E1.923)',
  'game.describe.e7Sighted':
    '{battery}: Beobachtungsflugzeug über {edge}: Sichtungs-TC-DR {dr}{drm} = {final}: Ziel bei {hex} gesichtet (E7.61)',
  'game.describe.e7NotSighted':
    '{battery}: Beobachtungsflugzeug über {edge}: Sichtungs-TC-DR {dr}{drm} = {final}: kein Ziel bei {hex} gesichtet (E7.61)',
  'game.describe.e7MistakeTail': '; ein Fehlangriff (E7.62)',
  'game.describe.e7RecallTail': '; das Flugzeug wird am Ende der Phase zurückgerufen (E7.31)',
  'game.describe.e7EdgeOwn':
    '{battery}: das Beobachtungsflugzeug beobachtet jetzt von {hex} aus (E7.61)',
  'game.describe.e7Edge':
    '{battery}: die Seite {side} bewegt das Beobachtungsflugzeug für ihren Fehlangriff nach {hex} (E7.62)',
  'game.describe.e7Recall': '{battery}: das Beobachtungsflugzeug wird zurückgerufen (E7.31)',
  'game.describe.e7Mistake': '{battery}: Fehlangriff auf {unit} in {hex} (E7.62)',
  'game.describe.c1obaAr': '{battery}: AR in {hex} platziert (C1.3)',
  'game.describe.c1obaArCorrect': '{battery}: AR zum Korrigieren in {hex} platziert (C1.4)',
  'game.describe.c1obaArMistaken':
    '{battery}: der AR {side} in {hex} korrigiert das FFE des Fehlangriffs (E7.62)',
  'game.describe.c1obaNoLos':
    '{battery}: keine LOS zu {hex}; der AR wird entfernt und der Beobachter ist für diese Phase fertig (C1.3)',
  'game.describe.c1obaAccHit':
    '{battery}: Genauigkeits-dr {dr}{drm}, benötigt ≤ {need}: genau (C1.3)',
  'game.describe.c1obaAccMiss':
    '{battery}: Genauigkeits-dr {dr}{drm}, benötigt ≤ {need}: nicht genau (C1.3)',
  'game.describe.c1obaAccImpossible':
    '{battery}: drm{drm} gegen ≤ {need}; kann nicht genau sein, daher kein dr (C1.4)',
  'game.describe.c1obaAccNever': '{battery}: russische OBA ist nie genau (A25.212)',
  'game.describe.c1obaAccRocket':
    '{battery}: Raketen-OBA hat keinen Genauigkeits-dr; ihre Abweichung ist automatisch (C1.9)',
  'game.describe.c1obaAccMust':
    '{battery}: musste korrigiert werden, daher kein Genauigkeits-dr (C1.335)',
  'game.describe.c1obaError': {
    one: '{battery}: Abweichungs-DR farbiger Würfel {coloured}, weißer Würfel {white}: {count} Hexfeld Richtung Hexseite {coloured}, nach {to} (C1.31)',
    other:
      '{battery}: Abweichungs-DR farbiger Würfel {coloured}, weißer Würfel {white}: {count} Hexfelder Richtung Hexseite {coloured}, nach {to} (C1.31)',
  },
  'game.describe.c1obaErrorCreep':
    '{battery}: Abweichungs-dr {dr}: ein Hexfeld Richtung Hexseite {dr}, nach {to} (E12.74)',
  'game.describe.c1obaOffMap': 'ein Hexfeld außerhalb der Karte',
  'game.describe.c1obaSr': '{battery}: der SR landet in {hex}',
  'game.describe.c1obaSrNoConvert':
    '{battery}: der SR landet in {hex}; er bleibt ein SR, da die Bedingungen zum Umwandeln dort nicht erfüllt sind (C1.332, C1.333)',
  'game.describe.c1obaSrFromFfeC':
    '{battery}: das FFE:C wird durch einen SR in {hex} ersetzt (C1.341)',
  'game.describe.c1obaFfeType': '{battery}: FFE:1 ({mission}) in {hex} (C1.333, C1.7)',
  'game.describe.c1obaFfeDirect':
    '{battery}: FFE:1 ({mission}) in {hex}, ohne SR: sein AR war in einem vorregistrierten Hexfeld (C1.731)',
  'game.describe.c1obaFfeMistaken':
    '{battery}: FFE:1 ({mission}) in {hex}, ein Fehlangriff ohne SR (E7.62)',
  'game.describe.c1obaFfeRocket':
    '{battery}: FFE:1 ({mission}) in {hex}, wo sein AR endete: Raketen-OBA platziert keinen SR (C1.9)',
  'game.describe.c1obaPreReg':
    '{battery}: der AR in {hex} ist in einem vorregistrierten Hexfeld (C1.73)',
  'game.describe.c1obaPreRegDirect':
    '{battery}: der AR in {hex} ist in einem vorregistrierten Hexfeld; ein {mission}-FFE:1 kommt direkt darauf (C1.731)',
  'game.describe.c1obaAccPreRegHit':
    '{battery}: Genauigkeits-dr {dr}, benötigt ≤ 4 in einem vorregistrierten Hexfeld: genau (C1.732)',
  'game.describe.c1obaAccPreRegMiss':
    '{battery}: Genauigkeits-dr {dr}, benötigt ≤ 4 in einem vorregistrierten Hexfeld: nicht genau (C1.732)',
  'game.describe.c1obaErrorHalved': {
    one: '{battery}: Abweichungs-DR farbiger Würfel {coloured}, weißer Würfel {white} halbiert: {count} Hexfeld Richtung Hexseite {coloured}, nach {to} (C1.31, C1.732)',
    other:
      '{battery}: Abweichungs-DR farbiger Würfel {coloured}, weißer Würfel {white} halbiert: {count} Hexfelder Richtung Hexseite {coloured}, nach {to} (C1.31, C1.732)',
  },
  'game.describe.c1obaFfeSmoke':
    '{battery}: {stage} in {hex} abgehandelt: SMOKE in {smoke}; {barred} Hexfeld(er) gesperrt (C1.71)',
  'game.describe.c1obaFfeWp':
    '{battery}: {stage} in {hex} abgehandelt: WP in {smoke}; {rolls} (C1.71, C3.76)',
  'game.describe.c1obaFfeMoved': '{battery}: das FFE wird nach {hex} korrigiert (C1.4)',
  'game.describe.c1obaFfeFire':
    '{battery}: {stage} in {hex} abgehandelt, {fp} FP je Hexfeld: {rolls} (C1.5)',
  'game.describe.c1obaFfeFireNone':
    '{battery}: {stage} in {hex} abgehandelt: nichts im Wirkungsbereich anzugreifen (C1.5)',
  'game.describe.c1obaFfeRoll': '{hex} DR {dr}{ch}: {results}',
  'game.describe.c1obaFfeCh': ' (kritischer Treffer)',
  'game.describe.c1obaFfeFlip': '{battery}: das FFE in {hex} wird zu {to} (C1.5)',
  'game.describe.c1obaFfeEnter':
    '{battery}: das FFE greift die Einheiten an, die {hex} betreten: DR {dr}, End {final}, {result} (C1.51)',
  'game.describe.c1obaLeftSr': '{battery}: der SR bleibt liegen (C1.331)',
  'game.describe.c1obaLeftFfe': '{battery}: das FFE bleibt liegen (C1.334)',
  'game.describe.c1obaRemoved': '{battery}: ihre AR/SR/FFE-Marker werden entfernt',
  'game.describe.c1obaRemovedMistaken':
    '{battery}: das FFE:C des Fehlangriffs wird entfernt: dieser Feuerauftrag ist vorbei (E7.62)',
  'game.describe.c1obaCancelled':
    '{battery}: der Feuerauftrag wird abgebrochen; Batteriezugang ist verloren',
  'game.describe.c1obaKept': '{battery}: der Gegner lässt den Feuerauftrag bestehen (C1.3)',
} satisfies TranslationOf<typeof english>;
