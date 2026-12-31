import type { TranslationOf } from '..';
import type { screen as english } from '../en/screen';

/** The Spanish text of src/screen: ASL's terms of art and abbreviations stay in English. */
export const screen = {
  'screen.errorBoundary.what': 'la pantalla de juego',
  'screen.errorBoundary.topBar': 'la barra superior',
  'screen.fortLeft.foxholes': {
    one: 'capacidad de foxhole para {count} squad',
    other: 'capacidad de foxhole para {count} squads',
  },
  'screen.fortLeft.trenches': {
    one: '{count} ficha de trinchera',
    other: '{count} fichas de trinchera',
  },
  'screen.fortLeft.ditches': {
    one: '{count} ficha de zanja antitanque',
    other: '{count} fichas de zanja antitanque',
  },
  'screen.fortLeft.wire': {
    one: '{count} ficha de alambrada',
    other: '{count} fichas de alambrada',
  },
  'screen.fortLeft.roadblocks': { one: '{count} barricada', other: '{count} barricadas' },
  'screen.fortLeft.pillboxes': { one: '{count} búnker', other: '{count} búnkeres' },
  'screen.fortLeft.apFactors': {
    one: '{count} factor de campo de minas A-P',
    other: '{count} factores de campo de minas A-P',
  },
  'screen.fortLeft.apFactorsAtOnly': {
    one: '{count} factor de campo de minas A-P (solo alcanza para minas A-T)',
    other: '{count} factores de campo de minas A-P (solo alcanzan para minas A-T)',
  },
  'screen.fortLeft.apFactorsTooFew': {
    one: '{count} factor de campo de minas A-P (demasiado pocos para un campo de minas)',
    other: '{count} factores de campo de minas A-P (demasiado pocos para un campo de minas)',
  },
  'screen.fortLeft.knownFactors': {
    one: '{count} factor de campo de minas conocido',
    other: '{count} factores de campo de minas conocido',
  },
  'screen.fortLeft.knownFactorsTooFew': {
    one: '{count} factor de campo de minas conocido (demasiado pocos para un campo de minas)',
    other: '{count} factores de campo de minas conocido (demasiado pocos para un campo de minas)',
  },
  'screen.fortLeft.dummies': {
    one: '{count} ficha de campo de minas señuelo',
    other: '{count} fichas de campo de minas señuelo',
  },
  'screen.entryMp.enterHex': 'Entrar en el hexágono',
  'screen.entryMp.help':
    'Declara el total de MP para entrar en el hexágono sin detenerse (SK4 3.3.2)',
  'screen.entryMp.destination': 'Hexágono de destino',
  'screen.entryMp.chooseHex': 'Elegir hexágono',
  'screen.entryMp.option': '{hex} (mín. {cost} MP)',
  'screen.entryMp.total': 'MP totales de entrada',
  'screen.entryMp.mp': 'MP',
  'screen.entryMp.enter': 'Entrar',
  'screen.rout.noShelter':
    'No hay ningún hexágono de edificio o bosque al alcance en esta Rout Phase, así que no hay ROUT END al que dirigirse: puede huir a cualquier hexágono que se aleje del enemigo (haz clic en un hexágono ámbar), y el Open Ground a la vista de un enemigo capaz de disparar implica Interdiction.',
  'screen.rout.reasonAdjacent': 'adyacente a {enemy} en {hex}',
  'screen.rout.reasonOpenGround':
    'en Open Ground dentro de la LOS y el alcance de {enemy} en {hex}',
  'screen.rout.cannotRoutInto': '{unit} no puede huir a {hex}',
  'screen.rout.refused': '{unit} no puede huir a {hex}: {why}',
  'screen.rout.refusedPillbox': '{unit} no puede huir a {hex}: {why}. {note}',
  'screen.rout.cannotLowCrawl': '{unit} no puede hacer Low Crawl a {hex}',
  'screen.cc.pillboxAcross':
    'Unidades del búnker contra unidades de fuera: CC a través del búnker, sin melé: las unidades de fuera pueden irse, las de dentro solo pueden avanzar hacia fuera (ASLRB B30.6).',
  'screen.cc.pillboxScreened':
    'Las unidades del búnker no participan: las cubre {unit} desde fuera (ASLRB B30.6).',
  'screen.setup.group': 'Grupo {n}',
  'screen.setup.enterBy': 'Entra en el turno {turn}: {where}',
  'screen.setup.weaponNeedsUnit':
    'Un arma debe desplegarse con una unidad de su grupo: coloca primero una en ese hexágono',
  'screen.setup.missingCarrier': 'Ninguna unidad puede llevar {weapon} en {hex}. No se ha movido nada.',
  'screen.setup.pickFirst': 'Elige primero una ficha de la bandeja y luego haz clic en un hexágono verde',
  'screen.setup.waitOffboard': 'Las unidades que entran este turno esperan fuera del mapa: haz clic en un hexágono verde más allá del borde por el que entran',
  'screen.setup.noOtherCarrier': 'Ninguna otra unidad aquí puede llevar esta arma. Debe moverse con quien la lleva.',
  'screen.setup.autoPlaceRefused': 'No se puede colocar automáticamente el resto: {why}',
  'screen.setup.autoPlaceNoFit': 'No caben las unidades restantes alrededor de las ya colocadas',
  'screen.setup.confirm': 'Confirmar despliegue',
  'screen.setup.heldForStart':
    'Tu despliegue queda fijado cuando empieza la partida ({time}). Hasta entonces es un borrador que tu rival puede revisar, y puedes cambiarlo.',
  'screen.setup.heldUnbooked':
    'Tu despliegue queda fijado cuando empieza la partida. Hasta entonces es un borrador que puedes cambiar.',
  'screen.setup.setDcFirst':
    'Coloca primero las DC ("Colocar las DC" en el panel de órdenes), o retíralas',
  'screen.setup.unitsLeft': '{n} unidad(es) aún por colocar',
  'screen.setup.weaponsLeft': '{n} arma(s) aún por colocar',
  'screen.setup.gunsNeedCa':
    '{n} Gun(s) aún necesitan un arco cubierto: haz clic en un segmento del anillo que rodea a cada uno (orientar…)',
  'screen.setup.reserveHint':
    '{units} unidad(es) y {sw} SW quedan en reserva y entran en el turno {turn}',
  'screen.setup.lockIn': 'Fijar estas posiciones',
  'screen.setup.autoPlace': 'Colocar el resto automáticamente',
  'screen.setup.autoPlaceAllPlaced':
    'Todas las fichas están ya colocadas: no queda nada por colocar automáticamente',
  'screen.setup.autoPlaceHint': 'Pon las unidades restantes en hexágonos legales',
  'screen.setup.faceGun': 'Orientar {gun} hacia…',
  'screen.setup.gunNeedsCa':
    'El Gun necesita un arco cubierto: elige un vértice de hexágono en el mapa',
  'screen.setup.gunCa': 'Arco cubierto: {spine} · elige un vértice de hexágono en el mapa',
  'screen.setup.inTheOpen': 'Desplegar a la vista',
  'screen.setup.hidden': 'Desplegar oculto',
  'screen.setup.hip': 'Hidden Initial Placement',
  'screen.setup.inTheOpenHint':
    'Deshacer el Hidden Initial Placement: el Gun y su crew despliegan en el tablero, donde el enemigo puede verlos',
  'screen.setup.hipHintFull':
    'El Gun y su crew permanecen fuera del tablero hasta que actúan, son descubiertos o, fuera de terreno de ocultación, los ve una unidad enemiga en Good Order (ASLRB A12.34)',
  'screen.setup.hipHint':
    'El Gun y su crew permanecen fuera del tablero hasta que disparan, mueven o son descubiertos (SK4 6.4)',
  'screen.setup.notEmplaced': 'Desplegar sin emplazar',
  'screen.setup.emplaced': 'Desplegar emplazado',
  'screen.setup.notEmplacedHint':
    'Un Gun no tiene por qué desplegar emplazado: en ese caso no tiene TEM de emplazamiento y no puede usar Hidden Initial Placement (ASLRB C11.3, A12.34)',
  'screen.setup.emplacedHint':
    'El Gun vuelve a desplegar emplazado, como hace por defecto un Gun que reúne los requisitos (ASLRB C11.3)',
  'screen.setup.hipNotEmplaced':
    'Un Gun desplegado sin emplazar no puede usar Hidden Initial Placement (ASLRB A12.34)',
  'screen.setup.hipCarried':
    'Un Gun remolcado o en portee va en su vehículo: no está oculto por sí mismo',
  'screen.setup.hookSetup': 'Enganchar el {gun} al {vehicle}',
  'screen.setup.unhookSetup': 'Desplegar el {gun} desenganchado del {vehicle}',
  'screen.setup.hookSetupHint':
    'El Gun empieza remolcado, enganchado y nunca emplazado; su vehículo lo remolca desde su primera MPh (ASLRB C10.1, C11.3)',
  'screen.setup.unhookSetupHint': 'El Gun vuelve a desplegar en el suelo con su crew',
  'screen.setup.porteeSetup': 'Cargar el {gun} en portee en el {vehicle}',
  'screen.setup.unloadPorteeSetup': 'Desplegar el {gun} fuera del {vehicle}',
  'screen.setup.porteeSetupHint':
    'El Gun empieza transportado en el vehículo, con su arco cubierto hacia el frente o la trasera del vehículo (ASLRB C10.5, C10.53)',
  'screen.setup.unloadPorteeSetupHint': 'El Gun vuelve a desplegar en el suelo con su crew',
  'screen.setup.porteeRear': 'Orientar el Gun por la trasera del vehículo',
  'screen.setup.porteeFront': 'Orientar el Gun por el frente del vehículo',
  'screen.setup.porteeFacingHint':
    'Un Gun en portee tiene como arco cubierto el VCA del vehículo o su trasera (ASLRB C10.53)',
  'screen.setup.deploy': 'Desdoblar {unit} en dos half-squads',
  'screen.setup.deployHint':
    'Sustituye este squad por dos half-squads: el primero conserva su hexágono y sus armas, el segundo pasa a la bandeja (SK4 8.4; ASLRB A2.9)',
  'screen.vehicle.repairMa': 'MA de {vehicle}',
  'screen.vehicle.repairHint': 'Un dr de 1 lo repara; un 6 lo inutiliza para siempre ({rule})',
  'screen.vehicle.chooseHint': 'Dar órdenes a este {vehicle} (pasa a lo alto de la pila)',
  'screen.vehicle.chooserCurrent': 'Vehículo: {vehicle}',
  'screen.vehicle.chooser': 'Qué vehículo…',
  'screen.vehicle.chooserHint': 'Los vehículos actúan de uno en uno: elige al que dar órdenes',
  'screen.vehicle.buttonUp': 'Button Up',
  'screen.vehicle.goCe': 'Pasar a tripulación expuesta',
  'screen.vehicle.buIcon': 'BU',
  'screen.vehicle.ceIcon': 'CE',
  'screen.vehicle.ceHint': 'Una vez por fase ({rule})',
  'screen.vehicle.pointTurret': 'Apuntar la torreta hacia…',
  'screen.vehicle.turnHull': 'Girar el casco hacia…',
  'screen.vehicle.repairChitMa': 'Reparar MA',
  'screen.vehicle.repairChit': 'Reparar {weapon}',
  'screen.fort.roadblockTip':
    'Barricada {where}: un muro de piedra que atraviesa el lado de hexágono. Obstáculo de LOS de medio nivel; +2 TEM en cualquiera de los dos hexágonos (Wall Advantage); la infantería paga +1 MF para cruzar; ningún vehículo cruza; se elimina mediante despeje, una DC colocada a través de ella o un KIA de HE (ASLRB B29.2–B29.5)',
  'screen.fort.roadblockTipHidden':
    'Barricada {where} (oculta): un muro de piedra que atraviesa el lado de hexágono. Obstáculo de LOS de medio nivel; +2 TEM en cualquiera de los dos hexágonos (Wall Advantage); la infantería paga +1 MF para cruzar; ningún vehículo cruza; se elimina mediante despeje, una DC colocada a través de ella o un KIA de HE (ASLRB B29.2–B29.5)',
  'screen.fort.beltNotHexGrain':
    '{from} y {to} no están a lo largo de un mismo Hex Grain (ASLRB B28.46)',
  'screen.fort.beltNotAltGrain':
    '{from} y {to} no están a lo largo de un mismo Alternate Hex Grain (ASLRB B28.46)',
  'screen.fort.roadTag': 'CARRETERA',
  'screen.fort.roadblockHexside': 'Barricada que atraviesa este lado de hexágono (ASLRB B29.1)',
  'screen.fort.pillboxCa': 'Arco cubierto del búnker {arc} (ASLRB B30.1)',
  'screen.fort.beltNotGrain':
    '{from} y {to} no están a lo largo de un mismo Hex Grain o Alternate Hex Grain (ASLRB B28.46)',
  'screen.act.waitForDice': 'Espera a los dados: la última acción aún se está resolviendo',
  'screen.act.chooseFieldOfFire': 'Elige el Field of Fire antes de tirar',
  'screen.wire.drBeneath': '{unit} sacó {dr}: bajo la alambrada ({mf} MF)',
  'screen.wire.drOnTop': '{unit} sacó {dr}: enganchado encima ({mf} MF)',
  'screen.phase.done': 'Listo',
  'screen.phase.end': 'Terminar fase',
  'screen.pass.pass': 'Pasar',
  'screen.pass.keepRof': 'Mantener ROF',
  'screen.pass.passHint': 'No disparar y dejarlos seguir moviendo (P)',
  'screen.pass.keepRofHint': 'Mantener el ROF y dejar que el enemigo siga moviendo (P)',
  'screen.pass.held': '{sw} ({holder})',
  'screen.pass.to': 'a {unit}',
  'screen.pass.toHas': 'a {unit} (tiene {has})',
  'screen.pass.toNoSw': 'a {unit} (sin SW)',
  'screen.yourCall.rallyTitle': 'Rally Phase · tus reagrupamientos',
  'screen.yourCall.rallyBoth':
    'Su Rally Phase pasa a ti: reagrupa tus unidades desmoralizadas y repara tus armas, y luego Listo',
  'screen.yourCall.rallyBroken':
    'Su Rally Phase pasa a ti: reagrupa tus unidades desmoralizadas, y luego Listo',
  'screen.yourCall.rallyMalf': 'Su Rally Phase pasa a ti: repara tus armas, y luego Listo',
  'screen.yourCall.rallyNothing':
    'Su Rally Phase pasa a ti: nada que reagrupar ni reparar. Pasa o recupera un arma si quieres (SK1 3.1), y luego Listo',
  'screen.yourCall.hwTitle': 'Impulso de oleada humana terminado · {at}',
  'screen.yourCall.hwOthers':
    'Dispara a las unidades HW de aquí, o pasa primero a {hexes} (clic derecho); pasa para continuar',
  'screen.yourCall.hw': 'Dispara a las unidades HW de aquí, o pasa',
  'screen.yourCall.banzaiTitle': 'Impulso Banzai terminado · {at}',
  'screen.yourCall.banzaiOthers':
    'Dispara a las unidades Banzai de aquí, o primero a {hexes} (clic derecho); pasa para continuar',
  'screen.yourCall.banzai': 'Dispara a las unidades Banzai de aquí, o pasa',
  'screen.yourCall.moveOverTitle': 'Movimiento terminado en {at}',
  'screen.yourCall.moveOver':
    'Su movimiento termina ahí: tu última oportunidad de dispararles, o pasa',
  'screen.yourCall.moveOverAssault':
    'Su movimiento termina ahí (Assault Movement: sin FFNAM): tu última oportunidad de dispararles, o pasa',
  'screen.yourCall.dffTitle': 'Defensive First Fire · {at}',
  'screen.yourCall.dffWire':
    'dr de salida de la alambrada: {drs}. Dispárales ahora, o pasa (ASLRB B26.4)',
  'screen.yourCall.dffGoingBeneath':
    'Hay unidades enemigas metiéndose bajo {name} (+2 TEM, sin FFMO una vez allí): dispárales ahora, o pasa',
  'screen.yourCall.dffClimbingOut':
    'Hay unidades enemigas saliendo de {name} (sin TEM encima, FFMO en Open Ground): dispárales ahora, o pasa',
  'screen.yourCall.dffMoving':
    'Hay unidades enemigas moviendo: dispárales ahora, o pasa para dejarlas seguir',
  'screen.yourCall.dffMovingAssault':
    'Hay unidades enemigas moviendo con Assault Movement (sin FFNAM): dispárales ahora, o pasa para dejarlas seguir',
  'screen.yourCall.dffMovingBeneath':
    'Hay unidades enemigas moviendo bajo {name} (+2 TEM): dispárales ahora, o pasa para dejarlas seguir',
  'screen.yourCall.dffMovingAssaultBeneath':
    'Hay unidades enemigas moviendo con Assault Movement (sin FFNAM) bajo {name} (+2 TEM): dispárales ahora, o pasa para dejarlas seguir',
  'screen.yourCall.rofTitle': '¿Mantener el ROF o dejar Residual FP?',
  'screen.yourCall.rof': 'Mantén el Rate of Fire, o renuncia a él a cambio del Residual FP en {at}',
  'screen.yourCall.motionTitle': 'En Motion: ¿hacia dónde orientarse?',
  'screen.yourCall.motion': 'Gira el casco y la torreta, y luego Giro terminado',
  'screen.yourCall.endHint': 'Termina tus reagrupamientos y devuelve el turno',
  'screen.tabTitle.yourCall': '● Tú decides — Open ASL',
  'screen.tabTitle.yourMove': '● Te toca — Open ASL',
  'screen.tabTitle.idle': 'Open ASL',
  'screen.facing.hullMoving': '1 MP; 2 y un Bog Check en bosque o edificio',
  'screen.facing.turretMoving': 'gratis, tanto como quieras, una vez por MP gastado',
  'screen.facing.hullMotion': 'gratis, en Motion; antes un Bog Check en bosque o edificio',
  'screen.facing.turretMotion': 'gratis, en Motion',
  'screen.fortify.building': '{hex} ({n} hexágonos)',
  'screen.fortify.locLevel': '{hex} nivel {level}',
  'screen.fortify.locGround': '{hex} planta baja',
  'screen.fortify.outsideSetup': 'Ese edificio está fuera de tu zona de despliegue',
  'screen.fortify.clickBuilding': 'Haz clic en un hexágono de edificio',
  'screen.fortify.confirmLocations': {
    one: 'Fortificar {count} Location y desplegar unidades',
    other: 'Fortificar {count} Locations y desplegar unidades',
  },
  'screen.fortify.confirmBuildings': {
    one: 'Fortificar {count} edificio y desplegar unidades',
    other: 'Fortificar {count} edificios y desplegar unidades',
  },
  'screen.fortify.confirmNone': 'No fortificar nada y desplegar unidades',
  'screen.fortify.lockOpen': 'Fijar el edificio fortificado',
  'screen.fortify.lockSecret': 'Fijar los edificios fortificados (secreto)',
  'screen.fire.noOwner': 'sin propietario',
  'screen.fire.noUnits': 'No hay unidades en el grupo de fuego',
  'screen.fire.selectFirersFirst': 'Selecciona primero a tus tiradores',
  'screen.fire.entryAt': '{label} en {loc}',
  'screen.fire.preview': 'Vista previa: {label}',
  'screen.fire.fireWeapon': 'Disparar {weapon}',
  'screen.fire.severalLevels':
    'Unidades enemigas en más de un nivel: clic derecho en el hexágono para elegir la Location',
  'screen.fire.severalVehicles':
    'Varios vehículos enemigos aquí: clic derecho en el hexágono para elegir a cuál apuntar',
  'screen.fire.severalAfvsFt':
    'Varios AFV aquí: clic derecho en el hexágono para elegir a cuál ataca el lanzallamas',
  'screen.fire.noVehicle': 'No hay ningún vehículo enemigo allí al que apuntar',
  'screen.fire.needsVehicleShot': 'El disparo preparado es contra infantería: cancélalo y elige el disparo contra vehículo para disparar a este vehículo',
  'screen.fire.atLoc': 'Disparar a {loc}',
  'screen.fire.atLocNames': 'Disparar a {loc}: {names}',
  'screen.fire.caveHint':
    'La Location de cueva es un objetivo por sí misma: un ataque de DC o FT que no sufra avería contra una cueva sin unidades enemigas no desmoralizadas la elimina, igual que cualquier KIA de HE, DC o FT',
  'screen.fire.caveHintRule':
    'La Location de cueva es un objetivo por sí misma ({rule}): un ataque de DC o FT que no sufra avería contra una cueva sin unidades enemigas no desmoralizadas la elimina, igual que cualquier KIA de HE, DC o FT',
  'screen.fire.possiblePillbox': 'Disparar a un posible búnker en {hex}',
  'screen.fire.possiblePillboxHint':
    'Un ataque en la IFT contra un búnker que no te han mostrado pero que no puedes descartar: si lo hay y el ataque entra por su arco cubierto, un PTC o mejor (o un resultado que su Defense Modification convirtió en nada) lo revela y ataca su contenido; por su NCA, el fuego de Small Arms, MG e IFE es NA. Se lee igual haya búnker o no (ASLRB B30.7, B30.113, A12.33)',
  'screen.snap.none': 'No hay Snap Shot aquí (ASLRB A8.15)',
  'screen.snap.label': 'Snap Shot',
  'screen.snap.at': 'Snap Shot a {hexside} (½ FP, sin TEM, FFNAM ni FFMO)',
  'screen.snap.hint':
    'Trazado a todo el lado de hexágono {hexside} que cruzó la pila (ambas esquinas): Area Fire, sin TEM del hexágono en que entra, sin FFNAM ni FFMO, sin Residual FP (ASLRB A8.15).',
  'screen.snap.hintLeftOut':
    'Trazado a todo el lado de hexágono {hexside} que cruzó la pila (ambas esquinas): Area Fire, sin TEM del hexágono en que entra, sin FFNAM ni FFMO, sin Residual FP (ASLRB A8.15). {units} no puede hacer Snap Shot y queda fuera.',
  'screen.snap.preview': 'Vista previa del Snap Shot',
  'screen.snap.previewHint': 'Muestra primero en el panel el FP, la columna y el DRM del Snap Shot',
  'screen.spray.label': 'Spraying Fire (A9.5)',
  'screen.spray.previewHint':
    'Muestra primero en el panel el FP, la columna y el DRM de cada Location',
  'screen.spray.hint': 'Ataca esta Location y una contigua con un solo DR (ASLRB A9.5)',
  'screen.firePreview.selectFirers': 'Selecciona unidades o SW que disparen',
  'screen.firePreview.snap':
    'Snap Shot a {hexside}: ½ FP (Area Fire), sin TEM, FFNAM ni FFMO; trazado a ambas esquinas del lado de hexágono',
  'screen.firePreview.losLater': 'La LOS y los Hindrances se comprueban al disparar',
  'screen.firePreview.firesWeapon': '{unit} dispara su arma, no su propio FP (SK1 4.0)',
  'screen.firePreview.heroFiresWeapon': '{unit} dispara su arma, no su propio FP (ASLRB A15.23)',
  'screen.firePreview.leftOut': 'Fuera: {why}',
  'screen.firePreview.leftOutUnit': 'Fuera: {unit} ({why})',
  'screen.firePreview.leftOutMarked': 'Fuera: {units} (ya marcados con First Fire: {why})',
  'screen.firePreview.leftOutRange': 'Fuera: {units} (fuera de alcance)',
  'screen.routHover.endHere': 'la huida puede terminar aquí',
  'screen.routHover.endViaMines':
    'la huida puede terminar aquí, pero solo a través de un campo de minas conocido: no está obligada a ir por aquí (ASLRB B28.413)',
  'screen.routHover.overstacked':
    '+{mf} MF por sobreapilamiento (ASLRB A5.11; es refugio aunque esté sobreapilado, A10.51)',
  'screen.routHover.overstackedEndHere':
    'la huida puede terminar aquí; +{mf} MF por sobreapilamiento (ASLRB A5.11; es refugio aunque esté sobreapilado, A10.51)',
  'screen.routHover.overstackedEndViaMines':
    'la huida puede terminar aquí, pero solo a través de un campo de minas conocido: no está obligada a ir por aquí (ASLRB B28.413); +{mf} MF por sobreapilamiento (ASLRB A5.11; es refugio aunque esté sobreapilado, A10.51)',
  'screen.dcHover.hill': 'la colina',
  'screen.dcHover.choose': 'Colocar la DC: haz clic para elegir {locs}',
  'screen.dcHover.or': ' o ',
  'screen.dcHover.place': 'Colocar la DC aquí: {mf} MF',
  'screen.dcHover.placeVsAfv': 'Colocar la DC aquí: {mf} MF, contra el {afv} (antes un PAATC)',
  'screen.moveHover.friendlyVehicle':
    '{hex}: {mp} MP, quedan {left}. El {vehicle} está allí: sigue moviendo antes de que termine la MPh, o uno de los dos pasa a su lado de Wreck (SK4 3.3.2)',
  'screen.canister.vertex': 'Canister al vértice {vertex}: vista previa',
  'screen.canister.vertexTurn': 'Canister al vértice {vertex} (girando el Gun): vista previa',
  'screen.canister.fire': 'Disparar Canister a {vertex}',
  'screen.canister.turnFire': 'Girar el Gun y disparar Canister a {vertex}',
  'screen.canister.fireHint': 'Sin tirada To Hit: un solo IFT DR ataca cada Location del vértice',
  'screen.canister.preview': 'Vista previa de Canister a {vertex}',
  'screen.canister.none': 'No hay vértice de Canister aquí',
  'screen.canister.noneHint':
    'El Canister se dispara a un vértice a dos lados de hexágono: elige una de las esquinas numeradas',
  'screen.bypass.traceTo': 'Trazar la LOS de {hex} a la esquina {corner}',
  'screen.bypass.mapEdge': '{hexside} (el borde del mapa)',
  'screen.bypass.bypass':
    'Bypass de {hex} por {along} hasta la esquina {corner} · {mf} MF (quedan {left})',
  'screen.bypass.onRound':
    'Seguir rodeando {hex} por {along} hasta la esquina {corner} · {mf} MF (quedan {left})',
  'screen.bypass.tag': '{mf} MF',
  'screen.bypass.tagMore': '+{mf} MF',
  'screen.bypass.hint':
    '{text}. Sin TEM del obstáculo allí; FFMO donde el enemigo vea una esquina de Open Ground. La pila no puede terminar su movimiento en Bypass (ASLRB A4.32)',
  'screen.bypass.tracesTo': '{hex} traza a',
  'screen.bypass.centre': 'Centro del hexágono',
  'screen.bypass.centreHint':
    'El punto central: bloqueado salvo que la LOS cruce un lado de hexágono que la pila rodeó para llegar (ASLRB A4.34)',
  'screen.bypass.cornerHint':
    'La esquina donde se unen {hexes}: una esquina de un lado de hexágono que recorrió la pila (ASLRB A4.34). Una sola comprobación de LOS, hecha cuando todos los hexágonos que disparan han elegido (A6.11)',
  'screen.cz.badgeTimeUp': '{badge} · Se acabó el tiempo',
  'screen.cz.badgeLeft': '{badge} · {s}s',
  'screen.cz.timeUp':
    'Se acabó el tiempo: el plazo fijo de la ventana ha terminado y se aplica su orden permanente',
  'screen.cz.timeUpHeld':
    'Se acabó el tiempo: el plazo fijo de la ventana ha terminado y se aplica su orden permanente (o tu respuesta, si llegó a tiempo al servidor)',
  'screen.cz.choiceHint': '{title}. {hint}',
  'screen.cz.choiceHintHeld': '{title}. {hint} · en espera hasta que se cierre la ventana',
  'screen.cz.putOnTop': 'Poner {unit} encima',
  'screen.cz.putOnTopHint':
    'La ficha superior es lo que ve de esta pila un enemigo sin LOS hacia ella (ASLRB A12.16); acción gratuita',
  'screen.cz.drop': 'Abandonar la ocultación',
  'screen.cz.dropHintFull':
    'Revela estas unidades al enemigo (ASLRB A12.14: el propietario puede retirar cualquier ocultación en cualquier momento de cualquiera de los dos turnos de jugador)',
  'screen.cz.dropHint':
    'Revela estas unidades al enemigo (SK4 8.3: un "?" puede retirarse en cualquier momento)',
  'screen.cz.orderHint': 'Orden permanente. {hint}',
  'screen.cz.orders': 'Órdenes permanentes…',
  'screen.cz.ordersHint':
    'Cómo responden esta pila y sus unidades ocultas a las ventanas de "?" cuando no se te pregunta (ASLRB A12.14, A12.32, A12.41, A10.533)',
  'screen.cz.smc': 'SMC',
  'screen.cz.overrun': 'Arrollar al {who} ({mf} MF)',
  'screen.cz.overrunHint':
    'OVR de infantería sin MF más allá de los de entrada (ASLRB A4.15; Q&A de A4.15 y A12.15): el NTC de OVR aquí; si falla, la pila es devuelta y termina. Si lo supera, el {who} puede escabullirse o debe combatir; cualquier otra unidad real aquí debe revelarse primero, y luego la pila es obligada a retroceder como de costumbre (ASLRB A12.15)',
  'screen.cz.goBack': 'Retroceder',
  'screen.cz.goBackHint':
    'Obligada a retroceder a {hex}: los MF se gastan allí y termina la MPh; la pila pierde su "?" (ASLRB A12.15)',
  'screen.cz.strip': 'Desenmascarar para quitar el "?"',
  'screen.cz.stripHint':
    'Una unidad tuya oculta ve actuar este "?" a 16 hexágonos o menos: se muestra un momento (conservando su "?") y el que mueve pierde su "?" (A12.14)',
  'screen.sniper.moveTag': 'MOVER FRANCOTIRADOR',
  'screen.bombard.hint':
    'Haz clic en el mapa para elegir la zona que bombardear: un tablero entero, o dos medios tableros adyacentes ({count} zonas). Vuelve a hacer clic para recorrer las zonas que contienen ese hexágono.',
  'screen.bombard.hintChosen':
    '{area}: {count} hexágonos, en rojo. Seis dr librarán las filas que indiquen; cada uno de los demás hexágonos hace sus chequeos. Vuelve a hacer clic para otra zona que contenga ese hexágono.',
  'screen.bombard.fire': 'Bombardear {area}',
  'screen.bombard.fireNone': 'Bombardear',
  'screen.bombard.fireHint':
    'Ejecutar el bombardeo: seis dr libran sus filas y luego cada uno de los demás hexágonos de la zona hace sus chequeos (C1.81, C1.82)',
  'screen.bombard.pickFirst': 'Elige primero la zona en el mapa',
  'screen.bombard.notInArea':
    'Ese hexágono no está en ninguna zona que pueda cubrir el bombardeo (C1.81)',
  'screen.bombard.areaBoard': 'tablero {board}',
  'screen.bombard.areaWest': 'las mitades oeste de los tableros {a} y {b} (A-Q)',
  'screen.bombard.areaEast': 'las mitades este de los tableros {a} y {b} (Q-GG)',
  'screen.bombard.areaHalves': 'medios tableros {list}',
  'screen.boreSight.hint':
    'Como defensor del escenario puedes hacer Bore Sight a una Location por cada Gun, armamento principal de vehículo, MMG, HMG y mortero ligero ({count} aquí, en ámbar): elige uno en el mapa y luego haz clic en una Location verde. Un disparo allí de su propia crew recibe Case M -2 (ASLRB C6.4-C6.42)',
  'screen.boreSight.hintPicked':
    '{weapon}: haz clic en una Location verde para hacerle Bore Sight (fuera de su hexágono, en su LOS, dentro de su Normal Range, 16 hexágonos como máximo); haz clic en otro hexágono ámbar para otra arma (ASLRB C6.42)',
  'screen.boreSight.recorded': 'Bore Sight (solo tú los ves hasta que se reclamen): {list}',
  'screen.boreSight.recordItem': '{weapon} → {loc}',
  'screen.boreSight.badge': 'BS {weapon}',
  'screen.boreSight.clearTag': 'BORRAR',
  'screen.boreSight.clearHint': 'Borrar la Location con Bore Sight de esta arma',
  'screen.boreSight.chooseGreen': 'Haz clic en una Location verde para el arma elegida',
  'screen.boreSight.pickWeapon': 'Elige primero un arma: haz clic en un hexágono ámbar',
  'screen.boreSight.done': 'Bore Sighting terminado',
  'screen.sniper.placeTag': 'COLOCAR FRANCOTIRADOR',
  'screen.sniper.reachBadge': {
    one: 'Francotirador · {count} hexágono ocupado por el enemigo a seis o menos',
    other: 'Francotirador · {count} hexágonos ocupados por el enemigo a seis o menos',
  },
  'screen.sniper.chooseGreenTied':
    'Elige un hexágono verde: uno equidistante con el TEM más bajo (ASLRB A14.21)',
  'screen.sniper.chooseGreen': 'Elige un hexágono verde (ASLRB A14.2)',
  'screen.sniper.orders': 'Órdenes del francotirador…',
  'screen.sniper.ordersHint':
    'Cómo responde tu bando a las ventanas del francotirador cuando no se te pregunta: la renuncia de tu propio francotirador, y la revelación y el chequeo de francotirador contra el francotirador enemigo (ASLRB A14.2, A14.21, A14.4)',
  'screen.search.leftOutTag': 'EXCLUIDO',
  'screen.search.searchTag': 'REGISTRAR',
  'screen.search.leftOutHint': 'Excluido: haz clic para registrarlo al final',
  'screen.search.searchedHint':
    'Registrado: haz clic para excluirlo (puede serlo cualquier hexágono accesible, también el Open Ground o el hexágono recién abandonado; ASLRB A12.152)',
  'screen.search.confirmHint': '{label}: se revela cada Location de cada uno (ASLRB A12.152)',
  'screen.search.leaveOutExactly': {
    one: 'Excluye exactamente {count} hexágono: el dr final (ASLRB A12.152)',
    other: 'Excluye exactamente {count} hexágonos: el dr final (ASLRB A12.152)',
  },
  'screen.search.ownAlways': '{title} · {hex} siempre',
  'screen.search.theirChoice': '{side} elige los hexágonos que registrar · dr {dr}, {n} excluidos',
  'screen.mopUp.theirGuard': 'Rendiciones: {side} elige su guardia',
  'screen.mopUp.guardTag': 'GUARDIA {unit}',
  'screen.mopUp.chooseGuard': 'Rendiciones: elige su guardia (ASLRB A12.153)',
  'screen.mopUp.addTag': 'AÑADIR',
  'screen.mopUp.addHint': 'Añadir {unit}: también declara, y pasa a TI (ASLRB A12.153)',
  'screen.mopUp.dropTag': 'QUITAR',
  'screen.mopUp.dropHint': 'Dejar fuera a esta unidad',
  'screen.mopUp.okTag': 'LIMPIAR',
  'screen.mopUp.okHint': 'Limpiar juntas: cada una queda TI (ASLRB A12.153)',
  'screen.mopUp.cancelHint': 'Sin limpieza',
  'screen.mopUp.outOfReach': {
    one: 'Limpiar con… · {count} Location a nivel del suelo fuera de alcance',
    other: 'Limpiar con… · {count} Locations a nivel del suelo fuera de alcance',
  },
  'screen.mopUp.allInReach': 'Limpiar con… · todas las Locations al alcance',
  'screen.mopUp.group': 'Limpiar…{where}',
  'screen.mopUp.unitEntry': '{unit}: {label}',
  'screen.mopUp.groupHint': 'Elige la MMC que declara (ASLRB A12.153)',
  'screen.mapHandle.cancel': 'CANCELAR',
  'screen.mapHandle.place': 'COLOCAR',
  'screen.throw.whoThrows': '{label}: ¿quién lo lanza?',
  'screen.throw.noMol': 'Sin MOL: volver al grupo de fuego (Esc)',
  'screen.throw.noThrow': 'No lanzar (Esc)',
  'screen.setDc.noSetting': 'No colocar (Esc)',
  'screen.setDc.leaderAssists': 'Set DC: ¿ayuda un leader?',
  'screen.setDc.whoSets': 'Set DC: ¿quién la coloca?',
  'screen.setDc.badge': 'Set DC',
  'screen.setDc.badgeAt': 'Set DC ({loc})',
  'screen.setDc.badgeHidden': '{badge} · oculta',
  'screen.setDc.badgeDetonator': '{badge} · ▸ {detonator}',
  'screen.setDc.noDetonator': '¿detonador?',
  'screen.setDc.detonatorTag': {
    one: '{unit} · {count} hexágono',
    other: '{unit} · {count} hexágonos',
  },
  'screen.setDc.detonatorHint':
    '{unit} detona la Set DC en {loc}: a 2–6 hexágonos en LOS, con un NTC, en una fase de fuego propia o en Defensive First Fire (ASLRB A23.7); se anota en tu registro de bando, sin que el enemigo lo vea',
  'screen.setDc.whoDetonates': 'Set DC: ¿quién la detona?',
  'screen.setDc.detonatorLine': '▸ detona la Set DC en {hex} · {range} hexágonos',
  'screen.setDc.keeps': '{unit} conserva la detonación de la Set DC',
  'screen.setDc.keepsHint':
    'Anota que este HS, y no el otro, puede detonar la Set DC en {loc}: el otro HS nunca podrá (Q&A de ASLRB A23.7)',
  'screen.setDc.toLoc': 'Set DC: en {loc}',
  'screen.setDc.toLocHint': 'La DC se coloca en esa Location en su lugar (ASLRB A23.7)',
  'screen.setDc.chooseDetonator': 'Set DC: elegir su detonador…',
  'screen.setDc.chooseDetonatorHint':
    'Luego haz clic en el asa de la unidad que la detona (ASLRB A23.7)',
  'screen.setDc.inTheOpen': 'Set DC: desplegar a la vista',
  'screen.setDc.hidden': 'Set DC: desplegar oculta',
  'screen.setDc.inTheOpenHint': 'El enemigo la ve desde el principio (ASLRB A23.7)',
  'screen.setDc.hiddenHint':
    'Nadie más la ve hasta que se registre o se detone (ASLRB A23.72, A12.3)',
  'screen.setDc.takeBack': 'Set DC: retirar',
  'screen.ca.turret': 'Arco cubierto de la torreta',
  'screen.ca.vehicle': 'Arco cubierto del vehículo',
  'screen.ca.gun': 'Arco cubierto',
  'screen.ca.spine': '{what} {spine}',
  'screen.ca.ringNote': '{what} {spine} · {note}',
  'screen.ca.ringAsNow': '{what} {spine} (como ahora)',
  'screen.ca.ringNoteThen': '{what} {spine} · {note} · luego la torreta',
  'screen.ca.ringAsNowThen': '{what} {spine} (como ahora) · luego la torreta',
  'screen.commissar.onConfirm': '★ {change} comisario al confirmar',
  'screen.oba.pending': '✸ {mission}: cae al inicio de la AFPh',
  'screen.oba.drifted': '✸ objetivo de {mission} · desviado {distance}',
  'screen.oba.onTarget': '✸ objetivo de {mission} · en el blanco',
  'screen.lane.chip': '{fp} FP en {hex}',
  'screen.lane.chipsGaps': '{chips}; nada en {gaps}',
  'screen.lane.placeHint': 'Colocar aquí la Fire Lane {lane}: {fp} (ASLRB A9.22)',
  'screen.lane.leftGlyph': 'I',
  'screen.lane.rightGlyph': 'D',
  'screen.lane.leftTag': 'IZQUIERDA',
  'screen.lane.rightTag': 'DERECHA',
  'screen.lane.leftHint': 'Los hexágonos del lado izquierdo del Alternate Hex Grain (ASLRB A9.221)',
  'screen.lane.rightHint': 'Los hexágonos del lado derecho del Alternate Hex Grain (ASLRB A9.221)',
  'screen.lane.fieldOfFire': 'Field of Fire de {mg} (A9.21)',
  'screen.latw.desperation': 'Backblast: 1 FP contra todos los de aquí',
  'screen.rcl.backblastZone': 'Zona de Backblast: unidades propias TI (C12.3)',
  'screen.moveBadge.bypass': '{badge} · BYPASS',
  'screen.moveBadge.assault': '{badge} · ASSAULT MOVEMENT',
  'screen.moveBadge.road': '{badge} +1 carretera',
  'screen.moveBadge.smokeTried': '{badge} · Smoke intentado',
  'screen.moveBadge.smokeTriedSome': '{badge} · Smoke intentado {tried}/{of}',
  'screen.ccWithdraw.tag': 'N{level}',
  'screen.ccWithdraw.tagCx': 'N{level} · CX',
  'screen.ccWithdraw.hint': 'Retirarse al nivel {level} de {hex} (ASLRB A11.21)',
  'screen.ccWithdraw.hintCx': 'Retirarse al nivel {level} de {hex} (pasa a CX) (ASLRB A11.21)',
  'screen.surrender.badge': 'se rinde · rueda: rechazar',
  'screen.surrender.badgeMany': 'se rinden · rueda: rechazar',
  'screen.surrender.takePrisoner': 'hacer prisionero · espacio para {room} US#',
  'screen.surrender.noRoom': 'sin espacio',
  'screen.routMap.levelTag': 'N{level} · {mf} MF',
  'screen.routMap.levelHint':
    'Designar el nivel {level} de {hex} como su destino: {mf} MF (ASLRB A10.51)',
  'screen.routMap.interdiction': '⚠ Interdiction posible',
  'screen.routMap.destination': 'destino',
  'screen.routMap.destinationLevel': 'destino · nivel {level}',
  'screen.routMap.endViaMines': 'fin de huida · por campo de minas (opcional)',
  'screen.routMap.end': 'fin de huida',
  'screen.routMap.upTag': 'SUBIR · N{level}',
  'screen.routMap.downTag': 'BAJAR · N{level}',
  'screen.routMap.downGround': 'BAJAR',
  'screen.routMap.up': 'Subir las escaleras de {hex} (ASLRB B23.4)',
  'screen.routMap.down': 'Bajar las escaleras de {hex} (ASLRB B23.4)',
  'screen.routMap.upCrawl':
    'Subir las escaleras de {hex} (ASLRB B23.4): un Low Crawl de una Location (A10.52)',
  'screen.routMap.downCrawl':
    'Bajar las escaleras de {hex} (ASLRB B23.4): un Low Crawl de una Location (A10.52)',
  'screen.smoke.wp': 'WP',
  'screen.smoke.smoke': 'Smoke',
  'screen.smoke.wpGlyph': 'W',
  'screen.smoke.smokeGlyph': 'S',
  'screen.smoke.plannedHint': '{unit} lanza {kind} a {loc}: haz clic para anular el lanzamiento',
  'screen.smoke.throwerTag': '{unit} {kind} ≤ {need}',
  'screen.smoke.throwerNext':
    '{unit}: exponente de {kind} {exponent}, dr ≤ {need}: lanza a continuación; haz clic en un hexágono ámbar',
  'screen.smoke.throwerHint':
    '{unit}: exponente de {kind} {exponent}, dr ≤ {need}: haz clic para que lance a continuación',
  'screen.smoke.throwTag': 'LANZAR · {mf} MF',
  'screen.smoke.throwHint':
    'Lánzalos juntos por {mf} MF de toda la pila; después el defensor puede dispararle (ASLRB A4.2, A8.1). Esc anula el plan',
  'screen.smoke.noWpThrower': 'Ninguna unidad de la pila puede lanzar WP',
  'screen.smoke.noSmokeThrower': 'Ninguna unidad de la pila puede lanzar Smoke',
  'screen.smoke.wheelTitle': '{kind} de {unit} a {hex}',
  'screen.smoke.intoLoc': '{kind} a {loc} · {mf} MF',
  'screen.smoke.intoLocUp': '{kind} a {loc} · {mf} MF · arriba',
  'screen.smoke.places': 'dr ≤ {need} la coloca',
  'screen.smoke.placesUp':
    'dr ≤ {need} la coloca; luego un dr posterior de 1–3 la pone allí arriba, de 4–6 en la propia Location de la pila (ASLRB A24.1)',
  'screen.smoke.reach':
    'Las granadas de {kind} solo van al propio hexágono de la pila o al siguiente (SK1 3.3)',
  'screen.dash.dashing': 'Dash → {hex}',
  'screen.dash.to': 'Dash a {hex}',
  'screen.dash.clickRoad':
    'Haz clic en el hexágono de carretera para cruzar a {hex}, en una esquina numerada para hacer Dash en Bypass, o en otro hexágono ámbar más allá de la carretera (ASLRB A4.63)',
  'screen.dash.clickAmber':
    'Haz clic en un hexágono ámbar más allá de la carretera para hacer Dash allí (ASLRB A4.63)',
  'screen.dash.bypassText':
    'Dash en Bypass de {road} por {along}, cruzando la carretera, hasta {to} · {mf} MF',
  'screen.dash.bypassTag': '{n} · Bypass {mf} MF',
  'screen.dash.bypassHint':
    '{text}. En la Location de carretera de esa esquina: el First Fire contra ella allí es Area Fire (Case J para ordnance), sin TEM del obstáculo (ASLRB A4.63, A4.34)',
  'screen.ovr.placeSmc':
    'Ponlo en uno de los hexágonos ámbar: una Location accesible adyacente sin unidades tuyas, que no sea campo de minas, alambrada ni Open Ground mientras quede otra (ASLRB A4.151)',
  'screen.ovr.none': 'No hay OVR de infantería allí',
  'screen.hw.clickHelp':
    'Haz clic en un hexágono enemigo como objetivo, en uno de tus hexágonos para marcar sus unidades, o en una ficha de HW Direction para la dirección',
  'screen.hw.severalLocations':
    'Hay varias Locations allí: elige una en la rueda (clic derecho en el hexágono)',
  'screen.hw.cancelDraft': 'Cancelar la oleada humana',
  'screen.hw.cancelDraftHint': 'Descartar el borrador: no se declara nada',
  'screen.hw.openBy': '{label} ({leader})',
  'screen.banzai.clickHelp':
    'Haz clic en un hexágono enemigo como objetivo, o en uno de tus hexágonos para marcar sus unidades',
  'screen.dcWheel.title': 'DC en {hex}',
  'screen.dcWheel.dmCa': '+{dm} CA',
  'screen.dcWheel.dmNca': '+{dm} NCA',
  'screen.dcWheel.pillbox': 'DC en el búnker de {hex} ({dm}, {mf} MF)',
  'screen.dcWheel.pillboxHintCa':
    'Colocada contra el búnker: ataca su contenido en la AFPh con la Defense Modification de CA, y un KIA original (su número +2) como mínimo lo elimina (ASLRB B30.31, B30.92)',
  'screen.dcWheel.pillboxHintNca':
    'Colocada contra el búnker: ataca su contenido en la AFPh con la Defense Modification de NCA, y un KIA original (su número +2) como mínimo lo elimina (ASLRB B30.31, B30.92)',
  'screen.dcWheel.intoLoc': 'DC en {loc}',
  'screen.dcWheel.onHill': 'DC en {hex} (la colina)',
  'screen.dcWheel.onLoc': 'DC en {hex} ({loc})',
  'screen.dcWheel.locHint':
    'Coloca la DC en esa Location: ataca todo lo que haya allí en la Advancing Fire Phase',
  'screen.dcWheel.onHexMf': 'DC en {hex} · {mf} MF',
  'screen.dcWheel.placeHint':
    'Coloca la DC en la Location: ataca todo lo que haya allí en la Advancing Fire Phase (30 FP)',
  'screen.dcWheel.placeHintFortified':
    'Coloca la DC en la Location: ataca todo lo que haya allí en la Advancing Fire Phase (30 FP, el TEM fortificado)',
  'screen.dcWheel.breach': 'Brecha {hex}/{from} · 1 MF',
  'screen.dcWheel.breachHintKnown':
    'Coloca la DC contra el lado de hexágono: en la AFPh un NMC o mejor abre una brecha y el mismo DR ataca a las unidades de dentro como Area Fire; después la infantería puede entrar por ella (ASLRB B23.9221)',
  'screen.dcWheel.breachHint':
    'Coloca la DC contra el lado de hexágono sin saber si la Location está fortificada: en la AFPh el DR aplica el TEM fortificado; un NMC o mejor abre brecha en una Location fortificada y la muestra, o muestra que no está fortificada; el mismo DR ataca a las unidades de dentro como Area Fire (ASLRB B23.9221)',
  'screen.moveWheel.into': 'Hacia {hex}',
  'screen.moveWheel.bunker': 'Por la trinchera hasta el búnker ({mf} MF)',
  'screen.moveWheel.bunkerHint':
    'Como si el búnker fuera una trinchera: un MF, sin FFNAM, FFMO ni Snap Shot (ASLRB B30.8, B27.54)',
  'screen.moveWheel.intoMf': 'Hacia {hex} ({mf} MF)',
  'screen.moveWheel.groundHint': 'Al suelo del hexágono, fuera del búnker',
  'screen.moveWheel.minimumMoveHint':
    'Un hexágono como toda la MPh, a cualquier coste; cuenta el coste completo como gastado (ASLRB A4.134)',
  'screen.advance.into': 'Avanzar a {hex}',
  'screen.advance.onTop': 'Encima de {name}',
  'screen.advance.beneath': 'Avanzar bajo {name}',
  'screen.advance.beneathHint':
    'Debajo de inmediato, incluso en uno en poder del enemigo: la capacidad es por bando (ASLRB B27.44, A4.7)',
  'screen.woodsEntry.noBog': 'sin Bog Check (una pila de señuelos)',
  'screen.woodsEntry.bog': 'Bog Check DRM {drm}',
  'screen.woodsEntry.half': 'Entrar con la mitad de MP ({mp} MP)',
  'screen.woodsEntry.halfHint': '{bog}; le quedan {left} MP después ({rule})',
  'screen.woodsEntry.all': 'Entrar con todos los MP ({mp} MP)',
  'screen.woodsEntry.allHint':
    '{bog}; usa todos los MP que le quedan, y aun así puede detenerse ({rule})',
  'screen.pushWheel.title': 'Empujar hacia {hex}',
  'screen.pushWheel.push': 'Empujar {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.lowAmmo':
    'Poner munición escasa en {gun} y luego empujar {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.road': 'por la carretera ',
  'screen.pushWheel.woods': 'por el bosque ',
  'screen.pushWheel.pushHint': 'Haz el DR de Manhandling para este hexágono.',
  'screen.pushWheel.lowAmmoHint':
    'Se pone una ficha de munición escasa en el Gun antes del DR: -2 a este y a todo DR de Manhandling posterior, y su B# pasa a ser un X# con un nuevo B# uno menor (ASLRB C10.3, D3.71).',
  'screen.roadOrWoods.road': 'Por la carretera ({mf} MF)',
  'screen.roadOrWoods.orchardRoadHint':
    'Conserva la bonificación de carretera. Contra el Defensive First Fire: -1 FFMO de un tirador cuya LOS sigue sobre la carretera en este hexágono ({rule} Orchard-Road)',
  'screen.roadOrWoods.orchard': 'Por el huerto ({mf} MF)',
  'screen.roadOrWoods.orchardHint':
    'No es Open Ground: sin FFMO; renuncia a la bonificación de carretera (SK4 1.1.1 Roads, ASLRB B3.43)',
  'screen.roadOrWoods.roadRoutHint':
    'Expuesto a Interdiction aquí, salvo que el enemigo vea el hexágono a través de sus árboles ({rule})',
  'screen.roadOrWoods.roadHint':
    'Conserva la bonificación de carretera. Contra el Defensive First Fire: sin TEM de bosque y -1 FFMO, salvo que el tirador vea el hexágono a través de sus árboles ({rule})',
  'screen.roadOrWoods.woods': 'Por el bosque ({mf} MF)',
  'screen.roadOrWoods.woodsRoutHint': 'No expuesto a Interdiction aquí ({rule})',
  'screen.roadOrWoods.woodsHint':
    '+1 TEM de bosque contra el Defensive First Fire; renuncia a la bonificación de carretera ({rule})',
  'screen.firstFire.wireExit':
    'Unidades enemigas hicieron su dr de salida de la alambrada en {where}: {drs} (ASLRB B26.4).',
  'screen.firstFire.mines':
    'Unidades enemigas que mueven en {where} sobrevivieron a un ataque de campo de minas {attacks}.',
  'screen.firstFire.mineLeaving': 'al salir de {hex}',
  'screen.firstFire.mineEntering': 'al entrar en {hex}',
  'screen.firstFire.minesJoin': ' y ',
  'screen.firstFire.roadblock':
    'Unidades enemigas cruzan la barricada {roadblock} hacia {where} (+1 MF; el +2 de TEM del muro contra un tirador sin Wall Advantage sobre ella, ASLRB B29.3, B9.31).',
  'screen.firstFire.goingBeneath':
    'Unidades enemigas se meten bajo {name} en {where} (+2 TEM y sin FFMO una vez allí, ASLRB B27.3, B27.42).',
  'screen.firstFire.climbingOut':
    'Unidades enemigas salen de {name} en {where} (sin TEM encima; FFMO en Open Ground, ASLRB B27.42).',
  'screen.firstFire.moving': 'Unidades enemigas mueven en {where}.',
  'screen.firstFire.movingBeneath':
    'Unidades enemigas mueven en {where} bajo {name} (+2 TEM, sin FFMO).',
  'screen.firstFire.unitsMoving': {
    one: '{units} enemigo mueve en {where}.',
    other: '{units} enemigos mueven en {where}.',
  },
  'screen.firstFire.unitsMovingBeneath': {
    one: '{units} enemigo mueve en {where} bajo {name} (+2 TEM, sin FFMO).',
    other: '{units} enemigos mueven en {where} bajo {name} (+2 TEM, sin FFMO).',
  },
  'screen.firstFire.concealedUnits': {
    one: 'una unidad oculta',
    other: '{count} unidades ocultas',
  },
  'screen.firstFire.hwOver':
    'Impulso de oleada humana terminado: puedes disparar a las unidades HW en cada Location donde estén (ASLRB D14.32), de una en una: un TPBF obligatorio donde entraron en tu Location va antes que cualquier otro (A8.312), el resto en cualquier orden. Ahora {hex}. Pasa cuando termines aquí.',
  'screen.firstFire.hwOverOthers':
    'Impulso de oleada humana terminado: puedes disparar a las unidades HW en cada Location donde estén (ASLRB D14.32), de una en una: un TPBF obligatorio donde entraron en tu Location va antes que cualquier otro (A8.312), el resto en cualquier orden. Ahora {hex}; para disparar primero a {hexes}, haz clic derecho en ese hexágono. Pasa cuando termines aquí.',
  'screen.firstFire.banzaiOver':
    'Impulso Banzai terminado: puedes disparar a cualquiera de las unidades Banzai (SK4 8.1.8.6), hexágono a hexágono. Ahora {hex}. Pasa cuando termines aquí.',
  'screen.firstFire.banzaiOverOthers':
    'Impulso Banzai terminado: puedes disparar a cualquiera de las unidades Banzai (SK4 8.1.8.6), hexágono a hexágono. Ahora {hex}; para disparar primero a {hexes}, declara tus tiradores y haz clic derecho en ese hexágono. Pasa cuando termines aquí.',
  'screen.firstFire.ending':
    'Unidades enemigas se han detenido en {hex} con movimiento restante: tu última oportunidad de dispararles allí antes de que mueva otra unidad (SK1 3.3.1). Selecciona tus tiradores (mayús+clic en hexágonos, marca unidades) y luego clic derecho en la pila (o mantén pulsado sobre ella): {fire} O pasa.',
  'screen.firstFire.select':
    'Selecciona tus tiradores (mayús+clic en hexágonos, marca unidades) y luego clic derecho en la pila que mueve (o mantén pulsado sobre ella): {fire} O pasa y déjalos seguir.',
  'screen.firstFire.fire': '¡Fuego!',
  'screen.firstFire.motionHint':
    'O un vehículo puede intentar ponerse en Motion en vez de disparar (SK4 3.3.2.1): un dr ≤ los MP que el que mueve ha gastado en su LOS lo pone en Motion y le permite cambiar su orientación.',
  'screen.firstFire.motionAttempt': 'Intento de Motion: {vehicle} {arrow} dr ≤ {mp}',
  'screen.firstFire.rofChoice':
    '{weapons} mantuvo el ROF: vuelve a disparar (sigue sin marcar), o renuncia al ROF para dejar en su lugar el Residual FP del ataque en {hex} (SK1 3.3.1). Pasar lo conserva.',
  'screen.list.and': '{list} y {last}',
  'screen.beneath.enter': 'Entrar en {hex}',
  'screen.beneath.enterMf': 'Entrar en {hex} ({mf} MF)',
  'screen.beneath.onTopHint': 'Encima de {name}: First Fire y FFMO como siempre',
  'screen.beneath.alongTrench': 'Por la trinchera hasta {hex} ({mf} MF)',
  'screen.beneath.goBeneath': 'Entrar y meterse bajo {name} ({mf} MF)',
  'screen.beneath.alongTrenchHint':
    'Trincheras conectadas: un MF sea cual sea el terreno, debajo todo el tiempo, sin FFNAM, FFMO ni Snap Shot (ASLRB B27.54)',
  'screen.beneath.goBeneathHint':
    'Un solo gasto: sin First Fire entre medias, +2 TEM y sin FFMO una vez debajo; el Residual FP y los Snap Shots siguen afectando al entrar (ASLRB B27.4)',
  'screen.minefield.enter': 'Entrar en {hex} (ataque de campo de minas)',
  'screen.minefield.enterMf': 'Entrar en {hex} (ataque de campo de minas) · {cost} MF',
  'screen.minefield.enterMp': 'Entrar en {hex} (ataque de campo de minas) · {cost} MP',
  'screen.minefield.enterHint':
    'El campo de minas ataca a la pila al entrar, y de nuevo al salir (ASLRB B28.41)',
  'screen.minefield.tb': 'Entrar por el TB (2× MF, sin ataque, −1 al First Fire)',
  'screen.minefield.tbCost': 'Entrar por el TB (2× MF, sin ataque, −1 al First Fire) · {cost}',
  'screen.minefield.tbVehicle': 'Entrar por el TB (2× MP, sin ataque)',
  'screen.minefield.tbVehicleCost': 'Entrar por el TB (2× MP, sin ataque) · {cost}',
  'screen.minefield.tbHint':
    'El doble del coste normal a través de un lado de hexágono con Trail Break, sin ataque de campo de minas (ASLRB B28.61, B13.4212)',
  'screen.minefield.clear': 'Entrar y despejar (todos los MF, TI, TB parcial)',
  'screen.minefield.notFromHere': 'No desde aquí',
  'screen.minefield.tbToward': 'TB de salida hacia {hex}',
  'screen.minefield.tbTowardSide': 'TB de salida hacia el lado de hexágono {side}',
  'screen.minefield.tbTowardHint':
    'Si se despeja, un Trail Break desde el lado de hexágono de {hex} hasta este',
  'screen.minefield.clearHint':
    'Sin ataque: se gastan todos los MF al entrar, TI; un DR final ≤ 2 al final de la CCPh coloca el TB (ASLRB B24.74)',
  'screen.routWheel.into': 'Huir a {hex}',
  'screen.routWheel.groundHint':
    'Al suelo del hexágono, fuera del búnker: expuesto a Interdiction según su terreno',
  'screen.routWheel.beneath': 'Huir bajo {name} (+{mf} MF)',
  'screen.routWheel.beneathHint':
    'El MF extra se paga al entrar: sin Interdiction en este hexágono (ASLRB B27.41)',
  'screen.routWheel.pillbox': 'Huir al búnker (+{mf} MF, sin Interdiction aquí)',
  'screen.routWheel.pillboxHint':
    'Un edificio a efectos de huida: el hexágono y el búnker en un solo gasto, así que sin Interdiction en este hexágono; sus MF no cuentan para el edificio más cercano (ASLRB B30.5, B30.41, A10.531)',
  'screen.routWheel.onTopHint':
    'Por el hexágono encima de {name}: expuesto a Interdiction según su terreno',
  'screen.routWheel.intoLoc': 'Huir a {loc}',
  'screen.routWheel.connectionHint':
    'Su única acción en esta fase: la huida termina allí (S70 SSR 2)',
  'screen.routWheel.caveHint': 'A la Location de cueva (S70 SSR 2)',
  'screen.routWheel.outOfPillbox': 'Huir fuera del búnker · 1 MF',
  'screen.routWheel.intoPillbox': 'Huir al búnker · 1 MF',
  'screen.routWheel.outOfPillboxHint': 'Al suelo del hexágono, y luego seguir (ASLRB B30.4)',
  'screen.routWheel.intoPillboxHint':
    'Un edificio a efectos de huida y reagrupamiento: una unidad desmoralizada dentro nunca está obligada a huir (ASLRB B30.5)',
  'screen.routWheel.stairsUp': 'Subir las escaleras al nivel {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDown': 'Bajar las escaleras al nivel {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDownGround': 'Bajar las escaleras · {mf} MF (B23.4)',
  'screen.routWheel.stairsHint':
    'Un paso de huida a otra Location de este hexágono (ASLRB A10.51: la huida es por Location; B23.4: las escaleras)',
  'screen.routWheel.stopHere': 'Detenerse aquí',
  'screen.routWheel.stopHereHint': 'Terminar la huida en este hexágono de edificio o bosque',
  'screen.routWheel.endHere': 'Terminar la huida aquí',
  'screen.routWheel.endHereHint':
    'Reducida a HS por el campo de minas: puede continuar su huida o terminarla aquí (ASLRB B28.413)',
  'screen.routWheel.wire': 'dr de salida de la alambrada (meterse bajo la alambrada)',
  'screen.routWheel.wireHint':
    'Un dado: tantos MF de huida para meterse debajo; si supera los MF restantes, queda enganchada encima (ASLRB B26.41)',
  'screen.routWheel.intoHint': 'La huida continúa hacia este hexágono',
  'screen.routWheel.routOn': 'Seguir huyendo… haz clic en un hexágono ámbar',
  'screen.routWheel.notReachedEnds':
    'No ha llegado a un hexágono de edificio o bosque donde pueda terminar ({ends}, marcados ROUT END): los hexágonos ámbar son adonde puede ir a continuación',
  'screen.routWheel.notReached':
    'No ha llegado a un hexágono de edificio o bosque donde pueda terminar (marcados ROUT END): los hexágonos ámbar son adonde puede ir a continuación',
  'screen.routWheel.rout': 'Huir con {unit}',
  'screen.routWheel.stay': 'Quedarse aquí',
  'screen.routWheel.mustRout': 'Debe huir: {reason}',
  'screen.routWheel.inPillbox':
    'No está obligada a huir: dentro de un búnker (ASLRB B30.5); aun así puede recibir DM',
  'screen.routWheel.noRout': 'No huye',
  'screen.routWheel.noHex': 'Ningún hexágono al que huir',
  'screen.routWheel.noHexHint': 'Ninguna huida legal en esta fase',
  'screen.routWheel.alone': 'Huir en solitario… haz clic en un hexágono',
  'screen.routWheel.clickHex': 'Huir… haz clic en un hexágono',
  'screen.routWheel.clickHexHint':
    'Selecciónala; los hexágonos ámbar son adonde puede ir: haz clic en uno',
  'screen.routWheel.withLeader': 'Huir con {leader}… haz clic en un hexágono',
  'screen.routWheel.withLeaderHint':
    'El leader huye con ella: su DRM ayuda en el MC de Interdiction, pero muere si falla',
  'screen.routWheel.withLeaderWoundedHint':
    'El leader huye con ella: su DRM ayuda en el MC de Interdiction, pero muere si falla; está herido, así que los dos solo huyen hasta donde alcanzan sus tres MF (SK1 3.6)',
  'screen.routWheel.withLeaderShortHint':
    'El leader huye con ella: su DRM ayuda en el MC de Interdiction, pero muere si falla; su SW (o una herida) le cuesta MF, y los dos solo huyen hasta donde alcanzan sus MF (ASLRB A10.711, A4.42, A17.2)',
  'screen.routWheel.withLeaderBarred': 'Huir con {leader}',
  'screen.routWheel.mustRoutUnit': '{unit} (debe huir)',
  'screen.routWheel.cannotRout': 'No puede huir: {why}',
  'screen.routWheel.mayRout': 'Puede huir o quedarse',
  'screen.routWheel.lowCrawl': 'Low Crawl',
  'screen.routWheel.lowCrawlHint': 'Huir con clic usa Low Crawl',
  'screen.routWheel.select': 'Seleccionar para huir',
  'screen.routWheel.selectHint':
    'Selecciona la primera unidad desmoralizada de aquí y un leader que la acompañe (SK1 3.6: las unidades huyen de una en una)',
  'screen.loc.cave': 'la cueva de {hex}',
  'screen.loc.connection': 'la Connection Location',
  'screen.loc.pillbox': 'el búnker',
  'screen.loc.level': 'nivel {level}',
  'screen.loc.outsidePillbox': 'fuera del búnker',
  'screen.loc.ground': 'el suelo',
  'screen.preview.hint': 'Muestra primero en el panel el FP, la columna y el DRM',
  'screen.preview.attack': 'Vista previa del ataque',
  'screen.preview.attackAt': 'Vista previa del ataque · {label}',
  'screen.preview.pillbox': 'Búnker',
  'screen.preview.pillboxUnknown': 'Búnker (contenido desconocido)',
  'screen.preview.pillboxNames': 'Búnker: {names}',
  'screen.preview.outsideNames': 'Fuera del búnker: {names}',
  'screen.preview.locNames': '{loc}: {names}',
  'screen.preview.pillboxOnly': 'Solo afecta al búnker (ASLRB B30.34). {hint}',
  'screen.preview.outsideOnly':
    'Solo afecta a las unidades fuera del búnker (ASLRB B30.34). {hint}',
  'screen.preview.sprayLoc': '{hex}: {fp} FP → columna {column} · DRM {drm}',
  'screen.preview.headline': '{fp} FP → columna {column} · DRM {drm}',
  'screen.preview.residualOnly': 'ninguna unidad moviendo aquí: solo Residual FP (A9.52)',
  'screen.connection.moveThese': 'Sacar a estas {n}…',
  'screen.connection.moveUnit': 'Sacar a {unit}…',
  'screen.connection.into': 'A {loc} · todos los MF',
  'screen.connection.intoHint': 'Emergen ocultas (S70 SSR 2)',
  'screen.connection.advance': 'Avanzar a {loc}',
  'screen.connection.rout': 'Huir con {unit} a {loc}',
  'screen.connection.setUpHere': 'Desplegar {unit} aquí',
  'screen.connection.setUpGroup': 'Desplegar {n} unidades aquí',
  'screen.move.end': 'Terminar movimiento',
  'screen.move.cancel': 'Cancelar movimiento',
  'screen.move.cancelHint':
    'Aún no se ha gastado ningún MF: todavía pueden mover más tarde en esta fase',
  'screen.scenarioChoice.fallback': 'elección del escenario',
  'screen.scenarioChoice.resolveFirst': 'Resuelve primero {rule}',
  'screen.scenarioChoice.resolveHint':
    'Elige “Hacer el dr” o “Este turno no” en el panel de órdenes antes de continuar la fase.',
  'screen.wheel.selectStack': 'Seleccionar pila',
  'screen.wheel.selectStackHint': 'Selecciona todas las unidades de aquí',
  'screen.gun.turnAndFire': 'Girar la torreta y disparar a este hexágono',
  'screen.gun.fireHere': 'Disparar a este hexágono',
  'screen.gun.turnAndFireHint':
    'El objetivo está fuera del arco cubierto de la torreta: la torreta gira primero (DRM de To Hit)',
  'screen.gun.fireHereHint': 'Tirar To Hit contra este hexágono',
  'screen.gun.preview': 'Vista previa del disparo',
  'screen.gun.previewHint': 'Muestra primero en el panel el número To Hit y el DRM',
  'screen.gun.cancel': 'Cancelar disparo',
  'screen.bff.fireMgs': 'Disparar MGs a este hexágono',
  'screen.bff.fireMgsHint':
    'La mitad de FP en la MPh, un cuarto si no se ha detenido; cualquier MG cuyo arco no cubra el objetivo calla (SK4 3.3.2.2, 7.8)',
  'screen.bff.cancel': 'Cancelar fuego de MG',
  'screen.bff.group': 'Bounding First Fire…',
  'screen.bff.groupHint':
    'Disparar en movimiento: el MA a +{from} hasta +{to} según los MP gastados en la LOS del objetivo (detente antes o el dado menor cuenta doble); las MGs a la mitad de FP, un cuarto si no se ha detenido',
  'screen.bff.mgsHint':
    'La mitad de FP en la MPh (un cuarto si no se ha detenido); luego haz clic en el hexágono objetivo. Disparar las MGs hace perder la Advancing Fire Phase.',
  'screen.bff.mgsHintMany':
    'La mitad de FP en la MPh (un cuarto si no se ha detenido); luego haz clic en el hexágono objetivo. Disparar las MGs hace perder la Advancing Fire Phase. Cualquier MG cuyo arco no cubra el objetivo calla.',
  'screen.bff.mgs': 'MGs ({mgs})…',
  'screen.bff.mgOnly': 'Solo {mg}…',
  'screen.setupLevel.cave': 'Desplegar en la cueva',
  'screen.setupLevel.pillbox': {
    one: 'Desplegar en el búnker (cabe {count} squad)',
    other: 'Desplegar en el búnker (caben {count} squads)',
  },
  'screen.setupLevel.level': 'Desplegar en el nivel {level}',
  'screen.setupLevel.hill': 'Desplegar en la colina',
  'screen.setupLevel.outsidePillbox': 'Desplegar fuera del búnker',
  'screen.setupLevel.ground': 'Desplegar en la planta baja',
  'screen.setupLevel.hint':
    '{who} {where}; marca unidades en la tarjeta de la pila para mover solo algunas',
  'screen.setupLevel.pickedHint': '{who} {where}. Solo cambia este hexágono. Después se desmarcan todas las fichas.',
  'screen.setupLevel.theseUnits': 'Estas {n} unidades',
  'screen.setupLevel.inCave': 'en la Location de cueva, bajo la ficha de cueva (+2 TEM; S70 SSR 2)',
  'screen.setupLevel.inPillbox':
    'dentro del búnker, una Location por sí mismo (ASLRB B30.1, B30.111)',
  'screen.setup.concealLevel': '{label}: nivel {level}',
  'screen.setup.concealGround': '{label}: planta baja',
  'screen.setupLevel.onLevel': 'en el nivel {level} del edificio (ficha de nivel, ASLRB B23.421)',
  'screen.setupLevel.onGround': 'en la planta baja',
  'screen.setupHide.ssr': 'SSR',
  'screen.setupHide.fieldPhone': 'ASLRB C1.23: un teléfono de campaña y su Observador',
  'screen.setupHide.showUnit':
    'Mostrar {unit} y sus armas: las unidades ocultas se colocan en el mapa cuando disparan o mueven, o cuando una unidad enemiga entra o intenta entrar en el hexágono ({rule})',
  'screen.setupHide.hideUnit':
    'Ocultar {unit} y sus armas: las unidades ocultas se colocan en el mapa cuando disparan o mueven, o cuando una unidad enemiga entra o intenta entrar en el hexágono ({rule})',
  'screen.setupHide.showStack':
    'Mostrar esta pila y sus armas: las unidades ocultas se colocan en el mapa cuando disparan o mueven, o cuando una unidad enemiga entra o intenta entrar en el hexágono ({rule})',
  'screen.setupHide.hideStack':
    'Ocultar esta pila y sus armas: las unidades ocultas se colocan en el mapa cuando disparan o mueven, o cuando una unidad enemiga entra o intenta entrar en el hexágono ({rule})',
  'screen.setupHide.gunHip':
    '{hint}; un Gun se oculta mediante HIP con su crew (SK4 6.4), sin consumir el cupo',
  'screen.setupHide.gunHipFull':
    '{hint}; un Gun emplazado se oculta mediante HIP con la crew que lo sirve (ASLRB A12.34), sin consumir el cupo',
  'screen.setupHide.quota': {
    one: '{hint}; {se} de {count} equivalente de squad oculto hasta ahora',
    other: '{hint}; {se} de {count} equivalentes de squad ocultos hasta ahora',
  },
  'screen.fortSetup.inTheOpen': '{name}: desplegar a la vista',
  'screen.fortSetup.hidden': '{name}: desplegar oculto',
  'screen.fortSetup.knownMinesHint':
    'Un campo de minas conocido o señuelo se coloca en el tablero (ASLRB B28.45, B28.47)',
  'screen.fortSetup.minesHint':
    'Un campo de minas se anota y nunca está en el tablero hasta que ataca (ASLRB B28.1)',
  'screen.fortSetup.inTheOpenHint': 'Colócalo en el tablero a la vista de todos',
  'screen.fortSetup.hiddenHint':
    'Oculto hasta que una unidad enemiga en Good Order tenga LOS hacia él a 16 hexágonos o menos (a cualquier distancia fuera de terreno de ocultación), una unidad que esté en él pierda la ocultación, o se reclame su TEM (ASLRB A12.33)',
  'screen.fortSetup.roadblockSide': 'Barricada: elige el lado de hexágono…',
  'screen.fortSetup.roadblockSideHint':
    'El lado de hexágono de carretera que obstruye: elige uno en el mapa (ASLRB B29.1)',
  'screen.fortSetup.pillboxFace': 'Búnker: orientar hacia…',
  'screen.fortSetup.pillboxFaceHint':
    'Arco cubierto: {arc} · elige un vértice de hexágono en el mapa (ASLRB B30.1)',
  'screen.fortSetup.pillboxFaceHintNone':
    'Arco cubierto: aún ninguno · elige un vértice de hexágono en el mapa (ASLRB B30.1)',
  'screen.fortSetup.takeBack': 'Retirar {name}',
  'screen.fortSetup.takeBackHint': 'De vuelta a la bandeja',
  'screen.setupBeneath.onTopWire': 'Desplegar encima de la alambrada',
  'screen.setupBeneath.onTop': 'Desplegar encima de {name}',
  'screen.setupBeneath.beneathWire': 'Desplegar bajo la alambrada',
  'screen.setupBeneath.inFoxhole': {
    one: 'Desplegar en el foxhole (cabe {count} squad)',
    other: 'Desplegar en el foxhole (caben {count} squads)',
  },
  'screen.setupBeneath.beneath': 'Desplegar bajo {name}',
  'screen.setupBeneath.whereOnTopWire': 'encima de la ficha, fuera de ella (ASLRB B26.4)',
  'screen.setupBeneath.whereBeneathWire': 'bajo la alambrada (ASLRB B26.4)',
  'screen.setupBeneath.whereOnTopFoxhole':
    'encima de la ficha, fuera de ella (ASLRB B27.1, B27.12)',
  'screen.setupBeneath.whereInFoxhole': {
    one: 'en el foxhole (cabe {count} squad) (ASLRB B27.1, B27.12)',
    other: 'en el foxhole (caben {count} squads) (ASLRB B27.1, B27.12)',
  },
  'screen.setupBeneath.whereOnTopTrench': 'encima de la ficha, fuera de ella (ASLRB B27.51)',
  'screen.setupBeneath.whereBeneath': 'bajo {name} (ASLRB B27.51)',
  'screen.setupBeneath.vehicleOnTop': '{vehicle}: encima de {name}',
  'screen.setupBeneath.vehicleBeneath': '{vehicle}: bajo {name}',
  'screen.setupBeneath.vehicleOnTopHint':
    'De nuevo encima: puede mover, pero un vehículo de cadenas hace Bog Check al cambiar de VCA en un hexágono de trinchera (ASLRB B27.55)',
  'screen.setupBeneath.vehicleBeneathHint':
    'Bajo {name}: Hull Down, nunca mueve (sin Start MP, cambio de VCA ni Motion), fuera de su capacidad de infantería (ASLRB B27.51, B27.52)',
  'screen.dummy.add': 'Añadir un "?" señuelo (quedan {left} de {total} "?")',
  'screen.dummy.addStack': 'Añadir una pila de señuelos (2 "?") (quedan {left} de {total} "?")',
  'screen.dummy.notTerrain':
    'No es un terreno indicado en rojo en la Terrain Chart: no puede colocarse ahí ningún "?" del OB (ASLRB A12.12)',
  'screen.dummy.outside': '{why} (ASLRB A2.9)',
  'screen.dummy.big58Here':
    'Aquí hay una pila de señuelos de ⅝": no admite "?" de ½" (ASLRB A12.11)',
  'screen.dummy.notEnoughOb': 'No quedan suficientes "?": el OB da {total}',
  'screen.dummy.notEnoughObStack':
    'No quedan suficientes "?": el OB da {total}, y una pila de señuelos necesita dos (A12.1 nota 18)',
  'screen.dummy.addHint':
    'Un "?" sin nada debajo: mueve como si tuviera una unidad real hasta que el enemigo lo descubre (ASLRB A12.11)',
  'screen.dummy.takeBack': 'Retirar un "?" señuelo',
  'screen.dummy.loneBack': 'Un "?" no puede quedarse solo: se retiran ambos (A12.1 nota 18)',
  'screen.dummy.oneBackTray': 'Un "?" de vuelta a la bandeja',
  'screen.dummy.oneBack': 'Retirar un "?"',
  'screen.dummy.notEnoughEntering':
    'No quedan suficientes "?": las fuerzas que entran traen {total}',
  'screen.dummy.notEnoughEnteringStack':
    'No quedan suficientes "?": las fuerzas que entran traen {total}, y una pila de señuelos necesita dos (A12.1 nota 18)',
  'screen.dummy.addEnteringHint':
    'Un "?" del OB sin nada debajo, que entra con estos refuerzos solo este turno (ASLRB A12.11)',
  'screen.dummy.big58Alone':
    'Una pila de señuelos de ⅝" no admite ningún otro "?" ni unidad debajo en su Location (ASLRB A12.11)',
  'screen.dummy.add58Vehicle':
    'Añadir una pila de señuelos de ⅝" (2 "?") como vehículo (quedan {left} de {total} "?")',
  'screen.dummy.add58VehicleHint':
    'Dos "?" de ⅝" sin nada debajo, que se hacen pasar por un vehículo; entran con estos refuerzos solo este turno (ASLRB A12.11, A12.2)',
  'screen.dummy.add58': 'Añadir un "?" de ⅝" a la pila de señuelos',
  'screen.dummy.noneLeftEntering': 'No quedan "?": las fuerzas que entran traen {total}',
  'screen.dummy.add58Hint': 'Un "?" de ⅝" más en la pila (ASLRB A12.11)',
  'screen.dummy.takeBack58': 'Retirar un "?" de ⅝"',
  'screen.dummy.oneBack58': 'Retirar un "?" de ⅝"',
  'screen.vehicleSetup.faceVehicle': 'Orientar {vehicle} hacia…',
  'screen.vehicleSetup.face': 'Orientar hacia…',
  'screen.vehicleSetup.vcaHint':
    'Arco cubierto del vehículo: {spine} · elige un vértice de hexágono en el mapa',
  'screen.vehicleSetup.tcaHint':
    'Arco cubierto de la torreta: {spine} · elige un vértice de hexágono en el mapa',
  'screen.vehicleSetup.ceHint':
    'CE: la tripulación ve y dispara mejor (sin el +1 BU al To Hit, tasa de carretera ½ MP) pero puede ser alcanzada (+2 DRM); BU: a salvo del fuego salvo en la medida en que lo esté el AFV (SK4 7.7)',
  'screen.vehicleSetup.notDugIn': 'no atrincherado',
  'screen.vehicleSetup.digIn': 'Atrincherar',
  'screen.vehicleSetup.digInHint':
    'Un AFV atrincherado nunca sale de su hexágono de despliegue ni cambia de VCA; +{drm} al To Hit contra él, y todo impacto en el casco es un fallo ({rule})',
  'screen.vehicleMove.smokeMortarHere': 'Smoke Mortar aquí (sM{n})',
  'screen.vehicleMove.smokeMortarHereHint':
    'Un DR ≤ {n} (+1 BU, +2 si no se ha detenido, más cualquier Hindrance en el camino) coloca Smoke disperso (+2) aquí por 1 MP; un fallo no cuesta nada ({rule})',
  'screen.vehicleMove.moveWaiter': 'Mover {vehicle}',
  'screen.vehicleMove.stillMoving': {
    one: '{mover} aún está moviendo: termina antes ese movimiento',
    other: '{mover} aún están moviendo: termina antes ese movimiento',
  },
  'screen.vehicleMove.endMovers': 'Terminar el movimiento de {mover}',
  'screen.vehicleMove.endMoversHint':
    '{mover} termina su movimiento; después este vehículo puede mover',
  'screen.vehicleMove.endMoversDelayHint':
    '{mover} gasta aquí los MP restantes como demora y termina su movimiento; después este vehículo puede mover',
  'screen.vehicleMove.movesAs': 'Mueve como …',
  'screen.vehicleMove.movesAsHint':
    'Una pila de señuelos de 5/8" que se hace pasar por un vehículo conduce como un tipo de vehículo de tu bando aún en juego (ASLRB A12.11)',
  'screen.vehicleMove.start': 'Arrancar (1 MP)',
  'screen.vehicleMove.startAgain': 'Arrancar de nuevo (1 MP)',
  'screen.vehicleMove.carryOn': 'continuar (en Motion)',
  'screen.vehicleMove.startLower': 'arrancar (1 MP)',
  'screen.vehicleMove.bogHint':
    'Un intento de salir del Bog: dado de color × dado blanco MP para arrancar; un dado de color 5 lo deja Mired, un 6 lo inmoviliza (SK4 7.6)',
  'screen.vehicleMove.redMpHint':
    'MP rojos: un DR de fiabilidad mecánica cada vez que arranca (SK4 3.3.2)',
  'screen.vehicleMove.startHint':
    'Después haz clic en un hexágono verde de delante; gira el casco para ir a otro sitio',
  'screen.vehicleMove.stayPut': 'quedarse quieto (sin MP de arranque)',
  'screen.towing.withSmc': ' (con {units})',
  'screen.towing.limber': 'Enganchar {gun}',
  'screen.towing.limberHint':
    'Su crew lo engancha para remolcarlo (ASLRB C10.2): ninguno de los dos puede disparar el resto del turno de jugador; después elige su arco cubierto en el mapa (el vértice actual lo conserva)',
  'screen.towing.unlimber': 'Desenganchar {gun}',
  'screen.towing.unlimberHint':
    'Su crew lo desengancha para volver a disparar normalmente (ASLRB C10.2): ninguno de los dos puede disparar el resto del turno de jugador; después elige su arco cubierto en el mapa',
  'screen.towing.hook': 'Acoplar {gun}',
  'screen.towing.hookLoad': 'Acoplar {gun} y cargar su crew',
  'screen.towing.hookHint':
    'La mitad de los MP del vehículo, dos tercios con un M# en círculo (ASLRB C10.11); se hace tras el Defensive First Fire, si la crew sigue sin estar pinned y en Good Order; Gun, crew y vehículo quedan entonces TI. Elige el arco cubierto del Gun en el mapa',
  'screen.towing.unhook': 'Desacoplar {gun}',
  'screen.towing.unhookHint':
    'La mitad de los MP del vehículo, dos tercios con un M# en círculo (ASLRB C10.12): una crew o HS a bordo baja con el Gun, que queda TI y no puede empujarse en este turno de jugador. Elige su arco cubierto en el mapa',
  'screen.towing.abandon': 'Abandonar {vehicle}',
  'screen.towing.abandonHint':
    'La crew inherente sale en Good Order y el vehículo queda abandonado (ASLRB D5.41); sus pasajeros bajan bajo él',
  'screen.towing.abandonUnhook': 'Abandonarlo y desacoplar {gun}',
  'screen.towing.abandonUnhookHint':
    'La crew sale y desacopla al hacerlo el Gun remolcado (ASLRB D5.41, C10.12); elige el arco cubierto del Gun en el mapa',
  'screen.towing.portee': 'Cargar {gun} en portee en {vehicle}',
  'screen.towing.porteeHint':
    'La crew gasta toda su MPh (ASLRB C10.51); si sigue sin estar pinned y en Good Order, el Gun sube al vehículo orientado hacia su frente, y crew y vehículo quedan TI',
  'screen.towing.porteeRear': 'Cargar {gun} en portee en {vehicle}, orientado hacia atrás',
  'screen.towing.porteeRearHint':
    'Como al cargar en portee, con el Gun orientado hacia la trasera del vehículo (ASLRB C10.53)',
  'screen.towing.unportee': 'Descargar {gun} de {vehicle}',
  'screen.towing.unporteeHint':
    'La crew gasta toda su MPh (ASLRB C10.51) para bajar el Gun junto al vehículo',
  'screen.towing.reenter': 'Entrar en {vehicle} como su crew',
  'screen.towing.reenterHint':
    'La crew gasta toda su MPh y pasa a ser la crew inherente del vehículo (ASLRB D5.42); el vehículo puede mover el próximo turno de jugador',
  'screen.towing.reenterHook': 'Entrar en {vehicle} y acoplar {gun}',
  'screen.towing.reenterHookHint':
    'Como al entrar en él, y acoplando también el Gun (ASLRB D5.42, C10.11); elige el arco cubierto del Gun en el mapa',
  'screen.passengers.board': 'Subir a {vehicle}',
  'screen.passengers.boardHint':
    'Un MF para subir (ASLRB D6.4): están a bordo cuando termina el movimiento, si siguen sin estar pinned y en Good Order; el vehículo conserva un cuarto de sus MP por cada MF que les quede',
  'screen.passengers.unload': 'Desembarcar pasajeros',
  'screen.passengers.unloadHint':
    'Desembarcar {units} bajo el vehículo (ASLRB D6.5): un cuarto de sus MP; pueden seguir moviendo con lo que les quede de cuatro MF antes de que mueva cualquier otra unidad',
  'screen.passengers.routBeneath': 'Huir con {unit} bajo el vehículo',
  'screen.passengers.routBeneathHint':
    'Un pasajero desmoralizado puede quedarse a bordo, libre de los requisitos de huida, o huir bajo su vehículo detenido, lo que consume toda su huida (ASLRB D6.1, D5.311)',
  'screen.vehicleMove.stayPutHint':
    'Empieza su MPh detenido donde está: demora, apuntar la torreta, Bounding First Fire o usar su lanzador de humo, y luego arrancar (1 MP) o terminar su movimiento (ASLRB D3.3; SK4 3.3.2.2)',
  'screen.vehicleMove.stayPutHintAsl':
    'Empezar su MPh detenido donde está: Delay, orientar la torreta, hacer Bounding First Fire o usar su lanzador de humo, y luego arrancar (1 MP) o terminar su movimiento (ASLRB D3.3)',
  'screen.vehicleMove.wreck': 'pasar a Wreck',
  'screen.vehicleMove.wreckHint':
    'Solo un vehículo por bando puede terminar la MPh en un hexágono: haz que uno siga, o convierte uno en Wreck (SK4 3.3.2)',
  'screen.vehicleMove.enterAll': 'Entrar con todos los MP ({mp} MP)',
  'screen.vehicleMove.enterAllHint':
    'Gasta todos los MP restantes en entrar en este hexágono sin detenerte, para que el vehículo pueda terminar su movimiento en Motion ({rule})',
  'screen.vehicleMove.stopFree': 'Detenerse (gratis)',
  'screen.vehicleMove.stop': 'Detenerse (1 MP)',
  'screen.vehicleMove.stopHint':
    'Un vehículo detenido puede hacer una demora, y vuelve a arrancar por 1 MP',
  'screen.vehicleMove.delayHint':
    'Gasta MP sin moverte: una sola oportunidad de Defensive First Fire para toda la demora; los MP cuentan para el DRM de Bounding First Fire (SK4 3.3.2.2). S hace una demora de 1 MP; el panel lateral admite cualquier cantidad.',
  'screen.vehicleMove.delay': 'Demora…',
  'screen.vehicleMove.delayMp': '{n} MP',
  'screen.vehicleMove.delayMpHint': 'Demora de {n} MP aquí (quedan {left})',
  'screen.vehicleMove.delayAll': 'Los {n} MP',
  'screen.vehicleMove.delayAllHint': 'Demora del resto de MP aquí; luego terminar el movimiento',
  'screen.vehicleMove.hullNote':
    '1 MP por vértice de hexágono (2 y un Bog Check en bosque o edificio)',
  'screen.vehicleMove.turretNote': 'gratis con cada gasto de MP',
  'screen.vehicleMove.vcaHint': 'VCA: {spine} · elige un vértice de hexágono en el mapa',
  'screen.vehicleMove.tcaHint': 'TCA: {spine} · elige un vértice de hexágono en el mapa',
  'screen.vehicleMove.smokeMortar': 'Smoke Mortar (sM{n})',
  'screen.vehicleMove.smokeMortarHint':
    'Haz clic derecho en un hexágono a 1–3 hexágonos, en la LOS y el arco cubierto de la torreta del AFV, y elige "Smoke Mortar aquí" ({rule})',
  'screen.vehicleMove.smokeDispenser': 'Lanzador de humo ({kind}{n})',
  'screen.vehicleMove.smokeDispenserHint':
    'Un DR ≤ {n} (+1 BU) coloca Smoke disperso (+2) en este hexágono por 1 MP; un fallo no cuesta nada ({rule})',
  'screen.vehicleMove.exit': 'Salir del mapa',
  'screen.vehicleMove.exitHint': 'Abandonar el mapa',
  'screen.vehicleMove.exitMp': 'Salir del mapa · {mp} MP',
  'screen.vehicleMove.exitEdgeHint':
    'Abandonar el mapa por este borde (también: haz clic en el hexágono de más allá)',
  'screen.vehicleMove.endStopped': 'Terminar movimiento (detenido)',
  'screen.vehicleMove.endInMotion': 'Terminar movimiento (en Motion)',
  'screen.vehicleMove.endStoppedHint': 'Los MP restantes se gastan aquí como demora',
  'screen.vehicleMove.endInMotionHint': 'Un vehículo que no se detiene sigue en Motion',
  'screen.vehicleMove.endShortOf': 'Terminar movimiento en Motion, antes de {hex}',
  'screen.vehicleMove.endShortOfHint':
    '{why}. Sin los MP para entrar en el hexágono al que quiere entrar, un vehículo puede terminar su movimiento en Motion ({rule})',
  'screen.vehicleMove.cancelHint':
    'Aún no se ha gastado nada: el vehículo todavía puede actuar más tarde en esta fase',
  'screen.dcCharge.group': 'Carga con DC contra…',
  'screen.dcCharge.entry': '{unit} → {vehicle} en {hex}',
  'screen.dcCharge.entryHint':
    'Una carga Banzai en solitario contra el AFV; si sigue sin desmoralizar en su hexágono tras el Defensive First Fire, un ataque de CC contra él con CCV 5 y DRM -3, gastando la DC (SSR 2). La unidad debe ver el AFV: se comprueba al declarar',
  'screen.dcCharge.groupHint':
    'Una carga Banzai en solitario contra un AFV enemigo de una unidad que posee una DC (SSR 2)',
  'screen.infantryMove.manhandle': 'Manhandling de {gun}',
  'screen.infantryMove.manhandleMany': 'Manhandling de {gun} ({n})',
  'screen.infantryMove.manhandleHint':
    'Empuja el Gun hexágono a hexágono: MF dobles, un DR contra M{m} en cada hexágono; Hazardous Movement',
  'screen.infantryMove.ewdHint': '{ewd}. {hint}',
  'screen.infantryMove.move': 'Mover',
  'screen.infantryMove.moveMany': 'Mover ({n})',
  'screen.infantryMove.moveAs': 'Mover como…',
  'screen.infantryMove.doubleTime': 'Double Time (CX)',
  'screen.infantryMove.doubleTimeHint': 'MF extra; las unidades pasan a CX',
  'screen.infantryMove.assault': 'Assault Move',
  'screen.infantryMove.assaultHint':
    'Un solo hexágono; sin bonificación de Defensive First Fire contra ella',
  'screen.infantryMove.dashNoRoad':
    'No hay ningún hexágono de carretera junto a esta pila (ASLRB A4.63)',
  'screen.infantryMove.dash': 'Dash…',
  'screen.infantryMove.dashHint':
    'Cruzando la carretera hasta una Location del otro lado, con las dos entradas de dos hexágonos dentro de los MF: luego haz clic en un hexágono final ámbar. El First Fire contra la pila en la carretera es Area Fire, ordnance +2 (Case J), para cada tirador para el que ambos extremos no son Open Ground (ASLRB A4.63)',
  'screen.infantryMove.removeMines': 'Retirar las minas A-T (1 MF; desaparecen al final de la MPh)',
  'screen.infantryMove.removeMinesHint':
    'La infantería que para entonces no esté pinned ni desmoralizada las retira al final de la MPh (ASLRB B28.53)',
  'screen.infantryMove.wire': 'Meterse bajo la alambrada (dr de salida de la alambrada)',
  'screen.infantryMove.wireHint':
    'Cada unidad que está encima tira un dado y gasta tantos MF para meterse debajo (sin DRM de liderazgo); un dr superior a sus MF restantes la deja enganchada encima en esta MPh. El DEFENSOR ve el dr antes de disparar (ASLRB B26.4)',
  'screen.infantryMove.lateDoubleTime': 'Double Time ahora…',
  'screen.infantryMove.lateDoubleTimeHint':
    'Un MF más, y una ficha CX de inmediato (su IPC uno menos) para el resto del movimiento (ASLRB A4.5)',
  'screen.infantryMove.stillMovingIn': {
    one: '{units} en {hex} aún está moviendo: termina antes ese movimiento',
    other: '{units} en {hex} aún están moviendo: termina antes ese movimiento',
  },
  'screen.infantryMove.stillMoving': {
    one: '{units} aún está moviendo: termina antes ese movimiento',
    other: '{units} aún están moviendo: termina antes ese movimiento',
  },
  'screen.infantryMove.endMoveIn': 'Terminar movimiento en {hex}',
  'screen.infantryMove.endOthersHint': '{units} se detienen; después esta pila puede mover',
  'screen.infantryMove.stopTicked': 'Detener aquí a {units}',
  'screen.infantryMove.stopTickedHint':
    'Termina su movimiento en esta fase; el resto ({rest}) sigue moviendo',
  'screen.infantryMove.goOnWith': 'Seguir primero con {units}',
  'screen.infantryMove.goOnWithHint':
    '{rest} esperan aquí y mueven después, conservando sus MF restantes',
  'screen.infantryMove.endGroup': 'Terminar movimiento (este grupo)',
  'screen.infantryMove.endResumedHint':
    '{units} se detienen aquí en esta fase con los MF que les quedan; haz clic en un hexágono en su lugar para que sigan',
  'screen.infantryMove.stopHere': 'Detenerse aquí…',
  'screen.infantryMove.stopHereHint':
    'Termina el movimiento de una unidad en esta fase; el resto sigue moviendo',
  'screen.infantryMove.cancelIn': 'Cancelar movimiento en {hex}',
  'screen.infantryMove.cancelHint':
    'Aún no se ha gastado ningún MF: {units} todavía pueden mover más tarde en esta fase',
  'screen.infantryMove.exitHint': 'Abandonar el mapa para obtener VP de salida',
  'screen.split.ownNew': 'con su propio "?" nuevo',
  'screen.split.withN': 'con {n} "?"',
  'screen.split.ownNewHint':
    'Se marcha bajo un "?" recién creado (A12.11); la pila conserva su "?"',
  'screen.split.withNHint':
    'Se lleva {n} de los "?" de la pila y se le añade uno nuevo propio (A12.11)',
  'screen.split.unitHint': 'Separar esta unidad de la pila oculta (A12.11)',
  'screen.split.dummies': '{n} "?"',
  'screen.split.dummiesFirstHint':
    'Una pila de señuelos de {n} "?" se marcha; {stay} se quedan y reciben su propio "?" nuevo (A12.11; Q&A: 3 en 2 + 2)',
  'screen.split.dummiesHint':
    'Una pila de señuelos de {n} "?" se marcha; {stay} se quedan (A12.11; Q&A: 3 en 2 + 2)',
  'screen.split.group': 'Separar…',
  'screen.split.groupHint': 'Parte de esta pila oculta mueve; cada parte conserva un "?" (A12.11)',
  'screen.split.asLeader': 'Mover como con un leader (6 MF)',
  'screen.split.asLeaderHint':
    'Una pila de señuelos mueve como si tuviera una unidad real, bonificación de leader incluida (A12.11); el enemigo ve los MF gastados, nunca los MF restantes (A12.16)',
  'screen.entrenchMove.into': 'Entrar en {name} ({mf} MF)',
  'screen.entrenchMove.outOf': 'Salir de {name} ({mf} MF)',
  'screen.entrenchMove.intoHint':
    'Un MF aparte al que el DEFENSOR puede disparar primero (ASLRB A8.12); debajo: +2 TEM, sin FFMO (B27.3, B27.42)',
  'screen.entrenchMove.intoFreeHint':
    'Un MF aparte al que el DEFENSOR puede disparar primero (ASLRB A8.12); debajo: +2 TEM, sin FFMO (B27.3, B27.42). Gratis mientras la ficha esté oculta (A12.33)',
  'screen.entrenchMove.outOfHint':
    'Un MF aparte al que el DEFENSOR puede disparar (ASLRB A8.12, B27.4); encima se aplica el TEM del hexágono, y FFMO en Open Ground',
  'screen.pillboxMove.out': 'Salir del búnker ({mf} MF)',
  'screen.pillboxMove.into': 'Entrar en el búnker ({mf} MF)',
  'screen.pillboxMove.outHint':
    'Un MF propio, al suelo del hexágono, donde el DEFENSOR puede disparar a la pila (ASLRB B30.4, B30.33)',
  'screen.pillboxMove.intoHint':
    'Un MF propio tras cualquier First Fire contra el hexágono (ASLRB B30.4 EX, B30.33); dentro: la Defense Modification de CA o NCA del búnker, LOS hacia fuera solo por su arco cubierto (B30.112, B30.113, B30.2)',
  'screen.pillboxMove.intoFreeHint':
    'Un MF propio tras cualquier First Fire contra el hexágono (ASLRB B30.4 EX, B30.33); dentro: la Defense Modification de CA o NCA del búnker, LOS hacia fuera solo por su arco cubierto (B30.112, B30.113, B30.2). Gratis mientras esté oculto (A12.33)',
  'screen.pillboxMove.trench': 'Entrar en la trinchera ({mf} MF)',
  'screen.pillboxMove.trenchHint':
    'Desde el búnker bajo la trinchera de su hexágono, como si el búnker fuera una trinchera: el MF del búnker, sin MF de trinchera (ASLRB B30.8)',
  'screen.stairs.level': 'Nivel {level} · {mf} MF',
  'screen.stairs.ground': 'Planta baja · {mf} MF',
  'screen.stairs.upHint':
    'Subir las escaleras de {hex} (ASLRB B23.4); el defensor puede disparar allí a la pila',
  'screen.stairs.downHint':
    'Bajar las escaleras de {hex} (ASLRB B23.4); el defensor puede disparar allí a la pila',
  'screen.caveMove.into': 'A {loc} · {mf} MF',
  'screen.caveMove.connectionHint':
    'Fuera de la vista, anotado en secreto; entrar es la única acción de la unidad en esta fase (S70 SSR 2)',
  'screen.caveMove.intoHint': 'Bajo la ficha de cueva: +2 TEM, sin LOS a las colinas (S70 SSR 2)',
  'screen.caveMove.hill': 'A la colina · {mf} MF',
  'screen.caveMove.hillHint': 'Al propio {hex}, por encima de la cueva',
  'screen.placeDc.none': 'No hay ningún hexágono adyacente en el que pueda colocarse la DC',
  'screen.placeDc.label': 'Colocar DC…',
  'screen.placeDc.hint':
    'Luego haz clic en un hexágono ámbar: un hexágono adyacente, incluidos los ocupados por el enemigo. Colocarla cuesta los MF que costaría entrar, gastados en este hexágono, así que colócala antes de que la pila se quede sin MF o termine su movimiento (SK1 4.3; un AFV enemigo allí es el objetivo: antes un PAATC, SK4 4.3)',
  'screen.locTask.where': ' (nivel {level})',
  'screen.locTask.labelWhere': '{label}{where}',
  'screen.kindle.notBurnable': '{terrain} no es terreno inflamable (ASLRB B25.1)',
  'screen.kindle.ablaze': 'La Location ya está en llamas',
  'screen.kindle.needsLeader':
    'Solo puede prender fuego una unidad apilada con un leader en Good Order, o un SMC solo (ASLRB B25.11)',
  'screen.kindle.noInfantry':
    'No hay aquí infantería en Good Order, no pinned, que no haya disparado en esta fase',
  'screen.kindle.label': 'Prender fuego…{where}',
  'screen.kindle.hint':
    'Intentar iniciar unas llamas en {terrain}: número de ignición {n}; todo intento aquí se predesigna de una vez (ASLRB B25.11)',
  'screen.entrench.alreadyBeneath': 'Ya está bajo {name} (ASLRB B27.11)',
  'screen.entrench.alreadyEntrenched': 'Ya está bajo la fortificación de campaña (ASLRB B27.11)',
  'screen.entrench.noMmc':
    'No hay aquí ninguna MMC en Good Order, no pinned, que no haya disparado ni recibido una tarea en esta fase (ASLRB B27.11)',
  'screen.entrench.label': 'Atrincherarse…',
  'screen.entrench.hint':
    'Cada squad o HS marcado hace su propio DR: un foxhole 1S con un DR final ≤ 5; todo participante queda TI durante el turno de jugador (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrm':
    'Cada squad o HS marcado hace su propio DR: un foxhole 1S con un DR final ≤ 5 ({drms}); todo participante queda TI durante el turno de jugador (ASLRB B27.11, A4.8)',
  'screen.entrench.hintGrow':
    'Cada squad o HS marcado hace su propio DR: un foxhole 1S con un DR final ≤ 5, que amplía en un tamaño {name} de aquí; todo participante queda TI durante el turno de jugador (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrmGrow':
    'Cada squad o HS marcado hace su propio DR: un foxhole 1S con un DR final ≤ 5 ({drms}), que amplía en un tamaño {name} de aquí; todo participante queda TI durante el turno de jugador (ASLRB B27.11, A4.8)',
  'screen.rallyName.in': '{unit} en {hex}',
  'screen.rallyName.inDm': '{unit} en {hex} (DM)',
  'screen.rallyName.dm': '{unit} (DM)',
  'screen.rallyWheel.rallyAll': '{leader} reagrupa a todos',
  'screen.rallyWheel.selfRally': 'Autorreagrupar {unit}',
  'screen.rallyWheel.rally': '{leader} reagrupa a {unit}',
  'screen.rallyWheel.rallyBroken': '{leader} reagrupa {n} unidades desmoralizadas',
  'screen.rallyWheel.group': 'Reagrupar',
  'screen.usmc.deploy': 'Desdoblar {unit} (NTC)',
  'screen.usmc.deployHint':
    'Supera un chequeo de tarea normal para dividir el squad en dos half-squads 3-4-8: su única acción de la Rally Phase (SK4 8.4)',
  'screen.usmc.recombine': 'Recombinar en un 7-6-8 ({leader})',
  'screen.usmc.recombineHint':
    'Dos half-squads 3-4-8 en Good Order con un leader en Good Order pasan a ser un 7-6-8: su única acción de la Rally Phase (SK4 8.4.1)',
  'screen.usmc.deployNtc': 'Desdoblar (NTC)',
  'screen.dm.entry': '{label}: {unit}',
  'screen.dm.group': 'DM…',
  'screen.fireWheel.atHex': 'Disparar a este hexágono',
  'screen.fireWheel.banzaiHint':
    'Impulso Banzai terminado: el defensor puede disparar a cualquier hexágono Banzai (SK4 8.1.8.6). {hex} vuelve a aparecer después de este',
  'screen.fireWheel.banzaiNow': 'Disparar ahora a este hexágono Banzai',
  'screen.fireWheel.banzaiNowHint':
    'Pasa primero a este hexágono Banzai y luego elige los tiradores; {hex} vuelve a aparecer después (SK4 8.1.8.6)',
  'screen.fireWheel.blind': 'Disparar a este hexágono (sin enemigos a la vista)',
  'screen.fireWheel.blindHint':
    'Area Fire contra un hexágono donde no ves enemigos: cualquier cosa oculta allí es atacada a la mitad de FP y revelada si resulta afectada ({rule}); si no, el fuego se pierde',
  'screen.fireWheel.ftAfvHint':
    'Predesigna el AFV: una tirada To Kill en la tabla HE & Flame (TK 8, ½ a 2 hexágonos, +1 CE, +2 descubierto), sin tener en cuenta el blindaje; igual o por debajo del TK queda destruido (ASLRB C7.5); si no, una tripulación CE sufre un ataque colateral (SK4 4.2, 7.12)',
  'screen.fireWheel.ftAt': 'Lanzallamas contra {vehicle}',
  'screen.fireWheel.ftHexHint':
    'Un ataque en la IFT contra el hexágono: nunca daña a un AFV con escotillas cerradas, solo a una tripulación CE (SK4 4.2, 7.7)',
  'screen.fireWheel.atHexHint': 'Resuelve el fuego declarado contra este hexágono',
  'screen.fireWheel.atPillbox': 'Disparar al búnker',
  'screen.fireWheel.atPillboxUnknown': 'Disparar al búnker (contenido desconocido)',
  'screen.fireWheel.atPillboxUnits': 'Disparar al búnker: {units}',
  'screen.fireWheel.atLoc': 'Disparar a {loc}: {units}',
  'screen.fireWheel.pillboxHint': 'Solo afecta al búnker (ASLRB B30.34)',
  'screen.fireWheel.outsidePillboxHint':
    'Solo afecta a las unidades fuera del búnker (ASLRB B30.34)',
  'screen.fireWheel.atLocHint': 'Resuelve el fuego declarado solo contra {hex}',
  'screen.fireWheel.fire': 'Disparar',
  'screen.fireWheel.fireN': 'Disparar ({n})',
  'screen.fireWheel.noLeader': 'Sin leader',
  'screen.fireWheel.fireHint': 'Marca estas unidades como tiradoras y luego elige el objetivo',
  'screen.fireWheel.rofAgain': 'Volver a disparar {weapons} (ROF)',
  'screen.fireWheel.rofHint':
    'El arma sola, con el Rate of Fire que conservó; un leader que la dirigió puede volver a dirigirla (SK4 1.2.3)',
  'screen.fireWheel.ftPinned': 'Una unidad pinned no puede disparar un FT ({rule})',
  'screen.fireWheel.ftBy': 'Disparar lanzallamas ({unit})',
  'screen.fireWheel.ft': 'Disparar lanzallamas',
  'screen.fireWheel.ftHint':
    'El FT dispara solo, sin grupo de fuego ni leader ({rule}): elige el objetivo, 24 FP a 1 hexágono o 12 a 2',
  'screen.fireWheel.addToGroup': 'Añadir al grupo de fuego',
  'screen.fireWheel.noLeaderUndirected': 'Sin leader (no dirigido)',
  'screen.fireWheel.addToGroupHint':
    'Disparar junto con las unidades declaradas (solo hexágonos adyacentes)',
  'screen.fireWheel.addNoLeaderHint':
    'No hay leader aquí: un grupo de fuego dirigido necesita uno en cada hexágono',
  'screen.fireWheel.cancel': 'Cancelar fuego',
  'screen.fireWheel.cancelHint': 'Retirar el marcador de fuego',
  'screen.fireWheel.cancelGun': 'Cancelar disparo del Gun',
  'screen.fireWheel.directedBy': 'Dirigido por {leader}',
  'screen.pf.hint':
    'PF check: necesita {need}, un 1-3 final: luego To Hit {toHit}; HEAT To Kill 31, o 16 FP contra una unidad en un edificio; un 6 original deja pinned',
  'screen.pf.toHitAt': '{th} a {range}',
  'screen.pf.fireAtVehicle': 'Disparar Panzerfaust al {vehicle}',
  'screen.pf.fireAtHex': 'Disparar Panzerfaust a este hexágono',
  'screen.pf.cancel': 'Cancelar Panzerfaust',
  'screen.gunShot.fireAtVehicle': 'Disparar al {vehicle}',
  'screen.gunShot.turnFireAtVehicle': 'Girar el Gun y disparar al {vehicle}',
  'screen.gunShot.atVehicleHint':
    'Tirar To Hit contra el {vehicle}; un fallo por menos de {n} aún puede impactar a otro vehículo del hexágono (ASLRB A5.132)',
  'screen.gunShot.previewVehicle': 'Vista previa del disparo al {vehicle}',
  'screen.gunShot.previewHint': 'Muestra primero en el panel el número To Hit y el DRM',
  'screen.gunShot.turnFireAtHex': 'Girar el Gun y disparar a este hexágono',
  'screen.gunShot.turnHint':
    'El objetivo está fuera del arco cubierto: el Gun gira primero (DRM de To Hit)',
  'screen.gunShot.atHexHint': 'Tirar To Hit contra este hexágono',
  'screen.gunShot.preview': 'Vista previa del disparo',
  'screen.reaction.kindSquad': 'squad',
  'screen.reaction.kindHs': 'hs',
  'screen.reaction.kindCrew': 'crew',
  'screen.reaction.label': '{unit}: CC Reaction Fire',
  'screen.reaction.labelSff': '{unit}: CC Reaction Fire (Subsequent First Fire)',
  'screen.reaction.labelFpf': '{unit}: CC Reaction Fire (Final Protective Fire)',
  'screen.reaction.ccvFired': '{ccv} −1 (ya disparó)',
  'screen.reaction.hint':
    'Primero un PAATC (DR ≤ moral), luego CCV {ccv}: DR < CCV destruye el vehículo, = lo inmoviliza; +2 mientras no esté detenido, −1 si está CE',
  'screen.reaction.hintFpf':
    'Primero un PAATC (DR ≤ moral), luego CCV {ccv}: DR < CCV destruye el vehículo, = lo inmoviliza; +2 mientras no esté detenido, −1 si está CE; FPF: un NMC con el DR',
  'screen.reaction.hintLeader':
    'CCV {ccv}: DR < CCV destruye el vehículo, = lo inmoviliza; +2 mientras no esté detenido, −1 si está CE',
  'screen.reaction.hintLeaderFpf':
    'CCV {ccv}: DR < CCV destruye el vehículo, = lo inmoviliza; +2 mientras no esté detenido, −1 si está CE; FPF: un NMC con el DR',
  'screen.reaction.withLabel': '{unit} con {leader}: CC Reaction Fire',
  'screen.reaction.atmmLabel': '{unit}: CC Reaction Fire con un ATMM',
  'screen.reaction.withAtmmLabel': '{unit} con {leader}: CC Reaction Fire con un ATMM',
  'screen.reaction.atmmHint':
    'Primero un dr de chequeo de ATMM (ASLRB C13.7): +1 HS/crew, +1 CX, +1 vehículo no blindado; 1-3 da al ataque -3 (no con un 12 original), un 6 original deja pinned (CCV -1)',
  'screen.reaction.ccvLeader': '{ccv} (+1 por el leader)',
  'screen.reaction.ccvLeaderFired': '{ccv} (+1 por el leader) −1 (ya disparó)',
  'screen.reaction.withHint':
    'Un solo ataque conjunto: primero un PAATC para el {kind}, luego CCV {ccv}: DR < CCV destruye el vehículo, = lo inmoviliza; +2 mientras no esté detenido, −1 si está CE. Ambos quedan marcados como que han disparado (SK4 3.3.4, 3.8)',
  'screen.reaction.withHintLead':
    'Un solo ataque conjunto: primero un PAATC para el {kind}, luego CCV {ccv}, liderazgo {lead}: DR < CCV destruye el vehículo, = lo inmoviliza; +2 mientras no esté detenido, −1 si está CE. Ambos quedan marcados como que han disparado (SK4 3.3.4, 3.8)',
  'screen.pfWay.notFirePhase': 'No es una fase de fuego',
  'screen.pfWay.vehicleNoBackblast': 'Contra un vehículo · +2 To Hit (sin Backblast)',
  'screen.pfWay.vehicleBackblast': 'Contra un vehículo · asumir el Backblast',
  'screen.pfWay.vehicle': 'Contra un vehículo',
  'screen.pfWay.infantryNoBackblast': 'Contra infantería en un edificio o un Gun · +2 To Hit',
  'screen.pfWay.infantryBackblast': 'Contra infantería en un edificio o un Gun · Backblast',
  'screen.pfWay.infantry': 'Contra infantería en un edificio o un Gun',
  'screen.pfWay.desperationOnly':
    'Desde aquí solo con la penalización de Desperation: el ataque de Backblast contra todos los de la Location (ASLRB C13.8, C13.81)',
  'screen.pfWay.pinnedBackblast':
    'Un tirador pinned no puede asumir el +2 en lugar del Backblast (ASLRB C13.8)',
  'screen.pfWay.directed': '{label} · dirigido por {leader}',
  'screen.pfWay.directedHint':
    'Su DRM de liderazgo modifica el To Hit DR; no dirige ningún otro fuego en esta fase',
  'screen.pfWay.unit': 'Panzerfaust: {unit}',
  'screen.pfWay.unitGroup': 'Panzerfaust: {unit}…',
  'screen.pfWay.left': {
    one: 'Queda {count} disparo de PF en este escenario; primero un dr de PF check ≤ 3 ({rule}), luego elige el hexágono objetivo',
    other:
      'Quedan {count} disparos de PF en este escenario; primero un dr de PF check ≤ 3 ({rule}), luego elige el hexágono objetivo',
  },
  'screen.gunFire.atVehicle': '{name} contra un vehículo',
  'screen.gunFire.menuOne': '{label} · {shot}',
  'screen.gunFire.menu': '{label}…',
  'screen.gunFire.swFiredOwnFp':
    'El {sw} ha disparado en esta fase (un SW no puede usar Intensive Fire); la unidad que lo lleva aún puede disparar su propio FP',
  'screen.gunFire.swFiredOwnFpToo':
    'El {sw} ha disparado en esta fase (un SW no puede usar Intensive Fire); la unidad que lo lleva también ha disparado su propio FP en esta fase',
  'screen.gunFire.swHolderFirstFire':
    'La unidad que lleva el {sw} está marcada con First Fire, y el {sw} con ella ({rule}); un SW no puede usar Intensive Fire',
  'screen.gunFire.ifeAdjacent': '{name}: {ife} contra una unidad adyacente',
  'screen.gunFire.ifeFpf': '{name}: {ife} como FPF',
  'screen.gunFire.ifeSff': '{name}: {ife} como Subsequent First Fire',
  'screen.gunFire.fire': 'Disparar {name}',
  'screen.gunFire.rclPair': 'Disparar ({pair}, sin penalización)',
  'screen.gunFire.rclPairHint':
    'Dos SMC de su nacionalidad disparan un cañón sin retroceso sin penalización; ninguno puede dirigir otro fuego en este turno de jugador, y ningún leader dirige el disparo (ASLRB C12.21)',
  'screen.gunFire.intensive': 'Intensive Fire: {name}',
  'screen.gunFire.intensiveHint': 'Un disparo más tras perder el ROF: +2 To Hit, B# -2 (SK4 3.2.4)',
  'screen.gunFire.intensiveHintAsl':
    'Un disparo más tras perder el ROF: +2 To Hit, B# -2 (ASLRB C5.6)',
  'screen.gunFire.noIntensive': 'No puede usar Intensive Fire: "No IF" en la ficha (SK4 3.2.4)',
  'screen.gunFire.noIntensiveAsl': 'No puede usar Intensive Fire: "No IF" en la ficha (ASLRB C5.6)',
  'screen.gunFire.intensiveCrewHint':
    'Su crew está marcada con First Fire: un disparo como Intensive Fire contra un hexágono adyacente, +2 To Hit, B# -2 (SK4 3.2.4, 3.3.3)',
  'screen.gunFire.intensiveCrewHintAsl':
    'Su crew está marcada con First Fire: un disparo como Intensive Fire contra un hexágono adyacente, +2 To Hit, B# -2 (ASLRB A8.4, C5.6)',
  'screen.gunFire.ifeAdjacentHint':
    'Marcado con First Fire: su IFE dispara contra una unidad adyacente a la mitad de FP (doblado por PBF), B# -2 ({rule})',
  'screen.gunFire.againIntensive': '{name} de nuevo (Intensive)',
  'screen.gunFire.againIntensiveHint':
    'Un Gun marcado con First Fire solo vuelve a disparar como Intensive Fire ({rule})',
  'screen.gunFire.ifeFpfHint':
    'Final Protective Fire como una MG: la mitad de FP (doblado por PBF), B# -2; luego su crew sufre un NMC con el DR original ({rule})',
  'screen.gunFire.ifeSffHint':
    'Subsequent First Fire como una MG: la mitad de FP, B# -2; no es Intensive Fire ({rule})',
  'screen.gunFire.fireHint': 'Elige cómo dispara el Gun y luego elige el objetivo',
  'screen.gunFire.fireHintSw': 'Elige cómo dispara el {sw} y luego elige el objetivo',
  'screen.street.label': '{unit}: Street Fight en {hex} (A11.8)',
  'screen.street.vehicle': 'vehículo',
  'screen.street.hint':
    'CC Reaction Fire contra el {vehicle}: primero un PAATC, luego un ataque de CC contra él a -1 por Street Fighting Ambush (+2 mientras no esté detenido); el vehículo no contraataca, y la unidad vuelve a {hex} (ASLRB A11.8, D7.211)',
  'screen.street.hintLeader':
    'CC Reaction Fire contra el {vehicle}: un ataque de CC contra él a -1 por Street Fighting Ambush (+2 mientras no esté detenido); el vehículo no contraataca, y la unidad vuelve a {hex} (ASLRB A11.8, D7.211)',
  'screen.defVehicle.motion': 'intento de Motion',
  'screen.defVehicle.motionHint':
    'dr ≤ {mp} (los MP/MF que el que mueve ha gastado en la LOS de este vehículo); el éxito lo pone en Motion (sin necesidad de marcador de fuego) y entonces puede cambiar libremente su VCA/TCA',
  'screen.defVehicle.motionHintInMotion':
    'dr ≤ {mp} (los MP/MF que el que mueve ha gastado en la LOS de este vehículo); el éxito lo pone en Motion y entonces puede cambiar libremente su VCA/TCA',
  'screen.defVehicle.smoke': 'lanzador de humo ({kind}{n})',
  'screen.defVehicle.smokeHint':
    'Smoke disperso en su propio hexágono con un DR ≤ su número (+1 BU); no es un arma, aún puede disparar',
  'screen.vehicleTurn.afterPfph':
    'no dispara más en esta fase y no mueve en este turno de jugador (ASLRB C3.22)',
  'screen.vehicleTurn.after': 'no dispara más en esta fase',
  'screen.vehicleTurn.partHull': 'casco',
  'screen.vehicleTurn.partTurret': 'torreta',
  'screen.vehicleTurn.partBoth': 'casco y torreta',
  'screen.vehicleTurn.turnHull': 'girar el casco',
  'screen.vehicleTurn.turnTurret': 'girar la torreta',
  'screen.vehicleTurn.turnBoth': 'girar casco y torreta',
  'screen.vehicleTurn.note': 'sin MP; {after}',
  'screen.vehicleTurn.hint':
    'Girar sin MP al final de la fase, en lugar de disparar ({rule}); {after}. Elige un vértice de hexágono en el mapa.',
  'screen.vehicleTurn.hullFirst': 'elige primero el casco',
  'screen.vehicleTurn.bothHint':
    'Girar casco y torreta a la vez sin MP al final de la fase, en lugar de disparar ({rule}); {after}. Elige el vértice de hexágono del casco y luego el de la torreta.',
  'screen.vehicleTurn.withoutFiring': 'girar sin disparar',
  'screen.vehicleFire.mg': 'disparar {mg}',
  'screen.vehicleFire.mgs': 'disparar MGs ({mgs})',
  'screen.vehicleFire.mgsHint':
    'BMG por el arco del casco, CMG por el arco de la torreta, AAMG solo CE; luego elige el objetivo. Un objetivo fuera de un arco hace girar primero el casco para la BMG (con la torreta girando con él) y la torreta para la CMG; disparando juntas, el ataque paga el peor DRM de arco cubierto ({rule})',
  'screen.vehicleFire.ife': 'disparar MA IFE + MG ({ma} IFE {ife} + {mgs})',
  'screen.vehicleFire.ifeHint':
    'Un solo ataque en la IFT sumando el FP; el objetivo debe estar en el arco cubierto del MA y de cada MG. Después elige el objetivo',
  'screen.vehicleFire.oneMg': 'disparar una MG…',
  'screen.gunTurn.turn': 'Girar {gun}',
  'screen.gunTurn.note':
    'sin disparar: termina el fuego del Gun y su crew en esta fase, y no pueden moverse en este turno de jugador',
  'screen.gunTurn.hint':
    'Arco cubierto: {spine} · girar sin disparar: el Gun y su crew terminan de disparar en esta fase y no pueden moverse en este turno de jugador (SK4 3.2.4).',
  'screen.gunTurn.hintFull':
    'Arco cubierto: {spine} · girar sin disparar al final de esta fase de fuego, mientras la crew aún podría dispararlo: el Gun y su crew terminan de disparar en esta fase; en la PFPh no pueden moverse en este turno de jugador, aunque el Gun aún puede disparar en la AFPh (ASLRB C3.22).',
  'screen.motionFacing.vcaHint': 'VCA: {spine} · elige un vértice de hexágono en el mapa (Q/E)',
  'screen.motionFacing.tcaHint': 'TCA: {spine} · elige un vértice de hexágono en el mapa (A/D)',
  'screen.motionFacing.done': 'Fin del giro',
  'screen.motionFacing.doneHint': 'Mantener esta orientación y volver al Defensive First Fire',
  'screen.motionFacing.hint':
    '{vehicle} está en Motion y ahora puede orientar el casco y la torreta como quiera (SK4 3.3.2.1): haz clic derecho sobre él para elegir un vértice de hexágono para cada uno, o usa Q/E para el casco y A/D para la torreta. En bosque o en un edificio, el primer giro del casco exige un Bog Check.',
  'screen.routWire.lowCrawl': 'Low Crawl bajo la alambrada',
  'screen.routWire.withLeaders': 'dr de salida de la alambrada, luego huida con {leaders}',
  'screen.routWire.alone': 'dr de salida de la alambrada, luego huida',
  'screen.routWire.lowCrawlHint':
    'Toda la huida: el dr gastado en meterse bajo la alambrada, nada más (ASLRB B26.4)',
  'screen.routWire.hint':
    'Un dado: tantos MF de huida para meterse debajo, el resto para seguir huyendo; si supera los MF restantes, queda enganchada encima (ASLRB B26.41)',
  'screen.routWire.mustHint':
    'Un dado: tantos MF de huida para meterse debajo, el resto para seguir huyendo; si supera los MF restantes, queda enganchada encima y eliminada por no huir (ASLRB B26.41)',
  'screen.routWire.leadersHint':
    'Un dado cada una (también el leader, si está encima): tantos MF de huida para meterse debajo, el resto para seguir huyendo; si supera los MF restantes, queda enganchada encima (ASLRB B26.41; el leader huye con ella, A10.711)',
  'screen.routWire.leadersMustHint':
    'Un dado cada una (también el leader, si está encima): tantos MF de huida para meterse debajo, el resto para seguir huyendo; si supera los MF restantes, queda enganchada encima y eliminada por no huir (ASLRB B26.41; el leader huye con ella, A10.711)',
  'screen.volBreak.label': 'Desmoralizarse voluntariamente: {unit}',
  'screen.volBreak.hint':
    'Se desmoraliza ahora, con DM, para huir en esta RtPh; un leader desmoralizado así provoca un LLTC (ASLRB A10.41, A10.62, A10.2)',
  'screen.volBreak.done': 'Fin de desmoralizaciones',
  'screen.volBreak.doneHint':
    'Terminar el paso de desmoralización voluntaria: empiezan las huidas (ASLRB A10.41)',
  'screen.prisoner.noRoom': 'No hay sitio para ninguno (ASLRB A20.51)',
  'screen.prisoner.take': 'Hacer prisioneros: {unit}',
  'screen.prisoner.takeHint': 'Aceptar la rendición ante esta unidad (ASLRB A20.21)',
  'screen.prisoner.massacre': 'Masacrar',
  'screen.wa.forfeit': 'Renunciar a la Wall Advantage ({unit})',
  'screen.wa.claim': 'Reclamar la Wall Advantage ({unit})',
  'screen.wa.forfeitHint':
    'Vuelve al TEM del hexágono; el enemigo del otro lado podrá reclamarla (ASLRB B9.31, B9.322)',
  'screen.wa.claimHint':
    'El TEM del muro contra el fuego a través de su lado de hexágono y sin TEM del hexágono; niega la WA al enemigo del otro lado (ASLRB B9.31, B9.321)',
  'screen.advanceWheel.advance': 'Avanzar…',
  'screen.advanceWheel.clickHex': 'Avanzar… haz clic en un hexágono',
  'screen.advanceWheel.clickHexHint':
    'Selecciona estas unidades; los hexágonos verdes son adonde pueden avanzar, haz clic en uno',
  'screen.advanceWheel.clickHexExitHint':
    'Selecciona estas unidades; los hexágonos verdes son adonde pueden avanzar, haz clic en uno (el hexágono verde más allá del borde del mapa las hace salir)',
  'screen.advanceWheel.intoPillbox': 'Avanzar al interior del búnker',
  'screen.advanceWheel.outOfPillbox': 'Avanzar fuera del búnker',
  'screen.advanceWheel.intoPillboxHint': 'Al búnker de este hexágono: una Location (ASLRB A4.7)',
  'screen.advanceWheel.outOfPillboxHint':
    'Fuera del búnker, deteniéndose en su hexágono, incluso junto al enemigo (ASLRB B30.6)',
  'screen.advanceWheel.up': 'Avanzar hasta el nivel {level}',
  'screen.advanceWheel.down': 'Avanzar hasta el suelo',
  'screen.advanceWheel.downTo': 'Avanzar bajando al nivel {level}',
  'screen.advanceWheel.stairsHint':
    'Subir o bajar por las escaleras de este hexágono: un avance de una Location (ASLRB A4.7, B23.422)',
  'screen.advanceWheel.bunker': 'Avanzar por la trinchera hasta el búnker de {hex}',
  'screen.advanceWheel.bunkerHint': 'Como si el búnker fuera una trinchera (ASLRB B30.8)',
  'screen.advanceWheel.connectionHint': 'Fuera de la vista, anotado en secreto (S70 SSR 2)',
  'screen.advanceWheel.caveHint': 'Bajo la ficha de cueva: +2 TEM (S70 SSR 2)',
  'screen.ccWheel.begin': 'Empezar el combate cuerpo a cuerpo',
  'screen.ccWheel.beginHint': 'Combatir ahora en este hexágono; los demás siguen después',
  'screen.sw.pass': 'Pasar objeto…',
  'screen.sw.passHint': 'Transferir un SW a otra unidad de aquí (RPh/APh)',
  'screen.sw.drop': 'Soltar…',
  'screen.sw.assemble': 'Montar {sw}',
  'screen.sw.assembleHint':
    'Darle la vuelta a su cara operativa: cuenta como uso de un SW en esta fase; dispara a partir de la siguiente fase de fuego',
  'screen.sw.destroy': 'Destruir…',
  'screen.sw.destroyHint':
    'Inutilizar un SW o un Gun para que el enemigo no pueda usarlo; cuenta como usar un arma (SK1 4.0; Guns como SW, SK4 1.2.6)',
  'screen.sw.repair': 'Reparar…',
  'screen.obaCall.label': 'Pedir fuego de {mission} (quedan {left})',
  'screen.obaCall.hint':
    'Contacto con un dr ≤ {contact}; la salva cae al inicio de la AFPh, quizá fuera del objetivo. El observador queda marcado con Prep Fire. Su LOS al hexágono se comprueba al pedirlo: sin ella, se pierde el intento de esta fase.',
  'screen.obaCall.oneObserver': '{label}: observa {observer} en {hex}',
  'screen.obaCall.observer': 'observa {observer} en {hex}',
  'screen.obaContact.contact': 'Contacto por radio ({battery})',
  'screen.obaContact.phone': 'Contacto por teléfono de campaña ({battery})',
  'screen.obaContact.maintain': 'Mantener contacto ({battery})',
  'screen.obaContact.offboard': 'Observador fuera del mapa: llamar a la {battery}',
  'screen.obaContact.hint':
    'DR ≤ {need}{drm}; si se logra, se roba una ficha de acceso a la batería ante ambos jugadores. Un 12 original avería la radio. El Observador no puede hacer nada más en esta fase{noMove} (C1.2, C1.6).',
  'screen.obaContact.hintMission':
    'DR ≤ {need}{drm}; si se logra, no se roba ficha de acceso a la batería, pues la batería tiene un SR o FFE en el mapa. Un 12 original avería la radio. El Observador no puede hacer nada más en esta fase{noMove} (C1.2, C1.21, C1.6).',
  'screen.obaContact.hintPhoneMission':
    'DR ≤ 11{drm}; si se logra, no se roba ficha de acceso a la batería, pues la batería tiene un SR o FFE en el mapa. Un 12 original elimina el teléfono de campaña. El Observador no puede hacer nada más en esta fase{noMove} (C1.21, C1.23, C1.6).',
  'screen.obaContact.hintPhone':
    'DR ≤ 11{drm}; si se logra, se roba una ficha de acceso a la batería ante ambos jugadores. Un 12 original elimina el teléfono de campaña. El Observador no puede hacer nada más en esta fase{noMove} (C1.23, C1.6).',
  'screen.obaContact.hintOffboard':
    'El contacto es automático (C1.63); se roba una ficha de acceso a la batería ante ambos jugadores.',
  'screen.obaContact.noMove': ', ni moverse en la MPh',
  'screen.obaContact.drm': ' ({drm} de mantenimiento)',
  'screen.obaContact.plane': 'Avión de observación: llamar a la {battery}',
  'screen.obaContact.hintPlane':
    'DR ≤ {need}{drm}; si se logra, se roba una ficha de acceso a la batería ante ambos jugadores. El avión debe avistar primero un objetivo (E7.61).',
  'screen.obaContact.ir': 'Contacto para una misión de fuego IR ({battery})',
  'screen.obaContact.irHint':
    'DR de contacto ≤ {need}{drm}, declarando una misión de fuego IR: con acceso, el Observador dispara un IR en lugar de un AR, tres en total, uno por fase (E1.931).',
  'screen.ir.mortar': 'Disparar IR ({mortar})…',
  'screen.ir.mortarHint':
    'Un dr de uso de IR ≤ 4, y luego su DR para impactar: elige el hexágono en el mapa y después el método (E1.931, E1.932).',
  'screen.ir.oba': 'Disparar IR…',
  'screen.ir.obaHint':
    'IR {n} de los tres de la misión de fuego IR: elige el hexágono en el mapa y después el método (E1.931, E1.932).',
  'screen.plane.sight': 'Avión de observación ({battery})…',
  'screen.plane.sightHint':
    'Un TC de avistamiento: elige su hexágono del borde amigo del mapa y luego el hexágono del área de explosión previsto (E7.61).',
  'screen.plane.sightHereHint':
    'Un TC de avistamiento desde este hexágono del borde: elige el hexágono del área de explosión previsto (E7.61).',
  'screen.planeMistake.hint':
    '{battery}: un ataque erróneo cae sobre una de las unidades más cercanas en la LOS del avión: haz clic en su hexágono en el mapa o elígela aquí (E7.62).',
  'screen.planeMistake.unit': '{unit} ({hex})',
  'screen.obaMission.group': 'Misión de fuego ({battery})',
  'screen.obaMission.groupHint':
    'La Artillery Request, el Spotting Round y el Fire for Effect (C1.3-C1.4)',
  'screen.obaMission.choiceHint':
    'Con un SR o FFE en el mapa, debe elegirse una de estas opciones antes de que el bando dispare o termine la fase (C1.33, C1.34)',
  'screen.obaMission.mustHint':
    'No ve ni su Blast Height ni una unidad enemiga conocida junto a él: corrígelo o cancélalo (C1.335)',
  'screen.obaMission.rocketAr': 'FFE de cohetes…',
  'screen.obaMission.rocketArHint':
    'Haz clic en un hexágono que vea el Observador: no se comprueba la precisión del AR, su error es automático, y un FFE:1 cae donde termine, con el área de explosión de 19 hexágonos del fuego de hostigamiento a FP completo (C1.9)',
  'screen.obaMission.rocketMissions': 'Otras misiones de fuego',
  'screen.obaMission.rocketMissionsHint': 'La OBA de cohetes solo dispara concentración HE (C1.9)',
  'screen.obaMission.ar': 'Colocar un AR…',
  'screen.obaMission.arHint':
    'Haz clic en cualquier hexágono del mapa. Su LOS se comprueba una vez colocado el AR; luego el dr de precisión (≤ {need}) o un DR de error, y cae el SR. Sus acciones de OBA terminan en esta fase (C1.3, C1.31, C1.322).',
  'screen.obaMission.leaveSr': 'Dejar el SR',
  'screen.obaMission.leaveSrHint':
    'El SR se queda donde está; la batería no hace nada más en esta fase (C1.331).',
  'screen.obaMission.leaveFfe': 'Dejar el FFE',
  'screen.obaMission.leaveFfeHint': 'El FFE se queda y se resuelve en esta fase (C1.334, C1.5).',
  'screen.obaMission.ffeNow': 'Disparar el FFE sin contacto',
  'screen.obaMission.ffeNowHint':
    'Sin intento de contacto en esta fase: el FFE se resuelve ahora y se pierde el contacto que se tuviera (C1.5, C1.22).',
  'screen.obaMission.ffeWaitGroup': 'FFE ({battery})',
  'screen.obaMission.ffeWaitHint':
    'El FFE se resuelve al inicio de esta fase: intenta primero el contacto, o dispáralo sin él (C1.5, C1.22).',
  'screen.obaMission.correctSr': 'Corregir el SR…',
  'screen.obaMission.correctSrHint':
    'Haz clic en un hexágono a 18 o menos del SR para el nuevo AR; un error se desvía como mucho un hexágono por cada tres corregidos (C1.4).',
  'screen.obaMission.correctFfe': 'Corregir el FFE…',
  'screen.obaMission.correctFfeHint':
    'Haz clic en un hexágono a 3 o menos del FFE para el nuevo AR (C1.4).',
  'screen.obaMission.correctMistaken': 'Corregir el FFE del ataque erróneo…',
  'screen.obaMission.correctMistakenHint':
    'Haz clic en un hexágono a 3 o menos del FFE y más cerca de la unidad sobre la que cayó, o en el AR original (E7.62, C1.4).',
  'screen.obaMission.movePlane': 'Mover el avión de observación…',
  'screen.plane.move': 'Mover el avión de observación ({battery})…',
  'screen.plane.moveHint':
    'Haz clic en el hexágono del borde amigo del mapa desde el que observa: a partir de ahora sus chequeos de LOS aérea se hacen desde allí. Un objetivo que ya ha avistado sigue avistado (E7.61).',
  'screen.obaMission.movePlaneHint':
    'Controlas el avión en esta misión de fuego: haz clic en el hexágono del borde amigo del mapa de su propietario desde el que observa; tu AR de corrección necesita su LOS desde allí (E7.61, E7.62, C1.3).',
  'screen.obaMission.mistakenHint':
    'Un FFE de ataque erróneo no colocado con precisión: debe corregirse hacia la unidad sobre la que cayó o hacia el AR original antes de atacar (E7.62)',
  'screen.obaMission.correctConvert': 'Corregir y luego convertir…',
  'screen.obaMission.correctConvertHint':
    'Predesignar la conversión: corrige el SR (+1 al drm de precisión a 7-12 hexágonos, +2 a 13-18), y luego pasa a ser un FFE:1 de la misión de fuego nombrada ahora (C1.332, C1.7).',
  'screen.obaMission.convert': 'Convertir en FFE:1',
  'screen.obaMission.convertHint':
    'El SR pasa a ser un FFE:1 en su hexágono, resuelto en esta fase; su misión de fuego se anuncia ahora (C1.333, C1.5, C1.7).',
  'screen.obaMission.missionHint.he':
    'Concentración HE: el hexágono y los seis de alrededor atacados con el FP de la batería (C1.5).',
  'screen.obaMission.missionHint.harass':
    'Fuego de hostigamiento: 19 hexágonos en la columna de hostigamiento, un FFE azul; sin Hindrance a la LOS (C1.72).',
  'screen.obaMission.missionHint.smoke':
    'SMOKE: sin ataque HE, una ficha de SMOKE en cada hexágono del área de explosión, dispersa en la DFPh (C1.71).',
  'screen.obaMission.missionHint.wp':
    'WP: WP en cada hexágono del área de explosión; toda unidad vulnerable allí sufre un NMC (C1.71, C3.76).',
  'screen.obaMission.missionHint.barrage':
    'Barrera: nueve hexágonos a lo largo del Hex Grain prerregistrado, en la columna de FP de barrera; +1 de Hindrance; solo desde un hexágono apto para barrera (E12.1, E12.5).',
  'screen.obaMission.missionHint.smokeBarrage':
    'Barrera de SMOKE: una ficha de SMOKE en cada uno de los nueve hexágonos de la barrera; solo desde un hexágono apto para barrera (E12.6).',
  'screen.obaMission.missionHint.wpBarrage':
    'Barrera de WP: WP en cada uno de los nueve hexágonos de la barrera; solo desde un hexágono apto para barrera (E12.6, C1.71).',
  'screen.obaMission.preRegDirect': 'FFE:1 en un hexágono prerregistrado',
  'screen.obaMission.preRegDirectHint':
    'Sin SR: el AR en un hexágono prerregistrado pasa a ser un FFE:1 de la misión de fuego nombrada; preciso con un dr ≤ 4 (C1.731, C1.732).',
  'screen.obaMission.preRegNone':
    'A esta batería no le queda ningún hexágono prerregistrado (C1.73)',
  'screen.obaMission.cancelSr': 'Cancelar el SR',
  'screen.obaMission.cancelSrHint': 'Se retira el SR; puede volver a colocarse un AR (C1.336).',
  'screen.obaMission.cancelFfe': 'Cancelar el FFE',
  'screen.obaMission.cancelFfeHint':
    'Se retira el FFE y termina la misión de fuego; hay que volver a robar por el acceso a la batería (C1.337, C1.35).',
  'screen.obaMission.ffeCSr': 'Sustituir el FFE:C por un SR',
  'screen.obaMission.ffeCSrHint': 'Un SR ocupa su lugar, para dejarlo o corregirlo (C1.341).',
  'screen.obaMission.ffeCConvert': 'Convertir el FFE:C en FFE:1',
  'screen.obaMission.ffeCConvertHint':
    'Un nuevo FFE:1 en su hexágono, de la misión de fuego anunciada ahora (C1.342, C1.7).',
  'screen.obaMission.ffeCRemove': 'Retirar el FFE:C',
  'screen.obaMission.ffeCRemoveHint': 'Se retira; puede colocarse un AR (C1.343).',
  'screen.obaMission.done': 'Terminado por esta fase',
  'screen.obaMission.doneHint':
    'Las acciones de OBA de esta batería y de su Observador han terminado por esta fase (C1.21, C1.3, C1.322).',
  'screen.obaMission.stopPick': 'Dejar de elegir hexágono',
  'screen.obaMission.stopPickHint': 'Guardar el AR por ahora (Esc)',
  'screen.obaCancel.hint':
    'El AR de {battery} en {hex} no tiene LOS desde su Observador. Puedes cancelar la misión de fuego actual de esa batería: su SR o FFE se retira y se pierde su acceso a la batería (C1.3).',
  'screen.obaCancel.cancel': 'Cancelar la misión de fuego',
  'screen.obaCancel.keep': 'Mantenerla',
  'screen.obaPreReg.hint':
    'Antes de que ningún bando despliegue, haz clic en los hexágonos del mapa que tendrán prerregistrados tus baterías. Permanecen en secreto hasta que una misión de fuego use uno (C1.73). Haz clic otra vez en un hexágono elegido para quitarlo.',
  'screen.obaPreReg.battery': '{battery}: {hexes} ({n} de {of})',
  'screen.obaPreReg.clear': 'Borrar',
  'screen.obaPreReg.record': 'Anotar',
  'screen.obaPreReg.recordHint': 'Anotar estos hexágonos, en secreto (C1.73)',
  'screen.obaPreReg.recordNotYet': 'Elige primero los hexágonos prerregistrados de cada batería',
  'screen.obaPreReg.barrage': '{hex}: hexágonos de barrera ({n} de 2)',
  'screen.obaPreReg.barrageHint':
    'Hacer este hexágono apto para barrera: haz clic en el mapa en dos hexágonos adyacentes a él y no adyacentes entre sí (E12.2). Otro clic para parar.',
  'screen.obaPreReg.barrageRocket':
    'Una batería de OBA de cohetes no puede usarse para ningún tipo de barrera (E12.1)',
  'screen.obaPreReg.barragePicking':
    'Haz clic en dos hexágonos adyacentes a {hex} y no adyacentes entre sí: su alineación de barrera (E12.2). Todos los hexágonos aptos para barrera de una batería tienen la misma alineación.',
  'screen.obaPreReg.barrageNotAdjacent':
    'Un hexágono de barrera es adyacente al hexágono prerregistrado (E12.2)',
  'screen.obaPreReg.barrageTwo':
    'Dos hexágonos de barrera: haz clic antes en uno para quitarlo (E12.2)',
  'screen.obaPreReg.barrageAdjacentPair':
    'Los dos hexágonos de barrera no pueden ser adyacentes entre sí (E12.2)',
  'screen.obaPreReg.barrageHalf':
    'Elige el segundo hexágono de barrera, o quita el primero (E12.2)',
  'screen.creepRecord.hint':
    'Antes de desplegar nada, anota tu barrera móvil en el mapa, en secreto: su hexágono prerregistrado, su alineación de barrera paralela al borde por el que entran tus unidades, su hexágono de puntería en el borde opuesto a lo largo de un Hex Grain de ese hexágono, cuándo corrige y durante cuántos turnos de juego (E12.71).',
  'screen.creepRecord.battery': '{battery}: desde {hex} hacia {aim}, {turns} turnos de juego',
  'screen.creepRecord.pickHex': 'Hexágono prerregistrado',
  'screen.creepRecord.pickHexHint':
    'Haz clic en el hexágono donde cae primero; el hexágono de puntería pasa al más cercano que pueda tener (E12.71)',
  'screen.creepRecord.pickGrain': 'Alineación de barrera',
  'screen.creepRecord.pickGrainHint':
    'Haz clic en dos hexágonos adyacentes al hexágono prerregistrado, no adyacentes entre sí, en una línea paralela a tu borde de entrada (E12.2, E12.71)',
  'screen.creepRecord.pickAim': 'Hexágono de puntería',
  'screen.creepRecord.pickAimHint':
    'Haz clic en un hexágono del borde opuesto a lo largo de un Hex Grain o Alternate Hex Grain del hexágono prerregistrado (E12.71)',
  'screen.creepRecord.pickingHex': 'Haz clic en el hexágono prerregistrado en el mapa.',
  'screen.creepRecord.pickingGrain':
    'Haz clic en los hexágonos de barrera junto al hexágono prerregistrado ({n} de 2).',
  'screen.creepRecord.pickingAim': 'Haz clic en el hexágono de puntería del borde opuesto.',
  'screen.creepRecord.noAim':
    'Ningún hexágono del borde opuesto está a lo largo de un Hex Grain de este hexágono (E12.71)',
  'screen.creepRecord.notParallel':
    'Su alineación de barrera debe ser paralela al borde por el que entran tus unidades (E12.71)',
  'screen.creepRecord.modeFfe12': 'Corrige en la PFPh y la DFPh ("FFE:1-2")',
  'screen.creepRecord.modeFfe1': 'Corrige solo en la PFPh ("FFE:1")',
  'screen.creepRecord.modeHint':
    'Alternar entre correcciones solo en tu PFPh y en tu PFPh y DFPh (E12.71, E12.731)',
  'screen.creepRecord.turns': '{n} turnos de juego',
  'screen.creepRecord.turnsHint':
    'Los turnos de juego en que se usa, incluidos los previos al juego (E12.71, E12.76)',
  'screen.creepRecord.turnsMin': 'Se usa al menos durante un turno de juego (E12.71)',
  'screen.creepRecord.turnsMax': 'No más turnos de juego de los que tiene el escenario',
  'screen.creepRecord.record': 'Anotar',
  'screen.creepRecord.recordHint': 'Anotar la barrera móvil, en secreto (E12.71)',
  'screen.creepCorrect.hint':
    '{battery} corrige dos hexágonos a lo largo de su Hex Grain hacia su hexágono de puntería; hay dos hexágonos válidos: haz clic en uno en el mapa (E12.74).',
  'screen.obaMission.notNow': 'Ahora no: espera a tu propia decisión',
  'screen.chit.deselect': 'Deseleccionar',
  'screen.chit.select': 'Seleccionar',
  'screen.chit.passTo': 'Pasar a…',
  'screen.chit.drop': 'Soltar',
  'screen.chit.dropHint': 'Dejarlo en este hexágono',
  'screen.chit.destroy': 'Destruir',
  'screen.chit.destroyHint':
    'Inutilizarlo para que el enemigo no pueda usarlo; cuenta como usar un arma (SK1 4.0; Guns como SW, SK4 1.2.6)',
  'screen.chit.repair': 'Reparar',
  'screen.chit.selfRallyMust': 'Autorreagruparse (obligatorio)',
  'screen.chit.selfRallyMustHint':
    'Un comisario desmoralizado siempre debe intentar autorreagruparse: se tira al final de tu RPh si no lo haces (ASLRB A25.221)',
  'screen.chit.selfRally': 'Autorreagruparse',
  'screen.chit.volBreak': 'Desmoralizarse voluntariamente',
  'screen.chit.ralliedBy': 'Reagrupada por {leader}',
  'screen.chit.routed': 'Huyó en esta fase',
  'screen.chit.routedHint': 'Terminada por esta Rout Phase',
  'screen.chit.stays': 'Se queda (sin huida)',
  'screen.recover.byHint': 'por {unit}',
  'screen.recover.by': 'Por {unit}',
  'screen.recover.pickHint': 'Elige la unidad que lo llevará',
  'screen.recover.group': 'Recuperar',
  'screen.deploy.group': 'Desplegar…',
  'screen.deploy.recombineGroup': 'Recombine…',
  'screen.wheelEmpty.over': 'La partida ha terminado.',
  'screen.wheelEmpty.resolving': 'Aún se están mostrando los últimos resultados.',
  'screen.wheelEmpty.waiting': 'Esperando a {side}.',
  'screen.wheelEmpty.endPhase': 'Cuando termines, {label} está en la barra superior.',
  'screen.wheelEmpty.answer': 'Responde en el panel de la derecha.',
  'screen.wheelEmpty.answerOnMap': 'Responde en el mapa en {hex}, con contorno ámbar.',
  'screen.readout.offboard': 'fuera del mapa',
  'screen.readout.control': 'control: {side}',
  'screen.bypassConfirm.label': 'Confirmar Bypass',
  'screen.bypassConfirm.bypass': 'Bypass',
  'screen.bypassConfirm.dash': 'Dash',
  'screen.pointPick.label': 'Elige el punto',
  'screen.pointPick.text':
    '{hex}: traza la LOS al centro del hexágono o a una esquina numerada (ASLRB A4.34)',
  'screen.pointPick.centre': 'Centro del hexágono',
  'screen.dialog.cancel': 'Cancelar',
  'screen.dialog.goBack': 'Volver',
  'screen.czSettings.title': 'Ocultación',
  'screen.czSettings.ask': 'Preguntar cada vez',
  'screen.czSettings.askHelp':
    'Desactivado (“No preguntar”): tus órdenes permanentes, fijadas en la rueda de cada pila, responden a las elecciones de tus unidades “?” y ocultas mientras el rival espera, y tu francotirador usa cada dr efectivo en lugar de renunciar a él para recolocarse (A14.2). Activado: se te pregunta, en el mapa. Un chequeo de francotirador tras un ataque de francotirador enemigo (A14.4) se pregunta en ambos modos; si no respondes, no se hace. En cualquier caso el rival espera los mismos pocos segundos, así que la espera no revela nada (A12.1 nota 18).',
  'screen.czSettings.searchCasualty': 'Tirar por bajas por registro',
  'screen.czSettings.searchCasualtyHelp':
    'Tu orden permanente cuando el enemigo registra o limpia donde algo te da derecho a un dr de bajas por registro: activada, se hace; desactivada, no (ASLRB A12.154 “may”). La ventana se abre en ambos casos, así que el rival no deduce nada de ella.',
  'screen.integrity.attempt': 'Intentar',
  'screen.integrity.decline': 'Rechazar',
  'screen.wreckAsk.title': 'Dos vehículos en {hex}',
  'screen.wreckAsk.text':
    'Cada bando solo puede tener un vehículo por hexágono al final de la Movement Phase. Uno de estos debe voltearse a su cara de Wreck (SK4 3.3.2).',
  'screen.wreckAsk.moveOnText': 'O saca del hexágono el que aún no se ha movido.',
  'screen.wreckAsk.wreck': 'Wreck: {vehicle}',
  'screen.wreckAsk.wreckMoved': 'Wreck: {vehicle} (se movió en esta fase)',
  'screen.wreckAsk.wreckThere': 'Wreck: {vehicle} (ya estaba allí)',
  'screen.wreckAsk.moveOn': 'Mover uno fuera',
  'screen.blaze.title': 'Incendio: ¿salir o quedarse?',
  'screen.blaze.text':
    'La infantería en un incendio debe salir antes del final de esta Rout Phase o será eliminada (ASLRB B25.4). Las unidades pinned y las que están en melé no pueden salir.',
  'screen.blaze.at': '{hex} · Incendio',
  'screen.blaze.atLevel': '{hex} nivel {level} · Incendio',
  'screen.blaze.break': 'Desmoralizarse y huir',
  'screen.blaze.moveOut': 'Salir a {hex}',
  'screen.blaze.stay': 'Quedarse (eliminada al final de la RtPh)',
  'screen.deploySplit.title': 'Despliegue de {unit}: repartir sus armas',
  'screen.deploySplit.kicker': 'Rally Phase',
  'screen.deploySplit.text':
    'Las posesiones de un Squad se reparten libremente entre sus Half-Squads cuando se despliega (ASLRB A1.31). Elige con qué Half-Squad va cada arma; solo se aplica si se supera el NTC.',
  'screen.deploySplit.first': 'Half-Squad 1',
  'screen.deploySplit.second': 'Half-Squad 2',
  'screen.deploySplit.roll': 'Tirar el NTC',
  'screen.fortConfirm.title': 'Fichas de fortificación sin usar',
  'screen.fortConfirm.kicker': 'Despliegue',
  'screen.fortConfirm.text':
    'Confirmar ahora renuncia a lo que queda en la bandeja ({rule}): las fichas no desplegadas al inicio del escenario no se colocan más tarde.',
  'screen.fortConfirm.confirm': 'Confirmar de todos modos',
  'screen.fortConfirm.back': 'Volver a la bandeja',
  'screen.routAsk.title': '¿Huir a {hex}?',
  'screen.routAsk.warn':
    '{unit} terminaría su huida en {hex}: desde allí no podría ir más lejos, y {hex} está junto a {enemy}.',
  'screen.routAsk.warnIn':
    '{unit} terminaría su huida en {hex}: desde allí no podría ir más lejos, y {hex} está junto a {enemy} en {enemyHex}.',
  'screen.routAsk.rule':
    'Una unidad desmoralizada que termina la Rout Phase adyacente a una unidad enemiga conocida no desmoralizada queda eliminada por no huir (SK1 3.6).',
  'screen.routAsk.confirm': 'Huir allí y ser eliminada',
  'screen.endAsk.offBoard': 'fuera del mapa',
  'screen.endAsk.anyway': '{label} de todos modos',
  'screen.side.showWaiting': 'Mostrar el panel de órdenes: la partida te espera',
  'screen.side.show': 'Mostrar el panel de órdenes',
  'screen.side.orders': 'Órdenes',
  'screen.side.lobby': '← Sala',
  'screen.side.undo': 'Deshacer',
  'screen.side.askUndo': 'Pedir a tu rival que te deje deshacer tu última acción',
  'screen.side.hideHint': 'Ocultar el panel de órdenes para dar más espacio al mapa',
  'screen.side.hide': 'Ocultar el panel de órdenes',
  'screen.result.win': 'Ganan los {side}',
  'screen.result.draw': 'Empate',
  'screen.resolving.who': 'Resolviendo',
  'screen.resolving.title': 'Los dados ruedan',
  'screen.resolving.hint':
    'El tablero sigue las tiradas a medida que se revelan. Las órdenes se reanudan cuando se muestra la última.',
  'screen.resolving.skipHint':
    'Mostrar el resultado ahora (las tiradas quedan en el registro de dados)',
  'screen.resolving.skip': 'Saltar al resultado ▸',
  'screen.panel.theirOrders': '{side} — sus órdenes',
  'screen.panel.waitingOrders': '{side} — esperando sus órdenes',
  'screen.panel.yourOrders': '{side} — tus órdenes',
  'screen.panel.czAnswerOnMap':
    '{title}. Responde en el mapa en {hex}: sus opciones están en el hexágono, con contorno ámbar.',
  'screen.panel.theirPlaced':
    '{placed} colocadas hasta ahora. Sus fichas aparecen a medida que las colocan, atenuadas hasta que confirmen.',
  'screen.panel.theirTray': 'Sus unidades por colocar',
  'screen.panel.theirTrayHint':
    'Lo que aún les queda por colocar. Una ficha ya colocada aparece atenuada y muestra su hexágono.',
  'screen.panel.theirFortifyLocations':
    'Eligen sus Locations fortificadas antes de desplegar sus unidades. La elección es secreta: aquí no se muestra nada de lo que eligen, y una fortificación solo se revela cuando importa.',
  'screen.panel.theirFortifyBuildings':
    'Eligen sus edificios fortificados antes de desplegar sus unidades. La elección es secreta: aquí no se muestra nada de lo que eligen, y una fortificación solo se revela cuando importa.',
  'screen.panel.watching': 'Estás viendo esta partida.',
  'screen.panel.theyAct': 'El tablero se actualiza en cuanto actúan.',
  'screen.panel.nowMoving':
    'Ahora se mueven: {units} en {hex}, que esperaron allí cuando se dividió la pila, con los MF que les quedan (SK1 3.3). Haz clic en un hexágono para seguir moviéndolas; Terminar movimiento las detiene en esta fase.',
  'screen.panel.goingOn':
    'Solo siguen {units}: el siguiente paso las lleva, y {waiting} esperan en {hex} para moverse después con sus MF restantes (SK1 3.3). Marca todas las unidades para mantener la pila unida.',
  'screen.hwDraft.title': 'Oleada humana',
  'screen.hwDraft.hint':
    '{leader} dirige. Haz clic en tus hexágonos del mapa para marcar sus unidades (una cadena de tres o más hexágonos adyacentes, con una media de dos MMC por hexágono), en un hexágono enemigo para el objetivo (una unidad debe verlo a 8 hexágonos o menos), y luego en una ficha de dirección de HW para el Hex Grain. Declárala en la rueda del leader (ASLRB A25.23, A25.231).',
  'screen.hwDraft.mmc': {
    one: '{mmc} MMC en {count} hexágono (media {average}).',
    other: '{mmc} MMC en {count} hexágonos (media {average}).',
  },
  'screen.hwDraft.target': 'Objetivo: {hex}.',
  'screen.hwDraft.noTarget': 'Objetivo: ninguno aún.',
  'screen.hwDraft.grainChosen': {
    one: 'Hex Grain: elegido ({count} candidato).',
    other: 'Hex Grain: elegido ({count} candidatos).',
  },
  'screen.hwDraft.grainDrawn': {
    one: 'Hex Grain: {count} candidato dibujado en el mapa.',
    other: 'Hex Grain: {count} candidatos dibujados en el mapa.',
  },
  'screen.hwDraft.noGrain': 'Hex Grain: ninguno aún.',
  'screen.hwImpulse.title': 'Oleada humana — Impulso {n}',
  'screen.hwImpulse.hint':
    'Hacia {hex}. Cada HW Unit hace una cosa por impulso: las Locations verdes son Forward, las ámbar son Side Locations con una unidad enemiga, un anillo rojo donde debe entrar (ASLRB A25.233); las acciones dentro del hexágono (subir o bajar, alambrada, atrincheramiento) y soltar un SW están en su rueda. Una unidad con una sola opción se mueve sola. Después el defensor puede disparar contra cada Location de HW (ASLRB D14.32).',
  'screen.hwImpulse.progress': '{done} de {total} hechas en este impulso.',
  'screen.hwImpulse.progressNow':
    '{done} de {total} hechas en este impulso; ahora {unit} (haz clic en otro hexágono de HW para elegir otra unidad).',
  'screen.hwImpulse.mfLeft': 'quedan {mf} MF',
  'screen.hwImpulse.done': 'hecha',
  'screen.hwImpulse.stays': 'se queda',
  'screen.banzaiDraft.clickTarget': 'Haz clic en el hexágono enemigo al que va la carga',
  'screen.banzaiDraft.title': 'Carga Banzai',
  'screen.banzaiDraft.hint':
    '{leader} dirige. Objetivo: {hex}. Marca las unidades que cargan, o haz clic en sus hexágonos del mapa: una cadena de infantería japonesa adyacente, en Good Order y que no se haya movido. Basta con que una de ellas vea el objetivo a 8 hexágonos o menos (SK4 8.1.8.6).',
  'screen.banzaiDraft.hintNoTarget':
    '{leader} dirige. Objetivo: haz clic en un hexágono enemigo del mapa. Marca las unidades que cargan, o haz clic en sus hexágonos del mapa: una cadena de infantería japonesa adyacente, en Good Order y que no se haya movido. Basta con que una de ellas vea el objetivo a 8 hexágonos o menos (SK4 8.1.8.6).',
  'screen.banzaiDraft.declare': '¡Banzai!',
  'screen.banzaiImpulse.title': 'Carga Banzai — Impulso {n}',
  'screen.banzaiImpulse.hint':
    'Objetivo {hex}. Cada unidad mueve un hexágono en este impulso (hacia el objetivo, a un hexágono enemigo no más lejos de él, o junto a él); una unidad que ya se ha movido espera a las demás, y después el enemigo puede disparar contra cada hexágono Banzai antes del siguiente impulso. {moved} de {total} movidas. Haz clic en un hexágono verde para mover {unit}, o en un hexágono Banzai para elegir otra unidad.',
  'screen.banzaiImpulse.hintNext':
    'Objetivo {hex}. Cada unidad mueve un hexágono en este impulso (hacia el objetivo, a un hexágono enemigo no más lejos de él, o junto a él); una unidad que ya se ha movido espera a las demás, y después el enemigo puede disparar contra cada hexágono Banzai antes del siguiente impulso. {moved} de {total} movidas. Haz clic en un hexágono verde para mover la siguiente unidad, o en un hexágono Banzai para elegir otra unidad.',
  'screen.banzaiImpulse.mf': '{spent}/{allowance} MF',
  'screen.banzaiImpulse.moved': 'movida',
  'screen.banzaiImpulse.endHint':
    'Terminar la carga de esta unidad junto al objetivo (SK4 8.1.8.6)',
  'screen.banzaiImpulse.end': 'Terminar la carga aquí',
  'screen.onceDr.title': 'Resuelve primero {rule}',
  'screen.onceDr.answerFirst': 'Responde a esta elección antes de continuar la fase.',
  'screen.onceDr.rule':
    'Turno de juego {turn}: el dr debe ser < {turn}. Puede hacerse una vez por partida; no hacerlo ahora lo reserva para un turno posterior.',
  'screen.onceDr.ruleText': '{rule}: {text}',
  'screen.onceDr.skip': 'Este turno no',
  'screen.onceDr.roll': 'Hacer el dr',
  'screen.leaderPtc.hint':
    '{leader}: 2d6 +1 contra su moral; si lo supera, queda pinned durante este turno de jugador.',
  'screen.leaderPtc.take': 'Hacer el 1PTC',
  'screen.acq.hint':
    'Las unidades que {gun} había adquirido se han separado. Conserva la ficha de objetivo adquirido sobre una de ellas (SK4 6.10): haz clic en un hexágono ámbar, o elige aquí. Las demás dejan de estar adquiridas.',
  'screen.acq.keep': 'Conservarla en {hex}: {units}',
  'screen.czRtph.hint': {
    one: 'Antes del paso de huida enemigo: {units} ve una unidad enemiga desmoralizada. Una unidad oculta se ignora en la Rout Phase (SK4 8.3.4): quita ahora el "?" para ser una unidad enemiga conocida (DM, huidas forzadas, Interdiction), o consérvalo.',
    other:
      'Antes del paso de huida enemigo: {units} ven una unidad enemiga desmoralizada. Una unidad oculta se ignora en la Rout Phase (SK4 8.3.4): quita ahora el "?" para ser una unidad enemiga conocida (DM, huidas forzadas, Interdiction), o consérvalo.',
  },
  'screen.czRtph.keep': 'Mantener la ocultación',
  'screen.czRtph.drop': 'Quitar el "?"',
  'screen.fortifyPanel.intro':
    '{step} Tus unidades se colocan en el siguiente paso, una vez confirmada esta elección; después no se puede cambiar.',
  'screen.fortifyPanel.stepLocations':
    'Paso 1 del despliegue: elige primero las Locations fortificadas.',
  'screen.fortifyPanel.stepBuildings':
    'Paso 1 del despliegue: elige primero los edificios fortificados.',
  'screen.fortifyPanel.locHowTo':
    'Haz clic en un hexágono de edificio verde para fortificar su planta baja (ámbar), otra vez para añadir el nivel 1 (violeta, si la casa lo tiene: primero la planta baja, ASLRB B23.912), y otra vez para quitarlo.',
  'screen.fortifyPanel.exactly': {
    one: 'Exactamente {count} Location: {chosen} elegidas.',
    other: 'Exactamente {count} Locations: {chosen} elegidas.',
  },
  'screen.fortifyPanel.upTo': {
    one: 'Hasta {count} Location: {chosen} elegidas.',
    other: 'Hasta {count} Locations: {chosen} elegidas.',
  },
  'screen.fortifyPanel.chosen': '{n} de {max}',
  'screen.fortifyPanel.then': 'Después, {label} en la barra superior.',
  'screen.fortifyPanel.buildings': {
    one: 'Haz clic en hasta {max} edificio verde para fortificarlo (otro clic para deshacer), y después {label} en la barra superior.',
    other:
      'Haz clic en hasta {max} edificios verdes para fortificarlos (otro clic para deshacer), y después {label} en la barra superior.',
  },
  'screen.fortifyPanel.open': 'La tarjeta nombra la elección: el otro bando la ve.',
  'screen.fortifyPanel.secret': 'La elección permanece secreta hasta que importe.',
  'screen.fortifyPanel.pickLoc': 'Fortificada: {loc}',
  'screen.fortifyPanel.pickBuilding': 'Fortificado: edificio {building}',
  'screen.fortifyPanel.undo': 'Deshacer',
  'screen.fortifyPanel.noLoc': 'Ninguna Location elegida aún',
  'screen.fortifyPanel.noBuilding': 'Ningún edificio elegido aún',
  'screen.taskDialog.tickOne': 'Marca al menos una unidad',
  'screen.taskDialog.directs': 'dirige',
  'screen.taskDialog.declare': 'Declarar (TI)',
  'screen.kindleDialog.need': 'DR ≥ {need}',
  'screen.kindleDialog.needDrm': 'DR ≥ {need} ({drms})',
  'screen.kindleDialog.molHint':
    'Primero un chequeo de MOL; si se supera, +2 a este DR para prender fuego; si falla, el intento sigue sin DRM; sin riesgo de desmoralizarse (ASLRB A22.613)',
  'screen.kindleDialog.withMol': 'con un MOL',
  'screen.kindleDialog.title': 'Prender fuego a {hex}',
  'screen.kindleDialog.titleLevel': 'Prender fuego a {hex} nivel {level}',
  'screen.kindleDialog.terrain': '{title}: {terrain}, número de ignición {n}.',
  'screen.kindleDialog.director': '{leader} dirige (primero un NTC; su modificador se invierte).',
  'screen.kindleDialog.prepFire':
    'Toda unidad marcada queda con Prep Fire sea cual sea el resultado; todos los intentos aquí se predesignan ahora (ASLRB B25.11).',
  'screen.entrenchDialog.title': 'Atrincherarse en {hex}',
  'screen.entrenchDialog.terrain': '{title}: {terrain}.',
  'screen.entrenchDialog.terrainEnt': '{title}: {terrain}, {name} aquí.',
  'screen.entrenchDialog.terrainRoom': {
    one: '{title}: {terrain}, {name} aquí (cabe {count} Squad más).',
    other: '{title}: {terrain}, {name} aquí (caben {count} Squads más).',
  },
  'screen.entrenchDialog.dig':
    'Un DR final ≤ 5 cava un pozo de tirador 1S y pone debajo al que cava.',
  'screen.entrenchDialog.digGrow':
    'Un DR final ≤ 5 cava un pozo de tirador 1S (ampliando este en un tamaño) y pone debajo al que cava.',
  'screen.entrenchDialog.director':
    '{leader} dirige todos los DR aquí, queda TI y se mete debajo con ellos.',
  'screen.entrenchDialog.ti':
    'Toda unidad marcada queda TI durante el turno de jugador sea cual sea el resultado (ASLRB B27.11, A4.8).',
  'screen.entrenchDialog.need': 'DR ≤ {need}',
  'screen.entrenchDialog.needDrm': 'DR ≤ {need} ({drms})',
  'screen.entrenchDialog.directs':
    'dirige: {drm} a cada DR aquí; TI, bajo el pozo de tirador con ellos (ASLRB B27.11)',
  'screen.douse.noFlame': 'Ya no hay llamas aquí',
  'screen.douse.title': 'Combatir el fuego en {hex}',
  'screen.douse.titleLevel': 'Combatir el fuego en {hex} nivel {level}',
  'screen.douse.hint':
    '{title}: DR de despeje {drm} · ≤ 2 lo extingue · 3–6 lo dificulta durante este turno de jugador. Las unidades quedan TI durante el turno de jugador; el DR se hace de inmediato, sin gastar MF, así que ningún fuego lo intercepta; un fallo otorga una ficha de trabajo (ASLRB B24.72, B24.8).',
  'screen.douse.hintDrms':
    '{title}: DR de despeje {drm} ({drms}) · ≤ 2 lo extingue · 3–6 lo dificulta durante este turno de jugador. Las unidades quedan TI durante el turno de jugador; el DR se hace de inmediato, sin gastar MF, así que ningún fuego lo intercepta; un fallo otorga una ficha de trabajo (ASLRB B24.72, B24.8).',
  'screen.douse.foughtHint':
    'Todas las unidades de aquí ya han combatido estas llamas, o ninguna puede combatirlas (ASLRB B24.72)',
  'screen.douse.flame': 'Llamas {n}',
  'screen.douse.hampered': '(dificultado)',
  'screen.douse.fought': '— ya combatidas por estas unidades',
  'screen.clearance.toward': 'hacia {hex}',
  'screen.clearance.hexside': 'lado de hexágono {k}',
  'screen.clearance.wire': 'Despejar la alambrada en {hex}',
  'screen.clearance.rubble': 'Despejar los escombros en {hex}',
  'screen.clearance.mines': 'Despejar el campo de minas en {hex}',
  'screen.clearance.setDc': 'Despeje de la DC colocada en {loc}',
  'screen.clearance.roadblock': 'Retirar el bloqueo de carretera de {hex}',
  'screen.clearance.die':
    '{title}: DR final ≤ 2 al final de la CCPh · DRM {drm}, así que un DR de {max} o menos.',
  'screen.clearance.dieDrms':
    '{title}: DR final ≤ 2 al final de la CCPh · DRM {drm} ({drms}), así que un DR de {max} o menos.',
  'screen.clearance.ti':
    'Toda unidad marcada queda TI durante el turno de jugador (ASLRB A4.8); un fallo otorga una ficha de trabajo (ASLRB {rule}, B24.8).',
  'screen.clearance.tiMines':
    'Toda unidad marcada queda TI durante el turno de jugador (ASLRB A4.8); un 12 original (11 o 12 si es inexperta) aplica reducción por bajas a cada unidad que despeja; el éxito coloca un Trail Break: se entra a través de sus lados de hexágono al doble de MF y sin ataque, y cuando se han cruzado todos los lados las minas desaparecen; un fallo otorga una ficha de trabajo (ASLRB {rule}, B24.8).',
  'screen.clearance.tiHazardous':
    'Toda unidad marcada queda TI durante el turno de jugador (ASLRB A4.8); es Hazardous Movement hasta el DR: -2 a los ataques contra ellas, sin FFMO/FFNAM (ASLRB A4.62); un fallo otorga una ficha de trabajo (ASLRB {rule}, B24.8).',
  'screen.clearance.tiRubble':
    'Toda unidad marcada queda TI durante el turno de jugador (ASLRB A4.8); es Hazardous Movement hasta el DR: -2 a los ataques contra ellas, sin FFMO/FFNAM (ASLRB A4.62); gastan todos sus MF en el hexágono, y el éxito coloca un Trail Break: se entra a través de sus dos lados de hexágono al coste previo a los escombros; un fallo otorga una ficha de trabajo (ASLRB {rule}, B24.8).',
  'screen.clearance.trailAcross': 'Trail Break a través de',
  'screen.clearance.hero': 'participa: -1 héroe (ASLRB A15.24)',
  'screen.hdChoice.hint':
    '{firer} dispara contra {vehicle}. {label}. ¿Usar Hull Down, o en su lugar el TEM de {terrain} (+{tem} To Hit, cuenta todo impacto)? (ASLRB B9.36, D4.2)',
  'screen.hdChoice.hullDown': 'Hull Down',
  'screen.hdChoice.inHex': 'del hexágono',
  'screen.hdChoice.inHexCap': 'Del hexágono',
  'screen.hdChoice.hdHint':
    'Solo cuenta un impacto en la torreta; sin TEM de Case Q, sin Height Advantage (ASLRB D4.2, D4.22)',
  'screen.hdChoice.hdNeed': 'Hull Down (impacta con {need} o menos)',
  'screen.hdChoice.temHint':
    'El TEM del hexágono como DRM de To Hit (Case Q); también cuenta un impacto en el casco (ASLRB B9.36, D4.2)',
  'screen.hdChoice.tem': 'TEM de {terrain} +{tem}',
  'screen.hdChoice.temNeed': 'TEM de {terrain} +{tem} (impacta con {need} o menos)',
  'screen.gunDuel.hint':
    '{firer} declara un disparo contra {vehicle} (DRM de duelo de cañones {drm}). ¿Responder con un duelo de cañones contra el tirador? Dispara primero el DRM de duelo de cañones más bajo; si son iguales se desempata a dados, haciendo primero ambos DR de To Hit (ASLRB C2.2401).',
  'screen.gunDuel.hintAgain':
    '{firer} declara otro disparo contra {vehicle} (DRM de duelo de cañones {drm}, contando su ROF). ¿Responder con otro duelo de cañones? El ROF impreso de cada bando cuenta como DRM negativo (ASLRB C2.2401).',
  'screen.gunDuel.declareFirst': 'Duelo de cañones, {ammo} ({drm}): disparar primero',
  'screen.gunDuel.declareSecond': 'Duelo de cañones, {ammo} ({drm}): disparar después',
  'screen.gunDuel.declareDrOff': 'Duelo de cañones, {ammo} ({drm}): desempatar a dados',
  'screen.gunDuel.declareHint':
    'Bounding First Fire contra el tirador sin cambiar el CA; el disparo que va segundo se anula si su tirador queda antes eliminado, desmoralizado, con Stun o con Shock (ASLRB C2.2401)',
  'screen.gunDuel.declareMgFirst': 'Duelo de cañones, {mgs} ({drm}): disparar primero',
  'screen.gunDuel.declareMgSecond': 'Duelo de cañones, {mgs} ({drm}): disparar después',
  'screen.gunDuel.declareMgDrOff': 'Duelo de cañones, {mgs} ({drm}): desempatar a dados',
  'screen.gunDuel.attackShot': '{weapon} {ammo}',
  'screen.gunDuel.attackPf': 'PF ({unit})',
  'screen.gunDuel.bffFirst': 'Duelo de cañones, {attack} ({drm}): disparar primero',
  'screen.gunDuel.bffDrOff': 'Duelo de cañones, {attack} ({drm}): desempatar a dados',
  'screen.gunDuel.declareBffHint':
    'Defensive First Fire contra el vehículo antes de que gaste ningún MP; el disparo que va segundo se anula si su tirador queda antes eliminado, desmoralizado, con Stun o con Shock (ASLRB C5.33, C2.2401)',
  'screen.gunDuel.declineBffHint': 'El Bounding First Fire del vehículo se resuelve ahora',
  'screen.gunDuel.decline': 'Sin duelo de cañones',
  'screen.gunDuel.declineHint':
    'El disparo de Defensive First Fire se resuelve ahora; el vehículo aún puede disparar más tarde durante su movimiento',
  'screen.multipleHit.hintRoll':
    '{weapon} impactó a {target} con dobles originales: dos impactos (ASLRB C3.8). ¿Tirar el segundo DR de IFT y usar cualquiera de los dos, o quedarse con el primero? Un DR igual al SAN enemigo activa su francotirador aunque no se use (A14.1).',
  'screen.multipleHit.hintPick':
    '{weapon} impactó a {target} con dobles originales: dos impactos (ASLRB C3.8). ¿Qué DR de efectos usa el disparo?',
  'screen.multipleHit.roll': 'Tirar el segundo DR',
  'screen.multipleHit.rollHint':
    'Tirar un segundo DR de IFT y usar cualquiera de los dos (ASLRB C3.8)',
  'screen.multipleHit.keep': 'Quedarse con el primero: {option}',
  'screen.multipleHit.keepHint':
    'Usar el primer DR de IFT sin hacer un segundo (Q&A de ASLRB A14.1 y C3.8)',
  'screen.multipleHit.useFirst': 'Primer impacto: {option}',
  'screen.multipleHit.useSecond': 'Segundo impacto: {option}',
  'screen.multipleHit.optionVtt': 'DR {dr}, {location} {facing}, TK {tk}: {result}',
  'screen.multipleHit.optionItt': 'DR {dr}: {result}',
  'screen.multipleHit.hull': 'casco',
  'screen.multipleHit.turret': 'torreta',
  'screen.multipleHit.tk.kill': 'destruido',
  'screen.multipleHit.tk.shock': 'Shock',
  'screen.multipleHit.tk.immobilized': 'Immobilized',
  'screen.multipleHit.tk.possibleShock': 'posible Shock',
  'screen.multipleHit.tk.stun': 'Stun',
  'screen.multipleHit.tk.none': 'sin efecto',
  'screen.multipleHit.tk.dud': 'fallido',
  'screen.waRph.hintAttacker':
    'Final de la Rally Phase: reclama o renuncia a la Wall Advantage desde los menús de hexágono de tus unidades junto a un bloqueo de carretera, y luego continúa (primero el ATACANTE, luego el DEFENSOR; ASLRB B9.322).',
  'screen.waRph.hintDefender':
    'Final de la Rally Phase: reclama o renuncia a la Wall Advantage desde los menús de hexágono de tus unidades junto a un bloqueo de carretera, y luego continúa (el DEFENSOR, después del ATACANTE; ASLRB B9.322).',
  'screen.waRph.done': 'Fin de la Wall Advantage',
  'screen.ovrEvade.hint':
    'El {smc} de {hex} está siendo arrollado por {units}: quedarse y luchar (CC justo después del First Fire), o escabullirse, libre de fuego, a un hexágono que elige el ATACANTE (ASLRB A4.151).',
  'screen.czOvr.hint':
    'La detección solo reveló un {who} en {hex}: abre su menú de hexágono para arrollarlo o volver atrás (ASLRB A12.15).',
  'screen.ovrPlace.hint': 'Coloca el {smc} en uno de los hexágonos ámbar (ASLRB A4.151).',
  'screen.tpbf.fallback': 'TPBF obligatorio (A8.312)',
  'screen.tpbf.fire': 'Disparar (obligatorio, A8.312)',
  'screen.tpbf.fireSw': 'Disparar con todos los SW ({sw})',
  'screen.tpbf.rule':
    'Las unidades de la Location en la que se ha entrado deben disparar primero (ASLRB A8.312): ningún otro First Fire, ni Pasar, hasta que lo hagan.',
  'screen.wireDrop.hint':
    '{unit} sacó {dr} en su dr de salida de la alambrada con {mf} MF restantes. Deja SW sobre la alambrada para liberar MF, o consérvalos y quédate enganchada encima durante esta MPh (ASLRB B26.4).',
  'screen.wireDrop.leave': 'Dejar {sw} en la alambrada',
  'screen.wireDrop.keep': 'Conservarlos (enganchada)',
  'screen.breach.hintUnknown':
    'Si {hex} es una Location de edificio fortificado, el KIA abre en ella una brecha: la línea de fuego iba a lo largo de un vértice de hexágono, así que elige cuál de sus dos lados de hexágono quedaría en Breach (ASLRB B23.9221). Si lo es permanece en secreto hasta que se revele (ASLRB B23.911).',
  'screen.breach.hint':
    'El KIA en {hex} abre una brecha en la Location de edificio fortificado: la línea de fuego iba a lo largo de un vértice de hexágono, así que elige cuál de sus dos lados de hexágono queda en Breach (ASLRB B23.9221).',
  'screen.breach.side': 'El lado de {hex}',
  'screen.setupTray.title': 'Unidades por colocar',
  'screen.setupTray.setupHint':
    'Selecciona fichas en la bandeja o en la tarjeta de la pila y luego haz clic en un hexágono verde, o arrástralas allí. Tomar una unidad incluye sus armas. Desmarca la unidad para mover solo sus armas. Haz clic varias veces en una pila para recorrer sus fichas. Arrastra aquí una ficha colocada para retirarla. Esc borra la selección.',
  'screen.setupTray.setupGunHint':
    'Selecciona fichas en la bandeja o en la tarjeta de la pila y luego haz clic en un hexágono verde, o arrástralas allí. Tomar una unidad incluye sus armas. Desmarca la unidad para mover solo sus armas. Haz clic varias veces en una pila para recorrer sus fichas. Arrastra aquí una ficha colocada para retirarla. Esc borra la selección. Tomar un Gun selecciona también su crew; desmarca uno de los dos para separarlos. Haz clic en el anillo alrededor de un Gun colocado para fijar su arco cubierto.',
  'screen.setupTray.appearHint':
    'Despliega cada unidad que aparece este turno en un hexágono verde: los hexágonos del mapa que nombra su tarjeta (aparece allí, sin borde por el que entrar). Un arma va en un hexágono con una unidad de su grupo, que la lleva.',
  'screen.setupTray.appearSome':
    'Las unidades que aparecen en el mapa van en los hexágonos verdes que nombra su tarjeta.',
  'screen.setupTray.enterHint':
    'Despliega todo lo que entra este turno en los hexágonos fuera del mapa a lo largo de su borde de entrada (verdes). Entran desde allí en la Movement Phase, a los hexágonos del mapa que permite la tarjeta (en azul donde los nombra). Un arma va en un hexágono con una unidad de su grupo, que la lleva.',
  'screen.setupTray.reserve':
    'hasta {mmc} MMC, {smc} SMC y {sw} SW pueden quedarse aquí sin colocar; entran en el turno {turn} por el borde {edges}.',
  'screen.setupTray.reserveLabel':
    '{label}: hasta {mmc} MMC, {smc} SMC y {sw} SW pueden quedarse aquí sin colocar; entran en el turno {turn} por el borde {edges}.',
  'screen.setupTray.with': 'con {unit}',
  'screen.setDcSetup.chooseDetonator':
    'Elige el detonador de cada Set DC: "Detonador…", y luego un asa en el mapa',
  'screen.setDcSetup.chooseDetonatorPlace':
    'Elige el detonador de cada Set DC: "Detonador…", y luego un asa en el mapa (coloca antes la unidad: las asas están sobre tu infantería colocada)',
  'screen.setDcSetup.title': 'Set DC',
  'screen.setDcSetup.specialRule': 'regla especial',
  'screen.setDcSetup.hint':
    '{title} ({rule}: hasta {count}): una DC colocada antes de jugar en una Location de tu zona de despliegue, detonada desde el turno 1 por la unidad que anotes, a 2–6 hexágonos en LOS, con un NTC: 36 FP a -3, sin TEM (ASLRB A23.7, A23.71).',
  'screen.setDcSetup.hintHidden':
    '{title} ({rule}: hasta {count}, cada una oculta si quieres): una DC colocada antes de jugar en una Location de tu zona de despliegue, detonada desde el turno 1 por la unidad que anotes, a 2–6 hexágonos en LOS, con un NTC: 36 FP a -3, sin TEM (ASLRB A23.7, A23.71). Nadie más ve una oculta hasta que se registra o se detona (A23.72).',
  'screen.setDcSetup.placed': 'Colocada en {loc}, detonador {detonator}',
  'screen.setDcSetup.placedHidden': 'Colocada en {loc} (oculta), detonador {detonator}',
  'screen.setDcSetup.unitDc': 'DC de {unit}',
  'screen.setDcSetup.dc': 'DC',
  'screen.setDcSetup.inLoc': 'en {loc} · ▸ {detonator}',
  'screen.setDcSetup.detonatorHint':
    'Después haz clic en el asa de la unidad que la detona (Esc o un clic en otro sitio las cierra)',
  'screen.setDcSetup.detonator': 'Detonador…',
  'screen.setDcSetup.hidden': 'oculta',
  'screen.setDcSetup.takeBack': 'Retirar',
  'screen.setDcSetup.setHint':
    'Después haz clic en un hexágono verde: la DC va a su Location de planta baja (su rueda la mueve a otra Location del hexágono)',
  'screen.setDcSetup.clickHex': 'Haz clic en un hexágono verde…',
  'screen.setDcSetup.set': 'Colocar esta DC',
  'screen.setDcSetup.sendHint':
    'Enviar ahora las Set DC y sus detonadores; las unidades siguen con Confirmar despliegue',
  'screen.setDcSetup.send': 'Colocar las DC',
  'screen.setupDeploy.refused': 'Despliegue de Squads: {why}',
  'screen.setupDeploy.quota':
    'Despliegue de Squads ({rule}: hasta {max} de {total}, gratis, sin leader ni chequeo de tarea; {used} divididos). Un Squad conserva su hexágono y sus armas en su primera mitad; la segunda va a la bandeja; después a cualquiera se le pueden dar las armas de la otra. Deshacer revierte una división.',
  'screen.setupDeploy.unitIn': '{unit} en {hex}',
  'screen.setupDeploy.aslHint': 'Sustituir este Squad por dos Half-Squads (ASLRB A2.9)',
  'screen.setupDeploy.asl': 'Desplegar en 2 HS',
  'screen.setupDeploy.rule':
    '{rule}: puedes dividir hasta {max} Squads en dos Half-Squads cada uno durante el despliegue ({used} de {total} divididos). Un Squad conserva su hexágono y sus armas en su primera mitad; la segunda va a la bandeja. Deshacer revierte una división.',
  'screen.setupDeploy.usmc':
    'SK4 8.4: un 7-6-8 del U.S. Marine Corps en Good Order puede hacer Deploy en dos Half-Squads 3-4-8 al desplegarse. El Squad conserva su hexágono y sus armas en su primera mitad; la segunda va a la bandeja. Deshacer revierte una división.',
  'screen.setupDeploy.skHint': 'Sustituir este Squad por dos Half-Squads',
  'screen.setupDeploy.sk': 'dividir en 2 HS',
  'screen.caFacing.hint':
    'Orientando {unit} en {hex}: haz clic en un segmento del anillo alrededor de su hexágono para apuntar su arco cubierto a lo largo de ese vértice (pasa el puntero por uno para previsualizar el arco).',
  'screen.caFacing.turret':
    'Orientando la torreta de {unit} en {hex}: haz clic en un segmento del anillo alrededor de su hexágono para apuntar el arco cubierto de su torreta a lo largo de ese vértice (pasa el puntero por uno para previsualizar el arco).',
  'screen.caFacing.later': 'Más tarde',
  'screen.setupGuns.entry': '{gun} en {hex}: {arc}',
  'screen.setupGuns.needsCa': 'necesita un arco cubierto',
  'screen.hiddenSetup.forces':
    '{rule}: {groups} se despliegan ocultos: el motor mantiene a ellos y sus armas fuera del mapa enemigo hasta que disparen o se muevan, o una unidad enemiga entre o intente entrar en su hexágono (o los vea en Open Ground).',
  'screen.hiddenSetup.forcesTerrain':
    '{rule}: {groups} se despliegan ocultos dondequiera que se coloquen en terreno de ocultación (jungla, bambú, kunai, palmeras, chozas), y a la vista en el resto: el motor mantiene a ellos y sus armas fuera del mapa enemigo hasta que disparen o se muevan, o una unidad enemiga entre o intente entrar en su hexágono (o los vea en Open Ground).',
  'screen.hiddenSetup.list': 'Ocultos: {units}.',
  'screen.hiddenSetup.lead': '{rule}: {how}',
  'screen.hiddenSetup.leadQuota': '{rule}: {quota} {how}',
  'screen.hiddenSetup.quota':
    'hasta {se} de MMC ({used} usados; los leaders que vayan con ellas y los Guns por HIP, gratis) pueden desplegarse ocultos:',
  'screen.hiddenSetup.se': {
    one: '{count} equivalente de Squad',
    other: '{count} equivalentes de Squad',
  },
  'screen.hiddenSetup.byDefault':
    'las unidades colocadas se despliegan ocultas con sus armas, fuera del mapa enemigo hasta que disparen o se muevan o una unidad enemiga las encuentre. Haz clic derecho en una pila y elige {label} para mostrarla.',
  'screen.hiddenSetup.byDefaultOutside':
    'las unidades colocadas fuera de Open Ground se despliegan ocultas con sus armas, fuera del mapa enemigo hasta que disparen o se muevan o una unidad enemiga las encuentre. Haz clic derecho en una pila y elige {label} para mostrarla.',
  'screen.hiddenSetup.onRequest':
    'haz clic derecho en una pila y elige {label} para mantenerla, con sus armas, fuera del mapa hasta que dispare o se mueva o una unidad enemiga la encuentre.',
  'screen.hiddenSetup.onRequestOutside':
    'haz clic derecho en una pila fuera de Open Ground y elige {label} para mantenerla, con sus armas, fuera del mapa hasta que dispare o se mueva o una unidad enemiga la encuentre.',
  'screen.concealSetup.asl':
    'Ocultación (ASLRB A12.12): tu OB tiene {counters} ({used} usadas), colocadas en terreno indicado en rojo en la tabla de terreno (un hexágono de bosque-carretera o huerto-carretera para un vehículo, A12.2): haz clic derecho en una pila allí y elige {label}, o añade pilas Dummy (A12.11).',
  'screen.concealSetup.sk':
    'Ocultación (SK4 8.3): tu OB tiene {counters} ({used} usadas), una por pila desplegada en terreno de ocultación (jungla, palmeras, kunai, bambú, chozas, edificios): haz clic derecho en una pila allí y elige {label}.',
  'screen.concealSetup.counters': { one: '{count} ficha “?”', other: '{count} fichas “?”' },
  'screen.concealSetup.conceal': 'Ocultar',
  'screen.setupProgress.hint':
    '{placed} colocadas · {confirm} en la barra superior cuando estén todas, o clic derecho en el mapa para confirmar o colocar automáticamente el resto.',
  'screen.setupProgress.hintReserve':
    '{placed} colocadas · {confirm} en la barra superior cuando estén todas (o el resto quede en reserva), o clic derecho en el mapa para confirmar o colocar automáticamente el resto.',
  'screen.dcPending.title': 'Colocación de DC:',
  'screen.dcPending.into': '{placer} está colocando una DC en {loc}.',
  'screen.dcPending.intoVehicle': '{placer} está colocando una DC en {loc} contra {vehicle}.',
  'screen.dcPending.breach':
    '{placer} está colocando una DC para abrir una brecha en {hex} desde {loc}.',
  'screen.dcPending.breachVehicle':
    '{placer} está colocando una DC para abrir una brecha en {hex} desde {loc} contra {vehicle}.',
  'screen.dcPending.rule':
    'Solo se coloca si quien la coloca sigue sin estar desmoralizado ni pinned una vez terminado tu Defensive First Fire (SK4 4.3): dispárale ahora para impedirlo.',
  'screen.fireLane.hint':
    'Coloca el Fire Lane de {mg}: pasa el puntero por un hexágono con anillo en una fila iluminada para ver su FP, haz clic para elegirlo (L/R elige el lado de un Alternate Hex Grain), y luego ✓ Colocar en el mapa. Clic derecho o Esc lo suelta (ASLRB A9.22, A9.221).',
  'screen.rofResidual.hint':
    '{weapons} mantuvo su ROF y no queda nada más contra lo que disparar en {hex}. Mantén el ROF (el arma sigue sin marcar y puede volver a disparar en esta fase), o renuncia a él para dejar allí el Residual FP del ataque para la siguiente unidad que entre (SK1 3.3.1).',
  'screen.rofResidual.hintYours':
    'Tu arma mantuvo su ROF y no queda nada más contra lo que disparar en {hex}. Mantén el ROF (el arma sigue sin marcar y puede volver a disparar en esta fase), o renuncia a él para dejar allí el Residual FP del ataque para la siguiente unidad que entre (SK1 3.3.1).',
  'screen.pfPanel.title': 'Panzerfaust',
  'screen.pfPanel.aimingAt': 'Apuntando a',
  'screen.pfPanel.aimVehicle': 'un vehículo (HEAT To Kill 31)',
  'screen.pfPanel.aimInfantry': 'Infantería en un edificio o un Gun (16 FP contra una unidad)',
  'screen.pfPanel.fromBuilding': 'Desde el edificio',
  'screen.pfPanel.backblast': 'Backblast sobre el hexágono (1 FP, dr de color)',
  'screen.pfPanel.noBackblast': '+2 To Hit, sin Backblast',
  'screen.pfPanel.check': 'Chequeo de PF',
  'screen.pfPanel.needs': 'necesita {need}',
  'screen.pfPanel.toHit': 'To Hit',
  'screen.pfPanel.shotsLeft': 'Disparos restantes',
  'screen.pfPanel.shotsOf': '{left} de {cap}',
  'screen.pfPanel.hintMoving':
    'Haz clic derecho en la pila en movimiento y elige {label}. Primero va el chequeo: ≥ 4 no encuentra PF (la unidad no ha disparado y no se gasta disparo), un 6 original la deja pinned.',
  'screen.pfPanel.hintTarget':
    'Haz clic derecho en el hexágono objetivo y elige {label}. Primero va el chequeo: ≥ 4 no encuentra PF (la unidad no ha disparado y no se gasta disparo), un 6 original la deja pinned.',
  'screen.composer.target': 'Objetivo',
  'screen.composer.firing': 'Disparan',
  'screen.composer.directedBy': 'Dirigido por',
  'screen.composer.noLeader': 'sin leader',
  'screen.composer.spray': '{hex} y {other} (Spraying Fire, A9.5)',
  'screen.composer.readyMoving':
    'Marcado y listo: haz clic en la pila en movimiento para disparar. Clic derecho en otra de tus pilas para añadirla al Fire Group (nombrando a su leader si el fuego es dirigido), o en la pila que dispara para cancelar.',
  'screen.composer.readyEnemy':
    'Marcado y listo: haz clic en el hexágono enemigo para disparar. Clic derecho en otra de tus pilas para añadirla al Fire Group (nombrando a su leader si el fuego es dirigido), o en la pila que dispara para cancelar.',
  'screen.composer.howToFire':
    'Haz clic derecho en tu pila (o mantenla pulsada) y elige {fire} (dirigido por un leader si quieres), o {gun} para un Gun. Desmarca antes unidades en la tarjeta de pila para disparar solo con algunas.',
  'screen.composer.fireGun': 'Disparar Gun…',
  'screen.composer.orPass': 'O Pasar (barra superior o P).',
  'screen.moveComposer.start':
    'Haz clic derecho en una pila y elige {move}, o {moveAs} Double Time (CX) o Assault Movement. Marca unidades en la tarjeta de pila para mover solo algunas. Luego haz clic en los hexágonos verdes.',
  'screen.moveComposer.exitHint':
    'Las unidades salen del mapa por los hexágonos violeta: mueve una pila a uno de ellos y luego haz clic en el hexágono verde más allá del borde del mapa para sacar toda la pila.',
  'screen.moveComposer.moving': 'En movimiento',
  'screen.moveComposer.mpLeft': 'MP restantes',
  'screen.moveComposer.leftOf': '{left} de {allowance}',
  'screen.moveComposer.leftOfSpent': '{left} de {allowance} · {spent} gastados',
  'screen.moveComposer.status': 'Estado',
  'screen.moveComposer.stopped': 'detenido',
  'screen.moveComposer.started': 'en movimiento',
  'screen.moveComposer.notStarted': 'sin empezar',
  'screen.moveComposer.dummyAs': 'una pila de señuelos de ⅝" que se mueve como un {name}',
  'screen.moveComposer.vca': 'VCA {spine}',
  'screen.moveComposer.turret': 'torreta {spine}',
  'screen.moveComposer.delay': 'Demora',
  'screen.moveComposer.delayHint':
    'Gastar MP sin moverse: una sola oportunidad de Defensive First Fire para toda la demora; los MP cuentan para el DRM de Bounding First Fire',
  'screen.moveComposer.delayAllHint': 'Gastar aquí en demora el resto de los MP',
  'screen.moveComposer.delayAll': 'los {left}',
  'screen.moveComposer.mp': 'MP',
  'screen.moveComposer.go': 'Ir',
  'screen.moveComposer.bffMg': 'Bounding First Fire con las MG: haz clic en el hexágono objetivo.',
  'screen.moveComposer.stoppedHint':
    '{title} haz clic derecho en el vehículo y {start} antes de girar el casco o seguir avanzando (ASLRB D2.12: un vehículo que no está en Motion paga un MP de arranque para entrar en un hexágono o cambiar su VCA).',
  'screen.moveComposer.stoppedTitle': 'Detenido:',
  'screen.moveComposer.drive':
    'Haz clic en un hexágono verde por delante para avanzar (dentro del arco cubierto del vehículo).',
  'screen.moveComposer.enterHex':
    'Cuando esté disponible, usa {enterHex} arriba para elegir un destino y gastar más del mínimo al entrar (SK4 3.3.2).',
  'screen.moveComposer.turn':
    'Las asas {hull} junto al vehículo giran el casco (1 MP por vértice) y las {turret} la torreta (gratis); o haz clic en un hexágono vecino fuera del arco para girar el casco hacia allí, o pulsa {q}/{e} y {a}/{d}.',
  'screen.moveComposer.hullHandles': 'CASCO',
  'screen.moveComposer.turretHandles': 'TORRETA',
  'screen.moveComposer.vehicleMenu':
    'Haz clic derecho en el vehículo para {stop}, pasar a {ceBu}, hacer {bff} o {end}.',
  'screen.moveComposer.stop': 'detenerse',
  'screen.moveComposer.ceBu': 'CE/BU',
  'screen.moveComposer.bff': 'Bounding First Fire',
  'screen.moveComposer.endTheMove': 'terminar el movimiento',
  'screen.moveComposer.delayHow':
    'Detenido, puede {delay} cualquier número de MP de una vez ({s} para 1 MP, o la fila Demora de arriba); un vehículo que nunca se detiene termina en Motion (SK4 3.3.2).',
  'screen.moveComposer.mode': 'Modo',
  'screen.moveComposer.assaultHint':
    'SK1 3.3: como mucho un hexágono, y el movimiento no puede consumir todos los MF de una unidad; sin FFNAM contra ella',
  'screen.moveComposer.doubleTimeHint':
    'SK1 3.3: +2 MF; las unidades están CX desde el inicio del movimiento',
  'screen.moveComposer.assault': 'Assault Movement (1 hexágono, 1 MF guardado)',
  'screen.moveComposer.doubleTime': 'Double Time (+2 MF, CX)',
  'screen.moveComposer.mfLeft': 'MF restantes',
  'screen.moveComposer.roadBonus':
    '(+1 por paso de carretera: todos los lados de hexágono hasta ahora son carretera, SK1 1.1.1)',
  'screen.moveComposer.smoke': 'Smoke',
  'screen.moveComposer.smokeNotTried': 'aún no intentado',
  'screen.moveComposer.smokeTried': 'intentado (una vez por unidad y MPh)',
  'screen.moveComposer.smokeTriedBy': 'intentado por {tried}; {rest} aún pueden intentarlo',
  'screen.moveComposer.woodsRoad': 'Bosque-carretera',
  'screen.moveComposer.woodsRoadRoad':
    'En la carretera: sin TEM de bosque y -1 FFMO contra un tirador que no la ve a través de los árboles',
  'screen.moveComposer.woodsRoadWoods': 'En el bosque: +1 TEM de bosque',
  'screen.moveComposer.orchardRoad': 'Huerto-carretera',
  'screen.moveComposer.orchardRoadRoad':
    'En la carretera: -1 FFMO contra un tirador cuya LOS sigue por la carretera',
  'screen.moveComposer.orchardRoadOrchard': 'En el huerto: sin FFMO, sin bonificación de carretera',
  'screen.moveComposer.bypass': {
    one: '{hex} · {sides} ({count} lado de hexágono) · {cost} MF',
    other: '{hex} · {sides} ({count} lados de hexágono) · {cost} MF',
  },
  'screen.moveComposer.nextIn': 'Siguiente en {hex}',
  'screen.moveComposer.bypass2nd': 'un 2.º lado de hexágono no cuesta nada más',
  'screen.moveComposer.bypass3rd':
    'un 3.er lado de hexágono duplica el Bypass de {hex} a {mf} MF: +{base} MF (ASLRB A4.31)',
  'screen.moveComposer.bypassMore':
    'los siguientes lados de hexágono no cuestan nada más (la duplicación ya está pagada)',
  'screen.moveComposer.mustLeave': 'Debe salir',
  'screen.moveComposer.mustLeaveEnter':
    'no puede terminar su movimiento en Bypass (ASLRB A4.32): entra en {hex} ({mf} MF)',
  'screen.moveComposer.mustLeaveOr':
    'no puede terminar su movimiento en Bypass (ASLRB A4.32): entra en {hex} ({mf} MF) o pasa a {exits}',
  'screen.moveComposer.stuck': {
    one: 'A {units} no le quedan MF para ningún hexágono desde aquí.',
    other: 'A {units} no les quedan MF para ningún hexágono desde aquí.',
  },
  'screen.moveComposer.leaveStuck': {
    one: 'Dejarla aquí, seguir con {rest}',
    other: 'Dejarlas aquí, seguir con {rest}',
  },
  'screen.moveComposer.exitUnitHint':
    'Salir del mapa por aquí (cuesta los MF de entrar en el hexágono fuera del mapa)',
  'screen.moveComposer.manhandle':
    'Manhandling de {gun}: haz clic en un hexágono verde para empujarlo allí, con su orientación actual o girado a otra (MF dobles, un DR contra M{m}). Clic derecho en la pila para {end}.',
  'screen.moveComposer.endItsMove': 'terminar su movimiento',
  'screen.manhandle.push': 'Empujar el Gun a {hex}',
  'screen.manhandle.pushHint':
    'El Gun conserva su arco cubierto. MF dobles, un DR contra su M# (SK4 6.5)',
  'screen.manhandle.pushTurn': 'Empujar el Gun a {hex} y girarlo',
  'screen.manhandle.pushTurnHint':
    'Elige su nuevo arco cubierto en el anillo, y luego se hace el empuje: el Gun solo gira si el empuje tiene éxito (SK4 6.5)',
  'screen.manhandle.turnNote': 'empujarlo a {hex} orientado hacia aquí, si el empuje tiene éxito',
  'screen.moveComposer.everyPush': 'Cada empuje aquí: {drms}.',
  'screen.moveComposer.noLaborCx': 'sin DRM de trabajo, CX, ayudante ni munición escasa',
  'screen.moveComposer.pushRoadblock':
    'Cruzar un lado de hexágono con bloqueo de carretera conocido suma +2 (ASLRB C10.3).',
  'screen.moveComposer.dashTo':
    'Dash a {hex} (ASLRB A4.63): hay más de un camino hasta allí; haz clic en el hexágono de carretera ámbar para cruzarlo, o en una esquina numerada de un hexágono de bosque-carretera o edificio-carretera para hacer Dash rodeando su obstáculo en Bypass (Q&A de A4.63). La pila entra de inmediato en la Location de carretera, y su siguiente paso solo puede ser {hex}. Otro hexágono ámbar cambia el hexágono final; Esc vuelve atrás.',
  'screen.moveComposer.dash':
    'Dash (ASLRB A4.63): haz clic en un hexágono ámbar más allá de la carretera para declarar allí el Dash; la pila entra de inmediato en la carretera, y su siguiente paso solo puede ser ese hexágono. Esc para cancelar.',
  'screen.moveComposer.click': 'Haz clic en los hexágonos verdes para moverte.',
  'screen.moveComposer.clickExit':
    'Haz clic en los hexágonos verdes para moverte; desde un hexágono violeta la pila puede salir del mapa: haz clic en el hexágono verde más allá del borde del mapa, o clic derecho en la pila y elige Salir del mapa.',
  'screen.moveComposer.menu':
    'Clic derecho en la pila para {end}, lanzar Smoke, colocar una DC, recuperar un SW o salir del mapa.',
  'screen.moveComposer.menuLeave':
    'Clic derecho en la pila para {end}, dejar atrás algunas unidades (márcalas antes), lanzar Smoke, colocar una DC, recuperar un SW o salir del mapa.',
  'screen.moveComposer.smokePlan':
    'Lanzando a la vez, {mf} MF para toda la pila: {throws}. El defensor puede disparar contra la pila cuando se hayan tirado todos.',
  'screen.moveComposer.smokeNext':
    'Haz clic en el hexágono objetivo de {kind} (ámbar) para {unit} (dr de {kind} ≤ {need}): 1 MF en este hexágono, 2 MF al lado, para toda la pila.',
  'screen.moveComposer.smokeNextAsl':
    'Haz clic en el hexágono objetivo de {kind} (ámbar) para {unit} (dr de {kind} ≤ {need}): 1 MF en la propia Location de la pila, 2 MF en cualquier otra, para toda la pila.',
  'screen.moveComposer.smokeAnother':
    'Otra unidad lanza a continuación cuando se hace clic en su asa junto a la pila.',
  'screen.moveComposer.smokeOthers':
    'Después, otras unidades pueden lanzar por los mismos MF (ASLRB A4.2).',
  'screen.moveComposer.smokeKinds':
    '"Smoke…" y "WP…" de la rueda cambian el tipo del siguiente lanzamiento.',
  'screen.moveComposer.smokeReach':
    'Un hexágono que las granadas no pueden alcanzar indica por qué; Esc vuelve al movimiento.',
  'screen.moveComposer.smokeThrow': 'LANZAR, junto a la pila en el mapa, las tira; Esc las retira.',
  'screen.moveComposer.dcTarget':
    'Haz clic en el hexágono objetivo de la DC (ámbar; un AFV enemigo allí es el objetivo).',
  'screen.rallyComposer.hint':
    'Clic derecho en una pila con unidades desmoralizadas para reagruparlas, recuperar armas o pasar objetos.',
  'screen.rallyComposer.selfRally': '{unit} puede reagruparse por sí misma',
  'screen.rallyComposer.rally': '{leader} puede reagrupar a {unit}',
  'screen.routComposer.routing': 'Huyendo',
  'screen.routComposer.refigured':
    'Su destino se recalcula desde aquí (ASLRB A10.51; el registro explica por qué): designa el nuevo, un hexágono iluminado en el mapa (un nivel de edificio por su asa) o desde su rueda.',
  'screen.routComposer.mayStop':
    'Puede terminar su huida aquí, o seguir directamente hasta otro hexágono de edificio o bosque (SK1 3.6).',
  'screen.routComposer.stopWhy': '{why}. Haz clic en un hexágono ámbar para seguir huyendo.',
  'screen.routComposer.notReachedEnds':
    'No ha llegado a un hexágono de edificio o bosque en el que pueda terminar ({ends}, marcado FIN DE HUIDA): haz clic en un hexágono ámbar para seguir huyendo. Open Ground a la vista de un enemigo capaz de disparar significa Interdiction.',
  'screen.routComposer.notReached':
    'No ha llegado a un hexágono de edificio o bosque en el que pueda terminar (marcado FIN DE HUIDA): haz clic en un hexágono ámbar para seguir huyendo. Open Ground a la vista de un enemigo capaz de disparar significa Interdiction.',
  'screen.routComposer.stopHere': 'Detenerse aquí',
  'screen.routComposer.endHereHint':
    'Reducida a HS por el campo de minas: puede continuar su huida o terminarla aquí (ASLRB B28.413)',
  'screen.routComposer.endHere': 'Terminar la huida aquí',
  'screen.routComposer.designate':
    'Designa primero su destino (ASLRB A10.51): los legales se iluminan con sus MF, un nivel de edificio por el asa de su hexágono. Pasa el puntero por uno para ver el camino y dónde podría caer Interdiction; haz clic para designarlo. Después debe intentar llegar: los hexágonos ámbar son los pasos que aún lo permiten.',
  'screen.routComposer.hint':
    'Las unidades marcadas {must} tienen que irse (en rojo en el mapa). Haz clic en una unidad desmoralizada y luego en un hexágono ámbar para llevarla hexágono a hexágono, o clic derecho en su hexágono. Debe dirigirse al edificio o bosque más cercano (marcado FIN DE HUIDA): el camino lo eliges tú. Pasa el puntero por un hexágono para ver por qué está vedado.',
  'screen.routComposer.mustRout': 'debe huir',
  'screen.routComposer.oneAtATime':
    '{title} (SK1 3.6; solo un leader puede acompañar a una): la primera seleccionada que pueda entrar en el hexágono en el que haces clic se pone en marcha, y las demás esperan hasta que termine su huida.',
  'screen.routComposer.oneAtATimeTitle': 'Las unidades desmoralizadas huyen de una en una',
  'screen.routComposer.done': 'hecho',
  'screen.routComposer.notOver': 'huyendo — aún no ha terminado',
  'screen.routComposer.mustRoutReason': 'debe huir — {reason}',
  'screen.routComposer.staysNoDm': 'se queda — sin DM',
  'screen.routComposer.staysMelee': 'se queda — en melé',
  'screen.routComposer.mayRout': 'puede huir',
  'screen.routComposer.escortHint':
    'Un leader en Good Order puede huir con la unidad: su DRM ayuda en el chequeo de moral de Interdiction, pero muere si falla (SK1 3.6)',
  'screen.routComposer.goesAlong': '{leader} la acompaña',
  'screen.routComposer.noBroken': 'No hay unidades desmoralizadas',
  'screen.routComposer.lowCrawlHint':
    'Una huida de un hexágono que consume toda la asignación de MF y no puede sufrir Interdiction; aun así debe dirigirse al edificio o bosque más cercano (SK1 3.6)',
  'screen.routComposer.lowCrawl': 'Low Crawl',
  'screen.routComposer.lowCrawlOn':
    '— al hacer clic en un hexágono ámbar se hace Low Crawl hasta allí',
  'screen.advanceComposer.hint':
    'Selecciona unidades (haz clic en ellas, o clic derecho en la pila y elige {label}) y haz clic en un hexágono verde adyacente.',
  'screen.ccComposer.hex':
    'Clic derecho en un hexágono de combate cuerpo a cuerpo (rojo en el mapa) y elige {label}: {hexes}. Tú eliges el orden.',
  'screen.ccComposer.announce':
    'Antes de las declaraciones en {hex}, anuncia en el panel: arrastra una unidad a tu zona de retirada para retirarse de la melé (ASLRB A11.2), y un leader a la zona en solitario para atacar solo (A11.14). Una unidad desmoralizada debe retirarse (A11.16).',
  'screen.ccComposer.withdrawInfiltration':
    'Infiltración (ASLRB A11.22): arrastra una unidad a tu zona de retirada (o haz clic en ella allí), y luego haz clic en su Location en el mapa; las accesibles están iluminadas.',
  'screen.ccComposer.withdraw':
    'El combate cuerpo a cuerpo ha terminado: arrastra una unidad a tu zona de retirada (o haz clic en ella allí), y luego haz clic en su Location en el mapa; las accesibles están iluminadas.',
  'screen.ccComposer.arrange':
    'Antes del combate cuerpo a cuerpo en {hex}, puedes arrastrar un leader sobre uno de tus Squads en el panel: ataca y defiende con la unidad con la que está apilado.',
  'screen.ccComposer.declare':
    'Arrastra tus unidades y sus objetivos a grupos de ataque en el panel, y luego fíjalos. Cada unidad ataca una vez y es atacada una vez (SK1 3.8).',
  'screen.ccComposer.declareOvr':
    '{title}, en la MPh: arrastra tus unidades y sus objetivos a grupos de ataque en el panel, y luego fíjalos. Cada unidad ataca una vez y es atacada una vez (SK1 3.8).',
  'screen.ccComposer.ovrTitle': 'CC de Overrun de infantería (A4.152)',
  'screen.endHint.press': 'Pulsa {label} en la barra superior.',
  'screen.fortList.locations': {
    one: 'Location fortificada de {side}',
    other: 'Locations fortificadas de {side}',
  },
  'screen.fortList.buildings': {
    one: 'Edificio fortificado de {side}',
    other: 'Edificios fortificados de {side}',
  },
  'screen.fortList.ssr': '(SSR)',
  'screen.fortList.secret': '(secreto)',
  'screen.fortList.revealed': 'revelado',
  'screen.fortList.hidden': 'oculto',
  'screen.fortList.building': 'Edificio {building}',
  'screen.decisionTitle.firstFireEnding': 'Fin del movimiento: ¿Defensive First Fire?',
  'screen.decisionTitle.firstFire': '¿Defensive First Fire?',
  'screen.decisionTitle.rofResidual': '¿Mantener el ROF o dejar Residual FP?',
  'screen.decisionTitle.concealRtph': 'Rout Phase: ¿quitar la ocultación?',
  'screen.decisionTitle.motionFacing': 'En Motion: ¿hacia dónde orientarse?',
  'screen.decisionTitle.setup': 'Despliegue del escenario',
  'screen.decisionTitle.appearAll': 'Desplegar refuerzos en el mapa',
  'screen.decisionTitle.offboard': 'Desplegar refuerzos fuera del mapa',
  'screen.decisionTitle.appearSome': 'Desplegar refuerzos',
  'screen.decisionTitle.fortifyLocsSecret': 'Fortificar Locations (secreto)',
  'screen.decisionTitle.fortifyLocs': 'Fortificar Locations',
  'screen.decisionTitle.fortifyBuilding': 'Fortificar un edificio',
  'screen.decisionTitle.fortifyBuildingsSecret': 'Fortificar edificios (secreto)',
  'screen.decisionTitle.breach': 'Brecha: ¿qué lado de hexágono?',
  'screen.decisionTitle.wire': 'Alambrada: ¿dejar PP encima?',
  'screen.decisionTitle.czOvr': 'Detección: ¿arrollar al SMC o volver atrás?',
  'screen.decisionTitle.ovrEvade': 'Arrollamiento: ¿quedarse o escabullirse?',
  'screen.decisionTitle.ovrPlace': 'Arrollamiento: ¿adónde va el SMC?',
  'screen.decisionTitle.boreSight': 'Locations de Bore Sight (C6.42)',
  'screen.decisionTitle.bombard': 'Bombardeo: designa la zona (C1.81)',
  'screen.decisionTitle.sniperPlace': 'Coloca la ficha de francotirador (A14.2)',
  'screen.decisionTitle.sniperReposition': 'Recoloca la ficha de francotirador (A14.2)',
  'screen.decisionTitle.sniperChoice': 'Elige el objetivo del francotirador (A14.2)',
  'screen.decisionTitle.tpbf': 'TPBF obligatorio (A8.312)',
  'screen.decisionTitle.blaze': 'Incendio: ¿salir o quedarse?',
  'screen.decisionTitle.volBreak': 'Rout Phase: ¿desmoralizarse voluntariamente? (A10.41)',
  'screen.decisionTitle.scatterPlan': 'Pilas y hexágonos de reunión',
  'screen.decisionTitle.scatterRoll': 'Dispersar el siguiente grupo',
  'screen.decisionTitle.entryGroups': 'Grupos de entrada (secreto)',
  'screen.decisionTitle.entryTurns': 'Turnos de entrada (secreto)',
  'screen.decisionTitle.secretLength': 'Duración de la partida (secreta)',
  'screen.decisionTitle.entryStretch': 'Por dónde entra la fuerza',
  'screen.decisionTitle.ccHex': 'Orden del combate cuerpo a cuerpo',
  'screen.decisionTitle.obaCancel': '¿Cancelar la misión de fuego?',
  'screen.decisionTitle.obaPreReg': 'Hexágonos prerregistrados',
  'screen.decisionTitle.creepRecord': 'Registro de la barrera móvil',
  'screen.decisionTitle.creepCorrect': 'Corrección de la barrera móvil',
  'screen.decisionTitle.planeMistake': 'Ataque erróneo',
  'screen.decisionTitle.acq': 'Objetivo adquirido',
  'screen.decisionTitle.ccAnnounce': 'Anunciar retiradas del combate cuerpo a cuerpo',
  'screen.decisionTitle.ccWithdraw': 'Retirarse del combate cuerpo a cuerpo',
  'screen.decisionTitle.ccArrange': 'Disponer leaders para el combate cuerpo a cuerpo',
  'screen.decisionTitle.ccDeclare': 'Declarar el combate cuerpo a cuerpo',
  'screen.decisionTitle.surrender': 'Rendición: hacer prisioneros o negarse (A20.21, A20.3)',
  'screen.decisionTitle.multipleHit': 'Impactos múltiples: ¿qué DR de efectos? (C3.8)',
  'screen.decisionTitle.gunDuel': '¿Duelo de cañones? (C2.2401)',
  'screen.decisionTitle.hobHarden': 'Heat of Battle: ¿Battle Hardening o negarse? (A15.3)',
  'screen.decisionTitle.integrity': 'Battlefield Integrity: ¿intentar recuperar ELR? (A16.3)',
  'screen.decisionTitle.berserkKeep': 'Berserk: ¿qué SW conserva? (A15.431)',
  'screen.decisionTitle.capture': 'Captura: entrega una unidad (A20.22)',
  'screen.decisionTitle.escape': 'Fuga: los prisioneros lo intentan (A20.55)',
  'screen.decisionTitle.guard': 'Prisioneros: ¿qué unidad los custodia? (A20.5)',
  'screen.decisionTitle.rearm': '¿Rearmarse como qué ficha? (A20.551)',
  'screen.log.title': 'Registro',
  'screen.reinf.title': 'Refuerzos',
  'screen.reinf.drOnTurn': '{dr} en el turno {turn}',
  'screen.reinf.bySsrHint': 'Solo entra cuando su regla especial lo trae (ver el briefing)',
  'screen.reinf.orderHint': '{rule}: el dr de orden de entrada decide el turno',
  'screen.reinf.chartDrHint': 'Entra con un dr ≤ {chart}',
  'screen.reinf.timesHint':
    'Desde el turno {from}: entra con un dr < {times} × el número del turno actual, tirado en la Rally Phase de su bando',
  'screen.reinf.turnHint': 'Desde el turno {from}: entra con un dr < el número del turno actual',
  'screen.reinf.afterFireHint':
    '{rule}: entra en el turno siguiente al primer ataque de fuego de {side}',
  'screen.reinf.turnDr': 'dr T{turn}',
  'screen.reinf.fromDr': 'dr T{from}+',
  'screen.reinf.afterFire': 'tras fuego',
  'screen.reinf.turn': 'T{turn}',
  'screen.reinf.dr': 'dr',
  'screen.reinf.anyEdge': 'cualquier borde',
  'screen.reinf.edge': 'borde {edge}',
  'screen.reinf.setup': 'despliegue',
  'screen.reinf.enter': 'entrada',
  'screen.reinf.secretHint': 'Su turno y borde de entrada son secretos (SSR)',
  'screen.reinf.secretTurn': {
    one: '{count} unidad que entra en un turno secreto',
    other: '{count} unidades que entran en un turno secreto',
  },
  'screen.reinf.secretTurnPlace': {
    one: '{count} unidad que entra en un turno y lugar secretos',
    other: '{count} unidades que entran en un turno y lugar secretos',
  },
  'screen.reinf.chartHint':
    '{rule}: una tirada de {chart} cuando el bando {side} haya desplegado decide cuántas',
  'screen.reinf.chartHintAny':
    '{rule}: una tirada en tabla cuando el bando {side} haya desplegado decide cuántas',
  'screen.reinf.chart': 'tabla',
  'screen.reinf.variableHint': '{rule}: un dr antes de la Rally Phase decide cuántas ({chart})',
  'screen.setupRules.within': 'A {range} hexágonos o menos de {hex}: {counts}',
  'screen.setupRules.stackingAsl':
    'Apilamiento: 3 equivalentes de Squad (cinco SMC = un HS) y 4 SMC por Location; ninguna puede desplegarse sobreapilada, en juego se permite más con penalizaciones (ASLRB A2.9, A5)',
  'screen.setupRules.stacking': 'Apilamiento: 3 equivalentes de Squad y 4 leaders por hexágono',
  'screen.banzaiWheel.charge': 'Carga Banzai ({leader})',
  'screen.banzaiWheel.chargeHint':
    'Dirigir una cadena de unidades adyacentes en Good Order contra un enemigo a 8 hexágonos o menos en LOS: 8 MF, +1 de moral, sin pins, un hexágono por impulso, directo al objetivo (SK4 8.1.8.6)',
} satisfies TranslationOf<typeof english>;
