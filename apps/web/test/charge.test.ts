import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type CounterDef } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';
import { chargeHardenEntries, chargeTargetClick, chargeTargetHover, chargeTargetView, keepEntries, keepMark } from '../src/game/charge';

/*
 * The berserk charge in the app (ASLRB A15.43, A15.431, A15.44, A15.45): the equidistant targets lit and clicked, the
 * 1-PP SW kept on the wheel with their counters, Battle Hardening instead of a charge with no route, and the log lines.
 * Board u, Open Ground; the Russians move first.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const MORE: Record<string, CounterDef> = {
  'ru.L70': { id: 'ru.L70', nationality: 'ru', kind: 'leader', morale: 7, brokenMorale: 7, leadership: 0, selfRally: true },
  'ru.LMG': { id: 'ru.LMG', nationality: 'ru', kind: 'sw', type: 'LMG', fp: 2, range: 6, pp: 1, rof: 1, b: 11, repair: 1, removeOnRepair6: true },
};
const B = { berserk: true };
const game = (pieces: PieceSpec[]) => makeEngine({ board: 'u', scenario: RU_VS_GE, modules: ASL, startPhase: 'MPh', pieces, counters: MORE }) as { engine: Engine; state: GameState };
const ru = (id: string, hex: string, def = 'ru.447', tags: Record<string, unknown> = B): PieceSpec => ({ id, def, side: 'ru', hex, tags: tags as PieceSpec['tags'] });
const ge = (id: string, hex: string): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex });
const checker = (engine: Engine, s: GameState) => (a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};
const logOf = (engine: Engine, s: GameState, events: { type: string; payload: unknown }[]) =>
  describeEvents(engine.env(s), events.map((e, i) => ({ ...e, seq: i + 1 })) as LoggedEvent[], null).map((l) => l.text);

describe('the equidistant charge target, picked on the map (A15.43)', () => {
  it('both targets lit for the owner once the charge moves; the hover says so; a click picks one and the lit marks go', () => {
    const { engine, state } = game([ru('r', 'uJ8'), ge('g', 'uJ4'), ge('h', 'uN8')]);
    // Before it moves there is nothing to click: the pick is made as it moves, or by the route it takes.
    expect(chargeTargetView(engine.env(state), engine.currentDecision(state), 'ru')).toBeNull();
    const m = act(engine, state, { type: 'move.start', units: ['r'] });
    const s = m.state;
    const env = engine.env(s);
    const v = chargeTargetView(env, engine.currentDecision(s), 'ru')!;
    expect(v.targets.map((t) => t.hex)).toEqual(['uJ4', 'uN8']);
    expect(chargeTargetView(env, engine.currentDecision(s), 'ge')).toBeNull();
    expect(chargeTargetHover(env, v, 'uN8')!.text).toMatch(/^Charge this target \(A15\.43\): N8\./);
    expect(chargeTargetHover(env, v, 'uJ5')).toBeNull();
    expect(chargeTargetClick(v, 'uJ5')).toBeNull();
    const a = chargeTargetClick(v, 'uN8')!;
    expect(checker(engine, s)(a)).toBeNull();
    const t = act(engine, s, a);
    expect(chargeTargetView(engine.env(t.state), engine.currentDecision(t.state), 'ru')).toBeNull();
    // Only its route's steps are left.
    expect(engine.legalActions(t.state, 'ru').filter((x) => x.type === 'move.step').map((x) => x['to']).sort()).toEqual(['uK8', 'uK9']);
    const log = logOf(engine, t.state, [...m.events, ...t.events]);
    expect(log).toContain('Berserk: Russian 4-4-7 charges the nearest Known enemy, equidistant in J4 and N8: the owner picks one (A15.43)');
    expect(log).toContain('Berserk: Russian 4-4-7 charges N8, picked among the equidistant targets (A15.43)');
  });
});

describe('the 1-PP SW a berserk unit keeps within its IPC (A15.431)', () => {
  it('one wheel entry per set the engine allows, with the SW counters; the SW over 1 PP dropped with its line', () => {
    const pieces: PieceSpec[] = [
      ru('r', 'uJ8'),
      ru('l', 'uJ8', 'ru.L70'),
      { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'r' },
      { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'l' },
      { id: 'atr', def: 'ru.ATR', side: 'ru', heldBy: 'l' },
      ge('g', 'uJ4'),
    ];
    const { engine, state } = game(pieces);
    const t = act(engine, state, { type: 'move.start', units: ['l', 'r'] });
    const d = engine.currentDecision(t.state)!;
    expect(d.kind).toBe('asl.berserkKeep');
    const env = engine.env(t.state);
    expect(keepMark(env, d, 'ru')).toEqual({ hex: 'uJ8', text: 'which SW does it keep? · wheel' });
    expect(keepMark(env, d, 'ge')).toBeNull();
    const entries = keepEntries(env, d, 'ru', 'uJ8', checker(engine, t.state));
    expect(entries.map((e) => e.label)).toEqual(['Keep ATR', 'Keep LMG']);
    expect(entries.map((e) => e.why)).toEqual([null, null]);
    expect(entries[0]!.hint).toMatch(/abandons LMG in its Location: no 1-PP SW beyond its IPC \(ASLRB A15\.431\)$/);
    for (const e of entries) expect(e.images?.[0]).toMatchObject({ src: expect.any(String), alt: e.label.replace('Keep ', '') });
    expect(keepEntries(env, d, 'ru', 'uJ7', checker(engine, t.state))).toEqual([]);
    // A set the engine refuses is greyed with its reason.
    expect(checker(engine, t.state)({ type: 'berserk.keep', keep: ['atr', 'lmg'] })).toMatch(/no more 1-PP SW than its IPC/);
    const k = act(engine, t.state, entries[0]!.action);
    const log = logOf(engine, k.state, [...t.events, ...k.events]);
    expect(log.some((l) => /^ {2}Russian 4-4-7 drops the MMG: \d PP: a berserk unit abandons any SW of more than 1 PP before charging \(A15\.431\)$/.test(l))).toBe(true);
    expect(log).toContain('  Russian 7-0 leader keeps the ATR for its charge (A15.431)');
    expect(log.some((l) => /^ {2}Russian 7-0 leader drops the LMG: 1-PP SW in excess of its IPC \(1\): abandoned before charging \(A15\.431\)$/.test(l))).toBe(true);
  });
});

describe('Battle Hardening instead of a charge with no route (A15.45, A15.44)', () => {
  it('on the berserk stack\'s wheel, greyed with the engine\'s reason while it has a Known enemy to charge', () => {
    const { engine, state } = game([ru('r', 'uJ8', 'ru.447', { berserk: true, charging: true }), ge('g', 'uJ4')]);
    const env = engine.env(state);
    const entries = chargeHardenEntries(env, engine.currentDecision(state), 'ru', 'uJ8', checker(engine, state));
    expect(entries.map((e) => e.label)).toEqual(['Battle Harden instead of charging (A15.45, A15.44)']);
    expect(entries[0]!.action).toEqual({ type: 'charge.harden', units: ['r'] });
    expect(entries[0]!.why).toMatch(/It has a Known enemy unit to charge \(ASLRB A15\.43\)/);
    expect(chargeHardenEntries(env, engine.currentDecision(state), 'ru', 'uJ4', checker(engine, state))).toEqual([]);
    expect(chargeHardenEntries(env, engine.currentDecision(state), 'ge', 'uJ8', checker(engine, state))).toEqual([]);
  });
});
