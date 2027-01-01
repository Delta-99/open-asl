import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { PLATOONS_EXT, PLATOON_MOVE_EXT, isMobile, isVehicleDef, moveState, statics, defOf, type PlatoonsExt } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of radioless AFV, platoons and vehicle smoke (ASLRB D13, D14): TB21R (September 1942, radioless T-34
 * M41) and TB29 (June 1944, a radio-equipped PzKpfw IVH platoon), from the start and from their dev fixtures, weighted
 * toward forming platoons, moving them by Impulses, leaving them, Motion attempts, smoke dispensers and vehicular smoke
 * grenades, with the movers drawn toward the enemy so that Impulse-end fire, member losses and gaps come up.
 *
 * Counts platoon formations, Impulses, the held one-DR Bog/Mechanical Reliability checks, members lost or left, platoons
 * dissolved, lone radioless NTC, Motion attempts, grenade attempts and Human Waves with an AFV (D14.332). At each Player Turn boundary, besides the usual
 * checks: no Platoon Movement record (it lasts its MPh, D14.31) and every platoon record's members Mobile AFV of its own
 * side, on the map or waiting offboard (D14.2, D14.22).
 */
/** Scenario, seed, fixture (none: from the setup), step cap. */
type Run = [string, number, string?, number?];
const RUNS: Run[] = [
  ['asl-testbed-radioless', 801],
  ['asl-testbed-radioless', 803, 'platoon-impulses'],
  ['asl-testbed-radioless', 805, 'platoon-lone-ntc'],
  ['asl-testbed-radioless', 806, 'platoon-offboard'],
  ['asl-testbed-radioless', 807, 'platoon-hw-aa'],
  ['asl-testbed-radioless', 808, 'platoon-motion'],
  ['asl-testbed-motion', 809, 'platoon-radio-aa'],
  ['asl-testbed-motion', 810, 'smoke-grenades', 300],
  ['asl-testbed-ordnance', 811, 'smoke-sm-ca'],
];

function platoonBoundary(where: string, engine: Engine, st: GameState): void {
  expect(st.ext[PLATOON_MOVE_EXT], `${where}: a Platoon Movement record outlived its MPh`).toBeUndefined();
  const rec = st.ext[PLATOONS_EXT] as PlatoonsExt | undefined;
  const env = engine.env(st);
  for (const pl of Object.values(rec?.list ?? {})) {
    expect(pl.members.length, `${where}: platoon ${pl.id} has ${pl.members.length} members`).toBeGreaterThanOrEqual(2);
    for (const id of pl.members) {
      const p = st.pieces[id];
      expect(p, `${where}: platoon ${pl.id} names ${id}, which is gone`).toBeDefined();
      expect(p!.side, `${where}: platoon ${pl.id} holds an enemy AFV`).toBe(pl.side);
      expect(isVehicleDef(defOf(env, p!)), `${where}: platoon ${pl.id} holds ${p!.defId}`).toBe(true);
      expect(isMobile(p!), `${where}: platoon ${pl.id} holds ${id}, not Mobile`).toBe(true);
      expect(['hex', 'offboard'], `${where}: platoon ${pl.id} holds ${id} at ${p!.loc.kind}`).toContain(p!.loc.kind);
    }
  }
}

/**
 * `legal()` lists each Human Wave declaration without an AFV (the computer opponent plays none with one): add, for each, the
 * one with an AFV that HW Units begin beneath (D14.332), when the engine takes it.
 */
function withHwAfv(legal: Action[], st: GameState, engine: Engine): Action[] {
  const extra: Action[] = [];
  for (const a of legal) {
    if (a.type !== 'hw.declare' || a['afv']) continue;
    const units = a['units'] as string[];
    const hexes = new Set(units.map((u) => st.pieces[u]?.loc).flatMap((l) => (l?.kind === 'hex' ? [l.hex] : [])));
    for (const v of Object.values(st.pieces)) {
      if (v.side !== a.side || v.loc.kind !== 'hex' || !hexes.has(v.loc.hex) || !isVehicleDef(defOf(engine.env(st), v))) continue;
      const b = { ...a, afv: [v.id] };
      if (!engine.validate(st, b)) extra.push(b);
    }
  }
  return extra.length ? [...legal, ...extra] : legal;
}

describe('radioless AFV, platoons and vehicle smoke in random play (ASLRB D13, D14)', () => {
  it(
    'TB21R, TB29, TB26: weighted random play forms platoons, moves them by Impulses, loses and leaves members, rolls the lone NTC, attempts Motion and smoke; every Player Turn boundary is clean',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string, n = 1) => n && (counts[k] = (counts[k] ?? 0) + n);
      const weigh = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
        if (isSpray(a) || isMgOption(a) || isSearchOption(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
        if (a.type === 'platoon.form') return 120;
        if (a.type === 'platoon.move') return 120;
        if (a.type === 'platoon.act') return 30;
        if (a.type === 'platoon.impulseEnd') return 20;
        if (a.type === 'platoon.leave') return 10;
        if (a.type === 'platoon.end') return 2;
        if (a.type === 'defMotion') return 40;
        if (a.type === 'vmove.smoke' || a.type === 'defSmoke' || a.type === 'vmove.grenades' || a.type === 'defGrenades') return 40;
        if (a.type === 'hw.declare') return a['afv'] ? 2000 : 10;
        if (a.type === 'vmove.start') return 30;
        if (a.type === 'move.step') {
          const env = engine.env(state);
          const ms = moveState(env);
          const map = statics(env).map;
          const to = String(a['to']).split(':')[0]!;
          if (!ms?.hex || !map.hex(to)) return 4;
          const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
          const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
          return near(to) < near(ms.hex.split(':')[0]!) ? 12 : 1;
        }
        if (a.type === 'fire' || a.type === 'defFire' || a.type === 'fire.ordnance' || a.type === 'defFire.ordnance') return 3;
        if (a.type === 'defPass') return 2;
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
        return 1;
      });
      for (const [id, seed, fixture, cap] of RUNS) {
        const where = `${id} seed ${seed}${fixture ? ` ${fixture}` : ''}`;
        const check = turnBoundaryCheck(where);
        let engine: Engine | null = null;
        let lastTurn = '';
        playRandom(withoutSnipers(scenarioById(id)!), fixture ? 'fixture-test' : `platoons-${seed}`, {
          rand: mulberry(seed),
          maxSteps: cap ?? (fixture ? 500 : 1000),
          ...(fixture ? { fixture, reseed: `platoons-${seed}` } : {}),
          pick: (legal, st, eng, rand) => {
            engine = eng;
            const a = weigh(withHwAfv(legal, st, eng), st, eng, rand);
            const bad = eng.validate(st, a);
            if (bad) throw new Error(`${where}: listed but refused: ${JSON.stringify(a)}: ${bad}`);
            return a;
          },
          onStep: (st, events, action) => {
            bump(`a:${action.type}`);
            if (action.type === 'platoon.move' && action['aa']) bump('platoonAa');
            if (action.type === 'hw.declare' && action['afv']) bump('hwAfv');
            for (const e of events as LoggedEvent[]) {
              const p = e.payload as Record<string, unknown>;
              if (e.type === 'asl.platoon.formed') bump('formed');
              if (e.type === 'asl.platoon.impulse') bump('impulse');
              if (e.type === 'asl.platoon.check') bump(`check:${p['kind']}`);
              if (e.type === 'asl.platoon.left') bump(`left:${p['reason']}`);
              if (e.type === 'asl.platoon.dissolved') bump(`dissolved:${p['reason']}`);
              if (e.type === 'asl.platoon.ntc') bump('ntc');
              if (e.type === 'sk3.vehicle.motionAttempt') bump(p['drm'] ? 'motion:drm' : 'motion');
              if (e.type === 'asl.vehicle.grenades') bump(`grenades:${p['placed'] ? 'placed' : 'failed'}`);
              if (e.type === 'sk3.vehicle.smoke') bump(`dispenser${p['caChange'] ? ':ca' : ''}`);
            }
            check(st, events);
            const turn = `${st.turn}:${st.attacker}`;
            if (engine && st.phase === 'RPh' && turn !== lastTurn) {
              lastTurn = turn;
              platoonBoundary(where, engine as Engine, st);
            }
          },
        });
        bump('games');
      }
      // PLATOON_COUNTS=1 shows the counts (as a failure: Vitest keeps a passing test's output to itself).
      if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['PLATOON_COUNTS']) expect(JSON.stringify(counts)).toBe('');
      const sum = (re: RegExp) => Object.entries(counts).filter(([k]) => re.test(k)).reduce((n, [, v]) => n + v, 0);
      const all = JSON.stringify(counts);
      expect(counts['formed'] ?? 0, all).toBeGreaterThan(0);
      expect(counts['impulse'] ?? 0, all).toBeGreaterThanOrEqual(10);
      expect(sum(/^check:/), all).toBeGreaterThan(0);
      expect(sum(/^left:/) + sum(/^dissolved:/), all).toBeGreaterThan(0);
      expect(counts['ntc'] ?? 0, all).toBeGreaterThan(0);
      expect(sum(/^motion/), all).toBeGreaterThan(0);
      expect(sum(/^grenades:/), all).toBeGreaterThan(0);
      expect(sum(/^dispenser/), all).toBeGreaterThan(0);
      expect(counts['hwAfv'] ?? 0, all).toBeGreaterThanOrEqual(1);
    },
    slow(900_000),
  );
});
