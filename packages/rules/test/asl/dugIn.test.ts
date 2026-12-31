import { describe, expect, it } from 'vitest';
import type { GameState, Piece } from '@asl/engine';
import { T4, hindranceExempt, hullDownToFirer, isDugInAfv, playerTurnLeftovers, realConcealedAt, vehicleCcFp } from '../../src';
import { act, playTo } from '../fixtures';
import { bed, ev, vttShot, type Eng } from './hullDownBed';

/*
 * The Dug-In AFV of full ASL (ASLRB D9.54, D9.5-D9.53, D9.3, D9.4): HD to all Direct Fire, a +1 Target Size, no Hindrance and
 * no TEM to Infantry beside it (its wreck neither), never concealed, every MG usable in CC. The ground: board u, the Russian
 * T-34 in N5 Dug-In, the German PzKpfw IVF2 in N9.
 */
const fire = (engine: Eng, s: GameState, shot: Record<string, unknown>) => act(engine, s, { type: 'fire.ordnance', shot });
const withTags = (s: GameState, id: string, tags: Record<string, Piece['tags'][string]>): GameState => ({ ...s, pieces: { ...s.pieces, [id]: { ...s.pieces[id]!, tags: { ...s.pieces[id]!.tags, ...tags } } } });
const dugIn = (opts: Parameters<typeof bed>[0] = {}) => {
  const x = bed({ noTrench: true, ...opts });
  return { engine: x.engine, state: withTags(x.state, 't34', { dugIn: true }) };
};

describe('D9.54 HD to all Direct Fire', () => {
  it('a hull hit has no effect (kind Dug-In, from any firer); a turret hit is resolved; the same hull hit on a tank not Dug-In is', () => {
    const { engine, state } = dugIn({ dice: [2, 3, 6, 6] });
    expect(hullDownToFirer(engine.env(state), 't34', 'pz', { choice: false })).toMatchObject({ kind: 'dugIn', tem: 2 });
    const r = fire(engine, state, vttShot(engine, state));
    expect(ev(r, 'asl.hd.hullHit')[0]).toMatchObject({ target: 't34', kind: 'dugIn' });
    expect(ev(r, 'sk3.toKill')).toHaveLength(0);
    const turret = dugIn({ dice: [3, 2, 1, 1] });
    const r2 = fire(turret.engine, turret.state, vttShot(turret.engine, turret.state));
    expect(ev(r2, 'sk3.toKill')[0]).toMatchObject({ target: 't34', location: 'turret' });
    const plain = bed({ noTrench: true, dice: [2, 3, 6, 6] });
    expect(ev(fire(plain.engine, plain.state, vttShot(plain.engine, plain.state)), 'sk3.toKill')[0]).toMatchObject({ location: 'hull' });
  });

  it('+1 Target Size in place of its own (D9.53, D9.54): one more To Hit DRM than the same tank not Dug-In', () => {
    const drm = (x: { engine: Eng; state: GameState }) => {
      const r = fire(x.engine, x.state, vttShot(x.engine, x.state));
      const shot = ev(r, 'sk2.ordnance.shot')[0]!;
      return { drm: shot['drm'] as number, notes: (shot['explain'] as { id: string }[]).map((n) => n.id) };
    };
    const d = drm(dugIn({ dice: [6, 6] }));
    const p = drm(bed({ noTrench: true, dice: [6, 6] }));
    expect(d.notes).toContain('asl.dugIn.size');
    expect(d.drm - p.drm).toBe(1);
  });

  it('the BMG may not fire at a target it is HD to (D4.223): every target', () => {
    const { engine, state } = dugIn({ first: 'ru', pieces: [{ id: 'sq', def: 'ge.467', side: 'ge', hex: 'uN3' }] });
    const why = engine.env(state).query('fire.illegal', { decl: { units: [], sw: ['t34.bmg'], target: 'uN3' }, mode: 'prep', side: 'ru' } as never, null);
    expect(why).toMatch(/Hull Down Dug-In: the bow MG cannot fire at uN3 \(ASLRB D4.223\)/);
  });
});

describe('D9.4, D9.3 no Hindrance and no TEM, its wreck neither', () => {
  it('a LOS through its hex has no Hindrance; through a tank not Dug-In it has +1; no cover to Infantry with it; the wreck the same', () => {
    const trace = (s: GameState, e: Eng) => e.env(s).query('los.trace', { from: 'uN9', to: 'uN1' }, { clear: true, hindrance: 0, parts: [] });
    const plain = bed({ noTrench: true });
    expect(trace(plain.state, plain.engine)).toMatchObject({ clear: true, hindrance: 1 });
    const { engine, state } = dugIn();
    expect(trace(state, engine)).toMatchObject({ clear: true, hindrance: 0 });
    expect(engine.env(state).query('vehicle.givesCover', { vehicle: 't34' }, true)).toBe(false);
    const wreck = withTags(state, 't34', { wreck: true });
    expect(isDugInAfv(engine.env(wreck), wreck.pieces['t34'])).toBe(true);
    expect(trace(wreck, engine)).toMatchObject({ hindrance: 0 });
    expect(engine.env(wreck).query('vehicle.givesCover', { vehicle: 't34' }, true)).toBe(false);
    expect(plain.engine.env(plain.state).query('vehicle.givesCover', { vehicle: 't34' }, true)).toBe(true);
  });

  it('an entrenched AFV (B27.52) hinders no LOS either (D9.4 "or if entrenched/Dug-In")', () => {
    const { engine, state } = bed();
    expect(hindranceExempt(engine.env(state), state.pieces['t34'])).toBe(true);
    expect(engine.env(state).query('los.trace', { from: 'uN9', to: 'uN1' }, { clear: true, hindrance: 0, parts: [] })).toMatchObject({ hindrance: 0 });
  });
});

describe('D9.51, D9.52 as an Armored Cupola', () => {
  it('every MG is usable in CC: its BMG adds FP; not on a tank not Dug-In', () => {
    const { engine, state } = dugIn();
    const plain = bed({ noTrench: true });
    const dug = vehicleCcFp(engine.env(state), state.pieces['t34']!);
    const not = vehicleCcFp(plain.engine.env(plain.state), plain.state.pieces['t34']!);
    expect(dug.fp - not.fp).toBe(2);
  });

  it('never concealed (D9.52): a "?" on it hides nothing (no real concealed unit there); on a tank not Dug-In it does', () => {
    const { engine, state } = dugIn();
    const plain = bed({ noTrench: true });
    const czd = (s: GameState) => withTags(s, 't34', { [T4.concealed]: true });
    expect(realConcealedAt(engine.env(czd(state)), 'uN5', 'ru').map((p) => p.id)).toEqual([]);
    expect(realConcealedAt(plain.engine.env(czd(plain.state)), 'uN5', 'ru').map((p) => p.id)).toEqual(['t34']);
  });
});

describe('D9.54 into the next Player Turn', () => {
  it('the Dug-In T-34 is hit in the German PFPh, fires its MA in its own turn, and keeps its status with nothing left over', () => {
    const { engine, state } = dugIn({ dice: Array.from({ length: 120 }, (_, i) => (i % 2 ? 3 : 2)) });
    let r = fire(engine, state, vttShot(engine, state));
    expect(ev(r, 'asl.hd.hullHit')[0]).toMatchObject({ kind: 'dugIn' });
    let s = playTo(engine, r.state, 'ru', 'PFPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    r = fire(engine, s, vttShot(engine, s, 't34', 'uN9'));
    expect(ev(r, 'sk2.ordnance.shot')[0]).toMatchObject({ weapon: 't34', target: 'uN9' });
    s = playTo(engine, r.state, 'ge', 'PFPh');
    expect(s.pieces['t34']!.tags['dugIn']).toBe(true);
    expect(s.pieces['t34']!.tags['fire']).toBeUndefined();
  });
});
