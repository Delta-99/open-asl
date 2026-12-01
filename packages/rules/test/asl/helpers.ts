import type { Action, Ctx, Engine, GameState, RuleModule } from '@asl/engine';
import { FP, type FireDeclaration, type FireMode, type ResolveFireFn } from '../../src';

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
