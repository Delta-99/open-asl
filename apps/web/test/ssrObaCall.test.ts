import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { LMA_SCENARIOS, newGame } from '@asl/content';
import { ssrObaCallItems } from '../src/fx/oba/obaWheel';
import type { WheelItem } from '../src/board/ActionWheel';

/* Off-board artillery a card gives the side (an SSR): at the start of its PFPh a leader observes the fire mission. */
describe('calling a card\'s off-board artillery on the wheel', () => {
  it('names each observing leader with his hex, so two of one kind can be told apart', () => {
    const sc = LMA_SCENARIOS.find((s) => s.ssr.some((r) => r.module === 'offboard-artillery'))!;
    const { engine, state: s0 } = newGame(sc, 'oba', { los: 'grid' });
    const side = (sc.ssr.find((r) => r.module === 'offboard-artillery')!.params as { side: string }).side;
    const enemy = sc.sides.find((s) => s.side !== side)!.side;
    const state: GameState = {
      ...s0,
      turn: 1,
      phase: 'PFPh',
      attacker: side,
      pieces: {
        a: { id: 'a', defId: `${side}.L92`, side, loc: { kind: 'hex', hex: 'zK2' }, tags: {} },
        b: { id: 'b', defId: `${side}.L92`, side, loc: { kind: 'hex', hex: 'zO2' }, tags: {} },
        e: { id: 'e', defId: `${enemy}.458`, side: enemy, loc: { kind: 'hex', hex: 'zM6' }, tags: {} },
      },
      decisions: [{ id: 'd1', kind: 'phase', owner: side, deadlineClass: 'turn' }],
    };
    const called: string[] = [];
    const items = ssrObaCallItems(engine.env(state), side, 'zM6', (o) => called.push(o));
    expect(items).toHaveLength(1);
    const g = items[0] as Extract<WheelItem, { kind: 'group' }>;
    expect(g.kind).toBe('group');
    const labels = g.children.map((c) => c.label);
    expect(labels).toEqual([expect.stringMatching(/9-2 leader in K2 observes$/), expect.stringMatching(/9-2 leader in O2 observes$/)]);
    (g.children[1] as Extract<WheelItem, { kind: 'action' }>).onSelect();
    expect(called).toEqual(['b']);
  });
});
