import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { hiddenUnitsModule, japaneseModule, sk2CoreModules, sk3CoreModules, statics } from '../../src';
import { act, makeEngine } from '../fixtures';

/**
 * The Type 89 Heavy Grenade Launcher, the Japanese 50mm "knee mortar" (SK4 Japanese Ordnance Notes): HE fired at a
 * range of two hexes or less has ROF 1 for that shot and takes no Air Burst; WP only at 1–5 hexes, with ROF 1, Dispersed
 * even in the PFPh and no Air Burst; Smoke only at 3–10 hexes.
 */
const JA_VS_AM = {
  firstSide: 'ja',
  sides: [
    { side: 'am', name: 'U.S. Marine Corps', nationality: 'am', elr: 5 },
    { side: 'ja', name: 'Japanese', nationality: 'ja', elr: 3 },
  ],
};
const extra = [...sk2CoreModules, ...sk3CoreModules, hiddenUnitsModule, japaneseModule];
const ev = (events: { type: string; payload: unknown }[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

/** A Japanese 4-4-7 with the Type 89 in yK5; Marine squads where given, every one of them in woods. */
function game(targets: Record<string, string>, dice: number[] = []) {
  return makeEngine({
    scenario: JA_VS_AM,
    extra,
    startPhase: 'PFPh',
    terrain: Object.fromEntries(Object.values(targets).map((h) => [h, { terrain: 'woods' }])),
    dice,
    pieces: [
      { id: 'u', def: 'ja.447', side: 'ja', hex: 'yK5' },
      { id: 'm', def: 'ja.MTR', side: 'ja', heldBy: 'u' },
      ...Object.entries(targets).map(([id, hex]) => ({ id, def: 'am.768', side: 'am', hex })),
    ],
  });
}
const shot = (target: string, ammo?: string) => ({ type: 'fire.ordnance', shot: { weapon: 'm', target, targetType: 'ATT', ...(ammo ? { ammo } : {}) } });
const illegal = (engine: Engine, state: GameState, target: string, ammo: string) =>
  engine.env(state).query('ordnance.illegal', { shot: shot(target, ammo).shot as never, mode: 'prep', side: 'ja' }, null);
const range = (engine: Engine, state: GameState, to: string) => statics(engine.env(state)).map.distance('yK5', to);

describe('Type 89 knee mortar (SK4 Japanese Ordnance Notes)', () => {
  it('HE at range 1: ROF 1 for that shot and no Air Burst (the woods TEM applies)', () => {
    expect(range(game({}).engine, game({}).state, 'yL5')).toBe(1);
    // Colored 2 is within the printed ROF 2 but not the shot's ROF 1.
    const { engine, state } = game({ b1: 'yL5' }, [3, 2, 6, 6]);
    const t = act(engine, state, shot('yL5'));
    expect(ev(t.events, 'sk2.ordnance.shot')[0]).toMatchObject({ range: 1, outcome: 'hit' });
    expect(ev(t.events, 'sk2.ordnance.rof')[0]).toMatchObject({ rof: 1, kept: false, why: 'exceeded' });
    const attack = ev(t.events, 'sk1.fire.attack')[0]!;
    const labels = (attack['explain'] as { label?: string }[]).map((n) => n.label);
    expect(labels).not.toContain('-1 Air Burst (woods)');
    expect(attack['drm']).toBe(1);
    expect(t.state.pieces['m']!.tags['fire']).toBe('prep');
  });

  it('HE at range 2 keeps ROF on a colored 1; at range 3 the printed ROF 2 and the Air Burst return', () => {
    const near = game({ b1: 'yK3', b2: 'yN5' }, [3, 1, 6, 6, 3, 2, 6, 6]);
    expect(range(near.engine, near.state, 'yK3')).toBe(2);
    expect(range(near.engine, near.state, 'yN5')).toBe(3);
    let t = act(near.engine, near.state, shot('yK3'));
    expect(ev(t.events, 'sk2.ordnance.rof')[0]).toMatchObject({ rof: 1, kept: true });
    // Having kept ROF it fires again, now at range 3: ROF 2 (colored 2 kept) and the −1 Air Burst in woods.
    t = act(near.engine, t.state, shot('yN5'));
    expect(ev(t.events, 'sk2.ordnance.rof')[0]).toMatchObject({ rof: 2, kept: true });
    const attack = ev(t.events, 'sk1.fire.attack')[0]!;
    expect((attack['explain'] as { label?: string }[]).map((n) => n.label)).toContain('-1 Air Burst (woods)');
    expect(attack['drm']).toBe(-1);
  });

  it('WP only at 1–5 hexes, Smoke only at 3–10', () => {
    const { engine, state } = game({});
    const at = (n: number) => {
      const hex = ['yL5', 'yM5', 'yN5', 'yO5', 'yP5', 'yQ5', 'yR5', 'yS5', 'yT5', 'yU5', 'yV5'][n - 1]!;
      expect(range(engine, state, hex)).toBe(n);
      return hex;
    };
    expect(illegal(engine, state, at(5), 'WP')).toBeNull();
    expect(illegal(engine, state, at(6), 'WP')).toMatch(/WP only at 1–5 hexes/);
    expect(illegal(engine, state, at(2), 'SMOKE')).toMatch(/Smoke only at 3–10 hexes/);
    expect(illegal(engine, state, at(3), 'SMOKE')).toBeNull();
    expect(illegal(engine, state, at(10), 'SMOKE')).toBeNull();
    expect(illegal(engine, state, at(11), 'SMOKE')).toMatch(/Smoke only at 3–10 hexes/);
    // HE has no such limit within the counter's range.
    expect(illegal(engine, state, at(11), 'HE')).toBeNull();
  });

  it('WP: ROF 1, Dispersed even in the PFPh, no Air Burst (the woods TEM eases the NMC)', () => {
    // WP depletion dr 1 (it has WP), TH 3+1 hits, colored 1 kept at ROF 1; the NMC DR.
    const { engine, state } = game({ b1: 'yN5' }, [1, 3, 1, 4, 4]);
    const t = act(engine, state, shot('yN5', 'WP'));
    expect(ev(t.events, 'sk2.ordnance.shot')[0]).toMatchObject({ ammo: 'WP', outcome: 'hit' });
    expect(ev(t.events, 'sk2.ordnance.rof')[0]).toMatchObject({ rof: 1 });
    expect(ev(t.events, 'sk2.smoke.placed')[0]).toMatchObject({ kind: 'wp', dispersed: true });
    expect(ev(t.events, 'sk2.ordnance.wp')[0]).toMatchObject({ airBurst: false, mod: -1 });
  });
});
