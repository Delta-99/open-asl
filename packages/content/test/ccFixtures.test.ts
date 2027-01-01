import { describe, expect, it } from 'vitest';
import { announceOptions, aslCcState, ccStateOf, streetBuildings, withdrawDestinations } from '@asl/rules';
import { fixtureActions, newGame, scenarioById } from '../src';

/* The Close Combat test bed (TB11) and the vehicle test bed's Street Fighting fixtures (ASLRB A11.2, A11.16, A11.4, A11.8), built as the app builds them. */

const build = (scenarioId: string, id: string, seed = 'fixture-test') => {
  const g = newGame(scenarioById(scenarioId)!, seed);
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};
const unit = (s: ReturnType<typeof build>['s'], side: string, def: string, n = 1) => Object.values(s.pieces).filter((p) => p.side === side && p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;

describe('TB11 Close Combat fixtures', () => {
  it('TB11 is TB1 with an 8-1, the Stealthy 8-3-8 and the Lax 4-5-8s', () => {
    const { s } = build('asl-testbed-cc', 'cc-ambush');
    expect(s.pieces[unit(s, 'ge', 'ge.838')]!.tags['stealthy']).toBe(true);
    expect(s.pieces[unit(s, 'ru', 'ru.458', 1)]!.tags['lax']).toBe(true);
    expect(s.pieces[unit(s, 'ge', 'ge.467', 1)]!.tags['stealthy']).toBeUndefined();
    expect(s.phase).toBe('APh');
  }, 60_000);

  it('cc-withdraw: the K4 Melee, the German announcement first; the 8-1 may withdraw, the 4-6-7 covering', () => {
    const { engine, s } = build('asl-testbed-cc', 'cc-withdraw');
    expect(s.phase).toBe('CCPh');
    expect(s.hexMarkers['uP5']?.['melee']).toBe(true);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccAnnounce', owner: 'ge' });
    const opts = announceOptions(engine.env(s), 'ge');
    expect(opts.find((o) => o.unit === unit(s, 'ge', 'ge.L81'))).toMatchObject({ withdraw: null, status: 'stand' });
    // The 4-4-7 advanced in this Player Turn: not yet in the Melee (Q&A to A11.2).
    expect(opts.find((o) => o.unit === unit(s, 'ge', 'ge.447', 1))!.withdraw).toMatch(/Advanced into this CC this Player Turn/);
  }, 60_000);

  it('cc-broken-melee: the broken 4-4-7 is bound to Withdraw; the hidden German in Q4 is not Known, so Q4 is a destination', () => {
    const { engine, s } = build('asl-testbed-cc', 'cc-broken-melee');
    expect(s.phase).toBe('CCPh');
    expect(s.attacker).toBe('ru');
    const r = unit(s, 'ru', 'ru.447', 1);
    expect(s.pieces[r]!.tags['broken']).toBe(true);
    expect(aslCcState(engine.env(s))!.ann['uP3']!.forced).toEqual([r]);
    expect(ccStateOf(engine.env(s))!.hex).toBe('uP3');
    const hid = unit(s, 'ge', 'ge.447', 1);
    expect(s.pieces[hid]!.tags['hip']).toBe(true);
    expect(withdrawDestinations(engine.env(s), [r]).map((d) => d.to)).toContain('uQ4');
  }, 60_000);
});

describe('TB5 Street Fighting fixtures', () => {
  it('street-fight: the 4-6-7 in P5 may advance onto the T-34 in the P4 road, a Street Fighting hex', () => {
    const { engine, s } = build('asl-testbed-vehicles', 'street-fight');
    expect(s.phase).toBe('APh');
    expect(streetBuildings(engine.env(s), 'uP4')).toEqual(['uP3', 'uP5']);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'advance' && a['to'] === 'uP4' && (a['units'] as string[]).includes(unit(s, 'ge', 'ge.467', 3)))).toBe(true);
  }, 60_000);

  it('street-reaction: the PzKpfw IVF2 moving in Q4; stepping into P4 offers the Russian 4-4-7 in P5 a Street Fight', () => {
    const { engine, s } = build('asl-testbed-vehicles', 'street-reaction');
    expect(s.phase).toBe('MPh');
    const r = unit(s, 'ru', 'ru.447', 3);
    expect(s.pieces[r]!.loc).toMatchObject({ hex: 'uP5' });
    const d = engine.currentDecision(s)!;
    let t = engine.submit(s, { type: 'move.step', to: 'uP4', side: d.owner, decisionId: d.id }).state;
    // A concealment window the entry opens on its public condition (A12.41, A12.14) is answered with its standing order first.
    for (let i = 0; i < 8 && ['firstFire', 'asl.cz.window'].includes(engine.currentDecision(t)?.kind ?? '') && !engine.legalActions(t, 'ru').some((a) => a.type === 'reactionFire.street'); i++) {
      const dd = engine.currentDecision(t)!;
      const answer = dd.kind === 'asl.cz.window' ? { type: 'cz.window', choice: (dd.data as { fallback: unknown }).fallback } : { type: 'defPass' };
      t = engine.submit(t, { ...answer, side: dd.owner, decisionId: dd.id } as never).state;
    }
    expect(engine.legalActions(t, 'ru')).toContainEqual(expect.objectContaining({ type: 'reactionFire.street', unit: r }));
  }, 60_000);

  it('reaction-pair: the PzKpfw IVF2 enters P4; the 4-4-7 and the 9-1 there attack it together (SK4 3.3.4, 3.8; A11.5, D7.21)', () => {
    const { engine, s } = build('asl-testbed-vehicles', 'reaction-pair');
    expect(s.phase).toBe('MPh');
    const sq = unit(s, 'ru', 'ru.447', 3);
    const ldr = unit(s, 'ru', 'ru.L91');
    expect([s.pieces[sq]!.loc, s.pieces[ldr]!.loc]).toMatchObject([{ hex: 'uP4' }, { hex: 'uP4' }]);
    const d = engine.currentDecision(s)!;
    let t = engine.submit(s, { type: 'move.step', to: 'uP4', side: d.owner, decisionId: d.id }).state;
    for (let i = 0; i < 8 && ['firstFire', 'asl.cz.window'].includes(engine.currentDecision(t)?.kind ?? '') && !engine.legalActions(t, 'ru').some((a) => a.type === 'reactionFire'); i++) {
      const dd = engine.currentDecision(t)!;
      const answer = dd.kind === 'asl.cz.window' ? { type: 'cz.window', choice: (dd.data as { fallback: unknown }).fallback } : { type: 'defPass' };
      t = engine.submit(t, { ...answer, side: dd.owner, decisionId: dd.id } as never).state;
    }
    expect(engine.legalActions(t, 'ru')).toContainEqual(expect.objectContaining({ type: 'reactionFire', unit: sq, with: ldr }));
    const dd = engine.currentDecision(t)!;
    const r = engine.submit(t, { type: 'reactionFire', unit: sq, with: ldr, side: dd.owner, decisionId: dd.id } as never);
    const cc = r.events.find((e) => e.type === 'sk3.cc.vsVehicle')?.payload as { attackers: string[]; ccv: number } | undefined;
    // The squad's PAATC may pin it (then no attack); otherwise one attack by both at CCV 6.
    if (cc) {
      expect(cc).toMatchObject({ attackers: [sq, ldr], ccv: 6 });
      expect([r.state.pieces[sq]!.tags['fire'], r.state.pieces[ldr]!.tags['fire']]).toEqual(['first', 'first']);
    } else expect(r.state.pieces[sq]!.tags['pinned']).toBe(true);
  }, 60_000);
});
