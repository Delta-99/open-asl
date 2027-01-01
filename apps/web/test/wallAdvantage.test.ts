import { describe, expect, it } from 'vitest';
import { act } from '../../../packages/rules/test/fixtures';
import { dc, game, ge, ru } from '../../../packages/rules/test/asl/dcSetBed';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { describeEvents } from '../src/game/describe';
import { waEntryText, waUnitsHere } from '../src/game/wallAdvantage';

/*
 * Who gets a Wall Advantage entry on the wheel (ASLRB B9.32): the side's units beside a wall hexside (here a roadblock in
 * uM5), never a Set DC counter, which is no unit (A23.7).
 */
describe('the Wall Advantage entries of a hex (ASLRB B9.32)', () => {
  it('a squad beside a roadblock gets one; the Set DC in its hex does not', () => {
    const g = game({ pieces: [ru('r1', 'uM5'), ru('r2', 'uA8', 'ru.458'), dc('d1', 'r2'), ge('g', 'uA1')], phase: 'MPh' });
    let s = act(g.engine, g.state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'roadblock', hex: 'uM5', hidden: false, hexside: 4 }] }).state;
    s = act(g.engine, s, { type: 'test.setDcPlace', owner: 'ru', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r2' }] }).state;
    const env = g.engine.env(s);
    const here = Object.values(s.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'uM5');
    expect(here.map((p) => p.id).sort()).toEqual(['d1', 'r1']);
    expect(waUnitsHere(env, here, 'ru').map((p) => p.id)).toEqual(['r1']);
  });
});

/*
 * A Drift is a hedge for Wall Advantage (ASLRB E3.752): on the TB33DW bed's `deep-snow-drift-wa` fixture the German 4-6-7 in
 * the building of xDD4 beside the CC4-DD4 Drift chooses WA at the end of the Russian RPh. Its entry names the Drift, and
 * the claim has its own log line.
 */
describe('Wall Advantage behind a Drift (ASLRB E3.752, B9.322)', () => {
  it('the entry names the Drift; the claim is logged; then the entry is the forfeit, naming the Drift', () => {
    const g = newGame(scenarioById('asl-testbed-deep-snow-wa')!, 'drift-wa');
    let s = g.state;
    for (const a of fixtureActions(g.engine, s, 'deep-snow-drift-wa')) s = g.engine.submit(s, a).state;
    const sq = Object.values(s.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.loc.hex === 'xDD4' && p.defId === 'ge.467')!;
    const claim = waEntryText(g.engine.env(s), sq, false);
    expect(claim.label).toMatch(/^Claim Wall Advantage behind the Drift \(/);
    expect(claim.hint).toMatch(/Drift is a hedge.*E3\.752/);
    const d = g.engine.currentDecision(s)!;
    const r = g.engine.submit(s, { type: 'wa.claim', unit: sq.id, side: d.owner, decisionId: d.id } as never);
    const lines = describeEvents(g.engine.env(r.state), r.events, 'ge').map((l) => l.text);
    expect(lines.some((l) => /4\S*-6-7 claims Wall Advantage \(B9\.322\)/.test(l)), lines.join('\n')).toBe(true);
    expect(waEntryText(g.engine.env(r.state), r.state.pieces[sq.id]!, true).label).toMatch(/^Forfeit Wall Advantage behind the Drift/);
  });
});
