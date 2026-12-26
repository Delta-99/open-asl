import type { TranslationOf } from '..';
import type { match as english } from '../en/match';

/** The fully French text of the match pages (src/match), where it differs from the traditional French. */
export const match = {
  'match.replayBoard.setup': 'Mise en place',
  'match.matchRoute.passTip':
    'Son délai de tir initial a expiré : passez à sa place et continuez à jouer',
} satisfies TranslationOf<typeof english>;
