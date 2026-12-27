import type { TranslationOf } from '..';
import type { auth as english } from '../en/auth';

/** The Italian text of src/auth: ASL's terms of art and abbreviations stay in English. */
export const auth = {
  'auth.requireMember.checking': 'Controllo dei documenti…',
} satisfies TranslationOf<typeof english>;
