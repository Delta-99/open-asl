import type { TranslationOf } from '..';
import type { settings as english } from '../en/settings';

/** The Italian text of src/settings: ASL's terms of art and abbreviations stay in English. */
export const settings = {
  'settings.title': 'Impostazioni',
  'settings.close': 'Chiudi le impostazioni',
  'settings.categories': 'Categorie di impostazioni',
  'settings.tab.general': 'Generali',
  'settings.tab.visuals': 'Grafica',
  'settings.language.title': 'Lingua',
  'settings.language.label': 'Interfaccia',
  'settings.language.help':
    'La pagina si ricarica nella lingua scelta. In Italiano, come in Español, Deutsch, 日本語 e "Français ASL traditionnel", le abbreviazioni e i termini di gioco di ASL restano in inglese, come li stampano il regolamento e le pedine; "Français intégral" mette tutto in francese, per i principianti. I nomi forniti dal motore delle regole (fasi, nazionalità, pedine) e le schede degli scenari restano in inglese.',
  'settings.sound.title': 'Audio',
  'settings.sound.mute': 'Disattiva tutto',
  'settings.sound.master': 'Generale',
  'settings.sound.effects': 'Effetti',
  'settings.sound.volume': 'Volume {label}',
  'settings.sound.try': 'Prova:',
  'settings.sound.rifles': 'Fucili',
  'settings.sound.lightMg': 'MG leggera',
  'settings.sound.heavyMg': 'MG pesante',
  'settings.sound.explosion': 'Esplosione',
  'settings.sound.dice': 'Dadi',
  'settings.sound.phaseWheel': 'Ruota delle fasi',
  'settings.sound.recorded':
    'Suoni registrati: {effects} effetti, {loaded}/{total} file caricati. Gli altri sono sintetizzati.',
  'settings.sound.recordedWithManifest':
    'Suoni registrati: {effects} effetti, {loaded}/{total} file caricati, con il tuo audio/manifest.json. Gli altri sono sintetizzati.',
  'settings.prompts.title': 'Avvisi',
  'settings.prompts.callStrip': 'Striscia "Tocca a te"',
  'settings.prompts.callStripHelp':
    'La striscia sopra la mappa quando la partita aspetta te a metà fase (Defensive First Fire, una scelta di ROF). Se disattivata, il bordo della mappa si illumina comunque e Passa resta disponibile nella barra in alto, sulla ruota delle azioni e nel pannello degli ordini.',
  'settings.prompts.followAction': "Segui l'azione",
  'settings.prompts.followActionHelp':
    'La mappa si sposta dolcemente sui movimenti e sui tiri del tuo avversario quando avvengono fuori vista. Se sposti o ingrandisci la mappa tu stesso, il seguimento si sospende per qualche secondo.',
  'settings.motion.title': 'Animazioni',
  'settings.motion.cinematics': 'Sequenze animate',
  'settings.motion.full': 'complete',
  'settings.motion.fast': 'veloci',
  'settings.motion.off': 'disattivate',
  'settings.motion.cinematicsHelp':
    'Complete mostra la ruota delle fasi, i dadi e i risultati dei combattimenti a un ritmo leggibile; Veloci le accorcia; Disattivate le salta.',
  'settings.motion.weather': 'Meteo sulla mappa',
  'settings.motion.weatherHelp':
    'Neve, pioggia e nebbia disegnate sulla mappa quando lo scenario le prevede. Disattivato con le sequenze animate disattivate.',
  'settings.board.title': 'Mappa',
  'settings.board.hexSize': 'Dimensione degli esagoni',
  'settings.board.hexSizeHelp':
    'Esagoni più grandi lasciano più spazio intorno alle pedine in un esagono affollato. Le pedine mantengono la loro dimensione sullo schermo; la mappa viene ingrandita di conseguenza.',
  'settings.board.turretArtwork': 'Torretta rotante illustrata',
  'settings.board.turretArtworkHelp':
    "Mostra la torretta e la canna che ruotano sulla pedina. Disattiva per usare la visualizzazione classica dell'orientamento della torretta.",
  'settings.board.stackCard': 'Scheda della pila al passaggio',
  'settings.board.stackCardHelp':
    'La scheda che si apre accanto al puntatore quando si ferma su un esagono. Esc o la sua ✕ la chiudono finché non passi a un altro esagono. Se disattivata, il pannello degli ordini elenca comunque la pila sotto il puntatore.',
  'settings.board.stackCardHold': 'La scheda della pila resta aperta sotto il puntatore',
  'settings.board.stackCardHoldHelp':
    "Se attivata, portare il puntatore sulla scheda la tiene aperta, così puoi spuntare unità e farci clic destro sopra. Se disattivata, la scheda è solo informativa: si chiude appena il puntatore lascia l'esagono, anche per andare sulla scheda, e spunti le unità nel pannello degli ordini.",
} satisfies TranslationOf<typeof english>;
