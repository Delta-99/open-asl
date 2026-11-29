import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { ammoUseIllegal } from '../src/sk2/ordnance';
import { T2, ordnanceOf } from '../src/sk2/status';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * Smoke first (SK4 6.2 "s (Smoke)"): Ordnance Smoke "is placed at the start of the PFPh or DFPh", and "Once the firer
 * has fired anything other than Smoke during that PFPh/DFPh no more Smoke may be fired in that phase"; WP "may only be
 * fired ... at the start of the PFPh or the DFPh or as Defensive First Fire". The start of the phase is over once any
 * fire other than Smoke has been made in it, as ASLRB C8.5 says outright: "Once any unit fires anything other than
 * SMOKE during that PFPh/DFPh, no SMOKE may be fired during that PFPh/DFPh" (C8.6 for WP: "prior to any friendly unit
 * firing anything other than SMOKE"). So one tank's MG burst, or a squad's attack, ends every friendly Gun's and
 * vehicle's Smoke and WP for the phase; Smoke after Smoke stays open, and the next phase starts afresh.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
/** A PzKw IVF2 (MA Smoke s8, BMG and CMG) in yM8 facing north at a Russian squad in yM6; the German PFPh. */
const pz: PieceSpec = { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0 } };
/** A second PzKw IVF2 behind it in yM9, facing north too. */
const pz2: PieceSpec = { id: 'pz2', def: 'ge.pzivf2', side: 'ge', hex: 'yM9', tags: { vca: 0, ca: 0 } };
const enemy: PieceSpec = { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM6' };
const game = (pieces: PieceSpec[], dice: number[] = []) => makeEngine({ scenario: { ...RU_VS_GE, firstSide: 'ge' }, extra, startPhase: 'PFPh', dice, pieces });
const tankGame = (dice: number[] = []) => game([pz, enemy], dice);
const illegal = (engine: Engine, state: GameState, shot: Record<string, unknown>, mode = 'prep') => engine.env(state).query('ordnance.illegal', { shot: shot as never, mode: mode as never, side: 'ge' }, null);
const SMOKE = { weapon: 'pz', target: 'yM6', targetType: 'ATT', ammo: 'SMOKE' } as const;
const SMOKE2 = { ...SMOKE, weapon: 'pz2' } as const;
const CLOSED = /Smoke and WP are fired before any other fire this phase \(SK4 6\.2, ASLRB C8\.5\)/;
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const MGS = { units: [], sw: ['pz.bmg', 'pz.cmg'], target: 'yM6' };
/** The Smoke shots the engine lists for the Germans now. */
const smokeOffered = (engine: Engine, state: GameState) =>
  engine.legalActions(state, 'ge').filter((a) => a.type === 'fire.ordnance' && (a as unknown as { shot: { ammo?: string } }).shot.ammo === 'SMOKE');

describe('Smoke before any other fire in the phase (SK4 6.2, ASLRB C8.5)', () => {
  it("a vehicle's MG fire ends its MA's Smoke for the phase; HE stays open", () => {
    const { engine, state } = tankGame([3, 4]);
    expect(illegal(engine, state, SMOKE)).toBeNull();
    const r = act(engine, state, { type: 'fire', decl: MGS });
    expect(ev(r, 'sk1.fire.attack')).toHaveLength(1);
    expect(illegal(engine, r.state, SMOKE)).toMatch(CLOSED);
    expect(illegal(engine, r.state, { weapon: 'pz', target: 'yM6', targetType: 'ITT' })).toBeNull();
    // The order is refused by the engine too, not only by the query.
    const d = engine.currentDecision(r.state)!;
    expect(engine.validate(r.state, { type: 'fire.ordnance', shot: SMOKE, side: 'ge', decisionId: d.id } as never)).toMatch(CLOSED);
  });

  it("one tank's MG fire ends the other tank's Smoke too: it is neither listed nor accepted", () => {
    const { engine, state } = game([pz, pz2, enemy], [3, 4]);
    expect(illegal(engine, state, SMOKE2)).toBeNull();
    expect(smokeOffered(engine, state).length).toBeGreaterThan(0);
    const r = act(engine, state, { type: 'fire', decl: MGS });
    expect(illegal(engine, r.state, SMOKE2)).toMatch(CLOSED);
    expect(illegal(engine, r.state, { ...SMOKE2, ammo: undefined, targetType: 'ITT' })).toBeNull();
    expect(smokeOffered(engine, r.state)).toEqual([]);
    const d = engine.currentDecision(r.state)!;
    expect(engine.validate(r.state, { type: 'fire.ordnance', shot: SMOKE2, side: 'ge', decisionId: d.id } as never)).toMatch(CLOSED);
  });

  it("an Infantry squad's attack ends the tank's Smoke", () => {
    const { engine, state } = game([pz, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yO8' }, enemy], [3, 4]);
    const r = act(engine, state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'yM6' } });
    expect(ev(r, 'sk1.fire.attack')).toHaveLength(1);
    expect(illegal(engine, r.state, SMOKE)).toMatch(CLOSED);
  });

  it("another tank's HE shot ends it too, hit or miss", () => {
    // TH DR 6+6 misses.
    const { engine, state } = game([pz, pz2, enemy], [6, 6]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'pz2', target: 'yM6', targetType: 'ITT' } });
    expect(ev(r, 'sk2.ordnance.shot')[0]).toMatchObject({ weapon: 'pz2', outcome: 'miss' });
    expect(illegal(engine, r.state, SMOKE)).toMatch(CLOSED);
  });

  it("a squad manning a Gun that fired its own FP has ended the Gun's Smoke", () => {
    const { engine, state } = game([{ id: 'q', def: 'ge.467', side: 'ge', hex: 'yM8' }, { id: 'g', def: 'ge.AT75Lsa', side: 'ge', heldBy: 'q', tags: { ca: 0 } }, enemy], [3, 4]);
    const shot = { ...SMOKE, weapon: 'g' };
    expect(illegal(engine, state, shot)).toBeNull();
    const r = act(engine, state, { type: 'fire', decl: { units: ['q'], sw: [], target: 'yM6' } });
    expect(illegal(engine, r.state, shot)).toMatch(CLOSED);
  });

  it('Smoke fired first leaves the MGs free to fire after it, and the other tank free to fire Smoke', () => {
    // Smoke depletion dr 2 (< 8, kept), TH DR 2+2 hits on the ATT.
    const { engine, state } = game([pz, pz2, enemy], [2, 2, 2, 3, 4]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: SMOKE });
    expect(ev(r, 'sk2.ordnance.shot')[0]).toMatchObject({ ammo: 'SMOKE' });
    expect(illegal(engine, r.state, SMOKE2)).toBeNull();
    const d = engine.currentDecision(r.state)!;
    expect(engine.validate(r.state, { type: 'fire', decl: MGS, side: 'ge', decisionId: d.id } as never)).toBeNull();
  });

  it('WP is closed with Smoke in the PFPh/DFPh, never as Defensive First Fire', () => {
    const { engine, state } = game([pz, { id: 'q', def: 'ge.228c', side: 'ge', hex: 'yO8' }, { id: 'm', def: 'am.MTR81s', side: 'ge', heldBy: 'q', tags: { ca: 0 } }, enemy], [3, 4]);
    const env0 = engine.env(state);
    const m = state.pieces['m']!;
    const def = ordnanceOf(env0, m)!;
    expect(ammoUseIllegal(env0, m, def, 'WP', 'ATT', 'prep')).toBeNull();
    const s = act(engine, state, { type: 'fire', decl: MGS }).state;
    const env = engine.env(s);
    expect(ammoUseIllegal(env, s.pieces['m']!, def, 'WP', 'ATT', 'prep')).toMatch(CLOSED);
    expect(ammoUseIllegal(env, s.pieces['m']!, def, 'WP', 'ATT', 'final')).toMatch(CLOSED);
    // As Defensive First Fire WP is not a start-of-phase shot (SK4 6.2; ASLRB C8.6).
    expect(ammoUseIllegal(env, s.pieces['m']!, def, 'WP', 'ATT', 'first')).toBeNull();
  });

  it('the bar lasts the phase: the next Player Turn both tanks fire Smoke again before any other fire', () => {
    const { engine, state } = game([pz, pz2, enemy], [6, 5]);
    let s = act(engine, state, { type: 'fire', decl: MGS }).state;
    expect(illegal(engine, s, SMOKE2)).toMatch(CLOSED);
    for (let i = 0; i < 60 && !(s.phase === 'PFPh' && s.attacker === 'ge' && s.turn === 2); i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, { type: d.kind === 'firstFire' ? 'defPass' : 'endPhase', side: d.owner }).state;
    }
    expect([s.turn, s.attacker, s.phase]).toEqual([2, 'ge', 'PFPh']);
    expect(Object.values(s.pieces).filter((p) => p.tags[T2.firedNonSmoke] !== undefined)).toEqual([]);
    expect(illegal(engine, s, SMOKE)).toBeNull();
    expect(illegal(engine, s, SMOKE2)).toBeNull();
    expect(smokeOffered(engine, s).length).toBeGreaterThan(0);
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { type: 'fire', decl: MGS, side: 'ge', decisionId: d.id } as never)).toBeNull();
  });
});
