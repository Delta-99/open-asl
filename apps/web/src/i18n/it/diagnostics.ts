import type { TranslationOf } from '..';
import type { diagnostics as english } from '../en/diagnostics';

/** The Italian text of src/diagnostics: ASL's terms of art and abbreviations stay in English. */
export const diagnostics = {
  'diagnostics.gameRecovery.updateFailed':
    "Impossibile caricare l'aggiornamento della partita. Controlla la connessione e prova a riaprire questa partita.",
} satisfies TranslationOf<typeof english>;
