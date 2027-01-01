import type { TranslationOf } from '..';
import type { game as english } from '../en/game';

/** The Italian text of src/game: ASL's terms of art and abbreviations stay in English. */
export const game = {
  'game.appear.appearsOn': 'appare in {hexes}',
  'game.routWait.stillRoutingIn':
    "{who} in {hex} è ancora in rotta: {where} prima che un'altra unità possa andare in rotta",
  'game.routWait.stillRouting':
    "{who} è ancora in rotta: {where} prima che un'altra unità possa andare in rotta",
  'game.routWait.goOnInto': 'deve proseguire in {hexes} (ROUT END)',
  'game.routWait.endFirst': 'prima deve terminare la sua rotta',
  'game.routWait.goOnAway': 'deve continuare ad allontanarsi dal nemico',
  'game.setupReserve.noCarrier':
    "Piazza ogni arma di supporto, oppure lascia in riserva un'unità in grado di portarla.",
  'game.fieldOfFireDialog.title': 'Scegli il campo di tiro',
  'game.fieldOfFireDialog.kicker': 'Prima del tiro · A9.21',
  'game.fieldOfFireDialog.intro':
    "Il bersaglio si trova in più di un arco di tiro. Scegli l'arco che ogni arma manterrà per i tiri successivi in questa fase.",
  'game.fieldOfFireDialog.weaponIn': '{weapon} in {hex}',
  'game.fieldOfFireDialog.arc':
    'Arco attraverso {hexes} (comprese entrambe le file di esagoni di confine)',
  'game.fieldOfFireDialog.fire': 'Spara',
  'game.fieldOfFireDialog.cancel': 'Annulla il tiro',
  'game.gameOver.concede': 'Resa: {side}',
  'game.gameOver.noUnitsLeft': '{side}: nessuna unità rimasta',
  'game.gameOver.nothingLeft': 'Niente di ciò che resta sulla mappa può cambiare il risultato',
  'game.gameOver.endedAfterTurn': 'La partita è finita dopo il turno {turn}',
  'game.gameOver.suddenDeath': 'Vittoria immediata al turno {turn}, {phase}',
  'game.hipEntries.comeOut': 'Rivelati sotto un "?"',
  'game.hipEntries.comeOutGround': 'Rivelati sotto un "?" (livello del suolo)',
  'game.hipEntries.comeOutLevel': 'Rivelati sotto un "?" ({level})',
  'game.hipEntries.hint':
    'Gratis, e nessuna attività: le tue unità nascoste qui vengono poste sotto un "?", senza mostrare altro; il "?" resta finché una causa della tabella di occultamento non lo fa perdere (ASLRB A12.31, A12.14)',
  'game.hipEntries.windowFirst':
    'Rispondi prima alla finestra "?" aperta: le sue scelte rivelano le tue unità nascoste dove si applicano (ASLRB A12.32)',
  'game.targetDrm.ownDrm': '{unit}: {modifiers} (DRM {drm} contro di essa)',
  'game.targetDrm.range': 'da {lo} a {hi}',
  'game.smoke.driftingWp': 'WP alla deriva (+1)',
  'game.smoke.dispersedWp': 'WP disperso (+1)',
  'game.smoke.wp': 'WP (+2)',
  'game.smoke.driftingFromCounter': 'Smoke alla deriva da una pedina SMOKE (+2)',
  'game.smoke.driftingFromBlaze': 'Smoke alla deriva da un incendio (+2)',
  'game.smoke.dispersedSmoke': 'Smoke disperso (+2)',
  'game.smoke.smoke': 'Smoke (+3)',
  'game.smoke.smokeGrenade': 'Granata fumogena (+2)',
  'game.smoke.smokeGrenadeOnLevel': 'Granata fumogena (+2) al livello {level}',
  'game.smoke.wpGrenade': 'Granata WP (+1, quattro livelli)',
  'game.smoke.wpGrenadeOnLevel': 'Granata WP (+1, quattro livelli) al livello {level}',
  'game.vehicleEntries.withoutFiring': '{what} senza sparare (termina il suo fuoco)…',
  'game.vehicleEntries.endsItsFire': '{what} (termina il suo fuoco)…',
  'game.vehicleEntries.smokeDispenserMphOnly':
    "Solo nella Movement Phase ({rule}): nella tua mentre l'AFV muove (1 MP), o in quella nemica dopo un movimento nella sua LOS, come Defensive First Fire; mai dopo che l'AFV ha sparato in quel turno del giocatore",
  'game.vehicleEntries.turnHint':
    'Ruota senza MP alla fine della fase, invece di sparare ({rule}); {after}',
  'game.vehicleEntries.turnAndFire':
    'Per ruotare e sparare, scegli "{entry}" e clicca il bersaglio fuori dall\'arco: il tiro prima lo fa ruotare (DRM To Hit aggiuntivo per il cambio, SK4 3.2.4).',
  'game.vehicleEntries.turnAndFireFull':
    'Per ruotare e sparare, scegli "{entry}" e clicca il bersaglio fuori dall\'arco: il tiro prima lo fa ruotare (DRM To Hit del Case A per il cambio, ASLRB C5.1).',
  'game.pillboxRout.chipEnd': 'ROUT END +{mf} MF',
  'game.pillboxRout.chipMf': '+{mf} MF',
  'game.pillboxRout.chipBarred': 'ROTTA VIETATA',
  'game.pillboxRout.farEnd': 'Casamatta: un ROUT END, +{mf} MF per entrarci (ASLRB B30.5, B30.41)',
  'game.pillboxRout.barred': 'Casamatta vietata: {why}',
  'game.pillboxRout.nearEnd': 'Casamatta: un ROUT END: +{mf} MF (ASLRB B30.5, B30.41)',
  'game.pillboxRout.nearEndOneExpenditure':
    "Casamatta: un ROUT END: +{mf} MF, entrata con l'esagono in un'unica spesa: niente Interdiction qui (ASLRB B30.5, B30.41)",
  'game.pillboxRout.near': 'Casamatta: +{mf} MF (ASLRB B30.5, B30.41)',
  'game.pillboxRout.nearOneExpenditure':
    "Casamatta: +{mf} MF, entrata con l'esagono in un'unica spesa: niente Interdiction qui (ASLRB B30.5, B30.41)",
  'game.sprayingFire.label': 'Spraying Fire su {target} e {spray}',
  'game.sprayingFire.labelWho': 'Spraying Fire su {target} e {spray}: {who}',
  'game.sprayingFire.hint':
    'Un solo DR originale attacca entrambe le Location: ciascuna a metà FP (sempre Area Fire), con la propria distanza, TEM e Hindrance; guasto, ROF e segnalini di fuoco una volta sola (ASLRB A9.5, A7.34)',
  'game.sprayingFire.none':
    "Nessuna Location adiacente al bersaglio può essere colpita con Spraying Fire da quest'arma (ASLRB A9.5)",
  'game.sprayingFire.log': '(Spraying Fire su {first} e {second})',
  'game.dmChoice.keep': 'Mantieni il DM',
  'game.dmChoice.keepOverstacked': 'Mantieni il DM (sovraimpilamento, A10.62)',
  'game.dmChoice.keepHint':
    "Il suo DM viene rimosso alla fine della Rally Phase. Mantienilo perché l'unità possa ancora andare in rotta nella Rout Phase di questo turno (il suo prossimo raduno sarà allora a +4)",
  'game.dmChoice.remove': 'Rimuovi il DM',
  'game.dmChoice.removeOverstacked': 'Rimuovi il DM (sovraimpilamento: può mantenerlo, A10.62)',
  'game.dmChoice.removeOverstackedHint':
    "In sovraimpilamento in un bosco o in un edificio, l'unità può mantenervi il suo DM (ASLRB A10.62): lo mantiene a meno che tu non lo rimuova. Con il DM può andare in rotta nella Rout Phase di questo turno, ma il suo prossimo tentativo di raduno è a +4. Se rimosso, scompare alla fine della Rally Phase",
  'game.dmChoice.removeHint':
    "L'unità mantiene il suo DM a meno che tu non lo rimuova ({rule}): con il DM può andare in rotta nella Rout Phase di questo turno, ma il suo prossimo tentativo di raduno è a +4. Se rimosso, scompare alla fine della Rally Phase",
  'game.logText.coloredDie': 'dado colorato: {value}',
  'game.logText.coloredDieKeepsRof': 'dado colorato: {value}: mantiene il ROF',
  'game.logText.whiteDie': 'dado bianco: {value}',
  'game.logText.whiteDieKeepsRof': 'dado bianco: {value}: mantiene il ROF',
  'game.logText.keepsRof': 'mantiene il ROF',
  'game.logText.wordsColoredDr': 'dr colorato',
  'game.logText.wordsDr': 'dr bianco|dr|terzo dado',
  'game.logText.wordsColored': 'dado colorato',
  'game.logText.wordsWhite': 'dado bianco',
  'game.logText.wordsKeepsRof': 'mantiene il ROF (',
  'game.cz58Move.movesAs': 'Muove come …',
  'game.cz58Move.noType': 'Nessun tipo di veicolo da imitare',
  'game.cz58Move.movesAsType': 'Muove come un {type} · {mp} MP',
  'game.cz58Move.movesAsHint':
    "La pila di esche si muove come un {type}: i suoi MP, i costi del terreno e l'arco di tiro; il nemico vede gli MP spesi, mai il tipo (ASLRB A12.11, A12.16). Poi clicca un esagono verde davanti, oppure ruota prima",
  'game.cz58Move.mpSpent': 'MP spesi {spent}',
  'game.cz58Move.mfSpent': 'MF spesi {spent}',
  'game.cz58Move.mpLeft': 'MP {left}/{allowance}',
  'game.cz58Move.mfLeft': 'MF {left}/{allowance}',
  'game.cz58Move.mfEach': 'MF {left}',
  'game.gurkha.hth': 'Corpo a corpo (Gurkha)',
  'game.gurkha.hthHint':
    "Rendi questo combattimento ravvicinato corpo a corpo finché dura la sua mischia: i numeri di eliminazione rossi per entrambi gli schieramenti, -1 a ogni attacco di un Gurkha armato e non pinned contro fanteria; mai da o contro un veicolo o l'occupante di una casamatta (ASLRB A25.43, J2.31)",
  'game.gurkha.card':
    'Gurkha: Commando (ELR 5), furtivo salvo se negligente; CC corpo a corpo a sua scelta; mai disorganizzato, non si arrende mai nella RtPh (ASLRB A25.43)',
  'game.gurkha.cardGreen':
    'Gurkha: furtivo salvo se negligente; CC corpo a corpo a sua scelta; mai disorganizzato, non si arrende mai nella RtPh (ASLRB A25.43)',
  'game.gurkha.anzacGreen': 'ANZAC: reclute, quindi non furtivo (ASLRB A25.44)',
  'game.gurkha.anzac': 'ANZAC: furtivo finché è in Good Order (ASLRB A25.44)',
  'game.gurkha.italian':
    "Italiano non d'élite: sempre negligente; catturarlo non dà +1, e da prigioniero non fugge mai (ASLRB A25.63, A25.64)",
  'game.gurkha.vsItalians':
    'Contro un OB interamente italiano: morale da demoralizzato +1 (ASLRB A25.9)',
  'game.gurkha.vsItaliansMorale':
    'Contro un OB interamente italiano: morale da demoralizzato {morale}, uno sopra il {printed} stampato (ASLRB A25.9)',
  'game.nationality.ewdInOthers':
    'Dottrina di inizio guerra: appena la fanteria muove, il {afv} in {hex} e altri {others} AFV non possono muovere in questa MPh; muovi prima gli AFV (ASLRB A25.212)',
  'game.nationality.ewdIn':
    'Dottrina di inizio guerra: appena la fanteria muove, il {afv} in {hex} non può muovere in questa MPh; muovi prima gli AFV (ASLRB A25.212)',
  'game.nationality.ewdOthers':
    'Dottrina di inizio guerra: appena la fanteria muove, il {afv} e altri {others} AFV non possono muovere in questa MPh; muovi prima gli AFV (ASLRB A25.212)',
  'game.nationality.ewd':
    'Dottrina di inizio guerra: appena la fanteria muove, il {afv} non può muovere in questa MPh; muovi prima gli AFV (ASLRB A25.212)',
  'game.nationality.ssVsRussians':
    'SS contro i russi: solo demoralizzate, mai disorganizzate; non si arrendono mai (ASLRB A25.11)',
  'game.nationality.ssAssaultFire': 'Assault Fire: SS nel 1944-45 (ASLRB A25.11)',
  'game.nationality.lateWarSs':
    'SS di fine guerra: morale non sottolineato, sostituite in caso di fallimento ELR (ASLRB A25.111)',
  'game.nationality.assaultEngineer':
    "Assault Engineer: d'élite; il suo esponente SMOKE non può essere aumentato (ASLRB A25.01)",
  'game.nationality.volksgrenadier':
    'Volksgrenadier: Fanatic con la Battle Hardening (ASLRB A25.13)',
  'game.nationality.formation': '{formation}: Depletion Number +1 (ASLRB A25.11, A25.2)',
  'game.nationality.eliteFormation':
    "Formazione d'élite: Depletion Number +1 (ASLRB A25.11, A25.2)",
  'game.victory.controlled': 'Controllato da: {side} (A26.1)',
  'game.victory.controlledApart':
    'Controllato da: {side}; il suo livello del suolo da {ground} (A26.11)',
  'game.victory.nobody': 'nessuno',
  'game.nationality.bySsr': 'Per SSR: {status}',
  'game.nationality.ssrElrUnderscored':
    'Morale sottolineato, ma il suo ELR è fissato da SSR: sostituito normalmente, non da due HS (ASLRB A19.132)',
  'game.nationality.elrOwn': 'ELR {own}, il suo proprio: quello dello schieramento è {side}',
  'game.nationality.elrOwnRefs':
    'ELR {own}, il suo proprio: quello dello schieramento è {side} (ASLRB {refs})',
  'game.opportunityFire.unit': 'Fuoco di opportunità (A7.25): {unit}',
  'game.opportunityFire.unitNth': 'Fuoco di opportunità (A7.25): {unit} ({nth} di {count})',
  'game.opportunityFire.all': 'Fuoco di opportunità (A7.25): tutte quelle qui che possono',
  'game.opportunityFire.group': 'Fuoco di opportunità…',
  'game.opportunityFire.groupHint':
    'Designa i tiratori in fuoco di opportunità nella PFPh: niente Prep Fire né movimento ora; FP pieno nella AFPh (ASLRB A7.25)',
  'game.opportunityFire.subUnitNth': '{unit} ({nth} di {count})',
  'game.opportunityFire.subAll': 'Tutte quelle qui che possono',
  'game.opportunityFire.hint':
    "Mettila sotto la pedina Bounding Fire con le sue armi: niente Prep Fire e niente movimento ora; nella AFPh spara a FP pieno, mantiene il Multiple ROF e può usare l'Intensive Fire (ASLRB A7.25)",
  'game.opportunityFire.hintWeapons':
    "Mettila sotto la pedina Bounding Fire con le sue armi: niente Prep Fire e niente movimento ora; nella AFPh spara a FP pieno, mantiene il Multiple ROF e può usare l'Intensive Fire (ASLRB A7.25). Con essa: {weapons}",
  'game.opportunityFire.designated':
    '{units}: fuoco di opportunità designato; niente Prep Fire né movimento, FP pieno nella AFPh (ASLRB A7.25)',
  'game.integrity.tipTally': {
    one: 'Battlefield Integrity {side} (ASLRB A16): conteggio delle perdite di {tally} BPV su una base di Integrity di {base}; {count} perdita precedente di base di Integrity.',
    other:
      'Battlefield Integrity {side} (ASLRB A16): conteggio delle perdite di {tally} BPV su una base di Integrity di {base}; {count} perdite precedenti di base di Integrity.',
  },
  'game.integrity.tipCheck':
    'Quando il conteggio raggiunge la base, lo schieramento {side} fa subito un test; un DR finale ≥ 12 abbassa il suo ELR di uno (A16.2, A16.21).',
  'game.integrity.tipNext': 'Il prossimo test: {cases} (netto {net}).',
  'game.integrity.tipLost':
    'ELR perso ai test di Integrity: {groups}; si recupera un livello con un DR finale di recupero ≤ 2 (A16.3).',
  'game.integrity.lostGroup': '{group} {lost} (ora {elr})',
  'game.integrity.lostUnderlined': 'morale sottolineato {lost} (ora {elr})',
  'game.integrity.cellLosses': {
    one: '{tally}/{base} · {count} perdita',
    other: '{tally}/{base} · {count} perdite',
  },
  'game.integrity.reinforcements':
    'I tuoi rinforzi sono arrivati: puoi tentare una volta in questo turno del giocatore di recuperare ELR (A16.3).',
  'game.integrity.reinforcementsRaise':
    'I tuoi rinforzi sono arrivati, alzando la base di Integrity di {added} fino a {base} (A16.12): puoi tentare una volta in questo turno del giocatore di recuperare ELR (A16.3).',
  'game.integrity.hardened':
    'Un tuo leader ha appena ottenuto la Battle Hardening: puoi tentare subito di recuperare ELR (A16.3).',
  'game.integrity.success':
    'Un DR finale ≤ 2 (un DR di {dr} o meno) recupera un livello, ELR {elr} → {next}, e azzera il DRM di +{losses} per perdite di base di Integrity.',
  'game.integrity.successNoLoss':
    'Nessun ELR perso: un successo (DR finale ≤ 2, un DR di {dr} o meno) azzera solo il DRM di +{losses} per perdite di base di Integrity (A16.3).',
  'game.integrity.regainTitle': 'Tentare di recuperare ELR?',
  'game.integrity.drm': 'DRM (si applicano solo quelli negativi): {cases}.',
  'game.integrity.drmNone': 'DRM: nessuno (si applicano solo i DRM negativi).',
  'game.integrity.once': "L'occasione non può essere conservata per dopo (A16.3).",
  'game.routDesignation.groundMf': '{mf} MF',
  'game.routDesignation.levelMf': 'livello {level} · {mf} MF',
  'game.routDesignation.badge': 'fine rotta · {parts}',
  'game.routDesignation.toward': 'Rotta verso {to} · {mf} MF (A10.51)',
  'game.routDesignation.towardHint':
    'Designa {to} come sua destinazione: deve tentare di raggiungerla in questa Rout Phase (ASLRB A10.51)',
  'game.routDesignation.towardRefused': 'Rotta verso {to} (A10.51)',
  'game.routDesignation.previewVia':
    'Rotta verso {to}: {mf} MF via {via}; nessuna Interdiction lungo il percorso. Clicca per designarla (ASLRB A10.51).',
  'game.routDesignation.previewViaInterdiction':
    "Rotta verso {to}: {mf} MF via {via}; l'Interdiction potrebbe cadere in {hexes}. Clicca per designarla (ASLRB A10.51).",
  'game.routDesignation.previewInterdiction':
    "Rotta verso {to}: {mf} MF; l'Interdiction potrebbe cadere in {hexes}. Clicca per designarla (ASLRB A10.51).",
  'game.routDesignation.preview':
    'Rotta verso {to}: {mf} MF; nessuna Interdiction lungo il percorso. Clicca per designarla (ASLRB A10.51).',
  'game.deployEntries.deploy': 'Dividi {squad}',
  'game.deployEntries.deployInto': 'Dividi {squad} in due {hs}',
  'game.deployEntries.deployBy': 'Dividi {squad} ({director})',
  'game.deployEntries.deployIntoBy': 'Dividi {squad} in due {hs} ({director})',
  'game.deployEntries.director': '{leader} ({drm}): NTC ≤ {ntc}',
  'game.deployEntries.directorKeepFirst':
    '{leader} ({drm}): NTC ≤ {ntc} · questa pedina mantiene la detonazione della Set DC',
  'game.deployEntries.directorKeepSecond':
    '{leader} ({drm}): NTC ≤ {ntc} · la nuova HS mantiene la detonazione della Set DC',
  'game.deployEntries.directedBy': 'Diretto da {director}',
  'game.deployEntries.hint':
    'NTC: DR {drm} ≤ morale {morale}. Che riesca o no, lo squad e il {leader} non compiono altre azioni in questa RPh (ASLRB A1.31)',
  'game.deployEntries.hintKeepFirst':
    "NTC: DR {drm} ≤ morale {morale}. Che riesca o no, lo squad e il {leader} non compiono altre azioni in questa RPh (ASLRB A1.31); lo squad fa detonare una Set DC, e la HS su questa pedina mantiene tale capacità, l'altra no (Q&A su ASLRB A23.7)",
  'game.deployEntries.hintKeepSecond':
    "NTC: DR {drm} ≤ morale {morale}. Che riesca o no, lo squad e il {leader} non compiono altre azioni in questa RPh (ASLRB A1.31); lo squad fa detonare una Set DC, e la nuova HS mantiene tale capacità, l'altra no (Q&A su ASLRB A23.7)",
  'game.deployEntries.noLeader': 'Nessun leader necessario (disarmato): NTC ≤ {ntc}',
  'game.deployEntries.spotterKeepSecond':
    '{option}, con la nuova HS che mantiene la designazione di osservatore',
  'game.deployEntries.noLeaderKeepFirst':
    'Nessun leader necessario (disarmato): NTC ≤ {ntc} · questa pedina mantiene la detonazione della Set DC',
  'game.deployEntries.noLeaderKeepSecond':
    'Nessun leader necessario (disarmato): NTC ≤ {ntc} · la nuova HS mantiene la detonazione della Set DC',
  'game.deployEntries.noLeaderHint':
    'NTC: DR ≤ morale {morale}, nessun leader a modificarlo. Che riesca o no, lo squad non compie altre azioni in questa RPh (ASLRB A1.31 EXC, A20.5)',
  'game.deployEntries.noLeaderHintKeepFirst':
    "NTC: DR ≤ morale {morale}, nessun leader a modificarlo. Che riesca o no, lo squad non compie altre azioni in questa RPh (ASLRB A1.31 EXC, A20.5); lo squad fa detonare una Set DC, e la HS su questa pedina mantiene tale capacità, l'altra no (Q&A su ASLRB A23.7)",
  'game.deployEntries.noLeaderHintKeepSecond':
    "NTC: DR ≤ morale {morale}, nessun leader a modificarlo. Che riesca o no, lo squad non compie altre azioni in questa RPh (ASLRB A1.31 EXC, A20.5); lo squad fa detonare una Set DC, e la nuova HS mantiene tale capacità, l'altra no (Q&A su ASLRB A23.7)",
  'game.deployEntries.guard': 'Guardia: automatico, senza leader né NTC',
  'game.deployEntries.guardHint':
    "Uno squad di guardia non demoralizzato si divide in HS in qualsiasi momento senza leader né NTC; i prigionieri restano sopra la prima HS finché c'è posto (ASLRB A20.5, A1.31 EXC)",
  'game.deployEntries.unarmedSquad': 'Squad disarmato',
  'game.deployEntries.unarmedHs': 'HS disarmata',
  'game.deployEntries.pickLeader':
    "Scegli il leader che dirige l'NTC, o nessuno dove non serve (ASLRB A1.31)",
  'game.deployEntries.notNow': 'Non ora',
  'game.deployEntries.recombine': 'Ricombina {a} + {b}',
  'game.deployEntries.recombineInto': 'Ricombina {a} + {b} in un {squad}',
  'game.deployEntries.recombinePermits': 'Ricombina {a} + {b} (lo consente {leader})',
  'game.deployEntries.recombineIntoPermits':
    'Ricombina {a} + {b} in un {squad} (lo consente {leader})',
  'game.deployEntries.permits': 'lo consente {leader}',
  'game.deployEntries.recombineNoLeader': 'Ricombina {a} + {b} (nessun leader necessario)',
  'game.deployEntries.recombineIntoNoLeader':
    'Ricombina {a} + {b} in un {squad} (nessun leader necessario)',
  'game.deployEntries.noLeaderNeeded': 'Nessun leader necessario',
  'game.deployEntries.recombineNoLeaderHint':
    'La loro unica azione in questa RPh; non serve alcun leader per due half-squad disarmate o due guardie (ASLRB A1.32 EXC). Nessuna perdita.',
  'game.deployEntries.recombineHint':
    'La loro unica azione in questa RPh; il {leader} non può fare altro in questa RPh se non consentire altre ricombinazioni qui (ASLRB A1.32). Nessuna perdita.',
  'game.ftTarget.concealed': 'Lanciafiamme contro il "?" da 5/8" (un AFV, se c\'è)',
  'game.ftTarget.concealedHint':
    'Predesigna l\'AFV occultato che potrebbe esserci sotto: un DR To Kill con +2 del Case K. Un veicolo lì perde il suo "?" e subisce l\'attacco; una pila di esche viene rimossa; qualsiasi altra cosa resta illesa e il FT è consumato (Q&A su A22.34; ASLRB C7.344)',
  'game.ftTarget.hidden': "Lanciafiamme contro un veicolo nascosto (se c'è)",
  'game.ftTarget.hiddenHint':
    "Usa il FT; se lì non c'è un veicolo nascosto l'attacco è sprecato. Si fa comunque un DR To Kill con +2 del Case K; un veicolo nascosto viene rivelato solo se colpito (Q&A su A22.34; ASLRB C7.344)",
  'game.ftTarget.longRange': '½ a lunga gittata',
  'game.ftTarget.ce': '+1 CE',
  'game.ftTarget.openTopped': '+2 scoperto',
  'game.ftTarget.ownHexRear': 'dal proprio esagono un colpo posteriore, ASLRB D3.2',
  'game.ftTarget.afvHint':
    "Predesigna l'AFV: TK {tk}. Un DR To Kill sulla tabella HE e fiamma, corazza ignorata; DRM +2 se occultato, ogni Hindrance, +2 se in movimento (ASLRB C7.344, C.8); pari o sotto il TK# finale è distrutto (C7.5), altrimenti un crew CE subisce un attacco collaterale (A22.34)",
  'game.ftTarget.afvHintFinal':
    "Predesigna l'AFV: {final} (TK {tk}, +1 contro il retro; ASLRB C7.344, C7.21). Un DR To Kill sulla tabella HE e fiamma, corazza ignorata; DRM +2 se occultato, ogni Hindrance, +2 se in movimento (ASLRB C7.344, C.8); pari o sotto il TK# finale è distrutto (C7.5), altrimenti un crew CE subisce un attacco collaterale (A22.34)",
  'game.ftTarget.afvHintFinalMods':
    "Predesigna l'AFV: {final} (TK {tk}, {mods}, +1 contro il retro; ASLRB C7.344, C7.21). Un DR To Kill sulla tabella HE e fiamma, corazza ignorata; DRM +2 se occultato, ogni Hindrance, +2 se in movimento (ASLRB C7.344, C.8); pari o sotto il TK# finale è distrutto (C7.5), altrimenti un crew CE subisce un attacco collaterale (A22.34)",
  'game.overstacking.hexLevel': '{hex} livello {level}',
  'game.overstacking.badge': 'SOVRAIMPILATO +{n}',
  'game.overstacking.badgeLevel': 'SOVRAIMPILATO +{n} livello {level}',
  'game.overstacking.squadEquivalents': {
    one: '{count} squad-equivalente',
    other: '{count} squad-equivalenti',
  },
  'game.overstacking.vehicles': { one: '{count} veicolo', other: '{count} veicoli' },
  'game.overstacking.hintPersonnel':
    '{where} è sovraimpilato di {personnel}: +{n} a ogni attacco da lì (A5.12), -{drm} agli attacchi contro il suo Personnel (A5.131; nella MPh solo contro le unità in movimento, A5.13)',
  'game.overstacking.hintVehicles':
    '{where} è sovraimpilato di {vehicles}: +{n} a ogni attacco da lì (A5.12); un tiro con Vehicle Target Type che manca di poco può colpire un altro veicolo lì (A5.132)',
  'game.overstacking.hintBoth':
    '{where} è sovraimpilato di {personnel} e {vehicles}: +{n} a ogni attacco da lì (A5.12), -{drm} agli attacchi contro il suo Personnel (A5.131; nella MPh solo contro le unità in movimento, A5.13); un tiro con Vehicle Target Type che manca di poco può colpire un altro veicolo lì (A5.132)',
  'game.overstacking.stepMp': '{cost} MP (+{mf} sovraimpilamento, A5.11)',
  'game.overstacking.stepMf': '{cost} MF (+{mf} sovraimpilamento, A5.11)',
  'game.overstacking.overstacks':
    'Sovraimpila {hex} di {n}: +{n} ai suoi attacchi, -{n} agli attacchi contro di esso (A5.12, A5.131)',
  'game.overstacking.enterMp': '{hex} è sovraimpilato di Personnel: +{mf} MP per entrare (A5.11)',
  'game.overstacking.enterMf': '{hex} è sovraimpilato di Personnel: +{mf} MF per entrare (A5.11)',
  'game.overstacking.advance': '{cost} MF (+{extra} sovraimpilamento, A5.11)',
  'game.overstacking.advanceCx': {
    one: '{cost} MF: {who} diventa CX (A4.72)',
    other: '{cost} MF: {who} diventano CX (A4.72)',
  },
  'game.overstacking.advanceCxExtra': {
    one: '{cost} MF (+{extra} sovraimpilamento, A5.11): {who} diventa CX (A4.72)',
    other: '{cost} MF (+{extra} sovraimpilamento, A5.11): {who} diventano CX (A4.72)',
  },
  'game.overstacking.strayHit':
    "{target} mancato di {by} (< {vehicles} veicoli nell'esagono): sovraimpilamento, dr {dr} < {vehicles} colpisce {hit} (A5.132)",
  'game.overstacking.strayMiss':
    "{target} mancato di {by} (< {vehicles} veicoli nell'esagono): sovraimpilamento, dr {dr}, nessun altro veicolo colpito (A5.132)",
  'game.charge.target': 'bersaglio della carica',
  'game.charge.targetLevel': 'bersaglio della carica · livello {level}',
  'game.charge.hover':
    'Carica questo bersaglio (A15.43): {hex}. Clicca per caricarlo; poi si illuminano solo i passi verso di esso.',
  'game.charge.hoverLevel':
    'Carica questo bersaglio (A15.43): {hex} livello {level}. Clicca per caricarlo; poi si illuminano solo i passi verso di esso.',
  'game.charge.keep': 'Tieni {kept}',
  'game.charge.keepNone': 'Non tenere alcuna SW',
  'game.charge.keepHint':
    '{who} carica con {kept}: nessuna SW da 1 PP oltre la sua IPC (ASLRB A15.431)',
  'game.charge.keepHintAbandons':
    '{who} carica con {kept} e abbandona {abandoned} nella sua Location: nessuna SW da 1 PP oltre la sua IPC (ASLRB A15.431)',
  'game.charge.keepNoneHint':
    '{who} carica senza SW: nessuna SW da 1 PP oltre la sua IPC (ASLRB A15.431)',
  'game.charge.keepNoneHintAbandons':
    '{who} carica senza SW e abbandona {abandoned} nella sua Location: nessuna SW da 1 PP oltre la sua IPC (ASLRB A15.431)',
  'game.charge.keepMark': 'quali SW tiene? · ruota',
  'game.charge.harden': 'Battle Hardening invece di caricare (A15.45, A15.44)',
  'game.charge.hardenHint': {
    one: "Nessun percorso verso un'unità nemica nota nella sua LOS: {units} non è più berserk e ottiene invece la Battle Hardening (ASLRB A15.45, A15.44)",
    other:
      "Nessun percorso verso un'unità nemica nota nella loro LOS: {units} non sono più berserk e ottengono invece la Battle Hardening (ASLRB A15.45, A15.44)",
  },
  'game.counterNotes.elite': 'Élite',
  'game.counterNotes.firstLine': 'Prima linea',
  'game.counterNotes.secondLine': 'Seconda linea',
  'game.counterNotes.green': 'Recluta',
  'game.counterNotes.conscript': 'Coscritto',
  'game.counterNotes.ammoHe': 'HE limitato',
  'game.counterNotes.ammoAp': 'AP limitato',
  'game.counterNotes.ammoHeat': 'HEAT',
  'game.counterNotes.ammoApcr': 'APCR',
  'game.counterNotes.ammoApds': 'APDS',
  'game.counterNotes.ammoSmoke': 'Smoke',
  'game.counterNotes.ammoWp': 'WP',
  'game.counterNotes.jan': 'gen',
  'game.counterNotes.feb': 'feb',
  'game.counterNotes.mar': 'mar',
  'game.counterNotes.apr': 'apr',
  'game.counterNotes.may': 'mag',
  'game.counterNotes.jun': 'giu',
  'game.counterNotes.jul': 'lug',
  'game.counterNotes.aug': 'ago',
  'game.counterNotes.sep': 'set',
  'game.counterNotes.oct': 'ott',
  'game.counterNotes.nov': 'nov',
  'game.counterNotes.dec': 'dic',
  'game.counterNotes.depletionFrom': '{n} dal {year}',
  'game.counterNotes.depletionFromMonth': '{n} da {month} {year}',
  'game.counterNotes.specialAmmo': '{ammo}, Depletion Number {steps}',
  'game.counterNotes.specialAmmoPto': '{ammo}, Depletion Number {steps} (solo Pacifico)',
  'game.counterNotes.specialAmmoEto': '{ammo}, Depletion Number {steps} (Europa)',
  'game.counterNotes.latwToHit': 'TH {th} a distanza 0–{max}',
  'game.counterNotes.repairOne': 'riparazione con un dr di 1',
  'game.counterNotes.repair': 'riparazione con un dr ≤ {repair}',
  'game.counterNotes.lightMortar': 'Mortaio leggero da {caliber}mm',
  'game.counterNotes.rclSw':
    'Cannone senza rinculo da {caliber}mm: spara sulla tabella To Hit, Non-Qualified Use da parte di uno squad o half-squad, mai da un solo SMC (ASLRB C12.1, C12.2)',
  'game.counterNotes.rclBackblast':
    "Backblast: non spara mai da un edificio, macerie, casamatta, grotta o veicolo, né (tranne il 57mm statunitense) da un trinceramento; le unità amiche nella sua Location e nell'esagono dietro diventano TI (ASLRB C12.23, C12.3)",
  'game.counterNotes.lightMortarBarrel': 'Mortaio leggero da {caliber}mm ({barrel})',
  'game.counterNotes.rangeSpan': 'gittata {min}–{max}',
  'game.counterNotes.range': 'gittata {range}',
  'game.counterNotes.pp': '{pp} PP',
  'game.counterNotes.fp': '{fp} FP',
  'game.counterNotes.rof': 'ROF {rof}',
  'game.counterNotes.kneeMortarHe': 'HE a 1–2 esagoni: ROF 1, niente Air Burst',
  'game.counterNotes.kneeMortarWp': 'WP solo a 1–5 esagoni: ROF 1, disperso, niente Air Burst',
  'game.counterNotes.kneeMortarSmoke': 'Smoke solo a 3–10 esagoni',
  'game.counterNotes.breakdown': 'guasto B{b}',
  'game.counterNotes.breakdownLowAmmo': 'guasto B{b} (cerchiato: munizioni scarse)',
  'game.counterNotes.removedOnRepair6': 'rimossa con un dr di riparazione di 6',
  'game.counterNotes.latwTable': 'Tabella To Hit {type} {table}',
  'game.counterNotes.latwInfantry':
    'un colpo a segno su fanteria in un edificio sulla colonna {fp} FP',
  'game.counterNotes.latwX': 'X{x}: rimossa con un TH DR originale ≥ {x}',
  'game.counterNotes.heatToKill': 'HEAT To Kill {tk}',
  'game.counterNotes.noBackblast':
    "Nessun Backblast: spara dall'interno di un edificio senza penalità",
  'game.counterNotes.backblast':
    "Backblast dall'interno di un edificio: +2 To Hit o un attacco da 1 FP sull'esagono",
  'game.counterNotes.swX': 'X{x}: rimossa quando si guasta',
  'game.counterNotes.gun': 'Gun {type} da {caliber}mm',
  'game.counterNotes.gunBarrel': 'Gun {type} da {caliber}mm ({barrel})',
  'game.counterNotes.gunIfe': "IFE {ife} FP (spara sull'IFT come una MG)",
  'game.counterNotes.noHe': 'niente HE (solo AP)',
  'game.counterNotes.noAp': 'niente AP',
  'game.counterNotes.noIntensive': 'niente Intensive Fire',
  'game.counterNotes.manhandling': 'Manhandling M{m}',
  'game.counterNotes.mount360': 'affusto a 360°',
  'game.counterNotes.nonTurreted': 'senza torretta',
  'game.counterNotes.qsu': 'Quick Set Up',
  'game.counterNotes.limbered': "non può muovere (agganciato all'avantreno)",
  'game.counterNotes.gunSmall': 'bersaglio piccolo',
  'game.counterNotes.gunLarge': 'bersaglio grande',
  'game.counterNotes.gunshield': 'scudo',
  'game.counterNotes.unknown':
    'una pila nemica occultata: le sue pedine non possono essere esaminate ({rule})',
  'game.counterNotes.morale': 'morale {morale}',
  'game.counterNotes.leadership': 'DRM di comando {drm}',
  'game.counterNotes.selfRallies': 'auto-raduno',
  'game.counterNotes.brokenMorale': 'morale da demoralizzato {morale}',
  'game.counterNotes.elrReplacement': 'sostituzione per ELR: {unit}',
  'game.counterNotes.moraleBroken': 'morale {morale} ({broken} da demoralizzato)',
  'game.counterNotes.assaultFire': 'Assault Fire (FP sottolineato)',
  'game.counterNotes.smokeExponent': 'esponente Smoke {smoke}',
  'game.counterNotes.selfRalliesBoxed': 'auto-raduno (morale riquadrato)',
  'game.counterNotes.elrExempt': 'non soggetto a sostituzione per ELR (morale sottolineato)',
  'game.counterNotes.reducesTo': 'si riduce a {unit}',
  'game.counterNotes.turretFast': 'Torretta a rotazione rapida',
  'game.counterNotes.turretSlow': 'Torretta a rotazione lenta',
  'game.counterNotes.turretRestricted': 'Torretta a rotazione lenta limitata',
  'game.counterNotes.turretOneMan': 'Torretta monoposto',
  'game.counterNotes.turretNone': 'senza torretta (MA nello scafo)',
  'game.counterNotes.sizeVeryLarge': 'bersaglio molto grande (-2 To Hit)',
  'game.counterNotes.sizeLarge': 'bersaglio grande (-1 To Hit)',
  'game.counterNotes.sizeSmall': 'bersaglio piccolo (+1 To Hit)',
  'game.counterNotes.sizeVerySmall': 'bersaglio molto piccolo (+2 To Hit)',
  'game.counterNotes.groundPressureLow': 'bassa pressione al suolo',
  'game.counterNotes.groundPressureHigh': 'alta pressione al suolo',
  'game.counterNotes.tracked': 'AFV completamente cingolato',
  'game.counterNotes.armoredCar': 'Autoblindo',
  'game.counterNotes.mp': '{mp} MP',
  'game.counterNotes.mpRed': '{mp} MP (rosso: DR di affidabilità meccanica a ogni avvio)',
  'game.counterNotes.mpRedStall':
    '{mp} MP (rosso: DR di affidabilità meccanica a ogni avvio, si pianta con 11)',
  'game.counterNotes.armor': 'corazza fronte {front} / lato {side} / retro {rear}',
  'game.counterNotes.armorTurret':
    'corazza fronte {front} / lato {side} / retro {rear} (torretta {turretFront} / {turretSide} / {turretRear})',
  'game.counterNotes.mainArmament': 'Armamento principale {gun}',
  'game.counterNotes.mainArmamentRof': 'Armamento principale {gun}, ROF {rof}',
  'game.counterNotes.ife': 'IFE {ife} FP',
  'game.counterNotes.bmg': 'BMG {fp}',
  'game.counterNotes.bmgFixed': 'BMG {fp} (montaggio fisso)',
  'game.counterNotes.cmg': 'CMG {fp}',
  'game.counterNotes.aamg': 'AAMG {fp}',
  'game.counterNotes.rmg': 'RMG {fp}',
  'game.counterNotes.rmgClock': 'RMG {fp} (ore {clock} rispetto al MA)',
  'game.counterNotes.machineGuns': 'mitragliatrici {mgs}',
  'game.counterNotes.smokeDispenser': 'lanciafumogeni {dispenser}',
  'game.counterNotes.openTopped': 'Scoperto',
  'game.counterNotes.crewMorale': 'morale del crew {morale}',
  'game.counterNotes.ce': 'CE: DRM +{drm}',
  'game.ccWithdrawal.forced': 'Demoralizzato in mischia: deve tentare di ritirarsi (ASLRB A11.16)',
  'game.ccWithdrawal.keeps': 'tiene {sw}',
  'game.ccWithdrawal.keepsNone': 'non tiene alcuna SW',
  'game.ccWithdrawal.infiltration':
    "Originale {dr}: infiltrazione (A11.22). {side} può ritirare {units} subito, prima di qualsiasi altro attacco: trascina un'unità nella zona di ritirata, poi clicca la sua Location sulla mappa; oppure resta.",
  'game.ccWithdrawal.endOfCc': 'Fine del combattimento ravvicinato: {parts}.',
  'game.ccWithdrawal.must':
    '{units} deve ritirarsi ora (A11.2): cliccala nella zona di ritirata, poi la sua Location sulla mappa',
  'game.ccWithdrawal.mustBroken':
    '{units} deve ritirarsi ora (A11.16): cliccala nella zona di ritirata, poi la sua Location sulla mappa',
  'game.ccWithdrawal.ambusher':
    "chi ha teso l'Ambush può ritirarsi prima della mischia (A11.41): {units}",
  'game.ccWithdrawal.street':
    'gli Street Fighter possono tornare nella Location da cui sono venuti (A11.8): {units}',
  'game.ccWithdrawal.cx': 'CX',
  'game.ccWithdrawal.level': 'livello {level}',
  'game.ccWithdrawal.levelCx': 'livello {level} CX',
  'game.ccWithdrawal.markWithdraw': 'ritirata',
  'game.ccWithdrawal.markWithdrawParts': 'ritirata · {parts}',
  'game.ccWithdrawal.markReturn': 'ritorno',
  'game.ccWithdrawal.markReturnParts': 'ritorno · {parts}',
  'game.ccWithdrawal.hoverWithdraw': 'Ritira {who} qui, {to}: {why}. Clicca per ritirarti.',
  'game.ccWithdrawal.hoverWithdrawCx':
    'Ritira {who} qui, {to} (diventa CX, A4.72): {why}. Clicca per ritirarti.',
  'game.ccWithdrawal.hoverReturn':
    'Riporta {who} qui, {to}: torna nella Location da cui è venuto (ASLRB A11.8). Clicca per tornare.',
  'game.ccWithdrawal.hoverReturnCx':
    'Riporta {who} qui, {to} (diventa CX, A4.72): torna nella Location da cui è venuto (ASLRB A11.8). Clicca per tornare.',
  'game.ccWithdrawal.whyInfiltration': 'Infiltrazione (ASLRB A11.22)',
  'game.ccWithdrawal.whyAmbush': 'Ritirata dopo un Ambush (ASLRB A11.41)',
  'game.ccWithdrawal.whyMelee': 'Ritirata dalla mischia (ASLRB A11.2, A11.21)',
  'game.twins.with': '{unit} con {sw}',
  'game.twins.noSw': '{unit}, senza SW',
  'game.twins.withNth': '{unit} con {sw} ({nth})',
  'game.twins.nthOnly': '{unit} ({nth})',
  'game.twins.first': '1°',
  'game.twins.second': '2°',
  'game.twins.third': '3°',
  'game.twins.nth': '{n}°',
  'game.commissar.makeAgain': 'Torna al {was}',
  'game.commissar.makeAgainHint':
    'Mantiene il leader {was}: lo scambio con il commissario politico {now} viene annullato (ASLRB A25.22)',
  'game.commissar.make': 'Nomina un commissario politico {now}',
  'game.commissar.makeHint':
    'Il {was} diventa un commissario politico {now} quando confermi lo schieramento iniziale: fa il test per primo, +1 al morale della fanteria con lui, nessun DRM di altri leader lì, la raduna senza DM e con sostituzione in caso di fallimento (ASLRB A25.22-A25.222)',
  'game.commissar.selfRally': 'Auto-raduno del {name} (obbligatorio)',
  'game.commissar.selfRallyHint':
    "Un commissario politico demoralizzato deve sempre tentare l'auto-raduno, anche con un altro leader: se non fatto, il tiro avviene alla fine della tua RPh (ASLRB A25.221); nessuna immunità al DM né sostituzione per il suo stesso tiro",
  'game.commissar.rallyAll': 'Raduna tutti (commissario politico {name})',
  'game.commissar.rallyAllHint': {
    one: "Obbligatorio: se non fatto, il tiro avviene alla fine della tua RPh. {count} unità demoralizzata qui, ciascuna con il proprio DR, senza DM; un'unità che fallisce è sostituita dall'unità di livello inferiore, altrimenti ridotta o eliminata (ASLRB A25.222)",
    other:
      "Obbligatorio: se non fatto, il tiro avviene alla fine della tua RPh. {count} unità demoralizzate qui, ciascuna con il proprio DR, senza DM; un'unità che fallisce è sostituita dall'unità di livello inferiore, altrimenti ridotta o eliminata (ASLRB A25.222)",
  },
  'game.commissar.dutySelfRally':
    "{name} (commissario politico) deve tentare l'auto-raduno: se non fatto, il tiro avviene alla fine della tua RPh (ASLRB A25.221)",
  'game.commissar.dutyRallyAll': {
    one: '{name} (commissario politico) deve radunare {count} unità demoralizzata della sua Location ("Raduna tutti"): se non fatto, il tiro avviene alla fine della tua RPh, senza DM (ASLRB A25.222)',
    other:
      '{name} (commissario politico) deve radunare {count} unità demoralizzate della sua Location ("Raduna tutti"): se non fatto, il tiro avviene alla fine della tua RPh, senza DM (ASLRB A25.222)',
  },
  'game.commissar.card':
    'Commissario politico: fa il test per primo; nessun Leader Loss check per lui, la sua perdita fa testare tutti quelli presenti; +1 al morale della fanteria con lui; nessun DRM al morale di altri leader qui; deve radunarli (ASLRB A25.221, A25.222)',
  'game.commissar.cardMorale':
    'Morale {morale} (+1 commissario politico: {name} in questa Location)',
  'game.grenades.smoke': 'Smoke…',
  'game.grenades.wp': 'WP…',
  'game.grenades.smokeBy': 'Smoke… · {unit} dr ≤ {need}',
  'game.grenades.wpBy': 'WP… · {unit} dr ≤ {need}',
  'game.grenades.allPlanned':
    'Ogni unità che può lanciare ha un lancio previsto: LANCIA sulla mappa li risolve',
  'game.grenades.triedEvery': 'Smoke già tentato da ogni unità in questa MPh',
  'game.grenades.triedThis': 'Smoke già tentato da questa unità in questa MPh',
  'game.grenades.adding': 'Aggiunge un lancio ai {count} previsti: {hint}',
  'game.grenades.throwsSmoke': '{unit} lancia (esponente Smoke {exponent})',
  'game.grenades.throwsWp': '{unit} lancia (esponente WP {exponent})',
  'game.grenades.grenades': 'Granate',
  'game.grenades.skHint':
    '{who}: 1 MF in questo esagono o 2 MF in uno adiacente, spesi da tutta la pila in movimento, che può poi essere bersagliata. Poi clicca un esagono ambra',
  'game.grenades.skHintMore':
    '{who}: 1 MF in questo esagono o 2 MF in uno adiacente, spesi da tutta la pila in movimento, che può poi essere bersagliata. Poi clicca un esagono ambra; altre unità possono lanciare per gli stessi MF (ASLRB A4.2)',
  'game.grenades.smokeHint':
    '{who}: 1 MF nella Location della pila stessa, 2 MF in qualsiasi altra di questo esagono o di quello adiacente, spesi da tutta la pila in movimento, che può poi essere bersagliata; una pedina SMOKE +2, alta due livelli (ASLRB A24.1, A24.4). Poi clicca un esagono ambra',
  'game.grenades.smokeHintMore':
    '{who}: 1 MF nella Location della pila stessa, 2 MF in qualsiasi altra di questo esagono o di quello adiacente, spesi da tutta la pila in movimento, che può poi essere bersagliata; una pedina SMOKE +2, alta due livelli (ASLRB A24.1, A24.4). Poi clicca un esagono ambra; altre unità possono lanciare per gli stessi MF (ASLRB A4.2)',
  'game.grenades.wpHint':
    '{who}: 1 MF nella Location della pila stessa, 2 MF in qualsiasi altra di questo esagono o di quello adiacente, spesi da tutta la pila in movimento, che può poi essere bersagliata; una pedina WP +1, alta quattro livelli; ogni unità in quella Location, amica o nemica, fa un NMC con il suo TEM come DRM negativo (ASLRB A24.3, A24.31). Poi clicca un esagono ambra',
  'game.grenades.wpHintMore':
    '{who}: 1 MF nella Location della pila stessa, 2 MF in qualsiasi altra di questo esagono o di quello adiacente, spesi da tutta la pila in movimento, che può poi essere bersagliata; una pedina WP +1, alta quattro livelli; ogni unità in quella Location, amica o nemica, fa un NMC con il suo TEM come DRM negativo (ASLRB A24.3, A24.31). Poi clicca un esagono ambra; altre unità possono lanciare per gli stessi MF (ASLRB A4.2)',
  'game.grenades.throwSmoke': '{unit} → {loc} Smoke dr ≤ {need}',
  'game.grenades.throwWp': '{unit} → {loc} WP dr ≤ {need}',
  'game.lastSeen.when': 'Turno {turn}, {side} {phase}',
  'game.lastSeen.uninspected':
    'Fuori dalla LOS delle tue unità di terra in Good Order: non esaminabile (A12.16)',
  'game.cz58Entries.stackHere':
    'Una pila di esche da ⅝" non ammette altri "?" né unità sotto di essa nella sua Location: questo esagono ha già una pila "?" (ASLRB A12.11)',
  'game.cz58Entries.notEnough':
    'Non restano abbastanza "?": l\'OB ne dà {total}, e una pila di esche ne richiede due (A12.1 nota 18)',
  'game.cz58Entries.addVehicle':
    'Aggiungi una pila di esche da ⅝" (2 "?") come veicolo ({left} di {total} "?" rimasti)',
  'game.cz58Entries.addGun':
    'Aggiungi una pila di esche da ⅝" (2 "?") come Gun in postazione ({left} di {total} "?" rimasti)',
  'game.cz58Entries.addVehicleHint':
    'Due "?" da 5/8" senza nulla sotto, che si spacciano per un veicolo: il nemico la vede come vedrebbe un veicolo occultato, cioè un "?" da 5/8" con un arco di tiro (ASLRB A12.11, A12.2); la scelta non viene mai mostrata',
  'game.cz58Entries.addGunHint':
    'Due "?" da 5/8" senza nulla sotto, che si spacciano per un Gun in postazione: il nemico la vede come vedrebbe un Gun in postazione occultato, senza TEM di postazione, cioè un "?" da 5/8" con un arco di tiro (ASLRB A12.11, A12.2); la scelta non viene mai mostrata',
  'game.cz58Entries.face': 'Pila di esche da ⅝": orienta verso…',
  'game.cz58Entries.faceHint':
    "Arco di tiro: {arc} · scegli un vertice d'esagono sulla mappa (Q&A su ASLRB A2.9, A12.3 & C3.2)",
  'game.cz58Entries.claimVehicle': 'Pila di esche da ⅝": spacciati invece per un veicolo',
  'game.cz58Entries.claimGun': 'Pila di esche da ⅝": spacciati invece per un Gun in postazione',
  'game.cz58Entries.claimVehicleHint':
    'Ora si spaccia per un Gun in postazione; il nemico la vede come vedrebbe un veicolo occultato: un "?" da 5/8" con un arco di tiro (ASLRB A12.11, A12.2). Solo tu conosci questa scelta',
  'game.cz58Entries.claimGunHint':
    'Ora si spaccia per un veicolo; il nemico la vede come vedrebbe un Gun in postazione occultato, senza il TEM della postazione: un "?" da 5/8" con un arco di tiro (ASLRB A12.11, A12.2). Solo tu conosci questa scelta',
  'game.cz58Entries.more':
    'Aggiungi un "?" da ⅝" alla pila di esche ({left} "?" rimasti su {total})',
  'game.cz58Entries.noneLeft': 'Nessun "?" rimasto: l\'OB ne dà {total}',
  'game.cz58Entries.moreHint':
    "Una pila più alta: il nemico ne vede l'altezza, mai ciò che c'è sotto (ASLRB A12.11)",
  'game.cz58Entries.less': 'Riprendi un "?" da ⅝"',
  'game.cz58Entries.lessBoth':
    'Un "?" non può restare da solo: vengono ripresi entrambi (A12.1 nota 18)',
  'game.cz58Entries.lessOne': 'Un "?" torna nel vassoio',
  'game.cz58Entries.makeSmall': 'Rendi questo "?" da ½"',
  'game.cz58Entries.makeBig': 'Rendi questo "?" da ⅝"',
  'game.cz58Entries.bigByItself':
    'Questo "?" è da ⅝" di per sé: la pila contiene un Gun o un veicolo, di cui mostra l\'arco di tiro (ASLRB A12.2)',
  'game.cz58Entries.backToSmall': 'Torna a un "?" da ½"',
  'game.cz58Entries.makeBigHint':
    'Un "?" dell\'OB può essere invece una pedina da ⅝" (ASLRB A12.2): il nemico vede un "?" da ⅝" con un arco di tiro, come sopra un Gun o un veicolo; orientalo sulla mappa',
  'game.cz58Entries.bigFace': '"?" da ⅝": orienta verso…',
  'game.cz58Entries.bigFaceHint':
    'Arco di tiro: {arc} · scegli un vertice d\'esagono sulla mappa; un "?" da ⅝" ne mostra uno, qualunque cosa ci sia sotto (ASLRB A12.2; Q&A su A2.9, A12.3 & C3.2)',
  'game.cz58Entries.ne': 'NE',
  'game.cz58Entries.e': 'E',
  'game.cz58Entries.se': 'SE',
  'game.cz58Entries.sw': 'SO',
  'game.cz58Entries.w': 'O',
  'game.cz58Entries.nw': 'NO',
  'game.cz58Entries.bigArc': '⅝", arco di tiro {arc}',
  'game.cz58Entries.ownVehicle':
    'Pila di esche da ⅝" che si spaccia per un veicolo, arco di tiro {arc} (solo tu conosci questa scelta)',
  'game.cz58Entries.ownGun':
    'Pila di esche da ⅝" che si spaccia per un Gun in postazione, arco di tiro {arc} (solo tu conosci questa scelta)',
  'game.cz58Entries.concealNone': 'Occulta (nessuno rimasto)',
  'game.cz58Entries.conceal': 'Occulta ({left} "?" rimasti su {total})',
  'game.cz58Entries.noneToPlace':
    'Nessun "?" da piazzare: l\'OB di questo schieramento non ne dà (ASLRB A12.12)',
  'game.cz58Entries.skNoneToPlace': 'Nessuna pedina "?": l\'OB di questo schieramento non ne dà',
  'game.cz58Entries.noneLeftRule': 'Nessun "?" rimasto: l\'OB ne dà {total} (ASLRB A12.12)',
  'game.cz58Entries.skNoneLeft': 'Nessuna pedina "?" rimasta: l\'OB ne dà {total}',
  'game.cz58Entries.skNotTerrain':
    'Non è terreno di occultamento (SK4 8.3): una pedina "?" dell\'OB può essere piazzata solo in giungla, palmeti, kunai, bambù, capanne o edifici',
  'game.cz58Entries.skCovers':
    'Una sola pedina di occultamento copre tutta questa pila; le unità che nessun nemico può vedere sono comunque occultate una volta terminato lo schieramento iniziale di entrambi gli schieramenti',
  'game.cz58Entries.notTerrain':
    'Terreno non elencato in rosso nella tabella dei terreni: lì non si può piazzare alcun "?" dell\'OB (ASLRB A12.12); per un veicolo vale un esagono bosco-strada o frutteto-strada (A12.2)',
  'game.cz58Entries.coversVehicle':
    'Un solo "?" dell\'OB copre tutta questa pila: un "?" da ⅝" con il VCA del veicolo; il suo stato BU/CE e il TCA restano segreti (ASLRB A12.12, A12.2)',
  'game.cz58Entries.covers': 'Un solo "?" dell\'OB copre tutta questa pila (ASLRB A12.12)',
  'game.searchEntries.search': 'Perlustra… · 1 MF',
  'game.searchEntries.searchHint':
    'drm {drm} ({parts}). Il dr finale è il numero dei {n} esagoni accessibili che scegli di NON perlustrare; {own} viene sempre perlustrato. Il movimento finisce qui e la pila è TI fino alla fine del turno del giocatore (ASLRB A12.152)',
  'game.searchEntries.searchHintNoDrm':
    'drm: nessuno. Il dr finale è il numero dei {n} esagoni accessibili che scegli di NON perlustrare; {own} viene sempre perlustrato. Il movimento finisce qui e la pila è TI fino alla fine del turno del giocatore (ASLRB A12.152)',
  'game.searchEntries.confirm': {
    one: '✓ Perlustra {count} esagono',
    other: '✓ Perlustra {count} esagoni',
  },
  'game.searchEntries.leaveOutTitle':
    'Perlustrazione dr {dr} · da escludere {leaveOut} · scelti {chosen}/{leaveOut}',
  'game.searchEntries.mopUpHintOpen':
    'Non controllati: {ranges} (ciascuno entro 2 esagoni). L\'unità diventa TI (niente fuoco, movimento o avanzata in questo turno del giocatore); le unità nascoste nell\'edificio vengono piazzate sotto "?", le esche rimosse; edificio messo in sicurezza se non resta alcun "?": controllo di ogni Location, le unità demoralizzate si arrendono (ASLRB A12.153)',
  'game.searchEntries.mopUpHintControlled':
    'Ogni Location al suolo è controllata. L\'unità diventa TI (niente fuoco, movimento o avanzata in questo turno del giocatore); le unità nascoste nell\'edificio vengono piazzate sotto "?", le esche rimosse; edificio messo in sicurezza se non resta alcun "?": controllo di ogni Location, le unità demoralizzate si arrendono (ASLRB A12.153)',
  'game.searchEntries.mopUpWith': 'Rastrella con…',
  'game.searchEntries.mopUpWithHint':
    "{why}. Aggiungi sulla mappa altri MMC nell'edificio finché ogni Location al suolo che non controlli è entro due esagoni da uno di essi. {base}",
  'game.searchEntries.mopUp': 'Rastrella {building} · TI',
  'game.searchEntries.noUnit': 'Nessuna unità scelta',
  'game.searchEntries.guard':
    "Fai di questa unità la guardia di {unit}, che si arrende (ASLRB A12.153 \"unità a scelta dell'ATTACCANTE all'interno di quell'edificio\", A20.5)",
  'game.searchEntries.guardFirst':
    "Maggiore capacità di guardia rimasta. Fai di questa unità la guardia di {unit}, che si arrende (ASLRB A12.153 \"unità a scelta dell'ATTACCANTE all'interno di quell'edificio\", A20.5)",
  'game.searchEntries.guardUnknown':
    "Fai di questa unità la guardia dell'unità che si arrende (ASLRB A12.153 \"unità a scelta dell'ATTACCANTE all'interno di quell'edificio\", A20.5)",
  'game.searchEntries.guardFirstUnknown':
    "Maggiore capacità di guardia rimasta. Fai di questa unità la guardia dell'unità che si arrende (ASLRB A12.153 \"unità a scelta dell'ATTACCANTE all'interno di quell'edificio\", A20.5)",
  'game.searchEntries.nothingFound': 'NIENTE TROVATO',
  'game.searchEntries.shown': '{units} SCOPERTI',
  'game.searchEntries.dummiesRemoved': 'ESCHE RIMOSSE',
  'game.searchEntries.minefield': 'CAMPO MINATO',
  'game.searchEntries.dummyMinefield': 'CAMPO MINATO FITTIZIO',
  'game.searchEntries.fortified': 'FORTIFICATO',
  'game.searchEntries.secured': 'IN SICUREZZA',
  'game.searchEntries.notSecured': 'NON IN SICUREZZA: RESTA UN "?"',
  'game.searchEntries.hiddenPlaced': 'UNITÀ NASCOSTE SOTTO "?"',
  'game.locationTasks.blaze': 'Un incendio non può essere spento (ASLRB B25.7)',
  'game.locationTasks.flameBeforeMove':
    'Le fiamme si combattono prima che qualsiasi pila si muova (ASLRB B24.72)',
  'game.locationTasks.flameNeedsMmc':
    'Serve qui un MMC in Good Order, non pinned, che non abbia mosso né sparato in questo turno del giocatore (ASLRB B24.72)',
  'game.locationTasks.fightFire': "Combatti l'incendio…{where}",
  'game.locationTasks.fightFireHint':
    'Un DR di sgombero per ogni unità che partecipa: ≤ 2 spegne le fiamme, 3–6 le contiene in questo turno del giocatore; le unità sono TI (ASLRB B24.72)',
  'game.locationTasks.minesBeforeMove':
    "Lo sgombero di un campo minato si dichiara prima che qualsiasi pila si muova (o entrandovi con tutti i MF: clicca l'esagono durante il movimento) (ASLRB B24.74)",
  'game.locationTasks.minesOwnMph': 'I campi minati si sgomberano nella tua MPh (ASLRB B24.74)',
  'game.locationTasks.rubbleOwnMph': 'Le macerie si sgomberano nella tua MPh (ASLRB B24.71)',
  'game.locationTasks.clearanceBeforeMove':
    'Lo sgombero si dichiara prima che qualsiasi pila si muova (ASLRB B24.73, B24.76)',
  'game.locationTasks.notYourPhase': 'Non è la tua fase di sgombero',
  'game.locationTasks.clearanceNeedsMmc':
    'Serve qui un MMC in Good Order, non pinned, che non abbia mosso né sparato in questo turno del giocatore (ASLRB B24.7)',
  'game.locationTasks.clearWire': 'Sgombera il reticolato…',
  'game.locationTasks.clearRubble': 'Sgombera le macerie (Trail Break)…',
  'game.locationTasks.clearMines': 'Sgombera il campo minato (Trail Break)…',
  'game.locationTasks.clearSetDc': 'Rimuovi la DC piazzata{where}…',
  'game.locationTasks.removeRoadblock': 'Rimuovi il blocco stradale ({hexsides})…',
  'game.locationTasks.setDcHint':
    'Rimozione della DC piazzata in {loc}: fanteria in Good Order, non pinned, presente qui e che non abbia mosso né sparato in questo turno del giocatore; un DR finale ≤ 2 alla fine della CCPh la rimuove (-1 per ogni eroe partecipante); ogni unità spuntata è TI per il turno del giocatore (A4.8); entrambi gli schieramenti possono rimuovere una DC piazzata di cui sono a conoscenza (ASLRB B24.75, A23.72)',
  'game.locationTasks.minesHint':
    "Nessun MF, quindi nessun First Fire; TI; un DR finale ≤ 2 alla fine della CCPh piazza un Trail Break attraverso due lati d'esagono a tua scelta; un 12 originale (11–12 se inesperta) infligge una riduzione per perdite a chi sgombera (ASLRB B24.74)",
  'game.locationTasks.rubbleHint':
    "Spende tutti i MF nell'esagono come Hazardous Movement (-2 agli attacchi contro di esse, niente FFMO/FFNAM); un DR finale ≤ 2 alla fine della CCPh piazza un Trail Break attraverso due lati d'esagono a tua scelta (ASLRB B24.71)",
  'game.locationTasks.clearanceHint':
    'DR finale ≤ 2 alla fine della CCPh; ogni unità spuntata è TI per il turno del giocatore (A4.8) (ASLRB {rule})',
  'game.locationTasks.roadblockHint':
    'DR finale ≤ 2 alla fine della CCPh; ogni unità spuntata è TI per il turno del giocatore (A4.8); Hazardous Movement: -2 agli attacchi contro di esse, niente FFMO/FFNAM (A4.62) (ASLRB {rule})',
  'game.endPhaseGuard.commissarSelfRally': {
    one: "{count} commissario politico demoralizzato deve tentare l'auto-raduno (ASLRB A25.221). Non è facoltativo: terminare la Rally Phase tira subito per lui.",
    other:
      "{count} commissari politici demoralizzati devono tentare l'auto-raduno (ASLRB A25.221). Non è facoltativo: terminare la Rally Phase tira subito per loro.",
  },
  'game.endPhaseGuard.commissarRallyAll': {
    one: 'Un commissario politico deve radunare {count} unità demoralizzata della sua Location ("Raduna tutti", ASLRB A25.222). Non è facoltativo: terminare la Rally Phase tira subito per essa, senza DM; un\'unità che fallisce viene sostituita, ridotta o eliminata.',
    other:
      'Un commissario politico deve radunare {count} unità demoralizzate della sua Location ("Raduna tutti", ASLRB A25.222). Non è facoltativo: terminare la Rally Phase tira subito per esse, senza DM; un\'unità che fallisce viene sostituita, ridotta o eliminata.',
  },
  'game.endPhaseGuard.notRallied': {
    one: "{count} unità demoralizzata non ha tentato di radunarsi in questo turno. Il tentativo di raduno è facoltativo ({rule}), ma un'unità che resta demoralizzata non può sparare, muovere né avanzare e deve andare in rotta lontano dal nemico.",
    other:
      "{count} unità demoralizzate non hanno tentato di radunarsi in questo turno. Il tentativo di raduno è facoltativo ({rule}), ma un'unità che resta demoralizzata non può sparare, muovere né avanzare e deve andare in rotta lontano dal nemico.",
  },
  'game.endPhaseGuard.keepDm': {
    one: "{count} unità demoralizzata mantiene la sua pedina DM. Fuori da boschi ed edifici un'unità demoralizzata può mantenere il DM ({rule}), così può ancora andare in rotta nella Rout Phase di questo turno, ma il suo prossimo tentativo di raduno sarà a +4. Per toglierlo, fai clic destro sull'esagono dell'unità e scegli \"Rimuovi DM\" (anche nel menu dell'unità nella pila).",
    other:
      "{count} unità demoralizzate mantengono la loro pedina DM. Fuori da boschi ed edifici un'unità demoralizzata può mantenere il DM ({rule}), così può ancora andare in rotta nella Rout Phase di questo turno, ma il suo prossimo tentativo di raduno sarà a +4. Per toglierlo, fai clic destro sull'esagono di una di esse e scegli \"Rimuovi DM\" (anche nel menu dell'unità nella pila).",
  },
  'game.endPhaseGuard.endRphRoll': 'Terminare la Rally Phase e tirare per loro?',
  'game.endPhaseGuard.endRph': 'Terminare comunque la Rally Phase?',
  'game.endPhaseGuard.commissarTitle': 'Un commissario politico deve radunare',
  'game.endPhaseGuard.rallyDmTitle':
    'Alcune unità demoralizzate potrebbero ancora radunarsi, e alcune mantengono il DM',
  'game.endPhaseGuard.rallyTitle': 'Alcune unità demoralizzate potrebbero ancora radunarsi',
  'game.endPhaseGuard.dmTitle': {
    one: "Un'unità demoralizzata mantiene il DM",
    other: 'Alcune unità demoralizzate mantengono il DM',
  },
  'game.endPhaseGuard.offBoardMph': {
    one: "{count} rinforzo è ancora fuori mappa. Può ancora entrare nell'Advance Phase, ma solo di un esagono, e ogni unità non entrata entro la fine di questo turno viene eliminata ({rule}).",
    other:
      "{count} rinforzi sono ancora fuori mappa. Possono ancora entrare nell'Advance Phase, ma solo di un esagono, e ogni unità non entrata entro la fine di questo turno viene eliminata ({rule}).",
  },
  'game.endPhaseGuard.offBoardLater': {
    one: '{count} rinforzo è ancora fuori mappa. Lo scenario gli permette di entrare in questo turno o in uno successivo, quindi può attendere fuori mappa.',
    other:
      '{count} rinforzi sono ancora fuori mappa. Lo scenario permette loro di entrare in questo turno o in uno successivo, quindi possono attendere fuori mappa.',
  },
  'game.endPhaseGuard.notMoved': {
    one: '{count} unità sulla mappa non si è mossa.',
    other: '{count} unità sulla mappa non si sono mosse.',
  },
  'game.endPhaseGuard.motion': {
    one: '{count} veicolo in Motion deve spendere MP in questa fase, anche solo per fermarsi ({rule}).',
    other:
      '{count} veicoli in Motion devono spendere MP in questa fase, anche solo per fermarsi ({rule}).',
  },
  'game.endPhaseGuard.endMph': 'Terminare comunque la Movement Phase?',
  'game.endPhaseGuard.notEnteredTitle': 'Alcuni rinforzi non sono entrati',
  'game.endPhaseGuard.notMovedTitle': 'Alcune unità non si sono mosse',
  'game.endPhaseGuard.oppTitle': 'Alcuni tiratori in fuoco di opportunità non hanno sparato',
  'game.endPhaseGuard.oppNotFired': {
    one: "{count} unità o arma designata per il fuoco di opportunità non ha sparato. Perde l'occasione: ogni pedina Bounding Fire viene rimossa alla fine dell'AFPh (ASLRB A3.5, A7.25).",
    other:
      "{count} unità o armi designate per il fuoco di opportunità non hanno sparato. Perdono l'occasione: ogni pedina Bounding Fire viene rimossa alla fine dell'AFPh (ASLRB A3.5, A7.25).",
  },
  'game.endPhaseGuard.endAfph': "Terminare comunque l'Advancing Fire Phase?",
  'game.endPhaseGuard.eliminatedTitle': 'Alcuni rinforzi verranno eliminati',
  'game.endPhaseGuard.offBoardAph': {
    one: "{count} rinforzo è ancora fuori mappa. Questa è l'ultima fase in cui può entrare: un'unità non entrata entro la fine dell'Advance Phase del suo turno d'ingresso viene eliminata ({rule}).",
    other:
      "{count} rinforzi sono ancora fuori mappa. Questa è l'ultima fase in cui possono entrare: un'unità non entrata entro la fine dell'Advance Phase del suo turno d'ingresso viene eliminata ({rule}).",
  },
  'game.endPhaseGuard.endAphLose': "Terminare l'Advance Phase e perderli?",
  'game.endPhaseGuard.noAdvanceTitle': 'Nessuna unità è avanzata',
  'game.endPhaseGuard.couldAdvance': {
    one: "{count} unità potrebbe ancora avanzare di un esagono ({rule}), e nessuna è avanzata in questa fase. Avanzare è facoltativo, ma è l'unico modo per entrare in combattimento ravvicinato in questo turno.",
    other:
      "{count} unità potrebbero ancora avanzare di un esagono ({rule}), e nessuna è avanzata in questa fase. Avanzare è facoltativo, ma è l'unico modo per entrare in combattimento ravvicinato in questo turno.",
  },
  'game.endPhaseGuard.endAphNoAdvance': "Terminare l'Advance Phase senza avanzare?",
  'game.session.restoreFailed': 'Impossibile ripristinare la partita salvata: {error}',
  'game.session.replayFailed':
    'La partita registrata non si riproduce con le regole attuali: {error}',
  'game.session.noDecision': 'Nessuna decisione in sospeso',
  'game.session.engineError': 'Errore del motore: {error}',
  'game.session.watching': 'Stai guardando questa partita',
  'game.session.over': 'La partita è finita',
  'game.session.waiting': "In attesa dell'altro giocatore",
  'game.session.loading': 'La posizione è ancora in caricamento',
  'game.session.noView': 'Questa partita non ha una vista per te.',
  'game.logEntries.noModifiers': 'nessun modificatore',
  'game.logEntries.rowAfter': 'Dopo',
  'game.logEntries.rowCheck': 'Test',
  'game.logEntries.rowMove': 'Movimento',
  'game.logEntries.rowThen': 'Poi',
  'game.logEntries.rowCc': 'CC',
  'game.logEntries.rowEnd': 'Fine',
  'game.logEntries.rowNotes': 'Note',
  'game.logEntries.collapse': 'Comprimi',
  'game.logEntries.turn': 'Turno {turn}',
  'game.logEntries.showModifiersLos': 'Mostra tutti i modificatori, e la LOS sulla mappa',
  'game.logEntries.showModifiers': 'Mostra tutti i modificatori',
  'game.logEntries.hideLos': 'Nascondi la LOS',
  'game.logEntries.showShotLos': 'Mostra la LOS di questo colpo sulla mappa',
  'game.logEntries.showInterdictionLos': "Mostra la LOS dell'Interdiction sulla mappa",
  'game.fireSelection.leaderFinal': 'Un leader marcato Final Fire non può usare un SW ({rule})',
  'game.fireSelection.destroyHintAsl':
    'Distruggilo perché il nemico non possa usarlo: conta come uso di un SW, quindi un eroe rinuncia poi al proprio FP in questa fase (ASLRB A9.73, A15.23)',
  'game.fireSelection.offboardNoFire':
    'Le unità fuori mappa non possono sparare: possono solo muovere, nella MPh, finché non entrano in mappa ({rule})',
  'game.fireSelection.notAdjacent':
    'Non adiacente al Fire Group: ogni esagono che spara deve essere adiacente a un altro con uno Squad, un HS o un crew ({rule}). Aggiungi prima una pila intermedia',
  'game.heatOfBattle.hero': 'eroe {numbers}',
  'game.heatOfBattle.woundedHero': 'eroe ferito {numbers}',
  'game.heatOfBattle.hardenFanatic': 'Battle Hardening: Fanatic (A15.3, A10.8)',
  'game.heatOfBattle.harden': 'Battle Hardening: {from} → {to} (A15.3)',
  'game.heatOfBattle.fanaticHint':
    'Diventa Fanatic (morale +1, ASLRB A10.8) e, se demoralizzata o pinned, si raduna; nessuno status superiore con un altro Battle Hardening (A15.3)',
  'game.heatOfBattle.exchanged':
    'Viene sostituita da un {to} non demoralizzato, non pinned, della stessa taglia, che mantiene il suo stato di fuoco e movimento (A15.3)',
  'game.heatOfBattle.exchangedLeader':
    'Viene sostituito da un {to} non demoralizzato, non pinned, che mantiene il suo stato di fuoco e movimento (A15.3)',
  'game.heatOfBattle.refuse': 'Rifiuta il Battle Hardening (A15.3)',
  'game.heatOfBattle.refuseHint':
    "Il Battle Hardening può essere rifiutato: l'unità resta com'è (ASLRB A15.3)",
  'game.heatOfBattle.hardenMark': 'Battle Hardening? · ruota',
  'game.heatOfBattle.directed': 'Diretto dal {leader} eroico: {drm} (A7.531)',
  'game.heatOfBattle.directedHint':
    'Il suo DRM di leadership dirige il Fire Group nella sua Location; allora il suo -1 eroico non si applica (ASLRB A15.21, A7.531)',
  'game.heatOfBattle.heroic': '{leader} eroico: -1 (A15.24)',
  'game.heatOfBattle.heroicHint':
    "Spara il suo FP intrinseco nell'attacco e gli dà -1 per l'eroe, ovunque sia il Fire Group; in tal caso niente DRM di leadership (ASLRB A15.21, A15.24)",
  'game.heatOfBattle.carried': 'Fatti trasportare dal {carrier} (5 PP, A17.2)',
  'game.heatOfBattle.carriedWho': '{wounded}: fatti trasportare dal {carrier} (5 PP, A17.2)',
  'game.heatOfBattle.carriedHint':
    'Il {carrier} lo trasporta per cinque PP: si muovono come una sola pila con i suoi MF, con un carico di cinque PP in più (un MF in meno per ogni PP oltre il suo IPC); il bonus di 2 MF del leader si applica ancora (ASLRB A17.2, A4.42)',
  'game.heatOfBattle.berserkLine':
    "Berserk: morale 10, 8 MF; carica all'inizio della sua MPh (A15.4)",
  'game.heatOfBattle.heroLine': 'Eroe: -1 a qualsiasi attacco a cui partecipa (A15.24)',
  'game.heatOfBattle.heroicLine':
    'Eroe: -1 a qualsiasi attacco a cui partecipa (A15.24); dirige con la sua leadership o spara con il suo DRM eroico, mai entrambi (A15.21)',
  'game.heatOfBattle.carriedLine': 'trasportato dal {carrier} (A17.2)',
  'game.heatOfBattle.carryingLine': 'trasporta il ferito {wounded}: 5 PP (A17.2)',
  'game.heatOfBattle.leadership': 'Leadership {leader} (A15.21)',
  'game.heatOfBattle.chipHeroicHint':
    'Il suo -1 eroico si applica a questo attacco al posto del suo DRM di leadership (ASLRB A15.21, A15.24). Clicca per usare invece la sua leadership',
  'game.heatOfBattle.chipLeadershipHint':
    'Il suo DRM di leadership si applica a questo attacco. Clicca per usare invece il suo -1 eroico: un leader eroico non può combinare i due (ASLRB A15.21, A15.24)',
  'game.prisoners.takes':
    '{guard}: fa prigionieri {units}; capacità di guardia {used} su {capacity} US# (A20.51)',
  'game.prisoners.noRoom':
    '{guard}: nessun posto per nessuno di loro; capacità di guardia {used} su {capacity} US# (A20.51)',
  'game.prisoners.clickAccept': '{text}. Clicca per accettare la resa (A20.21).',
  'game.prisoners.enemy': 'nemico',
  'game.prisoners.refuse': 'Rifiuta: nessuna pietà (A20.3)',
  'game.prisoners.refuseHint':
    'La pila viene eliminata, e le unità {enemy} non si arrenderanno mai più a te con il metodo della RtPh, nemmeno se disorganizzata (A20.3)',
  'game.prisoners.free': 'Libera come unità disarmata: {unit}',
  'game.prisoners.freeHint':
    'Nessuna guardia ha posto per essa: viene liberata come unità disarmata nella sua Location (A20.21, A20.51)',
  'game.prisoners.guard': 'Guardia: {guard} · posto {room} US#',
  'game.prisoners.guardAsNow': 'Guardia: {guard} (attuale) · posto {room} US#',
  'game.prisoners.guardHint':
    '{guard} sorveglia {units}: a scelta di chi cattura tra le unità in grado di farlo (ASLRB A20.5)',
  'game.prisoners.rearm': 'Riarma come {as}',
  'game.prisoners.rearmAsNow': 'Riarma come {as} (attuale)',
  'game.prisoners.rearmHint':
    'Uno Squad/HS di reclute o di coscritti della sua taglia e nazionalità, a scelta del proprietario (ASLRB A20.551)',
  'game.prisoners.transfer': 'Trasferisci {prisoners} a {to}',
  'game.prisoners.transferHint':
    "Sopra un'altra unità nella Location, come un SW (A20.5, A4.431); non costa a nessuna delle due unità la sua azione di RPh/APh",
  'game.prisoners.abandon': 'Abbandona {prisoners}',
  'game.prisoners.abandonHint':
    "Resta prigioniero finché un'unità nemica è nella sua Location, ancora protetto dalle regole di nessuna pietà e di massacro (A20.5, A20.53)",
  'game.prisoners.combine': 'Unisci due HS prigionieri in uno Squad disarmato',
  'game.prisoners.automatic': 'Automatico (A20.51)',
  'game.prisoners.split': 'Dividi {squad} in due HS',
  'game.prisoners.deploy': 'Dividi {guard} (guardia: automatica)',
  'game.prisoners.deployHint':
    'Uno Squad di guardia non demoralizzato si divide in HS in qualsiasi momento, senza NTC (A20.5); i prigionieri restano sopra il primo HS finché ha posto',
  'game.prisoners.massacre': 'Massacra i prigionieri (A20.4) con {unit}: {prisoners}',
  'game.prisoners.massacreHint':
    '{unit} li elimina come suo uso di SW; ELR {enemy} +1, nessuna pietà contro di te (A20.4, A20.3)',
  'game.prisoners.massacreTitle': 'Massacrare i prigionieri?',
  'game.prisoners.massacreEliminates':
    '{unit} elimina {prisoners} (ASLRB A20.4), come suo uso di SW in questa fase.',
  'game.prisoners.massacreElr':
    "L'ELR di ogni unità {enemy} aumenta di uno per il resto dello scenario (al massimo 6).",
  'game.prisoners.massacreNoQuarter':
    'Nessuna pietà: le unità {enemy} non si arrenderanno mai a te con il metodo della RtPh, nemmeno se disorganizzata (A20.3).',
  'game.prisoners.guarded': 'Prigioniero {side}, sorvegliato da {guard} (A20.5)',
  'game.prisoners.abandoned': 'Prigioniero {side}, abbandonato (A20.53)',
  'game.prisoners.unarmed':
    'Disarmato: (1) solo in CC; inesperto; mai demoralizzato, un MC fallito è una riduzione per perdite (A20.5, A20.54, A19.3)',
  'game.prisoners.was': 'Era un {unit}',
  'game.prisoners.escaping': 'In fuga in questa CCPh (A20.55)',
  'game.prisoners.guardLine': 'Guardia di {prisoners}: {us} su {capacity} US# (A20.51)',
  'game.prisoners.guardLineOver':
    'Guardia di {prisoners}: {us} su {capacity} US# (A20.51); oltre il proprio US#: solo CC, niente SW (A20.52)',
  'game.prisoners.noQuarter':
    '{side}: nessuna pietà (ASLRB A20.3): le unità {enemy} non si arrendono mai a loro con il metodo della RtPh',
  'game.prisoners.noQuarterMassacre':
    '{side}: nessuna pietà (ASLRB A20.3): le unità {enemy} non si arrendono mai a loro con il metodo della RtPh; dopo un massacro, ELR {enemy} +1 (A20.4)',
  'game.prisoners.chooseGuardMark': 'scegli la guardia · ruota',
  'game.prisoners.rearmMark': 'riarma come · ruota',
  'game.molotov.need': 'test MOL dr ≤ {need}',
  'game.molotov.needNotes': 'test MOL dr ≤ {need} ({notes})',
  'game.molotov.roleWithOwnFp': 'il suo FP spara insieme',
  'game.molotov.roleOwnFpLeftOut': 'il solo MOL, senza il suo FP (ASLRB A7.353)',
  'game.molotov.roleAlone': 'il solo MOL (ASLRB A22.611)',
  'game.molotov.throws':
    '{name} lancia: {need}; superato, +4 FP dopo ogni modifica (ASLRB A22.611); {role}; un dr colorato 1 appicca fiamme nella Location bersaglio, un dado colorato 6 demoralizza il lanciatore, annulla il suo FP e il MOL e appicca fiamme nella sua (ASLRB A22.6111)',
  'game.molotov.throwsAfv':
    "{name} lancia: {need}; superato, il DR dell'attacco è il DR di To Kill del MOL (ASLRB A22.612); {role}; un dr colorato 1 appicca fiamme nella Location bersaglio, un dado colorato 6 demoralizza il lanciatore, annulla il suo FP e il MOL e appicca fiamme nella sua (ASLRB A22.6111)",
  'game.molotov.front': 'frontale',
  'game.molotov.side': 'laterale',
  'game.molotov.rear': 'posteriore',
  'game.molotov.tkSameHex': 'Final TK# {tk} ({why})',
  'game.molotov.tkFacing': 'Final TK# {tk} contro il suo lato {facing} da questo esagono',
  'game.molotov.tkFacings':
    'Final TK# {tk} contro il suo lato {hullFacing} (scafo) o {turretFacing} (torretta) da questo esagono',
  'game.molotov.tkHullTurret':
    'Final TK# {hull} con un colpo allo scafo (il suo lato {hullFacing}), {turret} con un colpo alla torretta (il suo {turretFacing}); scafo o torretta secondo il DR (ASLRB C3.9)',
  'game.molotov.ownHexRear': 'dal suo stesso esagono un colpo posteriore, ASLRB A22.612',
  'game.molotov.noThrower':
    "Nessuna unità del Fire Group può lanciare un MOL: il MOL è un SW intrinseco di un'unità Personnel (ASLRB A22.61)",
  'game.molotov.unitWhy': '{unit}: {why}',
  'game.molotov.chooseThrower':
    'Scegli il lanciatore sulla mappa: {throwers} (ASLRB A22.611); un dr colorato 1 appicca fiamme nella Location bersaglio, un dado colorato 6 demoralizza il lanciatore, annulla il suo FP e il MOL e appicca fiamme nella sua (ASLRB A22.6111)',
  'game.molotov.throwerNeed': '{unit} dr ≤ {need}',
  'game.molotov.fire': 'Spara con un MOL',
  'game.molotov.onlyAfvs':
    'Lì si vedono solo AFV: un MOL attacca un AFV predesignandolo, {entries} (ASLRB A22.612); l\'attacco sull\'IFT di "Spara con un MOL" è contro unità non corazzate (A22.611)',
  'game.molotov.molAt': 'MOL contro {vehicle}',
  'game.molotov.molAtConcealed': 'MOL contro il "?" da 5/8" (un AFV, se ce n\'è uno)',
  'game.molotov.concealedHint':
    "Predesigna l'AFV occultato che potrebbe esserci sotto: il DR dell'attacco è un DR di To Kill del MOL su TK {tk} (+2 scoperto o +1 CE, -2 in movimento, +1 contro il lato posteriore, +1 dall'alto; ASLRB A22.612, C7.21, C7.22); un veicolo lì perde il suo \"?\"; una pila di esche viene rimossa.",
  'game.molotov.afvHint': 'To Kill del MOL su TK {tk} (ASLRB A22.612).',
  'game.molotov.afvHintFinal':
    "{final}: TK {tk}; un DR dell'attacco inferiore lo rende un relitto in fiamme, uguale lo elimina (ASLRB A22.612, C7.5); altrimenti il suo crew vulnerabile subisce il FP delle armi leggere + 4 con lo stesso DR, e il resto della Location il FP delle armi leggere.",
  'game.molotov.afvHintFinalMods':
    "{final}: TK {tk}, {mods}; un DR dell'attacco inferiore lo rende un relitto in fiamme, uguale lo elimina (ASLRB A22.612, C7.5); altrimenti il suo crew vulnerabile subisce il FP delle armi leggere + 4 con lo stesso DR, e il resto della Location il FP delle armi leggere.",
  'game.molotov.tagNoMol': '{unit} · NIENTE MOL',
  'game.molotov.tagNeed': '{unit} · dr ≤ {need}',
  'game.molotov.cardPrisoner': 'MOL (SW intrinseco): un prigioniero non ne ha (ASLRB A20.5)',
  'game.molotov.cardUnarmed': "MOL (SW intrinseco): un'unità disarmata non ne ha (ASLRB A20.551)",
  'game.molotov.cardBroken':
    "MOL (SW intrinseco): nessuno da demoralizzata: solo un'unità in Good Order lo usa (ASLRB A22.61)",
  'game.molotov.cardMelee':
    'MOL (SW intrinseco): nessuno in combattimento ravvicinato (ASLRB A22.61)',
  'game.molotov.cardPinned': 'MOL (SW intrinseco): nessuno da pinned (ASLRB A7.8)',
  'game.molotov.cardNeed': 'dr ≤ {need}',
  'game.molotov.cardCannotPass': 'impossibile da superare',
  'game.molotov.card':
    'MOL (SW intrinseco): test MOL {inf} contro un non-AFV, {afv} contro un AFV ({fp} FP in un attacco PBF/TPBF, ASLRB A22.6, A22.611)',
  'game.molotov.cardUsed':
    'MOL (SW intrinseco): test MOL {inf} contro un non-AFV, {afv} contro un AFV ({fp} FP in un attacco PBF/TPBF, ASLRB A22.6, A22.611); ha fatto il test MOL in questa fase: nessun altro SW (ASLRB A22.611)',
  'game.molotov.cardDff':
    'MOL (SW intrinseco): test MOL {inf} contro un non-AFV, {afv} contro un AFV ({fp} FP in un attacco PBF/TPBF, ASLRB A22.6, A22.611); test fatto in Defensive First Fire: niente MOL in Final Fire (ASLRB A22.611)',
  'game.molotov.cardUsedDff':
    'MOL (SW intrinseco): test MOL {inf} contro un non-AFV, {afv} contro un AFV ({fp} FP in un attacco PBF/TPBF, ASLRB A22.6, A22.611); ha fatto il test MOL in questa fase: nessun altro SW (ASLRB A22.611); test fatto in Defensive First Fire: niente MOL in Final Fire (ASLRB A22.611)',
  'game.molotov.detailMol': 'MOL TK {tk}',
  'game.molotov.detailMolMods': 'MOL TK {tk} {mods}',
  'game.molotov.detailFt': 'Lanciafiamme TK {tk}',
  'game.molotov.detailFtMods': 'Lanciafiamme TK {tk} {mods}',
  'game.molotov.detailMolFinal':
    '{weapon} = Final TK {final} · distrugge con {final} o meno: sotto un relitto in fiamme, uguale eliminato (ASLRB A22.612, C7.5)',
  'game.molotov.detailMolFinalDrm':
    '{weapon} = Final TK {final} · DRM {drm} · distrugge con {final} o meno: sotto un relitto in fiamme, uguale eliminato (ASLRB A22.612, C7.5)',
  'game.molotov.detailFtFinal':
    '{weapon} = Final TK {final} · distrugge con {final} o meno (ASLRB C7.5)',
  'game.molotov.detailFtFinalDrm':
    '{weapon} = Final TK {final} · DRM {drm} · distrugge con {final} o meno (ASLRB C7.5)',
  'game.molotov.kindle': 'Test dr ≤ {check}, poi DR ≥ {kindle} · {chance}',
  'game.czWindowsModel.ownerStrip':
    'Un "?" nemico ha agito dove la tua unità occultata o nascosta lo vede',
  'game.czWindowsModel.ownerDeny': 'Il nemico può ottenere "?" ora',
  'game.czWindowsModel.ownerChecks':
    'La tua pila "?" viene attaccata fuori da ogni LOS nemica in Good Order',
  'game.czWindowsModel.ownerPaatc':
    'Un veicolo nemico entra nella Location delle tue unità "?" o nascoste',
  'game.czWindowsModel.ownerWa': 'Un nemico rivendica il Wall Advantage contro la tua pila "?"',
  'game.czWindowsModel.ownerInterdict':
    'Unità nemiche vanno in rotta nella LOS delle tue pile "?" o di dove puoi nascondere unità',
  'game.czWindowsModel.ownerSearchCasualty':
    'Il nemico ha perlustrato o rastrellato: puoi effettuare un dr di perdite da perlustrazione',
  'game.czWindowsModel.ownerForceOut':
    'Le tue unità occultate o nascoste possono vedere un Gun nemico nascosto o un veicolo occultato fuori dal terreno di occultamento, o un veicolo nascosto lungo una strada',
  'game.czWindowsModel.ownerSniperForfeit':
    'Il tuo dr del cecchino è efficace: attacca, o rinunciaci per riposizionare la pedina cecchino',
  'game.czWindowsModel.ownerSniperReveal':
    'Un cecchino nemico sceglie tra esagoni equidistanti in base al TEM: puoi rivelarvi fortificazioni nascoste',
  'game.czWindowsModel.ownerSniperCheck':
    "L'attacco del cecchino nemico è risolto: le tue unità idonee qui possono effettuare un test del cecchino (diventano TI)",
  'game.czWindowsModel.waitingStrip':
    'Il nemico può smascherare un "?" o un\'unità nascosta che vede questo',
  'game.czWindowsModel.waitingDeny':
    'Il nemico può rinunciare a unità nascoste per impedirti di ottenere "?"',
  'game.czWindowsModel.waitingChecks': 'Il nemico dichiara i test della pila "?" attaccata',
  'game.czWindowsModel.waitingPaatc': 'Il nemico può rivelare unità qui o effettuare un PAATC',
  'game.czWindowsModel.waitingWa':
    'La pila "?" nemica: mostrare un\'unità o rinunciare al Wall Advantage',
  'game.czWindowsModel.waitingInterdict':
    'Le pile "?" o le unità nascoste nemiche possono smascherarsi per applicare l\'Interdiction o forzare un cambio di percorso',
  'game.czWindowsModel.waitingSearchCasualty':
    'Il nemico può effettuare un dr di perdite da perlustrazione',
  'game.czWindowsModel.waitingForceOut':
    'Il nemico può smascherare un "?" o un\'unità nascosta per costringere le tue unità nascoste o occultate a rivelarsi',
  'game.czWindowsModel.waitingSniperForfeit':
    'Il dr del cecchino nemico è efficace: il nemico attacca, o vi rinuncia per riposizionare la sua pedina cecchino',
  'game.czWindowsModel.waitingSniperReveal':
    'Il tuo cecchino confronta il TEM di esagoni equidistanti: il nemico può rivelarvi fortificazioni nascoste',
  'game.czWindowsModel.waitingSniperCheck':
    "L'attacco del tuo cecchino è risolto: il nemico può effettuare un test del cecchino contro il tuo cecchino",
  'game.czWindowsModel.spectatorSniperForfeit':
    'Il dr del cecchino {owner} è efficace: lo schieramento {owner} attacca, o vi rinuncia per riposizionare la sua pedina cecchino',
  'game.czWindowsModel.spectatorSniperReveal':
    'Il cecchino {enemy} confronta il TEM di esagoni equidistanti: lo schieramento {owner} può rivelarvi fortificazioni nascoste',
  'game.czWindowsModel.spectatorSniperCheck':
    "L'attacco del cecchino {enemy} è risolto: lo schieramento {owner} può effettuare un test del cecchino contro di esso",
  'game.czWindowsModel.spectatorChoice': 'La scelta dello schieramento {owner} riguardo ai "?"',
  'game.czWindowsModel.waitingChoice': 'Un\'attesa fissa per una scelta riguardo ai "?"',
  'game.czWindowsModel.ownerChoice': 'Una scelta riguardo ai tuoi "?"',
  'game.czWindowsModel.barSideSniper':
    "Un'attesa fissa per la scelta del cecchino dello schieramento {side}",
  'game.czWindowsModel.barSide':
    'Un\'attesa fissa per la scelta dello schieramento {side} riguardo ai "?"',
  'game.czWindowsModel.barMineSniper': "Un'attesa fissa per la tua scelta del cecchino",
  'game.czWindowsModel.barOtherSniper':
    "Un'attesa fissa per la scelta del cecchino dell'altro schieramento",
  'game.czWindowsModel.yes': 'SÌ',
  'game.czWindowsModel.no': 'NO',
  'game.czWindowsModel.checksTag': { one: '{count} TEST', other: '{count} TEST' },
  'game.czWindowsModel.checksHint': {
    one: 'Tira {count} test di morale di livello 7; una pila di esche sparisce al primo fallimento o Pin (A12.14); una pila reale tira per le sue unità',
    other:
      'Tira {count} test di morale di livello 7; una pila di esche sparisce al primo fallimento o Pin (A12.14); una pila reale tira per le sue unità',
  },
  'game.czWindowsModel.stripYes':
    'Smascherati per un momento: la tua unità viene mostrata, mantiene il suo "?", e il "?" nemico viene rimosso (A12.14)',
  'game.czWindowsModel.stripNo': 'Mantieni il tuo "?": il nemico mantiene il suo',
  'game.czWindowsModel.paatcYes':
    'Rivela la pila e le unità nascoste qui invece di effettuare il PAATC (A12.41); non succede nulla dove nessuno dovrebbe effettuarlo',
  'game.czWindowsModel.paatcNo':
    'Effettua il PAATC combinato (una pila di esche a morale di livello 7); le unità nascoste che lo superano restano nascoste (A12.41, A12.3); nessun tiro dove nessuno dovrebbe effettuarlo',
  'game.czWindowsModel.waYes':
    "Mostra per un momento un'unità che non sia un'esca e mantieni il Wall Advantage (B9.324)",
  'game.czWindowsModel.waNo': 'Rinuncia al Wall Advantage (B9.324)',
  'game.czWindowsModel.forceOutYes':
    'Smascherati per un momento: una tua unità che vede un Gun nemico nascosto fuori dal terreno di occultamento, un veicolo occultato o un Gun non in postazione fuori da esso o in Motion, o un veicolo nascosto lungo un bosco-strada o frutteto-strada, viene mostrata (mantiene il suo "?"; una nascosta passa sotto un "?") e il nemico si rivela (A12.14, A12.34, A12.2, A12.3)',
  'game.czWindowsModel.forceOutNo': 'Mantieni i tuoi "?" e le unità nascoste come sono',
  'game.czWindowsModel.attackTag': 'ATTACCA',
  'game.czWindowsModel.attackHint': 'Usa il dr efficace: il cecchino attacca (A14.2, A14.3)',
  'game.czWindowsModel.forfeitTag': 'RINUNCIA · SPOSTA IL CECCHINO',
  'game.czWindowsModel.forfeitHint':
    'Rinuncia a questo attacco e riposiziona la pedina cecchino, entro gli stessi requisiti di piazzamento (A14.2)',
  'game.czWindowsModel.searchCasualtyYes':
    "Tira il dr di perdite da perlustrazione: un dr finale ≤ 1 infligge una riduzione per perdite a un'unità che perlustra (A12.154); nessun tiro dove non se ne ha diritto",
  'game.czWindowsModel.searchCasualtyNo': 'Non effettuare alcun dr di perdite',
  'game.czWindowsModel.stayHiddenTag': 'RESTA NASCOSTO',
  'game.czWindowsModel.denyTag': 'IMPEDISCI',
  'game.czWindowsModel.stayHiddenHint': 'Resta nascosto, alla fine',
  'game.czWindowsModel.denyHint':
    'Rinuncia all\'HIP sotto un "?" per impedire al nemico di ottenere "?" (A12.32)',
  'game.czWindowsModel.denyNoneTag': 'TUTTI RESTANO NASCOSTI',
  'game.czWindowsModel.denyNoneHint':
    'Ogni unità nascosta resta nascosta; il nemico può ottenere "?" (A12.32)',
  'game.czWindowsModel.fortifiedBuilding': 'Location di edificio fortificato',
  'game.czWindowsModel.keepHiddenTag': 'TIENI NASCOSTO',
  'game.czWindowsModel.revealTag': 'RIVELA',
  'game.czWindowsModel.keepHiddenHint': 'Tieni nascosto, alla fine: {what}',
  'game.czWindowsModel.revealHint':
    'Rivela: {what}; il suo TEM conta allora nel confronto del cecchino (A14.21, A12.33)',
  'game.czWindowsModel.revealNoneTag': 'TIENI TUTTO NASCOSTO',
  'game.czWindowsModel.revealNoneHint':
    'Non rivelare nulla: il confronto usa ciò che vede il nemico (A14.21)',
  'game.czWindowsModel.leaveOutTag': 'ESCLUDI',
  'game.czWindowsModel.joinCheckTag': 'PARTECIPA',
  'game.czWindowsModel.leaveOutHint': '{unit} non effettua il test del cecchino, alla fine',
  'game.czWindowsModel.joinCheckHint':
    '{unit} partecipa al test del cecchino e diventa TI (A14.4, A4.8); un "?" si perde nella LOS di un nemico in Good Order (A12.141)',
  'game.czWindowsModel.checkGoTag': 'TEST DEL CECCHINO · DRM {drm}',
  'game.czWindowsModel.checkGoHint':
    'Un unico DR combinato: un DR finale ≤ 2 elimina il cecchino nemico, un 3 lo rende pinned; ogni unità partecipante diventa TI (A14.4)',
  'game.czWindowsModel.checkGoHintWhy':
    'Un unico DR combinato ({why}): un DR finale ≤ 2 elimina il cecchino nemico, un 3 lo rende pinned; ogni unità partecipante diventa TI (A14.4)',
  'game.czWindowsModel.noCheckTag': 'NESSUN TEST',
  'game.czWindowsModel.noCheckHint':
    'Non effettuare alcun test del cecchino: nessuna unità diventa TI (A14.4)',
  'game.czWindowsModel.keepTag': 'TIENI "?"',
  'game.czWindowsModel.unmaskTag': 'SMASCHERA',
  'game.czWindowsModel.keepHint': 'Tieni questo "?"',
  'game.czWindowsModel.interdictStackHint':
    'Rinuncia a questo "?" per applicare l\'Interdiction o forzare un cambio di percorso (A10.533)',
  'game.czWindowsModel.interdictUnitHint':
    "Rinuncia all'HIP e diventa noto per applicare l'Interdiction o forzare un cambio di percorso (A12.32, A10.533)",
  'game.czWindowsModel.keepAllTag': 'TIENI TUTTO',
  'game.czWindowsModel.keepAllHint':
    'Tieni ogni "?" e lascia nascosta ogni unità nascosta: nessuna Interdiction o cambio di percorso da parte loro (A10.533)',
  'game.czWindowsModel.orderStrip': 'Smascherati per togliere i "?"',
  'game.czWindowsModel.stackStripOn':
    'Attivo: quando un "?" nemico che questa pila vede entro 16 esagoni agisce, un\'unità reale qui viene mostrata per un momento (mantiene il suo "?") così quello del nemico viene rimosso (A12.14)',
  'game.czWindowsModel.stackStripOff':
    'Disattivo: quando un "?" nemico che questa pila vede entro 16 esagoni agisce, un\'unità reale qui viene mostrata per un momento (mantiene il suo "?") così quello del nemico viene rimosso (A12.14)',
  'game.czWindowsModel.rollsAs': {
    one: 'Tira come {count} unità',
    other: 'Tira come {count} unità',
  },
  'game.czWindowsModel.rollsAsHint': {
    one: 'Attaccata fuori da ogni LOS nemica, questa pila di esche dichiara {count} test di morale di livello 7 (A12.14); clicca per {next}',
    other:
      'Attaccata fuori da ogni LOS nemica, questa pila di esche dichiara {count} test di morale di livello 7 (A12.14); clicca per {next}',
  },
  'game.czWindowsModel.orderPaatc': 'Rivelati invece del PAATC',
  'game.czWindowsModel.stackPaatcOn':
    'Attivo: un veicolo nemico che entra qui trova la pila rivelata (A12.41)',
  'game.czWindowsModel.stackPaatcOff':
    'Disattivo: un veicolo nemico che entra qui fa effettuare alla pila il PAATC combinato (una pila di esche a morale di livello 7) (A12.41)',
  'game.czWindowsModel.orderWa': 'Mostrati per tenere il WA',
  'game.czWindowsModel.stackWaOn':
    "Attivo: a un nemico che rivendica il Wall Advantage contro questa pila viene mostrata un'unità che non sia un'esca e la rivendicazione è respinta (B9.324)",
  'game.czWindowsModel.stackWaOff':
    'Disattivo: un nemico che rivendica il Wall Advantage contro questa pila lo ottiene (B9.324)',
  'game.czWindowsModel.orderForceOut': 'Smascherati per stanare',
  'game.czWindowsModel.stackForceOutOn':
    'Attivo: all\'inizio di ogni RPh un\'unità reale qui che vede un Gun nemico nascosto fuori dal terreno di occultamento, o un veicolo occultato fuori da esso o in Motion, viene mostrata per un momento (mantiene il suo "?") e lo costringe a rivelarsi (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.stackForceOutOff':
    "Disattivo: all'inizio di ogni RPh un'unità reale qui che vede un Gun nemico nascosto fuori dal terreno di occultamento, o un veicolo occultato fuori da esso o in Motion, resta mascherata (A12.14, A12.34, A12.2)",
  'game.czWindowsModel.orderInterdict': "Smascherati per l'Interdiction",
  'game.czWindowsModel.stackInterdictOn':
    'Attivo: nella fase di rotta nemica, e al termine di ogni rotta nemica nella sua LOS, questa pila rinuncia al suo "?" per applicare l\'Interdiction e forzare cambi di percorso (A10.533)',
  'game.czWindowsModel.stackInterdictOff':
    'Disattivo: nella fase di rotta nemica, e al termine di ogni rotta nemica nella sua LOS, questa pila mantiene il suo "?" (A10.533)',
  'game.czWindowsModel.hiddenStripOn':
    'Attivo: questa unità nascosta passa sotto un "?" e viene mostrata per un momento quando un "?" nemico che vede agisce (A12.14; Q&A su A12.31 & A12.32)',
  'game.czWindowsModel.hiddenStripOff':
    'Disattivo: questa unità nascosta resta nascosta quando un "?" nemico che vede agisce (A12.14; Q&A su A12.31 & A12.32)',
  'game.czWindowsModel.hiddenForceOutOn':
    'Attivo: all\'inizio di ogni RPh questa unità nascosta passa sotto un "?", viene mostrata per un momento e costringe a rivelarsi un Gun nemico nascosto fuori dal terreno di occultamento, o un veicolo occultato fuori da esso o in Motion, che vede (A12.14, A12.34)',
  'game.czWindowsModel.hiddenForceOutOff':
    "Disattivo: all'inizio di ogni RPh questa unità nascosta resta nascosta a un Gun nemico nascosto fuori dal terreno di occultamento, o a un veicolo occultato fuori da esso o in Motion, che vede (A12.14, A12.34)",
  'game.czWindowsModel.hiddenInterdictOn':
    "Attivo: nella fase di rotta nemica, e al termine di ogni rotta nemica nella sua LOS, questa unità nascosta rinuncia all'HIP e diventa nota per applicare l'Interdiction e forzare cambi di percorso (A12.32, A10.533)",
  'game.czWindowsModel.hiddenInterdictOff':
    'Disattivo: nella fase di rotta nemica, e al termine di ogni rotta nemica nella sua LOS, questa unità nascosta resta nascosta (A12.32, A10.533)',
  'game.czWindowsModel.orderDeny': 'Rivelati per impedire i "?"',
  'game.czWindowsModel.hiddenDenyOn':
    'Attivo: alla fine del turno del giocatore nemico questa unità nascosta rinuncia all\'HIP sotto un "?" per impedire al nemico di ottenere "?" (A12.32)',
  'game.czWindowsModel.hiddenDenyOff':
    'Disattivo: alla fine del turno del giocatore nemico questa unità nascosta resta nascosta (A12.32)',
  'game.czWindowsModel.hiddenPaatcOn':
    'Attivo: un veicolo nemico che entra qui trova questa unità nascosta rivelata (A12.41, A12.3)',
  'game.czWindowsModel.hiddenPaatcOff':
    'Disattivo: un veicolo nemico che entra qui fa effettuare a questa unità nascosta il PAATC combinato; se lo supera, resta nascosta (A12.41, A12.3)',
  'game.czWindowsModel.unitOrder': '{unit}: {order}',
  'game.ordnance.removedOnX': 'X{x}: rimosso con un DR di TH originale ≥ {x}',
  'game.ordnance.oneShot': 'un solo colpo',
  'game.ordnance.malfunctionsOnB': 'B{b}: guasto con un DR di TH originale ≥ {b}',
  'game.compass.n': 'N',
  'game.compass.ne': 'NE',
  'game.compass.e': 'E',
  'game.compass.se': 'SE',
  'game.compass.s': 'S',
  'game.compass.sw': 'SO',
  'game.compass.w': 'O',
  'game.compass.nw': 'NO',
  'game.ordnance.spine': 'vertice {spine}',
  'game.ordnance.awayFromMap': "circa {direction} (verso l'esterno della mappa)",
  'game.ordnance.off': 'fuori mappa',
  'game.ordnance.directedBy': '{shot} · diretto da {leader}',
  'game.ordnance.directedHint':
    '{hint}; il DRM di leadership del {leader} modifica il DR di To Hit, e non dirige altro fuoco in questa fase',
  'game.spotters.entry': 'Designa uno Spotter per il {mortar}…',
  'game.spotters.entryOne': 'Designa il {spotter} come Spotter per il {mortar}',
  'game.spotters.entrySpotted': 'Spotter per il {mortar}: {spotter}',
  'game.spotters.hint':
    "Un'unità in Good Order nell'esagono del mortaio o adiacente osserva per esso: il mortaio può allora sparare su qualsiasi bersaglio nella LOS dello Spotter, a +2 To Hit e con un ROF in meno, e l'osservazione è l'uso di un SW da parte dello Spotter (ASLRB C9.3)",
  'game.spotters.none':
    "Nessuna unità in Good Order nell'esagono del mortaio o adiacente può esserne lo Spotter (ASLRB C9.3)",
  'game.spotters.tag': '{unit} osserva',
  'game.spotters.tagHint': 'Designa il {unit} come Spotter del {mortar} (ASLRB C9.3)',
  'game.spotters.pickWho': 'Chi osserva per il {mortar}?',
  'game.spotters.spottedBy': '{shot} · osservato da {spotter} (+2)',
  'game.spotters.spottedHint':
    '{hint}; tracciato dalla LOS del {spotter} e dalle sue Hindrance, +2 To Hit e un ROF in meno, il {spotter} usa un SW in questa fase (ASLRB C9.3, C9.31)',
  'game.ordnance.infantry': 'Fanteria',
  'game.ordnance.area': 'Area',
  'game.ordnance.ife': 'IFE',
  'game.ordnance.canister': 'Canister',
  'game.ordnance.vehicle': 'Vehicle',
  'game.ordnance.shotLabel': '{type} · {ammo}',
  'game.ordnance.shotLabelDepletion': '{type} · {ammo} (esaur. {depletion})',
  'game.ordnance.noVehicle': 'Nessun veicolo nemico in vista da puntare',
  'game.ordnance.latwEffect':
    '{toHit}; un colpo su fanteria in un edificio attacca sulla colonna {fp} ({critical} con un colpo critico, un 2 originale); {removal}',
  'game.ordnance.heatTable': 'HEAT · tabella To Hit {type}',
  'game.ordnance.heatNoBackblast': 'HEAT · +2 To Hit (niente Backblast)',
  'game.ordnance.heatBackblast': 'HEAT · subisci il Backblast',
  'game.ordnance.buildingDrm': 'Sparando da un edificio: DRM To Hit +2; {effect}',
  'game.ordnance.buildingBackblast':
    'Sparando da un edificio: tutti in questo esagono subiscono un attacco da 1 FP sul dr colorato, senza TEM; {effect}',
  'game.ordnance.latwVehicleEffect':
    '{toHit}; punta un veicolo nemico: un colpo tira il To Kill (HEAT TK {tk}) meno il fattore di corazzatura colpito; colpo critico con un 2 originale',
  'game.ordnance.vehicleHeat': 'Vehicle · HEAT',
  'game.ordnance.vehicleHeatNoBackblast': 'Vehicle · HEAT · +2 To Hit (niente Backblast)',
  'game.ordnance.vehicleHeatBackblast': 'Vehicle · HEAT · subisci il Backblast',
  'game.ordnance.placesWpAll':
    'piazza WP (+2, disperso +1); ogni unità nella Location, anche amica, subisce un NMC (non un AFV CT buttoned-up)',
  'game.ordnance.placesWpHit': 'piazza WP (+2, disperso +1); le unità colpite subiscono un NMC',
  'game.ordnance.placesSmoke': 'piazza Smoke (+3 nella PFPh, dispersa +2 nella DFPh)',
  'game.ordnance.hitColumn': 'un colpo attacca sulla colonna {column}',
  'game.ordnance.hitColumnNoRof': 'un colpo attacca sulla colonna {column}; niente ROF',
  'game.ordnance.ittHint': 'Infantry Target Type: TEM sul DR di To Hit',
  'game.ordnance.attSmokeHint': 'Area Target Type: numeri To Hit rossi',
  'game.ordnance.attHint': "Area Target Type: numeri To Hit rossi, TEM sull'IFT",
  'game.ordnance.gunHint': '{type}; {effect}',
  'game.ordnance.gunHintDepletion':
    "{type}; {effect}; Depletion Number {depletion}: il Gun ce l'ha con un DR di TH originale inferiore a {depletion}, solo per questo colpo con {depletion}, mai sopra (e allora non ha sparato)",
  'game.ordnance.mgVehicleHint':
    'Punta un AFV nemico sulla riga All MG della tabella To Hit, entro la gittata normale della MG ({range} esagoni) e senza FP dimezzato ({rule}): un colpo tira il To Kill (TK {tk1} a 1 esagono, {tk6} a 6) meno il fattore di corazzatura colpito; niente colpo critico',
  'game.ordnance.vehicleHint':
    'Punta un veicolo nemico: un colpo tira il To Kill ({ammo} TK {tk1} a 1 esagono, {tk6} a 6, {tk12} a 12) meno il fattore di corazzatura colpito; colpo critico con un 2 originale',
  'game.ordnance.deliberateImmobilization': 'Vehicle · {ammo} · Deliberate Immobilization',
  'game.ordnance.deliberateImmobilizationHint':
    "Case G +5 To Hit, a 6 esagoni o meno, solo se il Basic TK# ({tk}) supera l'AF di scafo più basso del bersaglio e questo non è né in scafo defilato né Immobilized: un colpo allo scafo lo immobilizza, un colpo alla torretta non fa nulla; niente DR di To Kill, niente DRM di acquisizione (ASLRB C5.7-C5.72)",
  'game.ordnance.mpSplit': '{shot} · un MP',
  'game.ordnance.mpSplitHint':
    'Usa un MP speso qui dal veicolo, qualunque Case J dia, tenendo il resto per altri colpi (ASLRB C6.17: es. J2, J1, J1, J, J su cinque MP); il colpo semplice usa il minor numero di MP per il miglior Case J',
  'game.ordnance.latwWpEffect':
    'Area Target Type sulla sua tabella To Hit ({toHit}); il TEM del bersaglio conta solo nel NMC da WP; WP esaurito con un DR originale ≥ {depletion} (ASLRB C13.46, C8.9)',
  'game.ordnance.wpNoBackblast': 'WP (esaur. {depletion}) · +2 To Hit (niente Backblast)',
  'game.ordnance.wpBackblast': 'WP (esaur. {depletion}) · subisci il Backblast',
  'game.ordnance.ifeLabel': 'IFE ({fp} FP)',
  'game.ordnance.ifeHint':
    "Sull'IFT come una mitragliatrice: nessun tiro To Hit, ROF ridotto di uno",
  'game.ordnance.canisterLabel': 'Canister (C{depletion}, {fp} FP)',
  'game.ordnance.canisterHint':
    "Nessun tiro To Hit: sparato su un vertice a due lati d'esagono di distanza, attacca sull'IFT ogni Location lì; scegli il vertice sulla mappa",
  'game.sniper.sanNone':
    "Sniper Activation Number: lo Starter Kit non ha cecchini, quindi non c'è nulla contro cui tirare",
  'game.sniper.san': 'Sniper Activation Number {san} (ASLRB A14.1)',
  'game.sniper.sanBelow2':
    'Sniper Activation Number {san}: inferiore a 2, quindi questo schieramento non ha cecchino (ASLRB A14.01, A14.1)',
  'game.sniper.sanRemoved':
    'Sniper Activation Number {now} ({printed} sulla scheda): il suo cecchino è stato eliminato finché il SAN è sceso sotto 2, quindi la pedina viene rimossa e questo schieramento non effettua altri attacchi del cecchino (ASLRB A14.1, A14.4)',
  'game.sniper.sanActive':
    "Sniper Activation Number {san}: un DR originale di TH, MC, TC, IFT o di trinceramento pari a esso, effettuato dall'altro schieramento in una fase di fuoco o nella MPh, richiede un attacco del cecchino (ASLRB A14.1)",
  'game.sniper.sanActiveReduced':
    "Sniper Activation Number {now}; {printed} sulla scheda, ora {now} (ASLRB A14.4): un DR originale di TH, MC, TC, IFT o di trinceramento pari a esso, effettuato dall'altro schieramento in una fase di fuoco o nella MPh, richiede un attacco del cecchino (ASLRB A14.1)",
  'game.sniper.otherRepositions':
    'Lo schieramento {side} ha rinunciato a un dr del cecchino efficace e sta riposizionando la pedina cecchino, in un esagono non occupato entro sei esagoni dal maggior numero possibile di esagoni occupati dal nemico, fino a sei (ASLRB A14.2).',
  'game.sniper.otherPlaces':
    'Lo schieramento {side} sta piazzando la pedina cecchino, in un esagono non occupato entro sei esagoni dal maggior numero possibile di esagoni occupati dal nemico, fino a sei. Appare sulla mappa una volta piazzata (ASLRB A14.2).',
  'game.sniper.ruleAny':
    'qualsiasi esagono non occupato, poiché nessuna unità nemica è sulla mappa',
  'game.sniper.rule': {
    one: 'un esagono non occupato entro sei esagoni da {count} esagono occupato dal nemico',
    other: 'un esagono non occupato entro sei esagoni da {count} esagoni occupati dal nemico',
  },
  'game.sniper.ruleMost': {
    one: 'un esagono non occupato entro sei esagoni da {count} esagono occupato dal nemico, il massimo possibile',
    other:
      'un esagono non occupato entro sei esagoni da {count} esagoni occupati dal nemico, il massimo possibile',
  },
  'game.sniper.moveConfirm': {
    one: 'Sposta la pedina cecchino in {hex}: entro sei esagoni da {count} esagono occupato dal nemico (ASLRB A14.2)',
    other:
      'Sposta la pedina cecchino in {hex}: entro sei esagoni da {count} esagoni occupati dal nemico (ASLRB A14.2)',
  },
  'game.sniper.placeConfirm': {
    one: 'Piazza la pedina cecchino in {hex}: entro sei esagoni da {count} esagono occupato dal nemico (ASLRB A14.2)',
    other:
      'Piazza la pedina cecchino in {hex}: entro sei esagoni da {count} esagoni occupati dal nemico (ASLRB A14.2)',
  },
  'game.sniper.moveNote':
    'Rinunci al tuo dr del cecchino efficace: sposta la tua pedina cecchino in un esagono verde, {rule} (ASLRB A14.2). Scegline uno, poi premi ✓ SPOSTA CECCHINO.',
  'game.sniper.placeNote':
    'Piazza la tua pedina cecchino in un esagono verde, {rule} (ASLRB A14.2). Scegline uno, poi premi ✓ PIAZZA CECCHINO.',
  'game.sniper.czStack': 'la pila "?"',
  'game.sniper.randomSelection': 'Selezione casuale',
  'game.sniper.concealedUnit': 'unità occultata {n}',
  'game.sniper.unseenUnit': 'unità non vista {n}',
  'game.sniper.inherentCrew': 'il crew intrinseco di {vehicle}',
  'game.sniper.sideSniper': 'il cecchino {side}',
  'game.sniper.enemySniper': 'il cecchino nemico',
  'game.sniper.locLevel': '{hex} livello {level}',
  'game.sniper.locNamed': '{hex} ({name})',
  'game.sniper.locGround': '{hex} livello del suolo',
  'game.sniper.whatHex':
    "l'esagono da attaccare tra {hexes}, equidistanti con il TEM più basso (ASLRB A14.21)",
  'game.sniper.whatLocation': 'la Location da attaccare in {hex} (ASLRB A14.2)',
  'game.sniper.whatPick':
    'il cecchino nemico o un crew CE come bersaglio, o la selezione casuale, in {location} (ASLRB A14.2)',
  'game.sniper.whatTied':
    'quale bersaglio a pari merito subisce il dr del cecchino; ognuno degli altri riceve un nuovo dr del cecchino (ASLRB A14.2)',
  'game.sniper.otherChooses': 'Il cecchino {side} sceglie {what}.',
  'game.sniper.attackTag': 'ATTACCA',
  'game.sniper.attacksHex':
    'Il cecchino attacca {hex}: equidistante, con il TEM più basso (ASLRB A14.21)',
  'game.sniper.chooseHex': 'Scegli {what}: clicca un esagono verde, o il suo comando ◎ ATTACCA.',
  'game.sniper.levelTag': 'LIVELLO {level}',
  'game.sniper.groundTag': 'SUOLO',
  'game.sniper.attack': 'Attacca {target} (ASLRB A14.2)',
  'game.sniper.randomTag': 'SELEZIONE CASUALE',
  'game.sniper.randomHint':
    'Un dr per ogni bersaglio idoneo nella Location; viene attaccato il più alto, e tutti quelli a pari merito (ASLRB A.9, A14.2)',
  'game.sniper.tiedTakes':
    '{target} subisce il dr del cecchino; gli altri ne ricevono ciascuno uno nuovo (ASLRB A14.2)',
  'game.sniper.choose': 'Scegli {what}.',
  'game.sniper.forfeitOrder': 'Rinuncia a un dr efficace per riposizionarti',
  'game.sniper.forfeitPinned':
    "Pinned: questo cecchino rinuncia a ogni ulteriore attacco e riposizionamento in questo turno del giocatore (ASLRB A14.31); l'ordine si applica di nuovo quando non è più pinned",
  'game.sniper.forfeitOn':
    'Attivo. Ordine permanente per la finestra di rinuncia quando non ti viene sottoposta ("Chiedi ogni volta" te la sottopone). Attivo: a un dr del cecchino efficace (1 o 2) si rinuncia e la pedina viene riposizionata. Disattivo: un dr del cecchino efficace attacca (ASLRB A14.2)',
  'game.sniper.forfeitOff':
    'Disattivo. Ordine permanente per la finestra di rinuncia quando non ti viene sottoposta ("Chiedi ogni volta" te la sottopone). Attivo: a un dr del cecchino efficace (1 o 2) si rinuncia e la pedina viene riposizionata. Disattivo: un dr del cecchino efficace attacca (ASLRB A14.2)',
  'game.sniper.revealOrder': 'Rivela le fortificazioni per il suo bersaglio alternativo',
  'game.sniper.revealNone':
    'Non hai alcuna fortificazione nascosta (trinceramento, pillbox o Location di edificio fortificato) il cui TEM una rivelazione potrebbe aggiungere (ASLRB A14.21, A12.33)',
  'game.sniper.revealOn':
    'Attivo. Ordine permanente per la finestra di rivelazione quando non ti viene sottoposta. Attivo: quando questo cecchino confronta esagoni equidistanti, ogni tua fortificazione nascosta tra essi viene rivelata e il suo TEM conta. Disattivo: le tue fortificazioni nascoste restano nascoste; il confronto usa ciò che vede il nemico (ASLRB A14.21, A12.33)',
  'game.sniper.revealOff':
    'Disattivo. Ordine permanente per la finestra di rivelazione quando non ti viene sottoposta. Attivo: quando questo cecchino confronta esagoni equidistanti, ogni tua fortificazione nascosta tra essi viene rivelata e il suo TEM conta. Disattivo: le tue fortificazioni nascoste restano nascoste; il confronto usa ciò che vede il nemico (ASLRB A14.21, A12.33)',
  'game.sniper.checkOrder': 'Test del cecchino con ogni unità idonea',
  'game.sniper.checkOn':
    'Attivo. Ordine permanente per un test del cecchino rimasto senza risposta: il test ti viene sottoposto dopo ogni attacco efficace di questo cecchino. Attivo: ogni unità idonea nella Location bersaglio lo effettua (ognuna diventa TI). Disattivo: nessun test viene effettuato (ASLRB A14.4)',
  'game.sniper.checkOff':
    'Disattivo. Ordine permanente per un test del cecchino rimasto senza risposta: il test ti viene sottoposto dopo ogni attacco efficace di questo cecchino. Attivo: ogni unità idonea nella Location bersaglio lo effettua (ognuna diventa TI). Disattivo: nessun test viene effettuato (ASLRB A14.4)',
  'game.demolition.drmMotion': '+2 Motion',
  'game.demolition.drmCx': '+1 lanciatore CX',
  'game.demolition.drmCe': '+1 CE',
  'game.demolition.drmHullFront': '+1 fronte dello scafo',
  'game.demolition.drmRearOwnHex': '-1 retro (dal suo stesso esagono)',
  'game.demolition.drmHullRear': '-1 retro dello scafo',
  'game.demolition.drmImmobile': '-2 immobile',
  'game.demolition.pillboxIn': 'il pillbox in {hex}',
  'game.demolition.hexLevel': '{hex} livello {level}',
  'game.demolition.ownSpared':
    'la sua Location, due o più livelli sopra, non viene attaccata (ASLRB A23.6 EXC)',
  'game.demolition.ownAttacked':
    'poi viene attaccata anche la sua Location {location}, a +3, ogni unità presente (ASLRB A23.6)',
  'game.demolition.ownAttackedAfph':
    'poi viene attaccata anche la sua Location {location}, a +3 +1, ogni unità presente (ASLRB A23.6)',
  'game.demolition.throws':
    '{name} la lancia (X# {x}: un DR originale ≥ {x} nel primo attacco è un guasto, nessun attacco; ASLRB A23.4): {own}; 30 FP, niente leadership né Hindrance (A23.1); un uso di SW, il suo unico FT/DC del turno del giocatore (A22.3)',
  'game.demolition.unitWhy': '{unit}: {why}',
  'game.demolition.throwerX': '{unit} X# {x}',
  'game.demolition.throwerXPosition': '{unit} X# {x}, DR di posizione {position}',
  'game.demolition.chooseThrower': 'Scegli il lanciatore sulla mappa: {throwers}.',
  'game.demolition.thenOwn':
    'Poi viene attaccata anche la Location del lanciatore, a +3, ogni unità presente, salvo che sia due o più livelli sopra (ASLRB A23.6)',
  'game.demolition.thenOwnAfph':
    'Poi viene attaccata anche la Location del lanciatore, a +3 +1, ogni unità presente, salvo che sia due o più livelli sopra (ASLRB A23.6)',
  'game.demolition.throw': 'Lancia la DC',
  'game.demolition.plainLead':
    'La colonna 30 FP in {location}, +2 e il suo TEM, contro ogni unità nemica presente; un AFV lì non subisce danni se non predesignato (Q&A su A23.6).',
  'game.demolition.plainLeadAfph':
    'La colonna 30 FP in {location}, +2 +1 (AFPh, ASLRB A23.62) e il suo TEM, contro ogni unità nemica presente; un AFV lì non subisce danni se non predesignato (Q&A su A23.6).',
  'game.demolition.plainLeadMoving':
    'La colonna 30 FP in {location}, +2 e il suo TEM, contro ogni unità nemica presente che si sta muovendo (A8.1); un AFV lì non subisce danni se non predesignato (Q&A su A23.6).',
  'game.demolition.plainLeadAfphMoving':
    'La colonna 30 FP in {location}, +2 +1 (AFPh, ASLRB A23.62) e il suo TEM, contro ogni unità nemica presente che si sta muovendo (A8.1); un AFV lì non subisce danni se non predesignato (Q&A su A23.6).',
  'game.demolition.throwAt': 'Lancia la DC su {vehicle}',
  'game.demolition.afvLead':
    "Predesigna l'AFV: un DR di posizione {position}: ≤ 5 il suo AF aereo, 6–8 il suo AF, poi un DR di To Kill su TK {tk} (+1 dal retro); 9–11 un nuovo DR contro il suo crew vulnerabile; ≥ 12 Area Fire contro le altre unità non corazzate presenti (ASLRB A23.5, C7.346).",
  'game.demolition.afvLeadEach':
    "Predesigna l'AFV: un DR di posizione (quello di ciascun lanciatore, sul suo comando): ≤ 5 il suo AF aereo, 6–8 il suo AF, poi un DR di To Kill su TK {tk} (+1 dal retro); 9–11 un nuovo DR contro il suo crew vulnerabile; ≥ 12 Area Fire contro le altre unità non corazzate presenti (ASLRB A23.5, C7.346).",
  'game.demolition.tagNoThrow': '{unit} · NESSUN LANCIO',
  'game.demolition.tagX': '{unit} · X# {x}',
  'game.demolition.tagXPosition': '{unit} · X# {x} · posizione {drm}',
  'game.demolition.positionDr': 'DR di posizione {position} (ASLRB A23.5, C7.346).',
  'game.demolition.setWords1':
    'Spende tutti i suoi MF in questa Location, come Hazardous Movement (-2 agli attacchi contro di essa, niente FFMO/FFNAM), mai come Assault Move; dopo il Defensive First Fire contro di essa, un dr ≤ al suo US# (Squad 3, HS o crew 2, SMC 1) la piazza, salvo che a quel punto sia demoralizzata o pinned.',
  'game.demolition.setWords2':
    'Può essere fatta detonare da un turno del giocatore successivo, solo da questa unità, a 2–6 esagoni di distanza in LOS (ASLRB A23.7, A4.62, A1.6)',
  'game.demolition.setsDc': '{unit} piazza la DC (dr ≤ {need}).',
  'game.demolition.setterNeed': '{unit} dr ≤ {need}',
  'game.demolition.chooseSetters': 'Scegli sulla mappa: chi piazza ({setters}).',
  'game.demolition.chooseSettersLeader':
    'Scegli sulla mappa: chi piazza ({setters}), poi se un leader assiste (spende con lui tutti i suoi MF; il suo modificatore aiuta il dr).',
  'game.demolition.chooseSetterLeader':
    'Scegli sulla mappa: {unit} (dr ≤ {need}), poi se un leader assiste (spende con lui tutti i suoi MF; il suo modificatore aiuta il dr).',
  'game.demolition.set': 'Piazza la DC (tutti i MF, Hazardous Movement)',
  'game.demolition.tagNo': '{unit} · NO',
  'game.demolition.tagNeed': '{unit} · dr ≤ {need}',
  'game.demolition.setterHint': '{unit} piazza la DC: dr ≤ {need} (il suo US#).',
  'game.demolition.tagAssists': '{unit} assiste ({drm}): dr ≤ {need}',
  'game.demolition.assistHint':
    '{leader} assiste: il suo {drm} modifica il dr, quindi {setter} la piazza con un dr ≤ {need}; anche lui spende lì tutti i suoi MF, come Hazardous Movement, e non è un detonatore (ASLRB A23.7, A10.7; Q&A su A23.7)',
  'game.demolition.tagNoLeader': 'nessun leader: dr ≤ {need}',
  'game.demolition.setsAlone': '{unit} la piazza da solo: dr ≤ {need} (il suo US#)',
  'game.demolition.detonate': 'Fai detonare la DC piazzata',
  'game.demolition.detonatorNtc': '{unit}: NTC {need}',
  'game.demolition.ntc': 'un NTC',
  'game.demolition.ntcMorale': 'un NTC, DR ≤ {need} (morale {morale})',
  'game.demolition.ntcMoraleLeader': 'un NTC, DR ≤ {need} (morale {morale}, leadership {drm})',
  'game.demolition.itsDetonator': 'Il suo detonatore',
  'game.demolition.detonatorTakes':
    '{who} effettua {ntc}; superato o fallito, è il suo uso di SW e il suo unico FT/DC del turno del giocatore.',
  'game.demolition.detonatePassed':
    'Se superato, la DC piazzata attacca le unità nemiche in {location} sulla colonna 36+ (16 contro occultati) a -3, senza TEM; un DR + 1 per ogni unità nemica presente ≥ {x} è un guasto; un KIA finale riduce in macerie una Location di edificio; lascia 12 di Residual FP nel Defensive First Fire (ASLRB A23.7, A23.71; Q&A su A23.7)',
  'game.demolition.cardBase':
    "36 FP sull'IFT a -3, senza TEM (colonna 16 contro occultati); mai recuperata; rimossa dallo sgombero di DC piazzate (ASLRB A23.71, A23.72, B24.75)",
  'game.demolition.cardEnemy':
    'DC piazzata del nemico: fatta detonare da una sua unità a 2–6 esagoni in LOS con un NTC',
  'game.demolition.cardHidden':
    'nascosta al nemico finché non viene perlustrata o fatta detonare (ASLRB A23.72, A12.152)',
  'game.demolition.cardChoose':
    'DC piazzata: annota quale HS mantiene la detonazione (clic destro sul suo esagono) (Q&A su ASLRB A23.7)',
  'game.demolition.cardGone':
    "DC piazzata: nessuna unità può farla detonare, il suo detonatore non c'è più e la capacità non viene mai trasferita (Q&A su ASLRB A23.7)",
  'game.demolition.cardDetonator': {
    one: 'DC piazzata (ASLRB A23.7): detonatore {unit} in {hex}, a {count} esagono',
    other: 'DC piazzata (ASLRB A23.7): detonatore {unit} in {hex}, a {count} esagoni',
  },
  'game.demolition.cardDetonatorNtc': {
    one: 'DC piazzata (ASLRB A23.7): detonatore {unit} in {hex}, a {count} esagono, NTC ≤ {need}',
    other: 'DC piazzata (ASLRB A23.7): detonatore {unit} in {hex}, a {count} esagoni, NTC ≤ {need}',
  },
  'game.demolition.cardMalfunctionsTurn':
    'guasto con DR + 1 per ogni unità nemica qui ≥ {x} · piazzata al turno {turn}',
  'game.demolition.cardMalfunctionsBefore':
    'guasto con DR + 1 per ogni unità nemica qui ≥ {x} · piazzata prima della partita',
  'game.mgRules.noLanesSk': 'Niente Fire Lane nello Starter Kit (ASLRB A9.22)',
  'game.mgRules.laneBox': 'Fire Lane ({mg})',
  'game.mgRules.laneHint':
    'Dichiarata con questo attacco; dopo i dadi, piazzala lungo un Hex Grain (o Alternate Hex Grain) attraverso il bersaglio, fino a esso o oltre (ASLRB A9.22)',
  'game.mgRules.fire': 'Spara',
  'game.mgRules.fireLays': {
    one: '{base} ({mgs} stende una Fire Lane)',
    other: '{base} ({mgs} stendono ciascuna una Fire Lane)',
  },
  'game.mgRules.directing': '{leader} dirige questo attacco',
  'game.mgRules.helps':
    '{helper} aiuta a sparare con {mg}: FP pieno; perde la sua leadership per questa fase (A9.12)',
  'game.mgRules.helpsHint':
    'Due SMC impilati insieme sparano con una MG a FP pieno; da solo uno SMC la spara come Area Fire ({rule})',
  'game.mgRules.fireLane': 'Spara + Fire Lane ({mg})',
  'game.mgRules.fireLaneWith': 'Spara + Fire Lane ({mg}) con {helper}',
  'game.mgRules.fireWith': 'Spara con {mg} insieme a {helper} (FP pieno)',
  'game.mgRules.fireWithBoth': 'Spara con {mg} con {holder} e {helper} (FP pieno)',
  'game.mgRules.hexGrain': 'Hex Grain',
  'game.mgRules.altLeft': 'Alternate Hex Grain, sinistra',
  'game.mgRules.altRight': 'Alternate Hex Grain, destra',
  'game.mgRules.placement': '{grain} fino a {hex}',
  'game.mgRules.chip': 'FL {id} {fp}',
  'game.mgRules.pill': 'Fire Lane {id}: {fp} FP',
  'game.mgRules.pillDrm': 'Fire Lane {id}: {fp} FP, {drm}',
  'game.mgRules.peekFp':
    "Fire Lane {id}: {fp} FP da {mg} in {hex}; attacca dopo il Residual FP dell'esagono (A9.222)",
  'game.mgRules.peekFpCounter':
    "Fire Lane {id}: {fp} FP da {mg} in {hex}; attacca dopo il Residual FP dell'esagono; la sua pedina è qui (A9.222)",
  'game.mgRules.peekNone':
    'Fire Lane {id}: nessun FP qui (fuori dalla LOS o dalla gittata normale di {mg}) (A9.22)',
  'game.mgRules.peekNoneCounter':
    'Fire Lane {id}: nessun FP qui (fuori dalla LOS o dalla gittata normale di {mg}); la sua pedina è qui (A9.22)',
  'game.mgRules.laneAt': 'Fire Lane {id}: {fp} FP (A9.22)',
  'game.mgRules.snap': 'Fire Lane {id}: tiro al volo su {from}-{to} ({fp} FP, non dimezzato)',
  'game.mgRules.snapHint':
    "Sul lato d'esagono attraversato lungo la sua linea di tiro: niente TEM, FFNAM o FFMO dell'esagono in cui si entra; il suo FP non è dimezzato (ASLRB A9.221)",
  'game.mgRules.inHex': 'Fire Lane {id}: in {location} ({fp} FP)',
  'game.mgRules.inHexHint':
    "L'attacco della Fire Lane nella Location in cui si entra, con il suo TEM, FFNAM e FFMO; subito se passi (ASLRB A9.221, A9.222)",
  'game.mgRules.arcUp': 'Campo di tiro: solo su per la tromba delle scale (A9.21)',
  'game.mgRules.arcDown': 'Campo di tiro: solo giù per la tromba delle scale (A9.21)',
  'game.mgRules.arcFixed': 'Campo di tiro: arco di tiro fisso per questa fase (A9.21)',
  'game.mgRules.assemble': 'Assembla {name} (A9.8)',
  'game.mgRules.dismantle': 'Smonta {name} (A9.8)',
  'game.mgRules.assembleHint':
    'Rimontarla: un uso del SW con tutto il suo ROF in questa fase (ASLRB A9.8)',
  'game.mgRules.dismantleHint':
    'Metà dei suoi PP (un mortaio da 76-82mm diventa un SW da cinque PP); non può sparare finché non viene rimontata, ma una MMG/HMG tedesca spara come LMG; un uso del SW in questa fase (ASLRB A9.8)',
  'game.mgRules.malfunction': 'Metti {name} in guasto (A9.73)',
  'game.mgRules.malfunctionHint':
    'Invece di sparare: girata sul lato guasto, si ripara come qualsiasi altra (ASLRB A9.73)',
  'game.humanWave.open': 'Ondata umana…',
  'game.humanWave.openHint':
    "Organizza un'ondata umana sulla mappa: clicca i tuoi esagoni per spuntarne le unità, poi l'esagono nemico verso cui va, poi una pedina HW Direction (ASLRB A25.23, A25.231)",
  'game.humanWave.noneNow': 'Nessuna ondata umana può essere dichiarata ora (ASLRB A25.23)',
  'game.humanWave.pickTarget': "Clicca l'esagono nemico verso cui va l'ondata umana (ASLRB A25.23)",
  'game.humanWave.pickGrain':
    'Scegli un Hex Grain: clicca una delle pedine HW Direction sulla mappa (ASLRB A25.231)',
  'game.humanWave.declare': {
    one: 'Dichiara ondata umana ({mmc} MMC, {count} esagono)',
    other: 'Dichiara ondata umana ({mmc} MMC, {count} esagoni)',
  },
  'game.humanWave.declareHint':
    'Verso {hex}: ogni unità spuntata muove per impulsi lungo la HW Direction con 8 MF, +1 al morale e negligente per il turno del giocatore, esente da pin, PAATC e Heat of Battle (ASLRB A25.23-A25.234)',
  'game.humanWave.mustEnter':
    "{unit} deve entrare in una Location con un'unità nemica nota (ASLRB A25.233)",
  'game.humanWave.mayNotEnter':
    "{unit} non può entrare in {hex} in questo impulso: solo nelle sue Location frontali, o in una Location laterale con un'unità nemica (ASLRB A25.2311)",
  'game.humanWave.forwardTo': 'Avanti verso',
  'game.humanWave.sideTo': 'Di lato verso',
  'game.humanWave.upDownTo': 'Su/giù verso',
  'game.humanWave.beneathWire': 'Sotto il reticolato',
  'game.humanWave.outOfEntrenchment': 'Fuori dal trinceramento',
  'game.humanWave.beneathEntrenchment': 'Sotto il trinceramento',
  'game.humanWave.optionWire': '{unit}: {option} (dr di uscita)',
  'game.humanWave.optionWireOnly': '{unit}: {option} (dr di uscita) (unica opzione)',
  'game.humanWave.optionCost': '{unit}: {option} · {cost} MF',
  'game.humanWave.optionCostOnly': '{unit}: {option} · {cost} MF (unica opzione)',
  'game.humanWave.forcedHint': "Costretto verso l'unità nemica nota (ASLRB A25.233)",
  'game.humanWave.wireHint':
    "Il suo dr di uscita dal reticolato: i MF che costa diventano quelli dell'impulso se sono i più alti (ASLRB B26.4, A25.232)",
  'game.humanWave.optionHint': 'La sua unica azione in questo impulso (ASLRB A25.232)',
  'game.humanWave.stays': '{unit}: resta fermo in questo impulso',
  'game.humanWave.drop': '{unit}: lascia {sw}',
  'game.humanWave.dropHint':
    'Lasciare un SW non costa MF: consentito in qualsiasi impulso (ASLRB D14.31)',
  'game.humanWave.fireHere': "Spara ora su questa Location dell'ondata umana",
  'game.humanWave.turnTo':
    'Passa prima a {hex}; la Location che lasci torna di nuovo dopo di essa (ASLRB D14.32)',
  'game.humanWave.inTurnHint':
    '{hex} arriva a suo turno: una Location già lasciata o a cui sei tornato non si lascia di nuovo (ASLRB D14.32)',
  'game.humanWave.inTurn': '{hex} arriva a suo turno (ASLRB D14.32)',
  'game.humanWave.impulseOverTitle':
    "Impulso {impulse} dell'ondata umana terminato: Defensive First Fire?",
  'game.humanWave.panelTitle': 'Ondata umana — impulso {impulse}',
  'game.humanWave.panelText1':
    'La loro ondata umana verso {hex}: ogni unità HW fa una sola cosa per impulso.',
  'game.humanWave.panelText2':
    'Alla fine di ogni impulso puoi sparare sulle unità HW in ogni Location in cui si trovano, una Location alla volta (ASLRB A25.23, D14.32).',
  'game.humanWave.callout': "Impulso {impulse} dell'ondata umana terminato · First Fire su {at}",
  'game.humanWave.cardActive':
    'Ondata umana: 8 MF per impulsi, morale +1, negligente; niente pin, PAATC o Heat of Battle (ASLRB A25.23)',
  'game.humanWave.cardTurn':
    'Ondata umana in questo turno del giocatore: morale +1 salvo se demoralizzata, negligente (ASLRB A25.23)',
  'game.humanWave.cardRange':
    "Pedina di gittata: non può entrare in un esagono più lontano dall'Hex Grain della HW (ASLRB A25.2321)",
  'game.movementEntries.minimumMove': {
    one: 'Movimento minimo in {hex} ({cost} MF): il {units} termina pinned e CX (A4.134)',
    other: 'Movimento minimo in {hex} ({cost} MF): i {units} terminano pinned e CX (A4.134)',
  },
  'game.movementEntries.moveInto': 'Muovi in {hex}',
  'game.movementEntries.moveIntoMf': 'Muovi in {hex} · {cost} MF',
  'game.movementEntries.moveIntoMp': 'Muovi in {hex} · {cost} MP',
  'game.movementEntries.moveIntoHint':
    "{movers} entrano in {hex} (un clic sull'esagono fa lo stesso)",
  'game.movementEntries.notEnoughMf': 'MF insufficienti: costo doppio {cost} (A4.15)',
  'game.movementEntries.shellholeOg': 'Muovi in {hex} (come Open Ground)',
  'game.movementEntries.shellholeOgCost': 'Muovi in {hex} (come Open Ground) · {cost} MF',
  'game.movementEntries.shellholeOgHint':
    "Entra al costo dell'Open Ground invece che a quello dei crateri: nell'esagono per il resto di questa MPh niente TEM dei crateri, e FFMO finché non è pinned (B2.4, B1.13)",
  'game.movementEntries.ntc': 'NTC',
  'game.movementEntries.ntcDrm': 'NTC {drm}',
  'game.movementEntries.ntcDrmTerms': 'NTC {drm} {terms}',
  'game.movementEntries.overrun': 'Overrun sul {smc} ({ntc}; {cost} MF)',
  'game.movementEntries.overrunLeader': "{title}: il leader effettua l'NTC (vale per tutti)",
  'game.movementEntries.overrunLeaderHint':
    'Un solo NTC del leader per ogni MMC con lui; se fallisce nessuno di essi può muovere o agire di nuovo in questa fase (A4.15, A10.1)',
  'game.movementEntries.overrunEach': '{title}: ogni Squad effettua il proprio NTC',
  'game.movementEntries.overrunEachHint':
    'Ogni MMC il proprio NTC, con il DRM del leader; quelli che falliscono si fermano dove sono per il resto della fase (A4.15, A10.7)',
  'game.movementEntries.overrunHint':
    "Prima un NTC; se superato, l'ingresso a costo doppio; lo SMC può sgusciare via, altrimenti CC immediato se resta (A4.15, A4.151, A4.152)",
  'game.movementEntries.doubleTime': 'Double Time ora (+1 MF, CX)',
  'game.movementEntries.doubleTimeUnit': 'Double Time ora: {unit} (+1 MF, CX)',
  'game.movementEntries.dashing': 'Dash verso {hex}',
  'game.movementEntries.dashingRule': 'Dash verso {hex} (A4.63)',
  'game.movementEntries.dash': 'Dash…',
  'game.movementEntries.dashHint':
    "Attraverso la strada fino a un esagono sul lato opposto: scegli l'esagono d'arrivo (mostrato il costo dei due esagoni). Il First Fire non di ordnance contro la pila sulla strada è Area Fire, l'ordnance +2 (Case J), per ogni tiratore per cui entrambe le estremità non sono Open Ground (A4.63)",
  'game.movementEntries.dashNone': "Nessun esagono d'arrivo oltre la strada da qui (A4.63)",
  'game.movementEntries.dashBadge': 'Dash {cost} MF',
  'game.movementEntries.dashBadgeRoads': 'Dash {cost} MF · {roads} strade',
  'game.movementEntries.dashBadgeWays': 'Dash {cost} MF · {roads} percorsi',
  'game.movementEntries.openGround':
    '{hex} è Open Ground: i vantaggi del Dash valgono solo contro le unità che non possono vederlo (A4.63, A10.531)',
  'game.movementEntries.via': 'via {hex} · {cost} MF',
  'game.movementEntries.dashBypassLine':
    "il suo prossimo passo può essere solo {hex}, l'esagono d'arrivo del suo Dash (ASLRB A4.63)",
  'game.movementEntries.viaBypass': 'Bypass di {hex} lungo {along} · {cost} MF',
  'game.movementEntries.stays': 'Il {smc} resta e combatte',
  'game.movementEntries.slips': "Il {smc} sguscia via (l'ATTACCANTE sceglie l'esagono)",
  'game.movementEntries.with': '{leader} con {sw}',
  'game.movementEntries.tpbf':
    'TPBF obbligatorio (A8.312): {required} devono attaccare subito le unità entrate in {hex}; nessun altro First Fire finché non è effettuato',
  'game.describe.ammoHe': 'HE',
  'game.describe.ammoAp': 'AP',
  'game.describe.ammoHeat': 'HEAT',
  'game.describe.ammoApcr': 'APCR',
  'game.describe.ammoApds': 'APDS',
  'game.describe.ammoSmoke': 'Smoke',
  'game.describe.ammoWp': 'WP',
  'game.describe.ammoCanister': 'Canister',
  'game.describe.clearWire': 'reticolato',
  'game.describe.clearRubble': 'macerie',
  'game.describe.clearRoadblock': 'blocco stradale',
  'game.describe.clearMines': 'campo minato',
  'game.describe.clearSetDc': 'DC piazzata',
  'game.describe.noEffect': 'nessun effetto',
  'game.describe.rofCowered':
    "l'attacco ha subito Cowering (doppio originale, nessun leader a dirigerlo) e la sua unità viene marcata",
  'game.describe.rofPinned': "il SW di un'unità pinned non può mantenere il ROF",
  'game.describe.rofFpf': 'il Final Protective Fire non mantiene mai il ROF',
  'game.describe.rofAfph': "niente cadenza di tiro nell'Advancing Fire Phase",
  'game.describe.rofFinal':
    "esso o l'unità che lo serve è marcato Final Fire per Subsequent First Fire o FPF, quindi non può sparare di nuovo ({rule})",
  'game.describe.rofFirstFired':
    'era marcato First Fire, quindi il suo Final Fire è un colpo in più, senza ROF (ASLRB A8.41)',
  'game.describe.gunRofIntensive': "l'Intensive Fire non mantiene mai il ROF",
  'game.describe.gunRofMalfunction': 'il Gun ha avuto un guasto',
  'game.describe.gunRofPinned': 'il Gun di un crew pinned non può mantenere il ROF',
  'game.describe.gunRofArea':
    "il fuoco sull'Area Target Type consuma tutto il ROF di un Gun (può ancora fare Intensive Fire)",
  'game.describe.sniperAttackCause': 'attacco del cecchino, {rule}, A17.11',
  'game.describe.woundSeverity': 'Gravità della ferita ({cause})',
  'game.describe.manhandleRoll': 'Manhandling di {gun} in {hex}',
  'game.describe.sniperAttackRule': 'Attacco del cecchino ({rule})',
  'game.describe.modePrep': 'Prep Fire',
  'game.describe.modeFirst': 'Defensive First Fire',
  'game.describe.modeSubsequentFirst': 'Subsequent First Fire',
  'game.describe.modeFpf': 'FPF',
  'game.describe.modeFinal': 'Final Fire',
  'game.describe.modeAdvancing': 'Advancing Fire',
  'game.describe.modeBounding': 'Bounding Fire',
  'game.describe.fire': 'Fuoco',
  'game.describe.hobHero': 'eroe',
  'game.describe.hobHarden': 'Battle Hardening',
  'game.describe.hobBerserk': 'Berserk',
  'game.describe.hobSurrender': 'Resa',
  'game.describe.hexsideSe': 'sud-est',
  'game.describe.hexsideS': 'sud',
  'game.describe.hexsideSw': 'sud-ovest',
  'game.describe.hexsideNw': 'nord-ovest',
  'game.describe.hexsideN': 'nord',
  'game.describe.hexsideNe': 'nord-est',
  'game.describe.stepReduced': 'Riduzione di livello',
  'game.describe.wounded': 'ferito',
  'game.describe.forUnits': { one: '{label} ({count} unità)', other: '{label} ({count} unità)' },
  'game.describe.hexLevel': '{hex} livello {level}',
  'game.describe.sniperTargetSide': 'il cecchino {side}',
  'game.describe.sniperTargetEnemy': 'il cecchino nemico',
  'game.describe.sniperTargetStack': 'la pila "?"',
  'game.describe.sniperTargetConcealed': 'unità occultata {n}',
  'game.describe.sniperTargetUnseen': 'unità non vista {n}',
  'game.describe.strengthColumn': 'colonna {column}',
  'game.describe.strengthCowered': 'colonna {from}, Cowering fino alla colonna {column}',
  'game.describe.strengthCowerFinal': ', tiratori marcati Final Fire',
  'game.describe.strengthConscript': '{unit} Conscript',
  'game.describe.strengthGreen': '{unit} di reclute, senza un leader in Good Order con sé',
  'game.describe.strengthCowerOne': 'Cowering di una colonna',
  'game.describe.strengthCowerTwo': 'Cowering di due colonne',
  'game.describe.strengthCowerMany': 'Cowering di {shift} colonne',
  'game.describe.strengthCowerTwoWhy': 'Cowering di due colonne (inesperti: {units})',
  'game.describe.strengthCowerManyWhy': 'Cowering di {shift} colonne (inesperti: {units})',
  'game.describe.strengthCowerBelow':
    'colonna {from}, {cower}, sotto la colonna {lowest}: nessun effetto',
  'game.describe.strengthCowerTo': 'colonna {from}, {cower} fino alla colonna {column}',
  'game.describe.fortifiedSecretNote':
    '+1 edificio fortificato (tenuto segreto: non ha cambiato alcun risultato)',
  'game.describe.phaseTurn': 'Turno {turn} — {phase} {side}',
  'game.describe.pbEliminated': 'Pillbox in {hex} eliminato, con tutto il suo contenuto: {reason}',
  'game.describe.fortRemovedMines': 'campo minato in {hex} rimosso: {reason}',
  'game.describe.fortRemovedDummyMines': 'campo minato fittizio in {hex} rimosso: {reason}',
  'game.describe.fortRemoved': '{kind} in {hex} rimosso: {reason}',
  'game.describe.clearanceDirected': '{units} (diretti da {director})',
  'game.describe.clearanceStart':
    '{units} iniziano a sgomberare {what} in {loc}: TI, DR alla fine della CCPh (ASLRB {rule})',
  'game.describe.clearanceStartHazardous':
    '{units} iniziano a sgomberare {what} in {loc}: TI, DR alla fine della CCPh, Hazardous Movement (ASLRB {rule})',
  'game.describe.clearanceJoin':
    '{units} si uniscono al lavoro su {what} in {loc}: TI, DR alla fine della CCPh (ASLRB {rule})',
  'game.describe.clearanceJoinHazardous':
    '{units} si uniscono al lavoro su {what} in {loc}: TI, DR alla fine della CCPh, Hazardous Movement (ASLRB {rule})',
  'game.describe.clearanceNoDr':
    'nessun DR di sgombero per {what} in {hex}: nessun MMC ancora al lavoro (ASLRB B24.7)',
  'game.describe.clearanceDr':
    'DR di sgombero per {what} in {hex}: {dice} ≤ 2? {result} (ASLRB {rule}, B24.8)',
  'game.describe.clearanceDrCasualty':
    'DR di sgombero per {what} in {hex}: {dice} ≤ 2? {result}; un 12 originale: riduzione per perdite per chi sgombera (ASLRB {rule}, B24.8)',
  'game.describe.clearanceYesTb': 'sì: un Trail Break',
  'game.describe.clearanceYesRemoved': 'sì: rimosso',
  'game.describe.clearanceNo': 'no',
  'game.describe.clearanceNoLabor': 'no; Lavori {labor}',
  'game.describe.tbCleared':
    "ogni lato d'esagono di {hex} è attraversato da un Trail Break: le macerie e il TB vengono rimossi (ASLRB B24.71)",
  'game.describe.tbMinefield':
    "un Trail Break attraverso il campo minato in {hex}: ingresso dai suoi lati d'esagono al doppio dei MF/MP senza attacco, uscita da essi libera (ASLRB B28.61)",
  'game.describe.tbMinefieldGone': 'i Trail Break in {hex} sono scomparsi (ASLRB B24.74, B13.4211)',
  'game.describe.tbRubble':
    "un Trail Break attraverso le macerie in {hex}: ingresso dai suoi lati d'esagono al costo precedente alle macerie (ASLRB B24.71)",
  'game.describe.tbRubbleGone':
    'i Trail Break in {hex} sono scomparsi sotto la caduta di macerie (ASLRB B24.121)',
  'game.describe.roadblockTheHit': 'il colpo',
  'game.describe.roadblockToHit':
    'To Hit contro il blocco stradale: finale {final} contro {needed}',
  'game.describe.roadblockMissed': 'blocco stradale {where}: {toHit}, mancato (ASLRB B29.5)',
  'game.describe.roadblockNoDr':
    "blocco stradale {where}: {toHit}, nessun DR sull'IFT: nessun KIA possibile sulla colonna {column} (ASLRB A14.1) (ASLRB B29.5)",
  'game.describe.roadblockKia':
    'blocco stradale {where}: {toHit}, DR IFT {dr}: KIA, rimosso (ASLRB B29.5)',
  'game.describe.roadblockNoKia':
    'blocco stradale {where}: {toHit}, DR IFT {dr}: nessun KIA (ASLRB B29.5)',
  'game.describe.wireDrop':
    '{unit} lascia {sw} sopra il reticolato per passarci sotto (ASLRB B26.4)',
  'game.describe.fortGrown': 'la buca diventa {capacity}S (ASLRB B27.12)',
  'game.describe.fireNtcPassed':
    '{unit} NTC di accensione: DR {dr} contro {target}: superato (ASLRB B25.11)',
  'game.describe.fireNtcFailed':
    '{unit} NTC di accensione: DR {dr} contro {target}: fallito, nessun tentativo (ASLRB B25.11)',
  'game.describe.kindle':
    '{unit} tenta di appiccare il fuoco a {hex}: DR {dice} contro il fattore di accensione {needed}: nessun incendio',
  'game.describe.kindleFlame':
    '{unit} tenta di appiccare il fuoco a {hex}: DR {dice} contro il fattore di accensione {needed}: fiamme',
  'game.describe.kindleDirected':
    '{unit} (diretto da {director}) tenta di appiccare il fuoco a {hex}: DR {dice} contro il fattore di accensione {needed}: nessun incendio',
  'game.describe.kindleDirectedFlame':
    '{unit} (diretto da {director}) tenta di appiccare il fuoco a {hex}: DR {dice} contro il fattore di accensione {needed}: fiamme',
  'game.describe.sniperEffectEliminated': 'eliminato',
  'game.describe.sniperEffectWounded': 'ferito (A17.1)',
  'game.describe.sniperEffectBroken': 'demoralizzato, DM (A10.62)',
  'game.describe.sniperEffectReduced': 'Riduzione per perdite',
  'game.describe.sniperEffectPinned': 'pinned',
  'game.describe.sniperEffectStun': 'il suo crew CE subisce Stun (D5.34)',
  'game.describe.sniperEffectStunRecall': 'il suo crew CE subisce STUN e Recall (D5.34)',
  'game.describe.sniperEffectImmobilized': 'Immobilized (A14.33)',
  'game.describe.sniperEffectCrewBroken': 'il suo crew inerente demoralizzato (A14.33)',
  'game.describe.sniperEffectCrewPinned': 'il suo crew inerente pinned (A14.33)',
  'game.describe.sniperEffectNone': 'nessun ulteriore effetto',
  'game.describe.sniperEffectDummy': 'una pila di esche, eliminata',
  'game.describe.sniperEffectDummies': 'esche, eliminate',
  'game.describe.sniperEffectUnseen': 'nessun effetto visibile: mantiene il suo "?" (A12.121)',
  'game.describe.sniperEffectOwnUnseen':
    '{effect}; mantiene il suo "?", il nemico non vede alcun effetto (A12.121)',
  'game.describe.sniperEffectCited': '{effect} (A14.3, {rules})',
  'game.describe.sniperEffectRule': '{effect} (A14.3)',
  'game.describe.sniperAttackResult':
    'Attacco del cecchino {side} (dr {dr}) su {target} in {location}: {result}',
  'game.describe.sniperCheck': 'Test del cecchino {side} in {location}: DR {dr}: {result} (A14.4)',
  'game.describe.sniperCheckBy':
    'Test del cecchino {side} in {location} da parte di {units} (ora TI): DR {dr}: {result} (A14.4)',
  'game.describe.sniperCheckEliminated': 'il cecchino è eliminato',
  'game.describe.sniperCheckPinned': 'il cecchino è pinned',
  'game.describe.sniperPinnedByCheck':
    'Cecchino {side} pinned dal test del cecchino {by} (A14.4): nessun ulteriore attacco o riposizionamento in questo turno del giocatore',
  'game.describe.sniperPinnedByAttack':
    'Cecchino {side} pinned dal cecchino {by} (A14.31): nessun ulteriore attacco o riposizionamento in questo turno del giocatore',
  'game.describe.sniperUnpinned': 'Il cecchino {side} non è più pinned (A14.31)',
  'game.describe.sniperPinnedForfeit':
    "SAN {total}: il cecchino {side} è pinned e rinuncia all'attacco (A14.31)",
  'game.describe.sniperEliminatedByCheck':
    'Cecchino {side} eliminato dal test del cecchino {by}: SAN ora {san} (A14.4)',
  'game.describe.sniperEliminatedByCheckRemoved':
    'Cecchino {side} eliminato dal test del cecchino {by}: SAN ora {san}, la pedina viene rimossa: nessun ulteriore attacco del cecchino (A14.4, A14.1)',
  'game.describe.sniperEliminatedByAttack':
    'Cecchino {side} eliminato dal cecchino {by}: SAN ora {san} (A14.4)',
  'game.describe.sniperEliminatedByAttackRemoved':
    'Cecchino {side} eliminato dal cecchino {by}: SAN ora {san}, la pedina viene rimossa: nessun ulteriore attacco del cecchino (A14.4, A14.1)',
  'game.describe.sniperDropped':
    "SAN {total}: la pedina del cecchino {side} è stata rimossa, quindi l'attacco richiesto non viene effettuato (A14.1)",
  'game.describe.attackFpPart': '{unit}: {base} → {fp} FP',
  'game.describe.attackFpPartWhy': '{unit}: {base} → {fp} FP ({why})',
  'game.describe.attackAreaConcealed': {
    one: "contro l'unità occultata, Area Fire: {fp} FP → colonna {column}",
    other: 'contro le unità occultate, Area Fire: {fp} FP → colonna {column}',
  },
  'game.describe.attackAreaConcealedNoColumn': {
    one: "contro l'unità occultata, Area Fire: {fp} FP → nessuna colonna",
    other: 'contro le unità occultate, Area Fire: {fp} FP → nessuna colonna',
  },
  'game.describe.attackAreaMgLong':
    'contro fanteria oltre 16 esagoni, Area Fire: {fp} FP → colonna {column}',
  'game.describe.attackAreaMgLongNoColumn':
    'contro fanteria oltre 16 esagoni, Area Fire: {fp} FP → nessuna colonna',
  'game.describe.attackDetailFp': 'FP: {mods}',
  'game.describe.attackDetailAreaFp': 'FP in Area Fire: {mods}',
  'game.describe.attackDetailDrm': 'DRM: {mods}',
  'game.describe.rowStrength': 'Potenza',
  'game.describe.rowAreaFire': 'Area Fire',
  'game.describe.rowRoll': 'Tiro',
  'game.describe.rowDrmAll': 'DRM, tutti',
  'game.describe.rowDirected': 'Diretto',
  'game.describe.rowMol': 'MOL',
  'game.describe.rowResult': 'Risultato',
  'game.describe.rowStrengthValue': '{fp} FP → {strength}',
  'game.describe.rowDr': 'DR {dr}',
  'game.describe.rowDrmNone': 'nessuno',
  'game.describe.rowAreaConcealed': {
    one: "contro l'unità occultata: {fp} FP → colonna {column}",
    other: 'contro le unità occultate: {fp} FP → colonna {column}',
  },
  'game.describe.rowAreaConcealedNoColumn': {
    one: "contro l'unità occultata: {fp} FP → nessuna colonna",
    other: 'contro le unità occultate: {fp} FP → nessuna colonna',
  },
  'game.describe.rowAreaMgLong':
    'contro fanteria oltre 16 esagoni ({rule}): {fp} FP → colonna {column}',
  'game.describe.rowAreaMgLongNoColumn':
    'contro fanteria oltre 16 esagoni ({rule}): {fp} FP → nessuna colonna',
  'game.describe.setDcTitle': 'DC piazzata → {where}',
  'game.describe.setDcText':
    'La DC piazzata detona in {where}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm} (niente TEM; ASLRB A23.71)',
  'game.describe.thrownDcTitle': '{thrower} → {hex} · DC lanciata',
  'game.describe.thrownDcTitleOwn': '{thrower} → la Location del lanciatore {hex} · DC lanciata',
  'game.describe.thrownDcText':
    'DC lanciata ({thrower}) su {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.thrownDcTextOwn':
    'DC lanciata ({thrower}) sulla Location del lanciatore {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.attackTitle': '{firers} → {hex} · {kind}',
  'game.describe.residualFp': 'Residual FP',
  'game.describe.attackWithMol': '{mode} con un MOL',
  'game.describe.attackSnapShot': '{kind} (tiro al volo)',
  'game.describe.attackSpraying': '{kind} (Spraying Fire)',
  'game.describe.attackSnapShotAt': '{kind} (tiro al volo su {hexes})',
  'game.describe.molThrowsAt': '{unit} la lancia contro {target}',
  'game.describe.molRollToKill': 'DR {dr}: il DR di To Kill del MOL',
  'game.describe.molText':
    "{mode} con un MOL contro {target} in {hex}: DR {dr}, il DR di To Kill; nessun attacco sull'IFT, nessun'altra unità non corazzata nella sua Location (ASLRB A22.612)",
  'game.describe.molThrows': '{unit} la lancia: +4 FP dopo tutte le modifiche (ASLRB A22.611)',
  'game.describe.rowFiredBy': 'Sparato da',
  'game.describe.firedByPair':
    '{first} e {second} come MMC non qualificato (ASLRB A21.13): B# -2, ROF ridotto di uno',
  'game.describe.attackPair': '{mode} ({first} e {second} come MMC non qualificato, A21.13)',
  'game.describe.attackText': '{kind} su {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.attackFlameWp':
    'DR delle fiamme del WP in {loc}: {dice} contro il fattore di accensione {needed}: nessun incendio (ASLRB A24.32)',
  'game.describe.attackFlameWpFlame':
    'DR delle fiamme del WP in {loc}: {dice} contro il fattore di accensione {needed}: fiamme (ASLRB A24.32)',
  'game.describe.attackFlame':
    'Fuoco {source} in {hex}: DR delle fiamme {dice} contro il fattore di accensione {needed}: nessun incendio (ASLRB B25.12, B25.13)',
  'game.describe.attackFlameFlame':
    'Fuoco {source} in {hex}: DR delle fiamme {dice} contro il fattore di accensione {needed}: fiamme (ASLRB B25.12, B25.13)',
  'game.describe.fireFlame': 'Fiamme in {loc}',
  'game.describe.fireFlameFrom': 'Fiamme in {loc} da {from}',
  'game.describe.fireFlameScenario': 'Fiamme in {loc} (scenario)',
  'game.describe.fireFlameFromScenario': 'Fiamme in {loc} da {from} (scenario)',
  'game.describe.fireBlaze':
    'INCENDIO in {loc} — ingresso vietato; le sue unità devono uscirne entro la fine della prossima RtPh; fumo +3 (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeRubble':
    'INCENDIO in {loc}: macerie in fiamme — ingresso vietato; le sue unità devono uscirne entro la fine della prossima RtPh; fumo +3 (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeScenario':
    'INCENDIO in {loc} (scenario) — ingresso vietato; le sue unità devono uscirne entro la fine della prossima RtPh; fumo +3 (ASLRB B25.2, B25.4)',
  'game.describe.smokeDriftCounter':
    'Il fumo deriva sottovento dalla pedina SMOKE in {loc}: Smoke dispersa (+{drm}) in {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftBlaze':
    "Il fumo deriva sottovento dall'incendio in {loc}: Smoke dispersa (+{drm}) in {hexes} (ASLRB A24.61)",
  'game.describe.smokeDriftWpCounter':
    'Il WP deriva sottovento dalla pedina SMOKE in {loc}: WP disperso (+{drm}) in {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftWpBlaze':
    "Il WP deriva sottovento dall'incendio in {loc}: WP disperso (+{drm}) in {hexes} (ASLRB A24.61)",
  'game.describe.driftGoneCounter':
    'La deriva dalla pedina SMOKE in {loc} in {hexes} viene rimossa: {why} (ASLRB A24.61)',
  'game.describe.driftGoneBlaze':
    "La deriva dall'incendio in {loc} in {hexes} viene rimossa: {why} (ASLRB A24.61)",
  'game.describe.driftGoneSource': "la sua sorgente non c'è più",
  'game.describe.driftGoneWind': 'il vento è cambiato',
  'game.describe.driftGoneDispersed':
    'la sua sorgente è dispersa: viene tolta la pedina di deriva più lontana',
  'game.describe.flameGoneOut': 'Le fiamme in {loc} vengono spente',
  'game.describe.flameGoneRubble': 'Le fiamme in {loc} vengono soffocate dalle macerie',
  'game.describe.flameGone': 'Le fiamme in {loc} si spengono',
  'game.describe.blazeCheckBlaze':
    "DR d'incendio per le fiamme in {loc}: {dice} contro il fattore di propagazione {needed}: un incendio (ASLRB B25.151)",
  'game.describe.blazeCheckOut':
    "DR d'incendio per le fiamme in {loc}: {dice} contro il fattore di propagazione {needed}: le fiamme si spengono (ASLRB B25.151)",
  'game.describe.blazeCheckFlame':
    "DR d'incendio per le fiamme in {loc}: {dice} contro il fattore di propagazione {needed}: ancora fiamme (ASLRB B25.151)",
  'game.describe.spreadGust':
    "Raffiche: l'incendio in {from} si propaga sottovento a {to}: fiamme (ASLRB B25.651)",
  'game.describe.spreadGustFar':
    "Raffiche: l'incendio in {from} si propaga di due esagoni sottovento a {to}: fiamme (ASLRB B25.651)",
  'game.describe.spreadHeavy':
    "Venti forti: l'incendio in {from} si propaga sottovento a {to}: fiamme (ASLRB B25.63)",
  'game.describe.spread':
    'Propagazione del fuoco da {from} a {to}: DR {dice} contro il fattore di propagazione {needed}: nessuna propagazione (ASLRB B25.6)',
  'game.describe.spreadFlame':
    'Propagazione del fuoco da {from} a {to}: DR {dice} contro il fattore di propagazione {needed}: fiamme (ASLRB B25.6)',
  'game.describe.gustSelect': {
    one: 'Raffiche: selezione casuale tra {candidates}: {chosen} si propaga di due esagoni (ASLRB B25.651)',
    other:
      'Raffiche: selezione casuale tra {candidates}: {chosen} si propagano di due esagoni (ASLRB B25.651)',
  },
  'game.describe.fireEliminated': "{units} eliminati nell'incendio in {loc} (ASLRB B25.4)",
  'game.describe.fireEscapeBreak':
    "{unit} si demoralizza volontariamente per andare in rotta fuori dall'incendio (ASLRB B25.4)",
  'game.describe.fireEscapeMove': "{unit} esce dall'incendio verso {hex} (ASLRB B25.4)",
  'game.describe.fireEscapeMoveInterdicted':
    "{unit} esce dall'incendio verso {hex}, soggetto a Interdiction (ASLRB B25.4)",
  'game.describe.fireEscapeStay': "{unit} resta nell'incendio (ASLRB B25.4)",
  'game.describe.extinguishOut':
    '{units} combattono le fiamme in {loc} (TI): DR di sgombero {dice}: le fiamme sono spente (ASLRB B24.72)',
  'game.describe.extinguishHampered':
    '{units} combattono le fiamme in {loc} (TI): DR di sgombero {dice}: contenute, nessun incendio in questo turno del giocatore (ASLRB B24.72)',
  'game.describe.extinguishNoEffect':
    '{units} combattono le fiamme in {loc} (TI): DR di sgombero {dice}: nessun effetto (ASLRB B24.72)',
  'game.describe.extinguishLabor':
    '{units} combattono le fiamme in {loc} (TI): DR di sgombero {dice}: nessun effetto; Lavori {labor} la prossima volta (ASLRB B24.72)',
  'game.describe.rubbleCheckCollapses':
    "dr di macerie per {loc}: {dr} contro il {kia}KIA: l'edificio crolla (ASLRB B24.11)",
  'game.describe.rubbleCheckStands':
    'dr di macerie per {loc}: {dr} contro il {kia}KIA: regge (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneCollapses':
    "dr di macerie per {loc}: {dr} +{drm} pietra contro il {kia}KIA: l'edificio crolla (ASLRB B24.11)",
  'game.describe.rubbleCheckStoneStands':
    'dr di macerie per {loc}: {dr} +{drm} pietra contro il {kia}KIA: regge (ASLRB B24.11)',
  'game.describe.rubbleWholeDown':
    "dr di crollo dell'intero esagono per {hex}: {dr}: crolla l'intero esagono (ASLRB B24.11)",
  'game.describe.rubbleWholeStands':
    "dr di crollo dell'intero esagono per {hex}: {dr}: i livelli inferiori reggono (ASLRB B24.11)",
  'game.describe.rubbleFromLevel': '{hex} dal livello {level} in su',
  'game.describe.rubble': '{where} è macerie ({kind}) {note}',
  'game.describe.rubbleBurning': '{where} è macerie ({kind}), in fiamme {note}',
  'game.describe.rubbleByCollapse': "(l'edificio in fiamme è crollato, ASLRB B25.66)",
  'game.describe.rubbleByFalling': '(caduta di macerie, ASLRB B24.121)',
  'game.describe.rubbleBySsr': '(scenario)',
  'game.describe.rubbleFallsInto':
    "DR di caduta di macerie da {hex}: dado colorato {colored}, dado bianco {white}: cadono attraverso il lato d'esagono {hexside} in {to} (ASLRB B24.12)",
  'game.describe.rubbleFallsOff':
    "DR di caduta di macerie da {hex}: dado colorato {colored}, dado bianco {white}: cadono attraverso il lato d'esagono {hexside} fuori dalla mappa (ASLRB B24.12)",
  'game.describe.rubbleStays':
    'DR di caduta di macerie da {hex}: dado colorato {colored}, dado bianco {white}: restano sul posto (ASLRB B24.12)',
  'game.describe.rubbleCrushed':
    '{units} schiacciati dalla caduta di macerie di {hex} (ASLRB B24.11, B24.121)',
  'game.describe.rubbleBuried': '{units} sepolti sotto le macerie di {hex} (ASLRB B24.11, B24.121)',
  'game.describe.rubbleCollapse':
    'Crollo: {chosen} (selezione casuale tra {candidates}) (ASLRB B25.66)',
  'game.describe.fireLaneHexGrain': "l'Hex Grain",
  'game.describe.fireLaneAltGrainLeft': "l'Alternate Hex Grain di sinistra",
  'game.describe.fireLaneAltGrainRight': "l'Alternate Hex Grain di destra",
  'game.describe.fireLaneFpIn': '{fp} FP in {hex}',
  'game.describe.fireLanePlaced':
    'Fire Lane {lane} ({mg}) piazzata lungo {grain} fino a {end}: {locations} (A9.22)',
  'game.describe.fireLanePlacedGaps':
    'Fire Lane {lane} ({mg}) piazzata lungo {grain} fino a {end}: {locations}; {gaps} fuori dalla sua LOS o gittata (A9.22)',
  'game.describe.fireLaneCancelled': 'Fire Lane {lane} annullata: {reason} (A9.223)',
  'game.describe.fireLaneNone': 'Nessuna Fire Lane da {mg}: {reason}',
  'game.describe.fireLaneMalfunction':
    'La Fire Lane {lane} manda in guasto {mg} (DR originale {dr}, A9.223)',
  'game.describe.swMalfunctioned': '{unit} mette deliberatamente in guasto {sw} (A9.73)',
  'game.describe.swDestroyed': '{unit} distrugge {sw} (A9.73)',
  'game.describe.swDestroyedMa': '{unit} distrugge il suo armamento principale (A9.73)',
  'game.describe.dmDismantled': '{unit} smonta {sw} (A9.8)',
  'game.describe.dmReassembled': '{unit} rimonta {sw} (A9.8)',
  'game.describe.wreckBurning':
    '{vehicle} brucia: il DR di To Kill finale {dr} è al massimo la metà del TK# finale {limit} (C7.6)',
  'game.describe.wreckBurningFt':
    '{vehicle} brucia: il DR di distruzione del FT {dr} è inferiore al TK# {limit} (C7.6)',
  'game.describe.wreckBurningFt2':
    '{vehicle} brucia: un DR di To Kill del FT originale di 2 (C7.344)',
  'game.describe.wreckBurningMol':
    '{vehicle} brucia: il DR di distruzione del MOL {dr} è inferiore al TK# {limit} (A22.612)',
  'game.describe.wreckBurningArea':
    '{vehicle} brucia: il DR finale {dr} è al massimo la metà del DR K/# {limit} (C1.55)',
  'game.describe.wreckBurningCc':
    '{vehicle} brucia: il DR di CC {dr} è al massimo la metà del CCV {limit} (A11.5)',
  'game.describe.wreckBurningCcUnlikely':
    '{vehicle} brucia: un 1 sul dado dopo un 2 originale (A11.501)',
  'game.describe.wreckBurningMines': '{vehicle} brucia: un attacco di mine A-T 4KIA (B28.52)',
  'game.describe.wreckBurningVehicleLine':
    '{vehicle} brucia: il DR finale {dr} è al massimo la metà del numero di eliminazione {limit} (A7.308)',
  'game.describe.wreckBurningVehicleLineUnlikely':
    '{vehicle} brucia: un 1 sul dr di Unlikely Kill (A7.309)',
  'game.describe.passengersBoarded': '{units} sono saliti su {vehicle} (D6.4)',
  'game.describe.gunLimbered':
    "{unit} aggancia all'avantreno {gun}: nessuno dei due spara di nuovo in questo turno del giocatore (C10.2)",
  'game.describe.gunUnlimbered':
    "{unit} sgancia dall'avantreno {gun}: nessuno dei due spara di nuovo in questo turno del giocatore (C10.2)",
  'game.describe.gunLimberedMany':
    "{unit} agganciano all'avantreno {gun}: né il Gun né loro sparano di nuovo in questo turno del giocatore (C10.2, C10.111)",
  'game.describe.gunUnlimberedMany':
    "{unit} sganciano dall'avantreno {gun}: né il Gun né loro sparano di nuovo in questo turno del giocatore (C10.2, C10.111)",
  'game.describe.towHooked': '{vehicle} aggancia {gun} ({crew}); tutti sono TI (C10.11)',
  'game.describe.towHookedLoad': '{vehicle} aggancia {gun} e carica {crew}; tutti sono TI (C10.11)',
  'game.describe.towHookFailed':
    '{vehicle} non riesce ad agganciare {gun}: {crew} non è più non pinned e in Good Order accanto a esso (D5.43)',
  'game.describe.towHookFailedMany':
    '{vehicle} non riesce ad agganciare {gun}: {crew} non sono più tutti non pinned e in Good Order accanto a esso (D5.43)',
  'game.describe.towUnhooked': '{vehicle} sgancia {gun}; {crew} lo prende in carico (C10.12)',
  'game.describe.towUnhookedMany':
    '{vehicle} sgancia {gun}; {crew} lo prendono in carico (C10.12, C10.111)',
  'game.describe.towUnhookFailed':
    '{vehicle} non riesce a sganciare {gun}: {crew} non è più in grado di prenderlo in carico (D5.43)',
  'game.describe.towUnhookFailedMany':
    '{vehicle} non riesce a sganciare {gun}: {crew} non sono più tutti in grado di prenderlo in carico (D5.43)',
  'game.describe.porteeLoaded': '{crew} carica {gun} en portee su {vehicle} (C10.51)',
  'game.describe.porteeUnloaded': '{crew} scarica {gun} da {vehicle} (C10.51)',
  'game.describe.porteeFailed':
    '{crew} non riesce a (s)caricare {gun}: pinned o demoralizzato durante la sua MPh (C10.51)',
  'game.describe.vehicleAbandoned': 'Il crew di {vehicle} lo abbandona: {crew} a piedi (D5.41)',
  'game.describe.vehicleAbandonedUnhook':
    'Il crew di {vehicle} lo abbandona, sganciando {gun}: {crew} a piedi (D5.41)',
  'game.describe.vehicleReentered': '{crew} entra in {vehicle} come suo crew (D5.42)',
  'game.describe.vehicleReenteredHook':
    '{crew} entra in {vehicle} come suo crew e aggancia {gun} (D5.42, C10.11)',
  'game.describe.vehicleReenterFailed':
    '{crew} non riesce a entrare in {vehicle}: pinned o demoralizzato durante la sua MPh (D5.42)',
  'game.describe.passengersUnloaded': '{units} scaricati sotto {vehicle} (D6.5)',
  'game.describe.passengerForcedRout':
    '{unit}, demoralizzato a bordo di {vehicle} abbandonato, va in rotta sotto di esso con DM (D6.1)',
  'game.describe.passengerSurvived':
    '{unit} DR di sopravvivenza {dice} ≤ CS {cs}: fuori, sotto il relitto di {vehicle} (D6.9)',
  'game.describe.passengerLost':
    '{unit} DR di sopravvivenza {dice} > CS {cs}: perso con {vehicle} (D6.9)',
  'game.describe.passengerBurned': '{unit} è perso con il relitto in fiamme di {vehicle} (A7.308)',
  'game.describe.passengerCc':
    '{unit} è perso con {vehicle}, eliminato in combattimento ravvicinato (A11.611)',
  'game.describe.passengerNoSurvival':
    '{unit} è perso con {vehicle}: nessun DR di sopravvivenza (D6.9)',
  'game.describe.vehicleLineKill':
    '{vehicle} sulla riga ★ Vehicle, {column} FP: DR finale {dr} < Kill {kill}, eliminato (A7.308)',
  'game.describe.vehicleLineBurning':
    '{vehicle} sulla riga ★ Vehicle, {column} FP: DR finale {dr} ≤ metà di Kill {kill}, relitto in fiamme (A7.308)',
  'game.describe.vehicleLineImmobilized':
    '{vehicle} sulla riga ★ Vehicle, {column} FP: DR finale {dr} = Kill {kill}, Immobilized (A7.308)',
  'game.describe.vehicleLineNone':
    '{vehicle} sulla riga ★ Vehicle, {column} FP: DR finale {dr} > Kill {kill}, nessun effetto (A7.308)',
  'game.describe.vehicleLineUnlikely': '(dr di Unlikely Kill {dr}, A7.309)',
  'game.describe.unarmoredTkKill':
    'Colpo {ammo} su {vehicle} non corazzato: DR TK {dice} < {tk}, distrutto (D6.71)',
  'game.describe.unarmoredTkImmobilized':
    'Colpo {ammo} su {vehicle} non corazzato: DR TK {dice} = {tk}, Immobilized (D6.71)',
  'game.describe.unarmoredTkMiss':
    'Colpo {ammo} su {vehicle} non corazzato: DR TK {dice} > {tk}, nessun effetto (D6.71, C7.311)',
  'game.describe.unarmoredTkDud':
    'Colpo {ammo} su {vehicle} non corazzato: DR TK {dice}, un proiettile inesploso (C7.35)',
  'game.describe.generalCollateral':
    'Attacco collaterale generale sul crew e sui passeggeri di {vehicle}: {column} FP, DR {dr}: {result} (D.8B)',
  'game.describe.specificCollateral':
    'Attacco collaterale specifico sul crew e sui passeggeri di {vehicle}: {column} FP, DR {dr}: {result} (D.8A)',
  'game.describe.wreckBurningRedCs': '(CS# rosso: -1 al DR)',
  'game.describe.crewSurvivalYes':
    '{vehicle} DR di Crew Survival {dice} ≤ CS {cs}: il suo crew sopravvive, sotto il relitto in Hazardous Movement (D5.6)',
  'game.describe.crewSurvivalNo':
    '{vehicle} DR di Crew Survival {dice} > CS {cs}: il suo crew è perso (D5.6)',
  'game.describe.crewSurvivalNone':
    '{vehicle}: un cs# minuscolo non dà al suo crew alcun DR di Crew Survival (D5.6)',
  'game.describe.immobTcPassed':
    '{vehicle} TC di immobilizzazione {dice} contro {morale}: il crew resta (D5.5)',
  'game.describe.immobTcFailed':
    '{vehicle} TC di immobilizzazione {dice} contro {morale}: il crew si lancia fuori sotto di esso; il veicolo è abbandonato (D5.5)',
  'game.describe.immobTcWouldHave': 'Un DR originale di 5 lo avrebbe distrutto o messo in Shock:',
  'game.describe.wreckSpreadFlame':
    '{vehicle} in fiamme propaga il fuoco a {to}: DR {dice} ≥ {needed}, fiamme (B25.6)',
  'game.describe.wreckSpreadNone':
    '{vehicle} in fiamme non propaga il fuoco a {to}: DR {dice} < {needed} (B25.6)',
  'game.describe.wreckSpreadHeavy':
    'Venti forti: {vehicle} in fiamme propaga il fuoco a {to}, fiamme (B25.63)',
  'game.describe.wreckSpreadGust':
    'Raffiche: {vehicle} in fiamme propaga il fuoco a {to}, fiamme (B25.651)',
  'game.describe.wreckBlazeGone':
    '{loc} è un incendio: il relitto in fiamme di {vehicle} viene rimosso (B25.14)',
  'game.describe.swAssembled': '{rule}: {unit} assembla {sw}',
  'game.describe.onceDrNmcConcealment':
    'ogni MMC in Good Order non impilato con un leader in Good Order effettua un NMC',
  'game.describe.onceDrHalted':
    '{leader} e ogni unità impilata con lui sono fermi per il turno di gioco {turn}: nessuna azione tranne la rotta o il combattimento ravvicinato',
  'game.describe.onceDrHaltedIn':
    '{leader} in {hex} e ogni unità impilata con lui sono fermi per il turno di gioco {turn}: nessuna azione tranne la rotta o il combattimento ravvicinato',
  'game.describe.onceDrHaltedLeader':
    'il leader e ogni unità impilata con lui sono fermi per il turno di gioco {turn}: nessuna azione tranne la rotta o il combattimento ravvicinato',
  'game.describe.onceDrSpent': 'nessun effetto; il dr è consumato',
  'game.describe.onceDr': '{rule}: dr {dr} (serve < {turn}) — {outcome}',
  'game.describe.onceDrNmcLosesConcealment':
    "NMC {unit}: DR {dr} → {final} contro {morale} — fallito: perde l'occultamento",
  'game.describe.onceDrNmcFailed':
    'NMC {unit}: DR {dr} → {final} contro {morale} — fallito (nessun effetto)',
  'game.describe.onceDrNmcPassed': 'NMC {unit}: DR {dr} → {final} contro {morale} — superato',
  'game.describe.onceDrRallied': {
    one: '{rule}: {units} si raduna automaticamente accanto a {leader}',
    other: '{rule}: {units} si radunano automaticamente accanto a {leader}',
  },
  'game.describe.leaderReliefCheck':
    '{rule}: {leader} ({unit}) ha fallito il test di morale ed è sollevato dal comando: pinned per il resto della partita; {replacement} entra al turno {turn}',
  'game.describe.leaderReliefMc':
    '{rule}: {leader} ({unit}) ha fallito un MC ed è sollevato dal comando: pinned per il resto della partita; {replacement} entra al turno {turn}',
  'game.describe.edgeNorth': 'nord',
  'game.describe.edgeEast': 'est',
  'game.describe.edgeSouth': 'sud',
  'game.describe.edgeWest': 'ovest',
  'game.describe.entryAfterFireReinforcements': 'rinforzi',
  'game.describe.entryAfterFire':
    '{rule}: primo attacco di fuoco {firer} (turno {firedOn}): {group} ({side}) entrano al turno {turn}',
  'game.describe.entryAfterFireEdge':
    '{rule}: primo attacco di fuoco {firer} (turno {firedOn}): {group} ({side}) entrano al turno {turn} lungo il bordo {edge}',
  'game.describe.entryAfterFireTheir':
    '{rule}: loro primo attacco di fuoco (turno {firedOn}): {group} ({side}) entrano al turno {turn}',
  'game.describe.entryAfterFireTheirEdge':
    '{rule}: loro primo attacco di fuoco (turno {firedOn}): {group} ({side}) entrano al turno {turn} lungo il bordo {edge}',
  'game.describe.reinforcementAppears': 'Appare un rinforzo {side}: {units} in {hexes}',
  'game.describe.reinforcementDelayed': {
    one: 'Il rinforzo {side} non può apparire: nessun esagono in cui schierarsi; previsto al turno {turn}',
    other:
      'I rinforzi {side} non possono apparire: nessun esagono in cui schierarsi; previsti al turno {turn}',
  },
  'game.describe.reserveKept': {
    one: '{side} ha tenuto indietro {count} unità: entra al turno {turn} lungo il bordo {edges}',
    other:
      '{side} ha tenuto indietro {count} unità: entrano al turno {turn} lungo il bordo {edges}',
  },
  'game.describe.reserveKeptLabel': {
    one: '{side} ha tenuto indietro {count} unità ({label}): entra al turno {turn} lungo il bordo {edges}',
    other:
      '{side} ha tenuto indietro {count} unità ({label}): entrano al turno {turn} lungo il bordo {edges}',
  },
  'game.describe.weatherBegins': 'DR meteo {dr}: inizia {sky}',
  'game.describe.weatherEnds': 'DR meteo {dr}: finisce {sky}',
  'game.describe.weatherNoChange': 'DR meteo {dr}: nessun cambiamento',
  'game.describe.weatherNow': 'Meteo attuale: {weather}',
  'game.describe.noLosText': '{kind} su {hex} da {from}: {why} — {units} hanno sparato a vuoto',
  'game.describe.noLosTextDr':
    '{kind} su {hex} da {from}: {why} — {units} hanno sparato a vuoto (DR {dr} per guasto e ROF)',
  'game.describe.noLosTextDrCowers':
    '{kind} su {hex} da {from}: {why} — {units} hanno sparato a vuoto (DR {dr} per guasto e ROF, Cowering)',
  'game.describe.noLosObstructed':
    'LOS ostruita: un FT non può attaccare attraverso di essa a lunga gittata (ASLRB A22.32)',
  'game.describe.noLosBlocked': 'nessuna LOS ({blockers})',
  'game.describe.noDrText':
    '{kind} su {hex}: {fp} FP → colonna {column}, DRM {drm}: nessun DR effettuato, perché anche il tiro migliore non potrebbe dare alcun risultato (ASLRB A14.1)',
  'game.describe.noDrTextNoColumn':
    '{kind} su {hex}: {fp} FP → nessuna colonna, DRM {drm}: nessun DR effettuato, perché anche il tiro migliore non potrebbe dare alcun risultato (ASLRB A14.1)',
  'game.describe.resultConcealed': '? (occultato): {result} (DR finale {dr})',
  'game.describe.resultCritical': '{unit}: eliminato con il suo Gun (colpo critico)',
  'game.describe.resultLine': '{unit}: {result} (DR finale {dr})',
  'game.describe.resultLineOwn': '{unit}: {result} (DR finale {dr}: {own})',
  'game.describe.resultLineNoCheck':
    '{unit}: {result} (DR finale {dr}) — nessun effetto: già pinned o demoralizzato (un PTC colpisce solo unità non demoralizzate e non pinned)',
  'game.describe.resultLineOwnNoCheck':
    '{unit}: {result} (DR finale {dr}: {own}) — nessun effetto: già pinned o demoralizzato (un PTC colpisce solo unità non demoralizzate e non pinned)',
  'game.describe.resultRow': '{unit}: DR finale {dr}',
  'game.describe.resultRowNoCheck': 'nessun effetto (già pinned o demoralizzato)',
  'game.describe.dmPlaced': "{units}: posti sotto DM (l'attacco poteva infliggere un NMC)",
  'game.describe.rofKept':
    '{sw} mantiene il ROF (dr colorato {dr} ≤ {rof}): può sparare di nuovo in questa fase',
  'game.describe.rofLostExceeded': '{sw} perde il ROF: dr colorato {dr} > {rof}',
  'game.describe.rofLost': '{sw} perde il ROF: {why}',
  'game.describe.residualHalf': 'metà della colonna {column}: {half}',
  'game.describe.residualOutside': {
    one: "−{count} colonna per +{count} DRM dall'esterno dell'esagono",
    other: "−{count} colonne per +{count} DRM dall'esterno dell'esagono",
  },
  'game.describe.residualAirBurst': {
    one: '+{count} colonna (Air Burst)',
    other: '+{count} colonne (Air Burst)',
  },
  'game.describe.residualLeft': 'Residual FP {fp} lasciato in {hex}',
  'game.describe.residualLeftWhy': 'Residual FP {fp} lasciato in {hex} ({why})',
  'game.describe.rofDeclined': '{sw} rinuncia al suo ROF: {fp} Residual FP lasciato in {hex}',
  'game.describe.vehicleStatusImmobilized': '{vehicle} è Immobilized ({by})',
  'game.describe.vehicleStatusShocked': '{vehicle} è in Shock ({by})',
  'game.describe.vehicleStatusStunned': '{vehicle} è in Stun ({by})',
  'game.describe.vehicleStatusStun': '{vehicle} è in STUN e subisce Recall ({by})',
  'game.describe.vehicleStatusBu': '{vehicle} chiude i portelli (BU) ({by})',
  'game.describe.vehicleStatusOther': '{vehicle} {status} ({by})',
  'game.describe.vehicleCheckPasses':
    '{vehicle} {check} del crew (morale {morale}): DR {dr} → superato',
  'game.describe.vehicleCheckFails':
    '{vehicle} {check} del crew (morale {morale}): DR {dr} → fallito',
  'game.describe.collateralAttack':
    'Attacco collaterale sul crew di {target}: colonna {column}, DR {dr} +{drm} CE → {result}',
  'game.describe.areaHitKill':
    "{vehicle} subisce un colpo ({location}) dell'Area Target Type: distrutto",
  'game.describe.areaHitShock':
    "{vehicle} subisce un colpo ({location}) dell'Area Target Type: Shock",
  'game.describe.areaHitImmobilized':
    "{vehicle} subisce un colpo ({location}) dell'Area Target Type: Immobilized",
  'game.describe.areaHitNone':
    "{vehicle} subisce un colpo ({location}) dell'Area Target Type: nessun effetto sull'AFV",
  'game.describe.areaHitSpared':
    "{vehicle} subisce un colpo ({location}) dell'Area Target Type: {reason}",
  'game.describe.hdHullHitTrench':
    'colpo allo scafo su {target}: nessun effetto, è in scafo defilato sotto la trincea (ASLRB B27.52, D4.2)',
  'game.describe.hdHullHitRoadblock':
    'colpo allo scafo su {target}: nessun effetto, è in scafo defilato dietro il blocco stradale (ASLRB B9.36, D4.2)',
  'game.describe.caseGImmobilized':
    '{target}: colpo allo scafo, Immobilized dal tentativo di Deliberate Immobilization (ASLRB C5.72)',
  'game.describe.caseGTurret':
    '{target}: colpo alla torretta, nessun effetto per un tentativo di Deliberate Immobilization (ASLRB C5.72)',
  'game.describe.boreSightSet': '{weapon} fa Bore Sighting su {loc} (ASLRB C6.42)',
  'game.describe.boreSightCleared': '{weapon}: Bore Sighting annullato',
  'game.describe.bombardArea':
    'Bombardamento da parte dei {side}: designata {area}, {count} esagoni (C1.81)',
  'game.describe.bombardSpared':
    'Bombardamento: i sei dr sono {dr} (finali {finals}); righe {coords} risparmiate ({spared} esagoni), {attacked} esagoni bombardati (C1.81)',
  'game.describe.bombardCheck':
    'NMC di bombardamento: {what} in {hex}, DR {dr} contro {ml}: {outcome} (C1.82)',
  'game.describe.bombardWhat.building': "l'edificio",
  'game.describe.bombardWhat.pillbox': 'il pillbox',
  'game.describe.bombardWhat.wire': 'il reticolato',
  'game.describe.bombardWhat.roadblock': 'il blocco stradale',
  'game.describe.bombardWhat.mines': 'il campo minato',
  'game.describe.bombardWhat.vehicle': 'un veicolo',
  'game.describe.bombardWhat.weapon': "un'arma",
  'game.describe.bombardWhat.dummy': 'una pila "?"',
  'game.describe.bombardOutcome.passed': 'superato',
  'game.describe.bombardOutcome.rubbled': 'ridotto in macerie',
  'game.describe.bombardOutcome.rubbledFrom': 'ridotto in macerie dal livello {level} in su',
  'game.describe.bombardOutcome.destroyed': 'distrutto con il suo contenuto',
  'game.describe.bombardOutcome.eliminated': 'eliminato',
  'game.describe.bombardOutcome.immobilized': 'Immobilized',
  'game.describe.bombardOutcome.malfunctioned': 'guasto',
  'game.describe.bombardDone': 'Bombardamento terminato: inizia il gioco (C1.8)',
  'game.describe.shellholeFfe': 'Crateri in {hex}: un KIA originale di un FFE HE da 150+mm (B2.1)',
  'game.describe.shellholeBombard': 'Crateri in {hex} dovuti al bombardamento (C1.823)',
  'game.describe.boreSightDone': 'Bore Sighting registrato ({side}, ASLRB C6.42)',
  'game.describe.boreSightRevealed':
    '{weapon} aveva fatto Bore Sighting su {loc}: Case M -2 (ASLRB C6.4)',
  'game.describe.boreSightLost': '{weapon}: Bore Sighting perso, {reason} (ASLRB C6.43)',
  'game.describe.hdChosenTem':
    "{vehicle}: per questo tiro si usa il TEM dell'esagono invece dello scafo defilato (ASLRB B9.36, D4.2)",
  'game.describe.gunDuelVehicle':
    'Gun Duel (C2.2401): {vehicle} risponde a {weapon}; DRM di Gun Duel {vDrm} contro {dDrm}: {vehicle} spara per primo',
  'game.describe.gunDuelDefender':
    'Gun Duel (C2.2401): {vehicle} risponde a {weapon}; DRM di Gun Duel {vDrm} contro {dDrm}: {weapon} spara per primo',
  'game.describe.gunDuelDrOffVehicle':
    'Gun Duel (C2.2401): {vehicle} risponde a {weapon}; DRM di Gun Duel pari {vDrm}, DR di To Hit finale {vFinal} contro {dFinal}: {vehicle} spara per primo',
  'game.describe.gunDuelDrOffDefender':
    'Gun Duel (C2.2401): {vehicle} risponde a {weapon}; DRM di Gun Duel pari {vDrm}, DR di To Hit finale {vFinal} contro {dFinal}: {weapon} spara per primo',
  'game.describe.gunDuelSimultaneous':
    'Gun Duel (C2.2401): {vehicle} risponde a {weapon}; DRM di Gun Duel pari {vDrm} e DR di To Hit finale pari {vFinal}: i due tiri sono simultanei',
  'game.describe.gunDuelBffDefender':
    'Gun Duel (C5.33): {weapon} risponde al Bounding First Fire di {vehicle}; DRM di Gun Duel {dDrm} contro {vDrm}: {weapon} spara per primo',
  'game.describe.gunDuelBffDrOffVehicle':
    'Gun Duel (C5.33): {weapon} risponde al Bounding First Fire di {vehicle}; DRM di Gun Duel pari {vDrm}, DR finale {dFinal} contro {vFinal}: {vehicle} spara per primo',
  'game.describe.gunDuelBffDrOffDefender':
    'Gun Duel (C5.33): {weapon} risponde al Bounding First Fire di {vehicle}; DRM di Gun Duel pari {vDrm}, DR finale {dFinal} contro {vFinal}: {weapon} spara per primo',
  'game.describe.gunDuelBffSimultaneous':
    'Gun Duel (C5.33): {weapon} risponde al Bounding First Fire di {vehicle}; DRM di Gun Duel pari {vDrm} e DR finale pari {vFinal}: i due tiri sono simultanei',
  'game.describe.gunDuelVoidVehicle':
    'Il tiro di Gun Duel di {vehicle} è annullato: non può più sparare (C2.2401)',
  'game.describe.gunDuelVoidDefender':
    'Il tiro di {weapon} è annullato: non può più sparare (C2.2401)',
  'game.describe.hdChosenHullDown':
    '{vehicle}: in scafo defilato per questo tiro (ASLRB B9.36, D4.2)',
  'game.describe.rclBackblast':
    'Backblast di {weapon} in {zone}: nessuno lì viene colpito (ASLRB C12.3, C12.31)',
  'game.describe.rclBackblastTi':
    'Backblast di {weapon} in {zone}: {units} TI per il resto del turno del giocatore (ASLRB C12.31)',
  'game.describe.rclFlame':
    'Backblast di RCL in {hex}: DR delle fiamme {dice} contro il fattore di accensione {needed}: nessun incendio (ASLRB C12.4)',
  'game.describe.rclFlameFlame':
    'Backblast di RCL in {hex}: DR delle fiamme {dice} contro il fattore di accensione {needed}: fiamme (ASLRB C12.4)',
  'game.describe.manhandleTi':
    '{units} TI per il resto del turno del giocatore: la spinta è terminata (ASLRB C10.3, A4.8)',
  'game.describe.vehicleRecuperationShockRecovers':
    '{vehicle} dr di recupero da Shock {dr}: si riprende',
  'game.describe.vehicleRecuperationShockUk':
    '{vehicle} dr di recupero da Shock {dr}: passa a Unconfirmed Kill',
  'game.describe.vehicleRecuperationShockWreck':
    '{vehicle} dr di recupero da Shock {dr}: è un relitto',
  'game.describe.vehicleRecuperationUkRecovers':
    '{vehicle} dr di recupero da Unconfirmed Kill {dr}: si riprende',
  'game.describe.vehicleRecuperationUkUk':
    '{vehicle} dr di recupero da Unconfirmed Kill {dr}: passa a Unconfirmed Kill',
  'game.describe.vehicleRecuperationUkWreck':
    '{vehicle} dr di recupero da Unconfirmed Kill {dr}: è un relitto',
  'game.describe.vehicleSmokePlaced':
    '{vehicle} fumo {dispenser}: DR {dr} → Smoke dispersa in {hex}',
  'game.describe.vehicleSmokeNone': '{vehicle} fumo {dispenser}: DR {dr} → niente fumo',
  'game.describe.vehicleMotionAttemptSucceeds':
    '{vehicle} tentativo di Motion: dr {dr} contro {mp} MP nella sua LOS → in Motion',
  'game.describe.vehicleMotionAttemptFails':
    '{vehicle} tentativo di Motion: dr {dr} contro {mp} MP nella sua LOS → fallito',
  'game.describe.vehicleMoveBegin': '{vehicle} inizia il movimento da fermo, senza avviarsi',
  'game.describe.vehicleMoveOnInMotion': '{vehicle} prosegue in Motion (niente MP di avvio)',
  'game.describe.vehicleMoveStart': '{vehicle} si avvia ({mp} MP)',
  'game.describe.vehicleMoveRestart': '{vehicle} si riavvia (1 MP)',
  'game.describe.vehicleMoveStop': '{vehicle} si ferma',
  'game.describe.vehicleMoveStopMp': '{vehicle} si ferma (1 MP)',
  'game.describe.vehicleMoveDelay': '{vehicle} attende {mp} MP',
  'game.describe.vehicleMoveTurn': {
    one: "{vehicle} ruota lo scafo di {count} vertice d'esagono ({mp} MP)",
    other: "{vehicle} ruota lo scafo di {count} vertici d'esagono ({mp} MP)",
  },
  'game.describe.vehicleMoveTurret': '{vehicle} orienta la torretta',
  'game.describe.vehicleMoveEndInMotion': '{vehicle} termina il movimento in Motion',
  'game.describe.vehicleMoveEnd': '{vehicle} termina il movimento',
  'game.describe.vehicleMotionTurnHull': {
    one: "{vehicle} ruota lo scafo di {count} vertice d'esagono in Motion (gratis)",
    other: "{vehicle} ruota lo scafo di {count} vertici d'esagono in Motion (gratis)",
  },
  'game.describe.vehicleMotionTurnTurret': '{vehicle} orienta la torretta (in Motion)',
  'game.describe.vehicleReliabilityRuns': '{vehicle} DR di affidabilità meccanica {dr}: funziona',
  'game.describe.vehicleReliabilityStalls':
    '{vehicle} DR di affidabilità meccanica {dr}: si spegne, {wasted} MP sprecati (Russian Vehicle Note M)',
  'game.describe.vehicleReliabilityBreaksDown':
    '{vehicle} DR di affidabilità meccanica {dr}: si guasta: Immobilized',
  'game.describe.ssrReinforcements':
    '{rule}: rinforzi {side} dr {dr} → {n}× {what} entrano in questo turno',
  'game.describe.ssrReinforcementsChart': 'Tabella per il turno {turn}: {chart}',
  'game.describe.ssrEntryOrderTurn': '{group} entra al turno {turn}',
  'game.describe.ssrEntryOrderDr': "{rule}: ordine d'ingresso {side} dr {dr} → {turns}",
  'game.describe.ssrEntryLosses': {
    one: '{rule}: perdite di {group} dr {dr} → {count}× {from} diventa {to}',
    other: '{rule}: perdite di {group} dr {dr} → {count}× {from} diventano {to}',
  },
  'game.describe.ssrForceChart': '{rule}: {chart} {side} dr {dr} → {units}',
  'game.describe.ssrForceChartVp': '{rule}: {chart} {side} dr {dr} → {units}; {vp} VP per vincere',
  'game.describe.ssrScatterSecret': '{group} in segreto',
  'game.describe.ssrScatterAt': '{group} in {hex}',
  'game.describe.ssrScatterStacks': { one: '{group} {count} pila', other: '{group} {count} pile' },
  'game.describe.ssrScatter': '{rule}: esagoni di raduno {side} scelti: {groups} ({stacks})',
  'game.describe.ssrScatterNorth': 'nord',
  'game.describe.ssrScatterNortheast': 'nord-est',
  'game.describe.ssrScatterSoutheast': 'sud-est',
  'game.describe.ssrScatterSouth': 'sud',
  'game.describe.ssrScatterSouthwest': 'sud-ovest',
  'game.describe.ssrScatterNorthwest': 'nord-ovest',
  'game.describe.ssrScatterLanded':
    '{rule}: pila {label} ({units}) — dado colorato {colored} ({direction}), dado bianco {white} → {hex}',
  'game.describe.ssrScatterLandedOff':
    "{rule}: pila {label} ({units}) — dado colorato {colored} ({direction}), dado bianco {white} → {hex} (fuori mappa: sull'esagono di bordo più vicino, pinned e CX)",
  'game.describe.ssrLengthSecret': '{rule}: durata della partita {side} (segreta): {length} turni',
  'game.describe.ssrLengthRecorded':
    '{rule}: {side} ha annotato in segreto la durata della partita',
  'game.describe.ssrEntryStretchReinforcements': 'i rinforzi',
  'game.describe.ssrEntryStretch':
    "Tratto d'ingresso {side}: {forces} entrano {label} ({from}–{to})",
  'game.describe.ssrEntryHex': "Esagono d'ingresso {side}: {forces} entrano {label}",
  'game.describe.ssrLengthRevealed':
    '{rule}: la partita dura {length} turni — tavole in gioco: {boards}',
  'game.describe.ssrLengthRevealedRemoved':
    "{rule}: la partita dura {length} turni — tavole in gioco: {boards} · rimossi dall'OB {side}: {units}",
  'game.describe.ssrReinforcementTable': '{rule}: tabella dei rinforzi {side} dr {dr} → {units}',
  'game.describe.ssrReinforcementTableNothing':
    '{rule}: tabella dei rinforzi {side} dr {dr} → niente',
  'game.describe.ssrEntryGroupsPick': '{group} al turno {turn} in {hex}',
  'game.describe.ssrEntryGroupsSecret': "{rule}: gruppi d'ingresso {side} (segreti): {picks}",
  'game.describe.ssrEntryGroupsPicked':
    "{rule}: {side} ha scelto in segreto i suoi gruppi, turni ed esagoni d'ingresso",
  'game.describe.ssrLeaderPtcPinned':
    '{rule}: 1PTC {unit}: DR {dr} {drm} → {final} contro {morale} — pinned per questo turno del giocatore',
  'game.describe.ssrLeaderPtcPassed':
    '{rule}: 1PTC {unit}: DR {dr} {drm} → {final} contro {morale} — superato',
  'game.describe.fortFoxholeDug': '{side} scavano una buca 1S in {hex} (ASLRB B27.11)',
  'game.describe.fortCounter': '{kind} {hex}',
  'game.describe.fortHidden': '{kind} {hex} (nascosto)',
  'game.describe.fortRecorded': '{kind} {hex} (annotato)',
  'game.describe.fortPlacedOwn': '{side} ha piazzato: {counters} (SSR)',
  'game.describe.fortPlaced': {
    one: '{side} ha piazzato {count} pedina di fortificazione (SSR)',
    other: '{side} ha piazzato {count} pedine di fortificazione (SSR)',
  },
  'game.describe.fortPlacedShown': {
    one: '{side} ha piazzato {count} pedina di fortificazione (SSR): {counters}',
    other: '{side} ha piazzato {count} pedine di fortificazione (SSR): {counters}',
  },
  'game.describe.fortPlacedSecret': {
    one: '{side} ha piazzato {count} pedina di fortificazione (SSR): {secret} nascoste o annotate',
    other:
      '{side} ha piazzato {count} pedine di fortificazione (SSR): {secret} nascoste o annotate',
  },
  'game.describe.fortPlacedShownSecret': {
    one: '{side} ha piazzato {count} pedina di fortificazione (SSR): {counters}; {secret} nascoste o annotate',
    other:
      '{side} ha piazzato {count} pedine di fortificazione (SSR): {counters}; {secret} nascoste o annotate',
  },
  'game.describe.pillboxKnownSmoke':
    "Pillbox in {hex}: la SMOKE piazzata dall'interno rende noto il suo contenuto al nemico entro 16 esagoni con LOS verso di esso (ASLRB B30.7)",
  'game.describe.pillboxKnownAttack':
    "Pillbox in {hex}: un attacco effettuato dall'interno rende noto il suo contenuto al nemico entro 16 esagoni con LOS verso di esso (ASLRB B30.7)",
  'game.describe.fortRevealedByLos': "un'unità nemica in Good Order in LOS",
  'game.describe.fortRevealedByTem': 'la richiesta del suo TEM',
  'game.describe.fortRevealedByConcealment': "un'unità al suo interno che perde l'occultamento",
  'game.describe.fortRevealedByEntry': "un'unità che vi entra",
  'game.describe.fortRevealedByAttempt': 'un movimento nemico che essa impedisce',
  'game.describe.fortRevealedByAttack': 'il suo attacco',
  'game.describe.fortRevealedBySearch': 'una perlustrazione',
  'game.describe.fortRevealedByGrown':
    'una nuova buca scavata lì che sostituisce la sua pedina (ASLRB B27.12)',
  'game.describe.fortRevealedByRout':
    "un'unità in rotta che vi entra sotto, fuori dalla portata dell'Interdiction (ASLRB B27.41)",
  'game.describe.fortRevealedBySniper':
    'il suo proprietario, per il bersaglio alternativo di un cecchino nemico (ASLRB A14.21)',
  'game.describe.fortRevealedByStrengthHidden':
    'un attacco del campo minato il cui risultato doveva essere verificato: la sua forza viene mostrata (ASLRB B28.41)',
  'game.describe.fortRevealedByStrength': 'la sua forza che viene mostrata (ASLRB B28.41, B28.53)',
  'game.describe.fortRevealedByMineAttack':
    "il suo attacco contro un'unità che entra o esce: una pedina di campo minato noto, forza coperta (ASLRB B28.1, B28.48)",
  'game.describe.fortRevealedByDummyFound':
    "un'unità che vi entra: un esagono non minato della fascia, segnato con una pedina fittizia (ASLRB B28.47)",
  'game.describe.fortRevealed': '{kind} in {hex} rivelato da {how} (ASLRB A12.33)',
  'game.describe.fortDummiesExtra': {
    one: '{side}: dr segreto del campo minato fittizio {dr} — {count} pedina fittizia in più (ASLRB B28.47)',
    other:
      '{side}: dr segreto del campo minato fittizio {dr} — {count} pedine fittizie in più (ASLRB B28.47)',
  },
  'game.describe.fortDummiesNone':
    '{side}: dr segreto del campo minato fittizio {dr} — nessuna in più (ASLRB B28.47)',
  'game.describe.fortifiedLocation': '{location} è una Location di edificio fortificato',
  'game.describe.fortifiedBuilding': "L'edificio {hex} è fortificato",
  'game.describe.fortifiedRevealedSniper':
    '{what} (+1 TEM): rivelato dal suo proprietario per il bersaglio alternativo di un cecchino nemico (ASLRB A14.21)',
  'game.describe.fortifiedRevealedFire': '{what} (+1 TEM): rivelato dal fuoco su {hex}',
  'game.describe.fortifiedRevealedAttempt':
    "{what} (+1 TEM): rivelato da un'unità che tenta di entrare in {hex}",
  'game.describe.fortifiedRevealedEntry':
    "{what} (+1 TEM): rivelato da un'unità che entra in {hex}",
  'game.describe.checkFpf':
    'NMC di FPF sul tiratore {unit}: DR originale {dr} → {final} contro {vs} — {outcome}',
  'game.describe.checkLine': '{check} {unit}: DR {dr} → {final} contro {vs} — {outcome}',
  'game.describe.checkLineReversed':
    '{check} {unit}: DR {dr} {mod} leadership invertita → {final} contro {vs} — {outcome}',
  'game.describe.checkRowFpf': 'NMC di FPF',
  'game.describe.checkRowFpfValue': '{unit}: DR originale {dr} → {final} contro {vs}',
  'game.describe.checkRowValue': '{unit}: DR {dr} → {final} contro {vs}',
  'game.describe.checkRowReason': '{unit} ({reason}): DR {dr} → {final} contro {vs}',
  'game.describe.checkRowReasonReversed':
    '{unit} ({reason}): DR {dr} {mod} leadership invertita → {final} contro {vs}',
  'game.describe.routInterdiction': 'Interdiction',
  'game.describe.routInterdictionBy': 'Interdiction da parte di {units}',
  'game.describe.routNoInterdictionLowCrawl': 'nessuna Interdiction (Low Crawl)',
  'game.describe.routNoInterdictionNotOpen': 'nessuna Interdiction (non Open Ground)',
  'game.describe.routNoInterdictionEntrenched':
    'nessuna Interdiction (sotto il trinceramento, ASLRB B27.41)',
  'game.describe.routNoInterdictionNoEnemy':
    'nessuna Interdiction (nessun nemico in grado di interdire)',
  'game.describe.routStep': 'Rotta: {unit} verso {hex} · {why}',
  'game.describe.routLowCrawl': 'Low Crawl: {unit} verso {hex} · {why}',
  'game.describe.routRefigured': 'Destinazione ricalcolata da {hex} (ASLRB A10.51)',
  'game.describe.routRefiguredAdjacent':
    'Destinazione ricalcolata da {hex}: {hex} è ADIACENTE al {unit} (ASLRB A10.51)',
  'game.describe.routRefiguredInView':
    'Destinazione ricalcolata da {hex}: il {unit} è diventato visibile (ASLRB A10.51)',
  'game.describe.swManned': '{weapon} ora servito da {unit}',
  'game.describe.swCarried': '{weapon} ora portato da {unit}',
  'game.describe.swLeft': '{weapon} lasciato in {hex}',
  'game.describe.czLost': "se n'è andato con l'ultima unità sotto di esso",
  'game.describe.czLone': 'un "?" non può stare da solo (A12.1 nota 18)',
  'game.describe.czCombined': 'due pile occultate riunite (A12.11)',
  'game.describe.czDetected': "un'esca scoperta per individuazione (A12.15)",
  'game.describe.czMoved':
    "un'esca si è mossa allo scoperto in vista di un nemico in Good Order (A12.11)",
  'game.describe.czOpen': "un'esca in Open Ground nella LOS nemica (A12.11)",
  'game.describe.czAttacked': 'una pila di esche attaccata (A12.14)',
  'game.describe.czChecks': 'una pila di esche ha fallito il test a morale 7 (A12.14)',
  'game.describe.czShown': "una pila di esche non ha potuto mostrare un'unità reale (A12.15)",
  'game.describe.czRemoved': 'Un "?" rimosso ({why})',
  'game.describe.pieceEliminated': '{unit} eliminato ({reason})',
  'game.describe.acqLost': '{unit} perde la sua pedina di bersaglio acquisito',
  'game.describe.acqLostOwnFp':
    '{unit} perde la sua pedina di bersaglio acquisito (chi la possiede ha sparato con il proprio FP, {rule})',
  'game.describe.swMalfunctions': '{weapon} si guasta',
  'game.describe.swMalfunctionsFixed': '{weapon} di {vehicle} si guasta',
  'game.describe.repairMa': 'MA',
  'game.describe.repairMg': 'MG',
  'game.describe.repairRepaired': '{weapon} di {vehicle} è riparato (dr di riparazione {dr})',
  'game.describe.repairDisabled':
    '{weapon} di {vehicle} è definitivamente fuori uso (dr di riparazione {dr})',
  'game.describe.repairRecalled':
    '{weapon} di {vehicle} è definitivamente fuori uso (Recall) (dr di riparazione {dr})',
  'game.describe.repairNone': '{weapon} di {vehicle} resta guasto (dr di riparazione {dr})',
  'game.describe.repairOther': '{weapon} di {vehicle}: {result} (dr di riparazione {dr})',
  'game.describe.ccAmbushBy': 'dr di Ambush in {hex}: {rolls} → Ambush {side}',
  'game.describe.ccAmbushNone': 'dr di Ambush in {hex}: {rolls} → nessun Ambush',
  'game.describe.ccNoAttack': 'CC in {location} ({side}): nessun attacco dichiarato',
  'game.describe.ccTargetDrm': '{drm} contro {unit}',
  'game.describe.ccAttack':
    'CC in {location} ({side}): {odds}, DR {dr} contro kill {kill} — {result}',
  'game.describe.ccAttackChart':
    'CC in {location} ({side}): {odds}, DR {dr} contro kill {kill} ({chart}) — {result}',
  'game.describe.ccAttackStrength':
    'CC in {location} ({side}): {attack} contro {defense} → {odds}, DR {dr} contro kill {kill} — {result}',
  'game.describe.ccAttackStrengthChart':
    'CC in {location} ({side}): {attack} contro {defense} → {odds}, DR {dr} contro kill {kill} ({chart}) — {result}',
  'game.describe.randomSelectionTie': 'pareggio, si ritira: {rolls}',
  'game.describe.randomSelectionNext': 'successivo: {rolls}',
  'game.describe.randomSelection': '{what}, selezione casuale (dr più alto): {rounds}',
  'game.describe.randomSelectionPicked':
    '{what}, selezione casuale (dr più alto): {rounds} → {picked}',
  'game.describe.interdictionEliminated': 'eliminato',
  'game.describe.interdictionCasualty': 'Riduzione per perdite',
  'game.describe.interdictionPinned': 'pinned: la rotta finisce qui',
  'game.describe.interdictionPassed': 'superato',
  'game.describe.interdiction': 'Interdiction: {unit} — NMC, DR {dr} → {outcome}',
  'game.describe.interdictionMorale':
    'Interdiction: {unit} — NMC, DR {dr} contro morale da demoralizzato {morale} → {outcome}',
  'game.describe.interdictionEntering':
    'Interdiction: {unit} che entra in {hex} — NMC, DR {dr} → {outcome}',
  'game.describe.interdictionEnteringMorale':
    'Interdiction: {unit} che entra in {hex} — NMC, DR {dr} contro morale da demoralizzato {morale} → {outcome}',
  'game.describe.entryDrEnters':
    "{force}: dr d'ingresso {dr} (serve {need}) → entra in questo turno",
  'game.describe.entryDrNotEnters':
    "{force}: dr d'ingresso {dr} (serve {need}) → non entra in questo turno",
  'game.describe.grenadesSmokeUnseen':
    "Granate fumogene di un'unità non vista in {location}: dr {dr}",
  'game.describe.grenadesWpUnseen': "Granate WP di un'unità non vista in {location}: dr {dr}",
  'game.describe.grenadesSmokePlaced':
    'Granate fumogene di {unit} in {location}: dr {dr} (serve ≤ {need}) → Smoke piazzata',
  'game.describe.grenadesSmokeNone':
    'Granate fumogene di {unit} in {location}: dr {dr} (serve ≤ {need}) → niente Smoke',
  'game.describe.grenadesWpPlaced':
    'Granate WP di {unit} in {location}: dr {dr} (serve ≤ {need}) → WP piazzato (+1)',
  'game.describe.grenadesWpNone':
    'Granate WP di {unit} in {location}: dr {dr} (serve ≤ {need}) → niente WP',
  'game.describe.grenadeUpSmoke':
    'dr successivo {dr} (1–3 per piazzarla sopra): la Smoke va in {location} (ASLRB A24.1)',
  'game.describe.grenadeBackSmoke':
    'dr successivo {dr} (1–3 per piazzarla sopra): la Smoke va nella propria Location, {location} (ASLRB A24.1)',
  'game.describe.grenadeUpWp':
    'dr successivo {dr} (1–3 per piazzarlo sopra): il WP va in {location} (ASLRB A24.1)',
  'game.describe.grenadeBackWp':
    'dr successivo {dr} (1–3 per piazzarlo sopra): il WP va nella propria Location, {location} (ASLRB A24.1)',
  'game.describe.woundSeverityDr': 'dr di gravità della ferita {dr} ({cause})',
  'game.describe.woundSeveritySniper': 'dr di gravità della ferita {dr} ({cause})',
  'game.describe.rollDr': '{label}: DR {dr}',
  'game.describe.rollDrSmall': '{label}: dr {dice}',
  'game.describe.gameOverWin': 'Partita finita — vincono i {side} ({reason})',
  'game.describe.gameOverDraw': 'Partita finita — pareggio ({reason})',
  'game.describe.replacedCommissarSub': '{unit} diventa un {counter} (A25.22)',
  'game.describe.replacedCommissarCr':
    'Raduno fallito sotto il commissario politico, riduzione per perdite (A25.222): {unit} diventa {counter}',
  'game.describe.replacedBecomes': '{unit} diventa {counter}',
  'game.describe.replacedCr': 'Riduzione per perdite: {unit} diventa {counter}',
  'game.describe.replacedCommissar':
    'Raduno fallito sotto il commissario politico (A25.222): {unit} diventa {counter}',
  'game.describe.replacedRally':
    'Raduno fallito sotto un leader giapponese (SK4 8.1.7): {unit} diventa {counter}',
  'game.describe.deployedAsTwo': '{squad} schierato come due {hs}',
  'game.describe.deployedAsTwoRule': '{rule}: {squad} schierato come due {hs}',
  'game.describe.elrReplaced': 'ELR: {unit} diventa {counter} (fallito di {failedBy}, ELR {elr})',
  'game.describe.leaderCreated': 'Creazione di leader per {unit}: dr {dr} — creato {leader}',
  'game.describe.leaderNotCreatedWhy':
    'Creazione di leader per {unit}: dr {dr} — nessun leader: {why}',
  'game.describe.leaderNotCreated': 'Creazione di leader per {unit}: dr {dr} — nessun leader',
  'game.describe.fortifiedLocations': '{side} ha fortificato {locations} (SSR)',
  'game.describe.fortifiedLocationsSecret': {
    one: '{side} ha designato in segreto {count} Location di edificio fortificato (SSR)',
    other: '{side} ha designato in segreto {count} Location di edificio fortificato (SSR)',
  },
  'game.describe.fortifiedBuildings': "{side} ha fortificato l'edificio {buildings} (SSR)",
  'game.describe.fortifiedBuildingsSecret': {
    one: '{side} ha designato in segreto {count} edificio fortificato (SSR)',
    other: '{side} ha designato in segreto {count} edifici fortificati (SSR)',
  },
  'game.describe.wireBypassRefused':
    'Reticolato in {wire}: {units} non possono fare Bypass di {hex} (ASLRB B26.44); nulla viene speso e il movimento continua',
  'game.describe.wireVehicleRefused':
    '{vehicle} trova un reticolato in {hex}: nulla viene speso, ed entrarvi costa i suoi MP per il reticolato e un Bog Check (ASLRB B26.43)',
  'game.describe.entVehicleDitch':
    '{vehicle} trova un fossato anticarro: nessun veicolo può entrarvi (ASLRB B27.56) in {hex}; nulla viene speso',
  'game.describe.entVehicleFoxhole':
    "{vehicle} trova una buca: entrare nel suo esagono costa 2 MP in più a un'autoblindo (ASLRB B27.43) in {hex}; nulla viene speso",
  'game.describe.entVehicleTrench':
    '{vehicle} trova una trincea: nessun veicolo a ruote o semicingolato può entrare nel suo esagono (ASLRB B27.55) in {hex}; nulla viene speso',
  'game.describe.fortifiedGunRefused':
    '{units} non possono spingere il Gun in {where}: una Location di edificio fortificato (ASLRB B23.93); i MF vengono spesi dove si trovano e il movimento è finito',
  'game.describe.fortifiedAdvanceRefused':
    '{where} è una Location di edificio fortificato tenuta da una Squad in Good Order non pinned: {units} resta fermo e perde la sua avanzata (ASLRB B23.922)',
  'game.describe.fortifiedMoveRefused':
    '{where} è una Location di edificio fortificato tenuta da una Squad in Good Order non pinned: {units} si ferma prima, i MF spesi dove si trova, e il suo movimento è finito (ASLRB B23.922)',
  'game.describe.breachDeclared':
    "{unit} piazza una DC contro il lato d'esagono {hexside} per aprire una breccia (1 MF, ASLRB B23.9221)",
  'game.describe.breachDud':
    "Tentativo di breccia sul lato d'esagono {hexside}: la DC non detona (DR {dr})",
  'game.describe.breachBreached':
    "Tentativo di breccia sul lato d'esagono {hexside}: DR {dr} — {result}: la breccia è aperta",
  'game.describe.breachUnfortified':
    "Tentativo di breccia sul lato d'esagono {hexside}: DR {dr} — {result}: nessuna breccia: {hex} non è una Location di edificio fortificato, e la DC attacca solo come Area Fire (ASLRB B23.9221)",
  'game.describe.breachHolds':
    "Tentativo di breccia sul lato d'esagono {hexside}: DR {dr} — {result}: il muro regge",
  'game.describe.breachOpen':
    "Breccia: il lato d'esagono {hexside} è aperto: la fanteria può entrare da lì (ASLRB B23.9221)",
  'game.describe.breachOpenHe':
    "Breccia: il lato d'esagono {hexside} è aperto (un KIA da HE): la fanteria può entrare da lì (ASLRB B23.9221)",
  'game.describe.breachOpenLevel':
    "Breccia: il lato d'esagono {hexside} al livello {level} è aperto: la fanteria può entrare da lì (ASLRB B23.9221)",
  'game.describe.breachOpenLevelHe':
    "Breccia: il lato d'esagono {hexside} al livello {level} è aperto (un KIA da HE): la fanteria può entrare da lì (ASLRB B23.9221)",
  'game.describe.routDesignates': 'Rotta: {unit} designa {hex} come destinazione (ASLRB A10.51)',
  'game.describe.routReopened':
    "Rotta: {unit} non può terminare la rotta in {hex} accanto a un'unità nemica lì diventata nota: deve proseguire la rotta con i MF che gli restano (ASLRB A10.533, A12.32, A10.51)",
  'game.describe.volBreakRange':
    '{unit} si demoralizza volontariamente (A10.41): nella LOS e nella gittata normale di {by}; DM, può andare in rotta',
  'game.describe.volBreakAdjacent':
    '{unit} si demoralizza volontariamente (A10.41): ADJACENT a {by}; DM, può andare in rotta',
  'game.describe.volBreakByCz': 'un "?" in {hex}',
  'game.describe.volBreakRefused':
    "{unit} non può demoralizzarsi volontariamente: il \"?\" ADJACENT in {locs} non nascondeva alcuna unità, solo esche, e un'esca non permette alcuna demoralizzazione volontaria (ASLRB A10.41, A12.11); l'unità resta com'era",
  'game.describe.disrupted':
    '{unit} disorganizzato (fallito di {failedBy}, ELR {elr}; nessuna unità inferiore per sostituirlo, A19.12): niente auto-raduno, si arrende a un nemico ADJACENT in Good Order',
  'game.describe.gurkhaHandToHand':
    "{side}: il combattimento ravvicinato in {hex} diventa corpo a corpo (Gurkha, A25.43): numeri di eliminazione rossi per entrambi gli schieramenti finché dura la mischia; -1 all'attacco di un Gurkha armato e non pinned contro fanteria (J2.31)",
  'game.describe.notDisrupted':
    '{unit} soltanto demoralizzato (fallito di {failedBy}, ELR {elr}): {why}',
  'game.describe.surrenderRout':
    'non poteva andare in rotta senza Interdiction o Low Crawl (A20.21)',
  'game.describe.surrenderDisrupted':
    'disorganizzato, si arrende nonostante qualunque via di rotta (A19.12, A20.21)',
  'game.describe.surrenderEncircled':
    'accerchiato, si arrende nonostante qualunque via di rotta (A7.7, A20.21)',
  'game.describe.surrenderDisruptedSame':
    'disorganizzato, in una Location con un nemico in Good Order (A19.12)',
  'game.describe.surrenderFailure': 'la sua rotta è fallita accanto al nemico (A10.5, A20.21)',
  'game.describe.surrenderHeatOfBattle':
    'resa per Heat of Battle, come se fosse nella stessa Location (A15.5, A20.21)',
  'game.describe.surrender': {
    one: '{units} in {hex} si arrende: {why}',
    other: '{units} in {hex} si arrendono: {why}',
  },
  'game.describe.hobBarred': '{result} impossibile: {why}',
  'game.describe.hobOriginal2':
    '2 originale sul {source} di {unit}: DR di Heat of Battle {dr} = {final}: {results} ({rules})',
  'game.describe.hobOriginal2Treated':
    '2 originale sul {source} di {unit}: DR di Heat of Battle {dr} = {final}: {results} ({from} trattato come {to}: {why}) ({rules})',
  'game.describe.hobRow': 'Heat of Battle',
  'game.describe.hobRowValue': '{unit}: DR {dr} → {final}',
  'game.describe.hobHardensFanatic': '{unit} ottiene Battle Hardening: Fanatic (A15.3, A10.8)',
  'game.describe.hobHardensTo': '{unit} ottiene Battle Hardening e diventa {to} (A15.3)',
  'game.describe.hobRefusesFanatic': '{unit} rifiuta il Battle Hardening a Fanatic (A15.3)',
  'game.describe.hobRefusesTo': '{unit} rifiuta il Battle Hardening a {to} (A15.3)',
  'game.describe.integrityLossReduced':
    'Conteggio perdite {side} +{bpv} BPV ({unit} ridotto a HS): {tally} su una base di Integrity di {base} (A16.1, A16.11)',
  'game.describe.integrityLossCaptured':
    'Conteggio perdite {side} +{bpv} BPV ({unit} catturato): {tally} su una base di Integrity di {base} (A16.1, A16.11)',
  'game.describe.integrityLossEliminated':
    'Conteggio perdite {side} +{bpv} BPV ({unit} eliminato): {tally} su una base di Integrity di {base} (A16.1, A16.11)',
  'game.describe.integrityAUnit': "un'unità",
  'game.describe.integrityElr': 'ELR {from} → {to}',
  'game.describe.integrityElrLowered': 'ELR abbassato',
  'game.describe.integrityAlreadyZero': 'ELR abbassato (già a 0, A16.21)',
  'game.describe.integrityUnderlined': 'morale sottolineato',
  'game.describe.integrityNoLoss': 'nessuna perdita di ELR',
  'game.describe.integrityCheck':
    'Test di Integrity {side}: DR {dr} {cases} = {final}: {result} (A16.2)',
  'game.describe.integrityCheckLowered':
    'Test di Integrity {side}: DR {dr} {cases} = {final}: {result} (A16.2, A16.21)',
  'game.describe.integrityRow': 'Test di Integrity',
  'game.describe.integrityRowValue': '{side}: DR {dr} → {final}',
  'game.describe.integrityBase':
    'Rinforzi {side}: ricevuti {bpv} BPV di MMC; base di Integrity +{added}, portata a {base} (A16.12)',
  'game.describe.integrityBaseArmor':
    'Rinforzi {side}: ricevuti {bpv} BPV di MMC e mezzi corazzati; base di Integrity +{added}, portata a {base} (A16.12)',
  'game.describe.regainDeclinesHardening':
    '{side} rinuncia a tentare di recuperare ELR dopo il Battle Hardening di un leader (A16.3)',
  'game.describe.regainDeclinesReinforcements':
    "{side} rinuncia a tentare di recuperare ELR all'arrivo dei rinforzi (A16.3)",
  'game.describe.regainAttemptHardening':
    '{side} tenta di recuperare ELR dopo il Battle Hardening di un leader: DR {dr} = {final}: {result} (A16.3)',
  'game.describe.regainAttemptReinforcements':
    "{side} tenta di recuperare ELR all'arrivo dei rinforzi: DR {dr} = {final}: {result} (A16.3)",
  'game.describe.regainElrCleared':
    'ELR {from} → {to}; il DRM +{cleared} per perdita di base di Integrity è annullato',
  'game.describe.regainNoElrLost': 'nessun ELR perso',
  'game.describe.regainNoElrLostCleared':
    'nessun ELR perso; il DRM +{cleared} per perdita di base di Integrity è annullato',
  'game.describe.regainFails': 'fallito',
  'game.describe.regainRow': 'Recupero ELR',
  'game.describe.regainRowValue': '{side}: DR {dr} → {final} (≤ 2)',
  'game.describe.hobHeroCreated':
    'Heat of Battle: {unit} crea un eroe (1-4-9) nella sua Location (A15.21)',
  'game.describe.hobNoHero': 'Heat of Battle: nessun eroe per {unit} (A15.21)',
  'game.describe.hobNoHeroWhy': 'Heat of Battle: nessun eroe per {unit}: {why} (A15.21)',
  'game.describe.hobHeroic':
    'Heat of Battle: {unit} diventa eroico: radunato, morale 9 o il proprio, -1 a ogni attacco cui partecipa (A15.21, A15.24)',
  'game.describe.hobSurrenders':
    'Heat of Battle: {unit} è demoralizzato e disorganizzato e si arrende a {receivers} (A15.5, A19.12)',
  'game.describe.hobSurrenderNoOne':
    'Heat of Battle: {unit} è demoralizzato e disorganizzato; nessun nemico armato in Good Order ADJACENT a cui arrendersi (A15.5, A19.12)',
  'game.describe.berserk':
    '{unit} diventa Berserk: morale 10, 8 MF; carica il nemico noto più vicino (A15.4, A15.43)',
  'game.describe.berserkWhy':
    '{unit} diventa Berserk ({why}): morale 10, 8 MF; carica il nemico noto più vicino (A15.4, A15.43)',
  'game.describe.berserkTcPasses':
    '{leader} è Berserk: {unit} effettua un TC Berserk: DR {dr} = {final} contro {morale}: superato, Berserk con lui (A15.41)',
  'game.describe.berserkTcFails':
    "{leader} è Berserk: {unit} effettua un TC Berserk: DR {dr} = {final} contro {morale}: fallito, resta com'è (A15.41)",
  'game.describe.berserkEnded': '{unit} non è più Berserk (A15.46)',
  'game.describe.berserkEndedWhy': '{unit} non è più Berserk: {why} (A15.46)',
  'game.describe.chargeToEquidistant':
    'il nemico noto più vicino, equidistante in {locs}: il proprietario ne sceglie uno',
  'game.describe.chargeToNearest': 'il nemico noto più vicino in {loc}',
  'game.describe.chargePicked': {
    one: 'Berserk: {units} carica {target}, scelto tra i bersagli equidistanti (A15.43)',
    other: 'Berserk: {units} caricano {target}, scelto tra i bersagli equidistanti (A15.43)',
  },
  'game.describe.chargeRetarget': {
    one: 'Berserk: {units} ora carica {to}, più vicino di prima (A15.431)',
    other: 'Berserk: {units} ora caricano {to}, più vicino di prima (A15.431)',
  },
  'game.describe.charge': {
    one: 'Berserk: {units} carica {to} (A15.43)',
    other: 'Berserk: {units} caricano {to} (A15.43)',
  },
  'game.describe.chargeMoving': {
    one: 'Berserk: {units} carica {to}, Berserk durante il movimento (A15.43)',
    other: 'Berserk: {units} caricano {to}, Berserk durante il movimento (A15.43)',
  },
  'game.describe.chargeDropped': '{unit} abbandona {sw}: {why}',
  'game.describe.chargeDroppedRule': '{unit} abbandona {sw} (A15.431)',
  'game.describe.chargeKept': '{unit} tiene {sw} per la carica (A15.431)',
  'game.describe.chargeKeptNone': '{unit} non tiene alcuna SW per la carica (A15.431)',
  'game.describe.molCheckNone':
    '{unit}, MOL Check: dr {roll} (un risultato finale di 1-3 ha un MOL, ASLRB A22.611) → nessun MOL',
  'game.describe.molCheckNoAttack':
    '{unit}, MOL Check: dr {roll} (un risultato finale di 1-3 ha un MOL, ASLRB A22.611) → né MOL né attacco: un HS, una crew o uno SMC che fallisce non può attaccare affatto (ASLRB A22.611)',
  'game.describe.molCheckAfvNone':
    "{unit}, MOL Check: dr {roll} (un risultato finale di 1-3 ha un MOL, ASLRB A22.611) → nessun MOL: l'attacco, meno i 4 FP del MOL, colpisce ogni unità non corazzata nella Location (ASLRB A22.612)",
  'game.describe.molCheckFp':
    '{unit}, MOL Check: dr {roll} (un risultato finale di 1-3 ha un MOL, ASLRB A22.611) → MOL: +4 FP',
  'game.describe.molCheckAfv':
    "{unit}, MOL Check: dr {roll} (un risultato finale di 1-3 ha un MOL, ASLRB A22.611) → MOL: il DR dell'attacco è il suo DR To Kill contro l'AFV (ASLRB A22.612)",
  'game.describe.molCheckKindlingNone':
    '{unit}, MOL Check (appiccare il fuoco): dr {roll} (un risultato finale di 1-3 ha un MOL, ASLRB A22.611) → nessun MOL: il tentativo prosegue senza DRM (ASLRB A22.613)',
  'game.describe.molCheckKindling':
    '{unit}, MOL Check (appiccare il fuoco): dr {roll} (un risultato finale di 1-3 ha un MOL, ASLRB A22.611) → MOL: +2 al suo DR per appiccare il fuoco (ASLRB A22.613)',
  'game.describe.dcThrow':
    '{thrower} lancia una DC su {hex} ({mode}; X# {x}): {drm}; poi la propria Location {from}, {ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowSpared':
    '{thrower} lancia una DC su {hex} ({mode}; X# {x}): {drm}; la propria Location non è attaccata: {reason} (ASLRB A23.6)',
  'game.describe.dcThrowVehicle':
    '{thrower} lancia una DC in {hex} contro {vehicle} ({mode}; X# {x}): DR di posizione {drm}; poi la propria Location {from}, {ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowVehicleSpared':
    '{thrower} lancia una DC in {hex} contro {vehicle} ({mode}; X# {x}): DR di posizione {drm}; la propria Location non è attaccata: {reason} (ASLRB A23.6)',
  'game.describe.dcMalfunction':
    'La DC lanciata subisce un guasto: DR {dr} ≥ X# {x}; viene rimossa senza esplodere e nulla viene attaccato (ASLRB A23.4)',
  'game.describe.dcMalfunctionToKill':
    'La DC lanciata subisce un guasto: DR To Kill {dr} ≥ X# {x}; viene rimossa senza esplodere e nulla viene attaccato (ASLRB A23.4)',
  'game.describe.dcSet':
    '{setter} piazza una DC in {loc}: tutti i suoi MF ({mf}) come Hazardous Movement (ASLRB A23.7, A4.62)',
  'game.describe.dcSetAssisted':
    "{setter} piazza una DC in {loc}, con l'aiuto di {leader}: tutti i suoi MF ({mf}) come Hazardous Movement (ASLRB A23.7, A4.62)",
  'game.describe.dcSetDrWhy':
    '{unit} era {why} prima del suo dr: la DC non è piazzata (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledSet': 'dr di piazzamento DC: la DC è piazzata (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledNotSet': 'dr di piazzamento DC: la DC non è piazzata (ASLRB A23.7)',
  'game.describe.dcSetDrSet':
    'Piazzamento DC: dr {dr} contro US# {us}: la DC è piazzata (ASLRB A23.7)',
  'game.describe.dcSetDrNotSet':
    'Piazzamento DC: dr {dr} contro US# {us}: la DC non è piazzata; resta con la sua unità (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderSet':
    'Piazzamento DC: dr {dr} {drm} ({leader}) contro US# {us}: la DC è piazzata (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderNotSet':
    'Piazzamento DC: dr {dr} {drm} ({leader}) contro US# {us}: la DC non è piazzata; resta con la sua unità (ASLRB A23.7)',
  'game.describe.dcSetPlaced': 'DC piazzata in {loc}: piazzata (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsr':
    'DC piazzata in {loc}: piazzata prima della partita (ASLRB A23.7)',
  'game.describe.dcSetPlacedHidden':
    'DC piazzata in {loc}: piazzata prima della partita, nascosta (ASLRB A23.7)',
  'game.describe.dcSetPlacedDetonator':
    'DC piazzata in {loc}: piazzata; detonatore {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsrDetonator':
    'DC piazzata in {loc}: piazzata prima della partita; detonatore {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedHiddenDetonator':
    'DC piazzata in {loc}: piazzata prima della partita, nascosta; detonatore {detonator} (ASLRB A23.7)',
  'game.describe.dcSetRemoved': 'DC piazzata in {loc} rimossa: {reason} (ASLRB A23.72)',
  'game.describe.dcSetRevealedSearch':
    'Una DC piazzata nascosta in {loc} viene rivelata (perlustrazione; ASLRB A23.72)',
  'game.describe.dcSetRevealedDetonation':
    'Una DC piazzata nascosta in {loc} viene rivelata (la sua esplosione; ASLRB A23.72)',
  'game.describe.dcDetonatePassed':
    '{who} fa detonare la DC piazzata in {loc} ({mode}): DR di NTC {dr} — superato: esplode (ASLRB A23.7)',
  'game.describe.dcDetonateFailed':
    '{who} fa detonare la DC piazzata in {loc} ({mode}): DR di NTC {dr} — fallito: nessuna esplosione; il tentativo conta come suo uso di una SW (ASLRB A23.7)',
  'game.describe.dcDetonateVsPassed':
    '{who} fa detonare la DC piazzata in {loc} ({mode}): DR di NTC {dr} contro {morale} — superato: esplode (ASLRB A23.7)',
  'game.describe.dcDetonateVsFailed':
    '{who} fa detonare la DC piazzata in {loc} ({mode}): DR di NTC {dr} contro {morale} — fallito: nessuna esplosione; il tentativo conta come suo uso di una SW (ASLRB A23.7)',
  'game.describe.dcDetonateItsDetonator': 'il suo detonatore',
  'game.describe.dcSetMalfunction':
    'La DC piazzata subisce un guasto: DR {dr} ≥ X# {x}; viene rimossa senza esplodere (ASLRB A23.7)',
  'game.describe.dcSetMalfunctionEnemies': {
    one: 'La DC piazzata subisce un guasto: DR {dr} +{count} (unità di fanteria nemica presente) ≥ X# {x}; viene rimossa senza esplodere (ASLRB A23.7)',
    other:
      'La DC piazzata subisce un guasto: DR {dr} +{count} (unità di fanteria nemiche presenti) ≥ X# {x}; viene rimossa senza esplodere (ASLRB A23.7)',
  },
  'game.describe.dcSetDestroyed':
    'Distruzione casuale di SW della DC piazzata in {loc}: dr {dr} sulla colonna {column}: {result}, eliminata (ASLRB A9.74, A23.72)',
  'game.describe.dcSetSurvives':
    'Distruzione casuale di SW della DC piazzata in {loc}: dr {dr} sulla colonna {column}: sopravvive (ASLRB A9.74, A23.72)',
  'game.describe.dcDetonatorChoose':
    'Detonatore della DC piazzata, squad diviso: annota quale HS conserva la capacità, {units} (Q&A su ASLRB A23.7)',
  'game.describe.dcDetonatorRecorded':
    'Detonatore della DC piazzata annotato: {unit} (Q&A su ASLRB A23.7)',
  'game.describe.dcDetonatorNone':
    'La DC piazzata non ha più un detonatore: la capacità non viene mai trasferita (Q&A su ASLRB A23.7)',
  'game.describe.molTkNegated':
    'MOL dr colorato 6: il tentativo To Kill di {thrower} è annullato, e nessun attacco collaterale (ASLRB A22.612)',
  'game.describe.molColoured': 'MOL dr colorato {colored}: {what} (ASLRB A22.6111)',
  'game.describe.molColouredFlame':
    'MOL dr colorato {colored}: {what}; fiamme in {loc} (ASLRB A22.6111)',
  'game.describe.molColouredNoFlame':
    'MOL dr colorato {colored}: {what}; niente fiamme in {loc} (dr bianco {white}) (ASLRB A22.6111)',
  'game.describe.molColouredNoFlameWhy':
    'MOL dr colorato {colored}: {what}; niente fiamme in {loc} (dr bianco {white}: {why}) (ASLRB A22.6111)',
  'game.describe.molColouredVoidedBreaks':
    'FP di {thrower} e MOL annullati, {thrower} si demoralizza',
  'game.describe.molColouredVoidedBerserk':
    'FP di {thrower} e MOL annullati (Berserk: nessun effetto)',
  'game.describe.molColouredAlight': 'il MOL incendia il bersaglio',
  'game.describe.pfCheckFires':
    '{unit}, Panzerfaust check: dr {roll} (un dr finale di 1-3 trova un PF) → ha un PF e lo spara',
  'game.describe.pfCheckNone':
    '{unit}, Panzerfaust check: dr {roll} (un dr finale di 1-3 trova un PF) → nessun PF',
  'game.describe.pfCheckPinned':
    '{unit}, Panzerfaust check: dr {roll} (un dr finale di 1-3 trova un PF) → nessun PF, pinned (6 originale)',
  'game.describe.pfCheckReduced':
    '{unit}, Panzerfaust check: dr {roll} → un 6 originale mentre è pinned: riduzione per perdite (Berserk o eroico, ASLRB C13.31)',
  'game.describe.atmmPlaced':
    "{unit}, ATMM Check contro {vehicle}: dr {roll} (un risultato finale di 1-3 ne piazza uno) → -3 all'attacco in CC",
  'game.describe.atmmNone':
    "{unit}, ATMM Check contro {vehicle}: dr {roll} → nessun uomo in posizione; l'attacco in CC prosegue senza",
  'game.describe.atmmPinned':
    "{unit}, ATMM Check contro {vehicle}: dr {roll} → un 6 originale: pinned (CCV -1), l'attacco prosegue",
  'game.describe.pfCheckBroken':
    '{unit}, Panzerfaust check: dr {roll} (un dr finale di 1-3 trova un PF) → nessun PF, demoralizzato (6 originale mentre era pinned)',
  'game.describe.rowTarget': 'Bersaglio',
  'game.describe.rowToHit': 'To Hit',
  'game.describe.rowDrm': 'DRM',
  'game.describe.shotNoAmmo': 'niente {ammo}',
  'game.describe.shotCriticalHit': 'COLPO CRITICO',
  'game.describe.shotHit': 'COLPITO',
  'game.describe.shotMiss': 'mancato',
  'game.describe.shotCaseKHit':
    '{result}; il "?" presente, con TH {th} (Case K, ASLRB A12.13): colpito anch\'esso',
  'game.describe.shotCaseKNotHit':
    '{result}; il "?" presente, con TH {th} (Case K, ASLRB A12.13): non colpito',
  'game.describe.shotFiredByPair':
    '{weapon} (sparato da {firer} e {helper} come MMC non qualificato, A21.13)',
  'game.describe.shotFiredAsLightMortar':
    '{weapon} (sparato da {firer} da solo come mortaio leggero: niente ROF multiplo, C9.2)',
  'game.describe.shotSpottedBy': '{weapon} (osservato da {spotter}, C9.3)',
  'game.describe.spotterDesignated': '{spotter} è lo Spotter di {mortar} (C9.3)',
  'game.describe.spotterPassed':
    '{spotter} mantiene la designazione di Spotter per {mortar} (A1.31, C9.3)',
  'game.describe.spotterLost':
    "{mortar} ha perso il suo Spotter {spotter} ({reason}): un nuovo Spotter dall'inizio della prossima MPh del suo proprietario (C9.3)",
  'game.describe.spotterLostEliminated': 'eliminato',
  'game.describe.spotterLostBroken': 'demoralizzato',
  'game.describe.spotterLostCaptured': 'catturato',
  'game.describe.spotterDue': 'Ora si può designare un nuovo Spotter per {mortars} (C9.3)',
  'game.describe.spotterAcqLost':
    "{mortar} perde l'acquisizione ottenuta dal suo Spotter (C9.31, C6.5)",
  'game.describe.spotterBreakdown':
    '{mortar}, designato per il fuoco di opportunità, non aveva alcuno Spotter in grado di osservare né bersagli in LOS: breakdown {dr} contro B{b}, {result} (C9.3)',
  'game.describe.spotterBreakdownNone': 'nessun effetto',
  'game.describe.spotterBreakdownMalf': 'guasto',
  'game.describe.spotterBreakdownRemoved': 'rimosso',
  'game.describe.shotFiredByHero':
    '{weapon} (sparato da {firer} come eroe, come se catturato e usato da una crew nemica, A15.23)',
  'game.describe.shot':
    '{weapon} contro {target} ({type}, gittata {range}): TH {th}, DR {dr} {drm} → {final}: {result}',
  'game.describe.shotRed':
    '{weapon} contro {target} ({type}, gittata {range}): TH {th} (rosso), DR {dr} {drm} → {final}: {result}',
  'game.describe.shotIntensive':
    'Intensive Fire: {weapon} contro {target} ({type}, gittata {range}): TH {th}, DR {dr} {drm} → {final}: {result}',
  'game.describe.shotIntensiveRed':
    'Intensive Fire: {weapon} contro {target} ({type}, gittata {range}): TH {th} (rosso), DR {dr} {drm} → {final}: {result}',
  'game.describe.shotThDrm': 'DRM di TH: {notes}',
  'game.describe.shotTitle': '{weapon} → {target} · To Hit',
  'game.describe.shotTitleIntensive': '{weapon} → {target} · Intensive Fire',
  'game.describe.shotRowTarget': '{type}, gittata {range}',
  'game.describe.shotRowTh': 'TH {th}',
  'game.describe.shotRowThRed': 'TH {th} (rosso)',
  'game.describe.shotRowResult': 'DR finale {final} contro TH {th}',
  'game.describe.rowBasicTh': 'Basic TH#',
  'game.describe.shotRowBasicTh': 'Basic TH# {basic} (C3), Modified TH# {th} (C4)',
  'game.describe.shotRowBasicThNone': 'nessuna modifica C4',
  'game.describe.rowSubDr': 'dr successivo',
  'game.describe.shotSubDrImprobable':
    'dr {dr}: Improbable Hit (1 CH, 2 torretta, 3 scafo, 4-6 mancato; C3.6)',
  'game.describe.shotSubDr': 'dr {dr} dopo il 2 originale (C3.7)',
  'game.describe.shotSubDrText': ' (dr successivo {dr})',
  'game.describe.multipleHit':
    "{weapon}: colpi multipli (C3.8): DR d'effetto {first} e {second}, chi spara usa il DR {n}",
  'game.describe.multipleHitDeclined':
    "{weapon}: colpi multipli (C3.8): DR d'effetto {first}; chi spara non tira il secondo",
  'game.describe.multipleHitForfeited':
    '{weapon}: colpi multipli (C3.8): il secondo colpo, sullo scafo di un bersaglio in scafo defilato, non ha effetto',
  'game.describe.depletionKept':
    '{ammo}, Depletion Number {n}, DR originale {dr}: il Gun ha {ammo} e potrà riprovare a usarla',
  'game.describe.depletionLast':
    "{ammo}, Depletion Number {n}, DR originale {dr}: il Gun ha {ammo} solo per questo colpo e ora l'ha esaurita",
  'game.describe.depletionNever':
    '{ammo}, Depletion Number {n}, DR originale {dr}: il Gun non ha mai avuto {ammo} e non ha sparato',
  'game.describe.depletionMalf':
    '{ammo}, Depletion Number {n}, DR originale {dr}: il Gun subisce un guasto e ha esaurito {ammo}',
  'game.describe.depletionOther': '{ammo}, Depletion Number {n}, DR originale {dr}: {result}',
  'game.describe.smokePlaced': 'Smoke piazzato in {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedDispersed': 'Smoke disperso piazzato in {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedWp': 'WP piazzato in {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedWpDispersed': 'WP disperso piazzato in {hex} (Hindrance +{hindrance})',
  'game.describe.wpNmc': 'WP in {location}: NMC per {units}, TEM sottratto (ASLRB A24.31)',
  'game.describe.wpNmcCh':
    'WP in {location}: NMC per {units}, TEM sottratto: colpo critico, TEM aggiunto (ASLRB A24.31)',
  'game.describe.wpNmcAirBurst':
    'WP in {location}: NMC per {units}, TEM sottratto: Air Burst, TEM aggiunto (ASLRB A24.31)',
  'game.describe.wpNmcGrenade':
    'WP in {location}: NMC per {units}, TEM sottratto (dado colorato 6: colpo critico, TEM aggiunto) (ASLRB A24.31)',
  'game.describe.wpNmcNone': 'WP in {location}: nessuna unità subisce un NMC (ASLRB A24.31)',
  'game.describe.wpHit': 'Colpo di WP: NMC per {units}',
  'game.describe.wpHitAirBurst': 'Colpo di WP: NMC per {units} ({mod}, Air Burst)',
  'game.describe.wpHitCh': 'Colpo di WP: NMC per {units} ({mod}, colpo critico: TEM aggiunto)',
  'game.describe.wpHitTem': 'Colpo di WP: NMC per {units} ({mod}: TEM sottratto)',
  'game.describe.canister':
    '{weapon} spara Canister su {at}: DR IFT {dr}, valido anche per Depletion, breakdown e ROF',
  'game.describe.canisterNoAmmo':
    '{weapon} su {at}: DR IFT {dr} oltre il Depletion Number del Canister — niente Canister: non ha sparato',
  'game.describe.noLosNoAmmo':
    '{weapon} contro {target}: nessuna LOS ({blockedBy}) — e niente munizioni: non ha sparato',
  'game.describe.noLosFired':
    '{weapon} contro {target}: nessuna LOS ({blockedBy}) — il Gun ha sparato a vuoto',
  'game.describe.noLosFiredDr':
    '{weapon} contro {target}: nessuna LOS ({blockedBy}) — il Gun ha sparato a vuoto (DR di TH {dr} valido per breakdown, depletion e ROF)',
  'game.describe.gunRofKept':
    '{weapon} mantiene il ROF (dr colorato {colored} ≤ {rof}): può sparare di nuovo in questa fase',
  'game.describe.gunRofLostExceeded': '{weapon} perde il ROF: dr colorato {colored} > {rof}',
  'game.describe.gunRofLost': '{weapon} perde il ROF',
  'game.describe.gunRofLostWhy': '{weapon} perde il ROF: {why}',
  'game.describe.gunRofLostNoResidualIntensive':
    "{weapon} perde il ROF: {why}; nessun Residual FP (l'Intensive Fire non ne lascia)",
  'game.describe.gunRofLostNoResidualMalfunction':
    "{weapon} perde il ROF: {why}; nessun Residual FP (un'arma guasta non ne lascia)",
  'game.describe.acquiredHex':
    "{weapon} acquisisce l'esagono {hex}: piazzata pedina di bersaglio acquisito -{level}",
  'game.describe.acquiredHexFlipped':
    "{weapon} acquisisce l'esagono {hex}: piazzata pedina di bersaglio acquisito -{level} (girata)",
  'game.describe.acquiredUnits':
    '{weapon} acquisisce {units} in {hex}: piazzata pedina di bersaglio acquisito -{level}',
  'game.describe.acquiredUnitsFlipped':
    '{weapon} acquisisce {units} in {hex}: piazzata pedina di bersaglio acquisito -{level} (girata)',
  'game.describe.acquiredKept':
    '{weapon} mantiene la sua pedina di bersaglio acquisito su {hex} (le unità acquisite si sono separate)',
  'game.describe.acquiredKeptUnits':
    '{weapon} mantiene la sua pedina di bersaglio acquisito su {units} in {hex} (le unità acquisite si sono separate)',
  'game.describe.gunRemoved': '{gun} è rimosso definitivamente (DR originale {dr})',
  'game.describe.gunMalfunctions': '{gun} subisce un guasto (DR originale {dr})',
  'game.describe.gunLowAmmo':
    '{gun} è a corto di munizioni (DR originale {dr} ≥ il suo B{b} cerchiato): ora si guasta con {next}+ ed è fuori uso definitivamente con {b}+',
  'game.describe.ecSnow': 'Neve',
  'game.describe.ecMud': 'Fango',
  'game.describe.ecWet': 'Bagnato',
  'game.describe.ecMoist': 'Umido',
  'game.describe.ecModerate': 'Moderato',
  'game.describe.ecDry': 'Secco',
  'game.describe.ecVeryDry': 'Molto secco',
  'game.describe.ecScenario': 'Condizioni ambientali: {ec} (DRM {drm}) (scenario)',
  'game.describe.ecRolled': 'Condizioni ambientali: {ec} (DRM {drm}) — dr {dr} (ASLRB B25.5)',
  'game.describe.ecRolledMonth':
    'Condizioni ambientali: {ec} (DRM {drm}) — dr {dr} {month} per il mese (ASLRB B25.5)',
  'game.describe.windNone': 'Nessun vento',
  'game.describe.windBreeze': 'Brezza leggera',
  'game.describe.windHeavy': 'Vento forte',
  'game.describe.wind': 'Vento: {force}',
  'game.describe.windToward': "Vento: {force} verso il lato d'esagono {hexside}",
  'game.describe.windWhy': 'Vento: {force} ({why})',
  'game.describe.windTowardWhy': "Vento: {force} verso il lato d'esagono {hexside} ({why})",
  'game.describe.windForceDr': 'forza del vento: dr {dr}; ASLRB B25.63',
  'game.describe.windForceDrDir': 'forza del vento: dr {dr}, direzione: dr {dirDr}; ASLRB B25.63',
  'game.describe.windScenario': 'scenario',
  'game.describe.windChangeDr': 'cambio di vento: dr {dr}; ASLRB B25.65',
  'game.describe.windChangeDrDir': 'cambio di vento: dr {dr}, direzione: dr {dirDr}; ASLRB B25.65',
  'game.describe.windGusts':
    'DR di cambio di vento {dr}: RAFFICHE in questo turno del giocatore — ogni incendio si propaga sottovento, uno di essi di due esagoni, lo Smoke si disperde, un edificio in fiamme può crollare (ASLRB B25.651, B25.66)',
  'game.describe.windGustsToward':
    "DR di cambio di vento {dr}: RAFFICHE in questo turno del giocatore verso il lato d'esagono {hexside} — ogni incendio si propaga sottovento, uno di essi di due esagoni, lo Smoke si disperde, un edificio in fiamme può crollare (ASLRB B25.651, B25.66)",
  'game.describe.windChanges': 'DR di cambio di vento {dr}: il vento cambia (ASLRB B25.65)',
  'game.describe.windNoChange': 'DR di cambio di vento {dr}: nessun cambiamento',
  'game.describe.windSmokeCleared':
    'Vento forte: tutte le pedine di Smoke vengono rimosse (ASLRB A24.6, B25.63)',
  'game.describe.windSmokeGusted':
    'Raffiche ({phase}): Smoke disperso rimosso, il resto girato sul lato disperso (ASLRB A24.62)',
  'game.describe.entrenchDirected': '{unit} (diretto da {director})',
  'game.describe.entrenchYes':
    "{unit} tenta di trincerarsi in {hex}: DR {dr} ≤ 5? sì: una buca {capacity}S, con l'unità al suo interno; TI per il turno del giocatore (ASLRB B27.11, A4.8)",
  'game.describe.entrenchNo':
    '{unit} tenta di trincerarsi in {hex}: DR {dr} ≤ 5? no; TI per il turno del giocatore (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNoLabor':
    '{unit} tenta di trincerarsi in {hex}: DR {dr} ≤ 5? no; Lavori {labor} al prossimo tentativo; TI per il turno del giocatore (ASLRB B27.11, A4.8)',
  'game.describe.entrenchThMissed':
    '{units} sotto il trinceramento non colpiti: DR di To Hit {final} +{extra} di TEM del trinceramento > {th} (ASLRB C3.32, B27.3)',
  'game.describe.entrenchBeneath': '{units} entrano nel trinceramento in {hex} {how}',
  'game.describe.entrenchOut': '{units} escono dal trinceramento in {hex} {how}',
  'game.describe.entrenchMoveMf': '({mf} MF) (ASLRB B27.4)',
  'game.describe.entrenchMoveHidden': '(nessun MF: nascosto) (ASLRB B27.4)',
  'game.describe.entrenchMoveRout': '(+{mf} MF, nessuna Interdiction lì) (ASLRB B27.41)',
  'game.describe.wireExitFree':
    '{units} passano sotto il proprio reticolato nascosto in {hex} (nessun MF, nessun dr: ASLRB A12.33)',
  'game.describe.wireExitBeneath':
    '{unit}, dr di uscita dal reticolato in {hex}: {dr}, sotto il reticolato ({mf} MF) (ASLRB B26.4)',
  'game.describe.wireExitBeneathRout':
    '{unit}, dr di uscita dal reticolato in {hex}: {dr}, sotto il reticolato ({mf} MF di rotta) (ASLRB B26.41)',
  'game.describe.wireExitHung':
    '{unit}, dr di uscita dal reticolato in {hex}: {dr}, più dei {mf} MF rimasti: bloccato sopra il reticolato per questa {phase} (ASLRB B26.4)',
  'game.describe.wireExitHungRout':
    '{unit}, dr di uscita dal reticolato in {hex}: {dr}, più dei {mf} MF rimasti: bloccato sopra il reticolato per questa {phase} (ASLRB B26.41)',
  'game.describe.minesLeaving': 'mentre lo lasciano',
  'game.describe.minesRouting': 'mentre vi entrano in rotta',
  'game.describe.minesAdvancing': 'mentre vi avanzano',
  'game.describe.minesOnEntry': "all'ingresso",
  'game.describe.minesAttack':
    'Il campo minato in {hex} attacca {units} {way}: DR {dr}, {result} — nessun DRM (ASLRB B28.41, B28.3)',
  'game.describe.minesAttackFactors':
    'Il campo minato in {hex} ({factors} fattori A-P) attacca {units} {way}: DR {dr}, {result} — nessun DRM (ASLRB B28.41, B28.3)',
  'game.describe.minesApNoDr':
    'Campo minato in {hex}: nessun DR contro {vehicle}: i suoi fattori A-P non possono dare KIA, nessun effetto su un AFV (ASLRB B28.42, A14.1)',
  'game.describe.minesApImmobilized':
    'Il campo minato in {hex} attacca {vehicle}: DR {dr}, un KIA: Immobilized (ASLRB B28.42)',
  'game.describe.minesApImmobilizedFactors':
    'Il campo minato in {hex} ({factors} fattori A-P) attacca {vehicle}: DR {dr}, un KIA: Immobilized (ASLRB B28.42)',
  'game.describe.minesApNoKia':
    'Il campo minato in {hex} attacca {vehicle}: DR {dr}, nessun KIA: nessun effetto su un AFV (ASLRB B28.42)',
  'game.describe.minesApNoKiaFactors':
    'Il campo minato in {hex} ({factors} fattori A-P) attacca {vehicle}: DR {dr}, nessun KIA: nessun effetto su un AFV (ASLRB B28.42)',
  'game.describe.minesAtDrAttack':
    'dr delle mine A-T per {vehicle} in {hex}: {dr} ≤ {factors} fattori A-T: un attacco (ASLRB B28.51)',
  'game.describe.minesAtDrNoAttack':
    'dr delle mine A-T per {vehicle} in {hex}: {dr}: nessun attacco (ASLRB B28.51)',
  'game.describe.minesAtImmobilized': 'Immobilized',
  'game.describe.minesAtBurningWreck': 'un relitto in fiamme',
  'game.describe.minesAtEliminated': 'eliminato',
  'game.describe.minesAtAttack':
    'Attacco di mine A-T contro {vehicle}: DR {dr} sulla colonna 36+: {outcome} (ASLRB B28.52)',
  'game.describe.minesAtAttackAerial':
    'Attacco di mine A-T contro {vehicle}: DR {dr} +{drm} di AF aereo sulla colonna 36+: {outcome} (ASLRB B28.52)',
  'game.describe.minesClearEntry':
    '{units} entrano nel campo minato in {hex} con tutti i loro MF per sgomberarlo: nessun attacco, un Trail Break parziale, TI (ASLRB B24.74)',
  'game.describe.minesRoutEnded':
    '{unit}, ridotto dal campo minato, termina lì la sua rotta (ASLRB B28.413)',
  'game.describe.minesRemoval':
    '{units} spendono 1 MF per rimuovere le mine A-T in {hex}: spariscono alla fine della MPh, salvo se pinned o demoralizzati (ASLRB B28.53)',
  'game.describe.boobyTrap':
    'Trappola esplosiva (livello {level}): DR originale {dr} al {check} di {unit} — riduzione per perdite a {victims} (ASLRB B28.9)',
  'game.describe.boobyTrapNobody':
    'Trappola esplosiva (livello {level}): DR originale {dr} al {check} di {unit} — riduzione per perdite a nessuno (nessun Personnel presente) (ASLRB B28.9)',
  'game.describe.boobyTrapPtc':
    '{unit} effettua il PTC solo per le trappole esplosive: DR {dr} (ASLRB B28.9)',
  'game.describe.woundCarry':
    "{by} trasporta {unit} ferito: 5 PP, si muovono come un'unica pila (A17.2)",
  'game.describe.surrenderRefused':
    'Resa rifiutata: {units} eliminati in {hex}; nessuna pietà (A20.3)',
  'game.describe.surrenderFreed':
    '{unit} liberato come disarmato in {hex}: nessuna guardia ha posto per lui (A20.21, A20.51)',
  'game.describe.prisonersBecomes':
    '{unit} diventa prigioniero di {guard} in {hex}: un prigioniero sopra la sua guardia (A20.5, A20.21)',
  'game.describe.prisonersBecomesMopUp':
    '{unit} diventa prigioniero di {guard} in {hex}: un prigioniero sopra la sua guardia (A20.5, rastrellamento, A12.153, A20.23)',
  'game.describe.prisonersSurrenders':
    '{unit} si arrende a {guard} in {hex}: un prigioniero sopra la sua guardia (A20.5, A20.21)',
  'game.describe.prisonersSurrendersMopUp':
    '{unit} si arrende a {guard} in {hex}: un prigioniero sopra la sua guardia (A20.5, rastrellamento, A12.153, A20.23)',
  'game.describe.prisonersCaptured':
    '{unit} è catturato da {guard} in {hex}: un prigioniero sopra la sua guardia (A20.5, A20.22)',
  'game.describe.prisonersCapturedMopUp':
    '{unit} è catturato da {guard} in {hex}: un prigioniero sopra la sua guardia (A20.5, rastrellamento, A12.153, A20.23)',
  'game.describe.prisonersFreed': '{unit} in {hex}: {why}',
  'game.describe.prisonersFreedNoEnemy':
    'liberato: nessuna unità nemica rimasta nella sua Location, non è più prigioniero (A20.5)',
  'game.describe.prisonersFreedAbandoned':
    "abbandonato: resta prigioniero finché vi è presente un'unità nemica (A20.53)",
  'game.describe.prisonersFreedExcess':
    'oltre quanti la sua guardia può tenerne: libero (A20.5, A20.51)',
  'game.describe.prisonersFreedEscaped': 'evaso (A20.55)',
  'game.describe.prisonersFreedVoid': 'libero (A20.221)',
  'game.describe.prisonersGuard': '{units} ora sorvegliati da {guard} (A20.5)',
  'game.describe.prisonersGuardTransfer': '{units} ora sorvegliati da {guard} (trasferiti, A20.5)',
  'game.describe.prisonersGuardSuccession':
    "{units} ora sorvegliati da {guard} (la loro guardia non c'è più, A20.5)",
  'game.describe.prisonersRearmed': '{unit} disarmato si riarma come {to}: {why}',
  'game.describe.prisonersNoQuarterSsr':
    'Nessuna pietà: lo schieramento {side} ha dichiarato di non fare prigionieri (SSR); il suo nemico non potrà mai arrendersi a lui con il metodo della RtPh (A20.3)',
  'game.describe.prisonersNoQuarter':
    'Nessuna pietà: lo schieramento {side} ha invocato "nessuna pietà"; il suo nemico non potrà mai arrendersi a lui con il metodo della RtPh (A20.3)',
  'game.describe.prisonersMassacre':
    'Massacro: {units} eliminati (A20.4); ELR di ogni unità nemica +1, nessuna pietà',
  'game.describe.prisonersMassacreBy':
    'Massacro da parte di {by}: {units} eliminati (A20.4); ELR di ogni unità nemica +1, nessuna pietà',
  'game.describe.prisonersMassacreAbandoned':
    'Massacro: {units} eliminati (A20.4, A20.53: un prigioniero abbandonato ucciso da chi lo aveva catturato); ELR di ogni unità nemica +1, nessuna pietà',
  'game.describe.prisonersMassacreByAbandoned':
    'Massacro da parte di {by}: {units} eliminati (A20.4, A20.53: un prigioniero abbandonato ucciso da chi lo aveva catturato); ELR di ogni unità nemica +1, nessuna pietà',
  'game.describe.prisonersScrounge':
    'Recupero di armi in {hex}: DR {dr}, {unit} si riarma come {to} (A20.552)',
  'game.describe.prisonersScroungeNothing':
    'Recupero di armi in {hex}: DR {dr}, nulla trovato (A20.552)',
  'game.describe.prisonersFireKia':
    'Prigioniero {unit}: KIA sulla Location della sua guardia, riduzione per perdite (A20.54)',
  'game.describe.prisonersFireFails':
    'Prigioniero {unit}: {why} come la sua guardia, DR {dr} contro {morale}: fallito, riduzione per perdite (mai demoralizzato, A20.54)',
  'game.describe.prisonersFirePasses':
    'Prigioniero {unit}: {why} come la sua guardia, DR {dr} contro {morale}: superato',
  'game.describe.escapeNtcPasses':
    'NTC di fuga: {unit}, DR {dr} contro {morale}: superato, può attaccare la sua guardia (A20.55)',
  'game.describe.escapeNtcFails':
    'NTC di fuga: {unit}, DR {dr} contro {morale}: fallito, resta prigioniero (A20.55)',
  'game.describe.escapeNoNtc': 'Fuga: {unit} attacca fuori dalla mischia senza NTC (A20.55)',
  'game.describe.captureVoid':
    "Cattura annullata: chi l'aveva catturato è stato eliminato nello stesso CC; {unit} torna com'era (A20.221)",
  'game.describe.captureChosen':
    'Il difensore cede {unit} alla cattura al numero di eliminazione (A20.22)',
  'game.describe.elrSplit':
    'ELR: {unit} fallisce di {failedBy} > ELR {elr} (morale sottolineato, A1.23): due {to} demoralizzati (A19.13)',
  'game.describe.ammoShortageBroken': '{unit} demoralizzato (nessuna qualità inferiore)',
  'game.describe.ammoShortageTwo': '{unit} sostituito da due {to}',
  'game.describe.ammoShortageOne': '{unit} sostituito da un {to}',
  'game.describe.ammoShortage': '12 originale con scarsità di munizioni (A19.131): {results}',
  'game.describe.ammoShortageRandom':
    '12 originale con scarsità di munizioni (A19.131): selezione casuale tra {among} → {results}',
  'game.describe.cowerMarked': 'Cowering (A7.9): segnalino di fuoco su {units}',
  'game.describe.cowerMarkedSw': 'Cowering (A7.9): segnalino di fuoco su {units}, con {sw}',
  'game.describe.cowerMarkedRandom':
    'Cowering (A7.9): selezione casuale tra {among} → segnalino di fuoco su {units}',
  'game.describe.cowerMarkedRandomSw':
    'Cowering (A7.9): selezione casuale tra {among} → segnalino di fuoco su {units}, con {sw}',
  'game.describe.encircledUpper':
    '{loc} accerchiata (livello superiore, A7.72): nessun percorso verso il basso libero da unità nemiche armate e incendi',
  'game.describe.encircledFromAbove': "dall'alto",
  'game.describe.encircledFromBelow': 'dal basso',
  'game.describe.encircledHexspine': "lungo il vertice d'esagono {hexspine}",
  'game.describe.encircledHexside': "attraverso il lato d'esagono {from}-{to}",
  'game.describe.encircled':
    '{loc} accerchiata (A7.7): fuoco {fire} — morale inferiore di uno contro gli attacchi, +1 al suo fuoco, MF doppi per uscirne',
  'game.describe.encircleEnded': '{loc} non è più accerchiata: {reason}',
  'game.describe.encircleEndedUpper': '{loc} non è più accerchiata (livello superiore): {reason}',
  'game.describe.encircleShown':
    '{loc} è accerchiata (A7.7): il calo di morale ha deciso un test lì',
  'game.describe.sniperPlaced': 'Pedina del cecchino {side} piazzata in {hex} (SAN {san}, A14.2)',
  'game.describe.sniperActivated':
    'SAN {total}: viene richiesto un attacco del cecchino {side} (A14.1)',
  'game.describe.sniperDrEffective': 'Cecchino {side}, dr {dr}: efficace (A14.2)',
  'game.describe.sniperDrNoEffect': 'Cecchino {side}, dr {dr}: nessun effetto (A14.2)',
  'game.describe.sniperForfeit':
    "Il cecchino {side} rinuncia all'attacco del dr {dr} per riposizionarsi (A14.2)",
  'game.describe.sniperRepositioned':
    'Pedina del cecchino {side} riposizionata da {from} a {to} ({rule})',
  'game.describe.sniperMovedOn':
    "Pedina del cecchino {side} spostata sull'esagono più vicino con un bersaglio, da {from} a {to} ({rule})",
  'game.describe.sniperMoved': 'Pedina del cecchino {side} spostata da {from} a {to} ({rule})',
  'game.describe.sniperLocated': {
    one: "Cecchino {side}, DR di Location casuale {coloured} (colorato: lato d'esagono {hexside}) + {count} (bianco: {count} esagono) da {from} → {to} (A14.2, C1.31)",
    other:
      "Cecchino {side}, DR di Location casuale {coloured} (colorato: lato d'esagono {hexside}) + {count} (bianco: {count} esagoni) da {from} → {to} (A14.2, C1.31)",
  },
  'game.describe.sniperLocatedOff': {
    one: "Cecchino {side}, DR di Location casuale {coloured} (colorato: lato d'esagono {hexside}) + {count} (bianco: {count} esagono) da {from} → fuori mappa: nessun bersaglio (A14.2, C1.31)",
    other:
      "Cecchino {side}, DR di Location casuale {coloured} (colorato: lato d'esagono {hexside}) + {count} (bianco: {count} esagoni) da {from} → fuori mappa: nessun bersaglio (A14.2, C1.31)",
  },
  'game.describe.sniperNoEligible':
    'La pila "?" in {loc} non contiene alcun bersaglio valido per il cecchino (A14.22, A14.23)',
  'game.describe.sniperCompared':
    "Esagoni equidistanti, DRM di TEM/SMOKE nell'esagono più basso: {hexes} → {lowest} (A14.21)",
  'game.describe.sniperDummy':
    'La pila "?" in {loc} non contiene alcuna unità: una pila di esche, eliminata (A14.23)',
  'game.describe.sniperEligible': {
    one: 'La pila "?" in {loc} contiene {count} bersaglio valido (A14.23)',
    other: 'La pila "?" in {loc} contiene {count} bersagli validi (A14.23)',
  },
  'game.describe.sniperSelection': 'Selezione casuale: {rolls} → {chosen} (A.9, A14.2)',
  'game.describe.sniperAttacks': 'Il cecchino {side} attacca {targets} in {loc} (A14.2)',
  'game.describe.sniperAttacksMany':
    'Il cecchino {side} attacca {targets} in {loc} (gli altri ciascuno con un nuovo dr del cecchino) (A14.2)',
  'game.describe.sniperTieEffective':
    'Nuovo dr {dr} del cecchino contro {target}: efficace (A14.2)',
  'game.describe.sniperTieNoEffect':
    'Nuovo dr {dr} del cecchino contro {target}: nessun effetto (A14.2)',
  'game.describe.sniperNoTarget':
    'Il cecchino {side} non trova alcun bersaglio valido sulla mappa (A14.21)',
  'game.describe.toKillNoNumber':
    '{weapon} colpisce {target} ({location} {facing}): {ammo} non ha un numero To Kill',
  'game.describe.molToKillEliminated':
    "To Kill del MOL contro {target} ({location} {facing}), lanciato da {thrower}: TK {tk} ({notes}), DR dell'attacco {dr} → eliminato (DR = TK# finale, ASLRB C7.5)",
  'game.describe.molToKillBurning':
    "To Kill del MOL contro {target} ({location} {facing}), lanciato da {thrower}: TK {tk} ({notes}), DR dell'attacco {dr} → un relitto in fiamme (ASLRB C7.6)",
  'game.describe.molToKillNoEffect':
    "To Kill del MOL contro {target} ({location} {facing}), lanciato da {thrower}: TK {tk} ({notes}), DR dell'attacco {dr} → nessun effetto",
  'game.describe.toKillEliminatedFinalTk': 'eliminato (DR = TK# finale, ASLRB C7.5)',
  'game.describe.toKillBurns': 'in fiamme',
  'game.describe.toKillDestroyed': 'distrutto',
  'game.describe.toKillImmobilized': 'Immobilized',
  'game.describe.toKillShock': 'Shock',
  'game.describe.toKillStunRecall': 'STUN',
  'game.describe.toKillStun': 'Stun',
  'game.describe.toKillPossibleShocked': 'Possible Shock (in Shock)',
  'game.describe.toKillPossibleHolds': "Possible Shock (l'equipaggio regge)",
  'game.describe.toKillDud': 'inesploso',
  'game.describe.ftToKill':
    'To Kill del lanciafiamme contro {target}: TK {tk} ({notes}), DR {dr} → {result}',
  'game.describe.ftToKillAspect':
    'To Kill del lanciafiamme contro {target} ({location} {facing}): TK {tk} ({notes}), DR {dr} → {result}',
  'game.describe.ftToKillDrm':
    'To Kill del lanciafiamme contro {target}: TK {tk} ({notes}), DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.ftToKillAspectDrm':
    'To Kill del lanciafiamme contro {target} ({location} {facing}): TK {tk} ({notes}), DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.toKill':
    'To Kill contro {target}: {location} {facing} AF {af}, {ammo} TK {tk} − {af} = {final}, DR {dr} → {result}',
  'game.describe.toKillCh':
    'To Kill contro {target}: {location} {facing} AF {af}, {ammo} CH ×2 TK {tk} − {af} = {final}, DR {dr} → {result}',
  'game.describe.vehicleWrecked': '{vehicle} è distrutto ({by})',
  'game.describe.paatcAdvance': 'per avanzare nella sua Location',
  'game.describe.paatcDc': 'per piazzare la DC',
  'game.describe.paatcReaction': 'CC Reaction Fire',
  'game.describe.paatcPasses':
    '{unit}, PAATC contro {vehicle} ({reason}; morale {morale}): DR {dr} → superato',
  'game.describe.paatcFails':
    '{unit}, PAATC contro {vehicle} ({reason}; morale {morale}): DR {dr} → fallito: pinned',
  'game.describe.ccVehicleDestroyed': 'DISTRUTTO',
  'game.describe.ccVehicleImmobilized': 'Immobilized',
  'game.describe.ccVehicleCasualty': "12 originale: riduzione per perdite per l'attaccante",
  'game.describe.ccVehicle': 'CC: {attackers} contro {vehicle}: CCV {ccv}, DR {dr} → {result}',
  'game.describe.ccVehicleThird':
    'CC: {attackers} contro {vehicle}: CCV {ccv}, DR {dr}, terzo dado {third} → {result}',
  'game.describe.ccVehicleReaction':
    'CC Reaction Fire: {attackers} contro {vehicle}: CCV {ccv}, DR {dr} → {result}',
  'game.describe.ccVehicleReactionThird':
    'CC Reaction Fire: {attackers} contro {vehicle}: CCV {ccv}, DR {dr}, terzo dado {third} → {result}',
  'game.describe.ccWithdrawForced':
    '{unit} è demoralizzato e deve ritirarsi dalla mischia (A11.16)',
  'game.describe.ccWithdrawAttempt': '{unit} tenterà di ritirarsi dalla mischia (A11.2)',
  'game.describe.ccAttacksAlone': '{unit} attacca da solo (A11.14)',
  'game.describe.ccDropped':
    "lasciati nella Location per restare entro l'IPC: {units} (A11.21, A4.43)",
  'game.describe.ccAnnounces': 'CC in {location}, lo schieramento {side} annuncia: {parts}',
  'game.describe.ccInfiltration':
    '{dr} originale: infiltrazione (A11.22) in {hex}: lo schieramento {side} può ritirare subito {units}',
  'game.describe.ccWithdrawalAnnounced': 'ritirata dalla mischia (A11.2)',
  'game.describe.ccWithdrawalBroken': 'ritirata dalla mischia, demoralizzato (A11.16)',
  'game.describe.ccWithdrawalInfiltration': 'infiltrazione (A11.22)',
  'game.describe.ccWithdrawalAmbush': 'ritirata dopo Ambush (A11.41)',
  'game.describe.ccWithdrawalStreet': 'ritorno dal combattimento di strada (A11.8)',
  'game.describe.ccWithdrawal': 'ritirata',
  'game.describe.ccWithdrew': '{units} si sono ritirati in {to}: {why}',
  'game.describe.ccReturned': '{units} sono tornati in {to}: {why}',
  'game.describe.ccWithdrewHidden':
    "{units} si sono ritirati in {to}, dove si trovava un'unità nemica nascosta: eliminati (A11.21)",
  'game.describe.ccWithdrewHiddenRevealed':
    "{units} si sono ritirati in {to}, dove si trovava un'unità nemica nascosta: eliminati (A11.21); {revealed} piazzati sulla mappa",
  'game.describe.ccWithdrewMines':
    "{units}: l'attacco del campo minato all'uscita ferma la ritirata verso {to} (B28.412)",
  'game.describe.ccLeftBehind': '{text} (rimasti indietro: {units})',
  'game.describe.ccFailureToRout':
    '{units} in {hex}: demoralizzati, non potevano ritirarsi dalla mischia: eliminati per impossibilità di andare in rotta (A11.16)',
  'game.describe.ccSwLost':
    '{sw} eliminata con {unit} (dr colorato {colored}, dr {dr} ≤ Kill {kill}; A11.13)',
  'game.describe.ccSwSurvives':
    '{sw} sopravvive a {unit} (dr colorato {colored}, dr {dr} > Kill {kill}; A11.13)',
  'game.describe.streetFightStays':
    '{unit} ingaggia un combattimento di strada contro {vehicle} in {road} da {from} (CC Reaction Fire, A11.8): sul reticolato lì presente, resta sul posto',
  'game.describe.streetFightBack':
    '{unit} ingaggia un combattimento di strada contro {vehicle} in {road} da {from} (CC Reaction Fire, A11.8), poi torna indietro',
  'game.describe.dcPlacementThrown':
    'DR di posizione della DC lanciata contro {vehicle} (ASLRB C7.346): DR {dr} = {final} → {result}',
  'game.describe.dcPlacement':
    'Piazzamento della DC contro {vehicle}: DR {dr} = {final} → {result}',
  'game.describe.dcPlacementAerial':
    "posizione ottimale: contro l'AF aereo {af} (TK 16, ASLRB C7.346)",
  'game.describe.dcPlacementArmor': 'contro la corazza (TK 16)',
  'game.describe.dcPlacementCrew': "un attacco a piena potenza solo contro l'equipaggio CE",
  'game.describe.dcPlacementArea':
    "Area Fire contro le altre unità nella Location: l'AFV è risparmiato",
  'game.describe.radiolessMayLeave':
    '{vehicle} senza radio: DR {dr} contro ≤ {need} → può lasciare il suo esagono in questa MPh',
  'game.describe.radiolessMayNotLeave':
    '{vehicle} senza radio: DR {dr} contro ≤ {need} → non può lasciare il suo esagono in questa MPh',
  'game.describe.radiolessRuleMayLeave':
    '{vehicle} senza radio ({rule}): DR {dr} contro ≤ {need} → può lasciare il suo esagono in questa MPh',
  'game.describe.radiolessRuleMayNotLeave':
    '{vehicle} senza radio ({rule}): DR {dr} contro ≤ {need} → non può lasciare il suo esagono in questa MPh',
  'game.describe.immobilizationImmobilized':
    '{vehicle} entra in {hex}: DR {dr} contro ≥ {atLeast} → Immobilized',
  'game.describe.immobilizationCarriesOn':
    '{vehicle} entra in {hex}: DR {dr} contro ≥ {atLeast} → prosegue',
  'game.describe.immobilizationRuleImmobilized':
    '{vehicle} entra in {hex} ({rule}): DR {dr} contro ≥ {atLeast} → Immobilized',
  'game.describe.immobilizationRuleCarriesOn':
    '{vehicle} entra in {hex} ({rule}): DR {dr} contro ≥ {atLeast} → prosegue',
  'game.describe.ssrSniperHit': 'Attacco del cecchino su {hex}: dr {dr} → {target}: {effect}',
  'game.describe.ssrSniperNoEffect': 'Attacco del cecchino su {hex}: dr {dr} → nessun effetto',
  'game.describe.ssrSniperRuleHit':
    'Attacco del cecchino ({rule}) su {hex}: dr {dr} → {target}: {effect}',
  'game.describe.ssrSniperRuleNoEffect':
    'Attacco del cecchino ({rule}) su {hex}: dr {dr} → nessun effetto',
  'game.describe.obaContact':
    "{label} ({rule}): {observer} richiede una missione di fuoco su {hex}: dr {dr} contro ≤ {need} → contatto, cadrà all'inizio della AFPh (ne restano {left})",
  'game.describe.obaNoContact':
    '{label} ({rule}): {observer} richiede una missione di fuoco su {hex}: dr {dr} contro ≤ {need} → nessun contatto',
  'game.describe.obaNoLos':
    '{label} ({rule}): {observer} richiede una missione di fuoco su {hex} ma non ha LOS: nessun contatto, il tentativo di questa fase è perso',
  'game.describe.obaLandedOnTarget':
    '{label} ({rule}) cade: dr {dr} → sul bersaglio in {target}; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
  'game.describe.obaLandedOnTargetDirection':
    '{label} ({rule}) cade: dr {dr}, direzione: dr {directionDr} → sul bersaglio in {target}; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
  'game.describe.obaLandedScatter': {
    one: '{label} ({rule}) cade: dr {dr} → {count} esagono a {toward} di {target}, in {landing}; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
    other:
      '{label} ({rule}) cade: dr {dr} → {count} esagoni a {toward} di {target}, in {landing}; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
  },
  'game.describe.obaLandedScatterDirection': {
    one: '{label} ({rule}) cade: dr {dr}, direzione: dr {directionDr} → {count} esagono a {toward} di {target}, in {landing}; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
    other:
      '{label} ({rule}) cade: dr {dr}, direzione: dr {directionDr} → {count} esagoni a {toward} di {target}, in {landing}; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
  },
  'game.describe.obaLandedOffMap': {
    one: '{label} ({rule}) cade: dr {dr} → {count} esagono a {toward} di {target}, fuori mappa; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
    other:
      '{label} ({rule}) cade: dr {dr} → {count} esagoni a {toward} di {target}, fuori mappa; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
  },
  'game.describe.obaLandedOffMapDirection': {
    one: '{label} ({rule}) cade: dr {dr}, direzione: dr {directionDr} → {count} esagono a {toward} di {target}, fuori mappa; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
    other:
      '{label} ({rule}) cade: dr {dr}, direzione: dr {directionDr} → {count} esagoni a {toward} di {target}, fuori mappa; ogni unità in esso e nei sei esagoni circostanti viene attaccata',
  },
  'game.describe.stukaAttack': 'Attacco di Stuka su {hex}: DR di To Hit {dr}',
  'game.describe.stukaAttackInfantry':
    'Attacco di Stuka su {hex}: DR di To Hit {dr} → colpisce la fanteria',
  'game.describe.stukaAttackRule': 'Attacco di Stuka ({rule}) su {hex}: DR di To Hit {dr}',
  'game.describe.stukaAttackRuleInfantry':
    'Attacco di Stuka ({rule}) su {hex}: DR di To Hit {dr} → colpisce la fanteria',
  'game.describe.stukaAfv': '{vehicle} (DR finale {final}): {result}',
  'game.describe.stukaAfvToKill':
    '{vehicle} (DR finale {final}, To Kill {dr} contro {tk}): {result}',
  'game.describe.secretSwRevealed': '{holder} si rivela in possesso di {weapon}',
  'game.describe.secretSwFired': '{holder} si rivela in possesso di {weapon} (sparando)',
  'game.describe.secretSwBroken': '{holder} si rivela in possesso di {weapon} (demoralizzandosi)',
  'game.describe.secretSwFound':
    "{holder} si rivela in possesso di {weapon} (scoperto da un'unità nemica)",
  'game.describe.secretSwUnpossessed':
    '{holder} si rivela in possesso di {weapon} (non la possiede più)',
  'game.describe.secretSwHolderUnknown': "Un'unità",
  'game.describe.digInHullHit': 'colpo allo scafo di {target}, interrato: mancato',
  'game.describe.digInHullHitRule': 'colpo allo scafo di {target}, interrato ({rule}): mancato',
  'game.describe.vehicleBogCheckBogged': '{vehicle}, Bog Check in {hex}: DR {dr} → impantanato',
  'game.describe.vehicleBogCheckPasses': '{vehicle}, Bog Check in {hex}: DR {dr} → superato',
  'game.describe.vehicleUnbogFreed':
    '{vehicle}, uscita da Bog: dado colorato {colored} × dado bianco {white}{mod} → liberato ({mp} MP per partire)',
  'game.describe.vehicleUnbogMired':
    '{vehicle}, uscita da Bog: dado colorato {colored} × dado bianco {white}{mod} → Mired',
  'game.describe.vehicleUnbogImmobilized':
    '{vehicle}, uscita da Bog: dado colorato {colored} × dado bianco {white}{mod} → Immobilized',
  'game.describe.footUnbog': {
    one: '{units} spende quattro MF per aiutare {vehicle} a uscire dal Bog: {drm} al dr colorato del suo prossimo DR di Bog Removal (Vehicle Note L)',
    other: '{units} spendono quattro MF per aiutare {vehicle} a uscire dal Bog: {drm} al dr colorato del suo prossimo DR di Bog Removal (Vehicle Note L)',
  },
  'game.describe.routShellholeOg': '{hex} come Open Ground ({mf} MF, ASLRB B2.4)',
  'game.describe.vehicleCeExposed': "{vehicle} espone l'equipaggio (CE)",
  'game.describe.vehicleCeButtonsUp': '{vehicle} chiude i portelli (BU)',
  'game.describe.gunCaToFire': {
    one: "{gun} ruota di {count} vertice d'esagono per sparare",
    other: "{gun} ruota di {count} vertici d'esagono per sparare",
  },
  'game.describe.gunCaNoAmmo': {
    one: "{gun} torna indietro di {count} vertice d'esagono: niente munizioni, quindi non ha mai ruotato",
    other:
      "{gun} torna indietro di {count} vertici d'esagono: niente munizioni, quindi non ha mai ruotato",
  },
  'game.describe.gunCaPushed': {
    one: "{gun} ruota di {count} vertice d'esagono mentre viene spinto",
    other: "{gun} ruota di {count} vertici d'esagono mentre viene spinto",
  },
  'game.describe.gunCaLimber': {
    one: "{gun} ruota di {count} vertice d'esagono mentre viene agganciato o sganciato dall'avantreno",
    other:
      "{gun} ruota di {count} vertici d'esagono mentre viene agganciato o sganciato dall'avantreno",
  },
  'game.describe.gunCaTow': {
    one: "{gun} ruota di {count} vertice d'esagono mentre viene agganciato o sganciato per il traino",
    other:
      "{gun} ruota di {count} vertici d'esagono mentre viene agganciato o sganciato per il traino",
  },
  'game.describe.gunCaVehicle': {
    one: "{gun} ruota di {count} vertice d'esagono con il suo veicolo (en portee)",
    other: "{gun} ruota di {count} vertici d'esagono con il suo veicolo (en portee)",
  },
  'game.describe.gunCaEndOfPhase': {
    one: "{gun} ruota di {count} vertice d'esagono (fine della fase di fuoco: non può muoversi in questo turno del giocatore)",
    other:
      "{gun} ruota di {count} vertici d'esagono (fine della fase di fuoco: non può muoversi in questo turno del giocatore)",
  },
  'game.describe.vehicleFaced':
    '{vehicle} ruota {parts} senza MP (fine della fase di fuoco: non spara più in questa fase)',
  'game.describe.vehicleFacedNoMove':
    '{vehicle} ruota {parts} senza MP (fine della fase di fuoco: non spara più in questa fase e non si muove in questo turno del giocatore)',
  'game.describe.vehicleFacedHull': 'lo scafo',
  'game.describe.vehicleFacedTurret': 'la torretta',
  'game.describe.vehicleFacedHullAndTurret': 'lo scafo e la torretta',
  'game.describe.gunCaptured': '{gun} catturato da {by}',
  'game.describe.gunDestroyed': '{gun} distrutto ({reason})',
  'game.describe.gunDirectHitElim':
    'Direct Hit: {gun} subisce il {result} con DR {dr}, eliminato insieme alla fanteria che lo serve (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitMalf':
    'Direct Hit: {gun} subisce il K con DR {dr}, guasto, e la fanteria che lo serve subisce una riduzione per perdite (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitCh':
    'Colpo critico: {gun} distrutto insieme alla fanteria che lo serve (ASLRB C3.7, C11.4)',
  'game.describe.gunThMissed':
    'Mancati per il proprio numero To Hit ({th} per il colpo): {missed} (ASLRB C11.2)',
  'game.describe.gunThMissedUnit': '{unit} (+{extra})',
  'game.describe.gunThMissedConcealed':
    'le unità occultate (+{extra} Target Size ed Emplacement, ASLRB A12.2)',
  'game.describe.gunRandomKia':
    '{gun}: dr di distruzione del Gun {dr}: KIA, eliminato (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomK':
    '{gun}: dr di distruzione del Gun {dr}: K, guasto (eliminato se lo era già) (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomNone':
    '{gun}: dr di distruzione del Gun {dr}: nessun effetto (ASLRB A9.74, C11.6)',
  'game.describe.gunEmplacementLost':
    '{gun} perde il suo Emplacement: {unit} ha rinunciato al Wall Advantage (ASLRB C11.3, B9.322)',
  'game.describe.gunManhandleLowAmmo':
    '{gun}: viene piazzata una pedina di munizioni scarse prima di spingerlo (-2)',
  'game.describe.gunManhandleMoved':
    'Manhandling di {gun} verso {hex}: DR {dr} contro M{m} — spostato, può proseguire',
  'game.describe.gunManhandleStopped':
    'Manhandling di {gun} verso {hex}: DR {dr} contro M{m} — spostato e fermato',
  'game.describe.gunManhandleNotMoved':
    'Manhandling di {gun} verso {hex}: DR {dr} contro M{m} — non si è mosso',
  'game.describe.exitedPrisonerDouble':
    '{unit}, uscito come prigioniero, conta di nuovo alla fine ({vp} VP, A26.23)',
  'game.describe.exitedPrisoner':
    "{unit} esce dalla mappa come prigioniero di {guard} ({vp} VP di uscita per chi l'ha catturato, doppi alla fine, A26.23)",
  'game.describe.exited': '{unit} esce dalla mappa',
  'game.describe.exitedVp': '{unit} esce dalla mappa ({vp} VP)',
  'game.describe.usmcDeployPassed':
    'NTC di {unit} per dividersi: DR {dr} contro {morale} — superato: due {halves}',
  'game.describe.usmcDeployPassedHalfSquads':
    'NTC di {unit} per dividersi: DR {dr} contro {morale} — superato: due Half-Squad',
  'game.describe.usmcDeployFailed':
    'NTC di {unit} per dividersi: DR {dr} contro {morale} — fallito (SK4 8.4)',
  'game.describe.deployPassed':
    '{unit} si divide sotto {leader}: NTC {dr} contro {morale} — superato: due {halves} (ASLRB A1.31)',
  'game.describe.deployFailed':
    '{unit} si divide sotto {leader}: NTC {dr} contro {morale} — fallito: {squad} e {leader} non compiono altre azioni in questa RPh (ASLRB A1.31)',
  'game.describe.deployOffboardPassed':
    '{unit} (fuori mappa) si divide sotto {leader}: NTC {dr} contro {morale} — superato: due {halves} (ASLRB A1.31)',
  'game.describe.deployOffboardFailed':
    '{unit} (fuori mappa) si divide sotto {leader}: NTC {dr} contro {morale} — fallito: {squad} e {leader} non compiono altre azioni in questa RPh (ASLRB A1.31)',
  'game.describe.deployNoLeaderPassed':
    '{unit} si divide senza leader: NTC {dr} contro {morale} — superato: due {halves} (ASLRB A1.31 EXC)',
  'game.describe.deployNoLeaderFailed':
    '{unit} si divide senza leader: NTC {dr} contro {morale} — fallito: {squad} non compie altre azioni in questa RPh (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderPassed':
    '{unit} (fuori mappa) si divide senza leader: NTC {dr} contro {morale} — superato: due {halves} (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderFailed':
    '{unit} (fuori mappa) si divide senza leader: NTC {dr} contro {morale} — fallito: {squad} non compie altre azioni in questa RPh (ASLRB A1.31 EXC)',
  'game.describe.deployHalfSquads': 'Half-Squad',
  'game.describe.deployTheSquad': 'lo Squad',
  'game.describe.moveMinimum': {
    one: '{units} effettua un movimento minimo in {hex} ({cost} MF): pinned e CX una volta terminato il First Fire contro di esso (ASLRB A4.134)',
    other:
      '{units} effettuano un movimento minimo in {hex} ({cost} MF): pinned e CX una volta terminato il First Fire contro di essi (ASLRB A4.134)',
  },
  'game.describe.moveDoubleTime': '{units}: Double Time (+1 MF): CX (ASLRB A4.5)',
  'game.describe.moveDashBypass': {
    one: "{units} effettua un Dash da {from} a {to} in Bypass di {road} (lungo i suoi lati d'esagono in comune con {along}) (ASLRB A4.63, A4.3)",
    other:
      "{units} effettuano un Dash da {from} a {to} in Bypass di {road} (lungo i suoi lati d'esagono in comune con {along}) (ASLRB A4.63, A4.3)",
  },
  'game.describe.moveDash': {
    one: '{units} effettua un Dash da {from} a {to} attraverso {road} (ASLRB A4.63)',
    other: '{units} effettuano un Dash da {from} a {to} attraverso {road} (ASLRB A4.63)',
  },
  'game.describe.ovrNtcPasses':
    'NTC di OVR di {unit}: {dr} contro {morale} — superato (ASLRB A4.15)',
  'game.describe.ovrNtcFails':
    'NTC di OVR di {unit}: {dr} contro {morale} — fallito: niente più movimento né azioni in questa fase (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderPasses':
    'NTC di OVR di {unit} (per la sua pila): {dr} contro {morale} — superato (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderFails':
    'NTC di OVR di {unit} (per la sua pila): {dr} contro {morale} — fallito: niente più movimento né azioni in questa fase (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrAnswerStays': "{smc} resta ad affrontare l'Overrun (ASLRB A4.151)",
  'game.describe.ovrAnswerSlips': "{smc} si sottrae all'Overrun (ASLRB A4.151)",
  'game.describe.ovrSlipped':
    '{smc} si sottrae spostandosi in {hex}, senza subire fuoco (ASLRB A4.151)',
  'game.describe.tpbfMandatory': 'TPBF obbligatorio in {hex}: {units} (ASLRB A8.312)',
  'game.describe.ovrCcEliminatedGoOn':
    'CC durante la MPh in {hex}: {smc} è eliminato; {units} possono proseguire con i MF rimasti (ASLRB A4.152)',
  'game.describe.ovrCcEliminated':
    'CC durante la MPh in {hex}: {smc} è eliminato; nessuno prosegue (ASLRB A4.152)',
  'game.describe.ovrCcCapturedGoOn':
    'CC durante la MPh in {hex}: {smc} è catturato; {units} possono proseguire con i MF rimasti (ASLRB A4.152)',
  'game.describe.ovrCcCaptured':
    'CC durante la MPh in {hex}: {smc} è catturato; nessuno prosegue (ASLRB A4.152)',
  'game.describe.ovrCcMelee':
    'CC durante la MPh in {hex}: {smc} sopravvive: mischia, nuovo CC nella CCPh (ASLRB A4.152)',
  'game.describe.ovrCcSurvives': 'CC durante la MPh in {hex}: {smc} sopravvive (ASLRB A4.152)',
  'game.describe.recombined':
    'due {halves} si ricombinano in {squad} sotto {leader}: nessuna perdita (ASLRB A1.32)',
  'game.describe.recombinedHalfSquads':
    'due Half-Squad si ricombinano in {squad} sotto {leader}: nessuna perdita (ASLRB A1.32)',
  'game.describe.recombinedNoLeader':
    'due {halves} si ricombinano in {squad} senza bisogno di un leader: nessuna perdita (ASLRB A1.32 EXC)',
  'game.describe.recombinedHalfSquadsNoLeader':
    'due Half-Squad si ricombinano in {squad} senza bisogno di un leader: nessuna perdita (ASLRB A1.32 EXC)',
  'game.describe.usmcRecombined':
    '{squad}: due Half-Squad si ricombinano sotto {leader} (SK4 8.4.1)',
  'game.describe.banzaiDeclaredVehicle':
    'Banzai! {leader} carica da solo {vehicle} in {hex} con la sua DC (SSR 2: nel suo esagono dopo il Defensive First Fire, un attacco in CC a CCV 5, -3)',
  'game.describe.banzaiDeclared':
    'Banzai! {leader} guida {units} verso {hex} (SK4 8.1.8.6: 8 MF, +1 al morale, un esagono per impulso)',
  'game.describe.banzaiStep': '{unit} carica {from} → {to} ({cost} MF, impulso {impulse})',
  'game.describe.banzaiImpulseOver':
    'Impulso {impulse} terminato: a ogni unità Banzai vengono addebitati {mf} MF; il difensore può sparare su ogni esagono Banzai',
  'game.describe.banzaiImpulse':
    'Impulso Banzai {impulse}: {units} avanzano ciascuno di un esagono, poi il difensore può sparare (SK4 8.1.8.6)',
  'game.describe.banzaiOut': '{unit} lascia la carica Banzai: {why}',
  'game.describe.banzaiTpbf':
    '{firers} devono sparare Triple Point Blank contro {unit} che entra in {hex} (SK4 8.1.8.7)',
  'game.describe.banzaiEnded': 'La carica Banzai è terminata',
  'game.describe.humanWaveDeclared':
    'Ondata umana! {leader} guida {units} da {hexes} verso {hex} (ASLRB A25.23: 8 MF, +1 al morale, negligente, una Location per impulso)',
  'game.describe.humanWaveImpulse':
    'Impulso di ondata umana {impulse}: {units} agiscono ciascuno una volta, poi il difensore può sparare su ogni Location (ASLRB D14.31, D14.32)',
  'game.describe.humanWaveImpulseOver':
    'Impulso {impulse} terminato: a ogni unità HW vengono addebitati {mf} MF (ASLRB D14.31)',
  'game.describe.humanWaveStepWire':
    '{unit} tenta di passare sotto il reticolato in {to} (impulso {impulse})',
  'game.describe.humanWaveStepWireOnly':
    '{unit} tenta di passare sotto il reticolato in {to} (impulso {impulse}, sua unica opzione)',
  'game.describe.humanWaveStepAbove': '{unit} esce dal trinceramento in {to} (impulso {impulse})',
  'game.describe.humanWaveStepAboveOnly':
    '{unit} esce dal trinceramento in {to} (impulso {impulse}, sua unica opzione)',
  'game.describe.humanWaveStepBelow': '{unit} entra nel trinceramento in {to} (impulso {impulse})',
  'game.describe.humanWaveStepBelowOnly':
    '{unit} entra nel trinceramento in {to} (impulso {impulse}, sua unica opzione)',
  'game.describe.humanWaveStepSurge':
    '{unit} si lancia {from} → {to} ({cost} MF, impulso {impulse})',
  'game.describe.humanWaveStepSurgeOnly':
    '{unit} si lancia {from} → {to} ({cost} MF, impulso {impulse}, sua unica opzione)',
  'game.describe.humanWaveStepSurgeForced':
    '{unit} si lancia {from} → {to} ({cost} MF, impulso {impulse}, costretto verso il nemico (ASLRB A25.233))',
  'game.describe.humanWaveStepSurgeOnlyForced':
    '{unit} si lancia {from} → {to} ({cost} MF, impulso {impulse}, sua unica opzione, costretto verso il nemico (ASLRB A25.233))',
  'game.describe.humanWaveStays': "{unit} resta dov'è (ASLRB A25.2322): {why}",
  'game.describe.humanWaveOut': "{unit} non è più un'unità HW: {why} (ASLRB A25.234)",
  'game.describe.humanWaveMinimumMove':
    "{unit}, ferito, ha speso l'ultimo MF come movimento minimo: pinned e CX (ASLRB A25.232, A4.134)",
  'game.describe.humanWavePtcExempt':
    "{unit} non effettua il PTC: un'unità HW è esente dai risultati di pin (ASLRB A25.23)",
  'game.describe.humanWaveEnded': "L'ondata umana è terminata: {why}",
  'game.describe.jaStepReduced': 'Riduzione di livello (SK4 8.1.2): {unit} diventa {to}',
  'game.describe.jaStepReducedBroken':
    'Riduzione di livello (SK4 8.1.2): {unit} diventa {to}, demoralizzato',
  'game.describe.jaLeaderPtc': 'PTC di {unit}: un leader giapponese non effettua PTC (SK4 8.1.7)',
  'game.describe.jaLeaderDies': '{unit} muore per la ferita invece di demoralizzarsi (SK4 8.1.7)',
  'game.describe.jaLeaderWounded': '{unit} è ferito invece di demoralizzarsi (SK4 8.1.7)',
  'game.describe.jaHandToHand':
    'Combattimento ravvicinato corpo a corpo in {hex} (SK4 8.1.8.4): numeri di eliminazione aumentati di due, -1 per ogni attacco giapponese',
  'game.describe.concealedWhySetup': "una pedina di occultamento prevista dall'OB",
  'game.describe.concealedWhySetupUnseen': 'nessuna unità nemica può vederla',
  'game.describe.concealedWhyReinforcement': 'rinforzi in entrata schierati occultati',
  'game.describe.concealedWhyEndOfTurn':
    'fuori dalla LOS di ogni nemico non demoralizzato, in terreno da occultamento, alla fine del turno del giocatore',
  'game.describe.concealedWhyHip': "un'unità nascosta piazzata sulla mappa occultata",
  'game.describe.concealedWhyHipAct':
    'un\'unità nascosta piazzata sulla mappa sotto un "?" per agire (ASLRB A12.31, A12.14)',
  'game.describe.concealedWhyComeOut': 'un\'unità nascosta è uscita sotto un "?" (ASLRB A12.31)',
  'game.describe.concealed': '{units} occultati: {why}',
  'game.describe.concealedIn': '{units} occultati in {hex}: {why}',
  'game.describe.concealmentCounter': 'Una pedina di occultamento {side}',
  'game.describe.concealmentCounterIn': 'Una pedina di occultamento {side} in {hex}',
  'game.describe.concealLostWhyCcReaction':
    'attaccati da CC Reaction Fire nella LOS di un nemico in Good Order (ASLRB A12.141, D7.21)',
  'game.describe.concealLostWhySniper':
    'attaccati da un dr del cecchino nella LOS di un nemico in Good Order (ASLRB A12.121, Case A/E; A14.3)',
  'game.describe.concealLostWhyDetected': "rivelati dall'individuazione (ASLRB A12.15)",
  'game.describe.concealLostWhySetupUnseen': 'schierati fuori vista',
  'game.describe.concealLostWhyEndOfTurn': 'fuori vista alla fine del proprio turno del giocatore',
  'game.describe.concealLostWhyFire': 'hanno sparato nella LOS di un nemico in Good Order',
  'game.describe.concealLostWhyRcl':
    'hanno sparato con un cannone senza rinculo nella LOS di un nemico in Good Order, a qualsiasi distanza (ASLRB C12.22)',
  'game.describe.concealLostWhyHit': 'un attacco ha avuto un risultato su di loro',
  'game.describe.concealLostWhySmoke': 'hanno tentato lo Smoke',
  'game.describe.concealLostWhyDc': 'hanno tentato di piazzare una DC',
  'game.describe.concealLostWhyDcThrow':
    'hanno lanciato una DC nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyDcSet':
    'hanno piazzato una DC nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMoved': 'si sono mossi senza Assault Move nella LOS nemica',
  'game.describe.concealLostWhyOpen': 'in Open Ground nella LOS nemica',
  'game.describe.concealLostWhyEntered': "un'unità nemica ha tentato di entrare nel loro esagono",
  'game.describe.concealLostWhyEntering':
    'hanno tentato di entrare in un esagono con un nemico occultato o nascosto ({rule})',
  'game.describe.concealLostWhyCa': "hanno cambiato l'arco di tiro del proprio Gun o veicolo",
  'game.describe.concealLostWhyTransfer': "hanno preso un'arma",
  'game.describe.concealLostWhyDeploy': 'si è diviso',
  'game.describe.concealLostWhyRecombine': 'ricombinati',
  'game.describe.concealLostWhyLeadership': 'hanno usato il proprio modificatore di comando',
  'game.describe.concealLostWhyBroken': 'demoralizzati',
  'game.describe.concealLostWhyWounded': 'ferito',
  'game.describe.concealLostWhyReduced': 'hanno subito una riduzione per perdite (ASLRB A12.14)',
  'game.describe.concealLostWhyVoluntary': 'vi hanno rinunciato',
  'game.describe.concealLostWhyCc': 'impegnati in combattimento ravvicinato',
  'game.describe.concealLostWhyMelee':
    'hanno terminato la CCPh con un nemico non demoralizzato nel loro esagono',
  'game.describe.concealLostWhySearched':
    'in una Location perlustrata con successo (ASLRB A12.152, Case A/F)',
  'game.describe.concealLostWhySearch':
    'hanno perlustrato nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMopUp':
    'hanno dichiarato un rastrellamento nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyBerserk':
    'diventati Berserk nella LOS di un nemico in Good Order (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyOverstacked':
    'in sovraimpilamento nella LOS di un nemico in Good Order (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyCaptured': 'catturati (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyIfe':
    "il loro Gun ha usato l'IFE nella LOS di un nemico in Good Order (ASLRB A12.121, Case G)",
  'game.describe.concealLostWhyRange0':
    'il loro Gun ha sparato a distanza zero nella LOS di un nemico in Good Order (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyOpportunity':
    'designati per il fuoco di opportunità nella LOS di un nemico in Good Order (ASLRB A12.14)',
  'game.describe.concealLostWhyTc':
    'hanno effettuato un test di compito nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyLltc':
    'hanno effettuato un test per perdita del leader nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyEntrench':
    'hanno tentato di trincerarsi nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyKindle':
    'hanno tentato di appiccare un incendio nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyPf':
    'hanno effettuato un PF check nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMol':
    'hanno effettuato un MOL Check nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyClearance':
    'hanno tentato uno sgombero nella LOS di un nemico in Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhySniperCheck':
    'hanno effettuato un test del cecchino nella LOS di un nemico in Good Order (ASLRB A12.141, Case C; A14.4)',
  'game.describe.concealLostWhyCaseH':
    'fuori da terreno da occultamento nella LOS di un nemico in Good Order (ASLRB A12.2, Case H)',
  'game.describe.concealLostWhyMotion':
    'in Motion nella LOS di un nemico in Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyVehicleHit':
    'un veicolo colpito da artiglieria nella LOS di un nemico in Good Order (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhyImmobilized':
    'Immobilized da mine A-T nella LOS di un nemico in Good Order (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhySmokeDispenser':
    'ha usato il suo Smoke Dispenser nella LOS di un nemico in Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyWpNmc':
    'hanno subito un NMC da WP nella LOS di un nemico in Good Order (ASLRB A24.31, A12.14, Case A/E)',
  'game.describe.concealLostWhyWreck': 'ridotto a Wreck: un Wreck non ha equipaggio (ASLRB A12.1)',
  'game.describe.concealLostWhyPushed':
    'hanno spinto il proprio Gun nella LOS di un nemico in Good Order (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyVehicleMoved':
    'ha speso MP nella LOS di un nemico in Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealmentLost': 'Occultamento perso: {units} ({why})',
  'game.describe.concealmentLostIn': 'Occultamento perso: {units} in {hex} ({why})',
  'game.describe.dummyWhySearched':
    'in una Location perlustrata con successo (ASLRB A12.152, Case A/F)',
  'game.describe.dummyWhyMoppedUp': 'in un edificio rastrellato (ASLRB A12.153, Case A/F)',
  'game.describe.dummyWhyDetected': 'nulla di reale da rivelare (ASLRB A12.15)',
  'game.describe.dummyWhyDetection':
    'il "?" in movimento non poteva mostrare alcuna unità reale (ASLRB A12.15)',
  'game.describe.dummyWhyAttacked':
    'un PTC o peggio nella LOS di un nemico in Good Order (ASLRB A12.14, Case A)',
  'game.describe.dummyWhyChecks': 'fallito un test a livello di morale 7 (ASLRB A12.14)',
  'game.describe.dummyWhyWp':
    'un NMC da WP nella LOS di un nemico in Good Order (ASLRB A24.31, A12.14, Case A)',
  'game.describe.dummyWhyBypass':
    "un'unità nemica vi ha terminato la MPh in Bypass (ASLRB A12.151)",
  'game.describe.dummyWhyMines':
    'non poteva mostrare alcuna unità reale al campo minato (ASLRB A12.11)',
  'game.describe.dummyWhyOpen':
    'entrato in Open Ground nella LOS di un nemico in Good Order (ASLRB A12.11)',
  'game.describe.dummyWhyMoved':
    "movimento non d'assalto nella LOS di un nemico in Good Order (ASLRB A12.11)",
  'game.describe.dummyWhyNotEntered': 'non è entrato entro la fine della APh (ASLRB A12.11)',
  'game.describe.dummyWhyVoluntary': 'rimosso dal suo proprietario (ASLRB A12.14)',
  'game.describe.dummyWhyPaatc': 'ha fallito il PAATC (ASLRB A12.41)',
  'game.describe.dummyWhyCc':
    'le esche vengono rimosse prima della designazione del CC (ASLRB A11.19)',
  'game.describe.dummyWhyVehicleMoved':
    'ha speso MP, come il veicolo che finge di essere, nella LOS di un nemico in Good Order (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyCaseH':
    'fingendosi un veicolo, fuori da terreno da occultamento nella LOS di un nemico in Good Order (ASLRB A12.11, A12.2, Case H)',
  'game.describe.dummyWhyMotion':
    'fingendosi un veicolo in Motion, nella LOS di un nemico in Good Order (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyStrip':
    "è stata mostrata un'unità nemica occultata per costringerlo (ASLRB A12.14)",
  'game.describe.dummyWhyHit':
    'una pila di esche 5/8" colpita da artiglieria (Q&A su ASLRB A12.11 & D4.2)',
  'game.describe.dummyWhyHindrance':
    'la sua Hindrance da AFV avrebbe modificato un attacco, e non poteva mostrare alcun AFV (ASLRB D9.4)',
  'game.describe.dummyWhyVolBreak':
    "un'unità nemica ADJACENT ha dichiarato una demoralizzazione volontaria a causa sua, e non nascondeva alcuna unità (ASLRB A10.41, A12.11)",
  'game.describe.dummyRemovedBeneath':
    '{hex}: rimossi {n} "?" esca sotto il "?" che copre unità reali: {why}',
  'game.describe.dummyRemovedBeneathThe':
    '{hex}: rimosso il "?" esca sotto il "?" che copre unità reali: {why}',
  'game.describe.dummyRemovedCount': {
    one: '{hex}: rimosso {count} "?" esca: {why}',
    other: '{hex}: rimossi {count} "?" esca (una pila di esche): {why}',
  },
  'game.describe.dummyRemovedStack': '{hex}: rimossi i "?" esca (una pila di esche): {why}',
  'game.describe.ftUnseenHidden':
    '{ft} attacca qualsiasi veicolo nascosto in {hex}: un DR di To Kill che ce ne sia uno o no (+2 Case K; ASLRB A22.34, C7.344)',
  'game.describe.ftUnseenCz':
    '{ft} predesigna il "?" 5/8" in {hex} come AFV (+2 Case K; ASLRB A22.34, C7.344)',
  'game.describe.czNoVehicle':
    'Il colpo sul "?" 5/8" in {hex} non colpisce alcun veicolo: non ce n\'è nessuno (ASLRB C3.31)',
  'game.describe.czShownWhyStrip': 'per togliere un "?" nemico (ASLRB A12.14)',
  'game.describe.czShownWhyWa': 'per mantenere il Wall Advantage (ASLRB B9.324)',
  'game.describe.czShownWhyMines': 'a un campo minato in cui entra (ASLRB A12.11)',
  'game.describe.czShownWhyCc':
    'il suo fattore di forza in combattimento ravvicinato (ASLRB A11.19)',
  'game.describe.czShownWhyForceOut':
    'per costringere a rivelarsi un Gun nemico nascosto o un veicolo occultato (ASLRB A12.14, A12.34, A12.2)',
  'game.describe.czShownWhyPaatc':
    'un veicolo che entra nella Location di un nemico occultato, prima del PAATC che ciò richiede (ASLRB A12.41, A12.15)',
  'game.describe.czShownWhyHindrance':
    'la sua Hindrance da AFV modifica un attacco: non è una pila di esche (ASLRB D9.4)',
  'game.describe.czShownWhyDemanded': "richiesta un'unità che non sia un'esca, ASLRB A12.15",
  'game.describe.czShownKeeps': 'Un "?" in {hex} mostra un {unit} e mantiene il suo "?" ({why})',
  'game.describe.searchCzStack': 'Una pila "?" {side}',
  'game.describe.searchEvery':
    '{who} in {hex} effettua una perlustrazione (1 MF): dr di perlustrazione {dr}, drm {drm}, finale {final}: perlustrati tutti gli esagoni accessibili; TI fino alla fine del turno del giocatore (ASLRB A12.152)',
  'game.describe.searchOwn':
    '{who} in {hex} effettua una perlustrazione (1 MF): dr di perlustrazione {dr}, drm {drm}, finale {final}: perlustrato solo il proprio esagono; TI fino alla fine del turno del giocatore (ASLRB A12.152)',
  'game.describe.searchLeftOut': {
    one: '{who} in {hex} effettua una perlustrazione (1 MF): dr di perlustrazione {dr}, drm {drm}, finale {final}: {count} esagono escluso; TI fino alla fine del turno del giocatore (ASLRB A12.152)',
    other:
      '{who} in {hex} effettua una perlustrazione (1 MF): dr di perlustrazione {dr}, drm {drm}, finale {final}: {count} esagoni esclusi; TI fino alla fine del turno del giocatore (ASLRB A12.152)',
  },
  'game.describe.searchHexes': 'Perlustrati: {searched} (ASLRB A12.152)',
  'game.describe.searchHexesLeftOut': 'Perlustrati: {searched}; esclusi: {left} (ASLRB A12.152)',
  'game.describe.dummiesRemoved': 'rimossi {n} "?" esca',
  'game.describe.searchFoundHidden':
    'un {unit} nascosto piazzato sotto un "?" e rivelato (A12.31, Case A/F)',
  'game.describe.searchFoundHiddenLevel':
    'un {unit} nascosto al livello {level} piazzato sotto un "?" e rivelato (A12.31, Case A/F)',
  'game.describe.searchFoundUnitLevel': '{unit} (livello {level})',
  'game.describe.searchFoundLose': {
    one: '{units} perde il "?" (Case A/F)',
    other: '{units} perdono il "?" (Case A/F)',
  },
  'game.describe.searchFoundMines': 'un campo minato: la sua presenza, forza sconosciuta (B28.48)',
  'game.describe.searchFoundDummyMines': 'un campo minato fittizio, rimosso (B28.47)',
  'game.describe.searchFoundFort': 'rivelata una fortificazione nascosta: {fort} (A12.33)',
  'game.describe.searchFoundFortifiedLevel':
    'il livello {level} è una Location fortificata (B23.911)',
  'game.describe.searchFoundFortifiedGround':
    'il livello del terreno è una Location fortificata (B23.911)',
  'game.describe.searchFoundSetDc': 'rivelata una DC piazzata nascosta (A23.72)',
  'game.describe.searchFoundSetDcLevel':
    'rivelata una DC piazzata nascosta al livello {level} (A23.72)',
  'game.describe.searchFound': '{hex}: {found}',
  'game.describe.searchFoundNothing': '{hex}: nulla trovato',
  'game.describe.searchCasualtyReduction': 'Riduzione per perdite a {victims}',
  'game.describe.searchCasualty':
    'dr di perdite da perlustrazione {side} {dr}, drm {drm}, finale {final}: {result} (ASLRB A12.154)',
  'game.describe.searchCasualtyUndecided':
    'dr di perdite da perlustrazione {side} {dr} (drm non mostrato: non ha deciso il risultato): {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualty':
    'dr di perdite da rastrellamento {side} {dr}, drm {drm}, finale {final}: {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualtyUndecided':
    'dr di perdite da rastrellamento {side} {dr} (drm non mostrato: non ha deciso il risultato): {result} (ASLRB A12.154)',
  'game.describe.mopUp': {
    one: '{units} rastrella {building}: TI fino alla fine del turno del giocatore (ASLRB A12.153)',
    other:
      '{units} rastrellano {building}: TI fino alla fine del turno del giocatore (ASLRB A12.153)',
  },
  'game.describe.mopUpPlaced': 'unità nascoste piazzate sotto un "?" in {hexes}',
  'game.describe.mopUpSecured':
    "messo in sicurezza: controllo {side} dell'edificio e di tutte le sue Location",
  'game.describe.mopUpFortified': '{hex} è una Location fortificata (B23.911)',
  'game.describe.mopUpSurrender': {
    one: '{count} unità demoralizzata si arrende',
    other: '{count} unità demoralizzate si arrendono',
  },
  'game.describe.mopUpNotSecured': "non messo in sicurezza: resta un'unità occultata",
  'game.describe.mopUpResult': '{results} (ASLRB A12.153)',
  'game.describe.mopUpNoGuard':
    "{unit} non può arrendersi: nessuna unità nell'edificio ha posto per sorvegliarlo (ASLRB A20.51)",
  'game.describe.czOvr':
    "L'individuazione ha rivelato solo {smc} in {hex}: l'ATTACCANTE tenta un OVR di fanteria, e ogni altra unità reale presente deve essere rivelata (ASLRB A12.15, A4.15)",
  'game.describe.bounceDetected':
    '{units} respinti da {hex} per individuazione: perde il "?" e termina la MPh dove si trova, con i MF spesi lì (ASLRB A12.15)',
  'game.describe.bounceConcealed':
    '{units} fermati prima di {hex}: conteneva solo una pila occultata (SK4 8.3.2), i MF sono spesi sul posto',
  'game.describe.hutWhyKia': 'un risultato KIA al suo interno',
  'game.describe.hutWhyAfvEntered': '{afv} vi è entrato',
  'game.describe.hutWhyAfvLeft': '{afv} ne è uscito',
  'game.describe.hutWhyAfvTurned': '{afv} ha ruotato al suo interno',
  'game.describe.hutCollapsed': 'La capanna in {hex} crolla ({why}): da ora nessun TEM',
  'game.describe.hutPtcPinned': '{unit}, PTC contro 8: DR {dr} → pinned',
  'game.describe.hutPtcPasses': '{unit}, PTC contro 8: DR {dr} → superato',
  'game.describe.bambooEntered':
    '{units} nel bambù di {hex}: tutti i MF spesi (+1 per il Defensive First Fire); CX e pinned una volta terminato il fuoco',
  'game.describe.hipWhyFire': 'ha sparato',
  'game.describe.hipWhyCa': 'ha cambiato il suo arco di tiro',
  'game.describe.hipWhyMoved': 'si è mosso',
  'game.describe.hipWhySeen':
    'un nemico in Good Order entro 16 esagoni ha LOS su di esso in Open Ground',
  'game.describe.hipWhyEntered': "un'unità nemica ha tentato di entrare nel suo esagono",
  'game.describe.hipWhyHit': 'un attacco lo ha colpito',
  'game.describe.hipWhyAdvanced': "un'unità nemica è avanzata nel suo esagono",
  'game.describe.hipWhyManhandle': 'è stato spostato con Manhandling',
  'game.describe.hipWhyBerserk':
    'è diventato Berserk nella LOS di un nemico in Good Order (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyOverstacked':
    'è in sovraimpilamento nella LOS di un nemico in Good Order (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyVoluntary':
    "rivelato piuttosto che effettuare il PAATC richiesto dall'ingresso di un veicolo nemico nella sua Location (ASLRB A12.41, A12.3)",
  'game.describe.hipWhyPaatc':
    "ha fallito il PAATC richiesto dall'ingresso di un veicolo nemico nella sua Location, ed è pinned (ASLRB A12.41, A12.3)",
  'game.describe.hipWhySearch': 'trovato da una perlustrazione (ASLRB A12.152)',
  'game.describe.hipWhyWpNmc': 'è stato piazzato WP nella sua Location (ASLRB A24.31, A12.3)',
  'game.describe.hipWhyCaseH':
    'sulla strada, fuori da terreno da occultamento, nella LOS di un nemico in Good Order (ASLRB A12.2, A12.3, Case H)',
  'game.describe.hipCzPlaced':
    'Viene piazzato un "?" in {hex}: un\'unità nascosta lì, fuori da terreno da occultamento, è nella LOS di un\'unità terrestre nemica in Good Order (ASLRB A12.34)',
  'game.describe.hipBeneathCz':
    '{unit} nascosto in {hex} passa sotto un "?": fuori da terreno da occultamento, è nella LOS di un\'unità terrestre nemica in Good Order (ASLRB A12.34)',
  'game.describe.hipRevealed': '{unit} nascosto rivelato in {hex}: {why}',
  'game.describe.c1obaContact': '{battery}: {what} DR {dr}{drm}, serve ≤ {need}: {result}',
  'game.describe.c1obaContactBy':
    '{battery}: {by} effettua un DR di {what} {dr}{drm}, serve ≤ {need}: {result}',
  'game.describe.c1obaContactAuto':
    "{battery}: l'osservatore fuori mappa stabilisce il contatto (automatico, C1.63)",
  'game.describe.c1obaWhatContact': 'contatto radio',
  'game.describe.c1obaWhatMaintenance': 'mantenimento',
  'game.describe.c1obaWhatPhone': 'contatto via telefono da campo',
  'game.describe.c1obaMade': 'Contatto',
  'game.describe.c1obaMaintained': 'Contatto mantenuto',
  'game.describe.c1obaFailed': 'nessun contatto',
  'game.describe.c1obaBroke': '12 originale: la radio si guasta (C1.22)',
  'game.describe.c1obaPhoneBroke': '12 originale: il telefono da campo è eliminato (C1.23)',
  'game.describe.c1obaDrawBlack':
    '{battery}: pescato chit di Battery Access: nero, accesso (C1.21)',
  'game.describe.c1obaDrawRed':
    '{battery}: pescato chit di Battery Access: rosso, nessun accesso (C1.21)',
  'game.describe.c1obaDrawLost':
    '{battery}: pescato un secondo chit rosso: Battery Access perso per lo scenario (C1.21)',
  'game.describe.c1obaDrawExtra':
    '{battery}: pescato un chit in più ({chit}) e rimescolato nella pila (C1.21, C1.211)',
  'game.describe.c1obaChitBlack': 'nero',
  'game.describe.c1obaChitRed': 'rosso',
  'game.describe.c1obaLostVoluntary':
    '{battery}: contatto perso volontariamente ({why}): Battery Access perso (C1.22)',
  'game.describe.c1obaLostInvoluntary':
    '{battery}: contatto perso ({why}); Battery Access mantenuto (C1.22)',
  'game.describe.c1obaWhyNoRoll': "nessun tiro all'inizio della fase",
  'game.describe.c1obaWhyRout': "l'osservatore ha accompagnato una rotta, A10.711",
  'game.describe.c1obaWhyGone': "l'osservatore non c'è più",
  'game.describe.c1obaWhyNotGoodOrder': "l'osservatore non è più in Good Order, C1.61",
  'game.describe.c1obaWhyRadio': "l'osservatore non ha una radio funzionante",
  'game.describe.c1obaLineCut':
    '{battery}: la linea del telefono da campo è tagliata e il telefono rimosso (C1.23)',
  'game.describe.e12CreepBlack':
    '{battery}: il chit di accesso del Creeping Barrage è nero: inizia con il primo turno di gioco (E12.72)',
  'game.describe.e12CreepTiming':
    '{battery}: il chit di accesso del Creeping Barrage è rosso; dr di Timing {dr}: {n} turni pre-partita (E12.72)',
  'game.describe.e12CreepExchanged':
    '{battery}: terminati i turni pre-partita, il chit rosso viene scambiato con uno nero (E12.72)',
  'game.describe.e12CreepPreGame': '{battery}: turno pre-partita {n}, {phase} (E12.72)',
  'game.describe.e12CreepLiftTurns':
    '{battery}: il Creeping Barrage si alza, usati i suoi {n} turni di gioco (E12.76)',
  'game.describe.e12CreepLiftNone':
    '{battery}: il Creeping Barrage si alza: nessun esagono più vicino al suo Aiming Hex su cui correggere (E12.76)',
  'game.describe.e1IrUsageOk': '{weapon}: dr di uso IR {dr}: riuscito (E1.931)',
  'game.describe.e1IrUsageFail': '{weapon}: dr di uso IR {dr}: fallito, niente IR (E1.931)',
  'game.describe.e1IrMalf': '{weapon}: DR di To Hit IR {dr} ≥ B{b}: si guasta, niente IR (E1.932)',
  'game.describe.e1IrFired': {
    one: '{weapon}: IR con il metodo {method} su {from}; DR {white}+{coloured}: {count} esagono fino a {hex} (E1.932)',
    other:
      '{weapon}: IR con il metodo {method} su {from}; DR {white}+{coloured}: {count} esagoni fino a {hex} (E1.932)',
  },
  'game.describe.e1IrDone':
    '{battery}: missione di fuoco IR completata; {n} chit neri tornano nella pila (E1.931)',
  'game.describe.e1Gunflash': 'Gunflash in {hexes} (E1.8)',
  'game.describe.e1ClearedFlash':
    'Fine della AFPh: i Gunflash di First Fire e Final Fire vengono rimossi (E1.8)',
  'game.describe.e1ClearedTurn':
    'Nuovo turno del giocatore: i Gunflash e gli IR vengono rimossi (E1.8, E1.923)',
  'game.describe.e7Sighted':
    '{battery}: aereo da osservazione sopra {edge}: Sighting TC DR {dr}{drm} = {final}: bersaglio avvistato presso {hex} (E7.61)',
  'game.describe.e7NotSighted':
    '{battery}: aereo da osservazione sopra {edge}: Sighting TC DR {dr}{drm} = {final}: nessun bersaglio avvistato presso {hex} (E7.61)',
  'game.describe.e7MistakeTail': '; un attacco per errore (E7.62)',
  'game.describe.e7RecallTail': "; l'aereo viene richiamato alla fine della fase (E7.31)",
  'game.describe.e7EdgeOwn': "{battery}: l'aereo da osservazione ora osserva da {hex} (E7.61)",
  'game.describe.e7Edge':
    "{battery}: lo schieramento {side} sposta l'aereo da osservazione in {hex} per il suo attacco per errore (E7.62)",
  'game.describe.e7Recall': "{battery}: l'aereo da osservazione viene richiamato (E7.31)",
  'game.describe.e7Mistake': '{battery}: attacco per errore su {unit} in {hex} (E7.62)',
  'game.describe.c1obaAr': '{battery}: AR piazzato in {hex} (C1.3)',
  'game.describe.c1obaArCorrect': '{battery}: AR piazzato in {hex} per correggere (C1.4)',
  'game.describe.c1obaArMistaken':
    "{battery}: l'AR {side} in {hex} corregge l'FFE dell'attacco per errore (E7.62)",
  'game.describe.c1obaNoLos':
    "{battery}: nessuna LOS su {hex}; l'AR viene rimosso e l'osservatore ha finito per questa fase (C1.3)",
  'game.describe.c1obaAccHit':
    '{battery}: dr di precisione {dr}{drm}, serve ≤ {need}: preciso (C1.3)',
  'game.describe.c1obaAccMiss':
    '{battery}: dr di precisione {dr}{drm}, serve ≤ {need}: impreciso (C1.3)',
  'game.describe.c1obaAccImpossible':
    '{battery}: drm{drm} contro ≤ {need}; non può essere preciso, quindi nessun dr (C1.4)',
  'game.describe.c1obaAccNever': "{battery}: l'OBA russa non è mai precisa (A25.212)",
  'game.describe.c1obaAccRocket':
    "{battery}: l'OBA a razzi non ha dr di precisione; il suo errore è automatico (C1.9)",
  'game.describe.c1obaAccMust':
    '{battery}: doveva essere corretto, quindi nessun dr di precisione (C1.335)',
  'game.describe.c1obaError': {
    one: "{battery}: DR di errore dado colorato {coloured}, dado bianco {white}: {count} esagono verso il lato d'esagono {coloured}, fino a {to} (C1.31)",
    other:
      "{battery}: DR di errore dado colorato {coloured}, dado bianco {white}: {count} esagoni verso il lato d'esagono {coloured}, fino a {to} (C1.31)",
  },
  'game.describe.c1obaErrorCreep':
    "{battery}: dr di errore {dr}: un esagono verso il lato d'esagono {dr}, fino a {to} (E12.74)",
  'game.describe.c1obaOffMap': 'un esagono fuori mappa',
  'game.describe.c1obaSr': "{battery}: l'SR cade in {hex}",
  'game.describe.c1obaSrNoConvert':
    "{battery}: l'SR cade in {hex}; resta un SR, poiché lì non sono soddisfatti i requisiti per convertirlo (C1.332, C1.333)",
  'game.describe.c1obaSrFromFfeC': "{battery}: l'FFE:C è sostituito da un SR in {hex} (C1.341)",
  'game.describe.c1obaFfeType': '{battery}: FFE:1 ({mission}) in {hex} (C1.333, C1.7)',
  'game.describe.c1obaFfeDirect':
    '{battery}: FFE:1 ({mission}) in {hex}, senza SR: il suo AR era in un esagono pre-registrato (C1.731)',
  'game.describe.c1obaFfeMistaken':
    '{battery}: FFE:1 ({mission}) in {hex}, un attacco per errore senza SR (E7.62)',
  'game.describe.c1obaFfeRocket':
    "{battery}: FFE:1 ({mission}) in {hex} dove è terminato il suo AR: l'OBA a razzi non piazza SR (C1.9)",
  'game.describe.c1obaPreReg': "{battery}: l'AR in {hex} è in un esagono pre-registrato (C1.73)",
  'game.describe.c1obaPreRegDirect':
    "{battery}: l'AR in {hex} è in un esagono pre-registrato; un FFE:1 {mission} cade direttamente su di esso (C1.731)",
  'game.describe.c1obaAccPreRegHit':
    '{battery}: dr di precisione {dr}, serve ≤ 4 in un esagono pre-registrato: preciso (C1.732)',
  'game.describe.c1obaAccPreRegMiss':
    '{battery}: dr di precisione {dr}, serve ≤ 4 in un esagono pre-registrato: impreciso (C1.732)',
  'game.describe.c1obaErrorHalved': {
    one: "{battery}: DR di errore dado colorato {coloured}, dado bianco {white} dimezzato: {count} esagono verso il lato d'esagono {coloured}, fino a {to} (C1.31, C1.732)",
    other:
      "{battery}: DR di errore dado colorato {coloured}, dado bianco {white} dimezzato: {count} esagoni verso il lato d'esagono {coloured}, fino a {to} (C1.31, C1.732)",
  },
  'game.describe.c1obaFfeSmoke':
    '{battery}: {stage} in {hex} risolto: SMOKE in {smoke}; {barred} esagoni esclusi (C1.71)',
  'game.describe.c1obaFfeWp':
    '{battery}: {stage} in {hex} risolto: WP in {smoke}; {rolls} (C1.71, C3.76)',
  'game.describe.c1obaFfeMoved': "{battery}: l'FFE viene corretto su {hex} (C1.4)",
  'game.describe.c1obaFfeFire':
    '{battery}: {stage} in {hex} risolto, {fp} FP per esagono: {rolls} (C1.5)',
  'game.describe.c1obaFfeFireNone':
    "{battery}: {stage} in {hex} risolto: nulla da attaccare nell'area d'esplosione (C1.5)",
  'game.describe.c1obaFfeRoll': '{hex} DR {dr}{ch}: {results}',
  'game.describe.c1obaFfeCh': ' (colpo critico)',
  'game.describe.c1obaFfeFlip': "{battery}: l'FFE in {hex} diventa {to} (C1.5)",
  'game.describe.c1obaFfeEnter':
    "{battery}: l'FFE attacca le unità che entrano in {hex}: DR {dr}, finale {final}, {result} (C1.51)",
  'game.describe.c1obaLeftSr': "{battery}: l'SR viene lasciato sul posto (C1.331)",
  'game.describe.c1obaLeftFfe': "{battery}: l'FFE viene lasciato sul posto (C1.334)",
  'game.describe.c1obaRemoved': '{battery}: le sue pedine AR/SR/FFE vengono rimosse',
  'game.describe.c1obaRemovedMistaken':
    "{battery}: l'FFE:C dell'attacco per errore viene rimosso: quella missione di fuoco è terminata (E7.62)",
  'game.describe.c1obaCancelled':
    '{battery}: la missione di fuoco è annullata; Battery Access perso',
  'game.describe.c1obaKept': "{battery}: l'avversario lascia in piedi la missione di fuoco (C1.3)",
} satisfies TranslationOf<typeof english>;
