import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { CONVOY_EXT, CONVOY_TAG, PLATOONS_EXT, PLATOON_MOVE_EXT, PLATOON_WAITING_EXT, convoyExitBest, moveState, platoonOf, sideToward, statics, vcaOf, type ConvoyExt, type PlatoonMoveState, type PlatoonsExt } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of Convoys (ASLRB E11) on TB35: the German Convoy entering on/after Turn 1 (all, or its lead
 * vehicles), moved by Impulses toward the west edge, leaving its Convoy where E11.251 lets it, the Russians firing at it so
 * that Gaps, split Convoys and the lead-before-rear order (E11.21) come up, and vehicles exiting for the VC (E11.8).
 *
 * Counts Impulses, Convoy splits, vehicles leaving, exits and wins. At each Player Turn boundary, besides the usual checks:
 * no Impulse Movement record nor one waiting (they last their MPh), no MPh-only Convoy record (Stops, lost vehicles), and
 * every Convoy two or more vehicles of its side, each tagged with the Convoy it entered in (E11.1, E11.3).
 */
const RUNS: [string, number][] = [
  ['asl-testbed-convoy', 351],
  ['asl-testbed-convoy', 352],
  ['asl-testbed-convoy', 353],
];

function convoyBoundary(where: string, st: GameState): void {
  expect(st.ext[PLATOON_MOVE_EXT], `${where}: an Impulse Movement record outlived its MPh`).toBeUndefined();
  expect(st.ext[PLATOON_WAITING_EXT], `${where}: a waiting Convoy outlived its MPh`).toBeUndefined();
  const ext = (st.ext[CONVOY_EXT] ?? {}) as ConvoyExt;
  expect(ext.stopped, `${where}: Convoy Stops outlived the MPh`).toBeUndefined();
  expect(ext.lost, `${where}: lost Convoy vehicles outlived the MPh`).toBeUndefined();
  const rec = st.ext[PLATOONS_EXT] as PlatoonsExt | undefined;
  for (const pl of Object.values(rec?.list ?? {})) {
    if (!pl.convoy) continue;
    expect(pl.members.length, `${where}: Convoy ${pl.id} has ${pl.members.length} vehicles`).toBeGreaterThanOrEqual(2);
    for (const id of pl.members) {
      const p = st.pieces[id];
      expect(p?.side, `${where}: Convoy ${pl.id} holds ${id}`).toBe(pl.side);
      expect(typeof p?.tags[CONVOY_TAG], `${where}: ${id} has no Convoy tag`).toBe('string');
      expect(['hex', 'offboard'], `${where}: Convoy ${pl.id} holds ${id} at ${p!.loc.kind}`).toContain(p!.loc.kind);
    }
  }
}

describe('Convoys in random play (ASLRB E11)', () => {
  it(
    'TB35: weighted random play enters the Convoy, moves it by Impulses, splits it at Gaps, leaves it and exits it; every Player Turn boundary is clean',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string, n = 1) => n && (counts[k] = (counts[k] ?? 0) + n);
      const weigh = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
        if (isSpray(a) || isMgOption(a) || isSearchOption(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
        if (a.type === 'platoon.move') return 200;
        if (a.type === 'platoon.act') return 40;
        if (a.type === 'platoon.impulseEnd') return 20;
        if (a.type === 'convoy.leave') return 15;
        if (a.type === 'platoon.leave') return 5;
        if (a.type === 'platoon.end') return 1;
        if (a.type === 'vmove.start') return 30;
        if (a.type === 'move.step') {
          const env = engine.env(state);
          const ms = moveState(env);
          const map = statics(env).map;
          const to = String(a['to']).split(':')[0]!;
          // West, and off the west edge.
          if (map.offboard('W').some((o) => o.id === to)) return 200;
          if (!map.hex(to)) return 2;
          const from = ms?.hex ? map.hex(ms.hex.split(':')[0]!) : null;
          const here = map.hex(to)!;
          return from && here.cube.q < from.cube.q ? 25 : 2;
        }
        if (a.type === 'defFire' || a.type === 'defFire.ordnance' || a.type === 'fire' || a.type === 'fire.ordnance') return 30;
        if (a.type === 'defPass') return 2;
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
        return 1;
      });
      for (const [id, seed] of RUNS) {
        const where = `${id} seed ${seed}`;
        const check = turnBoundaryCheck(where);
        let lastTurn = '';
        const end = playRandom(withoutSnipers(scenarioById(id)!), `convoys-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 2500,
          pick: (legal, st, eng, rand) => {
            const a = weigh(legal, st, eng, rand);
            const bad = eng.validate(st, a);
            if (bad) throw new Error(`${where}: listed but refused: ${JSON.stringify(a)}: ${bad}`);
            return a;
          },
          onStep: (st, events, action) => {
            bump(`a:${action.type}`);
            for (const e of events as LoggedEvent[]) {
              if (e.type === 'asl.platoon.impulse') bump('impulse');
              if (e.type === 'asl.convoy.split') bump('split');
              if (e.type === 'asl.convoy.exit') bump('exit');
              if (e.type === 'asl.platoon.left') bump(`left:${(e.payload as { reason: string }).reason}`);
            }
            check(st, events);
            const turn = `${st.turn}:${st.attacker}`;
            if (st.phase === 'RPh' && turn !== lastTurn) {
              lastTurn = turn;
              convoyBoundary(where, st);
            }
          },
        });
        bump('games');
        if (end.state.result?.winner) bump(`won:${end.state.result.winner}`);
      }
      // CONVOY_COUNTS=1 shows the counts (as a failure: Vitest keeps a passing test's output to itself).
      if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['CONVOY_COUNTS']) expect(JSON.stringify(counts)).toBe('');
      const all = JSON.stringify(counts);
      expect(counts['impulse'] ?? 0, all).toBeGreaterThanOrEqual(20);
      expect(counts['a:platoon.move'] ?? 0, all).toBeGreaterThan(0);
      expect(counts['split'] ?? 0, all).toBeGreaterThan(0);
    },
    slow(900_000),
  );

  it(
    'G: a Convoy driven down the road in line exits 10 vehicles off the west edge in one Convoy, and the Germans win at once (E11.8)',
    () => {
      const scenario = withoutSnipers(scenarioById('asl-classic-g')!);
      const where = 'asl-classic-g seed 1';
      const check = turnBoundaryCheck(where);
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      // Road distance (hexes along road hexsides) of each hex from the west edge.
      let road: Map<string, number> | null = null;
      const roadDist = (engine: Engine, state: GameState) => {
        if (road) return road;
        const map = statics(engine.env(state)).map;
        road = new Map(map.edge('W').map((h) => [h, 0]));
        const queue = [...road.keys()];
        while (queue.length) {
          const h = queue.shift()!;
          for (const n of map.neighbors(h)) if (!road.has(n) && map.roadHexside?.(h, n)) (road.set(n, road.get(h)! + 1), queue.push(n));
        }
        return road;
      };
      const hexOf = (st: GameState, id: string | undefined) => {
        const p = id ? st.pieces[id] : undefined;
        return p?.loc.kind === 'hex' ? p.loc.hex.split(':')[0]! : null;
      };
      const pmOf = (st: GameState) => st.ext[PLATOON_MOVE_EXT] as PlatoonMoveState | undefined;
      // The Convoy's vehicles still moving with it, lead first (E11.1).
      const lineOf = (engine: Engine, st: GameState, id: string) => (platoonOf(engine.env(st), id)?.line ?? []).filter((u) => pmOf(st)?.units.includes(u));
      // VCA v fronts hexsides v-2 and v-1 (D2.11).
      const fronts = (engine: Engine, st: GameState, from: string, to: string, vca: number) => {
        const k = sideToward(statics(engine.env(st)).map, from, to);
        return k === (vca + 4) % 6 || k === (vca + 5) % 6;
      };
      const onward = (engine: Engine, st: GameState, h: string) => {
        const d = roadDist(engine, st);
        const map = statics(engine.env(st)).map;
        return map.neighbors(h).find((n) => map.roadHexside?.(h, n) && (d.get(n) ?? 99) < (d.get(h) ?? 99));
      };
      // A vehicle behind that must turn before it can follow the one ahead holds every vehicle ahead of it: one expenditure
      // an Impulse (D14.31), and a vehicle stepping on alone would leave a Gap (E11.21).
      const heldBehind = (engine: Engine, st: GameState, id: string) => {
        const line = lineOf(engine, st, id);
        for (let i = line.indexOf(id); i >= 0 && i + 1 < line.length; i++) {
          const h = hexOf(st, line[i]);
          const back = hexOf(st, line[i + 1]);
          if (h && back && back !== h && !fronts(engine, st, back, h, vcaOf(st.pieces[line[i + 1]!]!))) return true;
        }
        return false;
      };
      const acted = new Set<string>();
      const impulseKey = (st: GameState) => `${st.turn}:${pmOf(st)?.platoon}:${pmOf(st)?.impulse}`;
      const weigh = weightedPicker((a: Action, legal: Action[], state: GameState, engine: Engine) => {
        const side = a['side'] ?? engine.currentDecision(state)?.owner;
        if (side !== 'ge') {
          // The Russians let the Convoy drive.
          if (a.type === 'defPass' || a.type === 'platoon.pass') return 50;
          if (a.type === 'endPhase') return 20;
          return /fire|ordnance|cc\.|attack/i.test(a.type) ? 0 : 1;
        }
        const pm = pmOf(state);
        if (/fire|ordnance/i.test(a.type) || a.type === 'convoy.leave' || a.type === 'platoon.leave') return 0;
        if (a.type === 'platoon.move') {
          // The whole Convoy: moving only part of it would leave a Gap (E11.21).
          const size = (x: Action) => (x['members'] as string[] | undefined)?.length ?? 1;
          return size(a) === Math.max(...legal.filter((x) => x.type === 'platoon.move' && x['platoon'] === a['platoon']).map(size)) ? 100 : 0;
        }
        if (a.type === 'platoon.act') {
          // Lead first, each vehicle into the hex the one ahead left.
          const v = a['vehicle'] as string;
          const moved = (u: string) => pm?.active === u || acted.has(`${impulseKey(state)}:${u}`);
          const first = lineOf(engine, state, v).find((u) => !moved(u) && legal.some((x) => x.type === 'platoon.act' && x['vehicle'] === u));
          return first === v ? 1000 : 0.001;
        }
        if (a.type === 'platoon.impulseEnd') return 0.01;
        if (a.type === 'platoon.end') return legal.some((x) => x.type === 'move.step' || x.type === 'platoon.impulseEnd') || !pm?.active ? 0.001 : 5;
        if (a.type === 'vmove.stop') return pm ? 0 : 0.2;
        if (a.type === 'vmove.delay') {
          const ms = moveState(engine.env(state));
          return pm ? (ms && heldBehind(engine, state, ms.units[0]!) ? 5e4 : 0) : 0.2;
        }
        if (a.type === 'vmove.start') return 30;
        if (a.type === 'entryStretch.choose') {
          const opts = (scenario.ssr.find((r) => r.module === 'entry-stretch')!.params as { options: { hexes: string[] }[] }).options;
          return roadDist(engine, state).has(opts[a['option'] as number]!.hexes[0]!) ? 100 : 0.01;
        }
        const env = engine.env(state);
        const ms = moveState(env);
        const map = statics(env).map;
        const d = roadDist(engine, state);
        if (a.type === 'vmove.turn' && state.phase === 'MPh') {
          // Turn toward the vehicle ahead where it is next door, else along the road; best a VCA fronting the bend after too.
          const from = ms?.hex?.split(':')[0];
          if (!from) return 0;
          const me = ms!.units[0]!;
          const line = lineOf(engine, state, me);
          const ahead = line.indexOf(me) > 0 ? hexOf(state, line[line.indexOf(me) - 1]) : null;
          const n = ahead && map.neighbors(from).includes(ahead) ? ahead : onward(engine, state, from);
          if (!n || fronts(engine, state, from, n, vcaOf(state.pieces[me]!)) || !fronts(engine, state, from, n, a['vca'] as number)) return 0;
          const n2 = onward(engine, state, n);
          return n2 && fronts(engine, state, n, n2, a['vca'] as number) ? 5e4 : 5e3;
        }
        if (a.type === 'move.step') {
          const to = String(a['to']).split(':')[0]!;
          if (map.offboard('W').some((o) => o.id === to)) return 1e7;
          if (!map.hex(to)) return 0;
          // Never into a hex another vehicle holds: E11.23 multiplies its cost for every member of the Impulse (D14.31).
          if (!ms || env.query('move.stepCost', { ms, to: a['to'] as string }, 1) > 3) return 0;
          if (!ms.hex) {
            // Enter in line order, once the vehicle ahead is onboard and out of the entry hex.
            const line = lineOf(engine, state, ms.units[0]!);
            const ahead = line[line.indexOf(ms.units[0]!) - 1];
            const ah = hexOf(state, ahead);
            return ahead && (!ah || ah === to) ? 0 : d.has(to) ? 1e5 : 0.5;
          }
          const from = ms.hex.split(':')[0]!;
          if (d.has(to) && d.has(from)) return d.get(to)! < d.get(from)! ? (heldBehind(engine, state, ms.units[0]!) ? 0.001 : 4e5) : 0.2;
          return map.hex(to)!.cube.q < map.hex(from)!.cube.q ? 5e4 : 0.2;
        }
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 10;
        return state.phase === 'MPh' ? 0.2 : 1;
      });
      let lastTurn = '';
      const end = playRandom(scenario, 'gexit-1', {
        rand: mulberry(1),
        maxSteps: 6000,
        pick: (legal, st, eng, rand) => {
          const a = weigh(legal, st, eng, rand);
          const bad = eng.validate(st, a);
          if (bad) throw new Error(`${where}: listed but refused: ${JSON.stringify(a)}: ${bad}`);
          return a;
        },
        onStep: (st, events, action) => {
          bump(`a:${action.type}`);
          if (action.type === 'platoon.act') acted.add(`${impulseKey(st)}:${action['vehicle']}`);
          for (const e of events as LoggedEvent[]) if (e.type === 'asl.convoy.split' || e.type === 'asl.convoy.exit') bump(e.type);
          check(st, events);
          const turn = `${st.turn}:${st.attacker}`;
          if (st.phase === 'RPh' && turn !== lastTurn) {
            lastTurn = turn;
            convoyBoundary(where, st);
          }
        },
      });
      const all = JSON.stringify(counts);
      expect(convoyExitBest(end.engine.env(end.state), 2, 'W'), all).toBeGreaterThanOrEqual(10);
      expect(end.state.result?.winner, all).toBe('ge');
    },
    slow(300_000),
  );
});
