import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, inCoveredArc, nearestSpine, piecesModule, statics, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { moveState } from '../../src/sk1/movement';
import { COUNTERS, RU_VS_GE, TABLES, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Bog Removal and the bogged vehicle (ASLRB D8.22, D8.3, D8.31, D8.4): the D8.3 table (colored dr 1-4 freed at colored ×
 * white MP, doubled when not tracked; 5 Mired; ≥6 Immobilized), Mired's +1 not cumulative, a vehicle freed with no MP left
 * is in Motion (Q&A [K33] to D8.3), target status, and the Bog TC.
 */

const FULL = [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

const bogged = (def: string, bog: 'bogged' | 'mired', dice: number[]) =>
  makeEngine({ pieces: [{ id: 'v', def, side: 'ru', hex: 'yM4', tags: { vca: 0, ca: 0, bog } }], scenario: RU_VS_GE, extra: FULL, startPhase: 'MPh', terrain: { yM4: { terrain: 'woods' } }, dice });
const ruHalftrack: CounterDef = { ...COUNTERS['ge.spw2511']!, id: 'ru.ht', nationality: 'ru' } as CounterDef;

describe('The D8.3 Bog Removal table', () => {
  // The dice are rolled white then colored.
  it('colored 1-4: freed at colored × white MP; the vehicle may then move on', () => {
    const { engine, state } = bogged('ru.T34M43', 'bogged', [3, 2]);
    const r = act(engine, state, { type: 'vmove.start', vehicle: 'v' });
    expect(ev(r.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ colored: 2, white: 3, result: 'freed', mp: 6 });
    expect(r.state.pieces['v']!.tags['bog']).toBeUndefined();
    expect(moveState(engine.env(r.state))!.spent['v']).toBe(6);
  });

  it('×2 if not tracked', () => {
    const { engine, state } = makeEngine({ pieces: [{ id: 'v', def: 'ru.ht', side: 'ru', hex: 'yM4', tags: { vca: 0, bog: 'bogged' } }], counters: { 'ru.ht': ruHalftrack }, scenario: RU_VS_GE, extra: FULL, startPhase: 'MPh', terrain: { yM4: { terrain: 'woods' } }, dice: [2, 2] });
    const r = act(engine, state, { type: 'vmove.start', vehicle: 'v' });
    expect(ev(r.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ result: 'freed', mp: 8 });
  });

  it('freed with every MP spent, the vehicle is in Motion (Q&A to D8.3)', () => {
    // 6 × 4 = 24 MP > the T-34's 16: freed anyway, with nothing left.
    const { engine, state } = bogged('ru.T34M43', 'bogged', [6, 4]);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(s.pieces['v']!.tags['bog']).toBeUndefined();
    const end = engine.legalActions(s, 'ru').find((a) => a.type === 'vmove.end');
    if (end) s = act(engine, s, end as Step).state;
    expect(s.pieces['v']!.tags['motion']).toBe(true);
  });

  it('colored 5: Mired, and the move ends; Mired again stays Mired with one +1 (D8.31)', () => {
    const one = bogged('ru.T34M43', 'bogged', [1, 5]);
    const r = act(one.engine, one.state, { type: 'vmove.start', vehicle: 'v' });
    expect(ev(r.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ result: 'mired' });
    expect(r.state.pieces['v']!.tags['bog']).toBe('mired');
    // A Mired vehicle: colored 4 +1 = 5, Mired once more, the drm still +1.
    const two = bogged('ru.T34M43', 'mired', [1, 4]);
    const r2 = act(two.engine, two.state, { type: 'vmove.start', vehicle: 'v' });
    expect(ev(r2.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ colored: 5, result: 'mired' });
    expect(r2.state.pieces['v']!.tags['bog']).toBe('mired');
    // Colored 3 +1 = 4 frees it.
    const three = bogged('ru.T34M43', 'mired', [1, 3]);
    expect(ev(act(three.engine, three.state, { type: 'vmove.start', vehicle: 'v' }).events, 'sk3.vehicle.unbog')[0]).toMatchObject({ colored: 4, result: 'freed' });
  });

  it('colored 6: Immobilized for good', () => {
    const { engine, state } = bogged('ru.T34M43', 'bogged', [1, 6]);
    const s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(s.pieces['v']!.tags['immob']).toBe(true);
    expect(s.pieces['v']!.tags['bog']).toBeUndefined();
  });
});

describe('Target status of a bogged vehicle (D8.4)', () => {
  it('bogged on entering a hex in its MPh, it stays a moving target for the rest of that MPh', () => {
    const { engine, state } = makeEngine({ pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }], scenario: RU_VS_GE, extra: FULL, startPhase: 'MPh', terrain: { yM4: { terrain: 'woods' } }, dice: [6, 6] });
    const s = act(engine, play(engine, state, { type: 'vmove.start', vehicle: 'v' }), { type: 'move.step', to: 'yM4' }).state;
    expect(s.pieces['v']!.tags['bog']).toBe('bogged');
    expect(s.pieces['v']!.tags['movingTarget']).toBe(true);
  });

  it('beginning its MPh bogged, its Bog Removal attempt does not make it a moving target', () => {
    const { engine, state } = bogged('ru.T34M43', 'bogged', [1, 5]);
    const r = act(engine, state, { type: 'vmove.start', vehicle: 'v' });
    expect(r.state.pieces['v']!.tags['movingTarget']).toBeUndefined();
    expect(ev(r.events, 'sk3.vehicle.move').filter((e) => e['kind'] === 'start' || e['kind'] === 'restart')).toHaveLength(0);
  });
});

describe('The Bog TC (D8.22)', () => {
  const MODS: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...FULL];
  const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
  const tables = { toKill: ((def, ammo, range) => (def.type === 'AT' && ammo === 'AP' ? 20 : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill };
  const crew = { id: 'ru.127c', nationality: 'ru', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 7, brokenMorale: 7, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
  function gunShot(dice: number[], tags: Record<string, unknown>) {
    const pieces = (ca: number): PieceSpec[] => [
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK5' },
      { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca } },
      { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uK8', tags: { vca: 0, ca: 0, ...tags } },
    ];
    const opts = { board: 'u', scenario: GE_RU, modules: MODS, tables, startPhase: 'PFPh', counters: { 'ru.127c': crew, 'ru.T34M43': { ...COUNTERS['ru.T34M43']!, cs: 5 } as CounterDef } };
    const probe = makeEngine({ ...opts, pieces: pieces(0) });
    const map = statics(probe.engine.env(probe.state)).map;
    const spine = inCoveredArc(map.hex('uK5')!.cube, 0, map.hex('uK8')!.cube) ? 0 : nearestSpine(map.hex('uK5')!.cube, 0, map.hex('uK8')!.cube)!;
    const { engine, state } = makeEngine({ ...opts, dice, pieces: pieces(spine) });
    return { engine, ...act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'at', target: 'uK8', targetType: 'VTT', ammo: 'AP' } }) };
  }

  it('a bogged (not Immobilized) T-34 hit without effect takes the TC when an Original TK DR of 5 would have destroyed it', () => {
    // To Hit 2+3 (hull); TK 5+6 = 11 > the Final TK# 9: no effect, but 5 < 9 would have destroyed it. TC 3+3 passes.
    const t = gunShot([2, 3, 5, 6, 3, 3], { bog: 'bogged' });
    expect(ev(t.events, 'sk3.toKill')[0]).toMatchObject({ result: 'none' });
    expect(ev(t.events, 'asl.vehicle.immobilizationTc')[0]).toMatchObject({ why: 'wouldHave', passed: true });
    expect(t.state.pieces['t']!.tags['bog']).toBe('bogged');
  });
});
