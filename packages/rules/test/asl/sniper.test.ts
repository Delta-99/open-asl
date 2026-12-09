import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, SNIPER_EXT, SNIPER_PLACE_DECISION, aslConcealmentModules, aslCoreModules, currentSan, hasSniper, nextSniperPlacer, piecesModule, sniperHex, sniperPlaceIllegal, sniperPlacement, sniperState, sniperView, statics, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import { testBegin } from './helpers';

/*
 * Snipers before play (ASLRB A14.01, A14.1, A14.2): who has one, and where its counter may be placed.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];

const SIDES = (ru?: number, ge?: number): Partial<ScenarioDef> => ({
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, ...(ru !== undefined ? { san: ru } : {}) },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, ...(ge !== undefined ? { san: ge } : {}) },
  ],
});
const ge = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, ...extra });
const ru = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, ...extra });
/** Six German hexes close together, and one Russian squad well away from them. */
const SIX = [ge('g1', 'zK3'), ge('g2', 'zK4'), ge('g3', 'zK5'), ge('g4', 'zL4'), ge('g5', 'zM4'), ge('g6', 'zM5')];
const bed = (pieces: PieceSpec[], san: [number | undefined, number | undefined] = [7, 7]) =>
  makeEngine({ board: 'z', scenario: SIDES(...san), modules: ASL, extra: [testBegin], startPhase: 'setup', pieces, counters: { [CZ_DEF_ID]: CZ_DEF }, seed: 'sniper' });
const begin = (engine: Engine, state: GameState) => {
  const d = engine.currentDecision(state)!;
  return engine.submit(state, { type: 'test.begin', side: d.owner, decisionId: d.id } as Action).state;
};
const place = (engine: Engine, state: GameState, hex: string) => {
  const d = engine.currentDecision(state)!;
  return engine.submit(state, { type: 'sniper.place', hex, side: d.owner, decisionId: d.id } as Action);
};
const env = (engine: Engine, state: GameState) => engine.env(state);

/** Every legal hex is unoccupied and reaches `need` enemy-occupied hexes; every other unoccupied hex reaches fewer. */
function checkPlacement(engine: Engine, state: GameState, side: string) {
  const e = env(engine, state);
  const map = statics(e).map;
  const { occupied, enemy } = sniperView(e, side);
  const { hexes, need } = sniperPlacement(e, side);
  const count = (h: string) => [...enemy].filter((x) => map.distance(h, x) <= 6).length;
  const legal = new Set(hexes);
  for (const h of map.hexes()) {
    if (occupied.has(h.id)) expect(legal.has(h.id), `${h.id} occupied`).toBe(false);
    else expect(legal.has(h.id), `${h.id} reaches ${count(h.id)}, need ${need}`).toBe(count(h.id) >= need);
  }
  return { hexes, need };
}

describe('who has a Sniper (A14.01, A14.1)', () => {
  it('A14.01: a SAN of 2 or more gives the side a Sniper; a SAN of 1, or none, gives none', () => {
    const { engine, state } = bed([], [2, 1]);
    expect(hasSniper(env(engine, state), 'ru')).toBe(true);
    expect(hasSniper(env(engine, state), 'ge')).toBe(false);
    const none = bed([], [undefined, 7]);
    expect(hasSniper(env(none.engine, none.state), 'ru')).toBe(false);
  });

  it('A14.1: the current SAN is the OB\'s until the record holds one', () => {
    const { engine, state } = bed(SIX, [5, 7]);
    expect(currentSan(env(engine, state), 'ru')).toBe(5);
    const s = place(engine, begin(engine, state), sniperPlacement(env(engine, state), 'ru').hexes[0]!).state;
    expect(currentSan(env(engine, s), 'ru')).toBe(5);
    expect(sniperState(env(engine, s))!.sides['ru']!.san).toBe(5);
  });
});

describe('placement (A14.2)', () => {
  it('six enemy-occupied hexes reachable: only hexes within six hexes of all six', () => {
    const { engine, state } = bed([...SIX, ru('r1', 'zA10')]);
    const { need, hexes } = checkPlacement(engine, state, 'ru');
    expect(need).toBe(6);
    expect(hexes.length).toBeGreaterThan(0);
  });

  it('six where possible: a hex within six hexes of only five is refused', () => {
    const { engine, state } = bed([...SIX, ge('g7', 'zW4'), ru('r1', 'zA10')]);
    const e = env(engine, state);
    const map = statics(e).map;
    const five = [...map.hexes()].map((h) => h.id).find((h) => !sniperView(e, 'ru').occupied.has(h) && sniperPlacement(e, 'ru').reach.get(h) === 5)!;
    expect(five).toBeDefined();
    expect(sniperPlaceIllegal(e, 'ru', five)).toMatch(/Within six hexes of 6 enemy-occupied hexes where possible: .* reaches 5 \(ASLRB A14\.2\)/);
  });

  it('"if this is not possible ... ≥ five ..., etc.": three hexes far apart, the most any hex reaches is the need', () => {
    const { engine, state } = bed([ge('g1', 'zA1'), ge('g2', 'zA3'), ge('g3', 'zGG10'), ru('r1', 'zP5')]);
    const { need } = checkPlacement(engine, state, 'ru');
    expect(need).toBe(2);
  });

  it('"it may be set up anywhere if no enemy unit sets up onboard": every unoccupied hex', () => {
    const { engine, state } = bed([ru('r1', 'zP5'), { id: 'g1', def: 'ge.467', side: 'ge' }]);
    const e = env(engine, state);
    const { need, hexes } = checkPlacement(engine, state, 'ru');
    expect(need).toBe(0);
    expect(hexes.length).toBe([...statics(e).map.hexes()].length - 1);
    expect(hexes).not.toContain('zP5');
  });

  it('"unoccupied": a hex of his own units, his own hidden ones too, or of an enemy unit he sees, is refused', () => {
    const { engine, state } = bed([...SIX, ru('r1', 'zL5'), ru('r2', 'zL3', { tags: { hip: true } })]);
    const e = env(engine, state);
    for (const h of ['zL5', 'zL3', 'zK4']) expect(sniperPlaceIllegal(e, 'ru', h), h).toBe('The Sniper counter is placed in an unoccupied hex (ASLRB A14.2)');
    checkPlacement(engine, state, 'ru');
  });

  it('"including enemy \'?\'": a "?" (a Dummy stack too) occupies its hex and counts', () => {
    const { engine, state } = bed([...SIX.slice(0, 5), { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zM5' }, ru('r1', 'zA10')]);
    const e = env(engine, state);
    expect(sniperView(e, 'ru').enemy.has('zM5')).toBe(true);
    expect(sniperPlaceIllegal(e, 'ru', 'zM5')).toMatch(/unoccupied/);
    expect(checkPlacement(engine, state, 'ru').need).toBe(6);
  });

  it('an enemy hidden unit is not on the map for the placer: its hex is unoccupied and does not count (A12.3)', () => {
    const { engine, state } = bed([...SIX.slice(0, 5), ge('h1', 'zM5', { tags: { hip: true } }), ru('r1', 'zA10')]);
    const e = env(engine, state);
    expect(sniperView(e, 'ru').enemy.has('zM5')).toBe(false);
    expect(checkPlacement(engine, state, 'ru').need).toBe(5);
    expect(sniperPlaceIllegal(e, 'ru', 'zM5')).toBeNull();
  });

  it('a unit is a counter with its own MF/MP (Index "Unit"): a SW alone does not occupy its hex or count', () => {
    const { engine, state } = bed([...SIX.slice(0, 5), { id: 'w1', def: 'ge.LMG', side: 'ge', hex: 'zM5' }, ru('r1', 'zA10')]);
    const e = env(engine, state);
    expect(sniperView(e, 'ru').occupied.has('zM5')).toBe(false);
    expect(checkPlacement(engine, state, 'ru').need).toBe(5);
  });

  it('"excluding the enemy Sniper counter": the DEFENDER\'s counter neither occupies its hex nor counts for the ATTACKER', () => {
    const { engine, state } = bed([...SIX, ru('r1', 'zA10'), ru('r2', 'zA8')]);
    let s = begin(engine, state);
    const ruHex = sniperPlacement(env(engine, s), 'ru').hexes[0]!;
    s = place(engine, s, ruHex).state;
    const e = env(engine, s);
    expect(sniperView(e, 'ge').occupied.has(ruHex)).toBe(false);
    expect(sniperView(e, 'ge').enemy).toEqual(new Set(['zA10', 'zA8']));
  });

  it('the hex must be on the map', () => {
    const { engine, state } = bed(SIX);
    expect(sniperPlaceIllegal(env(engine, state), 'ru', 'zZZ99')).toMatch(/not a hex of the map/);
  });
});

describe('the placement decisions (A14.2: "prior to the start of play, each player (DEFENDER first)")', () => {
  it('the DEFENDER places, then the ATTACKER, then the first RPh begins; the record holds both counters', () => {
    const { engine, state } = bed([...SIX, ru('r1', 'zA10'), ru('r2', 'zA8')]);
    let s = begin(engine, state);
    let d = engine.currentDecision(s)!;
    expect([d.kind, d.owner, s.phase]).toEqual([SNIPER_PLACE_DECISION, 'ru', 'setup']);
    // The legal list is the placement's hexes, one action each.
    expect(engine.legalActions(s, 'ru').map((a) => a['hex'])).toEqual(sniperPlacement(env(engine, s), 'ru').hexes);
    const ruHex = sniperPlacement(env(engine, s), 'ru').hexes[0]!;
    // A refused hex is refused by `validate` with the reason.
    expect(engine.validate(s, { type: 'sniper.place', hex: 'zK3', side: 'ru', decisionId: d.id } as Action)).toMatch(/unoccupied/);
    const t = place(engine, s, ruHex);
    expect(t.events.find((e) => e.type === 'asl.sniper.placed')?.payload).toEqual({ side: 'ru', hex: ruHex, san: 7 });
    s = t.state;
    d = engine.currentDecision(s)!;
    expect([d.kind, d.owner, s.phase]).toEqual([SNIPER_PLACE_DECISION, 'ge', 'setup']);
    const geHex = sniperPlacement(env(engine, s), 'ge').hexes[0]!;
    s = place(engine, s, geHex).state;
    expect(s.phase).toBe('RPh');
    expect(s.turn).toBe(1);
    expect(s.attacker).toBe('ge');
    expect(sniperState(env(engine, s))).toEqual({ sides: { ru: { san: 7, hex: ruHex }, ge: { san: 7, hex: geHex } } });
    expect(sniperHex(env(engine, s), 'ge')).toBe(geHex);
    expect(nextSniperPlacer(env(engine, s))).toBeNull();
  });

  it('only a side with a Sniper places one; with none, play begins at once', () => {
    const one = bed([...SIX, ru('r1', 'zA10')], [1, 3]);
    let s = begin(one.engine, one.state);
    expect(one.engine.currentDecision(s)!.owner).toBe('ge');
    s = place(one.engine, s, sniperPlacement(env(one.engine, s), 'ge').hexes[0]!).state;
    expect(s.phase).toBe('RPh');
    expect(Object.keys(sniperState(env(one.engine, s))!.sides)).toEqual(['ge']);
    const none = bed([...SIX, ru('r1', 'zA10')], [undefined, undefined]);
    const s2 = begin(none.engine, none.state);
    expect(s2.phase).toBe('RPh');
    expect(s2.ext[SNIPER_EXT]).toBeUndefined();
  });

  it('a placer whose time runs out has his counter placed in the first legal hex', () => {
    const { engine, state } = bed([...SIX, ru('r1', 'zA10')]);
    const s = begin(engine, state);
    const d = engine.currentDecision(s)!;
    const auto = engine.ruleset.autoResolvers.get(SNIPER_PLACE_DECISION)!.map((x) => x.resolve(engine.env(s), d, 'timeout')).find(Boolean);
    expect(auto).toEqual({ type: 'sniper.place', hex: sniperPlacement(env(engine, s), 'ru').hexes[0] });
    // Nothing is decided for him while he still has time.
    expect(engine.ruleset.autoResolvers.get(SNIPER_PLACE_DECISION)!.map((x) => x.resolve(engine.env(s), d, 'auto')).find(Boolean)).toBeUndefined();
  });

  it('the placement rolls no dice', () => {
    const { engine, state } = bed([...SIX, ru('r1', 'zA10')]);
    const s = begin(engine, state);
    const t = place(engine, s, sniperPlacement(env(engine, s), 'ru').hexes[0]!);
    expect(t.events.filter((e) => e.type === 'dice.rolled')).toEqual([]);
  });
});
