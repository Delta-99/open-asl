import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { CREEP_RECORD_DECISION, barrageHexes, batteryState, creepRecordIllegal, defaultCreepRecord, obaBattery, preRegHexes, redactState } from '@asl/rules';
import { ASL_TESTBED_BARRAGE_SCENARIO, fixtureActions, fixturesFor, newGame } from '../src';

/*
 * TB27C Full ASL Test Bed: Barrages (ASLRB E12), on TB27's boards: v above u. The Creeping Barrage is recorded before all
 * setup (E12.71), then the Pre-Registered hexes with their Barrage options (C1.73, E12.2). Its fixtures are built as the
 * app builds them.
 */
const SC = ASL_TESTBED_BARRAGE_SCENARIO;
type Bed = { engine: Engine; s: GameState };
const build = (id: string, seed = 'fixture-test'): Bed => {
  const g = newGame(SC, seed);
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};

describe('TB27C: the test bed', () => {
  it('a German Pre-Registered battery and a German Creeping Barrage, and its fixtures', () => {
    expect(SC.boards.map((x) => x.board)).toEqual(['v', 'u']);
    const oba = SC.ssr.find((r) => r.module === 'oba')!.params as { batteries: { id: string; creeping?: unknown; preRegistered?: number }[] };
    expect(oba.batteries.filter((x) => x.creeping).map((x) => x.id)).toEqual(['ge-cb']);
    expect(oba.batteries.find((x) => x.id === 'ge-105')!.preRegistered).toBe(2);
    expect(fixturesFor(SC.id).map((f) => f.id)).toEqual(['creep-record', 'barrage-prereg', 'barrage-access', 'barrage-ffe', 'creep-turn1', 'plane-mistake-correct', 'plane-sight']);
  });

  it('the Creeping Barrage is recorded first, before all setup (E12.71), and its default record is legal', () => {
    const g = newGame(SC, 'fixture-test');
    const d = g.engine.currentDecision(g.state)!;
    expect([d.kind, d.owner]).toEqual([CREEP_RECORD_DECISION, 'ge']);
    const env = g.engine.env(g.state);
    expect(creepRecordIllegal(env, obaBattery(env, 'ge-cb')!, defaultCreepRecord(env, obaBattery(env, 'ge-cb')!)!)).toBeNull();
  });
});

describe('TB27C fixtures', () => {
  it('barrage-prereg: the record kept secret, the Pre-Registration asked next', () => {
    const b = build('barrage-prereg');
    expect(b.engine.currentDecision(b.s)!.kind).toBe('asl.oba.preRegister');
    expect(batteryState(b.engine.env(b.s), 'ge-cb').creeping?.hex).toMatch(/^v.9$/);
    // The Russian view never holds the record (E12.71: secretly recorded).
    const ru = redactState(b.engine, b.s, 'ru');
    expect(batteryState(b.engine.env(ru), 'ge-cb').creeping?.hex).toBeUndefined();
  });

  it('barrage-access: two Barrage-capable Pre-Registered hexes', () => {
    const b = build('barrage-access');
    const env = b.engine.env(b.s);
    const def = obaBattery(env, 'ge-105')!;
    expect(preRegHexes(env, 'ge-105')).toHaveLength(2);
    expect(barrageHexes(env, def)).toHaveLength(2);
    expect(batteryState(env, 'ge-105').access).toBe(true);
  });

  it('barrage-ffe: the FFE:1 is a Barrage along its grain with both ends', () => {
    const b = build('barrage-ffe');
    const ffe = batteryState(b.engine.env(b.s), 'ge-105').ffe;
    expect(ffe?.type).toBe('barrage');
    expect(ffe?.grain).toHaveLength(2);
  });

  it('creep-turn1: the Creeping Barrage stands on the map by the Turn 1 German PFPh', () => {
    const b = build('creep-turn1');
    const st = batteryState(b.engine.env(b.s), 'ge-cb');
    expect(st.ffe?.creeping).toBe(true);
  });
});
