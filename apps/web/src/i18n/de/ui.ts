import type { TranslationOf } from '..';
import type { ui as english } from '../en/ui';

/** The German text of src/ui: ASL's terms of art and abbreviations stay in English. */
export const ui = {
  'ui.computer': 'der Computer',
  'ui.errorBoundary.failed': 'In {what} ist etwas schiefgelaufen.',
  'ui.errorBoundary.reportHint':
    'Falls es wieder passiert, nutze bitte nach dem Neuladen Fehler melden: der Bericht enthält diesen Fehler.',
  'ui.errorBoundary.tryAgain': 'Erneut versuchen',
  'ui.errorBoundary.reload': 'Neu laden',
  'ui.modal.close': 'Schließen',
  'ui.time.justNow': 'gerade eben',
  'ui.time.minutesAgo': 'vor {n} Min.',
  'ui.time.hoursAgo': 'vor {n} Std.',
  'ui.time.daysAgo': 'vor {n} T.',
} satisfies TranslationOf<typeof english>;
