import { serviceCatalogue } from '@asl/content';
import {
  COMPUTER_OPPONENTS,
  applyAwardChanges,
  awardChanges,
  awardProgress,
  emptyServiceRecord,
  serviceAfter as scoreService,
  type AwardContext,
  type ServiceResult,
  type UserDoc,
} from '@asl/platform';

/** The scenarios the decorations count, with the sides the computer opponent plays. */
export const SERVICE_CATALOGUE = serviceCatalogue(COMPUTER_OPPONENTS);

/** A counted result applied to a player's decorations, against the scenarios in this build (see @asl/platform). */
export const serviceAfter = (user: Pick<UserDoc, 'service' | 'medals' | 'betaScenarios' | 'seasons'>, result: ServiceResult, at: unknown) =>
  scoreService(user, result, at, SERVICE_CATALOGUE);

/** The decorations after a change to the player's season facts alone (no new result on the service record). */
export function seasonDecorations(user: Pick<UserDoc, 'service' | 'medals' | 'betaScenarios' | 'seasons'>, at: unknown) {
  const ctx: AwardContext = { record: user.service ?? emptyServiceRecord(), catalogue: SERVICE_CATALOGUE, betaScenarios: user.betaScenarios ?? [], seasons: user.seasons ?? {} };
  const changes = awardChanges(user.medals, ctx);
  return { medals: applyAwardChanges(user.medals, changes, at), awardProgress: awardProgress(ctx), earned: changes };
}
