import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { simpleDeclarations, type FireDeclaration } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { GE_VS_BR, RU_VS_GE, TABLES, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * A SMC's MG (SK1/SK4 4.1: "A single SMC may fire one MG as Area Fire, while two SMC stacked together may fire any one MG at
 * full FP"; SK1 4.0: "A SMC may use one SW, but he loses any leadership DRM he may have otherwise exerted during that fire
 * phase"; ASLRB A9.12 the same, "either singly or in combination with another SMC"). The second SMC is named as he who fires
 * it with its holder (`mgHelpers`): only then is it at full FP, and he too has used his SW for the phase.
 */

const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const illegal = (engine: Engine, s: GameState, decl: FireDeclaration, mode = 'prep', side = 'ge') => engine.env(s).query('fire.illegal', { decl, mode: mode as never, side }, null);

/** A German 9-1 holding a MMG (5-12) and an 8-0 in yK5; British 4-5-7s in yN5 and yO5. */
function twoLeaders(extra: PieceSpec[] = [], dice: number[] = []) {
  return makeEngine({
    scenario: GE_VS_BR,
    extra: sk2CoreModules,
    dice,
    pieces: [
      { id: 'L9', def: 'ge.L91', side: 'ge', hex: 'yK5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'L9' },
      { id: 'L8', def: 'ge.L80', side: 'ge', hex: 'yK5' },
      { id: 'b1', def: 'br.457', side: 'br', hex: 'yN5' },
      { id: 'b2', def: 'br.457', side: 'br', hex: 'yO5' },
      ...extra,
    ],
  });
}

describe('Two SMC firing one MG (SK1/SK4 4.1, SK1 4.0, ASLRB A9.12)', () => {
  it('the holder alone fires it as Area Fire though another SMC is there; with the 8-0 named it is at full FP', () => {
    const lone = twoLeaders([], [6, 5]);
    const r1 = act(lone.engine, lone.state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yN5' } });
    expect(ev(r1, 'sk1.fire.attack')[0]!['fp']).toBe(2.5);
    // The 8-0 took no part: he may still direct this phase.
    expect(r1.state.pieces['L8']!.tags['firedSw']).toBeUndefined();
    const two = twoLeaders([], [6, 5]);
    expect(illegal(two.engine, two.state, { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L8' } })).toBeNull();
    const r2 = act(two.engine, two.state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L8' } } });
    expect(ev(r2, 'sk1.fire.attack')[0]!['fp']).toBe(5);
    expect(r2.state.pieces['L8']!.tags).toMatchObject({ firedSw: true, mgHelped: true });
  });

  it('the helper has used his SW: he may not direct this phase, nor fire a SW of his own', () => {
    const { engine, state } = twoLeaders([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK5' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'L8' }], [6, 5]);
    const s = act(engine, state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L8' } } }).state;
    expect(illegal(engine, s, { units: ['g1'], sw: [], target: 'yO5', directors: ['L8'] })).toMatch(/used a SW this phase cannot direct/);
    expect(illegal(engine, s, { units: [], sw: ['lmg'], target: 'yO5' })).toMatch(/only one SW per phase/);
    // And the squad's own attack is undirected.
    expect(illegal(engine, s, { units: ['g1'], sw: [], target: 'yO5' })).toBeNull();
  });

  it('a leader who directed this phase may not help; a helper may not direct the same attack', () => {
    const { engine, state } = twoLeaders([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK5' }], [6, 5]);
    expect(illegal(engine, state, { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L8' }, directors: ['L8'] })).toMatch(/cannot direct/);
    const s = act(engine, state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'yO5', directors: ['L8'] } }).state;
    expect(illegal(engine, s, { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L8' } })).toMatch(/directed fire this phase/);
  });

  it('two leaders each firing his own MG fire each as Area Fire', () => {
    const { engine, state } = twoLeaders([{ id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'L8' }], [6, 5]);
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: ['mmg', 'lmg'], target: 'yN5' } });
    expect(ev(r, 'sk1.fire.attack')[0]!['fp']).toBe(2.5 + 1.5);
    // Neither may be the other's helper: each is using his own SW.
    expect(illegal(engine, state, { units: [], sw: ['mmg', 'lmg'], target: 'yN5', mgHelpers: { mmg: 'L8' } })).toMatch(/only one SW/);
  });

  it('a pinned helper halves it; a helper in another Location, or a MMC, is refused', () => {
    const pinned = twoLeaders([], [6, 5]);
    const s = { ...pinned.state, pieces: { ...pinned.state.pieces, L8: { ...pinned.state.pieces['L8']!, tags: { ...pinned.state.pieces['L8']!.tags, pinned: true } } } };
    expect(ev(act(pinned.engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L8' } } }), 'sk1.fire.attack')[0]!['fp']).toBe(2.5);
    const apart = twoLeaders([{ id: 'L7', def: 'ge.L80', side: 'ge', hex: 'yK6' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK5' }]);
    expect(illegal(apart.engine, apart.state, { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L7' } })).toMatch(/not stacked/);
    expect(illegal(apart.engine, apart.state, { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'g1' } })).toMatch(/not another friendly SMC/);
  });

  it('the offered declarations include the MG with its helper', () => {
    const { engine, state } = twoLeaders();
    const offered = simpleDeclarations(engine.env(state), 'ge', ['yN5'], 'prep');
    expect(offered.some((d) => d.sw.includes('mmg') && d.mgHelpers?.['mmg'] === 'L8')).toBe(true);
    expect(engine.legalActions(state, 'ge').some((a) => (a as { decl?: FireDeclaration }).decl?.mgHelpers?.['mmg'] === 'L8')).toBe(true);
  });

  it('next Player Turn both leaders direct again', () => {
    const { engine, state } = twoLeaders([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK5' }], [6, 5]);
    let s = act(engine, state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L8' } } }).state;
    for (let i = 0; i < 60 && !(s.turn > state.turn && s.phase === 'PFPh' && s.attacker === 'ge'); i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, { type: d.kind === 'firstFire' ? 'defPass' : 'endPhase', side: d.owner }).state;
    }
    expect(s.phase).toBe('PFPh');
    expect(s.pieces['L8']!.tags['mgHelped']).toBeUndefined();
    expect(illegal(engine, s, { units: ['g1'], sw: [], target: 'yO5', directors: ['L8'] })).toBeNull();
    expect(illegal(engine, s, { units: [], sw: ['mmg'], target: 'yN5', mgHelpers: { mmg: 'L8' } })).toBeNull();
  });
});

describe('Two SMC firing one MG as ordnance (SK4 4.1, ASLRB A9.61)', () => {
  const tables = {
    toHit: ((def, tt, range) => (def.type === 'MG' ? (tt === 'VTT' && range >= 1 && range <= 12 ? { black: 10, ch: 0, red: 10, chRed: 0 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
    toKill: ((def, ammo, range) => (def.type === 'MG' ? (ammo === 'AP' ? 6 : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
  };
  const game = (pieces: PieceSpec[]) => makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules], startPhase: 'PFPh', tables, pieces });
  const ordIllegal = (engine: Engine, s: GameState, shot: Record<string, unknown>) => engine.env(s).query('ordnance.illegal', { shot: shot as never, mode: 'prep', side: 'ru' }, null);
  it('a SMC fires his MG at an AFV only with a second SMC named', () => {
    const { engine, state } = game([
      { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yK5' },
      { id: 'm', def: 'ru.LMG', side: 'ru', heldBy: 'l' },
      { id: 'l2', def: 'ru.L91', side: 'ru', hex: 'yK5' },
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yK8', tags: { vca: 0, ca: 0 } },
    ]);
    expect(ordIllegal(engine, state, { weapon: 'm', target: 'yK8', targetType: 'VTT' })).toMatch(/lone SMC/);
    expect(ordIllegal(engine, state, { weapon: 'm', target: 'yK8', targetType: 'VTT', helper: 'l2' })).toBeNull();
    expect(ordIllegal(engine, state, { weapon: 'm', target: 'yK8', targetType: 'VTT', helper: 'l2', director: 'l2' })).not.toBeNull();
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'yK8', targetType: 'VTT', helper: 'l2' } });
    expect(r.state.pieces['l2']!.tags).toMatchObject({ mgHelped: true, firedSw: true });
  });
});
