import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CZ_WINDOW, SNIPER_PLACED_EVENT, aslConcealmentModules, aslCoreModules, pendingSnipers, piecesModule, sniperPinned, sniperState, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A whole Sniper attack played from the DR that calls for it into the next Player Turn (ASLRB A14.1-A14.4, A14.31, A4.8,
 * A10.62, A10.5): every unit it touched can move, fire and be fired on again, the pin and TI are gone, the DM comes off at
 * its time, and nothing is queued. Board z, open ground. A Random Location DR of white 3, coloured 4 from a counter gives
 * the hex three hexes south of it (P5 to P8, P6 to P9). The dice of the Sniper sequence are forced: the DR that calls
 * for the Sniper, its dr, the Random Location DR, the Random Selection drs and the Sniper Check DR.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const sides = (firstSide: string): Partial<ScenarioDef> => ({
  firstSide,
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
});
const snipers = (ru: string, ge: string): RuleModule => ({
  id: 'test.snipers',
  install(r) {
    r.setup({
      id: 'test.snipers',
      run(ctx) {
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: ru, san: 7 });
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ge', hex: ge, san: 7 });
      },
    });
  },
});
const ge = (id: string, hex: string, def = 'ge.467'): PieceSpec => ({ id, def, side: 'ge', hex });
const ru = (id: string, hex: string, def = 'ru.447'): PieceSpec => ({ id, def, side: 'ru', hex });
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const tags = (s: GameState, id: string) => s.pieces[id]!.tags;
const window = (engine: Engine, s: GameState): string | undefined => {
  const d = engine.currentDecision(s);
  return d?.kind === CZ_WINDOW ? (d.data as { window: string }).window : undefined;
};
const asOwner = (engine: Engine, s: GameState, a: Record<string, unknown>) => ({ ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id }) as Action;

/** End each phase, every window taking its standing order, until `phase` of `attacker`'s Player Turn begins. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string, seen?: (s: GameState) => void): GameState {
  let s = s0;
  for (let guard = 0; guard < 300 && !(s.phase === phase && s.attacker === attacker); guard++) {
    const d = engine.currentDecision(s)!;
    if (!d) throw new Error(`no decision in ${s.phase} ${s.attacker}: ${JSON.stringify(s.result)}`);
    if (d.kind === CZ_WINDOW) {
      s = act(engine, s, { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback } as never).state;
    } else {
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|done|decline|skip|none/i.test(a.type)) ?? legal[0];
      if (!pick) throw new Error(`no way on from ${d.kind} in ${s.phase}`);
      s = engine.submit(s, pick).state;
    }
    seen?.(s);
  }
  expect([s.phase, s.attacker]).toEqual([phase, attacker]);
  return s;
}

describe('a Sniper attack across turns (A14.1-A14.4, A14.31, A4.8, A10.62)', () => {
  it('the German DFPh: a 7 calls for the Russian Sniper, which breaks a squad; the Check pins it; TI goes at the CCPh\'s end, DM in the next RPh; in the next Player Turn the Sniper attacks again and the checkers fire, move and are fired on', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: sides('ru'),
      modules: ASL,
      extra: [snipers('zP5', 'zGG10')],
      startPhase: 'DFPh',
      // The Germans in P8 stand in woods: a broken unit there loses its DM at the end of its RPh (A10.62, A10.61).
      terrain: { zP8: { terrain: 'woods' } },
      // The DFF DR 3 4 (7: the Russian SAN; no result on the 4 column); the Sniper dr 1 (the forfeit window declined); the Random Location DR 3 4 (P8); Random Selection a1 1, g1 6, h1 2 (the highest, A.9: g1);
      // the Sniper Check DR 2 3 = 5, -2 = 3 (pinned); the second DFF DR 3 4 (7 again).
      dice: [3, 4, 1, 3, 4, 1, 6, 2, 2, 3, 3, 4],
      seed: 'sniper-turns',
      pieces: [ge('a1', 'zP8', 'ge.L81'), ge('g1', 'zP8'), ge('h1', 'zP8', 'ge.247'), ge('g2', 'zK8'), ge('g3', 'zL9'), ru('r1', 'zK10'), ru('r2', 'zP10')],
    }) as { engine: Engine; state: GameState };
    const env = (s: GameState) => engine.env(s);

    // A14.1: the German DFF DR of 7 calls for the Russian Sniper once its effects are done; its dr of 1 is effective.
    let t = act(engine, state, { type: 'fire', decl: { units: ['g2'], sw: [], target: 'zK10' } } as never);
    expect(window(engine, t.state)).toBe('sniperForfeit');
    expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ru', dr: 1, effective: true }]);
    t = act(engine, t.state, { type: 'cz.window', choice: { yes: false } } as never);
    // A14.4: once the attack is resolved (and shown), the 8-1 and the HS may check (g1, broken by it, may not).
    expect(window(engine, t.state)).toBe('sniperCheck');
    expect((engine.currentDecision(t.state)!.data as { units: string[] }).units).toEqual(['a1', 'h1']);
    // A14.2, A14.3, A10.62: the counter moved to P8; Random Selection took g1; the dr 1 broke it, under DM.
    expect(of(t.events, 'asl.sniper.moved')).toEqual([{ side: 'ru', from: 'zP5', to: 'zP8' }]);
    expect(of(t.events, 'asl.sniper.result')).toMatchObject([{ side: 'ru', dr: 1, target: 'g1', effect: 'broken' }]);
    expect(tags(t.state, 'g1')).toMatchObject({ broken: true, dm: true });
    t = act(engine, t.state, { type: 'cz.window', choice: { units: ['a1', 'h1'] } } as never);
    // Then the Check: DR 5, -2 (the 8-1 directing the HS, -1 for the HS) = 3: the Sniper is pinned.
    expect(of(t.events, 'asl.sniper.check')).toMatchObject([{ side: 'ru', by: 'ge', dr: 5, drm: -2, final: 3, result: 'pinned' }]);
    let s = t.state;
    expect(tags(s, 'g1')).toMatchObject({ broken: true, dm: true });
    expect(sniperPinned(env(s), 'ru')).toBe(true);
    expect([tags(s, 'a1')['ti'], tags(s, 'h1')['ti'], tags(s, 'g1')['ti']]).toEqual([true, true, undefined]);
    expect(pendingSnipers(env(s))).toEqual([]);
    expect(sniperState(env(s))!.current).toBeUndefined();
    expect(sniperState(env(s))!.awaiting).toBeUndefined();

    // A4.8: the TI units do not fire that DFPh; A14.31: a later 7 that Player Turn calls for nothing.
    expect(engine.validate(s, asOwner(engine, s, { type: 'fire', decl: { units: ['h1'], sw: [], target: 'zP10' } }))).toMatch(/TI/);
    t = act(engine, s, { type: 'fire', decl: { units: ['g3'], sw: [], target: 'zK10' } } as never);
    expect(of(t.events, 'asl.sniper.pinnedForfeit')).toEqual([{ side: 'ru', by: 'ge', total: 7 }]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([]);
    s = t.state;

    // TI lasts to the end of the CCPh (A4.8); the DM stays on the broken squad through the RtPh (A10.62).
    s = until(engine, s, 'RtPh', 'ru');
    expect(tags(s, 'g1')).toMatchObject({ broken: true, dm: true });
    s = until(engine, s, 'APh', 'ru');
    expect(s.pieces['g1']!.loc).toMatchObject({ kind: 'hex' });
    expect(tags(s, 'g1')).toMatchObject({ broken: true, dm: true });
    expect([tags(s, 'a1')['ti'], tags(s, 'h1')['ti']]).toEqual([true, true]);
    s = until(engine, s, 'RPh', 'ge');
    expect([tags(s, 'a1')['ti'], tags(s, 'h1')['ti']]).toEqual([undefined, undefined]);
    // A14.31: the pin lasts only "during that Player Turn"; nothing of the attack is left.
    expect(sniperPinned(env(s), 'ru')).toBe(false);
    expect(sniperState(env(s))!.sides['ru']).toEqual({ san: 7, hex: 'zP8' });
    expect(pendingSnipers(env(s))).toEqual([]);
    expect(sniperState(env(s))!.current).toBeUndefined();
    // The DM comes off at the end of the RPh, no Known enemy unit being ADJACENT (A10.62).
    s = until(engine, s, 'PFPh', 'ge');
    expect(tags(s, 'g1')['dm']).toBeUndefined();

    // The HS that checked Prep Fires: a DR of 7 calls for the Russian Sniper again, unpinned (its dr 5: no effect).
    engine.forceDice(3, 4, 5);
    t = act(engine, s, { type: 'fire', decl: { units: ['h1'], sw: [], target: 'zP10' } } as never);
    expect(of(t.events, 'sk1.fire.attack')).toHaveLength(1);
    expect(of(t.events, 'asl.sniper.activated')).toEqual([{ side: 'ru', by: 'ge', total: 7 }]);
    expect(of(t.events, 'asl.sniper.dr')).toEqual([{ side: 'ru', dr: 5, effective: false }]);
    s = t.state;
    // The 8-1 that checked moves in the MPh, and the Russian squad may fire on him as he does.
    s = until(engine, s, 'MPh', 'ge');
    s = act(engine, s, { type: 'move.start', units: ['a1'] } as never).state;
    const step = act(engine, s, { type: 'move.step', to: 'zP9' } as never);
    expect(step.state.pieces['a1']!.loc).toMatchObject({ hex: 'zP9' });
    expect(engine.legalActions(step.state, 'ru').some((a) => a.type === 'defFire' && JSON.stringify(a).includes('"r2"'))).toBe(true);
    expect(pendingSnipers(env(step.state))).toEqual([]);
  });

  it('the German MPh: a German PTC DR of 7 calls for the Russian Sniper, whose dr 1 breaks a squad of the moving stack: it is left behind, routs in the RtPh, and nothing is queued at the next Player Turn', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: sides('ge'),
      modules: ASL,
      extra: [snipers('zP6', 'zGG10')],
      startPhase: 'MPh',
      // The DFF DR 4 4 (-2 for FFMO and FFNAM: 6, a PTC); the PTC DRs 2 2 (g1) and 3 4 (g2: 7, the Russian SAN); the Sniper dr
      // 1 (the forfeit window declined); the Random Location DR 3 4 (P9); Random Selection g1 6, g2 1.
      dice: [4, 4, 2, 2, 3, 4, 1, 3, 4, 6, 1],
      seed: 'sniper-turns-mph',
      pieces: [ge('g1', 'zP8'), ge('g2', 'zP8'), ru('r1', 'zM9')],
    }) as { engine: Engine; state: GameState };
    const env = (s: GameState) => engine.env(s);
    let s = act(engine, state, { type: 'move.start', units: ['g1', 'g2'] } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'zP9' } as never).state;
    let t = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'zP9' } } as never);
    expect(of(t.events, 'asl.sniper.activated')).toEqual([{ side: 'ru', by: 'ge', total: 7 }]);
    t = act(engine, t.state, { type: 'cz.window', choice: { yes: false } } as never);
    // A14.1, A14.2: the German PTC DR of 7 called for the Russian Sniper; its dr 1 broke g1 of the moving stack (A14.3), under
    // DM (A10.62). No Sniper Check: g2 is moving, so it has moved this Player Turn, and g1 is broken (A14.4).
    expect(of(t.events, 'asl.sniper.result')).toMatchObject([{ side: 'ru', dr: 1, loc: 'zP9', target: 'g1', effect: 'broken' }]);
    expect(window(engine, t.state)).toBeUndefined();
    s = t.state;
    expect(tags(s, 'g1')).toMatchObject({ broken: true, dm: true });
    // The stack goes on: g1, broken, is left behind (A10.1: a broken unit may not move but to rout).
    s = act(engine, s, { type: 'move.step', to: 'zP10' } as never).state;
    expect([s.pieces['g1']!.loc, s.pieces['g2']!.loc]).toMatchObject([{ hex: 'zP9' }, { hex: 'zP10' }]);
    s = act(engine, s, { type: 'move.end' } as never).state;
    // The RtPh: g1 must rout (A10.5: broken in the open, in the LOS of a Known enemy unit within its normal range).
    s = until(engine, s, 'RtPh', 'ge');
    expect(tags(s, 'g1')).toMatchObject({ broken: true, dm: true });
    let routed = false;
    s = until(engine, s, 'APh', 'ge', (x) => (routed ||= (x.pieces['g1']!.loc as { hex?: string }).hex !== 'zP9'));
    expect(routed).toBe(true);
    // The next Player Turn: nothing of the attack is left, and the squad that went on moves again.
    s = until(engine, s, 'RPh', 'ru');
    expect(pendingSnipers(env(s))).toEqual([]);
    expect(sniperState(env(s))!.current).toBeUndefined();
    expect(sniperState(env(s))!.sides['ru']).toEqual({ san: 7, hex: 'zP9' });
    expect(s.ext['sk1.move']).toBeUndefined();
    s = until(engine, s, 'MPh', 'ru');
    s = until(engine, s, 'MPh', 'ge');
    expect(engine.validate(s, { type: 'move.start', units: ['g2'], side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action)).toBeNull();
  });
});
