import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { convoyOf } from '@asl/rules';
import { newGame, scenarioById } from '@asl/content';
import { platoonMoveEntries } from '../src/game/platoonMoveUi';
import { platoonEntries } from '../src/game/platoonUi';

/*
 * Convoys on the wheel (ASLRB E11.2, E11.7, E11.25, E11.251): TB35's German Convoy at the start of its Turn 1 MPh, offboard.
 * Its vehicles offer "Move Convoy by Impulses" and "Move the lead N vehicles"; "Leave the Convoy" is greyed with the E11.251
 * reason (no Known enemy in LOS), before the move and before each Impulse.
 */
const sc = () => {
  const s = scenarioById('asl-testbed-convoy')!;
  return { ...s, sides: s.sides.map(({ san: _san, ...side }) => side) };
};
function atMph(): { engine: Engine; s: GameState } {
  const g = newGame(sc(), 'convoy-ui');
  let s = g.state;
  for (let i = 0; i < 300 && !(s.phase === 'MPh' && s.attacker === 'ge'); i++) {
    const d = g.engine.currentDecision(s)!;
    const L = g.engine.legalActions(s, d.owner);
    const a = L.find((x) => x.type === 'setup.place' || x.type === 'setup.offboard') ?? L.find((x) => x.type === 'defPass') ?? L.find((x) => x.type === 'endPhase') ?? L[0]!;
    s = g.engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action).state;
  }
  return { engine: g.engine, s };
}
const check = (engine: Engine, s: GameState) => (a: Omit<Action, 'decisionId' | 'side'>) => engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);

describe('Convoy wheel entries (ASLRB E11)', () => {
  it('offers the whole Convoy or its lead vehicles; Leave the Convoy greyed with the E11.251 reason, before the move and before an Impulse', () => {
    const { engine, s } = atMph();
    const env = engine.env(s);
    const v = Object.values(s.pieces).find((p) => p.side === 'ge')!;
    const pl = convoyOf(env, v.id)!;
    const moves = platoonMoveEntries(env, v, 'ge', check(engine, s));
    expect(moves.map((e) => [e.label, e.disabled])).toEqual([
      ['Move Convoy by Impulses (5 vehicles)', null],
      ['Move the lead 2 vehicles of the Convoy', null],
      ['Move the lead 3 vehicles of the Convoy', null],
    ]);
    expect(moves[0]!.hint).toMatch(/E11\.2/);
    expect(moves[1]!.action).toMatchObject({ type: 'platoon.move', platoon: pl.id, members: [...pl.line!.slice(0, 2)].sort() });
    const leave = platoonEntries(env, v, 'ge', check(engine, s));
    expect(leave).toHaveLength(1);
    expect(leave[0]!.label).toBe('Leave the Convoy');
    expect(leave[0]!.disabled).toMatch(/E11\.251/);
    expect(leave[0]!.hint).toBe(leave[0]!.disabled);
    // Moving: the vehicle's leave entry before the next Impulse, greyed the same way.
    const t = engine.submit(s, { ...moves[0]!.action, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action).state;
    const on = platoonMoveEntries(engine.env(t), t.pieces[v.id]!, 'ge', check(engine, t));
    const out = on.find((e) => e.action.type === 'convoy.leave')!;
    expect(out.label).toMatch(/^Leave the Convoy: move .+ on its own$/);
    expect(out.disabled).toMatch(/E11\.251/);
    expect(on.some((e) => e.action.type === 'platoon.act' && !e.disabled)).toBe(true);
  });

  it('"Take up" tells two vehicles of one model apart by their place in the Convoy (ASLRB E11.2, D14.31)', () => {
    const { engine, s } = atMph();
    const v = Object.values(s.pieces).find((p) => p.side === 'ge')!;
    const env0 = engine.env(s);
    const go = platoonMoveEntries(env0, v, 'ge', check(engine, s))[0]!;
    const t = engine.submit(s, { ...go.action, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action).state;
    const env = engine.env(t);
    const line = convoyOf(env, v.id)!.line!;
    const opels = line.filter((id) => t.pieces[id]!.defId === 'ge.opel');
    expect(opels).toHaveLength(2);
    const labels = opels.map((id) => platoonMoveEntries(env, t.pieces[id]!, 'ge', check(engine, t)).find((e) => e.action.type === 'platoon.act')!.label);
    expect(labels).toEqual([`Take up Opel 6700 #${line.indexOf(opels[0]!) + 1} (Impulse 1)`, `Take up Opel 6700 #${line.indexOf(opels[1]!) + 1} (Impulse 1)`]);
    // A model the Convoy has once keeps its plain name.
    const nag = line.find((id) => t.pieces[id]!.defId === 'ge.nag4500')!;
    expect(platoonMoveEntries(env, t.pieces[nag]!, 'ge', check(engine, t)).find((e) => e.action.type === 'platoon.act')!.label).toBe('Take up NAG 4500 (Impulse 1)');
  });
});
