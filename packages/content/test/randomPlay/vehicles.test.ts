import { describe, expect, it } from 'vitest';
import { STRAY_HIT_EVENT, T, moveState, sideToward, statics, vehiclesAt } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { tankWeights, turnBoundaryCheck, withoutOpp, overstacks } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/** Weighted random play of the tank forces and the vehicle test bed; every Player Turn boundary is checked clean. */

describe('vehicles in weighted random play', () => {
  it('demo-armor: weighted random play between the tank forces produces shots, Bounding First Fire, To Kill rolls and wrecks', () => {
    const scenario = scenarioById('demo-armor')!;
    let wrecks = 0;
    let toKill = 0;
    let shots = 0;
    let bff = 0;
    // The tanks start in range of each other: often skip the PFPh so they move, and fire on the move.
    const weigh = withoutOpp((a, legal, state, engine) => (state.phase === 'PFPh' && a.type === 'endPhase' ? 20 : tankWeights(a, legal, state, engine)));
    for (const seed of [1, 2]) {
      const check = turnBoundaryCheck(`demo-armor seed ${seed}`);
      const { state, steps } = playRandom(scenario, `armor-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 8000,
        pick: weigh,
        onStep: (s, events, a) => {
          if (a.type === 'vmove.bff' || a.type === 'vmove.bffMg') bff++;
          for (const ev of events) {
            if (ev.type === 'sk3.toKill') toKill++;
            if (ev.type === 'sk2.ordnance.shot') shots++;
          }
          check(s);
        },
      });
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      wrecks += Object.values(state.pieces).filter((p) => p.tags['wreck']).length;
    }
    expect(shots).toBeGreaterThan(10);
    expect(bff).toBeGreaterThan(0);
    expect(toKill).toBeGreaterThan(0);
    expect(wrecks).toBeGreaterThan(0);
  }, slow(60_000));

  it('asl-testbed-vehicles: weighted random play with a tank beneath the P6 trench, a Gun pushed near the roadblock and armor steered at both; every Player Turn boundary is clean', () => {
    // Tuned on dice clear of Sniper drs and Sniper Check windows: the Sniper is not the subject here.
    const scenario = withoutSnipers(scenarioById('asl-testbed-vehicles')!);
    const counts: Record<string, number> = {};
    const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);
    const goal = (state: { attacker: string }) => (state.attacker === 'ge' ? 'uP6' : 'uO9');
    const weigh = withoutOpp((a, _legal, state, engine) => {
      if (overstacks(engine, state, a)) return 0;
      if (a.type === 'fort.place') return 400;
      // A vehicle MG turning its turret or hull to fire (SK4 3.2.4, 7.8): rarely, so the armor fights over the trench and
      // the Gun rather than spraying MG fire all round.
      if ((a.type === 'fire' || a.type === 'defFire') && ((a['decl'] as { tca?: number; vca?: number }).tca !== undefined || (a['decl'] as { vca?: number }).vca !== undefined)) return 0.1;
      // Pushes into the P7 and O8 buildings (their TEM and MF on the DR) fail often: Labor across the turns.
      if (a.type === 'move.manhandle') return ['uP7', 'uO8'].includes(String(a['to'])) ? 200 : 60;
      if (a.type === 'move.start' && a['manhandle']) return 80;
      if (a.type === 'move.start' || a.type === 'vmove.start') return 20;
      if (a.type === 'move.step') {
        const to = String(a['to']);
        if (to.includes(':')) return 1;
        const env = engine.env(state);
        const from = moveState(env)?.hex;
        const map = statics(env).map;
        return from && map.hex(to) && map.distance(to, goal(state)) < map.distance(from, goal(state)) ? 20 : 1;
      }
      if ((a.type === 'fire.ordnance' || a.type === 'defFire.ordnance' || a.type === 'vmove.bff') && (a['shot'] as { targetType: string }).targetType === 'VTT') return 60;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 4;
      return 1;
    });
    const pick: typeof weigh = (legal, state, engine, rand) => {
      const a = weigh(legal, state, engine, rand);
      const bad = engine.validate(state, a);
      if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
      // The T-34 set up beneath the P6 trench (B27.51), the AT Gun's crew and a 4-4-7 beside the roadblock in P8.
      if (a.type === 'setup.place' && a.side === 'ru') {
        const placements = { ...(a['placements'] as Record<string, string>) };
        const id = (def: string) => Object.keys(placements).sort().find((x) => state.pieces[x]?.defId === def);
        const t34 = id('ru.T34M41');
        if (t34) placements[t34] = 'uP6';
        for (const def of ['ru.228c', 'ru.447']) if (id(def)) placements[id(def)!] = 'uP8';
        // The Gun set up in the Open Ground of P8 may not be hidden (A12.34).
        const guns = Object.fromEntries(Object.entries((a['guns'] as Record<string, { ca: number; hip?: boolean }> | undefined) ?? {}).map(([g, spec]) => [g, { ca: spec.ca }]));
        const moved = { ...a, placements, guns, beneath: [...((a['beneath'] as string[] | undefined) ?? []).filter((x) => placements[x] !== undefined), ...(t34 ? [t34] : [])] };
        return engine.validate(state, moved as never) ? a : (moved as typeof a);
      }
      if (a.type !== 'fort.place') return a;
      const map = statics(engine.env(state)).map;
      let trench = false;
      const counters = (a['counters'] as { kind: string; hex: string; hidden: boolean; hexside?: number }[]).map((c) => {
        if (c.kind === 'trench' && !trench) {
          trench = true;
          return { ...c, hex: 'uP6', hidden: false };
        }
        if (c.kind === 'roadblock') return { ...c, hex: 'uO9', hidden: false, hexside: sideToward(map, 'uO9', 'uP8')! };
        return c;
      });
      const moved = { ...a, counters };
      return engine.validate(state, moved as never) ? a : (moved as typeof a);
    };
    for (const seed of [51, 52, 53, 54, 55]) {
      const check = turnBoundaryCheck(`asl-testbed-vehicles seed ${seed}`);
      const { state, steps } = playRandom(scenario, `vehicles-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 9000,
        pick,
        onStep: (st, events, a) => {
          bump(a.type);
          for (const ev of events) {
            if (ev.type === 'asl.hd.hullHit') bump('hd:hullHit');
            if (ev.type === 'sk2.ordnance.shot' && (ev.payload as { target: string; targetType: string }).target === 'uP6' && (ev.payload as { targetType: string }).targetType === 'VTT') bump('hd:shot');
            if (ev.type === 'sk2.gun.manhandle') bump(`push:${(ev.payload as { outcome: string }).outcome}`);
            if (ev.type === 'asl.manhandle.ti') bump('push:ti');
            if (ev.type === 'piece.tagged' && typeof (ev.payload as { tags: Record<string, unknown> }).tags['labor'] === 'string' && String((ev.payload as { tags: Record<string, unknown> }).tags['labor']).startsWith('manhandle:')) bump('push:labor');
            if (ev.type === 'asl.wa.changed' && (ev.payload as { wa: boolean }).wa && st.pieces[(ev.payload as { unit: string }).unit]?.defId.match(/T34|pzivf2|psw/)) bump('wa:vehicle');
          }
          check(st, events);
          // A vehicle beneath the trench never leaves it (B27.52): it is in P6 beneath it, or gone.
          for (const p of Object.values(st.pieces)) {
            if (p.defId !== 'ru.T34M41' || p.loc.kind !== 'hex' || p.tags['wreck'] === true) continue;
            if ((p.loc as { pos?: { ent?: string } }).pos?.ent) expect(p.loc, `${p.id} beneath a trench`).toMatchObject({ hex: 'uP6' });
          }
        },
      });
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    expect(counts['move.manhandle'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['push:ti'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['hd:shot'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['push:labor'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(240_000));

  it('asl-testbed-vehicles: weighted random play stacks the German AFV in one hex and fires at them there on the Vehicle Target Type (A5.2, A5.132); every Player Turn boundary is clean', () => {
    const scenario = withoutSnipers(scenarioById('asl-testbed-vehicles')!);
    const counts: Record<string, number> = {};
    const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);
    const weigh = withoutOpp((a, _legal, state, engine) => {
      if (a.type === 'fort.place') return 400;
      // The abandonment options (D5.411 self-destruction, Removal, scrounging at once) and D10.5 scrounging are another
      // run's subject: this one abandons as it did before they were listed, so its stacks stay manned for the shots at them.
      if (a.type === 'vehicle.abandon' && (a['destroy'] !== undefined || a['scrounge'] !== undefined || a['remove'] !== undefined)) return 0;
      if (a.type === 'rally.scrounge') return 0;
      // A German AFV that regained a "?" out of every LOS (A12.2, Case J/K) drops it (A12.14), so the Vehicle Target Type
      // may be fired at the stack: a VTT needs a vehicle the firer sees.
      if (a.type === 'conceal.drop' && (a['units'] as string[]).some((u) => /pzivf2|psw2341/.test(state.pieces[u]?.defId ?? ''))) return 500;
      // A vehicle MG turning its turret or hull to fire (SK4 3.2.4, 7.8): rarely, so the ordnance keeps firing on the
      // Vehicle Target Type at the stacked AFV.
      if ((a.type === 'fire' || a.type === 'defFire') && ((a['decl'] as { tca?: number; vca?: number }).tca !== undefined || (a['decl'] as { vca?: number }).vca !== undefined)) return 0.1;
      if (a.type === 'vmove.start') {
        const v = state.pieces[a['vehicle'] as string];
        const sharing = !!v && v.loc.kind === 'hex' && vehiclesAt(engine.env(state), (v.loc as { hex: string }).hex, v.side, true).length > 1;
        return sharing ? 0 : state.attacker === 'ge' ? 60 : 5;
      }
      const ms = moveState(engine.env(state));
      const shared = !!ms?.vehicle && !!ms.hex && vehiclesAt(engine.env(state), ms.hex, state.attacker, true).length > 1;
      if (a.type === 'move.step') {
        if (ms?.vehicle) return shared ? 0.5 : overstacks(engine, state, a) ? 400 : 2;
        return overstacks(engine, state, a) ? 20 : 1;
      }
      if (a.type === 'vmove.turn') return 20;
      if ((a.type === 'vmove.stop' || a.type === 'vmove.end') && shared) return 400;
      // No German Prep Fire (a vehicle that fires then may not move); after that everyone fires on the Vehicle Target Type.
      if (state.phase === 'PFPh' && state.attacker === 'ge' && a.type !== 'endPhase') return 0;
      if ((a.type === 'fire.ordnance' || a.type === 'defFire.ordnance' || a.type === 'vmove.bff') && (a['shot'] as { targetType: string }).targetType === 'VTT') {
        const t = String((a['shot'] as { target: string }).target);
        return vehiclesAt(engine.env(state), t, undefined, true).filter((v) => v.side !== a.side).length > 1 ? 400 : 20;
      }
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 2 : 4;
      return 1;
    });
    const pick: typeof weigh = (legal, state, engine, rand) => {
      const a = weigh(legal, state, engine, rand);
      const bad = engine.validate(state, a);
      if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
      const sh = a['shot'] as { targetType?: string; target?: string } | undefined;
      if (sh?.targetType === 'VTT' && vehiclesAt(engine.env(state), sh.target!, undefined, true).filter((v) => v.side !== a.side).length > 1) bump('vttStacked');
      // The two German AFV set up side by side (a setup never overstacks, A2.9), one hex apart from the Russian Gun's view.
      if (a.type === 'setup.place' && a.side === 'ge') {
        const placements = { ...(a['placements'] as Record<string, string>) };
        const id = (def: string) => Object.keys(placements).sort().find((x) => state.pieces[x]?.defId === def);
        if (id('ge.pzivf2')) placements[id('ge.pzivf2')!] = 'uU6';
        if (id('ge.psw2341')) placements[id('ge.psw2341')!] = 'uV6';
        const moved = { ...a, placements };
        return engine.validate(state, moved as never) ? a : (moved as typeof a);
      }
      if (a.type === 'setup.place' && a.side === 'ru') {
        const placements = { ...(a['placements'] as Record<string, string>) };
        const crew = Object.keys(placements).sort().find((x) => state.pieces[x]?.defId === 'ru.228c');
        if (crew) placements[crew] = 'uO6';
        const guns = Object.fromEntries(Object.entries((a['guns'] as Record<string, { ca: number; hip?: boolean }> | undefined) ?? {}).map(([g, spec]) => [g, { ca: spec.ca }]));
        const moved = { ...a, placements, guns };
        return engine.validate(state, moved as never) ? a : (moved as typeof a);
      }
      return a;
    };
    for (const seed of [119, 120, 121, 133, 134, 140, 157]) {
      const check = turnBoundaryCheck(`asl-testbed-vehicles stacking seed ${seed}`);
      const { state, steps } = playRandom(scenario, `vehicle-stacking-${seed}`, {
        // Its units decline the non-OB "?" (A12.12 "may"): the run weighs these rules on the positions it was tuned for.
        noCz: true,
        rand: mulberry(seed),
        maxSteps: 9000,
        pick,
        onStep: (st, events) => {
          for (const ev of events) if (ev.type === STRAY_HIT_EVENT) bump((ev.payload as { hit: string | null }).hit ? 'stray:hit' : 'stray:dr');
          const together = Object.values(st.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'hex' && (p.defId === 'ge.pzivf2' || p.defId === 'ge.psw2341') && p.tags['wreck'] !== true);
          if (st.phase === 'DFPh' && st.attacker === 'ge' && together.length === 2 && (together[0]!.loc as { hex: string }).hex === (together[1]!.loc as { hex: string }).hex) bump('together');
          check(st, events);
        },
      });
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    // The A5.132 dr needs a miss by exactly one here (two vehicles), rare at these ranges: these seeds reach it.
    expect(counts['together'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['vttStacked'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect((counts['stray:dr'] ?? 0) + (counts['stray:hit'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(240_000));
});
