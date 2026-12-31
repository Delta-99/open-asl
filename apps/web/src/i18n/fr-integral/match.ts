import type { TranslationOf } from '..';
import type { match as english } from '../en/match';

/** The fully French text of the match pages (src/match), where it differs from the traditional French. */
export const match = {
  'match.prestart.reviewLabel': 'Afficher les mises en place',
  'match.prestart.setsUp': 'Mise en place de {name}',
  'match.prestart.drafts': 'Mise en place de {name}',
  'match.prestart.review':
    'Consultez les mises en place autant que vous le voulez avant le début. Les unités dissimulées apparaissent sous un « ? » et les unités cachées n’apparaissent pas du tout.',
  'match.matchBar.your.setup': 'Votre mise en place',
  'match.matchBar.waiting.setup': '{name} fait sa mise en place',
  'match.replayBoard.setup': 'Mise en place',
  'match.matchRoute.passTip':
    'Son délai de tir initial a expiré : passez à sa place et continuez à jouer',
} satisfies TranslationOf<typeof english>;
