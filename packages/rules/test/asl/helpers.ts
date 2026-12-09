import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { FP, redactState, type FireDeclaration, type FireMode, type ResolveFireFn } from '../../src';

/** Test-only action: resolve a fire declaration in a given mode (as in fire.test.ts). */
export const testFire: RuleModule = {
  id: 'test.fire',
  install(r) {
    r.action<Action & { decl: FireDeclaration; mode: FireMode }>({
      type: 'test.fire',
      decisionKinds: ['phase'],
      validate: (env, a) => env.query('fire.illegal', { decl: a.decl, mode: a.mode, side: a.side }, null),
      resolve(ctx: Ctx, a) {
        ctx.proc<ResolveFireFn>(FP.resolve)(ctx, a.decl, a.mode);
      },
    });
  },
};

/**
 * Full ASL: designate the rout destination (ASLRB A10.51) after which `step` is legal, when the rout asks for one; the
 * state unchanged when it does not (one legal destination, or the Starter Kit).
 */
export function designateFor(engine: Engine, state: GameState, unit: string, step: Record<string, unknown>, prefer?: string): GameState {
  const side = state.pieces[unit]!.side;
  const opts = engine.legalActions(state, side).filter((a) => a.type === 'rout.designate' && a['unit'] === unit);
  // The step's own Location first: a rout that may end there.
  const rank = (a: Action) => (a['to'] === prefer ? 2 : a['to'] === step['to'] ? 1 : 0);
  opts.sort((a, b) => rank(b) - rank(a));
  for (const o of opts) {
    const s = engine.submit(state, o).state;
    const d = engine.currentDecision(s);
    if (d && !engine.validate(s, { ...step, side, decisionId: d.id } as Action)) return s;
  }
  return state;
}

/**
 * A seat's view or event stream as the server's views hold them, for twin tests (A12.1 footnote 18): keys sorted (a stand-in
 * created in another order is the same stand-in), decision ids and a moving stack's number opaque (the views hash them),
 * the event count and the dice generator left out (the views renumber the one and never send the other).
 */
export const canon = (x: unknown) =>
  JSON.stringify(x, (k, v) =>
    (k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' ? 'd' : k === 'rng' || k === 'seq' ? undefined : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((key) => [key, (v as Record<string, unknown>)[key]])) : v,
  );
/** `viewer`'s snapshot of `s` (a side, or null for a spectator), canonical. */
export const seatView = (engine: Engine, s: GameState, viewer: string | null) => canon(redactState(engine, s, viewer));
/** `viewer`'s events of a transition from `before`, raw (every `view.patch` with its contents), canonical. */
export const seatStream = (engine: Engine, before: GameState, events: LoggedEvent[], viewer: string | null) =>
  canon(engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, events).map((e) => ({ type: e.type, payload: e.payload })));

/** Test-only action: the setup is done, so play begins (`sk1.scenario.begin`, as the last setup decision calls it). */
export const testBegin: RuleModule = {
  id: 'test.begin',
  install(r) {
    r.action<Action>({
      type: 'test.begin',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, _a, d) {
        ctx.popDecision(d.id);
        ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx);
      },
    });
  },
};

/**
 * Full ASL: decline every Sniper Check window the transition left open (ASLRB A14.4: the Check is the side attacked's
 * choice), for tests of other parts of a Sniper attack. The events returned are the action's and every answer's, in order.
 */
export function declineSniperChecks<T extends { state: GameState; events?: unknown[] }>(engine: Engine, t: T): T {
  let out = t;
  for (let guard = 0; guard < 20; guard++) {
    const d = engine.currentDecision(out.state);
    if (!d || d.kind !== 'asl.cz.window' || (d.data as { window?: string } | undefined)?.window !== 'sniperCheck') return out;
    const next = engine.submit(out.state, { type: 'cz.window', choice: { units: [] }, side: d.owner, decisionId: d.id } as Action);
    out = { ...out, ...next, events: [...(out.events ?? []), ...next.events] } as unknown as T;
  }
  throw new Error('Sniper Check windows did not run out');
}
