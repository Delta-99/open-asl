import { ALL_SCENARIOS, applyBalance, applyCampaign, optionOff, optionalRulesOf, scenarioById, sk1Ruleset, type MatchCampaign } from '@asl/content';
import type { MatchCampaignDoc, MatchDoc } from '@asl/platform';
import type { ScenarioDef } from '@asl/rules';

export const SCENARIOS: ScenarioDef[] = ALL_SCENARIOS;
export { scenarioById };

/** The scenario a match is played with: the base scenario with its balance options applied, and a season battle's refit. */
export function matchScenario(scenarioId: string, balance: string[], campaign?: MatchCampaignDoc | null): ScenarioDef | null {
  const base = scenarioById(scenarioId);
  return base ? applyCampaign(applyBalance(base, balance), campaign as MatchCampaign | null | undefined) : null;
}

const hashCache = new Map<string, string>();
/** The current ruleset's version hash for a scenario and balance, as the server computes it. */
function currentVersionHash(scenarioId: string, balance: string[], campaign?: MatchCampaignDoc): string | null {
  const key = `${scenarioId}|${[...balance].sort().join(',')}|${campaign ? JSON.stringify(campaign) : ''}`;
  let h = hashCache.get(key);
  if (h === undefined) {
    const sc = matchScenario(scenarioId, balance, campaign);
    if (!sc) return null;
    h = sk1Ruleset(sc).versionHash;
    hashCache.set(key, h);
  }
  return h;
}

/**
 * Whether a match was recorded under rules that have since changed, so its recording can no
 * longer be replayed: it can only be ended (`leaveMatch` with `reason: 'ruleset'`), for nothing.
 */
export function matchOutdated(match: Pick<MatchDoc, 'scenarioId' | 'balance' | 'rulesetVersionHash' | 'status' | 'campaign' | 'recording'>): boolean {
  if (match.recording || match.status !== 'active') return false;
  const h = currentVersionHash(match.scenarioId, match.balance, match.campaign);
  return h !== null && h !== match.rulesetVersionHash;
}

/**
 * The optional rules a match's card prints and whether its creator left them in (ASLRB A.4), for the lobby and the
 * table: "Battlefield Integrity (A16) on". Null for a card with none.
 */
export function optionalRulesNote(scenarioId: string, balance: string[]): string | null {
  const base = scenarioById(scenarioId);
  const rules = base ? optionalRulesOf(base) : [];
  if (!rules.length) return null;
  return rules.map((o) => `${o.label} (${o.ref.split(',')[0]}) ${balance.includes(optionOff(o.id)) ? 'off' : 'on'}`).join(' · ');
}

/** A saved battle keeps its original scenario and refit across content changes. */
export function scenarioForMatch(match: MatchDoc): ScenarioDef | null {
  return match.recording ? JSON.parse(match.recording.scenarioJson) as ScenarioDef : matchScenario(match.scenarioId, match.balance, match.campaign);
}
