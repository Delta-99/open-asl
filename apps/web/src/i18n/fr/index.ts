import type { Translation } from '..';
import { aar } from './aar';
import { app } from './app';
import { auth } from './auth';
import { board } from './board';
import { commercial } from './commercial';
import { charts } from './charts';
import { chat } from './chat';
import { diagnostics } from './diagnostics';
import { fx } from './fx';
import { game } from './game';
import { hud } from './hud';
import { invites } from './invites';
import { lobby } from './lobby';
import { match } from './match';
import { pages } from './pages';
import { panels } from './panels';
import { profile } from './profile';
import { screen } from './screen';
import { settings } from './settings';
import { superSpectator } from './superSpectator';
import { ui } from './ui';
import { site } from './site';

/** The French catalog: the Cote 1664 convention, ASL terms of art in English, the rest in French. */
export const fr: Translation = {
  ...aar,
  ...app,
  ...auth,
  ...board,
  ...charts,
  ...chat,
  ...diagnostics,
  ...fx,
  ...game,
  ...hud,
  ...invites,
  ...lobby,
  ...match,
  ...pages,
  ...panels,
  ...profile,
  ...screen,
  ...settings,
  ...superSpectator,
  ...ui,
  ...site,
  ...commercial,
};
