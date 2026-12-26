import type { TranslationOf } from '..';
import type { auth as english } from '../en/auth';

/** The French text of signing in (src/auth): the Cote 1664 terms of ASL, as the glossary gives them. */
export const auth = {
  'auth.requireMember.checking': 'Vérification des papiers…',
} satisfies TranslationOf<typeof english>;
