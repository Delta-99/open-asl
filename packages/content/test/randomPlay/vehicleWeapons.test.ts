import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { isSaPiece, isVehicleFtPiece } from '@asl/rules';
import { mulberry, playRandom, scenarioById } from '../../src';
import { overstacks, turnBoundaryCheck, withoutOpp } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/*
 * Weighted random play of vehicle Secondary Armament and vehicular FT on the TB29 test bed (ASLRB D1.34, D1.8, D3.6, D1.22):
 * the M3 Medium's bow 75 SA, the PzKpfw III(Fl)'s turret FT, and Small Arms at the Marder III(t)H. The SA and FT fire often;
 * every Player Turn boundary is checked clean.
 */
type Decl = { units: string[]; sw: string[] };
type Shot = { weapon: string };

describe('vehicle SA and FT in weighted random play', () => {
  it('asl-testbed-motion: the SA and the FT fire, and clean turn boundaries', () => {
    const id = 'asl-testbed-motion';
    const scenario = withoutSnipers(scenarioById(id)!);
    const counts: Record<string, number> = {};
    const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);
    let before: { engine: Engine; state: GameState } | null = null;
    const weaponOf = (engine: Engine, state: GameState, a: Action): 'sa' | 'ft' | null => {
      const env = engine.env(state);
      const shot = a['shot'] as Shot | undefined;
      const decl = a['decl'] as Decl | undefined;
      const ids = shot ? [shot.weapon] : (decl?.sw ?? []);
      for (const w of ids) {
        const p = state.pieces[w];
        if (p && isSaPiece(env, p)) return 'sa';
        if (p && isVehicleFtPiece(env, p)) return 'ft';
      }
      return null;
    };
    const weigh = withoutOpp((a, _legal, state, engine) => {
      before = { engine, state };
      if (overstacks(engine, state, a)) return 0;
      const w = weaponOf(engine, state, a);
      if (w === 'sa') return 40;
      if (w === 'ft') return 60;
      // The flame tank drives at the enemy: its FT reaches one hex (two at Long Range).
      const ftTank = Object.values(state.pieces).find((p) => p.loc.kind === 'held' && isVehicleFtPiece(engine.env(state), p))?.loc as { by: string } | undefined;
      const tank = ftTank && state.pieces[ftTank.by];
      // It never Prep Fires its other weapons: the Prep Fire counter (A3.2) would keep it from moving in the MPh.
      if (tank && state.phase === 'PFPh' && (a.type === 'fire' || a.type === 'fire.ordnance')) {
        const shot = a['shot'] as Shot | undefined;
        const decl = a['decl'] as Decl | undefined;
        const ids = shot ? [shot.weapon] : [...(decl?.units ?? []), ...(decl?.sw ?? [])];
        const byTank = (id: string) => id === tank.id || (state.pieces[id]?.loc.kind === 'held' && (state.pieces[id]!.loc as { by: string }).by === tank.id);
        if (ids.some(byTank)) return 0;
      }
      // Nor does it change its VCA/TCA in the PFPh without firing: a vehicle that does may not move in that MPh.
      if (a.type === 'vehicle.face' && tank && a['vehicle'] === tank.id && state.phase === 'PFPh') return 0;
      if (a.type === 'fire' || a.type === 'defFire' || a.type === 'fire.ordnance') return 4;
      if (a.type === 'vmove.start') return tank && a['vehicle'] === tank.id ? 40 : 6;
      if (a.type === 'vehicle.abandon' && tank && a['vehicle'] === tank.id) return 0;
      // Turning in place lets it step on toward the enemy (a vehicle moves within its VCA, D2.11).
      if (a.type === 'vmove.turn' && tank && (state.ext['sk1.move'] as { units?: string[] } | undefined)?.units?.[0] === tank.id) return 12;
      if (a.type === 'move.step' && tank?.loc.kind === 'hex') {
        const map = engine.env(state).statics as { map: { distance(a: string, b: string): number; hex(h: string): unknown } };
        const from = tank.loc.hex;
        const to = String(a['to']).split(':')[0]!;
        const enemies = Object.values(state.pieces).filter((p) => p.side !== tank.side && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
        const near = (h: string) => Math.min(...enemies.map((e) => map.map.distance(h, e)));
        // A step off the map (an exit) has no distance to weigh.
        if (enemies.length && map.map.hex(to) && map.map.distance(from, to) === 1 && near(to) < near(from)) return 40;
        return 4;
      }
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 1;
    });
    for (const seed of [111, 112]) {
      const check = turnBoundaryCheck(`${id} seed ${seed}`);
      playRandom(scenario, `vehicle-weapons-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 3500,
        pick: weigh,
        onStep: (s, events, a: Action) => {
          check(s, events);
          const b = before as { engine: Engine; state: GameState } | null;
          if (!b) return;
          const w = weaponOf(b.engine, b.state, a);
          if (w) bump(w);
        },
      });
    }
    expect(counts['sa'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
    expect(counts['ft'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
  }, slow(300_000));
});
