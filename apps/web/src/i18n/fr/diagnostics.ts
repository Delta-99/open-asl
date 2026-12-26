import type { TranslationOf } from '..';
import type { diagnostics as english } from '../en/diagnostics';

/** The French text of the diagnostics (src/diagnostics): the Cote 1664 terms of ASL, as the glossary gives them. */
export const diagnostics = {
  'diagnostics.gameRecovery.updateFailed':
    'La mise à jour dont cette partie a besoin n’a pas pu être chargée. Vérifiez votre connexion, puis rouvrez la partie.',
} satisfies TranslationOf<typeof english>;
