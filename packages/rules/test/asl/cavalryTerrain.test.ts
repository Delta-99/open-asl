import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CAV_CHARGE_EVENT, CAV_HORSE, aslCoreModules, fortCounters, moveState, piecesModule, turnModule, type CounterDef, type FortPlacement, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as ALL, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Cavalry against terrain and enemy units on synthetic maps (ASLRB A13.35, A13.36, A13.6, A4.15, Terrain Chart note C):
 * Open Ground on board u's column Q with a hedge between uQ5 and uQ4; a fordable river on board y's hexrow M (B21.41).
 */
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries(['uQ1', 'uQ2', 'uQ3', 'uQ4', 'uQ5', 'uQ6', 'uQ7', 'uQ8', 'uQ9'].map((h) => [h, { terrain: 'open' }]));
const RIVER: Record<string, HexTerrainSpec> = { ...Object.fromEntries(['yM2', 'yM3', 'yM4', 'yM5', 'yM6'].map((h) => [h, { terrain: 'river', elevation: -1 }])), yL4: { terrain: 'open' }, yK4: { terrain: 'open' }, yN4: { terrain: 'open' } };
const COUNTERS: Record<string, CounterDef> = {
  'x.horse1': { id: 'x.horse1', nationality: 'x', kind: 'horse', size: 1, mf: 12 } as CounterDef,
  'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef,
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST: Partial<ScenarioDef> = { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const cav = (hex: string, size: 1 | 3 = 3, unit = 'ru.447'): PieceSpec[] => [
  { id: 'h', def: `x.horse${size}`, side: 'ru', hex },
  { id: 's', def: unit, side: 'ru', hex, tags: { [CAV_HORSE]: 'h' } },
];
const onU = (pieces: PieceSpec[], extra: { hedge?: boolean } = {}) =>
  makeEngine({ board: 'u', terrain: OPEN, scenario: RU_FIRST, modules: ASL, counters: { ...COUNTERS, 'x.unarmed': ALL['x.unarmed']! }, startPhase: 'MPh', pieces, dice: Array(300).fill(6), ...(extra.hedge ? { hexsideTerrain: [{ a: 'uQ5', b: 'uQ4', kind: 'hedge' as const }] } : {}) }) as { engine: Engine; state: GameState };
const onRiver = (pieces: PieceSpec[]) =>
  makeEngine({ board: 'y', terrain: RIVER, scenario: { ...RU_FIRST, ssr: [{ module: 'water', params: { depth: 'fordable' } as never, text: 'river' }] }, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'yA10' }] }) as { engine: Engine; state: GameState };
type A = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
const pass = (engine: Engine, s: GameState, events: GameEvent[] = []) => {
  for (;;) {
    const d = engine.currentDecision(s);
    if (d?.owner !== 'ge') return s;
    const a: A | null = d.kind === 'firstFire' ? { type: 'defPass' } : d.kind === 'mandatoryTpbf' ? (engine.legalActions(s, 'ge').find((x) => x.type === 'tpbf.fire')! as unknown as A) : null;
    if (!a) return s;
    const t = act(engine, s, a);
    events.push(...t.events);
    s = t.state;
  }
};
function run(engine: Engine, s: GameState, ...as: A[]): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const a of as) {
    const t = act(engine, s, a);
    events.push(...t.events);
    s = pass(engine, t.state, events);
  }
  return { state: s, events };
}
const why = (engine: Engine, s: GameState, a: A) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);

describe('A13.35 Cavalry into an enemy Location', () => {
  it('not into a Known armed enemy outside a Charge; into one holding only Disrupted or Unarmed units', () => {
    for (const [enemy, ok] of [[{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ7' }, false], [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ7', tags: { disrupted: true } }, true], [{ id: 'g', def: 'x.unarmed', side: 'ge', hex: 'uQ7' }, true]] as const) {
      const { engine, state } = onU([...cav('uQ8'), enemy as PieceSpec]);
      const s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
      const w = why(engine, s, { type: 'move.step', to: 'uQ7' });
      if (ok) expect(w, JSON.stringify(enemy)).toBeNull();
      else expect(w).toMatch(/enemy/);
    }
  });
  it('a Charge against a lone SMC is a Charge, never an Infantry OVR with its NTC (A4.15 is for Infantry MMC)', () => {
    const { engine, state } = onU([...cav('uQ8'), { id: 'l', def: 'ge.L80', side: 'ge', hex: 'uQ4' }]);
    let s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.step' && a['ovr'])).toBe(false);
    const t = run(engine, s, { type: 'cav.charge', target: 'uQ4', gallop: true }, { type: 'move.step', to: 'uQ7' }, { type: 'move.step', to: 'uQ6' }, { type: 'move.step', to: 'uQ5' }, { type: 'move.step', to: 'uQ4' });
    s = t.state;
    expect(t.events.some((e) => e.type.startsWith('asl.ovr'))).toBe(false);
    expect(t.events.find((e) => e.type === CAV_CHARGE_EVENT)!.payload).toMatchObject({ attacked: true, target: 'uQ4' });
  });
});

describe('A13.6 Terrain Chart note C: no Charge across a hedge', () => {
  it('the Charge entry across the hedge hexside is refused; the same entry without the hedge is allowed', () => {
    for (const hedge of [true, false]) {
      const { engine, state } = onU([...cav('uQ8'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' }], { hedge });
      const s = run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'cav.charge', target: 'uQ4', gallop: true }, { type: 'move.step', to: 'uQ7' }, { type: 'move.step', to: 'uQ6' }, { type: 'move.step', to: 'uQ5' }).state;
      const w = why(engine, s, { type: 'move.step', to: 'uQ4' });
      if (hedge) expect(w).toMatch(/across a hedge/);
      else expect(w).toBeNull();
    }
  });
});

describe('A13.36 the Gallop and water', () => {
  it('no Gallop into a fordable river, nor declared while fording it', () => {
    const { engine, state } = onRiver(cav('yL4', 1, 'ru.L91'));
    let s = run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'cav.gallop', horse: 'h' }).state;
    expect(why(engine, s, { type: 'move.step', to: 'yM4' })).toMatch(/Galloping Cavalry may not enter/);
    const b = onRiver(cav('yM4', 1, 'ru.L91'));
    s = run(b.engine, b.state, { type: 'move.start', units: ['s'] }).state;
    expect(why(b.engine, s, { type: 'cav.gallop', horse: 'h' })).toMatch(/fordable Water Obstacle/);
  });
});

describe('A13.36, A13.6: marsh, crag and graveyard (a synthetic map: no board t–z has them)', () => {
  // Marsh (B16), crag (B17) and graveyard (B18) as terrain types; uQ4 holds each in turn, Open Ground around it.
  const DEFS = {
    marsh: { id: 'marsh', name: 'Marsh', mf: 2, tem: 0, los: 'none', openGround: true },
    crag: { id: 'crag', name: 'Crag', mf: 2, tem: 1, los: 'hindrance', openGround: false },
    graveyard: { id: 'graveyard', name: 'Graveyard', mf: 2, tem: 1, los: 'hindrance', openGround: false },
  } as never;
  const on = (terrain: string, pieces: PieceSpec[]) =>
    makeEngine({ board: 'u', terrain: { ...OPEN, uQ4: { terrain } }, terrainDefs: DEFS, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uA10' }], dice: Array(300).fill(6) }) as { engine: Engine; state: GameState };
  for (const terrain of ['marsh', 'crag', 'graveyard']) {
    it(`${terrain}: no Galloping entry; at a walk Cavalry enters; no Gallop declared in it; out of it, one may be`, () => {
      const g = on(terrain, cav('uQ5'));
      let s = run(g.engine, g.state, { type: 'move.start', units: ['s'] }, { type: 'cav.gallop', horse: 'h' }).state;
      expect(why(g.engine, s, { type: 'move.step', to: 'uQ4' })).toMatch(/Galloping Cavalry may not enter a marsh, crag, graveyard/);
      const w = on(terrain, cav('uQ5'));
      s = run(w.engine, w.state, { type: 'move.start', units: ['s'] }, { type: 'move.step', to: 'uQ4' }, { type: 'move.end' }).state;
      expect(s.pieces['s']!.loc).toMatchObject({ hex: 'uQ4' });
      const inside = on(terrain, cav('uQ4'));
      expect(why(inside.engine, inside.state, { type: 'cav.gallop', horse: 'h' })).toMatch(/No Gallop declared/);
      s = run(inside.engine, inside.state, { type: 'move.start', units: ['s'] }, { type: 'move.step', to: 'uQ5' }).state;
      expect(why(inside.engine, s, { type: 'cav.gallop', horse: 'h' })).toBeNull();
    });
  }
  it('no Charge into a graveyard or crag Location', () => {
    for (const terrain of ['crag', 'graveyard']) {
      const { engine, state } = on(terrain, [...cav('uQ8'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' }]);
      const s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
      expect(why(engine, s, { type: 'cav.charge', target: 'uQ4', gallop: true }), terrain).toMatch(new RegExp(`may not Charge into ${terrain}`));
    }
  });
});

describe('E3.733: in Deep Snow Cavalry Gallops only across plowed road hexsides', () => {
  const ROAD = { terrain: 'open', features: ['road'] };
  const deep = (plowed: boolean) =>
    makeEngine({
      board: 'u',
      terrain: { ...OPEN, uQ8: ROAD, uQ7: ROAD, uQ6: ROAD },
      roadHexsides: [['uQ8', 'uQ7'], ['uQ7', 'uQ6']],
      scenario: { ...RU_FIRST, weather: { ground: 'deepSnow', wind: { from: 'W', force: 'calm' } } as never, ssr: plowed ? [{ module: 'plowed-roads', params: { hexes: ['uQ8', 'uQ7'] } as never, text: 'plowed' }] : [] },
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      pieces: [...cav('uQ8'), { id: 'far', def: 'ge.467', side: 'ge', hex: 'uA10' }],
      dice: Array(300).fill(6),
    }) as { engine: Engine; state: GameState };
  it('along the plowed road it Gallops on; off it (or on an unplowed road) the step is refused; at a walk it goes', () => {
    const p = deep(true);
    let s = run(p.engine, p.state, { type: 'move.start', units: ['s'] }, { type: 'cav.gallop', horse: 'h' }).state;
    expect(why(p.engine, s, { type: 'move.step', to: 'uQ7' })).toBeNull();
    s = run(p.engine, s, { type: 'move.step', to: 'uQ7' }).state;
    // uQ7-uQ6 is a road hexside, but uQ6 is not plowed.
    expect(why(p.engine, s, { type: 'move.step', to: 'uQ6' })).toMatch(/plowed road hexsides/);
    const u = deep(false);
    s = run(u.engine, u.state, { type: 'move.start', units: ['s'] }).state;
    expect(why(u.engine, s, { type: 'move.step', to: 'uQ7' })).toBeNull();
  });

  it('with no plowed road hexside out of its hex the Gallop is refused, before and after the stack starts, with the reason', () => {
    const u = deep(false);
    expect(why(u.engine, u.state, { type: 'cav.gallop', horse: 'h' })).toMatch(/In Deep Snow Cavalry Gallops only across plowed road hexsides \(ASLRB E3\.733\)/);
    const s = run(u.engine, u.state, { type: 'move.start', units: ['s'] }).state;
    expect(why(u.engine, s, { type: 'cav.gallop', horse: 'h' })).toMatch(/plowed road hexsides/);
    expect(u.engine.legalActions(s, 'ru').some((a) => a.type === 'cav.gallop')).toBe(false);
    // On the plowed road it is offered.
    const p = deep(true);
    expect(p.engine.legalActions(run(p.engine, p.state, { type: 'move.start', units: ['s'] }).state, 'ru').some((a) => a.type === 'cav.gallop')).toBe(true);
  });

  it('a Charge with no Gallop to be had is refused for E3.733 first, whatever the target; with a Gallop to be had, out of LOS for A13.6', () => {
    const charge = (plowed: boolean, woods: boolean) => {
      const g = makeEngine({
        board: 'u',
        terrain: { ...OPEN, uQ8: ROAD, uQ7: ROAD, ...(woods ? { uQ6: { terrain: 'woods' } } : {}) },
        roadHexsides: [['uQ8', 'uQ7']],
        scenario: { ...RU_FIRST, weather: { ground: 'deepSnow', wind: { from: 'W', force: 'calm' } } as never, ssr: plowed ? [{ module: 'plowed-roads', params: { hexes: ['uQ8', 'uQ7'] } as never, text: 'plowed' }] : [] },
        modules: ASL,
        counters: COUNTERS,
        startPhase: 'MPh',
        pieces: [...cav('uQ8'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' }],
        dice: Array(300).fill(6),
      }) as { engine: Engine; state: GameState };
      const s = run(g.engine, g.state, { type: 'move.start', units: ['s'] }).state;
      return why(g.engine, s, { type: 'cav.charge', target: 'uQ4', gallop: true });
    };
    expect(charge(false, false)).toMatch(/In Deep Snow Cavalry Gallops only across plowed road hexsides \(ASLRB E3\.733\)/);
    expect(charge(false, true)).toMatch(/In Deep Snow Cavalry Gallops only across plowed road hexsides \(ASLRB E3\.733\)/);
    expect(charge(true, true)).toMatch(/A Charge is declared against a Location in LOS \(ASLRB A13\.6\)/);
    expect(charge(true, false)).toBeNull();
  });

  it('a Gallop declared and no MF spent: cancelling the move takes the Gallop and its CX back off; the stack then moves at a walk', () => {
    const p = deep(true);
    let s = run(p.engine, p.state, { type: 'move.start', units: ['s'] }, { type: 'cav.gallop', horse: 'h' }).state;
    expect(s.pieces['h']!.tags['cavGallop']).toBe(8);
    expect(s.pieces['h']!.tags['cx']).toBe(true);
    expect(why(p.engine, s, { type: 'move.cancel' })).toBeNull();
    const r = run(p.engine, s, { type: 'move.cancel' });
    expect(r.events.find((e) => e.type === 'sk1.move.cancelled')?.payload).toMatchObject({ units: ['s'], tags: { h: ['cavGallop', 'cx'] } });
    s = r.state;
    expect(s.pieces['h']!.tags['cavGallop']).toBeUndefined();
    expect(s.pieces['h']!.tags['cx']).toBeUndefined();
    s = run(p.engine, s, { type: 'move.start', units: ['s'] }).state;
    expect(why(p.engine, s, { type: 'cav.gallop', horse: 'h' })).toBeNull();
    s = run(p.engine, s, { type: 'move.step', to: 'uQ7' }).state;
    expect(s.pieces['s']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ7' });
  });
});

describe('ASLRB D2.7 and E3.752: no Gallop after a Drift crossing', () => {
  const drifted = (pieces: PieceSpec[]) =>
    makeEngine({ board: 'u', terrain: OPEN, scenario: { ...RU_FIRST, ssr: [{ module: 'drifts', params: { hexsides: [['uQ8', 'uQ7']] } as never, text: 'Drift' }] }, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uA1' }], dice: Array(300).fill(3) }) as { engine: Engine; state: GameState };
  it('Cavalry that crossed the Drift at ALL its MF may not Gallop for more; before crossing it may; the next MPh it moves and Gallops', () => {
    const { engine, state } = drifted(cav('uQ8'));
    let s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
    expect(why(engine, s, { type: 'cav.gallop', horse: 'h' })).toBeNull();
    s = run(engine, s, { type: 'move.step', to: 'uQ7' }).state;
    expect(s.pieces['s']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ7' });
    expect(why(engine, s, { type: 'cav.gallop', horse: 'h' })).toMatch(/ALL MF spent \(a Drift crossing, E3\.752\): no further movement, even by a Gallop \(ASLRB D2\.7, E3\.752\)/);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'cav.gallop')).toBe(false);
    s = run(engine, s, { type: 'move.end' }).state;
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    s = run(engine, s, { type: 'move.start', units: ['s'] }).state;
    expect(why(engine, s, { type: 'cav.gallop', horse: 'h' })).toBeNull();
    s = run(engine, s, { type: 'cav.gallop', horse: 'h' }, { type: 'move.step', to: 'uQ6' }).state;
    expect(s.pieces['s']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ6' });
  });
});

describe('B26.42: Cavalry may not enter a Wire Location', () => {
  const fortModule: RuleModule = {
    id: 'test.forts',
    install(r) {
      r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
        type: 'test.fortPlace',
        decisionKinds: ['phase'],
        resolve(ctx, a) {
          const n = fortCounters(ctx).length;
          ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
        },
      });
    },
  };
  const bed = () =>
    makeEngine({ board: 'u', terrain: OPEN, scenario: RU_FIRST, modules: ASL, extra: [fortModule], counters: COUNTERS, startPhase: 'MPh', pieces: [...cav('uQ8'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ1' }], dice: Array(300).fill(6) }) as { engine: Engine; state: GameState };
  const wire = (hex: string, hidden: boolean) => ({ kind: 'wire', hex, hidden }) as FortPlacement;

  it('Known Wire: the step is refused; dismounted, the squad enters it as Infantry (on top of the Wire)', () => {
    const { engine, state } = bed();
    const s0 = act(engine, state, { type: 'test.fortPlace', fortSide: 'ge', counters: [wire('uQ7', false)] } as never).state;
    const s = run(engine, s0, { type: 'move.start', units: ['s'] }).state;
    expect(why(engine, s, { type: 'move.step', to: 'uQ7' })).toMatch(/Cavalry may not enter a Wire Location \(ASLRB B26\.42\)/);
    expect(why(engine, s, { type: 'move.step', to: 'uQ9' })).toBeNull();
  });

  it('Wire hidden from it: revealed by the attempt, nothing spent; refused from then on; the next Player Turn it moves on elsewhere', () => {
    const { engine, state } = bed();
    let s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
    // Placed while the stack moves: no LOS check has revealed it yet.
    s = act(engine, s, { type: 'test.fortPlace', fortSide: 'ge', counters: [wire('uQ7', true)] } as never).state;
    expect(why(engine, s, { type: 'move.step', to: 'uQ7' })).toBeNull();
    const before = moveState(engine.env(s))!.spent['s'];
    const r = act(engine, s, { type: 'move.step', to: 'uQ7' });
    expect(r.events.find((e) => e.type === 'asl.cav.wireRefused')?.payload).toMatchObject({ units: ['s'], hex: 'uQ7' });
    s = pass(engine, r.state);
    expect(s.pieces['s']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ8' });
    expect(s.pieces['h']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ8' });
    expect(moveState(engine.env(s))!.spent['s']).toBe(before);
    expect(fortCounters(engine.env(s)).find((c) => c.kind === 'wire')?.revealed).toBe(true);
    expect(why(engine, s, { type: 'move.step', to: 'uQ7' })).toMatch(/B26\.42/);
    s = run(engine, s, { type: 'move.step', to: 'uQ9' }).state;
    expect(s.pieces['s']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ9' });
    // The next Russian MPh: the Cavalry moves normally, and the Wire still bars it.
    s = playTo(engine, playTo(engine, s, 'ge', 'MPh'), 'ru', 'MPh');
    s = run(engine, s, { type: 'move.start', units: ['s'] }).state;
    expect(moveState(engine.env(s))!.allowance['s']).toBe(12);
    expect(why(engine, s, { type: 'move.step', to: 'uQ8' })).toBeNull();
    s = run(engine, s, { type: 'move.step', to: 'uQ8' }).state;
    expect(why(engine, s, { type: 'move.step', to: 'uQ7' })).toMatch(/B26\.42/);
  });
});
