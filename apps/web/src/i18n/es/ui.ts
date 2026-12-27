import type { TranslationOf } from '..';
import type { ui as english } from '../en/ui';

/** The Spanish text of src/ui: ASL's terms of art and abbreviations stay in English. */
export const ui = {
  'ui.computer': 'el ordenador',
  'ui.errorBoundary.failed': 'Algo ha fallado en {what}.',
  'ui.errorBoundary.reportHint':
    'Si vuelve a ocurrir, usa Informar de un error tras recargar: el informe incluye este error.',
  'ui.errorBoundary.tryAgain': 'Reintentar',
  'ui.errorBoundary.reload': 'Recargar',
  'ui.modal.close': 'Cerrar',
  'ui.time.justNow': 'ahora mismo',
  'ui.time.minutesAgo': 'hace {n} min',
  'ui.time.hoursAgo': 'hace {n} h',
  'ui.time.daysAgo': 'hace {n} d',
} satisfies TranslationOf<typeof english>;
