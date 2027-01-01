import type { TranslationOf } from '..';
import type { game as english } from '../en/game';

/** The Spanish text of src/game: ASL's terms of art and abbreviations stay in English. */
export const game = {
  'game.appear.appearsOn': 'aparece en {hexes}',
  'game.routWait.stillRoutingIn':
    '{who} en {hex} sigue huyendo: {where} antes de que otra unidad pueda huir',
  'game.routWait.stillRouting': '{who} sigue huyendo: {where} antes de que otra unidad pueda huir',
  'game.routWait.goOnInto': 'debe seguir hasta {hexes} (FIN DE LA HUIDA)',
  'game.routWait.endFirst': 'primero debe terminar su huida',
  'game.routWait.goOnAway': 'debe seguir alejándose del enemigo',
  'game.setupReserve.noCarrier':
    'Coloca cada arma de apoyo, o deja en reserva una unidad que pueda llevarla.',
  'game.fieldOfFireDialog.title': 'Elegir campo de tiro',
  'game.fieldOfFireDialog.kicker': 'Antes de tirar · A9.21',
  'game.fieldOfFireDialog.intro':
    'El objetivo está en más de un arco cubierto. Elige el arco que cada arma conservará para sus disparos posteriores en esta fase.',
  'game.fieldOfFireDialog.weaponIn': '{weapon} en {hex}',
  'game.fieldOfFireDialog.arc': 'Arco por {hexes} (incluidas ambas filas de hexágonos límite)',
  'game.fieldOfFireDialog.fire': 'Disparar',
  'game.fieldOfFireDialog.cancel': 'Cancelar disparo',
  'game.gameOver.concede': 'Los {side} se rinden',
  'game.gameOver.noUnitsLeft': 'A los {side} no les quedan unidades',
  'game.gameOver.nothingLeft': 'Nada de lo que queda en el mapa puede cambiar el resultado',
  'game.gameOver.endedAfterTurn': 'La partida terminó tras el turno {turn}',
  'game.gameOver.suddenDeath': 'Victoria inmediata en el turno {turn}, {phase}',
  'game.hipEntries.comeOut': 'Salir bajo un "?"',
  'game.hipEntries.comeOutGround': 'Salir bajo un "?" (nivel del suelo)',
  'game.hipEntries.comeOutLevel': 'Salir bajo un "?" ({level})',
  'game.hipEntries.hint':
    'Gratis y sin actividad: tus unidades ocultas aquí se colocan bajo un "?", sin mostrar nada más; el "?" se mantiene hasta que una causa de la tabla de ocultación lo haga perder (ASLRB A12.31, A12.14)',
  'game.hipEntries.windowFirst':
    'Responde primero a la ventana "?" abierta: sus opciones sacan a tus unidades ocultas donde corresponda (ASLRB A12.32)',
  'game.targetDrm.ownDrm': '{unit}: {modifiers} (DRM {drm} contra ella)',
  'game.targetDrm.range': '{lo} a {hi}',
  'game.smoke.driftingWp': 'WP a la deriva (+1)',
  'game.smoke.dispersedWp': 'WP dispersado (+1)',
  'game.smoke.wp': 'WP (+2)',
  'game.smoke.driftingFromCounter': 'Smoke a la deriva de una ficha SMOKE (+2)',
  'game.smoke.driftingFromBlaze': 'Smoke a la deriva de un incendio (+2)',
  'game.smoke.dispersedSmoke': 'Smoke dispersado (+2)',
  'game.smoke.smoke': 'Smoke (+3)',
  'game.smoke.smokeGrenade': 'Granada de humo (+2)',
  'game.smoke.smokeGrenadeOnLevel': 'Granada de humo (+2) en el nivel {level}',
  'game.smoke.wpGrenade': 'Granada WP (+1, cuatro niveles)',
  'game.smoke.wpGrenadeOnLevel': 'Granada WP (+1, cuatro niveles) en el nivel {level}',
  'game.vehicleEntries.withoutFiring': '{what} sin disparar (termina su fuego)…',
  'game.vehicleEntries.endsItsFire': '{what} (termina su fuego)…',
  'game.vehicleEntries.smokeDispenserMphOnly':
    'Solo en la Movement Phase ({rule}): en la tuya mientras el AFV se mueve (1 MP), o en la del enemigo tras un movimiento en su LOS, como Defensive First Fire; nunca una vez que el AFV ha disparado en ese turno de jugador',
  'game.vehicleEntries.turnHint':
    'Girar sin MP al final de la fase, en lugar de disparar ({rule}); {after}',
  'game.vehicleEntries.turnAndFire':
    'Para girar y disparar, elige "{entry}" y haz clic en el objetivo fuera del arco: el disparo gira primero (DRM To Hit adicional por el cambio, SK4 3.2.4).',
  'game.vehicleEntries.turnAndFireFull':
    'Para girar y disparar, elige "{entry}" y haz clic en el objetivo fuera del arco: el disparo gira primero (DRM To Hit del caso A por el cambio, ASLRB C5.1).',
  'game.pillboxRout.chipEnd': 'FIN DE HUIDA +{mf} MF',
  'game.pillboxRout.chipMf': '+{mf} MF',
  'game.pillboxRout.chipBarred': 'HUIDA VEDADA',
  'game.pillboxRout.farEnd': 'Búnker: un FIN DE HUIDA, +{mf} MF para entrar (ASLRB B30.5, B30.41)',
  'game.pillboxRout.barred': 'Búnker vedado: {why}',
  'game.pillboxRout.nearEnd': 'Búnker: un FIN DE HUIDA: +{mf} MF (ASLRB B30.5, B30.41)',
  'game.pillboxRout.nearEndOneExpenditure':
    'Búnker: un FIN DE HUIDA: +{mf} MF, entrando con el hexágono en un solo gasto: aquí no hay Interdiction (ASLRB B30.5, B30.41)',
  'game.pillboxRout.near': 'Búnker: +{mf} MF (ASLRB B30.5, B30.41)',
  'game.pillboxRout.nearOneExpenditure':
    'Búnker: +{mf} MF, entrando con el hexágono en un solo gasto: aquí no hay Interdiction (ASLRB B30.5, B30.41)',
  'game.sprayingFire.label': 'Barrer {target} y {spray}',
  'game.sprayingFire.labelWho': 'Barrer {target} y {spray}: {who}',
  'game.sprayingFire.hint':
    'Un solo DR original ataca ambas Locations: cada una a la mitad de FP (siempre Area Fire), con su propio alcance, TEM y Hindrance; avería, ROF y marcadores de fuego una sola vez (ASLRB A9.5, A7.34)',
  'game.sprayingFire.none':
    'Ninguna Location junto al objetivo puede barrerse con esta arma (ASLRB A9.5)',
  'game.sprayingFire.log': '(Spraying Fire sobre {first} y {second})',
  'game.dmChoice.keep': 'Mantener DM',
  'game.dmChoice.keepOverstacked': 'Mantener DM (sobreapilada, A10.62)',
  'game.dmChoice.keepHint':
    'Su DM se retira al final de la Rally Phase. Mantenlo para que la unidad aún pueda huir en la Rout Phase de este turno (su próximo reagrupamiento será entonces a +4)',
  'game.dmChoice.remove': 'Quitar DM',
  'game.dmChoice.removeOverstacked': 'Quitar DM (sobreapilada: puede mantenerlo, A10.62)',
  'game.dmChoice.removeOverstackedHint':
    'Sobreapilada en un bosque o un edificio, la unidad puede mantener allí su DM (ASLRB A10.62): lo mantiene salvo que lo quites. Con DM puede huir en la Rout Phase de este turno, pero su próximo intento de reagrupamiento será a +4. Si lo quitas, desaparece al final de la Rally Phase',
  'game.dmChoice.removeHint':
    'La unidad mantiene su DM salvo que lo quites ({rule}): con DM puede huir en la Rout Phase de este turno, pero su próximo intento de reagrupamiento será a +4. Si lo quitas, desaparece al final de la Rally Phase',
  'game.logText.coloredDie': 'dado de color: {value}',
  'game.logText.coloredDieKeepsRof': 'dado de color: {value}: mantiene el ROF',
  'game.logText.whiteDie': 'dado blanco: {value}',
  'game.logText.whiteDieKeepsRof': 'dado blanco: {value}: mantiene el ROF',
  'game.logText.keepsRof': 'mantiene el ROF',
  'game.logText.wordsColoredDr': 'dr de color',
  'game.logText.wordsDr': 'dr blanco|dr|tercer dado',
  'game.logText.wordsColored': 'dado de color',
  'game.logText.wordsWhite': 'dado blanco',
  'game.logText.wordsKeepsRof': 'mantiene el ROF (',
  'game.cz58Move.movesAs': 'Mover como …',
  'game.cz58Move.noType': 'No hay tipo de vehículo que imitar',
  'game.cz58Move.movesAsType': 'Mover como un {type} · {mp} MP',
  'game.cz58Move.movesAsHint':
    'La pila de señuelos avanza como un {type}: sus MP, costes de terreno y arco cubierto; el enemigo ve los MP que gasta, nunca el tipo (ASLRB A12.11, A12.16). Luego haz clic en un hexágono verde de delante, o gira primero',
  'game.cz58Move.mpSpent': 'MP gastados {spent}',
  'game.cz58Move.mfSpent': 'MF gastados {spent}',
  'game.cz58Move.mpLeft': 'MP {left}/{allowance}',
  'game.cz58Move.mfLeft': 'MF {left}/{allowance}',
  'game.cz58Move.mfEach': 'MF {left}',
  'game.gurkha.hth': 'Mano a mano (Gurkha)',
  'game.gurkha.hthHint':
    'Hacer este combate cuerpo a cuerpo mano a mano mientras dure su melé: los números de eliminación rojos para ambos bandos, -1 a cada ataque de un Gurkha armado y no pinned contra infantería; nunca por o contra un vehículo o el ocupante de un búnker (ASLRB A25.43, J2.31)',
  'game.gurkha.card':
    'Gurkha: Commando (ELR 5), sigiloso salvo si está descuidado; CC mano a mano a su elección; nunca desorganizado ni se rinde en la RtPh (ASLRB A25.43)',
  'game.gurkha.cardGreen':
    'Gurkha: sigiloso salvo si está descuidado; CC mano a mano a su elección; nunca desorganizado ni se rinde en la RtPh (ASLRB A25.43)',
  'game.gurkha.anzacGreen': 'ANZAC: novato, así que no es sigiloso (ASLRB A25.44)',
  'game.gurkha.anzac': 'ANZAC: sigiloso mientras esté en Good Order (ASLRB A25.44)',
  'game.gurkha.italian':
    'Italiano no de élite: siempre descuidado; capturarlo no da +1, y como prisionero nunca escapa (ASLRB A25.63, A25.64)',
  'game.gurkha.vsItalians':
    'Frente a un OB totalmente italiano: moral desmoralizada +1 (ASLRB A25.9)',
  'game.gurkha.vsItaliansMorale':
    'Frente a un OB totalmente italiano: moral desmoralizada {morale}, uno más que el {printed} impreso (ASLRB A25.9)',
  'game.nationality.ewdInOthers':
    'Doctrina de principios de guerra: en cuanto la infantería se mueva, el {afv} en {hex} y {others} AFV más no podrán moverse en esta MPh; mueve primero los AFV (ASLRB A25.212)',
  'game.nationality.ewdIn':
    'Doctrina de principios de guerra: en cuanto la infantería se mueva, el {afv} en {hex} no podrá moverse en esta MPh; mueve primero los AFV (ASLRB A25.212)',
  'game.nationality.ewdOthers':
    'Doctrina de principios de guerra: en cuanto la infantería se mueva, el {afv} y {others} AFV más no podrán moverse en esta MPh; mueve primero los AFV (ASLRB A25.212)',
  'game.nationality.ewd':
    'Doctrina de principios de guerra: en cuanto la infantería se mueva, el {afv} no podrá moverse en esta MPh; mueve primero los AFV (ASLRB A25.212)',
  'game.nationality.ssVsRussians':
    'SS frente a rusos: solo desmoralizado, nunca desorganizado; nunca se rinde (ASLRB A25.11)',
  'game.nationality.ssAssaultFire': 'Assault Fire: SS en 1944-45 (ASLRB A25.11)',
  'game.nationality.lateWarSs':
    'SS de finales de guerra: moral no subrayada, sustituido al fallar el ELR (ASLRB A25.111)',
  'game.nationality.assaultEngineer':
    'Zapador de asalto: élite; su exponente de SMOKE no puede aumentarse (ASLRB A25.01)',
  'game.nationality.volksgrenadier': 'Volksgrenadier: Fanatic por Battle Hardening (ASLRB A25.13)',
  'game.nationality.formation': '{formation}: Depletion Numbers +1 (ASLRB A25.11, A25.2)',
  'game.nationality.eliteFormation':
    'Formación de élite: Depletion Numbers +1 (ASLRB A25.11, A25.2)',
  'game.victory.controlled': 'Controlado por: {side} (A26.1)',
  'game.victory.controlledApart':
    'Controlado por: {side}; su nivel del suelo por {ground} (A26.11)',
  'game.victory.nobody': 'nadie',
  'game.nationality.bySsr': 'Por SSR: {status}',
  'game.nationality.ssrElrUnderscored':
    'Moral subrayada, pero su ELR lo fija una SSR: se sustituye normalmente, no por dos HS (ASLRB A19.132)',
  'game.nationality.elrOwn': 'ELR {own}, propio: el del bando es {side}',
  'game.nationality.elrOwnRefs': 'ELR {own}, propio: el del bando es {side} (ASLRB {refs})',
  'game.opportunityFire.unit': 'Fuego de oportunidad (A7.25): {unit}',
  'game.opportunityFire.unitNth': 'Fuego de oportunidad (A7.25): {unit} ({nth} de {count})',
  'game.opportunityFire.all': 'Fuego de oportunidad (A7.25): todas las que puedan aquí',
  'game.opportunityFire.group': 'Fuego de oportunidad…',
  'game.opportunityFire.groupHint':
    'Designa tiradores de oportunidad en la PFPh: ni Prep Fire ni movimiento ahora; FP completo en la AFPh (ASLRB A7.25)',
  'game.opportunityFire.subUnitNth': '{unit} ({nth} de {count})',
  'game.opportunityFire.subAll': 'Todas las que puedan aquí',
  'game.opportunityFire.hint':
    'Colócala bajo la ficha de Bounding Fire con sus armas: ni Prep Fire ni movimiento ahora; en la AFPh dispara con FP completo, conserva su ROF múltiple y puede usar Intensive Fire (ASLRB A7.25)',
  'game.opportunityFire.hintWeapons':
    'Colócala bajo la ficha de Bounding Fire con sus armas: ni Prep Fire ni movimiento ahora; en la AFPh dispara con FP completo, conserva su ROF múltiple y puede usar Intensive Fire (ASLRB A7.25). Con ella: {weapons}',
  'game.opportunityFire.designated':
    '{units}: fuego de oportunidad designado; ni Prep Fire ni movimiento; FP completo en la AFPh (ASLRB A7.25)',
  'game.integrity.tipTally': {
    one: 'Battlefield Integrity de {side} (ASLRB A16): recuento de bajas de {tally} BPV sobre una base de Integrity de {base}; {count} pérdida previa de base de Integrity.',
    other:
      'Battlefield Integrity de {side} (ASLRB A16): recuento de bajas de {tally} BPV sobre una base de Integrity de {base}; {count} pérdidas previas de base de Integrity.',
  },
  'game.integrity.tipCheck':
    'Cuando el recuento alcanza la base, el bando {side} hace el chequeo de inmediato; un DR final ≥ 12 reduce su ELR en uno (A16.2, A16.21).',
  'game.integrity.tipNext': 'Próximo chequeo: {cases} (neto {net}).',
  'game.integrity.tipLost':
    'ELR perdido en chequeos de Integrity: {groups}; se recupera un nivel con un DR final de recuperación ≤ 2 (A16.3).',
  'game.integrity.lostGroup': '{group} {lost} (ahora {elr})',
  'game.integrity.lostUnderlined': 'moral subrayada {lost} (ahora {elr})',
  'game.integrity.cellLosses': {
    one: '{tally}/{base} · {count} pérdida',
    other: '{tally}/{base} · {count} pérdidas',
  },
  'game.integrity.reinforcements':
    'Han llegado tus refuerzos: puedes intentar una vez en este turno de jugador recuperar ELR (A16.3).',
  'game.integrity.reinforcementsRaise':
    'Han llegado tus refuerzos y elevan la base de Integrity en {added}, hasta {base} (A16.12): puedes intentar una vez en este turno de jugador recuperar ELR (A16.3).',
  'game.integrity.hardened':
    'Uno de tus leaders acaba de recibir Battle Hardening: puedes intentar de inmediato recuperar ELR (A16.3).',
  'game.integrity.success':
    'Un DR final ≤ 2 (un DR de {dr} o menos) recupera un nivel, ELR {elr} → {next}, y elimina el DRM de +{losses} por pérdidas de base de Integrity.',
  'game.integrity.successNoLoss':
    'No se ha perdido ELR: un éxito (DR final ≤ 2, un DR de {dr} o menos) solo elimina el DRM de +{losses} por pérdidas de base de Integrity (A16.3).',
  'game.integrity.regainTitle': '¿Intentar recuperar ELR?',
  'game.integrity.drm': 'DRM (solo se aplican los negativos): {cases}.',
  'game.integrity.drmNone': 'DRM: ninguno (solo se aplican los DRM negativos).',
  'game.integrity.once': 'Esta oportunidad no puede guardarse para más tarde (A16.3).',
  'game.routDesignation.groundMf': '{mf} MF',
  'game.routDesignation.levelMf': 'nivel {level} · {mf} MF',
  'game.routDesignation.badge': 'fin de huida · {parts}',
  'game.routDesignation.toward': 'Huir hacia {to} · {mf} MF (A10.51)',
  'game.routDesignation.towardHint':
    'Designa {to} como su destino: la unidad debe intentar alcanzarlo en esta Rout Phase (ASLRB A10.51)',
  'game.routDesignation.towardRefused': 'Huir hacia {to} (A10.51)',
  'game.routDesignation.previewVia':
    'Huida hacia {to}: {mf} MF por {via}; sin Interdiction en el camino. Haz clic para designarlo (ASLRB A10.51).',
  'game.routDesignation.previewViaInterdiction':
    'Huida hacia {to}: {mf} MF por {via}; podría haber Interdiction en {hexes}. Haz clic para designarlo (ASLRB A10.51).',
  'game.routDesignation.previewInterdiction':
    'Huida hacia {to}: {mf} MF; podría haber Interdiction en {hexes}. Haz clic para designarlo (ASLRB A10.51).',
  'game.routDesignation.preview':
    'Huida hacia {to}: {mf} MF; sin Interdiction en el camino. Haz clic para designarlo (ASLRB A10.51).',
  'game.deployEntries.deploy': 'Desplegar {squad}',
  'game.deployEntries.deployInto': 'Desplegar {squad} en dos {hs}',
  'game.deployEntries.deployBy': 'Desplegar {squad} ({director})',
  'game.deployEntries.deployIntoBy': 'Desplegar {squad} en dos {hs} ({director})',
  'game.deployEntries.director': '{leader} ({drm}): NTC ≤ {ntc}',
  'game.deployEntries.directorKeepFirst':
    '{leader} ({drm}): NTC ≤ {ntc} · esta ficha conserva la detonación de la DC colocada',
  'game.deployEntries.directorKeepSecond':
    '{leader} ({drm}): NTC ≤ {ntc} · el nuevo HS conserva la detonación de la DC colocada',
  'game.deployEntries.directedBy': 'Dirigido por {director}',
  'game.deployEntries.hint':
    'NTC: DR {drm} ≤ moral {morale}. Se supere o no, el squad y el {leader} no realizan ninguna otra acción en esta RPh (ASLRB A1.31)',
  'game.deployEntries.hintKeepFirst':
    'NTC: DR {drm} ≤ moral {morale}. Se supere o no, el squad y el {leader} no realizan ninguna otra acción en esta RPh (ASLRB A1.31); el squad detona una DC colocada, y el HS de esta ficha conserva esa capacidad, el otro no (Q&A de ASLRB A23.7)',
  'game.deployEntries.hintKeepSecond':
    'NTC: DR {drm} ≤ moral {morale}. Se supere o no, el squad y el {leader} no realizan ninguna otra acción en esta RPh (ASLRB A1.31); el squad detona una DC colocada, y el nuevo HS conserva esa capacidad, el otro no (Q&A de ASLRB A23.7)',
  'game.deployEntries.noLeader': 'No hace falta leader (desarmado): NTC ≤ {ntc}',
  'game.deployEntries.spotterKeepSecond':
    '{option}, el nuevo HS conserva la designación de Spotter',
  'game.deployEntries.noLeaderKeepFirst':
    'No hace falta leader (desarmado): NTC ≤ {ntc} · esta ficha conserva la detonación de la DC colocada',
  'game.deployEntries.noLeaderKeepSecond':
    'No hace falta leader (desarmado): NTC ≤ {ntc} · el nuevo HS conserva la detonación de la DC colocada',
  'game.deployEntries.noLeaderHint':
    'NTC: DR ≤ moral {morale}, sin leader que lo modifique. Se supere o no, el squad no realiza ninguna otra acción en esta RPh (ASLRB A1.31 EXC, A20.5)',
  'game.deployEntries.noLeaderHintKeepFirst':
    'NTC: DR ≤ moral {morale}, sin leader que lo modifique. Se supere o no, el squad no realiza ninguna otra acción en esta RPh (ASLRB A1.31 EXC, A20.5); el squad detona una DC colocada, y el HS de esta ficha conserva esa capacidad, el otro no (Q&A de ASLRB A23.7)',
  'game.deployEntries.noLeaderHintKeepSecond':
    'NTC: DR ≤ moral {morale}, sin leader que lo modifique. Se supere o no, el squad no realiza ninguna otra acción en esta RPh (ASLRB A1.31 EXC, A20.5); el squad detona una DC colocada, y el nuevo HS conserva esa capacidad, el otro no (Q&A de ASLRB A23.7)',
  'game.deployEntries.guard': 'Guardia: automático, sin leader ni NTC',
  'game.deployEntries.guardHint':
    'Un squad de guardia no desmoralizado se despliega en HS en cualquier momento sin leader ni NTC; los prisioneros se quedan sobre el primer HS mientras tenga espacio (ASLRB A20.5, A1.31 EXC)',
  'game.deployEntries.unarmedSquad': 'Squad desarmado',
  'game.deployEntries.unarmedHs': 'HS desarmado',
  'game.deployEntries.pickLeader':
    'Elige el leader que dirige el NTC, o ninguno cuando no haga falta (ASLRB A1.31)',
  'game.deployEntries.notNow': 'Ahora no',
  'game.deployEntries.recombine': 'Recombinar {a} + {b}',
  'game.deployEntries.recombineInto': 'Recombinar {a} + {b} en un {squad}',
  'game.deployEntries.recombinePermits': 'Recombinar {a} + {b} (lo permite {leader})',
  'game.deployEntries.recombineIntoPermits':
    'Recombinar {a} + {b} en un {squad} (lo permite {leader})',
  'game.deployEntries.permits': 'Lo permite {leader}',
  'game.deployEntries.recombineNoLeader': 'Recombinar {a} + {b} (no hace falta leader)',
  'game.deployEntries.recombineIntoNoLeader':
    'Recombinar {a} + {b} en un {squad} (no hace falta leader)',
  'game.deployEntries.noLeaderNeeded': 'No hace falta leader',
  'game.deployEntries.recombineNoLeaderHint':
    'Su única acción en esta RPh; no hace falta leader para dos Half-Squads desarmados o dos guardias (ASLRB A1.32 EXC). Sin bajas.',
  'game.deployEntries.recombineHint':
    'Su única acción en esta RPh; el {leader} no puede hacer nada más en esta RPh salvo permitir otras recombinaciones aquí (ASLRB A1.32). Sin bajas.',
  'game.ftTarget.concealed': 'Lanzallamas contra el "?" de 5/8" (un AFV, si lo hay)',
  'game.ftTarget.concealedHint':
    'Predesigna el AFV oculto que puede haber debajo: un DR de To Kill con +2 del caso K. Un vehículo allí pierde su "?" y recibe el ataque; una pila de señuelos se retira; cualquier otra cosa queda ilesa y el FT se gasta (Q&A de A22.34; ASLRB C7.344)',
  'game.ftTarget.hidden': 'Lanzallamas contra un vehículo escondido (si lo hay)',
  'game.ftTarget.hiddenHint':
    'Usa el FT; si no hay ningún vehículo escondido allí, el ataque se pierde. Se hace igualmente un DR de To Kill con +2 del caso K; un vehículo escondido solo se revela si resulta afectado (Q&A de A22.34; ASLRB C7.344)',
  'game.ftTarget.longRange': '½ a largo alcance',
  'game.ftTarget.ce': '+1 CE',
  'game.ftTarget.openTopped': '+2 descubierto',
  'game.ftTarget.ownHexRear': 'desde su propio hexágono, impacto trasero, ASLRB D3.2',
  'game.ftTarget.afvHint':
    'Predesigna el AFV: TK {tk}. Un DR de To Kill en la tabla de HE y llamas, sin tener en cuenta el blindaje; DRM +2 oculto, cada Hindrance, +2 en movimiento (ASLRB C7.344, C.8); con el TK# final o menos queda destruido (C7.5), si no, una crew CE recibe un ataque colateral (A22.34)',
  'game.ftTarget.afvHintFinal':
    'Predesigna el AFV: {final} (TK {tk}, +1 contra la parte trasera; ASLRB C7.344, C7.21). Un DR de To Kill en la tabla de HE y llamas, sin tener en cuenta el blindaje; DRM +2 oculto, cada Hindrance, +2 en movimiento (ASLRB C7.344, C.8); con el TK# final o menos queda destruido (C7.5), si no, una crew CE recibe un ataque colateral (A22.34)',
  'game.ftTarget.afvHintFinalMods':
    'Predesigna el AFV: {final} (TK {tk}, {mods}, +1 contra la parte trasera; ASLRB C7.344, C7.21). Un DR de To Kill en la tabla de HE y llamas, sin tener en cuenta el blindaje; DRM +2 oculto, cada Hindrance, +2 en movimiento (ASLRB C7.344, C.8); con el TK# final o menos queda destruido (C7.5), si no, una crew CE recibe un ataque colateral (A22.34)',
  'game.overstacking.hexLevel': '{hex} nivel {level}',
  'game.overstacking.badge': 'SOBREAPILADO +{n}',
  'game.overstacking.badgeLevel': 'SOBREAPILADO +{n} nivel {level}',
  'game.overstacking.squadEquivalents': {
    one: '{count} equivalente de squad',
    other: '{count} equivalentes de squad',
  },
  'game.overstacking.vehicles': { one: '{count} vehículo', other: '{count} vehículos' },
  'game.overstacking.hintPersonnel':
    '{where} está sobreapilado en {personnel}: +{n} a cada ataque desde allí (A5.12), -{drm} a los ataques contra su personal (A5.131; en la MPh solo contra las unidades que se mueven, A5.13)',
  'game.overstacking.hintVehicles':
    '{where} está sobreapilado en {vehicles}: +{n} a cada ataque desde allí (A5.12); un disparo de Vehicle Target Type que falle por poco puede impactar a otro vehículo allí (A5.132)',
  'game.overstacking.hintBoth':
    '{where} está sobreapilado en {personnel} y {vehicles}: +{n} a cada ataque desde allí (A5.12), -{drm} a los ataques contra su personal (A5.131; en la MPh solo contra las unidades que se mueven, A5.13); un disparo de Vehicle Target Type que falle por poco puede impactar a otro vehículo allí (A5.132)',
  'game.overstacking.stepMp': '{cost} MP (+{mf} por sobreapilamiento, A5.11)',
  'game.overstacking.stepMf': '{cost} MF (+{mf} por sobreapilamiento, A5.11)',
  'game.overstacking.overstacks':
    'Sobreapila {hex} en {n}: +{n} a sus ataques, -{n} a los ataques contra él (A5.12, A5.131)',
  'game.overstacking.enterMp': '{hex} está sobreapilado de personal: +{mf} MP para entrar (A5.11)',
  'game.overstacking.enterMf': '{hex} está sobreapilado de personal: +{mf} MF para entrar (A5.11)',
  'game.overstacking.advance': '{cost} MF (+{extra} por sobreapilamiento, A5.11)',
  'game.overstacking.advanceCx': {
    one: '{cost} MF: el {who} pasa a CX (A4.72)',
    other: '{cost} MF: los {who} pasan a CX (A4.72)',
  },
  'game.overstacking.advanceCxExtra': {
    one: '{cost} MF (+{extra} por sobreapilamiento, A5.11): el {who} pasa a CX (A4.72)',
    other: '{cost} MF (+{extra} por sobreapilamiento, A5.11): los {who} pasan a CX (A4.72)',
  },
  'game.overstacking.strayHit':
    'Falló contra el {target} por {by} (< {vehicles} vehículos en el hexágono): dr {dr} de sobreapilamiento < {vehicles} impacta al {hit} (A5.132)',
  'game.overstacking.strayMiss':
    'Falló contra el {target} por {by} (< {vehicles} vehículos en el hexágono): dr {dr} de sobreapilamiento, ningún otro vehículo impactado (A5.132)',
  'game.charge.target': 'objetivo de carga',
  'game.charge.targetLevel': 'objetivo de carga · nivel {level}',
  'game.charge.hover':
    'Cargar contra este objetivo (A15.43): {hex}. Haz clic para cargar; después solo se iluminan los pasos hacia él.',
  'game.charge.hoverLevel':
    'Cargar contra este objetivo (A15.43): {hex} nivel {level}. Haz clic para cargar; después solo se iluminan los pasos hacia él.',
  'game.charge.keep': 'Conservar {kept}',
  'game.charge.keepNone': 'No conservar ningún SW',
  'game.charge.keepHint':
    'El {who} carga con {kept}: ningún SW de 1 PP por encima de su IPC (ASLRB A15.431)',
  'game.charge.keepHintAbandons':
    'El {who} carga con {kept} y abandona {abandoned} en su Location: ningún SW de 1 PP por encima de su IPC (ASLRB A15.431)',
  'game.charge.keepNoneHint':
    'El {who} carga sin SW: ningún SW de 1 PP por encima de su IPC (ASLRB A15.431)',
  'game.charge.keepNoneHintAbandons':
    'El {who} carga sin SW y abandona {abandoned} en su Location: ningún SW de 1 PP por encima de su IPC (ASLRB A15.431)',
  'game.charge.keepMark': '¿qué SW conserva? · rueda',
  'game.charge.harden': 'Battle Hardening en lugar de cargar (A15.45, A15.44)',
  'game.charge.hardenHint': {
    one: 'No hay ruta hacia ninguna unidad enemiga conocida en su LOS: {units} deja de estar Berserk y recibe Battle Hardening en su lugar (ASLRB A15.45, A15.44)',
    other:
      'No hay ruta hacia ninguna unidad enemiga conocida en su LOS: {units} dejan de estar Berserk y reciben Battle Hardening en su lugar (ASLRB A15.45, A15.44)',
  },
  'game.counterNotes.elite': 'Élite',
  'game.counterNotes.firstLine': 'Primera línea',
  'game.counterNotes.secondLine': 'Segunda línea',
  'game.counterNotes.green': 'Novata',
  'game.counterNotes.conscript': 'Recluta',
  'game.counterNotes.ammoHe': 'HE limitado',
  'game.counterNotes.ammoAp': 'AP limitado',
  'game.counterNotes.ammoHeat': 'HEAT',
  'game.counterNotes.ammoApcr': 'APCR',
  'game.counterNotes.ammoApds': 'APDS',
  'game.counterNotes.ammoSmoke': 'Smoke',
  'game.counterNotes.ammoWp': 'WP',
  'game.counterNotes.jan': 'ene.',
  'game.counterNotes.feb': 'feb.',
  'game.counterNotes.mar': 'mar.',
  'game.counterNotes.apr': 'abr.',
  'game.counterNotes.may': 'may.',
  'game.counterNotes.jun': 'jun.',
  'game.counterNotes.jul': 'jul.',
  'game.counterNotes.aug': 'ago.',
  'game.counterNotes.sep': 'sept.',
  'game.counterNotes.oct': 'oct.',
  'game.counterNotes.nov': 'nov.',
  'game.counterNotes.dec': 'dic.',
  'game.counterNotes.depletionFrom': '{n} desde {year}',
  'game.counterNotes.depletionFromMonth': '{n} desde {month} {year}',
  'game.counterNotes.specialAmmo': '{ammo}, Depletion Number {steps}',
  'game.counterNotes.specialAmmoPto': '{ammo}, Depletion Number {steps} (solo Pacífico)',
  'game.counterNotes.specialAmmoEto': '{ammo}, Depletion Number {steps} (Europa)',
  'game.counterNotes.latwToHit': 'TH {th} a alcance 0–{max}',
  'game.counterNotes.repairOne': 'se repara con un dr de 1',
  'game.counterNotes.repair': 'se repara con un dr ≤ {repair}',
  'game.counterNotes.lightMortar': 'Mortero ligero de {caliber}mm',
  'game.counterNotes.rclSw':
    'Cañón sin retroceso de {caliber}mm: dispara en la tabla To Hit, uso no cualificado por un squad o Half-Squad, nunca por un SMC solo (ASLRB C12.1, C12.2)',
  'game.counterNotes.rclBackblast':
    'Backblast: nunca dispara desde un edificio, escombros, búnker, cueva o vehículo, ni (salvo el 57mm estadounidense) desde un atrincheramiento; las unidades amigas en su Location y en el hexágono de detrás quedan TI (ASLRB C12.23, C12.3)',
  'game.counterNotes.lightMortarBarrel': 'Mortero ligero de {caliber}mm ({barrel})',
  'game.counterNotes.rangeSpan': 'alcance {min}–{max}',
  'game.counterNotes.range': 'alcance {range}',
  'game.counterNotes.pp': '{pp} PP',
  'game.counterNotes.fp': '{fp} FP',
  'game.counterNotes.rof': 'ROF {rof}',
  'game.counterNotes.kneeMortarHe': 'HE a 1–2 hexágonos: ROF 1, sin Air Burst',
  'game.counterNotes.kneeMortarWp': 'WP solo a 1–5 hexágonos: ROF 1, dispersado, sin Air Burst',
  'game.counterNotes.kneeMortarSmoke': 'Smoke solo a 3–10 hexágonos',
  'game.counterNotes.breakdown': 'avería B{b}',
  'game.counterNotes.breakdownLowAmmo': 'avería B{b} (en círculo: munición escasa)',
  'game.counterNotes.removedOnRepair6': 'se retira con un dr de reparación de 6',
  'game.counterNotes.latwTable': 'Tabla To Hit {type} {table}',
  'game.counterNotes.latwInfantry':
    'un impacto contra infantería en un edificio, en la columna de {fp} FP',
  'game.counterNotes.latwX': 'X{x}: se retira con un DR de TH original ≥ {x}',
  'game.counterNotes.heatToKill': 'HEAT To Kill {tk}',
  'game.counterNotes.noBackblast':
    'Sin Backblast: dispara desde dentro de un edificio sin penalización',
  'game.counterNotes.backblast':
    'Backblast desde dentro de un edificio: +2 To Hit o un ataque de 1 FP contra el hexágono',
  'game.counterNotes.swX': 'X{x}: se retira al averiarse',
  'game.counterNotes.gun': 'Gun {type} de {caliber}mm',
  'game.counterNotes.gunBarrel': 'Gun {type} de {caliber}mm ({barrel})',
  'game.counterNotes.gunIfe': 'IFE {ife} FP (dispara en la IFT como una MG)',
  'game.counterNotes.noHe': 'sin HE (solo AP)',
  'game.counterNotes.noAp': 'sin AP',
  'game.counterNotes.noIntensive': 'sin Intensive Fire',
  'game.counterNotes.manhandling': 'Manhandling M{m}',
  'game.counterNotes.mount360': 'montaje de 360°',
  'game.counterNotes.nonTurreted': 'sin torreta',
  'game.counterNotes.qsu': 'Montaje rápido (QSU)',
  'game.counterNotes.limbered': 'no puede moverse (enganchado)',
  'game.counterNotes.gunSmall': 'objetivo pequeño',
  'game.counterNotes.gunLarge': 'objetivo grande',
  'game.counterNotes.gunshield': 'escudo',
  'game.counterNotes.unknown':
    'una pila enemiga oculta: sus fichas no pueden examinarse ({rule})',
  'game.counterNotes.morale': 'moral {morale}',
  'game.counterNotes.leadership': '{drm} DRM de liderazgo',
  'game.counterNotes.selfRallies': 'se reagrupa solo',
  'game.counterNotes.brokenMorale': 'moral desmoralizada {morale}',
  'game.counterNotes.elrReplacement': 'sustitución por ELR: {unit}',
  'game.counterNotes.moraleBroken': 'moral {morale} ({broken} desmoralizada)',
  'game.counterNotes.assaultFire': 'Assault Fire (FP subrayado)',
  'game.counterNotes.smokeExponent': 'Exponente de Smoke {smoke}',
  'game.counterNotes.selfRalliesBoxed': 'se reagrupa solo (moral recuadrada)',
  'game.counterNotes.elrExempt': 'no sujeto a sustitución por ELR (moral subrayada)',
  'game.counterNotes.reducesTo': 'se reduce a {unit}',
  'game.counterNotes.turretFast': 'Torreta rápida',
  'game.counterNotes.turretSlow': 'Torreta lenta',
  'game.counterNotes.turretRestricted': 'Torreta lenta restringida',
  'game.counterNotes.turretOneMan': 'Torreta unipersonal',
  'game.counterNotes.turretNone': 'sin torreta (MA en el casco)',
  'game.counterNotes.sizeVeryLarge': 'objetivo muy grande (-2 To Hit)',
  'game.counterNotes.sizeLarge': 'objetivo grande (-1 To Hit)',
  'game.counterNotes.sizeSmall': 'objetivo pequeño (+1 To Hit)',
  'game.counterNotes.sizeVerySmall': 'objetivo muy pequeño (+2 To Hit)',
  'game.counterNotes.groundPressureLow': 'baja presión sobre el suelo',
  'game.counterNotes.groundPressureHigh': 'alta presión sobre el suelo',
  'game.counterNotes.tracked': 'AFV totalmente oruga',
  'game.counterNotes.armoredCar': 'Vehículo blindado',
  'game.counterNotes.mp': '{mp} MP',
  'game.counterNotes.mpRed': '{mp} MP (rojo: DR de fiabilidad mecánica en cada arranque)',
  'game.counterNotes.mpRedStall':
    '{mp} MP (rojo: DR de fiabilidad mecánica en cada arranque, se cala con 11)',
  'game.counterNotes.armor': 'blindaje frontal {front} / lateral {side} / trasero {rear}',
  'game.counterNotes.armorTurret':
    'blindaje frontal {front} / lateral {side} / trasero {rear} (torreta {turretFront} / {turretSide} / {turretRear})',
  'game.counterNotes.mainArmament': 'Armamento principal {gun}',
  'game.counterNotes.mainArmamentRof': 'Armamento principal {gun}, ROF {rof}',
  'game.counterNotes.ife': 'IFE {ife} FP',
  'game.counterNotes.bmg': 'BMG {fp}',
  'game.counterNotes.bmgFixed': 'BMG {fp} (montaje fijo)',
  'game.counterNotes.cmg': 'CMG {fp}',
  'game.counterNotes.aamg': 'AAMG {fp}',
  'game.counterNotes.rmg': 'RMG {fp}',
  'game.counterNotes.rmgClock': 'RMG {fp} (a las {clock}:00 respecto al MA)',
  'game.counterNotes.machineGuns': 'ametralladoras {mgs}',
  'game.counterNotes.smokeDispenser': 'Lanzador de humo {dispenser}',
  'game.counterNotes.openTopped': 'Descubierto',
  'game.counterNotes.crewMorale': 'moral de la crew {morale}',
  'game.counterNotes.ce': 'CE +{drm} DRM',
  'game.ccWithdrawal.forced': 'Desmoralizado en melé: debe intentar retirarse (ASLRB A11.16)',
  'game.ccWithdrawal.keeps': 'conserva {sw}',
  'game.ccWithdrawal.keepsNone': 'no conserva ningún SW',
  'game.ccWithdrawal.infiltration':
    '{dr} original: infiltración (A11.22). Los {side} pueden retirar {units} de inmediato, antes de cualquier otro ataque: arrastra una a la zona de retirada y luego haz clic en su Location en el mapa; o quédate.',
  'game.ccWithdrawal.endOfCc': 'Fin del combate cuerpo a cuerpo: {parts}.',
  'game.ccWithdrawal.must':
    '{units} debe retirarse ahora (A11.2): haz clic en ella en la zona de retirada y luego en su Location en el mapa',
  'game.ccWithdrawal.mustBroken':
    '{units} debe retirarse ahora (A11.16): haz clic en ella en la zona de retirada y luego en su Location en el mapa',
  'game.ccWithdrawal.ambusher':
    'quien hizo la Ambush puede retirarse antes de la melé (A11.41): {units}',
  'game.ccWithdrawal.street':
    'las unidades en lucha callejera pueden volver a la Location de la que vinieron (A11.8): {units}',
  'game.ccWithdrawal.cx': 'CX',
  'game.ccWithdrawal.level': 'nivel {level}',
  'game.ccWithdrawal.levelCx': 'nivel {level} CX',
  'game.ccWithdrawal.markWithdraw': 'retirada',
  'game.ccWithdrawal.markWithdrawParts': 'retirada · {parts}',
  'game.ccWithdrawal.markReturn': 'regreso',
  'game.ccWithdrawal.markReturnParts': 'regreso · {parts}',
  'game.ccWithdrawal.hoverWithdraw': 'Retirar {who} aquí, {to}: {why}. Haz clic para retirarla.',
  'game.ccWithdrawal.hoverWithdrawCx':
    'Retirar {who} aquí, {to} (pasa a CX, A4.72): {why}. Haz clic para retirarla.',
  'game.ccWithdrawal.hoverReturn':
    'Devolver {who} aquí, {to}: de vuelta a la Location de la que vino (ASLRB A11.8). Haz clic para devolverla.',
  'game.ccWithdrawal.hoverReturnCx':
    'Devolver {who} aquí, {to} (pasa a CX, A4.72): de vuelta a la Location de la que vino (ASLRB A11.8). Haz clic para devolverla.',
  'game.ccWithdrawal.whyInfiltration': 'Infiltración (ASLRB A11.22)',
  'game.ccWithdrawal.whyAmbush': 'Retirada tras Ambush (ASLRB A11.41)',
  'game.ccWithdrawal.whyMelee': 'Retirada de la melé (ASLRB A11.2, A11.21)',
  'game.twins.with': '{unit} con {sw}',
  'game.twins.noSw': '{unit}, sin SW',
  'game.twins.withNth': '{unit} con {sw} ({nth})',
  'game.twins.nthOnly': '{unit} ({nth})',
  'game.twins.first': '1.º',
  'game.twins.second': '2.º',
  'game.twins.third': '3.º',
  'game.twins.nth': '{n}.º',
  'game.commissar.makeAgain': 'Volver al {was}',
  'game.commissar.makeAgainHint':
    'Conserva el leader {was}: se anula el cambio por el comisario político {now} (ASLRB A25.22)',
  'game.commissar.make': 'Nombrar comisario político {now}',
  'game.commissar.makeHint':
    'El {was} pasa a ser un comisario político {now} cuando confirmes el despliegue: chequea primero, +1 a la moral de la infantería que lo acompaña, ningún DRM de otro leader allí, la reagrupa sin DM y con sustitución si falla (ASLRB A25.22-A25.222)',
  'game.commissar.selfRally': 'Autorreagrupar {name} (obligatorio)',
  'game.commissar.selfRallyHint':
    'Un comisario político desmoralizado debe intentar siempre autorreagruparse, incluso con otro leader: se tira por él al final de tu RPh si no lo haces (ASLRB A25.221); sin inmunidad al DM ni sustitución en su propia tirada',
  'game.commissar.rallyAll': 'Reagrupar todas (comisario político {name})',
  'game.commissar.rallyAllHint': {
    one: 'Obligatorio: se tira al final de tu RPh si no lo haces. {count} unidad desmoralizada aquí, cada una con su propio DR, sin DM; la que falle se sustituye por la unidad inmediatamente inferior, o si no se reduce o se elimina (ASLRB A25.222)',
    other:
      'Obligatorio: se tira al final de tu RPh si no lo haces. {count} unidades desmoralizadas aquí, cada una con su propio DR, sin DM; la que falle se sustituye por la unidad inmediatamente inferior, o si no se reduce o se elimina (ASLRB A25.222)',
  },
  'game.commissar.dutySelfRally':
    '{name} (comisario político) debe autorreagruparse: se tira por él al terminar tu RPh si no lo haces (ASLRB A25.221)',
  'game.commissar.dutyRallyAll': {
    one: '{name} (comisario político) debe reagrupar {count} unidad desmoralizada de su Location ("Reagrupar todas"): se tira al terminar tu RPh si no lo haces, sin DM (ASLRB A25.222)',
    other:
      '{name} (comisario político) debe reagrupar {count} unidades desmoralizadas de su Location ("Reagrupar todas"): se tira al terminar tu RPh si no lo haces, sin DM (ASLRB A25.222)',
  },
  'game.commissar.card':
    'Comisario político: chequea primero; no hay chequeo por pérdida de leader por él, su pérdida hace chequear a todos los presentes; +1 a la moral de la infantería que lo acompaña; ningún DRM de moral de otro leader aquí; debe reagruparla (ASLRB A25.221, A25.222)',
  'game.commissar.cardMorale': 'Moral {morale} (+1 comisario político: {name} en esta Location)',
  'game.grenades.smoke': 'Smoke…',
  'game.grenades.wp': 'WP…',
  'game.grenades.smokeBy': 'Smoke… · {unit} dr ≤ {need}',
  'game.grenades.wpBy': 'WP… · {unit} dr ≤ {need}',
  'game.grenades.allPlanned':
    'Todas las unidades que pueden lanzar tienen un lanzamiento previsto: LANZAR en el mapa los resuelve',
  'game.grenades.triedEvery': 'Todas las unidades ya han intentado Smoke en esta MPh',
  'game.grenades.triedThis': 'Esta unidad ya ha intentado Smoke en esta MPh',
  'game.grenades.adding': 'Añade un lanzamiento a los {count} previstos: {hint}',
  'game.grenades.throwsSmoke': '{unit} lanza (exponente de Smoke {exponent})',
  'game.grenades.throwsWp': '{unit} lanza (exponente de WP {exponent})',
  'game.grenades.grenades': 'Granadas',
  'game.grenades.skHint':
    '{who}: 1 MF en este hexágono o 2 MF en uno adyacente, gastados por toda la pila en movimiento, que puede entonces recibir fuego. Luego haz clic en un hexágono ámbar',
  'game.grenades.skHintMore':
    '{who}: 1 MF en este hexágono o 2 MF en uno adyacente, gastados por toda la pila en movimiento, que puede entonces recibir fuego. Luego haz clic en un hexágono ámbar; otras unidades pueden lanzar por los mismos MF (ASLRB A4.2)',
  'game.grenades.smokeHint':
    '{who}: 1 MF en la propia Location de la pila, 2 MF en cualquier otra de este hexágono o del adyacente, gastados por toda la pila en movimiento, que puede entonces recibir fuego; una ficha SMOKE de +2, de dos niveles de altura (ASLRB A24.1, A24.4). Luego haz clic en un hexágono ámbar',
  'game.grenades.smokeHintMore':
    '{who}: 1 MF en la propia Location de la pila, 2 MF en cualquier otra de este hexágono o del adyacente, gastados por toda la pila en movimiento, que puede entonces recibir fuego; una ficha SMOKE de +2, de dos niveles de altura (ASLRB A24.1, A24.4). Luego haz clic en un hexágono ámbar; otras unidades pueden lanzar por los mismos MF (ASLRB A4.2)',
  'game.grenades.wpHint':
    '{who}: 1 MF en la propia Location de la pila, 2 MF en cualquier otra de este hexágono o del adyacente, gastados por toda la pila en movimiento, que puede entonces recibir fuego; una ficha WP de +1, de cuatro niveles de altura; cada unidad de esa Location, amiga o enemiga, hace un NMC con su TEM como DRM negativo (ASLRB A24.3, A24.31). Luego haz clic en un hexágono ámbar',
  'game.grenades.wpHintMore':
    '{who}: 1 MF en la propia Location de la pila, 2 MF en cualquier otra de este hexágono o del adyacente, gastados por toda la pila en movimiento, que puede entonces recibir fuego; una ficha WP de +1, de cuatro niveles de altura; cada unidad de esa Location, amiga o enemiga, hace un NMC con su TEM como DRM negativo (ASLRB A24.3, A24.31). Luego haz clic en un hexágono ámbar; otras unidades pueden lanzar por los mismos MF (ASLRB A4.2)',
  'game.grenades.throwSmoke': '{unit} → {loc} Smoke dr ≤ {need}',
  'game.grenades.throwWp': '{unit} → {loc} WP dr ≤ {need}',
  'game.lastSeen.when': 'Turno {turn}, {side} {phase}',
  'game.lastSeen.uninspected':
    'Fuera de la LOS de tus unidades terrestres en Good Order: no se puede examinar (A12.16)',
  'game.cz58Entries.stackHere':
    'Una pila de señuelos de ⅝" no admite ningún otro "?" ni ninguna unidad debajo en su Location: este hexágono ya tiene una pila "?" (ASLRB A12.11)',
  'game.cz58Entries.notEnough':
    'No quedan suficientes "?": el OB da {total}, y una pila de señuelos necesita dos (A12.1 nota 18)',
  'game.cz58Entries.addVehicle':
    'Añadir una pila de señuelos de ⅝" (2 "?") como vehículo (quedan {left} de {total} "?")',
  'game.cz58Entries.addGun':
    'Añadir una pila de señuelos de ⅝" (2 "?") como Gun emplazado (quedan {left} de {total} "?")',
  'game.cz58Entries.addVehicleHint':
    'Dos "?" de 5/8" sin nada debajo, que se hacen pasar por un vehículo: el enemigo la ve como vería un vehículo oculto, un "?" de 5/8" con un arco cubierto (ASLRB A12.11, A12.2); lo que pretende ser nunca se muestra',
  'game.cz58Entries.addGunHint':
    'Dos "?" de 5/8" sin nada debajo, que se hacen pasar por un Gun emplazado: el enemigo la ve como vería un Gun emplazado oculto, sin el TEM de emplazamiento: un "?" de 5/8" con un arco cubierto (ASLRB A12.11, A12.2); lo que pretende ser nunca se muestra',
  'game.cz58Entries.face': 'Pila señuelo de ⅝": orientar hacia…',
  'game.cz58Entries.faceHint':
    'Arco cubierto: {arc} · elige un vértice de hexágono en el mapa (Q&A de ASLRB A2.9, A12.3 y C3.2)',
  'game.cz58Entries.claimVehicle': 'Pila señuelo de ⅝": hacerse pasar por un vehículo',
  'game.cz58Entries.claimGun': 'Pila señuelo de ⅝": hacerse pasar por un Gun emplazado',
  'game.cz58Entries.claimVehicleHint':
    'Ahora finge ser un Gun emplazado; el enemigo lo ve como vería un vehículo oculto: un "?" de 5/8" con arco cubierto (ASLRB A12.11, A12.2). Solo tú conoces lo que finge',
  'game.cz58Entries.claimGunHint':
    'Ahora finge ser un vehículo; el enemigo lo ve como vería un Gun emplazado oculto, sin el TEM de emplazamiento: un "?" de 5/8" con arco cubierto (ASLRB A12.11, A12.2). Solo tú conoces lo que finge',
  'game.cz58Entries.more':
    'Añadir un "?" de ⅝" a la pila de señuelos (quedan {left} de {total} "?")',
  'game.cz58Entries.noneLeft': 'No quedan "?": el OB da {total}',
  'game.cz58Entries.moreHint':
    'Una pila más alta: el enemigo ve su altura, nunca lo que hay debajo (ASLRB A12.11)',
  'game.cz58Entries.less': 'Retirar un "?" de ⅝"',
  'game.cz58Entries.lessBoth': 'Un "?" no puede quedar solo: se retiran los dos (A12.1 nota 18)',
  'game.cz58Entries.lessOne': 'Un "?" vuelve a la bandeja',
  'game.cz58Entries.makeSmall': 'Hacer este "?" de ½"',
  'game.cz58Entries.makeBig': 'Hacer este "?" de ⅝"',
  'game.cz58Entries.bigByItself':
    'Este "?" es de ⅝" por sí mismo: la pila contiene un Gun o un vehículo, cuyo arco cubierto muestra (ASLRB A12.2)',
  'game.cz58Entries.backToSmall': 'Volver a un "?" de ½"',
  'game.cz58Entries.makeBigHint':
    'Un "?" del OB puede ser en su lugar una ficha de ⅝" (ASLRB A12.2): el enemigo ve un "?" de ⅝" con arco cubierto, como sobre un Gun o un vehículo; oriéntalo en el mapa',
  'game.cz58Entries.bigFace': '"?" de ⅝": orientar hacia…',
  'game.cz58Entries.bigFaceHint':
    'Arco cubierto: {arc} · elige un vértice de hexágono en el mapa; un "?" de ⅝" muestra uno sea lo que sea lo que hay debajo (ASLRB A12.2; Q&A de A2.9, A12.3 y C3.2)',
  'game.cz58Entries.ne': 'NE',
  'game.cz58Entries.e': 'E',
  'game.cz58Entries.se': 'SE',
  'game.cz58Entries.sw': 'SO',
  'game.cz58Entries.w': 'O',
  'game.cz58Entries.nw': 'NO',
  'game.cz58Entries.bigArc': '⅝", arco cubierto {arc}',
  'game.cz58Entries.ownVehicle':
    'Pila de señuelos de ⅝" que finge ser un vehículo, arco cubierto {arc} (solo tú lo sabes)',
  'game.cz58Entries.ownGun':
    'Pila de señuelos de ⅝" que finge ser un Gun emplazado, arco cubierto {arc} (solo tú lo sabes)',
  'game.cz58Entries.concealNone': 'Ocultar (no queda ninguno)',
  'game.cz58Entries.conceal': 'Ocultar (quedan {left} de {total} "?")',
  'game.cz58Entries.noneToPlace':
    'Ningún "?" que colocar: el OB de este bando no da ninguno (ASLRB A12.12)',
  'game.cz58Entries.skNoneToPlace': 'Sin fichas "?": el OB de este bando no da ninguna',
  'game.cz58Entries.noneLeftRule': 'No quedan "?": el OB da {total} (ASLRB A12.12)',
  'game.cz58Entries.skNoneLeft': 'No quedan fichas "?": el OB da {total}',
  'game.cz58Entries.skNotTerrain':
    'No es terreno de ocultación (SK4 8.3): una ficha "?" del OB solo puede colocarse en jungla, palmeras, kunai, bambú, chozas o edificios',
  'game.cz58Entries.skCovers':
    'Una sola ficha de ocultación cubre toda esta pila; las unidades que ningún enemigo ve quedan ocultas de todos modos una vez que ambos bandos han hecho el despliegue',
  'game.cz58Entries.notTerrain':
    'No es un terreno indicado en rojo en la tabla de terrenos: no se puede colocar ahí ningún "?" del OB (ASLRB A12.12); para un vehículo cuenta un hexágono de bosque-camino o huerto-camino (A12.2)',
  'game.cz58Entries.coversVehicle':
    'Un solo "?" del OB cubre toda esta pila: un "?" de ⅝" con el VCA del vehículo; su estado BU/CE y su TCA siguen siendo secretos (ASLRB A12.12, A12.2)',
  'game.cz58Entries.covers': 'Un solo "?" del OB cubre toda esta pila (ASLRB A12.12)',
  'game.searchEntries.search': 'Registrar… · 1 MF',
  'game.searchEntries.searchHint':
    'drm {drm} ({parts}). El dr final es el número de los {n} hexágonos accesibles que eliges NO registrar; {own} siempre se registra. El movimiento termina aquí y la pila queda TI hasta el final del turno de jugador (ASLRB A12.152)',
  'game.searchEntries.searchHintNoDrm':
    'drm: ninguno. El dr final es el número de los {n} hexágonos accesibles que eliges NO registrar; {own} siempre se registra. El movimiento termina aquí y la pila queda TI hasta el final del turno de jugador (ASLRB A12.152)',
  'game.searchEntries.confirm': {
    one: '✓ Registrar {count} hexágono',
    other: '✓ Registrar {count} hexágonos',
  },
  'game.searchEntries.leaveOutTitle':
    'Registro dr {dr} · excluir {leaveOut} · elegidos {chosen}/{leaveOut}',
  'game.searchEntries.mopUpHintOpen':
    'Sin controlar: {ranges} (cada uno a 2 hexágonos o menos). La unidad queda TI (sin disparar, mover ni avanzar este turno de jugador); las unidades escondidas en el edificio se colocan bajo "?", los señuelos se retiran; asegurado si no queda ningún "?": control de cada Location, las unidades desmoralizadas se rinden (ASLRB A12.153)',
  'game.searchEntries.mopUpHintControlled':
    'Todas las Locations a nivel del suelo están controladas. La unidad queda TI (sin disparar, mover ni avanzar este turno de jugador); las unidades escondidas en el edificio se colocan bajo "?", los señuelos se retiran; asegurado si no queda ningún "?": control de cada Location, las unidades desmoralizadas se rinden (ASLRB A12.153)',
  'game.searchEntries.mopUpWith': 'Limpiar con…',
  'game.searchEntries.mopUpWithHint':
    '{why}. Añade en el mapa otras MMC del edificio hasta que cada Location a nivel del suelo que no controles esté a dos hexágonos o menos de una de ellas. {base}',
  'game.searchEntries.mopUp': 'Limpiar {building} · TI',
  'game.searchEntries.noUnit': 'Ninguna unidad elegida',
  'game.searchEntries.guard':
    'Hacer de esta unidad la guardia de {unit}, que se rinde (ASLRB A12.153 "unidades a elección del ATACANTE dentro de ese edificio", A20.5)',
  'game.searchEntries.guardFirst':
    'Mayor capacidad de guardia restante. Hacer de esta unidad la guardia de {unit}, que se rinde (ASLRB A12.153 "unidades a elección del ATACANTE dentro de ese edificio", A20.5)',
  'game.searchEntries.guardUnknown':
    'Hacer de esta unidad la guardia de la unidad que se rinde (ASLRB A12.153 "unidades a elección del ATACANTE dentro de ese edificio", A20.5)',
  'game.searchEntries.guardFirstUnknown':
    'Mayor capacidad de guardia restante. Hacer de esta unidad la guardia de la unidad que se rinde (ASLRB A12.153 "unidades a elección del ATACANTE dentro de ese edificio", A20.5)',
  'game.searchEntries.nothingFound': 'NADA ENCONTRADO',
  'game.searchEntries.shown': 'A LA VISTA: {units}',
  'game.searchEntries.dummiesRemoved': 'SEÑUELOS RETIRADOS',
  'game.searchEntries.minefield': 'CAMPO DE MINAS',
  'game.searchEntries.dummyMinefield': 'CAMPO DE MINAS SEÑUELO',
  'game.searchEntries.fortified': 'FORTIFICADO',
  'game.searchEntries.secured': 'ASEGURADO',
  'game.searchEntries.notSecured': 'NO ASEGURADO: QUEDA UN "?"',
  'game.searchEntries.hiddenPlaced': 'UNIDADES ESCONDIDAS BAJO "?"',
  'game.locationTasks.blaze': 'Un incendio no se puede extinguir (ASLRB B25.7)',
  'game.locationTasks.flameBeforeMove':
    'Las llamas se combaten antes de que se mueva ninguna pila (ASLRB B24.72)',
  'game.locationTasks.flameNeedsMmc':
    'Hace falta aquí una MMC en Good Order, no pinned, que no haya movido ni disparado este turno de jugador (ASLRB B24.72)',
  'game.locationTasks.fightFire': 'Combatir el fuego…{where}',
  'game.locationTasks.fightFireHint':
    'Un DR de despeje por cada unidad que participe: ≤ 2 apaga las llamas, 3–6 las contiene este turno de jugador; las unidades quedan TI (ASLRB B24.72)',
  'game.locationTasks.minesBeforeMove':
    'El despeje de un campo de minas se declara antes de que se mueva ninguna pila (o entrando en él con todos los MF: haz clic en el hexágono mientras mueves) (ASLRB B24.74)',
  'game.locationTasks.minesOwnMph':
    'Los campos de minas se despejan en tu propia MPh (ASLRB B24.74)',
  'game.locationTasks.rubbleOwnMph': 'Los escombros se despejan en tu propia MPh (ASLRB B24.71)',
  'game.locationTasks.clearanceBeforeMove':
    'El despeje se declara antes de que se mueva ninguna pila (ASLRB B24.73, B24.76)',
  'game.locationTasks.notYourPhase': 'No es tu fase de despeje',
  'game.locationTasks.clearanceNeedsMmc':
    'Hace falta aquí una MMC en Good Order, no pinned, que no haya movido ni disparado este turno de jugador (ASLRB B24.7)',
  'game.locationTasks.clearWire': 'Despejar la alambrada…',
  'game.locationTasks.clearRubble': 'Despejar los escombros (Trail Break)…',
  'game.locationTasks.clearMines': 'Despejar el campo de minas (Trail Break)…',
  'game.locationTasks.clearSetDc': 'Desactivar la DC colocada{where}…',
  'game.locationTasks.removeRoadblock': 'Retirar la barricada ({hexsides})…',
  'game.locationTasks.setDcHint':
    'Despeje de la DC colocada en {loc}: infantería en Good Order, no pinned, presente aquí y que no haya movido ni disparado este turno de jugador; un DR final ≤ 2 al final de la CCPh la retira (-1 por cada héroe que participe); cada unidad marcada queda TI durante el turno de jugador (A4.8); cualquier bando puede desactivar una DC colocada que conozca (ASLRB B24.75, A23.72)',
  'game.locationTasks.minesHint':
    'Sin MF, así que sin First Fire; TI; un DR final ≤ 2 al final de la CCPh coloca un Trail Break a través de dos lados de hexágono a tu elección; un 12 original (11–12 si son inexpertos) causa una reducción a quienes despejan (ASLRB B24.74)',
  'game.locationTasks.rubbleHint':
    'Gasta todos los MF en el hexágono como Hazardous Movement (-2 a los ataques contra ellas, sin FFMO/FFNAM); un DR final ≤ 2 al final de la CCPh coloca un Trail Break a través de dos lados de hexágono a tu elección (ASLRB B24.71)',
  'game.locationTasks.clearanceHint':
    'DR final ≤ 2 al final de la CCPh; cada unidad marcada queda TI durante el turno de jugador (A4.8) (ASLRB {rule})',
  'game.locationTasks.roadblockHint':
    'DR final ≤ 2 al final de la CCPh; cada unidad marcada queda TI durante el turno de jugador (A4.8); Hazardous Movement: -2 a los ataques contra ellas, sin FFMO/FFNAM (A4.62) (ASLRB {rule})',
  'game.endPhaseGuard.commissarSelfRally': {
    one: '{count} comisario desmoralizado debe intentar reagruparse a sí mismo (ASLRB A25.221). No es opcional: terminar la Rally Phase hace su tirada ahora.',
    other:
      '{count} comisarios desmoralizados deben intentar reagruparse a sí mismos (ASLRB A25.221). No es opcional: terminar la Rally Phase hace sus tiradas ahora.',
  },
  'game.endPhaseGuard.commissarRallyAll': {
    one: 'Un comisario debe reagrupar {count} unidad desmoralizada de su Location ("Reagrupar todas", ASLRB A25.222). No es opcional: terminar la Rally Phase hace su tirada ahora, sin DM; la que falle es reemplazada, reducida o eliminada.',
    other:
      'Un comisario debe reagrupar {count} unidades desmoralizadas de su Location ("Reagrupar todas", ASLRB A25.222). No es opcional: terminar la Rally Phase hace sus tiradas ahora, sin DM; la que falle es reemplazada, reducida o eliminada.',
  },
  'game.endPhaseGuard.notRallied': {
    one: '{count} unidad desmoralizada no ha intentado reagruparse este turno. El intento de reagrupamiento es opcional ({rule}), pero una unidad que sigue desmoralizada no puede disparar, mover ni avanzar, y debe huir del enemigo.',
    other:
      '{count} unidades desmoralizadas no han intentado reagruparse este turno. El intento de reagrupamiento es opcional ({rule}), pero una unidad que sigue desmoralizada no puede disparar, mover ni avanzar, y debe huir del enemigo.',
  },
  'game.endPhaseGuard.keepDm': {
    one: '{count} unidad desmoralizada conserva su ficha DM. Fuera de bosques y edificios, una unidad desmoralizada puede conservar el DM ({rule}), así que aún puede huir en la Rout Phase de este turno, pero su próximo intento de reagrupamiento será a +4. Para quitarlo, haz clic derecho en el hexágono de la unidad y elige "Quitar DM" (también en el menú propio de la unidad en la pila).',
    other:
      '{count} unidades desmoralizadas conservan su ficha DM. Fuera de bosques y edificios, una unidad desmoralizada puede conservar el DM ({rule}), así que aún puede huir en la Rout Phase de este turno, pero su próximo intento de reagrupamiento será a +4. Para quitarlo, haz clic derecho en el hexágono de cualquiera de ellas y elige "Quitar DM" (también en el menú propio de la unidad en la pila).',
  },
  'game.endPhaseGuard.endRphRoll': '¿Terminar la Rally Phase y tirar por ellas?',
  'game.endPhaseGuard.endRph': '¿Terminar la Rally Phase de todos modos?',
  'game.endPhaseGuard.commissarTitle': 'Un comisario debe reagrupar',
  'game.endPhaseGuard.rallyDmTitle':
    'Hay unidades desmoralizadas que aún podrían reagruparse, y algunas conservan el DM',
  'game.endPhaseGuard.rallyTitle': 'Hay unidades desmoralizadas que aún podrían reagruparse',
  'game.endPhaseGuard.dmTitle': {
    one: 'Una unidad desmoralizada conserva su DM',
    other: 'Unidades desmoralizadas conservan su DM',
  },
  'game.endPhaseGuard.offBoardMph': {
    one: '{count} refuerzo sigue fuera del mapa. Aún puede entrar en la Advance Phase, pero solo un hexágono hacia dentro, y toda unidad que no haya entrado al final de este turno es eliminada ({rule}).',
    other:
      '{count} refuerzos siguen fuera del mapa. Aún pueden entrar en la Advance Phase, pero solo un hexágono hacia dentro, y toda unidad que no haya entrado al final de este turno es eliminada ({rule}).',
  },
  'game.endPhaseGuard.offBoardLater': {
    one: '{count} refuerzo sigue fuera del mapa. El escenario le permite entrar en este turno o en uno posterior, así que puede esperar fuera del mapa.',
    other:
      '{count} refuerzos siguen fuera del mapa. El escenario les permite entrar en este turno o en uno posterior, así que pueden esperar fuera del mapa.',
  },
  'game.endPhaseGuard.notMoved': {
    one: '{count} unidad en el mapa no ha movido.',
    other: '{count} unidades en el mapa no han movido.',
  },
  'game.endPhaseGuard.motion': {
    one: '{count} vehículo en Motion debe gastar MP en esta fase, aunque solo sea para detenerse ({rule}).',
    other:
      '{count} vehículos en Motion deben gastar MP en esta fase, aunque solo sea para detenerse ({rule}).',
  },
  'game.endPhaseGuard.endMph': '¿Terminar la Movement Phase de todos modos?',
  'game.endPhaseGuard.notEnteredTitle': 'Hay refuerzos que no han entrado',
  'game.endPhaseGuard.notMovedTitle': 'Hay unidades que no han movido',
  'game.endPhaseGuard.oppTitle': 'Hay unidades en fuego de oportunidad que no han disparado',
  'game.endPhaseGuard.oppNotFired': {
    one: '{count} unidad o arma designada para fuego de oportunidad no ha disparado. Pierde la ocasión: todas las fichas de Bounding Fire se retiran al final de la AFPh (ASLRB A3.5, A7.25).',
    other:
      '{count} unidades o armas designadas para fuego de oportunidad no han disparado. Pierden la ocasión: todas las fichas de Bounding Fire se retiran al final de la AFPh (ASLRB A3.5, A7.25).',
  },
  'game.endPhaseGuard.endAfph': '¿Terminar la Advancing Fire Phase de todos modos?',
  'game.endPhaseGuard.eliminatedTitle': 'Hay refuerzos que serán eliminados',
  'game.endPhaseGuard.offBoardAph': {
    one: '{count} refuerzo sigue fuera del mapa. Esta es la última fase en la que puede entrar: una unidad que no haya entrado al final de la Advance Phase de su turno de entrada es eliminada ({rule}).',
    other:
      '{count} refuerzos siguen fuera del mapa. Esta es la última fase en la que pueden entrar: una unidad que no haya entrado al final de la Advance Phase de su turno de entrada es eliminada ({rule}).',
  },
  'game.endPhaseGuard.endAphLose': '¿Terminar la Advance Phase y perderlos?',
  'game.endPhaseGuard.noAdvanceTitle': 'Ninguna unidad ha avanzado',
  'game.endPhaseGuard.couldAdvance': {
    one: '{count} unidad aún podría avanzar un hexágono ({rule}), y ninguna ha avanzado en esta fase. Avanzar es opcional, pero es la única forma de entrar en combate cuerpo a cuerpo este turno.',
    other:
      '{count} unidades aún podrían avanzar un hexágono ({rule}), y ninguna ha avanzado en esta fase. Avanzar es opcional, pero es la única forma de entrar en combate cuerpo a cuerpo este turno.',
  },
  'game.endPhaseGuard.endAphNoAdvance': '¿Terminar la Advance Phase sin avanzar?',
  'game.session.restoreFailed': 'No se pudo restaurar la partida guardada: {error}',
  'game.session.replayFailed':
    'La partida grabada no se reproduce con las reglas actuales: {error}',
  'game.session.noDecision': 'Ninguna decisión pendiente',
  'game.session.engineError': 'Error del motor: {error}',
  'game.session.watching': 'Estás viendo esta partida',
  'game.session.over': 'La partida ha terminado',
  'game.session.waiting': 'Esperando al otro jugador',
  'game.session.loading': 'La posición aún se está cargando',
  'game.session.noView': 'Esta partida no tiene vista para ti.',
  'game.logEntries.noModifiers': 'sin modificadores',
  'game.logEntries.rowAfter': 'Después',
  'game.logEntries.rowCheck': 'Chequeo',
  'game.logEntries.rowMove': 'Movimiento',
  'game.logEntries.rowThen': 'Luego',
  'game.logEntries.rowCc': 'CC',
  'game.logEntries.rowEnd': 'Fin',
  'game.logEntries.rowNotes': 'Notas',
  'game.logEntries.collapse': 'Contraer',
  'game.logEntries.turn': 'Turno {turn}',
  'game.logEntries.showModifiersLos': 'Mostrar todos los modificadores y la LOS en el mapa',
  'game.logEntries.showModifiers': 'Mostrar todos los modificadores',
  'game.logEntries.hideLos': 'Ocultar la LOS',
  'game.logEntries.showShotLos': 'Mostrar en el mapa la LOS de este disparo',
  'game.logEntries.showInterdictionLos': 'Mostrar en el mapa la LOS de la Interdiction',
  'game.fireSelection.leaderFinal':
    'Un leader marcado con Final Fire no puede usar un SW ({rule})',
  'game.fireSelection.destroyHintAsl':
    'Inutilízalo para que el enemigo no pueda usarlo: cuenta como uso de un SW, así que un héroe pierde entonces su propio FP en esta fase (ASLRB A9.73, A15.23)',
  'game.fireSelection.offboardNoFire':
    'Las unidades fuera del mapa no pueden disparar: no pueden hacer más que mover, en la MPh, hasta que entren en el mapa ({rule})',
  'game.fireSelection.notAdjacent':
    'No está junto al Fire Group: cada hexágono que dispara debe ser adyacente a otro con un Squad, HS o crew ({rule}). Añade primero una pila intermedia',
  'game.heatOfBattle.hero': 'héroe {numbers}',
  'game.heatOfBattle.woundedHero': 'héroe herido {numbers}',
  'game.heatOfBattle.hardenFanatic': 'Battle Hardening: Fanatic (A15.3, A10.8)',
  'game.heatOfBattle.harden': 'Battle Hardening: {from} → {to} (A15.3)',
  'game.heatOfBattle.fanaticHint':
    'Se vuelve Fanatic (moral +1, ASLRB A10.8) y, si está desmoralizada o pinned, se reagrupa; ningún estado superior por otro Battle Hardening (A15.3)',
  'game.heatOfBattle.exchanged':
    'Se cambia por una {to} no desmoralizada ni pinned del mismo tamaño, que conserva su estado de fuego y movimiento (A15.3)',
  'game.heatOfBattle.exchangedLeader':
    'Se cambia por un {to} no desmoralizado ni pinned, que conserva su estado de fuego y movimiento (A15.3)',
  'game.heatOfBattle.refuse': 'Rechazar el Battle Hardening (A15.3)',
  'game.heatOfBattle.refuseHint':
    'El Battle Hardening se puede rechazar: la unidad se queda como está (ASLRB A15.3)',
  'game.heatOfBattle.hardenMark': '¿Battle Hardening? · rueda',
  'game.heatOfBattle.directed': 'Dirigido por el heroico {leader}: {drm} (A7.531)',
  'game.heatOfBattle.directedHint':
    'Su DRM de liderazgo dirige el Fire Group de su Location; entonces su -1 heroico no se aplica (ASLRB A15.21, A7.531)',
  'game.heatOfBattle.heroic': '{leader} heroico: -1 (A15.24)',
  'game.heatOfBattle.heroicHint':
    'Dispara su FP inherente en el ataque y le da -1 por el héroe, esté donde esté el Fire Group; entonces sin DRM de liderazgo (ASLRB A15.21, A15.24)',
  'game.heatOfBattle.carried': 'Ser llevado por la {carrier} (5 PP, A17.2)',
  'game.heatOfBattle.carriedWho': '{wounded}: ser llevado por la {carrier} (5 PP, A17.2)',
  'game.heatOfBattle.carriedHint':
    'La {carrier} lo lleva por cinco PP: mueven como una sola pila con sus MF, su carga aumenta en cinco PP (un MF menos por cada PP por encima de su IPC); su bonificación de leader de 2 MF sigue aplicándose (ASLRB A17.2, A4.42)',
  'game.heatOfBattle.berserkLine': 'Berserk: moral 10, 8 MF; carga al inicio de su MPh (A15.4)',
  'game.heatOfBattle.heroLine': 'Héroe: -1 a todo ataque en el que participe (A15.24)',
  'game.heatOfBattle.heroicLine':
    'Héroe: -1 a todo ataque en el que participe (A15.24); dirige con su liderazgo o dispara con su DRM heroico, nunca ambas cosas (A15.21)',
  'game.heatOfBattle.carriedLine': 'llevado por la {carrier} (A17.2)',
  'game.heatOfBattle.carryingLine': 'lleva a los heridos {wounded}: 5 PP (A17.2)',
  'game.heatOfBattle.leadership': 'Liderazgo {leader} (A15.21)',
  'game.heatOfBattle.chipHeroicHint':
    'Su -1 heroico se aplica a este ataque en lugar de su DRM de liderazgo (ASLRB A15.21, A15.24). Haz clic para usar su liderazgo',
  'game.heatOfBattle.chipLeadershipHint':
    'Su DRM de liderazgo se aplica a este ataque. Haz clic para usar en su lugar su -1 heroico: un leader heroico no puede combinar ambos (ASLRB A15.21, A15.24)',
  'game.prisoners.takes':
    '{guard}: hace prisioneros a {units}; capacidad de guardia {used} de {capacity} US# (A20.51)',
  'game.prisoners.noRoom':
    '{guard}: no tiene sitio para ninguno; capacidad de guardia {used} de {capacity} US# (A20.51)',
  'game.prisoners.clickAccept': '{text}. Haz clic para aceptar la rendición (A20.21).',
  'game.prisoners.enemy': 'enemigo',
  'game.prisoners.refuse': 'Rechazar: sin cuartel (A20.3)',
  'game.prisoners.refuseHint':
    'La pila es eliminada, y las unidades {enemy} nunca volverán a rendirse ante ti por el método de la RtPh, ni siquiera si están desorganizadas (A20.3)',
  'game.prisoners.free': 'Liberar como desarmada: {unit}',
  'game.prisoners.freeHint':
    'Ninguna guardia tiene sitio para ella: se libera como unidad desarmada en su Location (A20.21, A20.51)',
  'game.prisoners.guard': 'Guardia: {guard} · sitio {room} US#',
  'game.prisoners.guardAsNow': 'Guardia: {guard} (como ahora) · sitio {room} US#',
  'game.prisoners.guardHint':
    '{guard} vigila a {units}: a elección del captor entre las unidades capaces (ASLRB A20.5)',
  'game.prisoners.rearm': 'Rearmar como {as}',
  'game.prisoners.rearmAsNow': 'Rearmar como {as} (como ahora)',
  'game.prisoners.rearmHint':
    'Un Squad/HS Green o Conscript de su tamaño y nacionalidad, a elección del propietario (ASLRB A20.551)',
  'game.prisoners.transfer': 'Transferir {prisoners} a {to}',
  'game.prisoners.transferHint':
    'Encima de otra unidad de la Location, como un SW (A20.5, A4.431); no le cuesta a ninguna de las dos unidades su acción de la RPh/APh',
  'game.prisoners.abandon': 'Abandonar a {prisoners}',
  'game.prisoners.abandonHint':
    'Sigue siendo prisionero mientras haya una unidad enemiga en su Location, aún protegido por las reglas de sin cuartel y de masacre (A20.5, A20.53)',
  'game.prisoners.combine': 'Combinar dos HS prisioneros en un Squad desarmado',
  'game.prisoners.automatic': 'Automático (A20.51)',
  'game.prisoners.split': 'Dividir {squad} en dos HS',
  'game.prisoners.deploy': 'Desplegar {guard} (guardia: automática)',
  'game.prisoners.deployHint':
    'Un Squad de guardia no desmoralizado se despliega en HS en cualquier momento, sin NTC (A20.5); los prisioneros quedan encima del primer HS mientras tenga sitio',
  'game.prisoners.massacre': 'Masacrar prisioneros (A20.4) con {unit}: {prisoners}',
  'game.prisoners.massacreHint':
    '{unit} los elimina como su uso de SW; ELR {enemy} +1, sin cuartel contra ti (A20.4, A20.3)',
  'game.prisoners.massacreTitle': '¿Masacrar a los prisioneros?',
  'game.prisoners.massacreEliminates':
    '{unit} elimina a {prisoners} (ASLRB A20.4), como su uso de SW en esta fase.',
  'game.prisoners.massacreElr':
    'El ELR de cada unidad {enemy} sube en uno durante el resto del escenario (como máximo 6).',
  'game.prisoners.massacreNoQuarter':
    'Sin cuartel: las unidades {enemy} nunca se rendirán ante ti por el método de la RtPh, ni siquiera si están desorganizadas (A20.3).',
  'game.prisoners.guarded': 'Prisionero {side}, vigilado por {guard} (A20.5)',
  'game.prisoners.abandoned': 'Prisionero {side}, abandonado (A20.53)',
  'game.prisoners.unarmed':
    'Desarmada: (1) solo en CC; inexperta; nunca desmoralizada, un MC fallido es reducción por bajas (A20.5, A20.54, A19.3)',
  'game.prisoners.was': 'Era un {unit}',
  'game.prisoners.escaping': 'Escapando en esta CCPh (A20.55)',
  'game.prisoners.guardLine': 'Guardia de {prisoners}: {us} de {capacity} US# (A20.51)',
  'game.prisoners.guardLineOver':
    'Guardia de {prisoners}: {us} de {capacity} US# (A20.51); por encima de su propio US#: solo CC, sin SW (A20.52)',
  'game.prisoners.noQuarter':
    '{side}: sin cuartel (ASLRB A20.3): las unidades {enemy} nunca se rinden ante ellos por el método de la RtPh',
  'game.prisoners.noQuarterMassacre':
    '{side}: sin cuartel (ASLRB A20.3): las unidades {enemy} nunca se rinden ante ellos por el método de la RtPh; tras una masacre, ELR {enemy} +1 (A20.4)',
  'game.prisoners.chooseGuardMark': 'elegir la guardia · rueda',
  'game.prisoners.rearmMark': 'rearmar como · rueda',
  'game.molotov.need': 'Chequeo de MOL dr ≤ {need}',
  'game.molotov.needNotes': 'Chequeo de MOL dr ≤ {need} ({notes})',
  'game.molotov.roleWithOwnFp': 'su propio FP dispara con él',
  'game.molotov.roleOwnFpLeftOut': 'solo el MOL, sin su propio FP (ASLRB A7.353)',
  'game.molotov.roleAlone': 'solo el MOL (ASLRB A22.611)',
  'game.molotov.throws':
    '{name} lanza: {need}; si lo pasa, +4 FP tras todas las modificaciones (ASLRB A22.611); {role}; un dr de color 1 provoca llamas en la Location objetivo, un dado de color 6 desmoraliza al lanzador, anula su FP y el MOL y provoca llamas en la suya (ASLRB A22.6111)',
  'game.molotov.throwsAfv':
    '{name} lanza: {need}; si lo pasa, el DR del ataque es el DR de To Kill del MOL (ASLRB A22.612); {role}; un dr de color 1 provoca llamas en la Location objetivo, un dado de color 6 desmoraliza al lanzador, anula su FP y el MOL y provoca llamas en la suya (ASLRB A22.6111)',
  'game.molotov.front': 'frontal',
  'game.molotov.side': 'lateral',
  'game.molotov.rear': 'trasera',
  'game.molotov.tkSameHex': 'TK# final {tk} ({why})',
  'game.molotov.tkFacing':
    'TK# final {tk} contra su orientación de blanco {facing} desde este hexágono',
  'game.molotov.tkFacings':
    'TK# final {tk} contra su orientación de blanco {hullFacing} (casco) o {turretFacing} (torreta) desde este hexágono',
  'game.molotov.tkHullTurret':
    'TK# final {hull} con impacto en el casco (su orientación de blanco {hullFacing}), {turret} con impacto en la torreta (su {turretFacing}); casco o torreta según el DR (ASLRB C3.9)',
  'game.molotov.ownHexRear': 'desde su propio hexágono, impacto trasero, ASLRB A22.612',
  'game.molotov.noThrower':
    'Ninguna unidad del Fire Group puede lanzar un MOL: un MOL es un SW inherente de una unidad de personal (ASLRB A22.61)',
  'game.molotov.unitWhy': '{unit}: {why}',
  'game.molotov.chooseThrower':
    'Elige el lanzador en el mapa: {throwers} (ASLRB A22.611); un dr de color 1 provoca llamas en la Location objetivo, un dado de color 6 desmoraliza al lanzador, anula su FP y el MOL y provoca llamas en la suya (ASLRB A22.6111)',
  'game.molotov.throwerNeed': '{unit} dr ≤ {need}',
  'game.molotov.fire': 'Disparar con un MOL',
  'game.molotov.onlyAfvs':
    'Ahí solo se ven AFV: un MOL ataca a un AFV predesignándolo, {entries} (ASLRB A22.612); el ataque en la IFT de "Disparar con un MOL" es contra unidades no blindadas (A22.611)',
  'game.molotov.molAt': 'MOL contra {vehicle}',
  'game.molotov.molAtConcealed': 'MOL contra el "?" de 5/8" (un AFV, si hay uno)',
  'game.molotov.concealedHint':
    'Predesigna el AFV oculto que puede haber debajo: el DR del ataque es un DR de To Kill de MOL con TK {tk} (+2 descubierto o +1 CE, -2 en movimiento, +1 contra su orientación de blanco trasera, +1 desde más alto; ASLRB A22.612, C7.21, C7.22); un vehículo allí pierde su "?"; una pila de señuelos se retira.',
  'game.molotov.afvHint': 'To Kill de MOL con TK {tk} (ASLRB A22.612).',
  'game.molotov.afvHintFinal':
    '{final}: TK {tk}; un DR del ataque inferior lo convierte en un Wreck en llamas, uno igual lo elimina (ASLRB A22.612, C7.5); si no, su crew vulnerable recibe el FP de armas ligeras + 4 con el mismo DR, y el resto de la Location el FP de armas ligeras.',
  'game.molotov.afvHintFinalMods':
    '{final}: TK {tk}, {mods}; un DR del ataque inferior lo convierte en un Wreck en llamas, uno igual lo elimina (ASLRB A22.612, C7.5); si no, su crew vulnerable recibe el FP de armas ligeras + 4 con el mismo DR, y el resto de la Location el FP de armas ligeras.',
  'game.molotov.tagNoMol': '{unit} · SIN MOL',
  'game.molotov.tagNeed': '{unit} · dr ≤ {need}',
  'game.molotov.cardPrisoner': 'MOL (SW inherente): un prisionero no tiene (ASLRB A20.5)',
  'game.molotov.cardUnarmed': 'MOL (SW inherente): una unidad desarmada no tiene (ASLRB A20.551)',
  'game.molotov.cardBroken':
    'MOL (SW inherente): ninguno mientras está desmoralizada: solo una unidad en Good Order lo usa (ASLRB A22.61)',
  'game.molotov.cardMelee': 'MOL (SW inherente): ninguno en combate cuerpo a cuerpo (ASLRB A22.61)',
  'game.molotov.cardPinned': 'MOL (SW inherente): ninguno mientras está pinned (ASLRB A7.8)',
  'game.molotov.cardNeed': 'dr ≤ {need}',
  'game.molotov.cardCannotPass': 'no puede pasarlo',
  'game.molotov.card':
    'MOL (SW inherente): chequeo de MOL {inf} contra un no AFV, {afv} contra un AFV ({fp} FP en un ataque PBF/TPBF, ASLRB A22.6, A22.611)',
  'game.molotov.cardUsed':
    'MOL (SW inherente): chequeo de MOL {inf} contra un no AFV, {afv} contra un AFV ({fp} FP en un ataque PBF/TPBF, ASLRB A22.6, A22.611); ya hizo su chequeo de MOL en esta fase: ningún otro SW (ASLRB A22.611)',
  'game.molotov.cardDff':
    'MOL (SW inherente): chequeo de MOL {inf} contra un no AFV, {afv} contra un AFV ({fp} FP en un ataque PBF/TPBF, ASLRB A22.6, A22.611); chequeado en Defensive First Fire: sin MOL en Final Fire (ASLRB A22.611)',
  'game.molotov.cardUsedDff':
    'MOL (SW inherente): chequeo de MOL {inf} contra un no AFV, {afv} contra un AFV ({fp} FP en un ataque PBF/TPBF, ASLRB A22.6, A22.611); ya hizo su chequeo de MOL en esta fase: ningún otro SW (ASLRB A22.611); chequeado en Defensive First Fire: sin MOL en Final Fire (ASLRB A22.611)',
  'game.molotov.detailMol': 'MOL TK {tk}',
  'game.molotov.detailMolMods': 'MOL TK {tk} {mods}',
  'game.molotov.detailFt': 'Lanzallamas TK {tk}',
  'game.molotov.detailFtMods': 'Lanzallamas TK {tk} {mods}',
  'game.molotov.detailMolFinal':
    '{weapon} = TK final {final} · destruye con {final} o menos: por debajo, Wreck en llamas; igual, eliminado (ASLRB A22.612, C7.5)',
  'game.molotov.detailMolFinalDrm':
    '{weapon} = TK final {final} · DRM {drm} · destruye con {final} o menos: por debajo, Wreck en llamas; igual, eliminado (ASLRB A22.612, C7.5)',
  'game.molotov.detailFtFinal':
    '{weapon} = TK final {final} · destruye con {final} o menos (ASLRB C7.5)',
  'game.molotov.detailFtFinalDrm':
    '{weapon} = TK final {final} · DRM {drm} · destruye con {final} o menos (ASLRB C7.5)',
  'game.molotov.kindle': 'Chequeo dr ≤ {check}, luego DR ≥ {kindle} · {chance}',
  'game.czWindowsModel.ownerStrip': 'Un "?" enemigo actuó donde lo ve tu unidad oculta o escondida',
  'game.czWindowsModel.ownerDeny': 'El enemigo puede ganar "?" ahora',
  'game.czWindowsModel.ownerChecks':
    'Tu pila "?" es atacada fuera de toda LOS enemiga en Good Order',
  'game.czWindowsModel.ownerPaatc':
    'Un vehículo enemigo entra en la Location de tus "?" o unidades escondidas',
  'game.czWindowsModel.ownerWa': 'Un enemigo reclama el Wall Advantage contra tu pila "?"',
  'game.czWindowsModel.ownerInterdict':
    'Unidades enemigas huyen en la LOS de tus pilas "?" o de donde puedes tener unidades escondidas',
  'game.czWindowsModel.ownerSearchCasualty':
    'El enemigo registró o limpió: puedes hacer un dr de bajas por registro',
  'game.czWindowsModel.ownerForceOut':
    'Tus unidades ocultas o escondidas pueden ver un Gun enemigo escondido o un vehículo oculto fuera de terreno de ocultación, o un vehículo escondido a lo largo de un camino',
  'game.czWindowsModel.ownerSniperForfeit':
    'Tu dr de francotirador es efectivo: ataca, o renuncia a él para recolocar la ficha de francotirador',
  'game.czWindowsModel.ownerSniperReveal':
    'Un francotirador enemigo elige entre hexágonos equidistantes según su TEM: puedes revelar allí fortificaciones escondidas',
  'game.czWindowsModel.ownerSniperCheck':
    'El ataque del francotirador enemigo está resuelto: tus unidades elegibles aquí pueden hacer un chequeo de francotirador (quedan TI)',
  'game.czWindowsModel.waitingStrip':
    'El enemigo puede desenmascarar un "?" o una unidad escondida que vea esto',
  'game.czWindowsModel.waitingDeny':
    'El enemigo puede renunciar a unidades escondidas para negarte la ganancia de "?"',
  'game.czWindowsModel.waitingChecks': 'El enemigo declara los chequeos de la pila "?" atacada',
  'game.czWindowsModel.waitingPaatc': 'El enemigo puede revelar unidades aquí o hacer un PAATC',
  'game.czWindowsModel.waitingWa':
    'La pila "?" enemiga: mostrar una unidad o renunciar al Wall Advantage',
  'game.czWindowsModel.waitingInterdict':
    'Las pilas "?" o unidades escondidas enemigas pueden desenmascararse para hacer Interdiction o forzar un cambio de ruta',
  'game.czWindowsModel.waitingSearchCasualty': 'El enemigo puede hacer un dr de bajas por registro',
  'game.czWindowsModel.waitingForceOut':
    'El enemigo puede desenmascarar un "?" o una unidad escondida para forzar a salir a tus unidades escondidas u ocultas',
  'game.czWindowsModel.waitingSniperForfeit':
    'El dr de francotirador enemigo es efectivo: el enemigo ataca, o renuncia a él para recolocar su ficha de francotirador',
  'game.czWindowsModel.waitingSniperReveal':
    'Tu francotirador compara el TEM de hexágonos equidistantes: el enemigo puede revelar allí fortificaciones escondidas',
  'game.czWindowsModel.waitingSniperCheck':
    'El ataque de tu francotirador está resuelto: el enemigo puede hacer un chequeo de francotirador contra tu francotirador',
  'game.czWindowsModel.spectatorSniperForfeit':
    'El dr de francotirador {owner} es efectivo: el bando {owner} ataca, o renuncia a él para recolocar su ficha de francotirador',
  'game.czWindowsModel.spectatorSniperReveal':
    'El francotirador {enemy} compara el TEM de hexágonos equidistantes: el bando {owner} puede revelar allí fortificaciones escondidas',
  'game.czWindowsModel.spectatorSniperCheck':
    'El ataque del francotirador {enemy} está resuelto: el bando {owner} puede hacer un chequeo de francotirador contra él',
  'game.czWindowsModel.spectatorChoice': 'Decisión del bando {owner} sobre "?"',
  'game.czWindowsModel.waitingChoice': 'Espera fija por una decisión sobre "?"',
  'game.czWindowsModel.ownerChoice': 'Una decisión sobre tus "?"',
  'game.czWindowsModel.barSideSniper':
    'Espera fija por la decisión de francotirador del bando {side}',
  'game.czWindowsModel.barSide': 'Espera fija por la decisión del bando {side} sobre "?"',
  'game.czWindowsModel.barMineSniper': 'Espera fija por tu decisión de francotirador',
  'game.czWindowsModel.barOtherSniper':
    'Espera fija por la decisión de francotirador del otro bando',
  'game.czWindowsModel.yes': 'SÍ',
  'game.czWindowsModel.no': 'NO',
  'game.czWindowsModel.checksTag': { one: '{count} CHEQUEO', other: '{count} CHEQUEOS' },
  'game.czWindowsModel.checksHint': {
    one: 'Tira {count} chequeo de nivel de moral 7; una pila de señuelos se retira al primer fallo o Pin (A12.14); una pila real tira por sus unidades',
    other:
      'Tira {count} chequeos de nivel de moral 7; una pila de señuelos se retira al primer fallo o Pin (A12.14); una pila real tira por sus unidades',
  },
  'game.czWindowsModel.stripYes':
    'Desenmascararse un momento: tu unidad se muestra, conserva su "?", y el "?" enemigo se retira (A12.14)',
  'game.czWindowsModel.stripNo': 'Conservar tu "?": el enemigo conserva el suyo',
  'game.czWindowsModel.paatcYes':
    'Revelar la pila y las unidades escondidas aquí en vez de hacer el PAATC (A12.41); no pasa nada donde nada lo haría',
  'game.czWindowsModel.paatcNo':
    'Hacer el PAATC combinado (una pila de señuelos con nivel de moral 7); las unidades escondidas que lo pasan siguen escondidas (A12.41, A12.3); no se tira nada donde nada lo haría',
  'game.czWindowsModel.waYes':
    'Mostrar un momento una unidad que no sea señuelo y conservar el Wall Advantage (B9.324)',
  'game.czWindowsModel.waNo': 'Renunciar al Wall Advantage (B9.324)',
  'game.czWindowsModel.forceOutYes':
    'Desenmascararse un momento: una unidad tuya que vea un Gun enemigo escondido fuera de terreno de ocultación, un vehículo oculto o un Gun no emplazado fuera de él o en Motion, o un vehículo escondido en un bosque-camino o huerto-camino, se muestra (conserva su "?"; una escondida pasa bajo un "?") y el enemigo queda al descubierto (A12.14, A12.34, A12.2, A12.3)',
  'game.czWindowsModel.forceOutNo': 'Mantener tus "?" y unidades escondidas como están',
  'game.czWindowsModel.attackTag': 'ATACAR',
  'game.czWindowsModel.attackHint': 'Usar el dr efectivo: el francotirador ataca (A14.2, A14.3)',
  'game.czWindowsModel.forfeitTag': 'RENUNCIAR · MOVER EL FRANCOTIRADOR',
  'game.czWindowsModel.forfeitHint':
    'Renunciar a este ataque y recolocar la ficha de francotirador, con los mismos requisitos de colocación (A14.2)',
  'game.czWindowsModel.searchCasualtyYes':
    'Tirar el dr de bajas por registro: un dr final ≤ 1 causa una reducción por bajas a una unidad que registra (A12.154); no se tira nada donde nada da derecho a ello',
  'game.czWindowsModel.searchCasualtyNo': 'No hacer dr de bajas',
  'game.czWindowsModel.stayHiddenTag': 'SEGUIR ESCONDIDO',
  'game.czWindowsModel.denyTag': 'NEGAR',
  'game.czWindowsModel.stayHiddenHint': 'Seguir escondido, después de todo',
  'game.czWindowsModel.denyHint':
    'Renunciar al HIP bajo un "?" para negar al enemigo la ganancia de "?" (A12.32)',
  'game.czWindowsModel.denyNoneTag': 'TODOS SIGUEN ESCONDIDOS',
  'game.czWindowsModel.denyNoneHint':
    'Todas las unidades escondidas siguen escondidas; el enemigo puede ganar "?" (A12.32)',
  'game.czWindowsModel.fortifiedBuilding': 'Location de edificio fortificado',
  'game.czWindowsModel.keepHiddenTag': 'MANTENER ESCONDIDO',
  'game.czWindowsModel.revealTag': 'REVELAR',
  'game.czWindowsModel.keepHiddenHint': 'Mantener escondido el {what}, después de todo',
  'game.czWindowsModel.revealHint':
    'Revelar el {what}: su TEM cuenta entonces en la comparación del francotirador (A14.21, A12.33)',
  'game.czWindowsModel.revealNoneTag': 'MANTENER TODO ESCONDIDO',
  'game.czWindowsModel.revealNoneHint':
    'No revelar nada: la comparación usa lo que ve el enemigo (A14.21)',
  'game.czWindowsModel.leaveOutTag': 'EXCLUIR',
  'game.czWindowsModel.joinCheckTag': 'UNIRSE AL CHEQUEO',
  'game.czWindowsModel.leaveOutHint': '{unit} no hace el chequeo de francotirador, después de todo',
  'game.czWindowsModel.joinCheckHint':
    '{unit} se une al chequeo de francotirador y queda TI (A14.4, A4.8); un "?" se pierde en una LOS enemiga en Good Order (A12.141)',
  'game.czWindowsModel.checkGoTag': 'CHEQUEO DE FRANCOTIRADOR · DRM {drm}',
  'game.czWindowsModel.checkGoHint':
    'Un solo DR combinado: un DR final ≤ 2 elimina al francotirador enemigo, un 3 lo deja pinned; cada unidad participante queda TI (A14.4)',
  'game.czWindowsModel.checkGoHintWhy':
    'Un solo DR combinado ({why}): un DR final ≤ 2 elimina al francotirador enemigo, un 3 lo deja pinned; cada unidad participante queda TI (A14.4)',
  'game.czWindowsModel.noCheckTag': 'SIN CHEQUEO',
  'game.czWindowsModel.noCheckHint':
    'No hacer chequeo de francotirador: ninguna unidad queda TI (A14.4)',
  'game.czWindowsModel.keepTag': 'CONSERVAR "?"',
  'game.czWindowsModel.unmaskTag': 'DESENMASCARAR',
  'game.czWindowsModel.keepHint': 'Conservar este "?"',
  'game.czWindowsModel.interdictStackHint':
    'Renunciar a este "?" para hacer Interdiction o forzar un cambio de ruta (A10.533)',
  'game.czWindowsModel.interdictUnitHint':
    'Renunciar al HIP y pasar a ser conocida para hacer Interdiction o forzar un cambio de ruta (A12.32, A10.533)',
  'game.czWindowsModel.keepAllTag': 'CONSERVAR TODO',
  'game.czWindowsModel.keepAllHint':
    'Conservar todos los "?" y dejar escondidas todas las unidades escondidas: ninguna Interdiction ni cambio de ruta por su parte (A10.533)',
  'game.czWindowsModel.orderStrip': 'Desenmascarar para quitar "?"',
  'game.czWindowsModel.stackStripOn':
    'Activado: cuando actúa un "?" enemigo que esta pila ve a 16 hexágonos o menos, una unidad real de aquí se muestra un momento (conserva su "?") para que el del enemigo se retire (A12.14)',
  'game.czWindowsModel.stackStripOff':
    'Desactivado: cuando actúa un "?" enemigo que esta pila ve a 16 hexágonos o menos, una unidad real de aquí se muestra un momento (conserva su "?") para que el del enemigo se retire (A12.14)',
  'game.czWindowsModel.rollsAs': {
    one: 'Tira como {count} unidad',
    other: 'Tira como {count} unidades',
  },
  'game.czWindowsModel.rollsAsHint': {
    one: 'Atacada fuera de toda LOS enemiga, esta pila de señuelos declara {count} chequeo de nivel de moral 7 (A12.14); haz clic para {next}',
    other:
      'Atacada fuera de toda LOS enemiga, esta pila de señuelos declara {count} chequeos de nivel de moral 7 (A12.14); haz clic para {next}',
  },
  'game.czWindowsModel.orderPaatc': 'Revelar en vez de PAATC',
  'game.czWindowsModel.stackPaatcOn':
    'Activado: un vehículo enemigo que entre aquí encuentra la pila revelada (A12.41)',
  'game.czWindowsModel.stackPaatcOff':
    'Desactivado: un vehículo enemigo que entre aquí obliga a la pila a hacer el PAATC combinado (una pila de señuelos con nivel de moral 7) (A12.41)',
  'game.czWindowsModel.orderWa': 'Mostrar para conservar WA',
  'game.czWindowsModel.stackWaOn':
    'Activado: a un enemigo que reclame el Wall Advantage contra esta pila se le muestra una unidad que no es señuelo y se le niega (B9.324)',
  'game.czWindowsModel.stackWaOff':
    'Desactivado: un enemigo que reclame el Wall Advantage contra esta pila lo obtiene (B9.324)',
  'game.czWindowsModel.orderForceOut': 'Desenmascarar para forzar a salir',
  'game.czWindowsModel.stackForceOutOn':
    'Activado: al inicio de cada RPh, una unidad real de aquí que vea un Gun enemigo escondido fuera de terreno de ocultación, o un vehículo oculto fuera de él o en Motion, se muestra un momento (conserva su "?") y lo obliga a salir (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.stackForceOutOff':
    'Desactivado: al inicio de cada RPh, una unidad real de aquí que vea un Gun enemigo escondido fuera de terreno de ocultación, o un vehículo oculto fuera de él o en Motion, sigue enmascarada (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.orderInterdict': 'Desenmascarar para Interdiction',
  'game.czWindowsModel.stackInterdictOn':
    'Activado: en el paso de huida del enemigo, y al terminar cada huida enemiga en su LOS, esta pila renuncia a su "?" para hacer Interdiction y forzar cambios de ruta (A10.533)',
  'game.czWindowsModel.stackInterdictOff':
    'Desactivado: en el paso de huida del enemigo, y al terminar cada huida enemiga en su LOS, esta pila conserva su "?" (A10.533)',
  'game.czWindowsModel.hiddenStripOn':
    'Activado: esta unidad escondida pasa bajo un "?" y se muestra un momento cuando actúa un "?" enemigo que ve (A12.14; Q&A de A12.31 y A12.32)',
  'game.czWindowsModel.hiddenStripOff':
    'Desactivado: esta unidad escondida sigue escondida cuando actúa un "?" enemigo que ve (A12.14; Q&A de A12.31 y A12.32)',
  'game.czWindowsModel.hiddenForceOutOn':
    'Activado: al inicio de cada RPh, esta unidad escondida pasa bajo un "?", se muestra un momento y obliga a salir a un Gun enemigo escondido fuera de terreno de ocultación, o a un vehículo oculto fuera de él o en Motion, que vea (A12.14, A12.34)',
  'game.czWindowsModel.hiddenForceOutOff':
    'Desactivado: al inicio de cada RPh, esta unidad escondida sigue escondida ante un Gun enemigo escondido fuera de terreno de ocultación, o un vehículo oculto fuera de él o en Motion, que vea (A12.14, A12.34)',
  'game.czWindowsModel.hiddenInterdictOn':
    'Activado: en el paso de huida del enemigo, y al terminar cada huida enemiga en su LOS, esta unidad escondida renuncia al HIP y pasa a ser conocida para hacer Interdiction y forzar cambios de ruta (A12.32, A10.533)',
  'game.czWindowsModel.hiddenInterdictOff':
    'Desactivado: en el paso de huida del enemigo, y al terminar cada huida enemiga en su LOS, esta unidad escondida sigue escondida (A12.32, A10.533)',
  'game.czWindowsModel.orderDeny': 'Revelar para negar ganancia de "?"',
  'game.czWindowsModel.hiddenDenyOn':
    'Activado: al final del turno de jugador enemigo, esta unidad escondida renuncia al HIP bajo un "?" para negar al enemigo la ganancia de "?" (A12.32)',
  'game.czWindowsModel.hiddenDenyOff':
    'Desactivado: al final del turno de jugador enemigo, esta unidad escondida sigue escondida (A12.32)',
  'game.czWindowsModel.hiddenPaatcOn':
    'Activado: un vehículo enemigo que entre aquí encuentra esta unidad escondida revelada (A12.41, A12.3)',
  'game.czWindowsModel.hiddenPaatcOff':
    'Desactivado: un vehículo enemigo que entre aquí obliga a esta unidad escondida a hacer el PAATC combinado; si lo pasa, sigue escondida (A12.41, A12.3)',
  'game.czWindowsModel.unitOrder': '{unit}: {order}',
  'game.ordnance.removedOnX': 'X{x}: se retira con un DR de TH original ≥ {x}',
  'game.ordnance.oneShot': 'un solo disparo',
  'game.ordnance.malfunctionsOnB': 'B{b}: se avería con un DR de TH original ≥ {b}',
  'game.compass.n': 'N',
  'game.compass.ne': 'NE',
  'game.compass.e': 'E',
  'game.compass.se': 'SE',
  'game.compass.s': 'S',
  'game.compass.sw': 'SO',
  'game.compass.w': 'O',
  'game.compass.nw': 'NO',
  'game.ordnance.spine': 'vértice {spine}',
  'game.ordnance.awayFromMap': 'hacia el {direction} (fuera del mapa)',
  'game.ordnance.off': 'fuera',
  'game.ordnance.directedBy': '{shot} · dirigido por {leader}',
  'game.ordnance.directedHint':
    '{hint}; el DRM de liderazgo de {leader} modifica el DR de To Hit, y no dirige ningún otro fuego en esta fase',
  'game.spotters.entry': 'Designar un Spotter para el {mortar}…',
  'game.spotters.entryOne': 'Designar a {spotter} como Spotter del {mortar}',
  'game.spotters.entrySpotted': 'Spotter del {mortar}: {spotter}',
  'game.spotters.hint':
    'Una unidad en Good Order en el hexágono del mortero o junto a él observa para él: el mortero puede entonces disparar a cualquier objetivo en la LOS del Spotter, con +2 al To Hit y un ROF menos, y observar es el uso de un SW por parte del Spotter (ASLRB C9.3)',
  'game.spotters.none':
    'Ninguna unidad en Good Order en el hexágono del mortero o junto a él puede ser su Spotter (ASLRB C9.3)',
  'game.spotters.tag': '{unit} observa',
  'game.spotters.tagHint': 'Designar a {unit} como Spotter del {mortar} (ASLRB C9.3)',
  'game.spotters.pickWho': '¿Quién observa para el {mortar}?',
  'game.spotters.spottedBy': '{shot} · observado por {spotter} (+2)',
  'game.spotters.spottedHint':
    '{hint}; trazado desde la LOS de {spotter} y sus Hindrances, +2 al To Hit y un ROF menos, y {spotter} usa un SW en esta fase (ASLRB C9.3, C9.31)',
  'game.ordnance.infantry': 'Infantería',
  'game.ordnance.area': 'Área',
  'game.ordnance.ife': 'IFE',
  'game.ordnance.canister': 'Canister',
  'game.ordnance.vehicle': 'Vehículo',
  'game.ordnance.shotLabel': '{type} · {ammo}',
  'game.ordnance.shotLabelDepletion': '{type} · {ammo} (agot. {depletion})',
  'game.ordnance.noVehicle': 'Ningún vehículo enemigo a la vista al que apuntar',
  'game.ordnance.latwEffect':
    '{toHit}; un impacto contra infantería en un edificio ataca en la columna de {fp} ({critical} con un impacto crítico, un 2 original); {removal}',
  'game.ordnance.heatTable': 'HEAT · tabla de To Hit de {type}',
  'game.ordnance.heatNoBackblast': 'HEAT · +2 al To Hit (sin Backblast)',
  'game.ordnance.heatBackblast': 'HEAT · asumir el Backblast',
  'game.ordnance.buildingDrm': 'Disparo desde un edificio: DRM +2 al To Hit; {effect}',
  'game.ordnance.buildingBackblast':
    'Disparo desde un edificio: todos los de este hexágono reciben un ataque de 1 FP con el dr de color, sin TEM; {effect}',
  'game.ordnance.latwVehicleEffect':
    '{toHit}; apunta a un vehículo enemigo: un impacto tira To Kill (HEAT TK {tk}) menos el factor de blindaje alcanzado; impacto crítico con un 2 original',
  'game.ordnance.vehicleHeat': 'Vehículo · HEAT',
  'game.ordnance.vehicleHeatNoBackblast': 'Vehículo · HEAT · +2 al To Hit (sin Backblast)',
  'game.ordnance.vehicleHeatBackblast': 'Vehículo · HEAT · asumir el Backblast',
  'game.ordnance.placesWpAll':
    'coloca WP (+2, dispersado +1); cada unidad de la Location, también las propias, hace un NMC (no un AFV CT abotonado)',
  'game.ordnance.placesWpHit':
    'coloca WP (+2, dispersado +1); las unidades alcanzadas hacen un NMC',
  'game.ordnance.placesSmoke': 'coloca Smoke (+3 en la PFPh, dispersado +2 en la DFPh)',
  'game.ordnance.hitColumn': 'un impacto ataca en la columna de {column}',
  'game.ordnance.hitColumnNoRof': 'un impacto ataca en la columna de {column}; sin ROF',
  'game.ordnance.ittHint': 'Tipo de blanco Infantería: TEM en el DR de To Hit',
  'game.ordnance.attSmokeHint': 'Tipo de blanco Área: números de To Hit en rojo',
  'game.ordnance.attHint': 'Tipo de blanco Área: números de To Hit en rojo, TEM en la IFT',
  'game.ordnance.gunHint': '{type}; {effect}',
  'game.ordnance.gunHintDepletion':
    '{type}; {effect}; número de agotamiento {depletion}: el Gun la tiene con un DR de TH original inferior a {depletion}, este disparo solo con {depletion}, nunca por encima (y entonces no ha disparado)',
  'game.ordnance.mgVehicleHint':
    'Apunta a un AFV enemigo en la fila All MG de To Hit, dentro del alcance normal de la MG ({range} hexágonos) y sin FP reducido a la mitad ({rule}): un impacto tira To Kill (TK {tk1} a 1 hexágono, {tk6} a 6) menos el factor de blindaje alcanzado; sin impacto crítico',
  'game.ordnance.vehicleHint':
    'Apunta a un vehículo enemigo: un impacto tira To Kill ({ammo} TK {tk1} a 1 hexágono, {tk6} a 6, {tk12} a 12) menos el factor de blindaje alcanzado; impacto crítico con un 2 original',
  'game.ordnance.deliberateImmobilization': 'Vehículo · {ammo} · inmovilización deliberada',
  'game.ordnance.deliberateImmobilizationHint':
    'Caso G +5 al To Hit, a 6 hexágonos o menos, solo si el TK# básico ({tk}) supera el AF de casco más bajo del objetivo y este no está Hull Down ni Immobilized: un impacto en el casco lo deja Immobilized, uno en la torreta no hace nada; sin DR de To Kill, sin DRM de adquisición (ASLRB C5.7-C5.72)',
  'game.ordnance.mpSplit': '{shot} · un MP',
  'game.ordnance.mpSplitHint':
    'Usa un MP que el vehículo gastó aquí, dé el Caso J que dé, y guarda el resto para más disparos (ASLRB C6.17: p. ej. J2, J1, J1, J, J con cinco MP); el disparo simple usa el menor número de MP para el mejor Caso J',
  'game.ordnance.latwWpEffect':
    'Tipo de blanco Área en su propia tabla de To Hit ({toHit}); el TEM del objetivo solo cuenta en el NMC por WP; WP agotado con un DR original ≥ {depletion} (ASLRB C13.46, C8.9)',
  'game.ordnance.wpNoBackblast': 'WP (agot. {depletion}) · +2 al To Hit (sin Backblast)',
  'game.ordnance.wpBackblast': 'WP (agot. {depletion}) · asumir el Backblast',
  'game.ordnance.ifeLabel': 'IFE ({fp} FP)',
  'game.ordnance.ifeHint': 'En la IFT como una ametralladora: sin tirada de To Hit, ROF uno menor',
  'game.ordnance.canisterLabel': 'Canister (C{depletion}, {fp} FP)',
  'game.ordnance.canisterHint':
    'Sin tirada de To Hit: disparada a un vértice a dos lados de hexágono, ataca en la IFT cada Location de allí; elige el vértice en el mapa',
  'game.sniper.sanNone':
    'Número de activación de francotirador: el Starter Kit no tiene francotiradores, así que no hay ninguno contra el que tirar',
  'game.sniper.san': 'Número de activación de francotirador {san} (ASLRB A14.1)',
  'game.sniper.sanBelow2':
    'Número de activación de francotirador {san}: menos de 2, así que este bando no tiene francotirador (ASLRB A14.01, A14.1)',
  'game.sniper.sanRemoved':
    'Número de activación de francotirador {now} ({printed} en la tarjeta): su francotirador fue eliminado hasta que el SAN bajó de 2, así que la ficha se retira y este bando no hace más ataques de francotirador (ASLRB A14.1, A14.4)',
  'game.sniper.sanActive':
    'Número de activación de francotirador {san}: un DR original de TH, MC, TC, IFT o atrincheramiento igual a él, hecho por el otro bando en una fase de fuego o en la MPh, provoca un ataque de francotirador (ASLRB A14.1)',
  'game.sniper.sanActiveReduced':
    'Número de activación de francotirador {now}; {printed} en la tarjeta, ahora {now} (ASLRB A14.4): un DR original de TH, MC, TC, IFT o atrincheramiento igual a él, hecho por el otro bando en una fase de fuego o en la MPh, provoca un ataque de francotirador (ASLRB A14.1)',
  'game.sniper.otherRepositions':
    '{side} renunció a un dr de francotirador efectivo y está recolocando la ficha de francotirador, en un hexágono desocupado a seis hexágonos o menos del mayor número posible de hexágonos ocupados por el enemigo, hasta seis (ASLRB A14.2).',
  'game.sniper.otherPlaces':
    '{side} está colocando la ficha de francotirador, en un hexágono desocupado a seis hexágonos o menos del mayor número posible de hexágonos ocupados por el enemigo, hasta seis. Aparece en el mapa una vez colocada (ASLRB A14.2).',
  'game.sniper.ruleAny':
    'cualquier hexágono desocupado, ya que no hay unidades enemigas en el mapa',
  'game.sniper.rule': {
    one: 'un hexágono desocupado a seis hexágonos o menos de {count} hexágono ocupado por el enemigo',
    other:
      'un hexágono desocupado a seis hexágonos o menos de {count} hexágonos ocupados por el enemigo',
  },
  'game.sniper.ruleMost': {
    one: 'un hexágono desocupado a seis hexágonos o menos de {count} hexágono ocupado por el enemigo, el máximo que alcanza cualquier hexágono',
    other:
      'un hexágono desocupado a seis hexágonos o menos de {count} hexágonos ocupados por el enemigo, el máximo que alcanza cualquier hexágono',
  },
  'game.sniper.moveConfirm': {
    one: 'Mover la ficha de francotirador a {hex}: a seis hexágonos o menos de {count} hexágono ocupado por el enemigo (ASLRB A14.2)',
    other:
      'Mover la ficha de francotirador a {hex}: a seis hexágonos o menos de {count} hexágonos ocupados por el enemigo (ASLRB A14.2)',
  },
  'game.sniper.placeConfirm': {
    one: 'Colocar la ficha de francotirador en {hex}: a seis hexágonos o menos de {count} hexágono ocupado por el enemigo (ASLRB A14.2)',
    other:
      'Colocar la ficha de francotirador en {hex}: a seis hexágonos o menos de {count} hexágonos ocupados por el enemigo (ASLRB A14.2)',
  },
  'game.sniper.moveNote':
    'Tu dr de francotirador efectivo se pierde: mueve tu ficha de francotirador a un hexágono verde, {rule} (ASLRB A14.2). Elige uno y pulsa ✓ MOVER FRANCOTIRADOR.',
  'game.sniper.placeNote':
    'Coloca tu ficha de francotirador en un hexágono verde, {rule} (ASLRB A14.2). Elige uno y pulsa ✓ COLOCAR FRANCOTIRADOR.',
  'game.sniper.czStack': 'la pila "?"',
  'game.sniper.randomSelection': 'Selección aleatoria',
  'game.sniper.concealedUnit': 'unidad oculta {n}',
  'game.sniper.unseenUnit': 'unidad no vista {n}',
  'game.sniper.inherentCrew': 'la crew inherente de {vehicle}',
  'game.sniper.sideSniper': 'el francotirador {side}',
  'game.sniper.enemySniper': 'el francotirador enemigo',
  'game.sniper.locLevel': '{hex} nivel {level}',
  'game.sniper.locNamed': '{hex} ({name})',
  'game.sniper.locGround': '{hex} nivel del suelo',
  'game.sniper.whatHex':
    'el hexágono que atacar entre {hexes}, equidistantes con el TEM más bajo (ASLRB A14.21)',
  'game.sniper.whatLocation': 'la Location que atacar en {hex} (ASLRB A14.2)',
  'game.sniper.whatPick':
    'el francotirador enemigo o una crew CE como objetivo, o selección aleatoria, en {location} (ASLRB A14.2)',
  'game.sniper.whatTied':
    'qué objetivo empatado recibe el dr de francotirador; cada uno de los demás recibe un nuevo dr de francotirador (ASLRB A14.2)',
  'game.sniper.otherChooses': 'El francotirador {side} elige {what}.',
  'game.sniper.attackTag': 'ATACAR',
  'game.sniper.attacksHex':
    'El francotirador ataca {hex}: equidistante, con el TEM más bajo (ASLRB A14.21)',
  'game.sniper.chooseHex': 'Elige {what}: haz clic en un hexágono verde o en su control ◎ ATACAR.',
  'game.sniper.levelTag': 'NIVEL {level}',
  'game.sniper.groundTag': 'SUELO',
  'game.sniper.attack': 'Atacar a {target} (ASLRB A14.2)',
  'game.sniper.randomTag': 'SELECCIÓN ALEATORIA',
  'game.sniper.randomHint':
    'Un dr por cada objetivo elegible de la Location; se ataca al más alto, y a todos los que empaten (ASLRB A.9, A14.2)',
  'game.sniper.tiedTakes':
    '{target} recibe el dr de francotirador; los demás reciben cada uno uno nuevo (ASLRB A14.2)',
  'game.sniper.choose': 'Elige {what}.',
  'game.sniper.forfeitOrder': 'Renunciar a un dr efectivo para recolocar',
  'game.sniper.forfeitPinned':
    'Pinned: este francotirador renuncia a todo ataque y recolocación posterior en este turno de jugador (ASLRB A14.31); la orden vuelve a aplicarse cuando deje de estar pinned',
  'game.sniper.forfeitOn':
    'Activado. Orden permanente para la ventana de renuncia cuando no se te pregunta ("Preguntar cada vez" te la plantea). Activado: un dr de francotirador efectivo (1 o 2) se pierde y la ficha se recoloca. Desactivado: un dr de francotirador efectivo ataca (ASLRB A14.2)',
  'game.sniper.forfeitOff':
    'Desactivado. Orden permanente para la ventana de renuncia cuando no se te pregunta ("Preguntar cada vez" te la plantea). Activado: un dr de francotirador efectivo (1 o 2) se pierde y la ficha se recoloca. Desactivado: un dr de francotirador efectivo ataca (ASLRB A14.2)',
  'game.sniper.revealOrder': 'Revelar fortificaciones para su objetivo alternativo',
  'game.sniper.revealNone':
    'No tienes ninguna fortificación escondida (atrincheramiento, búnker o Location de edificio fortificado) cuyo TEM pudiera añadirse al revelarla (ASLRB A14.21, A12.33)',
  'game.sniper.revealOn':
    'Activado. Orden permanente para la ventana de revelación cuando no se te pregunta. Activado: cuando este francotirador compara hexágonos equidistantes, toda fortificación escondida tuya entre ellos se revela y su TEM cuenta. Desactivado: tus fortificaciones escondidas siguen escondidas; la comparación usa lo que ve el enemigo (ASLRB A14.21, A12.33)',
  'game.sniper.revealOff':
    'Desactivado. Orden permanente para la ventana de revelación cuando no se te pregunta. Activado: cuando este francotirador compara hexágonos equidistantes, toda fortificación escondida tuya entre ellos se revela y su TEM cuenta. Desactivado: tus fortificaciones escondidas siguen escondidas; la comparación usa lo que ve el enemigo (ASLRB A14.21, A12.33)',
  'game.sniper.checkOrder': 'Chequeo de francotirador con todas las unidades elegibles',
  'game.sniper.checkOn':
    'Activado. Orden permanente para un chequeo de francotirador sin respuesta: el chequeo se te plantea tras cada ataque efectivo de este francotirador. Activado: todas las unidades elegibles de la Location objetivo lo hacen (cada una queda TI). Desactivado: no se hace ningún chequeo (ASLRB A14.4)',
  'game.sniper.checkOff':
    'Desactivado. Orden permanente para un chequeo de francotirador sin respuesta: el chequeo se te plantea tras cada ataque efectivo de este francotirador. Activado: todas las unidades elegibles de la Location objetivo lo hacen (cada una queda TI). Desactivado: no se hace ningún chequeo (ASLRB A14.4)',
  'game.demolition.drmMotion': '+2 Motion',
  'game.demolition.drmCx': '+1 lanzador CX',
  'game.demolition.drmCe': '+1 CE',
  'game.demolition.drmHullFront': '+1 frontal del casco',
  'game.demolition.drmRearOwnHex': '-1 trasera (desde su propio hexágono)',
  'game.demolition.drmHullRear': '-1 trasera del casco',
  'game.demolition.drmImmobile': '-2 inmóvil',
  'game.demolition.pillboxIn': 'el búnker de {hex}',
  'game.demolition.hexLevel': '{hex} nivel {level}',
  'game.demolition.ownSpared':
    'su propia Location, dos o más niveles por encima, no es atacada (ASLRB A23.6 EXC)',
  'game.demolition.ownAttacked':
    'luego también es atacada su propia Location {location}, +3, todas las unidades de allí (ASLRB A23.6)',
  'game.demolition.ownAttackedAfph':
    'luego también es atacada su propia Location {location}, +3 +1, todas las unidades de allí (ASLRB A23.6)',
  'game.demolition.throws':
    '{name} la lanza (X# {x}: un DR original ≥ {x} en el primer ataque es una avería, sin ataque; ASLRB A23.4): {own}; 30 FP, sin liderazgo ni Hindrance (A23.1); un uso de SW, su único FT/DC del turno de jugador (A22.3)',
  'game.demolition.unitWhy': '{unit}: {why}',
  'game.demolition.throwerX': '{unit} X# {x}',
  'game.demolition.throwerXPosition': '{unit} X# {x}, DR de posición {position}',
  'game.demolition.chooseThrower': 'Elige el lanzador en el mapa: {throwers}.',
  'game.demolition.thenOwn':
    'Luego también es atacada la propia Location del lanzador, +3, todas las unidades de allí, salvo que esté dos o más niveles por encima (ASLRB A23.6)',
  'game.demolition.thenOwnAfph':
    'Luego también es atacada la propia Location del lanzador, +3 +1, todas las unidades de allí, salvo que esté dos o más niveles por encima (ASLRB A23.6)',
  'game.demolition.throw': 'Lanzar DC',
  'game.demolition.plainLead':
    'La columna de 30 FP en {location}, +2 y su TEM, todas las unidades enemigas de allí; un AFV allí no sufre daño salvo que se predesigne (Q&A de A23.6).',
  'game.demolition.plainLeadAfph':
    'La columna de 30 FP en {location}, +2 +1 (AFPh, ASLRB A23.62) y su TEM, todas las unidades enemigas de allí; un AFV allí no sufre daño salvo que se predesigne (Q&A de A23.6).',
  'game.demolition.plainLeadMoving':
    'La columna de 30 FP en {location}, +2 y su TEM, todas las unidades enemigas de allí que estén moviendo (A8.1); un AFV allí no sufre daño salvo que se predesigne (Q&A de A23.6).',
  'game.demolition.plainLeadAfphMoving':
    'La columna de 30 FP en {location}, +2 +1 (AFPh, ASLRB A23.62) y su TEM, todas las unidades enemigas de allí que estén moviendo (A8.1); un AFV allí no sufre daño salvo que se predesigne (Q&A de A23.6).',
  'game.demolition.throwAt': 'Lanzar DC contra {vehicle}',
  'game.demolition.afvLead':
    'Predesigna el AFV: un DR de posición {position}: ≤ 5 su AF aéreo, 6–8 su AF, luego un DR de To Kill con TK {tk} (+1 trasera); 9–11 un nuevo DR contra su crew vulnerable; ≥ 12 Area Fire contra las demás unidades no blindadas de allí (ASLRB A23.5, C7.346).',
  'game.demolition.afvLeadEach':
    'Predesigna el AFV: un DR de posición (el de cada lanzador, en su control): ≤ 5 su AF aéreo, 6–8 su AF, luego un DR de To Kill con TK {tk} (+1 trasera); 9–11 un nuevo DR contra su crew vulnerable; ≥ 12 Area Fire contra las demás unidades no blindadas de allí (ASLRB A23.5, C7.346).',
  'game.demolition.tagNoThrow': '{unit} · NO PUEDE LANZAR',
  'game.demolition.tagX': '{unit} · X# {x}',
  'game.demolition.tagXPosition': '{unit} · X# {x} · posición {drm}',
  'game.demolition.positionDr': 'DR de posición {position} (ASLRB A23.5, C7.346).',
  'game.demolition.setWords1':
    'Gasta todos sus MF en esta Location, como Hazardous Movement (-2 a los ataques contra ella, sin FFMO/FFNAM), nunca como Assault Move; tras el Defensive First Fire contra ella, un dr ≤ su US# (Squad 3, HS o crew 2, SMC 1) la coloca, salvo que para entonces esté desmoralizada o pinned.',
  'game.demolition.setWords2':
    'Puede detonarse a partir de un turno de jugador posterior, solo por esta unidad, a 2–6 hexágonos de distancia y en LOS (ASLRB A23.7, A4.62, A1.6)',
  'game.demolition.setsDc': '{unit} coloca la DC (dr ≤ {need}).',
  'game.demolition.setterNeed': '{unit} dr ≤ {need}',
  'game.demolition.chooseSetters': 'Elige en el mapa: quién la coloca ({setters}).',
  'game.demolition.chooseSettersLeader':
    'Elige en el mapa: quién la coloca ({setters}), y luego si un leader ayuda (gasta todos sus MF con ella; su modificador ayuda al dr).',
  'game.demolition.chooseSetterLeader':
    'Elige en el mapa: {unit} (dr ≤ {need}), y luego si un leader ayuda (gasta todos sus MF con ella; su modificador ayuda al dr).',
  'game.demolition.set': 'Colocar DC (todos los MF, Hazardous Movement)',
  'game.demolition.tagNo': '{unit} · NO',
  'game.demolition.tagNeed': '{unit} · dr ≤ {need}',
  'game.demolition.setterHint': '{unit} coloca la DC: dr ≤ {need} (su US#).',
  'game.demolition.tagAssists': '{unit} ayuda ({drm}): dr ≤ {need}',
  'game.demolition.assistHint':
    '{leader} ayuda: su {drm} modifica el dr, así que {setter} la coloca con un dr ≤ {need}; él también gasta allí todos sus MF, como Hazardous Movement, y no puede detonarla (ASLRB A23.7, A10.7; Q&A de A23.7)',
  'game.demolition.tagNoLeader': 'sin leader: dr ≤ {need}',
  'game.demolition.setsAlone': '{unit} la coloca solo: dr ≤ {need} (su US#)',
  'game.demolition.detonate': 'Detonar DC colocada',
  'game.demolition.detonatorNtc': '{unit}: NTC {need}',
  'game.demolition.ntc': 'un NTC',
  'game.demolition.ntcMorale': 'un NTC, DR ≤ {need} (moral {morale})',
  'game.demolition.ntcMoraleLeader': 'un NTC, DR ≤ {need} (moral {morale}, liderazgo {drm})',
  'game.demolition.itsDetonator': 'Su detonador',
  'game.demolition.detonatorTakes':
    '{who} hace {ntc}; lo pase o no, es su uso de SW y su único FT/DC del turno de jugador.',
  'game.demolition.detonatePassed':
    'Si lo pasa, la DC colocada ataca a las unidades enemigas de {location} en la columna 36+ (16 contra ocultas) a -3, sin TEM; DR + 1 por cada unidad enemiga allí ≥ {x} es una avería; un KIA final convierte en escombros una Location de edificio; deja 12 de Residual FP en Defensive First Fire (ASLRB A23.7, A23.71; Q&A de A23.7)',
  'game.demolition.cardBase':
    '36 FP en la IFT a -3, sin TEM (columna 16 contra ocultas); nunca se recupera; se retira mediante el despeje de la DC colocada (ASLRB A23.71, A23.72, B24.75)',
  'game.demolition.cardEnemy':
    'DC colocada por el enemigo: la detona una unidad suya a 2–6 hexágonos en LOS con un NTC',
  'game.demolition.cardHidden':
    'escondida al enemigo hasta que se registre o se detone (ASLRB A23.72, A12.152)',
  'game.demolition.cardChoose':
    'DC colocada: indica qué HS conserva su detonación (clic derecho en su hexágono) (Q&A de ASLRB A23.7)',
  'game.demolition.cardGone':
    'DC colocada: ninguna unidad puede detonarla, su detonador ya no está y la capacidad nunca se transfiere (Q&A de ASLRB A23.7)',
  'game.demolition.cardDetonator': {
    one: 'DC colocada (ASLRB A23.7): detonador {unit} en {hex}, a {count} hexágono',
    other: 'DC colocada (ASLRB A23.7): detonador {unit} en {hex}, a {count} hexágonos',
  },
  'game.demolition.cardDetonatorNtc': {
    one: 'DC colocada (ASLRB A23.7): detonador {unit} en {hex}, a {count} hexágono, NTC ≤ {need}',
    other:
      'DC colocada (ASLRB A23.7): detonador {unit} en {hex}, a {count} hexágonos, NTC ≤ {need}',
  },
  'game.demolition.cardMalfunctionsTurn':
    'se avería con DR + 1 por cada unidad enemiga aquí ≥ {x} · colocada en el turno {turn}',
  'game.demolition.cardMalfunctionsBefore':
    'se avería con DR + 1 por cada unidad enemiga aquí ≥ {x} · colocada antes de la partida',
  'game.mgRules.noLanesSk': 'No hay Fire Lanes en el Starter Kit (ASLRB A9.22)',
  'game.mgRules.laneBox': 'Fire Lane ({mg})',
  'game.mgRules.laneHint':
    'Se declara con este ataque; tras los dados, colócala a lo largo de un Hex Grain (o Alternate Hex Grain) que pase por el objetivo, en él o más allá (ASLRB A9.22)',
  'game.mgRules.fire': 'Disparar',
  'game.mgRules.fireLays': {
    one: '{base} ({mgs} establece una Fire Lane)',
    other: '{base} ({mgs} establecen cada una una Fire Lane)',
  },
  'game.mgRules.directing': '{leader} dirige este ataque',
  'game.mgRules.helps':
    '{helper} ayuda a disparar la {mg}: FP completo; pierde su liderazgo en esta fase (A9.12)',
  'game.mgRules.helpsHint':
    'Dos SMC apilados juntos disparan una MG con el FP completo; un SMC solo la dispara como Area Fire ({rule})',
  'game.mgRules.fireLane': 'Disparar + Fire Lane ({mg})',
  'game.mgRules.fireLaneWith': 'Disparar + Fire Lane ({mg}) con {helper}',
  'game.mgRules.fireWith': 'Disparar la {mg} con {helper} (FP completo)',
  'game.mgRules.fireWithBoth': 'Disparar la {mg} con {holder} y {helper} (FP completo)',
  'game.mgRules.hexGrain': 'Hex Grain',
  'game.mgRules.altLeft': 'Alternate Hex Grain, izquierda',
  'game.mgRules.altRight': 'Alternate Hex Grain, derecha',
  'game.mgRules.placement': '{grain} hacia {hex}',
  'game.mgRules.chip': 'FL {id} {fp}',
  'game.mgRules.pill': 'Fire Lane {id}: {fp} FP',
  'game.mgRules.pillDrm': 'Fire Lane {id}: {fp} FP, {drm}',
  'game.mgRules.peekFp':
    'Fire Lane {id}: {fp} FP de la {mg} en {hex}; ataca después del Residual FP del hexágono (A9.222)',
  'game.mgRules.peekFpCounter':
    'Fire Lane {id}: {fp} FP de la {mg} en {hex}; ataca después del Residual FP del hexágono; su ficha está aquí (A9.222)',
  'game.mgRules.peekNone':
    'Fire Lane {id}: sin FP aquí (fuera de la LOS o del alcance normal de la {mg}) (A9.22)',
  'game.mgRules.peekNoneCounter':
    'Fire Lane {id}: sin FP aquí (fuera de la LOS o del alcance normal de la {mg}); su ficha está aquí (A9.22)',
  'game.mgRules.laneAt': 'Fire Lane {id}: {fp} FP (A9.22)',
  'game.mgRules.snap': 'Fire Lane {id}: Snap Shot en {from}-{to} ({fp} FP, sin reducir a la mitad)',
  'game.mgRules.snapHint':
    'En el lado de hexágono cruzado a lo largo de su línea de fuego: sin TEM, FFNAM ni FFMO del hexágono en el que se entra; su FP no se reduce a la mitad (ASLRB A9.221)',
  'game.mgRules.inHex': 'Fire Lane {id}: en {location} ({fp} FP)',
  'game.mgRules.inHexHint':
    'El ataque de la Fire Lane en la Location en la que se entra, con su TEM, FFNAM y FFMO; se aplica si pasas (ASLRB A9.221, A9.222)',
  'game.mgRules.arcUp': 'Campo de tiro: solo escaleras arriba (A9.21)',
  'game.mgRules.arcDown': 'Campo de tiro: solo escaleras abajo (A9.21)',
  'game.mgRules.arcFixed': 'Campo de tiro: arco cubierto fijo en esta fase (A9.21)',
  'game.mgRules.assemble': 'Montar {name} (A9.8)',
  'game.mgRules.dismantle': 'Desmontar {name} (A9.8)',
  'game.mgRules.assembleHint':
    'Volver a montarla: un uso del SW con todo su ROF en esta fase (ASLRB A9.8)',
  'game.mgRules.dismantleHint':
    'La mitad de sus PP (un mortero de 76-82mm, un SW de cinco PP); no puede disparar hasta volver a montarse, pero una MMG/HMG alemana dispara como LMG; un uso del SW en esta fase (ASLRB A9.8)',
  'game.mgRules.malfunction': 'Averiar {name} (A9.73)',
  'game.mgRules.malfunctionHint':
    'En lugar de dispararla: se gira a su cara averiada, se repara como cualquier otra (ASLRB A9.73)',
  'game.humanWave.open': 'Oleada humana…',
  'game.humanWave.openHint':
    'Organiza una oleada humana en el mapa: haz clic en tus hexágonos para marcar sus unidades, luego en el hexágono enemigo al que se dirige y luego en una ficha de dirección HW (ASLRB A25.23, A25.231)',
  'game.humanWave.noneNow': 'No se puede declarar ninguna oleada humana ahora (ASLRB A25.23)',
  'game.humanWave.pickTarget':
    'Haz clic en el hexágono enemigo al que se dirige la oleada humana (ASLRB A25.23)',
  'game.humanWave.pickGrain':
    'Elige un Hex Grain: haz clic en una de las fichas de dirección HW del mapa (ASLRB A25.231)',
  'game.humanWave.declare': {
    one: 'Declarar oleada humana ({mmc} MMC, {count} hexágono)',
    other: 'Declarar oleada humana ({mmc} MMC, {count} hexágonos)',
  },
  'game.humanWave.declareHint':
    'Hacia {hex}: cada unidad marcada mueve por impulsos en la dirección HW con 8 MF, +1 a la moral y descuidada durante el turno de jugador, exenta de pins, PAATC y Heat of Battle (ASLRB A25.23-A25.234)',
  'game.humanWave.mustEnter':
    '{unit} debe entrar en una Location con una unidad enemiga conocida (ASLRB A25.233)',
  'game.humanWave.mayNotEnter':
    '{unit} no puede entrar en {hex} en este impulso: solo en sus Locations delanteras, o en una Location lateral con una unidad enemiga (ASLRB A25.2311)',
  'game.humanWave.forwardTo': 'Adelante a',
  'game.humanWave.sideTo': 'Lateral a',
  'game.humanWave.upDownTo': 'Arriba/abajo a',
  'game.humanWave.beneathWire': 'Bajo la alambrada',
  'game.humanWave.outOfEntrenchment': 'Fuera del atrincheramiento',
  'game.humanWave.beneathEntrenchment': 'Dentro del atrincheramiento',
  'game.humanWave.optionWire': '{unit}: {option} (dr de salida)',
  'game.humanWave.optionWireOnly': '{unit}: {option} (dr de salida) (su única opción)',
  'game.humanWave.optionCost': '{unit}: {option} · {cost} MF',
  'game.humanWave.optionCostOnly': '{unit}: {option} · {cost} MF (su única opción)',
  'game.humanWave.forcedHint': 'Forzada hacia la unidad enemiga conocida (ASLRB A25.233)',
  'game.humanWave.wireHint':
    'Su propio dr de salida de la alambrada: los MF que cuesta son los del impulso si son los más altos (ASLRB B26.4, A25.232)',
  'game.humanWave.optionHint': 'Su única acción en este impulso (ASLRB A25.232)',
  'game.humanWave.stays': '{unit}: se queda en este impulso',
  'game.humanWave.drop': '{unit}: soltar {sw}',
  'game.humanWave.dropHint':
    'Soltar un SW no cuesta MF: se permite en cualquier impulso (ASLRB D14.31)',
  'game.humanWave.fireHere': 'Disparar ahora a esta Location de la oleada humana',
  'game.humanWave.turnTo':
    'Pasar primero a {hex}; la Location que dejas vuelve a salir después (ASLRB D14.32)',
  'game.humanWave.inTurnHint':
    '{hex} sale en su orden: una Location que ya has dejado o a la que has vuelto no se deja de nuevo (ASLRB D14.32)',
  'game.humanWave.inTurn': '{hex} sale en su orden (ASLRB D14.32)',
  'game.humanWave.impulseOverTitle':
    'Impulso {impulse} de la oleada humana terminado: ¿Defensive First Fire?',
  'game.humanWave.panelTitle': 'Oleada humana — impulso {impulse}',
  'game.humanWave.panelText1':
    'Su oleada humana hacia {hex}: cada unidad HW hace una cosa por impulso.',
  'game.humanWave.panelText2':
    'Al final de cada impulso puedes disparar a las unidades HW en cada Location en la que estén, una Location cada vez (ASLRB A25.23, D14.32).',
  'game.humanWave.callout': 'Impulso {impulse} de la oleada humana terminado · First Fire en {at}',
  'game.humanWave.cardActive':
    'Oleada humana: 8 MF por impulso, moral +1, descuidada; sin pin, PAATC ni Heat of Battle (ASLRB A25.23)',
  'game.humanWave.cardTurn':
    'Oleada humana en este turno de jugador: moral +1 salvo si está desmoralizada, descuidada (ASLRB A25.23)',
  'game.humanWave.cardRange':
    'Ficha de alcance: no puede entrar en un hexágono más alejado del Hex Grain HW (ASLRB A25.2321)',
  'game.movementEntries.minimumMove': {
    one: 'Movimiento mínimo a {hex} ({cost} MF): {units} termina pinned y CX (A4.134)',
    other: 'Movimiento mínimo a {hex} ({cost} MF): {units} terminan pinned y CX (A4.134)',
  },
  'game.movementEntries.moveInto': 'Mover a {hex}',
  'game.movementEntries.moveIntoMf': 'Mover a {hex} · {cost} MF',
  'game.movementEntries.moveIntoMp': 'Mover a {hex} · {cost} MP',
  'game.movementEntries.moveIntoHint':
    '{movers} entran en {hex} (un clic en el hexágono hace lo mismo)',
  'game.movementEntries.notEnoughMf': 'No hay suficientes MF: coste doble {cost} (A4.15)',
  'game.movementEntries.shellholeOg': 'Mover a {hex} (como Open Ground)',
  'game.movementEntries.shellholeOgCost': 'Mover a {hex} (como Open Ground) · {cost} MF',
  'game.movementEntries.shellholeOgHint':
    'Entrar con el coste de Open Ground en lugar del coste de cráteres: en el hexágono durante el resto de esta MPh sin TEM de cráteres, y FFMO hasta quedar pinned (B2.4, B1.13)',
  'game.movementEntries.ntc': 'NTC',
  'game.movementEntries.ntcDrm': 'NTC {drm}',
  'game.movementEntries.ntcDrmTerms': 'NTC {drm} {terms}',
  'game.movementEntries.overrun': 'Overrun sobre {smc} ({ntc}; {cost} MF)',
  'game.movementEntries.overrunLeader': '{title}: el leader hace el NTC (exime a todos)',
  'game.movementEntries.overrunLeaderHint':
    'Un solo NTC del leader por todas las MMC que van con él; si falla, ninguna puede mover ni actuar de nuevo en esta fase (A4.15, A10.1)',
  'game.movementEntries.overrunEach': '{title}: cada Squad hace su propio NTC',
  'game.movementEntries.overrunEachHint':
    'Cada MMC su propio NTC, con el DRM del leader; las que fallan se detienen donde están durante el resto de la fase (A4.15, A10.7)',
  'game.movementEntries.overrunHint':
    'Primero un NTC; si se pasa, la entrada a coste doble; el SMC puede escabullirse, y si se queda, CC inmediato (A4.15, A4.151, A4.152)',
  'game.movementEntries.doubleTime': 'Double Time ahora (+1 MF, CX)',
  'game.movementEntries.doubleTimeUnit': 'Double Time ahora: {unit} (+1 MF, CX)',
  'game.movementEntries.dashing': 'Dash hacia {hex}',
  'game.movementEntries.dashingRule': 'Dash hacia {hex} (A4.63)',
  'game.movementEntries.dash': 'Dash…',
  'game.movementEntries.dashHint':
    'Cruzando la carretera hasta un hexágono del otro lado: elige el hexágono final (se muestra el coste de los dos hexágonos). El First Fire que no es de artillería contra la pila en la carretera es Area Fire, y el de artillería +2 (Caso J), para cada tirador desde el que ambos extremos no son Open Ground (A4.63)',
  'game.movementEntries.dashNone':
    'Ningún hexágono final al otro lado de la carretera desde aquí (A4.63)',
  'game.movementEntries.dashBadge': 'Dash {cost} MF',
  'game.movementEntries.dashBadgeRoads': 'Dash {cost} MF · {roads} carreteras',
  'game.movementEntries.dashBadgeWays': 'Dash {cost} MF · {roads} vías',
  'game.movementEntries.openGround':
    '{hex} es Open Ground: las ventajas del Dash solo se aplican contra unidades que no pueden verlo (A4.63, A10.531)',
  'game.movementEntries.via': 'por {hex} · {cost} MF',
  'game.movementEntries.dashBypassLine':
    'su siguiente paso solo puede ser {hex}, el hexágono final de su Dash (ASLRB A4.63)',
  'game.movementEntries.viaBypass': 'Bypass de {hex} por {along} · {cost} MF',
  'game.movementEntries.stays': '{smc} se queda y combate',
  'game.movementEntries.slips': '{smc} se escabulle (el ATACANTE elige el hexágono)',
  'game.movementEntries.with': '{leader} con {sw}',
  'game.movementEntries.tpbf':
    'TPBF obligatorio (A8.312): {required} debe atacar de inmediato a las unidades que entraron en {hex}; ningún otro First Fire hasta que se haga',
  'game.describe.ammoHe': 'HE',
  'game.describe.ammoAp': 'AP',
  'game.describe.ammoHeat': 'HEAT',
  'game.describe.ammoApcr': 'APCR',
  'game.describe.ammoApds': 'APDS',
  'game.describe.ammoSmoke': 'Smoke',
  'game.describe.ammoWp': 'WP',
  'game.describe.ammoCanister': 'Canister',
  'game.describe.clearWire': 'alambrada',
  'game.describe.clearRubble': 'escombros',
  'game.describe.clearRoadblock': 'barricada',
  'game.describe.clearMines': 'campo de minas',
  'game.describe.clearSetDc': 'DC colocada',
  'game.describe.noEffect': 'sin efecto',
  'game.describe.rofCowered':
    'el ataque se acobardó (dobles originales, sin leader que dirija) y su unidad queda marcada',
  'game.describe.rofPinned': 'el SW de una unidad pinned no puede conservar el ROF',
  'game.describe.rofFpf': 'el Final Protective Fire nunca conserva el ROF',
  'game.describe.rofAfph': 'sin ROF en la Advancing Fire Phase',
  'game.describe.rofFinal':
    'él o su unidad servidora está marcado con Final Fire por Subsequent First Fire o FPF, así que no puede volver a disparar ({rule})',
  'game.describe.rofFirstFired':
    'estaba marcado con First Fire, así que su Final Fire es un disparo más, sin ROF (ASLRB A8.41)',
  'game.describe.gunRofIntensive': 'el Intensive Fire nunca conserva el ROF',
  'game.describe.gunRofMalfunction': 'el Gun se averió',
  'game.describe.gunRofPinned': 'el Gun de una crew pinned no puede conservar el ROF',
  'game.describe.gunRofArea':
    'el fuego contra el tipo de blanco Área consume todo el ROF de un Gun (aún puede hacer Intensive Fire)',
  'game.describe.sniperAttackCause': 'ataque de francotirador, {rule}, A17.11',
  'game.describe.woundSeverity': 'Gravedad de la herida ({cause})',
  'game.describe.manhandleRoll': 'Mover a brazo {gun} a {hex}',
  'game.describe.sniperAttackRule': 'Ataque de francotirador ({rule})',
  'game.describe.modePrep': 'Prep Fire',
  'game.describe.modeFirst': 'Defensive First Fire',
  'game.describe.modeSubsequentFirst': 'Subsequent First Fire',
  'game.describe.modeFpf': 'FPF',
  'game.describe.modeFinal': 'Final Fire',
  'game.describe.modeAdvancing': 'Advancing Fire',
  'game.describe.modeBounding': 'Bounding Fire',
  'game.describe.fire': 'Fuego',
  'game.describe.hobHero': 'héroe',
  'game.describe.hobHarden': 'Battle Hardening',
  'game.describe.hobBerserk': 'Berserk',
  'game.describe.hobSurrender': 'Rendición',
  'game.describe.hexsideSe': 'sudeste',
  'game.describe.hexsideS': 'sur',
  'game.describe.hexsideSw': 'sudoeste',
  'game.describe.hexsideNw': 'noroeste',
  'game.describe.hexsideN': 'norte',
  'game.describe.hexsideNe': 'nordeste',
  'game.describe.stepReduced': 'Reducida un escalón',
  'game.describe.wounded': 'herido',
  'game.describe.forUnits': {
    one: '{label} ({count} unidad)',
    other: '{label} ({count} unidades)',
  },
  'game.describe.hexLevel': '{hex} nivel {level}',
  'game.describe.sniperTargetSide': 'el francotirador {side}',
  'game.describe.sniperTargetEnemy': 'el francotirador enemigo',
  'game.describe.sniperTargetStack': 'la pila "?"',
  'game.describe.sniperTargetConcealed': 'unidad oculta {n}',
  'game.describe.sniperTargetUnseen': 'unidad no vista {n}',
  'game.describe.strengthColumn': 'columna {column}',
  'game.describe.strengthCowered': 'columna {from}, se acobarda a la columna {column}',
  'game.describe.strengthCowerFinal': ', los tiradores quedan marcados con Final Fire',
  'game.describe.strengthConscript': '{unit} Conscript',
  'game.describe.strengthGreen': '{unit} Green, sin leader en Good Order con ella',
  'game.describe.strengthCowerOne': 'se acobarda una columna',
  'game.describe.strengthCowerTwo': 'se acobarda dos columnas',
  'game.describe.strengthCowerMany': 'se acobarda {shift} columnas',
  'game.describe.strengthCowerTwoWhy': 'se acobarda dos columnas (inexpertas: {units})',
  'game.describe.strengthCowerManyWhy': 'se acobarda {shift} columnas (inexpertas: {units})',
  'game.describe.strengthCowerBelow':
    'columna {from}, {cower}, por debajo de la columna {lowest}: sin efecto',
  'game.describe.strengthCowerTo': 'columna {from}, {cower} hasta la columna {column}',
  'game.describe.fortifiedSecretNote':
    '+1 edificio fortificado (se mantiene en secreto: no cambió ningún resultado)',
  'game.describe.phaseTurn': 'Turno {turn} — {side}: {phase}',
  'game.describe.pbEliminated': 'Búnker en {hex} eliminado, con todo su contenido: {reason}',
  'game.describe.fortRemovedMines': 'campo de minas en {hex} retirado: {reason}',
  'game.describe.fortRemovedDummyMines': 'campo de minas señuelo en {hex} retirado: {reason}',
  'game.describe.fortRemoved': '{kind} en {hex} retirado: {reason}',
  'game.describe.clearanceDirected': '{units} (dirigidas por {director})',
  'game.describe.clearanceStart':
    '{units} empiezan a despejar: {what} en {loc}: TI, DR al final de la CCPh (ASLRB {rule})',
  'game.describe.clearanceStartHazardous':
    '{units} empiezan a despejar: {what} en {loc}: TI, DR al final de la CCPh, Hazardous Movement (ASLRB {rule})',
  'game.describe.clearanceJoin':
    '{units} se unen al despeje: {what} en {loc}: TI, DR al final de la CCPh (ASLRB {rule})',
  'game.describe.clearanceJoinHazardous':
    '{units} se unen al despeje: {what} en {loc}: TI, DR al final de la CCPh, Hazardous Movement (ASLRB {rule})',
  'game.describe.clearanceNoDr':
    'sin DR de despeje para {what} en {hex}: ninguna MMC sigue en ello (ASLRB B24.7)',
  'game.describe.clearanceDr':
    'DR de despeje para {what} en {hex}: ¿{dice} ≤ 2? {result} (ASLRB {rule}, B24.8)',
  'game.describe.clearanceDrCasualty':
    'DR de despeje para {what} en {hex}: ¿{dice} ≤ 2? {result}; un 12 original: reducción por bajas a quienes despejan (ASLRB {rule}, B24.8)',
  'game.describe.clearanceYesTb': 'sí: un Trail Break',
  'game.describe.clearanceYesRemoved': 'sí: retirado',
  'game.describe.clearanceNo': 'no',
  'game.describe.clearanceNoLabor': 'no; trabajo {labor}',
  'game.describe.tbCleared':
    'cada lado de hexágono de {hex} está cruzado por un Trail Break: se retiran los escombros y el TB (ASLRB B24.71)',
  'game.describe.tbMinefield':
    'un Trail Break a través del campo de minas de {hex}: entrada por sus lados de hexágono al doble de MF/MP sin ataque, salida por ellos libre (ASLRB B28.61)',
  'game.describe.tbMinefieldGone':
    'los Trail Breaks de {hex} han desaparecido (ASLRB B24.74, B13.4211)',
  'game.describe.tbRubble':
    'un Trail Break a través de los escombros de {hex}: entrada por sus lados de hexágono al coste anterior a los escombros (ASLRB B24.71)',
  'game.describe.tbRubbleGone':
    'los Trail Breaks de {hex} han desaparecido bajo escombros que caen (ASLRB B24.121)',
  'game.describe.roadblockTheHit': 'el impacto',
  'game.describe.roadblockToHit': 'To Hit contra la barricada: final {final} contra {needed}',
  'game.describe.roadblockMissed': 'barricada {where}: {toHit}, fallado (ASLRB B29.5)',
  'game.describe.roadblockNoDr':
    'barricada {where}: {toHit}, sin DR de IFT: ningún KIA posible en la columna {column} (ASLRB A14.1) (ASLRB B29.5)',
  'game.describe.roadblockKia':
    'barricada {where}: {toHit}, DR de IFT {dr}: KIA, retirada (ASLRB B29.5)',
  'game.describe.roadblockNoKia':
    'barricada {where}: {toHit}, DR de IFT {dr}: sin KIA (ASLRB B29.5)',
  'game.describe.wireDrop':
    '{unit} deja {sw} encima de la alambrada para meterse debajo (ASLRB B26.4)',
  'game.describe.fortGrown': 'el pozo de tirador crece a {capacity}S (ASLRB B27.12)',
  'game.describe.fireNtcPassed':
    '{unit} NTC para prender fuego: DR {dr} contra {target}: superado (ASLRB B25.11)',
  'game.describe.fireNtcFailed':
    '{unit} NTC para prender fuego: DR {dr} contra {target}: fallado, sin intento (ASLRB B25.11)',
  'game.describe.kindle':
    '{unit} intenta prender fuego a {hex}: DR {dice} contra número de ignición {needed}: sin fuego',
  'game.describe.kindleFlame':
    '{unit} intenta prender fuego a {hex}: DR {dice} contra número de ignición {needed}: llamas',
  'game.describe.kindleDirected':
    '{unit} (dirigida por {director}) intenta prender fuego a {hex}: DR {dice} contra número de ignición {needed}: sin fuego',
  'game.describe.kindleDirectedFlame':
    '{unit} (dirigida por {director}) intenta prender fuego a {hex}: DR {dice} contra número de ignición {needed}: llamas',
  'game.describe.sniperEffectEliminated': 'eliminado',
  'game.describe.sniperEffectWounded': 'herido (A17.1)',
  'game.describe.sniperEffectBroken': 'desmoralizado, DM (A10.62)',
  'game.describe.sniperEffectReduced': 'Casualty Reduced',
  'game.describe.sniperEffectPinned': 'pinned',
  'game.describe.sniperEffectStun': 'su crew CE en Stun (D5.34)',
  'game.describe.sniperEffectStunRecall': 'su crew CE en STUN y Recall (D5.34)',
  'game.describe.sniperEffectImmobilized': 'Immobilized (A14.33)',
  'game.describe.sniperEffectCrewBroken': 'su crew inherente desmoralizada (A14.33)',
  'game.describe.sniperEffectCrewPinned': 'su crew inherente pinned (A14.33)',
  'game.describe.sniperEffectNone': 'sin más efecto',
  'game.describe.sniperEffectDummy': 'una pila de señuelos, eliminada',
  'game.describe.sniperEffectDummies': 'señuelos, eliminados',
  'game.describe.sniperEffectUnseen': 'sin efecto visible: conserva su "?" (A12.121)',
  'game.describe.sniperEffectOwnUnseen':
    '{effect}; conserva su "?", el enemigo no ve ningún efecto (A12.121)',
  'game.describe.sniperEffectCited': '{effect} (A14.3, {rules})',
  'game.describe.sniperEffectRule': '{effect} (A14.3)',
  'game.describe.sniperAttackResult':
    'Ataque del francotirador {side} (dr {dr}) contra {target} en {location}: {result}',
  'game.describe.sniperCheck':
    'Chequeo de francotirador {side} en {location}: DR {dr}: {result} (A14.4)',
  'game.describe.sniperCheckBy':
    'Chequeo de francotirador {side} en {location} por {units} (ahora TI): DR {dr}: {result} (A14.4)',
  'game.describe.sniperCheckEliminated': 'el francotirador es eliminado',
  'game.describe.sniperCheckPinned': 'el francotirador queda pinned',
  'game.describe.sniperPinnedByCheck':
    'Francotirador {side} pinned por el chequeo de francotirador {by} (A14.4): ningún ataque ni recolocación más en este turno de jugador',
  'game.describe.sniperPinnedByAttack':
    'Francotirador {side} pinned por el francotirador {by} (A14.31): ningún ataque ni recolocación más en este turno de jugador',
  'game.describe.sniperUnpinned': 'El francotirador {side} ya no está pinned (A14.31)',
  'game.describe.sniperPinnedForfeit':
    'SAN {total}: el francotirador {side} está pinned y renuncia al ataque (A14.31)',
  'game.describe.sniperEliminatedByCheck':
    'Francotirador {side} eliminado por el chequeo de francotirador {by}: SAN ahora {san} (A14.4)',
  'game.describe.sniperEliminatedByCheckRemoved':
    'Francotirador {side} eliminado por el chequeo de francotirador {by}: SAN ahora {san}, la ficha se retira: no habrá más ataques de francotirador (A14.4, A14.1)',
  'game.describe.sniperEliminatedByAttack':
    'Francotirador {side} eliminado por el francotirador {by}: SAN ahora {san} (A14.4)',
  'game.describe.sniperEliminatedByAttackRemoved':
    'Francotirador {side} eliminado por el francotirador {by}: SAN ahora {san}, la ficha se retira: no habrá más ataques de francotirador (A14.4, A14.1)',
  'game.describe.sniperDropped':
    'SAN {total}: la ficha del francotirador {side} se retira, así que el ataque provocado no se hace (A14.1)',
  'game.describe.attackFpPart': '{unit}: {base} → {fp} FP',
  'game.describe.attackFpPartWhy': '{unit}: {base} → {fp} FP ({why})',
  'game.describe.attackAreaConcealed': {
    one: 'contra la unidad oculta, Area Fire: {fp} FP → columna {column}',
    other: 'contra las unidades ocultas, Area Fire: {fp} FP → columna {column}',
  },
  'game.describe.attackAreaConcealedNoColumn': {
    one: 'contra la unidad oculta, Area Fire: {fp} FP → sin columna',
    other: 'contra las unidades ocultas, Area Fire: {fp} FP → sin columna',
  },
  'game.describe.attackAreaMgLong':
    'contra infantería a más de 16 hexágonos, Area Fire: {fp} FP → columna {column}',
  'game.describe.attackAreaMgLongNoColumn':
    'contra infantería a más de 16 hexágonos, Area Fire: {fp} FP → sin columna',
  'game.describe.attackDetailFp': 'FP: {mods}',
  'game.describe.attackDetailAreaFp': 'FP de Area Fire: {mods}',
  'game.describe.attackDetailDrm': 'DRM: {mods}',
  'game.describe.rowStrength': 'Potencia',
  'game.describe.rowAreaFire': 'Area Fire',
  'game.describe.rowRoll': 'Tirada',
  'game.describe.rowDrmAll': 'DRM, todos',
  'game.describe.rowDirected': 'Dirigido',
  'game.describe.rowMol': 'MOL',
  'game.describe.rowResult': 'Resultado',
  'game.describe.rowStrengthValue': '{fp} FP → {strength}',
  'game.describe.rowDr': 'DR {dr}',
  'game.describe.rowDrmNone': 'ninguno',
  'game.describe.rowAreaConcealed': {
    one: 'contra la unidad oculta: {fp} FP → columna {column}',
    other: 'contra las unidades ocultas: {fp} FP → columna {column}',
  },
  'game.describe.rowAreaConcealedNoColumn': {
    one: 'contra la unidad oculta: {fp} FP → sin columna',
    other: 'contra las unidades ocultas: {fp} FP → sin columna',
  },
  'game.describe.rowAreaMgLong':
    'contra infantería a más de 16 hexágonos ({rule}): {fp} FP → columna {column}',
  'game.describe.rowAreaMgLongNoColumn':
    'contra infantería a más de 16 hexágonos ({rule}): {fp} FP → sin columna',
  'game.describe.setDcTitle': 'DC colocada → {where}',
  'game.describe.setDcText':
    'La DC colocada detona en {where}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm} (sin TEM; ASLRB A23.71)',
  'game.describe.thrownDcTitle': '{thrower} → {hex} · DC lanzada',
  'game.describe.thrownDcTitleOwn': '{thrower} → Location del lanzador {hex} · DC lanzada',
  'game.describe.thrownDcText':
    'DC lanzada ({thrower}) contra {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.thrownDcTextOwn':
    'DC lanzada ({thrower}) contra la Location del lanzador {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.attackTitle': '{firers} → {hex} · {kind}',
  'game.describe.residualFp': 'Residual FP',
  'game.describe.attackWithMol': '{mode} con un MOL',
  'game.describe.attackSnapShot': '{kind} (Snap Shot)',
  'game.describe.attackSpraying': '{kind} (Spraying Fire)',
  'game.describe.attackSnapShotAt': '{kind} (Snap Shot en {hexes})',
  'game.describe.molThrowsAt': '{unit} lo lanza contra {target}',
  'game.describe.molRollToKill': 'DR {dr}: el DR de To Kill del MOL',
  'game.describe.molText':
    '{mode} con un MOL contra {target} en {hex}: DR {dr}, el DR de To Kill; sin ataque en la IFT, ninguna otra unidad no blindada en su Location (ASLRB A22.612)',
  'game.describe.molThrows': '{unit} lo lanza: +4 FP tras todas las modificaciones (ASLRB A22.611)',
  'game.describe.rowFiredBy': 'Disparado por',
  'game.describe.firedByPair':
    '{first} y {second} como una MMC no cualificada (ASLRB A21.13): B# -2, ROF uno menos',
  'game.describe.attackPair': '{mode} ({first} y {second} como una MMC no cualificada, A21.13)',
  'game.describe.attackText': '{kind} contra {hex}: {fp} FP → {strength}{area}, DR {dr}, DRM {drm}',
  'game.describe.attackFlameWp':
    'DR de llamas por WP en {loc}: {dice} contra número de ignición {needed}: sin fuego (ASLRB A24.32)',
  'game.describe.attackFlameWpFlame':
    'DR de llamas por WP en {loc}: {dice} contra número de ignición {needed}: llamas (ASLRB A24.32)',
  'game.describe.attackFlame':
    'Fuego de {source} en {hex}: DR de llamas {dice} contra número de ignición {needed}: sin fuego (ASLRB B25.12, B25.13)',
  'game.describe.attackFlameFlame':
    'Fuego de {source} en {hex}: DR de llamas {dice} contra número de ignición {needed}: llamas (ASLRB B25.12, B25.13)',
  'game.describe.fireFlame': 'Llamas en {loc}',
  'game.describe.fireFlameFrom': 'Llamas en {loc} desde {from}',
  'game.describe.fireFlameScenario': 'Llamas en {loc} (escenario)',
  'game.describe.fireFlameFromScenario': 'Llamas en {loc} desde {from} (escenario)',
  'game.describe.fireBlaze':
    'INCENDIO en {loc}: no se puede entrar; sus unidades deben salir antes del final de la próxima RtPh; +3 humo (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeRubble':
    'INCENDIO en {loc}: escombros en llamas; no se puede entrar; sus unidades deben salir antes del final de la próxima RtPh; +3 humo (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeScenario':
    'INCENDIO en {loc} (escenario): no se puede entrar; sus unidades deben salir antes del final de la próxima RtPh; +3 humo (ASLRB B25.2, B25.4)',
  'game.describe.smokeDriftCounter':
    'El humo deriva a favor del viento desde la ficha de SMOKE de {loc}: Smoke dispersado (+{drm}) en {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftBlaze':
    'El humo deriva a favor del viento desde el incendio de {loc}: Smoke dispersado (+{drm}) en {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftWpCounter':
    'El WP deriva a favor del viento desde la ficha de SMOKE de {loc}: WP dispersado (+{drm}) en {hexes} (ASLRB A24.61)',
  'game.describe.smokeDriftWpBlaze':
    'El WP deriva a favor del viento desde el incendio de {loc}: WP dispersado (+{drm}) en {hexes} (ASLRB A24.61)',
  'game.describe.driftGoneCounter':
    'Se retira la deriva desde la ficha de SMOKE de {loc} en {hexes}: {why} (ASLRB A24.61)',
  'game.describe.driftGoneBlaze':
    'Se retira la deriva desde el incendio de {loc} en {hexes}: {why} (ASLRB A24.61)',
  'game.describe.driftGoneSource': 'su origen ha desaparecido',
  'game.describe.driftGoneWind': 'el viento ha cambiado',
  'game.describe.driftGoneDispersed':
    'su origen está dispersado: se retira la ficha de deriva más lejana',
  'game.describe.flameGoneOut': 'Las llamas de {loc} se apagan',
  'game.describe.flameGoneRubble': 'Las llamas de {loc} quedan sofocadas por los escombros',
  'game.describe.flameGone': 'Las llamas de {loc} se extinguen',
  'game.describe.blazeCheckBlaze':
    'DR de incendio para las llamas de {loc}: {dice} contra Spread # {needed}: incendio (ASLRB B25.151)',
  'game.describe.blazeCheckOut':
    'DR de incendio para las llamas de {loc}: {dice} contra Spread # {needed}: las llamas se apagan (ASLRB B25.151)',
  'game.describe.blazeCheckFlame':
    'DR de incendio para las llamas de {loc}: {dice} contra Spread # {needed}: siguen siendo llamas (ASLRB B25.151)',
  'game.describe.spreadGust':
    'Ráfagas: el incendio de {from} se propaga a favor del viento a {to}: llamas (ASLRB B25.651)',
  'game.describe.spreadGustFar':
    'Ráfagas: el incendio de {from} se propaga dos hexágonos a favor del viento hasta {to}: llamas (ASLRB B25.651)',
  'game.describe.spreadHeavy':
    'Vientos fuertes: el incendio de {from} se propaga a favor del viento a {to}: llamas (ASLRB B25.63)',
  'game.describe.spread':
    'Propagación del fuego de {from} a {to}: DR {dice} contra Spread # {needed}: no se propaga (ASLRB B25.6)',
  'game.describe.spreadFlame':
    'Propagación del fuego de {from} a {to}: DR {dice} contra Spread # {needed}: llamas (ASLRB B25.6)',
  'game.describe.gustSelect': {
    one: 'Ráfagas: selección aleatoria entre {candidates}: {chosen} se propaga dos hexágonos (ASLRB B25.651)',
    other:
      'Ráfagas: selección aleatoria entre {candidates}: {chosen} se propagan dos hexágonos (ASLRB B25.651)',
  },
  'game.describe.fireEliminated': '{units} eliminadas en el incendio de {loc} (ASLRB B25.4)',
  'game.describe.fireEscapeBreak':
    '{unit} se desmoraliza voluntariamente para huir del incendio (ASLRB B25.4)',
  'game.describe.fireEscapeMove': '{unit} sale del incendio hacia {hex} (ASLRB B25.4)',
  'game.describe.fireEscapeMoveInterdicted':
    '{unit} sale del incendio hacia {hex}, sujeta a Interdiction (ASLRB B25.4)',
  'game.describe.fireEscapeStay': '{unit} se queda en el incendio (ASLRB B25.4)',
  'game.describe.extinguishOut':
    '{units} combaten las llamas de {loc} (TI): DR de despeje {dice}: las llamas se apagan (ASLRB B24.72)',
  'game.describe.extinguishHampered':
    '{units} combaten las llamas de {loc} (TI): DR de despeje {dice}: contenidas: sin incendio este turno de jugador (ASLRB B24.72)',
  'game.describe.extinguishNoEffect':
    '{units} combaten las llamas de {loc} (TI): DR de despeje {dice}: sin efecto (ASLRB B24.72)',
  'game.describe.extinguishLabor':
    '{units} combaten las llamas de {loc} (TI): DR de despeje {dice}: sin efecto; trabajo {labor} la próxima vez (ASLRB B24.72)',
  'game.describe.rubbleCheckCollapses':
    'dr de escombros para {loc}: {dr} contra el {kia}KIA: el edificio se derrumba (ASLRB B24.11)',
  'game.describe.rubbleCheckStands':
    'dr de escombros para {loc}: {dr} contra el {kia}KIA: sigue en pie (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneCollapses':
    'dr de escombros para {loc}: {dr} +{drm} piedra contra el {kia}KIA: el edificio se derrumba (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneStands':
    'dr de escombros para {loc}: {dr} +{drm} piedra contra el {kia}KIA: sigue en pie (ASLRB B24.11)',
  'game.describe.rubbleWholeDown':
    'dr de derrumbe de todo el hexágono para {hex}: {dr}: se derrumba todo el hexágono (ASLRB B24.11)',
  'game.describe.rubbleWholeStands':
    'dr de derrumbe de todo el hexágono para {hex}: {dr}: los niveles inferiores siguen en pie (ASLRB B24.11)',
  'game.describe.rubbleFromLevel': '{hex} desde el nivel {level} hacia arriba',
  'game.describe.rubble': '{where} queda en escombros ({kind}) {note}',
  'game.describe.rubbleBurning': '{where} queda en escombros ({kind}), en llamas {note}',
  'game.describe.rubbleByCollapse': '(el edificio en llamas se derrumbó, ASLRB B25.66)',
  'game.describe.rubbleByFalling': '(escombros que caen, ASLRB B24.121)',
  'game.describe.rubbleBySsr': '(escenario)',
  'game.describe.rubbleFallsInto':
    'DR de escombros que caen desde {hex}: dado de color {colored}, dado blanco {white}: caen a través del lado {hexside} hacia {to} (ASLRB B24.12)',
  'game.describe.rubbleFallsOff':
    'DR de escombros que caen desde {hex}: dado de color {colored}, dado blanco {white}: caen a través del lado {hexside} fuera del mapa (ASLRB B24.12)',
  'game.describe.rubbleStays':
    'DR de escombros que caen desde {hex}: dado de color {colored}, dado blanco {white}: se quedan (ASLRB B24.12)',
  'game.describe.rubbleCrushed':
    '{units} aplastadas por los escombros que caen de {hex} (ASLRB B24.11, B24.121)',
  'game.describe.rubbleBuried':
    '{units} sepultadas en los escombros de {hex} (ASLRB B24.11, B24.121)',
  'game.describe.rubbleCollapse':
    'Derrumbe: {chosen} (selección aleatoria entre {candidates}) (ASLRB B25.66)',
  'game.describe.fireLaneHexGrain': 'el Hex Grain',
  'game.describe.fireLaneAltGrainLeft': 'el Alternate Hex Grain izquierdo',
  'game.describe.fireLaneAltGrainRight': 'el Alternate Hex Grain derecho',
  'game.describe.fireLaneFpIn': '{fp} FP en {hex}',
  'game.describe.fireLanePlaced':
    'Fire Lane {lane} ({mg}) colocada a lo largo de {grain} hasta {end}: {locations} (A9.22)',
  'game.describe.fireLanePlacedGaps':
    'Fire Lane {lane} ({mg}) colocada a lo largo de {grain} hasta {end}: {locations}; {gaps} fuera de su LOS o alcance (A9.22)',
  'game.describe.fireLaneCancelled': 'Fire Lane {lane} cancelada: {reason} (A9.223)',
  'game.describe.fireLaneNone': 'Ninguna Fire Lane de la {mg}: {reason}',
  'game.describe.fireLaneMalfunction':
    'La Fire Lane {lane} avería la {mg} (DR original {dr}, A9.223)',
  'game.describe.swMalfunctioned': '{unit} avería deliberadamente {sw} (A9.73)',
  'game.describe.swDestroyed': '{unit} destruye {sw} (A9.73)',
  'game.describe.swDestroyedMa': '{unit} destruye su armamento principal (A9.73)',
  'game.describe.dmDismantled': '{unit} desmonta {sw} (A9.8)',
  'game.describe.dmReassembled': '{unit} vuelve a montar {sw} (A9.8)',
  'game.describe.wreckBurning':
    '{vehicle} arde: el DR final de To Kill {dr} es como mucho la mitad del TK# final {limit} (C7.6)',
  'game.describe.wreckBurningFt':
    '{vehicle} arde: el DR de destrucción del FT {dr} es inferior al TK# {limit} (C7.6)',
  'game.describe.wreckBurningFt2': '{vehicle} arde: un DR original de To Kill del FT de 2 (C7.344)',
  'game.describe.wreckBurningMol':
    '{vehicle} arde: el DR de destrucción del MOL {dr} es inferior al TK# {limit} (A22.612)',
  'game.describe.wreckBurningArea':
    '{vehicle} arde: el DR final {dr} es como mucho la mitad del DR de K/# {limit} (C1.55)',
  'game.describe.wreckBurningCc':
    '{vehicle} arde: el DR de CC {dr} es como mucho la mitad del CCV {limit} (A11.5)',
  'game.describe.wreckBurningCcUnlikely':
    '{vehicle} arde: un 1 en el dado tras un 2 original (A11.501)',
  'game.describe.wreckBurningMines':
    '{vehicle} arde: un ataque de minas A-T con resultado 4KIA (B28.52)',
  'game.describe.wreckBurningVehicleLine':
    '{vehicle} arde: el DR final {dr} es como mucho la mitad del número de eliminación {limit} (A7.308)',
  'game.describe.wreckBurningVehicleLineUnlikely':
    '{vehicle} arde: un 1 en el dr de Unlikely Kill (A7.309)',
  'game.describe.passengersBoarded': '{units} subieron a {vehicle} (D6.4)',
  'game.describe.gunLimbered':
    '{unit} engancha {gun} al armón: ninguno vuelve a disparar este turno de jugador (C10.2)',
  'game.describe.gunUnlimbered':
    '{unit} desengancha {gun} del armón: ninguno vuelve a disparar este turno de jugador (C10.2)',
  'game.describe.gunLimberedMany':
    '{unit} enganchan {gun} al armón: ni el Gun ni ellas vuelven a disparar este turno de jugador (C10.2, C10.111)',
  'game.describe.gunUnlimberedMany':
    '{unit} desenganchan {gun} del armón: ni el Gun ni ellas vuelven a disparar este turno de jugador (C10.2, C10.111)',
  'game.describe.towHooked': '{vehicle} engancha {gun} ({crew}); todos quedan TI (C10.11)',
  'game.describe.towHookedLoad':
    '{vehicle} engancha {gun} y carga a {crew}; todos quedan TI (C10.11)',
  'game.describe.towHookFailed':
    '{vehicle} no logra enganchar {gun}: {crew} ya no está junto a él sin pin y en Good Order (D5.43)',
  'game.describe.towHookFailedMany':
    '{vehicle} no logra enganchar {gun}: {crew} ya no están todos junto a él sin pin y en Good Order (D5.43)',
  'game.describe.towUnhooked': '{vehicle} desengancha {gun}; {crew} se hace cargo (C10.12)',
  'game.describe.towUnhookedMany':
    '{vehicle} desengancha {gun}; {crew} se hacen cargo (C10.12, C10.111)',
  'game.describe.towUnhookFailed':
    '{vehicle} no logra desenganchar {gun}: {crew} ya no está en condiciones de hacerse cargo (D5.43)',
  'game.describe.towUnhookFailedMany':
    '{vehicle} no logra desenganchar {gun}: {crew} ya no están todos en condiciones de hacerse cargo (D5.43)',
  'game.describe.porteeLoaded': '{crew} carga {gun} en portee sobre {vehicle} (C10.51)',
  'game.describe.porteeUnloaded': '{crew} descarga {gun} de {vehicle} (C10.51)',
  'game.describe.porteeFailed':
    '{crew} no logra (des)cargar {gun}: pinned o desmoralizada durante su MPh (C10.51)',
  'game.describe.vehicleAbandoned': 'La crew de {vehicle} lo abandona: {crew} a pie (D5.41)',
  'game.describe.vehicleAbandonedUnhook':
    'La crew de {vehicle} lo abandona, desenganchando {gun}: {crew} a pie (D5.41)',
  'game.describe.vehicleReentered': '{crew} entra en {vehicle} como su crew (D5.42)',
  'game.describe.vehicleReenteredHook':
    '{crew} entra en {vehicle} como su crew y engancha {gun} (D5.42, C10.11)',
  'game.describe.vehicleReenterFailed':
    '{crew} no logra entrar en {vehicle}: pinned o desmoralizada durante su MPh (D5.42)',
  'game.describe.passengersUnloaded': '{units} descargadas bajo {vehicle} (D6.5)',
  'game.describe.passengerForcedRout':
    '{unit}, desmoralizada a bordo del {vehicle} abandonado, huye bajo él con DM (D6.1)',
  'game.describe.passengerSurvived':
    '{unit} DR de supervivencia {dice} ≤ CS {cs}: sale bajo el Wreck de {vehicle} (D6.9)',
  'game.describe.passengerLost':
    '{unit} DR de supervivencia {dice} > CS {cs}: se pierde con {vehicle} (D6.9)',
  'game.describe.passengerBurned': '{unit} se pierde con el Wreck en llamas de {vehicle} (A7.308)',
  'game.describe.passengerCc':
    '{unit} se pierde con {vehicle}, eliminada en combate cuerpo a cuerpo (A11.611)',
  'game.describe.passengerNoSurvival':
    '{unit} se pierde con {vehicle}: sin DR de supervivencia (D6.9)',
  'game.describe.vehicleLineKill':
    '{vehicle} en la línea ★ Vehicle, {column} FP: DR final {dr} < destrucción {kill}, eliminado (A7.308)',
  'game.describe.vehicleLineBurning':
    '{vehicle} en la línea ★ Vehicle, {column} FP: DR final {dr} ≤ mitad de destrucción {kill}, Wreck en llamas (A7.308)',
  'game.describe.vehicleLineImmobilized':
    '{vehicle} en la línea ★ Vehicle, {column} FP: DR final {dr} = destrucción {kill}, Immobilized (A7.308)',
  'game.describe.vehicleLineNone':
    '{vehicle} en la línea ★ Vehicle, {column} FP: DR final {dr} > destrucción {kill}, sin efecto (A7.308)',
  'game.describe.vehicleLineUnlikely': '(dr de Unlikely Kill {dr}, A7.309)',
  'game.describe.unarmoredTkKill':
    'Impacto {ammo} sobre {vehicle} no blindado: DR de TK {dice} < {tk}, destruido (D6.71)',
  'game.describe.unarmoredTkImmobilized':
    'Impacto {ammo} sobre {vehicle} no blindado: DR de TK {dice} = {tk}, Immobilized (D6.71)',
  'game.describe.unarmoredTkMiss':
    'Impacto {ammo} sobre {vehicle} no blindado: DR de TK {dice} > {tk}, sin efecto (D6.71, C7.311)',
  'game.describe.unarmoredTkDud':
    'Impacto {ammo} sobre {vehicle} no blindado: DR de TK {dice}, proyectil fallido (C7.35)',
  'game.describe.generalCollateral':
    'Ataque colateral general contra la crew y los pasajeros de {vehicle}: {column} FP, DR {dr}: {result} (D.8B)',
  'game.describe.specificCollateral':
    'Ataque colateral específico contra la crew y los pasajeros de {vehicle}: {column} FP, DR {dr}: {result} (D.8A)',
  'game.describe.wreckBurningRedCs': '(CS# rojo: -1 al DR)',
  'game.describe.crewSurvivalYes':
    '{vehicle} DR de supervivencia de la crew {dice} ≤ CS {cs}: su crew sobrevive, bajo el Wreck en Hazardous Movement (D5.6)',
  'game.describe.crewSurvivalNo':
    '{vehicle} DR de supervivencia de la crew {dice} > CS {cs}: su crew se pierde (D5.6)',
  'game.describe.crewSurvivalNone':
    '{vehicle}: un cs# en minúscula no da a su crew DR de supervivencia (D5.6)',
  'game.describe.immobTcPassed':
    '{vehicle} TC de inmovilización {dice} contra {morale}: la crew se queda (D5.5)',
  'game.describe.immobTcFailed':
    '{vehicle} TC de inmovilización {dice} contra {morale}: la crew salta y queda bajo él; el vehículo queda abandonado (D5.5)',
  'game.describe.immobTcWouldHave': 'Un DR original de 5 lo habría destruido o dejado en Shock:',
  'game.describe.wreckSpreadFlame':
    'El {vehicle} en llamas propaga el fuego a {to}: DR {dice} ≥ {needed}, llamas (B25.6)',
  'game.describe.wreckSpreadNone':
    'El {vehicle} en llamas no propaga el fuego a {to}: DR {dice} < {needed} (B25.6)',
  'game.describe.wreckSpreadHeavy':
    'Vientos fuertes: el {vehicle} en llamas propaga el fuego a {to}, llamas (B25.63)',
  'game.describe.wreckSpreadGust':
    'Ráfagas: el {vehicle} en llamas propaga el fuego a {to}, llamas (B25.651)',
  'game.describe.wreckBlazeGone':
    '{loc} es un incendio: se retira el Wreck en llamas de {vehicle} (B25.14)',
  'game.describe.swAssembled': '{rule}: {unit} monta {sw}',
  'game.describe.onceDrNmcConcealment':
    'cada MMC en Good Order que no esté apilada con un leader en Good Order hace un NMC',
  'game.describe.onceDrHalted':
    '{leader} y todas las unidades apiladas con él quedan detenidos durante el turno de juego {turn}: ninguna acción salvo huir o combate cuerpo a cuerpo',
  'game.describe.onceDrHaltedIn':
    '{leader} en {hex} y todas las unidades apiladas con él quedan detenidos durante el turno de juego {turn}: ninguna acción salvo huir o combate cuerpo a cuerpo',
  'game.describe.onceDrHaltedLeader':
    'el leader y todas las unidades apiladas con él quedan detenidos durante el turno de juego {turn}: ninguna acción salvo huir o combate cuerpo a cuerpo',
  'game.describe.onceDrSpent': 'sin efecto; el dr se ha gastado',
  'game.describe.onceDr': '{rule}: dr {dr} (necesita < {turn}) — {outcome}',
  'game.describe.onceDrNmcLosesConcealment':
    'NMC {unit}: DR {dr} → {final} contra {morale} — fallado: pierde su ocultación',
  'game.describe.onceDrNmcFailed':
    'NMC {unit}: DR {dr} → {final} contra {morale} — fallado (sin efecto)',
  'game.describe.onceDrNmcPassed': 'NMC {unit}: DR {dr} → {final} contra {morale} — superado',
  'game.describe.onceDrRallied': {
    one: '{rule}: {units} se reagrupa automáticamente junto a {leader}',
    other: '{rule}: {units} se reagrupan automáticamente junto a {leader}',
  },
  'game.describe.leaderReliefCheck':
    '{rule}: {leader} ({unit}) falló su chequeo de moral y es relevado: pinned durante el resto de la partida; {replacement} entra en el turno {turn}',
  'game.describe.leaderReliefMc':
    '{rule}: {leader} ({unit}) falló un MC y es relevado: pinned durante el resto de la partida; {replacement} entra en el turno {turn}',
  'game.describe.edgeNorth': 'norte',
  'game.describe.edgeEast': 'este',
  'game.describe.edgeSouth': 'sur',
  'game.describe.edgeWest': 'oeste',
  'game.describe.entryAfterFireReinforcements': 'refuerzos',
  'game.describe.entryAfterFire':
    '{rule}: primer ataque de fuego {firer} (turno {firedOn}): {group} {side} entran en el turno {turn}',
  'game.describe.entryAfterFireEdge':
    '{rule}: primer ataque de fuego {firer} (turno {firedOn}): {group} {side} entran en el turno {turn} por el borde {edge}',
  'game.describe.entryAfterFireTheir':
    '{rule}: su primer ataque de fuego (turno {firedOn}): {group} {side} entran en el turno {turn}',
  'game.describe.entryAfterFireTheirEdge':
    '{rule}: su primer ataque de fuego (turno {firedOn}): {group} {side} entran en el turno {turn} por el borde {edge}',
  'game.describe.reinforcementAppears': 'Aparece un refuerzo {side}: {units} en {hexes}',
  'game.describe.reinforcementDelayed': {
    one: 'El refuerzo {side} no puede aparecer: no hay hexágono donde desplegarlo; previsto para el turno {turn}',
    other:
      'Los refuerzos {side} no pueden aparecer: no hay hexágono donde desplegarlos; previstos para el turno {turn}',
  },
  'game.describe.reserveKept': {
    one: '{side} retuvo {count} unidad: entra en el turno {turn} por el borde {edges}',
    other: '{side} retuvo {count} unidades: entran en el turno {turn} por el borde {edges}',
  },
  'game.describe.reserveKeptLabel': {
    one: '{side} retuvo {count} unidad ({label}): entra en el turno {turn} por el borde {edges}',
    other:
      '{side} retuvo {count} unidades ({label}): entran en el turno {turn} por el borde {edges}',
  },
  'game.describe.weatherBegins': 'DR de clima {dr}: comienza {sky}',
  'game.describe.weatherEnds': 'DR de clima {dr}: termina {sky}',
  'game.describe.weatherNoChange': 'DR de clima {dr}: sin cambios',
  'game.describe.weatherNow': 'Clima actual: {weather}',
  'game.describe.noLosText':
    '{kind} contra {hex} desde {from}: {why} — {units} dispararon para nada',
  'game.describe.noLosTextDr':
    '{kind} contra {hex} desde {from}: {why} — {units} dispararon para nada (DR {dr} para avería y ROF)',
  'game.describe.noLosTextDrCowers':
    '{kind} contra {hex} desde {from}: {why} — {units} dispararon para nada (DR {dr} para avería y ROF, se acobarda)',
  'game.describe.noLosObstructed':
    'LOS obstruida: un FT no puede atacar a largo alcance a través de ella (ASLRB A22.32)',
  'game.describe.noLosBlocked': 'sin LOS ({blockers})',
  'game.describe.noDrText':
    '{kind} contra {hex}: {fp} FP → columna {column}, DRM {drm}: no se hace DR, ya que ni su mejor tirada podría tener resultado ahí (ASLRB A14.1)',
  'game.describe.noDrTextNoColumn':
    '{kind} contra {hex}: {fp} FP → sin columna, DRM {drm}: no se hace DR, ya que ni su mejor tirada podría tener resultado ahí (ASLRB A14.1)',
  'game.describe.resultConcealed': '? (oculta): {result} (DR final {dr})',
  'game.describe.resultCritical': '{unit}: eliminada con su Gun (impacto crítico)',
  'game.describe.resultLine': '{unit}: {result} (DR final {dr})',
  'game.describe.resultLineOwn': '{unit}: {result} (DR final {dr}: {own})',
  'game.describe.resultLineNoCheck':
    '{unit}: {result} (DR final {dr}) — sin efecto: ya estaba pinned o desmoralizada (un PTC solo afecta a unidades no desmoralizadas y no pinned)',
  'game.describe.resultLineOwnNoCheck':
    '{unit}: {result} (DR final {dr}: {own}) — sin efecto: ya estaba pinned o desmoralizada (un PTC solo afecta a unidades no desmoralizadas y no pinned)',
  'game.describe.resultRow': '{unit}: DR final {dr}',
  'game.describe.resultRowNoCheck': 'sin efecto (ya pinned o desmoralizada)',
  'game.describe.dmPlaced': '{units}: colocadas bajo DM (el ataque podía causar un NMC)',
  'game.describe.rofKept':
    '{sw} mantiene el ROF (dr de color {dr} ≤ {rof}): puede volver a disparar en esta fase',
  'game.describe.rofLostExceeded': '{sw} pierde el ROF: dr de color {dr} > {rof}',
  'game.describe.rofLost': '{sw} pierde el ROF: {why}',
  'game.describe.residualHalf': 'la mitad de la columna {column}: {half}',
  'game.describe.residualOutside': {
    one: '−{count} columna por +{count} DRM desde fuera del hexágono',
    other: '−{count} columnas por +{count} DRM desde fuera del hexágono',
  },
  'game.describe.residualAirBurst': {
    one: '+{count} columna (Air Burst)',
    other: '+{count} columnas (Air Burst)',
  },
  'game.describe.residualLeft': 'Residual FP {fp} en {hex}',
  'game.describe.residualLeftWhy': 'Residual FP {fp} en {hex} ({why})',
  'game.describe.rofDeclined': '{sw} renuncia a su ROF: {fp} de Residual FP en {hex}',
  'game.describe.vehicleStatusImmobilized': '{vehicle} queda Immobilized ({by})',
  'game.describe.vehicleStatusShocked': '{vehicle} queda en Shock ({by})',
  'game.describe.vehicleStatusStunned': '{vehicle} queda en Stun ({by})',
  'game.describe.vehicleStatusStun': '{vehicle} queda en STUN y en Recall ({by})',
  'game.describe.vehicleStatusBu': '{vehicle} se abotona ({by})',
  'game.describe.vehicleStatusOther': '{vehicle} {status} ({by})',
  'game.describe.vehicleCheckPasses':
    '{check} de la crew de {vehicle} (moral {morale}): DR {dr} → superado',
  'game.describe.vehicleCheckFails':
    '{check} de la crew de {vehicle} (moral {morale}): DR {dr} → fallado',
  'game.describe.collateralAttack':
    'Ataque colateral contra la crew de {target}: columna {column}, DR {dr} +{drm} CE → {result}',
  'game.describe.areaHitKill':
    '{vehicle} recibe un impacto de tipo de blanco Área en {location}: destruido',
  'game.describe.areaHitShock':
    '{vehicle} recibe un impacto de tipo de blanco Área en {location}: Shock',
  'game.describe.areaHitImmobilized':
    '{vehicle} recibe un impacto de tipo de blanco Área en {location}: Immobilized',
  'game.describe.areaHitNone':
    '{vehicle} recibe un impacto de tipo de blanco Área en {location}: sin efecto sobre el AFV',
  'game.describe.areaHitSpared':
    '{vehicle} recibe un impacto de tipo de blanco Área en {location}: {reason}',
  'game.describe.hdHullHitTrench':
    'impacto en el casco de {target}: sin efecto, está Hull Down bajo la trinchera (ASLRB B27.52, D4.2)',
  'game.describe.hdHullHitRoadblock':
    'impacto en el casco de {target}: sin efecto, está Hull Down tras la barricada (ASLRB B9.36, D4.2)',
  'game.describe.caseGImmobilized':
    '{target}: impacto en el casco, Immobilized por el intento de inmovilización deliberada (ASLRB C5.72)',
  'game.describe.caseGTurret':
    '{target}: impacto en la torreta, sin efecto en un intento de inmovilización deliberada (ASLRB C5.72)',
  'game.describe.boreSightSet': '{weapon} hace Bore Sighting sobre {loc} (ASLRB C6.42)',
  'game.describe.boreSightCleared': '{weapon}: Bore Sighting eliminado',
  'game.describe.bombardArea':
    'Bombardeo por parte de {side}: {area} designada, {count} hexágonos (C1.81)',
  'game.describe.bombardSpared':
    'Bombardeo: los seis dr son {dr} (finales {finals}); filas {coords} a salvo ({spared} hexágonos), {attacked} hexágonos bombardeados (C1.81)',
  'game.describe.bombardCheck':
    'NMC de bombardeo: {what} en {hex}, DR {dr} contra {ml}: {outcome} (C1.82)',
  'game.describe.bombardWhat.building': 'el edificio',
  'game.describe.bombardWhat.pillbox': 'el búnker',
  'game.describe.bombardWhat.wire': 'la alambrada',
  'game.describe.bombardWhat.roadblock': 'la barricada',
  'game.describe.bombardWhat.mines': 'el campo de minas',
  'game.describe.bombardWhat.vehicle': 'un vehículo',
  'game.describe.bombardWhat.weapon': 'un arma',
  'game.describe.bombardWhat.dummy': 'una pila "?"',
  'game.describe.bombardOutcome.passed': 'superado',
  'game.describe.bombardOutcome.rubbled': 'en escombros',
  'game.describe.bombardOutcome.rubbledFrom': 'en escombros desde el nivel {level} hacia arriba',
  'game.describe.bombardOutcome.destroyed': 'destruido con su contenido',
  'game.describe.bombardOutcome.eliminated': 'eliminado',
  'game.describe.bombardOutcome.immobilized': 'Immobilized',
  'game.describe.bombardOutcome.malfunctioned': 'averiado',
  'game.describe.bombardDone': 'Bombardeo terminado: comienza el juego (C1.8)',
  'game.describe.shellholeFfe':
    'Cráteres en {hex}: un KIA original de un FFE de HE de 150+mm (B2.1)',
  'game.describe.shellholeBombard': 'Cráteres en {hex} por el bombardeo (C1.823)',
  'game.describe.boreSightDone': 'Bore Sighting registrado ({side}, ASLRB C6.42)',
  'game.describe.boreSightRevealed':
    '{weapon} había hecho Bore Sighting sobre {loc}: Caso M -2 (ASLRB C6.4)',
  'game.describe.boreSightLost': '{weapon}: Bore Sighting perdido, {reason} (ASLRB C6.43)',
  'game.describe.hdChosenTem':
    '{vehicle}: se toma el TEM del hexágono en lugar de Hull Down para este disparo (ASLRB B9.36, D4.2)',
  'game.describe.gunDuelVehicle':
    'Duelo de cañones (C2.2401): {vehicle} responde a {weapon}; DRM de duelo {vDrm} contra {dDrm}: {vehicle} dispara primero',
  'game.describe.gunDuelDefender':
    'Duelo de cañones (C2.2401): {vehicle} responde a {weapon}; DRM de duelo {vDrm} contra {dDrm}: {weapon} dispara primero',
  'game.describe.gunDuelDrOffVehicle':
    'Duelo de cañones (C2.2401): {vehicle} responde a {weapon}; DRM de duelo igual {vDrm}, DR final de To Hit {vFinal} contra {dFinal}: {vehicle} dispara primero',
  'game.describe.gunDuelDrOffDefender':
    'Duelo de cañones (C2.2401): {vehicle} responde a {weapon}; DRM de duelo igual {vDrm}, DR final de To Hit {vFinal} contra {dFinal}: {weapon} dispara primero',
  'game.describe.gunDuelSimultaneous':
    'Duelo de cañones (C2.2401): {vehicle} responde a {weapon}; DRM de duelo igual {vDrm} y DR final de To Hit igual {vFinal}: ambos disparos son simultáneos',
  'game.describe.gunDuelBffDefender':
    'Duelo de cañones (C5.33): {weapon} responde al Bounding First Fire de {vehicle}; DRM de duelo {dDrm} contra {vDrm}: {weapon} dispara primero',
  'game.describe.gunDuelBffDrOffVehicle':
    'Duelo de cañones (C5.33): {weapon} responde al Bounding First Fire de {vehicle}; DRM de duelo igual {vDrm}, DR final {dFinal} contra {vFinal}: {vehicle} dispara primero',
  'game.describe.gunDuelBffDrOffDefender':
    'Duelo de cañones (C5.33): {weapon} responde al Bounding First Fire de {vehicle}; DRM de duelo igual {vDrm}, DR final {dFinal} contra {vFinal}: {weapon} dispara primero',
  'game.describe.gunDuelBffSimultaneous':
    'Duelo de cañones (C5.33): {weapon} responde al Bounding First Fire de {vehicle}; DRM de duelo igual {vDrm} y DR final igual {vFinal}: ambos disparos son simultáneos',
  'game.describe.gunDuelVoidVehicle':
    'El disparo de duelo de {vehicle} queda anulado: ya no puede disparar (C2.2401)',
  'game.describe.gunDuelVoidDefender':
    'El disparo de {weapon} queda anulado: ya no puede disparar (C2.2401)',
  'game.describe.hdChosenHullDown': '{vehicle}: Hull Down para este disparo (ASLRB B9.36, D4.2)',
  'game.describe.rclBackblast':
    'Backblast de {weapon} en {zone}: nadie allí resulta afectado (ASLRB C12.3, C12.31)',
  'game.describe.rclBackblastTi':
    'Backblast de {weapon} en {zone}: {units} TI durante el resto del turno de jugador (ASLRB C12.31)',
  'game.describe.rclFlame':
    'Backblast de RCL en {hex}: DR de llamas {dice} contra número de ignición {needed}: sin fuego (ASLRB C12.4)',
  'game.describe.rclFlameFlame':
    'Backblast de RCL en {hex}: DR de llamas {dice} contra número de ignición {needed}: llamas (ASLRB C12.4)',
  'game.describe.manhandleTi':
    '{units} TI durante el resto del turno de jugador: el empuje ha terminado (ASLRB C10.3, A4.8)',
  'game.describe.vehicleRecuperationShockRecovers':
    '{vehicle} recuperación de Shock, dr {dr}: se recupera',
  'game.describe.vehicleRecuperationShockUk':
    '{vehicle} recuperación de Shock, dr {dr}: pasa a Unconfirmed Kill',
  'game.describe.vehicleRecuperationShockWreck':
    '{vehicle} recuperación de Shock, dr {dr}: queda como Wreck',
  'game.describe.vehicleRecuperationUkRecovers':
    '{vehicle} recuperación de Unconfirmed Kill, dr {dr}: se recupera',
  'game.describe.vehicleRecuperationUkUk':
    '{vehicle} recuperación de Unconfirmed Kill, dr {dr}: pasa a Unconfirmed Kill',
  'game.describe.vehicleRecuperationUkWreck':
    '{vehicle} recuperación de Unconfirmed Kill, dr {dr}: queda como Wreck',
  'game.describe.vehicleSmokePlaced':
    '{vehicle} humo {dispenser}: DR {dr} → Smoke dispersado en {hex}',
  'game.describe.vehicleSmokeNone': '{vehicle} humo {dispenser}: DR {dr} → sin humo',
  'game.describe.vehicleMotionAttemptSucceeds':
    '{vehicle} intento de Motion: dr {dr} contra {mp} MP en su LOS → en Motion',
  'game.describe.vehicleMotionAttemptFails':
    '{vehicle} intento de Motion: dr {dr} contra {mp} MP en su LOS → falla',
  'game.describe.vehicleMoveBegin': '{vehicle} comienza su movimiento detenido, sin arrancar',
  'game.describe.vehicleMoveOnInMotion': '{vehicle} sigue moviendo en Motion (sin MP de arranque)',
  'game.describe.vehicleMoveStart': '{vehicle} arranca ({mp} MP)',
  'game.describe.vehicleMoveRestart': '{vehicle} vuelve a arrancar (1 MP)',
  'game.describe.vehicleMoveStop': '{vehicle} se detiene',
  'game.describe.vehicleMoveStopMp': '{vehicle} se detiene (1 MP)',
  'game.describe.vehicleMoveDelay': '{vehicle} espera {mp} MP',
  'game.describe.vehicleMoveTurn': {
    one: '{vehicle} gira el casco {count} vértice ({mp} MP)',
    other: '{vehicle} gira el casco {count} vértices ({mp} MP)',
  },
  'game.describe.vehicleMoveTurret': '{vehicle} orienta su torreta',
  'game.describe.vehicleMoveEndInMotion': '{vehicle} termina su movimiento en Motion',
  'game.describe.vehicleMoveEnd': '{vehicle} termina su movimiento',
  'game.describe.vehicleMotionTurnHull': {
    one: '{vehicle} gira el casco {count} vértice en Motion (gratis)',
    other: '{vehicle} gira el casco {count} vértices en Motion (gratis)',
  },
  'game.describe.vehicleMotionTurnTurret': '{vehicle} orienta su torreta (en Motion)',
  'game.describe.vehicleReliabilityRuns': '{vehicle} DR de fiabilidad mecánica {dr}: funciona',
  'game.describe.vehicleReliabilityStalls':
    '{vehicle} DR de fiabilidad mecánica {dr}: se cala, {wasted} MP perdidos (Russian Vehicle Note M)',
  'game.describe.vehicleReliabilityBreaksDown':
    '{vehicle} DR de fiabilidad mecánica {dr}: se avería: Immobilized',
  'game.describe.ssrReinforcements':
    '{rule}: refuerzos {side}, dr {dr} → entran este turno {n}× {what}',
  'game.describe.ssrReinforcementsChart': 'Tabla del turno {turn}: {chart}',
  'game.describe.ssrEntryOrderTurn': '{group} entra en el turno {turn}',
  'game.describe.ssrEntryOrderDr': '{rule}: orden de entrada {side}, dr {dr} → {turns}',
  'game.describe.ssrEntryLosses': {
    one: '{rule}: pérdidas de {group}, dr {dr} → {count}× {from} se convierte en {to}',
    other: '{rule}: pérdidas de {group}, dr {dr} → {count}× {from} se convierten en {to}',
  },
  'game.describe.ssrForceChart': '{rule}: {side} {chart} dr {dr} → {units}',
  'game.describe.ssrForceChartVp': '{rule}: {side} {chart} dr {dr} → {units}; {vp} VP para ganar',
  'game.describe.ssrScatterSecret': '{group} en secreto',
  'game.describe.ssrScatterAt': '{group} en {hex}',
  'game.describe.ssrScatterStacks': { one: '{group} {count} pila', other: '{group} {count} pilas' },
  'game.describe.ssrScatter': '{rule}: hexágonos de reunión {side} elegidos: {groups} ({stacks})',
  'game.describe.ssrScatterNorth': 'norte',
  'game.describe.ssrScatterNortheast': 'nordeste',
  'game.describe.ssrScatterSoutheast': 'sudeste',
  'game.describe.ssrScatterSouth': 'sur',
  'game.describe.ssrScatterSouthwest': 'sudoeste',
  'game.describe.ssrScatterNorthwest': 'noroeste',
  'game.describe.ssrScatterLanded':
    '{rule}: pila {label} ({units}) — dado de color {colored} ({direction}), dado blanco {white} → {hex}',
  'game.describe.ssrScatterLandedOff':
    '{rule}: pila {label} ({units}) — dado de color {colored} ({direction}), dado blanco {white} → {hex} (fuera del mapa: en el hexágono de borde más cercano, pinned y CX)',
  'game.describe.ssrLengthSecret':
    '{rule}: duración de la partida {side} (secreta): {length} turnos',
  'game.describe.ssrLengthRecorded': '{rule}: {side} anotó en secreto la duración de la partida',
  'game.describe.ssrEntryStretchReinforcements': 'los refuerzos',
  'game.describe.ssrEntryStretch':
    'Tramo de entrada {side}: {forces} entran por {label} ({from}–{to})',
  'game.describe.ssrEntryHex': 'Hexágono de entrada {side}: {forces} entran por {label}',
  'game.describe.ssrLengthRevealed':
    '{rule}: la partida dura {length} turnos — tableros en juego: {boards}',
  'game.describe.ssrLengthRevealedRemoved':
    '{rule}: la partida dura {length} turnos — tableros en juego: {boards} · retirados del OB {side}: {units}',
  'game.describe.ssrReinforcementTable': '{rule}: tabla de refuerzos {side} dr {dr} → {units}',
  'game.describe.ssrReinforcementTableNothing': '{rule}: tabla de refuerzos {side} dr {dr} → nada',
  'game.describe.ssrEntryGroupsPick': '{group} en el turno {turn} en {hex}',
  'game.describe.ssrEntryGroupsSecret': '{rule}: grupos de entrada {side} (secretos): {picks}',
  'game.describe.ssrEntryGroupsPicked':
    '{rule}: {side} eligió en secreto sus grupos, turnos y hexágonos de entrada',
  'game.describe.ssrLeaderPtcPinned':
    '{rule}: 1PTC {unit}: DR {dr} {drm} → {final} contra {morale} — pinned durante este turno de jugador',
  'game.describe.ssrLeaderPtcPassed':
    '{rule}: 1PTC {unit}: DR {dr} {drm} → {final} contra {morale} — superado',
  'game.describe.fortFoxholeDug': '{side} cavan un pozo de tirador 1S en {hex} (ASLRB B27.11)',
  'game.describe.fortCounter': '{kind} {hex}',
  'game.describe.fortHidden': '{kind} {hex} (escondido)',
  'game.describe.fortRecorded': '{kind} {hex} (anotado)',
  'game.describe.fortPlacedOwn': '{side} colocó: {counters} (SSR)',
  'game.describe.fortPlaced': {
    one: '{side} colocó {count} ficha de fortificación (SSR)',
    other: '{side} colocó {count} fichas de fortificación (SSR)',
  },
  'game.describe.fortPlacedShown': {
    one: '{side} colocó {count} ficha de fortificación (SSR): {counters}',
    other: '{side} colocó {count} fichas de fortificación (SSR): {counters}',
  },
  'game.describe.fortPlacedSecret': {
    one: '{side} colocó {count} ficha de fortificación (SSR): {secret} escondidas o anotadas',
    other: '{side} colocó {count} fichas de fortificación (SSR): {secret} escondidas o anotadas',
  },
  'game.describe.fortPlacedShownSecret': {
    one: '{side} colocó {count} ficha de fortificación (SSR): {counters}; {secret} escondidas o anotadas',
    other:
      '{side} colocó {count} fichas de fortificación (SSR): {counters}; {secret} escondidas o anotadas',
  },
  'game.describe.pillboxKnownSmoke':
    'Búnker en {hex}: el SMOKE colocado desde dentro hace que su contenido sea conocido por el enemigo a 16 hexágonos o menos con LOS hasta él (ASLRB B30.7)',
  'game.describe.pillboxKnownAttack':
    'Búnker en {hex}: un ataque hecho desde dentro hace que su contenido sea conocido por el enemigo a 16 hexágonos o menos con LOS hasta él (ASLRB B30.7)',
  'game.describe.fortRevealedByLos': 'una unidad enemiga en Good Order en LOS',
  'game.describe.fortRevealedByTem': 'la reclamación de su TEM',
  'game.describe.fortRevealedByConcealment': 'una unidad dentro que pierde la ocultación',
  'game.describe.fortRevealedByEntry': 'una unidad que entra en ella',
  'game.describe.fortRevealedByAttempt': 'un movimiento enemigo que impide',
  'game.describe.fortRevealedByAttack': 'su ataque',
  'game.describe.fortRevealedBySearch': 'un registro',
  'game.describe.fortRevealedByGrown':
    'un nuevo pozo de tirador cavado allí que sustituye a su ficha (ASLRB B27.12)',
  'game.describe.fortRevealedByRout':
    'una unidad en huida que se mete debajo, fuera del alcance de la Interdiction (ASLRB B27.41)',
  'game.describe.fortRevealedBySniper':
    'su propietario, para el objetivo alternativo de un francotirador enemigo (ASLRB A14.21)',
  'game.describe.fortRevealedByStrengthHidden':
    'un ataque de minas cuyo resultado había que verificar: se muestra su potencia (ASLRB B28.41)',
  'game.describe.fortRevealedByStrength': 'la revelación de su potencia (ASLRB B28.41, B28.53)',
  'game.describe.fortRevealedByMineAttack':
    'su ataque contra una unidad que entra o sale: una ficha de campo de minas conocido, potencia hacia abajo (ASLRB B28.1, B28.48)',
  'game.describe.fortRevealedByDummyFound':
    'una unidad que entra: un hexágono sin minas del cinturón, marcado con un señuelo (ASLRB B28.47)',
  'game.describe.fortRevealed': '{kind} en {hex} revelado por {how} (ASLRB A12.33)',
  'game.describe.fortDummiesExtra': {
    one: '{side}: dr secreto de campos de minas señuelo {dr} — {count} ficha de señuelo más (ASLRB B28.47)',
    other:
      '{side}: dr secreto de campos de minas señuelo {dr} — {count} fichas de señuelo más (ASLRB B28.47)',
  },
  'game.describe.fortDummiesNone':
    '{side}: dr secreto de campos de minas señuelo {dr} — ninguno adicional (ASLRB B28.47)',
  'game.describe.fortifiedLocation': '{location} es una Location de edificio fortificado',
  'game.describe.fortifiedBuilding': 'El edificio {hex} está fortificado',
  'game.describe.fortifiedRevealedSniper':
    '{what} (+1 TEM): revelado por su propietario para el objetivo alternativo de un francotirador enemigo (ASLRB A14.21)',
  'game.describe.fortifiedRevealedFire': '{what} (+1 TEM): revelado por fuego contra {hex}',
  'game.describe.fortifiedRevealedAttempt':
    '{what} (+1 TEM): revelado por una unidad que intenta entrar en {hex}',
  'game.describe.fortifiedRevealedEntry':
    '{what} (+1 TEM): revelado por una unidad que entra en {hex}',
  'game.describe.checkFpf':
    'NMC por FPF del tirador {unit}: DR original {dr} → {final} contra {vs} — {outcome}',
  'game.describe.checkLine': '{check} {unit}: DR {dr} → {final} contra {vs} — {outcome}',
  'game.describe.checkLineReversed':
    '{check} {unit}: DR {dr} {mod} liderazgo invertido → {final} contra {vs} — {outcome}',
  'game.describe.checkRowFpf': 'NMC por FPF',
  'game.describe.checkRowFpfValue': '{unit}: DR original {dr} → {final} contra {vs}',
  'game.describe.checkRowValue': '{unit}: DR {dr} → {final} contra {vs}',
  'game.describe.checkRowReason': '{unit} ({reason}): DR {dr} → {final} contra {vs}',
  'game.describe.checkRowReasonReversed':
    '{unit} ({reason}): DR {dr} {mod} liderazgo invertido → {final} contra {vs}',
  'game.describe.routInterdiction': 'Interdiction',
  'game.describe.routInterdictionBy': 'Interdiction por {units}',
  'game.describe.routNoInterdictionLowCrawl': 'sin Interdiction (Low Crawl)',
  'game.describe.routNoInterdictionNotOpen': 'sin Interdiction (no es Open Ground)',
  'game.describe.routNoInterdictionEntrenched':
    'sin Interdiction (dentro del atrincheramiento, ASLRB B27.41)',
  'game.describe.routNoInterdictionNoEnemy': 'sin Interdiction (ningún enemigo capaz de hacerla)',
  'game.describe.routStep': 'Huida: {unit} a {hex} · {why}',
  'game.describe.routLowCrawl': 'Low Crawl: {unit} a {hex} · {why}',
  'game.describe.routRefigured': 'Destino recalculado desde {hex} (ASLRB A10.51)',
  'game.describe.routRefiguredAdjacent':
    'Destino recalculado desde {hex}: {hex} es ADYACENTE a {unit} (ASLRB A10.51)',
  'game.describe.routRefiguredInView':
    'Destino recalculado desde {hex}: {unit} apareció a la vista (ASLRB A10.51)',
  'game.describe.swManned': '{weapon} servido ahora por {unit}',
  'game.describe.swCarried': '{weapon} llevado ahora por {unit}',
  'game.describe.swLeft': '{weapon} dejado en {hex}',
  'game.describe.czLost': 'se fue con la última unidad que tenía debajo',
  'game.describe.czLone': 'un "?" no puede quedar solo (A12.1 nota 18)',
  'game.describe.czCombined': 'se combinaron dos pilas ocultas (A12.11)',
  'game.describe.czDetected': 'un señuelo descubierto por detección (A12.15)',
  'game.describe.czMoved': 'un señuelo movió al descubierto ante un enemigo en Good Order (A12.11)',
  'game.describe.czOpen': 'un señuelo en Open Ground en LOS enemiga (A12.11)',
  'game.describe.czAttacked': 'una pila de señuelos atacada (A12.14)',
  'game.describe.czChecks': 'una pila de señuelos falló su chequeo de nivel de moral 7 (A12.14)',
  'game.describe.czShown': 'una pila de señuelos no pudo mostrar una unidad real (A12.15)',
  'game.describe.czRemoved': 'Un "?" retirado ({why})',
  'game.describe.pieceEliminated': '{unit} eliminada ({reason})',
  'game.describe.acqLost': '{unit} pierde su ficha de objetivo adquirido',
  'game.describe.acqLostOwnFp':
    '{unit} pierde su ficha de objetivo adquirido (su poseedor disparó su propio FP, {rule})',
  'game.describe.swMalfunctions': '{weapon} se avería',
  'game.describe.swMalfunctionsFixed': '{weapon} de {vehicle} se avería',
  'game.describe.repairMa': 'MA',
  'game.describe.repairMg': 'MG',
  'game.describe.repairRepaired': '{weapon} de {vehicle} queda reparado (dr de reparación {dr})',
  'game.describe.repairDisabled':
    '{weapon} de {vehicle} queda inutilizado definitivamente (dr de reparación {dr})',
  'game.describe.repairRecalled':
    '{weapon} de {vehicle} queda inutilizado definitivamente (Recall) (dr de reparación {dr})',
  'game.describe.repairNone': '{weapon} de {vehicle} sigue averiado (dr de reparación {dr})',
  'game.describe.repairOther': '{weapon} de {vehicle} {result} (dr de reparación {dr})',
  'game.describe.ccAmbushBy': 'dr de Ambush en {hex}: {rolls} → Ambush {side}',
  'game.describe.ccAmbushNone': 'dr de Ambush en {hex}: {rolls} → sin Ambush',
  'game.describe.ccNoAttack': 'CC en {location} ({side}): ningún ataque declarado',
  'game.describe.ccTargetDrm': '{drm} contra {unit}',
  'game.describe.ccAttack':
    'CC en {location} ({side}): {odds}, DR {dr} contra destrucción {kill} — {result}',
  'game.describe.ccAttackChart':
    'CC en {location} ({side}): {odds}, DR {dr} contra destrucción {kill} de {chart} — {result}',
  'game.describe.ccAttackStrength':
    'CC en {location} ({side}): {attack} contra {defense} → {odds}, DR {dr} contra destrucción {kill} — {result}',
  'game.describe.ccAttackStrengthChart':
    'CC en {location} ({side}): {attack} contra {defense} → {odds}, DR {dr} contra destrucción {kill} de {chart} — {result}',
  'game.describe.randomSelectionTie': 'empate, se repite: {rolls}',
  'game.describe.randomSelectionNext': 'siguiente: {rolls}',
  'game.describe.randomSelection': '{what}, selección aleatoria (dr más alto): {rounds}',
  'game.describe.randomSelectionPicked':
    '{what}, selección aleatoria (dr más alto): {rounds} → {picked}',
  'game.describe.interdictionEliminated': 'eliminada',
  'game.describe.interdictionCasualty': 'Reducción por bajas',
  'game.describe.interdictionPinned': 'pinned: la huida termina aquí',
  'game.describe.interdictionPassed': 'superado',
  'game.describe.interdiction': 'Interdiction: {unit} — NMC, DR {dr} → {outcome}',
  'game.describe.interdictionMorale':
    'Interdiction: {unit} — NMC, DR {dr} contra moral desmoralizada {morale} → {outcome}',
  'game.describe.interdictionEntering':
    'Interdiction: {unit} al entrar en {hex} — NMC, DR {dr} → {outcome}',
  'game.describe.interdictionEnteringMorale':
    'Interdiction: {unit} al entrar en {hex} — NMC, DR {dr} contra moral desmoralizada {morale} → {outcome}',
  'game.describe.entryDrEnters': '{force}: dr de entrada {dr} (necesita {need}) → entra este turno',
  'game.describe.entryDrNotEnters':
    '{force}: dr de entrada {dr} (necesita {need}) → no entra este turno',
  'game.describe.grenadesSmokeUnseen':
    'Granadas de humo de una unidad fuera de la vista hacia {location}: dr {dr}',
  'game.describe.grenadesWpUnseen':
    'Granadas de WP de una unidad fuera de la vista hacia {location}: dr {dr}',
  'game.describe.grenadesSmokePlaced':
    'Granadas de humo de {unit} hacia {location}: dr {dr} (necesita ≤ {need}) → Smoke colocado',
  'game.describe.grenadesSmokeNone':
    'Granadas de humo de {unit} hacia {location}: dr {dr} (necesita ≤ {need}) → sin Smoke',
  'game.describe.grenadesWpPlaced':
    'Granadas de WP de {unit} hacia {location}: dr {dr} (necesita ≤ {need}) → WP colocado (+1)',
  'game.describe.grenadesWpNone':
    'Granadas de WP de {unit} hacia {location}: dr {dr} (necesita ≤ {need}) → sin WP',
  'game.describe.grenadeUpSmoke':
    'dr posterior {dr} (1–3 para colocarlo arriba): el Smoke va a {location} (ASLRB A24.1)',
  'game.describe.grenadeBackSmoke':
    'dr posterior {dr} (1–3 para colocarlo arriba): el Smoke va a su propia Location, {location} (ASLRB A24.1)',
  'game.describe.grenadeUpWp':
    'dr posterior {dr} (1–3 para colocarlo arriba): el WP va a {location} (ASLRB A24.1)',
  'game.describe.grenadeBackWp':
    'dr posterior {dr} (1–3 para colocarlo arriba): el WP va a su propia Location, {location} (ASLRB A24.1)',
  'game.describe.woundSeverityDr': 'Gravedad de la herida, dr {dr} ({cause})',
  'game.describe.woundSeveritySniper': 'Gravedad de la herida, dr {dr} ({cause})',
  'game.describe.rollDr': '{label}: DR {dr}',
  'game.describe.rollDrSmall': '{label}: dr {dice}',
  'game.describe.gameOverWin': 'Fin de la partida — gana {side} ({reason})',
  'game.describe.gameOverDraw': 'Fin de la partida — empate ({reason})',
  'game.describe.replacedCommissarSub': '{unit} pasa a ser un {counter} (A25.22)',
  'game.describe.replacedCommissarCr':
    'No se reagrupó bajo el comisario, reducción por bajas (A25.222): {unit} pasa a ser {counter}',
  'game.describe.replacedBecomes': '{unit} pasa a ser {counter}',
  'game.describe.replacedCr': 'Reducción por bajas: {unit} pasa a ser {counter}',
  'game.describe.replacedCommissar':
    'No se reagrupó bajo el comisario (A25.222): {unit} pasa a ser {counter}',
  'game.describe.replacedRally':
    'No se reagrupó bajo un leader japonés (SK4 8.1.7): {unit} pasa a ser {counter}',
  'game.describe.deployedAsTwo': '{squad} desplegado como dos {hs}',
  'game.describe.deployedAsTwoRule': '{rule}: {squad} desplegado como dos {hs}',
  'game.describe.elrReplaced': 'ELR: {unit} pasa a ser {counter} (falló por {failedBy}, ELR {elr})',
  'game.describe.leaderCreated': 'Creación de leader para {unit}: dr {dr} — se crea {leader}',
  'game.describe.leaderNotCreatedWhy':
    'Creación de leader para {unit}: dr {dr} — sin leader: {why}',
  'game.describe.leaderNotCreated': 'Creación de leader para {unit}: dr {dr} — sin leader',
  'game.describe.fortifiedLocations': '{side} fortificó {locations} (SSR)',
  'game.describe.fortifiedLocationsSecret': {
    one: '{side} designó en secreto {count} Location de edificio fortificado (SSR)',
    other: '{side} designó en secreto {count} Locations de edificio fortificado (SSR)',
  },
  'game.describe.fortifiedBuildings': '{side} fortificó el edificio {buildings} (SSR)',
  'game.describe.fortifiedBuildingsSecret': {
    one: '{side} designó en secreto {count} edificio fortificado (SSR)',
    other: '{side} designó en secreto {count} edificios fortificados (SSR)',
  },
  'game.describe.wireBypassRefused':
    'Alambrada en {wire}: {units} no pueden hacer Bypass de {hex} (ASLRB B26.44); no se gasta nada y el movimiento continúa',
  'game.describe.wireVehicleRefused':
    '{vehicle} encuentra alambrada en {hex}: no se gasta nada, y entrar le cuesta sus MP de alambrada y un chequeo de Bog (ASLRB B26.43)',
  'game.describe.entVehicleDitch':
    '{vehicle} encuentra una zanja antitanque: ningún vehículo puede entrar en ella (ASLRB B27.56) en {hex}; no se gasta nada',
  'game.describe.entVehicleFoxhole':
    '{vehicle} encuentra un pozo de tirador: entrar en su hexágono le cuesta a un vehículo blindado de ruedas 2 MP más (ASLRB B27.43) en {hex}; no se gasta nada',
  'game.describe.entVehicleTrench':
    '{vehicle} encuentra una trinchera: ningún vehículo de ruedas ni semioruga puede entrar en su hexágono (ASLRB B27.55) en {hex}; no se gasta nada',
  'game.describe.fortifiedGunRefused':
    '{units} no pueden empujar el Gun a {where}: una Location de edificio fortificado (ASLRB B23.93); los MF se gastan donde están y el movimiento termina',
  'game.describe.fortifiedAdvanceRefused':
    '{where} es una Location de edificio fortificado ocupada por un Squad en Good Order no pinned: {units} se queda donde está y pierde su avance (ASLRB B23.922)',
  'game.describe.fortifiedMoveRefused':
    '{where} es una Location de edificio fortificado ocupada por un Squad en Good Order no pinned: {units} se detiene antes, los MF se gastan donde está, y su movimiento termina (ASLRB B23.922)',
  'game.describe.breachDeclared':
    '{unit} coloca una DC contra el lado de hexágono {hexside} para abrir una brecha (1 MF, ASLRB B23.9221)',
  'game.describe.breachDud': 'Intento de brecha en el lado {hexside}: la DC no detona (DR {dr})',
  'game.describe.breachBreached':
    'Intento de brecha en el lado {hexside}: DR {dr} — {result}: se abre una brecha en el lado',
  'game.describe.breachUnfortified':
    'Intento de brecha en el lado {hexside}: DR {dr} — {result}: sin brecha: {hex} no es una Location de edificio fortificado, y la DC solo ataca como Area Fire (ASLRB B23.9221)',
  'game.describe.breachHolds':
    'Intento de brecha en el lado {hexside}: DR {dr} — {result}: el muro resiste',
  'game.describe.breachOpen':
    'Brecha: el lado {hexside} está abierto: la infantería puede entrar por él (ASLRB B23.9221)',
  'game.describe.breachOpenHe':
    'Brecha: el lado {hexside} está abierto (un KIA de HE): la infantería puede entrar por él (ASLRB B23.9221)',
  'game.describe.breachOpenLevel':
    'Brecha: el lado {hexside} en el nivel {level} está abierto: la infantería puede entrar por él (ASLRB B23.9221)',
  'game.describe.breachOpenLevelHe':
    'Brecha: el lado {hexside} en el nivel {level} está abierto (un KIA de HE): la infantería puede entrar por él (ASLRB B23.9221)',
  'game.describe.routDesignates': 'Huida: {unit} designa {hex} como su destino (ASLRB A10.51)',
  'game.describe.routReopened':
    'Huida: {unit} no puede terminar su huida en {hex} junto a una unidad enemiga que se ha hecho conocida allí: debe seguir huyendo con los MF que le quedan (ASLRB A10.533, A12.32, A10.51)',
  'game.describe.volBreakRange':
    '{unit} se desmoraliza voluntariamente (A10.41): en la LOS y el alcance normal de {by}; DM, puede huir',
  'game.describe.volBreakAdjacent':
    '{unit} se desmoraliza voluntariamente (A10.41): ADYACENTE a {by}; DM, puede huir',
  'game.describe.volBreakByCz': 'un "?" en {hex}',
  'game.describe.volBreakRefused':
    '{unit} no puede desmoralizarse voluntariamente: el "?" ADYACENTE en {locs} no ocultaba ninguna unidad, solo señuelos, y un señuelo no permite la desmoralización voluntaria (ASLRB A10.41, A12.11); sigue como estaba',
  'game.describe.disrupted':
    '{unit} desorganizado (fallado por {failedBy}, ELR {elr}; ninguna unidad inferior que lo reemplace, A19.12): sin autorreagrupamiento, se rinde a un enemigo ADYACENTE en Good Order',
  'game.describe.gurkhaHandToHand':
    '{side} hacen mano a mano el combate cuerpo a cuerpo en {hex} (Gurkhas, A25.43): números de eliminación rojos para ambos bandos mientras dure la melé; -1 al ataque de un Gurkha armado y no PIN contra infantería (J2.31)',
  'game.describe.notDisrupted':
    '{unit} solo desmoralizado (fallado por {failedBy}, ELR {elr}): {why}',
  'game.describe.surrenderRout': 'no podía huir sin Interdiction ni Low Crawl (A20.21)',
  'game.describe.surrenderDisrupted':
    'desorganizado, se rinde aunque tenga ruta de huida (A19.12, A20.21)',
  'game.describe.surrenderEncircled': 'cercado, se rinde aunque tenga ruta de huida (A7.7, A20.21)',
  'game.describe.surrenderDisruptedSame':
    'desorganizado, en una Location con un enemigo en Good Order (A19.12)',
  'game.describe.surrenderFailure': 'su huida falló junto al enemigo (A10.5, A20.21)',
  'game.describe.surrenderHeatOfBattle':
    'rendición por Heat of Battle, como si estuviera en la misma Location (A15.5, A20.21)',
  'game.describe.surrender': {
    one: '{units} en {hex} se rinde: {why}',
    other: '{units} en {hex} se rinden: {why}',
  },
  'game.describe.hobBarred': 'sin {result}: {why}',
  'game.describe.hobOriginal2':
    '2 original en el {source} de {unit}: DR de Heat of Battle {dr} = {final}: {results} ({rules})',
  'game.describe.hobOriginal2Treated':
    '2 original en el {source} de {unit}: DR de Heat of Battle {dr} = {final}: {results} ({from} tratado como {to}: {why}) ({rules})',
  'game.describe.hobRow': 'Heat of Battle',
  'game.describe.hobRowValue': '{unit}: DR {dr} → {final}',
  'game.describe.hobHardensFanatic': '{unit} obtiene Battle Hardening: Fanatic (A15.3, A10.8)',
  'game.describe.hobHardensTo': '{unit} obtiene Battle Hardening y pasa a {to} (A15.3)',
  'game.describe.hobRefusesFanatic': '{unit} rechaza el Battle Hardening a Fanatic (A15.3)',
  'game.describe.hobRefusesTo': '{unit} rechaza el Battle Hardening a {to} (A15.3)',
  'game.describe.integrityLossReduced':
    'Recuento de bajas {side} +{bpv} BPV ({unit} reducido a HS): {tally} de una base de Integrity de {base} (A16.1, A16.11)',
  'game.describe.integrityLossCaptured':
    'Recuento de bajas {side} +{bpv} BPV ({unit} capturado): {tally} de una base de Integrity de {base} (A16.1, A16.11)',
  'game.describe.integrityLossEliminated':
    'Recuento de bajas {side} +{bpv} BPV ({unit} eliminado): {tally} de una base de Integrity de {base} (A16.1, A16.11)',
  'game.describe.integrityAUnit': 'una unidad',
  'game.describe.integrityElr': 'ELR {from} → {to}',
  'game.describe.integrityElrLowered': 'ELR reducido',
  'game.describe.integrityAlreadyZero': 'ELR reducido (ya en 0, A16.21)',
  'game.describe.integrityUnderlined': 'moral subrayada',
  'game.describe.integrityNoLoss': 'sin pérdida de ELR',
  'game.describe.integrityCheck':
    'Chequeo de Integrity {side}: DR {dr} {cases} = {final}: {result} (A16.2)',
  'game.describe.integrityCheckLowered':
    'Chequeo de Integrity {side}: DR {dr} {cases} = {final}: {result} (A16.2, A16.21)',
  'game.describe.integrityRow': 'Chequeo de Integrity',
  'game.describe.integrityRowValue': '{side}: DR {dr} → {final}',
  'game.describe.integrityBase':
    'Refuerzos {side}: {bpv} BPV de MMC recibidos; la base de Integrity +{added}, hasta {base} (A16.12)',
  'game.describe.integrityBaseArmor':
    'Refuerzos {side}: {bpv} BPV de MMC y blindados recibidos; la base de Integrity +{added}, hasta {base} (A16.12)',
  'game.describe.regainDeclinesHardening':
    '{side} renuncia a intentar recuperar ELR tras el Battle Hardening de un leader (A16.3)',
  'game.describe.regainDeclinesReinforcements':
    '{side} renuncia a intentar recuperar ELR al recibir refuerzos (A16.3)',
  'game.describe.regainAttemptHardening':
    '{side} intenta recuperar ELR tras el Battle Hardening de un leader: DR {dr} = {final}: {result} (A16.3)',
  'game.describe.regainAttemptReinforcements':
    '{side} intenta recuperar ELR al recibir refuerzos: DR {dr} = {final}: {result} (A16.3)',
  'game.describe.regainElrCleared':
    'ELR {from} → {to}; se elimina el DRM +{cleared} por pérdida de base de Integrity',
  'game.describe.regainNoElrLost': 'ningún ELR perdido',
  'game.describe.regainNoElrLostCleared':
    'ningún ELR perdido; se elimina el DRM +{cleared} por pérdida de base de Integrity',
  'game.describe.regainFails': 'falla',
  'game.describe.regainRow': 'Recuperar ELR',
  'game.describe.regainRowValue': '{side}: DR {dr} → {final} (≤ 2)',
  'game.describe.hobHeroCreated':
    'Heat of Battle: {unit} crea un héroe (1-4-9) en su Location (A15.21)',
  'game.describe.hobNoHero': 'Heat of Battle: ningún héroe para {unit} (A15.21)',
  'game.describe.hobNoHeroWhy': 'Heat of Battle: ningún héroe para {unit}: {why} (A15.21)',
  'game.describe.hobHeroic':
    'Heat of Battle: {unit} se vuelve heroico: reagrupado, moral 9 o la suya, -1 a cualquier ataque en que participe (A15.21, A15.24)',
  'game.describe.hobSurrenders':
    'Heat of Battle: {unit} queda desmoralizado y desorganizado y se rinde a {receivers} (A15.5, A19.12)',
  'game.describe.hobSurrenderNoOne':
    'Heat of Battle: {unit} queda desmoralizado y desorganizado; ningún enemigo armado en Good Order ADYACENTE al que rendirse (A15.5, A19.12)',
  'game.describe.berserk':
    '{unit} entra en Berserk: moral 10, 8 MF; carga contra el enemigo conocido más cercano (A15.4, A15.43)',
  'game.describe.berserkWhy':
    '{unit} entra en Berserk ({why}): moral 10, 8 MF; carga contra el enemigo conocido más cercano (A15.4, A15.43)',
  'game.describe.berserkTcPasses':
    '{leader} está en Berserk: {unit} hace un TC de Berserk: DR {dr} = {final} contra {morale}: superado, Berserk con él (A15.41)',
  'game.describe.berserkTcFails':
    '{leader} está en Berserk: {unit} hace un TC de Berserk: DR {dr} = {final} contra {morale}: fallado, sigue como está (A15.41)',
  'game.describe.berserkEnded': '{unit} ya no está en Berserk (A15.46)',
  'game.describe.berserkEndedWhy': '{unit} ya no está en Berserk: {why} (A15.46)',
  'game.describe.chargeToEquidistant':
    'el enemigo conocido más cercano, a igual distancia en {locs}: el propietario elige uno',
  'game.describe.chargeToNearest': 'el enemigo conocido más cercano en {loc}',
  'game.describe.chargePicked': {
    one: 'Berserk: {units} carga contra {target}, elegido entre los objetivos a igual distancia (A15.43)',
    other:
      'Berserk: {units} cargan contra {target}, elegido entre los objetivos a igual distancia (A15.43)',
  },
  'game.describe.chargeRetarget': {
    one: 'Berserk: {units} carga ahora contra {to}, más cerca que antes (A15.431)',
    other: 'Berserk: {units} cargan ahora contra {to}, más cerca que antes (A15.431)',
  },
  'game.describe.charge': {
    one: 'Berserk: {units} carga contra {to} (A15.43)',
    other: 'Berserk: {units} cargan contra {to} (A15.43)',
  },
  'game.describe.chargeMoving': {
    one: 'Berserk: {units} carga contra {to}, en Berserk durante el movimiento (A15.43)',
    other: 'Berserk: {units} cargan contra {to}, en Berserk durante el movimiento (A15.43)',
  },
  'game.describe.chargeDropped': '{unit} suelta {sw}: {why}',
  'game.describe.chargeDroppedRule': '{unit} suelta {sw} (A15.431)',
  'game.describe.chargeKept': '{unit} conserva {sw} para su carga (A15.431)',
  'game.describe.chargeKeptNone': '{unit} no conserva ninguna SW para su carga (A15.431)',
  'game.describe.molCheckNone':
    '{unit}, chequeo de MOL: dr {roll} (un resultado final de 1-3 tiene MOL, ASLRB A22.611) → sin MOL',
  'game.describe.molCheckNoAttack':
    '{unit}, chequeo de MOL: dr {roll} (un resultado final de 1-3 tiene MOL, ASLRB A22.611) → sin MOL y sin ataque: un HS, crew o SMC que falla no puede atacar en absoluto (ASLRB A22.611)',
  'game.describe.molCheckAfvNone':
    '{unit}, chequeo de MOL: dr {roll} (un resultado final de 1-3 tiene MOL, ASLRB A22.611) → sin MOL: el ataque, menos los 4 FP del MOL, se hace contra cada unidad no blindada de la Location (ASLRB A22.612)',
  'game.describe.molCheckFp':
    '{unit}, chequeo de MOL: dr {roll} (un resultado final de 1-3 tiene MOL, ASLRB A22.611) → MOL: +4 FP',
  'game.describe.molCheckAfv':
    '{unit}, chequeo de MOL: dr {roll} (un resultado final de 1-3 tiene MOL, ASLRB A22.611) → MOL: el DR del ataque es su DR To Kill contra el AFV (ASLRB A22.612)',
  'game.describe.molCheckKindlingNone':
    '{unit}, chequeo de MOL (prender fuego): dr {roll} (un resultado final de 1-3 tiene MOL, ASLRB A22.611) → sin MOL: el intento sigue sin DRM (ASLRB A22.613)',
  'game.describe.molCheckKindling':
    '{unit}, chequeo de MOL (prender fuego): dr {roll} (un resultado final de 1-3 tiene MOL, ASLRB A22.611) → MOL: +2 a su DR para prender fuego (ASLRB A22.613)',
  'game.describe.dcThrow':
    '{thrower} lanza una DC a {hex} ({mode}; X# {x}): {drm}; después su propia Location {from}, {ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowSpared':
    '{thrower} lanza una DC a {hex} ({mode}; X# {x}): {drm}; su propia Location no es atacada: {reason} (ASLRB A23.6)',
  'game.describe.dcThrowVehicle':
    '{thrower} lanza una DC en {hex} contra {vehicle} ({mode}; X# {x}): DR de posición {drm}; después su propia Location {from}, {ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowVehicleSpared':
    '{thrower} lanza una DC en {hex} contra {vehicle} ({mode}; X# {x}): DR de posición {drm}; su propia Location no es atacada: {reason} (ASLRB A23.6)',
  'game.describe.dcMalfunction':
    'La DC lanzada sufre una avería: DR {dr} ≥ X# {x}; se retira sin detonar y no se ataca nada (ASLRB A23.4)',
  'game.describe.dcMalfunctionToKill':
    'La DC lanzada sufre una avería: DR To Kill {dr} ≥ X# {x}; se retira sin detonar y no se ataca nada (ASLRB A23.4)',
  'game.describe.dcSet':
    '{setter} coloca una DC en {loc}: todos sus MF ({mf}) como Hazardous Movement (ASLRB A23.7, A4.62)',
  'game.describe.dcSetAssisted':
    '{setter} coloca una DC en {loc}, con ayuda de {leader}: todos sus MF ({mf}) como Hazardous Movement (ASLRB A23.7, A4.62)',
  'game.describe.dcSetDrWhy':
    '{unit} estaba {why} antes de su dr: la DC no queda colocada (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledSet': 'dr de colocación de DC: la DC queda colocada (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledNotSet':
    'dr de colocación de DC: la DC no queda colocada (ASLRB A23.7)',
  'game.describe.dcSetDrSet':
    'dr de colocación de DC {dr} contra US# {us}: la DC queda colocada (ASLRB A23.7)',
  'game.describe.dcSetDrNotSet':
    'dr de colocación de DC {dr} contra US# {us}: la DC no queda colocada; sigue con su unidad (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderSet':
    'dr de colocación de DC {dr} {drm} ({leader}) contra US# {us}: la DC queda colocada (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderNotSet':
    'dr de colocación de DC {dr} {drm} ({leader}) contra US# {us}: la DC no queda colocada; sigue con su unidad (ASLRB A23.7)',
  'game.describe.dcSetPlaced': 'DC colocada en {loc}: colocada (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsr':
    'DC colocada en {loc}: colocada antes de la partida (ASLRB A23.7)',
  'game.describe.dcSetPlacedHidden':
    'DC colocada en {loc}: colocada antes de la partida, escondida (ASLRB A23.7)',
  'game.describe.dcSetPlacedDetonator':
    'DC colocada en {loc}: colocada; detonador {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsrDetonator':
    'DC colocada en {loc}: colocada antes de la partida; detonador {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedHiddenDetonator':
    'DC colocada en {loc}: colocada antes de la partida, escondida; detonador {detonator} (ASLRB A23.7)',
  'game.describe.dcSetRemoved': 'DC colocada en {loc} retirada: {reason} (ASLRB A23.72)',
  'game.describe.dcSetRevealedSearch':
    'Se revela una DC colocada escondida en {loc} (registro; ASLRB A23.72)',
  'game.describe.dcSetRevealedDetonation':
    'Se revela una DC colocada escondida en {loc} (su detonación; ASLRB A23.72)',
  'game.describe.dcDetonatePassed':
    '{who} hace detonar la DC colocada en {loc} ({mode}): DR de NTC {dr} — superado: detona (ASLRB A23.7)',
  'game.describe.dcDetonateFailed':
    '{who} hace detonar la DC colocada en {loc} ({mode}): DR de NTC {dr} — fallado: no detona; el intento contó como su uso de una SW (ASLRB A23.7)',
  'game.describe.dcDetonateVsPassed':
    '{who} hace detonar la DC colocada en {loc} ({mode}): DR de NTC {dr} contra {morale} — superado: detona (ASLRB A23.7)',
  'game.describe.dcDetonateVsFailed':
    '{who} hace detonar la DC colocada en {loc} ({mode}): DR de NTC {dr} contra {morale} — fallado: no detona; el intento contó como su uso de una SW (ASLRB A23.7)',
  'game.describe.dcDetonateItsDetonator': 'su detonador',
  'game.describe.dcSetMalfunction':
    'La DC colocada sufre una avería: DR {dr} ≥ X# {x}; se retira sin detonar (ASLRB A23.7)',
  'game.describe.dcSetMalfunctionEnemies': {
    one: 'La DC colocada sufre una avería: DR {dr} +{count} (unidad de infantería enemiga presente) ≥ X# {x}; se retira sin detonar (ASLRB A23.7)',
    other:
      'La DC colocada sufre una avería: DR {dr} +{count} (unidades de infantería enemigas presentes) ≥ X# {x}; se retira sin detonar (ASLRB A23.7)',
  },
  'game.describe.dcSetDestroyed':
    'Destrucción aleatoria de SW de la DC colocada en {loc}: dr {dr} en la columna {column}: {result}, eliminada (ASLRB A9.74, A23.72)',
  'game.describe.dcSetSurvives':
    'Destrucción aleatoria de SW de la DC colocada en {loc}: dr {dr} en la columna {column}: sobrevive (ASLRB A9.74, A23.72)',
  'game.describe.dcDetonatorChoose':
    'Detonador de la DC colocada desplegado: anota qué HS conserva la capacidad, {units} (Q&A de ASLRB A23.7)',
  'game.describe.dcDetonatorRecorded':
    'Detonador de la DC colocada anotado: {unit} (Q&A de ASLRB A23.7)',
  'game.describe.dcDetonatorNone':
    'La DC colocada ya no tiene detonador: la capacidad nunca se transfiere (Q&A de ASLRB A23.7)',
  'game.describe.molTkNegated':
    'dr de color 6 del MOL: el intento To Kill de {thrower} se anula, y sin ataque colateral (ASLRB A22.612)',
  'game.describe.molColoured': 'dr de color {colored} del MOL: {what} (ASLRB A22.6111)',
  'game.describe.molColouredFlame':
    'dr de color {colored} del MOL: {what}; una llama en {loc} (ASLRB A22.6111)',
  'game.describe.molColouredNoFlame':
    'dr de color {colored} del MOL: {what}; ninguna llama en {loc} (dr blanco {white}) (ASLRB A22.6111)',
  'game.describe.molColouredNoFlameWhy':
    'dr de color {colored} del MOL: {what}; ninguna llama en {loc} (dr blanco {white}: {why}) (ASLRB A22.6111)',
  'game.describe.molColouredVoidedBreaks':
    'FP de {thrower} y MOL anulados, {thrower} se desmoraliza',
  'game.describe.molColouredVoidedBerserk': 'FP de {thrower} y MOL anulados (Berserk: sin efecto)',
  'game.describe.molColouredAlight': 'el MOL incendia el objetivo',
  'game.describe.pfCheckFires':
    '{unit}, chequeo de Panzerfaust: dr {roll} (un resultado final de 1-3 encuentra un PF) → tiene un PF y lo dispara',
  'game.describe.pfCheckNone':
    '{unit}, chequeo de Panzerfaust: dr {roll} (un resultado final de 1-3 encuentra un PF) → sin PF',
  'game.describe.pfCheckPinned':
    '{unit}, chequeo de Panzerfaust: dr {roll} (un resultado final de 1-3 encuentra un PF) → sin PF, PIN (6 original)',
  'game.describe.pfCheckReduced':
    '{unit}, chequeo de Panzerfaust: dr {roll} → un 6 original estando PIN: reducción por bajas (Berserk o heroico, ASLRB C13.31)',
  'game.describe.atmmPlaced':
    '{unit}, chequeo de ATMM contra {vehicle}: dr {roll} (un resultado final de 1-3 coloca una) → -3 al ataque de CC',
  'game.describe.atmmNone':
    '{unit}, chequeo de ATMM contra {vehicle}: dr {roll} → ningún hombre en posición; el ataque de CC sigue sin ella',
  'game.describe.atmmPinned':
    '{unit}, chequeo de ATMM contra {vehicle}: dr {roll} → un 6 original: PIN (CCV -1), el ataque sigue',
  'game.describe.pfCheckBroken':
    '{unit}, chequeo de Panzerfaust: dr {roll} (un resultado final de 1-3 encuentra un PF) → sin PF, desmoralizado (6 original estando PIN)',
  'game.describe.rowTarget': 'Objetivo',
  'game.describe.rowToHit': 'To Hit',
  'game.describe.rowDrm': 'DRM',
  'game.describe.shotNoAmmo': 'sin {ammo}',
  'game.describe.shotCriticalHit': 'IMPACTO CRÍTICO',
  'game.describe.shotHit': 'IMPACTO',
  'game.describe.shotMiss': 'fallo',
  'game.describe.shotCaseKHit':
    '{result}; el "?" allí con TH {th} (Case K, ASLRB A12.13): también impactado',
  'game.describe.shotCaseKNotHit':
    '{result}; el "?" allí con TH {th} (Case K, ASLRB A12.13): no impactado',
  'game.describe.shotFiredByPair':
    '{weapon} (disparada por {firer} y {helper} como MMC no cualificada, A21.13)',
  'game.describe.shotFiredAsLightMortar':
    '{weapon} (disparada solo por {firer} como mortero ligero: sin ROF múltiple, C9.2)',
  'game.describe.shotSpottedBy': '{weapon} (con observación de {spotter}, C9.3)',
  'game.describe.spotterDesignated': '{spotter} es el Spotter de {mortar} (C9.3)',
  'game.describe.spotterPassed':
    '{spotter} conserva la designación de Spotter de {mortar} (A1.31, C9.3)',
  'game.describe.spotterLost':
    '{mortar} ha perdido a su Spotter {spotter} ({reason}): uno nuevo desde el inicio de la próxima MPh de su propietario (C9.3)',
  'game.describe.spotterLostEliminated': 'eliminado',
  'game.describe.spotterLostBroken': 'desmoralizado',
  'game.describe.spotterLostCaptured': 'capturado',
  'game.describe.spotterDue': 'Ya puede designarse un nuevo Spotter para {mortars} (C9.3)',
  'game.describe.spotterAcqLost':
    '{mortar} pierde la adquisición obtenida por su Spotter (C9.31, C6.5)',
  'game.describe.spotterBreakdown':
    '{mortar}, designado para fuego de oportunidad, no tenía ningún Spotter capaz de observar ni objetivo en su LOS: avería {dr} contra B{b}, {result} (C9.3)',
  'game.describe.spotterBreakdownNone': 'sin efecto',
  'game.describe.spotterBreakdownMalf': 'averiado',
  'game.describe.spotterBreakdownRemoved': 'retirado',
  'game.describe.shotFiredByHero':
    '{weapon} (disparada por {firer} como héroe, como si la capturara y disparara una crew enemiga, A15.23)',
  'game.describe.shot':
    '{weapon} contra {target} ({type}, alcance {range}): TH {th}, DR {dr} {drm} → {final}: {result}',
  'game.describe.shotRed':
    '{weapon} contra {target} ({type}, alcance {range}): TH {th} (rojo), DR {dr} {drm} → {final}: {result}',
  'game.describe.shotIntensive':
    'Intensive Fire: {weapon} contra {target} ({type}, alcance {range}): TH {th}, DR {dr} {drm} → {final}: {result}',
  'game.describe.shotIntensiveRed':
    'Intensive Fire: {weapon} contra {target} ({type}, alcance {range}): TH {th} (rojo), DR {dr} {drm} → {final}: {result}',
  'game.describe.shotThDrm': 'DRM de TH: {notes}',
  'game.describe.shotTitle': '{weapon} → {target} · To Hit',
  'game.describe.shotTitleIntensive': '{weapon} → {target} · Intensive Fire',
  'game.describe.shotRowTarget': '{type}, alcance {range}',
  'game.describe.shotRowTh': 'TH {th}',
  'game.describe.shotRowThRed': 'TH {th} (rojo)',
  'game.describe.shotRowResult': 'DR final {final} contra TH {th}',
  'game.describe.rowBasicTh': 'Basic TH#',
  'game.describe.shotRowBasicTh': 'Basic TH# {basic} (C3), Modified TH# {th} (C4)',
  'game.describe.shotRowBasicThNone': 'sin modificación de C4',
  'game.describe.rowSubDr': 'dr posterior',
  'game.describe.shotSubDrImprobable':
    'dr {dr}: Improbable Hit (1 CH, 2 torreta, 3 casco, 4-6 fallo; C3.6)',
  'game.describe.shotSubDr': 'dr {dr} tras el 2 original (C3.7)',
  'game.describe.shotSubDrText': ' (dr posterior {dr})',
  'game.describe.multipleHit':
    '{weapon}: impactos múltiples (C3.8): DR de efectos {first} y {second}, el tirador usa el DR {n}',
  'game.describe.multipleHitDeclined':
    '{weapon}: impactos múltiples (C3.8): DR de efectos {first}; el tirador no tira el segundo',
  'game.describe.multipleHitForfeited':
    '{weapon}: impactos múltiples (C3.8): el segundo impacto, en el casco de un objetivo Hull Down, no tiene efecto',
  'game.describe.depletionKept':
    '{ammo}, Depletion Number {n}, DR original {dr}: el Gun tiene {ammo} y puede volver a intentarlo',
  'game.describe.depletionLast':
    '{ammo}, Depletion Number {n}, DR original {dr}: el Gun tiene {ammo} solo para este disparo y luego se le agota',
  'game.describe.depletionNever':
    '{ammo}, Depletion Number {n}, DR original {dr}: el Gun nunca tuvo {ammo} y no ha disparado',
  'game.describe.depletionMalf':
    '{ammo}, Depletion Number {n}, DR original {dr}: el Gun sufre una avería y se queda sin {ammo}',
  'game.describe.depletionOther': '{ammo}, Depletion Number {n}, DR original {dr}: {result}',
  'game.describe.smokePlaced': 'Smoke colocado en {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedDispersed': 'Smoke disperso colocado en {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedWp': 'WP colocado en {hex} (Hindrance +{hindrance})',
  'game.describe.smokePlacedWpDispersed': 'WP disperso colocado en {hex} (Hindrance +{hindrance})',
  'game.describe.wpNmc': 'WP en {location}: NMC para {units}, restando el TEM (ASLRB A24.31)',
  'game.describe.wpNmcCh':
    'WP en {location}: NMC para {units}, restando el TEM: impacto crítico, se suma el TEM (ASLRB A24.31)',
  'game.describe.wpNmcAirBurst':
    'WP en {location}: NMC para {units}, restando el TEM: Air Burst, se suma el TEM (ASLRB A24.31)',
  'game.describe.wpNmcGrenade':
    'WP en {location}: NMC para {units}, restando el TEM (dado de color 6: impacto crítico, se suma el TEM) (ASLRB A24.31)',
  'game.describe.wpNmcNone': 'WP en {location}: ninguna unidad sufre NMC (ASLRB A24.31)',
  'game.describe.wpHit': 'Impacto de WP: NMC para {units}',
  'game.describe.wpHitAirBurst': 'Impacto de WP: NMC para {units} ({mod}, Air Burst)',
  'game.describe.wpHitCh':
    'Impacto de WP: NMC para {units} ({mod}, impacto crítico: se suma el TEM)',
  'game.describe.wpHitTem': 'Impacto de WP: NMC para {units} ({mod}: restando el TEM)',
  'game.describe.canister':
    '{weapon} dispara Canister contra {at}: DR de IFT {dr}, también para Depletion, avería y ROF',
  'game.describe.canisterNoAmmo':
    '{weapon} contra {at}: DR de IFT {dr} por encima del Depletion Number de Canister — sin Canister: no ha disparado',
  'game.describe.noLosNoAmmo':
    '{weapon} contra {target}: sin LOS ({blockedBy}) — y sin munición: no ha disparado',
  'game.describe.noLosFired':
    '{weapon} contra {target}: sin LOS ({blockedBy}) — el Gun ha disparado en vano',
  'game.describe.noLosFiredDr':
    '{weapon} contra {target}: sin LOS ({blockedBy}) — el Gun ha disparado en vano (DR de TH {dr} para avería, Depletion y ROF)',
  'game.describe.gunRofKept':
    '{weapon} mantiene el ROF (dr de color {colored} ≤ {rof}): puede volver a disparar en esta fase',
  'game.describe.gunRofLostExceeded': '{weapon} pierde el ROF: dr de color {colored} > {rof}',
  'game.describe.gunRofLost': '{weapon} pierde el ROF',
  'game.describe.gunRofLostWhy': '{weapon} pierde el ROF: {why}',
  'game.describe.gunRofLostNoResidualIntensive':
    '{weapon} pierde el ROF: {why}; sin Residual FP (el Intensive Fire no deja)',
  'game.describe.gunRofLostNoResidualMalfunction':
    '{weapon} pierde el ROF: {why}; sin Residual FP (un arma averiada no deja)',
  'game.describe.acquiredHex':
    '{weapon} adquiere el hexágono {hex}: ficha de objetivo adquirido -{level} colocada',
  'game.describe.acquiredHexFlipped':
    '{weapon} adquiere el hexágono {hex}: ficha de objetivo adquirido -{level} colocada (volteada)',
  'game.describe.acquiredUnits':
    '{weapon} adquiere a {units} en {hex}: ficha de objetivo adquirido -{level} colocada',
  'game.describe.acquiredUnitsFlipped':
    '{weapon} adquiere a {units} en {hex}: ficha de objetivo adquirido -{level} colocada (volteada)',
  'game.describe.acquiredKept':
    '{weapon} conserva su ficha de objetivo adquirido en {hex} (las unidades adquiridas se han separado)',
  'game.describe.acquiredKeptUnits':
    '{weapon} conserva su ficha de objetivo adquirido sobre {units} en {hex} (las unidades adquiridas se han separado)',
  'game.describe.gunRemoved': '{gun} se retira definitivamente (DR original {dr})',
  'game.describe.gunMalfunctions': '{gun} sufre una avería (DR original {dr})',
  'game.describe.gunLowAmmo':
    '{gun} anda escaso de munición (DR original {dr} ≥ su B{b} en círculo): ahora se avería con {next}+ y queda inutilizado definitivamente con {b}+',
  'game.describe.ecSnow': 'Nieve',
  'game.describe.ecMud': 'Barro',
  'game.describe.ecWet': 'Mojado',
  'game.describe.ecMoist': 'Húmedo',
  'game.describe.ecModerate': 'Moderado',
  'game.describe.ecDry': 'Seco',
  'game.describe.ecVeryDry': 'Muy seco',
  'game.describe.ecScenario': 'Condiciones ambientales: {ec} (DRM {drm}) (escenario)',
  'game.describe.ecRolled': 'Condiciones ambientales: {ec} (DRM {drm}) — dr {dr} (ASLRB B25.5)',
  'game.describe.ecRolledMonth':
    'Condiciones ambientales: {ec} (DRM {drm}) — dr {dr} {month} por el mes (ASLRB B25.5)',
  'game.describe.windNone': 'Sin viento',
  'game.describe.windBreeze': 'Brisa suave',
  'game.describe.windHeavy': 'Vientos fuertes',
  'game.describe.wind': 'Viento: {force}',
  'game.describe.windToward': 'Viento: {force} hacia el lado de hexágono {hexside}',
  'game.describe.windWhy': 'Viento: {force} ({why})',
  'game.describe.windTowardWhy': 'Viento: {force} hacia el lado de hexágono {hexside} ({why})',
  'game.describe.windForceDr': 'dr de fuerza del viento {dr}; ASLRB B25.63',
  'game.describe.windForceDrDir':
    'dr de fuerza del viento {dr}, dr de dirección {dirDr}; ASLRB B25.63',
  'game.describe.windScenario': 'escenario',
  'game.describe.windChangeDr': 'dr de cambio de viento {dr}; ASLRB B25.65',
  'game.describe.windChangeDrDir':
    'dr de cambio de viento {dr}, dr de dirección {dirDr}; ASLRB B25.65',
  'game.describe.windGusts':
    'DR de cambio de viento {dr}: RACHAS en este turno de jugador — cada incendio se propaga a favor del viento, uno de ellos dos hexágonos, el Smoke se dispersa, un edificio en llamas puede derrumbarse (ASLRB B25.651, B25.66)',
  'game.describe.windGustsToward':
    'DR de cambio de viento {dr}: RACHAS en este turno de jugador hacia el lado de hexágono {hexside} — cada incendio se propaga a favor del viento, uno de ellos dos hexágonos, el Smoke se dispersa, un edificio en llamas puede derrumbarse (ASLRB B25.651, B25.66)',
  'game.describe.windChanges': 'DR de cambio de viento {dr}: el viento cambia (ASLRB B25.65)',
  'game.describe.windNoChange': 'DR de cambio de viento {dr}: sin cambios',
  'game.describe.windSmokeCleared':
    'Vientos fuertes: se retiran todas las fichas de Smoke (ASLRB A24.6, B25.63)',
  'game.describe.windSmokeGusted':
    'Rachas ({phase}): Smoke disperso retirado, el resto volteado a disperso (ASLRB A24.62)',
  'game.describe.entrenchDirected': '{unit} (dirigido por {director})',
  'game.describe.entrenchYes':
    '{unit} intenta atrincherarse en {hex}: ¿DR {dr} ≤ 5? sí: un pozo de tirador {capacity}S, debajo de él; TI durante el turno de jugador (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNo':
    '{unit} intenta atrincherarse en {hex}: ¿DR {dr} ≤ 5? no; TI durante el turno de jugador (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNoLabor':
    '{unit} intenta atrincherarse en {hex}: ¿DR {dr} ≤ 5? no; trabajo {labor} la próxima vez; TI durante el turno de jugador (ASLRB B27.11, A4.8)',
  'game.describe.entrenchThMissed':
    '{units} bajo la fortificación no impactados: DR de To Hit {final} +{extra} de TEM de la fortificación > {th} (ASLRB C3.32, B27.3)',
  'game.describe.entrenchBeneath': '{units} se meten en la fortificación en {hex} {how}',
  'game.describe.entrenchOut': '{units} salen de la fortificación en {hex} {how}',
  'game.describe.entrenchMoveMf': '({mf} MF) (ASLRB B27.4)',
  'game.describe.entrenchMoveHidden': '(sin MF: escondido) (ASLRB B27.4)',
  'game.describe.entrenchMoveRout': '(+{mf} MF, sin Interdiction allí) (ASLRB B27.41)',
  'game.describe.wireExitFree':
    '{units} se colocan bajo su alambrada escondida en {hex} (sin MF, sin dr: ASLRB A12.33)',
  'game.describe.wireExitBeneath':
    '{unit}, dr de salida de alambrada en {hex}: {dr}, bajo la alambrada ({mf} MF) (ASLRB B26.4)',
  'game.describe.wireExitBeneathRout':
    '{unit}, dr de salida de alambrada en {hex}: {dr}, bajo la alambrada ({mf} MF de huida) (ASLRB B26.41)',
  'game.describe.wireExitHung':
    '{unit}, dr de salida de alambrada en {hex}: {dr}, más que los {mf} MF que le quedan: atascado encima durante esta {phase} (ASLRB B26.4)',
  'game.describe.wireExitHungRout':
    '{unit}, dr de salida de alambrada en {hex}: {dr}, más que los {mf} MF que le quedan: atascado encima durante esta {phase} (ASLRB B26.41)',
  'game.describe.minesLeaving': 'al salir',
  'game.describe.minesRouting': 'al entrar huyendo',
  'game.describe.minesAdvancing': 'al entrar avanzando',
  'game.describe.minesOnEntry': 'al entrar',
  'game.describe.minesAttack':
    'El campo de minas en {hex} ataca a {units} {way}: DR {dr}, {result} — sin DRM (ASLRB B28.41, B28.3)',
  'game.describe.minesAttackFactors':
    'El campo de minas en {hex} ({factors} factores A-P) ataca a {units} {way}: DR {dr}, {result} — sin DRM (ASLRB B28.41, B28.3)',
  'game.describe.minesApNoDr':
    'Campo de minas en {hex}: ningún DR contra {vehicle}: sus factores A-P no pueden causar KIA, sin efecto contra un AFV (ASLRB B28.42, A14.1)',
  'game.describe.minesApImmobilized':
    'El campo de minas en {hex} ataca a {vehicle}: DR {dr}, un KIA: Immobilized (ASLRB B28.42)',
  'game.describe.minesApImmobilizedFactors':
    'El campo de minas en {hex} ({factors} factores A-P) ataca a {vehicle}: DR {dr}, un KIA: Immobilized (ASLRB B28.42)',
  'game.describe.minesApNoKia':
    'El campo de minas en {hex} ataca a {vehicle}: DR {dr}, sin KIA: sin efecto contra un AFV (ASLRB B28.42)',
  'game.describe.minesApNoKiaFactors':
    'El campo de minas en {hex} ({factors} factores A-P) ataca a {vehicle}: DR {dr}, sin KIA: sin efecto contra un AFV (ASLRB B28.42)',
  'game.describe.minesAtDrAttack':
    'dr de minas A-T para {vehicle} en {hex}: {dr} ≤ {factors} factores A-T: un ataque (ASLRB B28.51)',
  'game.describe.minesAtDrNoAttack':
    'dr de minas A-T para {vehicle} en {hex}: {dr}: sin ataque (ASLRB B28.51)',
  'game.describe.minesAtImmobilized': 'Immobilized',
  'game.describe.minesAtBurningWreck': 'un Wreck en llamas',
  'game.describe.minesAtEliminated': 'eliminado',
  'game.describe.minesAtAttack':
    'Ataque de minas A-T contra {vehicle}: DR {dr} en la columna 36+: {outcome} (ASLRB B28.52)',
  'game.describe.minesAtAttackAerial':
    'Ataque de minas A-T contra {vehicle}: DR {dr} +{drm} por AF aéreo en la columna 36+: {outcome} (ASLRB B28.52)',
  'game.describe.minesClearEntry':
    '{units} entran en el campo de minas en {hex} con todos sus MF para despejarlo: sin ataque, un Trail Break parcial, TI (ASLRB B24.74)',
  'game.describe.minesRoutEnded':
    '{unit}, reducido por el campo de minas, termina allí su huida (ASLRB B28.413)',
  'game.describe.minesRemoval':
    '{units} gastan 1 MF para retirar las minas A-T en {hex}: desaparecen al final de la MPh salvo que queden PIN o desmoralizados (ASLRB B28.53)',
  'game.describe.boobyTrap':
    'Trampa explosiva (nivel {level}): DR original de {check} de {unit} {dr} — reducción por bajas a {victims} (ASLRB B28.9)',
  'game.describe.boobyTrapNobody':
    'Trampa explosiva (nivel {level}): DR original de {check} de {unit} {dr} — reducción por bajas a nadie (no hay personal allí) (ASLRB B28.9)',
  'game.describe.boobyTrapPtc':
    '{unit} hace el PTC solo por las trampas explosivas: DR {dr} (ASLRB B28.9)',
  'game.describe.woundCarry':
    '{by} lleva a {unit}, herido: 5 PP, se mueven como una sola pila (A17.2)',
  'game.describe.surrenderRefused':
    'Rendición rechazada: {units} eliminados en {hex}; sin cuartel (A20.3)',
  'game.describe.surrenderFreed':
    '{unit} liberado como desarmado en {hex}: ningún guardia tiene sitio para él (A20.21, A20.51)',
  'game.describe.prisonersBecomes':
    '{unit} pasa a ser prisionero de {guard} en {hex}: prisionero encima de su guardia (A20.5, A20.21)',
  'game.describe.prisonersBecomesMopUp':
    '{unit} pasa a ser prisionero de {guard} en {hex}: prisionero encima de su guardia (A20.5, limpieza, A12.153, A20.23)',
  'game.describe.prisonersSurrenders':
    '{unit} se rinde a {guard} en {hex}: prisionero encima de su guardia (A20.5, A20.21)',
  'game.describe.prisonersSurrendersMopUp':
    '{unit} se rinde a {guard} en {hex}: prisionero encima de su guardia (A20.5, limpieza, A12.153, A20.23)',
  'game.describe.prisonersCaptured':
    '{unit} es capturado por {guard} en {hex}: prisionero encima de su guardia (A20.5, A20.22)',
  'game.describe.prisonersCapturedMopUp':
    '{unit} es capturado por {guard} en {hex}: prisionero encima de su guardia (A20.5, limpieza, A12.153, A20.23)',
  'game.describe.prisonersFreed': '{unit} en {hex}: {why}',
  'game.describe.prisonersFreedNoEnemy':
    'liberado: no queda ninguna unidad enemiga en su Location, deja de ser prisionero (A20.5)',
  'game.describe.prisonersFreedAbandoned':
    'abandonado: sigue siendo prisionero mientras haya allí una unidad enemiga (A20.53)',
  'game.describe.prisonersFreedExcess':
    'más de los que su guardia puede custodiar: libre (A20.5, A20.51)',
  'game.describe.prisonersFreedEscaped': 'evadido (A20.55)',
  'game.describe.prisonersFreedVoid': 'libre (A20.221)',
  'game.describe.prisonersGuard': '{units} custodiados ahora por {guard} (A20.5)',
  'game.describe.prisonersGuardTransfer':
    '{units} custodiados ahora por {guard} (transferidos, A20.5)',
  'game.describe.prisonersGuardSuccession':
    '{units} custodiados ahora por {guard} (su guardia ya no está, A20.5)',
  'game.describe.prisonersRearmed': '{unit}, desarmado, se rearma como {to}: {why}',
  'game.describe.prisonersNoQuarterSsr':
    'Sin cuartel: el bando {side} ha declarado sin cuartel (SSR); su enemigo nunca se le rendirá por el método de la RtPh (A20.3)',
  'game.describe.prisonersNoQuarter':
    'Sin cuartel: el bando {side} ha invocado sin cuartel; su enemigo nunca se le rendirá por el método de la RtPh (A20.3)',
  'game.describe.prisonersMassacre':
    'Masacre: {units} eliminados (A20.4); ELR de cada unidad enemiga +1, sin cuartel',
  'game.describe.prisonersMassacreBy':
    'Masacre por {by}: {units} eliminados (A20.4); ELR de cada unidad enemiga +1, sin cuartel',
  'game.describe.prisonersMassacreAbandoned':
    'Masacre: {units} eliminados (A20.4, A20.53: un prisionero abandonado muerto a manos de sus captores); ELR de cada unidad enemiga +1, sin cuartel',
  'game.describe.prisonersMassacreByAbandoned':
    'Masacre por {by}: {units} eliminados (A20.4, A20.53: un prisionero abandonado muerto a manos de sus captores); ELR de cada unidad enemiga +1, sin cuartel',
  'game.describe.prisonersScrounge':
    'Rebuscar armas en {hex}: DR {dr}, {unit} se rearma como {to} (A20.552)',
  'game.describe.prisonersScroungeNothing':
    'Rebuscar armas en {hex}: DR {dr}, no encuentra nada (A20.552)',
  'game.describe.prisonersFireKia':
    'Prisionero {unit}: KIA en la Location de su guardia, reducción por bajas (A20.54)',
  'game.describe.prisonersFireFails':
    'Prisionero {unit}: {why} como su guardia, DR {dr} contra {morale}: falla, reducción por bajas (nunca desmoralizado, A20.54)',
  'game.describe.prisonersFirePasses':
    'Prisionero {unit}: {why} como su guardia, DR {dr} contra {morale}: superado',
  'game.describe.escapeNtcPasses':
    'NTC de evasión: {unit} DR {dr} contra {morale}: superado, puede atacar a su guardia (A20.55)',
  'game.describe.escapeNtcFails':
    'NTC de evasión: {unit} DR {dr} contra {morale}: fallado, sigue prisionero (A20.55)',
  'game.describe.escapeNoNtc': 'Evasión: {unit} ataca fuera de la melé sin NTC (A20.55)',
  'game.describe.captureVoid':
    'Captura anulada: su captor fue eliminado en el mismo CC; {unit} queda como estaba (A20.221)',
  'game.describe.captureChosen':
    'El defensor entrega a {unit} a la captura con el número de eliminación (A20.22)',
  'game.describe.elrSplit':
    'ELR: {unit} falló por {failedBy} > ELR {elr} (moral subrayada, A1.23): dos {to} desmoralizados (A19.13)',
  'game.describe.ammoShortageBroken': '{unit} desmoralizado (sin calidad inferior)',
  'game.describe.ammoShortageTwo': '{unit} reemplazado por dos {to}',
  'game.describe.ammoShortageOne': '{unit} reemplazado por un {to}',
  'game.describe.ammoShortage': '12 original con escasez de munición (A19.131): {results}',
  'game.describe.ammoShortageRandom':
    '12 original con escasez de munición (A19.131): selección aleatoria entre {among} → {results}',
  'game.describe.cowerMarked': 'Cowering (A7.9): {units} marcados',
  'game.describe.cowerMarkedSw': 'Cowering (A7.9): {units} marcados con {sw}',
  'game.describe.cowerMarkedRandom':
    'Cowering (A7.9): selección aleatoria entre {among} → {units} marcados',
  'game.describe.cowerMarkedRandomSw':
    'Cowering (A7.9): selección aleatoria entre {among} → {units} marcados con {sw}',
  'game.describe.encircledUpper':
    '{loc} cercada (nivel superior, A7.72): ningún camino hacia abajo libre de unidades enemigas armadas e incendios',
  'game.describe.encircledFromAbove': 'desde arriba',
  'game.describe.encircledFromBelow': 'desde abajo',
  'game.describe.encircledHexspine': 'a lo largo del vértice de hexágono {hexspine}',
  'game.describe.encircledHexside': 'a través del lado de hexágono {from}-{to}',
  'game.describe.encircled':
    '{loc} cercada (A7.7): fuego {fire} — moral un punto menor frente a los ataques, +1 a su fuego, MF dobles para salir',
  'game.describe.encircleEnded': '{loc} ya no está cercada: {reason}',
  'game.describe.encircleEndedUpper': '{loc} ya no está cercada (nivel superior): {reason}',
  'game.describe.encircleShown':
    '{loc} está cercada (A7.7): la bajada de moral decidió un chequeo allí',
  'game.describe.sniperPlaced':
    'Ficha de francotirador {side} colocada en {hex} (SAN {san}, A14.2)',
  'game.describe.sniperActivated':
    'SAN {total}: se produce un ataque del francotirador {side} (A14.1)',
  'game.describe.sniperDrEffective': 'Francotirador {side}, dr {dr}: efectivo (A14.2)',
  'game.describe.sniperDrNoEffect': 'Francotirador {side}, dr {dr}: sin efecto (A14.2)',
  'game.describe.sniperForfeit':
    'El francotirador {side} renuncia al ataque del dr {dr} para reposicionarse (A14.2)',
  'game.describe.sniperRepositioned':
    'Ficha de francotirador {side} reposicionada de {from} a {to} ({rule})',
  'game.describe.sniperMovedOn':
    'Ficha de francotirador {side} desplazada al hexágono más cercano con un objetivo, de {from} a {to} ({rule})',
  'game.describe.sniperMoved': 'Ficha de francotirador {side} desplazada de {from} a {to} ({rule})',
  'game.describe.sniperLocated': {
    one: 'Francotirador {side}, DR de Location aleatoria {coloured} (de color: lado de hexágono {hexside}) + {count} (blanco: {count} hexágono) desde {from} → {to} (A14.2, C1.31)',
    other:
      'Francotirador {side}, DR de Location aleatoria {coloured} (de color: lado de hexágono {hexside}) + {count} (blanco: {count} hexágonos) desde {from} → {to} (A14.2, C1.31)',
  },
  'game.describe.sniperLocatedOff': {
    one: 'Francotirador {side}, DR de Location aleatoria {coloured} (de color: lado de hexágono {hexside}) + {count} (blanco: {count} hexágono) desde {from} → fuera del mapa: ningún objetivo allí (A14.2, C1.31)',
    other:
      'Francotirador {side}, DR de Location aleatoria {coloured} (de color: lado de hexágono {hexside}) + {count} (blanco: {count} hexágonos) desde {from} → fuera del mapa: ningún objetivo allí (A14.2, C1.31)',
  },
  'game.describe.sniperNoEligible':
    'La pila "?" en {loc} no contiene ningún objetivo válido para el francotirador (A14.22, A14.23)',
  'game.describe.sniperCompared':
    'Hexágonos equidistantes, DRM de TEM/SMOKE en el hexágono más bajo: {hexes} → {lowest} (A14.21)',
  'game.describe.sniperDummy':
    'La pila "?" en {loc} no contiene ninguna unidad: pila de señuelos, eliminada (A14.23)',
  'game.describe.sniperEligible': {
    one: 'La pila "?" en {loc} contiene {count} objetivo válido (A14.23)',
    other: 'La pila "?" en {loc} contiene {count} objetivos válidos (A14.23)',
  },
  'game.describe.sniperSelection': 'Selección aleatoria: {rolls} → {chosen} (A.9, A14.2)',
  'game.describe.sniperAttacks': 'El francotirador {side} ataca a {targets} en {loc} (A14.2)',
  'game.describe.sniperAttacksMany':
    'El francotirador {side} ataca a {targets} en {loc} (los demás, cada uno con un nuevo dr de francotirador) (A14.2)',
  'game.describe.sniperTieEffective':
    'Nuevo dr de francotirador {dr} contra {target}: efectivo (A14.2)',
  'game.describe.sniperTieNoEffect':
    'Nuevo dr de francotirador {dr} contra {target}: sin efecto (A14.2)',
  'game.describe.sniperNoTarget':
    'El francotirador {side} no encuentra ningún objetivo válido en el mapa (A14.21)',
  'game.describe.toKillNoNumber':
    '{weapon} impacta a {target} ({location} {facing}): {ammo} no tiene número To Kill',
  'game.describe.molToKillEliminated':
    'To Kill del MOL contra {target} ({location} {facing}), lanzado por {thrower}: TK {tk} ({notes}), DR del ataque {dr} → eliminado (DR = Final TK#, ASLRB C7.5)',
  'game.describe.molToKillBurning':
    'To Kill del MOL contra {target} ({location} {facing}), lanzado por {thrower}: TK {tk} ({notes}), DR del ataque {dr} → un Wreck en llamas (ASLRB C7.6)',
  'game.describe.molToKillNoEffect':
    'To Kill del MOL contra {target} ({location} {facing}), lanzado por {thrower}: TK {tk} ({notes}), DR del ataque {dr} → sin efecto',
  'game.describe.toKillEliminatedFinalTk': 'eliminado (DR = Final TK#, ASLRB C7.5)',
  'game.describe.toKillBurns': 'arde',
  'game.describe.toKillDestroyed': 'destruido',
  'game.describe.toKillImmobilized': 'Immobilized',
  'game.describe.toKillShock': 'Shock',
  'game.describe.toKillStunRecall': 'STUN',
  'game.describe.toKillStun': 'Stun',
  'game.describe.toKillPossibleShocked': 'Shock posible (en Shock)',
  'game.describe.toKillPossibleHolds': 'Shock posible (la crew resiste)',
  'game.describe.toKillDud': 'no explota',
  'game.describe.ftToKill':
    'To Kill del lanzallamas contra {target}: TK {tk} ({notes}), DR {dr} → {result}',
  'game.describe.ftToKillAspect':
    'To Kill del lanzallamas contra {target} ({location} {facing}): TK {tk} ({notes}), DR {dr} → {result}',
  'game.describe.ftToKillDrm':
    'To Kill del lanzallamas contra {target}: TK {tk} ({notes}), DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.ftToKillAspectDrm':
    'To Kill del lanzallamas contra {target} ({location} {facing}): TK {tk} ({notes}), DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.toKill':
    'To Kill contra {target}: {location} {facing} AF {af}, {ammo} TK {tk} − {af} = {final}, DR {dr} → {result}',
  'game.describe.toKillCh':
    'To Kill contra {target}: {location} {facing} AF {af}, {ammo} CH ×2 TK {tk} − {af} = {final}, DR {dr} → {result}',
  'game.describe.vehicleWrecked': '{vehicle} queda destruido ({by})',
  'game.describe.paatcAdvance': 'para avanzar a su Location',
  'game.describe.paatcDc': 'para colocar la DC',
  'game.describe.paatcReaction': 'CC Reaction Fire',
  'game.describe.paatcPasses':
    '{unit}, PAATC contra {vehicle} ({reason}; moral {morale}): DR {dr} → superado',
  'game.describe.paatcFails':
    '{unit}, PAATC contra {vehicle} ({reason}; moral {morale}): DR {dr} → fallado: PIN',
  'game.describe.ccVehicleDestroyed': 'DESTRUIDO',
  'game.describe.ccVehicleImmobilized': 'Immobilized',
  'game.describe.ccVehicleCasualty': '12 original: reducción por bajas para el atacante',
  'game.describe.ccVehicle': 'CC: {attackers} contra {vehicle}: CCV {ccv}, DR {dr} → {result}',
  'game.describe.ccVehicleThird':
    'CC: {attackers} contra {vehicle}: CCV {ccv}, DR {dr}, tercer dado {third} → {result}',
  'game.describe.ccVehicleReaction':
    'CC Reaction Fire: {attackers} contra {vehicle}: CCV {ccv}, DR {dr} → {result}',
  'game.describe.ccVehicleReactionThird':
    'CC Reaction Fire: {attackers} contra {vehicle}: CCV {ccv}, DR {dr}, tercer dado {third} → {result}',
  'game.describe.ccWithdrawForced':
    '{unit} está desmoralizado y debe retirarse de la melé (A11.16)',
  'game.describe.ccWithdrawAttempt': '{unit} intentará retirarse de la melé (A11.2)',
  'game.describe.ccAttacksAlone': '{unit} ataca solo (A11.14)',
  'game.describe.ccDropped':
    'soltados en la Location para no superar la IPC: {units} (A11.21, A4.43)',
  'game.describe.ccAnnounces': 'CC en {location}, el bando {side} anuncia: {parts}',
  'game.describe.ccInfiltration':
    '{dr} original: infiltración (A11.22) en {hex}: el bando {side} puede retirar a {units} de inmediato',
  'game.describe.ccWithdrawalAnnounced': 'retirada de la melé (A11.2)',
  'game.describe.ccWithdrawalBroken': 'retirada de la melé, desmoralizado (A11.16)',
  'game.describe.ccWithdrawalInfiltration': 'infiltración (A11.22)',
  'game.describe.ccWithdrawalAmbush': 'retirada tras Ambush (A11.41)',
  'game.describe.ccWithdrawalStreet': 'regreso tras combate callejero (A11.8)',
  'game.describe.ccWithdrawal': 'retirada',
  'game.describe.ccWithdrew': '{units} se retiraron a {to}: {why}',
  'game.describe.ccReturned': '{units} regresaron a {to}: {why}',
  'game.describe.ccWithdrewHidden':
    '{units} se retiraron a {to}, donde había una unidad enemiga escondida: eliminados (A11.21)',
  'game.describe.ccWithdrewHiddenRevealed':
    '{units} se retiraron a {to}, donde había una unidad enemiga escondida: eliminados (A11.21); {revealed} colocado en el mapa',
  'game.describe.ccWithdrewMines':
    '{units}: el ataque del campo de minas a la salida detiene la retirada a {to} (B28.412)',
  'game.describe.ccLeftBehind': '{text} (se quedan atrás: {units})',
  'game.describe.ccFailureToRout':
    '{units} en {hex}: desmoralizados, no pudieron retirarse de la melé: eliminados por Failure to Rout (A11.16)',
  'game.describe.ccSwLost':
    '{sw} eliminada con {unit} (dr de color {colored}, dr {dr} ≤ número de eliminación {kill}; A11.13)',
  'game.describe.ccSwSurvives':
    '{sw} sobrevive con {unit} (dr de color {colored}, dr {dr} > número de eliminación {kill}; A11.13)',
  'game.describe.streetFightStays':
    '{unit} entabla combate callejero contra {vehicle} en {road} desde {from} (CC Reaction Fire, A11.8): sobre la alambrada de allí, se queda',
  'game.describe.streetFightBack':
    '{unit} entabla combate callejero contra {vehicle} en {road} desde {from} (CC Reaction Fire, A11.8), y regresa',
  'game.describe.dcPlacementThrown':
    'DR de posición de la DC lanzada contra {vehicle} (ASLRB C7.346): DR {dr} = {final} → {result}',
  'game.describe.dcPlacement': 'Colocación de la DC contra {vehicle}: DR {dr} = {final} → {result}',
  'game.describe.dcPlacementAerial':
    'posición óptima: contra el AF aéreo {af} (TK 16, ASLRB C7.346)',
  'game.describe.dcPlacementArmor': 'contra el blindaje (TK 16)',
  'game.describe.dcPlacementCrew': 'un ataque a plena potencia solo contra la crew CE',
  'game.describe.dcPlacementArea':
    'Area Fire contra las demás unidades de la Location: el AFV se salva',
  'game.describe.radiolessMayLeave':
    '{vehicle} sin radio: DR {dr} contra ≤ {need} → puede salir de su hexágono en esta MPh',
  'game.describe.radiolessMayNotLeave':
    '{vehicle} sin radio: DR {dr} contra ≤ {need} → no puede salir de su hexágono en esta MPh',
  'game.describe.radiolessRuleMayLeave':
    '{vehicle} sin radio ({rule}): DR {dr} contra ≤ {need} → puede salir de su hexágono en esta MPh',
  'game.describe.radiolessRuleMayNotLeave':
    '{vehicle} sin radio ({rule}): DR {dr} contra ≤ {need} → no puede salir de su hexágono en esta MPh',
  'game.describe.immobilizationImmobilized':
    '{vehicle} entra en {hex}: DR {dr} contra ≥ {atLeast} → Immobilized',
  'game.describe.immobilizationCarriesOn':
    '{vehicle} entra en {hex}: DR {dr} contra ≥ {atLeast} → continúa',
  'game.describe.immobilizationRuleImmobilized':
    '{vehicle} entra en {hex} ({rule}): DR {dr} contra ≥ {atLeast} → Immobilized',
  'game.describe.immobilizationRuleCarriesOn':
    '{vehicle} entra en {hex} ({rule}): DR {dr} contra ≥ {atLeast} → continúa',
  'game.describe.ssrSniperHit':
    'Ataque de francotirador contra {hex}: dr {dr} → {target}: {effect}',
  'game.describe.ssrSniperNoEffect': 'Ataque de francotirador contra {hex}: dr {dr} → sin efecto',
  'game.describe.ssrSniperRuleHit':
    'Ataque de francotirador ({rule}) contra {hex}: dr {dr} → {target}: {effect}',
  'game.describe.ssrSniperRuleNoEffect':
    'Ataque de francotirador ({rule}) contra {hex}: dr {dr} → sin efecto',
  'game.describe.obaContact':
    '{label} ({rule}): {observer} pide una misión de fuego sobre {hex}: dr {dr} contra ≤ {need} → contacto, cae al inicio de la AFPh (quedan {left})',
  'game.describe.obaNoContact':
    '{label} ({rule}): {observer} pide una misión de fuego sobre {hex}: dr {dr} contra ≤ {need} → sin contacto',
  'game.describe.obaNoLos':
    '{label} ({rule}): {observer} pide una misión de fuego sobre {hex} pero no tiene LOS: sin contacto, el intento de esta fase se ha gastado',
  'game.describe.obaLandedOnTarget':
    '{label} ({rule}) cae: dr {dr} → sobre el objetivo en {target}; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
  'game.describe.obaLandedOnTargetDirection':
    '{label} ({rule}) cae: dr {dr}, dr de dirección {directionDr} → sobre el objetivo en {target}; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
  'game.describe.obaLandedScatter': {
    one: '{label} ({rule}) cae: dr {dr} → a {count} hexágono al {toward} de {target}, en {landing}; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
    other:
      '{label} ({rule}) cae: dr {dr} → a {count} hexágonos al {toward} de {target}, en {landing}; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
  },
  'game.describe.obaLandedScatterDirection': {
    one: '{label} ({rule}) cae: dr {dr}, dr de dirección {directionDr} → a {count} hexágono al {toward} de {target}, en {landing}; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
    other:
      '{label} ({rule}) cae: dr {dr}, dr de dirección {directionDr} → a {count} hexágonos al {toward} de {target}, en {landing}; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
  },
  'game.describe.obaLandedOffMap': {
    one: '{label} ({rule}) cae: dr {dr} → a {count} hexágono al {toward} de {target}, fuera del mapa; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
    other:
      '{label} ({rule}) cae: dr {dr} → a {count} hexágonos al {toward} de {target}, fuera del mapa; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
  },
  'game.describe.obaLandedOffMapDirection': {
    one: '{label} ({rule}) cae: dr {dr}, dr de dirección {directionDr} → a {count} hexágono al {toward} de {target}, fuera del mapa; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
    other:
      '{label} ({rule}) cae: dr {dr}, dr de dirección {directionDr} → a {count} hexágonos al {toward} de {target}, fuera del mapa; se ataca a cada unidad de ese hexágono y de los seis que lo rodean',
  },
  'game.describe.stukaAttack': 'Ataque de Stuka contra {hex}: DR de To Hit {dr}',
  'game.describe.stukaAttackInfantry':
    'Ataque de Stuka contra {hex}: DR de To Hit {dr} → impacta a la infantería',
  'game.describe.stukaAttackRule': 'Ataque de Stuka ({rule}) contra {hex}: DR de To Hit {dr}',
  'game.describe.stukaAttackRuleInfantry':
    'Ataque de Stuka ({rule}) contra {hex}: DR de To Hit {dr} → impacta a la infantería',
  'game.describe.stukaAfv': '{vehicle} (final {final}): {result}',
  'game.describe.stukaAfvToKill': '{vehicle} (final {final}, To Kill {dr} contra {tk}): {result}',
  'game.describe.secretSwRevealed': 'Se revela que {holder} tiene {weapon}',
  'game.describe.secretSwFired': 'Se revela que {holder} tiene {weapon} (la dispara)',
  'game.describe.secretSwBroken': 'Se revela que {holder} tiene {weapon} (se desmoraliza)',
  'game.describe.secretSwFound':
    'Se revela que {holder} tiene {weapon} (lo encuentra una unidad enemiga)',
  'game.describe.secretSwUnpossessed': 'Se revela que {holder} tiene {weapon} (ya no la lleva)',
  'game.describe.secretSwHolderUnknown': 'Una unidad',
  'game.describe.digInHullHit': 'impacto en el casco de {target}, atrincherado: fallo',
  'game.describe.digInHullHitRule': 'impacto en el casco de {target}, atrincherado ({rule}): fallo',
  'game.describe.vehicleBogCheckBogged': '{vehicle}, Bog Check en {hex}: DR {dr} → queda en Bog',
  'game.describe.vehicleBogCheckPasses': '{vehicle}, Bog Check en {hex}: DR {dr} → superado',
  'game.describe.vehicleUnbogFreed':
    '{vehicle}, salida de Bog: dado de color {colored} × dado blanco {white}{mod} → liberado ({mp} MP para arrancar)',
  'game.describe.vehicleUnbogMired':
    '{vehicle}, salida de Bog: dado de color {colored} × dado blanco {white}{mod} → atascado (Mired)',
  'game.describe.vehicleUnbogImmobilized':
    '{vehicle}, salida de Bog: dado de color {colored} × dado blanco {white}{mod} → Immobilized',
  'game.describe.footUnbog': {
    one: '{units} gasta cuatro MF en ayudar a {vehicle} a salir del Bog: {drm} al dr de color de su próximo DR de Bog Removal (Vehicle Note L)',
    other: '{units} gastan cuatro MF en ayudar a {vehicle} a salir del Bog: {drm} al dr de color de su próximo DR de Bog Removal (Vehicle Note L)',
  },
  'game.describe.routShellholeOg': '{hex} como Open Ground ({mf} MF, ASLRB B2.4)',
  'game.describe.vehicleCeExposed': '{vehicle} pasa a CE (tripulación expuesta)',
  'game.describe.vehicleCeButtonsUp': '{vehicle} pasa a BU (escotillas cerradas)',
  'game.describe.gunCaToFire': {
    one: '{gun} gira {count} vértice de hexágono para disparar',
    other: '{gun} gira {count} vértices de hexágono para disparar',
  },
  'game.describe.gunCaNoAmmo': {
    one: '{gun} deshace el giro de {count} vértice de hexágono: sin munición, así que nunca giró',
    other:
      '{gun} deshace el giro de {count} vértices de hexágono: sin munición, así que nunca giró',
  },
  'game.describe.gunCaPushed': {
    one: '{gun} gira {count} vértice de hexágono al ser empujado',
    other: '{gun} gira {count} vértices de hexágono al ser empujado',
  },
  'game.describe.gunCaLimber': {
    one: '{gun} gira {count} vértice de hexágono al enganchar o desenganchar el armón',
    other: '{gun} gira {count} vértices de hexágono al enganchar o desenganchar el armón',
  },
  'game.describe.gunCaTow': {
    one: '{gun} gira {count} vértice de hexágono al ser enganchado o desenganchado',
    other: '{gun} gira {count} vértices de hexágono al ser enganchado o desenganchado',
  },
  'game.describe.gunCaVehicle': {
    one: '{gun} gira {count} vértice de hexágono con su vehículo (en portee)',
    other: '{gun} gira {count} vértices de hexágono con su vehículo (en portee)',
  },
  'game.describe.gunCaEndOfPhase': {
    one: '{gun} gira {count} vértice de hexágono (fin de la fase de fuego: no puede moverse en este turno de jugador)',
    other:
      '{gun} gira {count} vértices de hexágono (fin de la fase de fuego: no puede moverse en este turno de jugador)',
  },
  'game.describe.vehicleFaced':
    '{vehicle} gira {parts} sin MP (fin de la fase de fuego: no dispara más en esta fase)',
  'game.describe.vehicleFacedNoMove':
    '{vehicle} gira {parts} sin MP (fin de la fase de fuego: no dispara más en esta fase y no se mueve en este turno de jugador)',
  'game.describe.vehicleFacedHull': 'su casco',
  'game.describe.vehicleFacedTurret': 'su torreta',
  'game.describe.vehicleFacedHullAndTurret': 'su casco y su torreta',
  'game.describe.gunCaptured': '{gun} capturado por {by}',
  'game.describe.gunDestroyed': '{gun} destruido ({reason})',
  'game.describe.gunDirectHitElim':
    'Impacto directo: {gun} recibe el {result} con DR {dr}, eliminado junto con la infantería que lo sirve (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitMalf':
    'Impacto directo: {gun} recibe el K con DR {dr}, averiado, y la infantería que lo sirve sufre reducción por bajas (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitCh':
    'Impacto crítico: {gun} destruido junto con la infantería que lo sirve (ASLRB C3.7, C11.4)',
  'game.describe.gunThMissed':
    'Fallados por su propio número To Hit ({th} para el disparo): {missed} (ASLRB C11.2)',
  'game.describe.gunThMissedUnit': '{unit} (+{extra})',
  'game.describe.gunThMissedConcealed':
    'las unidades ocultas (+{extra} por Target Size y emplazamiento, ASLRB A12.2)',
  'game.describe.gunRandomKia':
    '{gun}: dr de destrucción del Gun {dr}: KIA, eliminado (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomK':
    '{gun}: dr de destrucción del Gun {dr}: K, averiado (eliminado si ya lo estaba) (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomNone':
    '{gun}: dr de destrucción del Gun {dr}: sin efecto (ASLRB A9.74, C11.6)',
  'game.describe.gunEmplacementLost':
    '{gun} pierde su emplazamiento: {unit} renunció a la Wall Advantage (ASLRB C11.3, B9.322)',
  'game.describe.gunManhandleLowAmmo':
    '{gun}: se le coloca una ficha de munición escasa antes de empujarlo (-2)',
  'game.describe.gunManhandleMoved':
    'Manhandling de {gun} hacia {hex}: DR {dr} contra M{m} — se mueve y puede seguir',
  'game.describe.gunManhandleStopped':
    'Manhandling de {gun} hacia {hex}: DR {dr} contra M{m} — se mueve y se detiene',
  'game.describe.gunManhandleNotMoved':
    'Manhandling de {gun} hacia {hex}: DR {dr} contra M{m} — no se mueve',
  'game.describe.exitedPrisonerDouble':
    '{unit}, que salió como prisionero, cuenta de nuevo al final ({vp} VP, A26.23)',
  'game.describe.exitedPrisoner':
    '{unit} sale del mapa como prisionero de {guard} ({vp} VP de salida para su captor, dobles al final, A26.23)',
  'game.describe.exited': '{unit} sale del mapa',
  'game.describe.exitedVp': '{unit} sale del mapa ({vp} VP)',
  'game.describe.usmcDeployPassed':
    'NTC de {unit} para desplegarse: DR {dr} contra {morale} — superado: dos {halves}',
  'game.describe.usmcDeployPassedHalfSquads':
    'NTC de {unit} para desplegarse: DR {dr} contra {morale} — superado: dos Half-Squads',
  'game.describe.usmcDeployFailed':
    'NTC de {unit} para desplegarse: DR {dr} contra {morale} — fallado (SK4 8.4)',
  'game.describe.deployPassed':
    '{unit} se despliega bajo {leader}: NTC {dr} contra {morale} — superado: dos {halves} (ASLRB A1.31)',
  'game.describe.deployFailed':
    '{unit} se despliega bajo {leader}: NTC {dr} contra {morale} — fallado: {squad} y {leader} no realizan ninguna otra acción en esta RPh (ASLRB A1.31)',
  'game.describe.deployOffboardPassed':
    '{unit} (fuera del mapa) se despliega bajo {leader}: NTC {dr} contra {morale} — superado: dos {halves} (ASLRB A1.31)',
  'game.describe.deployOffboardFailed':
    '{unit} (fuera del mapa) se despliega bajo {leader}: NTC {dr} contra {morale} — fallado: {squad} y {leader} no realizan ninguna otra acción en esta RPh (ASLRB A1.31)',
  'game.describe.deployNoLeaderPassed':
    '{unit} se despliega sin leader: NTC {dr} contra {morale} — superado: dos {halves} (ASLRB A1.31 EXC)',
  'game.describe.deployNoLeaderFailed':
    '{unit} se despliega sin leader: NTC {dr} contra {morale} — fallado: {squad} no realiza ninguna otra acción en esta RPh (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderPassed':
    '{unit} (fuera del mapa) se despliega sin leader: NTC {dr} contra {morale} — superado: dos {halves} (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderFailed':
    '{unit} (fuera del mapa) se despliega sin leader: NTC {dr} contra {morale} — fallado: {squad} no realiza ninguna otra acción en esta RPh (ASLRB A1.31 EXC)',
  'game.describe.deployHalfSquads': 'Half-Squads',
  'game.describe.deployTheSquad': 'el Squad',
  'game.describe.moveMinimum': {
    one: '{units} hace un Minimum Move a {hex} ({cost} MF): PIN y CX una vez terminado el First Fire contra él (ASLRB A4.134)',
    other:
      '{units} hacen un Minimum Move a {hex} ({cost} MF): PIN y CX una vez terminado el First Fire contra ellos (ASLRB A4.134)',
  },
  'game.describe.moveDoubleTime': '{units}: Double Time (+1 MF): CX (ASLRB A4.5)',
  'game.describe.moveDashBypass': {
    one: '{units} hace Dash desde {from} en Bypass de {road} (a lo largo de sus lados de hexágono con {along}) hasta {to} (ASLRB A4.63, A4.3)',
    other:
      '{units} hacen Dash desde {from} en Bypass de {road} (a lo largo de sus lados de hexágono con {along}) hasta {to} (ASLRB A4.63, A4.3)',
  },
  'game.describe.moveDash': {
    one: '{units} hace Dash desde {from} cruzando {road} hasta {to} (ASLRB A4.63)',
    other: '{units} hacen Dash desde {from} cruzando {road} hasta {to} (ASLRB A4.63)',
  },
  'game.describe.ovrNtcPasses':
    'NTC de OVR de {unit}: {dr} contra {morale} — superado (ASLRB A4.15)',
  'game.describe.ovrNtcFails':
    'NTC de OVR de {unit}: {dr} contra {morale} — fallado: no puede moverse ni actuar más en esta fase (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderPasses':
    'NTC de OVR de {unit} (por su pila): {dr} contra {morale} — superado (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderFails':
    'NTC de OVR de {unit} (por su pila): {dr} contra {morale} — fallado: no puede moverse ni actuar más en esta fase (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrAnswerStays': '{smc} se queda para enfrentarse al Overrun (ASLRB A4.151)',
  'game.describe.ovrAnswerSlips': '{smc} se escabulle del Overrun (ASLRB A4.151)',
  'game.describe.ovrSlipped': '{smc} se escabulle a {hex}, sin recibir fuego (ASLRB A4.151)',
  'game.describe.tpbfMandatory': 'TPBF obligatorio en {hex}: {units} (ASLRB A8.312)',
  'game.describe.ovrCcEliminatedGoOn':
    'CC en la MPh en {hex}: {smc} es eliminado; {units} pueden seguir moviendo con los MF restantes (ASLRB A4.152)',
  'game.describe.ovrCcEliminated':
    'CC en la MPh en {hex}: {smc} es eliminado; nadie sigue moviendo (ASLRB A4.152)',
  'game.describe.ovrCcCapturedGoOn':
    'CC en la MPh en {hex}: {smc} es capturado; {units} pueden seguir moviendo con los MF restantes (ASLRB A4.152)',
  'game.describe.ovrCcCaptured':
    'CC en la MPh en {hex}: {smc} es capturado; nadie sigue moviendo (ASLRB A4.152)',
  'game.describe.ovrCcMelee':
    'CC en la MPh en {hex}: {smc} sobrevive: melé, nuevo CC en la CCPh (ASLRB A4.152)',
  'game.describe.ovrCcSurvives': 'CC en la MPh en {hex}: {smc} sobrevive (ASLRB A4.152)',
  'game.describe.recombined':
    'dos {halves} se recombinan en {squad} bajo {leader}: sin bajas (ASLRB A1.32)',
  'game.describe.recombinedHalfSquads':
    'dos Half-Squads se recombinan en {squad} bajo {leader}: sin bajas (ASLRB A1.32)',
  'game.describe.recombinedNoLeader':
    'dos {halves} se recombinan en {squad} sin necesidad de leader: sin bajas (ASLRB A1.32 EXC)',
  'game.describe.recombinedHalfSquadsNoLeader':
    'dos Half-Squads se recombinan en {squad} sin necesidad de leader: sin bajas (ASLRB A1.32 EXC)',
  'game.describe.usmcRecombined':
    '{squad}: dos Half-Squads se recombinan bajo {leader} (SK4 8.4.1)',
  'game.describe.banzaiDeclaredVehicle':
    '¡Banzai! {leader} carga solo contra {vehicle} en {hex} con su DC (SSR 2: en su hexágono tras el Defensive First Fire, un ataque de CC con CCV 5, -3)',
  'game.describe.banzaiDeclared':
    '¡Banzai! {leader} lidera a {units} hacia {hex} (SK4 8.1.8.6: 8 MF, +1 a la moral, un hexágono por impulso)',
  'game.describe.banzaiStep': '{unit} carga {from} → {to} ({cost} MF, impulso {impulse})',
  'game.describe.banzaiImpulseOver':
    'Impulso {impulse} terminado: a cada unidad Banzai se le cargan {mf} MF; el defensor puede disparar contra cada hexágono Banzai',
  'game.describe.banzaiImpulse':
    'Impulso Banzai {impulse}: {units} mueven un hexágono cada uno, luego el defensor puede disparar (SK4 8.1.8.6)',
  'game.describe.banzaiOut': '{unit} abandona la carga Banzai: {why}',
  'game.describe.banzaiTpbf':
    '{firers} deben hacer Triple Point Blank Fire contra {unit}, que entra en {hex} (SK4 8.1.8.7)',
  'game.describe.banzaiEnded': 'La carga Banzai ha terminado',
  'game.describe.humanWaveDeclared':
    '¡Oleada humana! {leader} lidera a {units} desde {hexes} hacia {hex} (ASLRB A25.23: 8 MF, +1 a la moral, descuidada, una Location por impulso)',
  'game.describe.humanWaveImpulse':
    'Impulso de oleada humana {impulse}: {units} actúan una vez cada uno, luego el defensor puede disparar contra cada Location (ASLRB D14.31, D14.32)',
  'game.describe.humanWaveImpulseOver':
    'Impulso {impulse} terminado: a cada unidad HW se le cargan {mf} MF (ASLRB D14.31)',
  'game.describe.humanWaveStepWire':
    '{unit} intenta meterse bajo la alambrada en {to} (impulso {impulse})',
  'game.describe.humanWaveStepWireOnly':
    '{unit} intenta meterse bajo la alambrada en {to} (impulso {impulse}, su única opción)',
  'game.describe.humanWaveStepAbove': '{unit} sale de la fortificación en {to} (impulso {impulse})',
  'game.describe.humanWaveStepAboveOnly':
    '{unit} sale de la fortificación en {to} (impulso {impulse}, su única opción)',
  'game.describe.humanWaveStepBelow':
    '{unit} se mete en la fortificación en {to} (impulso {impulse})',
  'game.describe.humanWaveStepBelowOnly':
    '{unit} se mete en la fortificación en {to} (impulso {impulse}, su única opción)',
  'game.describe.humanWaveStepSurge':
    '{unit} avanza en tromba {from} → {to} ({cost} MF, impulso {impulse})',
  'game.describe.humanWaveStepSurgeOnly':
    '{unit} avanza en tromba {from} → {to} ({cost} MF, impulso {impulse}, su única opción)',
  'game.describe.humanWaveStepSurgeForced':
    '{unit} avanza en tromba {from} → {to} ({cost} MF, impulso {impulse}, obligado a ir hacia el enemigo (ASLRB A25.233))',
  'game.describe.humanWaveStepSurgeOnlyForced':
    '{unit} avanza en tromba {from} → {to} ({cost} MF, impulso {impulse}, su única opción, obligado a ir hacia el enemigo (ASLRB A25.233))',
  'game.describe.humanWaveStays': '{unit} se queda donde está (ASLRB A25.2322): {why}',
  'game.describe.humanWaveOut': '{unit} ya no es una unidad HW: {why} (ASLRB A25.234)',
  'game.describe.humanWaveMinimumMove':
    '{unit}, herido, gastó su último MF como Minimum Move: PIN y CX (ASLRB A25.232, A4.134)',
  'game.describe.humanWavePtcExempt':
    '{unit} no hace PTC: una unidad HW está exenta de los resultados PIN (ASLRB A25.23)',
  'game.describe.humanWaveEnded': 'La oleada humana ha terminado: {why}',
  'game.describe.jaStepReduced': 'Step Reduction (SK4 8.1.2): {unit} pasa a ser {to}',
  'game.describe.jaStepReducedBroken':
    'Step Reduction (SK4 8.1.2): {unit} pasa a ser {to}, desmoralizado',
  'game.describe.jaLeaderPtc': 'PTC de {unit}: un leader japonés no hace PTC (SK4 8.1.7)',
  'game.describe.jaLeaderDies': '{unit} muere de su herida en lugar de desmoralizarse (SK4 8.1.7)',
  'game.describe.jaLeaderWounded': '{unit} queda herido en lugar de desmoralizarse (SK4 8.1.7)',
  'game.describe.jaHandToHand':
    'Combate cuerpo a cuerpo mano a mano en {hex} (SK4 8.1.8.4): números de eliminación dos puntos más altos, -1 a cada ataque japonés',
  'game.describe.concealedWhySetup': 'una ficha de ocultación del OB',
  'game.describe.concealedWhySetupUnseen': 'ninguna unidad enemiga puede verla',
  'game.describe.concealedWhyReinforcement': 'refuerzos que entran desplegados ocultos',
  'game.describe.concealedWhyEndOfTurn':
    'fuera de la LOS de todo enemigo no desmoralizado en terreno de ocultación al final del turno de jugador',
  'game.describe.concealedWhyHip': 'una unidad escondida colocada oculta en el tablero',
  'game.describe.concealedWhyHipAct':
    'una unidad escondida colocada en el tablero bajo un "?" para actuar (ASLRB A12.31, A12.14)',
  'game.describe.concealedWhyComeOut': 'una unidad escondida apareció bajo un "?" (ASLRB A12.31)',
  'game.describe.concealed': '{units} ocultos: {why}',
  'game.describe.concealedIn': '{units} ocultos en {hex}: {why}',
  'game.describe.concealmentCounter': 'Una ficha de ocultación {side}',
  'game.describe.concealmentCounterIn': 'Una ficha de ocultación {side} en {hex}',
  'game.describe.concealLostWhyCcReaction':
    'atacado por CC Reaction Fire en la LOS de un enemigo en Good Order (ASLRB A12.141, D7.21)',
  'game.describe.concealLostWhySniper':
    'atacado por un dr de francotirador en la LOS de un enemigo en Good Order (ASLRB A12.121, Case A/E; A14.3)',
  'game.describe.concealLostWhyDetected': 'revelado por detección (ASLRB A12.15)',
  'game.describe.concealLostWhySetupUnseen': 'desplegado fuera de la vista',
  'game.describe.concealLostWhyEndOfTurn': 'fuera de la vista al final de su turno de jugador',
  'game.describe.concealLostWhyFire': 'disparó en la LOS de un enemigo en Good Order',
  'game.describe.concealLostWhyRcl':
    'disparó un cañón sin retroceso en la LOS de un enemigo en Good Order, a cualquier alcance (ASLRB C12.22)',
  'game.describe.concealLostWhyHit': 'un ataque tuvo un resultado contra él',
  'game.describe.concealLostWhySmoke': 'intentó Smoke',
  'game.describe.concealLostWhyDc': 'intentó colocar una DC',
  'game.describe.concealLostWhyDcThrow':
    'lanzó una DC en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyDcSet':
    'colocó una DC en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMoved': 'se movió sin Assault Move en la LOS enemiga',
  'game.describe.concealLostWhyOpen': 'en Open Ground en la LOS enemiga',
  'game.describe.concealLostWhyEntered': 'una unidad enemiga intentó entrar en su hexágono',
  'game.describe.concealLostWhyEntering':
    'intentó entrar en un hexágono con un enemigo oculto o escondido ({rule})',
  'game.describe.concealLostWhyCa': 'cambió el arco cubierto de su Gun o vehículo',
  'game.describe.concealLostWhyTransfer': 'tomó un arma',
  'game.describe.concealLostWhyDeploy': 'se desplegó',
  'game.describe.concealLostWhyRecombine': 'se recombinó',
  'game.describe.concealLostWhyLeadership': 'usó su modificador de liderazgo',
  'game.describe.concealLostWhyBroken': 'se desmoralizó',
  'game.describe.concealLostWhyWounded': 'fue herido',
  'game.describe.concealLostWhyReduced': 'sufrió reducción por bajas (ASLRB A12.14)',
  'game.describe.concealLostWhyVoluntary': 'la abandonó voluntariamente',
  'game.describe.concealLostWhyCc': 'entró en combate cuerpo a cuerpo',
  'game.describe.concealLostWhyMelee':
    'terminó la CCPh con un enemigo no desmoralizado en su hexágono',
  'game.describe.concealLostWhySearched':
    'en una Location registrada con éxito (ASLRB A12.152, Case A/F)',
  'game.describe.concealLostWhySearch':
    'hizo un registro en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMopUp':
    'declaró una limpieza en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyBerserk':
    'entró en Berserk en la LOS de un enemigo en Good Order (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyOverstacked':
    'sobreapilado en la LOS de un enemigo en Good Order (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyCaptured': 'capturado (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyIfe':
    'su Gun usó IFE en la LOS de un enemigo en Good Order (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyRange0':
    'su Gun disparó a alcance cero en la LOS de un enemigo en Good Order (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyOpportunity':
    'designado como tirador de oportunidad en la LOS de un enemigo en Good Order (ASLRB A12.14)',
  'game.describe.concealLostWhyTc':
    'hizo un chequeo de tarea en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyLltc':
    'hizo un chequeo por pérdida de leader en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyEntrench':
    'intentó atrincherarse en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyKindle':
    'intentó provocar un incendio en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyPf':
    'hizo un chequeo de PF en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMol':
    'hizo un chequeo de MOL en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyClearance':
    'hizo un intento de despeje en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhySniperCheck':
    'hizo un chequeo de francotirador en la LOS de un enemigo en Good Order (ASLRB A12.141, Case C; A14.4)',
  'game.describe.concealLostWhyCaseH':
    'fuera de terreno de ocultación en la LOS de un enemigo en Good Order (ASLRB A12.2, Case H)',
  'game.describe.concealLostWhyMotion':
    'en Motion en la LOS de un enemigo en Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyVehicleHit':
    'un vehículo impactado por artillería en la LOS de un enemigo en Good Order (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhyImmobilized':
    'Immobilized por minas A-T en la LOS de un enemigo en Good Order (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhySmokeDispenser':
    'usó su Smoke Dispenser en la LOS de un enemigo en Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyWpNmc':
    'hizo un NMC de WP en la LOS de un enemigo en Good Order (ASLRB A24.31, A12.14, Case A/E)',
  'game.describe.concealLostWhyWreck': 'destruido: un Wreck no tiene crew (ASLRB A12.1)',
  'game.describe.concealLostWhyPushed':
    'empujó su Gun en la LOS de un enemigo en Good Order (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyVehicleMoved':
    'gastó MP en la LOS de un enemigo en Good Order (ASLRB A12.2, Case B)',
  'game.describe.concealmentLost': 'Ocultación perdida: {units} ({why})',
  'game.describe.concealmentLostIn': 'Ocultación perdida: {units} en {hex} ({why})',
  'game.describe.dummyWhySearched':
    'en una Location registrada con éxito (ASLRB A12.152, Case A/F)',
  'game.describe.dummyWhyMoppedUp': 'en un edificio sometido a limpieza (ASLRB A12.153, Case A/F)',
  'game.describe.dummyWhyDetected': 'nada real que revelar allí (ASLRB A12.15)',
  'game.describe.dummyWhyDetection':
    'el "?" en movimiento no podía mostrar ninguna unidad real (ASLRB A12.15)',
  'game.describe.dummyWhyAttacked':
    'un PTC o peor en la LOS de un enemigo en Good Order (ASLRB A12.14, Case A)',
  'game.describe.dummyWhyChecks': 'falló un chequeo de moral 7 (ASLRB A12.14)',
  'game.describe.dummyWhyWp':
    'un NMC de WP en la LOS de un enemigo en Good Order (ASLRB A24.31, A12.14, Case A)',
  'game.describe.dummyWhyBypass':
    'una unidad enemiga terminó allí su MPh en Bypass (ASLRB A12.151)',
  'game.describe.dummyWhyMines':
    'no podía mostrar ninguna unidad real al campo de minas (ASLRB A12.11)',
  'game.describe.dummyWhyOpen':
    'entró en Open Ground en la LOS de un enemigo en Good Order (ASLRB A12.11)',
  'game.describe.dummyWhyMoved':
    'movimiento que no es Assault Move en la LOS de un enemigo en Good Order (ASLRB A12.11)',
  'game.describe.dummyWhyNotEntered': 'no entró antes del final de la APh (ASLRB A12.11)',
  'game.describe.dummyWhyVoluntary': 'su propietario lo retiró (ASLRB A12.14)',
  'game.describe.dummyWhyPaatc': 'falló su PAATC (ASLRB A12.41)',
  'game.describe.dummyWhyCc':
    'los señuelos se retiran antes de la designación de CC (ASLRB A11.19)',
  'game.describe.dummyWhyVehicleMoved':
    'gastó MP, como el vehículo que dice ser, en la LOS de un enemigo en Good Order (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyCaseH':
    'haciéndose pasar por un vehículo, fuera de terreno de ocultación en la LOS de un enemigo en Good Order (ASLRB A12.11, A12.2, Case H)',
  'game.describe.dummyWhyMotion':
    'haciéndose pasar por un vehículo en Motion, en la LOS de un enemigo en Good Order (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyStrip': 'se mostró una unidad enemiga oculta para forzarlo (ASLRB A12.14)',
  'game.describe.dummyWhyHit':
    'una pila de señuelos de 5/8" impactada por artillería (Q&A de ASLRB A12.11 y D4.2)',
  'game.describe.dummyWhyHindrance':
    'su Hindrance de AFV habría modificado un ataque, y no podía mostrar ningún AFV (ASLRB D9.4)',
  'game.describe.dummyWhyVolBreak':
    'una unidad enemiga ADYACENTE declaró una desmoralización voluntaria por su causa, y no ocultaba ninguna unidad (ASLRB A10.41, A12.11)',
  'game.describe.dummyRemovedBeneath':
    '{hex}: {n} "?" señuelo bajo el "?" que cubre unidades reales retirado: {why}',
  'game.describe.dummyRemovedBeneathThe':
    '{hex}: el "?" señuelo bajo el "?" que cubre unidades reales retirado: {why}',
  'game.describe.dummyRemovedCount': {
    one: '{hex}: {count} "?" señuelo retirado: {why}',
    other: '{hex}: {count} "?" señuelo (una pila de señuelos) retirados: {why}',
  },
  'game.describe.dummyRemovedStack': '{hex}: "?" señuelo (una pila de señuelos) retirado: {why}',
  'game.describe.ftUnseenHidden':
    '{ft} ataca a cualquier vehículo escondido en {hex}: un DR de To Kill haya o no uno allí (+2 Case K; ASLRB A22.34, C7.344)',
  'game.describe.ftUnseenCz':
    '{ft} predesigna el "?" de 5/8" en {hex} como AFV (+2 Case K; ASLRB A22.34, C7.344)',
  'game.describe.czNoVehicle':
    'El impacto contra el "?" de 5/8" en {hex} no alcanza ningún vehículo: no hay ninguno (ASLRB C3.31)',
  'game.describe.czShownWhyStrip': 'para quitar un "?" enemigo (ASLRB A12.14)',
  'game.describe.czShownWhyWa': 'para conservar la Wall Advantage (ASLRB B9.324)',
  'game.describe.czShownWhyMines': 'a un campo de minas en el que entra (ASLRB A12.11)',
  'game.describe.czShownWhyCc': 'su factor de fuerza en combate cuerpo a cuerpo (ASLRB A11.19)',
  'game.describe.czShownWhyForceOut':
    'para obligar a revelarse a un Gun enemigo escondido o a un vehículo oculto (ASLRB A12.14, A12.34, A12.2)',
  'game.describe.czShownWhyPaatc':
    'un vehículo que entra en la Location de un enemigo oculto, antes del PAATC que eso exige (ASLRB A12.41, A12.15)',
  'game.describe.czShownWhyHindrance':
    'su Hindrance de AFV modifica un ataque: no es una pila de señuelos (ASLRB D9.4)',
  'game.describe.czShownWhyDemanded': 'se exige una unidad que no sea señuelo, ASLRB A12.15',
  'game.describe.czShownKeeps': 'Un "?" en {hex} muestra un {unit} y conserva su "?" ({why})',
  'game.describe.searchCzStack': 'Una pila "?" del bando {side}',
  'game.describe.searchEvery':
    '{who} en {hex} hace un registro (1 MF): dr de registro {dr}, drm {drm}, final {final}: se registran todos los hexágonos accesibles; TI hasta el final del turno de jugador (ASLRB A12.152)',
  'game.describe.searchOwn':
    '{who} en {hex} hace un registro (1 MF): dr de registro {dr}, drm {drm}, final {final}: solo se registra su propio hexágono; TI hasta el final del turno de jugador (ASLRB A12.152)',
  'game.describe.searchLeftOut': {
    one: '{who} en {hex} hace un registro (1 MF): dr de registro {dr}, drm {drm}, final {final}: {count} hexágono sin registrar; TI hasta el final del turno de jugador (ASLRB A12.152)',
    other:
      '{who} en {hex} hace un registro (1 MF): dr de registro {dr}, drm {drm}, final {final}: {count} hexágonos sin registrar; TI hasta el final del turno de jugador (ASLRB A12.152)',
  },
  'game.describe.searchHexes': 'Registrados: {searched} (ASLRB A12.152)',
  'game.describe.searchHexesLeftOut':
    'Registrados: {searched}; sin registrar: {left} (ASLRB A12.152)',
  'game.describe.dummiesRemoved': '{n} "?" señuelo retirados',
  'game.describe.searchFoundHidden':
    'un {unit} escondido colocado bajo un "?" y revelado (A12.31, Case A/F)',
  'game.describe.searchFoundHiddenLevel':
    'un {unit} escondido en el nivel {level} colocado bajo un "?" y revelado (A12.31, Case A/F)',
  'game.describe.searchFoundUnitLevel': '{unit} (nivel {level})',
  'game.describe.searchFoundLose': {
    one: '{units} pierde su "?" (Case A/F)',
    other: '{units} pierden su "?" (Case A/F)',
  },
  'game.describe.searchFoundMines': 'un campo de minas: su presencia, fuerza desconocida (B28.48)',
  'game.describe.searchFoundDummyMines': 'un campo de minas señuelo, retirado (B28.47)',
  'game.describe.searchFoundFort': 'fortificación escondida revelada: {fort} (A12.33)',
  'game.describe.searchFoundFortifiedLevel': 'el nivel {level} es una Fortified Location (B23.911)',
  'game.describe.searchFoundFortifiedGround':
    'el nivel del suelo es una Fortified Location (B23.911)',
  'game.describe.searchFoundSetDc': 'una DC colocada escondida, revelada (A23.72)',
  'game.describe.searchFoundSetDcLevel':
    'una DC colocada escondida en el nivel {level}, revelada (A23.72)',
  'game.describe.searchFound': '{hex}: {found}',
  'game.describe.searchFoundNothing': '{hex}: no se encuentra nada',
  'game.describe.searchCasualtyReduction': 'reducción por bajas a {victims}',
  'game.describe.searchCasualty':
    'dr de bajas por registro {side} {dr}, drm {drm}, final {final}: {result} (ASLRB A12.154)',
  'game.describe.searchCasualtyUndecided':
    'dr de bajas por registro {side} {dr} (su drm no se muestra: no fue decisivo): {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualty':
    'dr de bajas por limpieza {side} {dr}, drm {drm}, final {final}: {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualtyUndecided':
    'dr de bajas por limpieza {side} {dr} (su drm no se muestra: no fue decisivo): {result} (ASLRB A12.154)',
  'game.describe.mopUp': {
    one: '{units} limpia {building}: TI hasta el final del turno de jugador (ASLRB A12.153)',
    other: '{units} limpian {building}: TI hasta el final del turno de jugador (ASLRB A12.153)',
  },
  'game.describe.mopUpPlaced': 'unidades escondidas colocadas bajo un "?" en {hexes}',
  'game.describe.mopUpSecured': 'asegurado: control {side} del edificio y de todas sus Locations',
  'game.describe.mopUpFortified': '{hex} es una Fortified Location (B23.911)',
  'game.describe.mopUpSurrender': {
    one: '{count} unidad desmoralizada se rinde',
    other: '{count} unidades desmoralizadas se rinden',
  },
  'game.describe.mopUpNotSecured': 'no asegurado: queda una unidad oculta',
  'game.describe.mopUpResult': '{results} (ASLRB A12.153)',
  'game.describe.mopUpNoGuard':
    '{unit} no puede rendirse: ninguna unidad del edificio tiene sitio para custodiarlo (ASLRB A20.51)',
  'game.describe.czOvr':
    'La detección solo reveló a {smc} en {hex}: el ATACANTE intenta un OVR de infantería, y cualquier otra unidad real allí debe revelarse (ASLRB A12.15, A4.15)',
  'game.describe.bounceDetected':
    '{units} rechazados desde {hex} por detección: pierde su "?" y termina su MPh donde está, con los MF gastados allí (ASLRB A12.15)',
  'game.describe.bounceConcealed':
    '{units} detenidos ante {hex}: solo contenía una pila oculta (SK4 8.3.2); los MF se gastan donde están',
  'game.describe.hutWhyKia': 'un resultado KIA en su interior',
  'game.describe.hutWhyAfvEntered': '{afv} entró',
  'game.describe.hutWhyAfvLeft': '{afv} salió',
  'game.describe.hutWhyAfvTurned': '{afv} giró en su interior',
  'game.describe.hutCollapsed': 'La choza en {hex} se derrumba ({why}): sin TEM a partir de ahora',
  'game.describe.hutPtcPinned': '{unit}, PTC contra 8: DR {dr} → PIN',
  'game.describe.hutPtcPasses': '{unit}, PTC contra 8: DR {dr} → superado',
  'game.describe.bambooEntered':
    '{units} entran en el bambú de {hex}: todos los MF gastados (+1 para Defensive First Fire); CX y PIN una vez terminado el fuego',
  'game.describe.hipWhyFire': 'disparó',
  'game.describe.hipWhyCa': 'cambió su arco cubierto',
  'game.describe.hipWhyMoved': 'se movió',
  'game.describe.hipWhySeen':
    'un enemigo en Good Order a 16 hexágonos o menos tiene LOS hacia él en Open Ground',
  'game.describe.hipWhyEntered': 'una unidad enemiga intentó entrar en su hexágono',
  'game.describe.hipWhyHit': 'un ataque le afectó',
  'game.describe.hipWhyAdvanced': 'una unidad enemiga avanzó a su hexágono',
  'game.describe.hipWhyManhandle': 'fue movido por Manhandling',
  'game.describe.hipWhyBerserk':
    'entró en Berserk en la LOS de un enemigo en Good Order (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyOverstacked':
    'está sobreapilado en la LOS de un enemigo en Good Order (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyVoluntary':
    'se reveló en lugar de hacer el PAATC que exige la entrada de un vehículo enemigo en su Location (ASLRB A12.41, A12.3)',
  'game.describe.hipWhyPaatc':
    'falló el PAATC que exige la entrada de un vehículo enemigo en su Location, y queda PIN (ASLRB A12.41, A12.3)',
  'game.describe.hipWhySearch': 'encontrado por un registro (ASLRB A12.152)',
  'game.describe.hipWhyWpNmc': 'se colocó WP en su Location (ASLRB A24.31, A12.3)',
  'game.describe.hipWhyCaseH':
    'en la carretera, fuera de terreno de ocultación, en la LOS de un enemigo en Good Order (ASLRB A12.2, A12.3, Case H)',
  'game.describe.hipCzPlaced':
    'Se coloca un "?" en {hex}: una unidad escondida allí, fuera de terreno de ocultación, está en la LOS de una unidad terrestre enemiga en Good Order (ASLRB A12.34)',
  'game.describe.hipBeneathCz':
    '{unit} escondido en {hex} pasa bajo un "?": fuera de terreno de ocultación, está en la LOS de una unidad terrestre enemiga en Good Order (ASLRB A12.34)',
  'game.describe.hipRevealed': '{unit} escondido revelado en {hex}: {why}',
  'game.describe.c1obaContact': '{battery}: DR de {what} {dr}{drm}, necesita ≤ {need}: {result}',
  'game.describe.c1obaContactBy':
    '{battery}: {by} hace un DR de {what} {dr}{drm}, necesita ≤ {need}: {result}',
  'game.describe.c1obaContactAuto':
    '{battery}: el observador fuera del mapa establece contacto (automático, C1.63)',
  'game.describe.c1obaWhatContact': 'contacto por radio',
  'game.describe.c1obaWhatMaintenance': 'mantenimiento',
  'game.describe.c1obaWhatPhone': 'contacto por teléfono de campaña',
  'game.describe.c1obaMade': 'Contacto',
  'game.describe.c1obaMaintained': 'Contacto mantenido',
  'game.describe.c1obaFailed': 'sin contacto',
  'game.describe.c1obaBroke': '12 original: la radio se avería (C1.22)',
  'game.describe.c1obaPhoneBroke': '12 original: el teléfono de campaña queda eliminado (C1.23)',
  'game.describe.c1obaDrawBlack':
    '{battery}: ficha de acceso a la batería robada: negra, acceso (C1.21)',
  'game.describe.c1obaDrawRed':
    '{battery}: ficha de acceso a la batería robada: roja, sin acceso (C1.21)',
  'game.describe.c1obaDrawLost':
    '{battery}: segunda ficha roja robada: acceso a la batería perdido para el escenario (C1.21)',
  'game.describe.c1obaDrawExtra':
    '{battery}: ficha adicional robada ({chit}) y devuelta al montón (C1.21, C1.211)',
  'game.describe.c1obaChitBlack': 'negra',
  'game.describe.c1obaChitRed': 'roja',
  'game.describe.c1obaLostVoluntary':
    '{battery}: contacto perdido voluntariamente ({why}): acceso a la batería perdido (C1.22)',
  'game.describe.c1obaLostInvoluntary':
    '{battery}: contacto perdido ({why}); se conserva el acceso a la batería (C1.22)',
  'game.describe.c1obaWhyNoRoll': 'no se tiró al inicio de la fase',
  'game.describe.c1obaWhyRout': 'el observador acompañó una huida, A10.711',
  'game.describe.c1obaWhyGone': 'el observador ya no está',
  'game.describe.c1obaWhyNotGoodOrder': 'el observador ya no está en Good Order, C1.61',
  'game.describe.c1obaWhyRadio': 'el observador no tiene una radio operativa',
  'game.describe.c1obaLineCut':
    '{battery}: la línea del teléfono de campaña queda cortada y el teléfono se retira (C1.23)',
  'game.describe.e12CreepBlack':
    '{battery}: el robo de acceso de la barrera móvil es negro: empieza en el primer turno de juego (E12.72)',
  'game.describe.e12CreepTiming':
    '{battery}: el robo de acceso de la barrera móvil es rojo; dr de tiempo {dr}: {n} turno(s) previo(s) al juego (E12.72)',
  'game.describe.e12CreepExchanged':
    '{battery}: terminados sus turnos previos al juego, la ficha roja se cambia por una negra (E12.72)',
  'game.describe.e12CreepPreGame': '{battery}: turno previo al juego {n}, {phase} (E12.72)',
  'game.describe.e12CreepLiftTurns':
    '{battery}: la barrera móvil se levanta, usados sus {n} turnos de juego (E12.76)',
  'game.describe.e12CreepLiftNone':
    '{battery}: la barrera móvil se levanta: no hay ningún hexágono más cercano a su hexágono de puntería al que corregir (E12.76)',
  'game.describe.e1IrUsageOk': '{weapon}: dr de uso de IR {dr}: conseguido (E1.931)',
  'game.describe.e1IrUsageFail': '{weapon}: dr de uso de IR {dr}: fallado, sin IR (E1.931)',
  'game.describe.e1IrMalf': '{weapon}: DR de To Hit de IR {dr} ≥ B{b}: se avería, sin IR (E1.932)',
  'game.describe.e1IrFired': {
    one: '{weapon}: IR por el método {method} hacia {from}; DR {white}+{coloured}: {count} hexágono hasta {hex} (E1.932)',
    other:
      '{weapon}: IR por el método {method} hacia {from}; DR {white}+{coloured}: {count} hexágonos hasta {hex} (E1.932)',
  },
  'game.describe.e1IrDone':
    '{battery}: misión de fuego de IR completada; {n} ficha(s) negra(s) devuelta(s) al montón (E1.931)',
  'game.describe.e1Gunflash': 'Gunflash en {hexes} (E1.8)',
  'game.describe.e1ClearedFlash':
    'Final de la AFPh: se retiran los Gunflash de First Fire y Final Fire (E1.8)',
  'game.describe.e1ClearedTurn':
    'Nuevo turno de jugador: se retiran los Gunflash y las IR (E1.8, E1.923)',
  'game.describe.e7Sighted':
    '{battery}: avión de observación sobre {edge}: DR de TC de avistamiento {dr}{drm} = {final}: objetivo avistado cerca de {hex} (E7.61)',
  'game.describe.e7NotSighted':
    '{battery}: avión de observación sobre {edge}: DR de TC de avistamiento {dr}{drm} = {final}: ningún objetivo avistado cerca de {hex} (E7.61)',
  'game.describe.e7MistakeTail': '; un ataque erróneo (E7.62)',
  'game.describe.e7RecallTail': '; el avión se retira al final de la fase (E7.31)',
  'game.describe.e7EdgeOwn': '{battery}: el avión de observación observa ahora desde {hex} (E7.61)',
  'game.describe.e7Edge':
    '{battery}: el bando {side} mueve el avión de observación a {hex} para su ataque erróneo (E7.62)',
  'game.describe.e7Recall': '{battery}: el avión de observación se retira (E7.31)',
  'game.describe.e7Mistake': '{battery}: ataque erróneo contra {unit} en {hex} (E7.62)',
  'game.describe.c1obaAr': '{battery}: AR colocado en {hex} (C1.3)',
  'game.describe.c1obaArCorrect': '{battery}: AR colocado en {hex} para corregir (C1.4)',
  'game.describe.c1obaArMistaken':
    '{battery}: el AR {side} en {hex} corrige el FFE del ataque erróneo (E7.62)',
  'game.describe.c1obaNoLos':
    '{battery}: sin LOS hacia {hex}; se retira el AR y el observador termina por esta fase (C1.3)',
  'game.describe.c1obaAccHit':
    '{battery}: dr de precisión {dr}{drm}, necesita ≤ {need}: preciso (C1.3)',
  'game.describe.c1obaAccMiss':
    '{battery}: dr de precisión {dr}{drm}, necesita ≤ {need}: impreciso (C1.3)',
  'game.describe.c1obaAccImpossible':
    '{battery}: drm{drm} contra ≤ {need}; no puede ser preciso, así que no hay dr (C1.4)',
  'game.describe.c1obaAccNever': '{battery}: el OBA ruso nunca es preciso (A25.212)',
  'game.describe.c1obaAccRocket':
    '{battery}: el OBA de cohetes no tiene dr de precisión; su error es automático (C1.9)',
  'game.describe.c1obaAccMust':
    '{battery}: tenía que corregirse, así que no hay dr de precisión (C1.335)',
  'game.describe.c1obaError': {
    one: '{battery}: DR de error, de color {coloured}, blanco {white}: {count} hexágono hacia el lado de hexágono {coloured}, hasta {to} (C1.31)',
    other:
      '{battery}: DR de error, de color {coloured}, blanco {white}: {count} hexágonos hacia el lado de hexágono {coloured}, hasta {to} (C1.31)',
  },
  'game.describe.c1obaErrorCreep':
    '{battery}: dr de error {dr}: un hexágono hacia el lado de hexágono {dr}, hasta {to} (E12.74)',
  'game.describe.c1obaOffMap': 'un hexágono fuera del mapa',
  'game.describe.c1obaSr': '{battery}: el SR cae en {hex}',
  'game.describe.c1obaSrNoConvert':
    '{battery}: el SR cae en {hex}; sigue siendo un SR, ya que allí no se cumplen los requisitos para convertirlo (C1.332, C1.333)',
  'game.describe.c1obaSrFromFfeC': '{battery}: el FFE:C se sustituye por un SR en {hex} (C1.341)',
  'game.describe.c1obaFfeType': '{battery}: FFE:1 ({mission}) en {hex} (C1.333, C1.7)',
  'game.describe.c1obaFfeDirect':
    '{battery}: FFE:1 ({mission}) en {hex}, sin SR: su AR estaba en un hexágono prerregistrado (C1.731)',
  'game.describe.c1obaFfeMistaken':
    '{battery}: FFE:1 ({mission}) en {hex}, un ataque erróneo sin SR (E7.62)',
  'game.describe.c1obaFfeRocket':
    '{battery}: FFE:1 ({mission}) en {hex}, donde terminó su AR: el OBA de cohetes no coloca SR (C1.9)',
  'game.describe.c1obaPreReg':
    '{battery}: el AR en {hex} está en un hexágono prerregistrado (C1.73)',
  'game.describe.c1obaPreRegDirect':
    '{battery}: el AR en {hex} está en un hexágono prerregistrado; un FFE:1 de {mission} cae directamente sobre él (C1.731)',
  'game.describe.c1obaAccPreRegHit':
    '{battery}: dr de precisión {dr}, necesita ≤ 4 en un hexágono prerregistrado: preciso (C1.732)',
  'game.describe.c1obaAccPreRegMiss':
    '{battery}: dr de precisión {dr}, necesita ≤ 4 en un hexágono prerregistrado: impreciso (C1.732)',
  'game.describe.c1obaErrorHalved': {
    one: '{battery}: DR de error, de color {coloured}, blanco {white} reducido a la mitad: {count} hexágono hacia el lado de hexágono {coloured}, hasta {to} (C1.31, C1.732)',
    other:
      '{battery}: DR de error, de color {coloured}, blanco {white} reducido a la mitad: {count} hexágonos hacia el lado de hexágono {coloured}, hasta {to} (C1.31, C1.732)',
  },
  'game.describe.c1obaFfeSmoke':
    '{battery}: {stage} en {hex} resuelto: SMOKE en {smoke}; {barred} hexágono(s) excluido(s) (C1.71)',
  'game.describe.c1obaFfeWp':
    '{battery}: {stage} en {hex} resuelto: WP en {smoke}; {rolls} (C1.71, C3.76)',
  'game.describe.c1obaFfeMoved': '{battery}: el FFE se corrige a {hex} (C1.4)',
  'game.describe.c1obaFfeFire':
    '{battery}: {stage} en {hex} resuelto, {fp} FP en cada hexágono: {rolls} (C1.5)',
  'game.describe.c1obaFfeFireNone':
    '{battery}: {stage} en {hex} resuelto: nada que atacar en el área de explosión (C1.5)',
  'game.describe.c1obaFfeRoll': '{hex} DR {dr}{ch}: {results}',
  'game.describe.c1obaFfeCh': ' (impacto crítico)',
  'game.describe.c1obaFfeFlip': '{battery}: el FFE en {hex} pasa a ser {to} (C1.5)',
  'game.describe.c1obaFfeEnter':
    '{battery}: el FFE ataca a las unidades que entran en {hex}: DR {dr}, final {final}, {result} (C1.51)',
  'game.describe.c1obaLeftSr': '{battery}: el SR se deja en su sitio (C1.331)',
  'game.describe.c1obaLeftFfe': '{battery}: el FFE se deja en su sitio (C1.334)',
  'game.describe.c1obaRemoved': '{battery}: se retiran sus fichas de AR/SR/FFE',
  'game.describe.c1obaRemovedMistaken':
    '{battery}: se retira el FFE:C del ataque erróneo: esa misión de fuego ha terminado (E7.62)',
  'game.describe.c1obaCancelled':
    '{battery}: la misión de fuego se cancela; se pierde el acceso a la batería',
  'game.describe.c1obaKept': '{battery}: el rival deja que la misión de fuego siga (C1.3)',
} satisfies TranslationOf<typeof english>;
