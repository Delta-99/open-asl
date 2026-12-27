import type { TranslationOf } from '..';
import type { diagnostics as english } from '../en/diagnostics';

/** The Spanish text of src/diagnostics: ASL's terms of art and abbreviations stay in English. */
export const diagnostics = {
  'diagnostics.gameRecovery.updateFailed':
    'No se pudo cargar la actualización de la partida. Comprueba tu conexión e intenta abrir esta partida de nuevo.',
} satisfies TranslationOf<typeof english>;
