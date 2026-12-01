import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { mgAsOrdnance, type CounterDef } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules, vehicleMgDefs } from '../src/sk3';
import { GE_VS_BR, TABLES, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * A vehicle's MA MG at an AFV (SK4 4.1: "A non-vehicular MG (or vehicular MA MG) can attack an AFV as Ordnance (3.2.4) using
 * the AP TK Table after securing a hit on the VTT"; ASLRB D3.54: "A vehicular-mounted MG may not attempt a To Kill attack unless
 * it is the vehicle's MA"; D3.53: the AFPh halving of vehicular MG fire does not apply to the MA's To Kill DR). The British
 * Mark VIB light tank's MA is its CMG (10 FP); a T-34's CMG is not its MA.
 */

const MKVIB = { id: 'br.mkvib', nationality: 'br', name: 'Mark VIB', kind: 'vehicle', tracked: true, mp: 18, groundPressure: 'low', af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'ST', targetSize: 'small', mg: { cmg: 10 }, maMg: { mg: 'cmg', rof: 1 }, ceDrm: 2, crewMorale: 8, cvp: 0 } as unknown as CounterDef;
const counters = { [MKVIB.id]: MKVIB, ...Object.fromEntries(vehicleMgDefs(MKVIB as never).map((d) => [d.id, d])) } as Record<string, CounterDef>;
const tables = {
  toHit: ((def, tt, range) => (def.type === 'MG' ? (tt === 'VTT' && range >= 1 && range <= 12 ? { black: 10, ch: 0, red: 10, chRed: 0 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
  toKill: ((def, ammo, range) => (def.type === 'MG' ? (ammo === 'AP' ? 10 : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
};
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const ordIllegal = (engine: Engine, s: GameState, shot: Record<string, unknown>, mode = 'prep', side = 'br') => engine.env(s).query('ordnance.illegal', { shot: shot as never, mode: mode as never, side }, null);

function game(spine: number, dice: number[] = [], startPhase = 'PFPh', extra: PieceSpec[] = []) {
  return makeEngine({
    scenario: { ...GE_VS_BR, firstSide: 'br' },
    extra: [...sk2CoreModules, ...sk3CoreModules],
    counters,
    tables,
    startPhase,
    dice,
    pieces: [
      { id: 'mk', def: 'br.mkvib', side: 'br', hex: 'yK5', tags: { vca: spine, ca: spine } },
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yK8', tags: { vca: 0, ca: 0 } },
      ...extra,
    ],
  });
}
/** The hexspine whose arc covers yK8 from yK5. */
function facing(): number {
  for (let s = 0; s < 6; s++) {
    const { engine, state } = game(s);
    if (engine.env(state).query('fire.illegal', { decl: { units: [], sw: ['mk.cmg'], target: 'yK8' }, mode: 'prep', side: 'br' }, null) === null) return s;
  }
  throw new Error('no facing');
}

describe('A vehicular MA MG fires To Kill at an AFV (SK4 4.1, ASLRB D3.54, D3.53)', () => {
  it('the Mark VIB CMG (its MA) is ordnance at an AFV, the T-34 CMG never', () => {
    const s = facing();
    const { engine, state } = game(s);
    expect(mgAsOrdnance(engine.env(state), state.pieces['mk.cmg']!)).toMatchObject({ type: 'MG', maMg: true, maxRange: 12 });
    expect(ordIllegal(engine, state, { weapon: 'mk.cmg', target: 'yK8', targetType: 'VTT' })).toBeNull();
    expect(ordIllegal(engine, state, { weapon: 'mk.cmg', target: 'yK8', targetType: 'ITT' })).toMatch(/only at an AFV/);
    const ru = makeEngine({ scenario: { ...GE_VS_BR, firstSide: 'ge' }, extra: [...sk2CoreModules, ...sk3CoreModules], tables, startPhase: 'PFPh', pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ge', hex: 'yK5', tags: { vca: s, ca: s } }, { id: 'pz', def: 'ge.pzivf2', side: 'br', hex: 'yK8', tags: { vca: 0, ca: 0 } }] });
    expect(mgAsOrdnance(ru.engine.env(ru.state), ru.state.pieces['t34.cmg']!)).toBeNull();
    expect(ordIllegal(ru.engine, ru.state, { weapon: 't34.cmg', target: 'yK8', targetType: 'VTT' }, 'prep', 'ge')).not.toBeNull();
  });

  it('a hit then the AP To Kill: a kill wrecks the AFV; the MG is marked as fired', () => {
    // To Hit DR 2+3 = 5 (+1 BU = 6) ≤ 10 hits; To Kill DR 1+2 = 3 < 10 - 6 (front hull armor) kills.
    const { engine, state } = game(facing(), [2, 3, 1, 2]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'mk.cmg', target: 'yK8', targetType: 'VTT' } });
    expect(ev(r, 'sk2.ordnance.shot')[0]).toBeDefined();
    expect(r.state.pieces['pz']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['mk.cmg']!.tags['fire']).toBe('prep');
  });

  it('not beyond the MG\'s normal range; in the AFPh not halved, so still allowed (D3.53)', () => {
    const s = facing();
    const afph = game(s, [], 'AFPh');
    expect(ordIllegal(afph.engine, afph.state, { weapon: 'mk.cmg', target: 'yK8', targetType: 'VTT' }, 'advancing')).toBeNull();
  });
});
