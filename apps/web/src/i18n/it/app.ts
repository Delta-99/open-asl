import type { TranslationOf } from '..';
import type { app as english } from '../en/app';

/** The Italian text of src/app: ASL's terms of art and abbreviations stay in English. */
export const app = {
  'app.app.readingServiceRecord': 'Lettura dello stato di servizio…',
  'app.app.readingReport': 'Lettura del rapporto post-azione…',
  'app.app.openingCharts': 'Apertura delle tabelle…',
  'app.app.unfoldingAtlas': "Apertura dell'atlante…",
  'app.main.errorWhat': "l'applicazione",
  'app.backendStatus.connectingEmulators': 'Connessione agli emulatori locali…',
  'app.backendStatus.connecting': 'Connessione…',
  'app.backendStatus.emulatorsDown':
    'Emulatori locali non disponibili: {error} — avviali con pnpm dev',
  'app.backendStatus.serverDown': 'Server non disponibile: {error}',
  'app.backendStatus.emulatorsUp': 'Emulatori locali · regole {hash}',
  'app.backendStatus.serverUp': 'Server online · regole {hash}',
} satisfies TranslationOf<typeof english>;
