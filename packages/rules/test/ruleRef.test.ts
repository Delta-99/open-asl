import { describe, expect, it } from 'vitest';
import type { Piece } from '@asl/engine';
import { ruleRef } from '../src/common/pieces';
import { dmInShelter } from '../src/sk1/rally';
import { caTurnedIllegal } from '../src/sk2/status';

/*
 * A refusal names the rule of the game being played: the Starter Kit's, or in a full ASL game the ASLRB's (DM, ASLRB
 * A10.62; Changing CA without fire, ASLRB C3.22). The Starter Kit text is unchanged.
 */
const env = (ruleset?: 'full-asl') => ({ statics: { scenario: { ...(ruleset ? { ruleset } : {}) } }, state: { turn: 2, attacker: 'german', phase: 'PFPh' } });

describe('ruleRef', () => {
  it('gives the Starter Kit rule in a Starter Kit game and the ASLRB rule in a full ASL game', () => {
    expect(ruleRef(env() as never, 'SK1 3.6', 'ASLRB A10.51')).toBe('SK1 3.6');
    expect(ruleRef(env('full-asl') as never, 'SK1 3.6', 'ASLRB A10.51')).toBe('ASLRB A10.51');
  });
  it('a DM refusal: SK1 3.1 g in the Starter Kit, ASLRB A10.62 in full ASL', () => {
    expect(dmInShelter(env() as never)).toBe('In woods or a building: its DM comes off at the end of the RPh (SK1 3.1 g)');
    expect(dmInShelter(env('full-asl') as never)).toBe('In woods or a building: its DM comes off at the end of the RPh (ASLRB A10.62)');
  });
  it('a Gun that turned its CA without firing: SK4 3.2.4 in the Starter Kit, ASLRB C3.22 in full ASL', () => {
    const gun = { id: 'g', tags: { caTurned: '2germanPFPh' } } as unknown as Piece;
    expect(caTurnedIllegal(env() as never, gun)).toBe('It turned its Covered Arc without firing, which ends its fire this phase (SK4 3.2.4, 3.3.2)');
    expect(caTurnedIllegal(env('full-asl') as never, gun)).toBe('It turned its Covered Arc without firing, which ends its fire this phase (ASLRB C3.22)');
  });
});
