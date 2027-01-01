import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { CZ_WINDOW, czLook, defOf, hasLos, isCz, isCz5, isConcealed, isVehicleDef, locKey, moveState, statics } from '@asl/rules';
import { mulberry, newGame, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of concealed vehicles and Guns, 5/8" "?" and full HIP (ASLRB A12.2, A12.11, A12.121's vehicle row,
 * A12.3-A12.34, A12.41, A10.533, D9.4): T17 from the start and from each of its fixtures, weighted toward vehicles moving
 * near "?", 5/8" Dummy stacks moving as vehicles, the Vehicle Target Type at 5/8" stacks, hidden units' acts, vehicles
 * entering Locations the card lets the Russians hide in, routs beside them, and both answers of every window.
 *
 * Counts "?" lost and gained by vehicles per Case; 5/8" Dummy moves and removals by reason; D9.4 settlements; the force-out
 * of a hidden Gun and of a hidden vehicle on a road; hidden units beneath a "?" by act; PAATCs taken by hidden units;
 * Interdict forfeits and re-opened routs. After every action: every concealed vehicle's stack shown as a 5/8" stack, no
 * lone "?", one concealed stack per side and Location, no "?" on a wreck, no window open as a Player Turn begins; at every
 * turn boundary the usual checks.
 */
describe('Concealed vehicles and Guns in random play (ASLRB A12.2, A12.11, A12.3, A12.41)', () => {
  it(
    'TB17: weighted random play hides, conceals and reveals vehicles and Guns, drives 5/8" Dummy stacks and keeps the "?" arithmetic whole',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string, n = 1) => n && (counts[k] = (counts[k] ?? 0) + n);
      const id = 'asl-testbed-concealment-vehicles';
      // The ruleset's engine, to read counter definitions from any state of the runs.
      const { engine: E } = newGame(scenarioById(id)!, 'czv');
      const enemyCzLocs = (state: GameState) =>
        new Set(Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex' && (isCz(p) || isConcealed(p) || p.tags['hip'] === true)).map((p) => locKey(p.loc as never)));
      const enemyBig = (state: GameState) => new Set(Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex' && isCz5(p)).map((p) => locKey(p.loc as never)));
      /** Whether the weapon's Location has a LOS to the target (a shot declared out of LOS is wasted, A6.11). */
      const seen = (engine: Engine, state: GameState, weapon: string, target: string) => {
        const w = state.pieces[weapon];
        const at = w?.loc.kind === 'held' ? state.pieces[w.loc.by]?.loc : w?.loc;
        return at?.kind === 'hex' && hasLos(engine.env(state), locKey(at), target);
      };
      /** Whether a 5/8" stack (that may be an AFV, D9.4) stands between two hexes, on the line from one to the other. */
      const throughBig = (engine: Engine, state: GameState, from: string, to: string) => {
        const map = statics(engine.env(state)).map;
        const t = to.split(':')[0]!;
        const d = map.distance(from, t);
        const env = engine.env(state);
        return Object.values(state.pieces).some(
          (p) => p.loc.kind === 'hex' && p.loc.hex !== from && p.loc.hex !== t && (isCz5(p) || (isConcealed(p) && isVehicleDef(defOf(env, p)))) && map.distance(from, p.loc.hex) + map.distance(p.loc.hex, t) === d,
        );
      };
      const weigh = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
        if (isSearchOption(a) || isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity') return 0;
        // The setup's OB "?" taken 5/8" (A12.2), mostly: the default lists it second.
        if (a.type.startsWith('setup.')) return a['big'] !== undefined || a['dummies58'] !== undefined ? 8 : 2;
        if (a.type === 'cz.movesAs') return 400;
        if (a.type === 'hip.comeOut') return 1.5;
        if (a.type === 'rout.volBreak') return 0.4;
        if (a.type === 'conceal.drop') return 0.05;
        // Every window answered both ways (A12.1 footnote 18): the choices weigh alike.
        if (a.type === 'cz.window' || a.type === 'cz.strip') return 5;
        if (a.type === 'vmove.start') return 40;
        if (a.type === 'move.start') {
          const units = a['units'] as string[];
          return units.some((u) => state.pieces[u]?.tags['hip'] === true) ? 30 : units.some((u) => isCz(state.pieces[u])) ? 20 : 6;
        }
        if (a.type === 'move.step') {
          const ms = moveState(engine.env(state));
          const to = String(a['to']).split(':')[0]!;
          const map = statics(engine.env(state)).map;
          if (!ms?.hex || !map.hex(to)) return 1;
          // Toward the enemy's "?" and the Locations it may hide in: a vehicle entering one takes the PAATC window (A12.41).
          if (enemyCzLocs(state).has(to)) return ms.vehicle ? 300 : 60;
          const targets = [...enemyCzLocs(state)].map((l) => l.split(':')[0]!);
          if (!targets.length) return 3;
          const near = (h: string) => Math.min(99, ...targets.map((e) => map.distance(h, e)));
          return near(to) < near(ms.hex.split(':')[0]!) ? (ms.vehicle ? 25 : 12) : 1;
        }
        if (/^(fire|defFire)\.ordnance$|^vmove\.bff$/.test(a.type)) {
          const shot = a['shot'] as { weapon: string; target: string; targetType: string } | undefined;
          // The Vehicle Target Type at a 5/8" stack in the firer's LOS (C3.31; A12.11 a hit removes a Dummy stack).
          if (shot && shot.targetType === 'VTT' && enemyBig(state).has(shot.target)) return seen(engine, state, shot.weapon, shot.target) ? 150 : 0.5;
          return shot && enemyCzLocs(state).has(shot.target) ? 30 : 6;
        }
        if (a.type === 'fire' || a.type === 'defFire') {
          const decl = a['decl'] as { target?: string; units?: string[] } | undefined;
          const units = decl?.units ?? [];
          // Through a 5/8" stack that may be an AFV: its secret +1 Hindrance, settled if it decides (D9.4).
          const from = units.map((u) => state.pieces[u]?.loc).find((l) => l?.kind === 'hex') as { hex: string } | undefined;
          if (from && decl?.target && throughBig(engine, state, from.hex, decl.target)) return 60;
          // A hidden unit's fire places it beneath a "?" first (A12.31), at 17 or more hexes it may keep it (A12.14).
          if (units.some((u) => state.pieces[u]?.tags['hip'] === true)) return 40;
          return decl?.target && enemyCzLocs(state).has(decl.target) ? 12 : 3;
        }
        // A rout ending beside a hidden enemy unit: its forfeit then re-opens the rout (A10.533; Q&A [K33] to A10.5 & A12.3).
        if (a.type === 'rout.step' || a.type === 'rout.stop') {
          const map = statics(engine.env(state)).map;
          const at = a.type === 'rout.step' ? String(a['to']).split(':')[0]! : (state.pieces[String(a['unit'])]?.loc as { hex?: string } | undefined)?.hex;
          const besideHidden = !!at && Object.values(state.pieces).some((p) => p.side !== state.pieces[String(a['unit'])]?.side && p.tags['hip'] === true && p.loc.kind === 'hex' && map.distance(p.loc.hex, at) === 1);
          return besideHidden ? (a.type === 'rout.stop' ? 200 : 40) : 2;
        }
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
        return 2;
      });
      const invariant = (engine: Engine, state: GameState, where: string) => {
        const env = engine.env(state);
        const byStack = new Map<string, { cz: number; real: number; bigUnit: boolean }>();
        for (const p of Object.values(state.pieces)) {
          if (p.loc.kind !== 'hex') continue;
          if (p.tags['wreck'] === true) expect(p.tags['concealed'], `${where}: a "?" on the wreck ${p.id}`).toBeUndefined();
          const k = `${p.side}|${locKey(p.loc)}`;
          const e = byStack.get(k) ?? { cz: 0, real: 0, bigUnit: false };
          if (isCz(p)) e.cz++;
          else if (isConcealed(p) && p.tags['hip'] !== true && !/LMG|MMG|HMG|\.AT/.test(p.defId) && !p.defId.includes('.mg') && p.loc.kind === 'hex') {
            e.real++;
            if (isVehicleDef(defOf(env, p))) e.bigUnit = true;
          }
          byStack.set(k, e);
        }
        for (const [k, e] of byStack) {
          expect(e.cz === 1 && e.real === 0, `${where}: a lone "?" at ${k}`).toBe(false);
          expect(e.real > 0 && e.cz === 0, `${where}: concealed units with no "?" at ${k}`).toBe(false);
          // A stack holding a vehicle shows as a 5/8" stack whatever "?" is on top (A12.2: the 5/8" counter beneath shows).
          const [side, loc] = k.split('|') as [string, string];
          if (e.bigUnit) expect(czLook(env, loc, side).big, `${where}: a concealed vehicle not shown as a 5/8" stack at ${k}`).toBe(true);
        }
      };
      const runs: [number, string?][] = [
        [301],
        [303, 'cz58-move'],
        [304, 'cz58-dummy'],
        [306, 'cz58-fire'],
        [307, 'hip-vehicle-entry'],
        [308, 'hip-vehicle-entry'],
        [310, 'hip-acts'],
        [311, 'cz58-force'],
        [315, 'cz58-force'],
        [318, 'cz58-hinder'],
        [320, 'cz58-hinder'],
        [321, 'cz58-hinder'],
        [313, 'hip-rout'],
        [316, 'hip-rout'],
      ];
      for (const [seed, fixture] of runs) {
        const check = turnBoundaryCheck(`${id} seed ${seed}${fixture ? ` ${fixture}` : ''}`);
        let before: GameState | null = null;
        const { state, steps } = playRandom(withoutSnipers(scenarioById(id)!), fixture ? 'fixture-test' : `czv-${seed}`, {
          rand: mulberry(seed),
          maxSteps: 700,
          ...(fixture ? { fixture, reseed: `czv-${seed}` } : {}),
          pick: (legal, st, eng, rand) => {
            const a = weigh(legal, st, eng, rand);
            const bad = eng.validate(st, a);
            if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
            before = st;
            if (a.type === 'cz.movesAs') bump('dummyMovesAs');
            if (a.type === 'hip.comeOut') bump('comeOut');
            if (a.type.startsWith('setup.') && (a['big'] !== undefined || a['dummies58'] !== undefined)) bump('setup58');
            if (a.type === 'cz.window') {
              const d = eng.currentDecision(st)!;
              const w = (d.data as { window: string }).window;
              const c = a['choice'] as { yes?: boolean; units?: string[]; locs?: string[] };
              if (w === 'interdict' && (c.units?.length ?? 0) > 0) bump('interdict:hiddenForfeit');
              if (w === 'interdict' && (c.locs?.length ?? 0) > 0) bump('interdict:stackForfeit');
              if (w === 'forceOut' && c.yes) bump('forceOut:yes');
              if (w === 'paatc' && ((d.data as { units?: string[] }).units?.length ?? 0) > 0) bump(`paatc:hiddenOwners:${c.yes ? 'reveal' : 'take'}`);
            }
            const shot = a['shot'] as { target: string; targetType: string } | undefined;
            if (shot?.targetType === 'VTT' && [...Object.values(st.pieces)].some((p) => p.side !== a.side && isCz5(p) && p.loc.kind === 'hex' && locKey(p.loc) === shot.target)) {
              bump('vttAt58');
            }
            if (a.type === 'fire' || a.type === 'defFire') {
              const decl = a['decl'] as { target?: string; units?: string[] };
              const from = (decl.units ?? []).map((u) => st.pieces[u]?.loc).find((l) => l?.kind === 'hex') as { hex: string } | undefined;
              if (from && decl.target && throughBig(eng, st, from.hex, decl.target)) bump('fireThroughBig');
            }
            return a;
          },
          onStep: (st, events, action) => {
            for (const e of events as LoggedEvent[]) {
              const p = e.payload as Record<string, unknown>;
              const veh = (units: unknown) =>
                (units as string[] | undefined)?.some((u) => {
                  const q = st.pieces[u] ?? before?.pieces[u];
                  return !!q && isVehicleDef(defOf(E.env(st), q));
                });
              if (e.type === 'sk4.concealment.lost' && veh(p['units'])) bump(`vehicleLost:${p['reason']}`);
              if (e.type === 'sk4.concealment.gained' && veh(p['units'])) bump(`vehicleGained:${p['reason']}`);
              if (e.type === 'sk4.concealment.gained' && p['reason'] === 'hipAct') bump(veh(p['units']) ? 'hiddenVehicleAct' : 'hiddenAct');
              if (e.type === 'asl.cz.dummyRemoved') bump(`dummyRemoved:${p['reason']}`);
              if (e.type === 'asl.cz.shown') bump(`shown:${p['reason'] ?? 'demand'}`);
              if (e.type === 'asl.cz.noVehicle') bump('vttNoVehicle');
              if (e.type === 'sk2.hip.unitRevealed') bump(`revealed:${p['reason']}${veh([p['unit']]) ? ':vehicle' : ''}`);
              if (e.type === 'sk1.rout.state' && p['reopened']) bump('routReopened');
              if (e.type === 'decision.pushed') {
                const d = p['decision'] as { kind: string; data?: { window?: string } };
                if (d.kind === CZ_WINDOW) bump(`window:${d.data?.window}`);
              }
              if (e.type === 'dice.rolled' && /PAATC/.test(String(p['label']))) bump('paatcDr');
              if (e.type === 'sk2.ordnance.shot' && p['targetType'] === 'VTT') bump(`vttOutcome:${p['outcome']}`);
            }
            invariant(E, st, `seed ${seed} after ${JSON.stringify(action).slice(0, 200)}`);
            // No window outlives the moment it opened for: none as a Player Turn begins.
            if (st.phase === 'RPh' && (events as LoggedEvent[]).some((e) => e.type === 'turn.phaseStarted')) {
              const top = st.decisions[st.decisions.length - 1];
              if (top?.kind === CZ_WINDOW) expect(['interdict', 'deny', 'checks', 'strip', 'paatc', 'wa', 'searchCasualty']).not.toContain((top.data as { window: string }).window);
            }
            check(st, events);
          },
        });
        bump('games');
        expect(steps, `seed ${seed}`).toBeGreaterThan(0);
        void state;
      }
      // CZ_COUNTS=1 shows the counts (as a failure: Vitest keeps a passing test's output to itself).
      if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['CZ_COUNTS']) expect(JSON.stringify(counts)).toBe('');
      // D9.4 settled: a Dummy stack removed or a real AFV shown because its +1 decided an attack.
      expect((counts['dummyRemoved:hindrance'] ?? 0) + (counts['shown:hindrance'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
      // A hit at a 5/8" stack: a Dummy stack removed, a vehicle's "?" lost, or no vehicle there.
      expect((counts['dummyRemoved:hit'] ?? 0) + (counts['vehicleLost:vehicleHit'] ?? 0) + (counts['vttNoVehicle'] ?? 0), JSON.stringify(counts)).toBeGreaterThan(0);
      for (const k of [
        'setup58',
        'dummyMovesAs',
        'vttAt58',
        'window:paatc',
        'window:forceOut',
        'forceOut:yes',
        'shown:forceOut',
        'window:interdict',
        'interdict:hiddenForfeit',
        'hiddenAct',
        'hiddenVehicleAct',
        'comeOut',
      ])
        expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
      // Hidden units in the PAATC window: revealed or rolled (A12.41 with A12.3).
      expect(Object.keys(counts).some((k) => k.startsWith('paatc:hiddenOwners:')), JSON.stringify(counts)).toBe(true);
      // Vehicles lose and gain "?" by the vehicle row; 5/8" Dummy stacks are removed moving as a vehicle and by hits.
      expect(Object.keys(counts).some((k) => k.startsWith('vehicleLost:')), JSON.stringify(counts)).toBe(true);
      expect(Object.keys(counts).some((k) => k.startsWith('vehicleGained:')), JSON.stringify(counts)).toBe(true);
      expect(['dummyRemoved:vehicleMoved', 'dummyRemoved:caseH', 'dummyRemoved:motion'].some((k) => counts[k]), JSON.stringify(counts)).toBe(true);
    },
    slow(900_000),
  );
});
