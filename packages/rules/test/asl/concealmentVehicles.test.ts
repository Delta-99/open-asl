import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, czAt, czRow, piecesModule, redactState, turnModule, type FortPlacement, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * The vehicle / unemplaced Gun row of the Concealment Table (ASLRB A12.2, A12.121, A12.122): "The rules of concealment apply
 * equally to vehicles (and their PRC) ... and non-Emplaced Guns except that such concealment is lost immediately (regardless
 * of range) whenever the unit is in the LOS of a Good Order enemy ground unit and not in Concealment Terrain (Case H)"; in
 * Concealment Terrain Cases A, B, C and D within 16 hexes, A and B at 17 or more; out of every such LOS Case F; gain only out
 * of every unbroken enemy LOS (Cases J, K).
 *
 * Board z is Open Ground but for the woods set here. The concealed PzKpfw IVF2 waits in zK5 beneath a 5/8" "?"; the Russian
 * watchers arrive (`test.arrive`) in zK9 (4 hexes), zK1 (4 hexes) or zCC5 (18 hexes).
 */
const testActs: RuleModule = {
  id: 'test.czVehicles',
  install(r) {
    r.action<Action & { id: string; hex: string }>({ type: 'test.arrive', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => void ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex } }) });
    r.action<Action & { id: string; tags: Record<string, unknown> }>({ type: 'test.tag', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => void ctx.emit('piece.tagged', { id: a.id, tags: a.tags }) });
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve: (ctx: Ctx, a) => void ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${i + 1}`, side: a.fortSide })) }),
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire, testActs];
const sides = {
  firstSide: 'ge',
  date: '20 August 1942',
  month: 8,
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
  ],
};
const woods = (...hexes: string[]): Record<string, HexTerrainSpec> => Object.fromEntries(hexes.map((h) => [h, { terrain: 'woods' }]));
const pz = (hex = 'zK5', tags: PieceSpec['tags'] = {}): PieceSpec[] => [
  { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 0, ca: 0, concealed: true, ...tags } },
  { id: 'q5', def: CZ5_DEF_ID, side: 'ge', hex },
];
const ru = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, tags });
const bed = (pieces: PieceSpec[], opts: { phase?: string; terrain?: Record<string, HexTerrainSpec>; dice?: number[]; firstSide?: string } = {}) =>
  makeEngine({
    board: 'z',
    scenario: { ...sides, ...(opts.firstSide ? { firstSide: opts.firstSide } : {}) } as never,
    modules: ASL,
    startPhase: opts.phase ?? 'MPh',
    pieces,
    terrain: opts.terrain ?? {},
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    ...(opts.dice ? { dice: opts.dice } : {}),
  });
const lost = (t: { events: unknown[] }) => (t.events as LoggedEvent[]).filter((e) => e.type === 'sk4.concealment.lost').map((e) => (e.payload as { reason: string }).reason);
const concealed = (s: GameState, id: string) => s.pieces[id]?.tags['concealed'] === true;
/** Run `actions` from the state, each as the owner of the decision then open. */
const run = (engine: Engine, state: GameState, ...actions: Record<string, unknown>[]) => {
  let s = state;
  const events: unknown[] = [];
  for (const a of actions) {
    const t = act(engine, s, a as never);
    s = t.state;
    events.push(...t.events);
  }
  return { state: s, events };
};

describe('A12.121: the vehicle row by cell', () => {
  // The Russian squad is broken (no Good Order watcher) until `rally` takes its broken tag off: the tag change is a moment
  // the standing causes are judged at, as a piece moving is.
  const rally = { type: 'test.tag', id: 'r1', tags: { broken: null } };

  it('Case H: out of Concealment Terrain the "?" is lost at once in a Good Order LOS, at 18 hexes too', () => {
    const { engine, state } = bed([...pz(), ru('r1', 'zCC5', { broken: true })]);
    expect(concealed(state, 'pz')).toBe(true);
    const t = run(engine, state, rally);
    expect(concealed(t.state, 'pz')).toBe(false);
    expect(lost(t)).toEqual(['caseH']);
    // The 5/8" "?" goes with it (no lone "?").
    expect(czAt(engine.env(t.state), 'zK5', 'ge')).toHaveLength(0);
  });

  it('Case H needs a Good Order watcher: one beneath a "?" takes nothing', () => {
    const { engine, state } = bed([...pz(), ru('r1', 'zCC5', { broken: true, concealed: true }), { id: 'rq', def: CZ_DEF_ID, side: 'ru', hex: 'zCC5' }]);
    const t = run(engine, state, rally);
    expect(concealed(t.state, 'pz')).toBe(true);
  });

  it('in Concealment Terrain a LOS alone takes nothing, within 16 hexes either', () => {
    const { engine, state } = bed([...pz(), ru('r1', 'zK9', { broken: true })], { terrain: woods('zK5') });
    const t = run(engine, state, rally);
    expect(concealed(t.state, 'pz')).toBe(true);
    expect(lost(t)).toEqual([]);
  });

  it('Case B: spending MP (a start) in Concealment Terrain costs it at 18 hexes, as an Infantry move would not', () => {
    const { engine, state } = bed([...pz(), ru('r1', 'zCC5')], { terrain: woods('zK5') });
    expect(concealed(state, 'pz')).toBe(true);
    const t = run(engine, state, { type: 'vmove.start', vehicle: 'pz' });
    expect(concealed(t.state, 'pz')).toBe(false);
    expect(lost(t)).toEqual(['moved']);
  });

  it('Case F: out of every Good Order LOS it keeps its "?" as it starts, turns its turret and moves, and its 5/8" "?" goes with it', () => {
    const { engine, state } = bed([...pz(), ru('r1', 'zK9', { broken: true })]);
    const t = run(engine, state, { type: 'vmove.start', vehicle: 'pz' }, { type: 'vmove.turret', tca: 3 }, { type: 'move.step', to: 'zK4' });
    expect(concealed(t.state, 'pz')).toBe(true);
    expect(lost(t)).toEqual([]);
    expect(czAt(engine.env(t.state), 'zK5', 'ge')).toHaveLength(0);
    expect(czAt(engine.env(t.state), 'zK4', 'ge').map((p) => p.id)).toEqual(['q5']);
    // No "?" was removed on the way: the stack never left a lone "?" behind.
    expect((t.events as LoggedEvent[]).filter((e) => e.type === 'asl.cz.dummyRemoved')).toEqual([]);
  });

  it('Case D: a TCA change in Concealment Terrain costs it within 16 hexes, not at 18', () => {
    const judge = (hex: string) => {
      const { engine, state } = bed([...pz(), ru('r1', hex, { broken: true })], { terrain: { zK5: { terrain: 'brush' } } });
      const s = run(engine, state, { type: 'vmove.start', vehicle: 'pz' }, rally).state;
      expect(concealed(s, 'pz')).toBe(true);
      return run(engine, s, { type: 'vmove.turret', tca: 2 });
    };
    const near = judge('zK9');
    expect(concealed(near.state, 'pz')).toBe(false);
    expect(lost(near)).toEqual(['ca']);
    const far = judge('zCC5');
    expect(concealed(far.state, 'pz')).toBe(true);
    expect(lost(far)).toEqual([]);
  });

  it('Case B "is in Motion": a vehicle in Motion loses it in a Good Order LOS at any range, in Concealment Terrain too', () => {
    const { engine, state } = bed([...pz('zK5', { motion: true }), ru('r1', 'zCC5', { broken: true })], { terrain: woods('zK5') });
    expect(concealed(state, 'pz')).toBe(true);
    const t = run(engine, state, rally);
    expect(lost(t)).toEqual(['motion']);
  });
});

describe('A12.2: hits, PTC, mines, Smoke Dispenser', () => {
  it('a Smoke Dispenser fired costs the "?" at any range; an attempt that places nothing keeps it', () => {
    // sD6: a dr ≤ 6 places Smoke. Dice: 1 (placed) / 6 for the second; a woods hex, the watcher 18 hexes off.
    const fired = bed([...pz(), ru('r1', 'zCC5', { broken: true })], { terrain: { zK5: { terrain: 'brush' } }, dice: [1, 1, 1, 1] });
    let s = run(fired.engine, fired.state, { type: 'vmove.start', vehicle: 'pz' }).state;
    s = run(fired.engine, s, { type: 'test.tag', id: 'r1', tags: { broken: null } }).state;
    const t = run(fired.engine, s, { type: 'vmove.smoke' });
    expect((t.events as LoggedEvent[]).find((e) => e.type === 'sk3.vehicle.smoke')?.payload).toMatchObject({ placed: true });
    expect(lost(t)).toEqual(['smokeDispenser']);
    // The same attempt on 6,6 places nothing: the "?" stays (A12.2 "not just an attempt to do so").
    const missed = bed([...pz(), ru('r1', 'zCC5', { broken: true })], { terrain: { zK5: { terrain: 'brush' } }, dice: [6, 6, 6, 6] });
    s = run(missed.engine, missed.state, { type: 'vmove.start', vehicle: 'pz' }).state;
    s = run(missed.engine, s, { type: 'test.tag', id: 'r1', tags: { broken: null } }).state;
    const m = run(missed.engine, s, { type: 'vmove.smoke' });
    expect((m.events as LoggedEvent[]).find((e) => e.type === 'sk3.vehicle.smoke')?.payload).toMatchObject({ placed: false });
    expect(lost(m)).toEqual([]);
    expect(concealed(m.state, 'pz')).toBe(true);
  });

  it('the Russian is told a failed attempt only as "smoke by ?"; a firing that costs the "?" reaches him whole (A12.2, A12.1 footnote 18)', () => {
    const seen = (dice: number[]) => {
      const { engine, state } = bed([...pz(), ru('r1', 'zCC5', { broken: true })], { terrain: { zK5: { terrain: 'brush' } }, dice });
      let s = run(engine, state, { type: 'vmove.start', vehicle: 'pz' }).state;
      s = run(engine, s, { type: 'test.tag', id: 'r1', tags: { broken: null } }).state;
      const t = act(engine, s, { type: 'vmove.smoke' } as never);
      return engine.redactTransition('ru', (x) => redactState(engine, x, 'ru'), s, t.events as LoggedEvent[]);
    };
    const missed = seen([6, 6, 6, 6]);
    expect(missed.filter((e) => e.type === 'dice.rolled').map((e) => (e.payload as { label: string }).label)).toEqual(['smoke by ?']);
    expect(JSON.stringify(missed)).not.toMatch(/"pz"|sD6|pzivf2/);
    const fired = seen([1, 1, 1, 1]);
    expect(fired.find((e) => e.type === 'sk3.vehicle.smoke')?.payload).toMatchObject({ vehicle: 'pz', placed: true });
  });

  it('its crew placing smoke grenades (Case C "place SMOKE grenades"; D13.35): the attempt costs the "?" within 16 hexes, not beyond', () => {
    const tryAt = (watcher: string) => {
      const { engine, state } = bed([...pz('zK5', { ce: true }), ru('r1', watcher, { broken: true })], { terrain: { zK5: { terrain: 'brush' } }, dice: [6, 6, 6, 6] });
      let s = run(engine, state, { type: 'vmove.start', vehicle: 'pz' }).state;
      s = run(engine, s, { type: 'test.tag', id: 'r1', tags: { broken: null } }).state;
      return run(engine, s, { type: 'vmove.grenades' });
    };
    const near = tryAt('zK8');
    expect((near.events as LoggedEvent[]).find((e) => e.type === 'asl.vehicle.grenades')?.payload).toMatchObject({ placed: false });
    expect(lost(near)).toEqual(['smoke']);
    expect(lost(tryAt('zCC5'))).toEqual([]);
  });

  it('a non-ordnance attack on a BU AFV keeps its "?" (Q&A [K33] to A12.2); its CE crew taking a PTC or worse loses it at any range', () => {
    const shoot = (ce: boolean) => {
      const { engine, state } = bed([...pz('zK5', ce ? { ce: true } : {}), ru('r1', 'zK8')], { phase: 'PFPh', firstSide: 'ru', terrain: woods('zK5'), dice: [1, 1, 1, 1, 1, 1] });
      expect(concealed(state, 'pz')).toBe(true);
      return act(engine, state, { type: 'test.fire', decl: { units: ['r1'], sw: [], target: 'zK5' }, mode: 'prep' } as never);
    };
    const bu = shoot(false);
    expect(concealed(bu.state, 'pz')).toBe(true);
    const ce = shoot(true);
    expect(concealed(ce.state, 'pz')).toBe(false);
    expect(lost(ce)).toContain('hit');
  });

  it('Case A: a hit on a To Hit Table costs a concealed AFV its "?" (Q&A [K33] to A12.2: any Target Type, an AFV with no vulnerable PRC too)', () => {
    // A 4-6-7 with a 50mm Mortar fires on the Area Target Type at the woods Location of the Russian "?" stack 3 hexes off.
    const shot = (dice: number[]) => {
      const { engine, state } = bed(
        [
          { id: 't34', def: 'ru.T34M41', side: 'ru', hex: 'zK5', tags: { vca: 0, ca: 0, concealed: true } },
          { id: 'rq', def: CZ5_DEF_ID, side: 'ru', hex: 'zK5' },
          { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK8' },
          { id: 'mtr', def: 'ge.MTR', side: 'ge', heldBy: 'g1' },
        ],
        { phase: 'PFPh', terrain: woods('zK5'), dice },
      );
      expect(concealed(state, 't34')).toBe(true);
      return act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'mtr', target: 'zK5', targetType: 'ATT' } } as never);
    };
    const hit = shot([1, 1, 6, 6, 6, 6, 6, 6]);
    expect((hit.events as LoggedEvent[]).find((e) => e.type === 'sk2.ordnance.shot')?.payload).toMatchObject({ outcome: expect.stringMatching(/hit|ch/) });
    expect(concealed(hit.state, 't34')).toBe(false);
    expect(lost(hit)).toContain('vehicleHit');
    const miss = shot([6, 6, 6, 6]);
    expect(concealed(miss.state, 't34')).toBe(true);
  });

  it('Case A: an A-T mine attack Immobilizing it costs the "?" in a Good Order LOS at any range (A12.2)', () => {
    // A-T dr 1 ≤ 2: an attack, DR 6+6 on the 36 column: no KIA, Immobilization. The vehicle is out of every LOS until it
    // enters the mined brush hex zK4, which the Russian 18 hexes off sees.
    const { engine, state } = bed([...pz('zK5'), ru('r1', 'zCC6', { broken: true })], { terrain: { zK5: { terrain: 'woods' }, zK4: { terrain: 'brush' } }, dice: [1, 6, 6, 6, 6] });
    let s = run(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'mines', hex: 'zK4', hidden: true, mines: { at: 2 } }] }).state;
    s = run(engine, s, { type: 'vmove.start', vehicle: 'pz' }, { type: 'test.tag', id: 'r1', tags: { broken: null } }).state;
    const legalTo = engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step').map((a) => a['to']);
    expect(legalTo).toContain('zK4');
    const t = run(engine, s, { type: 'move.step', to: 'zK4' });
    expect((t.events as LoggedEvent[]).filter((e) => e.type === 'asl.mines.vehicle').map((e) => (e.payload as { effect: string }).effect)).toContain('immobilized');
    expect(concealed(t.state, 'pz')).toBe(false);
    expect(lost(t)[0]).toBe('immobilized');
  });

  it('a wreck holds no "?" (A12.1)', () => {
    const { engine, state } = bed([...pz(), ru('r1', 'zCC5', { broken: true })], { phase: 'PFPh' });
    const t = run(engine, state, { type: 'test.tag', id: 'pz', tags: { wreck: true } });
    expect(concealed(t.state, 'pz')).toBe(false);
    expect(lost(t)).toEqual(['wreck']);
    expect(czAt(engine.env(t.state), 'zK5', 'ge')).toHaveLength(0);
  });
});

describe('A12.121, A12.122: gain for the vehicle row', () => {
  const endTurn = (pieces: PieceSpec[], terrain: Record<string, HexTerrainSpec>, dice?: number[]) => {
    const { engine, state } = bed(pieces, { phase: 'CCPh', terrain, ...(dice ? { dice } : {}) });
    return run(engine, state, { type: 'endPhase' });
  };
  const tank = (hex = 'zK5'): PieceSpec => ({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 0, ca: 0 } });

  it('Case J: in Concealment Terrain out of every unbroken enemy LOS it gains a 5/8" "?"', () => {
    const t = endTurn([tank(), ru('r1', 'zK9')], woods('zK5', 'zK7'));
    expect(concealed(t.state, 'pz')).toBe(true);
    const cz = czAt({ state: t.state } as never, 'zK5', 'ge');
    expect(cz.map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
  });

  it('[NA] in any unbroken enemy LOS, at 17 or more hexes and in Concealment Terrain too (no Case I for a vehicle)', () => {
    const t = endTurn([tank(), ru('r1', 'zCC5')], woods('zK5'));
    expect(concealed(t.state, 'pz')).toBe(false);
  });

  it('Case K: out of Concealment Terrain and of every LOS, the Concealment dr with an enemy within 16 hexes: +4 US# for a 5/8" counter', () => {
    // dr 1 + 4 = 5: gains; dr 2 + 4 = 6: fails.
    const pass = endTurn([tank(), ru('r1', 'zK9')], woods('zK7'), [1]);
    expect(concealed(pass.state, 'pz')).toBe(true);
    const fail = endTurn([tank(), ru('r1', 'zK9')], woods('zK7'), [2]);
    expect(concealed(fail.state, 'pz')).toBe(false);
  });

  it('an unarmored truck is a 5/8" unit of the vehicle row too (A12.2): it gains a 5/8" "?" by Case J and loses it by Case H', () => {
    const truck: PieceSpec = { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'zK5', tags: { vca: 0, ca: 0 } };
    const t = endTurn([truck, ru('r1', 'zK9')], woods('zK5', 'zK7'));
    expect(concealed(t.state, 'tr')).toBe(true);
    expect(czAt({ state: t.state } as never, 'zK5', 'ge').map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
    const { engine, state } = bed([{ ...truck, tags: { ...truck.tags, concealed: true } }, { id: 'q5', def: CZ5_DEF_ID, side: 'ge', hex: 'zK5' }, ru('r1', 'zCC5', { broken: true })]);
    const lostIt = run(engine, state, { type: 'test.tag', id: 'r1', tags: { broken: null } });
    expect(concealed(lostIt.state, 'tr')).toBe(false);
    expect(lost(lostIt)).toEqual(['caseH']);
  });

  it('a wreck never gains one', () => {
    const t = endTurn([{ ...tank(), tags: { vca: 0, ca: 0, wreck: true } }], woods('zK5'));
    expect(concealed(t.state, 'pz')).toBe(false);
  });

  it('an Abandoned vehicle never gains one: empty, it counts as broken (A12.1, A12.12); with a Passenger aboard, not while Abandoned (Q&A to A12.2)', () => {
    const abandoned = { ...tank(), tags: { vca: 0, ca: 0, abandoned: true } };
    expect(concealed(endTurn([abandoned, ru('r1', 'zK9')], woods('zK5', 'zK7')).state, 'pz')).toBe(false);
    expect(concealed(endTurn([abandoned, { id: 'g1', def: 'ge.467', side: 'ge', aboard: 'pz' }, ru('r1', 'zK9')], woods('zK5', 'zK7')).state, 'pz')).toBe(false);
  });

  // A12.1: "A vehicle that has neither an inherent crew, nor Passenger(s), nor Rider(s), is considered 'broken' for '?'
  // gain/loss purposes (i.e., such a vehicle can neither force loss of '?' nor block placement of '?')".
  it('an enemy vehicle Abandoned and empty does not deny the gain; crewed, or with a Passenger aboard, it does (A12.1)', () => {
    const rv = (tags: PieceSpec['tags']): PieceSpec => ({ id: 'rv', def: 'ge.pzivf2', side: 'ru', hex: 'zK9', tags: { vca: 0, ca: 0, ...tags } });
    expect(concealed(endTurn([tank(), rv({ abandoned: true })], woods('zK5')).state, 'pz')).toBe(true);
    expect(concealed(endTurn([tank(), rv({})], woods('zK5')).state, 'pz')).toBe(false);
    expect(concealed(endTurn([tank(), rv({ abandoned: true }), { id: 'r2', def: 'ru.447', side: 'ru', aboard: 'rv' }], woods('zK5')).state, 'pz')).toBe(false);
  });
});

describe('A12.1: an Abandoned vehicle with nothing aboard forces no "?" loss', () => {
  it('Case H needs a crewed vehicle: an empty Abandoned one arriving in LOS takes nothing; a crewed one does', () => {
    const rv = (tags: PieceSpec['tags']): PieceSpec => ({ id: 'rv', def: 'ge.pzivf2', side: 'ru', hex: 'zCC5', tags: { vca: 0, ca: 0, ...tags } });
    const empty = bed([...pz(), rv({ abandoned: true })]);
    expect(concealed(run(empty.engine, empty.state, { type: 'test.tag', id: 'rv', tags: { ca: 1 } }).state, 'pz')).toBe(true);
    const crewed = bed([...pz(), rv({ abandoned: true })]);
    const t = run(crewed.engine, crewed.state, { type: 'test.tag', id: 'rv', tags: { abandoned: null } });
    expect(concealed(t.state, 'pz')).toBe(false);
  });
});

describe('the row of a unit (A12.121)', () => {
  it('a vehicle and Infantry manning an unemplaced Gun are the vehicle row; manning an Emplaced Gun, the Gun row', () => {
    const { engine, state } = bed([
      ...pz(),
      { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'zA1' },
      { id: 'g1', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 0 } },
      { id: 'c2', def: 'ge.228c', side: 'ge', hex: 'zA2' },
      { id: 'g2', def: 'ge.AT75L', side: 'ge', heldBy: 'c2', tags: { ca: 0, emplaced: true } },
      ru('r1', 'zA9'),
    ]);
    const env = engine.env(state);
    expect(['pz', 'c1', 'c2', 'r1'].map((id) => czRow(env, state.pieces[id]!))).toEqual(['vehicle', 'vehicle', 'gun', 'infantry']);
  });

  it('Case H for an unemplaced Gun: crew and Gun lose their "?" together in Open Ground in a Good Order LOS', () => {
    const { engine, state } = bed([
      { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'zK5', tags: { concealed: true } },
      { id: 'g1', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 0, concealed: true } },
      { id: 'q5', def: CZ5_DEF_ID, side: 'ge', hex: 'zK5' },
      ru('r1', 'zCC5', { broken: true }),
    ]);
    expect(concealed(state, 'c1')).toBe(true);
    const t = run(engine, state, { type: 'test.tag', id: 'r1', tags: { broken: null } });
    expect([concealed(t.state, 'c1'), concealed(t.state, 'g1')]).toEqual([false, false]);
    expect(lost(t)).toEqual(['caseH']);
  });
});

describe('A12.2: BU, CE, TCA, HD under the "?" are the owner\'s', () => {
  it('a concealed AFV BU and one CE with another TCA read the same to the other seat', () => {
    const view = (tags: PieceSpec['tags']) => {
      const { engine, state } = bed([...pz('zK5', tags), ru('r1', 'zK9', { broken: true })], { terrain: woods('zK5') });
      const v = redactState(engine, state, 'ru');
      return Object.values(v.pieces).filter((p) => p.side === 'ge');
    };
    const a = view({});
    const b = view({ ce: true, ca: 3 });
    expect(a).toEqual(b);
    // One 5/8" stand-in with the VCA, nothing else of the vehicle.
    expect(a).toHaveLength(1);
    expect(a[0]!.tags).toMatchObject({ big: true, czCa: 0, counters: 2 });
  });
});

describe('A12.11 for a concealed vehicle: its "?" moves, combines and splits with it', () => {
  it('joining another concealed stack of its side, its top "?" comes off; the stack reads 5/8" to the other side', () => {
    const { engine, state } = bed([...pz(), { id: 's1', def: 'ge.467', side: 'ge', hex: 'zK4', tags: { concealed: true } }, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zK4' }, ru('r1', 'zK9', { broken: true })]);
    const t = run(engine, state, { type: 'vmove.start', vehicle: 'pz' }, { type: 'move.step', to: 'zK4' });
    expect(concealed(t.state, 'pz')).toBe(true);
    expect(czAt(engine.env(t.state), 'zK4', 'ge').map((p) => p.id)).toEqual(['q1']);
    expect(t.state.pieces['q5']!.loc.kind).toBe('eliminated');
    const standIn = Object.values(redactState(engine, t.state, 'ru').pieces).find((p) => p.side === 'ge')!;
    expect(standIn.tags).toMatchObject({ big: true, counters: 3 });
  });

  it('leaving concealed Infantry behind, the stack keeps its "?" and the vehicle gets its own newly created 5/8" "?"', () => {
    const { engine, state } = bed([...pz(), { id: 's1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { concealed: true } }, ru('r1', 'zK9', { broken: true })]);
    const t = run(engine, state, { type: 'vmove.start', vehicle: 'pz' }, { type: 'move.step', to: 'zK4' });
    expect(czAt(engine.env(t.state), 'zK5', 'ge').map((p) => p.id)).toEqual(['q5']);
    const theirs = czAt(engine.env(t.state), 'zK4', 'ge');
    expect(theirs.map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
    expect(concealed(t.state, 'pz')).toBe(true);
  });
});

describe('A12.12, A12.2 at setup: a vehicle beneath a "?"', () => {
  const setupWhy = (hex: string, terrain: Record<string, HexTerrainSpec>) => {
    const { engine, state } = bed([{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zA1', tags: { vca: 0, ca: 0 } }], { terrain });
    return engine.env(state).query('setup.illegal', { side: 'ge', todo: ['pz'], action: { type: 'setup.place', side: 'ge', decisionId: 'd', placements: { pz: hex }, vehicles: { pz: { vca: 0 } }, concealed: ['pz'] } as never }, null);
  };
  it('an OB "?" may go over a vehicle in terrain listed in red, a woods hex for one (A12.12)', () => {
    expect(setupWhy('zK5', woods('zK5'))).not.toMatch(/Only Infantry/);
    expect(setupWhy('zK5', {})).toMatch(/not terrain listed in red/);
  });
});

describe('A12.32 with A12.2: a hidden Gun its crew pushes', () => {
  const hiddenGun = (watcher: PieceSpec) =>
    bed(
      [
        { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'zK5', tags: { hip: true } },
        { id: 'g1', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 0, hip: true, emplaced: true } },
        watcher,
      ],
      { terrain: woods('zK5', 'zK4'), dice: [1, 1, 1, 1, 1, 1] },
    );
  const push = (watcher: PieceSpec) => {
    const { engine, state } = hiddenGun(watcher);
    const s = run(engine, state, { type: 'move.start', units: ['c1'], manhandle: 'g1' }).state;
    // Placed beneath a 5/8" "?" with its crew, not revealed outright.
    expect([s.pieces['c1']!.tags['hip'], s.pieces['g1']!.tags['hip']]).toEqual([undefined, undefined]);
    expect([concealed(s, 'c1'), concealed(s, 'g1')]).toEqual([true, true]);
    expect(czAt(engine.env(s), 'zK5', 'ge').map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
    const to = engine.legalActions(s, 'ge').find((a) => a.type === 'move.manhandle' && a['to'] === 'zK4');
    expect(to).toBeDefined();
    return run(engine, s, { type: 'move.manhandle', to: 'zK4' });
  };
  it('out of every Good Order LOS the pushed Gun keeps its "?"', () => {
    const t = push(ru('r1', 'zCC5', { broken: true }));
    expect((t.events as LoggedEvent[]).find((e) => e.type === 'sk2.gun.manhandle')?.payload).toMatchObject({ outcome: 'moved' });
    expect([concealed(t.state, 'c1'), concealed(t.state, 'g1')]).toEqual([true, true]);
  });
  it('in a Good Order LOS at 18 hexes the push costs it (an unemplaced Gun moving, Case B at any range)', () => {
    const t = push(ru('r1', 'zCC4'));
    expect([concealed(t.state, 'c1'), concealed(t.state, 'g1')]).toEqual([false, false]);
    expect(lost(t)).toContain('pushed');
  });
});
