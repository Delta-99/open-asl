import type { TranslationOf } from '..';
import type { ui as english } from '../en/ui';

/** The Italian text of src/ui: ASL's terms of art and abbreviations stay in English. */
export const ui = {
  'ui.computer': 'il computer',
  'ui.errorBoundary.failed': 'Qualcosa è andato storto in {what}.',
  'ui.errorBoundary.reportHint':
    'Se succede di nuovo, dopo aver ricaricato usa Segnala un bug: la segnalazione include questo errore.',
  'ui.errorBoundary.tryAgain': 'Riprova',
  'ui.errorBoundary.reload': 'Ricarica',
  'ui.modal.close': 'Chiudi',
  'ui.time.justNow': 'proprio ora',
  'ui.time.minutesAgo': '{n} min fa',
  'ui.time.hoursAgo': '{n} h fa',
  'ui.time.daysAgo': '{n} g fa',
} satisfies TranslationOf<typeof english>;
