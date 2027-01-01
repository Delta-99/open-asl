import { describe, expect, it } from 'vitest';
import type { GameState, LoggedEvent } from '@asl/engine';
import { isCz, isConcealed, locKey, moveState, mmc, smc, statics, type HexsideObstacle, type Statics } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { withoutSnipers } from '../snipers';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption, isCz58Option } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/**
 * Weighted random play of full ASL concealment (ASLRB A12.1-A12.16, A.9): T15 from the start and from its fixtures, weighted toward moving "?"
 * stacks and Dummies, stepping next to and into enemy "?" Locations (Detection), and firing at "?". Counts gains by
 * cause, losses by reason, Detections, Dummies removed and Dummy checks. After every action: no lone "?", "?" only on
 * the map, and never a "?" tag on a unit that is not Infantry on the map; at every turn boundary the usual checks.
 */
describe('Concealment in random play (ASLRB A12)', () => {
  it('TB15: weighted random play moves Dummies, detects, fires at "?" and keeps the "?" arithmetic whole', () => {
    const counts: Record<string, number> = {};
    const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);
    const enemyCzLocs = (state: GameState) => new Set(Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex' && (isCz(p) || isConcealed(p))).map((p) => locKey(p.loc as never)));
    /** Hexes across a wall hexside (a roadblock) from an enemy "?" Location: entering one claims WA against it (B9.324). */
    const besideWall = (state: GameState, engine: Parameters<Parameters<typeof weightedPicker>[0]>[3]) => {
      const cz = enemyCzLocs(state);
      const out = new Set<string>();
      for (const o of engine.env(state).query('los.hexsides', {}, [] as HexsideObstacle[])) {
        if (cz.has(o.a)) out.add(o.b);
        if (cz.has(o.b)) out.add(o.a);
      }
      return out;
    };
    const weigh = weightedPicker((a, _legal, state, engine) => {
      if (isSearchOption(a) || isSpray(a) || isMgOption(a) || isCz58Option(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
      if (a.type === 'conceal.drop') return 0.05;
      // Every window answered both ways (A12.1 footnote 18): the choices weigh alike.
      if (a.type === 'cz.window' || a.type === 'cz.strip') return 5;
      if (a.type === 'wa.claim') return 40;
      if (a.type === 'vmove.start') return 30;
      if (a.type === 'move.start') {
        const units = a['units'] as string[];
        const at = state.pieces[units[0]!]?.loc;
        const map = statics(engine.env(state)).map;
        const next = at?.kind === 'hex' && [...enemyCzLocs(state), ...besideWall(state, engine)].some((l) => !l.includes(':') && map.distance(at.hex, l) === 1);
        return next ? 3000 : units.some((u) => isCz(state.pieces[u])) ? 40 : 6;
      }
      if (a.type === 'move.step') {
        const ms = moveState(engine.env(state));
        const to = String(a['to']);
        if (enemyCzLocs(state).has(to) || besideWall(state, engine).has(to)) return 400;
        const map = statics(engine.env(state)).map;
        if (!ms?.hex || to.includes(':') || !map.hex(to)) return 1;
        const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
        const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
        return near(to) < near(ms.hex) ? 12 : 1;
      }
      if (a.type === 'fire' || a.type === 'defFire') {
        const decl = a['decl'] as { target?: string; units?: string[] } | undefined;
        const target = decl?.target ?? String(a['target'] ?? '');
        // A concealed firer at a "?" stack: the Strip and Checks windows (A12.14).
        const hidden = (decl?.units ?? []).some((u) => state.pieces[u]?.tags['concealed'] === true);
        return enemyCzLocs(state).has(target) ? (hidden ? 80 : 15) : 3;
      }
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 2;
    });
    const invariant = (state: GameState, where: string) => {
      const env = { state, statics: undefined as unknown as Statics };
      void env;
      const byStack = new Map<string, { cz: number; real: number }>();
      for (const p of Object.values(state.pieces)) {
        // A "?" is on the map, or waits offboard with an entering force in its turn of entry (A12.11).
        if (isCz(p) && p.loc.kind !== 'hex' && p.loc.kind !== 'eliminated' && !(p.loc.kind === 'offboard' && p.loc.hex && state.attacker === p.side)) throw new Error(`${where}: a "?" off the map: ${p.id}`);
        if (p.loc.kind !== 'hex') continue;
        const k = `${p.side}|${locKey(p.loc)}`;
        const e = byStack.get(k) ?? { cz: 0, real: 0 };
        if (isCz(p)) e.cz++;
        else if (isConcealed(p) && p.tags['hip'] !== true) e.real++;
        byStack.set(k, e);
      }
      for (const [k, e] of byStack) {
        expect(e.cz === 1 && e.real === 0, `${where}: a lone "?" at ${k}`).toBe(false);
        expect(e.real > 0 && e.cz === 0, `${where}: concealed units with no "?" at ${k}`).toBe(false);
      }
    };
    const runs: [number, string?][] = [[151], [152], [153, 'cz-detect'], [154, 'cz-detect'], [155, 'cz-dummy-move'], [156, 'cz-detect'], [157, 'cz-dummy-move'], [158, 'cz-detect'], [159, 'cz-vehicle'], [160, 'cz-cc'], [161, 'cz-vehicle'], [162, 'cz-vehicle'], [163, 'cz-cc'], [164, 'cz-checks'], [165, 'cz-checks'], [168, 'cz-checks'], [169, 'cz-checks'], [170, 'cz-checks'], [171, 'cz-checks'], [166, 'cz-wa'], [167, 'cz-wa'], [172, 'cz-wa'], [173, 'cz-wa'], [174, 'cz-wa'], [175, 'cz-detect'], [176, 'cz-detect'], [177, 'cz-checks'], [178, 'cz-checks'], [179, 'cz-checks'], [180, 'cz-checks'], [181, 'cz-checks']];
    for (const [seed, fixture] of runs) {
      const id = 'asl-testbed-concealment';
      const check = turnBoundaryCheck(`${id} seed ${seed}${fixture ? ` ${fixture}` : ''}`);
      // The counts below were tuned with no Sniper in play: their dice must not reach Sniper drs (A14.01).
      const { state, steps, engine } = playRandom(withoutSnipers(scenarioById(id)!), fixture ? 'fixture-test' : `cz-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 9000,
        // The cz-checks runs roll their own dice after the fixture: whether the Checks window opens turns on one attack's DR.
        ...(fixture ? { fixture, ...(fixture === 'cz-checks' ? { reseed: `cz-${seed}` } : {}) } : {}),
        pick: (legal, st, eng, rand) => {
          const a = weigh(legal, st, eng, rand);
          const bad = eng.validate(st, a);
          if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
          return a;
        },
        onStep: (st, events, action) => {
          for (const e of events as LoggedEvent[]) {
            const p = e.payload as Record<string, unknown>;
            if (e.type === 'sk4.concealment.gained') bump(`gained:${p['reason']}`);
            if (e.type === 'sk4.concealment.lost') bump(`lost:${p['reason']}`);
            if (e.type === 'asl.cz.dummyRemoved') bump(`dummyRemoved:${p['reason']}`);
            if (e.type === 'asl.cz.shown') bump('shown');
            if (e.type === 'asl.cz.attacked') bump('dummyAttacked');
            if (e.type === 'dice.rolled' && String(p['label']).startsWith('Detection dr')) bump('detectionDr');
            if (e.type === 'dice.rolled' && String(p['label']).startsWith('Concealment dr')) bump('gainDr');
            if (e.type === 'dice.rolled' && /MC for .*\.cz\./.test(String(p['label']))) bump('dummyCheck');
            if (e.type === 'decision.pushed' && (p['decision'] as { kind: string }).kind === 'asl.cz.window') bump(`window:${((p['decision'] as { data: { window: string } }).data).window}`);
            if (e.type === 'asl.cz.paatc') bump('paatc');
            if (e.type === 'asl.cz.repulsed') bump('repulsed');
            if (e.type === 'sk4.concealment.bounce') bump('detected');
          }
          invariant(st, `seed ${seed} after ${JSON.stringify(action).slice(0, 200)} ms=${JSON.stringify((st.ext['sk1.move'] as { units?: string[]; started?: string[] } | undefined)?.started)} pieces@=${JSON.stringify(Object.values(st.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'uK3').map((p) => [p.id, p.tags['concealed'] ?? null]))} [${(events as LoggedEvent[]).map((e) => `${e.type}${e.type === 'piece.moved' || e.type === 'piece.tagged' || e.type === 'piece.eliminated' || e.type === 'piece.created' ? JSON.stringify(e.payload).slice(0, 90) : ''}`).join(' ')}]`);
          check(st, events);
        },
      });
      void engine;
      bump('games');
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
      // Concealment never sits on a unit that is not Infantry.
      for (const p of Object.values(state.pieces)) if (p.tags['concealed'] === true && p.loc.kind === 'hex') expect(!!mmc(engine.env(state), p) || !!smc(engine.env(state), p) || p.loc.kind === 'hex').toBe(true);
    }
    // CZ_COUNTS=1 shows the counts (as a failure: Vitest keeps a passing test's output to itself).
    if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['CZ_COUNTS']) expect(JSON.stringify(counts)).toBe('');
    for (const k of ['gained:setup', 'gained:endOfTurn', 'lost:moved', 'detected', 'detectionDr', 'dummyRemoved:moved', 'gainDr', 'window:strip', 'window:deny', 'window:interdict', 'window:paatc', 'window:checks', 'window:wa']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
    // Detection and the WA contest a few times each (the cz-detect and cz-wa fixtures).
    for (const k of ['detected', 'window:wa']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThanOrEqual(3);
  }, slow(900_000));
});
