import { describe, expect, it } from 'vitest';
import type { GameState, Piece, QueryEnv } from '@asl/engine';
import { achieved, clearRoadPath, evaluateVictory, exitAfvCount, observeVictory, victoryResult, type ScenarioDef, type VictoryCondition } from '@asl/rules';
import { applyBalance, newGame, optionOn, optionalRulesOf, scenarioById, staticsFor, TESTBED_VC_BUILDINGS } from '../src';
import { withoutSnipers } from './snipers';

/*
 * The victory condition kinds of the classic cards (ASLRB A26), judged on positions built by hand on the full ASL test
 * bed's board u: building Control swings and squad ratios (A), Melee hexes controlled by neither side and "only one player
 * has an unbroken unit in the building" with draws (B), a combined scenario's parts and its "double" victory (C), the
 * agreed draw rule (C SSR 6), "any other result is an American victory" (I), a cleared road path and a CVP lead (J), Guns
 * no longer manned (T5) and exits counted by hex (T1) or without prisoners (T6).
 */

const BASE = () => withoutSnipers(scenarioById('asl-testbed')!);
const scenario = (patch: Partial<ScenarioDef>): ScenarioDef => ({ ...BASE(), forces: [], ssr: [], ...patch });
const game = (sc: ScenarioDef) => newGame(sc, 'classic-vc');
type P = { id: string; def: string; side: string; hex: string; tags?: Record<string, unknown> };
/** A position: the game's state with these pieces on the map, Control as given and Melee in `melee` hexes. */
function at(sc: ScenarioDef, pieces: P[], ctl: { hexes?: Record<string, string>; buildings?: Record<string, string> } = {}, melee: string[] = [], ext: Record<string, unknown> = {}): { env: QueryEnv; state: GameState } {
  const g = game(sc);
  const map: Record<string, Piece> = { ...g.state.pieces };
  for (const p of pieces) map[p.id] = { id: p.id, defId: p.def, side: p.side, loc: p.hex === 'exited' ? { kind: 'offboard', edge: 'exited' } : { kind: 'hex', hex: p.hex }, tags: p.tags ?? {} } as Piece;
  const state: GameState = {
    ...g.state,
    pieces: map,
    hexMarkers: { ...g.state.hexMarkers, ...Object.fromEntries(melee.map((h) => [h, { melee: true }])) },
    ext: { ...g.state.ext, 'sk1.control': { hexes: ctl.hexes ?? {}, buildings: ctl.buildings ?? {} }, ...ext },
  };
  return { env: g.engine.env(state), state };
}

describe('A: building Control swing and the 3:1 squad ratio', () => {
  const [g1, g2, g3, r1, r2] = TESTBED_VC_BUILDINGS;
  const swing: VictoryCondition = { kind: 'controlSwing', side: 'ru', taken: [g1!, g2!, g3!], held: [r1!, r2!], margin: 2 };
  const ratio: VictoryCondition = { kind: 'squadRatio', side: 'ru', ratio: 3 };
  const sc = scenario({ victory: [{ kind: 'any', side: 'ru', of: [swing, ratio] }] });
  it('two enemy buildings taken and none lost holds; one of their own lost cancels one taken', () => {
    expect(achieved(at(sc, [], { buildings: { [g1!]: 'ru', [g2!]: 'ru' } }).env, swing)).toBe(true);
    expect(achieved(at(sc, [], { buildings: { [g1!]: 'ru', [g2!]: 'ru', [r1!]: 'ge' } }).env, swing)).toBe(false);
    expect(achieved(at(sc, [], { buildings: { [g1!]: 'ru', [g2!]: 'ru', [g3!]: 'ru', [r1!]: 'ge' } }).env, swing)).toBe(true);
  });
  it('3:1 in unbroken squad-equivalents: a HS is half a squad, a broken squad nothing', () => {
    const ru = [1, 2, 3].map((i) => ({ id: `r${i}`, def: 'ru.447', side: 'ru', hex: 'uC1' }));
    const ge = [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uX1' }];
    expect(achieved(at(sc, [...ru, ...ge]).env, ratio)).toBe(true);
    expect(achieved(at(sc, [...ru, ...ge, { id: 'g2', def: 'ge.247h', side: 'ge', hex: 'uX1' }]).env, ratio)).toBe(false);
    expect(achieved(at(sc, [...ru, ...ge, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uX1', tags: { broken: true } }]).env, ratio)).toBe(true);
    // No Russian left at all is no favorable ratio.
    expect(achieved(at(sc, []).env, ratio)).toBe(false);
  });
  it('the Russians win by either; otherwise the Germans (the side without a condition)', () => {
    expect(evaluateVictory(at(sc, [], { buildings: { [g1!]: 'ru', [g2!]: 'ru' } }).env)).toBe('ru');
    expect(evaluateVictory(at(sc, [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uX1' }]).env)).toBe('ge');
  });
});

describe('B: Melee hexes controlled by neither; only one side unbroken in the building; any other result a draw', () => {
  const building = TESTBED_VC_BUILDINGS[0]!;
  const map = staticsFor(BASE()).map;
  const hexes = [...map.hexes()].filter((h) => h.buildingId === building).map((h) => h.id);
  const vc = (side: string): VictoryCondition[] => [
    { kind: 'controlHexes', side, hexes, atLeast: 2, meleeNeutral: true },
    { kind: 'noGoodOrderEnemyIn', side, hexes: [hexes[0]!], buildings: true, unbroken: true, ownPresent: true },
  ];
  const sc = scenario({ victory: [{ kind: 'any', side: 'ru', of: vc('ru') }, { kind: 'any', side: 'ge', of: vc('ge') }], victoryTies: 'draw' });
  it('a hex in Melee counts for nobody', () => {
    const ctl = { hexes: { [hexes[0]!]: 'ru', [hexes[1]!]: 'ru' } };
    expect(achieved(at(sc, [], ctl).env, vc('ru')[0]!)).toBe(true);
    expect(achieved(at(sc, [], ctl, [hexes[1]!]).env, vc('ru')[0]!)).toBe(false);
  });
  it('only one side with an unbroken unit in the building wins; none there is no win', () => {
    const ru = { id: 'r1', def: 'ru.447', side: 'ru', hex: hexes[0]! };
    expect(evaluateVictory(at(sc, [ru]).env)).toBe('ru');
    expect(evaluateVictory(at(sc, [{ ...ru, tags: { broken: true } }]).env)).toBeNull();
    expect(evaluateVictory(at(sc, [ru, { id: 'g1', def: 'ge.467', side: 'ge', hex: hexes[1]! }]).env)).toBeNull();
  });
  it('both sides meeting a condition is a draw', () => {
    const ru = { id: 'r1', def: 'ru.447', side: 'ru', hex: hexes[0]! };
    // The Russians alone are unbroken there while the Germans Control two hexes of it.
    expect(evaluateVictory(at(sc, [ru], { hexes: { [hexes[0]!]: 'ge', [hexes[1]!]: 'ge' } }).env)).toBeNull();
  });
});

describe('C: two scenarios combined, a double victory, and the agreed draw rule', () => {
  const [b1, b2] = TESTBED_VC_BUILDINGS;
  const parts: VictoryCondition[] = [
    { kind: 'controlBuildings', side: 'ru', buildings: [b1!], atLeast: 1 },
    { kind: 'controlBuildings', side: 'ru', buildings: [b2!], atLeast: 1 },
    { kind: 'controlBuildings', side: 'ge', buildings: [b2!], atLeast: 1 },
  ];
  const sc = scenario({
    victory: parts,
    victoryParts: [
      { label: 'Scenario A', of: [0] },
      { label: 'Scenario B', of: [1, 2], ties: 'draw' },
    ],
    ssr: [{ module: 'draw-break', params: { loser: 'ru', unless: { kind: 'squadRatio', side: 'ru', ratio: 3, measure: 'squads' } }, text: '6. Prior to play, both players may agree ...' }],
  });
  it('one part won and the other drawn wins; each side one part is a draw; both parts is decisive', () => {
    // A: Russians hold b1; B: nobody holds b2 and both have a condition there: a draw.
    expect(victoryResult(at(applyBalance(sc, []), [], { buildings: { [b1!]: 'ru' } }).env)).toMatchObject({ winner: 'ru' });
    expect(victoryResult(at(applyBalance(sc, []), [], { buildings: { [b1!]: 'ru', [b2!]: 'ge' } }).env)).toMatchObject({ winner: null });
    const both = victoryResult(at(applyBalance(sc, []), [], { buildings: { [b1!]: 'ru', [b2!]: 'ru' } }).env);
    expect(both).toMatchObject({ winner: 'ru', decisive: true });
  });
  it('the agreed draw rule is off unless the players turn it on; on, a draw is a German win without the 3:1 ratio', () => {
    expect(optionalRulesOf(sc).map((o) => o.id)).toEqual(['draw-break']);
    const drawn = { buildings: { [b1!]: 'ru', [b2!]: 'ge' } };
    expect(evaluateVictory(at(applyBalance(sc, []), [], drawn).env)).toBeNull();
    const agreed = applyBalance(sc, [optionOn('draw-break')]);
    expect(evaluateVictory(at(agreed, [], drawn).env)).toBe('ge');
    const ru = [1, 2, 3].map((i) => ({ id: `r${i}`, def: 'ru.447', side: 'ru', hex: 'uC1' }));
    expect(evaluateVictory(at(agreed, [...ru, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uX1' }], drawn).env)).toBeNull();
  });
});

describe('I: any other result is an American victory', () => {
  it('with conditions for both sides and none met, the default winner wins', () => {
    const sc = scenario({ victory: [{ kind: 'eliminateCvp', side: 'am', cvp: 13, immediate: true }, { kind: 'eliminateCvp', side: 'ge', cvp: 13, immediate: true }], defaultWinner: 'am' });
    expect(evaluateVictory(at(sc, []).env)).toBe('am');
  });
});

describe('J: a road path clear of Good Order enemy MMC; a CVP lead', () => {
  const map = staticsFor(BASE()).map;
  const roadEdge = (e: string) => map.edge(e).filter((h) => map.hex(h)?.features.some((f) => f.startsWith('road:')));
  // Board u's road runs from its west edge (A5/A6) to its north edge (I1, Q1, Y1).
  const [from, to] = [roadEdge('W'), roadEdge('N')];
  const vc: VictoryCondition = { kind: 'roadPath', side: 'ru', from, to };
  const sc = scenario({ victory: [vc] });
  it('finds the path along road hexsides, and a Good Order enemy MMC on or adjacent to it closes that way', () => {
    const path = clearRoadPath(at(sc, []).env, vc as Extract<VictoryCondition, { kind: 'roadPath' }>);
    expect(path.length).toBeGreaterThan(1);
    for (let i = 1; i < path.length; i++) expect(map.roadHexside!(path[i - 1]!, path[i]!)).toBe(true);
    const mid = path[Math.floor(path.length / 2)]!;
    const block = map.neighbors(mid).find((n) => !path.includes(n))!;
    const after = clearRoadPath(at(sc, [{ id: 'g1', def: 'ge.467', side: 'ge', hex: block }]).env, vc as Extract<VictoryCondition, { kind: 'roadPath' }>);
    expect(after).not.toContain(mid);
    // A broken MMC, or a leader, does not close it.
    expect(clearRoadPath(at(sc, [{ id: 'g1', def: 'ge.467', side: 'ge', hex: block, tags: { broken: true } }]).env, vc as Extract<VictoryCondition, { kind: 'roadPath' }>)).toContain(mid);
    expect(clearRoadPath(at(sc, [{ id: 'g1', def: 'ge.L91', side: 'ge', hex: mid }]).env, vc as Extract<VictoryCondition, { kind: 'roadPath' }>)).toContain(mid);
  });
  it('a Good Order enemy squad on every exit of the start closes the path entirely', () => {
    const blockers = from.map((h, i) => ({ id: `g${i}`, def: 'ge.467', side: 'ge', hex: h }));
    expect(achieved(at(sc, blockers).env, vc)).toBe(false);
  });
  it('a CVP lead counts the CVP amassed less the CVP lost', () => {
    const lead: VictoryCondition = { kind: 'cvpLead', side: 'ru', margin: 3 };
    const cas = (side: string, vp: number) => ({ unit: `${side}${vp}`, side, kind: 'eliminated', defId: 'x', vp, turn: 1, phase: 'PFPh', reason: 'test' });
    expect(achieved(at(sc, [], {}, [], { 'sk1.casualties': [cas('ge', 4)] }).env, lead)).toBe(true);
    expect(achieved(at(sc, [], {}, [], { 'sk1.casualties': [cas('ge', 4), cas('ru', 2)] }).env, lead)).toBe(false);
  });
});

describe('T1 and T6: exits counted by hex, and without prisoners', () => {
  const sc = scenario({ victory: [] });
  const row = (unit: string, side: string, vp: number, from: string, extra: Record<string, unknown> = {}) => ({ unit, side, vp, from, turn: 2, attacker: side, ...extra });
  it('exitForce with `from`: only units that left from those hexes count, the enemy HS raising the requirement', () => {
    const vc: VictoryCondition = { kind: 'exitForce', side: 'ru', hsEquivalents: 2, smc: 1, perEnemyHsExit: 1, from: ['uQ10'] };
    const units = [
      { id: 'a1', def: 'ru.447', side: 'ru', hex: 'exited' },
      { id: 'l1', def: 'ru.L91', side: 'ru', hex: 'exited' },
      { id: 'g1', def: 'ge.247h', side: 'ge', hex: 'exited' },
    ];
    const rows = (gFrom: string, aFrom: string) => ({ 'sk1.exited': [row('a1', 'ru', 2, aFrom), row('l1', 'ru', 1, 'uQ10'), row('g1', 'ge', 1, gFrom)] });
    expect(achieved(at(sc, units, {}, [], rows('uA1', 'uQ10')).env, vc)).toBe(true);
    expect(achieved(at(sc, units, {}, [], rows('uQ10', 'uQ10')).env, vc)).toBe(false);
    expect(achieved(at(sc, units, {}, [], rows('uA1', 'uP10')).env, vc)).toBe(false);
  });
  it('exitVp with `excludePrisoners`: a prisoner row counts nothing', () => {
    const vc: VictoryCondition = { kind: 'exitVp', side: 'ru', edge: 'S', vp: 3, excludePrisoners: true };
    const ext = { 'sk1.exited': [row('r1', 'ru', 2, 'uA10'), row('g1', 'ru', 2, 'uA10', { prisoner: true, guard: 'r1' })] };
    expect(achieved(at(sc, [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'exited' }], {}, [], ext).env, vc)).toBe(false);
    expect(achieved(at(sc, [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'exited' }], {}, [], ext).env, { ...vc, excludePrisoners: false })).toBe(true);
  });
});

describe('observation of the new kinds (for the computer opponent)', () => {
  it('every new kind observes without throwing and agrees with the predicate', () => {
    const [b1, b2] = TESTBED_VC_BUILDINGS;
    const victory: VictoryCondition[] = [
      { kind: 'controlSwing', side: 'ru', taken: [b1!], held: [b2!], margin: 1 },
      { kind: 'squadRatio', side: 'ru', ratio: 3 },
      { kind: 'cvpLead', side: 'ru', margin: 1 },
      { kind: 'roadPath', side: 'ru', from: ['uA1'], to: ['uGG10'] },
      { kind: 'exitAfv', side: 'ru', edge: 'W', atLeast: 1 },
      { kind: 'afvVpRace', side: 'ge', perAfv: 1, perExit: 2, exits: { ge: ['uGG6'], ru: ['uA6'] } },
      { kind: 'gunsSilenced', side: 'ru', of: 'ge' },
    ];
    const { env } = at(scenario({ victory }), [], { buildings: { [b1!]: 'ru' } });
    const obs = observeVictory(env);
    expect(obs.map((o) => o.achieved)).toEqual(victory.map((v) => achieved(env, v)));
    expect(exitAfvCount(env, victory[4] as Extract<VictoryCondition, { kind: 'exitAfv' }>)).toBe(0);
  });
});
