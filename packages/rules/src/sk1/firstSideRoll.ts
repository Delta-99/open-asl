import type { Ctx, RuleModule, SideId } from '@asl/engine';
import { FIRST_SIDE_EXT, statics } from '../common/pieces';

/*
 * "Roll Die to Determine Who Moves First" (a scenario card's Turn Record Chart, `ScenarioDef.firstSideRoll`). The roll
 * follows the card's set-up, so each side sets up without knowing who moves first; it comes before the pre-game steps that
 * depend on who is ATTACKER (the Sniper counters, DEFENDER first, ASLRB A14.2). One dr, seen by both players: 1-3 the
 * card's first-listed side moves first, 4-6 the other. The side is kept in `FIRST_SIDE_EXT`, which `statics()` reads as the
 * scenario's `firstSide` from then on.
 *
 * The module wraps the start of play (`sk1.scenario.begin`) and is installed after every other module, so its wrapper is
 * the outermost one and runs first.
 */

export const FIRST_SIDE_EVENT = 'sk1.firstSide';
export interface FirstSideEvent {
  dr: number;
  side: SideId;
}

/** The side a first-side dr gives: 1-3 the card's first-listed side, 4-6 the other. */
export const firstSideOfDr = (sides: SideId[], dr: number): SideId => sides[dr <= 3 ? 0 : 1] ?? sides[0]!;

export const firstSideRollModule: RuleModule = {
  id: 'sk1.firstSideRoll',
  ref: 'Scenario card: Roll Die to Determine Who Moves First; ASLRB A14.2',
  summary: 'Who moves first is rolled as the set-up ends.',
  requires: ['sk1.scenario'],
  install(r) {
    r.event<FirstSideEvent>({
      type: FIRST_SIDE_EVENT,
      apply(d, p) {
        d.ext[FIRST_SIDE_EXT] = p.side;
      },
    });
    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
      const sc = statics(ctx).scenario;
      if (sc.firstSideRoll && ctx.state.ext[FIRST_SIDE_EXT] === undefined) {
        const dr = ctx.roll('Who moves first (1-3: ' + (sc.sides[0]?.name ?? '') + '; 4-6: ' + (sc.sides[1]?.name ?? '') + ')', 1).dice[0]!;
        ctx.emit(FIRST_SIDE_EVENT, { dr, side: firstSideOfDr(sc.sides.map((s) => s.side), dr) } satisfies FirstSideEvent);
      }
      next?.(ctx);
    });
  },
};
