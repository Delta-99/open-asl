import type { TranslationOf } from '..';
import type { hud as english } from '../en/hud';

/** The Italian text of src/hud: ASL's terms of art and abbreviations stay in English. */
export const hud = {
  'hud.compassRose.title': "{north} · clicca per ruotare la mappa (Maiusc-clic nell'altro senso)",
  'hud.compassRose.label': 'Bussola: {north}. Ruota la mappa in senso orario',
  'hud.compassRose.n': 'N',
  'hud.compassRose.e': 'E',
  'hud.compassRose.s': 'S',
  'hud.compassRose.w': 'O',
  'hud.mapDisplayMenu.units': 'Unità',
  'hud.mapDisplayMenu.statusMarkers': 'Segnalini di stato',
  'hud.mapDisplayMenu.objectives': 'Obiettivi di vittoria (VC)',
  'hud.mapDisplayMenu.controlMarkers': 'Segnalini di controllo',
  'hud.mapDisplayMenu.title':
    'Mostra o nascondi unità, segnalini di stato, obiettivi di vittoria e segnalini di controllo',
  'hud.mapDisplayMenu.markers': 'Segnalini',
  'hud.mapDisplayMenu.label': 'Visualizzazione mappa',
  'hud.mapDisplayMenu.showOnMap': 'Mostra sulla mappa',
  'hud.mapDisplayMenu.hint':
    'Tieni premuto T per vedere il terreno; tieni premuto M per nascondere i segnalini di stato.',
  'hud.weatherChip.ringSe': 'SE',
  'hud.weatherChip.ringS': 'S',
  'hud.weatherChip.ringSw': 'SO',
  'hud.weatherChip.ringNw': 'NO',
  'hud.weatherChip.ringN': 'N',
  'hud.weatherChip.ringNe': 'NE',
  'hud.weatherChip.southEast': 'sud-est',
  'hud.weatherChip.south': 'sud',
  'hud.weatherChip.southWest': 'sud-ovest',
  'hud.weatherChip.northWest': 'nord-ovest',
  'hud.weatherChip.north': 'nord',
  'hud.weatherChip.northEast': 'nord-est',
  'hud.weatherChip.windToward': "{wind} verso il lato d'esagono {direction}",
  'hud.weatherChip.gustsLine':
    'Raffiche in questo turno del giocatore: ogni incendio si propaga sottovento, uno di essi di due esagoni (ASLRB B25.651)',
  'hud.weatherChip.ecLine':
    "EC {name} ({drm} ai DR per appiccare il fuoco e di propagazione dell'incendio, non verso un edificio)",
  'hud.weatherChip.ringLine': "DRM di propagazione dell'incendio per lato d'esagono: {ring}",
  'hud.weatherChip.heavyLine':
    'Vento forte: niente Smoke; un incendio si propaga direttamente nei suoi tre esagoni sottovento e mai controvento (B25.63)',
  'hud.weatherChip.weather': 'Meteo: {weather}',
  'hud.weatherChip.wx': 'METEO',
  'hud.weatherChip.night': 'Notte',
  'hud.weatherChip.breeze': 'Brezza',
  'hud.weatherChip.heavy': 'Vento forte',
  'hud.weatherChip.gusts': 'Raffiche',
  'hud.weatherChip.ecTitle': 'Condizioni ambientali: {name}',
  'hud.weatherChip.ec': 'EC {drm}',
  'hud.hud.areasGroup': '{clear} su {total} {label} liberi ({need} richiesti)',
  'hud.hud.areasTitle': '{groups} · clicca per i dettagli',
  'hud.hud.areasTitleLost':
    '{groups}; equivalenti Squad persi: {side} {mine}, nemico {theirs} (devono essere meno) · clicca per i dettagli',
  'hud.hud.vpTitle':
    'Punti vittoria fatti uscire dallo schieramento {side} · clicca per le unità che compongono il totale',
  'hud.hud.vpTitleArmor':
    'Punti vittoria fatti uscire dallo schieramento {side} ({afv} da AFV; ne servono almeno {goal}) · clicca per le unità che compongono il totale',
  'hud.hud.mmcTitle': 'MMC persi dallo schieramento {side} · clicca per il registro',
  'hud.hud.mmcTitleWins':
    "MMC persi dallo schieramento {side} (deve averne persi meno dei {other} dell'altro schieramento) · clicca per il registro",
  'hud.hud.cvpTitle':
    'Punti vittoria per perdite accumulati dallo schieramento {side} · clicca per le pedine che compongono il totale',
  'hud.hud.pointsTitle':
    'Punti vittoria dello schieramento {side} (vince a fine partita con {goal}) · clicca per le fonti',
  'hud.hud.areaTitle':
    'VP della fanteria in Good Order dello schieramento {side}, {label} (vince a fine partita con {goal}) · clicca per le unità',
  'hud.hud.fpPendingTitle':
    'Valutato a fine partita: FP che le unità in Good Order dello schieramento {side} che vedono {label} potrebbero dirigervi, contro {goal} (nessuna LOS viene verificata prima)',
  'hud.hud.fpTitle':
    'FP che le unità in Good Order dello schieramento {side} che vedono {label} potrebbero dirigervi (vince a fine partita con {goal}) · clicca per le unità',
  'hud.hud.afvTitle':
    '{eliminated} AFV nemici eliminati, contro {lost} AFV persi · lo schieramento {side} vince se ne ha di più · clicca per il registro',
  'hud.hud.afvTitleExits':
    '{eliminated} AFV nemici eliminati + {exited} AFV propri usciti, contro {lost} AFV persi · lo schieramento {side} vince se ne ha di più · clicca per il registro',
  'hud.hud.clear': 'Liberi',
  'hud.hud.lost': 'Persi',
  'hud.hud.vs': 'contro {n}',
  'hud.hud.mmcLost': 'MMC persi',
  'hud.hud.fp': 'FP',
  'hud.hud.vp': 'VP',
  'hud.hud.afv': 'AFV',
  'hud.hud.cvp': 'CVP',
  'hud.hud.ratingsTitle':
    'Experience Level Rating (ELR) e Sniper Activation Number (SAN) di ogni schieramento',
  'hud.hud.elrTitle':
    "ELR {side} {elr}: se un'unità fallisce un test di morale di più di questo valore, viene sostituita da una di qualità inferiore",
  'hud.hud.elrTitleChanged':
    "ELR {side} {elr} sulla scheda; ora {now} (ASLRB A16.2, A20.4): se un'unità fallisce un test di morale di più di questo valore, viene sostituita da una di qualità inferiore",
  'hud.hud.elr': 'ELR',
  'hud.hud.san': 'SAN',
  'hud.hud.na': 'N/D',
  'hud.hud.sniperPinnedTitle':
    'Cecchino {side} pinned: rinuncia a ogni ulteriore attacco e riposizionamento in questo turno del giocatore (ASLRB A14.31)',
  'hud.hud.sniperPinned': 'PINNED',
  'hud.hud.noBi': '{side}: nessuna Battlefield Integrity (ASLRB A16)',
  'hud.hud.bi': 'BI',
  'hud.hud.northUp': 'Il nord è in alto',
  'hud.hud.northRight': 'Il nord è a destra',
  'hud.hud.northDown': 'Il nord è in basso',
  'hud.hud.northLeft': 'Il nord è a sinistra',
  'hud.hud.northAngle': "Il nord è a {degrees}° in senso orario dall'alto",
  'hud.hud.briefingTitle': 'Briefing della missione (B)',
  'hud.hud.briefing': 'Briefing ▸',
  'hud.hud.turn': 'TURNO',
  'hud.hud.turnNow': 'Turno {turn}: turno del giocatore {side}',
  'hud.hud.halfTurn':
    'Il turno {turn} è un mezzo turno: lo gioca solo lo schieramento che muove per primo',
  'hud.hud.attacking': 'in attacco',
  'hud.hud.defending': 'in difesa',
  'hud.hud.playsSide': '{player} gioca lo schieramento {side}',
  'hud.hud.obaTitle':
    'Missioni di fuoco ({label}) rimaste allo schieramento {side}: {left} su {total} (una missione viene usata quando si stabilisce il contatto)',
  'hud.hud.obaTitlePending':
    "Missioni di fuoco ({label}) rimaste allo schieramento {side}: {left} su {total}; una è in arrivo e cadrà all'inizio della AFPh (una missione viene usata quando si stabilisce il contatto)",
  'hud.hud.oba': 'OBA',
  'hud.hud.noQuarterAlt': 'Dichiarato: nessuna pietà',
  'hud.hud.noQuarter': 'NESSUNA PIETÀ',
  'hud.hud.ammoTitle':
    "Lo schieramento {side} soffre di scarsità di munizioni (ASLRB A19.131): un 12 originale sull'IFT con FP intrinseco fa sostituire l'MMC che spara; B#/X# delle SW e Depletion Number ridotti di uno; niente Fire Lane",
  'hud.hud.ammoShort': 'MUNIZIONI {short}',
  'hud.hud.short': 'SCARSE',
  'hud.hud.pfTitle':
    'Colpi di Panzerfaust rimasti allo schieramento {side}: {left} su {cap} in questo scenario ({rule}; un colpo viene usato quando un PF check ne trova uno)',
  'hud.hud.pf': 'PF',
  'hud.hud.setup': 'SCHIERAMENTO',
  'hud.hud.phaseRPh': 'RPh',
  'hud.hud.phasePFPh': 'PFPh',
  'hud.hud.phaseMPh': 'MPh',
  'hud.hud.phaseDFPh': 'DFPh',
  'hud.hud.phaseAFPh': 'AFPh',
  'hud.hud.phaseRtPh': 'RtPh',
  'hud.hud.phaseAPh': 'APh',
  'hud.hud.phaseCCPh': 'CCPh',
  'hud.hud.endPhaseTitle': '{action} (anche nella ruota del clic destro)',
  'hud.hud.map': 'MAPPA',
  'hud.hud.rotateCcwTitle': 'Ruota la mappa in senso antiorario ([)',
  'hud.hud.rotateCcw': 'Ruota la mappa in senso antiorario',
  'hud.hud.rotateCwTitle': 'Ruota la mappa in senso orario (])',
  'hud.hud.rotateCw': 'Ruota la mappa in senso orario',
  'hud.hud.fx': 'FX',
  'hud.hud.fxFull': 'completi',
  'hud.hud.fxFast': 'rapidi',
  'hud.hud.fxOff': 'disattivati',
  'hud.hud.diceLogClose': 'Chiudi il registro dei dadi (L)',
  'hud.hud.diceLogOpen': 'Registro dei dadi: gli ultimi tiri (L)',
  'hud.hud.diceLog': 'Registro dei dadi',
  'hud.hud.dice': 'Dadi',
  'hud.hud.chartsTitle': 'Tabelle: IFT, To Hit, terreno e altro (C)',
  'hud.hud.charts': 'Tabelle',
  'hud.hud.controlsTitle': 'Comandi: tastiera e mouse (?)',
  'hud.hud.controls': 'Comandi',
  'hud.hud.settings': 'Impostazioni',
} satisfies TranslationOf<typeof english>;
