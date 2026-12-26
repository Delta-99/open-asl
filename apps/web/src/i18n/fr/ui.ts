import type { TranslationOf } from '..';
import type { ui as english } from '../en/ui';

/** The French text of the shared controls (src/ui): the Cote 1664 terms of ASL, as the glossary gives them. */
export const ui = {
  'ui.errorBoundary.failed': 'Un problème est survenu dans {what}.',
  'ui.errorBoundary.reportHint':
    'Si cela se reproduit, rechargez la page puis utilisez « Signaler un bug » : le rapport inclut cette erreur.',
  'ui.errorBoundary.tryAgain': 'Réessayer',
  'ui.errorBoundary.reload': 'Recharger',
  'ui.modal.close': 'Fermer',
  'ui.time.justNow': 'à l’instant',
  'ui.time.minutesAgo': 'il y a {n} min',
  'ui.time.hoursAgo': 'il y a {n} h',
  'ui.time.daysAgo': 'il y a {n} j',
  'ui.computer': 'l’ordinateur',
} satisfies TranslationOf<typeof english>;
