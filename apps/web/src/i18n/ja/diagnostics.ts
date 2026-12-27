import type { TranslationOf } from '..';
import type { diagnostics as english } from '../en/diagnostics';

/** The Japanese text of src/diagnostics: ASL's terms of art and abbreviations stay in English. */
export const diagnostics = {
  'diagnostics.gameRecovery.updateFailed':
    'ゲームの更新を読み込めませんでした。接続を確認して、もう一度このゲームを開いてください。',
} satisfies TranslationOf<typeof english>;
