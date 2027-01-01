import { describe, expect, it } from 'vitest';
import type { Action } from '@asl/engine';
import { CLOAK_COMBINE_EVENT, CLOAK_EVENT, CLOAK_SPLIT_EVENT, NO_MOVE, NO_MOVE_OFF, STARSHELL_EVENT, STRAY_EVENT, isCloaked, isConcealed, moveState, statics } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { weightedPicker } from '../../src';
import { isMgOption, isSearchOption, isSpray, turnBoundaryCheck } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/**
 * Weighted random play of a night scenario (ASLRB E1) on its test bed (TB34): the Germans enter Cloaked (E1.4), the Russians
 * start on No Move (E1.21) with HIP and "?" anywhere (E1.2), movement Strays (E1.53), Starshells Illuminate (E1.92).
 * Weighted toward moving at the defence and firing, so Cloaking counters meet it and units on No Move are freed. Every
 * Player Turn boundary is checked clean, units break out of Cloaking counters (E1.422), and after every action each Cloaked unit is
 * concealed (E1.4: "Cloaked units are always concealed") and no unit off the map keeps No Move.
 */
describe('Night in weighted random play (ASLRB E1)', () => {
  it(
    'TB34: Cloaking counters enter, move, Stray and are revealed; No Move comes off',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
      const scenario = scenarioById('asl-testbed-night2')!;
      const pick = weightedPicker((a: Action, _legal, state, engine) => {
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        if (a.type === 'asl.night.uncloak') return 0.2;
        // E1.422: breaking a unit out of a Cloaking counter, and combining counters that meet.
        if (a.type === 'asl.night.cloakSplit') return 0.3;
        if (a.type === 'asl.night.cloakCombine') return 2;
        if (a.type === 'asl.night.starshell') return 0.1;
        if (a.type === 'rally.deploy' || a.type === 'entrench.attempt') return 0.1;
        // The Germans' steps toward the Russians, so Cloaking counters come within the defence's NVR.
        if (a.type === 'move.step') {
          const env = engine.env(state);
          const ms = moveState(env);
          const to = String(a['to']);
          const map = statics(env).map;
          if (!ms?.hex || to.includes(':') || !map.hex(to)) return 5;
          const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
          const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
          return near(to) < near(ms.hex) ? 60 : 3;
        }
        if (a.type === 'move.start' || a.type === 'move.enter') return 30;
        // A shot when one is offered: an attack frees the Location attacked (E1.21) and places Gunflashes (E1.8).
        if (a.type === 'fire' || a.type === 'defFire') return 200;
        return 1;
      });
      for (const seed of [341, 342, 343]) {
        const check = turnBoundaryCheck(`asl-testbed-night2 seed ${seed}`);
        const { state, steps } = playRandom(scenario, `night-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 12000,
          pick,
          onStep: (st, events) => {
            for (const ev of events) {
              const p = ev.payload as Record<string, unknown>;
              if (ev.type === CLOAK_EVENT) bump(`uncloak:${String(p['why'])}`);
              if (ev.type === CLOAK_SPLIT_EVENT) bump('split');
              if (ev.type === CLOAK_COMBINE_EVENT) bump('combine');
              if (ev.type === NO_MOVE_OFF) bump(`free:${String(p['why'])}`);
              if (ev.type === NO_MOVE_OFF) bump('free');
              if (ev.type === STRAY_EVENT) bump(p['ti'] ? 'strayTi' : 'stray');
              if (ev.type === STARSHELL_EVENT && p['at']) bump('starshell');
            }
            check(st, events);
            for (const u of Object.values(st.pieces)) {
              if (isCloaked(u)) expect(isConcealed(u), `${u.id} is Cloaked but not concealed`).toBe(true);
              if (isCloaked(u)) bump('cloakedStep');
              if (u.tags[NO_MOVE] === true && u.loc.kind !== 'hex' && u.loc.kind !== 'eliminated') throw new Error(`${u.id} on No Move off the map`);
            }
          },
        });
        expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      }
      for (const k of ['cloakedStep', 'free', 'stray', 'starshell', 'split']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
    },
    slow(300_000),
  );
});
