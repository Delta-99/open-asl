import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslConcealmentModules, aslCoreModules, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * A rout's destination (ASLRB A10.51) where a Known enemy unit lies beneath the top counter of a stack the router's owner
 * may not inspect (A12.16: out of the LOS of all his Good Order ground units). The broken German 4-6-7 in zK5 must rout
 * (A10.5: ADJACENT to the Russian 4-4-7 in zK4). Two woods hexes are 3 MF away: zI6, toward the Russian stack in zG6, and
 * zM6, away from it. The stack's top counter is an unarmed half-squad; beneath it a 4-4-7, armed and Known, so zI6 is a
 * rout toward a Known armed enemy unit and zM6 is the only destination: the rules take it without a designation. The
 * German's view shows the half-squad and a stand-in for the counters beneath, so there both woods are destinations and he
 * is asked to designate one. His choice of zI6 is refused as a verification; his choice of zM6 is accepted (designating
 * the one legal destination is still designating it), and his rout then goes on from his view.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
/** Brush all round, so no step of the rout is in Open Ground (A10.5, A10.53) and it is never interdicted. */
const BRUSH = Object.fromEntries([...'HIJKLMN'].flatMap((c) => [3, 4, 5, 6, 7, 8].map((r) => [`z${c}${r}`, { terrain: 'brush' }])));
const bed = (beneath: boolean) => {
  const g = makeEngine({
    board: 'z',
    scenario: { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
    modules: ASL,
    startPhase: 'RtPh',
    terrain: { ...BRUSH, zI6: { terrain: 'woods' }, zM6: { terrain: 'woods' } },
    pieces: [
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { broken: true, dm: true } },
      { id: 'e1', def: 'ru.447', side: 'ru', hex: 'zK4', tags: { pinned: true } },
      { id: 'top', def: 'x.unarmedh', side: 'ru', hex: 'zG6', tags: { onTop: 1 } },
      ...(beneath ? [{ id: 's1', def: 'ru.447', side: 'ru', hex: 'zG6' } as PieceSpec] : []),
    ],
    seed: 'designate',
  });
  let s = g.state;
  while (g.engine.currentDecision(s)?.kind === 'volBreak') s = act(g.engine, s, { type: 'rout.volBreakDone' }).state;
  return { engine: g.engine, state: s };
};
const routs = (acts: Action[]) => acts.filter((a) => a.type.startsWith('rout.')).map((a) => [a.type, (a as { to?: string }).to]);
const answer = (engine: Engine, s: GameState, a: { type: string; to?: string }) => engine.validate(s, { unit: 'g1', ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);

describe('ASLRB A10.51, A12.16: a rout designated from a view that hides an enemy unit beneath a top counter', () => {
  it('the rules take the lone destination without asking; the view asks, and its answers are refused or taken', () => {
    const { engine, state } = bed(true);
    expect(engine.currentDecision(state)).toMatchObject({ kind: 'phase', owner: 'ge' });
    expect(routs(engine.legalActions(state, 'ge'))).not.toContainEqual(['rout.designate', 'zM6']);
    const view = redactState(engine, state, 'ge');
    expect(view.pieces['s1']).toBeUndefined();
    expect(routs(engine.legalActions(view, 'ge'))).toEqual([['rout.designate', 'zI6'], ['rout.designate', 'zM6']]);
    // zI6 is refused by the whole position, a rout toward the Known 4-4-7 (A10.51); the refusal verifies it without naming
    // the unit beneath the top counter (A12.16).
    expect(answer(engine, state, { type: 'rout.designate', to: 'zI6' })).toMatch(/^Toward a Known armed enemy unit in G6 \(ASLRB A10\.51/);
    // zM6, the one destination, is accepted, and the view then offers the rout's steps, which the rules take.
    expect(answer(engine, state, { type: 'rout.designate', to: 'zM6' })).toBeNull();
    const s = act(engine, state, { type: 'rout.designate', unit: 'g1', to: 'zM6' }).state;
    const steps = engine.legalActions(redactState(engine, s, 'ge'), 'ge').filter((a) => a.type === 'rout.step');
    expect(steps.length).toBeGreaterThan(0);
    for (const a of steps) expect(engine.validate(s, a)).toBeNull();
  });

  it('twin without the unit beneath: the rules ask for the same designation the view does', () => {
    const { engine, state } = bed(false);
    expect(routs(engine.legalActions(state, 'ge'))).toEqual([['rout.designate', 'zI6'], ['rout.designate', 'zM6']]);
    expect(routs(engine.legalActions(redactState(engine, state, 'ge'), 'ge'))).toEqual([['rout.designate', 'zI6'], ['rout.designate', 'zM6']]);
  });

  it('across turns: the German designates zM6 from his view, routs there, and next Player Turn the Russians move and fire', () => {
    const { engine, state } = bed(true);
    let s = act(engine, state, { type: 'rout.designate', unit: 'g1', to: 'zM6' }).state;
    for (let i = 0; i < 10 && s.phase === 'RtPh' && s.pieces['g1']?.loc.kind === 'hex' && (s.pieces['g1']!.loc as { hex: string }).hex !== 'zM6'; i++) {
      const step = engine.legalActions(redactState(engine, s, 'ge'), 'ge').find((a) => a.type === 'rout.step' && !(a as { lowCrawl?: boolean }).lowCrawl);
      if (!step) break;
      s = engine.submit(s, step).state;
    }
    expect(s.pieces['g1']!.loc).toMatchObject({ kind: 'hex', hex: 'zM6' });
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s).toMatchObject({ attacker: 'ru', phase: 'MPh' });
    expect(s.ext['sk1.rout']).toBeFalsy();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start')).toBe(true);
    s = playTo(engine, s, 'ru', 'AFPh');
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'fire')).toBe(true);
  });
});
