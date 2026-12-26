import type { TranslationOf } from '..';
import type { app as english } from '../en/app';

/** The French text of the app shell (src/App.tsx, src/main.tsx): the Cote 1664 terms of ASL, as the glossary gives them. */
export const app = {
  'app.app.readingServiceRecord': 'Lecture des états de service…',
  'app.app.readingReport': 'Lecture du compte rendu de partie…',
  'app.app.openingCharts': 'Ouverture des tables…',
  'app.app.unfoldingAtlas': 'Dépliage de l’atlas…',
  'app.main.errorWhat': 'l’application',
  'app.backendStatus.connectingEmulators': 'Connexion aux émulateurs locaux…',
  'app.backendStatus.connecting': 'Connexion…',
  'app.backendStatus.emulatorsDown':
    'Émulateurs locaux indisponibles : {error} — lancez-les avec pnpm dev',
  'app.backendStatus.serverDown': 'Serveur indisponible : {error}',
  'app.backendStatus.emulatorsUp': 'Émulateurs locaux · règles {hash}',
  'app.backendStatus.serverUp': 'Serveur en ligne · règles {hash}',
} satisfies TranslationOf<typeof english>;
