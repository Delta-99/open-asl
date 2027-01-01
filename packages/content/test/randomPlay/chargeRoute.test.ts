import { describe, expect, it } from 'vitest';
import type { Engine, GameState, PieceId } from '@asl/engine';
import { FIRE_EXT, chargeRouteInternals, locOf, moveState, statics, type FireLoc, type MoveState } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { slow } from '../../../../testing/slow';

/**
 * The berserk charge's route search (ASLRB A15.431: "the shortest route (in MF) ... including the use of Bypass") is led by
 * a lower bound on the MF still to go (A*) and shares its steps between the searches of one state. It must find what
 * its search by MF alone (`searchByMf`, a plain Dijkstra over the same Locations and Bypass positions) finds: the same least MF (Infinity where there is no route
 * within the cap) and the same first steps on every shortest route, Blaze-barred (A15.45) or not. Positions are taken
 * from random play of three classic cards and of the Heat of Battle test bed's berserk fixtures (charges under way among
 * them, searched from the moving stack's own MoveState), for stacks of both sides, toward enemy Locations, an empty hex
 * and a Location above ground level; on the smaller maps each also with Blazes set in the target's Location and in hexes
 * round the map (A15.45: no route into a Blaze, so none to the target unless the Blaze is looked past).
 */

const { searchRoute, searchByMf, locNode, bypassNode } = chargeRouteInternals;
type Node = ReturnType<typeof locNode>;
interface Position {
  label: string;
  engine: Engine;
  state: GameState;
}
interface Job {
  units: PieceId[];
  start: Node;
  base?: MoveState;
}

function positionsOf(id: string, seed: string, steps: number[], fixture?: string): Position[] {
  const out: Position[] = [];
  for (const n of steps) {
    const { engine, state } = playRandom(scenarioById(id)!, fixture ? 'fixture-test' : seed, { rand: mulberry(n), maxSteps: n, ...(fixture ? { fixture, reseed: seed } : {}) });
    out.push({ label: `${id} ${seed}${fixture ? ` ${fixture}` : ''} @${n}`, engine, state });
  }
  return out;
}

/** States with a berserk charge under way (its stack moving: A15.43), from weighted play of a fixture. */
function chargesOf(seed: string, fixture: string, max: number): Position[] {
  const out: Position[] = [];
  const { engine } = playRandom(scenarioById('asl-testbed-hob')!, 'fixture-test', {
    fixture,
    reseed: seed,
    rand: mulberry(seed.length * 31),
    maxSteps: 400,
    onStep: (st) => {
      if (out.length < max && (moveState({ state: st } as never) as MoveState | null)?.charge) out.push({ label: `TB13 ${fixture} ${seed} seq ${st.seq}`, engine: null as never, state: st });
    },
  });
  return out.map((p) => ({ ...p, engine }));
}

function jobsAt(p: Position, rand: () => number, stacks: number): Job[] {
  const env = p.engine.env(p.state);
  const jobs: Job[] = [];
  const ms = moveState(env);
  if (ms?.hex && !ms.vehicle) jobs.push({ units: ms.units, start: ms.bypass ? bypassNode(ms.bypass) : locNode(locOf(p.state, p.state.pieces[ms.units[0]!]!)!), base: ms });
  const mmc = Object.values(p.state.pieces)
    .filter((u) => u.loc.kind === 'hex' && !ms?.units.includes(u.id) && ['squad', 'hs'].includes(statics(env).counters[u.defId]?.kind as string))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  for (let i = 0; i < stacks && mmc.length; i++) {
    const u = mmc.splice(Math.floor(rand() * mmc.length), 1)[0]!;
    jobs.push({ units: [u.id], start: locNode(locOf(p.state, u)!) });
  }
  return jobs;
}

function targetsFor(p: Position, job: Job, rand: () => number, enemies: number): string[] {
  const env = p.engine.env(p.state);
  const side = p.state.pieces[job.units[0]!]!.side;
  const enemy = [...new Set(Object.values(p.state.pieces).filter((u) => u.loc.kind === 'hex' && u.side !== side).map((u) => locOf(p.state, u)!))].sort();
  const out: string[] = [];
  for (let i = 0; i < enemies && enemy.length; i++) out.push(enemy.splice(Math.floor(rand() * enemy.length), 1)[0]!);
  const hexes = [...statics(env).map.hexes()].map((h) => h.id).sort();
  out.push(hexes[Math.floor(rand() * hexes.length)]!);
  const upper = hexes.flatMap((h) => env.query('hex.locations', { hex: h }, [h]).filter((l: string) => l !== h));
  if (upper.length) out.push(upper[Math.floor(rand() * upper.length)]!);
  return out;
}

/** The state with a Blaze in `target` and in `count` other hexes (A15.45, B25.4). */
function blazed(p: Position, target: string, rand: () => number, count: number): GameState {
  const hexes = [...statics(p.engine.env(p.state)).map.hexes()].map((h) => h.id).sort();
  const fire: Record<string, FireLoc> = { ...((p.state.ext[FIRE_EXT] as Record<string, FireLoc> | undefined) ?? {}) };
  const since = { turn: p.state.turn, attacker: p.state.attacker };
  for (const loc of [target, ...Array.from({ length: count }, () => hexes[Math.floor(rand() * hexes.length)]!)]) fire[loc] = { flames: [], ...fire[loc], blaze: { since, kindledBy: null } };
  return { ...p.state, ext: { ...p.state.ext, [FIRE_EXT]: fire } };
}

describe('berserk charge routes (ASLRB A15.431, A15.45)', () => {
  it(
    'the bounded search finds the same least MF and first steps as a plain Dijkstra, on cards E, A, D and the berserk test bed',
    () => {
      const positions = [
        ...positionsOf('asl-classic-e', 'route-e', [500]),
        ...positionsOf('asl-classic-a', 'route-a', [250]),
        ...positionsOf('asl-classic-d', 'route-d', [250]),
        ...positionsOf('asl-testbed-hob', 'hob-1', [5, 60], 'hob-berserk-ovr'),
        ...positionsOf('asl-testbed-hob', 'hob-2', [40], 'hob-berserk-fortified'),
        ...chargesOf('hob-3', 'hob-berserk-charge', 2),
        ...chargesOf('hob-4', 'hob-berserk-charge', 2),
      ];
      const rand = mulberry(431);
      const diffs: string[] = [];
      const seen = { searches: 0, unreachable: 0, moving: 0, routes: 0, looser: 0 };
      for (const p of positions) {
        // Cards E and D are searched as they stand (a plain search of their three boards toward a Blazed target runs to
        // the cap over most of the map); card A and the test bed with Blazes too.
        const big = p.label.startsWith('asl-classic-e') || p.label.startsWith('asl-classic-d');
        for (const job of jobsAt(p, rand, 1)) {
          for (const target of targetsFor(p, job, rand, 1)) {
            const states: [string, GameState][] = [['', p.state]];
            if (!big) states.push([' (Blazes)', blazed(p, target, rand, 6)]);
            for (const [how, state] of states) {
              const got: { best: number; first: Set<string> }[] = [];
              for (const loose of [false, true]) {
                // Each search on a fresh copy of the state: nothing cached from another. The reference is the search by
                // MF alone (Dijkstra) the bounded one falls back to.
                const a = searchRoute(p.engine.env({ ...state }), job.units, job.start, target, job.base, loose);
                const b = searchByMf(p.engine.env({ ...state }), job.units, job.start, target, job.base, loose);
                got.push(b);
                seen.searches++;
                if (!Number.isFinite(b.best)) seen.unreachable++;
                if (job.base) seen.moving++;
                if (b.first.size) seen.routes++;
                const fa = [...a.first].sort().join(' ');
                const fb = [...b.first].sort().join(' ');
                if (a.best !== b.best || fa !== fb) diffs.push(`${p.label}${how} ${job.units.join(',')} from ${job.start.key} to ${target}${loose ? ' (loose)' : ''}: ${a.best} [${fa}] vs ${b.best} [${fb}]`);
              }
              if (got[1]!.best < got[0]!.best) seen.looser++;
            }
          }
        }
      }
      expect(diffs).toEqual([]);
      expect(seen.searches, JSON.stringify(seen)).toBeGreaterThan(120);
      for (const k of ['unreachable', 'moving', 'routes', 'looser'] as const) expect(seen[k], JSON.stringify(seen)).toBeGreaterThan(0);
    },
    slow(300_000),
  );
});
