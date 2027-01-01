import { describe, expect, it } from 'vitest';
import {
  fixtureActions,
  mulberry,
  newGame,
  playRandom,
  scenarioById,
  weightedPicker,
} from '../../src';
import { turnBoundaryCheck, isSpray, isMgOption, isSearchOption, isCz58Option } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';
import { withoutSnipers } from '../snipers';

/** Weighted random play of Heat of Battle: heroes, Battle Hardening, berserk units and their charge, surrender, wounds. */

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
/** `HOB_RUNS=n` plays n games from the start instead of the default (for counting results over a longer run). */
const extraRuns = Number(env?.['HOB_RUNS'] ?? 0);

/** The first `count` seeds (hob-1, hob-2, ...) whose dice bring the fixture to a decision of `kind`. */
function seedsReaching(fixture: string, kind: string, count: number): string[] {
  const out: string[] = [];
  for (let n = 1; n <= 300 && out.length < count; n++) {
    const g = newGame(scenarioById('asl-testbed-hob')!, `hob-${n}`);
    let s = g.state;
    for (const a of fixtureActions(g.engine, s, fixture)) s = g.engine.submit(s, a).state;
    if (g.engine.currentDecision(s)?.kind === kind) out.push(`hob-${n}`);
  }
  if (out.length < count) throw new Error(`${fixture}: only ${out.length} seeds reach ${kind}`);
  return out;
}

describe('Heat of Battle in random play (ASLRB A15.1, A15.21, A15.3, A15.4, A15.41, A15.43, A15.46, A15.5, A17.2, A18.2)', () => {
  /**
   * T13 from the start and from its fixtures, weighted toward fire and advancing into enemy Locations (an Original 2 comes
   * on about one MC in 36), answering Battle Hardening both ways, carrying wounded men when offered and declaring CC.
   * Counts the Heat of Battle DRs by result, heroes and heroic leaders, Battle Hardening accepted and refused, berserk units,
   * Berserk TCs, Heat of Battle surrenders, returns to normal, carries, Leader Creation and any charge events; every offered
   * action must be accepted, every game must end with a result, and every Player Turn boundary must be clean.
   */
  it(
    'TB13: weighted random play rolls Heat of Battle, creates heroes, Battle Hardens (accepted and refused) and goes berserk',
    () => {
      const counts: Record<string, number> = {};
      const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);
      const failures: string[] = [];
      const weigh = weightedPicker((a, _legal, state) => {
        if (
          isSearchOption(a) ||
          isSpray(a) ||
          isMgOption(a) ||
          isCz58Option(a) ||
          a.type === 'fire.opportunity' ||
          a.type === 'rout.volBreak'
        )
          return 0;
        if (a.type === 'hob.harden') return 20;
        if (a.type === 'wound.carry') return 25;
        if (a.type === 'surrender.accept') return 10;
        if (a.type === 'surrender.refuse') return 5;
        if (a.type === 'cc.declare') return (a['attacks'] as unknown[]).length ? 15 : 1;
        if (a.type === 'fire' || a.type === 'defFire') return 30;
        if (a.type === 'advance') {
          const to = String(a['to']);
          const enemy = Object.values(state.pieces).some(
            (p) =>
              p.side !== state.attacker &&
              p.loc.kind === 'hex' &&
              (p.loc.level ? `${p.loc.hex}:${p.loc.level}` : p.loc.hex) === to,
          );
          return enemy ? 40 : 3;
        }
        if (a.type === 'endPhase') return state.phase === 'MPh' ? 1 : 2;
        return 2;
      });
      // The fire fixtures stop on what the dice give: each is started from seeds whose dice reach it.
      const harden = seedsReaching('hob-harden', 'asl.hobHarden', 2);
      const surrender = seedsReaching('hob-surrender', 'asl.surrender', 2);
      const runs: [number, string, string?][] = [
        ...Array.from({ length: 16 }, (_, i): [number, string] => [
          301 + i * 20,
          `hob-${301 + i * 20}`,
        ]),
        [304, 'fixture-test', 'hob-fire'],
        // A Heat of Battle DR on a routing unit's Interdiction NMC (ASLRB A15.1): a berserk result ends its rout.
        [505, 'fixture-test', 'hob-fire'],
        [305, harden[0]!, 'hob-harden'],
        [306, harden[1]!, 'hob-harden'],
        [307, 'fixture-test', 'hob-berserk-charge'],
        [308, 'fixture-test', 'hob-berserk-ovr'],
        [309, 'fixture-test', 'hob-berserk-fortified'],
        [310, 'fixture-test', 'hob-hero'],
        [311, 'fixture-test', 'hob-heroic'],
        [312, 'fixture-test', 'hob-carry'],
        [313, surrender[0]!, 'hob-surrender'],
        [314, surrender[1]!, 'hob-surrender'],
        [315, 'fixture-test', 'hob-berserk-charge'],
        [316, 'fixture-test', 'hob-carry'],
        ...[317, 318, 319, 320].map((n): [number, string, string] => [
          n,
          'fixture-test',
          'hob-fire',
        ]),
        ...[321, 322, 323, 324].map((n): [number, string, string] => [
          n,
          surrender[n % 2]!,
          'hob-surrender',
        ]),
        ...[325, 326, 327, 328].map((n): [number, string, string] => [
          n,
          'fixture-test',
          'hob-berserk-ovr',
        ]),
        ...[329, 330, 331, 332].map((n): [number, string, string] => [
          n,
          'fixture-test',
          'hob-berserk-fortified',
        ]),
        ...Array.from({ length: extraRuns }, (_, i): [number, string] => [
          400 + i,
          `hob-${400 + i}`,
        ]),
      ];
      for (const [n, seed, fixture] of runs) {
        const scenario = withoutSnipers(scenarioById('asl-testbed-hob')!);
        const check = turnBoundaryCheck(`TB13 run ${n}${fixture ? ` ${fixture}` : ''}`);
        // A run that breaks is recorded and the others still played, so the counts are printed with the failures.
        let played: ReturnType<typeof playRandom>;
        try {
          played = playRandom(scenario, seed, {
            rand: mulberry(n),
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
                if (e.type === 'asl.hob') {
                  bump('hob');
                  for (const r of p['results'] as string[]) bump(`hob:${r}`);
                  const treated = p['treated'] as { from: string; to: string } | undefined;
                  if (treated) bump(`hob:${treated.from}->${treated.to}`);
                }
                if (e.type === 'asl.hob.hero') bump(p['hero'] ? 'heroCreated' : 'heroNotPlaced');
                if (e.type === 'asl.hob.heroic') bump('heroic');
                if (e.type === 'asl.hob.hardened')
                  bump(p['accepted'] ? 'hardenAccepted' : 'hardenRefused');
                if (e.type === 'asl.berserk') bump('berserk');
                if (e.type === 'asl.berserk.tc')
                  bump(p['passed'] ? 'berserkTcPassed' : 'berserkTcFailed');
                if (e.type === 'asl.hob.surrender')
                  bump(
                    (p['receivers'] as unknown[]).length
                      ? 'hobSurrender'
                      : 'hobSurrenderDisruptedOnly',
                  );
                if (e.type === 'asl.berserk.ended') bump('berserkEnded');
                if (e.type === 'asl.wound.carry') bump('carry');
                if (e.type === 'sk1.leaderCreation') {
                  bump('leaderCreation');
                  // A18.2's "-1 Base unit had Morale Level ≥ 8", and a Leader Creation it decided.
                  if ((p['drm'] as number | undefined) === -1) bump('lcMorale8');
                  if (p['decided'] === true) bump('lcMorale8Decided');
                }
                // A berserk unit in CC, attacking or attacked (A15.432, A11.4): berserk now, or just returned to normal.
                if (e.type === 'sk1.cc.attack') {
                  const ended = new Set(events.filter((x) => x.type === 'asl.berserk.ended').map((x) => (x.payload as { unit: string }).unit));
                  const at = p['attack'] as { attackers: string[]; targets: string[] };
                  const ids = [...at.attackers, ...at.targets];
                  if (ids.some((id) => st.pieces[id]?.tags['berserk'] === true || ended.has(id))) bump('berserkInCc');
                }
                // The berserk charge's own events, whatever their names (A15.43).
                if (/charge/.test(e.type) && !/banzai/i.test(e.type)) bump(e.type);
              }
              check(st, events);
            },
          });
        } catch (e) {
          failures.push(
            `TB13 run ${n}${fixture ? ` ${fixture}` : ''} (seed ${seed}): ${(e as Error).message.split('\n')[0]}`,
          );
          continue;
        }
        if (!played.state.result)
          failures.push(`TB13 run ${n} reached no result in ${played.steps} steps`);
        bump('games');
      }
      (globalThis as { console?: { log(s: string): void } }).console?.log(
        `TB13 weighted run: ${JSON.stringify(counts)}`,
      );
      expect(failures).toEqual([]);
      for (const k of ['hob', 'heroCreated', 'hardenAccepted', 'hardenRefused', 'berserk', 'berserkInCc', 'lcMorale8', 'lcMorale8Decided'])
        expect(counts[k] ?? 0, `${k}: ${JSON.stringify(counts)}`).toBeGreaterThan(0);
    },
    slow(1_800_000),
  );
});
