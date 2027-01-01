import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { CONVOY_EXT, crewMoraleOf, simplePfShots, entryBarred, evaluateVictory, platoonOf, platoonsExt } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { G_BOARD4, G_CONVOY_ENTRY, G_GE_ENTRY, G_RU_ENTRY } from '../../src/scenarios/classic/asl-classic-g';
import type { Engine } from '@asl/engine';
import { at, obTotals, setUp, submit, until } from './helpers';

/*
 * ASL Scenario G, Hube's Pocket: boards 4, 2 and 5 north to south. The 10th SS enter on Turn 1 from the west edge of
 * boards 2/5 (none on board 4 before Turn 2, SSR 3); the 1st Panzer Army's sixteen trucks and tractors enter in Convoy on/after
 * Turn 5 by one east-edge road hex (SSR 4, ASLRB E11); the Russians enter on Turn 1 from the north edge. The Germans win at
 * once on ten vehicles exited off the west edge in one or two Convoys (E11.8). Fourteen Game Turns.
 */
const G = scenarioById('asl-classic-g')!;

/** As `until`, closing the Armor Leader assignment at once (`armorLeader.done`, ASLRB D3.4) rather than toggling it. */
function playOn(engine: Engine, s0: GameState, pred: (s: GameState) => boolean, max = 20000): GameState {
  let s = s0;
  for (let i = 0; i < max && !pred(s) && !s.result; i++) {
    const d = engine.currentDecision(s);
    if (!d) break;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((a) => a.type === 'armorLeader.done') ?? legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|window|skip|decline|none/i.test(a.type)) ?? legal[0];
    if (!pick) break;
    s = submit(engine, s, pick);
  }
  return s;
}

describe('asl-classic-g Hube’s Pocket', () => {
  it('lays boards 4, 2 and 5 north to south, upright; the entry edges and the Convoy’s east-edge road hexes', () => {
    expect(G.boards.map((b) => [b.board, b.position, b.rotation ?? 0])).toEqual([['4', '0,0', 0], ['2', '0,1', 0], ['5', '0,2', 0]]);
    const map = staticsFor(G).map;
    expect(G_GE_ENTRY.length).toBeGreaterThan(0);
    expect(G_GE_ENTRY.every((h) => map.edge('W').includes(h) && (h.startsWith('2') || h.startsWith('5')))).toBe(true);
    expect(G_RU_ENTRY.every((h) => h.startsWith('4'))).toBe(true);
    expect(G_CONVOY_ENTRY.length).toBeGreaterThan(0);
    expect(G_CONVOY_ENTRY.every((h) => map.edge('E').includes(h))).toBe(true);
    expect([G.turns, G.halfFinalTurn, G.firstSide, G.month, G.ec]).toEqual([14, false, 'ge', 4, 'moderate']);
  });

  it('OB as printed: the 10th SS with its armor and 9-1 Armor Leader, the Convoy, the 5th Tank Corps', () => {
    expect(obTotals(G, 'ge')).toEqual({
      'ge.658.s': 11, 'ge.348h.s': 1, 'ge.HMG': 1, 'ge.LMG': 4, 'ge.PSK': 2, 'ge.DC': 2, 'ge.L102': 1, 'ge.L91': 1, 'ge.L81': 2,
      'ge.pzvg': 1, 'ge.pzivh': 3, 'ge.spw251mg': 1, 'ge.spw2501': 3, 'ge.nag4500': 6, 'ge.opel': 6, 'ge.sdkfz7': 4,
    });
    expect(G.forces[0]!.armorLeaders).toEqual(['ge.al91']);
    expect(G.forces[0]!.dm).toEqual(['ge.HMG']);
    expect(G.forces[1]!.setup).toMatchObject({ kind: 'enter', turn: 5, orLater: true, edge: 'E', hexes: G_CONVOY_ENTRY });
    expect(obTotals(G, 'ru')).toEqual({ 'ru.628': 8, 'ru.447': 10, 'ru.LMG': 3, 'ru.L91': 1, 'ru.L81': 1, 'ru.L80': 1, 'ru.T3485': 3, 'ru.T34M43': 6 });
  });

  it('SSR 2: German inherent crews check on Morale 9, an unarmed truck’s driver keeps its own; the 251/sMG carries the SS 3-4-8', () => {
    const { engine, state } = newGame(G, 'g-crews');
    // The 10th SS are set up offboard to enter in the German Turn 1 RPh.
    const s = until(engine, setUp(engine, state), (x) => x.phase === 'MPh');
    const env = engine.env(s);
    const byDef = (d: string) => Object.values(s.pieces).find((p) => p.defId === d)!;
    expect(crewMoraleOf(env, byDef('ge.pzivh').id)).toBe(9);
    expect(crewMoraleOf(env, byDef('ge.spw2501').id)).toBe(9);
    // A Russian AFV keeps its counter's.
    const t34 = byDef('ru.T34M43');
    expect(crewMoraleOf(env, t34.id)).toBe((staticsFor(G).counters['ru.T34M43'] as unknown as { crewMorale: number }).crewMorale);
    // The HS starts aboard the SPW 251/sMG (German Vehicle Note 58, "or per SSR").
    const smg = byDef('ge.spw251mg');
    const hs = byDef('ge.348h.s');
    expect(hs.loc).toMatchObject({ kind: 'aboard', by: smg.id });
    // A Passenger of a halftrack still offboard fires no Panzerfaust (it is not on the map; SK4 4.4.2, ASLRB D6.1).
    expect(smg.loc.kind).toBe('offboard');
    expect(() => simplePfShots(env, 'ge', 'prep', [G_RU_ENTRY[0]!])).not.toThrow();
    expect(simplePfShots(env, 'ge', 'prep', [G_RU_ENTRY[0]!]).some((x) => x.unit === hs.id)).toBe(false);
  });

  it('SSR 2 and D3.42: the 10-2 Armor Leader’s Morale still replaces the SSR crew Morale of the AFV he is in', () => {
    const ge = applyBalance(G, ['ge']);
    const { engine, state } = newGame(ge, 'g-al');
    let s = until(engine, setUp(engine, state), (x) => engine.currentDecision(x)?.kind === 'asl.armorLeaders');
    const assign = engine.legalActions(s, 'ge').find((a) => a.type === 'armorLeader.assign') as { vehicle: string } | undefined;
    expect(assign).toBeDefined();
    s = submit(engine, s, assign as unknown as Record<string, unknown>);
    s = playOn(engine, s, (x) => engine.currentDecision(x)?.kind !== 'asl.armorLeaders');
    const env = engine.env(s);
    expect(crewMoraleOf(env, assign!.vehicle)).toBe(10);
    const other = Object.values(s.pieces).find((p) => p.defId === 'ge.pzivh' && p.id !== assign!.vehicle)!;
    expect(crewMoraleOf(env, other.id)).toBe(9);
  });

  it('A2.5: the Turn 1 Germans that never enter are eliminated, the HS aboard the SPW 251/sMG with it; nothing is asked of them after', () => {
    const { engine, state } = newGame(G, 'g-missed');
    // Every German phase passed: nothing enters on Turn 1.
    const s = playOn(engine, setUp(engine, state), (x) => x.turn === 2 && x.phase === 'MPh' && x.attacker === 'ge');
    expect([s.turn, s.phase, s.attacker]).toEqual([2, 'MPh', 'ge']);
    const byDef = (d: string) => Object.values(s.pieces).find((p) => p.defId === d)!;
    const smg = byDef('ge.spw251mg');
    expect(smg.loc.kind).toBe('eliminated');
    expect(byDef('ge.348h.s').loc.kind).toBe('eliminated');
    expect(Object.values(s.pieces).filter((p) => p.loc.kind === 'aboard')).toEqual([]);
    // The Convoy, still waiting, may change CE; an eliminated vehicle is offered nothing.
    const ce = engine.legalActions(s, 'ge').filter((a) => a.type === 'vmove.ce').map((a) => (a as unknown as { vehicle: string }).vehicle);
    expect(ce).not.toContain(smg.id);
    expect(ce.every((id) => s.pieces[id]!.loc.kind !== 'eliminated')).toBe(true);
  });

  it('SSR 3: no German unit enters board 4 before Turn 2; the Russians may', () => {
    const { engine, state } = newGame(G, 'g-b4');
    const env = engine.env(state);
    expect(G_BOARD4.length).toBeGreaterThan(300);
    expect(entryBarred(env, 'ge', G_BOARD4[10]!)).toMatch(/board 4 before Turn 2/);
    expect(entryBarred(env, 'ru', G_BOARD4[10]!)).toBeNull();
    expect(entryBarred(engine.env({ ...state, turn: 2 }), 'ge', G_BOARD4[10]!)).toBeNull();
  });

  it('SSR 4: the 1st Panzer Army is one Convoy offboard, due on Turn 5 or later', () => {
    const { engine, state } = newGame(G, 'g-convoy');
    const s0: GameState = setUp(engine, state);
    // No Convoy move before Turn 5.
    const t1 = playOn(engine, s0, (x) => x.phase === 'MPh' && x.attacker === 'ge');
    expect(engine.legalActions(t1, 'ge').some((a) => a.type === 'platoon.move')).toBe(false);
    // Turn 5: the Germans pick the one road hex, the Convoy is set up offboard behind it.
    const s = playOn(engine, t1, (x) => x.turn === 5 && x.phase === 'MPh' && x.attacker === 'ge');
    expect([s.turn, s.phase]).toEqual([5, 'MPh']);
    const env = engine.env(s);
    const trucks = Object.values(s.pieces).filter((p) => ['ge.nag4500', 'ge.opel', 'ge.sdkfz7'].includes(p.defId));
    expect(trucks).toHaveLength(16);
    const hexes = new Set(trucks.map((p) => (p.loc as { hex?: string }).hex));
    expect(trucks.every((p) => p.loc.kind === 'offboard')).toBe(true);
    expect(hexes.size).toBeGreaterThan(1);
    // E11.7: one road hex for the whole Convoy.
    expect(new Set(trucks.map((p) => String(p.tags['entryHexes']))).size).toBe(1);
    expect(G_CONVOY_ENTRY).toContain(String(trucks[0]!.tags['entryHexes']).split(',')[0]);
    const pl = platoonOf(env, trucks[0]!.id)!;
    expect(pl.convoy).toBe(true);
    expect([...pl.members].sort()).toEqual(trucks.map((p) => p.id).sort());
    expect(Object.values(platoonsExt(env).list).filter((r) => r.convoy)).toHaveLength(1);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'platoon.move')).toBe(true);
  });

  it('VC: ten vehicles exited in one or two Convoys win at once; nine, or ten spread over three Convoys, do not', () => {
    const exits = (counts: number[]) => ({ [CONVOY_EXT]: { exits: Object.fromEntries(counts.map((n, i) => [`P${i + 1}`, Array.from({ length: n }, (_, j) => ({ vehicle: `v${i}.${j}`, edge: 'W' }))])) } });
    expect(evaluateVictory(at(G, [], {}, [], exits([10])).env)).toBe('ge');
    expect(evaluateVictory(at(G, [], {}, [], exits([6, 4])).env)).toBe('ge');
    expect(evaluateVictory(at(G, [], {}, [], exits([9])).env)).toBe('ru');
    expect(evaluateVictory(at(G, [], {}, [], exits([4, 3, 3])).env)).toBe('ru');
    expect(G.victory[0]).toMatchObject({ immediate: true });
  });

  it('balance: the Germans add a 6-5-8 and get a 10-2 Armor Leader; the Russians take two 6-5-8 and the 10-2 off the Germans', () => {
    const ge = applyBalance(G, ['ge']);
    expect(obTotals(ge, 'ge')['ge.658.s']).toBe(12);
    expect(ge.forces[0]!.armorLeaders).toEqual(['ge.al102']);
    const ru = applyBalance(G, ['ru']);
    expect(obTotals(ru, 'ge')['ge.658.s']).toBe(9);
    expect(obTotals(ru, 'ge')['ge.L102']).toBeUndefined();
    for (const side of ['ge', 'ru']) expect(() => newGame(applyBalance(G, [side]), 'b')).not.toThrow();
  });
});
