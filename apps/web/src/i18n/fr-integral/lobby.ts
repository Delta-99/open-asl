import type { TranslationOf } from '..';
import type { lobby as english } from '../en/lobby';

/** The fully French text of the lobby (src/lobby), where it differs from the traditional French. */
export const lobby = {
  'lobby.matchList.settingUp': 'Mise en place en cours',
  'lobby.matchupBadge.vs': 'contre',
  'lobby.deployPanel.battlefieldIntegrity':
    'la fiche de scénario indique entre crochets la valeur de base en points des pions de plusieurs hommes de départ d’un camp : chaque perte de 10 % lui impose un test, et un jet final ≥ 12 aux deux dés abaisse son niveau d’expérience. Activée quand la fiche l’indique ; décochez pour l’écarter. L’adversaire la voit sur la table avant de la rejoindre.',
  'lobby.gameListings.setUpNow': 'Faire la mise en place maintenant',
  'lobby.scenarioExplorer.briefing': 'Consignes de mission complètes du scénario',
} satisfies TranslationOf<typeof english>;
