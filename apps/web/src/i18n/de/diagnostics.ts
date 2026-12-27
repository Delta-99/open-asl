import type { TranslationOf } from '..';
import type { diagnostics as english } from '../en/diagnostics';

/** The German text of src/diagnostics: ASL's terms of art and abbreviations stay in English. */
export const diagnostics = {
  'diagnostics.gameRecovery.updateFailed':
    'Das Spielupdate konnte nicht geladen werden. Prüfe deine Verbindung und öffne diese Partie erneut.',
} satisfies TranslationOf<typeof english>;
