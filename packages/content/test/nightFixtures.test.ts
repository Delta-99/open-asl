import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { IR_MORTAR_ACTION, OBA_CONTACT_ACTION, PLANE_SIGHT_ACTION, isNight, mortarIrIllegal, obaContactIllegal } from '@asl/rules';
import { ASL_TESTBED_BARRAGE_SCENARIO, ASL_TESTBED_NIGHT_SCENARIO, fixtureActions, fixturesFor, newGame } from '../src';

/*
 * TB27N Full ASL Test Bed: Artillery at Night (ASLRB E1, E1.93, C8.7) and TB27C's Observation Plane (E7.6): their fixtures
 * are built as the app builds them, and the IR and plane entries are open where the fixtures say.
 */
type Bed = { engine: Engine; s: GameState };
const build = (sc: typeof ASL_TESTBED_NIGHT_SCENARIO, id: string, seed = 'fixture-test'): Bed => {
  const g = newGame(sc, seed);
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};

describe('TB27N: the test bed', () => {
  it('night at Base NVR 3, the German 81mm battery with IR, a Russian 82mm mortar with IR', () => {
    const sc = ASL_TESTBED_NIGHT_SCENARIO;
    expect(sc.ssr.find((r) => r.module === 'night')!.params).toEqual({ baseNvr: 3 });
    const oba = sc.ssr.find((r) => r.module === 'oba')!.params as { batteries: { id: string; ir?: boolean }[] };
    expect(oba.batteries.filter((b) => b.ir).map((b) => b.id)).toEqual(['ge-81']);
    expect(fixturesFor(sc.id).map((f) => f.id)).toEqual(['night-mortar-ir', 'night-oba-ir']);
    const g = newGame(sc, 'x');
    expect(isNight(g.engine.env(g.state))).toBe(true);
  });

  it('night-mortar-ir: the Russian mortar may fire an IR at the start of the German DFPh', () => {
    const b = build(ASL_TESTBED_NIGHT_SCENARIO, 'night-mortar-ir');
    expect([b.s.phase, b.s.attacker]).toEqual(['DFPh', 'ge']);
    const mortar = Object.values(b.s.pieces).find((p) => p.defId === 'ru.MTR82s')!;
    expect(mortarIrIllegal(b.engine.env(b.s), 'ru', mortar.id)).toBeNull();
    expect(b.engine.legalActions(b.s, 'ru').some((a) => a.type === IR_MORTAR_ACTION)).toBe(true);
  });

  it('night-oba-ir: the 81mm battery may declare an IR Fire Mission with its Contact attempt', () => {
    const b = build(ASL_TESTBED_NIGHT_SCENARIO, 'night-oba-ir');
    expect([b.s.phase, b.s.attacker]).toEqual(['PFPh', 'ge']);
    expect(obaContactIllegal(b.engine.env(b.s), 'ge', 'ge-81')).toBeNull();
    expect(b.engine.legalActions(b.s, 'ge').some((a) => a.type === OBA_CONTACT_ACTION && a['battery'] === 'ge-81' && a['ir'] === true)).toBe(true);
  });
});

describe('TB27C: the Observation Plane', () => {
  it('plane-sight: the Sighting TC is offered at the start of the German PFPh; Contact waits for it', () => {
    const b = build(ASL_TESTBED_BARRAGE_SCENARIO, 'plane-sight');
    expect([b.s.phase, b.s.attacker, b.s.turn]).toEqual(['PFPh', 'ge', 1]);
    expect(b.engine.legalActions(b.s, 'ge').some((a) => a.type === PLANE_SIGHT_ACTION)).toBe(true);
    expect(obaContactIllegal(b.engine.env(b.s), 'ge', 'ge-plane')).toMatch(/Sighting TC/);
  });
});
