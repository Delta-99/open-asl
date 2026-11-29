import { describe, expect, it } from 'vitest';
import type { GameState, PieceId } from '@asl/engine';
import { buildAttack, entryHexside, heightAdvantageHex, interdicted, playerTurnLeftovers, shotContext, sk2CoreModules, type FireDeclaration } from '../src';
import { GE_VS_BR, act, makeEngine } from './fixtures';

const extra = [...sk2CoreModules];
/** A level-1 hill around yM5 on the fixture grid: M4, M5, M6, N5, N6 are up; everything else is at ground level. */
const HILL = { yM4: { terrain: 'open', elevation: 1 }, yM5: { terrain: 'open', elevation: 1 }, yM6: { terrain: 'open', elevation: 1 }, yN5: { terrain: 'open', elevation: 1 }, yN6: { terrain: 'open', elevation: 1 } };

describe('Hills (SK4 1.1.1, 3.2.1)', () => {
  it('doubles the cost of terrain entered across a Crest Line uphill, not downhill', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      extra,
      terrain: { ...HILL, yN5: { terrain: 'woods', elevation: 1 } },
      startPhase: 'MPh',
      pieces: [{ id: 'e1', def: 'ge.467', side: 'ge', hex: 'yL5' }],
    });
    const env = engine.env(state);
    const cost = (from: string, to: string) => env.query('move.cost', { unit: 'e1' as PieceId, from, to, viaRoad: false }, 1);
    expect(cost('yL5', 'yM5')).toBe(2);
    expect(cost('yM5', 'yN5')).toBe(2);
    expect(cost('yL5', 'yK5')).toBe(1);
    expect(cost('yM5', 'yL5')).toBe(1);
    expect(cost('yM4', 'yN5')).toBe(2);
    expect(env.explain('move.cost', { unit: 'e1' as PieceId, from: 'yL5', to: 'yM5', viaRoad: false }, 1).trace.some((t) => t.id === 'sk2.move.crest' && !t.suppressedBy)).toBe(true);
  });

  it('a hill between two ground-level units blocks their LOS; two hill units see across the valley over ground-level woods', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      extra,
      terrain: { ...HILL, yP5: { terrain: 'open', elevation: 1 }, yO5: { terrain: 'woods' } },
      pieces: [{ id: 'e1', def: 'ge.467', side: 'ge', hex: 'yK5' }],
    });
    const env = engine.env(state);
    const los = (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] });
    expect(los('yL5', 'yO5').clear).toBe(false);
    expect(los('yL5', 'yO5').blockedBy).toMatch(/Crest Line/);
    // N5 and P5 are both at level 1 with the ground-level woods of O5 between them.
    expect(los('yN5', 'yP5')).toMatchObject({ clear: true, hindrance: 0 });
    // From the plateau's interior (N5, behind M5) down to K5 the LOS crosses a second Crest Line.
    expect(los('yN5', 'yK5').clear).toBe(false);
    // From its edge (M5, whose western neighbours are at ground level) the LOS leaves through the Crest Line.
    expect(los('yM5', 'yK5').clear).toBe(true);
  });

  it('between elevations the LOS sees over grain and brush but is blocked by orchards in season (+1 out of season)', () => {
    const mk = (month: number) =>
      makeEngine({
        scenario: { ...GE_VS_BR, month },
        extra,
        terrain: { ...HILL, yL5: { terrain: 'grain' }, yL4: { terrain: 'brush' }, yL6: { terrain: 'orchard' } },
        pieces: [{ id: 'e1', def: 'ge.467', side: 'ge', hex: 'yK5' }],
      });
    const summer = mk(7);
    const env = summer.engine.env(summer.state);
    const los = (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] });
    expect(los('yM5', 'yK5')).toMatchObject({ clear: true, hindrance: 0 });
    expect(los('yM4', 'yK4')).toMatchObject({ clear: true, hindrance: 0 });
    expect(los('yM6', 'yK6').clear).toBe(false);
    expect(los('yM6', 'yK6').blockedBy).toMatch(/Orchard/);
    // The same grain hex still hinders two ground-level units.
    expect(los('yK5', 'yN5').hindrance).toBe(0);
    expect(los('yK5', 'yM5').hindrance).toBe(0);
    const winter = mk(1);
    const wenv = winter.engine.env(winter.state);
    expect(wenv.query('los.trace', { from: 'yM6', to: 'yK6' }, { clear: true, hindrance: 0, parts: [] })).toMatchObject({ clear: true, hindrance: 1 });
  });

  it('between elevations the LOS sees over kunai, which is treated as brush (SK4 8.2, 1.1.1), but a hut still hinders +1 (SK4 8.2: a one-level +1 Hindrance like an out-of-season orchard)', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      extra,
      terrain: { ...HILL, yL5: { terrain: 'kunai' }, yL4: { terrain: 'kunai' }, yL6: { terrain: 'hut' } },
      pieces: [{ id: 'e1', def: 'ge.467', side: 'ge', hex: 'yK5' }],
    });
    const env = engine.env(state);
    const los = (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] });
    // Range 3: M5-J5 crosses L5 and K5, M4-J4 crosses L4 and K4, M6-J6 crosses L6 and K6 (K is open).
    for (const [a, b] of [['yM5', 'yJ5'], ['yJ5', 'yM5'], ['yM4', 'yJ4'], ['yJ4', 'yM4']] as const) expect(los(a, b), `${a}-${b}`).toMatchObject({ clear: true, hindrance: 0 });
    // A hut is never a LOS obstacle; between elevations it is still +1.
    expect(los('yM6', 'yJ6')).toMatchObject({ clear: true, hindrance: 1 });
    expect(los('yM6', 'yJ6').parts.map((p) => p.terrain)).toEqual(['hut']);
    // Kunai still hinders a LOS between two ground-level hexes: K5-H5 crosses J5 and I5.
    const ground = makeEngine({ scenario: GE_VS_BR, extra, terrain: { yJ5: { terrain: 'kunai' } }, pieces: [{ id: 'e1', def: 'ge.467', side: 'ge', hex: 'yK5' }] });
    expect(ground.engine.env(ground.state).query('los.trace', { from: 'yK5', to: 'yH5' }, { clear: true, hindrance: 0, parts: [] })).toMatchObject({ clear: true, hindrance: 1 });
  });

  it('a Gun on a hill fires To Hit across ground-level kunai without the +1 LOS Hindrance, and one below fires up at it the same way (SK4 8.2, 1.1.1, case 18)', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      extra,
      terrain: { ...HILL, yL5: { terrain: 'kunai' }, yL4: { terrain: 'kunai' }, yI5: { terrain: 'kunai' } },
      startPhase: 'PFPh',
      pieces: [
        { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'yJ5' },
        { id: 'g1', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 1 } },
        { id: 'c2', def: 'ge.228c', side: 'ge', hex: 'yM4' },
        { id: 'g2', def: 'ge.AT75L', side: 'ge', heldBy: 'c2', tags: { ca: 4 } },
        { id: 'b1', def: 'br.457', side: 'br', hex: 'yM5' },
        { id: 'b2', def: 'br.457', side: 'br', hex: 'yJ4' },
        { id: 'b3', def: 'br.457', side: 'br', hex: 'yG5' },
      ],
    });
    const env = engine.env(state);
    const th = (weapon: string, target: string) => env.explain('ordnance.thDrm', shotContext(env, { weapon, target, targetType: 'ITT' }, 'prep', 'ge'), 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id);
    // J5-M5 crosses K5 and the L5 kunai; M4-J4 crosses the L4 kunai and K4; J5-G5 crosses the I5 kunai and H5.
    expect(shotContext(env, { weapon: 'g1', target: 'yM5', targetType: 'ITT' }, 'prep', 'ge').hindrance).toBe(0);
    expect(th('g1', 'yM5')).not.toContain('sk2.th.hindrance');
    expect(shotContext(env, { weapon: 'g2', target: 'yJ4', targetType: 'ITT' }, 'prep', 'ge').hindrance).toBe(0);
    expect(th('g2', 'yJ4')).not.toContain('sk2.th.hindrance');
    // Between two ground-level hexes the kunai is +1.
    expect(shotContext(env, { weapon: 'g1', target: 'yG5', targetType: 'ITT' }, 'prep', 'ge').hindrance).toBe(1);
    expect(th('g1', 'yG5')).toContain('sk2.th.hindrance');
  });

  it('a Gun on a hill Prep Fires across ground-level kunai with no Hindrance DRM, and does so again in its next Player Turn', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      extra,
      terrain: { ...HILL, yL4: { terrain: 'kunai' } },
      startPhase: 'PFPh',
      // Every die a 5: no malfunction, and the target lives to be fired on again.
      dice: Array(200).fill(5),
      pieces: [
        { id: 'c2', def: 'ge.228c', side: 'ge', hex: 'yM4' },
        { id: 'g2', def: 'ge.AT75L', side: 'ge', heldBy: 'c2', tags: { ca: 4 } },
        { id: 'b2', def: 'br.457', side: 'br', hex: 'yJ4' },
      ],
    });
    const shoot = (s: GameState) => {
      const t = act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'g2', target: 'yJ4', targetType: 'ITT' } });
      const shot = t.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { explain: { id: string }[] };
      expect(shot.explain.map((x) => x.id)).not.toContain('sk2.th.hindrance');
      return t.state;
    };
    const advanceTo = (s0: GameState, phase: string, attacker: string) => {
      let s = s0;
      for (let i = 0; i < 400 && !(s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
        const d = engine.currentDecision(s)!;
        const legal = engine.legalActions(s, d.owner);
        s = act(engine, s, legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!).state;
      }
      return s;
    };
    let s = shoot(state);
    s = advanceTo(s, 'RPh', 'br');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = advanceTo(s, 'PFPh', 'ge');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['b2']!.loc).toEqual({ kind: 'hex', hex: 'yJ4' });
    shoot(s);
  });

  it('gives +1 Height Advantage TEM to units fired on from below, without FFMO, unless they crossed the Crest Line toward the firer', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      extra,
      terrain: { ...HILL, yM6: { terrain: 'woods', elevation: 1 } },
      startPhase: 'PFPh',
      pieces: [
        { id: 'e1', def: 'ge.467', side: 'ge', hex: 'yK5' },
        { id: 'b1', def: 'br.457', side: 'br', hex: 'yM5' },
        { id: 'b2', def: 'br.457', side: 'br', hex: 'yM6' },
      ],
    });
    const env = engine.env(state);
    const decl = (target: string): FireDeclaration => ({ units: ['e1'], sw: [], target });
    const prep = buildAttack(env, decl('yM5'), 'prep', 'ge');
    expect(env.explain('fire.unitDrm', { attack: prep, unit: 'b1' }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id)).toContain('sk2.drm.height-advantage');
    // Woods TEM is a positive TEM: no Height Advantage on top of it.
    const woods = buildAttack(env, decl('yM6'), 'prep', 'ge');
    expect(env.explain('fire.unitDrm', { attack: woods, unit: 'b2' }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id)).not.toContain('sk2.drm.height-advantage');
    // The thread from K5 enters M5 through its L5 hexside.
    expect(entryHexside(env, 'yM5', 'yK5')).toBe('yL5');
    // Moving in from L5, across the Crest Line the firer's LOS crosses: no Height Advantage, FFMO applies.
    const silhouetted = buildAttack(env, decl('yM5'), 'first', 'ge', ['b1'], { assault: false, viaRoadIntoWoodsRoad: false, from: 'yL5' });
    expect(heightAdvantageHex(env, 'yM5', ['yK5'], { from: 'yL5' })).toBe(false);
    expect(env.explain('fire.drm', { attack: silhouetted }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id)).toContain('sk1.drm.ffmo');
    // Moving in from M4 (already on the hill): Height Advantage, and no FFMO.
    const along = buildAttack(env, decl('yM5'), 'first', 'ge', ['b1'], { assault: false, viaRoadIntoWoodsRoad: false, from: 'yM4' });
    expect(env.explain('fire.unitDrm', { attack: along, unit: 'b1' }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id)).toContain('sk2.drm.height-advantage');
    const drm = env.explain('fire.drm', { attack: along }, 0).trace;
    expect(drm.find((t) => t.id === 'sk1.drm.ffmo')?.suppressedBy).toBe('sk2.drm.ffmo.height-advantage');
    expect(drm.some((t) => t.id === 'sk1.drm.ffnam' && !t.suppressedBy)).toBe(true);
  });

  it('applies to the To Hit DR of ordnance fired from below (ITT), and spares a routing unit Interdiction', () => {
    const { engine, state } = makeEngine({
      scenario: GE_VS_BR,
      extra,
      terrain: HILL,
      startPhase: 'PFPh',
      pieces: [
        { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'yK5' },
        { id: 'g1', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 1 } },
        { id: 'b1', def: 'br.457', side: 'br', hex: 'yM5', tags: { broken: true } },
      ],
    });
    const env = engine.env(state);
    const sc = shotContext(env, { weapon: 'g1', target: 'yM5', targetType: 'ITT' }, 'prep', 'ge');
    const th = env.explain('ordnance.thDrm', sc, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id);
    expect(th).toContain('sk2.th.heightAdvantage');
    // Routing uphill into M5 from M4 (along the hill): no Interdiction from the crew below.
    expect(interdicted(env, 'br', 'yM5', 'yM4')).toEqual([]);
    // Routing across the Crest Line through the hexside the crew's LOS crosses: interdicted as usual.
    expect(interdicted(env, 'br', 'yM5', 'yL5').map((p) => p.id)).toEqual(['c1']);
    // And at ground level, with no hill involved, a router is interdicted.
    expect(interdicted(env, 'br', 'yL5', 'yL4').map((p) => p.id)).toEqual(['c1']);
  });
});
