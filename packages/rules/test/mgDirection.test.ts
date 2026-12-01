import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { simpleDeclarations, type FireDeclaration } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { GE_VS_BR, RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * SW MG fire beyond 16 hexes (SK1/SK4 4.1: "SW MG fire is limited to a 16 hex maximum range unless directed by a leader.
 * Such attacks at a range greater than 16 hexes are halved as Area Fire vs unbroken Infantry (in addition to the effects of
 * firing at long range)"; ASLRB A9.4 the same, a CMG and IFE excepted). yA5 to yR5 is 17 hexes of open ground.
 */

const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const illegal = (engine: Engine, s: GameState, decl: FireDeclaration, mode = 'prep', side = 'ge') => engine.env(s).query('fire.illegal', { decl, mode: mode as never, side }, null);

/** A German 4-6-7 with a MMG (5-12) in yA5, an 8-1 beside it when `leader`; a British 4-5-7 in yR5 (17 hexes). */
function far(extra: PieceSpec[] = [], dice: number[] = [], leader = true) {
  return makeEngine({
    scenario: GE_VS_BR,
    extra: sk2CoreModules,
    dice,
    pieces: [
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yA5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g1' },
      ...(leader ? [{ id: 'L', def: 'ge.L81', side: 'ge', hex: 'yA5' }] : []),
      { id: 'b1', def: 'br.457', side: 'br', hex: 'yR5' },
      ...extra,
    ],
  });
}

describe('SW MG fire beyond 16 hexes (SK1/SK4 4.1, ASLRB A9.4)', () => {
  it('undirected it is refused by the engine and never offered; at 16 hexes it fires', () => {
    const { engine, state } = far([{ id: 'b2', def: 'br.457', side: 'br', hex: 'yQ5' }], [], false);
    expect(illegal(engine, state, { units: [], sw: ['mmg'], target: 'yR5' })).toMatch(/beyond 16 hexes needs a leader directing it/);
    expect(illegal(engine, state, { units: [], sw: ['mmg'], target: 'yQ5' })).toBeNull();
    expect(simpleDeclarations(engine.env(state), 'ge', ['yR5'], 'prep').filter((d) => d.sw.includes('mmg'))).toEqual([]);
    expect(engine.legalActions(state, 'ge').some((a) => (a as { decl?: FireDeclaration }).decl?.target === 'yR5')).toBe(false);
    expect(() => act(engine, state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yR5' } })).toThrow(/16 hexes/);
  });

  it('a leader in another Location does not direct it; a leader firing the MG himself does not direct it', () => {
    const { engine, state } = far([{ id: 'L2', def: 'ge.L80', side: 'ge', hex: 'yA6' }], [], false);
    expect(illegal(engine, state, { units: [], sw: ['mmg'], target: 'yR5', directors: ['L2'] })).not.toBeNull();
    const lone = far([{ id: 'L3', def: 'ge.L80', side: 'ge', hex: 'yA5' }, { id: 'hmg', def: 'ge.MMG', side: 'ge', heldBy: 'L3' }], [], false);
    expect(illegal(lone.engine, lone.state, { units: [], sw: ['hmg'], target: 'yR5' })).toMatch(/16 hexes/);
  });

  it('directed, it is halved as Area Fire against unbroken Infantry on top of Long Range (5 x 1/2 x 1/2)', () => {
    const { engine, state } = far([], [3, 4]);
    expect(illegal(engine, state, { units: [], sw: ['mmg'], target: 'yR5', directors: ['L'] })).toBeNull();
    // Offered with the leader's direction only.
    const offered = simpleDeclarations(engine.env(state), 'ge', ['yR5'], 'prep').filter((d) => d.sw.includes('mmg'));
    expect(offered.length).toBeGreaterThan(0);
    expect(offered.every((d) => d.directors?.includes('L'))).toBe(true);
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yR5', directors: ['L'] } });
    const atk = ev(r, 'sk1.fire.attack')[0]!;
    expect(atk['fp']).toBe(2.5);
    expect(atk['mgLong']).toMatchObject({ targets: ['b1'], fp: 1.25, column: 1 });
    expect(JSON.stringify((atk['mgLong'] as { fpExplain: unknown }).fpExplain)).toMatch(/MG beyond 16 hexes vs Infantry/);
  });

  it('a broken unit is attacked at the Long Range FP alone (SK4 4.1 "vs unbroken Infantry")', () => {
    const { engine, state } = far([], [3, 4]);
    const s = { ...state, pieces: { ...state.pieces, b1: { ...state.pieces['b1']!, tags: { ...state.pieces['b1']!.tags, broken: true } } } };
    const r = act(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yR5', directors: ['L'] } });
    expect(ev(r, 'sk1.fire.attack')[0]!['mgLong']).toBeUndefined();
  });

  it('a vehicle MG (CMG) needs no leader beyond 16 hexes and is not halved as Area Fire (SK4 4.1 "SW MG"; A9.4 EXC)', () => {
    const t34 = (hex: string, tca: number): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: tca, ca: tca } });
    let found = false;
    for (let spine = 0; spine < 6 && !found; spine++) {
      const { engine, state } = makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules], startPhase: 'PFPh', dice: [3, 4], pieces: [t34('yA5', spine), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yU5' }] });
      if (illegal(engine, state, { units: [], sw: ['t34.cmg'], target: 'yU5' }, 'prep', 'ru') !== null) continue;
      found = true;
      const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['t34.cmg'], target: 'yU5' } });
      const atk = ev(r, 'sk1.fire.attack')[0]!;
      expect(atk['fp']).toBe(2);
      expect(atk['mgLong']).toBeUndefined();
    }
    expect(found).toBe(true);
  });
});
