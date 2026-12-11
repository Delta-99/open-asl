import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { ASL_TESTBED_DEMOLITION_SCENARIO, newGame } from '@asl/content';
import { isFixedWeapon, piecesToPlace, setDcPlaceIllegal, setDcPool, swAssignmentIllegal, swHeldBy } from '@asl/rules';
import { liveSwAssignment, provisionalDetonator } from '../src/game/setDcSetup';

/*
 * The setup composer's Set DC (ASLRB A23.7, A23.72) on the Demolition test bed: a DC is Set before any unit is placed, its
 * detonator chosen after; once Set it is no SW of the setup, so Confirm setup sends no assignment for it.
 */

function toSetup(): { engine: Engine; s: GameState } {
  const g = newGame(ASL_TESTBED_DEMOLITION_SCENARIO, 'setdc-setup');
  let s = g.state;
  while (g.engine.currentDecision(s)!.kind !== 'setup') {
    const d = g.engine.currentDecision(s)!;
    s = g.engine.submit(s, g.engine.legalActions(s, d.owner)[0]!).state;
  }
  return { engine: g.engine, s };
}
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  const full = { ...a, side: d.owner, decisionId: d.id } as Action;
  return { why: engine.validate(s, full), next: () => engine.submit(s, full).state };
};

describe('Set DC in the setup composer (ASLRB A23.7)', () => {
  it('Set before any unit is placed: the Location checks with a stand-in detonator; an empty one is refused with a reason that names no blank unit', () => {
    const { engine, s } = toSetup();
    const env = engine.env(s);
    expect(Object.values(s.pieces).some((p) => p.side === 'ru' && p.loc.kind === 'hex' && !p.defId.endsWith('.DC'))).toBe(false);
    const [dc] = setDcPool(env, 'ru');
    const det = provisionalDetonator(env, 'ru', []);
    expect(det).not.toBeNull();
    expect(setDcPlaceIllegal(env, 'ru', [{ dc: dc!.id, loc: 'uO6', detonator: det! }])).toBeNull();
    const blank = setDcPlaceIllegal(env, 'ru', [{ dc: dc!.id, loc: 'uO6', detonator: '' }])!;
    expect(blank).toMatch(/^Choose the unit that detonates it/);
    // A unit already placed is the stand-in first.
    expect(provisionalDetonator(env, 'ru', ['x'])).toBe('x');
  });

  it('after "Set the DC", Confirm setup goes through: the Set DC leaves the SW assignments', () => {
    const { engine, s } = toSetup();
    const env = engine.env(s);
    const d = engine.currentDecision(s)!;
    const todo = piecesToPlace(env, d);
    // The composer's draft: each SW with the unit that holds it.
    const assign = Object.fromEntries(todo.flatMap((u) => swHeldBy(s, u.id).filter((w) => !isFixedWeapon(env, w)).map((w) => [w.id, u.id] as const)));
    const [dc] = setDcPool(env, 'ru');
    expect(assign[dc!.id]).toBeDefined();
    const placed = submit(engine, s, { type: 'dcSet.place', placements: [{ dc: dc!.id, loc: 'uO6', detonator: provisionalDetonator(env, 'ru', [])!, hidden: true }] });
    expect(placed.why).toBeNull();
    const s2 = placed.next();
    const env2 = engine.env(s2);
    const swTodo = piecesToPlace(env2, d).flatMap((u) => swHeldBy(s2, u.id)).filter((w) => !isFixedWeapon(env2, w));
    expect(swTodo.some((w) => w.id === dc!.id)).toBe(false);
    // The stale draft is refused as the app showed it; the live one is accepted.
    expect(swAssignmentIllegal(env2, 'ru', todo, assign)).toMatch(/is not a SW being set up/);
    const live = liveSwAssignment(assign, swTodo);
    expect(live[dc!.id]).toBeUndefined();
    const { side: _s, decisionId: _d, ...base } = engine.legalActions(s2, 'ru').find((a) => a.type === 'setup.place')!;
    const sw = (x: Record<string, string>) => ({ ...((base['sw'] as Record<string, string> | undefined) ?? {}), ...x });
    expect(submit(engine, s2, { ...base, sw: sw(assign) }).why).toMatch(/is not a SW being set up/);
    expect(submit(engine, s2, { ...base, sw: sw(live) }).why).toBeNull();
    // Unchanged when nothing went: the same object (no re-render loop).
    expect(liveSwAssignment(live, swTodo)).toBe(live);
  });
});
