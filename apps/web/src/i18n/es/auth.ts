import type { TranslationOf } from '..';
import type { auth as english } from '../en/auth';

/** The Spanish text of src/auth: ASL's terms of art and abbreviations stay in English. */
export const auth = {
  'auth.requireMember.checking': 'Revisando la documentación…',
} satisfies TranslationOf<typeof english>;
