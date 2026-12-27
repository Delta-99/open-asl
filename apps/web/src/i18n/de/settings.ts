import type { TranslationOf } from '..';
import type { settings as english } from '../en/settings';

/** The German text of src/settings: ASL's terms of art and abbreviations stay in English. */
export const settings = {
  'settings.title': 'Einstellungen',
  'settings.close': 'Einstellungen schließen',
  'settings.categories': 'Kategorien der Einstellungen',
  'settings.tab.general': 'Allgemein',
  'settings.tab.visuals': 'Darstellung',
  'settings.language.title': 'Sprache',
  'settings.language.label': 'Oberfläche',
  'settings.language.help':
    'Die Seite wird in der gewählten Sprache neu geladen. Auf Deutsch bleiben, wie in Italiano, Español, 日本語 und "Français ASL traditionnel", die Abkürzungen und Spielbegriffe von ASL auf Englisch, so wie Regelbuch und Spielsteine sie drucken; "Français intégral" übersetzt alles ins Französische, für Einsteiger. Die Namen, die die Regel-Engine vergibt (Phasen, Nationalitäten, Spielsteine), und die Szenariokarten bleiben auf Englisch.',
  'settings.sound.title': 'Ton',
  'settings.sound.mute': 'Alles stummschalten',
  'settings.sound.master': 'Gesamt',
  'settings.sound.effects': 'Effekte',
  'settings.sound.volume': 'Lautstärke: {label}',
  'settings.sound.try': 'Probieren:',
  'settings.sound.rifles': 'Gewehre',
  'settings.sound.lightMg': 'Leichtes MG',
  'settings.sound.heavyMg': 'Schweres MG',
  'settings.sound.explosion': 'Explosion',
  'settings.sound.dice': 'Würfel',
  'settings.sound.phaseWheel': 'Phasenrad',
  'settings.sound.recorded':
    'Aufgenommene Klänge: {effects} Effekte, {loaded}/{total} Dateien geladen. Der Rest wird synthetisiert.',
  'settings.sound.recordedWithManifest':
    'Aufgenommene Klänge: {effects} Effekte, {loaded}/{total} Dateien geladen, mit deiner audio/manifest.json. Der Rest wird synthetisiert.',
  'settings.prompts.title': 'Hinweise',
  'settings.prompts.callStrip': 'Leiste "Deine Entscheidung"',
  'settings.prompts.callStripHelp':
    'Die Leiste über dem Spielplan, wenn die Partie mitten in einer Phase auf dich wartet (Defensive First Fire, eine ROF-Wahl). Aus: der Rand des Spielplans leuchtet trotzdem, und Passen wartet in der oberen Leiste, am Aktionsrad und in der Befehlsleiste.',
  'settings.prompts.followAction': 'Dem Geschehen folgen',
  'settings.prompts.followActionHelp':
    'Die Karte schwenkt sanft zu den Zügen und Schüssen deines Gegners, wenn sie außerhalb des sichtbaren Bereichs geschehen. Wenn du die Karte selbst verschiebst oder zoomst, pausiert das für ein paar Sekunden.',
  'settings.motion.title': 'Animationen',
  'settings.motion.cinematics': 'Zwischensequenzen',
  'settings.motion.full': 'voll',
  'settings.motion.fast': 'schnell',
  'settings.motion.off': 'aus',
  'settings.motion.cinematicsHelp':
    'Voll zeigt Phasenrad, Würfel und Kampfergebnisse in lesbarem Tempo; Schnell verkürzt sie; Aus überspringt sie.',
  'settings.motion.weather': 'Wetter auf der Karte',
  'settings.motion.weatherHelp':
    'Fallender Schnee, Regen und Nebel über der Karte, wenn das Szenario sie hat. Aus, wenn die Zwischensequenzen aus sind.',
  'settings.board.title': 'Spielplan',
  'settings.board.hexSize': 'Hexgröße',
  'settings.board.hexSizeHelp':
    'Größere Hexfelder lassen in einem vollen Hexfeld mehr Platz um die Spielsteine. Die Spielsteine behalten ihre Größe auf dem Bildschirm; die Karte wird entsprechend vergrößert.',
  'settings.board.turretArtwork': 'Drehende Turmgrafik',
  'settings.board.turretArtworkHelp':
    'Turm und Rohr auf dem Spielstein drehend zeigen. Ausschalten für die klassische Anzeige der Turmausrichtung.',
  'settings.board.stackCard': 'Stapelkarte beim Überfahren',
  'settings.board.stackCardHelp':
    'Die Karte, die sich neben dem Zeiger öffnet, wenn er auf einem Hexfeld ruht. Esc oder ihr ✕ schließt sie, bis du zu einem anderen Hexfeld gehst. Aus: die Befehlsleiste listet den Stapel unter dem Zeiger weiterhin auf.',
  'settings.board.stackCardHold': 'Stapelkarte bleibt beim Draufzeigen offen',
  'settings.board.stackCardHoldHelp':
    'An: wenn du auf die Karte fährst, bleibt sie offen, sodass du darauf Einheiten anhaken und per Rechtsklick wählen kannst. Aus: die Karte ist nur eine Anzeige: sie schließt sich, sobald der Zeiger das Hexfeld verlässt, auch über die Karte hinweg, und du hakst Einheiten in der Befehlsleiste an.',
} satisfies TranslationOf<typeof english>;
