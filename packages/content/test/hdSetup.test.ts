import { describe, expect, it } from 'vitest';
import { HD_ATTEMPT_EVENT, HD_CREST, HD_SETUP_DECISION, HD_SIDES_DECISION, playerTurnLeftovers } from '@asl/rules';
import { ASL_TESTBED_VEHICLES_SCENARIO, FixtureBuilder, TESTBED_FORTIFIED, newGame } from '../src';
import { withoutSnipers } from './snipers';

/*
 * The HD Maneuver Attempt during setup (ASLRB D4.221, D4.22 "-1 if attempted during setup"): after both sides have set up,
 * each side may make one attempt per AFV set up in a hill Crest-Line hex. The bed: the vehicles test bed on board u, the
 * Russian T-34 M41 set up in D5 on the hill's rim (four lower Crest Line hexsides).
 */
function bed(seed: string) {
  const g = newGame(withoutSnipers(ASL_TESTBED_VEHICLES_SCENARIO), seed);
  const f = new FixtureBuilder(g.engine, g.state);
  const t34 = Object.values(f.state.pieces).find((p) => p.defId === 'ru.T34M41')!.id;
  f.fortify(TESTBED_FORTIFIED);
  f.setup('ru', { [t34]: 'uD5' }, {}, { noCz: 'all' });
  for (let i = 0; i < 20 && f.engine.currentDecision(f.state)?.kind !== 'setup'; i++) f.pass();
  f.setup('ge', {}, {}, { noCz: 'all' });
  return { f, t34 };
}

describe('D4.221 HD Maneuver Attempt at setup', () => {
  it('the Russians are asked after both setups; the attempt takes -1; the owner picks the hexsides; then play begins', () => {
    const { f, t34 } = bed('hd-setup');
    for (let i = 0; i < 20 && f.engine.currentDecision(f.state)?.kind !== HD_SETUP_DECISION; i++) f.pass();
    const d = f.engine.currentDecision(f.state)!;
    expect(d).toMatchObject({ kind: HD_SETUP_DECISION, owner: 'ru' });
    expect(f.engine.legalActions(f.state, 'ru').map((a) => a.type).sort()).toEqual(['hdSetup.attempt', 'hdSetup.done']);
    f.engine.forceDice(1);
    const r = f.engine.submit(f.state, { type: 'hdSetup.attempt', vehicle: t34, side: 'ru', decisionId: d.id } as never);
    const ev = r.events.find((e) => e.type === HD_ATTEMPT_EVENT)!.payload as { drm: number; final: number; allowed: number; setup?: boolean };
    // +2 CT Russian, +1 BU, -1 at setup.
    expect(ev).toMatchObject({ drm: 2, final: 3, allowed: 1, setup: true });
    f.state = r.state;
    expect(f.engine.currentDecision(f.state)).toMatchObject({ kind: HD_SIDES_DECISION, owner: 'ru' });
    const pick = f.engine.legalActions(f.state, 'ru').find((a) => a.type === 'hd.sides')!;
    f.act(pick as never);
    expect(f.state.pieces[t34]!.tags[HD_CREST]).toBe(pick['sides']);
    // One attempt per AFV: no second one; then done.
    expect(f.engine.legalActions(f.state, 'ru').map((a) => a.type)).toEqual(['hdSetup.done']);
    f.act({ type: 'hdSetup.done' });
    expect(f.engine.currentDecision(f.state)?.kind).not.toBe(HD_SETUP_DECISION);
    // Into the first Player Turn and the next: the counter stays (the T-34 does not move); nothing of a Player Turn is left.
    for (let i = 0; i < 400 && !(f.state.turn === 2 && f.state.phase === 'RPh'); i++) f.pass();
    expect(f.state.pieces[t34]!.tags[HD_CREST]).toBe(pick['sides']);
    expect(playerTurnLeftovers(f.state)).toEqual([]);
  });

  it('declining: Done with no attempt; nothing recorded', () => {
    const { f, t34 } = bed('hd-setup-decline');
    for (let i = 0; i < 20 && f.engine.currentDecision(f.state)?.kind !== HD_SETUP_DECISION; i++) f.pass();
    f.act({ type: 'hdSetup.done' });
    expect(f.state.pieces[t34]!.tags[HD_CREST]).toBeUndefined();
    expect(f.engine.currentDecision(f.state)?.kind).not.toBe(HD_SETUP_DECISION);
  });
});
