import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, Piece } from '@asl/engine';
import {
  delayedEntry,
  entryBarred,
  FANATIC_HERE,
  integrityInEffect,
  isVisibleTo,
  neverMoves,
  obaContactIllegal,
  PREGAME_TC_TAG,
  QUEUE_POS,
  queueBlocked,
  redactState,
  type GunDef,
  type ScenarioDef,
  type ScenarioForce,
} from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../src';
import { hexesWhere } from '../src/scenarios/areas';
import { TESTBED_HILL_HEXES } from '../src/scenarios/aslTest';
import { withoutSnipers } from './snipers';

/*
 * The scenario mechanisms of the classic cards, each on the full ASL test bed (board u): set-up order across groups of one
 * side and Simultaneous Set Up (A2.9), the pre-game TC, Fanatic "while in" a building (A10.8), hills made ground-level
 * Marsh and a building that does not exist, "may not enter ... prior to Turn 2", delayed entry on other edges, an entry
 * queue entered in the order set, NM Guns by SSR (C10.26), Radio Contact from a given Player Turn, Battlefield Integrity
 * from a given Player Turn (A16), "Roll Die to Determine Who Moves First" and a Hero added to any group.
 */

const BASE = () => withoutSnipers(scenarioById('asl-testbed')!);
const RU = (): ScenarioForce => BASE().forces[0]!;
const GE = (): ScenarioForce => BASE().forces[1]!;
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action).state;
};
/** Plays every setup decision with its first legal placement; `seen` records each decision's owner and step. */
function setUp(engine: Engine, state: GameState, seen: { owner: string; kind: string; step: unknown }[] = []): GameState {
  let s = state;
  for (let i = 0; i < 30; i++) {
    const d = engine.currentDecision(s);
    if (!d || (d.kind !== 'setup' && d.kind !== 'offboardSetup')) break;
    seen.push({ owner: d.owner, kind: d.kind, step: d.data?.['stage'] === 'last' ? 'last' : (d.data?.['step'] ?? 0) });
    const legal = engine.legalActions(s, d.owner);
    s = submit(engine, s, legal.find((x) => x.type === 'setup.place' || x.type === 'setup.offboard') ?? legal[0]!);
  }
  return s;
}
/** Plays on, passing every chance and ending every phase, until `pred`. */
function until(engine: Engine, s0: GameState, pred: (s: GameState) => boolean): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !pred(s) && !s.result; i++) {
    const d = engine.currentDecision(s);
    if (!d) break;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|window|skip|decline|none/i.test(a.type)) ?? legal[0];
    if (!pick) break;
    s = submit(engine, s, pick);
  }
  return s;
}
/** The side's squads on the map (not its "?" counters or leaders). */
const onMap = (s: GameState, side: string) => Object.values(s.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && /^[a-z]+\.[0-9]{3}$/.test(p.defId));

describe('set-up order: numbered steps across the groups of one side (card B: 308th, Germans, 295th)', () => {
  const sc: ScenarioDef = {
    ...BASE(),
    ssr: [],
    forces: [
      { ...RU(), id: 'ru308', units: [{ def: 'ru.447', count: 2 }], setup: { kind: 'area', description: 'Rows C-F', hexes: hexesWhere('u', { rows: ['C', 'F'] }) }, setupStage: 1 },
      { ...GE(), units: [{ def: 'ge.467', count: 2 }], setupStage: 2 },
      { ...RU(), id: 'ru295', units: [{ def: 'ru.458', count: 2 }], setup: { kind: 'area', description: 'Rows M-P', hexes: hexesWhere('u', { rows: ['M', 'P'] }) }, setupStage: 'last' },
    ],
  };
  it('the Russians place the 308th, then the Germans, then the Russians the 295th, each only its own group', () => {
    const { engine, state } = newGame(sc, 'steps');
    const seen: { owner: string; kind: string; step: unknown }[] = [];
    let s = state;
    const d0 = engine.currentDecision(s)!;
    expect(d0.owner).toBe('ru');
    // The first decision places only the 308th's two 4-4-7s.
    const first = engine.legalActions(s, 'ru').find((a) => a.type === 'setup.place')!;
    expect(Object.keys(first['placements'] as object).map((id) => s.pieces[id]!.defId).sort()).toEqual(['ru.447', 'ru.447']);
    s = setUp(engine, s, seen);
    expect(seen.map((x) => `${x.owner}:${String(x.step)}`)).toEqual(['ru:1', 'ge:2', 'ru:last']);
    expect(onMap(s, 'ru')).toHaveLength(4);
    expect(onMap(s, 'ge')).toHaveLength(2);
  });
});

describe('Simultaneous Set Up (card I): neither side sees the other placed until both are done (A2.9)', () => {
  const sc: ScenarioDef = { ...BASE(), ssr: [], simultaneousSetup: true, forces: [{ ...RU(), units: [{ def: 'ru.447', count: 2 }] }, { ...GE(), units: [{ def: 'ge.467', count: 2 }] }] };
  it('the Russians placed are hidden from the Germans (rules query and redacted view) until the Germans have placed', () => {
    const { engine, state } = newGame(sc, 'simul');
    const d = engine.currentDecision(state)!;
    const s1 = submit(engine, state, engine.legalActions(state, d.owner).find((a) => a.type === 'setup.place')!);
    const env = engine.env(s1);
    const placed = onMap(s1, 'ru');
    expect(placed).toHaveLength(2);
    for (const p of placed) {
      expect(isVisibleTo(env, p, 'ge')).toBe(false);
      expect(isVisibleTo(env, p, 'ru')).toBe(true);
    }
    // Twin: the German's redacted view has no Russian counter on the map; the Russian's own view keeps them.
    const geView = redactState(engine, s1, 'ge');
    const ruView = redactState(engine, s1, 'ru');
    const located = (v: GameState) => Object.values(v.pieces).filter((p) => p.side === 'ru' && p.loc.kind === 'hex' && placed.some((q) => q.id === p.id && (q.loc as { hex: string }).hex === (p.loc as { hex: string }).hex));
    expect(located(geView)).toHaveLength(0);
    expect(located(ruView)).toHaveLength(2);
    // Once the Germans have placed, the setup is over: the Germans see what they would have seen without the rule.
    const s2 = setUp(engine, s1);
    const plain = newGame({ ...sc, simultaneousSetup: undefined } as ScenarioDef, 'simul');
    const p2 = setUp(plain.engine, plain.state);
    for (const p of onMap(s2, 'ru')) expect(isVisibleTo(engine.env(s2), p, 'ge')).toBe(isVisibleTo(plain.engine.env(p2), p2.pieces[p.id]!, 'ge'));
  });
  it('without the rule the first side to set up is seen as usual', () => {
    const { engine, state } = newGame({ ...sc, simultaneousSetup: undefined } as ScenarioDef, 'simul');
    const s1 = submit(engine, state, engine.legalActions(state, 'ru').find((a) => a.type === 'setup.place')!);
    for (const p of onMap(s1, 'ru')) expect(isVisibleTo(engine.env(s1), p, 'ge')).toBe(true);
  });
});

describe('pre-game TC (card E SSR 2): failures begin broken, not DM in their first RPh', () => {
  const sc: ScenarioDef = {
    ...BASE(),
    ssr: [{ module: 'pregame-tc', params: { side: 'ru', rule: 'SSR 2' }, text: 'Each Russian unit takes a TC before play.' }],
    forces: [{ ...RU(), units: [{ def: 'ru.426', count: 6 }] }, { ...GE(), units: [{ def: 'ge.467', count: 1 }] }],
  };
  it('the TCs are taken once setup ends; the tag comes off after the Russian RPh and the units play on', () => {
    let found: { engine: Engine; s: GameState; broken: Piece[] } | null = null;
    for (let i = 0; i < 10 && !found; i++) {
      const { engine, state } = newGame(sc, `ptc-${i}`);
      const s = setUp(engine, state);
      const broken = onMap(s, 'ru').filter((p) => p.tags[PREGAME_TC_TAG] === true);
      if (broken.length) found = { engine, s, broken };
    }
    expect(found).not.toBeNull();
    const { engine, s, broken } = found!;
    for (const p of broken) {
      expect(p.tags['broken']).toBe(true);
      expect(p.tags['dm']).not.toBe(true);
    }
    // The Germans move first; the Russian Player Turn's RPh ends the record.
    const after = until(engine, s, (x) => x.attacker === 'ru' && x.phase === 'PFPh');
    expect(after.attacker).toBe('ru');
    for (const p of Object.values(after.pieces)) expect(p.tags[PREGAME_TC_TAG]).toBeUndefined();
    // On into the next Game Turn: nothing set by the rule remains.
    const next = until(engine, after, (x) => x.turn === 2 && x.phase === 'PFPh');
    expect(next.turn).toBe(2);
    for (const p of Object.values(next.pieces)) expect(p.tags[PREGAME_TC_TAG]).toBeUndefined();
  });
});

describe('Fanatic while in a building (cards B, C): the tag follows the unit', () => {
  it('units set up in the hexes are Fanatic, the others not', () => {
    // The three hexes of the stone building I3-I5.
    const hexes = ['uI3', 'uI4', 'uI5'];
    const sc: ScenarioDef = { ...BASE(), ssr: [{ module: 'fanatic', params: { side: 'ru', hexes }, text: 'Fanatic while in X3.' }], forces: [{ ...RU(), units: [{ def: 'ru.447', count: 6 }] }, { ...GE(), units: [{ def: 'ge.467', count: 1 }] }] };
    const { engine, state } = newGame(sc, 'fan');
    const s = setUp(engine, state);
    const ru = onMap(s, 'ru');
    expect(ru.length).toBe(6);
    for (const p of ru) expect(p.tags[FANATIC_HERE] === true).toBe(hexes.includes((p.loc as { hex: string }).hex));
    expect(ru.filter((p) => p.tags[FANATIC_HERE] === true).length).toBeGreaterThan(0);
    // In the Russian MPh a unit moving out of the hexes is no longer Fanatic.
    let m = until(engine, s, (x) => x.attacker === 'ru' && x.phase === 'MPh');
    const start = engine.legalActions(m, 'ru').find((a) => a.type === 'move.start' && !a['doubleTime'] && !a['assault'] && (a['units'] as string[]).some((id) => m.pieces[id]!.tags[FANATIC_HERE] === true));
    expect(start).toBeDefined();
    const mover = m.pieces[(start!['units'] as string[]).find((id) => m.pieces[id]!.tags[FANATIC_HERE] === true)!]!;
    m = submit(engine, m, start!);
    for (let i = 0; i < 4 && hexes.includes((m.pieces[mover.id]!.loc as { hex: string }).hex); i++) {
      const steps = engine.legalActions(m, 'ru').filter((a) => a.type === 'move.step');
      const out = steps.find((a) => !hexes.includes(String(a['to']))) ?? steps[0];
      if (!out) break;
      m = submit(engine, m, out);
      while (engine.currentDecision(m)?.owner === 'ge') m = submit(engine, m, engine.legalActions(m, 'ge').find((a) => a.type === 'defPass') ?? engine.legalActions(m, 'ge').find((a) => /pass|window/.test(a.type)) ?? engine.legalActions(m, 'ge')[0]!);
    }
    expect(hexes.includes((m.pieces[mover.id]!.loc as { hex: string }).hex)).toBe(false);
    expect(m.pieces[mover.id]!.tags[FANATIC_HERE]).toBeUndefined();
  });
});

describe('terrain by SSR (card T5): hills at ground-level Marsh, a building that does not exist', () => {
  it('every hex of the named hill is ground-level Marsh and the LOS across it is open; the other hill stays', () => {
    const before = staticsFor(BASE()).map;
    const after = staticsFor({ ...BASE(), ssr: [{ module: 'flat-hills', params: { hexes: ['uE9'], terrain: 'marsh' }, text: '' }] }).map;
    for (const h of ['uC9', 'uE9', 'uH9']) {
      expect(after.hex(h)?.elevation ?? 0).toBe(0);
      expect(after.hex(h)?.terrain).toBe('marsh');
    }
    const other = TESTBED_HILL_HEXES.filter((h) => (before.hex(h)?.elevation ?? 0) > 0 && (after.hex(h)?.elevation ?? 0) > 0);
    expect(other.length).toBeGreaterThan(0);
    expect(before.los('uA8', 'uD10').clear).toBe(false);
    expect(after.los('uA8', 'uD10').clear).toBe(true);
  });
  it('the building hex is Open Ground and its art no longer blocks', () => {
    const before = staticsFor(BASE()).map;
    const after = staticsFor({ ...BASE(), ssr: [{ module: 'no-building', params: { hexes: ['uI4'] }, text: '' }] }).map;
    expect(after.hex('uI4')?.terrain).toBe('open');
    expect(after.hex('uI4')?.buildingId).toBeUndefined();
    expect(after.hex('uI3')?.buildingId).toBe(before.hex('uI3')?.buildingId);
    expect(before.los('uH4', 'uJ3').clear).toBe(false);
    expect(after.los('uH4', 'uJ3').clear).toBe(true);
  });
});

describe('"may not enter board 4 prior to Turn 2" (card G SSR 3)', () => {
  const hexes = hexesWhere('u', { rows: ['M', 'P'] });
  const sc: ScenarioDef = { ...BASE(), ssr: [{ module: 'no-entry-before', params: { side: 'ge', hexes, turn: 2, label: 'board 4', rule: 'SSR 3' }, text: '' }] };
  it('refused to the side on Turn 1 by move, advance and rout; allowed from Turn 2 and to the other side', () => {
    const { engine, state } = newGame(sc, 'noentry');
    const env1 = engine.env({ ...state, turn: 1 });
    expect(entryBarred(env1, 'ge', hexes[0]!)).toMatch(/board 4 before Turn 2 \(SSR 3\)/);
    expect(entryBarred(env1, 'ru', hexes[0]!)).toBeNull();
    expect(entryBarred(env1, 'ge', hexesWhere('u', { rows: ['S', 'S'] })[0]!)).toBeNull();
    expect(env1.query('advance.illegal', { units: [], to: hexes[0]!, side: 'ge' }, null)).toMatch(/board 4/);
    expect(entryBarred(engine.env({ ...state, turn: 2 }), 'ge', hexes[0]!)).toBeNull();
  });
});

describe('delayed entry (card C SSR 5): one Game Turn late, then on any south or east edge hex', () => {
  const sc: ScenarioDef = {
    ...BASE(),
    ssr: [],
    forces: [
      { ...RU(), units: [{ def: 'ru.447', count: 1 }] },
      { ...GE(), units: [{ def: 'ge.467', count: 1 }] },
      { id: 'ge-armor', side: 'ge', units: [{ def: 'ge.pzivf2', count: 1 }], setup: { kind: 'enter', turn: 1, edge: 'E', delayEntry: { turns: 1, edges: ['S', 'E'] } } },
    ],
  };
  it('a tank not entered on Turn 1 is due on Turn 2 along both edges, and eliminated if it stays off then', () => {
    const { engine, state } = newGame(sc, 'delay');
    let s = setUp(engine, state);
    const tank = Object.values(s.pieces).find((p) => p.defId === 'ge.pzivf2')!;
    expect(delayedEntry(engine.env(s), tank)).not.toBeNull();
    s = until(engine, s, (x) => x.attacker === 'ru');
    const t = s.pieces[tank.id]!;
    expect(t.loc.kind).toBe('offboard');
    expect(t.tags['entryTurn']).toBe(2);
    expect(t.tags['entryEdge']).toBe('S,E');
    s = until(engine, s, (x) => x.turn === 2 && x.attacker === 'ge' && x.phase === 'MPh');
    expect(s.pieces[tank.id]?.loc.kind).toBe('offboard');
    expect(delayedEntry(engine.env(s), s.pieces[tank.id]!)).toBeNull();
    s = until(engine, s, (x) => x.turn === 2 && x.attacker === 'ru');
    expect(s.pieces[tank.id]?.loc.kind).toBe('eliminated');
  });
});

describe('entry queue (card F SSR 3): units enter in the order set, each later one with MP spent', () => {
  const lane = hexesWhere('u', { rows: ['GG', 'GG'], numbered: [5, 5] });
  const sc: ScenarioDef = {
    ...BASE(),
    ssr: [],
    forces: [
      { ...RU(), units: [{ def: 'ru.447', count: 1 }] },
      { id: 'ge-column', side: 'ge', units: [{ def: 'ge.pzivf2', count: 3 }], setup: { kind: 'enter', turn: 1, edge: 'E', hexes: lane, queue: { mpPerHex: 2 } } },
    ],
  };
  it('the order given is kept: positions, MP spent, and no start before the unit ahead has entered', () => {
    const { engine, state } = newGame(sc, 'queue');
    let s = state;
    for (let i = 0; i < 5; i++) {
      const d = engine.currentDecision(s)!;
      if (d.kind === 'offboardSetup') break;
      s = submit(engine, s, engine.legalActions(s, d.owner).find((a) => a.type === 'setup.place')!);
    }
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe('offboardSetup');
    expect(d.owner).toBe('ge');
    const legal = engine.legalActions(s, 'ge').find((a) => a.type === 'setup.offboard')!;
    const placements = legal['placements'] as Record<string, string>;
    const ids = Object.keys(placements).sort();
    const at = placements[ids[0]!]!;
    const order = [ids[2]!, ids[0]!, ids[1]!];
    s = submit(engine, s, { ...legal, placements: Object.fromEntries(ids.map((id) => [id, at])), queue: order });
    expect(order.map((id) => s.pieces[id]!.tags[QUEUE_POS])).toEqual([1, 2, 3]);
    expect(order.map((id) => s.pieces[id]!.tags['entryMfSpent'] ?? 0)).toEqual([0, 2, 4]);
    const env = engine.env(s);
    expect(queueBlocked(env, order[0]!)).toBeNull();
    expect(queueBlocked(env, order[1]!)).toMatch(/order/);
    expect(env.query('vehicle.cannotBegin', { vehicle: order[2]! }, null)).toMatch(/order/);
  });
});

describe('Guns that may not move but may change CA (card T5 SSR 3) are NM (C10.26)', () => {
  it('only the named Gun counters are NM', () => {
    const sc = withoutSnipers(scenarioById('asl-testbed-ordnance')!);
    const plain = staticsFor(sc).counters;
    const nm = staticsFor({ ...sc, ssr: [...sc.ssr, { module: 'no-movement-guns', params: { defs: ['ge.AA37L8'] }, text: '' }] }).counters;
    expect(neverMoves(nm['ge.AA37L8'] as GunDef)).toBe(true);
    expect(neverMoves(plain['ge.AA37L8'] as GunDef)).toBe(false);
    expect(neverMoves(nm['ge.AT75L'] as GunDef)).toBe(false);
  });
});

describe('Radio Contact refused before a given Player Turn (card J SSR 4)', () => {
  it('refused before the Russian Player Turn 2, then the usual rules decide', () => {
    const base = withoutSnipers(scenarioById('asl-testbed-artillery')!);
    const ssr = base.ssr.map((r) => (r.module === 'oba' ? { ...r, params: { ...r.params, batteries: ((r.params as { batteries: Record<string, unknown>[] }).batteries).map((b) => (b['id'] === 'ru-122' ? { ...b, contactFrom: { turn: 2, side: 'ru' } } : b)) } } : r));
    const { engine, state } = newGame({ ...base, ssr }, 'contact');
    const msg = (turn: number, attacker: string) => obaContactIllegal(engine.env({ ...state, turn, attacker, phase: 'PFPh' }), 'ru', 'ru-122');
    expect(msg(1, 'ru')).toMatch(/No Radio Contact before Russian Player Turn 2/);
    expect(msg(2, 'ge')).toMatch(/No Radio Contact before/);
    expect(msg(2, 'ru') ?? '').not.toMatch(/No Radio Contact before/);
    expect(msg(3, 'ge') ?? '').not.toMatch(/No Radio Contact before/);
  });
});

describe('Battlefield Integrity from a given Player Turn (card J SSR 6)', () => {
  it('a side\'s losses count only from the Player Turn named', () => {
    const base = withoutSnipers(scenarioById('asl-testbed-integrity')!);
    const ssr = base.ssr.map((r) => (r.module === 'battlefield-integrity' ? { ...r, params: { ...(r.params ?? {}), from: { ge: { turn: 3, side: 'ge' } } } } : r));
    const { engine, state } = newGame({ ...base, ssr }, 'bi');
    const env = (turn: number, attacker: string) => engine.env({ ...state, turn, attacker });
    const first = base.firstSide;
    expect(integrityInEffect(env(2, first), 'ge')).toBe(false);
    expect(integrityInEffect(env(3, 'ge'), 'ge')).toBe(true);
    expect(integrityInEffect(env(4, first), 'ge')).toBe(true);
    expect(integrityInEffect(env(1, first), 'ru')).toBe(true);
  });
});

describe('"Roll Die to Determine Who Moves First" (cards B, C)', () => {
  // The Turn Record Chart: "Sequential Set Up ... Roll Die to Determine Who Moves First". Set-up is made without knowing who
  // moves first: one dr as the set-up ends, seen by both, before the pre-game steps that depend on it (Snipers, DEFENDER
  // first, A14.2). 1-3: the first side listed; 4-6: the other.
  const sc: ScenarioDef = { ...BASE(), ssr: [], firstSideRoll: true };
  const second = sc.sides[1]!.side;
  const firstListed = sc.sides[0]!.side;
  const rolled = (s: GameState) => s.ext['sk1.firstSide'];
  it('no side is known during set-up; the dr as it ends decides, and Turn 1 opens with that side', () => {
    for (const [seed, n] of [['roll-a', 0], ['roll-b', 1], ['roll-c', 2], ['roll-d', 3]] as const) {
      void n;
      const { engine, state } = newGame(sc, seed);
      expect(rolled(state)).toBeUndefined();
      const s = setUp(engine, state);
      const side = rolled(s) as string;
      expect(sc.sides.map((x) => x.side)).toContain(side);
      expect(s.turn).toBe(1);
      expect(s.attacker).toBe(side);
    }
  });
  it('the roll is an event every viewer sees, with its dr; 4-6 gives the second side, 1-3 the first', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 12 && seen.size < 2; i++) {
      const { engine, state } = newGame(sc, `roll-${i}`);
      let s = state;
      const events: { type: string; payload: unknown }[] = [];
      for (let k = 0; k < 30; k++) {
        const d = engine.currentDecision(s);
        if (!d || (d.kind !== 'setup' && d.kind !== 'offboardSetup')) break;
        const legal = engine.legalActions(s, d.owner);
        const r = engine.submit(s, { ...(legal.find((x) => x.type === 'setup.place') ?? legal[0]!), side: d.owner, decisionId: d.id } as Action);
        events.push(...r.events);
        s = r.state;
      }
      const ev = events.find((e) => e.type === 'sk1.firstSide') as { payload: { dr: number; side: string } };
      const side = rolled(s) as string;
      expect(ev.payload.side).toBe(side);
      expect(side).toBe(ev.payload.dr >= 4 ? second : firstListed);
      seen.add(side);
      for (const viewer of ['ru', 'ge', null]) expect(redactState(engine, s, viewer).ext['sk1.firstSide']).toBe(side);
    }
    expect(seen.size).toBe(2);
  });
  it('the side that moves first plays its Player Turn, then the other, into Turn 2 with the same first side', () => {
    const { engine, state } = newGame(sc, 'roll-turns');
    const s = setUp(engine, state);
    const first = rolled(s) as string;
    const other = sc.sides.find((x) => x.side !== first)!.side;
    const t = until(engine, s, (x) => x.attacker === other && x.phase === 'MPh');
    expect(t.turn).toBe(1);
    const u = until(engine, t, (x) => x.attacker === first && x.phase === 'MPh');
    expect(u.turn).toBe(2);
  });
  it('the roll comes before the Sniper counters, which the DEFENDER (the side not moving first) places first (A14.2)', () => {
    const withSnipers: ScenarioDef = { ...scenarioById('asl-testbed')!, ssr: [], firstSideRoll: true, sides: scenarioById('asl-testbed')!.sides.map((x) => ({ ...x, san: 4 })) };
    for (const seed of ['sn-a', 'sn-b', 'sn-c']) {
      const { engine, state } = newGame(withSnipers, seed);
      const s = setUp(engine, state);
      const d = engine.currentDecision(s)!;
      expect(d.kind).toBe('asl.sniperPlace');
      expect(d.owner).not.toBe(rolled(s));
    }
  });
  it('a card that does not roll keeps its first side and rolls nothing', () => {
    const { engine, state } = newGame({ ...BASE(), ssr: [] }, 'no-roll');
    const s = setUp(engine, state);
    expect(rolled(s)).toBeUndefined();
    expect(s.attacker).toBe(BASE().firstSide);
  });
});

describe('"Add one Hero to any German group" (cards A, B, C balance)', () => {
  const sc: ScenarioDef = {
    ...BASE(),
    ssr: [],
    forces: [
      { ...RU(), units: [{ def: 'ru.447', count: 1 }] },
      { ...GE(), id: 'ge1', units: [{ def: 'ge.467', count: 1 }], setup: { kind: 'area', description: 'Rows S-T', hexes: hexesWhere('u', { rows: ['S', 'T'] }) }, setupStage: 2 },
      { ...GE(), id: 'ge2', units: [{ def: 'ge.467', count: 1 }], setup: { kind: 'area', description: 'Rows FF-GG', hexes: hexesWhere('u', { rows: ['FF', 'GG'] }) }, setupStage: 3 },
    ],
    balance: [{ side: 'ge', text: 'Add one Hero to any German group.', changes: [{ op: 'addUnitsToAnyForce', forces: ['ge1', 'ge2'], def: 'ge.hero', count: 1 }] }],
  };
  it('a new group sets up in either group\'s area, in the earlier group\'s step', () => {
    const out = applyBalance(sc, ['ge']);
    const added = out.forces[out.forces.length - 1]!;
    expect(out.forces).toHaveLength(4);
    expect(added.units).toEqual([{ def: 'ge.hero', count: 1 }]);
    expect(added.setupStage).toBe(2);
    const hexes = added.setup.kind === 'area' ? added.setup.hexes ?? [] : [];
    expect(hexes).toEqual(expect.arrayContaining([...hexesWhere('u', { rows: ['S', 'T'] }), ...hexesWhere('u', { rows: ['FF', 'GG'] })]));
  });

  it('its set-up line names where each group sets up when the groups share one name (card A\'s five companies)', () => {
    const a = applyBalance(scenarioById('asl-classic-a')!, ['ge']);
    const hero = a.forces.find((f) => !!f.joinsAnyOf)!;
    expect(hero.setup.description).toBe('set up with any one group: in building F5; in building K5; in building I7; in building M7; in building M9 (in that group\'s set-up; leave it unplaced to wait for a later group)');
    // Groups with names of their own are named.
    const named = applyBalance({ ...sc, forces: sc.forces.map((f) => (f.id === 'ge1' ? { ...f, group: 'Kampfgruppe A' } : f.id === 'ge2' ? { ...f, group: 'Kampfgruppe B' } : f)) }, ['ge']);
    expect(named.forces[named.forces.length - 1]!.setup.description).toMatch(/^set up with any one group: Kampfgruppe A; Kampfgruppe B \(/);
  });

  // The hero is with the group he is placed with: in its setup step and area, never in a later group's area early.
  const heroOf = (s: GameState) => Object.values(s.pieces).find((p) => p.defId === 'ge.hero')!;
  const toGermanStep = (engine: Engine, s0: GameState, step: number) => {
    let s = s0;
    for (let i = 0; i < 10; i++) {
      const d = engine.currentDecision(s)!;
      if (d.owner === 'ge' && d.kind === 'setup' && d.data?.['step'] === step) return s;
      s = submit(engine, s, engine.legalActions(s, d.owner).find((x) => x.type === 'setup.place')!);
    }
    throw new Error('no such step');
  };
  const place = (engine: Engine, s: GameState, extra: Record<string, string>, skip: string[] = []) => {
    const d = engine.currentDecision(s)!;
    const base = engine.legalActions(s, 'ge').find((x) => x.type === 'setup.place') as Action & { placements: Record<string, string> };
    const placements = Object.fromEntries(Object.entries({ ...base.placements, ...extra }).filter(([id]) => !skip.includes(id)));
    return { why: engine.validate(s, { side: 'ge', decisionId: d.id, type: 'setup.place', placements } as Action), next: () => submit(engine, s, { type: 'setup.place', placements }) };
  };
  const T = hexesWhere('u', { rows: ['S', 'T'] });
  const FF = hexesWhere('u', { rows: ['FF', 'GG'] });

  it('in the first group\'s step he may go only in its area, or wait; waiting, he sets up in the later group\'s step and area', () => {
    const { engine, state } = newGame(applyBalance(sc, ['ge']), 'hero-wait');
    let s = toGermanStep(engine, state, 2);
    const hero = heroOf(s).id;
    // Before: his area was both groups' from the first step on, so FF could be taken before that group set up.
    expect(place(engine, s, { [hero]: FF[0]! }).why).toMatch(/not a setup hex/);
    expect(place(engine, s, {}, [hero]).why).toBeNull();
    s = place(engine, s, {}, [hero]).next();
    expect(heroOf(s).loc).toMatchObject({ kind: 'offboard', edge: 'setup' });
    expect(heroOf(s).tags['setupWith']).toBe(3);
    s = toGermanStep(engine, s, 3);
    // The last group's step: he must be placed now, in that group's area only.
    expect(place(engine, s, {}, [hero]).why).toMatch(/Place every unit/);
    expect(place(engine, s, { [hero]: T[0]! }).why).toMatch(/not a setup hex/);
    const p = place(engine, s, { [hero]: FF[0]! });
    expect(p.why).toBeNull();
    s = p.next();
    expect(heroOf(s).loc).toMatchObject({ kind: 'hex', hex: FF[0] });
    expect(heroOf(s).tags['setupWith']).toBeUndefined();
    // Into play: the next Player Turn begins and the hero is an ordinary unit, no setup tag left on him.
    const t = until(engine, s, (x) => x.turn === 1 && x.attacker !== s.attacker && x.phase === 'MPh');
    expect(Object.keys(heroOf(t).tags).filter((k) => k === 'setupWith')).toEqual([]);
  });

  it('placed in the first group\'s step, he is not offered again', () => {
    const { engine, state } = newGame(applyBalance(sc, ['ge']), 'hero-first');
    let s = toGermanStep(engine, state, 2);
    const hero = heroOf(s).id;
    s = place(engine, s, { [hero]: T[0]! }).next();
    expect(heroOf(s).loc).toMatchObject({ kind: 'hex', hex: T[0] });
    s = toGermanStep(engine, s, 3);
    const d = engine.currentDecision(s)!;
    const placing = (engine.legalActions(s, 'ge').find((x) => x.type === 'setup.place') as Action & { placements: Record<string, string> }).placements;
    expect(d.owner).toBe('ge');
    expect(Object.keys(placing)).not.toContain(hero);
  });
});

describe('"win at the end of any Player Turn" (atEndOfPlayerTurn), played across the turn boundary', () => {
  const forces = [{ ...RU(), units: [{ def: 'ru.447', count: 3 }] }, { ...GE(), units: [{ def: 'ge.467', count: 1 }] }];
  const vc = (flag: boolean): ScenarioDef['victory'] => [{ kind: 'all', side: 'ru', of: [{ kind: 'squadRatio', side: 'ru', ratio: 3 }], ...(flag ? { atEndOfPlayerTurn: true as const } : {}) }];
  it('the game ends as the first Player Turn ends; without the flag it plays on into the next', () => {
    const on = newGame({ ...BASE(), ssr: [], forces, victory: vc(true) }, 'ept');
    const s1 = until(on.engine, setUp(on.engine, on.state), (x) => x.attacker === 'ru');
    expect(s1.result?.winner).toBe('ru');
    expect(s1.turn).toBe(1);
    const off = newGame({ ...BASE(), ssr: [], forces, victory: vc(false) }, 'ept');
    const s2 = until(off.engine, setUp(off.engine, off.state), (x) => x.attacker === 'ru' && x.phase === 'MPh');
    expect(s2.result ?? null).toBeNull();
    expect(s2.attacker).toBe('ru');
  });
});
