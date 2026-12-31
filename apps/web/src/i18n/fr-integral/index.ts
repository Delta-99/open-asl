import type { Translation } from '..';
import { fr } from '../fr';
import { aar } from './aar';
import { board } from './board';
import { commercial } from './commercial';
import { charts } from './charts';
import { fx } from './fx';
import { game } from './game';
import { hud } from './hud';
import { lobby } from './lobby';
import { match } from './match';
import { pages } from './pages';
import { panels } from './panels';
import { screen } from './screen';
import { settings } from './settings';
import { superSpectator } from './superSpectator';
import { site } from './site';

/**
 * The fully French catalog, for newcomers: the traditional French, with every ASL term of art and abbreviation
 * in French as well (the glossary's glosses), the rulebook cited by paragraph alone.
 */
export const frIntegral: Translation = {
  ...fr,
  ...aar,
  ...board,
  ...charts,
  ...fx,
  ...game,
  ...hud,
  ...lobby,
  ...match,
  ...pages,
  ...panels,
  ...screen,
  ...settings,
  ...superSpectator,
  ...site,
  ...commercial,
};
