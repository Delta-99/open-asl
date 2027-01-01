import { describe, expect, it } from 'vitest';
import { moveState, statics } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption, isCz58Option } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/** Weighted random play of Voluntary Break, Disruption, Fanaticism, Ammunition Shortage and Rout by Location. */

describe('Voluntary Break, Disruption, Fanaticism and Ammunition Shortage in random play (ASLRB A10.41, A19.12, A10.8, A19.131)', () => {
  /**
   * T10, weighted toward breaking voluntarily when offered, toward fire at a Location holding a unit at the end of its
   * Replacement chain (the 4-2-6s and the 6+1: Disruption at ELR 1) and toward German fire (an Original 12 under the
   * Ammunition Shortage), and toward closing with the enemy. Counts Voluntary Breaks, Disruptions and surrenders, checks
   * of Fanatic units, Original 12s under the shortage and the underscored 8-3-8's split; every offered action must be
   * accepted and every Player Turn boundary clean (no Voluntary Break step outlives its RtPh, no Disrupted unit unbroken).
   */
  it('TB10: weighted random play breaks voluntarily, Disrupts, surrenders, checks Fanatic units and Replaces under the shortage', () => {
    const counts: Record<string, number> = {};
    const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);
    const chainEnd = new Set(['ru.426', 'ru.226h', 'ru.L61']);
    const weigh = weightedPicker((a, _legal, state, engine) => {
      if (isSearchOption(a) || isSpray(a) || isMgOption(a) || isCz58Option(a) || a.type === 'fire.opportunity') return 0;
      if (a.type === 'rout.volBreak') return 3;
      if (a.type === 'rout.volBreakDone') return 20;
      if (a.type === 'fire' || a.type === 'defFire') {
        const target = (a['decl'] as { target?: string } | undefined)?.target;
        const there = Object.values(state.pieces).filter((p) => p.loc.kind === 'hex' && (p.loc.level ? `${p.loc.hex}:${p.loc.level}` : p.loc.hex) === target);
        const units = (a['decl'] as { units?: string[] }).units ?? [];
        return (there.some((p) => chainEnd.has(p.defId)) ? 300 : 20) + (state.pieces[units[0] ?? '']?.side === 'ge' ? 100 : 0);
      }
      if (a.type === 'move.step') {
        const ms = moveState(engine.env(state));
        const to = String(a['to']);
        const map = statics(engine.env(state)).map;
        if (!ms?.hex || to.includes(':') || !map.hex(to)) return 1;
        const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
        const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
        return near(to) < near(ms.hex) ? (near(to) <= 2 ? 6 : 20) : 1;
      }
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 2;
    });
    const runs: [string, number, string?][] = [['asl-testbed-morale', 121], ['asl-testbed-morale', 122], ['asl-testbed-morale', 123], ['asl-testbed-morale', 127], ['asl-testbed-morale', 128], ['asl-testbed-morale', 143], ['asl-testbed-morale', 124, 'disrupted'], ['asl-testbed-morale', 125, 'vol-break'], ['asl-testbed-morale', 126, 'ammo-shortage']];
    for (const [id, seed, fixture] of runs) {
      // Tuned on dice clear of Sniper drs and Sniper Check windows: the Sniper is not the subject here.
      const scenario = withoutSnipers(scenarioById(id)!);
      const check = turnBoundaryCheck(`${id} seed ${seed}`);
      const { state, steps } = playRandom(scenario, fixture ? 'fixture-test' : `morale-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 9000,
        ...(fixture ? { fixture } : {}),
        pick: (legal, st, engine, rand) => {
          const a = weigh(legal, st, engine, rand);
          const bad = engine.validate(st, a);
          if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
          return a;
        },
        onStep: (st, events) => {
          for (const e of events) {
            if (e.type === 'asl.volBreak') bump('volBreak');
            if (e.type === 'asl.disrupted') bump('disrupted');
            if (e.type === 'asl.surrender') bump('surrender');
            if (e.type === 'asl.ammoShortage') bump('ammoShortage');
            if (e.type === 'asl.elr.split') bump('split');
            if (e.type === 'sk1.check' && (e.payload as { outcome: string }).outcome === 'broken') bump('brokenMc');
            if (e.type === 'sk1.check' && st.pieces[(e.payload as { unit: string }).unit]?.tags['fanatic'] === true) bump('fanaticCheck');
          }
          check(st, events);
        },
      });
      expect(state.result, `${id} seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    for (const k of ['volBreak', 'disrupted', 'surrender', 'ammoShortage', 'fanaticCheck']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
  }, slow(600_000));
});

describe('Rout by Location and the designated destination in random play (ASLRB A10.5, A10.51, A10.52)', () => {
  /**
   * T1 from the rout fixtures and from the start, weighted toward breaking voluntarily, toward the rout steps that change
   * level (the stairs, a building's upper floor) and toward Low Crawl. Counts designations, re-figured destinations,
   * routs up or down the stairs and Low Crawls; every offered action must be accepted and every Player Turn boundary
   * clean (no rout record outlives its RtPh).
   */
  it('TB1: weighted random play designates, re-figures, routs up the stairs and Low Crawls; every Player Turn boundary is clean', () => {
    const counts: Record<string, number> = {};
    const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);
    const weigh = weightedPicker((a, _legal, state, engine) => {
      if (isSearchOption(a) || isSpray(a) || isMgOption(a) || isCz58Option(a) || a.type === 'fire.opportunity') return 0;
      if (a.type === 'rout.volBreak') return 6;
      if (a.type === 'rout.volBreakDone') return 10;
      // A destination ADJACENT to an enemy the router may not have seen: arriving, it is re-figured (A10.51).
      if (a.type === 'rout.designate') {
        const to = String(a['to']);
        const map = statics(engine.env(state)).map;
        const beside = !to.includes(':') && Object.values(state.pieces).some((p) => p.side !== state.pieces[String(a['unit'])]?.side && p.loc.kind === 'hex' && map.distance(p.loc.hex, to) === 1);
        return beside ? 200 : 10;
      }
      if (a.type === 'rout.step') return String(a['to']).includes(':') ? 30 : a['lowCrawl'] ? 4 : 10;
      if (a.type === 'rout.stop') return 4;
      if (a.type === 'move.step') {
        const ms = moveState(engine.env(state));
        const to = String(a['to']);
        const map = statics(engine.env(state)).map;
        if (!ms?.hex || to.includes(':') || !map.hex(to)) return 1;
        const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
        const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
        return near(to) < near(ms.hex) ? (near(to) <= 1 ? 4 : 20) : 1;
      }
      if (a.type === 'fire' || a.type === 'defFire') return 30;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 2;
    });
    const runs: [number, string?][] = [[141], [142], [143], [144, 'rout-levels'], [145, 'rout-designate'], [146, 'rout-refigure'], [147, 'rout-trigger'], [148, 'rout-levels']];
    for (const [seed, fixture] of runs) {
      const id = 'asl-testbed';
      const scenario = scenarioById(id)!;
      const check = turnBoundaryCheck(`${id} seed ${seed}${fixture ? ` ${fixture}` : ''}`);
      // The pixel LOS the app plays with: the fixtures' Voluntary Breaks and re-figures turn on it.
      const { state, steps } = playRandom(scenario, fixture ? 'fixture-test' : `rout-${seed}`, {
        los: 'pixel',
        rand: mulberry(seed),
        maxSteps: 9000,
        ...(fixture ? { fixture } : {}),
        pick: (legal, st, engine, rand) => {
          const a = weigh(legal, st, engine, rand);
          const bad = engine.validate(st, a);
          if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
          return a;
        },
        onStep: (st, events) => {
          for (const e of events) {
            if (e.type !== 'sk1.rout.state') continue;
            const p = e.payload as { designated?: unknown; step?: { loc?: string; lowCrawl?: boolean; refigured?: unknown } };
            if (p.designated) bump('designate');
            if (p.step?.refigured) bump('refigure');
            if (p.step?.loc?.includes(':')) bump('upstairs');
            if (p.step?.lowCrawl) bump('lowCrawl');
          }
          check(st, events);
        },
      });
      expect(state.result, `${id} seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    for (const k of ['designate', 'refigure', 'upstairs', 'lowCrawl']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
  }, slow(900_000));
});
