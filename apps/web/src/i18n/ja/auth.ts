import type { TranslationOf } from '..';
import type { auth as english } from '../en/auth';

/** The Japanese text of src/auth: ASL's terms of art and abbreviations stay in English. */
export const auth = {
  'auth.requireMember.checking': '身分証を確認中…',
} satisfies TranslationOf<typeof english>;
