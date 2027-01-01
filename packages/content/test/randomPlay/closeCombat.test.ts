import { describe, expect, it } from 'vitest';
import { moveState, statics, streetBuildings } from '@asl/rules';
import type { HexId } from '@asl/engine';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption, isCz58Option } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/** Weighted random play of Withdrawal from Melee, Infiltration, Ambush Withdrawal and Street Fighting. */

describe('Withdrawal, Infiltration, Ambush Withdrawal and Street Fighting in random play (ASLRB A11.2, A11.16, A11.22, A11.41, A11.8)', () => {
  /**
   * T11 from its Close Combat fixtures and from the start, and T5 from its Street Fighting fixtures, weighted toward
   * advancing into enemy Locations, announcing Withdrawals, taking every withdrawal offered (Infiltration, Ambush
   * Withdrawal, a Street Fighter's return) and Street Fighting by CC Reaction Fire. Counts each kind of withdrawal, the
   * Infiltrations and the Reaction Fire; every offered action must be accepted, every game must end with a result, and
   * every Player Turn boundary must be clean (no CC record outlives its CCPh, no Street Fighting tag its Player Turn).
   */
  it('TB11 and T5: weighted random play withdraws from Melee (bound and announced), Infiltrates, Ambush-Withdraws and Street Fights', () => {
    const counts: Record<string, number> = {};
    const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);
    const weigh = weightedPicker((a, _legal, state, engine) => {
      if (isSearchOption(a) || isSpray(a) || isMgOption(a) || isCz58Option(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
      if (a.type === 'cc.announce') return a['as'] === 'withdraw' ? 30 : a['as'] === 'solo' ? 4 : 1;
      if (a.type === 'cc.announced') return 12;
      if (a.type === 'cc.withdraw') return 40;
      if (a.type === 'cc.stay') return 4;
      if (a.type === 'reactionFire.street') return 200;
      // A squad and its leader attacking a vehicle together (SK4 3.3.4, 3.8; D7.21): taken whenever it is offered, so the
      // pair does not hang on how many other choices the moving vehicle happens to have.
      if (a.type === 'reactionFire') return a['with'] !== undefined ? 1_000_000 : 20;
      if (a.type === 'cc.declare') return (a['attacks'] as unknown[]).length ? 20 : 1;
      if (a.type === 'advance') {
        const to = String(a['to']);
        const env = engine.env(state);
        const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex' && (p.loc.level ? `${p.loc.hex}:${p.loc.level}` : p.loc.hex) === to);
        // From the ground level of a building beside a road hex holding an enemy vehicle: Street Fighting (A11.8).
        const from = state.pieces[(a['units'] as string[])[0]!]?.loc;
        const street = from?.kind === 'hex' && !from.level && enemy.some((p) => p.tags['vca'] !== undefined) && streetBuildings(env, to as HexId).includes(from.hex);
        return street ? 2000 : enemy.length ? 60 : 2;
      }
      if (a.type === 'move.step') {
        const ms = moveState(engine.env(state));
        const to = String(a['to']);
        const map = statics(engine.env(state)).map;
        if (!ms?.hex || to.includes(':') || !map.hex(to)) return 1;
        // A vehicle into a Street Fighting hex beside enemy Infantry in its buildings (D7.211).
        if (ms.vehicle && streetBuildings(engine.env(state), to as HexId).some((b) => Object.values(state.pieces).some((p) => p.side !== state.attacker && p.loc.kind === 'hex' && p.loc.hex === b && !p.loc.level))) return 400;
        const enemy = Object.values(state.pieces).filter((p) => p.side !== state.attacker && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
        const near = (h: string) => Math.min(99, ...enemy.map((e) => map.distance(h, e)));
        return near(to) < near(ms.hex) ? 20 : 1;
      }
      if (a.type === 'fire' || a.type === 'defFire') return 3;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 2;
    });
    const runs: [string, number, string?][] = [
      ['asl-testbed-cc', 161],
      ['asl-testbed-cc', 162],
      ['asl-testbed-cc', 163, 'cc-withdraw'],
      ['asl-testbed-cc', 164, 'cc-broken-melee'],
      ['asl-testbed-cc', 165, 'cc-ambush'],
      ['asl-testbed-cc', 166, 'cc-withdraw'],
      ['asl-testbed-cc', 167, 'cc-ambush'],
      ['asl-testbed-cc', 171, 'cc-withdraw'],
      ['asl-testbed-cc', 172, 'cc-broken-melee'],
      ['asl-testbed-vehicles', 168, 'street-fight'],
      ['asl-testbed-vehicles', 169, 'street-reaction'],
      ['asl-testbed-vehicles', 170, 'street-fight'],
      ['asl-testbed-vehicles', 173, 'street-reaction'],
      ['asl-testbed-vehicles', 174, 'street-fight'],
      ['asl-testbed-vehicles', 175, 'street-fight'],
      ['asl-testbed-vehicles', 176, 'reaction-pair'],
    ];
    for (const [id, seed, fixture] of runs) {
      const scenario = scenarioById(id)!;
      const check = turnBoundaryCheck(`${id} seed ${seed}${fixture ? ` ${fixture}` : ''}`);
      const { state, steps } = playRandom(scenario, fixture ? 'fixture-test' : `cc-${seed}`, {
        rand: mulberry(seed),
        maxSteps: 9000,
        ...(fixture ? { fixture } : {}),
        // The Street Fighting fixtures end just before their CC: each run rolls its own dice from there.
        ...(fixture?.startsWith('street') || fixture === 'reaction-pair' ? { reseed: `cc-${seed}` } : {}),
        pick: (legal, st, engine, rand) => {
          const a = weigh(legal, st, engine, rand);
          const bad = engine.validate(st, a);
          if (bad) throw new Error(`listed but refused: ${JSON.stringify(a)}: ${bad}`);
          return a;
        },
        onStep: (st, events) => {
          for (const e of events) {
            if (e.type === 'asl.cc.withdrew') bump(`withdrew:${(e.payload as { reason: string }).reason}`);
            if (e.type === 'asl.cc.announced' && (e.payload as { withdraw: string[] }).withdraw.length) bump('announced');
            if (e.type === 'asl.cc.infiltration') bump('infiltration');
            if (e.type === 'asl.cc.failureToRout') bump('failureToRout');
            if (e.type === 'asl.street.reaction') bump('streetReaction');
            if (e.type === 'sk3.cc.vsVehicle' && (e.payload as { reaction: boolean; attackers: string[] }).reaction && (e.payload as { attackers: string[] }).attackers.length === 2) bump('reactionPair');
            if (e.type === 'asl.cc.swLoss') bump('swLoss');
          }
          check(st, events);
        },
      });
      expect(state.result, `${id} seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    for (const k of ['announced', 'withdrew:announced', 'withdrew:broken', 'infiltration', 'withdrew:infiltration', 'withdrew:ambush', 'withdrew:street', 'streetReaction', 'reactionPair'])
      expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
  }, slow(900_000));
});
