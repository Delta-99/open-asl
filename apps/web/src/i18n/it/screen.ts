import type { TranslationOf } from '..';
import type { screen as english } from '../en/screen';

/** The Italian text of src/screen: ASL's terms of art and abbreviations stay in English. */
export const screen = {
  'screen.errorBoundary.what': 'la schermata di gioco',
  'screen.errorBoundary.topBar': 'la barra in alto',
  'screen.fortLeft.foxholes': {
    one: '{count} squad di capacità in buche',
    other: '{count} squad di capacità in buche',
  },
  'screen.fortLeft.trenches': {
    one: '{count} pedina di trincea',
    other: '{count} pedine di trincea',
  },
  'screen.fortLeft.ditches': {
    one: '{count} pedina di fossato anticarro',
    other: '{count} pedine di fossato anticarro',
  },
  'screen.fortLeft.wire': {
    one: '{count} pedina di reticolato',
    other: '{count} pedine di reticolato',
  },
  'screen.fortLeft.roadblocks': {
    one: '{count} blocco stradale',
    other: '{count} blocchi stradali',
  },
  'screen.fortLeft.pillboxes': { one: '{count} casamatta', other: '{count} casematte' },
  'screen.fortLeft.apFactors': {
    one: '{count} fattore di campo minato A-P',
    other: '{count} fattori di campo minato A-P',
  },
  'screen.fortLeft.apFactorsAtOnly': {
    one: '{count} fattore di campo minato A-P (sufficiente solo per mine A-T)',
    other: '{count} fattori di campo minato A-P (sufficienti solo per mine A-T)',
  },
  'screen.fortLeft.apFactorsTooFew': {
    one: '{count} fattore di campo minato A-P (troppo pochi per un campo minato)',
    other: '{count} fattori di campo minato A-P (troppo pochi per un campo minato)',
  },
  'screen.fortLeft.knownFactors': {
    one: '{count} fattore di campo minato noto',
    other: '{count} fattori di campo minato noto',
  },
  'screen.fortLeft.knownFactorsTooFew': {
    one: '{count} fattore di campo minato noto (troppo pochi per un campo minato)',
    other: '{count} fattori di campo minato noto (troppo pochi per un campo minato)',
  },
  'screen.fortLeft.dummies': {
    one: '{count} pedina di campo minato fittizio',
    other: '{count} pedine di campo minato fittizio',
  },
  'screen.entryMp.enterHex': "Ingresso nell'esagono",
  'screen.entryMp.help':
    "Dichiara il totale di MP per entrare nell'esagono senza fermarti (SK4 3.3.2)",
  'screen.entryMp.destination': 'Esagono di destinazione',
  'screen.entryMp.chooseHex': 'Scegli esagono',
  'screen.entryMp.option': '{hex} (min. {cost} MP)',
  'screen.entryMp.total': "MP totali d'ingresso",
  'screen.entryMp.mp': 'MP',
  'screen.entryMp.enter': 'Entra',
  'screen.rout.noShelter':
    "Nessun esagono di edificio o bosco è raggiungibile in questa Rout Phase, quindi non c'è un ROUT END verso cui dirigersi: può andare in rotta verso qualsiasi esagono lontano dal nemico (clicca un esagono ambra), e l'Open Ground in vista di un nemico in grado di sparare comporta Interdiction.",
  'screen.rout.reasonAdjacent': 'adiacente a {enemy} in {hex}',
  'screen.rout.reasonOpenGround': 'in Open Ground, in LOS e a portata di {enemy} in {hex}',
  'screen.rout.cannotRoutInto': '{unit} non può andare in rotta in {hex}',
  'screen.rout.refused': '{unit} non può andare in rotta in {hex}: {why}',
  'screen.rout.refusedPillbox': '{unit} non può andare in rotta in {hex}: {why}. {note}',
  'screen.rout.cannotLowCrawl': '{unit} non può entrare in {hex} con Low Crawl',
  'screen.cc.pillboxAcross':
    "Unità in casamatta contro unità all'esterno: CC attraverso la casamatta, niente mischia: le unità all'esterno possono andarsene, quelle all'interno possono solo uscire avanzando (ASLRB B30.6).",
  'screen.cc.pillboxScreened':
    "Le unità nella casamatta non partecipano: schermate da {unit} all'esterno (ASLRB B30.6).",
  'screen.setup.group': 'Gruppo {n}',
  'screen.setup.enterBy': 'Entra nel turno {turn}: {where}',
  'screen.setup.weaponNeedsUnit':
    "Un'arma deve essere schierata con un'unità del suo gruppo: piazzane prima una in quell'esagono",
  'screen.setup.missingCarrier': 'Nessuna unità può portare {weapon} in {hex}. Non si è mosso nulla.',
  'screen.setup.pickFirst': 'Scegli prima una pedina dal vassoio, poi fai clic su un esagono verde',
  'screen.setup.waitOffboard': 'Le unità che entrano in questo turno attendono fuori mappa: fai clic su un esagono verde oltre il bordo da cui entrano',
  'screen.setup.noOtherCarrier': 'Nessun\'altra unità qui può portare quest\'arma. Deve muoversi con chi la porta.',
  'screen.setup.autoPlaceRefused': 'Impossibile piazzare automaticamente il resto: {why}',
  'screen.setup.autoPlaceNoFit':
    'Impossibile sistemare le unità rimanenti attorno a quelle già piazzate',
  'screen.setup.confirm': 'Conferma schieramento',
  'screen.setup.heldForStart':
    'Il tuo schieramento diventa definitivo quando la partita inizia ({time}). Fino ad allora è una bozza che il tuo avversario può rivedere, e puoi modificarla.',
  'screen.setup.heldUnbooked':
    'Il tuo schieramento diventa definitivo quando la partita inizia. Fino ad allora è una bozza che puoi modificare.',
  'screen.setup.setDcFirst':
    'Prima piazza le DC ("Piazza la DC" nel pannello degli ordini), o riprendile',
  'screen.setup.unitsLeft': '{n} unità ancora da piazzare',
  'screen.setup.weaponsLeft': '{n} arma/i ancora da piazzare',
  'screen.setup.gunsNeedCa':
    "{n} Gun ancora senza arco di tiro: clicca un segmento dell'anello attorno a ciascuno (orienta…)",
  'screen.setup.reserveHint':
    '{units} unità e {sw} SW restano in riserva ed entrano al turno {turn}',
  'screen.setup.lockIn': 'Conferma queste posizioni',
  'screen.setup.autoPlace': 'Piazza il resto in automatico',
  'screen.setup.autoPlaceAllPlaced':
    'Ogni pedina è già piazzata: non resta nulla da piazzare in automatico',
  'screen.setup.autoPlaceHint': 'Metti le unità rimanenti in esagoni validi',
  'screen.setup.faceGun': 'Orienta {gun} verso…',
  'screen.setup.gunNeedsCa':
    "Il Gun ha bisogno di un arco di tiro: scegli un vertice d'esagono sulla mappa",
  'screen.setup.gunCa': "Arco di tiro: {spine} · scegli un vertice d'esagono sulla mappa",
  'screen.setup.inTheOpen': 'Schiera allo scoperto',
  'screen.setup.hidden': 'Schiera nascosto',
  'screen.setup.hip': 'Hidden Initial Placement',
  'screen.setup.inTheOpenHint':
    "Annulla l'Hidden Initial Placement: il Gun e la sua crew si schierano sulla mappa, dove il nemico può vederli",
  'screen.setup.hipHintFull':
    "Il Gun e la sua crew restano fuori mappa finché non agiscono, vengono scoperti, o un'unità nemica in Good Order li vede fuori da Concealment Terrain (ASLRB A12.34)",
  'screen.setup.hipHint':
    'Il Gun e la sua crew restano fuori mappa finché non sparano, muovono o vengono scoperti (SK4 6.4)',
  'screen.setup.notEmplaced': 'Schiera non in postazione',
  'screen.setup.emplaced': 'Schiera in postazione',
  'screen.setup.notEmplacedHint':
    "Un Gun non deve per forza schierarsi in postazione: in tal caso non ha il TEM di postazione e non può usare l'Hidden Initial Placement (ASLRB C11.3, A12.34)",
  'screen.setup.emplacedHint':
    'Il Gun si schiera di nuovo in postazione, come fa per impostazione predefinita un Gun che ne ha diritto (ASLRB C11.3)',
  'screen.setup.hipNotEmplaced':
    "Un Gun schierato non in postazione non può usare l'Hidden Initial Placement (ASLRB A12.34)",
  'screen.setup.hipCarried':
    'Un Gun al traino o en portee si trova nel suo veicolo: non è nascosto da solo',
  'screen.setup.hookSetup': 'Aggancia {gun} a {vehicle}',
  'screen.setup.unhookSetup': 'Schiera {gun} sganciato da {vehicle}',
  'screen.setup.hookSetupHint':
    'Il Gun inizia al traino, agganciato e mai in postazione; il suo veicolo lo traina dalla sua prima MPh (ASLRB C10.1, C11.3)',
  'screen.setup.unhookSetupHint': 'Il Gun si schiera di nuovo a terra con la sua crew',
  'screen.setup.porteeSetup': 'Carica {gun} en portee su {vehicle}',
  'screen.setup.unloadPorteeSetup': 'Schiera {gun} fuori da {vehicle}',
  'screen.setup.porteeSetupHint':
    "Il Gun inizia trasportato sul veicolo, con l'arco di tiro verso il fronte o il retro del veicolo (ASLRB C10.5, C10.53)",
  'screen.setup.unloadPorteeSetupHint': 'Il Gun si schiera di nuovo a terra con la sua crew',
  'screen.setup.porteeRear': 'Orienta il Gun verso il retro del veicolo',
  'screen.setup.porteeFront': 'Orienta il Gun verso il fronte del veicolo',
  'screen.setup.porteeFacingHint':
    'Un Gun en portee ha come arco di tiro il VCA del veicolo o il suo retro (ASLRB C10.53)',
  'screen.setup.deploy': 'Dividi {unit} in due half-squad',
  'screen.setup.deployHint':
    'Sostituisci questo squad con due half-squad: il primo mantiene esagono e armi, il secondo va nel vassoio (SK4 8.4; ASLRB A2.9)',
  'screen.vehicle.repairMa': 'MA di {vehicle}',
  'screen.vehicle.repairHint':
    'Un dr di 1 lo ripara; un 6 lo mette fuori uso definitivamente ({rule})',
  'screen.vehicle.chooseHint': 'Dai ordini a questo {vehicle} (passa in cima alla pila)',
  'screen.vehicle.chooserCurrent': 'Veicolo: {vehicle}',
  'screen.vehicle.chooser': 'Quale veicolo…',
  'screen.vehicle.chooserHint':
    'I veicoli agiscono uno alla volta: scegli quello a cui dare ordini',
  'screen.vehicle.buttonUp': 'Passa a BU',
  'screen.vehicle.goCe': 'Passa a CE',
  'screen.vehicle.buIcon': 'BU',
  'screen.vehicle.ceIcon': 'CE',
  'screen.vehicle.ceHint': 'Una volta per fase ({rule})',
  'screen.vehicle.pointTurret': 'Punta la torretta verso…',
  'screen.vehicle.turnHull': 'Ruota lo scafo verso…',
  'screen.vehicle.repairChitMa': 'Ripara MA',
  'screen.vehicle.repairChit': 'Ripara {weapon}',
  'screen.fort.roadblockTip':
    "Blocco stradale {where}: un muro di pietra attraverso il lato d'esagono. Ostacolo alla LOS di mezzo livello; +2 TEM in entrambi gli esagoni (Wall Advantage); fanteria +1 MF per attraversarlo; nessun veicolo lo attraversa; rimosso con lo sgombero, una DC piazzata attraverso di esso o un KIA da HE (ASLRB B29.2–B29.5)",
  'screen.fort.roadblockTipHidden':
    "Blocco stradale {where} (nascosto): un muro di pietra attraverso il lato d'esagono. Ostacolo alla LOS di mezzo livello; +2 TEM in entrambi gli esagoni (Wall Advantage); fanteria +1 MF per attraversarlo; nessun veicolo lo attraversa; rimosso con lo sgombero, una DC piazzata attraverso di esso o un KIA da HE (ASLRB B29.2–B29.5)",
  'screen.fort.beltNotHexGrain': '{from} e {to} non sono lungo uno stesso Hex Grain (ASLRB B28.46)',
  'screen.fort.beltNotAltGrain':
    '{from} e {to} non sono lungo uno stesso Alternate Hex Grain (ASLRB B28.46)',
  'screen.fort.roadTag': 'STRADA',
  'screen.fort.roadblockHexside': "Blocco stradale su questo lato d'esagono (ASLRB B29.1)",
  'screen.fort.pillboxCa': 'Arco di tiro della casamatta {arc} (ASLRB B30.1)',
  'screen.fort.beltNotGrain':
    '{from} e {to} non sono lungo uno stesso Hex Grain o Alternate Hex Grain (ASLRB B28.46)',
  'screen.act.waitForDice': "Attendi i dadi: l'ultima azione è ancora in risoluzione",
  'screen.act.chooseFieldOfFire': 'Scegli il campo di tiro prima di tirare',
  'screen.wire.drBeneath': '{unit} ha ottenuto {dr}: sotto il reticolato ({mf} MF)',
  'screen.wire.drOnTop': '{unit} ha ottenuto {dr}: bloccato sopra ({mf} MF)',
  'screen.phase.done': 'Fatto',
  'screen.phase.end': 'Fine fase',
  'screen.pass.pass': 'Passa',
  'screen.pass.keepRof': 'Mantieni ROF',
  'screen.pass.passHint': 'Trattieni il fuoco e lasciali proseguire (P)',
  'screen.pass.keepRofHint': 'Mantieni la cadenza di tiro e lascia proseguire il nemico (P)',
  'screen.pass.held': '{sw} ({holder})',
  'screen.pass.to': 'a {unit}',
  'screen.pass.toHas': 'a {unit} (ha già {has})',
  'screen.pass.toNoSw': 'a {unit} (nessuna SW)',
  'screen.yourCall.rallyTitle': 'Rally Phase · i tuoi raduni',
  'screen.yourCall.rallyBoth':
    'La loro Rally Phase passa a te: raduna le tue unità demoralizzate e ripara le tue armi, poi Fatto',
  'screen.yourCall.rallyBroken':
    'La loro Rally Phase passa a te: raduna le tue unità demoralizzate, poi Fatto',
  'screen.yourCall.rallyMalf': 'La loro Rally Phase passa a te: ripara le tue armi, poi Fatto',
  'screen.yourCall.rallyNothing':
    "La loro Rally Phase passa a te: niente da radunare o riparare. Passa o recupera un'arma se vuoi (SK1 3.1), poi Fatto",
  'screen.yourCall.hwTitle': 'Impulso di ondata umana concluso · {at}',
  'screen.yourCall.hwOthers':
    'Spara alle unità della HW qui, o passa prima a {hexes} (clic destro); passa per proseguire',
  'screen.yourCall.hw': 'Spara alle unità della HW qui, o passa',
  'screen.yourCall.banzaiTitle': 'Impulso Banzai concluso · {at}',
  'screen.yourCall.banzaiOthers':
    'Spara alle unità Banzai qui, o prima a {hexes} (clic destro); passa per proseguire',
  'screen.yourCall.banzai': 'Spara alle unità Banzai qui, o passa',
  'screen.yourCall.moveOverTitle': 'Movimento concluso in {at}',
  'screen.yourCall.moveOver':
    'Il loro movimento finisce lì: ultima occasione per sparargli, o passa',
  'screen.yourCall.moveOverAssault':
    'Il loro movimento finisce lì (Assault Movement: niente FFNAM): ultima occasione per sparargli, o passa',
  'screen.yourCall.dffTitle': 'Defensive First Fire · {at}',
  'screen.yourCall.dffWire': 'dr di uscita dal reticolato: {drs}. Spara ora, o passa (ASLRB B26.4)',
  'screen.yourCall.dffGoingBeneath':
    'Unità nemiche stanno entrando sotto {name} (+2 TEM, niente FFMO una volta lì): spara ora, o passa',
  'screen.yourCall.dffClimbingOut':
    'Unità nemiche stanno uscendo da {name} (nessun TEM sopra, FFMO in Open Ground): spara ora, o passa',
  'screen.yourCall.dffMoving':
    'Unità nemiche in movimento: spara ora, o passa per lasciarle proseguire',
  'screen.yourCall.dffMovingAssault':
    'Unità nemiche in movimento con Assault Movement (niente FFNAM): spara ora, o passa per lasciarle proseguire',
  'screen.yourCall.dffMovingBeneath':
    'Unità nemiche in movimento sotto {name} (+2 TEM): spara ora, o passa per lasciarle proseguire',
  'screen.yourCall.dffMovingAssaultBeneath':
    'Unità nemiche in movimento con Assault Movement (niente FFNAM) sotto {name} (+2 TEM): spara ora, o passa per lasciarle proseguire',
  'screen.yourCall.rofTitle': 'Mantenere il ROF o lasciare Residual FP?',
  'screen.yourCall.rof': 'Mantieni la cadenza di tiro, o rinunciaci per la Residual FP in {at}',
  'screen.yourCall.motionTitle': 'In Motion: verso dove?',
  'screen.yourCall.motion': 'Ruota scafo e torretta, poi Rotazione finita',
  'screen.yourCall.endHint': 'Termina i tuoi raduni e restituisci il turno',
  'screen.tabTitle.yourCall': '● Tocca a te — Open ASL',
  'screen.tabTitle.yourMove': '● Tocca a te muovere — Open ASL',
  'screen.tabTitle.idle': 'Open ASL',
  'screen.facing.hullMoving': '1 MP, 2 e un Bog Check in bosco o edificio',
  'screen.facing.turretMoving': 'gratis, di quanto vuoi, una volta per MP speso',
  'screen.facing.hullMotion': 'gratis, in Motion; prima un Bog Check in bosco o edificio',
  'screen.facing.turretMotion': 'gratis, in Motion',
  'screen.fortify.building': '{hex} ({n} esagoni)',
  'screen.fortify.locLevel': '{hex} livello {level}',
  'screen.fortify.locGround': '{hex} piano terra',
  'screen.fortify.outsideSetup': "Quell'edificio è fuori dalla tua area di schieramento",
  'screen.fortify.clickBuilding': 'Clicca un esagono di edificio',
  'screen.fortify.confirmLocations': {
    one: 'Fortifica {count} Location, poi schiera le unità',
    other: 'Fortifica {count} Location, poi schiera le unità',
  },
  'screen.fortify.confirmBuildings': {
    one: 'Fortifica {count} edificio, poi schiera le unità',
    other: 'Fortifica {count} edifici, poi schiera le unità',
  },
  'screen.fortify.confirmNone': 'Non fortificare nulla, poi schiera le unità',
  'screen.fortify.lockOpen': "Conferma l'edificio fortificato",
  'screen.fortify.lockSecret': 'Conferma gli edifici fortificati (segreto)',
  'screen.fire.noOwner': 'nessuno schieramento',
  'screen.fire.noUnits': 'Nessuna unità nel Fire Group',
  'screen.fire.selectFirersFirst': 'Seleziona prima i tuoi tiratori',
  'screen.fire.entryAt': '{label} su {loc}',
  'screen.fire.preview': 'Anteprima: {label}',
  'screen.fire.fireWeapon': 'Spara con {weapon}',
  'screen.fire.severalLevels':
    "Unità nemiche su più livelli: clic destro sull'esagono per scegliere la Location",
  'screen.fire.severalVehicles':
    "Diversi veicoli nemici qui: clic destro sull'esagono per scegliere quale mirare",
  'screen.fire.severalAfvsFt':
    "Diversi AFV qui: clic destro sull'esagono per scegliere quale attacca il lanciafiamme",
  'screen.fire.noVehicle': 'Nessun veicolo nemico da mirare lì',
  'screen.fire.needsVehicleShot': 'Il tiro preparato è contro la fanteria: annullalo e scegli il tiro contro veicolo per sparare a questo veicolo',
  'screen.fire.atLoc': 'Spara a {loc}',
  'screen.fire.atLocNames': 'Spara a {loc}: {names}',
  'screen.fire.caveHint':
    'La Location di grotta è un bersaglio a sé: un attacco di DC o FT che non subisce guasto contro una grotta senza unità nemiche non demoralizzate la elimina, così come qualsiasi KIA da HE, DC o FT',
  'screen.fire.caveHintRule':
    'La Location di grotta è un bersaglio a sé ({rule}): un attacco di DC o FT che non subisce guasto contro una grotta senza unità nemiche non demoralizzate la elimina, così come qualsiasi KIA da HE, DC o FT',
  'screen.fire.possiblePillbox': 'Spara a una possibile casamatta in {hex}',
  'screen.fire.possiblePillboxHint':
    "Un attacco IFT contro una casamatta che non ti è stata mostrata ma che non puoi escludere: se c'è e l'attacco arriva attraverso il suo arco di tiro, un PTC o meglio (o un risultato annullato dalla sua modifica di difesa) la rivela e ne attacca il contenuto; attraverso il suo NCA, il fuoco di armi leggere, MG e IFE è NA. Appare identico che la casamatta ci sia o no (ASLRB B30.7, B30.113, A12.33)",
  'screen.snap.none': 'Nessun tiro al volo qui (ASLRB A8.15)',
  'screen.snap.label': 'Tiro al volo',
  'screen.snap.at': 'Tiro al volo su {hexside} (½ FP, niente TEM, FFNAM o FFMO)',
  'screen.snap.hint':
    "Tracciato verso l'intero lato d'esagono {hexside} attraversato dalla pila (entrambi gli angoli): Area Fire, niente TEM dell'esagono in cui entra, niente FFNAM o FFMO, niente Residual FP (ASLRB A8.15).",
  'screen.snap.hintLeftOut':
    "Tracciato verso l'intero lato d'esagono {hexside} attraversato dalla pila (entrambi gli angoli): Area Fire, niente TEM dell'esagono in cui entra, niente FFNAM o FFMO, niente Residual FP (ASLRB A8.15). {units} non può fare un tiro al volo e resta escluso.",
  'screen.snap.preview': 'Anteprima tiro al volo',
  'screen.snap.previewHint': 'Mostra prima nel pannello FP, colonna e DRM del tiro al volo',
  'screen.spray.label': 'Spraying Fire (A9.5)',
  'screen.spray.previewHint': 'Mostra prima nel pannello FP, colonna e DRM di ogni Location',
  'screen.spray.hint': 'Attacca questa Location e una accanto con un solo DR (ASLRB A9.5)',
  'screen.firePreview.selectFirers': 'Seleziona le unità o SW che sparano',
  'screen.firePreview.snap':
    "Tiro al volo su {hexside}: ½ FP (Area Fire), niente TEM, FFNAM o FFMO; tracciato verso entrambi gli angoli del lato d'esagono",
  'screen.firePreview.losLater': 'LOS e Hindrance si verificano al momento del tiro',
  'screen.firePreview.firesWeapon': '{unit} spara con la sua arma, non con la propria FP (SK1 4.0)',
  'screen.firePreview.heroFiresWeapon':
    '{unit} spara con la sua arma, non con la propria FP (ASLRB A15.23)',
  'screen.firePreview.leftOut': 'Escluso: {why}',
  'screen.firePreview.leftOutUnit': 'Escluso: {unit} ({why})',
  'screen.firePreview.leftOutMarked': 'Esclusi: {units} (già marcati First Fire: {why})',
  'screen.firePreview.leftOutRange': 'Esclusi: {units} (fuori portata)',
  'screen.routHover.endHere': 'la rotta può terminare qui',
  'screen.routHover.endViaMines':
    'la rotta può terminare qui, ma solo attraverso un campo minato noto: non è obbligata a passare di qui (ASLRB B28.413)',
  'screen.routHover.overstacked':
    '+{mf} MF per sovraimpilamento (ASLRB A5.11; un riparo anche se sovraimpilato, A10.51)',
  'screen.routHover.overstackedEndHere':
    'la rotta può terminare qui; +{mf} MF per sovraimpilamento (ASLRB A5.11; un riparo anche se sovraimpilato, A10.51)',
  'screen.routHover.overstackedEndViaMines':
    'la rotta può terminare qui, ma solo attraverso un campo minato noto: non è obbligata a passare di qui (ASLRB B28.413); +{mf} MF per sovraimpilamento (ASLRB A5.11; un riparo anche se sovraimpilato, A10.51)',
  'screen.dcHover.hill': 'la collina',
  'screen.dcHover.choose': 'Piazza la DC: clicca per scegliere {locs}',
  'screen.dcHover.or': ' o ',
  'screen.dcHover.place': 'Piazza la DC qui: {mf} MF',
  'screen.dcHover.placeVsAfv': 'Piazza la DC qui: {mf} MF, contro {afv} (prima un PAATC)',
  'screen.moveHover.friendlyVehicle':
    "{hex}: {mp} MP, ne restano {left}. Lì c'è {vehicle}: prosegui prima che finisca la MPh, o uno dei due viene girato sul lato relitto (SK4 3.3.2)",
  'screen.canister.vertex': 'Canister sul vertice {vertex}: anteprima',
  'screen.canister.vertexTurn': 'Canister sul vertice {vertex} (ruotando il Gun): anteprima',
  'screen.canister.fire': 'Spara Canister su {vertex}',
  'screen.canister.turnFire': 'Ruota il Gun e spara Canister su {vertex}',
  'screen.canister.fireHint':
    'Nessun tiro To Hit: un solo IFT DR attacca ogni Location sul vertice',
  'screen.canister.preview': 'Anteprima Canister su {vertex}',
  'screen.canister.none': 'Nessun vertice Canister qui',
  'screen.canister.noneHint':
    "Il Canister si spara su un vertice a due lati d'esagono di distanza: scegli uno degli angoli numerati",
  'screen.bypass.traceTo': "Traccia la LOS di {hex} verso l'angolo {corner}",
  'screen.bypass.mapEdge': '{hexside} (bordo della mappa)',
  'screen.bypass.bypass':
    "Bypass di {hex} lungo {along} fino all'angolo {corner} · {mf} MF (ne restano {left})",
  'screen.bypass.onRound':
    "Prosegui attorno a {hex} lungo {along} fino all'angolo {corner} · {mf} MF (ne restano {left})",
  'screen.bypass.tag': '{mf} MF',
  'screen.bypass.tagMore': '+{mf} MF',
  'screen.bypass.hint':
    "{text}. Nessun TEM dell'ostacolo lì; FFMO dove il nemico vede un angolo in Open Ground. La pila non può terminare il movimento in Bypass (ASLRB A4.32)",
  'screen.bypass.tracesTo': '{hex} traccia verso',
  'screen.bypass.centre': "Centro dell'esagono",
  'screen.bypass.centreHint':
    "Il punto centrale: bloccato, a meno che la LOS attraversi un lato d'esagono che la pila ha aggirato per raggiungerlo (ASLRB A4.34)",
  'screen.bypass.cornerHint':
    "L'angolo dove si incontrano {hexes}: un angolo di un lato d'esagono costeggiato dalla pila (ASLRB A4.34). Una sola verifica di LOS, fatta quando tutti gli esagoni che sparano hanno scelto (A6.11)",
  'screen.cz.badgeTimeUp': '{badge} · Tempo scaduto',
  'screen.cz.badgeLeft': '{badge} · {s}s',
  'screen.cz.timeUp':
    'Tempo scaduto: il tempo fisso della finestra è terminato, e viene giocato il suo ordine permanente',
  'screen.cz.timeUpHeld':
    'Tempo scaduto: il tempo fisso della finestra è terminato, e viene giocato il suo ordine permanente (o la tua risposta, se ha raggiunto il server in tempo)',
  'screen.cz.choiceHint': '{title}. {hint}',
  'screen.cz.choiceHintHeld': '{title}. {hint} · in sospeso fino alla chiusura della finestra',
  'screen.cz.putOnTop': 'Metti {unit} in cima',
  'screen.cz.putOnTopHint':
    'La pedina in cima è ciò che un nemico senza LOS verso questa pila ne vede (ASLRB A12.16); azione gratuita',
  'screen.cz.drop': "Rinuncia all'occultamento",
  'screen.cz.dropHintFull':
    'Rivela queste unità al nemico (ASLRB A12.14: il proprietario può rimuovere qualsiasi occultamento in qualunque momento di entrambi i turni del giocatore)',
  'screen.cz.dropHint':
    'Rivela queste unità al nemico (SK4 8.3: un "?" può essere tolto in qualsiasi momento)',
  'screen.cz.orderHint': 'Ordine permanente. {hint}',
  'screen.cz.orders': 'Ordini permanenti…',
  'screen.cz.ordersHint':
    'Come questa pila e le sue unità nascoste rispondono alle finestre "?" quando non ti viene chiesto (ASLRB A12.14, A12.32, A12.41, A10.533)',
  'screen.cz.smc': 'SMC',
  'screen.cz.overrun': 'Overrun su {who} ({mf} MF)',
  'screen.cz.overrunHint':
    "OVR di fanteria senza MF oltre quelli d'ingresso (ASLRB A4.15; Q&A su A4.15 e A12.15): qui l'OVR NTC; se fallisce, la pila viene respinta e ha finito. Se lo supera, {who} può sgattaiolare via o deve combattere; ogni altra unità reale qui deve prima essere rivelata, e poi la pila viene respinta come al solito (ASLRB A12.15)",
  'screen.cz.goBack': 'Torna indietro',
  'screen.cz.goBackHint':
    'Respinta in {hex}: gli MF vengono spesi lì e la MPh finisce; la pila perde il suo "?" (ASLRB A12.15)',
  'screen.cz.strip': 'Smascherati per togliere il "?"',
  'screen.cz.stripHint':
    'Una tua unità occultata o nascosta vede questo "?" agire entro 16 esagoni: viene mostrata per un attimo (mantenendo il suo "?") e chi muove perde il suo "?" (A12.14)',
  'screen.sniper.moveTag': 'SPOSTA CECCHINO',
  'screen.bombard.hint':
    "Clicca la mappa per scegliere l'area da bombardare: un'intera tavola, o due mezze tavole adiacenti ({count} aree). Clicca di nuovo per scorrere le aree che contengono quell'esagono.",
  'screen.bombard.hintChosen':
    "{area}: {count} esagoni, in rosso. Sei dr risparmieranno le file che indicano; ogni altro esagono subisce i suoi test. Clicca di nuovo per un'altra area che contiene quell'esagono.",
  'screen.bombard.fire': 'Bombarda {area}',
  'screen.bombard.fireNone': 'Bombarda',
  'screen.bombard.fireHint':
    "Esegui il bombardamento: sei dr risparmiano le loro file, poi ogni altro esagono dell'area subisce i suoi test (C1.81, C1.82)",
  'screen.bombard.pickFirst': "Scegli prima l'area sulla mappa",
  'screen.bombard.notInArea':
    "Quell'esagono non è in nessuna area che il bombardamento può coprire (C1.81)",
  'screen.bombard.areaBoard': 'tavola {board}',
  'screen.bombard.areaWest': 'le metà ovest delle tavole {a} e {b} (A-Q)',
  'screen.bombard.areaEast': 'le metà est delle tavole {a} e {b} (Q-GG)',
  'screen.bombard.areaHalves': 'mezze tavole {list}',
  'screen.boreSight.hint':
    'Come difensore dello scenario puoi fare Bore Sight su una Location per ogni Gun, Main Armament di veicolo, MMG, HMG e mortaio leggero ({count} qui, in ambra): scegline uno sulla mappa, poi clicca una Location verde. Un tiro lì della sua stessa crew riceve Case M -2 (ASLRB C6.4-C6.42)',
  'screen.boreSight.hintPicked':
    "{weapon}: clicca una Location verde per farvi Bore Sight (fuori dal suo esagono, nella sua LOS, entro la sua Normal Range, al massimo 16 esagoni); clicca un altro esagono ambra per un'altra arma (ASLRB C6.42)",
  'screen.boreSight.recorded':
    'Bore Sight (solo tu li vedi finché non vengono rivendicati): {list}',
  'screen.boreSight.recordItem': '{weapon} → {loc}',
  'screen.boreSight.badge': 'BS {weapon}',
  'screen.boreSight.clearTag': 'CANCELLA',
  'screen.boreSight.clearHint': "Cancella la Location di Bore Sight di quest'arma",
  'screen.boreSight.chooseGreen': "Clicca una Location verde per l'arma scelta",
  'screen.boreSight.pickWeapon': "Scegli prima un'arma: clicca un esagono ambra",
  'screen.boreSight.done': 'Bore Sight completato',
  'screen.sniper.placeTag': 'PIAZZA CECCHINO',
  'screen.sniper.reachBadge': {
    one: 'Cecchino · {count} esagono occupato dal nemico entro sei',
    other: 'Cecchino · {count} esagoni occupati dal nemico entro sei',
  },
  'screen.sniper.chooseGreenTied':
    'Scegli un esagono verde: un esagono equidistante con il TEM più basso (ASLRB A14.21)',
  'screen.sniper.chooseGreen': 'Scegli un esagono verde (ASLRB A14.2)',
  'screen.sniper.orders': 'Ordini del cecchino…',
  'screen.sniper.ordersHint':
    'Come il tuo schieramento risponde alle finestre del cecchino quando non ti viene chiesto: la rinuncia del tuo cecchino, e la rivelazione e il test del cecchino contro il cecchino nemico (ASLRB A14.2, A14.21, A14.4)',
  'screen.search.leftOutTag': 'ESCLUSO',
  'screen.search.searchTag': 'PERLUSTRA',
  'screen.search.leftOutHint': 'Escluso: clicca per perlustrarlo comunque',
  'screen.search.searchedHint':
    'Perlustrato: clicca per escluderlo (qualsiasi esagono accessibile può esserlo, anche in Open Ground o quello appena lasciato; ASLRB A12.152)',
  'screen.search.confirmHint': '{label}: ogni Location di ciascuno viene rivelata (ASLRB A12.152)',
  'screen.search.leaveOutExactly': {
    one: 'Escludi esattamente {count} esagono: il dr finale (ASLRB A12.152)',
    other: 'Escludi esattamente {count} esagoni: il dr finale (ASLRB A12.152)',
  },
  'screen.search.ownAlways': '{title} · {hex} sempre',
  'screen.search.theirChoice': '{side} sceglie gli esagoni da perlustrare · dr {dr}, {n} esclusi',
  'screen.mopUp.theirGuard': 'Resa: {side} sceglie la guardia',
  'screen.mopUp.guardTag': 'GUARDIA {unit}',
  'screen.mopUp.chooseGuard': 'Resa: scegli la guardia (ASLRB A12.153)',
  'screen.mopUp.addTag': 'AGGIUNGI',
  'screen.mopUp.addHint': "Aggiungi {unit}: dichiara anch'essa e diventa TI (ASLRB A12.153)",
  'screen.mopUp.dropTag': 'TOGLI',
  'screen.mopUp.dropHint': 'Escludi questa unità',
  'screen.mopUp.okTag': 'RASTRELLA',
  'screen.mopUp.okHint': 'Rastrella insieme: ciascuna diventa TI (ASLRB A12.153)',
  'screen.mopUp.cancelHint': 'Nessun rastrellamento',
  'screen.mopUp.outOfReach': {
    one: 'Rastrella con… · {count} Location a terra fuori portata',
    other: 'Rastrella con… · {count} Location a terra fuori portata',
  },
  'screen.mopUp.allInReach': 'Rastrella con… · ogni Location a portata',
  'screen.mopUp.group': 'Rastrella…{where}',
  'screen.mopUp.unitEntry': '{unit}: {label}',
  'screen.mopUp.groupHint': "Scegli l'MMC che dichiara (ASLRB A12.153)",
  'screen.mapHandle.cancel': 'ANNULLA',
  'screen.mapHandle.place': 'PIAZZA',
  'screen.throw.whoThrows': '{label}: chi lancia?',
  'screen.throw.noMol': 'Niente MOL: torna al Fire Group (Esc)',
  'screen.throw.noThrow': 'Nessun lancio (Esc)',
  'screen.setDc.noSetting': 'Nessuna predisposizione (Esc)',
  'screen.setDc.leaderAssists': 'DC predisposta: un leader assiste?',
  'screen.setDc.whoSets': 'DC predisposta: chi la predispone?',
  'screen.setDc.badge': 'DC predisposta',
  'screen.setDc.badgeAt': 'DC predisposta ({loc})',
  'screen.setDc.badgeHidden': '{badge} · nascosta',
  'screen.setDc.badgeDetonator': '{badge} · ▸ {detonator}',
  'screen.setDc.noDetonator': 'detonatore?',
  'screen.setDc.detonatorTag': {
    one: '{unit} · {count} esagono',
    other: '{unit} · {count} esagoni',
  },
  'screen.setDc.detonatorHint':
    '{unit} fa detonare la DC predisposta in {loc}: da 2–6 esagoni di distanza in LOS, con un NTC, in una fase di fuoco amica o in Defensive First Fire (ASLRB A23.7); annotato nel registro del tuo schieramento, invisibile al nemico',
  'screen.setDc.whoDetonates': 'DC predisposta: chi la fa detonare?',
  'screen.setDc.detonatorLine': '▸ fa detonare la DC predisposta in {hex} · {range} esagoni',
  'screen.setDc.keeps': '{unit} mantiene la detonazione della DC predisposta',
  'screen.setDc.keepsHint':
    "Annota che questo HS, e non l'altro, può far detonare la DC predisposta in {loc}: l'altro HS non potrà mai (Q&A su ASLRB A23.7)",
  'screen.setDc.toLoc': 'DC predisposta: in {loc}',
  'screen.setDc.toLocHint': 'La DC viene invece predisposta in quella Location (ASLRB A23.7)',
  'screen.setDc.chooseDetonator': 'DC predisposta: scegli il detonatore…',
  'screen.setDc.chooseDetonatorHint':
    "Poi clicca la maniglia sull'unità che la fa detonare (ASLRB A23.7)",
  'screen.setDc.inTheOpen': 'DC predisposta: schiera allo scoperto',
  'screen.setDc.hidden': 'DC predisposta: schiera nascosta',
  'screen.setDc.inTheOpenHint': "Il nemico la vede fin dall'inizio (ASLRB A23.7)",
  'screen.setDc.hiddenHint':
    'Nessun altro la vede finché non viene perlustrata o fatta detonare (ASLRB A23.72, A12.3)',
  'screen.setDc.takeBack': 'DC predisposta: riprendi',
  'screen.ca.turret': 'Arco di tiro della torretta',
  'screen.ca.vehicle': 'Arco di tiro del veicolo',
  'screen.ca.gun': 'Arco di tiro',
  'screen.ca.spine': '{what} {spine}',
  'screen.ca.ringNote': '{what} {spine} · {note}',
  'screen.ca.ringAsNow': '{what} {spine} (attuale)',
  'screen.ca.ringNoteThen': '{what} {spine} · {note} · poi la torretta',
  'screen.ca.ringAsNowThen': '{what} {spine} (attuale) · poi la torretta',
  'screen.commissar.onConfirm': '★ {change} commissario alla conferma',
  'screen.oba.pending': "✸ {mission}: cade all'inizio dell'AFPh",
  'screen.oba.drifted': '✸ bersaglio di {mission} · deviato di {distance}',
  'screen.oba.onTarget': '✸ bersaglio di {mission} · sul bersaglio',
  'screen.lane.chip': '{fp} FP in {hex}',
  'screen.lane.chipsGaps': '{chips}; niente in {gaps}',
  'screen.lane.placeHint': 'Piazza la Fire Lane {lane} qui: {fp} (ASLRB A9.22)',
  'screen.lane.leftGlyph': 'S',
  'screen.lane.rightGlyph': 'D',
  'screen.lane.leftTag': 'SINISTRA',
  'screen.lane.rightTag': 'DESTRA',
  'screen.lane.leftHint': "Gli esagoni sul lato sinistro dell'Alternate Hex Grain (ASLRB A9.221)",
  'screen.lane.rightHint': "Gli esagoni sul lato destro dell'Alternate Hex Grain (ASLRB A9.221)",
  'screen.lane.fieldOfFire': 'Campo di tiro di {mg} (A9.21)',
  'screen.latw.desperation': 'Backblast: 1 FP su tutti qui',
  'screen.rcl.backblastZone': 'Backblast Zone: unità amiche TI (C12.3)',
  'screen.moveBadge.bypass': '{badge} · BYPASS',
  'screen.moveBadge.assault': '{badge} · ASSAULT MOVEMENT',
  'screen.moveBadge.road': '{badge} +1 strada',
  'screen.moveBadge.smokeTried': '{badge} · Smoke tentato',
  'screen.moveBadge.smokeTriedSome': '{badge} · Smoke tentato {tried}/{of}',
  'screen.ccWithdraw.tag': 'L{level}',
  'screen.ccWithdraw.tagCx': 'L{level} · CX',
  'screen.ccWithdraw.hint': 'Ripiega al livello {level} di {hex} (ASLRB A11.21)',
  'screen.ccWithdraw.hintCx': 'Ripiega al livello {level} di {hex} (diventa CX) (ASLRB A11.21)',
  'screen.surrender.badge': 'resa · ruota: rifiuta',
  'screen.surrender.badgeMany': 'rese · ruota: rifiuta',
  'screen.surrender.takePrisoner': 'fai prigioniero · spazio {room} US#',
  'screen.surrender.noRoom': 'nessuno spazio',
  'screen.routMap.levelTag': 'L{level} · {mf} MF',
  'screen.routMap.levelHint':
    'Designa il livello {level} di {hex} come destinazione: {mf} MF (ASLRB A10.51)',
  'screen.routMap.interdiction': '⚠ Interdiction possibile',
  'screen.routMap.destination': 'destinazione',
  'screen.routMap.destinationLevel': 'destinazione · livello {level}',
  'screen.routMap.endViaMines': 'fine rotta · via campo minato (facoltativo)',
  'screen.routMap.end': 'fine rotta',
  'screen.routMap.upTag': 'SU · L{level}',
  'screen.routMap.downTag': 'GIÙ · L{level}',
  'screen.routMap.downGround': 'GIÙ',
  'screen.routMap.up': 'Su per le scale di {hex} (ASLRB B23.4)',
  'screen.routMap.down': 'Giù per le scale di {hex} (ASLRB B23.4)',
  'screen.routMap.upCrawl':
    'Su per le scale di {hex} (ASLRB B23.4): un Low Crawl di una Location (A10.52)',
  'screen.routMap.downCrawl':
    'Giù per le scale di {hex} (ASLRB B23.4): un Low Crawl di una Location (A10.52)',
  'screen.smoke.wp': 'WP',
  'screen.smoke.smoke': 'Smoke',
  'screen.smoke.wpGlyph': 'W',
  'screen.smoke.smokeGlyph': 'S',
  'screen.smoke.plannedHint': '{unit} lancia {kind} in {loc}: clicca per annullare il lancio',
  'screen.smoke.throwerTag': '{unit} {kind} ≤ {need}',
  'screen.smoke.throwerNext':
    '{unit}: {kind} esponente {exponent}, dr ≤ {need}: lancia per prossimo; clicca un esagono ambra',
  'screen.smoke.throwerHint':
    '{unit}: {kind} esponente {exponent}, dr ≤ {need}: clicca per farlo lanciare per prossimo',
  'screen.smoke.throwTag': 'LANCIA · {mf} MF',
  'screen.smoke.throwHint':
    "Lanciali insieme per {mf} MF dell'intera pila; il difensore può poi sparare su di essa (ASLRB A4.2, A8.1). Esc annulla il piano",
  'screen.smoke.noWpThrower': 'Nessuna unità della pila può lanciare WP',
  'screen.smoke.noSmokeThrower': 'Nessuna unità della pila può lanciare Smoke',
  'screen.smoke.wheelTitle': '{kind} da {unit} in {hex}',
  'screen.smoke.intoLoc': '{kind} in {loc} · {mf} MF',
  'screen.smoke.intoLocUp': '{kind} in {loc} · {mf} MF · sopra',
  'screen.smoke.places': 'un dr ≤ {need} la piazza',
  'screen.smoke.placesUp':
    'un dr ≤ {need} la piazza; poi un dr successivo di 1–3 la mette lassù, 4–6 nella Location della pila stessa (ASLRB A24.1)',
  'screen.smoke.reach':
    "Le granate {kind} vanno solo nell'esagono della pila o in quello adiacente (SK1 3.3)",
  'screen.dash.dashing': 'Dash → {hex}',
  'screen.dash.to': 'Dash verso {hex}',
  'screen.dash.clickRoad':
    "Clicca l'esagono di strada per attraversare verso {hex}, un angolo numerato per un Dash in Bypass, o un altro esagono ambra oltre la strada (ASLRB A4.63)",
  'screen.dash.clickAmber':
    'Clicca un esagono ambra oltre la strada per fare Dash lì (ASLRB A4.63)',
  'screen.dash.bypassText':
    'Dash in Bypass di {road} lungo {along}, attraversando la strada, verso {to} · {mf} MF',
  'screen.dash.bypassTag': '{n} · Bypass {mf} MF',
  'screen.dash.bypassHint':
    "{text}. Nella Location di strada a quell'angolo: il First Fire contro di essa è Area Fire (Case J per l'artiglieria), niente TEM dell'ostacolo (ASLRB A4.63, A4.34)",
  'screen.ovr.placeSmc':
    "Mettilo in uno degli esagoni ambra: una Location accessibile adiacente libera da tue unità, non un campo minato, reticolato o Open Ground finché ne resta un'altra (ASLRB A4.151)",
  'screen.ovr.none': 'Nessun OVR di fanteria lì',
  'screen.hw.clickHelp':
    "Clicca un esagono nemico per il bersaglio, uno dei tuoi esagoni per selezionarne le unità, o una pedina HW Direction per l'Hex Grain",
  'screen.hw.severalLocations':
    "Diverse Location lì: scegline una sulla ruota (clic destro sull'esagono)",
  'screen.hw.cancelDraft': "Annulla l'ondata umana",
  'screen.hw.cancelDraftHint': 'Metti da parte la bozza: non viene dichiarato nulla',
  'screen.hw.openBy': '{label} ({leader})',
  'screen.banzai.clickHelp':
    'Clicca un esagono nemico per il bersaglio, o uno dei tuoi esagoni per selezionarne le unità',
  'screen.dcWheel.title': 'DC su {hex}',
  'screen.dcWheel.dmCa': '+{dm} CA',
  'screen.dcWheel.dmNca': '+{dm} NCA',
  'screen.dcWheel.pillbox': 'DC sulla casamatta in {hex} ({dm}, {mf} MF)',
  'screen.dcWheel.pillboxHintCa':
    "Piazzata contro la casamatta: ne attacca il contenuto nell'AFPh con la modifica di difesa del CA, e un KIA originale (il suo numero +2) almeno pari la elimina (ASLRB B30.31, B30.92)",
  'screen.dcWheel.pillboxHintNca':
    "Piazzata contro la casamatta: ne attacca il contenuto nell'AFPh con la modifica di difesa del NCA, e un KIA originale (il suo numero +2) almeno pari la elimina (ASLRB B30.31, B30.92)",
  'screen.dcWheel.intoLoc': 'DC in {loc}',
  'screen.dcWheel.onHill': 'DC su {hex} (la collina)',
  'screen.dcWheel.onLoc': 'DC su {hex} ({loc})',
  'screen.dcWheel.locHint':
    "Piazza la DC in quella Location: attacca tutto ciò che vi si trova nell'Advancing Fire Phase",
  'screen.dcWheel.onHexMf': 'DC su {hex} · {mf} MF',
  'screen.dcWheel.placeHint':
    "Piazza la DC nella Location: attacca tutto ciò che vi si trova nell'Advancing Fire Phase (30 FP)",
  'screen.dcWheel.placeHintFortified':
    "Piazza la DC nella Location: attacca tutto ciò che vi si trova nell'Advancing Fire Phase (30 FP, il TEM fortificato)",
  'screen.dcWheel.breach': 'Breccia {hex}/{from} · 1 MF',
  'screen.dcWheel.breachHintKnown':
    "Piazza la DC contro il lato d'esagono: nell'AFPh un NMC o meglio apre una breccia e lo stesso DR attacca le unità all'interno come Area Fire; poi la fanteria può entrare attraverso di essa (ASLRB B23.9221)",
  'screen.dcWheel.breachHint':
    "Piazza la DC contro il lato d'esagono, senza sapere se la Location è fortificata: nell'AFPh il DR prende il TEM fortificato; un NMC o meglio apre una breccia in una Location fortificata e la rivela, o rivela che non è fortificata; lo stesso DR attacca le unità all'interno come Area Fire (ASLRB B23.9221)",
  'screen.moveWheel.into': 'In {hex}',
  'screen.moveWheel.bunker': 'Lungo la trincea nel bunker ({mf} MF)',
  'screen.moveWheel.bunkerHint':
    'Come se il bunker fosse una trincea: un MF, niente FFNAM, FFMO o tiro al volo (ASLRB B30.8, B27.54)',
  'screen.moveWheel.intoMf': 'In {hex} ({mf} MF)',
  'screen.moveWheel.groundHint': "Sul terreno dell'esagono, fuori dalla casamatta",
  'screen.moveWheel.minimumMoveHint':
    "Un esagono come intera MPh, a qualsiasi costo; conta l'intero costo come speso (ASLRB A4.134)",
  'screen.advance.into': 'Avanza in {hex}',
  'screen.advance.onTop': 'Sopra {name}',
  'screen.advance.beneath': 'Avanza sotto {name}',
  'screen.advance.beneathHint':
    'Subito sotto, anche se occupato dal nemico: la capacità è per schieramento (ASLRB B27.44, A4.7)',
  'screen.woodsEntry.noBog': 'nessun Bog Check (una pila di esche)',
  'screen.woodsEntry.bog': 'Bog Check DRM {drm}',
  'screen.woodsEntry.half': 'Entra con metà MP ({mp} MP)',
  'screen.woodsEntry.halfHint': '{bog}; ne restano {left} MP dopo ({rule})',
  'screen.woodsEntry.all': 'Entra con tutti gli MP ({mp} MP)',
  'screen.woodsEntry.allHint':
    '{bog}; usa tutti gli MP che gli restano, e può ancora fermarsi ({rule})',
  'screen.pushWheel.title': 'Spingi in {hex}',
  'screen.pushWheel.push': 'Spingi {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.lowAmmo':
    'Metti munizioni scarse su {gun}, poi spingi {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.road': 'lungo la strada ',
  'screen.pushWheel.woods': 'nel bosco ',
  'screen.pushWheel.pushHint': 'Effettua il DR di Manhandling per questo esagono.',
  'screen.pushWheel.lowAmmoHint':
    'Una pedina di munizioni scarse va sul Gun prima del DR: -2 a questo e a ogni successivo DR di Manhandling, e il suo B# diventa un X# con un nuovo B# inferiore di uno (ASLRB C10.3, D3.71).',
  'screen.roadOrWoods.road': 'Lungo la strada ({mf} MF)',
  'screen.roadOrWoods.orchardRoadHint':
    'Mantiene il bonus stradale. Contro il Defensive First Fire: -1 FFMO da un tiratore la cui LOS resta sulla strada in questo esagono ({rule} Orchard-Road)',
  'screen.roadOrWoods.orchard': 'Nel frutteto ({mf} MF)',
  'screen.roadOrWoods.orchardHint':
    'Non è Open Ground: niente FFMO; rinuncia al bonus stradale (SK4 1.1.1 Roads, ASLRB B3.43)',
  'screen.roadOrWoods.roadRoutHint':
    "Esposto a Interdiction qui, a meno che il nemico veda l'esagono attraverso i suoi alberi ({rule})",
  'screen.roadOrWoods.roadHint':
    "Mantiene il bonus stradale. Contro il Defensive First Fire: niente TEM del bosco e -1 FFMO, a meno che il tiratore veda l'esagono attraverso i suoi alberi ({rule})",
  'screen.roadOrWoods.woods': 'Nel bosco ({mf} MF)',
  'screen.roadOrWoods.woodsRoutHint': 'Non esposto a Interdiction qui ({rule})',
  'screen.roadOrWoods.woodsHint':
    '+1 TEM del bosco contro il Defensive First Fire; rinuncia al bonus stradale ({rule})',
  'screen.firstFire.wireExit':
    'Unità nemiche hanno effettuato il dr di uscita dal reticolato in {where}: {drs} (ASLRB B26.4).',
  'screen.firstFire.mines':
    'Unità nemiche in movimento in {where} sono sopravvissute a un attacco di campo minato {attacks}.',
  'screen.firstFire.mineLeaving': 'lasciando {hex}',
  'screen.firstFire.mineEntering': 'entrando in {hex}',
  'screen.firstFire.minesJoin': ' e ',
  'screen.firstFire.roadblock':
    'Unità nemiche stanno attraversando il blocco stradale {roadblock} entrando in {where} (+1 MF; +2 TEM del muro contro un tiratore senza Wall Advantage su di esso, ASLRB B29.3, B9.31).',
  'screen.firstFire.goingBeneath':
    'Unità nemiche stanno entrando sotto {name} in {where} (+2 TEM e niente FFMO una volta lì, ASLRB B27.3, B27.42).',
  'screen.firstFire.climbingOut':
    'Unità nemiche stanno uscendo da {name} in {where} (nessun TEM sopra; FFMO in Open Ground, ASLRB B27.42).',
  'screen.firstFire.moving': 'Unità nemiche in movimento in {where}.',
  'screen.firstFire.movingBeneath':
    'Unità nemiche in movimento in {where} sotto {name} (+2 TEM, niente FFMO).',
  'screen.firstFire.unitsMoving': {
    one: 'Movimento nemico in {where}: {units}.',
    other: 'Movimento nemico in {where}: {units}.',
  },
  'screen.firstFire.unitsMovingBeneath': {
    one: 'Movimento nemico in {where} sotto {name} (+2 TEM, niente FFMO): {units}.',
    other: 'Movimento nemico in {where} sotto {name} (+2 TEM, niente FFMO): {units}.',
  },
  'screen.firstFire.concealedUnits': {
    one: "un'unità occultata",
    other: '{count} unità occultate',
  },
  'screen.firstFire.hwOver':
    'Impulso di ondata umana concluso: puoi sparare alle unità della HW in ogni Location in cui si trovano (ASLRB D14.32), una alla volta: un TPBF obbligatorio dove sono entrate nella tua Location viene prima di ogni altro (A8.312), il resto in qualsiasi ordine. Ora {hex}. Passa quando hai finito qui.',
  'screen.firstFire.hwOverOthers':
    "Impulso di ondata umana concluso: puoi sparare alle unità della HW in ogni Location in cui si trovano (ASLRB D14.32), una alla volta: un TPBF obbligatorio dove sono entrate nella tua Location viene prima di ogni altro (A8.312), il resto in qualsiasi ordine. Ora {hex}; per sparare prima a {hexes}, clic destro su quell'esagono. Passa quando hai finito qui.",
  'screen.firstFire.banzaiOver':
    'Impulso Banzai concluso: puoi sparare a qualsiasi unità Banzai (SK4 8.1.8.6), un esagono alla volta. Ora {hex}. Passa quando hai finito qui.',
  'screen.firstFire.banzaiOverOthers':
    "Impulso Banzai concluso: puoi sparare a qualsiasi unità Banzai (SK4 8.1.8.6), un esagono alla volta. Ora {hex}; per sparare prima a {hexes}, dichiara i tuoi tiratori e clic destro su quell'esagono. Passa quando hai finito qui.",
  'screen.firstFire.ending':
    "Unità nemiche si sono fermate in {hex} con movimento residuo: ultima occasione per sparargli lì prima che muova un'altra unità (SK1 3.3.1). Seleziona i tuoi tiratori (shift-clic sugli esagoni, spunta le unità), poi clic destro sulla pila (o tieni premuto su di essa): {fire} Oppure passa.",
  'screen.firstFire.select':
    'Seleziona i tuoi tiratori (shift-clic sugli esagoni, spunta le unità), poi clic destro sulla pila in movimento (o tieni premuto su di essa): {fire} Oppure passa e lasciali proseguire.',
  'screen.firstFire.fire': 'Fuoco!',
  'screen.firstFire.motionHint':
    'Oppure un veicolo può tentare la Motion invece di sparare (SK4 3.3.2.1): un dr ≤ agli MP spesi da chi muove nella sua LOS lo mette in Motion e gli permette di cambiare orientamento.',
  'screen.firstFire.motionAttempt': 'Tentativo di Motion: {vehicle} {arrow} dr ≤ {mp}',
  'screen.firstFire.rofChoice':
    "{weapons} ha mantenuto il ROF: spara di nuovo (resta senza segnalino), o rinuncia al ROF per lasciare invece la Residual FP dell'attacco in {hex} (SK1 3.3.1). Passare lo mantiene.",
  'screen.list.and': '{list} e {last}',
  'screen.beneath.enter': 'Entra in {hex}',
  'screen.beneath.enterMf': 'Entra in {hex} ({mf} MF)',
  'screen.beneath.onTopHint': 'Sopra {name}: First Fire e FFMO come di consueto',
  'screen.beneath.alongTrench': 'Lungo la trincea fino a {hex} ({mf} MF)',
  'screen.beneath.goBeneath': 'Entra e vai sotto {name} ({mf} MF)',
  'screen.beneath.alongTrenchHint':
    'Trincee collegate: un MF qualunque sia il terreno, sempre al coperto, niente FFNAM, FFMO o tiro al volo (ASLRB B27.54)',
  'screen.beneath.goBeneathHint':
    "Una sola spesa: nessun First Fire nel frattempo, +2 TEM e niente FFMO una volta sotto; Residual FP e tiro al volo colpiscono comunque all'ingresso (ASLRB B27.4)",
  'screen.minefield.enter': 'Entra in {hex} (attacco del campo minato)',
  'screen.minefield.enterMf': 'Entra in {hex} (attacco del campo minato) · {cost} MF',
  'screen.minefield.enterMp': 'Entra in {hex} (attacco del campo minato) · {cost} MP',
  'screen.minefield.enterHint':
    "Il campo minato attacca la pila all'ingresso, e di nuovo quando esce (ASLRB B28.41)",
  'screen.minefield.tb': 'Entra lungo il TB (2× MF, nessun attacco, −1 al First Fire)',
  'screen.minefield.tbCost': 'Entra lungo il TB (2× MF, nessun attacco, −1 al First Fire) · {cost}',
  'screen.minefield.tbVehicle': 'Entra lungo il TB (2× MP, nessun attacco)',
  'screen.minefield.tbVehicleCost': 'Entra lungo il TB (2× MP, nessun attacco) · {cost}',
  'screen.minefield.tbHint':
    "Il doppio del costo normale attraverso un lato d'esagono di Trail Break, senza attacco del campo minato (ASLRB B28.61, B13.4212)",
  'screen.minefield.clear': 'Entra e sgombera (tutti gli MF, TI, TB parziale)',
  'screen.minefield.notFromHere': 'Non da qui',
  'screen.minefield.tbToward': 'TB in uscita verso {hex}',
  'screen.minefield.tbTowardSide': "TB in uscita verso il lato d'esagono {side}",
  'screen.minefield.tbTowardHint':
    "Se sgomberato, un Trail Break dal lato d'esagono verso {hex} fino a questo",
  'screen.minefield.clearHint':
    'Senza attacco: tutti gli MF spesi per entrare, TI; un DR finale ≤ 2 alla fine della CCPh piazza il TB (ASLRB B24.74)',
  'screen.routWheel.into': 'Rotta in {hex}',
  'screen.routWheel.groundHint':
    "Sul terreno dell'esagono, fuori dalla casamatta: esposto a Interdiction secondo il suo terreno",
  'screen.routWheel.beneath': 'Rotta sotto {name} (+{mf} MF)',
  'screen.routWheel.beneathHint':
    "Gli MF extra pagati all'ingresso: nessuna Interdiction in questo esagono (ASLRB B27.41)",
  'screen.routWheel.pillbox': 'Rotta nella casamatta (+{mf} MF, nessuna Interdiction qui)',
  'screen.routWheel.pillboxHint':
    "Un edificio ai fini della rotta: l'esagono e la casamatta in una sola spesa, quindi nessuna Interdiction in questo esagono; i suoi MF non contano per l'edificio più vicino (ASLRB B30.5, B30.41, A10.531)",
  'screen.routWheel.onTopHint':
    "Attraverso l'esagono sopra {name}: esposto a Interdiction secondo il suo terreno",
  'screen.routWheel.intoLoc': 'Rotta in {loc}',
  'screen.routWheel.connectionHint':
    'La sua unica azione in questa fase: la rotta finisce lì (S70 SSR 2)',
  'screen.routWheel.caveHint': 'Nella Location di grotta (S70 SSR 2)',
  'screen.routWheel.outOfPillbox': 'Rotta fuori dalla casamatta · 1 MF',
  'screen.routWheel.intoPillbox': 'Rotta nella casamatta · 1 MF',
  'screen.routWheel.outOfPillboxHint': "Sul terreno dell'esagono, poi oltre (ASLRB B30.4)",
  'screen.routWheel.intoPillboxHint':
    "Un edificio ai fini di rotta e raduno: un'unità demoralizzata all'interno non è mai costretta ad andare in rotta (ASLRB B30.5)",
  'screen.routWheel.stairsUp': 'Su per le scale al livello {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDown': 'Giù per le scale al livello {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDownGround': 'Giù per le scale · {mf} MF (B23.4)',
  'screen.routWheel.stairsHint':
    "Un passo di rotta verso un'altra Location di questo esagono (ASLRB A10.51: la rotta è per Location; B23.4: le scale)",
  'screen.routWheel.stopHere': 'Fermati qui',
  'screen.routWheel.stopHereHint': 'Termina la rotta in questo esagono di edificio o bosco',
  'screen.routWheel.endHere': 'Termina la rotta qui',
  'screen.routWheel.endHereHint':
    'Ridotta a HS dal campo minato: può continuare la rotta o terminarla qui (ASLRB B28.413)',
  'screen.routWheel.wire': 'dr di uscita dal reticolato (passare sotto il reticolato)',
  'screen.routWheel.wireHint':
    'Un dado: tanti MF di rotta per passare sotto; se supera gli MF rimasti, resta bloccata sopra (ASLRB B26.41)',
  'screen.routWheel.intoHint': 'La rotta prosegue in questo esagono',
  'screen.routWheel.routOn': 'Prosegui la rotta… clicca un esagono ambra',
  'screen.routWheel.notReachedEnds':
    'Non ha raggiunto un esagono di edificio o bosco in cui può terminare ({ends}, segnati ROUT END): gli esagoni ambra sono dove può andare dopo',
  'screen.routWheel.notReached':
    'Non ha raggiunto un esagono di edificio o bosco in cui può terminare (segnati ROUT END): gli esagoni ambra sono dove può andare dopo',
  'screen.routWheel.rout': 'Rotta di {unit}',
  'screen.routWheel.stay': 'Resta qui',
  'screen.routWheel.mustRout': 'Deve andare in rotta: {reason}',
  'screen.routWheel.inPillbox':
    'Non costretta alla rotta: dentro una casamatta (ASLRB B30.5); può comunque ricevere un DM',
  'screen.routWheel.noRout': 'Non va in rotta',
  'screen.routWheel.noHex': 'Nessun esagono verso cui andare in rotta',
  'screen.routWheel.noHexHint': 'Nessuna rotta legale in questa fase',
  'screen.routWheel.alone': 'Rotta da sola… clicca un esagono',
  'screen.routWheel.clickHex': 'Rotta… clicca un esagono',
  'screen.routWheel.clickHexHint':
    'Selezionala; gli esagoni ambra sono dove può andare, cliccane uno',
  'screen.routWheel.withLeader': 'Rotta con {leader}… clicca un esagono',
  'screen.routWheel.withLeaderHint':
    'Il leader va in rotta con lei: il suo DRM aiuta il test di morale per Interdiction, ma muore se fallisce',
  'screen.routWheel.withLeaderWoundedHint':
    'Il leader va in rotta con lei: il suo DRM aiuta il test di morale per Interdiction, ma muore se fallisce; è ferito, quindi i due vanno in rotta solo fin dove arrivano i suoi tre MF (SK1 3.6)',
  'screen.routWheel.withLeaderShortHint':
    'Il leader va in rotta con lei: il suo DRM aiuta il test di morale per Interdiction, ma muore se fallisce; la sua SW (o una ferita) gli costa MF, e i due vanno in rotta solo fin dove arrivano i suoi MF (ASLRB A10.711, A4.42, A17.2)',
  'screen.routWheel.withLeaderBarred': 'Rotta con {leader}',
  'screen.routWheel.mustRoutUnit': '{unit} (deve andare in rotta)',
  'screen.routWheel.cannotRout': 'Non può andare in rotta: {why}',
  'screen.routWheel.mayRout': 'Può andare in rotta o restare',
  'screen.routWheel.lowCrawl': 'Low Crawl',
  'screen.routWheel.lowCrawlHint': 'Il clic per la rotta usa il Low Crawl',
  'screen.routWheel.select': 'Seleziona per la rotta',
  'screen.routWheel.selectHint':
    'Seleziona qui la prima unità demoralizzata e un leader che vada con lei (SK1 3.6: le unità vanno in rotta una alla volta)',
  'screen.loc.cave': 'la grotta in {hex}',
  'screen.loc.connection': 'la Connection Location',
  'screen.loc.pillbox': 'la casamatta',
  'screen.loc.level': 'livello {level}',
  'screen.loc.outsidePillbox': 'fuori dalla casamatta',
  'screen.loc.ground': 'il livello del suolo',
  'screen.preview.hint': 'Mostra prima nel pannello FP, colonna e DRM',
  'screen.preview.attack': 'Anteprima attacco',
  'screen.preview.attackAt': 'Anteprima attacco · {label}',
  'screen.preview.pillbox': 'Casamatta',
  'screen.preview.pillboxUnknown': 'Casamatta (contenuto ignoto)',
  'screen.preview.pillboxNames': 'Casamatta: {names}',
  'screen.preview.outsideNames': 'Fuori dalla casamatta: {names}',
  'screen.preview.locNames': '{loc}: {names}',
  'screen.preview.pillboxOnly': 'Colpisce solo la casamatta (ASLRB B30.34). {hint}',
  'screen.preview.outsideOnly':
    'Colpisce solo le unità fuori dalla casamatta (ASLRB B30.34). {hint}',
  'screen.preview.sprayLoc': '{hex}: {fp} FP → colonna {column} · DRM {drm}',
  'screen.preview.headline': '{fp} FP → colonna {column} · DRM {drm}',
  'screen.preview.residualOnly': 'nessuna unità in movimento qui: solo Residual FP (A9.52)',
  'screen.connection.moveThese': 'Fai uscire queste {n}…',
  'screen.connection.moveUnit': 'Fai uscire {unit}…',
  'screen.connection.into': 'In {loc} · tutti gli MF',
  'screen.connection.intoHint': 'Riemergono occultate (S70 SSR 2)',
  'screen.connection.advance': 'Avanza in {loc}',
  'screen.connection.rout': 'Rotta di {unit} in {loc}',
  'screen.connection.setUpHere': 'Schiera {unit} qui',
  'screen.connection.setUpGroup': 'Schiera {n} unità qui',
  'screen.move.end': 'Fine movimento',
  'screen.move.cancel': 'Annulla movimento',
  'screen.move.cancelHint':
    'Nessun MF ancora speso: possono ancora muovere più avanti in questa fase',
  'screen.scenarioChoice.fallback': 'scelta dello scenario',
  'screen.scenarioChoice.resolveFirst': 'Risolvi prima {rule}',
  'screen.scenarioChoice.resolveHint':
    'Scegli “Tira il dr” o “Non in questo turno” nel pannello degli ordini prima di proseguire la fase.',
  'screen.wheel.selectStack': 'Seleziona pila',
  'screen.wheel.selectStackHint': 'Seleziona tutte le unità qui',
  'screen.gun.turnAndFire': 'Ruota la torretta e spara a questo esagono',
  'screen.gun.fireHere': 'Spara a questo esagono',
  'screen.gun.turnAndFireHint':
    "Il bersaglio è fuori dall'arco di tiro della torretta: prima ruota la torretta (DRM al To Hit)",
  'screen.gun.fireHereHint': 'Tira il To Hit contro questo esagono',
  'screen.gun.preview': 'Anteprima tiro',
  'screen.gun.previewHint': 'Mostra prima nel pannello il numero To Hit e i DRM',
  'screen.gun.cancel': 'Annulla tiro',
  'screen.bff.fireMgs': 'Spara con le MG a questo esagono',
  'screen.bff.fireMgsHint':
    'Metà FP nella MPh, un quarto finché non è fermo; ogni MG il cui arco non copre il bersaglio resta muta (SK4 3.3.2.2, 7.8)',
  'screen.bff.cancel': 'Annulla fuoco MG',
  'screen.bff.group': 'Bounding First Fire…',
  'screen.bff.groupHint':
    'Spara muovendo: il MA a +{from} fino a +{to} secondo gli MP spesi nella LOS del bersaglio (fermati prima o il dado più basso conta doppio); le MG a metà FP, un quarto finché non è fermo',
  'screen.bff.mgsHint':
    "Metà FP nella MPh (un quarto finché non è fermo); poi clicca l'esagono bersaglio. Sparare con le MG fa rinunciare all'Advancing Fire Phase.",
  'screen.bff.mgsHintMany':
    "Metà FP nella MPh (un quarto finché non è fermo); poi clicca l'esagono bersaglio. Sparare con le MG fa rinunciare all'Advancing Fire Phase. Ogni MG il cui arco non copre il bersaglio resta muta.",
  'screen.bff.mgs': 'MG ({mgs})…',
  'screen.bff.mgOnly': 'Solo {mg}…',
  'screen.setupLevel.cave': 'Schiera nella grotta',
  'screen.setupLevel.pillbox': {
    one: 'Schiera nella casamatta (spazio per {count} squad)',
    other: 'Schiera nella casamatta (spazio per {count} squad)',
  },
  'screen.setupLevel.level': 'Schiera al livello {level}',
  'screen.setupLevel.hill': 'Schiera sulla collina',
  'screen.setupLevel.outsidePillbox': 'Schiera fuori dalla casamatta',
  'screen.setupLevel.ground': 'Schiera al livello del suolo',
  'screen.setupLevel.hint':
    '{who} {where}; spunta le unità nella scheda della pila per spostarne solo alcune',
  'screen.setupLevel.pickedHint': '{who} {where}. Cambia solo questo esagono. Poi tutte le pedine vengono deselezionate.',
  'screen.setupLevel.theseUnits': 'Queste {n} unità',
  'screen.setupLevel.inCave':
    'nella Location di grotta, sotto la pedina della grotta (+2 TEM; S70 SSR 2)',
  'screen.setupLevel.inPillbox': 'dentro la casamatta, una Location a sé (ASLRB B30.1, B30.111)',
  'screen.setup.concealLevel': '{label}: livello {level}',
  'screen.setup.concealGround': '{label}: livello del suolo',
  'screen.setupLevel.onLevel':
    "al livello {level} dell'edificio (pedina di livello, ASLRB B23.421)",
  'screen.setupLevel.onGround': 'al livello del suolo',
  'screen.setupHide.ssr': 'SSR',
  'screen.setupHide.fieldPhone': 'ASLRB C1.23: un telefono da campo e il suo osservatore',
  'screen.setupHide.showUnit':
    "Mostra {unit} e le sue armi: le unità nascoste vengono messe sulla mappa quando sparano o muovono o un'unità nemica entra o tenta di entrare nell'esagono ({rule})",
  'screen.setupHide.hideUnit':
    "Nascondi {unit} e le sue armi: le unità nascoste vengono messe sulla mappa quando sparano o muovono o un'unità nemica entra o tenta di entrare nell'esagono ({rule})",
  'screen.setupHide.showStack':
    "Mostra questa pila e le sue armi: le unità nascoste vengono messe sulla mappa quando sparano o muovono o un'unità nemica entra o tenta di entrare nell'esagono ({rule})",
  'screen.setupHide.hideStack':
    "Nascondi questa pila e le sue armi: le unità nascoste vengono messe sulla mappa quando sparano o muovono o un'unità nemica entra o tenta di entrare nell'esagono ({rule})",
  'screen.setupHide.gunHip':
    '{hint}; un Gun si nasconde in HIP con la sua crew (SK4 6.4), fuori dalla quota',
  'screen.setupHide.gunHipFull':
    '{hint}; un Gun in postazione si nasconde in HIP con la crew che lo serve (ASLRB A12.34), fuori dalla quota',
  'screen.setupHide.quota': {
    one: '{hint}; {se} su {count} equivalente squad nascosto finora',
    other: '{hint}; {se} su {count} equivalenti squad nascosti finora',
  },
  'screen.fortSetup.inTheOpen': '{name}: schiera allo scoperto',
  'screen.fortSetup.hidden': '{name}: schiera nascosto',
  'screen.fortSetup.knownMinesHint':
    'Un campo minato noto o fittizio è posato sulla mappa (ASLRB B28.45, B28.47)',
  'screen.fortSetup.minesHint':
    'Un campo minato è annotato, mai sulla mappa finché non attacca (ASLRB B28.1)',
  'screen.fortSetup.inTheOpenHint': 'Posalo sulla mappa, visibile a tutti',
  'screen.fortSetup.hiddenHint':
    "Nascosto finché un'unità nemica in Good Order non ha LOS verso di esso entro 16 esagoni (a qualsiasi distanza fuori da Concealment Terrain), un'unità al suo interno perde l'occultamento, o se ne rivendica il TEM (ASLRB A12.33)",
  'screen.fortSetup.roadblockSide': "Blocco stradale: scegli il lato d'esagono…",
  'screen.fortSetup.roadblockSideHint':
    "Il lato d'esagono di strada che ostruisce: scegline uno sulla mappa (ASLRB B29.1)",
  'screen.fortSetup.pillboxFace': 'Casamatta: orienta verso…',
  'screen.fortSetup.pillboxFaceHint':
    "Arco di tiro: {arc} · scegli un vertice d'esagono sulla mappa (ASLRB B30.1)",
  'screen.fortSetup.pillboxFaceHintNone':
    "Arco di tiro: ancora nessuno · scegli un vertice d'esagono sulla mappa (ASLRB B30.1)",
  'screen.fortSetup.takeBack': 'Riprendi {name}',
  'screen.fortSetup.takeBackHint': 'Torna nel vassoio',
  'screen.setupBeneath.onTopWire': 'Schiera sopra il reticolato',
  'screen.setupBeneath.onTop': 'Schiera sopra {name}',
  'screen.setupBeneath.beneathWire': 'Schiera sotto il reticolato',
  'screen.setupBeneath.inFoxhole': {
    one: 'Schiera nella buca (spazio per {count} squad)',
    other: 'Schiera nella buca (spazio per {count} squad)',
  },
  'screen.setupBeneath.beneath': 'Schiera sotto {name}',
  'screen.setupBeneath.whereOnTopWire': "sopra la pedina, all'esterno (ASLRB B26.4)",
  'screen.setupBeneath.whereBeneathWire': 'sotto il reticolato (ASLRB B26.4)',
  'screen.setupBeneath.whereOnTopFoxhole': "sopra la pedina, all'esterno (ASLRB B27.1, B27.12)",
  'screen.setupBeneath.whereInFoxhole': {
    one: 'nella buca (spazio per {count} squad) (ASLRB B27.1, B27.12)',
    other: 'nella buca (spazio per {count} squad) (ASLRB B27.1, B27.12)',
  },
  'screen.setupBeneath.whereOnTopTrench': "sopra la pedina, all'esterno (ASLRB B27.51)",
  'screen.setupBeneath.whereBeneath': 'sotto {name} (ASLRB B27.51)',
  'screen.setupBeneath.vehicleOnTop': '{vehicle}: sopra {name}',
  'screen.setupBeneath.vehicleBeneath': '{vehicle}: sotto {name}',
  'screen.setupBeneath.vehicleOnTopHint':
    'Di nuovo sopra: può muovere, ma un veicolo cingolato effettua un Bog Check se cambia VCA in un esagono di trincea (ASLRB B27.55)',
  'screen.setupBeneath.vehicleBeneathHint':
    'Sotto {name}: in scafo defilato, non muove mai (niente MP di avvio, cambio di VCA o Motion), fuori dalla sua capacità per la fanteria (ASLRB B27.51, B27.52)',
  'screen.dummy.add': 'Aggiungi un "?" esca (restano {left} "?" su {total})',
  'screen.dummy.addStack': 'Aggiungi una pila di esche (2 "?") (restano {left} "?" su {total})',
  'screen.dummy.notTerrain':
    'Non è un terreno elencato in rosso sulla Terrain Chart: nessun "?" dell\'OB può esservi piazzato (ASLRB A12.12)',
  'screen.dummy.outside': '{why} (ASLRB A2.9)',
  'screen.dummy.big58Here':
    'Qui c\'è una pila di esche da ⅝": non accetta "?" da ½" (ASLRB A12.11)',
  'screen.dummy.notEnoughOb': 'Non restano abbastanza "?": l\'OB ne dà {total}',
  'screen.dummy.notEnoughObStack':
    'Non restano abbastanza "?": l\'OB ne dà {total}, e una pila di esche ne richiede due (A12.1 nota 18)',
  'screen.dummy.addHint':
    'Un "?" senza nulla sotto: si muove come se coprisse un\'unità reale finché il nemico non lo scopre (ASLRB A12.11)',
  'screen.dummy.takeBack': 'Riprendi un "?" esca',
  'screen.dummy.loneBack':
    'Un "?" non può restare da solo: tornano indietro entrambi (A12.1 nota 18)',
  'screen.dummy.oneBackTray': 'Un "?" torna nel vassoio',
  'screen.dummy.oneBack': 'Un "?" in meno',
  'screen.dummy.notEnoughEntering':
    'Non restano abbastanza "?": le forze in ingresso ne portano {total}',
  'screen.dummy.notEnoughEnteringStack':
    'Non restano abbastanza "?": le forze in ingresso ne portano {total}, e una pila di esche ne richiede due (A12.1 nota 18)',
  'screen.dummy.addEnteringHint':
    'Un "?" dell\'OB senza nulla sotto, che entra con questi rinforzi solo in questo turno (ASLRB A12.11)',
  'screen.dummy.big58Alone':
    'Una pila di esche da ⅝" non accetta altri "?" né unità sotto di sé nella sua Location (ASLRB A12.11)',
  'screen.dummy.add58Vehicle':
    'Aggiungi una pila di esche da ⅝" (2 "?") come veicolo (restano {left} "?" su {total})',
  'screen.dummy.add58VehicleHint':
    'Due "?" da ⅝" senza nulla sotto, che si spacciano per un veicolo; entrano con questi rinforzi solo in questo turno (ASLRB A12.11, A12.2)',
  'screen.dummy.add58': 'Aggiungi un "?" da ⅝" alla pila di esche',
  'screen.dummy.noneLeftEntering': 'Nessun "?" rimasto: le forze in ingresso ne portano {total}',
  'screen.dummy.add58Hint': 'Un altro "?" da ⅝" sulla pila (ASLRB A12.11)',
  'screen.dummy.takeBack58': 'Riprendi un "?" da ⅝"',
  'screen.dummy.oneBack58': 'Un "?" da ⅝" in meno',
  'screen.vehicleSetup.faceVehicle': 'Orienta {vehicle} verso…',
  'screen.vehicleSetup.face': 'Orienta verso…',
  'screen.vehicleSetup.vcaHint':
    "Arco di tiro del veicolo: {spine} · scegli un vertice d'esagono sulla mappa",
  'screen.vehicleSetup.tcaHint':
    "Arco di tiro della torretta: {spine} · scegli un vertice d'esagono sulla mappa",
  'screen.vehicleSetup.ceHint':
    "CE: la crew vede e spara meglio (niente +1 BU al To Hit, strada a ½ MP) ma può essere colpita (+2 DRM); BU: al sicuro dal fuoco, salvo quello che colpisce l'AFV (SK4 7.7)",
  'screen.vehicleSetup.notDugIn': 'non interrato',
  'screen.vehicleSetup.digIn': 'Interra',
  'screen.vehicleSetup.digInHint':
    'Un AFV interrato non lascia mai il suo esagono di schieramento né cambia VCA; +{drm} al To Hit contro di esso e ogni colpo allo scafo è mancato ({rule})',
  'screen.vehicleMove.smokeMortarHere': 'Smoke Mortar qui (sM{n})',
  'screen.vehicleMove.smokeMortarHereHint':
    'Un DR ≤ {n} (+1 BU, +2 finché non è fermo, più ogni Hindrance lungo il percorso) piazza qui Smoke dispersa (+2) per 1 MP; un fallimento non costa nulla ({rule})',
  'screen.vehicleMove.moveWaiter': 'Muovi {vehicle}',
  'screen.vehicleMove.stillMoving': {
    one: '{mover} è ancora in movimento: termina prima quel movimento',
    other: '{mover} sono ancora in movimento: termina prima quel movimento',
  },
  'screen.vehicleMove.endMovers': 'Termina il movimento di {mover}',
  'screen.vehicleMove.endMoversHint':
    '{mover} termina il suo movimento; poi questo veicolo può muovere',
  'screen.vehicleMove.endMoversDelayHint':
    '{mover} spende qui in attesa gli MP rimasti e termina il movimento; poi questo veicolo può muovere',
  'screen.vehicleMove.movesAs': 'Muove come …',
  'screen.vehicleMove.movesAsHint':
    'Una pila di esche da 5/8" che si spaccia per un veicolo si muove come un tipo di veicolo del tuo schieramento ancora in gioco (ASLRB A12.11)',
  'screen.vehicleMove.start': 'Avvia (1 MP)',
  'screen.vehicleMove.startAgain': 'Riavvia (1 MP)',
  'screen.vehicleMove.carryOn': 'prosegui (in Motion)',
  'screen.vehicleMove.startLower': 'avvia (1 MP)',
  'screen.vehicleMove.bogHint':
    'Un tentativo di uscita dal Bog: dr colorato × dr bianco in MP per avviare; un 5 colorato impantana, un 6 immobilizza (SK4 7.6)',
  'screen.vehicleMove.redMpHint':
    'MP rossi: un DR di affidabilità meccanica a ogni avvio (SK4 3.3.2)',
  'screen.vehicleMove.startHint':
    'Poi clicca un esagono verde davanti; ruota lo scafo per andare altrove',
  'screen.vehicleMove.stayPut': 'resta fermo (niente MP di avvio)',
  'screen.towing.withSmc': ' (con {units})',
  'screen.towing.limber': 'Aggancia {gun}',
  'screen.towing.limberHint':
    'La sua crew lo aggancia per il traino (ASLRB C10.2): nessuno dei due può sparare per il resto del turno del giocatore; poi scegli il suo arco di tiro sulla mappa (il vertice attuale lo mantiene)',
  'screen.towing.unlimber': 'Sgancia {gun}',
  'screen.towing.unlimberHint':
    'La sua crew lo sgancia per tornare a sparare normalmente (ASLRB C10.2): nessuno dei due può sparare per il resto del turno del giocatore; poi scegli il suo arco di tiro sulla mappa',
  'screen.towing.hook': 'Attacca {gun}',
  'screen.towing.hookLoad': 'Attacca {gun} e carica la sua crew',
  'screen.towing.hookHint':
    "Metà degli MP del veicolo, due terzi per un M# cerchiato (ASLRB C10.11); fatto dopo il Defensive First Fire, se la crew è ancora non pinned e in Good Order; Gun, crew e veicolo diventano poi TI. Scegli l'arco di tiro del Gun sulla mappa",
  'screen.towing.unhook': 'Stacca {gun}',
  'screen.towing.unhookHint':
    'Metà degli MP del veicolo, due terzi per un M# cerchiato (ASLRB C10.12): una crew o un HS a bordo scende con il Gun, che è TI e non può essere spinto in questo turno del giocatore. Scegli il suo arco di tiro sulla mappa',
  'screen.towing.abandon': 'Abbandona {vehicle}',
  'screen.towing.abandonHint':
    'La crew intrinseca abbandona il mezzo in Good Order e il veicolo è abbandonato (ASLRB D5.41); i suoi passeggeri scendono sotto di esso',
  'screen.towing.abandonUnhook': 'Abbandonalo e stacca {gun}',
  'screen.towing.abandonUnhookHint':
    "La crew abbandona il mezzo e nel farlo stacca il Gun al traino (ASLRB D5.41, C10.12); scegli l'arco di tiro del Gun sulla mappa",
  'screen.towing.portee': 'Carica {gun} en portee su {vehicle}',
  'screen.towing.porteeHint':
    "La crew spende l'intera MPh (ASLRB C10.51); se ancora non pinned e in Good Order, il Gun va nel veicolo rivolto verso il fronte, e crew e veicolo sono TI",
  'screen.towing.porteeRear': 'Carica {gun} en portee su {vehicle}, rivolto verso il retro',
  'screen.towing.porteeRearHint':
    'Come il carico en portee, con il Gun rivolto verso il retro del veicolo (ASLRB C10.53)',
  'screen.towing.unportee': 'Scarica {gun} da {vehicle}',
  'screen.towing.unporteeHint':
    "La crew spende l'intera MPh (ASLRB C10.51) per posare il Gun accanto al veicolo",
  'screen.towing.reenter': 'Sali su {vehicle} come sua crew',
  'screen.towing.reenterHint':
    "La crew spende l'intera MPh e diventa la crew intrinseca del veicolo (ASLRB D5.42); il veicolo può muovere nel prossimo turno del giocatore",
  'screen.towing.reenterHook': 'Sali su {vehicle} e attacca {gun}',
  'screen.towing.reenterHookHint':
    "Come salire a bordo, attaccando anche il Gun (ASLRB D5.42, C10.11); scegli l'arco di tiro del Gun sulla mappa",
  'screen.passengers.board': 'Sali su {vehicle}',
  'screen.passengers.boardHint':
    'Un MF per salire (ASLRB D6.4): sono a bordo quando il movimento termina, se ancora non pinned e in Good Order; il veicolo conserva un quarto dei suoi MP per ogni MF che restano loro',
  'screen.passengers.unload': 'Fai scendere i passeggeri',
  'screen.passengers.unloadHint':
    'Fai scendere {units} sotto il veicolo (ASLRB D6.5): un quarto dei suoi MP; possono proseguire con ciò che resta di quattro MF prima che muova qualsiasi altra unità',
  'screen.passengers.routBeneath': 'Rotta di {unit} sotto il veicolo',
  'screen.passengers.routBeneathHint':
    'Un passeggero demoralizzato può restare a bordo, libero dagli obblighi di rotta, o andare in rotta sotto il suo veicolo fermo, il che occupa tutta la sua rotta (ASLRB D6.1, D5.311)',
  'screen.vehicleMove.stayPutHint':
    'Inizia la MPh fermo dove si trova: attendi, punta la torretta, spara in Bounding First Fire o usa il lanciafumogeni, poi avvia (1 MP) o termina il movimento (ASLRB D3.3; SK4 3.3.2.2)',
  'screen.vehicleMove.stayPutHintAsl':
    'Inizia la sua MPh fermo dov\'è: attesa (Delay), orienta la torretta, spara in Bounding First Fire o usa il lanciafumogeni, poi avvia (1 MP) o termina il movimento (ASLRB D3.3)',
  'screen.vehicleMove.wreck': 'gira sul lato relitto',
  'screen.vehicleMove.wreckHint':
    'Solo un veicolo per schieramento può terminare la MPh in un esagono: fanne proseguire uno, o trasformane uno in relitto (SK4 3.3.2)',
  'screen.vehicleMove.enterAll': 'Entra con tutti gli MP ({mp} MP)',
  'screen.vehicleMove.enterAllHint':
    'Spendi tutti gli MP rimasti per entrare in questo esagono senza fermarti, così il veicolo può terminare il movimento in Motion ({rule})',
  'screen.vehicleMove.stopFree': 'Fermati (gratis)',
  'screen.vehicleMove.stop': 'Fermati (1 MP)',
  'screen.vehicleMove.stopHint': 'Un veicolo fermo può attendere, e riparte per 1 MP',
  'screen.vehicleMove.delayHint':
    "Spendi MP restando fermo: una sola occasione di Defensive First Fire per l'intera attesa; gli MP contano per il DRM del Bounding First Fire (SK4 3.3.2.2). S fa attendere 1 MP; il pannello laterale accetta qualsiasi numero.",
  'screen.vehicleMove.delay': 'Attendi…',
  'screen.vehicleMove.delayMp': '{n} MP',
  'screen.vehicleMove.delayMpHint': 'Attendi {n} MP qui (ne restano {left})',
  'screen.vehicleMove.delayAll': 'Tutti i {n} MP',
  'screen.vehicleMove.delayAllHint':
    'Spendi qui in attesa il resto degli MP; poi termina il movimento',
  'screen.vehicleMove.hullNote':
    "1 MP per vertice d'esagono (2 e un Bog Check in bosco o edificio)",
  'screen.vehicleMove.turretNote': 'gratis a ogni spesa di MP',
  'screen.vehicleMove.vcaHint': "VCA: {spine} · scegli un vertice d'esagono sulla mappa",
  'screen.vehicleMove.tcaHint': "TCA: {spine} · scegli un vertice d'esagono sulla mappa",
  'screen.vehicleMove.smokeMortar': 'Smoke Mortar (sM{n})',
  'screen.vehicleMove.smokeMortarHint':
    'Clic destro su un esagono a 1–3 esagoni di distanza, nella LOS e nell\'arco di tiro della torretta dell\'AFV, e scegli "Smoke Mortar qui" ({rule})',
  'screen.vehicleMove.smokeDispenser': 'Lanciafumogeni ({kind}{n})',
  'screen.vehicleMove.smokeDispenserHint':
    'Un DR ≤ {n} (+1 BU) piazza Smoke dispersa (+2) in questo esagono per 1 MP; un fallimento non costa nulla ({rule})',
  'screen.vehicleMove.exit': 'Esci dalla mappa',
  'screen.vehicleMove.exitHint': 'Lascia la mappa',
  'screen.vehicleMove.exitMp': 'Esci dalla mappa · {mp} MP',
  'screen.vehicleMove.exitEdgeHint':
    "Lascia la mappa da questo bordo (oppure: clicca l'esagono oltre)",
  'screen.vehicleMove.endStopped': 'Fine movimento (fermo)',
  'screen.vehicleMove.endInMotion': 'Fine movimento (in Motion)',
  'screen.vehicleMove.endStoppedHint': 'Gli MP rimasti vengono spesi qui in attesa',
  'screen.vehicleMove.endInMotionHint': 'Un veicolo che non si ferma resta in Motion',
  'screen.vehicleMove.endShortOf': 'Fine movimento in Motion, prima di {hex}',
  'screen.vehicleMove.endShortOfHint':
    "{why}. Senza gli MP per entrare nell'esagono in cui vuole entrare, un veicolo può terminare il movimento in Motion ({rule})",
  'screen.vehicleMove.cancelHint':
    'Nulla ancora speso: il veicolo può ancora agire più avanti in questa fase',
  'screen.dcCharge.group': 'Carica con DC contro…',
  'screen.dcCharge.entry': '{unit} → {vehicle} in {hex}',
  'screen.dcCharge.entryHint':
    "Una Banzai Charge isolata contro l'AFV; se non demoralizzata nel suo esagono dopo il Defensive First Fire, un attacco in CC contro di esso con CCV 5 e DRM -3, consumando la DC (SSR 2). L'unità deve vedere l'AFV: viene verificato quando dichiari",
  'screen.dcCharge.groupHint':
    "Una Banzai Charge isolata contro un AFV nemico da parte di un'unità che possiede una DC (SSR 2)",
  'screen.infantryMove.manhandle': 'Manhandling di {gun}',
  'screen.infantryMove.manhandleMany': 'Manhandling di {gun} ({n})',
  'screen.infantryMove.manhandleHint':
    'Spingi il Gun esagono per esagono: MF doppi, un DR contro M{m} per ogni esagono; Hazardous Movement',
  'screen.infantryMove.ewdHint': '{ewd}. {hint}',
  'screen.infantryMove.move': 'Muovi',
  'screen.infantryMove.moveMany': 'Muovi ({n})',
  'screen.infantryMove.moveAs': 'Muovi come…',
  'screen.infantryMove.doubleTime': 'Double Time (CX)',
  'screen.infantryMove.doubleTimeHint': 'MF extra; le unità diventano CX',
  'screen.infantryMove.assault': 'Assault Move',
  'screen.infantryMove.assaultHint':
    'Un solo esagono; nessun bonus di Defensive First Fire contro di esso',
  'screen.infantryMove.dashNoRoad': 'Nessun esagono di strada accanto a questa pila (ASLRB A4.63)',
  'screen.infantryMove.dash': 'Dash…',
  'screen.infantryMove.dashHint':
    "Attraverso la strada fino a una Location sul lato opposto, con entrambi gli ingressi dei due esagoni entro gli MF: poi clicca un esagono d'arrivo ambra. Il First Fire contro la pila sulla strada è Area Fire, artiglieria +2 (Case J), per ogni tiratore per cui entrambe le estremità non sono Open Ground (ASLRB A4.63)",
  'screen.infantryMove.removeMines': 'Rimuovi le mine A-T (1 MF; rimosse alla fine della MPh)',
  'screen.infantryMove.removeMinesHint':
    'La fanteria che a quel punto non è pinned né demoralizzata le rimuove alla fine della MPh (ASLRB B28.53)',
  'screen.infantryMove.wire': 'Passa sotto il reticolato (dr di uscita dal reticolato)',
  'screen.infantryMove.wireHint':
    'Ogni unità sopra tira un dado e spende altrettanti MF per passare sotto (nessun DRM di leadership); un dr superiore agli MF rimasti la blocca sopra per questa MPh. Il DIFENSORE vede il dr prima di sparare (ASLRB B26.4)',
  'screen.infantryMove.lateDoubleTime': 'Double Time ora…',
  'screen.infantryMove.lateDoubleTimeHint':
    'Un MF in più, e subito una pedina CX (IPC ridotto di uno) per il resto del movimento (ASLRB A4.5)',
  'screen.infantryMove.stillMovingIn': {
    one: '{units} in {hex} è ancora in movimento: termina prima quel movimento',
    other: '{units} in {hex} sono ancora in movimento: termina prima quel movimento',
  },
  'screen.infantryMove.stillMoving': {
    one: '{units} è ancora in movimento: termina prima quel movimento',
    other: '{units} sono ancora in movimento: termina prima quel movimento',
  },
  'screen.infantryMove.endMoveIn': 'Fine movimento in {hex}',
  'screen.infantryMove.endOthersHint': '{units} si fermano; poi questa pila può muovere',
  'screen.infantryMove.stopTicked': 'Ferma {units} qui',
  'screen.infantryMove.stopTickedHint':
    'Termina il loro movimento per questa fase; gli altri ({rest}) continuano a muovere',
  'screen.infantryMove.goOnWith': 'Prosegui prima con {units}',
  'screen.infantryMove.goOnWithHint':
    '{rest} aspettano qui e muovono dopo, conservando gli MF rimasti',
  'screen.infantryMove.endGroup': 'Fine movimento (questo gruppo)',
  'screen.infantryMove.endResumedHint':
    '{units} si fermano qui per questa fase con gli MF che restano; clicca invece un esagono per farli proseguire',
  'screen.infantryMove.stopHere': 'Fermati qui…',
  'screen.infantryMove.stopHereHint':
    "Termina il movimento di un'unità per questa fase; le altre continuano a muovere",
  'screen.infantryMove.cancelIn': 'Annulla movimento in {hex}',
  'screen.infantryMove.cancelHint':
    'Nessun MF ancora speso: {units} possono ancora muovere più avanti in questa fase',
  'screen.infantryMove.exitHint': 'Lascia la mappa per i VP di uscita',
  'screen.split.ownNew': 'con un proprio nuovo "?"',
  'screen.split.withN': 'con {n} "?"',
  'screen.split.ownNewHint':
    'Si allontana sotto un "?" appena creato (A12.11); la pila mantiene il suo "?"',
  'screen.split.withNHint':
    'Prende {n} dei "?" della pila e riceve in più un proprio nuovo "?" (A12.11)',
  'screen.split.unitHint': 'Separa questa unità dalla pila occultata (A12.11)',
  'screen.split.dummies': '{n} "?"',
  'screen.split.dummiesFirstHint':
    'Una pila di esche ({n} "?") si allontana; {stay} restano e riceve un proprio nuovo "?" (A12.11; Q&A: 3 in 2 + 2)',
  'screen.split.dummiesHint':
    'Una pila di esche ({n} "?") si allontana; {stay} restano (A12.11; Q&A: 3 in 2 + 2)',
  'screen.split.group': 'Separa…',
  'screen.split.groupHint':
    'Una parte di questa pila occultata si muove; ogni parte mantiene un "?" (A12.11)',
  'screen.split.asLeader': 'Muovi come con un leader (6 MF)',
  'screen.split.asLeaderHint':
    "Una pila di esche si muove come se contenesse un'unità reale, bonus del leader compreso (A12.11); il nemico vede gli MF spesi, mai quelli rimasti (A12.16)",
  'screen.entrenchMove.into': 'Dentro {name} ({mf} MF)',
  'screen.entrenchMove.outOf': 'Fuori da {name} ({mf} MF)',
  'screen.entrenchMove.intoHint':
    'Un MF separato su cui il DIFENSORE può sparare prima (ASLRB A8.12); sotto: +2 TEM, niente FFMO (B27.3, B27.42)',
  'screen.entrenchMove.intoFreeHint':
    'Un MF separato su cui il DIFENSORE può sparare prima (ASLRB A8.12); sotto: +2 TEM, niente FFMO (B27.3, B27.42). Gratis finché la pedina è nascosta (A12.33)',
  'screen.entrenchMove.outOfHint':
    "Un MF separato su cui il DIFENSORE può sparare (ASLRB A8.12, B27.4); sopra si applica il TEM dell'esagono e FFMO in Open Ground",
  'screen.pillboxMove.out': 'Fuori dalla casamatta ({mf} MF)',
  'screen.pillboxMove.into': 'Nella casamatta ({mf} MF)',
  'screen.pillboxMove.outHint':
    "Un MF a sé, sul terreno dell'esagono, dove il DIFENSORE può sparare alla pila (ASLRB B30.4, B30.33)",
  'screen.pillboxMove.intoHint':
    "Un MF a sé dopo ogni First Fire sull'esagono (ASLRB B30.4 EX, B30.33); dentro: la modifica di difesa del CA o NCA della casamatta, LOS verso l'esterno solo attraverso il suo arco di tiro (B30.112, B30.113, B30.2)",
  'screen.pillboxMove.intoFreeHint':
    "Un MF a sé dopo ogni First Fire sull'esagono (ASLRB B30.4 EX, B30.33); dentro: la modifica di difesa del CA o NCA della casamatta, LOS verso l'esterno solo attraverso il suo arco di tiro (B30.112, B30.113, B30.2). Gratis finché è nascosta (A12.33)",
  'screen.pillboxMove.trench': 'Nella trincea ({mf} MF)',
  'screen.pillboxMove.trenchHint':
    'Dal bunker sotto la trincea del suo esagono, come se il bunker fosse una trincea: gli MF della casamatta, nessun MF di trincea (ASLRB B30.8)',
  'screen.stairs.level': 'Livello {level} · {mf} MF',
  'screen.stairs.ground': 'Piano terra · {mf} MF',
  'screen.stairs.upHint':
    'Su per le scale di {hex} (ASLRB B23.4); il difensore può sparare alla pila lì',
  'screen.stairs.downHint':
    'Giù per le scale di {hex} (ASLRB B23.4); il difensore può sparare alla pila lì',
  'screen.caveMove.into': 'In {loc} · {mf} MF',
  'screen.caveMove.connectionHint':
    "Fuori vista, annotato in segreto; entrarvi è l'unica azione dell'unità in questa fase (S70 SSR 2)",
  'screen.caveMove.intoHint':
    'Sotto la pedina della grotta: +2 TEM, nessuna LOS verso le colline (S70 SSR 2)',
  'screen.caveMove.hill': 'Sulla collina · {mf} MF',
  'screen.caveMove.hillHint': 'In {hex} stesso, sopra la grotta',
  'screen.placeDc.none': 'Nessun esagono adiacente in cui piazzare la DC',
  'screen.placeDc.label': 'Piazza DC…',
  'screen.placeDc.hint':
    'Poi clicca un esagono ambra: un esagono adiacente, anche occupato dal nemico. Piazzarla costa gli MF che costerebbe entrarvi, spesi in questo esagono, quindi piazzala prima che la pila esaurisca gli MF o termini il movimento (SK1 4.3; un AFV nemico lì è il bersaglio: prima un PAATC, SK4 4.3)',
  'screen.locTask.where': ' (livello {level})',
  'screen.locTask.labelWhere': '{label}{where}',
  'screen.kindle.notBurnable': '{terrain} non è terreno infiammabile (ASLRB B25.1)',
  'screen.kindle.ablaze': 'La Location è già in fiamme',
  'screen.kindle.needsLeader':
    "Solo un'unità impilata con un leader in Good Order può appiccare il fuoco, oppure un SMC da solo (ASLRB B25.11)",
  'screen.kindle.noInfantry':
    'Nessuna fanteria in Good Order non pinned qui che non abbia sparato in questa fase',
  'screen.kindle.label': 'Appicca il fuoco…{where}',
  'screen.kindle.hint':
    'Tenta di appiccare il fuoco in {terrain}: fattore di accensione {n}; ogni tentativo qui viene predesignato subito (ASLRB B25.11)',
  'screen.entrench.alreadyBeneath': 'Già sotto {name} (ASLRB B27.11)',
  'screen.entrench.alreadyEntrenched': 'Già sotto il trinceramento (ASLRB B27.11)',
  'screen.entrench.noMmc':
    'Nessun MMC in Good Order non pinned qui che non abbia sparato o ricevuto un compito in questa fase (ASLRB B27.11)',
  'screen.entrench.label': 'Trincerati…',
  'screen.entrench.hint':
    'Ogni squad o HS spuntato fa il proprio DR: una buca 1S con DR finale ≤ 5; ogni partecipante è TI per il turno del giocatore (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrm':
    'Ogni squad o HS spuntato fa il proprio DR: una buca 1S con DR finale ≤ 5 ({drms}); ogni partecipante è TI per il turno del giocatore (ASLRB B27.11, A4.8)',
  'screen.entrench.hintGrow':
    'Ogni squad o HS spuntato fa il proprio DR: una buca 1S con DR finale ≤ 5, che ingrandisce di una taglia {name} qui; ogni partecipante è TI per il turno del giocatore (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrmGrow':
    'Ogni squad o HS spuntato fa il proprio DR: una buca 1S con DR finale ≤ 5 ({drms}), che ingrandisce di una taglia {name} qui; ogni partecipante è TI per il turno del giocatore (ASLRB B27.11, A4.8)',
  'screen.rallyName.in': '{unit} in {hex}',
  'screen.rallyName.inDm': '{unit} in {hex} (DM)',
  'screen.rallyName.dm': '{unit} (DM)',
  'screen.rallyWheel.rallyAll': '{leader} raduna tutti',
  'screen.rallyWheel.selfRally': 'Auto-raduno di {unit}',
  'screen.rallyWheel.rally': '{leader} raduna {unit}',
  'screen.rallyWheel.rallyBroken': '{leader} raduna {n} unità demoralizzate',
  'screen.rallyWheel.group': 'Raduna',
  'screen.usmc.deploy': 'Dividi {unit} (NTC)',
  'screen.usmc.deployHint':
    'Supera un test di compito normale (NTC) per dividere lo squad in due half-squad 3-4-8: la sua unica azione della Rally Phase (SK4 8.4)',
  'screen.usmc.recombine': 'Ricombina in un 7-6-8 ({leader})',
  'screen.usmc.recombineHint':
    'Due half-squad 3-4-8 in Good Order con un leader in Good Order diventano un 7-6-8: la loro unica azione della Rally Phase (SK4 8.4.1)',
  'screen.usmc.deployNtc': 'Dividi (NTC)',
  'screen.dm.entry': '{label}: {unit}',
  'screen.dm.group': 'DM…',
  'screen.fireWheel.atHex': 'Spara a questo esagono',
  'screen.fireWheel.banzaiHint':
    'Impulso Banzai concluso: il difensore può sparare a qualsiasi esagono Banzai (SK4 8.1.8.6). {hex} torna di nuovo dopo questo',
  'screen.fireWheel.banzaiNow': 'Spara ora a questo esagono Banzai',
  'screen.fireWheel.banzaiNowHint':
    'Passa prima a questo esagono Banzai, poi scegli i tiratori; {hex} torna di nuovo dopo (SK4 8.1.8.6)',
  'screen.fireWheel.blind': 'Spara a questo esagono (nessun nemico visto)',
  'screen.fireWheel.blindHint':
    'Area Fire su un esagono dove non vedi nemici: tutto ciò che vi è nascosto viene attaccato a metà FP e rivelato se colpito ({rule}); altrimenti il fuoco va sprecato',
  'screen.fireWheel.ftAfvHint':
    "Predesigna l'AFV: un tiro To Kill sulla tabella HE e fiamma (TK 8, ½ a 2 esagoni, +1 CE, +2 scoperto), corazza ignorata; con un risultato pari o inferiore al TK è distrutto (ASLRB C7.5), altrimenti una crew CE subisce un attacco collaterale (SK4 4.2, 7.12)",
  'screen.fireWheel.ftAt': 'Lanciafiamme contro {vehicle}',
  'screen.fireWheel.ftHexHint':
    "Un attacco IFT sull'esagono: non danneggia mai un AFV in BU, solo una crew CE (SK4 4.2, 7.7)",
  'screen.fireWheel.atHexHint': 'Risolvi il fuoco dichiarato contro questo esagono',
  'screen.fireWheel.atPillbox': 'Spara alla casamatta',
  'screen.fireWheel.atPillboxUnknown': 'Spara alla casamatta (contenuto ignoto)',
  'screen.fireWheel.atPillboxUnits': 'Spara alla casamatta: {units}',
  'screen.fireWheel.atLoc': 'Spara a {loc}: {units}',
  'screen.fireWheel.pillboxHint': 'Colpisce solo la casamatta (ASLRB B30.34)',
  'screen.fireWheel.outsidePillboxHint':
    'Colpisce solo le unità fuori dalla casamatta (ASLRB B30.34)',
  'screen.fireWheel.atLocHint': 'Risolvi il fuoco dichiarato solo contro {hex}',
  'screen.fireWheel.fire': 'Spara',
  'screen.fireWheel.fireN': 'Spara ({n})',
  'screen.fireWheel.noLeader': 'Nessun leader',
  'screen.fireWheel.fireHint': 'Segna queste unità come tiratrici, poi scegli il bersaglio',
  'screen.fireWheel.rofAgain': 'Spara di nuovo con {weapons} (ROF)',
  'screen.fireWheel.rofHint':
    "L'arma da sola, grazie alla cadenza di tiro mantenuta; un leader che l'ha diretta può dirigerla di nuovo (SK4 1.2.3)",
  'screen.fireWheel.ftPinned': "Un'unità pinned non può usare un FT ({rule})",
  'screen.fireWheel.ftBy': 'Spara con il lanciafiamme ({unit})',
  'screen.fireWheel.ft': 'Spara con il lanciafiamme',
  'screen.fireWheel.ftHint':
    'Il FT spara da solo, senza Fire Group né leader ({rule}): scegli il bersaglio, 24 FP a 1 esagono o 12 a 2',
  'screen.fireWheel.addToGroup': 'Aggiungi al Fire Group',
  'screen.fireWheel.noLeaderUndirected': 'Nessun leader (non diretto)',
  'screen.fireWheel.addToGroupHint': 'Spara insieme alle unità dichiarate (solo esagoni adiacenti)',
  'screen.fireWheel.addNoLeaderHint':
    'Nessun leader qui: un Fire Group diretto ne richiede uno in ogni esagono',
  'screen.fireWheel.cancel': 'Annulla fuoco',
  'screen.fireWheel.cancelHint': 'Togli il segnalino di fuoco',
  'screen.fireWheel.cancelGun': 'Annulla tiro del Gun',
  'screen.fireWheel.directedBy': 'Diretto da {leader}',
  'screen.pf.hint':
    "PF check: serve {need}, un 1-3 finale: poi To Hit {toHit}; HEAT To Kill 31, o 16 FP su un'unità in un edificio; un 6 originale rende pinned",
  'screen.pf.toHitAt': '{th} a {range}',
  'screen.pf.fireAtVehicle': 'Spara con il Panzerfaust a {vehicle}',
  'screen.pf.fireAtHex': 'Spara con il Panzerfaust a questo esagono',
  'screen.pf.cancel': 'Annulla Panzerfaust',
  'screen.gunShot.fireAtVehicle': 'Spara a {vehicle}',
  'screen.gunShot.turnFireAtVehicle': 'Ruota il Gun e spara a {vehicle}',
  'screen.gunShot.atVehicleHint':
    "Tira il To Hit contro {vehicle}; un mancato di meno di {n} può comunque colpire un altro veicolo nell'esagono (ASLRB A5.132)",
  'screen.gunShot.previewVehicle': 'Anteprima tiro su {vehicle}',
  'screen.gunShot.previewHint': 'Mostra prima nel pannello il numero To Hit e i DRM',
  'screen.gunShot.turnFireAtHex': 'Ruota il Gun e spara a questo esagono',
  'screen.gunShot.turnHint':
    "Il bersaglio è fuori dall'arco di tiro: prima ruota il Gun (DRM al To Hit)",
  'screen.gunShot.atHexHint': 'Tira il To Hit contro questo esagono',
  'screen.gunShot.preview': 'Anteprima tiro',
  'screen.reaction.kindSquad': 'squad',
  'screen.reaction.kindHs': 'HS',
  'screen.reaction.kindCrew': 'crew',
  'screen.reaction.label': '{unit}: CC Reaction Fire',
  'screen.reaction.labelSff': '{unit}: CC Reaction Fire (Subsequent First Fire)',
  'screen.reaction.labelFpf': '{unit}: CC Reaction Fire (Final Protective Fire)',
  'screen.reaction.ccvFired': '{ccv} −1 (ha già sparato)',
  'screen.reaction.hint':
    'Prima il PAATC (DR ≤ morale), poi CCV {ccv}: DR < CCV distrugge il veicolo, = lo immobilizza; +2 finché non è fermo, −1 se CE',
  'screen.reaction.hintFpf':
    'Prima il PAATC (DR ≤ morale), poi CCV {ccv}: DR < CCV distrugge il veicolo, = lo immobilizza; +2 finché non è fermo, −1 se CE; FPF: un NMC sul DR',
  'screen.reaction.hintLeader':
    'CCV {ccv}: DR < CCV distrugge il veicolo, = lo immobilizza; +2 finché non è fermo, −1 se CE',
  'screen.reaction.hintLeaderFpf':
    'CCV {ccv}: DR < CCV distrugge il veicolo, = lo immobilizza; +2 finché non è fermo, −1 se CE; FPF: un NMC sul DR',
  'screen.reaction.withLabel': '{unit} con {leader}: CC Reaction Fire',
  'screen.reaction.atmmLabel': '{unit}: CC Reaction Fire con un ATMM',
  'screen.reaction.withAtmmLabel': '{unit} con {leader}: CC Reaction Fire con un ATMM',
  'screen.reaction.atmmHint':
    "Prima l'ATMM Check dr (ASLRB C13.7): +1 HS/crew, +1 CX, +1 veicolo non corazzato; 1-3 dà all'attacco -3 (non con un 12 originale), un 6 originale rende pinned (CCV -1)",
  'screen.reaction.ccvLeader': '{ccv} (+1 per il leader)',
  'screen.reaction.ccvLeaderFired': '{ccv} (+1 per il leader) −1 (ha già sparato)',
  'screen.reaction.withHint':
    'Un unico attacco insieme: prima il PAATC per {kind}, poi CCV {ccv}: DR < CCV distrugge il veicolo, = lo immobilizza; +2 finché non è fermo, −1 se CE. Entrambi vengono segnati come aver sparato (SK4 3.3.4, 3.8)',
  'screen.reaction.withHintLead':
    'Un unico attacco insieme: prima il PAATC per {kind}, poi CCV {ccv}, leadership {lead}: DR < CCV distrugge il veicolo, = lo immobilizza; +2 finché non è fermo, −1 se CE. Entrambi vengono segnati come aver sparato (SK4 3.3.4, 3.8)',
  'screen.pfWay.notFirePhase': 'Non è una fase di fuoco',
  'screen.pfWay.vehicleNoBackblast': 'Contro un veicolo · +2 al To Hit (niente Backblast)',
  'screen.pfWay.vehicleBackblast': 'Contro un veicolo · subisci il Backblast',
  'screen.pfWay.vehicle': 'Contro un veicolo',
  'screen.pfWay.infantryNoBackblast': 'Contro fanteria in un edificio o un Gun · +2 al To Hit',
  'screen.pfWay.infantryBackblast': 'Contro fanteria in un edificio o un Gun · Backblast',
  'screen.pfWay.infantry': 'Contro fanteria in un edificio o un Gun',
  'screen.pfWay.desperationOnly':
    "Da qui solo con la penalità Desperation: l'attacco di Backblast su tutti nella Location (ASLRB C13.8, C13.81)",
  'screen.pfWay.pinnedBackblast':
    'Un tiratore pinned non può prendere il +2 al posto del Backblast (ASLRB C13.8)',
  'screen.pfWay.directed': '{label} · diretto da {leader}',
  'screen.pfWay.directedHint':
    'Il suo DRM di leadership modifica il To Hit DR; non dirige altri tiri in questa fase',
  'screen.pfWay.unit': 'Panzerfaust: {unit}',
  'screen.pfWay.unitGroup': 'Panzerfaust: {unit}…',
  'screen.pfWay.left': {
    one: "{count} colpo di PF rimasto in questo scenario; prima un PF check dr ≤ 3 ({rule}), poi scegli l'esagono bersaglio",
    other:
      "{count} colpi di PF rimasti in questo scenario; prima un PF check dr ≤ 3 ({rule}), poi scegli l'esagono bersaglio",
  },
  'screen.gunFire.atVehicle': '{name} contro un veicolo',
  'screen.gunFire.menuOne': '{label} · {shot}',
  'screen.gunFire.menu': '{label}…',
  'screen.gunFire.swFiredOwnFp':
    "{sw} ha sparato in questa fase (una SW non può usare Intensive Fire); l'unità che la detiene può ancora sparare con la propria FP",
  'screen.gunFire.swFiredOwnFpToo':
    "{sw} ha sparato in questa fase (una SW non può usare Intensive Fire); anche l'unità che la detiene ha già sparato con la propria FP in questa fase",
  'screen.gunFire.swHolderFirstFire':
    "L'unità che detiene {sw} è marcata First Fire, e {sw} con essa ({rule}); una SW non può usare Intensive Fire",
  'screen.gunFire.ifeAdjacent': "{name}: {ife} contro un'unità adiacente",
  'screen.gunFire.ifeFpf': '{name}: {ife} come FPF',
  'screen.gunFire.ifeSff': '{name}: {ife} come Subsequent First Fire',
  'screen.gunFire.fire': 'Spara con {name}',
  'screen.gunFire.rclPair': 'Spara ({pair}, senza penalità)',
  'screen.gunFire.rclPairHint':
    'Due SMC della sua nazionalità sparano con un cannone senza rinculo senza penalità; nessuno dei due può dirigere altri tiri in questo turno del giocatore, e nessun leader dirige il tiro (ASLRB C12.21)',
  'screen.gunFire.intensive': 'Intensive Fire: {name}',
  'screen.gunFire.intensiveHint':
    'Un tiro in più dopo aver perso il ROF: +2 al To Hit, B# -2 (SK4 3.2.4)',
  'screen.gunFire.intensiveHintAsl':
    'Un tiro in più dopo aver perso il ROF: +2 al To Hit, B# -2 (ASLRB C5.6)',
  'screen.gunFire.noIntensive': 'Non può usare Intensive Fire: "No IF" sulla pedina (SK4 3.2.4)',
  'screen.gunFire.noIntensiveAsl':
    'Non può usare Intensive Fire: "No IF" sulla pedina (ASLRB C5.6)',
  'screen.gunFire.intensiveCrewHint':
    'La sua crew è marcata First Fire: un tiro in Intensive Fire su un esagono adiacente, +2 al To Hit, B# -2 (SK4 3.2.4, 3.3.3)',
  'screen.gunFire.intensiveCrewHintAsl':
    'La sua crew è marcata First Fire: un tiro in Intensive Fire su un esagono adiacente, +2 al To Hit, B# -2 (ASLRB A8.4, C5.6)',
  'screen.gunFire.ifeAdjacentHint':
    "Marcato First Fire: il suo IFE spara a un'unità adiacente a metà FP (raddoppiata per PBF), B# -2 ({rule})",
  'screen.gunFire.againIntensive': '{name} di nuovo (Intensive)',
  'screen.gunFire.againIntensiveHint':
    'Un Gun marcato First Fire spara di nuovo solo come Intensive Fire ({rule})',
  'screen.gunFire.ifeFpfHint':
    'Final Protective Fire come una MG: metà FP (raddoppiata per PBF), B# -2; poi la sua crew subisce un NMC sul DR originale ({rule})',
  'screen.gunFire.ifeSffHint':
    'Subsequent First Fire come una MG: metà FP, B# -2; non è Intensive Fire ({rule})',
  'screen.gunFire.fireHint': 'Scegli come spara il Gun, poi scegli il bersaglio',
  'screen.gunFire.fireHintSw': 'Scegli come spara {sw}, poi scegli il bersaglio',
  'screen.street.label': '{unit}: Street Fight in {hex} (A11.8)',
  'screen.street.vehicle': 'il veicolo',
  'screen.street.hint':
    "CC Reaction Fire su {vehicle}: prima il PAATC, poi un attacco in CC contro di esso con -1 di Street Fighting Ambush (+2 finché non è fermo); il veicolo non contrattacca, e l'unità torna in {hex} (ASLRB A11.8, D7.211)",
  'screen.street.hintLeader':
    "CC Reaction Fire su {vehicle}: un attacco in CC contro di esso con -1 di Street Fighting Ambush (+2 finché non è fermo); il veicolo non contrattacca, e l'unità torna in {hex} (ASLRB A11.8, D7.211)",
  'screen.defVehicle.motion': 'tentativo di Motion',
  'screen.defVehicle.motionHint':
    'dr ≤ {mp} (gli MP/MF spesi da chi muove nella LOS di questo veicolo); il successo lo mette in Motion (nessun segnalino di fuoco necessario) e può poi cambiare liberamente VCA/TCA',
  'screen.defVehicle.motionHintInMotion':
    'dr ≤ {mp} (gli MP/MF spesi da chi muove nella LOS di questo veicolo); il successo lo mette in Motion e può poi cambiare liberamente VCA/TCA',
  'screen.defVehicle.smoke': 'lanciafumogeni ({kind}{n})',
  'screen.defVehicle.smokeHint':
    "Smoke dispersa nel proprio esagono con un DR ≤ al suo numero (+1 BU); non è un'arma, può comunque sparare",
  'screen.vehicleTurn.afterPfph':
    'non spara più in questa fase e non muove in questo turno del giocatore (ASLRB C3.22)',
  'screen.vehicleTurn.after': 'non spara più in questa fase',
  'screen.vehicleTurn.partHull': 'scafo',
  'screen.vehicleTurn.partTurret': 'torretta',
  'screen.vehicleTurn.partBoth': 'scafo e torretta',
  'screen.vehicleTurn.turnHull': 'ruota lo scafo',
  'screen.vehicleTurn.turnTurret': 'ruota la torretta',
  'screen.vehicleTurn.turnBoth': 'ruota scafo e torretta',
  'screen.vehicleTurn.note': 'senza MP; {after}',
  'screen.vehicleTurn.hint':
    "Ruota senza MP alla fine della fase, invece di sparare ({rule}); {after}. Scegli un vertice d'esagono sulla mappa.",
  'screen.vehicleTurn.hullFirst': 'scegli prima lo scafo',
  'screen.vehicleTurn.bothHint':
    "Ruota insieme scafo e torretta senza MP alla fine della fase, invece di sparare ({rule}); {after}. Scegli il vertice d'esagono dello scafo, poi quello della torretta.",
  'screen.vehicleTurn.withoutFiring': 'ruota senza sparare',
  'screen.vehicleFire.mg': 'spara con {mg}',
  'screen.vehicleFire.mgs': 'spara con le MG ({mgs})',
  'screen.vehicleFire.mgsHint':
    "BMG attraverso l'arco dello scafo, CMG attraverso l'arco della torretta, AAMG solo CE; poi scegli il bersaglio. Un bersaglio fuori da un arco fa prima ruotare lo scafo per la BMG (con la torretta che gira insieme) e la torretta per la CMG; sparando insieme, l'attacco paga il peggior DRM di arco di tiro ({rule})",
  'screen.vehicleFire.ife': 'fuoco IFE del MA + MG ({ma} IFE {ife} + {mgs})',
  'screen.vehicleFire.ifeHint':
    "Un solo attacco sull'IFT con i FP sommati; il bersaglio deve trovarsi nell'arco di tiro del MA e di ogni MG. Poi scegli il bersaglio",
  'screen.vehicleFire.oneMg': 'fuoco con una MG…',
  'screen.gunTurn.turn': 'Ruota {gun}',
  'screen.gunTurn.note':
    'senza sparare: pone fine al fuoco del Gun e del crew in questa fase, e non possono muovere in questo turno del giocatore',
  'screen.gunTurn.hint':
    'Arco di tiro: {spine} · ruota senza sparare: il Gun e il crew hanno finito di sparare in questa fase e non possono muovere in questo turno del giocatore (SK4 3.2.4).',
  'screen.gunTurn.hintFull':
    'Arco di tiro: {spine} · ruota senza sparare alla fine di questa fase di fuoco, mentre il crew potrebbe ancora usarlo: il Gun e il crew hanno finito di sparare in questa fase; nella PFPh non possono muovere in questo turno del giocatore, anche se il Gun può ancora sparare nella AFPh (ASLRB C3.22).',
  'screen.motionFacing.vcaHint': "VCA: {spine} · scegli un vertice d'esagono sulla mappa (Q/E)",
  'screen.motionFacing.tcaHint': "TCA: {spine} · scegli un vertice d'esagono sulla mappa (A/D)",
  'screen.motionFacing.done': 'Rotazione finita',
  'screen.motionFacing.doneHint': 'Mantieni questo orientamento e torna al Defensive First Fire',
  'screen.motionFacing.hint':
    "{vehicle} è in Motion e può ora orientare scafo e torretta come preferisce (SK4 3.3.2.1): fai clic destro su di esso per scegliere un vertice d'esagono per ciascuno, oppure usa Q/E per lo scafo e A/D per la torretta. Nel bosco o in un edificio la prima rotazione dello scafo richiede un Bog Check.",
  'screen.routWire.lowCrawl': 'Low Crawl sotto il reticolato',
  'screen.routWire.withLeaders': 'dr di uscita dal reticolato, poi rotta con {leaders}',
  'screen.routWire.alone': 'dr di uscita dal reticolato, poi rotta',
  'screen.routWire.lowCrawlHint':
    'Tutta la rotta: il dr speso per passare sotto il reticolato, non oltre (ASLRB B26.4)',
  'screen.routWire.hint':
    "Un dado: tanti MF di rotta per passare sotto, il resto per proseguire la rotta; oltre i MF rimasti, l'unità resta bloccata sopra il reticolato (ASLRB B26.41)",
  'screen.routWire.mustHint':
    "Un dado: tanti MF di rotta per passare sotto, il resto per proseguire la rotta; oltre i MF rimasti, l'unità resta bloccata sopra il reticolato ed è eliminata per mancata rotta (ASLRB B26.41)",
  'screen.routWire.leadersHint':
    "Un dado ciascuno (anche il leader, se è sopra): tanti MF di rotta per passare sotto, il resto per proseguire la rotta; oltre i MF rimasti, bloccato sopra il reticolato (ASLRB B26.41; il leader va in rotta con l'unità, A10.711)",
  'screen.routWire.leadersMustHint':
    "Un dado ciascuno (anche il leader, se è sopra): tanti MF di rotta per passare sotto, il resto per proseguire la rotta; oltre i MF rimasti, bloccato sopra il reticolato ed eliminato per mancata rotta (ASLRB B26.41; il leader va in rotta con l'unità, A10.711)",
  'screen.volBreak.label': 'Demoralizzarsi volontariamente: {unit}',
  'screen.volBreak.hint':
    'Si demoralizza ora, sotto DM, per andare in rotta in questa RtPh; un leader demoralizzato così provoca un LLTC (ASLRB A10.41, A10.62, A10.2)',
  'screen.volBreak.done': 'Demoralizzazioni finite',
  'screen.volBreak.doneHint':
    'Termina la fase di demoralizzazione volontaria: iniziano le rotte (ASLRB A10.41)',
  'screen.prisoner.noRoom': "Non c'è posto per nessuno di loro (ASLRB A20.51)",
  'screen.prisoner.take': 'Fai prigionieri: {unit}',
  'screen.prisoner.takeHint': 'Accetta la resa a favore di questa unità (ASLRB A20.21)',
  'screen.prisoner.massacre': 'Massacro',
  'screen.wa.forfeit': 'Rinuncia al Wall Advantage ({unit})',
  'screen.wa.claim': 'Rivendica il Wall Advantage ({unit})',
  'screen.wa.forfeitHint':
    "Torna al TEM dell'esagono; il nemico dall'altra parte può allora rivendicarlo (ASLRB B9.31, B9.322)",
  'screen.wa.claimHint':
    "Il TEM del muro contro il fuoco attraverso il suo lato d'esagono e nessun TEM dell'esagono; nega il WA al nemico dall'altra parte (ASLRB B9.31, B9.321)",
  'screen.advanceWheel.advance': 'Avanza…',
  'screen.advanceWheel.clickHex': 'Avanza… fai clic su un esagono',
  'screen.advanceWheel.clickHexHint':
    'Seleziona queste unità; gli esagoni verdi sono quelli in cui possono avanzare, fai clic su uno',
  'screen.advanceWheel.clickHexExitHint':
    "Seleziona queste unità; gli esagoni verdi sono quelli in cui possono avanzare, fai clic su uno (l'esagono verde oltre il bordo della mappa le fa uscire)",
  'screen.advanceWheel.intoPillbox': 'Avanza nella casamatta',
  'screen.advanceWheel.outOfPillbox': 'Avanza fuori dalla casamatta',
  'screen.advanceWheel.intoPillboxHint':
    'Nella casamatta di questo esagono: una Location (ASLRB A4.7)',
  'screen.advanceWheel.outOfPillboxHint':
    'Fuori dalla casamatta, fermandosi nel suo esagono, anche accanto al nemico (ASLRB B30.6)',
  'screen.advanceWheel.up': 'Avanza salendo al livello {level}',
  'screen.advanceWheel.down': 'Avanza scendendo a terra',
  'screen.advanceWheel.downTo': 'Avanza scendendo al livello {level}',
  'screen.advanceWheel.stairsHint':
    "Su o giù per le scale di questo esagono: un'avanzata di una Location (ASLRB A4.7, B23.422)",
  'screen.advanceWheel.bunker': 'Avanza lungo la trincea nel bunker in {hex}',
  'screen.advanceWheel.bunkerHint': 'Come se il bunker fosse una trincea (ASLRB B30.8)',
  'screen.advanceWheel.connectionHint': 'Fuori vista, annotato in segreto (S70 SSR 2)',
  'screen.advanceWheel.caveHint': 'Sotto la pedina della grotta: +2 TEM (S70 SSR 2)',
  'screen.ccWheel.begin': 'Inizia il combattimento ravvicinato',
  'screen.ccWheel.beginHint': 'Combatti ora in questo esagono; gli altri seguono',
  'screen.sw.pass': 'Passa oggetto…',
  'screen.sw.passHint': "Trasferisci una SW a un'altra unità qui (RPh/APh)",
  'screen.sw.drop': 'Lascia…',
  'screen.sw.assemble': 'Assembla {sw}',
  'screen.sw.assembleHint':
    'Girala sul lato funzionante: conta come uso di una SW in questa fase; spara dalla prossima fase di fuoco',
  'screen.sw.destroy': 'Distruggi…',
  'screen.sw.destroyHint':
    "Distruggi una SW o un Gun perché il nemico non possa usarlo; conta come uso di un'arma (SK1 4.0; Gun come SW, SK4 1.2.6)",
  'screen.sw.repair': 'Ripara…',
  'screen.obaCall.label': 'Richiedi fuoco {mission} (ne restano {left})',
  'screen.obaCall.hint':
    "Contatto con un dr ≤ {contact}; la salva cade all'inizio della AFPh, forse fuori bersaglio. L'osservatore viene marcato Prep Fire. La sua LOS verso l'esagono viene verificata alla richiesta: senza LOS, il tentativo di questa fase è perso.",
  'screen.obaCall.oneObserver': '{label}: osserva {observer} in {hex}',
  'screen.obaCall.observer': 'Osserva {observer} in {hex}',
  'screen.obaContact.contact': 'Contatto radio ({battery})',
  'screen.obaContact.phone': 'Contatto via telefono da campo ({battery})',
  'screen.obaContact.maintain': 'Mantieni il contatto ({battery})',
  'screen.obaContact.offboard': 'Osservatore fuori mappa: chiama la {battery}',
  'screen.obaContact.hint':
    "DR ≤ {need}{drm}; se riesce, si pesca un segnalino di Battery Access davanti a entrambi i giocatori. Un 12 Originale guasta la radio. L'osservatore non può fare altro in questa fase{noMove} (C1.2, C1.6).",
  'screen.obaContact.hintMission':
    "DR ≤ {need}{drm}; se riesce, non si pesca alcun segnalino di Battery Access, perché la batteria ha uno SR o un FFE sulla mappa. Un 12 Originale guasta la radio. L'osservatore non può fare altro in questa fase{noMove} (C1.2, C1.21, C1.6).",
  'screen.obaContact.hintPhoneMission':
    "DR ≤ 11{drm}; se riesce, non si pesca alcun segnalino di Battery Access, perché la batteria ha uno SR o un FFE sulla mappa. Un 12 Originale elimina il telefono da campo. L'osservatore non può fare altro in questa fase{noMove} (C1.21, C1.23, C1.6).",
  'screen.obaContact.hintPhone':
    "DR ≤ 11{drm}; se riesce, si pesca un segnalino di Battery Access davanti a entrambi i giocatori. Un 12 Originale elimina il telefono da campo. L'osservatore non può fare altro in questa fase{noMove} (C1.23, C1.6).",
  'screen.obaContact.hintOffboard':
    'Il contatto è automatico (C1.63); si pesca un segnalino di Battery Access davanti a entrambi i giocatori.',
  'screen.obaContact.noMove': ', né muovere nella MPh',
  'screen.obaContact.drm': ' ({drm} di mantenimento)',
  'screen.obaContact.plane': 'Aereo da osservazione: chiama la {battery}',
  'screen.obaContact.hintPlane':
    "DR ≤ {need}{drm}; se riesce, si pesca un segnalino di Battery Access davanti a entrambi i giocatori. L'aereo deve prima avvistare un bersaglio (E7.61).",
  'screen.obaContact.ir': 'Contatto per una missione di fuoco IR ({battery})',
  'screen.obaContact.irHint':
    "DR di contatto ≤ {need}{drm}, dichiarando una missione di fuoco IR: con l'accesso, l'osservatore spara un IR al posto di un AR, tre in tutto, uno per fase (E1.931).",
  'screen.ir.mortar': 'Spara IR ({mortar})…',
  'screen.ir.mortarHint':
    "Un dr di utilizzo IR ≤ 4, poi il suo DR per colpire: scegli l'esagono sulla mappa, poi il metodo (E1.931, E1.932).",
  'screen.ir.oba': 'Spara IR…',
  'screen.ir.obaHint':
    "IR {n} dei tre della missione di fuoco IR: scegli l'esagono sulla mappa, poi il metodo (E1.931, E1.932).",
  'screen.plane.sight': 'Aereo da osservazione ({battery})…',
  'screen.plane.sightHint':
    "Un Sighting TC: scegli il suo esagono sul bordo mappa amico, poi l'esagono della Blast Area prevista (E7.61).",
  'screen.plane.sightHereHint':
    "Un Sighting TC da questo esagono di bordo: scegli l'esagono della Blast Area prevista (E7.61).",
  'screen.planeMistake.hint':
    "{battery}: un Mistaken Attack cade su una delle unità più vicine nella LOS dell'aereo: fai clic sul suo esagono sulla mappa, o sceglila qui (E7.62).",
  'screen.planeMistake.unit': '{unit} ({hex})',
  'screen.obaMission.group': 'Missione di fuoco ({battery})',
  'screen.obaMission.groupHint':
    "L'Artillery Request, lo Spotting Round e il Fire for Effect (C1.3-C1.4)",
  'screen.obaMission.choiceHint':
    'Con uno SR o un FFE sulla mappa, una di queste va scelta prima che lo schieramento spari o termini la fase (C1.33, C1.34)',
  'screen.obaMission.mustHint':
    "Non vede né la sua Blast Height né un'unità nemica nota accanto: Correggilo o Annullalo (C1.335)",
  'screen.obaMission.rocketAr': 'FFE di razzi…',
  'screen.obaMission.rocketArHint':
    "Fai clic su un esagono che l'osservatore vede: l'AR non verifica la precisione, l'errore è automatico, e un FFE:1 cade dove finisce, con la Blast Area di 19 esagoni dell'Harassing Fire a FP pieno (C1.9)",
  'screen.obaMission.rocketMissions': 'Altre missioni di fuoco',
  'screen.obaMission.rocketMissionsHint': "L'OBA a razzi spara solo HE Concentration (C1.9)",
  'screen.obaMission.ar': 'Piazza un AR…',
  'screen.obaMission.arHint':
    "Fai clic su qualsiasi esagono della mappa. La LOS viene verificata una volta piazzato l'AR; poi il dr di precisione (≤ {need}) o un DR d'errore, e lo SR cade. Le sue azioni OBA finiscono per questa fase (C1.3, C1.31, C1.322).",
  'screen.obaMission.leaveSr': 'Lascia lo SR',
  'screen.obaMission.leaveSrHint':
    "Lo SR resta dov'è; la batteria non fa altro in questa fase (C1.331).",
  'screen.obaMission.leaveFfe': 'Lascia il FFE',
  'screen.obaMission.leaveFfeHint': 'Il FFE resta e viene risolto in questa fase (C1.334, C1.5).',
  'screen.obaMission.ffeNow': 'Spara il FFE senza contatto',
  'screen.obaMission.ffeNowHint':
    'Nessun tentativo di contatto in questa fase: il FFE viene risolto ora, e un contatto in corso è perso (C1.5, C1.22).',
  'screen.obaMission.ffeWaitGroup': 'FFE ({battery})',
  'screen.obaMission.ffeWaitHint':
    "Il FFE viene risolto all'inizio di questa fase: tenta prima il contatto, o sparalo senza (C1.5, C1.22).",
  'screen.obaMission.correctSr': 'Correggi lo SR…',
  'screen.obaMission.correctSrHint':
    'Fai clic su un esagono entro 18 dallo SR per il nuovo AR; un errore devia al massimo di un esagono ogni tre di correzione (C1.4).',
  'screen.obaMission.correctFfe': 'Correggi il FFE…',
  'screen.obaMission.correctFfeHint':
    'Fai clic su un esagono entro 3 dal FFE per il nuovo AR (C1.4).',
  'screen.obaMission.correctMistaken': 'Correggi il FFE del Mistaken Attack…',
  'screen.obaMission.correctMistakenHint':
    "Fai clic su un esagono entro 3 dal FFE e più vicino all'unità su cui è caduto, o all'AR originale (E7.62, C1.4).",
  'screen.obaMission.movePlane': "Sposta l'aereo da osservazione…",
  'screen.plane.move': "Sposta l'aereo da osservazione ({battery})…",
  'screen.plane.moveHint':
    "Fai clic sull'esagono del bordo mappa amico da cui osserva: da ora in poi le sue verifiche di LOS aerea partono da lì. Un bersaglio già avvistato resta avvistato (E7.61).",
  'screen.obaMission.movePlaneHint':
    "Controlli tu l'aereo per questa missione di fuoco: fai clic sull'esagono del bordo mappa amico del proprietario da cui osserva; il tuo AR di correzione richiede la sua LOS da lì (E7.61, E7.62, C1.3).",
  'screen.obaMission.mistakenHint':
    "Un FFE di Mistaken Attack non piazzato con precisione: va Corretto verso l'unità su cui è caduto o verso l'AR originale prima di attaccare (E7.62)",
  'screen.obaMission.correctConvert': 'Correggi, poi converti…',
  'screen.obaMission.correctConvertHint':
    'Conversione predesignata: Correggi lo SR (+1 al drm di precisione a 7-12 esagoni, +2 a 13-18), poi diventa un FFE:1 della missione di fuoco dichiarata ora (C1.332, C1.7).',
  'screen.obaMission.convert': 'Converti in FFE:1',
  'screen.obaMission.convertHint':
    'Lo SR diventa un FFE:1 nel suo esagono, risolto in questa fase; la sua missione di fuoco viene annunciata ora (C1.333, C1.5, C1.7).',
  'screen.obaMission.missionHint.he':
    "HE Concentration: l'esagono e i sei intorno attaccati con il FP della batteria (C1.5).",
  'screen.obaMission.missionHint.harass':
    'Harassing Fire: 19 esagoni sulla colonna Harassing, un FFE blu; nessun Hindrance alla LOS (C1.72).',
  'screen.obaMission.missionHint.smoke':
    'SMOKE: nessun attacco HE, una pedina SMOKE in ogni esagono della Blast Area, dispersa nella DFPh (C1.71).',
  'screen.obaMission.missionHint.wp':
    'WP: WP in ogni esagono della Blast Area; ogni unità vulnerabile lì subisce un NMC (C1.71, C3.76).',
  'screen.obaMission.missionHint.barrage':
    "Barrage: nove esagoni lungo l'Hex Grain Pre-Registered, sulla colonna FP del Barrage; +1 Hindrance; solo da un esagono abilitato al Barrage (E12.1, E12.5).",
  'screen.obaMission.missionHint.smokeBarrage':
    'SMOKE Barrage: una pedina SMOKE in ciascuno dei nove esagoni del Barrage; solo da un esagono abilitato al Barrage (E12.6).',
  'screen.obaMission.missionHint.wpBarrage':
    'WP Barrage: WP in ciascuno dei nove esagoni del Barrage; solo da un esagono abilitato al Barrage (E12.6, C1.71).',
  'screen.obaMission.preRegDirect': 'FFE:1 su un esagono Pre-Registered',
  'screen.obaMission.preRegDirectHint':
    "Nessuno SR: l'AR in un esagono Pre-Registered diventa un FFE:1 della missione di fuoco dichiarata; preciso con un dr ≤ 4 (C1.731, C1.732).",
  'screen.obaMission.preRegNone':
    'Non resta alcun esagono Pre-Registered a questa batteria (C1.73)',
  'screen.obaMission.cancelSr': 'Annulla lo SR',
  'screen.obaMission.cancelSrHint': 'Lo SR viene rimosso; si può piazzare di nuovo un AR (C1.336).',
  'screen.obaMission.cancelFfe': 'Annulla il FFE',
  'screen.obaMission.cancelFfeHint':
    'Il FFE viene rimosso e la missione di fuoco termina; bisogna pescare di nuovo per il Battery Access (C1.337, C1.35).',
  'screen.obaMission.ffeCSr': 'Sostituisci il FFE:C con uno SR',
  'screen.obaMission.ffeCSrHint': 'Uno SR prende il suo posto, da lasciare o Correggere (C1.341).',
  'screen.obaMission.ffeCConvert': 'Converti il FFE:C in FFE:1',
  'screen.obaMission.ffeCConvertHint':
    'Un nuovo FFE:1 nel suo esagono, della missione di fuoco annunciata ora (C1.342, C1.7).',
  'screen.obaMission.ffeCRemove': 'Rimuovi il FFE:C',
  'screen.obaMission.ffeCRemoveHint': 'Viene rimosso; si può piazzare un AR (C1.343).',
  'screen.obaMission.done': 'Finito per questa fase',
  'screen.obaMission.doneHint':
    'Le azioni OBA di questa batteria e del suo osservatore sono finite per questa fase (C1.21, C1.3, C1.322).',
  'screen.obaMission.stopPick': 'Smetti di scegliere un esagono',
  'screen.obaMission.stopPickHint': "Metti via l'AR per ora (Esc)",
  'screen.obaCancel.hint':
    "L'AR della {battery} in {hex} non ha trovato LOS dal suo osservatore. Puoi Annullare la missione di fuoco in corso di quella batteria: il suo SR o FFE viene rimosso e il suo Battery Access è perso (C1.3).",
  'screen.obaCancel.cancel': 'Annulla la missione di fuoco',
  'screen.obaCancel.keep': "Lasciala com'è",
  'screen.obaPreReg.hint':
    'Prima che uno dei due schieramenti si disponga, fai clic sugli esagoni della mappa che le tue batterie Pre-Registered conosceranno. Restano segreti finché una missione di fuoco non ne usa uno (C1.73). Fai di nuovo clic su un esagono scelto per toglierlo.',
  'screen.obaPreReg.battery': '{battery}: {hexes} ({n} di {of})',
  'screen.obaPreReg.clear': 'Cancella',
  'screen.obaPreReg.record': 'Registra',
  'screen.obaPreReg.recordHint': 'Registra questi esagoni, in segreto (C1.73)',
  'screen.obaPreReg.recordNotYet': 'Scegli prima gli esagoni Pre-Registered di ogni batteria',
  'screen.obaPreReg.barrage': '{hex}: esagoni Barrage ({n} di 2)',
  'screen.obaPreReg.barrageHint':
    'Abilita questo esagono al Barrage: fai clic sulla mappa su due esagoni adiacenti a esso e non tra loro (E12.2). Fai di nuovo clic per smettere.',
  'screen.obaPreReg.barrageRocket':
    'Una batteria OBA a razzi non può essere usata per alcun tipo di Barrage (E12.1)',
  'screen.obaPreReg.barragePicking':
    'Fai clic su due esagoni adiacenti a {hex} e non tra loro: il suo allineamento di Barrage (E12.2). Tutti gli esagoni abilitati al Barrage di una batteria hanno lo stesso allineamento.',
  'screen.obaPreReg.barrageNotAdjacent':
    "Un esagono Barrage è adiacente all'esagono Pre-Registered (E12.2)",
  'screen.obaPreReg.barrageTwo':
    'Due esagoni Barrage: fai prima di nuovo clic su uno per toglierlo (E12.2)',
  'screen.obaPreReg.barrageAdjacentPair':
    'I due esagoni Barrage non possono essere adiacenti tra loro (E12.2)',
  'screen.obaPreReg.barrageHalf': 'Scegli il secondo esagono Barrage, o togli il primo (E12.2)',
  'screen.creepRecord.hint':
    "Prima di qualsiasi schieramento, registra in segreto sulla mappa il tuo Creeping Barrage: il suo esagono Pre-Registered, il suo allineamento di Barrage parallelo al bordo da cui entrano le tue unità, il suo Aiming Hex sul bordo opposto lungo un Hex Grain di quell'esagono, quando Corregge e per quanti turni di gioco (E12.71).",
  'screen.creepRecord.battery': '{battery}: da {hex} verso {aim}, {turns} turni di gioco',
  'screen.creepRecord.pickHex': 'Esagono Pre-Registered',
  'screen.creepRecord.pickHexHint':
    "Fai clic sull'esagono su cui cade per primo; l'Aiming Hex si sposta sul più vicino possibile (E12.71)",
  'screen.creepRecord.pickGrain': 'Allineamento di Barrage',
  'screen.creepRecord.pickGrainHint':
    "Fai clic su due esagoni adiacenti all'esagono Pre-Registered, non tra loro, in linea parallela al tuo bordo d'ingresso (E12.2, E12.71)",
  'screen.creepRecord.pickAim': 'Aiming Hex',
  'screen.creepRecord.pickAimHint':
    "Fai clic su un esagono del bordo opposto lungo un Hex Grain o un Alternate Hex Grain dell'esagono Pre-Registered (E12.71)",
  'screen.creepRecord.pickingHex': "Fai clic sull'esagono Pre-Registered sulla mappa.",
  'screen.creepRecord.pickingGrain':
    "Fai clic sugli esagoni Barrage accanto all'esagono Pre-Registered ({n} di 2).",
  'screen.creepRecord.pickingAim': "Fai clic sull'Aiming Hex sul bordo opposto.",
  'screen.creepRecord.noAim':
    'Nessun esagono del bordo opposto si trova lungo un Hex Grain di questo esagono (E12.71)',
  'screen.creepRecord.notParallel':
    'Il suo allineamento di Barrage deve essere parallelo al bordo da cui entrano le tue unità (E12.71)',
  'screen.creepRecord.modeFfe12': 'Corregge nella PFPh e nella DFPh ("FFE:1-2")',
  'screen.creepRecord.modeFfe1': 'Corregge solo nella PFPh ("FFE:1")',
  'screen.creepRecord.modeHint':
    'Alterna tra correzioni solo nella tua PFPh e nella tua PFPh e DFPh (E12.71, E12.731)',
  'screen.creepRecord.turns': '{n} turni di gioco',
  'screen.creepRecord.turnsHint':
    'I turni di gioco in cui è usato, inclusi i pre-turni di gioco (E12.71, E12.76)',
  'screen.creepRecord.turnsMin': 'Viene usato per almeno un turno di gioco (E12.71)',
  'screen.creepRecord.turnsMax': 'Non più turni di gioco di quanti ne abbia lo scenario',
  'screen.creepRecord.record': 'Registra',
  'screen.creepRecord.recordHint': 'Registra il Creeping Barrage, in segreto (E12.71)',
  'screen.creepCorrect.hint':
    '{battery} Corregge di due esagoni lungo il suo Hex Grain verso il suo Aiming Hex; due esagoni sono validi: fai clic su uno sulla mappa (E12.74).',
  'screen.obaMission.notNow': 'Non ora: attendi la tua decisione',
  'screen.chit.deselect': 'Deseleziona',
  'screen.chit.select': 'Seleziona',
  'screen.chit.passTo': 'Passa a…',
  'screen.chit.drop': 'Lascia',
  'screen.chit.dropHint': 'Lascialo in questo esagono',
  'screen.chit.destroy': 'Distruggi',
  'screen.chit.destroyHint':
    "Distruggilo perché il nemico non possa usarlo; conta come uso di un'arma (SK1 4.0; Gun come SW, SK4 1.2.6)",
  'screen.chit.repair': 'Ripara',
  'screen.chit.selfRallyMust': 'Auto-raduno (obbligatorio)',
  'screen.chit.selfRallyMustHint':
    "Un commissario politico demoralizzato deve sempre tentare l'auto-raduno: se non lo fai, il tiro viene fatto alla fine della tua RPh (ASLRB A25.221)",
  'screen.chit.selfRally': 'Auto-raduno',
  'screen.chit.volBreak': 'Demoralizzarsi volontariamente',
  'screen.chit.ralliedBy': 'Radunato da {leader}',
  'screen.chit.routed': 'In rotta in questa fase',
  'screen.chit.routedHint': 'Finito per questa Rout Phase',
  'screen.chit.stays': 'Resta (nessuna rotta)',
  'screen.recover.byHint': 'da {unit}',
  'screen.recover.by': 'Da {unit}',
  'screen.recover.pickHint': "Scegli l'unità che la porterà",
  'screen.recover.group': 'Recupera',
  'screen.deploy.group': 'Dispiega…',
  'screen.deploy.recombineGroup': 'Ricombina…',
  'screen.wheelEmpty.over': 'La partita è finita.',
  'screen.wheelEmpty.resolving': 'Gli ultimi risultati sono ancora in corso di visualizzazione.',
  'screen.wheelEmpty.waiting': 'In attesa dello schieramento {side}.',
  'screen.wheelEmpty.endPhase': 'Quando hai finito, {label} è nella barra in alto.',
  'screen.wheelEmpty.answer': 'Rispondi nel pannello a destra.',
  'screen.wheelEmpty.answerOnMap': 'Rispondi sulla mappa in {hex}, bordato in ambra.',
  'screen.readout.offboard': 'fuori mappa',
  'screen.readout.control': 'controllo {side}',
  'screen.bypassConfirm.label': 'Conferma Bypass',
  'screen.bypassConfirm.bypass': 'Bypass',
  'screen.bypassConfirm.dash': 'Dash',
  'screen.pointPick.label': 'Scegli il punto',
  'screen.pointPick.text':
    "{hex}: traccia la LOS fino al centro dell'esagono o a un angolo numerato (ASLRB A4.34)",
  'screen.pointPick.centre': "Centro dell'esagono",
  'screen.dialog.cancel': 'Annulla',
  'screen.dialog.goBack': 'Indietro',
  'screen.czSettings.title': 'Occultamento',
  'screen.czSettings.ask': 'Chiedi ogni volta',
  'screen.czSettings.askHelp':
    "Disattivato (“Non chiedere”): i tuoi ordini permanenti, impostati sulla ruota di ogni pila, rispondono alle scelte che si presentano alle tue unità “?” e nascoste mentre l'avversario attende, e il tuo cecchino usa ogni dr effettivo invece di rinunciarvi per riposizionarsi (A14.2). Attivato: ti viene chiesto, sulla mappa. Un test del cecchino dopo un attacco del cecchino nemico (A14.4) viene chiesto in entrambe le modalità; senza risposta, non viene fatto. In ogni caso l'avversario attende gli stessi pochi secondi, quindi l'attesa non rivela nulla (A12.1, nota 18).",
  'screen.czSettings.searchCasualty': 'Tira per le perdite da perlustrazione',
  'screen.czSettings.searchCasualtyHelp':
    "Il tuo ordine permanente quando il nemico perlustra o rastrella dove hai diritto a un dr di perdite da perlustrazione: attivato, viene tirato; disattivato, no (ASLRB A12.154 “may”). La finestra si apre in entrambi i casi, quindi l'avversario non ne ricava nulla.",
  'screen.integrity.attempt': 'Tenta',
  'screen.integrity.decline': 'Rifiuta',
  'screen.wreckAsk.title': 'Due veicoli in {hex}',
  'screen.wreckAsk.text':
    'Ogni schieramento può avere un solo veicolo per esagono alla fine della Movement Phase. Uno di questi deve essere girato sul lato relitto (SK4 3.3.2).',
  'screen.wreckAsk.moveOnText': "Oppure fai uscire dall'esagono quello che non ha ancora mosso.",
  'screen.wreckAsk.wreck': 'Riduci {vehicle} a relitto',
  'screen.wreckAsk.wreckMoved': 'Riduci {vehicle} a relitto (ha mosso in questa fase)',
  'screen.wreckAsk.wreckThere': 'Riduci {vehicle} a relitto (già presente)',
  'screen.wreckAsk.moveOn': 'Fanne uscire uno',
  'screen.blaze.title': 'Incendio: uscire o restare?',
  'screen.blaze.text':
    'La fanteria in un incendio deve uscirne entro la fine di questa Rout Phase o viene eliminata (ASLRB B25.4). Le unità pinned e quelle in mischia non possono uscire.',
  'screen.blaze.at': '{hex} · incendio',
  'screen.blaze.atLevel': '{hex} livello {level} · incendio',
  'screen.blaze.break': 'Demoralizzati ed esci in rotta',
  'screen.blaze.moveOut': 'Esci verso {hex}',
  'screen.blaze.stay': 'Resta (eliminata alla fine della RtPh)',
  'screen.deploySplit.title': 'Dividi {unit}: ripartisci le sue armi',
  'screen.deploySplit.kicker': 'Rally Phase',
  'screen.deploySplit.text':
    'I possedimenti di uno squad vengono redistribuiti liberamente tra i suoi half-squad quando si dispiega (ASLRB A1.31). Scegli con quale half-squad va ogni arma; vale solo se il NTC riesce.',
  'screen.deploySplit.first': 'Half-squad 1',
  'screen.deploySplit.second': 'Half-squad 2',
  'screen.deploySplit.roll': 'Tira il NTC',
  'screen.fortConfirm.title': 'Pedine di fortificazione inutilizzate',
  'screen.fortConfirm.kicker': 'Schieramento iniziale',
  'screen.fortConfirm.text':
    "Confermare ora fa perdere ciò che resta nel vassoio ({rule}): le pedine non schierate all'inizio dello scenario non vengono piazzate in seguito.",
  'screen.fortConfirm.confirm': 'Conferma comunque',
  'screen.fortConfirm.back': 'Torna al vassoio',
  'screen.routAsk.title': 'Rotta in {hex}?',
  'screen.routAsk.warn':
    '{unit} terminerebbe la rotta in {hex}: da lì non potrebbe andare oltre, e {hex} è accanto a {enemy}.',
  'screen.routAsk.warnIn':
    '{unit} terminerebbe la rotta in {hex}: da lì non potrebbe andare oltre, e {hex} è accanto a {enemy} in {enemyHex}.',
  'screen.routAsk.rule':
    "Un'unità demoralizzata che termina la Rout Phase adiacente a un'unità nemica nota non demoralizzata viene eliminata per mancata rotta (SK1 3.6).",
  'screen.routAsk.confirm': 'Rotta lì ed eliminazione',
  'screen.endAsk.offBoard': 'fuori mappa',
  'screen.endAsk.anyway': '{label} comunque',
  'screen.side.showWaiting': 'Mostra il pannello degli ordini: la partita aspetta te',
  'screen.side.show': 'Mostra il pannello degli ordini',
  'screen.side.orders': 'Ordini',
  'screen.side.lobby': '← Lobby',
  'screen.side.undo': 'Annulla',
  'screen.side.askUndo': 'Chiedi al tuo avversario di annullare la tua ultima azione',
  'screen.side.hideHint': 'Nascondi il pannello degli ordini per dare più spazio alla mappa',
  'screen.side.hide': 'Nascondi il pannello degli ordini',
  'screen.result.win': 'Vittoria: {side}',
  'screen.result.draw': 'Pareggio',
  'screen.resolving.who': 'Risoluzione',
  'screen.resolving.title': 'I dadi rotolano',
  'screen.resolving.hint':
    "La mappa segue i tiri man mano che vengono rivelati. Gli ordini riprendono quando viene mostrato l'ultimo.",
  'screen.resolving.skipHint': "Mostra subito l'esito (i tiri restano nel registro dei dadi)",
  'screen.resolving.skip': "Vai all'esito ▸",
  'screen.panel.theirOrders': '{side} — i loro ordini',
  'screen.panel.waitingOrders': '{side} — in attesa dei loro ordini',
  'screen.panel.yourOrders': '{side} — i tuoi ordini',
  'screen.panel.czAnswerOnMap':
    "{title}. Rispondi sulla mappa in {hex}: le scelte sono sull'esagono, bordato in ambra.",
  'screen.panel.theirPlaced':
    '{placed} piazzate finora. Le loro pedine compaiono man mano che le posano, sbiadite finché non confermano.',
  'screen.panel.theirTray': 'Le loro unità da piazzare',
  'screen.panel.theirTrayHint':
    'Ciò che devono ancora posare. Una pedina già piazzata appare attenuata e mostra il suo esagono.',
  'screen.panel.theirFortifyLocations':
    'Scelgono le loro Location fortificate prima di schierare le unità. La scelta è segreta: nulla di ciò che scelgono viene mostrato qui, e una fortificazione viene rivelata solo quando conta.',
  'screen.panel.theirFortifyBuildings':
    'Scelgono i loro edifici fortificati prima di schierare le unità. La scelta è segreta: nulla di ciò che scelgono viene mostrato qui, e una fortificazione viene rivelata solo quando conta.',
  'screen.panel.watching': 'Stai guardando questa partita.',
  'screen.panel.theyAct': 'La mappa si aggiorna appena agiscono.',
  'screen.panel.nowMoving':
    'In movimento: {units} in {hex}, rimasti lì quando la pila si è divisa, con i MF che restano loro (SK1 3.3). Fai clic su un esagono per farli proseguire; Fine movimento li ferma per questa fase.',
  'screen.panel.goingOn':
    'Proseguono solo {units}: il prossimo passo li porta avanti, e {waiting} attendono in {hex} per muovere dopo con i MF rimasti (SK1 3.3). Spunta tutte le unità per tenere unita la pila.',
  'screen.hwDraft.title': 'Ondata umana',
  'screen.hwDraft.hint':
    "Guida {leader}. Fai clic sui tuoi esagoni sulla mappa per spuntarne le unità (una catena di tre o più esagoni adiacenti, in media due MMC per esagono), su un esagono nemico per il bersaglio (un'unità deve vederlo entro 8 esagoni), poi su una pedina di direzione HW per l'Hex Grain. Dichiarala sulla ruota del leader (ASLRB A25.23, A25.231).",
  'screen.hwDraft.mmc': {
    one: '{mmc} MMC in {count} esagono (media {average}).',
    other: '{mmc} MMC in {count} esagoni (media {average}).',
  },
  'screen.hwDraft.target': 'Bersaglio: {hex}.',
  'screen.hwDraft.noTarget': 'Bersaglio: ancora nessuno.',
  'screen.hwDraft.grainChosen': {
    one: 'Hex Grain: scelto ({count} candidato).',
    other: 'Hex Grain: scelto ({count} candidati).',
  },
  'screen.hwDraft.grainDrawn': {
    one: 'Hex Grain: {count} candidato tracciato sulla mappa.',
    other: 'Hex Grain: {count} candidati tracciati sulla mappa.',
  },
  'screen.hwDraft.noGrain': 'Hex Grain: ancora nessuno.',
  'screen.hwImpulse.title': 'Ondata umana — impulso {n}',
  'screen.hwImpulse.hint':
    "Verso {hex}. Ogni unità HW fa una sola cosa per impulso: le Location verdi sono in avanti, quelle ambra sono Location laterali con un'unità nemica, un anello rosso indica dove deve entrare (ASLRB A25.233); le azioni nell'esagono (salire o scendere, reticolato, trinceramento) e l'abbandono di una SW sono sulla sua ruota. Un'unità con una sola opzione si muove da sola. Poi il difensore può sparare su ogni Location HW (ASLRB D14.32).",
  'screen.hwImpulse.progress': '{done} di {total} fatte in questo impulso.',
  'screen.hwImpulse.progressNow':
    "{done} di {total} fatte in questo impulso; ora {unit} (fai clic su un altro esagono HW per scegliere un'altra unità).",
  'screen.hwImpulse.mfLeft': '{mf} MF rimasti',
  'screen.hwImpulse.done': 'fatto',
  'screen.hwImpulse.stays': 'resta',
  'screen.banzaiDraft.clickTarget': "Fai clic sull'esagono nemico a cui punta la carica",
  'screen.banzaiDraft.title': 'Carica Banzai',
  'screen.banzaiDraft.hint':
    'Guida {leader}. Bersaglio: {hex}. Spunta le unità che caricano, o fai clic sui loro esagoni sulla mappa: una catena di fanteria giapponese adiacente, in Good Order e che non ha mosso. Basta che una di esse veda il bersaglio entro 8 esagoni (SK4 8.1.8.6).',
  'screen.banzaiDraft.hintNoTarget':
    'Guida {leader}. Bersaglio: fai clic su un esagono nemico sulla mappa. Spunta le unità che caricano, o fai clic sui loro esagoni sulla mappa: una catena di fanteria giapponese adiacente, in Good Order e che non ha mosso. Basta che una di esse veda il bersaglio entro 8 esagoni (SK4 8.1.8.6).',
  'screen.banzaiDraft.declare': 'Banzai!',
  'screen.banzaiImpulse.title': 'Carica Banzai — impulso {n}',
  'screen.banzaiImpulse.hint':
    "Bersaglio {hex}. Ogni unità muove di un esagono in questo impulso (verso il bersaglio, in un esagono nemico non più lontano da esso, o accanto a esso); un'unità che ha mosso attende le altre, poi il nemico può sparare su ogni esagono Banzai prima dell'impulso successivo. {moved} di {total} hanno mosso. Fai clic su un esagono verde per muovere {unit}, o su un esagono Banzai per scegliere un'altra unità.",
  'screen.banzaiImpulse.hintNext':
    "Bersaglio {hex}. Ogni unità muove di un esagono in questo impulso (verso il bersaglio, in un esagono nemico non più lontano da esso, o accanto a esso); un'unità che ha mosso attende le altre, poi il nemico può sparare su ogni esagono Banzai prima dell'impulso successivo. {moved} di {total} hanno mosso. Fai clic su un esagono verde per muovere l'unità successiva, o su un esagono Banzai per scegliere un'altra unità.",
  'screen.banzaiImpulse.mf': '{spent}/{allowance} MF',
  'screen.banzaiImpulse.moved': 'ha mosso',
  'screen.banzaiImpulse.endHint':
    'Termina la carica di questa unità accanto al bersaglio (SK4 8.1.8.6)',
  'screen.banzaiImpulse.end': 'Termina la carica qui',
  'screen.onceDr.title': 'Risolvi prima {rule}',
  'screen.onceDr.answerFirst': 'Rispondi a questa scelta prima di proseguire la fase.',
  'screen.onceDr.rule':
    'Turno di gioco {turn}: il dr deve essere < {turn}. Si può tirare una sola volta per partita; non tirarlo ora lo conserva per un turno successivo.',
  'screen.onceDr.ruleText': '{rule}: {text}',
  'screen.onceDr.skip': 'Non in questo turno',
  'screen.onceDr.roll': 'Tira il dr',
  'screen.leaderPtc.hint':
    '{leader}: 2d6 +1 contro il suo morale; se lo supera, è pinned per questo turno del giocatore.',
  'screen.leaderPtc.take': 'Fai il 1PTC',
  'screen.acq.hint':
    'Le unità acquisite da {gun} si sono separate. Tieni la pedina di bersaglio acquisito su una di esse (SK4 6.10): fai clic su un esagono ambra, o scegli qui. Le altre non sono più acquisite.',
  'screen.acq.keep': 'Tienila in {hex}: {units}',
  'screen.czRtph.hint': {
    one: "Prima del passo di rotta nemico: {units} vede un'unità nemica demoralizzata. Un'unità occultata viene ignorata nella Rout Phase (SK4 8.3.4): togli ora il \"?\" per essere un'unità nemica nota (DM, rotte forzate, Interdiction), o tienilo.",
    other:
      "Prima del passo di rotta nemico: {units} vedono un'unità nemica demoralizzata. Un'unità occultata viene ignorata nella Rout Phase (SK4 8.3.4): togli ora il \"?\" per essere un'unità nemica nota (DM, rotte forzate, Interdiction), o tienilo.",
  },
  'screen.czRtph.keep': "Mantieni l'occultamento",
  'screen.czRtph.drop': 'Togli il "?"',
  'screen.fortifyPanel.intro':
    '{step} Le tue unità vengono piazzate nel passo successivo, una volta confermata questa scelta; poi non potrà più essere cambiata.',
  'screen.fortifyPanel.stepLocations':
    'Passo 1 dello schieramento iniziale: scegli prima le Location fortificate.',
  'screen.fortifyPanel.stepBuildings':
    'Passo 1 dello schieramento iniziale: scegli prima gli edifici fortificati.',
  'screen.fortifyPanel.locHowTo':
    'Fai clic su un esagono di edificio verde per fortificarne il piano terra (ambra), di nuovo per aggiungere il livello 1 (viola, se la casa ne ha uno: prima il piano terra, ASLRB B23.912), di nuovo per annullare.',
  'screen.fortifyPanel.exactly': {
    one: 'Esattamente {count} Location: {chosen} scelte.',
    other: 'Esattamente {count} Location: {chosen} scelte.',
  },
  'screen.fortifyPanel.upTo': {
    one: 'Fino a {count} Location: {chosen} scelte.',
    other: 'Fino a {count} Location: {chosen} scelte.',
  },
  'screen.fortifyPanel.chosen': '{n} di {max}',
  'screen.fortifyPanel.then': 'Poi {label} nella barra in alto.',
  'screen.fortifyPanel.buildings': {
    one: 'Fai clic su un massimo di {max} edificio verde per fortificarlo (di nuovo per annullare), poi {label} nella barra in alto.',
    other:
      'Fai clic su un massimo di {max} edifici verdi per fortificarli (di nuovo per annullare), poi {label} nella barra in alto.',
  },
  'screen.fortifyPanel.open':
    "La scheda dello scenario impone la scelta: l'altro schieramento la vede.",
  'screen.fortifyPanel.secret': 'La scelta resta segreta finché non conta.',
  'screen.fortifyPanel.pickLoc': 'Fortificata: {loc}',
  'screen.fortifyPanel.pickBuilding': 'Fortificato: edificio {building}',
  'screen.fortifyPanel.undo': 'Annulla',
  'screen.fortifyPanel.noLoc': 'Ancora nessuna Location scelta',
  'screen.fortifyPanel.noBuilding': 'Ancora nessun edificio scelto',
  'screen.taskDialog.tickOne': "Spunta almeno un'unità",
  'screen.taskDialog.directs': 'dirige',
  'screen.taskDialog.declare': 'Dichiara (TI)',
  'screen.kindleDialog.need': 'DR ≥ {need}',
  'screen.kindleDialog.needDrm': 'DR ≥ {need} ({drms})',
  'screen.kindleDialog.molHint':
    'Prima un MOL Check: se riesce +2 a questo DR di incendio, se fallisce il tentativo prosegue senza DRM; nessun rischio di demoralizzarsi (ASLRB A22.613)',
  'screen.kindleDialog.withMol': 'con un MOL',
  'screen.kindleDialog.title': 'Appicca il fuoco in {hex}',
  'screen.kindleDialog.titleLevel': 'Appicca il fuoco in {hex} livello {level}',
  'screen.kindleDialog.terrain': '{title}: {terrain}, fattore di accensione {n}.',
  'screen.kindleDialog.director':
    '{leader} dirige (prima un NTC; il suo modificatore è invertito).',
  'screen.kindleDialog.prepFire':
    "Ogni unità spuntata viene marcata Prep Fire qualunque sia l'esito; tutti i tentativi qui vengono predesignati ora (ASLRB B25.11).",
  'screen.entrenchDialog.title': 'Trincerati in {hex}',
  'screen.entrenchDialog.terrain': '{title}: {terrain}.',
  'screen.entrenchDialog.terrainEnt': "{title}: {terrain}, qui c'è {name}.",
  'screen.entrenchDialog.terrainRoom': {
    one: "{title}: {terrain}, qui c'è {name} (posto per altri {count} squad).",
    other: "{title}: {terrain}, qui c'è {name} (posto per altri {count} squad).",
  },
  'screen.entrenchDialog.dig':
    'Un DR finale ≤ 5 scava una buca individuale 1S e vi mette sotto chi scava.',
  'screen.entrenchDialog.digGrow':
    'Un DR finale ≤ 5 scava una buca individuale 1S (ingrandendo questa di una taglia) e vi mette sotto chi scava.',
  'screen.entrenchDialog.director': '{leader} dirige ogni DR qui, è TI e va sotto insieme a loro.',
  'screen.entrenchDialog.ti':
    "Ogni unità spuntata è TI per il turno del giocatore qualunque sia l'esito (ASLRB B27.11, A4.8).",
  'screen.entrenchDialog.need': 'DR ≤ {need}',
  'screen.entrenchDialog.needDrm': 'DR ≤ {need} ({drms})',
  'screen.entrenchDialog.directs':
    'dirige: {drm} a ogni DR qui; TI, sotto la buca individuale con loro (ASLRB B27.11)',
  'screen.douse.noFlame': 'Qui non ci sono più fiamme',
  'screen.douse.title': "Combatti l'incendio in {hex}",
  'screen.douse.titleLevel': "Combatti l'incendio in {hex} livello {level}",
  'screen.douse.hint':
    '{title}: DR di sgombero {drm} · ≤ 2 spegne · 3–6 contiene per questo turno del giocatore. Le unità sono TI per il turno del giocatore; il DR viene fatto subito, senza spendere MF, quindi nessun fuoco può intercettarlo; un fallimento fa guadagnare una pedina Lavori (ASLRB B24.72, B24.8).',
  'screen.douse.hintDrms':
    '{title}: DR di sgombero {drm} ({drms}) · ≤ 2 spegne · 3–6 contiene per questo turno del giocatore. Le unità sono TI per il turno del giocatore; il DR viene fatto subito, senza spendere MF, quindi nessun fuoco può intercettarlo; un fallimento fa guadagnare una pedina Lavori (ASLRB B24.72, B24.8).',
  'screen.douse.foughtHint':
    'Ogni unità qui ha già combattuto queste fiamme, oppure nessuna può combatterle (ASLRB B24.72)',
  'screen.douse.flame': 'Fiamme {n}',
  'screen.douse.hampered': '(contenute)',
  'screen.douse.fought': '— già combattute da queste unità',
  'screen.clearance.toward': 'verso {hex}',
  'screen.clearance.hexside': "lato d'esagono {k}",
  'screen.clearance.wire': 'Sgombera il reticolato in {hex}',
  'screen.clearance.rubble': 'Sgombera le macerie in {hex}',
  'screen.clearance.mines': 'Bonifica il campo minato in {hex}',
  'screen.clearance.setDc': 'Sgombero della DC piazzata in {loc}',
  'screen.clearance.roadblock': 'Rimuovi il blocco stradale da {hex}',
  'screen.clearance.die':
    '{title}: DR finale ≤ 2 alla fine della CCPh · DRM {drm}, quindi un DR di {max} o meno.',
  'screen.clearance.dieDrms':
    '{title}: DR finale ≤ 2 alla fine della CCPh · DRM {drm} ({drms}), quindi un DR di {max} o meno.',
  'screen.clearance.ti':
    'Ogni unità spuntata è TI per il turno del giocatore (ASLRB A4.8); un fallimento fa guadagnare una pedina Lavori (ASLRB {rule}, B24.8).',
  'screen.clearance.tiMines':
    "Ogni unità spuntata è TI per il turno del giocatore (ASLRB A4.8); un 12 originale (11 o 12 se inesperta) infligge una riduzione per perdite a ogni sminatore; il successo piazza un Trail Break: si entra attraverso i suoi lati d'esagono al doppio dei MF senza subire attacchi, e una volta attraversato ogni lato d'esagono le mine spariscono; un fallimento fa guadagnare una pedina Lavori (ASLRB {rule}, B24.8).",
  'screen.clearance.tiHazardous':
    'Ogni unità spuntata è TI per il turno del giocatore (ASLRB A4.8); è Hazardous Movement fino al DR: -2 agli attacchi contro di loro, niente FFMO/FFNAM (ASLRB A4.62); un fallimento fa guadagnare una pedina Lavori (ASLRB {rule}, B24.8).',
  'screen.clearance.tiRubble':
    "Ogni unità spuntata è TI per il turno del giocatore (ASLRB A4.8); è Hazardous Movement fino al DR: -2 agli attacchi contro di loro, niente FFMO/FFNAM (ASLRB A4.62); spendono tutti i loro MF nell'esagono, e il successo piazza un Trail Break: si entra attraverso i suoi due lati d'esagono al costo precedente alle macerie; un fallimento fa guadagnare una pedina Lavori (ASLRB {rule}, B24.8).",
  'screen.clearance.trailAcross': 'Trail Break attraverso',
  'screen.clearance.hero': 'partecipa: -1 eroe (ASLRB A15.24)',
  'screen.hdChoice.hint':
    '{firer} spara a {vehicle}. {label}. Prendere lo scafo defilato, o invece il TEM {terrain} (+{tem} per colpire, ogni colpo conta)? (ASLRB B9.36, D4.2)',
  'screen.hdChoice.hullDown': 'Scafo defilato',
  'screen.hdChoice.inHex': "dell'esagono",
  'screen.hdChoice.inHexCap': "Dell'esagono",
  'screen.hdChoice.hdHint':
    'Conta solo un colpo alla torretta; niente TEM del Case Q, niente Height Advantage (ASLRB D4.2, D4.22)',
  'screen.hdChoice.hdNeed': 'Scafo defilato (colpisce con {need} o meno)',
  'screen.hdChoice.temHint':
    "Il TEM dell'esagono come DRM per colpire (Case Q); conta anche un colpo allo scafo (ASLRB B9.36, D4.2)",
  'screen.hdChoice.tem': 'TEM {terrain} +{tem}',
  'screen.hdChoice.temNeed': 'TEM {terrain} +{tem} (colpisce con {need} o meno)',
  'screen.gunDuel.hint':
    '{firer} dichiara un tiro contro {vehicle} (DRM di Gun Duel {drm}). Rispondere con un Gun Duel contro chi spara? Il DRM di Gun Duel più basso spara per primo; a parità si spareggia, dopo aver fatto entrambi i DR per colpire (ASLRB C2.2401).',
  'screen.gunDuel.hintAgain':
    '{firer} dichiara un altro tiro contro {vehicle} (DRM di Gun Duel {drm}, contando il suo ROF). Rispondere con un altro Gun Duel? Il ROF stampato di ciascuno conta come DRM negativo (ASLRB C2.2401).',
  'screen.gunDuel.declareFirst': 'Gun Duel, {ammo} ({drm}): spara per primo',
  'screen.gunDuel.declareSecond': 'Gun Duel, {ammo} ({drm}): spara dopo',
  'screen.gunDuel.declareDrOff': 'Gun Duel, {ammo} ({drm}): spareggio',
  'screen.gunDuel.declareHint':
    'Bounding First Fire contro chi spara senza cambio di CA; il tiro che spara per secondo è nullo se il suo tiratore viene prima eliminato, demoralizzato, stunned o shocked (ASLRB C2.2401)',
  'screen.gunDuel.declareMgFirst': 'Gun Duel, {mgs} ({drm}): spara per primo',
  'screen.gunDuel.declareMgSecond': 'Gun Duel, {mgs} ({drm}): spara dopo',
  'screen.gunDuel.declareMgDrOff': 'Gun Duel, {mgs} ({drm}): spareggio',
  'screen.gunDuel.attackShot': '{weapon} {ammo}',
  'screen.gunDuel.attackPf': 'PF ({unit})',
  'screen.gunDuel.bffFirst': 'Gun Duel, {attack} ({drm}): spara per primo',
  'screen.gunDuel.bffDrOff': 'Gun Duel, {attack} ({drm}): spareggio',
  'screen.gunDuel.declareBffHint':
    'Defensive First Fire contro il veicolo prima che spenda MP; il tiro che spara per secondo è nullo se il suo tiratore viene prima eliminato, demoralizzato, stunned o shocked (ASLRB C5.33, C2.2401)',
  'screen.gunDuel.declineBffHint': 'Il Bounding First Fire del veicolo viene risolto ora',
  'screen.gunDuel.decline': 'Nessun Gun Duel',
  'screen.gunDuel.declineHint':
    'Il tiro di Defensive First Fire viene risolto ora; il veicolo può ancora sparare più avanti durante il movimento',
  'screen.multipleHit.hintRoll':
    "{weapon} ha colpito {target} con doppi originali: due colpi (ASLRB C3.8). Tirare il secondo DR sull'IFT e usare l'uno o l'altro, o tenere il primo? Un DR uguale al SAN nemico attiva il suo cecchino anche se non usato (A14.1).",
  'screen.multipleHit.hintPick':
    '{weapon} ha colpito {target} con doppi originali: due colpi (ASLRB C3.8). Quale DR degli effetti usa il tiro?',
  'screen.multipleHit.roll': 'Tira il secondo DR',
  'screen.multipleHit.rollHint':
    "Tira un secondo DR sull'IFT, poi usa l'uno o l'altro (ASLRB C3.8)",
  'screen.multipleHit.keep': 'Tieni il primo: {option}',
  'screen.multipleHit.keepHint':
    "Usa il primo DR sull'IFT e non tirarne un secondo (Q&A su ASLRB A14.1 e C3.8)",
  'screen.multipleHit.useFirst': 'Primo colpo: {option}',
  'screen.multipleHit.useSecond': 'Secondo colpo: {option}',
  'screen.multipleHit.optionVtt': 'DR {dr}, {location} {facing}, TK {tk}: {result}',
  'screen.multipleHit.optionItt': 'DR {dr}: {result}',
  'screen.multipleHit.hull': 'scafo',
  'screen.multipleHit.turret': 'torretta',
  'screen.multipleHit.tk.kill': 'distrutto',
  'screen.multipleHit.tk.shock': 'Shock',
  'screen.multipleHit.tk.immobilized': 'Immobilized',
  'screen.multipleHit.tk.possibleShock': 'possibile Shock',
  'screen.multipleHit.tk.stun': 'Stun',
  'screen.multipleHit.tk.none': 'nessun effetto',
  'screen.multipleHit.tk.dud': 'colpo inesploso',
  'screen.waRph.hintAttacker':
    "Fine della Rally Phase: rivendica o rinuncia al Wall Advantage dai menu d'esagono delle tue unità accanto a un blocco stradale, poi prosegui (prima l'ATTACCANTE, poi il DIFENSORE; ASLRB B9.322).",
  'screen.waRph.hintDefender':
    "Fine della Rally Phase: rivendica o rinuncia al Wall Advantage dai menu d'esagono delle tue unità accanto a un blocco stradale, poi prosegui (il DIFENSORE, dopo l'ATTACCANTE; ASLRB B9.322).",
  'screen.waRph.done': 'Wall Advantage finito',
  'screen.ovrEvade.hint':
    "Lo {smc} in {hex} subisce un Overrun da {units}: resta e combatti (CC subito dopo il First Fire), o sgattaiola via, al riparo dal fuoco, verso un esagono scelto dall'ATTACCANTE (ASLRB A4.151).",
  'screen.czOvr.hint':
    "Il rilevamento ha rivelato solo un {who} in {hex}: apri il suo menu d'esagono per travolgerlo con un Overrun o tornare indietro (ASLRB A12.15).",
  'screen.ovrPlace.hint': 'Metti lo {smc} in uno degli esagoni ambra (ASLRB A4.151).',
  'screen.tpbf.fallback': 'TPBF obbligatorio (A8.312)',
  'screen.tpbf.fire': 'Spara (obbligatorio, A8.312)',
  'screen.tpbf.fireSw': 'Spara con ogni SW ({sw})',
  'screen.tpbf.rule':
    "Le unità nella Location in cui si è entrati devono sparare per prime (ASLRB A8.312): nessun altro First Fire, e niente Passa, finché non l'hanno fatto.",
  'screen.wireDrop.hint':
    '{unit} ha ottenuto {dr} al dr di uscita dal reticolato con {mf} MF rimasti. Lascia SW sopra il reticolato per liberare MF, oppure tienile e resta bloccata sopra per questa MPh (ASLRB B26.4).',
  'screen.wireDrop.leave': 'Lascia {sw} sul reticolato',
  'screen.wireDrop.keep': 'Tienile (resta bloccata)',
  'screen.breach.hintUnknown':
    "Se {hex} è una Location di edificio fortificato, il KIA vi apre una breccia: la linea di fuoco correva lungo un vertice d'esagono, quindi scegli quale dei suoi due lati d'esagono subirebbe la breccia (ASLRB B23.9221). Se lo sia o no resta segreto finché non viene rivelato (ASLRB B23.911).",
  'screen.breach.hint':
    "Il KIA in {hex} apre una breccia nella Location di edificio fortificato: la linea di fuoco correva lungo un vertice d'esagono, quindi scegli quale dei suoi due lati d'esagono subisce la breccia (ASLRB B23.9221).",
  'screen.breach.side': 'Il lato di {hex}',
  'screen.setupTray.title': 'Unità da piazzare',
  'screen.setupTray.setupHint':
    'Seleziona le pedine nel vassoio o nella scheda della pila, poi fai clic su un esagono verde, oppure trascinale lì. Prendere un\'unità include le sue armi. Togli la spunta all\'unità per spostare solo le sue armi. Fai clic più volte su una pila per scorrerne le pedine. Riporta qui una pedina piazzata per toglierla. Esc annulla la selezione.',
  'screen.setupTray.setupGunHint':
    'Seleziona le pedine nel vassoio o nella scheda della pila, poi fai clic su un esagono verde, oppure trascinale lì. Prendere un\'unità include le sue armi. Togli la spunta all\'unità per spostare solo le sue armi. Fai clic più volte su una pila per scorrerne le pedine. Riporta qui una pedina piazzata per toglierla. Esc annulla la selezione. Prendere un Gun seleziona anche il suo crew; togli la spunta a uno dei due per separarli. Fai clic sull\'anello intorno a un Gun piazzato per fissarne l\'arco di tiro.',
  'screen.setupTray.appearHint':
    "Schiera in un esagono verde ogni unità che compare in questo turno: gli esagoni della mappa indicati dalla sua scheda (compare lì, senza bordo da cui entrare). Un'arma va in un esagono con un'unità del suo gruppo, che poi la porta.",
  'screen.setupTray.appearSome':
    'Le unità che compaiono sulla mappa vanno negli esagoni verdi indicati dalla loro scheda.',
  'screen.setupTray.enterHint':
    "Schiera tutto ciò che entra in questo turno negli esagoni fuori mappa lungo il suo bordo d'ingresso (verdi). Da lì entrano nella Movement Phase, negli esagoni della mappa consentiti dalla scheda (blu dove li indica). Un'arma va in un esagono con un'unità del suo gruppo, che poi la porta.",
  'screen.setupTray.reserve':
    'fino a {mmc} MMC, {smc} SMC e {sw} SW possono restare qui senza essere piazzati; entrano al turno {turn} dal bordo {edges}.',
  'screen.setupTray.reserveLabel':
    '{label}: fino a {mmc} MMC, {smc} SMC e {sw} SW possono restare qui senza essere piazzati; entrano al turno {turn} dal bordo {edges}.',
  'screen.setupTray.with': 'con {unit}',
  'screen.setDcSetup.chooseDetonator':
    'Scegli il detonatore di ogni DC piazzata: "Detonatore…", poi una maniglia sulla mappa',
  'screen.setDcSetup.chooseDetonatorPlace':
    'Scegli il detonatore di ogni DC piazzata: "Detonatore…", poi una maniglia sulla mappa (piazza prima l\'unità: le maniglie sono sulla tua fanteria piazzata)',
  'screen.setDcSetup.title': 'DC piazzata',
  'screen.setDcSetup.specialRule': 'regola speciale',
  'screen.setDcSetup.hint':
    "{title} ({rule}: fino a {count}): una DC piazzata prima del gioco in una Location della tua area di schieramento, fatta esplodere dal turno 1 dall'unità che registri, a 2–6 esagoni in LOS, con un NTC: 36 FP a -3, nessun TEM (ASLRB A23.7, A23.71).",
  'screen.setDcSetup.hintHidden':
    "{title} ({rule}: fino a {count}, ciascuna nascosta se vuoi): una DC piazzata prima del gioco in una Location della tua area di schieramento, fatta esplodere dal turno 1 dall'unità che registri, a 2–6 esagoni in LOS, con un NTC: 36 FP a -3, nessun TEM (ASLRB A23.7, A23.71). Una nascosta non è vista da nessun altro finché non viene perlustrata o fatta esplodere (A23.72).",
  'screen.setDcSetup.placed': 'Piazzata in {loc}, detonatore {detonator}',
  'screen.setDcSetup.placedHidden': 'Piazzata in {loc} (nascosta), detonatore {detonator}',
  'screen.setDcSetup.unitDc': 'DC di {unit}',
  'screen.setDcSetup.dc': 'DC',
  'screen.setDcSetup.inLoc': 'in {loc} · ▸ {detonator}',
  'screen.setDcSetup.detonatorHint':
    "Poi fai clic sulla maniglia dell'unità che la fa esplodere (Esc o un clic altrove le chiude)",
  'screen.setDcSetup.detonator': 'Detonatore…',
  'screen.setDcSetup.hidden': 'nascosta',
  'screen.setDcSetup.takeBack': 'Ritira',
  'screen.setDcSetup.setHint':
    "Poi fai clic su un esagono verde: la DC va nella sua Location al piano terra (la sua ruota la sposta in un'altra Location dell'esagono)",
  'screen.setDcSetup.clickHex': 'Fai clic su un esagono verde…',
  'screen.setDcSetup.set': 'Piazza questa DC',
  'screen.setDcSetup.sendHint':
    'Invia ora le DC piazzate e i loro detonatori; le unità seguono con Conferma schieramento',
  'screen.setDcSetup.send': 'Piazza la DC',
  'screen.setupDeploy.refused': 'Dispiega squad: {why}',
  'screen.setupDeploy.quota':
    "Dispiega squad ({rule}: fino a {max} su {total}, gratis, senza leader né test di compito; {used} divisi). Uno squad mantiene esagono e armi nella prima metà; la seconda va nel vassoio; a ciascuna si possono poi dare le armi dell'altra. Annulla ripristina una divisione.",
  'screen.setupDeploy.unitIn': '{unit} in {hex}',
  'screen.setupDeploy.aslHint': 'Sostituisci questo squad con due half-squad (ASLRB A2.9)',
  'screen.setupDeploy.asl': 'Dispiega in 2 HS',
  'screen.setupDeploy.rule':
    '{rule}: puoi dividere fino a {max} squad in due half-squad ciascuno durante lo schieramento iniziale ({used} su {total} divisi). Uno squad mantiene esagono e armi nella prima metà; la seconda va nel vassoio. Annulla ripristina una divisione.',
  'screen.setupDeploy.usmc':
    'SK4 8.4: un 7-6-8 dello U.S. Marine Corps in Good Order può dispiegarsi in due half-squad 3-4-8 durante lo schieramento. Lo squad mantiene esagono e armi nella prima metà; la seconda va nel vassoio. Annulla ripristina una divisione.',
  'screen.setupDeploy.skHint': 'Sostituisci questo squad con due half-squad',
  'screen.setupDeploy.sk': 'dividi in 2 HS',
  'screen.caFacing.hint':
    "Orientamento di {unit} in {hex}: fai clic su un segmento dell'anello intorno al suo esagono per puntarne l'arco di tiro lungo quel vertice d'esagono (passa sopra uno per vedere l'anteprima dell'arco).",
  'screen.caFacing.turret':
    "Orientamento della torretta di {unit} in {hex}: fai clic su un segmento dell'anello intorno al suo esagono per puntarne l'arco di tiro lungo quel vertice d'esagono (passa sopra uno per vedere l'anteprima dell'arco).",
  'screen.caFacing.later': 'Più tardi',
  'screen.setupGuns.entry': '{gun} in {hex}: {arc}',
  'screen.setupGuns.needsCa': 'arco di tiro da fissare',
  'screen.hiddenSetup.forces':
    "{rule}: {groups} si schierano nascosti: il motore tiene loro e le loro armi fuori dalla mappa del nemico finché non sparano o muovono, o un'unità nemica entra o tenta di entrare nel loro esagono (o li vede in Open Ground).",
  'screen.hiddenSetup.forcesTerrain':
    "{rule}: {groups} si schierano nascosti ovunque siano piazzati in terreno di occultamento (giungla, bambù, kunai, palme, capanne), allo scoperto altrove: il motore tiene loro e le loro armi fuori dalla mappa del nemico finché non sparano o muovono, o un'unità nemica entra o tenta di entrare nel loro esagono (o li vede in Open Ground).",
  'screen.hiddenSetup.list': 'Nascosti: {units}.',
  'screen.hiddenSetup.lead': '{rule}: {how}',
  'screen.hiddenSetup.leadQuota': '{rule}: {quota} {how}',
  'screen.hiddenSetup.quota':
    'fino a {se} di MMC ({used} usati; i leader con loro, i Gun in HIP gratis) possono schierarsi nascosti:',
  'screen.hiddenSetup.se': { one: '{count} squad equivalente', other: '{count} squad equivalenti' },
  'screen.hiddenSetup.byDefault':
    "le unità piazzate si schierano nascoste con le loro armi, fuori dalla mappa del nemico finché non sparano o muovono o un'unità nemica le trova. Fai clic destro su una pila e scegli {label} per mostrarla.",
  'screen.hiddenSetup.byDefaultOutside':
    "le unità piazzate fuori dall'Open Ground si schierano nascoste con le loro armi, fuori dalla mappa del nemico finché non sparano o muovono o un'unità nemica le trova. Fai clic destro su una pila e scegli {label} per mostrarla.",
  'screen.hiddenSetup.onRequest':
    "fai clic destro su una pila e scegli {label} per tenerla, con le sue armi, fuori dalla mappa finché non spara o muove o un'unità nemica la trova.",
  'screen.hiddenSetup.onRequestOutside':
    "fai clic destro su una pila fuori dall'Open Ground e scegli {label} per tenerla, con le sue armi, fuori dalla mappa finché non spara o muove o un'unità nemica la trova.",
  'screen.concealSetup.asl':
    'Occultamento (ASLRB A12.12): il tuo OB ha {counters} ({used} usate), da piazzare nei terreni elencati in rosso sulla Terrain Chart (un esagono di strada nel bosco o strada nel frutteto per un veicolo, A12.2): fai clic destro su una pila lì e scegli {label}, o aggiungi pile fittizie (A12.11).',
  'screen.concealSetup.sk':
    'Occultamento (SK4 8.3): il tuo OB ha {counters} ({used} usate), una per pila schierata in terreno di occultamento (giungla, palme, kunai, bambù, capanne, edifici): fai clic destro su una pila lì e scegli {label}.',
  'screen.concealSetup.counters': { one: '{count} pedina “?”', other: '{count} pedine “?”' },
  'screen.concealSetup.conceal': 'Occulta',
  'screen.setupProgress.hint':
    '{placed} piazzate · {confirm} nella barra in alto quando sono tutte posate, o clic destro sulla mappa per confermare o piazzare automaticamente il resto.',
  'screen.setupProgress.hintReserve':
    '{placed} piazzate · {confirm} nella barra in alto quando sono tutte posate (o il resto è tenuto in riserva), o clic destro sulla mappa per confermare o piazzare automaticamente il resto.',
  'screen.dcPending.title': 'Piazzamento DC:',
  'screen.dcPending.into': '{placer} sta piazzando una DC in {loc}.',
  'screen.dcPending.intoVehicle': '{placer} sta piazzando una DC in {loc} contro {vehicle}.',
  'screen.dcPending.breach':
    '{placer} sta piazzando una DC per aprire una breccia in {hex} da {loc}.',
  'screen.dcPending.breachVehicle':
    '{placer} sta piazzando una DC per aprire una breccia in {hex} da {loc} contro {vehicle}.',
  'screen.dcPending.rule':
    'Viene piazzata solo se chi la piazza è ancora non demoralizzato e non pinned una volta terminato il tuo Defensive First Fire (SK4 4.3): sparagli ora per fermarlo.',
  'screen.fireLane.hint':
    'Piazza la Fire Lane della {mg}: passa sopra un esagono cerchiato su un allineamento illuminato per vederne il FP, fai clic per sceglierlo (L/R sceglie il lato di un Alternate Hex Grain), poi ✓ Piazza sulla mappa. Clic destro o Esc annulla (ASLRB A9.22, A9.221).',
  'screen.rofResidual.hint':
    "{weapons} ha mantenuto il sua cadenza di tiro e non c'è più nulla a cui sparare in {hex}. Mantieni il ROF (l'arma resta senza marcatore e può sparare di nuovo in questa fase), o rinunciaci per lasciare lì il Residual FP dell'attacco per la prossima unità che entra (SK1 3.3.1).",
  'screen.rofResidual.hintYours':
    "La tua arma ha mantenuto il sua cadenza di tiro e non c'è più nulla a cui sparare in {hex}. Mantieni il ROF (l'arma resta senza marcatore e può sparare di nuovo in questa fase), o rinunciaci per lasciare lì il Residual FP dell'attacco per la prossima unità che entra (SK1 3.3.1).",
  'screen.pfPanel.title': 'Panzerfaust',
  'screen.pfPanel.aimingAt': 'Bersaglio',
  'screen.pfPanel.aimVehicle': 'un veicolo (HEAT To Kill 31)',
  'screen.pfPanel.aimInfantry': "fanteria in un edificio o un Gun (16 FP su un'unità)",
  'screen.pfPanel.fromBuilding': "Dall'edificio",
  'screen.pfPanel.backblast': "Backblast sull'esagono (1 FP, dr colorato)",
  'screen.pfPanel.noBackblast': '+2 per colpire, nessun Backblast',
  'screen.pfPanel.check': 'Check del PF',
  'screen.pfPanel.needs': 'serve {need}',
  'screen.pfPanel.toHit': 'Per colpire',
  'screen.pfPanel.shotsLeft': 'Colpi rimasti',
  'screen.pfPanel.shotsOf': '{left} di {cap}',
  'screen.pfPanel.hintMoving':
    "Fai clic destro sulla pila in movimento e scegli {label}. Prima viene il check: ≥ 4 non trova alcun PF (l'unità non ha sparato e nessun colpo viene usato), un 6 originale la rende pinned.",
  'screen.pfPanel.hintTarget':
    "Fai clic destro sull'esagono bersaglio e scegli {label}. Prima viene il check: ≥ 4 non trova alcun PF (l'unità non ha sparato e nessun colpo viene usato), un 6 originale la rende pinned.",
  'screen.composer.target': 'Bersaglio',
  'screen.composer.firing': 'Sparano',
  'screen.composer.directedBy': 'Diretto da',
  'screen.composer.noLeader': 'nessun leader',
  'screen.composer.spray': '{hex} e {other} (Spraying Fire, A9.5)',
  'screen.composer.readyMoving':
    "Marcato e pronto: fai clic sulla pila in movimento per sparare. Fai clic destro su un'altra tua pila per aggiungerla al Fire Group (indicando il suo leader se il fuoco è diretto), o sulla pila che spara per annullare.",
  'screen.composer.readyEnemy':
    "Marcato e pronto: fai clic sull'esagono nemico per sparare. Fai clic destro su un'altra tua pila per aggiungerla al Fire Group (indicando il suo leader se il fuoco è diretto), o sulla pila che spara per annullare.",
  'screen.composer.howToFire':
    'Fai clic destro sulla tua pila (o tienila premuta) e scegli {fire} (diretto da un leader se vuoi), o {gun} per un Gun. Togli prima la spunta alle unità nella scheda della pila per sparare solo con alcune di esse.',
  'screen.composer.fireGun': 'Spara col Gun…',
  'screen.composer.orPass': 'Oppure Passa (barra in alto o P).',
  'screen.moveComposer.start':
    'Fai clic destro su una pila e scegli {move}, o {moveAs} Double Time (CX) o Assault Movement. Spunta le unità nella scheda della pila per muoverne solo alcune. Poi fai clic sugli esagoni verdi.',
  'screen.moveComposer.exitHint':
    "Le unità lasciano la mappa dagli esagoni viola: porta una pila su uno di essi, poi fai clic sull'esagono verde oltre il bordo della mappa per far uscire tutta la pila.",
  'screen.moveComposer.moving': 'In movimento',
  'screen.moveComposer.mpLeft': 'MP rimasti',
  'screen.moveComposer.leftOf': '{left} di {allowance}',
  'screen.moveComposer.leftOfSpent': '{left} di {allowance} · {spent} spesi',
  'screen.moveComposer.status': 'Stato',
  'screen.moveComposer.stopped': 'fermo',
  'screen.moveComposer.started': 'in movimento',
  'screen.moveComposer.notStarted': 'non partito',
  'screen.moveComposer.dummyAs': 'una pila di esche da ⅝" che muove come {name}',
  'screen.moveComposer.vca': 'VCA {spine}',
  'screen.moveComposer.turret': 'torretta {spine}',
  'screen.moveComposer.delay': 'Attesa',
  'screen.moveComposer.delayHint':
    "Spendi MP restando fermo: una sola occasione di Defensive First Fire per tutta l'attesa; gli MP contano per il DRM del Bounding First Fire",
  'screen.moveComposer.delayAllHint': 'Spendi qui in attesa il resto degli MP',
  'screen.moveComposer.delayAll': 'tutti ({left})',
  'screen.moveComposer.mp': 'MP',
  'screen.moveComposer.go': 'Vai',
  'screen.moveComposer.bffMg': "Bounding First Fire con le MG: fai clic sull'esagono bersaglio.",
  'screen.moveComposer.stoppedHint':
    '{title} fai clic destro sul veicolo e {start} prima di ruotare lo scafo o ripartire (ASLRB D2.12: un veicolo non in Motion paga un MP di avvio per entrare in un esagono o cambiare VCA).',
  'screen.moveComposer.stoppedTitle': 'Fermo:',
  'screen.moveComposer.drive':
    "Fai clic su un esagono verde davanti per avanzare (entro l'arco di tiro del veicolo).",
  'screen.moveComposer.enterHex':
    "Quando disponibile, usa {enterHex} qui sopra per scegliere una destinazione e spendere più del minimo all'ingresso (SK4 3.3.2).",
  'screen.moveComposer.turn':
    "Le maniglie {hull} accanto al veicolo ruotano lo scafo (1 MP per vertice d'esagono) e quelle {turret} la torretta (gratis); oppure fai clic su un esagono vicino fuori dall'arco per ruotare lo scafo da quella parte, o premi {q}/{e} e {a}/{d}.",
  'screen.moveComposer.hullHandles': 'SCAFO',
  'screen.moveComposer.turretHandles': 'TORRETTA',
  'screen.moveComposer.vehicleMenu':
    'Fai clic destro sul veicolo per {stop}, passare {ceBu}, sparare {bff} o {end}.',
  'screen.moveComposer.stop': 'fermarti',
  'screen.moveComposer.ceBu': 'CE/BU',
  'screen.moveComposer.bff': 'Bounding First Fire',
  'screen.moveComposer.endTheMove': 'terminare il movimento',
  'screen.moveComposer.delayHow':
    'Da fermo, può spendere in {delay} un numero qualsiasi di MP in una volta ({s} per 1 MP, o la riga Attesa qui sopra); un veicolo che non si ferma mai termina in Motion (SK4 3.3.2).',
  'screen.moveComposer.mode': 'Modalità',
  'screen.moveComposer.assaultHint':
    "SK1 3.3: al massimo un esagono, e il movimento non può usare tutti i MF di un'unità; niente FFNAM contro di essa",
  'screen.moveComposer.doubleTimeHint':
    "SK1 3.3: +2 MF; le unità sono CX dall'inizio del movimento",
  'screen.moveComposer.assault': 'Assault Movement (1 esagono, 1 MF tenuto)',
  'screen.moveComposer.doubleTime': 'Double Time (+2 MF, CX)',
  'screen.moveComposer.mfLeft': 'MF rimasti',
  'screen.moveComposer.roadBonus':
    "(+1 per un passo su strada: ogni lato d'esagono finora è una strada, SK1 1.1.1)",
  'screen.moveComposer.smoke': 'Smoke',
  'screen.moveComposer.smokeNotTried': 'non ancora tentato',
  'screen.moveComposer.smokeTried': 'tentato (una volta per unità per MPh)',
  'screen.moveComposer.smokeTriedBy': 'tentato da {tried}; {rest} possono ancora tentare',
  'screen.moveComposer.woodsRoad': 'Strada nel bosco',
  'screen.moveComposer.woodsRoadRoad':
    'Sulla strada: nessun TEM del bosco e -1 FFMO contro un tiratore che non la vede attraverso gli alberi',
  'screen.moveComposer.woodsRoadWoods': 'Nel bosco: +1 TEM del bosco',
  'screen.moveComposer.orchardRoad': 'Strada nel frutteto',
  'screen.moveComposer.orchardRoadRoad':
    'Sulla strada: -1 FFMO contro un tiratore la cui LOS resta sulla strada',
  'screen.moveComposer.orchardRoadOrchard': 'Nel frutteto: niente FFMO, nessun bonus stradale',
  'screen.moveComposer.bypass': {
    one: "{hex} · {sides} ({count} lato d'esagono) · {cost} MF",
    other: "{hex} · {sides} ({count} lati d'esagono) · {cost} MF",
  },
  'screen.moveComposer.nextIn': 'Poi in {hex}',
  'screen.moveComposer.bypass2nd': "un 2° lato d'esagono non costa nulla in più",
  'screen.moveComposer.bypass3rd':
    "un 3° lato d'esagono raddoppia il Bypass di {hex} a {mf} MF: +{base} MF (ASLRB A4.31)",
  'screen.moveComposer.bypassMore':
    "gli ulteriori lati d'esagono non costano nulla in più (il raddoppio è pagato)",
  'screen.moveComposer.mustLeave': 'Deve uscire',
  'screen.moveComposer.mustLeaveEnter':
    'non può terminare il movimento in Bypass (ASLRB A4.32): entra in {hex} ({mf} MF)',
  'screen.moveComposer.mustLeaveOr':
    'non può terminare il movimento in Bypass (ASLRB A4.32): entra in {hex} ({mf} MF) o spostati verso {exits}',
  'screen.moveComposer.stuck': {
    one: '{units} non ha più MF per alcun esagono da qui.',
    other: '{units} non hanno più MF per alcun esagono da qui.',
  },
  'screen.moveComposer.leaveStuck': {
    one: 'Lasciala qui, prosegui con {rest}',
    other: 'Lasciale qui, prosegui con {rest}',
  },
  'screen.moveComposer.exitUnitHint':
    "Lascia la mappa qui (costa i MF per entrare nell'esagono fuori mappa)",
  'screen.moveComposer.manhandle':
    "Manhandling di {gun}: fai clic su un esagono verde per spingerlo lì, con l'orientamento attuale o girato in un'altra direzione (MF doppi, un DR contro M{m}). Fai clic destro sulla pila per {end}.",
  'screen.moveComposer.endItsMove': 'terminarne il movimento',
  'screen.manhandle.push': 'Spingi il Gun in {hex}',
  'screen.manhandle.pushHint':
    'Il Gun mantiene il suo arco di tiro. MF doppi, un DR contro il suo M# (SK4 6.5)',
  'screen.manhandle.pushTurn': 'Spingi il Gun in {hex} e ruotalo',
  'screen.manhandle.pushTurnHint':
    "Scegli il nuovo arco di tiro sull'anello, poi si effettua la spinta: il Gun ruota solo se la spinta riesce (SK4 6.5)",
  'screen.manhandle.turnNote':
    'spingilo in {hex} orientato in questa direzione, se la spinta riesce',
  'screen.moveComposer.everyPush': 'Ogni spinta qui: {drms}.',
  'screen.moveComposer.noLaborCx': 'nessun DRM di lavori, CX, aiutanti o munizioni scarse',
  'screen.moveComposer.pushRoadblock':
    "Attraversare un lato d'esagono con un blocco stradale noto aggiunge +2 (ASLRB C10.3).",
  'screen.moveComposer.dashTo':
    "Dash verso {hex} (ASLRB A4.63): più percorsi vi conducono; fai clic sull'esagono di strada ambra per attraversarlo, o su un angolo numerato di un esagono strada nel bosco o strada tra edifici per fare un Dash attorno al suo ostacolo in Bypass (Q&A su A4.63). La pila entra subito nella Location della strada, e il suo passo successivo può essere solo {hex}. Un altro esagono ambra cambia l'esagono d'arrivo; Esc torna indietro.",
  'screen.moveComposer.dash':
    "Dash (ASLRB A4.63): fai clic su un esagono ambra oltre la strada per dichiarare lì il Dash; la pila entra subito sulla strada, e il suo passo successivo può essere solo quell'esagono. Esc per annullare.",
  'screen.moveComposer.click': 'Fai clic sugli esagoni verdi per muovere.',
  'screen.moveComposer.clickExit':
    "Fai clic sugli esagoni verdi per muovere; da un esagono viola la pila può lasciare la mappa: fai clic sull'esagono verde oltre il bordo della mappa, o fai clic destro sulla pila e scegli Esci dalla mappa.",
  'screen.moveComposer.menu':
    'Fai clic destro sulla pila per {end}, lanciare Smoke, piazzare una DC, recuperare una SW o uscire dalla mappa.',
  'screen.moveComposer.menuLeave':
    'Fai clic destro sulla pila per {end}, lasciare indietro alcune unità (spuntale prima), lanciare Smoke, piazzare una DC, recuperare una SW o uscire dalla mappa.',
  'screen.moveComposer.smokePlan':
    'Lancio congiunto, {mf} MF per tutta la pila: {throws}. Il difensore può sparare sulla pila una volta fatti tutti i tiri.',
  'screen.moveComposer.smokeNext':
    "Fai clic sull'esagono bersaglio del {kind} (ambra) per {unit} (dr {kind} ≤ {need}): 1 MF in questo esagono, 2 MF accanto, per tutta la pila.",
  'screen.moveComposer.smokeNextAsl':
    "Fai clic sull'esagono bersaglio del {kind} (ambra) per {unit} (dr {kind} ≤ {need}): 1 MF nella Location della pila stessa, 2 MF in qualsiasi altra, per tutta la pila.",
  'screen.moveComposer.smokeAnother':
    "Un'altra unità lancia dopo quando si fa clic sulla sua maniglia accanto alla pila.",
  'screen.moveComposer.smokeOthers':
    'Altre unità possono poi lanciare per gli stessi MF (ASLRB A4.2).',
  'screen.moveComposer.smokeKinds':
    '"Smoke…" e "WP…" sulla ruota cambiano il tipo del prossimo lancio.',
  'screen.moveComposer.smokeReach':
    'Un esagono che le granate non possono raggiungere ne indica il motivo; Esc torna al movimento.',
  'screen.moveComposer.smokeThrow':
    'LANCIA, accanto alla pila sulla mappa, effettua i tiri; Esc li annulla.',
  'screen.moveComposer.dcTarget':
    "Fai clic sull'esagono bersaglio della DC (ambra; un AFV nemico lì è il bersaglio).",
  'screen.rallyComposer.hint':
    'Fai clic destro su una pila con unità demoralizzate per radunarle, recuperare armi o passare oggetti.',
  'screen.rallyComposer.selfRally': "{unit} può tentare l'auto-raduno",
  'screen.rallyComposer.rally': '{leader} può radunare {unit}',
  'screen.routComposer.routing': 'In rotta',
  'screen.routComposer.refigured':
    'La sua destinazione viene ricalcolata da qui (ASLRB A10.51; il registro dice perché): designa la nuova, un esagono illuminato sulla mappa (un livello di edificio tramite la sua maniglia) o dalla sua ruota.',
  'screen.routComposer.mayStop':
    'Può terminare la rotta qui, o proseguire dritta verso un altro esagono di edificio o bosco (SK1 3.6).',
  'screen.routComposer.stopWhy': '{why}. Fai clic su un esagono ambra per proseguire la rotta.',
  'screen.routComposer.notReachedEnds':
    "Non ha raggiunto un esagono di edificio o bosco in cui può fermarsi ({ends}, marcati FINE ROTTA): fai clic su un esagono ambra per proseguire la rotta. L'Open Ground alla vista di un nemico in grado di sparare significa Interdiction.",
  'screen.routComposer.notReached':
    "Non ha raggiunto un esagono di edificio o bosco in cui può fermarsi (marcati FINE ROTTA): fai clic su un esagono ambra per proseguire la rotta. L'Open Ground alla vista di un nemico in grado di sparare significa Interdiction.",
  'screen.routComposer.stopHere': 'Fermati qui',
  'screen.routComposer.endHereHint':
    'Ridotta a HS dal campo minato: può proseguire la rotta o terminarla qui (ASLRB B28.413)',
  'screen.routComposer.endHere': 'Termina la rotta qui',
  'screen.routComposer.designate':
    "Prima designa la sua destinazione (ASLRB A10.51): quelle legali sono illuminate con i loro MF, un livello di edificio tramite la maniglia sul suo esagono. Passa sopra una per vedere il percorso e dove potrebbe cadere l'Interdiction; fai clic per designarla. Deve poi tentare di raggiungerla: gli esagoni ambra sono i passi che ancora lo permettono.",
  'screen.routComposer.hint':
    "Le unità marcate {must} devono andarsene (rosse sulla mappa). Fai clic su un'unità demoralizzata e poi su un esagono ambra per farla avanzare di un esagono alla volta, o fai clic destro sul suo esagono. Deve dirigersi verso l'edificio o il bosco più vicino (marcato FINE ROTTA): il percorso lo scegli tu. Passa sopra un esagono per vedere perché è vietato.",
  'screen.routComposer.mustRout': 'deve andare in rotta',
  'screen.routComposer.oneAtATime':
    "{title} (SK1 3.6; solo un leader può accompagnarne una): parte la prima selezionata che può entrare nell'esagono su cui fai clic, e le altre attendono la fine della sua rotta.",
  'screen.routComposer.oneAtATimeTitle': 'Le unità demoralizzate vanno in rotta una alla volta',
  'screen.routComposer.done': 'fatto',
  'screen.routComposer.notOver': 'in rotta — non ancora finita',
  'screen.routComposer.mustRoutReason': 'deve andare in rotta — {reason}',
  'screen.routComposer.staysNoDm': 'resta — nessun DM',
  'screen.routComposer.staysMelee': 'resta — in mischia',
  'screen.routComposer.mayRout': 'può andare in rotta',
  'screen.routComposer.escortHint':
    "Un leader in Good Order può andare in rotta con l'unità: il suo DRM aiuta nel MC di Interdiction, ma muore se fallisce (SK1 3.6)",
  'screen.routComposer.goesAlong': '{leader} la accompagna',
  'screen.routComposer.noBroken': 'Nessuna unità demoralizzata',
  'screen.routComposer.lowCrawlHint':
    "Una rotta di un solo esagono che usa tutti i MF e non può subire Interdiction; deve comunque dirigersi verso l'edificio o il bosco più vicino (SK1 3.6)",
  'screen.routComposer.lowCrawl': 'Low Crawl',
  'screen.routComposer.lowCrawlOn': '— un clic su un esagono ambra vi fa un Low Crawl',
  'screen.advanceComposer.hint':
    'Seleziona le unità (fai clic su di esse, o clic destro sulla pila e scegli {label}) e fai clic su un esagono verde adiacente.',
  'screen.ccComposer.hex':
    "Fai clic destro su un esagono di combattimento ravvicinato (rosso sulla mappa) e scegli {label}: {hexes}. L'ordine lo scegli tu.",
  'screen.ccComposer.announce':
    "Prima delle dichiarazioni in {hex}, annuncia nel pannello: trascina un'unità nella tua zona di ritirata per ritirarsi dalla mischia (ASLRB A11.2), un leader nella zona solitaria per attaccare da solo (A11.14). Un'unità demoralizzata deve ritirarsi (A11.16).",
  'screen.ccComposer.withdrawInfiltration':
    "Infiltrazione (ASLRB A11.22): trascina un'unità nella tua zona di ritirata (o fai clic su di essa lì), poi fai clic sulla sua Location sulla mappa; quelle accessibili sono illuminate.",
  'screen.ccComposer.withdraw':
    "Il combattimento ravvicinato è finito: trascina un'unità nella tua zona di ritirata (o fai clic su di essa lì), poi fai clic sulla sua Location sulla mappa; quelle accessibili sono illuminate.",
  'screen.ccComposer.arrange':
    "Prima del combattimento ravvicinato in {hex}, puoi trascinare un leader su uno dei tuoi squad nel pannello: attacca e difende con l'unità con cui è impilato.",
  'screen.ccComposer.declare':
    "Trascina le tue unità e i loro bersagli in gruppi d'attacco nel pannello, poi bloccali. Ogni unità attacca una volta ed è attaccata una volta (SK1 3.8).",
  'screen.ccComposer.declareOvr':
    "{title}, nella MPh: trascina le tue unità e i loro bersagli in gruppi d'attacco nel pannello, poi bloccali. Ogni unità attacca una volta ed è attaccata una volta (SK1 3.8).",
  'screen.ccComposer.ovrTitle': 'CC di Overrun di fanteria (A4.152)',
  'screen.endHint.press': 'Premi {label} nella barra in alto.',
  'screen.fortList.locations': {
    one: 'Location fortificata {side}',
    other: 'Location fortificate {side}',
  },
  'screen.fortList.buildings': {
    one: 'Edificio fortificato {side}',
    other: 'Edifici fortificati {side}',
  },
  'screen.fortList.ssr': '(SSR)',
  'screen.fortList.secret': '(segreto)',
  'screen.fortList.revealed': 'rivelato',
  'screen.fortList.hidden': 'nascosto',
  'screen.fortList.building': 'Edificio {building}',
  'screen.decisionTitle.firstFireEnding': 'Movimento finito: Defensive First Fire?',
  'screen.decisionTitle.firstFire': 'Defensive First Fire?',
  'screen.decisionTitle.rofResidual': 'Mantenere il ROF o lasciare il Residual FP?',
  'screen.decisionTitle.concealRtph': "Rout Phase: togliere l'occultamento?",
  'screen.decisionTitle.motionFacing': 'In Motion: quale orientamento?',
  'screen.decisionTitle.setup': 'Schieramento iniziale dello scenario',
  'screen.decisionTitle.appearAll': 'Schiera i rinforzi sulla mappa',
  'screen.decisionTitle.offboard': 'Schiera i rinforzi fuori mappa',
  'screen.decisionTitle.appearSome': 'Schiera i rinforzi',
  'screen.decisionTitle.fortifyLocsSecret': 'Fortifica Location (segreto)',
  'screen.decisionTitle.fortifyLocs': 'Fortifica Location',
  'screen.decisionTitle.fortifyBuilding': 'Fortifica un edificio',
  'screen.decisionTitle.fortifyBuildingsSecret': 'Fortifica edifici (segreto)',
  'screen.decisionTitle.breach': "Breccia: quale lato d'esagono?",
  'screen.decisionTitle.wire': 'Reticolato: lasciare PP sopra?',
  'screen.decisionTitle.czOvr': 'Rilevamento: travolgere lo SMC con un Overrun o tornare indietro?',
  'screen.decisionTitle.ovrEvade': 'Overrun: restare o sgattaiolare via?',
  'screen.decisionTitle.ovrPlace': 'Overrun: dove va lo SMC?',
  'screen.decisionTitle.boreSight': 'Location di Bore Sight (C6.42)',
  'screen.decisionTitle.bombard': "Bombardamento: designa l'area (C1.81)",
  'screen.decisionTitle.sniperPlace': 'Piazza la pedina del cecchino (A14.2)',
  'screen.decisionTitle.sniperReposition': 'Riposiziona la pedina del cecchino (A14.2)',
  'screen.decisionTitle.sniperChoice': 'Scegli il bersaglio del cecchino (A14.2)',
  'screen.decisionTitle.tpbf': 'TPBF obbligatorio (A8.312)',
  'screen.decisionTitle.blaze': 'Incendio: uscire o restare?',
  'screen.decisionTitle.volBreak': 'Rout Phase: demoralizzarsi volontariamente? (A10.41)',
  'screen.decisionTitle.scatterPlan': 'Pile ed esagoni di raduno',
  'screen.decisionTitle.scatterRoll': 'Disperdi il gruppo successivo',
  'screen.decisionTitle.entryGroups': "Gruppi d'ingresso (segreto)",
  'screen.decisionTitle.entryTurns': "Turni d'ingresso (segreto)",
  'screen.decisionTitle.secretLength': 'Durata della partita (segreta)',
  'screen.decisionTitle.entryStretch': 'Dove entra la forza',
  'screen.decisionTitle.ccHex': 'Ordine dei combattimenti ravvicinati',
  'screen.decisionTitle.obaCancel': 'Annullare la missione di fuoco?',
  'screen.decisionTitle.obaPreReg': 'Esagoni Pre-Registered',
  'screen.decisionTitle.creepRecord': 'Registrazione del Creeping Barrage',
  'screen.decisionTitle.creepCorrect': 'Correzione del Creeping Barrage',
  'screen.decisionTitle.planeMistake': 'Mistaken Attack',
  'screen.decisionTitle.acq': 'Bersaglio acquisito',
  'screen.decisionTitle.ccAnnounce': 'Annuncia le ritirate dal combattimento ravvicinato',
  'screen.decisionTitle.ccWithdraw': 'Ritirata dal combattimento ravvicinato',
  'screen.decisionTitle.ccArrange': 'Disponi i leader per il combattimento ravvicinato',
  'screen.decisionTitle.ccDeclare': 'Dichiara il combattimento ravvicinato',
  'screen.decisionTitle.surrender': 'Resa: prendere i prigionieri o rifiutare (A20.21, A20.3)',
  'screen.decisionTitle.multipleHit': 'Colpi multipli: quale DR degli effetti? (C3.8)',
  'screen.decisionTitle.gunDuel': 'Gun Duel? (C2.2401)',
  'screen.decisionTitle.hobHarden': 'Heat of Battle: Battle Hardening o rifiuto? (A15.3)',
  'screen.decisionTitle.integrity': 'Battlefield Integrity: tentare di recuperare ELR? (A16.3)',
  'screen.decisionTitle.berserkKeep': 'Berserk: quale SW tiene? (A15.431)',
  'screen.decisionTitle.capture': "Cattura: cedi un'unità (A20.22)",
  'screen.decisionTitle.escape': 'Fuga: i prigionieri ci provano (A20.55)',
  'screen.decisionTitle.guard': 'Prigionieri: quale unità li sorveglia? (A20.5)',
  'screen.decisionTitle.rearm': 'Riarmarsi con quale pedina? (A20.551)',
  'screen.log.title': 'Registro',
  'screen.reinf.title': 'Rinforzi',
  'screen.reinf.drOnTurn': '{dr} al turno {turn}',
  'screen.reinf.bySsrHint':
    'Entra solo quando la sua regola speciale lo fa entrare (vedi il briefing)',
  'screen.reinf.orderHint': "{rule}: il dr dell'ordine d'ingresso decide il turno",
  'screen.reinf.chartDrHint': 'Entra con un dr ≤ {chart}',
  'screen.reinf.timesHint':
    'Dal turno {from}: entra con un dr < {times} × il numero del turno in corso, tirato nella Rally Phase del suo schieramento',
  'screen.reinf.turnHint': 'Dal turno {from}: entra con un dr < il numero del turno in corso',
  'screen.reinf.afterFireHint':
    '{rule}: entra nel turno successivo al primo attacco di fuoco dello schieramento {side}',
  'screen.reinf.turnDr': 'T{turn} dr',
  'screen.reinf.fromDr': 'T{from}+ dr',
  'screen.reinf.afterFire': 'dopo il fuoco',
  'screen.reinf.turn': 'T{turn}',
  'screen.reinf.dr': 'dr',
  'screen.reinf.anyEdge': 'qualsiasi bordo',
  'screen.reinf.edge': 'bordo {edge}',
  'screen.reinf.setup': 'schieramento',
  'screen.reinf.enter': 'ingresso',
  'screen.reinf.secretHint': "Il loro turno e bordo d'ingresso sono segreti (SSR)",
  'screen.reinf.secretTurn': {
    one: '{count} unità che entra in un turno segreto',
    other: '{count} unità che entrano in un turno segreto',
  },
  'screen.reinf.secretTurnPlace': {
    one: '{count} unità che entra in un turno e in un luogo segreti',
    other: '{count} unità che entrano in un turno e in un luogo segreti',
  },
  'screen.reinf.chartHint':
    '{rule}: un tiro su {chart}, una volta schierato lo schieramento {side}, decide quanti',
  'screen.reinf.chartHintAny':
    '{rule}: un tiro su una tabella, una volta schierato lo schieramento {side}, decide quanti',
  'screen.reinf.chart': 'tabella',
  'screen.reinf.variableHint': '{rule}: un dr prima della Rally Phase decide quanti ({chart})',
  'screen.setupRules.within': 'Entro {range} esagoni da {hex}: {counts}',
  'screen.setupRules.stackingAsl':
    'Impilamento: 3 squad equivalenti (cinque SMC = un HS) e 4 SMC per Location; nessuno può schierarsi in sovraimpilamento, in gioco è consentito di più con penalità (ASLRB A2.9, A5)',
  'screen.setupRules.stacking': 'Impilamento: 3 squad equivalenti e 4 leader per esagono',
  'screen.banzaiWheel.charge': 'Carica Banzai ({leader})',
  'screen.banzaiWheel.chargeHint':
    'Guida una catena di unità adiacenti in Good Order contro un nemico entro 8 esagoni in LOS: 8 MF, +1 al morale, niente pin, un esagono per impulso, dritti verso il bersaglio (SK4 8.1.8.6)',
} satisfies TranslationOf<typeof english>;
