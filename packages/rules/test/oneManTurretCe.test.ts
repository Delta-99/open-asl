import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import type { CounterDef } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { T3 } from '../src/sk3/status';
import { COUNTERS, RU_VS_GE, TABLES, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * "A 1MT AFV that has been Stunned is automatically Recalled and may not become CE for the remainder of its time onboard"
 * (SK4 7.10; ASLRB D1.322). Any other AFV with a Stun +1 counter may go CE again from its next Player Turn.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** A One Man Turret panzer with a thin front hull (AF 1), so a MG hit can Stun it. */
const counters = { 'ge.pz1mt': { ...(COUNTERS['ge.pzivf2'] as CounterDef & { af: object }), id: 'ge.pz1mt', turret: '1MT', af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 6, side: 4, rear: 4 } } } as CounterDef };
const tables = {
  toHit: ((def, tt, range) => (def.type === 'MG' ? (tt === 'VTT' ? { black: 10, ch: 0, red: 10, chRed: 0 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
  toKill: ((def, ammo, range) => (def.type === 'MG' ? (ammo === 'AP' ? 6 : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
};
const pz = (def: string, tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id: 'pz', def, side: 'ge', hex: 'yK8', tags: { vca: 0, ca: 0, ...tags } });
const ceCheck = (engine: Engine, s: GameState) => engine.validate(s, { type: 'vmove.ce', vehicle: 'pz', ce: true, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
const offered = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.ce' && a['vehicle'] === 'pz');
const mph = (def: string, tags: Record<string, string | number | boolean>) => makeEngine({ scenario: { ...RU_VS_GE, firstSide: 'ge' }, extra, startPhase: 'MPh', counters, pieces: [pz(def, tags), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }] });

describe('a One Man Turret AFV once Stunned never goes CE again (SK4 7.10; ASLRB D1.322)', () => {
  it('refuses the CE change, and the wheel is not offered it, with the Stun +1 counter on', () => {
    const { engine, state } = mph('ge.pz1mt', { [T3.stun]: 'plus1' });
    expect(ceCheck(engine, state)).toMatch(/One Man Turret.*may not become CE/);
    expect(offered(engine, state)).toBe(false);
  });

  it('an unstunned 1MT AFV, and any other AFV with a Stun +1 counter, may still go CE', () => {
    const fresh = mph('ge.pz1mt', {});
    expect(ceCheck(fresh.engine, fresh.state)).toBeNull();
    expect(offered(fresh.engine, fresh.state)).toBe(true);
    const other = mph('ge.pzivf2', { [T3.stun]: 'plus1' });
    expect(ceCheck(other.engine, other.state)).toBeNull();
    expect(offered(other.engine, other.state)).toBe(true);
  });

  it('Stunned by a MG hit in the Russian Player Turn, it stays Buttoned Up through the German Movement Phase that follows', () => {
    // MG To Hit 2+3 (hull); To Kill 2+3 = 5 = Final TK 6 − 1: a Stun, a STUN on a 1MT.
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, extra, startPhase: 'PFPh', dice: [2, 3, 2, 3], tables, counters, pieces: [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'yK5' }, { id: 'm', def: 'ru.MMG', side: 'ru', heldBy: 'q' }, pz('ge.pz1mt', { ce: true })] });
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'yK8', targetType: 'VTT' } } as never);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'stun', stunned: 'STUN' });
    let s = r.state;
    expect(s.pieces['pz']!.tags[T3.ce]).toBeUndefined();
    for (let i = 0; i < 60 && !(s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, { type: d.kind === 'firstFire' ? 'defPass' : 'endPhase', side: d.owner } as never).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'MPh']);
    expect(s.pieces['pz']!.tags[T3.stun]).toBe('plus1');
    expect(ceCheck(engine, s)).toMatch(/One Man Turret/);
    expect(offered(engine, s)).toBe(false);
  });
});
