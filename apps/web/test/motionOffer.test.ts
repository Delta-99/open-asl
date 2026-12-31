import { describe, expect, it } from 'vitest';
import type { Action, PieceId } from '@asl/engine';
import { DEV_FIXTURES, fixtureActions, newGame, scenarioById } from '@asl/content';
import { motionOffers } from '../src/game/motionOffer';

/*
 * ASLRB D14.211: a platoon's AFV make one Motion attempt together, one dr with +n drm (n its AFV), triggered by MF/MP spent
 * in the LOS of any one of them. The offer is one entry naming every member, with the drm and the platoon's dr to beat.
 */
describe('the platoon Motion attempt offer (D14.211)', () => {
  it('platoon-motion-near: one offer for the three T-34, +3, triggered by the squad seen by one member', () => {
    const fx = DEV_FIXTURES.find((f) => f.id === 'platoon-motion-near')!;
    const g = newGame(scenarioById(fx.scenarioId)!, 'motion-offer');
    let state = g.state;
    for (const a of fixtureActions(g.engine, g.state, fx.id)) state = g.engine.submit(state, a).state;
    const go = (a: Record<string, unknown>) => {
      const d = g.engine.currentDecision(state)!;
      const full = { ...a, side: d.owner, decisionId: d.id } as unknown as Action;
      expect(g.engine.validate(state, full)).toBeNull();
      state = g.engine.submit(state, full).state;
    };
    const squad = Object.values(state.pieces).find((p) => p.defId === 'ge.467' && p.loc.kind === 'hex' && p.loc.hex === 'uN8')!;
    go({ type: 'move.start', units: [squad.id] });
    go({ type: 'move.step', to: 'uO9' });
    expect(g.engine.currentDecision(state)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const legal = g.engine.legalActions(state, 'ru').filter((a) => a.type === 'defMotion').map((a) => a['vehicle'] as PieceId);
    expect(legal).toHaveLength(3);
    const offers = motionOffers(g.engine.env(state), legal);
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ drm: 3 });
    expect(offers[0]!.mp).toBeGreaterThanOrEqual(1);
    expect(offers[0]!.label.split(', ')).toHaveLength(3);
    expect(offers[0]!.hint).toMatch(/One attempt for the whole platoon \(ASLRB D14\.211\): dr \+3 ≤/);
    // dr +3 against so few MP: no dr can succeed, and the hint says so rather than "a dr ≤ -2".
    if (offers[0]!.mp - 3 < 1) expect(offers[0]!.hint).toMatch(/no dr can succeed now/);
    expect(offers[0]!.hint).not.toMatch(/dr ≤ -/);
  });
});
