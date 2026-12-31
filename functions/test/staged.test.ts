import { describe, expect, it } from 'vitest';
import { closedSession } from '../src/lib/sessions';
import { isSetupStep, stagedRefusal } from '../src/lib/staged';

describe('a scheduled game set up before its start', () => {
  it('takes a setup that leaves another to be made', () => {
    expect(stagedRefusal(true, true)).toBeNull();
  });
  it('holds the last setup for the start, so the game never begins early', () => {
    expect(stagedRefusal(true, false)).toMatch(/when the game starts/);
  });
  it('takes nothing but setups', () => {
    expect(stagedRefusal(false, false)).toMatch(/Only setups/);
  });
  it('knows a setup by the setup phase, on runtimes from before the setup clock class, or by that class', () => {
    expect(isSetupStep('setup', { deadlineClass: 'turn' })).toBe(true);
    expect(isSetupStep('RPh', { deadlineClass: 'setup' })).toBe(true);
    expect(isSetupStep('RPh', { deadlineClass: 'turn' })).toBe(false);
    expect(isSetupStep('setup', null)).toBe(false);
  });
});

describe('closing a scheduled session', () => {
  it('does not count setups made before the start as attendance', () => {
    expect(closedSession({ presentUids: ['a'] }, { actionCount: 1, stagedActions: 1, status: 'active' })).toBe('no-show');
    expect(closedSession({ presentUids: ['a'] }, { actionCount: 2, stagedActions: 1, status: 'active' })).toBe('played');
    expect(closedSession({ presentUids: ['a', 'b'] }, { actionCount: 1, stagedActions: 1, status: 'active' })).toBe('played');
  });
  it('counts a match never opened as not played', () => {
    expect(closedSession({ presentUids: ['a', 'b'] }, { actionCount: 1, status: 'staged' })).toBe('no-show');
  });
  it('is unchanged for a match made at the start', () => {
    expect(closedSession({ presentUids: ['a'] }, { actionCount: 3 })).toBe('played');
    expect(closedSession({ presentUids: ['a'] }, { actionCount: 0 })).toBe('no-show');
  });
});
