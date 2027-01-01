import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { moveState, setDcRecords, statics } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/**
 * Weighted random play of the Thrown and Set Demolition Charge (ASLRB A23.6, A23.7, A23.71, A23.72): T19 from the start and
 * from each of its fixtures, weighted toward every Throw `legal()` lists (at Locations and at AFVs), the Setting of a DC, its
 * detonation, the special rule's Set DC at setup and Set DC Clearance, with stacks walking toward the enemy so that ADJACENT
 * Locations come up.
 *
 * Counts Throws by phase and malfunction, Position DR results, Settings passed and failed, detonations by phase (Defensive
 * First Fire among them) and NTC result, and Set DC removals by cause. After every action: every piece flipped to its Set side
 * (`dcSet`) has its record and no possessor; no record without its piece on the map; no setting stack outside an MPh; at
 * every turn boundary the usual checks (no `ftDcUsed` left: it is `playerTurn`).
 */
describe('Thrown and Set Demolition Charges in random play (ASLRB A23.6, A23.7)', () => {
  it(
    'TB19: weighted random play Throws, Sets and detonates DC, clears and finds Set DC, and keeps every Set DC with its record',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string, n = 1) => n && (counts[k] = (counts[k] ?? 0) + n);
      const id = 'asl-testbed-demolition';
      const weigh = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
        if (isSpray(a) || isMgOption(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
        if (isSearchOption(a)) return a.type === 'move.search' ? 4 : 0;
        if (a.type === 'fort.place' || a.type === 'dcSet.place') return 400;
        if (a.type === 'fire' || a.type === 'defFire') {
          const d = a['decl'] as { dcThrow?: string; vsVehicle?: string };
          if (d.dcThrow !== undefined) return d.vsVehicle ? 250 : 150;
          return 3;
        }
        if (a.type === 'fire.detonate') return 300;
        if (a.type === 'move.setDc') return 60;
        if (a.type === 'clearance.declare') return a['kind'] === 'setDc' ? 80 : 1;
        if (a.type === 'dcSet.keep' || a.type === 'rally.deploy') return 5;
        if (a.type === 'defPass') return 2;
        if (a.type === 'move.start') return 6;
        if (a.type === 'vmove.start') return 8;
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
      const runs: [number, string?][] = [[501], [503, 'dc-throw'], [504, 'dc-throw-dff'], [505, 'dc-throw-afv'], [506, 'dc-set'], [509, 'dc-set-detonate'], [508, 'dc-set-hidden']];
      for (const [seed, fixture] of runs) {
        const where = `${id} seed ${seed}${fixture ? ` ${fixture}` : ''}`;
        const check = turnBoundaryCheck(where);
        let engine: Engine | null = null;
        const { steps } = playRandom(withoutSnipers(scenarioById(id)!), fixture ? 'fixture-test' : `demolition-${seed}`, {
          rand: mulberry(seed),
          maxSteps: fixture ? 350 : 600,
          ...(fixture ? { fixture, reseed: `demolition-${seed}` } : {}),
          pick: (legal, st, eng, rand) => {
            engine = eng;
            const a = weigh(legal, st, eng, rand);
            const bad = eng.validate(st, a);
            if (bad) throw new Error(`${where}: listed but refused: ${JSON.stringify(a)}: ${bad}`);
            return a;
          },
          onStep: (st, events, action) => {
            for (const e of events as LoggedEvent[]) {
              const p = e.payload as Record<string, unknown>;
              if (e.type === 'asl.dc.throw') bump(`throw:${p['mode']}${p['vehicle'] ? ':afv' : ''}`);
              if (e.type === 'asl.dc.malfunction') bump(`throwMalf:${p['on']}`);
              if (e.type === 'sk3.dcPlacement') bump(`position:${p['thrown'] ? 'thrown' : 'placed'}:${p['result']}`);
              if (e.type === 'asl.dc.setDr') bump(`setDr:${p['set'] ? 'set' : 'not'}`);
              if (e.type === 'asl.dc.setPlaced') bump('setPlaced');
              if (e.type === 'asl.dc.detonate') bump(`detonate:${p['mode']}:${p['passed'] ? 'pass' : 'fail'}`);
              if (e.type === 'asl.dc.setMalfunction') bump('setMalf');
              if (e.type === 'asl.dc.setRemoved') bump(`removed:${String(p['reason']).split(' ')[0]}`);
              if (e.type === 'asl.dc.setRevealed') bump('revealed');
              if (e.type === 'asl.clearance.declared' && (p['task'] as { kind?: string } | undefined)?.kind === 'setDc') bump('clearanceDeclared');
            }
            if (action.type === 'clearance.declare' && action['kind'] === 'setDc') bump('clearance');
            // Every Set DC has its record and no possessor; no record outlives its piece on the map (A23.7, A23.72).
            if (!engine) return check(st, events);
            const env = (engine as Engine).env(st);
            const recs = setDcRecords(env);
            for (const q of Object.values(st.pieces)) {
              if (q.tags['dcSet'] !== true || q.loc.kind !== 'hex') continue;
              expect(recs.some((r) => r.dc === q.id), `${where}: ${q.id} is a Set DC with no record`).toBe(true);
            }
            for (const r of recs) {
              const q = st.pieces[r.dc];
              expect(q?.loc.kind, `${where}: the record of ${r.dc} outlives its piece`).toBe('hex');
              expect(q?.tags['dcSet'], `${where}: ${r.dc} recorded but not on its Set side`).toBe(true);
            }
            const ms = moveState(env) as { setPending?: unknown } | undefined;
            if (ms?.setPending) expect(st.phase, `${where}: a Setting outside an MPh`).toBe('MPh');
            check(st, events);
          },
        });
        bump('games');
        expect(steps, where).toBeGreaterThan(0);
      }
      // DEMOLITION_COUNTS=1 shows the counts (as a failure: Vitest keeps a passing test's output to itself).
      if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['DEMOLITION_COUNTS']) expect(JSON.stringify(counts)).toBe('');
      const sum = (re: RegExp) => Object.entries(counts).filter(([k]) => re.test(k)).reduce((n, [, v]) => n + v, 0);
      expect(sum(/^throw:/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^throw:.*:afv$/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^position:thrown:/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^setDr:/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(counts['setPlaced'] ?? 0, JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^detonate:/), JSON.stringify(counts)).toBeGreaterThan(0);
      expect(sum(/^removed:/), JSON.stringify(counts)).toBeGreaterThan(0);
    },
    slow(300_000),
  );
});
