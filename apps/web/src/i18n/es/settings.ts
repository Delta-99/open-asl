import type { TranslationOf } from '..';
import type { settings as english } from '../en/settings';

/** The Spanish text of src/settings: ASL's terms of art and abbreviations stay in English. */
export const settings = {
  'settings.title': 'Ajustes',
  'settings.close': 'Cerrar ajustes',
  'settings.categories': 'Categorías de ajustes',
  'settings.tab.general': 'General',
  'settings.tab.visuals': 'Visual',
  'settings.language.title': 'Idioma',
  'settings.language.label': 'Interfaz',
  'settings.language.help':
    'La página se recarga en el idioma que elijas. En Español, como en Italiano, Deutsch, 日本語 y "Français ASL traditionnel", las abreviaturas y los términos de juego de ASL quedan en inglés, tal como los imprimen el reglamento y las fichas; "Français intégral" lo pone todo en francés, para principiantes. Los nombres que da el motor de reglas (fases, nacionalidades, fichas) y las tarjetas de escenario quedan en inglés.',
  'settings.sound.title': 'Sonido',
  'settings.sound.mute': 'Silenciar todo',
  'settings.sound.master': 'General',
  'settings.sound.effects': 'Efectos',
  'settings.sound.volume': 'Volumen: {label}',
  'settings.sound.try': 'Probar:',
  'settings.sound.rifles': 'Fusiles',
  'settings.sound.lightMg': 'MG ligera',
  'settings.sound.heavyMg': 'MG pesada',
  'settings.sound.explosion': 'Explosión',
  'settings.sound.dice': 'Dados',
  'settings.sound.phaseWheel': 'Rueda de fases',
  'settings.sound.recorded':
    'Sonidos grabados: {effects} efectos, {loaded}/{total} archivos cargados. El resto son sintetizados.',
  'settings.sound.recordedWithManifest':
    'Sonidos grabados: {effects} efectos, {loaded}/{total} archivos cargados, con tu audio/manifest.json. El resto son sintetizados.',
  'settings.prompts.title': 'Avisos',
  'settings.prompts.callStrip': 'Franja "Tú decides"',
  'settings.prompts.callStripHelp':
    'La franja sobre el tablero cuando la partida te espera a mitad de fase (Defensive First Fire, una elección de ROF). Desactivada, el borde del tablero sigue brillando y Pasar te espera en la barra superior, en la rueda de acciones y en el panel de órdenes.',
  'settings.prompts.followAction': 'Seguir la acción',
  'settings.prompts.followActionHelp':
    'El mapa se desplaza suavemente hacia los movimientos y disparos de tu rival cuando ocurren fuera de la vista. Desplazar o hacer zoom en el mapa tú mismo lo pausa unos segundos.',
  'settings.motion.title': 'Animación',
  'settings.motion.cinematics': 'Cinemáticas',
  'settings.motion.full': 'completas',
  'settings.motion.fast': 'rápidas',
  'settings.motion.off': 'no',
  'settings.motion.cinematicsHelp':
    'Completas muestra la rueda de fases, los dados y los resultados de combate a un ritmo legible; Rápidas los acorta; No los omite.',
  'settings.motion.weather': 'Clima en el mapa',
  'settings.motion.weatherHelp':
    'Nieve, lluvia y niebla dibujadas sobre el mapa cuando el escenario las tiene. Desactivado si las cinemáticas lo están.',
  'settings.board.title': 'Tablero',
  'settings.board.hexSize': 'Tamaño de hexágono',
  'settings.board.hexSizeHelp':
    'Los hexágonos más grandes dejan más espacio alrededor de las fichas en un hexágono abarrotado. Las fichas mantienen su tamaño en pantalla; el mapa se amplía en consecuencia.',
  'settings.board.turretArtwork': 'Ilustración de torreta giratoria',
  'settings.board.turretArtworkHelp':
    'Muestra la torreta y el cañón girando sobre la ficha. Desactívalo para usar la indicación clásica de orientación de torreta.',
  'settings.board.stackCard': 'Tarjeta de pila al pasar el puntero',
  'settings.board.stackCardHelp':
    'La tarjeta que se abre junto al puntero cuando se detiene sobre un hexágono. Esc o su ✕ la cierra hasta que pases a otro hexágono. Desactivada, el panel de órdenes sigue listando la pila bajo el puntero.',
  'settings.board.stackCardHold': 'La tarjeta de pila se mantiene mientras se señala',
  'settings.board.stackCardHoldHelp':
    'Activado, pasar el puntero a la tarjeta la mantiene abierta para que puedas marcar unidades y hacer clic derecho en ellas. Desactivado, la tarjeta es solo informativa: se cierra en cuanto el puntero sale del hexágono, incluso hacia la tarjeta, y marcas las unidades en el panel de órdenes.',
} satisfies TranslationOf<typeof english>;
