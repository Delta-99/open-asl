import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { driftOf, driftSources, firerLos, locOf, moveState, smoke12Counters, smoke58Counters, statics, windOf } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of SMOKE and WP (ASLRB A24, A25.34): T20 from the start and from each of its fixtures, weighted
 * toward every grenade throw `legal()` lists (Smoke and WP, into each Location), ordnance Smoke and WP, smoke dispensers,
 * and stacks walking toward the enemy so that ADJACENT Locations come up.
 *
 * Counts grenade attempts by kind, Location and result, ordnance shots by ammunition, dispenser uses, WP NMC by source, WP Flame DR, drift chains made and removed by
 * cause. After every action, the invariants of drift (A24.61): every drifting counter's source is on the board, the wind
 * is a Mild Breeze in the drift's direction, and the counter lies within its source's DRM of it; no ½" grenade counter
 * outside a Movement Phase (they come off as it ends, A24.11); at every turn boundary the usual checks, among them no WP
 * Flame record (A24.32: its DR comes at the end of the MPh).
 */
describe('SMOKE and WP in random play (ASLRB A24, A25.34)', () => {
  it(
    'TB20: weighted random play throws Smoke and WP grenades, fires ordnance Smoke and WP, and keeps every drift with its source',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string, n = 1) => n && (counts[k] = (counts[k] ?? 0) + n);
      const id = 'asl-testbed-smoke';
      const weigh = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
        if (isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
        if (isSearchOption(a)) return 0;
        if (a.type === 'move.smoke') return a['wp'] ? 250 : a['loc'] ? 200 : 120;
        if (a.type === 'fire.ordnance') {
          const shot = a['shot'] as { ammo?: string; weapon: string; target: string };
          if (shot.ammo !== 'WP' && shot.ammo !== 'SMOKE') return 4;
          // Most targets a Gun may be fired at lie out of its LOS (the shot is then lost): prefer those it sees.
          const env = engine.env(state);
          const from = locOf(state, state.pieces[shot.weapon]!);
          const sees = !!from && firerLos(env, from, { target: shot.target }).clear;
          return (shot.ammo === 'WP' ? 200 : 150) * (sees ? 1 : 0.02);
        }
        if (a.type === 'vmove.smoke') return 120;
        if (a.type === 'fire' || a.type === 'defFire') return 3;
        if (a.type === 'defPass') return 2;
        if (a.type === 'move.start') return 8;
        if (a.type === 'vmove.start') return 4;
        if (a.type === 'move.step') {
          const env = engine.env(state);
          const ms = moveState(env);
          const map = statics(env).map;
          const to = String(a['to']).split(':')[0]!;
          if (!ms?.hex || !map.hex(to)) return 1;
          const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
          const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
          return near(to) < near(ms.hex.split(':')[0]!) ? 12 : 1;
        }
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
        return 1;
      });
      const runs: [number, string?][] = [[601], [602], [603, 'smoke-breeze'], [604, 'smoke-locations'], [605, 'wp-grenade'], [606, 'wp-own'], [607, 'wp-concealed'], [608, 'wp-flame'], [609, 'smoke-drift'], [610, 'wp-ordnance']];
      for (const [seed, fixture] of runs) {
        const where = `${id} seed ${seed}${fixture ? ` ${fixture}` : ''}`;
        const check = turnBoundaryCheck(where);
        let engine: Engine | null = null;
        const { steps } = playRandom(withoutSnipers(scenarioById(id)!), fixture ? 'fixture-test' : `smoke-${seed}`, {
          rand: mulberry(seed),
          maxSteps: fixture ? 500 : 900,
          ...(fixture ? { fixture, reseed: `smoke-${seed}` } : {}),
          pick: (legal, st, eng, rand) => {
            engine = eng;
            const a = weigh(legal, st, eng, rand);
            const bad = eng.validate(st, a);
            if (bad) throw new Error(`${where}: listed but refused: ${JSON.stringify(a)}: ${bad}`);
            return a;
          },
          onStep: (st, events, action) => {
            if (action.type === 'vmove.smoke') bump('dispenser');
            if (action.type === 'fire.ordnance') bump(`ordnance:${(action['shot'] as { ammo?: string }).ammo ?? 'HE'}`);
            for (const e of events as LoggedEvent[]) {
              const p = e.payload as Record<string, unknown>;
              if (e.type === 'sk1.move.smoke') bump(`grenade:${p['wp'] ? 'wp' : 'smoke'}:${p['loc'] ? 'loc' : 'hex'}:${p['placed'] ? 'placed' : 'failed'}`);
              if (e.type === 'sk2.smoke.placed') bump(`ordnancePlaced:${p['kind']}${p['dispersed'] ? ':dispersed' : ''}`);
              if ((e.type === 'sk2.ordnance.shot' || e.type === 'sk2.ordnance.noLos') && (p['ammo'] === 'SMOKE' || p['ammo'] === 'WP')) bump(`${e.type === 'sk2.ordnance.noLos' ? 'noLos' : 'shot'}:${p['ammo']}`);
              if (e.type === 'sk2.ordnance.ammo' && (p['ammo'] === 'SMOKE' || p['ammo'] === 'WP')) bump(`depletion:${p['ammo']}:${p['result']}`);
              if (e.type === 'asl.wp.nmc') bump(`wpNmc:${p['source']}`);
              if (e.type === 'asl.fire.attackFlame' && p['source'] === 'wp') bump('wpFlame');
              if (e.type === 'asl.smoke.drift') bump(`drift:${p['kind']}`);
              if (e.type === 'asl.smoke.driftGone') bump(`driftGone:${p['reason']}`);
            }
            if (!engine) return check(st, events);
            const env = (engine as Engine).env(st);
            // A24.61: every drifting counter's source is on the board, in the wind it drifted in, within its source's DRM.
            const map = statics(env).map;
            const sources = new Map(driftSources(env).map((x) => [x.source, x]));
            const wind = windOf(env);
            for (const [hex, m] of Object.entries(st.hexMarkers)) {
              for (const c of smoke58Counters(m)) {
                const d = driftOf(c.side);
                if (!d) continue;
                const src = sources.get(d.source);
                expect(src, `${where}: ${hex} drifts from ${d.source}, which is gone`).toBeDefined();
                expect([wind.force, wind.dir], `${where}: ${hex} drifts in a wind that has changed`).toEqual(['breeze', d.dir]);
                expect(map.distance(d.loc.split(':')[0]!, hex), `${where}: ${hex} is further from ${d.source} than its DRM`).toBeLessThanOrEqual(src!.drm);
              }
              // A24.11: the ½" grenade counters come off as the MPh ends.
              if (st.phase !== 'MPh') expect(smoke12Counters(m), `${where}: a grenade counter in ${hex} after the MPh`).toEqual([]);
            }
            check(st, events);
          },
        });
        bump('games');
        expect(steps, where).toBeGreaterThan(0);
      }
      // SMOKE_COUNTS=1 shows the counts (as a failure: Vitest keeps a passing test's output to itself).
      if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['SMOKE_COUNTS']) expect(JSON.stringify(counts)).toBe('');
      const sum = (re: RegExp) => Object.entries(counts).filter(([k]) => re.test(k)).reduce((n, [, v]) => n + v, 0);
      expect(sum(/^grenade:smoke:/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^grenade:wp:.*:placed$/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^grenade:.*:loc:/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['wpNmc:grenade'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^ordnancePlaced:/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['wpFlame'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^drift:/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^driftGone:/), JSON.stringify(counts)).toBeGreaterThan(0);
    },
    slow(300_000),
  );
});
