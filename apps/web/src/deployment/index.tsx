import type { ReactNode } from 'react';
import type { HudToolsProps } from './types';
import type { PrivateSheet } from '../game/privateBoards';

export type { HudGame, HudToolsProps } from './types';

/** This build adds nothing to the in-game tool row. */
export function HudTools(_props: HudToolsProps) {
  return null;
}

/** This build has no boards beyond those in the app's assets. */
export const loadPrivateBoard = async (_board: string): Promise<PrivateSheet | null> => null;

/** This build adds no pages of its own. */
export const lobbyRoutes = (): ReactNode => null;
export const siteRoutes = (): ReactNode => null;

/** Nor anything to the Lobby's top bar, home page or notices. */
export function SeasonNavLink(_props: { ruleset: string }) {
  return null;
}
export function SeasonCard(_props: { ruleset: string }) {
  return null;
}
export function SeasonStrip(_props: { ruleset: string }) {
  return null;
}

/** A player's picture, as it is (this build has no wreaths to draw around it). */
export function WreathRing({ children }: { wreath: unknown; size: number; children: ReactNode }) {
  return <>{children}</>;
}

/** Nothing more in the profile editor. */
export function ProfileExtras() {
  return null;
}
