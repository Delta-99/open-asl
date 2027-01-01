import { describe, expect, it } from 'vitest';
import { mulberry, playRandom, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption, isCz58Option } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/** Weighted random play of surrender, capture, Guards, Massacre, escape, rearming and Scrounging. */

describe('Prisoners in random play (ASLRB A20.21, A20.3, A20.22, A20.4, A20.5, A20.55, A20.551, A20.552)', () => {
  /**
   * T12 from the start and from its fixtures, weighted toward advancing into enemy Locations and capture attempts, taking
   * most surrenders and refusing some, Guard actions, Massacre and escape attempts. Counts surrenders, refusals, CC captures,
   * escapes, Massacres, rearms and Scrounging DRs; every offered action must be accepted, every game must end with a result,
   * and every Player Turn boundary must be clean (no capture record outlives its phase, every Guard on the map).
   */
  it('TB12: weighted random play surrenders, refuses, captures, escapes, Massacres, rearms and scrounges', () => {
    const counts: Record<string, number> = {};
    const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);
    const weigh = weightedPicker((a, _legal, state) => {
      if (isSearchOption(a) || isSpray(a) || isMgOption(a) || isCz58Option(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
      if (a.type === 'surrender.accept') return 20;
      if (a.type === 'surrender.refuse') return 15;
      if (a.type === 'surrender.free') return 10;
      if (a.type === 'escape.try') return 30;
      if (a.type === 'escape.attack') return 30;
      if (a.type === 'escape.done') return 2;
      if (a.type === 'prisoners.massacre') return 15;
      if (a.type.startsWith('prisoners.')) return 4;
      if (a.type === 'cc.declare') {
        const attacks = a['attacks'] as { capture?: boolean }[];
        return attacks.length ? (attacks.some((x) => x.capture) ? 40 : 10) : 1;
      }
      if (a.type === 'advance') {
        const to = String(a['to']);
        const enemy = Object.values(state.pieces).some((p) => p.side !== state.attacker && p.loc.kind === 'hex' && (p.loc.level ? `${p.loc.hex}:${p.loc.level}` : p.loc.hex) === to);
        return enemy ? 60 : 2;
      }
      if (a.type === 'fire' || a.type === 'defFire') return 6;
      if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 3;
      return 2;
    });
    const runs: [number, string?][] = [[181], [182], [183, 'pw-rout-surrender'], [184, 'pw-disrupted'], [185, 'pw-cc-capture'], [186, 'pw-escape'], [187, 'pw-massacre'], [188, 'pw-unarmed'], [189, 'pw-guard'], [190, 'pw-cc-capture'], [191, 'pw-escape'], [192, 'pw-escape'], [193, 'pw-escape'], [194, 'pw-rout-surrender'], [195, 'pw-unarmed'], [196, 'pw-unarmed'], ...[197, 198, 199, 200, 201, 202, 203, 204].map((n): [number, string] => [n, 'pw-escape']), ...[205, 206, 207, 208].map((n): [number, string] => [n, 'pw-unarmed'])];
    for (const [seed, fixture] of runs) {
      const scenario = scenarioById('asl-testbed-prisoners')!;
      const check = turnBoundaryCheck(`TB12 seed ${seed}${fixture ? ` ${fixture}` : ''}`);
      const { state, steps } = playRandom(scenario, fixture ? 'fixture-test' : `pw-${seed}`, {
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
            const p = e.payload as Record<string, unknown>;
            if (e.type === 'asl.surrender') bump(`surrender:${p['why']}`);
            if (e.type === 'asl.surrender.refused') bump('refused');
            if (e.type === 'asl.prisoners.captured') bump(`captured:${p['how']}`);
            if (e.type === 'asl.capture.void') bump('void');
            if (e.type === 'asl.capture.chosen') bump('defenderChoice');
            if (e.type === 'asl.escape.ntc') bump(p['passed'] ? 'escapeNtcPassed' : 'escapeNtcFailed');
            if (e.type === 'asl.prisoners.freed') bump(`freed:${p['why']}`);
            if (e.type === 'asl.prisoners.massacre') bump('massacre');
            if (e.type === 'asl.prisoners.rearmed') bump('rearmed');
            if (e.type === 'asl.prisoners.scrounge') bump('scrounge');
            if (e.type === 'asl.prisoners.guard') bump(`guard:${p['why']}`);
            if (e.type === 'asl.prisoners.fire') bump('prisonerFire');
            if (e.type === 'asl.prisoners.recapture') bump('recapture');
          }
          check(st, events);
        },
      });
      expect(state.result, `TB12 seed ${seed} reached no result in ${steps} steps`).not.toBeNull();
    }
    (globalThis as { console?: { log(s: string): void } }).console?.log(`TB12 weighted run: ${JSON.stringify(counts)}`);
    for (const k of ['surrender:rout', 'refused', 'captured:surrender', 'captured:cc', 'escapeNtcPassed', 'massacre', 'rearmed', 'scrounge']) expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
  }, slow(1_800_000));
});
