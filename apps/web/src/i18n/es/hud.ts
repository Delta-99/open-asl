import type { TranslationOf } from '..';
import type { hud as english } from '../en/hud';

/** The Spanish text of src/hud: ASL's terms of art and abbreviations stay in English. */
export const hud = {
  'hud.compassRose.title': '{north} · haz clic para girar el mapa (Mayús+clic en el otro sentido)',
  'hud.compassRose.label': 'Brújula: {north}. Girar el mapa en sentido horario',
  'hud.compassRose.n': 'N',
  'hud.compassRose.e': 'E',
  'hud.compassRose.s': 'S',
  'hud.compassRose.w': 'O',
  'hud.mapDisplayMenu.units': 'Unidades',
  'hud.mapDisplayMenu.statusMarkers': 'Marcadores de estado',
  'hud.mapDisplayMenu.objectives': 'Objetivos de victoria (VC)',
  'hud.mapDisplayMenu.controlMarkers': 'Marcadores de control',
  'hud.mapDisplayMenu.title':
    'Mostrar u ocultar unidades, marcadores de estado, objetivos de victoria y marcadores de control',
  'hud.mapDisplayMenu.markers': 'Marcadores',
  'hud.mapDisplayMenu.label': 'Visualización del mapa',
  'hud.mapDisplayMenu.showOnMap': 'Mostrar en el mapa',
  'hud.mapDisplayMenu.hint':
    'Mantén pulsada T para ver el terreno; mantén pulsada M para ocultar los marcadores de estado.',
  'hud.weatherChip.ringSe': 'SE',
  'hud.weatherChip.ringS': 'S',
  'hud.weatherChip.ringSw': 'SO',
  'hud.weatherChip.ringNw': 'NO',
  'hud.weatherChip.ringN': 'N',
  'hud.weatherChip.ringNe': 'NE',
  'hud.weatherChip.southEast': 'sudeste',
  'hud.weatherChip.south': 'sur',
  'hud.weatherChip.southWest': 'sudoeste',
  'hud.weatherChip.northWest': 'noroeste',
  'hud.weatherChip.north': 'norte',
  'hud.weatherChip.northEast': 'noreste',
  'hud.weatherChip.windToward': '{wind} hacia el lado de hexágono {direction}',
  'hud.weatherChip.gustsLine':
    'Rachas en este turno de jugador: cada incendio se propaga a favor del viento, uno de ellos dos hexágonos (ASLRB B25.651)',
  'hud.weatherChip.ecLine':
    'EC {name} ({drm} a los DR para prender fuego y de propagación del fuego, salvo hacia un edificio)',
  'hud.weatherChip.ringLine': 'DRM de propagación del fuego por lado de hexágono: {ring}',
  'hud.weatherChip.heavyLine':
    'Vientos fuertes: sin Smoke; un incendio se propaga directamente a sus tres hexágonos a favor del viento y nunca contra el viento (B25.63)',
  'hud.weatherChip.weather': 'Tiempo: {weather}',
  'hud.weatherChip.wx': 'TIEMPO',
  'hud.weatherChip.night': 'Noche',
  'hud.weatherChip.breeze': 'Brisa',
  'hud.weatherChip.heavy': 'Fuerte',
  'hud.weatherChip.gusts': 'Rachas',
  'hud.weatherChip.ecTitle': 'Condiciones ambientales: {name}',
  'hud.weatherChip.ec': 'EC {drm}',
  'hud.hud.areasGroup': '{clear} de {total} {label} despejados ({need} necesarios)',
  'hud.hud.areasTitle': '{groups} · haz clic para ver los detalles',
  'hud.hud.areasTitleLost':
    '{groups}; equivalentes de Squad perdidos: {side} {mine}, enemigo {theirs} (deben ser menos) · haz clic para ver los detalles',
  'hud.hud.vpTitle':
    'Puntos de victoria que el bando {side} ha sacado del mapa · haz clic para ver las unidades que forman el total',
  'hud.hud.vpTitleArmor':
    'Puntos de victoria que el bando {side} ha sacado del mapa ({afv} de ellos con AFV; deben ser al menos {goal}) · haz clic para ver las unidades que forman el total',
  'hud.hud.mmcTitle': 'MMC que ha perdido el bando {side} · haz clic para ver el registro',
  'hud.hud.mmcTitleWins':
    'MMC que ha perdido el bando {side} (debe haber perdido menos que los {other} del otro bando) · haz clic para ver el registro',
  'hud.hud.cvpTitle':
    'Puntos de victoria por bajas acumulados por el bando {side} · haz clic para ver las fichas que forman el total',
  'hud.hud.pointsTitle':
    'Puntos de victoria del bando {side} (gana al final de la partida con {goal}) · haz clic para ver el origen',
  'hud.hud.areaTitle':
    'VP de la infantería en Good Order del bando {side} {label} (gana al final de la partida con {goal}) · haz clic para ver las unidades',
  'hud.hud.fpPendingTitle':
    'Se juzga al final de la partida: FP que las unidades en Good Order del bando {side} que ven los {label} podrían dirigir contra ellos, frente a {goal} (no se comprueba ninguna LOS antes)',
  'hud.hud.fpTitle':
    'FP que las unidades en Good Order del bando {side} que ven los {label} podrían dirigir contra ellos (gana al final de la partida con {goal}) · haz clic para ver las unidades',
  'hud.hud.afvTitle':
    '{eliminated} AFV enemigos eliminados, frente a {lost} AFV perdidos · el bando {side} gana con más · haz clic para ver el registro',
  'hud.hud.afvTitleExits':
    '{eliminated} AFV enemigos eliminados + {exited} AFV propios salidos del mapa, frente a {lost} AFV perdidos · el bando {side} gana con más · haz clic para ver el registro',
  'hud.hud.clear': 'Despejados',
  'hud.hud.lost': 'Perdidos',
  'hud.hud.vs': 'contra {n}',
  'hud.hud.mmcLost': 'MMC perdidos',
  'hud.hud.fp': 'FP',
  'hud.hud.vp': 'VP',
  'hud.hud.afv': 'AFV',
  'hud.hud.cvp': 'CVP',
  'hud.hud.ratingsTitle':
    'Nivel de experiencia (ELR) y número de activación de francotirador (SAN) de cada bando',
  'hud.hud.elrTitle':
    'ELR {side} {elr}: si una unidad falla un chequeo de moral por más de este valor, se sustituye por otra de menor calidad',
  'hud.hud.elrTitleChanged':
    'ELR {side} {elr} en la tarjeta; ahora {now} (ASLRB A16.2, A20.4): si una unidad falla un chequeo de moral por más de este valor, se sustituye por otra de menor calidad',
  'hud.hud.elr': 'ELR',
  'hud.hud.san': 'SAN',
  'hud.hud.na': 'N/D',
  'hud.hud.sniperPinnedTitle':
    'Francotirador {side} PIN: renuncia a cualquier otro ataque y reposicionamiento en este turno de jugador (ASLRB A14.31)',
  'hud.hud.sniperPinned': 'PIN',
  'hud.hud.noBi': '{side}: sin Battlefield Integrity (ASLRB A16)',
  'hud.hud.bi': 'BI',
  'hud.hud.northUp': 'El norte está arriba',
  'hud.hud.northRight': 'El norte está a la derecha',
  'hud.hud.northDown': 'El norte está abajo',
  'hud.hud.northLeft': 'El norte está a la izquierda',
  'hud.hud.northAngle': 'El norte está a {degrees}° de arriba en sentido horario',
  'hud.hud.briefingTitle': 'Informe de misión (B)',
  'hud.hud.briefing': 'Informe ▸',
  'hud.hud.turn': 'TURNO',
  'hud.hud.turnNow': 'Turno {turn}: turno de jugador {side}',
  'hud.hud.halfTurn': 'El turno {turn} es un medio turno: solo lo juega el bando que mueve primero',
  'hud.hud.attacking': 'atacando',
  'hud.hud.defending': 'defendiendo',
  'hud.hud.playsSide': '{player} juega con el bando {side}',
  'hud.hud.obaTitle':
    'Misiones de fuego de {label} que le quedan al bando {side}: {left} de {total} (una misión se gasta al establecer contacto)',
  'hud.hud.obaTitlePending':
    'Misiones de fuego de {label} que le quedan al bando {side}: {left} de {total}; una está en camino y cae al inicio de la AFPh (una misión se gasta al establecer contacto)',
  'hud.hud.oba': 'OBA',
  'hud.hud.noQuarterAlt': 'Sin cuartel declarado',
  'hud.hud.noQuarter': 'SIN CUARTEL',
  'hud.hud.ammoTitle':
    'El bando {side} sufre escasez de munición (ASLRB A19.131): un 12 original en la IFT con FP inherente reemplaza a la MMC que dispara; los B#/X# de las SW y los Depletion Numbers bajan en uno; sin Fire Lanes',
  'hud.hud.ammoShort': 'MUNICIÓN {short}',
  'hud.hud.short': 'ESCASA',
  'hud.hud.pfTitle':
    'Disparos de Panzerfaust que le quedan al bando {side}: {left} de {cap} en este escenario ({rule}; un disparo se gasta cuando un chequeo de PF encuentra uno)',
  'hud.hud.pf': 'PF',
  'hud.hud.setup': 'DESPLIEGUE',
  'hud.hud.phaseRPh': 'RPh',
  'hud.hud.phasePFPh': 'PFPh',
  'hud.hud.phaseMPh': 'MPh',
  'hud.hud.phaseDFPh': 'DFPh',
  'hud.hud.phaseAFPh': 'AFPh',
  'hud.hud.phaseRtPh': 'RtPh',
  'hud.hud.phaseAPh': 'APh',
  'hud.hud.phaseCCPh': 'CCPh',
  'hud.hud.endPhaseTitle': '{action} (también en la rueda del clic derecho)',
  'hud.hud.map': 'MAPA',
  'hud.hud.rotateCcwTitle': 'Girar el mapa en sentido antihorario ([)',
  'hud.hud.rotateCcw': 'Girar el mapa en sentido antihorario',
  'hud.hud.rotateCwTitle': 'Girar el mapa en sentido horario (])',
  'hud.hud.rotateCw': 'Girar el mapa en sentido horario',
  'hud.hud.fx': 'FX',
  'hud.hud.fxFull': 'completos',
  'hud.hud.fxFast': 'rápidos',
  'hud.hud.fxOff': 'desactivados',
  'hud.hud.diceLogClose': 'Cerrar el registro de dados (L)',
  'hud.hud.diceLogOpen': 'Registro de dados: las últimas tiradas (L)',
  'hud.hud.diceLog': 'Registro de dados',
  'hud.hud.dice': 'Dados',
  'hud.hud.chartsTitle': 'Tablas: IFT, To Hit, terreno y más (C)',
  'hud.hud.charts': 'Tablas',
  'hud.hud.controlsTitle': 'Controles: teclado y ratón (?)',
  'hud.hud.controls': 'Controles',
  'hud.hud.settings': 'Ajustes',
} satisfies TranslationOf<typeof english>;
