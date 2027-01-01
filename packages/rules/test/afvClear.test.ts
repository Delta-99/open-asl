import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { AFV_CLEAR, enemyMobileAfvIn, piecesModule, redactState, turnModule, type ScenarioDef, type VictoryCondition } from '../src';
import { sk1CoreModules } from '../src/sk1';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { makeEngine, playTo, type PieceSpec } from './fixtures';

/*
 * An exit victory condition with a proviso on the enemy's AFV: "The Russians win immediately by exiting >= one AFV with
 * functioning MA off the west edge provided there are no mobile German AFV on board 2 during the Player Turn in which the
 * Russian AFV exits". Mobile (ASLRB Index; SK4 2.0): "any vehicle which is not Abandoned, Bogged, Immobilized, Mired, Shocked,
 * or Stunned" (D.7). The record is each of the Russian Player Turns that went clear; it is the German's to know (whether a
 * hidden or concealed German AFV is there is not the Russian's, A12), so the Russian's and a spectator's view leave it out.
 *
 * Area: hexes yJ1-yJ9. The Germans move first; the record is read in the Russian Player Turn's PFPh.
 */
const AREA = Array.from({ length: 9 }, (_, i) => `yJ${i + 1}`);
const VC: VictoryCondition = { kind: 'exitAfv', side: 'ru', edge: 'W', atLeast: 1, immediate: true, noEnemyMobileAfvIn: AREA, boardLabel: 'the area' };
const SC: Partial<ScenarioDef> = {
  date: 'January 1943',
  firstSide: 'ge',
  sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }],
  victory: [VC],
};
const KEY = `ru|${AREA[0]}|${AREA.length}`;
const MODS = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];

function game(tk: PieceSpec['tags'] | null, dice: number[] = []) {
  return makeEngine({
    scenario: SC,
    modules: MODS,
    startPhase: 'CCPh',
    dice,
    pieces: [
      ...(tk ? [{ id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yJ5', tags: { vca: 0, ca: 0, ...tk } } satisfies PieceSpec] : []),
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yQ5' },
    ],
  });
}
const record = (s: GameState) => ((s.ext[AFV_CLEAR] as Record<string, string[]> | undefined) ?? {})[KEY] ?? [];
const ruPfph = (g: ReturnType<typeof game>) => playTo(g.engine, g.state, 'ru', 'PFPh');

describe('exitAfv proviso: no mobile enemy AFV in the area during the Player Turn (ASLRB D.7 Mobile, A12)', () => {
  it('a mobile German AFV in the area spoils the Russian Player Turn; none there and it is recorded', () => {
    expect(record(ruPfph(game({})))).toEqual([]);
    const s = ruPfph(game(null));
    expect(record(s)).toEqual([`${s.turn}:ru`]);
  });

  it('a concealed or hidden German AFV counts all the same: the condition is about the AFV, not what the Russian knows', () => {
    expect(record(ruPfph(game({ concealed: true })))).toEqual([]);
    expect(record(ruPfph(game({ hip: true })))).toEqual([]);
  });

  it('an Abandoned, Stunned or Immobilized German AFV is not Mobile and does not spoil it', () => {
    for (const tags of [{ abandoned: true }, { immob: true }] as PieceSpec['tags'][]) {
      const s = ruPfph(game(tags));
      expect(record(s), JSON.stringify(tags)).toEqual([`${s.turn}:ru`]);
    }
    // Stunned (a fresh STUN; its +1 side moves again, D5.34) and Shocked.
    for (const [tags, mobile] of [[{ stun: 'fresh' }, false], [{ stun: 'plus1' }, true], [{ shock: 'shock' }, false], [{}, true]] as const) {
      const g = game(tags);
      expect(enemyMobileAfvIn(g.engine.env(g.state), 'ru', AREA), JSON.stringify(tags)).toBe(mobile);
    }
  });

  it('a Shocked German AFV that recovers in the Russian RPh is Mobile during that Player Turn: the record is withdrawn', () => {
    // Shock recuperation: 1 recovers (ASLRB C7.42). Kept Shocked (6 → UK, then 1 at the next RPh).
    const recovers = ruPfph(game({ shock: 'shock' }, [1, 1, 1, 1, 1, 1, 1, 1]));
    expect(recovers.pieces['tk']!.tags['shock']).toBeUndefined();
    expect(record(recovers)).toEqual([]);
  });

  it('redaction twin: the German sees the record and its events; the Russian and a spectator see neither', () => {
    const g = game(null);
    const s = ruPfph(g);
    expect(record(s)).toHaveLength(1);
    expect(record(redactState(g.engine, s, 'ge'))).toHaveLength(1);
    for (const viewer of ['ru', null]) {
      const view = redactState(g.engine, s, viewer);
      expect(view.ext[AFV_CLEAR]).toBeUndefined();
      expect(JSON.stringify(view)).not.toContain(KEY);
    }
    // The next German Player Turn: the record stays (lasting), and the German AFV-free game goes on.
    const next = playTo(g.engine, s, 'ge', 'MPh');
    expect(record(next)).toHaveLength(1);
  });
});
