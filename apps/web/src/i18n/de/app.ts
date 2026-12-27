import type { TranslationOf } from '..';
import type { app as english } from '../en/app';

/** The German text of src/app: ASL's terms of art and abbreviations stay in English. */
export const app = {
  'app.app.readingServiceRecord': 'Dienstakte wird gelesen…',
  'app.app.readingReport': 'Gefechtsbericht wird gelesen…',
  'app.app.openingCharts': 'Karten werden geöffnet…',
  'app.app.unfoldingAtlas': 'Der Atlas wird aufgeschlagen…',
  'app.main.errorWhat': 'der App',
  'app.backendStatus.connectingEmulators': 'Verbindung zu lokalen Emulatoren…',
  'app.backendStatus.connecting': 'Verbinde…',
  'app.backendStatus.emulatorsDown':
    'Lokale Emulatoren nicht verfügbar: {error} — starte sie mit pnpm dev',
  'app.backendStatus.serverDown': 'Server nicht verfügbar: {error}',
  'app.backendStatus.emulatorsUp': 'Lokale Emulatoren · Regelsatz {hash}',
  'app.backendStatus.serverUp': 'Server online · Regelsatz {hash}',
} satisfies TranslationOf<typeof english>;
