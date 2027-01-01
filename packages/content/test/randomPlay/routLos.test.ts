import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import type { GameMap, LosAtOptions, LosResult, Statics } from '@asl/rules';
import { mulberry, newGame, playRandom, scenarioById } from '../../src';
import { slow } from '../../../../testing/slow';

/**
 * The Rout Phase asks whether each router sees each Known enemy unit from every Location it may step through (SK1 3.6;
 * ASLRB A10.51: no step that shortens the range to a Known enemy unit in its LOS), so its LOS are only asked whether they
 * are clear (`clearOnly`): a blocked thread is not traced again either side to tell whether it is blocked only just
 * (`near`). That may change nothing but the time taken. On each map: a LOS asked only whether clear is clear exactly when
 * the full trace is, a clear one is the full trace itself, and a full trace asked after the clear-only one still tells
 * `near`. In random play of three classic cards (full ASL) and a Starter Kit card (SK1 3.6 rout to the letter), every
 * action offered in the Rout Phase and elsewhere is the same as with `clearOnly` turned off.
 */

const mapOf = (e: Engine): GameMap => (e.statics as Statics).map;

/** The engine's map with `clearOnly` ignored: every LOS traced in full. */
function clearOnlyOff(e: Engine): void {
  const map = mapOf(e);
  const los = map.los.bind(map);
  const losAt = map.losAt?.bind(map);
  map.los = (a, b) => los(a, b);
  if (losAt) {
    map.losAt = (from, to, opts?: LosAtOptions) => {
      const { clearOnly: _c, ...full } = opts ?? {};
      void _c;
      return losAt(from, to, full);
    };
  }
}

const withoutNear = (r: LosResult): Omit<LosResult, 'near'> => {
  const { near: _n, ...rest } = r;
  void _n;
  return rest;
};

/**
 * Random hex pairs (and heights, in full ASL) on a map: asked only whether clear, then in full, on one map; in full alone on
 * another (`fresh`, nothing cached from a clear-only ask).
 */
function compareLos(map: GameMap, fresh: GameMap, levels: boolean, rand: () => number, n: number) {
  const hexes = [...map.hexes()].map((h) => h.id).sort();
  const pick = () => hexes[Math.floor(rand() * hexes.length)]!;
  const diffs: string[] = [];
  let blocked = 0;
  let near = 0;
  for (let i = 0; i < n; i++) {
    const a = pick();
    const b = pick();
    let only: LosResult;
    let full: LosResult;
    let want: LosResult;
    if (levels) {
      const from = { hex: a, height: rand() < 0.3 ? 1 : 0 };
      const to = { hex: b, height: rand() < 0.2 ? 1 : 0 };
      const o = rand() < 0.5 ? { orchardInSeason: true } : {};
      only = map.losAt!(from, to, { ...o, clearOnly: true });
      full = map.losAt!(from, to, o);
      want = fresh.losAt!(from, to, o);
    } else {
      only = map.los(a, b, { clearOnly: true });
      full = map.los(a, b);
      want = fresh.los(a, b);
    }
    if (!want.clear) blocked++;
    if (want.near) near++;
    if (only.clear !== want.clear) diffs.push(`${a}>${b}: clear only ${only.clear}, in full ${want.clear}`);
    else if (JSON.stringify(only.clear ? only : withoutNear(only)) !== JSON.stringify(want.clear ? want : withoutNear(want))) diffs.push(`${a}>${b}: clear only traced otherwise`);
    if (JSON.stringify(full) !== JSON.stringify(want)) diffs.push(`${a}>${b}: in full after clear only${want.near && !full.near ? ' (near lost)' : ''}`);
  }
  return { diffs, blocked, near };
}

/** Positions from random play: every Rout Phase decision, and one position in so many steps besides. */
function positionsOf(id: string, seed: string, steps: number, every: number): { engine: Engine; rout: GameState[]; other: GameState[] } {
  const rout: GameState[] = [];
  const other: GameState[] = [];
  let n = 0;
  const { engine } = playRandom(scenarioById(id)!, seed, {
    los: 'pixel',
    rand: mulberry(seed.length * 17 + steps),
    maxSteps: steps,
    onStep: (st) => {
      n++;
      if (st.result) return;
      if (st.phase === 'RtPh') rout.push(st);
      else if (n % every === 0) other.push(st);
    },
  });
  return { engine, rout, other };
}

/** `k` of the list, spread evenly through it. */
const spread = <T,>(xs: T[], k: number): T[] => (xs.length <= k ? xs : Array.from({ length: k }, (_, i) => xs[Math.floor(((i + 0.5) * xs.length) / k)]!));

describe('Rout Phase LOS asked only whether clear (SK1 3.6, ASLRB A10.51, A6.1)', () => {
  const cases: [string, string, number, boolean][] = [
    ['asl-classic-e', 'rout-los-e', 900, true],
    ['asl-classic-c', 'rout-los-c', 900, true],
    ['asl-classic-j', 'rout-los-j', 900, true],
    ['sk-s8', 'rout-los-s8', 1500, false],
  ];
  for (const [id, seed, steps, levels] of cases) {
    it(
      `${id}: the same LOS found, and the same actions offered in the Rout Phase and elsewhere`,
      () => {
        const { engine, rout, other } = positionsOf(id, seed, steps, 150);
        const fresh = newGame(scenarioById(id)!, seed, { los: 'pixel' }).engine;
        const los = compareLos(mapOf(newGame(scenarioById(id)!, seed, { los: 'pixel' }).engine), mapOf(fresh), levels, mulberry(seed.length), 400);
        expect(los.diffs).toEqual([]);
        expect(los.blocked).toBeGreaterThan(20);
        expect(los.near).toBeGreaterThan(0);
        // `fresh` traces every LOS in full from here on.
        clearOnlyOff(fresh);
        const diffs: string[] = [];
        let offered = 0;
        let routSteps = 0;
        for (const st of [...spread(rout.filter((s) => engine.legalActions(s, engine.currentDecision(s)!.owner).length > 1), 6), ...spread(other, 4)]) {
          const owner = engine.currentDecision(st)!.owner;
          const got = engine.legalActions(st, owner);
          const want = fresh.legalActions(st, owner);
          offered += got.length;
          routSteps += got.filter((a) => a.type === 'rout.step').length;
          if (JSON.stringify(got) !== JSON.stringify(want)) diffs.push(`${st.phase} T${st.turn} seq ${st.seq}`);
        }
        expect(diffs).toEqual([]);
        expect(rout.length).toBeGreaterThan(0);
        expect(routSteps).toBeGreaterThan(0);
        expect(offered).toBeGreaterThan(20);
      },
      slow(600_000),
    );
  }
});
