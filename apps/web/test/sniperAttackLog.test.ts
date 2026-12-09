import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, SNIPER_ATTACK, SNIPER_PLACED_EVENT, aslConcealmentModules, aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type ScenarioDef, type SniperAttackFn } from '@asl/rules';
import { makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { describeEvents, rollLabel } from '../src/game/describe';
import { sniperBeatsOf } from '../src/fx/sniperBeats';
import { sniperChoiceUi } from '../src/game/sniper';

/*
 * The log and the Sniper card of a Sniper attack (ASLRB A14.2-A14.4): each line after its cause, the enemy Sniper counter
 * named by its side, a wound's severity dr told for what it is (A17.11).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 6 }] };
const testSniper = (at: Record<string, string>): RuleModule => ({
  id: 'test.sniper',
  install(r) {
    r.setup({ id: 'test.snipers', run: (ctx) => Object.entries(at).forEach(([side, hex]) => ctx.emit(SNIPER_PLACED_EVENT, { side, hex, san: side === 'ru' ? 7 : 6 })) });
    r.action<Action & { dr: number }>({ type: 'test.sniper', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: 'ru', dr: a.dr }) });
  },
});
const W: PieceSpec = { id: 'rw', def: 'ru.447', side: 'ru', hex: 'zA1' };
function play(pieces: PieceSpec[], dice: number[], steps: Record<string, unknown>[], at: Record<string, string> = { ru: 'zP5', ge: 'zGG10' }) {
  const { engine, state } = makeEngine({ board: 'z', scenario: SIDES, modules: ASL, extra: [testSniper(at)], startPhase: 'PFPh', counters: { [CZ_DEF_ID]: CZ_DEF }, dice: [...dice, ...Array(60).fill(6)], seed: 'sniper-log', pieces }) as { engine: Engine; state: GameState };
  let s = state;
  const log: LoggedEvent[] = [];
  const before = state;
  for (const a of steps) {
    const d = engine.currentDecision(s)!;
    const t = engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
    s = t.state;
    log.push(...(t.events as LoggedEvent[]));
  }
  return { engine, before, state: s, log, lines: describeEvents(engine.env(s), log, null).map((l) => l.text) };
}

describe('the enemy Sniper counter as the target (A14.31): named by its side, its elimination after the attack', () => {
  const o = () => play([W, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zP8' }], [3, 4], [{ type: 'test.sniper', dr: 1 }, { type: 'sniper.choose', choice: 'sniper' }], { ru: 'zP5', ge: 'zP8' });

  it('the log: the attack on the German Sniper, its result, then the SAN reduced (A14.4), indented under it', () => {
    const { lines } = o();
    const attack = lines.findIndex((l) => l.startsWith('Russian Sniper attacks the German Sniper in P8'));
    const result = lines.findIndex((l) => l.startsWith('Russian Sniper attack (dr 1) on the German Sniper in P8: eliminated'));
    const san = lines.findIndex((l) => l.includes('German Sniper eliminated by the Russian Sniper: SAN now 5'));
    expect(attack).toBeGreaterThanOrEqual(0);
    expect(result).toBeGreaterThan(attack);
    expect(san).toBe(result + 1);
    expect(lines[san]!.startsWith('  ')).toBe(true);
    expect(lines.join('\n')).not.toContain('enemy Sniper');
  });

  it('the card: the target and the result name the German Sniper, the result says the SAN', () => {
    const { engine, state, log } = o();
    const card = sniperBeatsOf(engine.env(state), log).flatMap((b) => (b.line ? [`${b.line.label}: ${b.line.text}`] : []));
    expect(card).toContain('Target: P8 · the German Sniper');
    expect(card).toContain('Result: the German Sniper: ELIMINATED · SAN now 5');
  });

  it('the pick handle names it too', () => {
    const { engine, state } = play([W, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zP8' }], [3, 4], [{ type: 'test.sniper', dr: 1 }], { ru: 'zP5', ge: 'zP8' });
    const ui = sniperChoiceUi(engine.env(state), engine.currentDecision(state), 'ru')!;
    expect(ui.handles.map((h) => h.tag)).toEqual(['THE GERMAN SNIPER', 'RANDOM SELECTION']);
  });
});

it('a wound\'s severity dr (A17.11) is told as such, with the Sniper attack that caused it (A14.3)', () => {
  const { lines, engine, state, log } = play([W, { id: 'a1', def: 'ge.L91', side: 'ge', hex: 'zP8' }], [3, 4, 2], [{ type: 'test.sniper', dr: 2 }]);
  expect(lines).toContain('  Wound severity dr 2 (a Sniper attack, A14.3, A17.11)');
  expect(lines.join('\n')).not.toMatch(/ASLRB A14\.3\): wound severity/);
  // The attack's result in one citation group (A14.3 with the result's own rule).
  expect(lines.find((l) => l.startsWith('Russian Sniper attack (dr 2) on '))).toMatch(/ in P8: wounded \(A14\.3, A17\.1\)$/);
  expect(lines.join('\n')).not.toMatch(/\) \(A1/);
  // Its roll's toast: named for people, not by the rules' own label.
  const label = (log.find((e) => e.type === 'dice.rolled' && /wound severity/.test(String((e.payload as { label?: string }).label)))!.payload as { label: string }).label;
  expect(rollLabel(engine.env(state), label)).toBe('Wound severity (Sniper attack, A14.3, A17.11)');
});

it('a LLMC DR calling for a Sniper after a MC DR that called for one: both SAN lines after the whole entry, in order (A14.1)', () => {
  const { engine, state } = play([W], [], []);
  // Events in the order the rules record them: a MC DR of 7 calls for the Russian Sniper, the check is told, then a LLMC DR
  // of 6 calls for the German Sniper and the LLMC is told.
  let seq = 0;
  const e = (type: string, payload: Record<string, unknown>) => ({ seq: ++seq, type, payload }) as LoggedEvent;
  const events = [
    e('dice.rolled', { label: 'Fire', dice: [3, 3] }),
    e('dice.rolled', { label: 'MC for rw', dice: [3, 4] }),
    e('asl.sniper.activated', { side: 'ru', by: 'ge', total: 7 }),
    e('sk1.check', { unit: 'rw', kind: 'MC', dr: 7, final: 7, target: 7, outcome: 'passed', reason: 'IFT 1MC' }),
    e('dice.rolled', { label: 'LLMC: MC for rw', dice: [3, 3] }),
    e('asl.sniper.activated', { side: 'ge', by: 'ru', total: 6 }),
    e('sk1.check', { unit: 'rw', kind: 'MC', dr: 6, final: 6, target: 7, outcome: 'passed', reason: 'LLMC' }),
    e('dice.rolled', { label: 'Sniper dr', dice: [5] }),
    e('asl.sniper.dr', { side: 'ru', dr: 5, effective: false }),
  ];
  const lines = describeEvents(engine.env(state), events, null).map((l) => l.text);
  const llmc = lines.findIndex((l) => l.includes('LLMC'));
  const san7 = lines.findIndex((l) => l.startsWith('SAN 7'));
  const san6 = lines.findIndex((l) => l.startsWith('SAN 6'));
  expect(llmc).toBeGreaterThanOrEqual(0);
  expect(lines[llmc]!.startsWith('  ')).toBe(true);
  // No SAN line between the MC and its LLMC: the LLMC is not read as a SAN line's own.
  expect(san7).toBeGreaterThan(llmc);
  expect(san6).toBe(san7 + 1);
  expect(lines.findIndex((l) => l.startsWith('Russian Sniper dr 5'))).toBe(san6 + 1);
});
