import { describe, expect, it } from 'vitest';
import type { GameEvent, LoggedEvent } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * A Human Wave declared from stacks the other side may not inspect (A12.16: no Good Order unit of his has LOS to them; the
 * German here is broken): the HW Units "lose any concealment" (A25.23) and, taking an action, are verified as they act, so
 * the declaration and its Impulses reach him whole and name every HW Unit.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const CHAIN: PieceSpec[] = [
  { id: 'l', def: 'ru.L81', side: 'ru', hex: 'uE4' },
  { id: 'a1', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'a2', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'b1', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'b2', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'c1', def: 'ru.447', side: 'ru', hex: 'uE5' },
  { id: 'c2', def: 'ru.447', side: 'ru', hex: 'uE5' },
];
const UNITS = CHAIN.map((p) => p.id).sort();

describe('a Human Wave from uninspected stacks, as the other side reads it (A25.23, A12.16)', () => {
  it('the declaration and the first Impulse reach him naming every HW Unit', () => {
    const { engine, state } = makeEngine({ board: 'u', counters: { [CZ_DEF_ID]: CZ_DEF }, scenario: { ...RU_VS_GE, turns: 3 }, modules: ASL, startPhase: 'MPh', seed: 'hwView', pieces: [...CHAIN, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uI4', tags: { broken: true } }] });
    const before = engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), state, []);
    expect(before).toEqual([]);
    expect(Object.keys(redactState(engine, state, 'ge').pieces).filter((id) => UNITS.includes(id)).length).toBeLessThan(UNITS.length);
    const t = act(engine, state, { type: 'hw.declare', leader: 'l', units: UNITS, target: 'uI4', grain: 'a10' });
    const seen: GameEvent[] = engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), state, t.events as LoggedEvent[]);
    const declared = seen.find((e) => e.type === 'asl.humanWave.declared');
    expect(declared?.payload).toMatchObject({ leader: 'l', units: UNITS });
    expect(seen.find((e) => e.type === 'asl.humanWave.impulse')?.payload).toMatchObject({ impulse: 1, units: UNITS });
    // Into the next Player Turn: the HW is over, its units no longer acting.
    const s = playTo(engine, t.state, 'ge', 'MPh');
    expect(engine.env(s).query('view.acting', {}, [])).toEqual([]);
  });
});
