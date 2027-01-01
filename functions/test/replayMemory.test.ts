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

describe('scoring a finished game against the computer or at one screen replays it whole', () => {
  it('has a whole vCPU and the time of a long Full ASL recording (~2 min for 2,900 actions on one vCPU)', () => {
    const endpoint = (matches.completeHotseatMatch as unknown as { __endpoint: { availableMemoryMb?: number; timeoutSeconds?: number; cpu?: number } }).__endpoint;
    expect(endpoint.availableMemoryMb).toBe(1024);
    expect(endpoint.cpu).toBe(1);
    expect(endpoint.timeoutSeconds).toBe(540);
  });
});
