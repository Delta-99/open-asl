import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { isCz, accessibleHexes, fortCounters, fortifiedState, locKey, moveState, statics } from '@asl/rules';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isCz58Option } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/**
 * Weighted random play of Searching, Mopping Up and Search Casualties (ASLRB A12.152-A12.154): T16 from the start and from
 * its fixtures, weighted toward a Search at the end of a move beside enemy units, "?", hidden units or Fortifications, a
 * Mopping Up wherever it is legal, advancing into buildings, and both answers of every window. Counts Searches, Final drs,
 * hexes searched and left out, reveals by kind, Casualty drs and Reductions, Mopping Up (secured or not) and surrenders.
 * After every action: a Search's hexes are asked only of a stack still moving, a Guard only in the PFPh, no Mopping Up record
 * outside the PFPh, no pending Casualty dr outside its step or window; at every turn boundary the usual checks.
 */
describe('Searching and Mopping Up in random play (ASLRB A12.152-A12.154)', () => {
  it('TB16: weighted random play Searches, reveals every kind of content, Mops Up, secures buildings and makes Search Casualty drs', () => {
    const counts: Record<string, number> = {};
    const bump = (k: string, n = 1) => n && (counts[k] = (counts[k] ?? 0) + n);
    const enemyHexes = (state: GameState, engine: Engine) => {
      const out = new Set<string>();
      for (const p of Object.values(state.pieces)) if (p.side !== state.attacker && p.loc.kind === 'hex') out.add(p.loc.hex);
      for (const c of fortCounters(engine.env(state))) if (c.side !== state.attacker) out.add(c.hex);
      const fst = fortifiedState(engine.env(state));
      if (fst && fst.side !== state.attacker) for (const l of fst.locations ?? []) out.add(l.split(':')[0]!);
      return out;
    };
    /** How many of the enemy's hexes a stack in `loc` could Search (its own and the Accessible ones). */
    const reach = (state: GameState, engine: Engine, loc: string) => {
      const near = enemyHexes(state, engine);
      return [loc.split(':')[0]!, ...accessibleHexes(engine.env(state), loc)].filter((h) => near.has(h)).length;
    };
    const buildingHex = (engine: Engine, state: GameState, to: string) => !!statics(engine.env(state)).map.hex(to.split(':')[0]!)?.buildingId;
    const weigh = weightedPicker((a: Action, _legal: Action[], state: GameState, engine: Engine) => {
      if (isSpray(a) || isMgOption(a) || isCz58Option(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
      if (a.type === 'conceal.drop') return 0.05;
      if (a.type === 'cz.window' || a.type === 'cz.strip') return 5;
      if (a.type === 'mopUp.guard') return 1;
      if (a.type === 'search.hexes') {
        // Mostly the choice a player makes: leave out the hexes with nothing of the enemy's in them.
        const near = enemyHexes(state, engine);
        const left = (a['leaveOut'] as string[]).filter((h) => near.has(h)).length;
        return left === 0 ? 30 : 1;
      }
      if (a.type === 'mopUp.declare') return 4000;
      if (a.type === 'move.search') {
        const ms = moveState(engine.env(state));
        return ms?.hex && reach(state, engine, ms.hex) > 0 ? 5000 : 15;
      }
      if (a.type === 'move.start') {
        // A stack beside the enemy starts so as to Search where it stands.
        const u = state.pieces[(a['units'] as string[])[0]!];
        return u?.loc.kind === 'hex' && !a['assault'] && reach(state, engine, locKey(u.loc)) > 0 ? 3000 : 40;
      }
      if (a.type === 'move.step') {
        const ms = moveState(engine.env(state));
        const to = String(a['to']);
        const map = statics(engine.env(state)).map;
        if (!ms?.hex || !map.hex(to.split(':')[0]!)) return 1;
        const enemy = [...enemyHexes(state, engine)];
        const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
        return near(to.split(':')[0]!) < near(ms.hex.split(':')[0]!) ? 14 : 1;
      }
      if (a.type === 'advance') return buildingHex(engine, state, String(a['to'])) ? 40 : 3;
      if (a.type === 'fire' || a.type === 'defFire') return 2;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 2;
    });
    const invariant = (state: GameState, where: string) => {
      const top = state.decisions[state.decisions.length - 1];
      if (top?.kind === 'searchHexes') expect(state.ext['sk1.move'], `${where}: Search hexes asked with no stack moving`).toBeDefined();
      if (top?.kind === 'mopUpGuard') expect(state.phase, `${where}: a Guard asked outside the PFPh`).toBe('PFPh');
      if (state.ext['asl.mopUp']) expect(state.phase, `${where}: a Mopping Up record outside the PFPh`).toBe('PFPh');
      if (state.ext['asl.search.pending']) expect(['asl.cz.window', 'searchCasualtyStep', 'mopUpCasualtyStep'], `${where}: a Casualty dr pending with no window`).toContain(top?.kind);
      // The "?" arithmetic stays whole (A12.11): no lone "?", no concealed unit without one.
      const byStack = new Map<string, { cz: number; real: number }>();
      for (const p of Object.values(state.pieces)) {
        if (p.loc.kind !== 'hex') continue;
        const k = `${p.side}|${locKey(p.loc)}`;
        const e = byStack.get(k) ?? { cz: 0, real: 0 };
        if (isCz(p)) e.cz++;
        else if (p.tags['concealed'] === true && p.tags['hip'] !== true && !p.defId.includes('LMG') && !p.defId.includes('MMG') && !p.defId.includes('HMG') && !p.defId.includes('AT')) e.real++;
        byStack.set(k, e);
      }
      for (const [k, e] of byStack) expect(e.cz === 1 && e.real === 0, `${where}: a lone "?" at ${k}`).toBe(false);
    };
    const runs: [number, string?][] = [
      [211],
      [212],
      ...[213, 214].map((n): [number, string] => [n, 'search-basic']),
      ...[215, 216, 226, 227].map((n): [number, string] => [n, 'search-hidden']),
      ...[217, 218, 228, 229].map((n): [number, string] => [n, 'search-mines']),
      ...[219, 220, 234].map((n): [number, string] => [n, 'search-fortified']),
      ...[221, 222, 230, 231].map((n): [number, string] => [n, 'mopup']),
      ...[223, 224, 232, 233].map((n): [number, string] => [n, 'mopup-hidden']),
      [225, 'mopup-barred'],
    ];
    for (const [seed, fixture] of runs) {
      const id = 'asl-testbed-search';
      const check = turnBoundaryCheck(`${id} seed ${seed}${fixture ? ` ${fixture}` : ''}`);
      const { state, steps } = playRandom(scenarioById(id)!, fixture ? 'fixture-test' : `search-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 9000,
        ...(fixture ? { fixture, reseed: `search-${seed}` } : {}),
        pick: (legal, st, eng, rand) => {
          const a = weigh(legal, st, eng, rand);
          const bad = eng.validate(st, a);
          if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
          return a;
        },
        onStep: (st, events, action) => {
          for (const e of events as LoggedEvent[]) {
            const p = e.payload as Record<string, unknown>;
            if (e.type === 'asl.search') {
              bump('searches');
              bump(`final:${Math.max(0, Math.min(6, p['final'] as number))}`);
            }
            if (e.type === 'asl.search.hexes') {
              bump('hexesSearched', (p['searched'] as string[]).length);
              bump('hexesLeftOut', (p['leftOut'] as string[]).length);
              if ((p['leftOut'] as string[]).length && (p['searched'] as string[]).length > 1) bump('leaveOutChoice');
            }
            if (e.type === 'asl.search.found') {
              bump('reveal:real', (p['units'] as unknown[]).length);
              bump('reveal:dummy', p['dummies'] as number);
              bump('reveal:hidden', (p['hidden'] as unknown[]).length);
              if (p['mines']) bump(`reveal:mines:${p['mines']}`);
              bump('reveal:fortified', (p['fortified'] as unknown[]).length);
              bump('reveal:fort', (p['forts'] as unknown[]).length);
            }
            if (e.type === 'decision.pushed' && (p['decision'] as { kind: string; data?: { window?: string } }).data?.window === 'searchCasualty') bump('window:searchCasualty');
            if (e.type === 'asl.search.casualty') {
              bump(`casualtyDr:${p['by']}`);
              if (p['hit']) bump('casualtyReduction', (p['victims'] as unknown[]).length);
            }
            if (e.type === 'asl.mopUp') {
              bump('mopUp');
              if ((p['units'] as unknown[]).length > 1) bump('mopUp:multi');
            }
            if (e.type === 'asl.mopUp.result') {
              bump(p['secured'] ? 'secured' : 'notSecured');
              bump('mopUp:placed', (p['placed'] as unknown[]).length);
              bump('mopUp:dummies', p['dummies'] as number);
              bump('mopUp:fortified', (p['fortified'] as unknown[]).length);
            }
            if (e.type === 'asl.prisoners.captured' && p['why'] === 'mopUp') bump('surrender');
          }
          invariant(st, `seed ${seed} after ${JSON.stringify(action).slice(0, 160)}`);
          check(st, events);
        },
      });
      bump('games');
      expect(state.result, `seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    // SEARCH_COUNTS=1 shows the counts (as a failure: Vitest keeps a passing test's output to itself).
    if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['SEARCH_COUNTS']) expect(JSON.stringify(counts)).toBe('');
    for (const k of ['searches', 'leaveOutChoice', 'reveal:real', 'reveal:dummy', 'reveal:hidden', 'reveal:mines:presence', 'reveal:mines:dummy', 'reveal:fortified', 'casualtyDr:search', 'casualtyDr:mopUp', 'casualtyReduction', 'mopUp', 'secured', 'notSecured', 'mopUp:placed', 'surrender'])
      expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThanOrEqual(3);
  }, slow(1_200_000));
});
