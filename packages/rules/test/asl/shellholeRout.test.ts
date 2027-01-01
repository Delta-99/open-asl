import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { activeRout, planRout, type RoutStep } from '../../src/sk1/rout';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * The RtPh entry of a shellhole hex at the Open Ground cost (ASLRB B2.4: "Infantry may enter a shellhole hex at a cost of
 * one or two MF. If it expends one MF to enter a shellhole hex it may be subject to FFMO (or Interdiction in the RtPh) in
 * that hex"; B1.13: "Shellholes are treated as Open Ground only during Defensive First Fire and the RtPh, and only if the
 * unit moving into them paid Open Ground entry costs"). Board u, column O made Open Ground: a broken Russian squad in uO4,
 * a Good Order German squad in uO2 looking straight down the column, uO5 a shellhole hex, woods further south.
 * The rout's nearest woods is figured in MF with the cheaper entry (A10.51).
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const COLS = ['J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'];
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries(COLS.flatMap((c) => Array.from({ length: 10 }, (_, i) => [`u${c}${i + 1}`, { terrain: 'open' }])));
const broken = { broken: true, dm: true };
const ru = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, ...extra });
const ge = (id: string, hex: string): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex });

function bed(woodsAt: string, opts: { asl?: boolean; dice?: number[] } = {}) {
  const g = makeEngine({
    board: 'u',
    terrain: { ...OPEN, uO5: { terrain: 'shellholes' }, [woodsAt]: { terrain: 'woods' } },
    scenario: RU_VS_GE,
    modules: opts.asl === false ? SK : ASL,
    extra: [testFire],
    pieces: [ru('r', 'uO4', { tags: broken }), ge('g', 'uO2')],
    startPhase: 'RtPh',
    ...(opts.dice ? { dice: opts.dice } : {}),
  });
  let s = g.state;
  while (g.engine.currentDecision(s)?.kind === 'volBreak') s = act(g.engine, s, { type: 'rout.volBreakDone' }).state;
  return { engine: g.engine, state: s };
}
const owner = (engine: Engine, s: GameState) => engine.currentDecision(s)!.owner;
const routSteps = (engine: Engine, s: GameState) => engine.legalActions(s, owner(engine, s)).filter((a) => a.type === 'rout.step' && a['unit'] === 'r');
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: owner(engine, s), decisionId: engine.currentDecision(s)!.id, ...a } as Action);
const stepsOf = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'sk1.rout.state' && (e.payload as { step?: RoutStep }).step ? [(e.payload as { step: RoutStep }).step] : []));
const designated = (engine: Engine, s: GameState) => {
  const d = engine.legalActions(s, owner(engine, s)).filter((a) => a.type === 'rout.designate' && a['unit'] === 'r');
  return d.length ? act(engine, s, d[0]!).state : s;
};

describe('B2.4: a routing unit enters a shellhole hex at the Open Ground cost', () => {
  it('the Starter Kit is unchanged: one rout step into the shellholes, two MF, never as Open Ground', () => {
    const { engine, state } = bed('uO7', { asl: false });
    const into = routSteps(engine, state).filter((a) => a['to'] === 'uO5');
    expect(into.length).toBeGreaterThan(0);
    expect(into.some((a) => a['openGround'])).toBe(false);
    expect(check(engine, state, { type: 'rout.step', unit: 'r', to: 'uO5', openGround: true })).toMatch(/Open Ground cost/);
    expect(planRout(engine.env(state), 'r').cost.get('uO7')).toBe(5);
  });

  it('full ASL offers both entries; the nearest woods is figured with the one-MF entry; one MF against two', () => {
    const { engine, state } = bed('uO7', { dice: [1, 1, 1, 1] });
    expect(planRout(engine.env(state), 'r').cost.get('uO7')).toBe(4);
    const s = designated(engine, state);
    const into = routSteps(engine, s).filter((a) => a['to'] === 'uO5');
    expect(into).toEqual(expect.arrayContaining([expect.objectContaining({ to: 'uO5' }), expect.objectContaining({ to: 'uO5', openGround: true })]));
    expect(into.filter((a) => a['openGround'] && (a['lowCrawl'] || a['woods'] || a['beneath']))).toEqual([]);
    for (const a of routSteps(engine, s)) expect(engine.validate(s, a), JSON.stringify(a)).toBeNull();
    // Only the shellhole hex: Open Ground is no cheaper elsewhere.
    expect(routSteps(engine, s).some((a) => a['openGround'] && a['to'] !== 'uO5')).toBe(false);
    const other = routSteps(engine, s).find((a) => a['to'] !== 'uO5' && !a['lowCrawl'])!['to'];
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: other, openGround: true })).toMatch(/Open Ground cost/);
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uO5', openGround: true, lowCrawl: true })).not.toBeNull();
    expect(activeRout(engine.env(act(engine, s, { type: 'rout.step', unit: 'r', to: 'uO5', openGround: true }).state))?.spent).toBe(1);
    expect(activeRout(engine.env(act(engine, s, { type: 'rout.step', unit: 'r', to: 'uO5' }).state))?.spent).toBe(2);
  });

  it('woods six MF away only through the one-MF entry: the two-MF entry would leave it short and is refused', () => {
    const { engine, state } = bed('uO9');
    expect(planRout(engine.env(state), 'r').cost.get('uO9')).toBe(6);
    const s = designated(engine, state);
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uO5', openGround: true })).toBeNull();
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uO5' })).not.toBeNull();
  });

  it('as Open Ground it is open to Interdiction there; in the shellhole for two MF it is not', () => {
    const og = bed('uO7', { dice: [6, 6] });
    const r = act(og.engine, designated(og.engine, og.state), { type: 'rout.step', unit: 'r', to: 'uO5', openGround: true });
    expect(stepsOf(r.events)[0]).toMatchObject({ to: 'uO5', openGround: true, interdiction: 'checked', by: ['g'] });
    // A 12 on the Interdiction NMC breaks a broken unit again: Casualty Reduction.
    expect(r.state.pieces['r']?.loc.kind === 'hex' ? r.state.pieces['r']!.defId : 'gone').not.toBe('ru.447');
    const two = bed('uO7', { dice: [6, 6] });
    const t = act(two.engine, designated(two.engine, two.state), { type: 'rout.step', unit: 'r', to: 'uO5' });
    expect(stepsOf(t.events)[0]).toMatchObject({ to: 'uO5', interdiction: 'notOpen' });
    expect(stepsOf(t.events)[0]!.openGround).toBeUndefined();
    expect(t.state.pieces['r']!.defId).toBe('ru.447');
  });

  it('a passed Interdiction: the rout goes on to the woods, and the next Player Turn begins with nothing left of it', () => {
    const { engine, state } = bed('uO7', { dice: [1, 1, 1, 1, 1, 1, 1, 1] });
    let s = act(engine, designated(engine, state), { type: 'rout.step', unit: 'r', to: 'uO5', openGround: true }).state;
    expect(s.pieces['r']!.loc).toMatchObject({ kind: 'hex', hex: 'uO5' });
    s = act(engine, s, { type: 'rout.step', unit: 'r', to: 'uO6' }).state;
    s = act(engine, s, { type: 'rout.step', unit: 'r', to: 'uO7' }).state;
    expect(s.pieces['r']!.loc).toMatchObject({ kind: 'hex', hex: 'uO7' });
    const tags = { ...s.pieces['r']!.tags };
    // On to the next Player Turn: no record of the Open Ground entry remains on the unit or the game.
    for (let i = 0; i < 300 && s.attacker === state.attacker; i++) {
      const d = engine.currentDecision(s)!;
      const all = engine.legalActions(s, d.owner);
      const pick = all.find((x) => x.type === 'defPass') ?? all.find((x) => x.type === 'rout.volBreakDone') ?? all.find((x) => x.type === 'endPhase') ?? all.find((x) => x.type === 'rally.done' || x.type === 'advance.done') ?? all.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('move') && !x.type.startsWith('rout') && !x.type.startsWith('rally')) ?? all[0]!;
      s = act(engine, s, pick).state;
    }
    expect(s.attacker).not.toBe(state.attacker);
    expect(s.pieces['r']!.loc).toMatchObject({ kind: 'hex', hex: 'uO7' });
    expect(Object.keys(s.pieces['r']!.tags).filter((k) => !(k in tags) && /open|shell/i.test(k))).toEqual([]);
    expect(JSON.stringify(s.ext)).not.toMatch(/openGround/);
  });
});
