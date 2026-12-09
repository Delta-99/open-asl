import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CZ_WINDOW, SNIPER_PLACED_EVENT, SNIPER_REPOSITION_DECISION, aslConcealmentModules, pendingSnipers, sniperCalledBy, sniperHex, sniperPlacement, sniperState, aslCoreModules, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * Sniper activation and the Sniper dr (ASLRB A14.1, A14.2): a TH, MC, TC, non-OBA IFT or Entrenching Original DR made in a
 * PFPh, MPh, DFPh or AFPh equal to the enemy SAN calls for that enemy's Sniper attack, made once all the DR's effects are
 * resolved, after every Sniper attack called for before it; its dr comes first; a 1 or 2 may be forfeited to reposition
 * the counter within the placement requirements. Board z: a German squad in K5 fires at a Russian squad in K4 (8 FP, Point Blank Fire).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES = (ru: number | undefined, ge: number | undefined): Partial<ScenarioDef> => ({
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, ...(ru !== undefined ? { san: ru } : {}) },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, ...(ge !== undefined ? { san: ge } : {}) },
  ],
});
const snipersAt = (at: Record<string, string>, san: Record<string, number>): RuleModule => ({
  id: 'test.snipers',
  install(r) {
    r.setup({ id: 'test.snipers', run(ctx) { for (const [side, hex] of Object.entries(at)) ctx.emit(SNIPER_PLACED_EVENT, { side, hex, san: san[side] }); } });
  },
});
function bed(o: { dice: number[]; san?: [number | undefined, number | undefined]; pieces?: PieceSpec[]; at?: Record<string, string>; phase?: string; terrain?: Record<string, { terrain: string }> }) {
  const [ru, ge] = o.san ?? [7, 7];
  const at = o.at ?? { ru: 'zA10', ge: 'zGG1' };
  const sans: Record<string, number> = {};
  if (ru !== undefined) sans['ru'] = ru;
  if (ge !== undefined) sans['ge'] = ge;
  return makeEngine({
    board: 'z',
    scenario: SIDES(ru, ge),
    modules: ASL,
    extra: [testFire, snipersAt(Object.fromEntries(Object.entries(at).filter(([s]) => sans[s] !== undefined && sans[s]! >= 2)), sans)],
    startPhase: o.phase ?? 'PFPh',
    terrain: o.terrain,
    dice: [...o.dice, ...Array(60).fill(6)],
    pieces: o.pieces ?? [
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK4' },
    ],
  }) as { engine: Engine; state: GameState };
}


const FIRE = { type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'zK4' }, mode: 'prep' };
const types = (events: GameEvent[]) => events.map((e) => e.type);
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const answer = (engine: Engine, state: GameState, a: Record<string, unknown>) => act(engine, state, a as Omit<Action, 'decisionId' | 'side'>);
/** Answer the forfeit window (`yes`: forfeit). */
const forfeit = (engine: Engine, state: GameState, yes: boolean) => answer(engine, state, { type: 'cz.window', choice: { yes } });

describe('activation (A14.1)', () => {
  it('"an IFT ... Original DR equal to the enemy SAN": the German fire DR of 7 calls for the Russian Sniper, whose dr comes after every effect of the attack', () => {
    // IFT DR 3 4 = 7 (the Russian SAN); then the Russian MC; then the Sniper dr 4 (no effect).
    const { engine, state } = bed({ dice: [3, 4, 2, 2, 4], san: [7, 3] });
    const t = act(engine, state, FIRE);
    const ev = types(t.events);
    expect(of(t.events, 'asl.sniper.activated')).toEqual([{ side: 'ru', by: 'ge', total: 7 }]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ru', dr: 4, effective: false }]);
    const dr = ev.indexOf('asl.sniper.dr');
    expect(ev.lastIndexOf('sk1.check')).toBeGreaterThan(-1);
    expect(dr).toBeGreaterThan(ev.lastIndexOf('sk1.check'));
    expect(dr).toBeGreaterThan(ev.lastIndexOf('sk1.fire.attack'));
    // The queue is empty once the action is done, and play goes on with the German's phase decision.
    expect(pendingSnipers(engine.env(t.state))).toEqual([]);
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'phase', owner: 'ge' });
  });

  it('a DR not equal to the enemy SAN calls for nothing; nor does the maker\'s own SAN', () => {
    // IFT DR 7: the Russian SAN is 5, the German (the firer\'s own) 7.
    const { engine, state } = bed({ dice: [3, 4, 2, 2], san: [5, 7] });
    const t = act(engine, state, FIRE);
    expect(of(t.events, 'asl.sniper.activated')).toEqual([]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([]);
  });

  it('"whenever he makes a ... MC": the Russian MC equal to the German SAN calls for the German Sniper', () => {
    // IFT DR 2 2 (no SAN 7), then the Russian MC DR 3 3 = 6, the German SAN.
    const { engine, state } = bed({ dice: [2, 2, 3, 3, 5], san: [7, 6] });
    const t = act(engine, state, FIRE);
    const check = of(t.events, 'sk1.check')[0]!;
    expect(check['dr']).toBe(6);
    expect(of(t.events, 'asl.sniper.activated')).toEqual([{ side: 'ge', by: 'ru', total: 6 }]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ge', dr: 5, effective: false }]);
  });

  it('"not before resolving all (if any) Sniper attacks made prior to it": the IFT DR\'s attack, then the MC\'s, in that order', () => {
    // IFT DR 3 4 = 7 (Russian SAN 7), MC DR 3 3 = 6 (German SAN 6); Sniper drs 5 then 4.
    const { engine, state } = bed({ dice: [3, 4, 3, 3, 5, 4], san: [7, 6] });
    const t = act(engine, state, FIRE);
    expect(of(t.events, 'asl.sniper.activated').map((a) => a['side'])).toEqual(['ru', 'ge']);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([
      { side: 'ru', dr: 5, effective: false },
      { side: 'ge', dr: 4, effective: false },
    ]);
    const ev = types(t.events);
    expect(ev.lastIndexOf('asl.sniper.activated')).toBeLessThan(ev.indexOf('asl.sniper.dr'));
  });

  it('"[EXC: the DR required for an attack negated by blocked LOS (6.11) is made]": that DR calls for a Sniper too', () => {
    // Woods in K4 block the LOS from K5 to K3: the DR is still made, a 7.
    const pieces: PieceSpec[] = [
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK3' },
    ];
    const { engine, state } = bed({ dice: [3, 4, 6], san: [7, 3], pieces, terrain: { zK4: { terrain: 'woods' } } });
    const t = act(engine, state, { ...FIRE, decl: { units: ['g1'], sw: [], target: 'zK3' } });
    expect(of(t.events, 'sk1.fire.noLos')).toHaveLength(1);
    expect(of(t.events, 'asl.sniper.activated')).toEqual([{ side: 'ru', by: 'ge', total: 7 }]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ru', dr: 6, effective: false }]);
  });

  it('"during any PFPh, MPh, DFPh or AFPh": the same DR in another phase calls for nothing', () => {
    const { engine, state } = bed({ dice: [], san: [7, 7] });
    const env = (phase: string) => engine.env({ ...state, phase });
    for (const phase of ['PFPh', 'MPh', 'DFPh', 'AFPh']) expect(sniperCalledBy(env(phase), { kind: 'MC', by: 'ge', total: 7, label: 'x' }), phase).toBe('ru');
    for (const phase of ['RPh', 'RtPh', 'APh', 'CCPh', 'setup']) expect(sniperCalledBy(env(phase), { kind: 'MC', by: 'ge', total: 7, label: 'x' }), phase).toBeNull();
  });

  it('"a TH, MC, TC, non-OBA IFT, or Entrenching" DR: each kind calls for one; a DR of no listed kind does not', () => {
    const { engine, state } = bed({ dice: [], san: [7, 7] });
    const env = engine.env(state);
    for (const kind of ['TH', 'MC', 'TC', 'IFT', 'Entrenching'] as const) expect(sniperCalledBy(env, { kind, by: 'ge', total: 7, label: 'x' }), kind).toBe('ru');
    expect(sniperCalledBy(env, { kind: 'other', by: 'ge', total: 7, label: 'x' })).toBeNull();
  });

  it('A14.01, A14.1: a side with no SAN, or one below 2, has no Sniper to call for', () => {
    const none = bed({ dice: [3, 4, 2, 2], san: [undefined, 7] });
    expect(of(act(none.engine, none.state, FIRE).events, 'asl.sniper.activated')).toEqual([]);
    const one = bed({ dice: [3, 4, 2, 2], san: [1, 7] });
    expect(sniperCalledBy(one.engine.env(one.state), { kind: 'IFT', by: 'ge', total: 1, label: 'x' })).toBeNull();
  });
});

describe('the Sniper dr and the forfeit (A14.2)', () => {
  it('"a dr ... is made to determine the result": a 3-6 has no effect and opens nothing', () => {
    const { engine, state } = bed({ dice: [3, 4, 2, 2, 3], san: [7, 3] });
    const t = act(engine, state, FIRE);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ru', dr: 3, effective: false }]);
    expect(types(t.events)).not.toContain('asl.sniper.located');
    expect(engine.currentDecision(t.state)?.kind).toBe('phase');
  });

  it('an effective dr (1 or 2) opens the Sniper player\'s forfeit window at his counter, once the attack that called for it and the dr are made', () => {
    for (const dr of [1, 2]) {
      const { engine, state } = bed({ dice: [3, 4, 2, 2, dr], san: [7, 3] });
      const t = act(engine, state, FIRE);
      const d = engine.currentDecision(t.state)!;
      expect([d.kind, d.owner, d.deadlineClass, (d.data as { window: string }).window, (d.data as { loc: string }).loc]).toEqual([CZ_WINDOW, 'ru', 'window', 'sniperForfeit', 'zA10']);
      expect(engine.legalActions(t.state, 'ru').map((a) => a['choice'])).toEqual([{ yes: true }, { yes: false }]);
      // A14.2: the forfeit is chosen knowing the dr: the attack and the dr are made (and shown) before the window, which the
      // record keeps open; the queue is empty.
      expect(of(t.events, 'sk1.fire.attack')).toHaveLength(1);
      expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ru', dr, effective: true }]);
      expect(types(t.events).indexOf('asl.sniper.dr')).toBeGreaterThan(types(t.events).indexOf('sk1.fire.attack'));
      expect(sniperState(engine.env(t.state))?.awaiting).toEqual({ kind: 'forfeit', side: 'ru', dr });
      expect(pendingSnipers(engine.env(t.state))).toEqual([]);
    }
  });

  it('not forfeited: the attack goes on to its target (the Random Location DR; its result is not resolved yet)', () => {
    const { engine, state } = bed({ dice: [3, 4, 2, 2, 1], san: [7, 3] });
    const f = act(engine, state, FIRE);
    const t = forfeit(engine, f.state, false);
    expect(of(f.events, 'sk1.fire.attack')).toHaveLength(1);
    expect(of(f.events, 'asl.sniper.dr')).toEqual([{ side: 'ru', dr: 1, effective: true }]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([]);
    expect(sniperState(engine.env(t.state))?.awaiting).toBeUndefined();
    expect(of(t.events, 'asl.sniper.result').map(({ effect: _e, unit: _u, def: _d, ...r }) => r)).toEqual([{ side: 'ru', dr: 1, loc: 'zK5', target: 'g1' }]);
    expect(of(t.events, 'asl.sniper.forfeit')).toEqual([]);
    // The Random Location DR (6, 6) lands off the map; the counter goes on to the German squad, the one target (A14.21).
    expect(sniperHex(engine.env(t.state), 'ru')).toBe('zK5');
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'phase', owner: 'ge' });
  });

  it('the window left to close takes the standing order: the Sniper attacks', () => {
    const { engine, state } = bed({ dice: [3, 4, 2, 2, 2], san: [7, 3] });
    const t = engine.timeout(act(engine, state, FIRE).state)!;
    expect(of(t.events, 'asl.sniper.result').map(({ effect: _e, unit: _u, def: _d, ...r }) => r)).toEqual([{ side: 'ru', dr: 2, loc: 'zK5', target: 'g1' }]);
  });

  it('"repositioned ... (within the same placement requirements) if he forfeits an effective Sniper attack dr": the hexes placement allows now, then the counter moves', () => {
    const pieces: PieceSpec[] = [
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ...['zK4', 'zL3', 'zM3', 'zN3', 'zO3', 'zP3'].map((hex, k) => ({ id: `r${k + 1}`, def: 'ru.447', side: 'ru', hex })),
    ];
    const { engine, state } = bed({ dice: [3, 4, 2, 2, 1], san: [7, 7], pieces, at: { ru: 'zA10', ge: 'zM8' } });
    const s1 = act(engine, state, FIRE).state;
    const t = forfeit(engine, s1, true);
    const d = engine.currentDecision(t.state)!;
    expect([d.kind, d.owner]).toEqual([SNIPER_REPOSITION_DECISION, 'ru']);
    const { hexes } = sniperPlacement(engine.env(t.state), 'ru');
    expect(engine.legalActions(t.state, 'ru').map((a) => a['hex'])).toEqual(hexes);
    // A hex too far from the German-occupied hexes, or an occupied one, is refused with the rule.
    expect(engine.validate(t.state, { type: 'sniper.reposition', hex: 'zK5', side: 'ru', decisionId: d.id } as Action)).toMatch(/unoccupied hex \(ASLRB A14\.2\)/);
    const to = hexes.find((h) => h !== 'zA10')!;
    expect(sniperState(engine.env(t.state))?.awaiting).toEqual({ kind: 'reposition', side: 'ru', dr: 1 });
    const m = answer(engine, t.state, { type: 'sniper.reposition', hex: to });
    expect(of(t.events, 'asl.sniper.forfeit')).toEqual([{ side: 'ru', dr: 1 }]);
    expect(of(m.events, 'asl.sniper.moved')).toEqual([{ side: 'ru', from: 'zA10', to, reposition: true }]);
    expect(of(m.events, 'asl.sniper.result')).toEqual([]);
    expect(sniperHex(engine.env(m.state), 'ru')).toBe(to);
    expect(sniperState(engine.env(m.state))!.sides['ru']).toEqual({ san: 7, hex: to });
    expect(engine.currentDecision(m.state)).toMatchObject({ kind: 'phase', owner: 'ge' });
    // Nothing is left open: the record's `awaiting` came off with the move.
    expect(sniperState(engine.env(m.state))?.awaiting).toBeUndefined();
    expect(of(m.events, 'asl.sniper.dr')).toEqual([]);
  });

  it('a repositioning left to time out keeps the counter where it is when placement allows it there', () => {
    // The Russian counter in K8, within six hexes of the one German-occupied hex.
    const { engine, state } = bed({ dice: [3, 4, 2, 2, 1], san: [7, 3], at: { ru: 'zK8', ge: 'zGG1' } });
    const t = forfeit(engine, act(engine, state, FIRE).state, true);
    expect(engine.currentDecision(t.state)?.kind).toBe(SNIPER_REPOSITION_DECISION);
    const m = engine.timeout(t.state)!;
    expect(of(m.events, 'asl.sniper.moved')).toEqual([{ side: 'ru', from: 'zK8', to: 'zK8', reposition: true }]);
  });

  it('two Sniper attacks called for by one action: the first\'s forfeit and repositioning come before the second\'s dr', () => {
    // IFT 7 (Russian), MC 6 (German); Russian dr 1 (window), German dr 2 (window).
    const { engine, state } = bed({ dice: [3, 4, 3, 3, 1, 2], san: [7, 6], at: { ru: 'zK8', ge: 'zGG1' } });
    const all: GameEvent[] = [];
    let t = act(engine, state, FIRE);
    all.push(...t.events);
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: CZ_WINDOW, owner: 'ru' });
    t = forfeit(engine, t.state, true);
    all.push(...t.events);
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: SNIPER_REPOSITION_DECISION, owner: 'ru' });
    t = answer(engine, t.state, { type: 'sniper.reposition', hex: 'zK8' });
    all.push(...t.events);
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: CZ_WINDOW, owner: 'ge' });
    t = forfeit(engine, t.state, false);
    all.push(...t.events);
    const ev = types(all).filter((e) => e.startsWith('asl.sniper.') && e !== 'asl.sniper.awaiting');
    expect(ev).toEqual(['asl.sniper.activated', 'asl.sniper.activated', 'asl.sniper.dr', 'asl.sniper.forfeit', 'asl.sniper.moved', 'asl.sniper.dr', 'asl.sniper.located', 'asl.sniper.moved', 'asl.sniper.target', 'asl.sniper.result']);
    expect(pendingSnipers(engine.env(t.state))).toEqual([]);
  });
});

describe('across turns (A14.1, A14.2)', () => {
  /** End each phase, the other side declining, until `phase` of `attacker`'s Player Turn begins. */
  function until(engine: Engine, s0: GameState, phase: string, attacker: string): GameState {
    let s = s0;
    for (let guard = 0; guard < 300 && !(s.phase === phase && s.attacker === attacker); guard++) {
      const d = engine.currentDecision(s)!;
      if (d.kind === CZ_WINDOW) {
        s = answer(engine, s, { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback }).state;
        continue;
      }
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|done|decline|skip|none/i.test(a.type)) ?? legal[0];
      if (!pick) throw new Error(`no way on from ${d.kind} in ${s.phase}`);
      s = engine.submit(s, pick).state;
    }
    expect([s.phase, s.attacker]).toEqual([phase, attacker]);
    return s;
  }

  it('repositioned in the German PFPh: the counter stays there, nothing is queued, and in the Russian Player Turn the squad moves and is fired on', () => {
    const { engine, state } = bed({ dice: [3, 4, 2, 2, 1], san: [7, 7], at: { ru: 'zK8', ge: 'zGG1' } });
    let s = forfeit(engine, act(engine, state, FIRE).state, true).state;
    s = answer(engine, s, { type: 'sniper.reposition', hex: 'zL8' }).state;
    expect(sniperHex(engine.env(s), 'ru')).toBe('zL8');
    s = until(engine, s, 'MPh', 'ru');
    expect(sniperState(engine.env(s))).toEqual({ sides: { ru: { san: 7, hex: 'zL8' }, ge: { san: 7, hex: 'zGG1' } } });
    expect(pendingSnipers(engine.env(s))).toEqual([]);
    expect(s.pieces['g1']!.tags['fire']).toBeUndefined();
    // The Russian squad moves; the German squad fires on it (the dice after the forced ones are 6s: no SAN 7 from them).
    s = act(engine, s, { type: 'move.start', units: ['r1'] }).state;
    const step = act(engine, s, { type: 'move.step', to: 'zJ4' });
    expect(step.state.pieces['r1']!.loc).toMatchObject({ hex: 'zJ4' });
    expect(engine.legalActions(step.state, 'ge').some((a) => a.type === 'defFire')).toBe(true);
    const fired = act(engine, step.state, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ4' } });
    expect(of(fired.events, 'sk1.fire.attack')).toHaveLength(1);
    expect(pendingSnipers(engine.env(fired.state))).toEqual([]);
  });
});
