import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import {
  CZ5_DEF,
  CZ5_DEF_ID,
  CZ_DEF,
  CZ_DEF_ID,
  CZ_WINDOW,
  FORTIFICATIONS_MODULE,
  SNIPER_ATTACK,
  SNIPER_CHOICE_DECISION,
  SNIPER_PLACED_EVENT,
  acrossSide,
  aslConcealmentModules,
  aslCoreModules,
  hexsideForDr,
  locationTargets,
  pendingSnipers,
  piecesModule,
  sniperHex,
  sniperState,
  sniperTem,
  statics,
  turnModule,
  type HexTerrainSpec,
  type ScenarioDef,
  type SniperAttackFn,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { declineSniperChecks, testFire } from './helpers';

/*
 * The Sniper's target (ASLRB A14.2, A14.21, A14.22, A14.23; C1.31, E.3). Board z, open ground unless a test lays out
 * terrain. A test action starts an effective Russian Sniper attack (dr 1) from the Russian counter: the dice that follow
 * are the Random Location DR (white, coloured) and then any Random Selection drs.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = {
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
};
export const testSniper = (at: Record<string, string>, forts: { id: string; side: string; kind: 'foxhole'; hex: string; hidden: boolean; capacity: 1 }[] = []): RuleModule => ({
  id: 'test.sniper',
  install(r) {
    r.setup({
      id: 'test.snipers',
      run(ctx) {
        for (const [side, hex] of Object.entries(at)) ctx.emit(SNIPER_PLACED_EVENT, { side, hex, san: 7 });
        if (forts.length) ctx.emit('asl.fort.placed', { side: forts[0]!.side, counters: forts });
      },
    });
    r.action<Action & { id: string }>({
      type: 'test.beneath',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        const p = ctx.state.pieces[a.id]!;
        ctx.emit('piece.moved', { id: a.id, loc: { ...p.loc, pos: { ent: 'foxhole' } } });
      },
    });
    r.action<Action & { sniper: string; dr: number }>({
      type: 'test.sniper',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: a.sniper, dr: a.dr });
      },
    });
  },
});
interface Bed {
  dice?: number[];
  pieces: PieceSpec[];
  at?: Record<string, string>;
  terrain?: Record<string, HexTerrainSpec>;
  hexMarkers?: Record<string, Record<string, unknown>>;
  ssr?: ScenarioDef['ssr'];
  seed?: string;
  /** Hidden foxholes of the Germans, placed before play. */
  foxholes?: string[];
}
function bed(o: Bed) {
  return makeEngine({
    board: 'z',
    scenario: { ...SIDES, ...(o.ssr ? { ssr: o.ssr } : {}) },
    modules: ASL,
    extra: [testFire, testSniper(o.at ?? { ru: 'zP5', ge: 'zGG10' }, (o.foxholes ?? []).map((hex, k) => ({ id: `ge.fort${k + 1}`, side: 'ge', kind: 'foxhole' as const, hex, hidden: true, capacity: 1 as const })))],
    startPhase: 'PFPh',
    terrain: o.terrain,
    hexMarkers: o.hexMarkers,
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    ...(o.dice ? { dice: [...o.dice, ...Array(40).fill(6)] } : {}),
    seed: o.seed ?? 'sniper-target',
    pieces: o.pieces,
  }) as { engine: Engine; state: GameState };
}
const ge = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, ...extra });
const ru = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, ...extra });
/** A Russian squad far off with a LOS over the open board: German stacks are inspected (A12.16). */
const WATCH = ru('rw', 'zA1');
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const types = (events: GameEvent[]) => events.map((e) => e.type).filter((t) => t.startsWith('asl.sniper.'));
// The Sniper Check (A14.4) is declined here: its own tests are in sniperCheck.test.ts.
const snipe = (engine: Engine, state: GameState, dr = 1) => declineSniperChecks(engine, act(engine, state, { type: 'test.sniper', sniper: 'ru', dr }));
const choose = (engine: Engine, state: GameState, choice: string) => declineSniperChecks(engine, act(engine, state, { type: 'sniper.choose', choice }));
const choiceOf = (engine: Engine, s: GameState) => {
  const d = engine.currentDecision(s)!;
  expect(d.kind).toBe(SNIPER_CHOICE_DECISION);
  return d.data as { step: string; choices: string[]; hex: string; loc?: string };
};
/** The targets attacked, as the result of each tells them (A14.3; its effect is `sniperResolve.test.ts`'s subject). */
const pending = (events: GameEvent[]) => of(events, 'asl.sniper.result').map(({ side, dr, loc, target }) => ({ side, dr, loc, target }));

/** `n` hexes from `hex` across the counter's hexside `c` (B.8 numbering), stepped hex by hex on the map. */
function stepped(engine: Engine, s: GameState, hex: string, c: number, n: number): string {
  const map = statics(engine.env(s)).map;
  let h = hex;
  for (let k = 0; k < n; k++) h = acrossSide(map, h, hexsideForDr(c))!;
  return h;
}

describe('the Random Location DR (A14.2, C1.31, E.3)', () => {
  it('"the colored dr indicates ... the hexside direction": each of the six, numbered from the top clockwise, the white dr hexes along that grain', () => {
    for (let c = 1; c <= 6; c++) {
      for (const n of [1, 3]) {
        const { engine, state } = bed({ dice: [n, c], pieces: [WATCH, ge('g1', 'zK5')] });
        const t = snipe(engine, state);
        const located = of(t.events, 'asl.sniper.located')[0]!;
        expect(located, `c${c} n${n}`).toMatchObject({ side: 'ru', from: 'zP5', dr: [n, c], hexside: c, hexes: n, to: stepped(engine, state, 'zP5', c, n) });
      }
    }
    // Hexside 1 is the counter's top one: due north up the hex column.
    const { engine, state } = bed({ dice: [3, 1], pieces: [WATCH, ge('g1', 'zP2')] });
    expect(of(snipe(engine, state).events, 'asl.sniper.located')[0]!['to']).toBe('zP2');
  });

  it('"and move his Sniper counter to that hex": the counter moves at once, with no choice between the DR and the move (A12.12)', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH, ge('g1', 'zP8')] });
    const t = snipe(engine, state);
    expect(types(t.events)).toEqual(['asl.sniper.located', 'asl.sniper.moved', 'asl.sniper.target', 'asl.sniper.result']);
    expect(of(t.events, 'asl.sniper.moved')).toEqual([{ side: 'ru', from: 'zP5', to: 'zP8' }]);
    expect(sniperHex(engine.env(t.state), 'ru')).toBe('zP8');
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'g1' }]);
  });

  it('a target hex off the map (C1.321): no target there; the counter goes on to the closest hex with one (A14.21)', () => {
    // From B5, four hexes toward hexside 6 (north-west) is off the map's west edge.
    const { engine, state } = bed({ dice: [4, 6], at: { ru: 'zB5', ge: 'zGG10' }, pieces: [WATCH, ge('g1', 'zD5'), ge('g2', 'zJ5')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.located')[0]).toMatchObject({ from: 'zB5', to: null });
    expect(of(t.events, 'asl.sniper.moved')).toEqual([{ side: 'ru', from: 'zB5', to: 'zD5', alternate: true }]);
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zD5', target: 'g1' }]);
  });
});

describe('the Location and the target (A14.2)', () => {
  const BUILDING: Record<string, HexTerrainSpec> = { zP8: { terrain: 'building-stone', buildingId: 'z-B1', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 } };

  it('"> one Location occupied by an eligible enemy unit(s), the Sniper player selects which": a choice of Location, on the map', () => {
    const { engine, state } = bed({ dice: [3, 4], terrain: BUILDING, pieces: [WATCH, ge('g1', 'zP8'), ge('g2', 'zP8', { level: 1 })] });
    const t = snipe(engine, state);
    const c = choiceOf(engine, t.state);
    expect(c).toMatchObject({ step: 'location', hex: 'zP8', choices: ['zP8', 'zP8:1'] });
    expect(engine.legalActions(t.state, 'ru').map((a) => a['choice'])).toEqual(['zP8', 'zP8:1']);
    const d = engine.currentDecision(t.state)!;
    expect(engine.validate(t.state, { type: 'sniper.choose', choice: 'zK5', side: 'ru', decisionId: d.id } as Action)).toMatch(/Locations holding an eligible target \(ASLRB A14\.2\)/);
    // The dice and the move are in the state before the choice; the sequence waits in the record.
    expect(sniperHex(engine.env(t.state), 'ru')).toBe('zP8');
    expect(sniperState(engine.env(t.state))!.current).toMatchObject({ step: 'location', side: 'ru', dr: 1 });
    const m = choose(engine, t.state, 'zP8:1');
    expect(pending(m.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8:1', target: 'g2' }]);
    expect(sniperState(engine.env(m.state))!.current).toBeUndefined();
    expect(engine.currentDecision(m.state)).toMatchObject({ kind: 'phase', owner: 'ge' });
  });

  it('"prior to Random Selection, the Sniper may choose ... a Vulnerable Inherent Crew": a CE AFV beside a squad', () => {
    const pieces = [WATCH, ge('g1', 'zP8'), { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } }];
    const { engine, state } = bed({ dice: [3, 4], pieces });
    const t = snipe(engine, state);
    expect(choiceOf(engine, t.state)).toMatchObject({ step: 'pick', loc: 'zP8', choices: ['tk', 'random'] });
    const m = choose(engine, t.state, 'tk');
    expect(pending(m.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'tk' }]);
    // Random Selection instead: a dr each, the AFV's crew among them (the squad 5, the crew 3).
    const rs = bed({ dice: [3, 4, 5, 3], pieces });
    const r = choose(rs.engine, snipe(rs.engine, rs.state).state, 'random');
    expect(of(r.events, 'asl.sniper.selection')[0]).toMatchObject({ rolls: [{ target: 'g1', dr: 5 }, { target: 'tk', dr: 3 }], chosen: ['g1'] });
  });

  it('a Buttoned Up AFV is no target (A14.22): only the squad, with no choice', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH, ge('g1', 'zP8'), { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { vca: 0 } }] });
    const t = snipe(engine, state);
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'g1' }]);
  });

  it('the enemy Sniper counter, "part of every Location in the hex": the Sniper may choose it; alone it is the target', () => {
    const both = bed({ dice: [3, 4], at: { ru: 'zP5', ge: 'zP8' }, pieces: [WATCH, ge('g1', 'zP8')] });
    const t = snipe(both.engine, both.state);
    expect(choiceOf(both.engine, t.state)).toMatchObject({ step: 'pick', choices: ['sniper', 'random'] });
    expect(pending(choose(both.engine, t.state, 'sniper').events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'sniper' }]);
    // Random Selection is among units: the squad, the one unit, with no dr.
    expect(pending(choose(both.engine, t.state, 'random').events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'g1' }]);
    const alone = bed({ dice: [3, 4], at: { ru: 'zP5', ge: 'zP8' }, pieces: [WATCH, ge('g1', 'zK2')] });
    expect(pending(snipe(alone.engine, alone.state).events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'sniper' }]);
  });

  it('"use Random Selection to determine the target(s)": a dr per unit, the highest attacked', () => {
    const { engine, state } = bed({ dice: [3, 4, 2, 5, 3], pieces: [WATCH, ge('g1', 'zP8'), ge('g2', 'zP8'), ge('g3', 'zP8')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.selection')).toEqual([{ side: 'ru', loc: 'zP8', rolls: [{ target: 'g1', dr: 2 }, { target: 'g2', dr: 5 }, { target: 'g3', dr: 3 }], chosen: ['g2'] }]);
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'g2' }]);
  });

  it('"only one (Sniper\'s choice) is attacked by the initial Sniper attack dr; the others are each subject to a new Sniper dr"', () => {
    // Random Selection 5, 5, 2: g1 and g2 tie. The Sniper takes g2 first; g1's new Sniper dr is 2 (effective).
    const { engine, state } = bed({ dice: [3, 4, 5, 5, 2, 2], pieces: [WATCH, ge('g1', 'zP8'), ge('g2', 'zP8'), ge('g3', 'zP8')] });
    const t = snipe(engine, state);
    expect(choiceOf(engine, t.state)).toMatchObject({ step: 'tie', loc: 'zP8', choices: ['g1', 'g2'] });
    expect(pendingSnipers(engine.env(t.state))).toEqual([]);
    const m = choose(engine, t.state, 'g2');
    expect(of(m.events, 'asl.sniper.target')).toEqual([{ side: 'ru', loc: 'zP8', targets: ['g2', 'g1'] }]);
    expect(of(m.events, 'asl.sniper.tieDr')).toEqual([{ side: 'ru', target: 'g1', dr: 2, effective: true }]);
    expect(pending(m.events)).toEqual([
      { side: 'ru', dr: 1, loc: 'zP8', target: 'g2' },
      { side: 'ru', dr: 2, loc: 'zP8', target: 'g1' },
    ]);
    // A new dr of 3–6 leaves that one unharmed.
    const miss = bed({ dice: [3, 4, 5, 5, 2, 4], pieces: [WATCH, ge('g1', 'zP8'), ge('g2', 'zP8'), ge('g3', 'zP8')] });
    const n = choose(miss.engine, snipe(miss.engine, miss.state).state, 'g1');
    expect(pending(n.events).map((p) => p['target'])).toEqual(['g1']);
    expect(of(n.events, 'asl.sniper.tieDr')).toEqual([{ side: 'ru', target: 'g2', dr: 4, effective: false }]);
  });

  it('a time out takes Random Selection before it, and the first of a tie', () => {
    const pieces = [WATCH, ge('g1', 'zP8'), { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } }];
    const { engine, state } = bed({ dice: [3, 4, 5, 3], pieces });
    const t = engine.timeout(snipe(engine, state).state)!;
    expect(of(t.events, 'asl.sniper.selection')[0]).toMatchObject({ chosen: ['g1'] });
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'g1' }]);
  });
});

describe('non-targets (A14.22)', () => {
  it('"hidden ... units" are passed over unseen; so are units in an Interior Building hex, prisoners and friendly units', () => {
    const block: Record<string, HexTerrainSpec> = {};
    for (const h of ['zP8', 'zP7', 'zQ8', 'zQ9', 'zP9', 'zO9', 'zO8']) block[h] = { terrain: 'building-stone', buildingId: 'z-B2' };
    const { engine, state } = bed({
      dice: [3, 4],
      terrain: block,
      pieces: [WATCH, ge('h1', 'zP8', { tags: { hip: true } }), ge('i1', 'zP8'), ru('r1', 'zP8'), ge('pr', 'zP8', { tags: { prisoner: true } }), ge('g1', 'zP2')],
    });
    const t = snipe(engine, state);
    // P8 is surrounded by the building's hexes: Interior. The counter goes on to the squad in P2.
    expect(of(t.events, 'asl.sniper.moved')).toEqual([
      { side: 'ru', from: 'zP5', to: 'zP8' },
      { side: 'ru', from: 'zP8', to: 'zP2', alternate: true },
    ]);
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP2', target: 'g1' }]);
  });

  it('the enemy Sniper counter alone makes a hex a target hex (A14.21 "one/both of them")', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.moved').at(-1)).toEqual({ side: 'ru', from: 'zP8', to: 'zGG10', alternate: true });
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zGG10', target: 'sniper' }]);
  });

  it('no target anywhere: the counter stays in the target hex and nothing is attacked', () => {
    const { engine, state } = bed({ dice: [3, 4], at: { ru: 'zP5' }, pieces: [WATCH] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.noTarget')).toEqual([{ side: 'ru', hex: 'zP8' }]);
    expect(pending(t.events)).toEqual([]);
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'phase' });
  });
});

describe('the Alternate Target (A14.21)', () => {
  it('"moved to, and will attack, the hex closest (in hexes) to that target hex": one closest hex', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH, ge('g1', 'zP10'), ge('g2', 'zK8')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.moved')).toEqual([
      { side: 'ru', from: 'zP5', to: 'zP8' },
      { side: 'ru', from: 'zP8', to: 'zP10', alternate: true },
    ]);
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP10', target: 'g1' }]);
  });

  it('"Should ≥ two such hexes be equidistant, the Location with the lowest TEM is the target": open ground (0) rather than woods (+1)', () => {
    const { engine, state } = bed({ dice: [3, 4], terrain: { zP10: { terrain: 'woods' } }, pieces: [WATCH, ge('g1', 'zP10'), ge('g2', 'zP6')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.compared')).toEqual([{ side: 'ru', hexes: ['zP10', 'zP6'], tem: { zP10: 1, zP6: 0 }, lowest: ['zP6'] }]);
    expect(of(t.events, 'asl.sniper.moved').at(-1)).toEqual({ side: 'ru', from: 'zP8', to: 'zP6', alternate: true });
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP6', target: 'g2' }]);
  });

  it('"the lowest ... in-hex TEM/SMOKE DRM": SMOKE counts; the Q&A\'s squads A–D: the wooden building without SMOKE is the target', () => {
    // Around P8 at two hexes: A wooden building +2 with +3 SMOKE (P10), B stone building +3 (R7), C woods +1 with +3 SMOKE (N9),
    // D wooden building +2 (R9). The +3 SMOKE is two ½" grenades (+2 each, never above +3).
    const terrain: Record<string, HexTerrainSpec> = {
      zP10: { terrain: 'building-wood', buildingId: 'z-A' },
      zR7: { terrain: 'building-stone', buildingId: 'z-B' },
      zN9: { terrain: 'woods' },
      zR9: { terrain: 'building-wood', buildingId: 'z-D' },
    };
    const { engine, state } = bed({ dice: [3, 4], terrain, hexMarkers: { zP10: { smoke: 2 }, zN9: { smoke: 2 } }, pieces: [WATCH, ge('a', 'zP10'), ge('b', 'zR7'), ge('c', 'zN9'), ge('d', 'zR9')] });
    const map = statics(engine.env(state)).map;
    expect(['zP10', 'zR7', 'zN9', 'zR9'].map((h) => map.distance('zP8', h))).toEqual([2, 2, 2, 2]);
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.compared')[0]).toMatchObject({ tem: { zP10: 5, zR7: 3, zN9: 4, zR9: 2 }, lowest: ['zR9'] });
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zR9', target: 'd' }]);
  });

  it('"If the target hex is still undetermined, the Sniper player chooses which of those equidistant hexes": the tied hexes', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH, ge('g1', 'zP10'), ge('g2', 'zP6')] });
    const t = snipe(engine, state);
    const c = choiceOf(engine, t.state);
    expect(c).toMatchObject({ step: 'hex', hex: 'zP8', choices: ['zP10', 'zP6'] });
    expect(engine.legalActions(t.state, 'ru').map((a) => a['choice'])).toEqual(['zP10', 'zP6']);
    const m = choose(engine, t.state, 'zP10');
    expect(of(m.events, 'asl.sniper.moved')).toEqual([{ side: 'ru', from: 'zP8', to: 'zP10', alternate: true }]);
    expect(pending(m.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP10', target: 'g1' }]);
  });

  it('Height Advantage is NA (A14.21 EXC): a squad on a level-one hill ties a squad at ground level', () => {
    const { engine, state } = bed({ dice: [3, 4], terrain: { zP10: { terrain: 'open', elevation: 1 } }, pieces: [WATCH, ge('g1', 'zP10'), ge('g2', 'zP6')] });
    expect(choiceOf(engine, snipe(engine, state).state)).toMatchObject({ step: 'hex', choices: ['zP10', 'zP6'] });
  });

  it('a hex chosen among equidistant ones is attacked at its lowest-TEM Location (Q&A [K33-ARE] to A14.2 & A14.21)', () => {
    const terrain: Record<string, HexTerrainSpec> = { zP10: { terrain: 'building-stone', buildingId: 'z-B1', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 } };
    // P10: a squad at ground level (+3) and one upstairs (+3); P6 a squad in the open (0): P6 is lowest.
    const { engine, state } = bed({ dice: [3, 4], terrain, pieces: [WATCH, ge('g1', 'zP10'), ge('g2', 'zP10', { level: 1 }), ge('g3', 'zP6')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.compared')[0]).toMatchObject({ tem: { zP10: 3, 'zP10:1': 3, zP6: 0 }, lowest: ['zP6'] });
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP6', target: 'g3' }]);
  });

  it('with only one alternate hex the Sniper player picks its Location (Q&A [VFTT 2 Feb 1998] to A14.21)', () => {
    const terrain: Record<string, HexTerrainSpec> = { zP10: { terrain: 'building-stone', buildingId: 'z-B1', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 } };
    const { engine, state } = bed({ dice: [3, 4], terrain, pieces: [WATCH, ge('g1', 'zP10'), ge('g2', 'zP10', { level: 1 })] });
    expect(choiceOf(engine, snipe(engine, state).state)).toMatchObject({ step: 'location', hex: 'zP10', choices: ['zP10', 'zP10:1'] });
  });
});

describe('concealed targets (A14.23)', () => {
  const cz = (id: string, hex: string, big = false): PieceSpec => ({ id, def: big ? CZ5_DEF_ID : CZ_DEF_ID, side: 'ge', hex });
  const hid = (id: string, hex: string, extra: Partial<PieceSpec> = {}) => ge(id, hex, { tags: { concealed: true }, ...extra });

  it('a concealed stack alone: its owner declares the number of eligible targets; one: that unit is selected', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH, cz('q1', 'zP8'), hid('c1', 'zP8')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.declared')).toEqual([{ side: 'ru', loc: 'zP8', n: 1 }]);
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'cz:1' }]);
  });

  it('"If it contains none (i.e., is a Dummy stack), it is automatically eliminated"', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH, cz('q1', 'zP8'), cz('q2', 'zP8')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.declared')).toEqual([{ side: 'ru', loc: 'zP8', n: 0 }]);
    expect(of(t.events, 'asl.cz.dummyRemoved')).toEqual([{ loc: 'zP8', side: 'ge', reason: 'sniper', n: 2 }]);
    expect(t.state.pieces['q1']!.loc.kind).toBe('eliminated');
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'cz' }]);
  });

  it('"two or more": Random Selection among them, named only by number; a tie offers "concealed unit 1/2" (Q&A [K33] to A14.23)', () => {
    const { engine, state } = bed({ dice: [3, 4, 4, 4], pieces: [WATCH, cz('q1', 'zP8'), hid('c1', 'zP8'), hid('c2', 'zP8')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.declared')).toEqual([{ side: 'ru', loc: 'zP8', n: 2 }]);
    expect(of(t.events, 'asl.sniper.selection')[0]).toEqual({ side: 'ru', loc: 'zP8', rolls: [{ target: 'cz:1', dr: 4 }, { target: 'cz:2', dr: 4 }], chosen: ['cz:1', 'cz:2'] });
    expect(choiceOf(engine, t.state)).toMatchObject({ step: 'tie', choices: ['cz:1', 'cz:2'] });
    const labels = t.events.filter((e) => e.type === 'dice.rolled').map((e) => (e.payload as { label: string }).label);
    expect(labels.some((l) => /c1|c2|q1/.test(l))).toBe(false);
  });

  it('"treat the concealed stack as one possible target ... for Random Selection" beside an unconcealed squad', () => {
    // Random Selection: the squad 2, the "?" stack 6; then the stack declares 1.
    const { engine, state } = bed({ dice: [3, 4, 2, 6], pieces: [WATCH, ge('g1', 'zP8'), cz('q1', 'zP8'), hid('c1', 'zP8'), hid('c2', 'zP8', { def: 'ge.247' })] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.selection')[0]).toMatchObject({ rolls: [{ target: 'g1', dr: 2 }, { target: 'cz', dr: 6 }], chosen: ['cz'] });
    expect(of(t.events, 'asl.sniper.declared')).toEqual([{ side: 'ru', loc: 'zP8', n: 2 }]);
  });

  it('the Dummies of a stack holding real units are one combined target, removed when chosen (Q&A [K33] to A.9, A14.23 & E1.4)', () => {
    // One real squad and two Dummy "?" over it: two targets; Random Selection 1 (the squad), 5 (the Dummies).
    const { engine, state } = bed({ dice: [3, 4, 1, 5], pieces: [WATCH, cz('q1', 'zP8'), cz('q2', 'zP8'), cz('q3', 'zP8'), hid('c1', 'zP8')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.declared')).toEqual([{ side: 'ru', loc: 'zP8', n: 2 }]);
    expect(of(t.events, 'asl.cz.dummyRemoved')).toEqual([{ loc: 'zP8', side: 'ge', reason: 'sniper', n: 2, beneath: true }]);
    expect(pending(t.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP8', target: 'cz:2' }]);
  });

  it('a real stack holding no eligible target (a Buttoned Up AFV beneath a 5/8" "?") is announced and passed over', () => {
    // In woods, where a concealed vehicle keeps its "?" (A12.2).
    const { engine, state } = bed({ dice: [3, 4], terrain: { zP8: { terrain: 'woods' } }, pieces: [WATCH, cz('q1', 'zP8', true), hid('tk', 'zP8', { def: 'ge.pzivf2', tags: { concealed: true, vca: 0 } }), ge('g1', 'zP10')] });
    const t = snipe(engine, state);
    expect(of(t.events, 'asl.sniper.noEligible')).toEqual([{ side: 'ru', loc: 'zP8' }]);
    expect(of(t.events, 'asl.sniper.moved').at(-1)).toEqual({ side: 'ru', from: 'zP8', to: 'zP10', alternate: true });
  });
});

describe('the TEM used (A14.21)', () => {
  it('a CE crew has no in-hex TEM; a concealed stack takes its Location\'s', () => {
    const terrain: Record<string, HexTerrainSpec> = { zP8: { terrain: 'woods' } };
    const { engine, state } = bed({ pieces: [WATCH, { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'zP8', tags: { ce: true, vca: 0 } }, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zP8' }, ge('c1', 'zP8', { tags: { concealed: true } })], terrain });
    const env = engine.env(state);
    expect(locationTargets(env, 'ru', 'zP8')).toEqual(['tk', 'cz']);
    expect(sniperTem(env, 'ru', 'zP8', 'tk')).toBe(0);
    expect(sniperTem(env, 'ru', 'zP8', 'cz')).toBe(1);
  });
});

describe('the reveal window (A14.21 "Hidden Fortifications ... may be revealed at this time")', () => {
  const ssr = [{ module: FORTIFICATIONS_MODULE, params: { side: 'ge', foxholes: 2, within: ['zP10', 'zP6'] } }];

  it('opens for the target side whenever the Sniper side cannot rule out a hidden Fortification in the equidistant hexes', () => {
    const { engine, state } = bed({ dice: [3, 4], ssr, pieces: [ge('g1', 'zP10'), ge('g2', 'zP6')] });
    const t = snipe(engine, state);
    const d = engine.currentDecision(t.state)!;
    expect([d.kind, d.owner, d.deadlineClass]).toEqual([CZ_WINDOW, 'ge', 'window']);
    expect(d.data).toMatchObject({ window: 'sniperReveal', loc: 'zP10', stacks: ['zP10', 'zP6'], forts: [] });
    // Asked once the Random Location DR is made and shown (its direction and distance, the hex it named): the owner sees the
    // equidistant hexes the comparison is about before he chooses; the comparison comes after his answer.
    expect(of(t.events, 'asl.sniper.located')).toHaveLength(1);
    expect(of(t.events, 'asl.sniper.compared')).toEqual([]);
    expect(sniperState(engine.env(t.state))?.awaiting).toEqual({ kind: 'reveal', side: 'ru', dr: 1, hexes: ['zP10', 'zP6'] });
    // Nothing revealed: the two open hexes tie and the Sniper player chooses.
    const m = act(engine, t.state, { type: 'cz.window', choice: { forts: [] } });
    expect(choiceOf(engine, m.state)).toMatchObject({ step: 'hex', choices: ['zP10', 'zP6'] });
    expect(sniperState(engine.env(m.state))?.awaiting).toBeUndefined();
  });

  it('a hidden foxhole revealed there counts: the squad beneath it takes +2, and the other hex is the target', () => {
    const pieces = [ge('g1', 'zP10'), ge('g2', 'zP6')];
    const { engine, state } = bed({ dice: [3, 4], ssr, foxholes: ['zP10'], pieces });
    const s = act(engine, state, { type: 'test.beneath', id: 'g1' } as never).state;
    const t = snipe(engine, s);
    const d = engine.currentDecision(t.state)!;
    expect(d.data).toMatchObject({ window: 'sniperReveal', forts: ['ge.fort1'] });
    // The Russian sees only that a window is open.
    expect(engine.legalActions(t.state, 'ge').map((a) => a['choice'])).toEqual([{ forts: [] }, { forts: ['ge.fort1'] }]);
    const m = act(engine, t.state, { type: 'cz.window', choice: { forts: ['ge.fort1'] } });
    expect(of(m.events, 'asl.fort.revealed')).toMatchObject([{ reason: 'sniper' }]);
    expect(of(m.events, 'asl.sniper.compared')[0]).toMatchObject({ tem: { zP10: 2, zP6: 0 }, lowest: ['zP6'] });
    expect(pending(m.events)).toEqual([{ side: 'ru', dr: 1, loc: 'zP6', target: 'g2' }]);
    // The standing order keeps it hidden: the hexes tie (a fresh game: forced dice are spent once).
    const b = bed({ dice: [3, 4], ssr, foxholes: ['zP10'], pieces });
    const kept = b.engine.timeout(snipe(b.engine, act(b.engine, b.state, { type: 'test.beneath', id: 'g1' } as never).state).state)!;
    expect(choiceOf(b.engine, kept.state)).toMatchObject({ step: 'hex', choices: ['zP10', 'zP6'] });
  });

  it('no window where nothing could be hidden', () => {
    const { engine, state } = bed({ dice: [3, 4], pieces: [WATCH, ge('g1', 'zP10'), ge('g2', 'zP6')] });
    expect(engine.currentDecision(snipe(engine, state).state)!.kind).toBe(SNIPER_CHOICE_DECISION);
  });
});

describe('the queue and the sequence across the Player Turn (A14.1, A14.2)', () => {
  it('a later Sniper attack waits while the Sniper player chooses; the record is clear once the attack is made', () => {
    // German IFT DR 3 4 = 7 (Russian SAN); MC 3 3 = 6... both SAN 7 here, so: IFT 7 calls the Russian Sniper; the Russian MC 4 3 = 7
    // calls the German Sniper. Russian dr 1 (window: attack), Random Location 3, 4 → zP8 holding two German squads... tie.
    const pieces = [ge('g1', 'zK5'), ru('r1', 'zK4'), ge('g2', 'zP8'), ge('g3', 'zP8'), WATCH];
    const { engine, state } = bed({ dice: [3, 4, 4, 3, 1, 5, 3, 4, 4, 4], pieces });
    let t = act(engine, state, { type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'zK4' }, mode: 'prep' });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: CZ_WINDOW, owner: 'ru' });
    t = act(engine, t.state, { type: 'cz.window', choice: { yes: false } });
    expect(choiceOf(engine, t.state)).toMatchObject({ step: 'tie', choices: ['g2', 'g3'] });
    // The German Sniper's attack is still queued behind it.
    expect(pendingSnipers(engine.env(t.state))).toEqual([{ side: 'ge', by: 'ru', total: 7 }]);
    t = choose(engine, t.state, 'g3');
    expect(sniperState(engine.env(t.state))!.current).toBeUndefined();
    // Now the German Sniper dr (6 in the dice that follow): no effect, and the queue is empty.
    expect(of(t.events, 'asl.sniper.dr').map((p) => p['side'])).toEqual(['ge']);
    expect(pendingSnipers(engine.env(t.state))).toEqual([]);
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'phase', owner: 'ge' });
  });

  it('across turns: the attack made in the German PFPh leaves no sequence; in the Russian Player Turn a squad moves and is fired on', () => {
    const pieces = [ge('g2', 'zP8'), ge('g3', 'zP8'), ru('r1', 'zK8'), WATCH];
    const { engine, state } = bed({ dice: [3, 4, 5, 5], pieces });
    let s = choose(engine, snipe(engine, state).state, 'g2').state;
    expect(sniperState(engine.env(s))!.current).toBeUndefined();
    for (let guard = 0; guard < 300 && !(s.phase === 'MPh' && s.attacker === 'ru'); guard++) {
      const d = engine.currentDecision(s)!;
      expect(d.kind).not.toBe(SNIPER_CHOICE_DECISION);
      if (d.kind === CZ_WINDOW) {
        s = act(engine, s, { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback } as never).state;
        continue;
      }
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|done|decline|skip|none/i.test(a.type)) ?? legal[0]!;
      s = engine.submit(s, pick).state;
    }
    expect([s.phase, s.attacker]).toEqual(['MPh', 'ru']);
    expect(sniperState(engine.env(s))!.current).toBeUndefined();
    expect(pendingSnipers(engine.env(s))).toEqual([]);
    s = act(engine, s, { type: 'move.start', units: ['r1'] }).state;
    const step = act(engine, s, { type: 'move.step', to: 'zL8' });
    expect(step.state.pieces['r1']!.loc).toMatchObject({ hex: 'zL8' });
    expect(engine.legalActions(step.state, 'ge').some((a) => a.type === 'defFire')).toBe(true);
  });
});
