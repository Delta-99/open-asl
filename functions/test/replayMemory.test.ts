import { describe, expect, it } from 'vitest';
import * as online from '../src/online';
import * as matches from '../src/matches';
import { respondToInvite } from '../src/invites';
import { startScheduledGame } from '../src/lobbyListings';

// Each of these replays a recorded game or loads the runtime a new game is recorded with, on top of the bundle itself:
// past the 256 MiB default. They run with 512 MiB.
const replaying = {
  submitAction: online.submitAction,
  claimTimeout: online.claimTimeout,
  requestUndo: online.requestUndo,
  answerUndo: online.answerUndo,
  answerWindow: online.answerWindow,
  closeWindow: online.closeWindow,
  createMatch: matches.createMatch,
  joinOpenMatch: matches.joinOpenMatch,
  leaveMatch: matches.leaveMatch,
  respondToInvite,
  startScheduledGame,
};

describe('functions that replay or start a game have the memory for it', () => {
  for (const [name, fn] of Object.entries(replaying)) {
    it(name, () => {
      expect((fn as unknown as { __endpoint: { availableMemoryMb?: number } }).__endpoint.availableMemoryMb).toBe(512);
    });
  }
});
