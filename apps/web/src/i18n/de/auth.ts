import type { TranslationOf } from '..';
import type { auth as english } from '../en/auth';

/** The German text of src/auth: ASL's terms of art and abbreviations stay in English. */
export const auth = {
  'auth.requireMember.checking': 'Papiere werden geprüft…',
} satisfies TranslationOf<typeof english>;
