import type { ScenarioDef } from '@asl/rules';

/** A deployment's season campaigns. This build has none. */
export interface SeasonDef {
  id: string;
  name: string;
  opens: string;
  closes: string;
}

/** What a season match stores of its refit. This build never makes one. */
export interface MatchCampaign {
  seasonId: string;
  runId: string;
  step: number;
  opsVersion: 1;
  ops: unknown[];
}

/** The scenario a match plays: unchanged, as this build has no season matches. */
export function applyCampaign(scenario: ScenarioDef, campaign: MatchCampaign | null | undefined): ScenarioDef {
  if (campaign) throw new Error('This build has no season campaigns');
  return scenario;
}
