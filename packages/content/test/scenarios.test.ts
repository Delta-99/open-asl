import { describe, expect, it } from 'vitest';
import { T, T2, T3, TAG_LIFECYCLE } from '@asl/rules';
import { ALL_SCENARIOS, PLAYABLE_SCENARIOS, extensionOf, isPlayable, staticsFor } from '../src';

describe('tag lifecycles', () => {
  it('lists every declared tag (T, T2, T3) in TAG_LIFECYCLE', () => {
    const declared = [...Object.values(T), ...Object.values(T2), ...Object.values(T3)];
    expect(declared.filter((k) => !TAG_LIFECYCLE[k])).toEqual([]);
  });
});

describe('catalogued scenarios', () => {
  it('marks every coming-soon card with what it needs and no forces', () => {
    for (const s of ALL_SCENARIOS.filter((x) => !isPlayable(x))) {
      expect(s.needs?.length, s.id).toBeGreaterThan(0);
      expect(s.forces, s.id).toEqual([]);
      expect(s.place, s.id).toBeTruthy();
    }
    expect(PLAYABLE_SCENARIOS.map((s) => s.id)).toEqual(expect.arrayContaining(['sk-s7', 'sk-s8', 'sk-s17', 'sk-s18', 'sk-s19', 'sk-s28', 'sk-s29', 'sk-s30', 'sk-s31', 'sk-s32', 'sk-s33', 'sk-s34', 'sk-s35', 'sk-s36', 'lma-10', 'lma-8', 'lma-6', 'lma-2', 'lma-9', 'lma-5', 'lma-7', 'lma-4', 'jay-example-1', 'jay-example-2', 'jay-example-3', 'jay-example-4', 'jay-example-5', 'jay-example-6', 'jay-example-7', 'jay-example-8', 'jay-example-9', 'jay-example-10', 'jay-example-11', 'jay-example-12', 'jay-example-13', 'jay-example-14', 'jay-example-15', 'jay-example-16', 'jay-example-17', 'jay-example-18', 'jay-example-19', 'jay-example-20', 'jay-example-21', 'jay-example-22', 'jay-example-23', 'jay-example-24', 'jay-example-25', 'asl-classic-a', 'asl-classic-b', 'asl-classic-c', 'asl-classic-d', 'asl-classic-t1', 'asl-classic-t3', 'asl-classic-t4', 'asl-classic-e', 'asl-classic-f', 'asl-classic-i', 'asl-classic-j', 'asl-classic-t2', 'asl-classic-t5', 'asl-classic-t6', 'asl-classic-g', 'asl-classic-h']));
  });

  it('fields only counters its game loads', () => {
    for (const s of PLAYABLE_SCENARIOS) {
      const counters = staticsFor(s, { los: 'grid' }).counters;
      for (const f of s.forces) for (const u of f.units) for (const id of [u.def, ...(u.withSw ?? [])]) expect(counters[id], `${s.id}: ${id}`).toBeDefined();
    }
  });

  it('treats off-board hexes as Open Ground (SK4 3.x) except where an SSR says off-board terrain exists', () => {
    for (const s of PLAYABLE_SCENARIOS) {
      // A historical module may keep the terrain of its sheet's hexes out of play for movement and entry, where the card
      // cuts the sheet; played whole, what lies beyond its edges is Open Ground as anywhere.
      const cut = s.boards.some((b) => b.columns || b.rows);
      const ssr = s.ssr.some((r) => r.module === 'offboard-terrain') || (!!extensionOf(s)?.offboardTerrain && cut);
      const off = staticsFor(s, { los: 'grid' }).map.offboard('N,E,S,W');
      expect(off.length, s.id).toBeGreaterThan(0);
      if (ssr) expect(off.some((h) => h.terrain !== 'open'), s.id).toBe(true);
      else expect(off.filter((h) => h.terrain !== 'open').map((h) => `${h.id}:${h.terrain}`), s.id).toEqual([]);
    }
  });

  // The random play-through of each playable scenario: scenarios.part1..4.test.ts (scenarioPlay.ts).
});
