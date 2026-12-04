import type { Medal } from '../medals';

/*
 * A deployment's season campaigns: their documents, decorations and wreaths. This build has none, so every type
 * here is empty and every list is.
 */

export type MatchCampaignDoc = never;
export type SeasonAwardFacts = never;
export type SeasonBattleScore = never;
export type SeasonMedalId = never;
export type WreathId = never;
export type WreathChoice = never;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface SeasonCallables {}

export const SEASON_MEDALS: Omit<Medal, 'precedence'>[] = [];
export const SEASON_RIBBONS: Record<string, string> = {};
export const WREATHS: never[] = [];
export const earnedWreaths = (_seasons: unknown): WreathId[] => [];
export const wornWreath = (_choice: unknown, _seasons: unknown): WreathId | null => null;
