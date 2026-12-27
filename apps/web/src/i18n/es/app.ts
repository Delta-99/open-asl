import type { TranslationOf } from '..';
import type { app as english } from '../en/app';

/** The Spanish text of src/app: ASL's terms of art and abbreviations stay in English. */
export const app = {
  'app.app.readingServiceRecord': 'Leyendo la hoja de servicios…',
  'app.app.readingReport': 'Leyendo el informe tras la acción…',
  'app.app.openingCharts': 'Abriendo las tablas…',
  'app.app.unfoldingAtlas': 'Desplegando el atlas…',
  'app.main.errorWhat': 'la aplicación',
  'app.backendStatus.connectingEmulators': 'Conectando con los emuladores locales…',
  'app.backendStatus.connecting': 'Conectando…',
  'app.backendStatus.emulatorsDown':
    'Emuladores locales no disponibles: {error} — inícialos con pnpm dev',
  'app.backendStatus.serverDown': 'Servidor no disponible: {error}',
  'app.backendStatus.emulatorsUp': 'Emuladores locales · reglas {hash}',
  'app.backendStatus.serverUp': 'Servidor en línea · reglas {hash}',
} satisfies TranslationOf<typeof english>;
