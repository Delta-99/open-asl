/*
 * The English catalog: the source of every other language, and their fallback. One file per area of the app, and every
 * key starts with its area's name and a dot, so that no two files can give the same key.
 */
import type { Catalog } from '..';
import { aar } from './aar';
import { app } from './app';
import { auth } from './auth';
import { aslA } from './aslA';
import { aslB } from './aslB';
import { aslC } from './aslC';
import { aslCharts } from './aslCharts';
import { aslD } from './aslD';
import { aslE } from './aslE';
import { aslK } from './aslK';
import { aslN } from './aslN';
import { aslS } from './aslS';
import { commercial, commercialAreas } from './commercial';
import { board } from './board';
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

/** Each area's catalog, by its name (the prefix of its keys). */
export const areas: Readonly<Record<string, Catalog>> = {
  aar,
  app,
  aslA,
  aslB,
  aslC,
  aslCharts,
  aslD,
  aslE,
  aslK,
  aslN,
  aslS,
  auth,
  board,
  charts,
  chat,
  diagnostics,
  fx,
  game,
  hud,
  invites,
  lobby,
  match,
  pages,
  panels,
  profile,
  screen,
  settings,
  site,
  superSpectator,
  ui,
  ...commercialAreas,
};

export const en = {
  ...aar,
  ...app,
  ...aslA,
  ...aslB,
  ...aslC,
  ...aslCharts,
  ...aslD,
  ...aslE,
  ...aslK,
  ...aslN,
  ...aslS,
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
