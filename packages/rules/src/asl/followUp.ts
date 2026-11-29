import type { RuleModule } from '@asl/engine';

/*
 * The Defensive First Fire follow-up in full ASL (ASLRB A8.14, A4.61, A7.83, A8.1, A8.3).
 * - A unit broken while Assault Moving "is no longer using Assault Movement" (A4.61, A8.14): a follow-up attack on its
 *   Location takes FFNAM against it alone while a stackmate still Assault Moves (`sk1.drm.broken-assault`, shared with the
 *   Starter Kit, whose SK1 3.3.1 says it too).
 * - Shots not taken lapse (shared with the Starter Kit, SK1 3.3.1): at each expenditure a unit/weapon attacks the stack no
 *   more times than that expenditure's MF/MP, and never more than the Location's; full ASL counts both FRD with a minimum
 *   of one (A8.3: "FRD, but a minimum of once per hex"; `move.shotLimit` 'lapseFrd').
 */
export const aslFollowUpModule: RuleModule = {
  id: 'asl.followUp',
  ref: 'ASLRB A8.14, A4.61, A8.3',
  summary: 'Defensive First Fire follow-up: the MF/MP a firer may attack for are counted FRD, with a minimum of one.',
  requires: ['sk1.fire', 'sk1.movement'],
  install(r) {
    r.contribute({ id: 'asl.followUp.shotLimit', query: 'move.shotLimit', ref: 'ASLRB A8.3, A9.2', apply: () => 'lapseFrd' as const });
  },
};
