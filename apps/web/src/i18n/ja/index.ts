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
import { site } from './site';
import { superSpectator } from './superSpectator';
import { ui } from './ui';

/** The Japanese catalog: ASL's terms of art and abbreviations in English, as the rulebook and counters print them, the rest in Japanese. */
export const ja: Translation = {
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
  ...site,
  ...superSpectator,
  ...ui,
  ...commercial,
};
