import type { TranslationOf } from '..';
import type { ui as english } from '../en/ui';

/** The Japanese text of src/ui: ASL's terms of art and abbreviations stay in English. */
export const ui = {
  'ui.computer': 'コンピューター',
  'ui.errorBoundary.failed': '{what}で問題が発生しました。',
  'ui.errorBoundary.reportHint':
    '再発する場合は、再読み込み後に「バグ報告」を使ってください: 報告にはこのエラーが含まれます。',
  'ui.errorBoundary.tryAgain': '再試行',
  'ui.errorBoundary.reload': '再読み込み',
  'ui.modal.close': '閉じる',
  'ui.time.justNow': 'たった今',
  'ui.time.minutesAgo': '{n}分前',
  'ui.time.hoursAgo': '{n}時間前',
  'ui.time.daysAgo': '{n}日前',
} satisfies TranslationOf<typeof english>;
