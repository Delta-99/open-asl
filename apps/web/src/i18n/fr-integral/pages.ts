import type { TranslationOf } from '..';
import type { pages as english } from '../en/pages';

/** The fully French text of the pages (src/pages), where it differs from the traditional French. */
export const pages = {
  'pages.landing.fullAslBody':
    'Emplacements à plusieurs niveaux, bâtiments et collines, et le reste du chapitre A, construits règle par règle sur le même moteur.',
} satisfies TranslationOf<typeof english>;
