import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_CA, CZ_CLAIM, CZ_DEF, CZ_DEF_ID, TAG_LIFECYCLE, aslConcealmentModules, aslCoreModules, czAt, piecesModule, redactState, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView, testFire } from './helpers';

/*
 * A12.11 5/8" Dummy stacks moving: "A 5/8" Dummy stack can claim to be an Emplaced Gun (without Emplacement TEM) or a vehicle
 * but, except for moving, is treated like a 1/2-inch Dummy stack for concealment loss"; Q&A [K33] to A9.8 & A12.11: "Can I
 * just call it an AFV and drive it towards the enemy ...? Yes." It moves as one vehicle type of its side still in play ("Moves
 * as …"), with that type's MP, costs, VCA and Motion; it loses its "?" (is removed) where that vehicle would: any MP spent in a
 * Good Order enemy ground unit's LOS at any range (A12.2; the Table's vehicle row, Case B), in Motion in such a LOS, out of
 * Concealment Terrain in it (Case H).
 *
 * Board z is Open Ground but for the terrain set here. The German Dummy stack (three 5/8" "?" claiming a vehicle, CA 0) is in
 * zK5; a German PzKpfw IVF2 is in play in zA1 (out of the way); the Russians watch from zK9 (4 hexes) or zCC5 (18 hexes).
 */
const testActs: RuleModule = {
  id: 'test.cz58Dummy',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, unknown> }>({ type: 'test.tag', decisionKinds: ['phase', 'firstFire'], resolve: (ctx: Ctx, a) => void ctx.emit('piece.tagged', { id: a.id, tags: a.tags }) });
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
const DUMMY = ['d1', 'd2', 'd3'];
const dummy = (hex = 'zK5', claim: 'vehicle' | 'gun' = 'vehicle', ca = 0, n = 3, tags: PieceSpec['tags'] = {}): PieceSpec[] =>
  DUMMY.slice(0, n).map((id) => ({ id, def: CZ5_DEF_ID, side: 'ge', hex, tags: { [CZ_CLAIM]: claim, [CZ_CA]: ca, ...tags } }));
/** A real concealed PzKpfw IVF2 beneath two 5/8" "?": the same height (3) as the Dummy stack. */
const tank = (hex = 'zK5', tags: PieceSpec['tags'] = {}): PieceSpec[] => [
  { id: 'd1', def: CZ5_DEF_ID, side: 'ge', hex },
  { id: 'd2', def: CZ5_DEF_ID, side: 'ge', hex },
  { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 0, ca: 0, concealed: true, ...tags } },
];
const OTHER: PieceSpec = { id: 'pz2', def: 'ge.pzivf2', side: 'ge', hex: 'zA1', tags: { vca: 0, ca: 0 } };
const ru = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, tags });
const bed = (pieces: PieceSpec[], opts: { phase?: string; terrain?: Record<string, HexTerrainSpec>; dice?: number[]; first?: string; roads?: [string, string][] } = {}) =>
  makeEngine({
    board: 'z',
    scenario: { ...sides, firstSide: opts.first ?? 'ge' } as never,
    modules: ASL,
    startPhase: opts.phase ?? 'MPh',
    pieces,
    terrain: opts.terrain ?? { zK5: { terrain: 'brush' } },
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    ...(opts.dice ? { dice: opts.dice } : {}),
    ...(opts.roads ? { roadHexsides: opts.roads } : {}),
    seed: 'cz58d',
  });
/** The force-out windows a step may open (A12.34 with A12.14, A12.2) answered "no", as either side's standing order would. */
const declineWindows = (engine: Engine, state: GameState, events: LoggedEvent[] = []) => {
  let s = state;
  while (engine.currentDecision(s)?.kind === 'asl.cz.window' && (engine.currentDecision(s)!.data as { window: string }).window === 'forceOut') {
    const t = act(engine, s, { type: 'cz.window', choice: { yes: false } } as never);
    events.push(...(t.events as LoggedEvent[]));
    s = t.state;
  }
  return s;
};
const run = (engine: Engine, state: GameState, ...actions: Record<string, unknown>[]) => {
  let s = state;
  const events: LoggedEvent[] = [];
  for (const [k, a] of actions.entries()) {
    // Between two German actions the Russian passes his First Fire chance.
    while (k > 0 && engine.currentDecision(s)?.kind === 'firstFire') s = declineWindows(engine, act(engine, s, { type: 'defPass' } as never).state, events);
    const t = act(engine, s, a as never);
    events.push(...(t.events as LoggedEvent[]));
    s = declineWindows(engine, t.state, events);
  }
  return { state: s, events };
};
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);
const removed = (events: LoggedEvent[]) => events.filter((e) => e.type === 'asl.cz.dummyRemoved').map((e) => (e.payload as { reason: string }).reason);
const movesAs = { type: 'cz.movesAs', units: DUMMY, as: 'ge.pzivf2' };
/** The Russians broken (no Good Order watcher) until `rally`. */
const rally = (id = 'r1') => ({ type: 'test.tag', id, tags: { broken: null } });

describe('A12.11: "Moves as …", a 5/8" Dummy stack driven as the vehicle it claims', () => {
  it('the choice is a vehicle type of its side still in play; an Emplaced Gun claim does not move; the whole stack moves', () => {
    const none = bed([...dummy(), ru('r1', 'zK9', { broken: true })]);
    expect(why(none.engine, none.state, movesAs)).toMatch(/No vehicle of your side is in play/);
    const { engine, state } = bed([...dummy(), OTHER, ru('r1', 'zK9', { broken: true })]);
    expect(why(engine, state, movesAs)).toBeNull();
    expect(why(engine, state, { ...movesAs, as: 'ru.t34m41' })).toMatch(/vehicle type of your side still in play/);
    expect(why(engine, state, { ...movesAs, units: ['d1', 'd2'] })).toMatch(/whole stack moves/);
    // Never with Infantry MF (Q&A [K33] to A9.8 & A12.11: no dismantling into 1/2" "?").
    expect(why(engine, state, { type: 'move.start', units: DUMMY })).toMatch(/moves as the vehicle it claims/);
    const gun = bed([...dummy('zK5', 'gun'), OTHER]);
    expect(why(gun.engine, gun.state, movesAs)).toMatch(/claiming an Emplaced Gun does not move/);
    expect(why(gun.engine, gun.state, { type: 'move.start', units: DUMMY })).toMatch(/claiming an Emplaced Gun does not move/);
  });

  it('it moves with that type\'s MP and costs, within its VCA, the other "?" going with it; the server caps it at the type\'s MP', () => {
    const { engine, state } = bed([...dummy(), OTHER, ru('r1', 'zK9', { broken: true })]);
    let t = run(engine, state, movesAs);
    const ms = t.state.ext['sk1.move'] as { units: string[]; allowance: Record<string, number>; spent: Record<string, number>; czAs: string; vehicle: unknown };
    expect(ms.units).toEqual(['d1']);
    expect(ms.czAs).toBe('ge.pzivf2');
    // A PzKpfw IVF2's 14 MP, its 1 MP start spent; no Mechanical Reliability DR (Q&A [Kiri Naiman] to D2.51).
    expect(ms.allowance).toEqual({ d1: 14 });
    expect(ms.spent).toEqual({ d1: 1 });
    expect(t.events.some((e) => e.type === 'sk3.vehicle.reliability')).toBe(false);
    // Within its VCA (0): ahead into zK4, not sideways.
    expect(why(engine, t.state, { type: 'move.step', to: 'zL5' })).toMatch(/Vehicle Covered Arc/);
    t = run(engine, t.state, { type: 'move.step', to: 'zK4' });
    expect(czAt(engine.env(t.state), 'zK4', 'ge').map((p) => p.id)).toEqual(DUMMY);
    expect(czAt(engine.env(t.state), 'zK5', 'ge')).toHaveLength(0);
    expect((t.state.ext['sk1.move'] as { spent: Record<string, number> }).spent).toEqual({ d1: 2 });
    // The cap: 12 MP left, Delay them all and no more.
    t = run(engine, t.state, { type: 'vmove.stop' });
    expect(why(engine, t.state, { type: 'vmove.delay', mp: 12 })).toMatch(/Delay 1 to 11 MP/);
  });

  it('turning changes the Covered Arc the other side sees, as a real vehicle\'s VCA does; no turret, no CE (Q&A [Probst] to A12.2)', () => {
    const { engine, state } = bed([...dummy(), OTHER, ru('r1', 'zK9', { broken: true })]);
    let t = run(engine, state, movesAs);
    expect(engine.legalActions(t.state, 'ge').some((a) => a.type === 'vmove.turret' || a.type === 'vmove.ce' || a.type === 'vmove.smoke')).toBe(false);
    t = run(engine, t.state, { type: 'vmove.turn', vca: 2 });
    const standIn = Object.values(redactState(engine, t.state, 'ru').pieces).find((p) => p.id === '?:ge:zK5');
    expect(standIn?.tags).toMatchObject({ big: true, counters: 3, [CZ_CA]: 2 });
    expect(JSON.stringify(redactState(engine, t.state, 'ru').ext['sk1.move'])).not.toMatch(/czAs|pzivf2|d1/);
  });

  it('it may start in Reverse as the type it moves as: into its rear hexes at four times the cost, then Reverse Motion (ASLRB D2.2, D2.24)', () => {
    const { engine, state } = bed([...dummy(), OTHER, ru('r1', 'zK9', { broken: true })]);
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'cz.movesAs' && a['reverse'] === true)).toBe(true);
    let t = run(engine, state, { ...movesAs, reverse: true });
    expect((t.state.ext['sk1.move'] as { vehicle: { reverse?: boolean } }).vehicle.reverse).toBe(true);
    // VCA 0: the rear hexes are behind it, zK6 among them; ahead (zK4) is refused.
    expect(why(engine, t.state, { type: 'move.step', to: 'zK4' })).toMatch(/Vehicle Covered Arc/);
    t = run(engine, t.state, { type: 'move.step', to: 'zK6' });
    expect((t.state.ext['sk1.move'] as { spent: Record<string, number> }).spent).toEqual({ d1: 5 });
    // On in Reverse until the next rear hex costs more than is left (D2.4), then the end in Reverse Motion.
    for (let i = 0; i < 3; i++) {
      const step = engine.legalActions(t.state, 'ge').find((a) => a.type === 'move.step' && a['to'] !== 'zK9');
      if (!step) break;
      t = run(engine, t.state, { type: 'move.step', to: step['to'] });
    }
    t = run(engine, t.state, { type: 'vmove.end' });
    const at = Object.values(t.state.pieces).find((p) => p.id === 'd1')!.loc as { hex: string };
    expect(czAt(engine.env(t.state), at.hex, 'ge')[0]!.tags['reverseMotion']).toBe(true);
  });

  it('ending its move without stopping it is in Motion; a Good Order LOS later, at any range, removes it (Case B "is in Motion")', () => {
    const { engine, state } = bed([...dummy(), OTHER, ru('r1', 'zCC5', { broken: true })], { terrain: { zK5: { terrain: 'woods' }, zK4: { terrain: 'woods' } } });
    let t = run(engine, state, movesAs, { type: 'move.step', to: 'zK4', declared: 13 });
    t = run(engine, t.state, { type: 'vmove.end' });
    expect(czAt(engine.env(t.state), 'zK4', 'ge')[0]!.tags['motion']).toBe(true);
    const r = run(engine, t.state, rally());
    expect(removed(r.events)).toEqual(['motion']);
    expect(czAt(engine.env(r.state), 'zK4', 'ge')).toHaveLength(0);
  });
});

describe('A12.11, B13.421: no Bog Check for a Dummy stack leaving a Woods-Road hex off the road', () => {
  /**
   * A real vehicle that came into a Woods-Road hex along the road checks for Bog leaving it across a non-road hexside
   * (B13.421). A 5/8" Dummy stack driven as a vehicle has no vehicle to bog (A12.11): it leaves with no Bog DR, keeps its
   * "?" and moves on; next Player Turn the Russians move as usual and nothing of the move is left over.
   */
  it('in along the road, out across a non-road hexside: no Bog DR, the stack moves on and stops; the next Player Turn is clean', () => {
    const terrain = { zK5: { terrain: 'open' }, zK4: { terrain: 'woods', features: ['woods-road'] }, zK3: { terrain: 'open' } } as Record<string, HexTerrainSpec>;
    const { engine, state } = bed([...dummy(), OTHER, ru('r1', 'zK9', { broken: true })], { terrain, roads: [['zK5', 'zK4']] });
    let t = run(engine, state, movesAs, { type: 'move.step', to: 'zK4' });
    expect(czAt(engine.env(t.state), 'zK4', 'ge').map((p) => p.id)).toEqual(DUMMY);
    const out = run(engine, t.state, { type: 'move.step', to: 'zK3' });
    expect(out.events.some((e) => e.type === 'sk3.vehicle.bog' || e.type === 'asl.woodsTb.exitBog')).toBe(false);
    expect(czAt(engine.env(out.state), 'zK3', 'ge').map((p) => p.id)).toEqual(DUMMY);
    t = run(engine, out.state, { type: 'vmove.stop' }, { type: 'vmove.end' });
    expect(czAt(engine.env(t.state), 'zK3', 'ge').map((p) => p.id)).toEqual(DUMMY);
    // The Russian squad rallied, the turn played out to the Russian MPh: it may move, and no move record is left.
    let s = run(engine, t.state, rally()).state;
    for (let i = 0; i < 60 && !(s.attacker === 'ru' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, { type: d.kind === 'firstFire' ? 'defPass' : d.kind === 'volBreak' ? 'rout.volBreakDone' : 'endPhase' } as never).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ru', 'MPh']);
    expect(s.ext['asl.woodsTb.roadIn'] ?? {}).toEqual({});
    expect(engine.validate(s, { type: 'move.start', units: ['r1'], side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toBeNull();
  });
});

describe('A12.11, A12.2: loss as the vehicle it claims, until it is removed', () => {
  it('Case B: its start in a Good Order LOS at 18 hexes removes it, as the real vehicle loses its "?" there', () => {
    const d = bed([...dummy('zK5', 'vehicle', 0, 3), OTHER, ru('r1', 'zCC5')], { terrain: { zK5: { terrain: 'woods' } } });
    const td = run(d.engine, d.state, movesAs);
    expect(removed(td.events)).toEqual(['vehicleMoved']);
    expect(td.state.ext['sk1.move']).toBeUndefined();
    const v = bed([...tank(), ru('r1', 'zCC5')], { terrain: { zK5: { terrain: 'woods' } } });
    const tv = run(v.engine, v.state, { type: 'vmove.start', vehicle: 'pz' });
    expect(tv.state.pieces['pz']!.tags['concealed']).toBeUndefined();
  });

  it('Case H: out of Concealment Terrain a Good Order LOS removes it at once; in Concealment Terrain it stays', () => {
    const open = bed([...dummy('zK5'), ru('r1', 'zCC5', { broken: true })], { terrain: {} });
    const t = run(open.engine, open.state, rally());
    expect(removed(t.events)).toEqual(['caseH']);
    const woods = bed([...dummy('zK5'), ru('r1', 'zCC5', { broken: true })], { terrain: { zK5: { terrain: 'woods' } } });
    expect(removed(run(woods.engine, woods.state, rally()).events)).toEqual([]);
    // Claiming an Emplaced Gun it is no vehicle: the Emplaced Gun row has no Case H.
    const gun = bed([...dummy('zK5', 'gun'), ru('r1', 'zCC5', { broken: true })], { terrain: {} });
    expect(removed(run(gun.engine, gun.state, rally()).events)).toEqual([]);
  });

  it('a concealed Russian watcher may force it, as it may a real one: the Strip entry is in its First Fire prompt either way', () => {
    // The Russian 4-4-7 beneath a "?" in zK9 sees the stack start in brush at 4 hexes.
    const watcher = [ru('r1', 'zK9', { concealed: true }), { id: 'rq', def: CZ_DEF_ID, side: 'ru', hex: 'zK9' }];
    const legalRu = (pieces: PieceSpec[], start: Record<string, unknown>) => {
      const { engine, state } = bed(pieces);
      const t = run(engine, state, start);
      return { engine, t, strip: engine.currentDecision(t.state)?.owner === 'ru' && engine.legalActions(t.state, 'ru').some((a) => a.type === 'cz.strip') };
    };
    const d = legalRu([...dummy(), OTHER, ...watcher], movesAs);
    const v = legalRu([...tank(), ...watcher], { type: 'vmove.start', vehicle: 'pz' });
    expect(d.strip).toBe(true);
    expect(v.strip).toBe(true);
    const forced = run(d.engine, d.t.state, { type: 'cz.strip' });
    expect(removed(forced.events)).toEqual(['strip']);
    expect(forced.events.find((e) => e.type === 'asl.cz.shown')?.payload).toMatchObject({ side: 'ru', reason: 'strip' });
  });

  it('entering a Russian "?" Location: the Russian has the mover shown before the PAATC (A12.41 with A12.15, A12.16); a Dummy cannot and is removed', () => {
    const rq = [ru('r1', 'zK4', { concealed: true }), { id: 'rq', def: CZ_DEF_ID, side: 'ru', hex: 'zK4' }];
    const d = bed([...dummy(), OTHER, ...rq]);
    const td = run(d.engine, d.state, movesAs, { type: 'move.step', to: 'zK4' });
    expect(removed(td.events)).toEqual(['detection']);
    expect(czAt(d.engine.env(td.state), 'zK4', 'ge')).toHaveLength(0);
    expect(td.state.ext['sk1.move']).toBeUndefined();
    const v = bed([...tank(), ...rq]);
    const tv = run(v.engine, v.state, { type: 'vmove.start', vehicle: 'pz' }, { type: 'move.step', to: 'zK4' });
    // The Russian's PAATC window, which a Dummy never reaches; his answer resolves the entry, the AFV shown first.
    expect(v.engine.currentDecision(tv.state)).toMatchObject({ owner: 'ru', data: { window: 'paatc' } });
    const answered = run(v.engine, tv.state, { type: 'cz.window', choice: { yes: false } });
    expect(answered.events.find((e) => e.type === 'asl.cz.shown')?.payload).toMatchObject({ side: 'ge', def: 'ge.pzivf2', reason: 'paatc' });
    expect(answered.state.pieces['pz']!.tags['concealed']).toBe(true);
  });
});

describe('5/8" twins: a Dummy stack driving as a vehicle and a concealed PzKpfw IVF2 read alike to the Russian and a spectator', () => {
  // The Russian seat and a spectator: every event and patch must match, raw.
  const view = (engine: Engine, s: GameState) => ['ru', null].map((v) => seatView(engine, s, v)).join('\n');
  const stream = (e: Engine, s: GameState, events: LoggedEvent[]) => ['ru', null].map((v) => seatStream(e, s, events, v)).join('\n');

  it('start, a step, a turn, a stop, a Delay and the end, out of every Good Order LOS: the same snapshots and stream', () => {
    const A = bed([...tank(), OTHER, ru('r1', 'zK9', { broken: true })]);
    const B = bed([...dummy(), OTHER, ru('r1', 'zK9', { broken: true })]);
    expect(view(A.engine, A.state)).toBe(view(B.engine, B.state));
    const script: [Record<string, unknown>, Record<string, unknown>][] = [
      [{ type: 'vmove.start', vehicle: 'pz' }, movesAs],
      [{ type: 'move.step', to: 'zK4' }, { type: 'move.step', to: 'zK4' }],
      [{ type: 'vmove.turn', vca: 1 }, { type: 'vmove.turn', vca: 1 }],
      [{ type: 'move.step', to: 'zL3' }, { type: 'move.step', to: 'zL3' }],
      [{ type: 'vmove.stop' }, { type: 'vmove.stop' }],
      [{ type: 'vmove.delay', mp: 2 }, { type: 'vmove.delay', mp: 2 }],
      [{ type: 'vmove.end' }, { type: 'vmove.end' }],
    ];
    let sa = A.state;
    let sb = B.state;
    for (const [pa, pb] of script) {
      const ta = act(A.engine, sa, pa as never);
      const tb = act(B.engine, sb, pb as never);
      expect(stream(B.engine, sb, tb.events as LoggedEvent[]), String(pa.type)).toBe(stream(A.engine, sa, ta.events as LoggedEvent[]));
      sa = ta.state;
      sb = tb.state;
      expect(view(B.engine, sb), String(pa.type)).toBe(view(A.engine, sa));
    }
  });
});

describe('A12.11 across turns: a 5/8" Dummy stack drives, and drives again the next Player Turn', () => {
  it('its claim and CA last; the move leaves no record; next German MPh it moves as another type', () => {
    expect(TAG_LIFECYCLE[CZ_CLAIM]).toBe('lasting');
    expect(TAG_LIFECYCLE[CZ_CA]).toBe('lasting');
    const { engine, state } = bed([...dummy(), OTHER, { id: 'ac', def: 'ge.psw2341', side: 'ge', hex: 'zA3', tags: { vca: 0 } }, ru('r1', 'zK9', { broken: true })]);
    let s = run(engine, state, movesAs, { type: 'move.step', to: 'zK4' }, { type: 'vmove.stop' }).state;
    s = run(engine, s, { type: 'vmove.end' }).state;
    expect(s.ext['sk1.move']).toBeUndefined();
    // On to the next German MPh: every decision passed.
    for (let i = 0; i < 400 && !(s.turn === 2 && s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'cz.window' && a['yes'] === false) ?? legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => a.type === 'cz.window') ?? legal[0]!;
      s = engine.submit(s, { ...pick, decisionId: d.id } as Action).state;
    }
    expect([s.turn, s.attacker, s.phase]).toEqual([2, 'ge', 'MPh']);
    const here = czAt(engine.env(s), 'zK4', 'ge');
    expect(here.map((p) => p.id)).toEqual(DUMMY);
    expect(here.every((p) => p.tags[CZ_CLAIM] === 'vehicle' && p.tags[CZ_CA] === 0)).toBe(true);
    const t = run(engine, s, { ...movesAs, as: 'ge.psw2341' });
    expect((t.state.ext['sk1.move'] as { allowance: Record<string, number> }).allowance['d1']).toBe(33);
  });
});

describe('D9.4: a concealed AFV\'s Hindrance, and a 5/8" Dummy stack claiming one', () => {
  // The Russian 4-4-7 in zK7 fires at the Known German 4-6-7 in zK3 (Open Ground, 4 hexes) through zK5 (brush, +1), where the
  // German 5/8" stack stands: a concealed PzKpfw IVF2 or a Dummy stack claiming a vehicle, of the same height.
  const pieces = (what: 'tank' | 'dummy' | 'none'): PieceSpec[] => [
    ...(what === 'tank' ? tank() : what === 'dummy' ? dummy('zK5', 'vehicle', 0, 3) : []),
    { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK3' },
    ru('r1', 'zK7'),
  ];
  const fire = (what: 'tank' | 'dummy' | 'none', dice: number[]) => {
    const { engine, state: s } = bed(pieces(what), { phase: 'PFPh', dice, first: 'ru' });
    const t = act(engine, s, { type: 'test.fire', decl: { units: ['r1'], sw: [], target: 'zK3' }, mode: 'prep' } as never);
    const attack = (t.events as LoggedEvent[]).find((e) => e.type === 'sk1.fire.attack')!.payload as { drm: number; explain: { id: string }[] };
    const result = (t.events as LoggedEvent[]).find((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === 'g1')?.payload as { result: { kind: string } } | undefined;
    return { engine, s, t, attack, result: result?.result.kind ?? 'none', events: t.events as LoggedEvent[] };
  };
  /** A die pair whose +1 changes the result on the 4 FP column (the brush +1 in it): the result with a Hindrance of one more. */
  const decisiveDice = () => {
    for (let a = 1; a <= 6; a++)
      for (let b = a; b <= 6; b++) if (fire('none', [a, b]).result !== fire('none', [a, b + 1 > 6 ? 6 : b + 1]).result && b + 1 <= 6) return [a, b];
    throw new Error('no decisive DR');
  };

  it('not deciding the result, it is never told: a real AFV and a Dummy stack read alike, and the DRM shows no AFV Hindrance', () => {
    const quiet = [6, 6];
    const a = fire('tank', quiet);
    const b = fire('dummy', quiet);
    expect(a.attack.explain.some((x) => x.id === 'asl.cz.afvHindrance')).toBe(false);
    expect(removed(b.events)).toEqual([]);
    expect(a.events.some((e) => e.type === 'asl.cz.shown')).toBe(false);
    for (const v of ['ru', null]) expect(seatStream(a.engine, a.s, a.events, v), String(v)).toBe(seatStream(b.engine, b.s, b.events, v));
    // Its +1 dropped for both: the DRM the attack reports is the same.
    expect(a.attack.drm).toBe(b.attack.drm);
  });

  it('deciding it: the real AFV is shown and its +1 applied; the Dummy stack cannot show and is removed, the attack resolved without it', () => {
    const decisive = decisiveDice();
    const a = fire('tank', decisive);
    expect(a.events.find((e) => e.type === 'asl.cz.shown')?.payload).toMatchObject({ side: 'ge', def: 'ge.pzivf2', reason: 'hindrance' });
    expect(a.attack.explain.some((x) => x.id === 'asl.cz.afvHindrance')).toBe(true);
    expect(a.engine.env(a.t.state).state.pieces['pz']!.tags['concealed']).toBe(true);
    const b = fire('dummy', decisive);
    expect(removed(b.events)).toEqual(['hindrance']);
    expect(b.attack.explain.some((x) => x.id === 'asl.cz.afvHindrance')).toBe(false);
    expect(b.result).toBe(fire('none', decisive).result);
  });
});

describe('D9.4 with A12.11: the DM check\'s forced disclosure settles every hinderer alike', () => {
  // The Russian 4-4-7 in zK7 fires through the brush of zK5 (the German 5/8" stack) and zK4 at the woods of zK3, where a
  // broken German 4-6-7 without DM lies: shown DRM +3 (two brush Hindrances, the woods TEM) leaves a NMC possible on the 4
  // FP column, one more would not. The secret +1 decides the DM (SK1 3.2.1): before the DR the real AFV is shown and its +1
  // applies; the Dummy stack cannot show and is removed, its +1 never applied.
  const pieces = (what: 'tank' | 'dummy'): PieceSpec[] => [...(what === 'tank' ? tank() : dummy('zK5', 'vehicle', 0, 3)), { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK3', tags: { broken: true } }, ru('r1', 'zK7')];
  const fire = (what: 'tank' | 'dummy') => {
    const { engine, state: s } = bed(pieces(what), { phase: 'PFPh', dice: [6, 6], first: 'ru', terrain: { zK5: { terrain: 'brush' }, zK4: { terrain: 'brush' }, zK3: { terrain: 'woods' } } });
    const t = act(engine, s, { type: 'test.fire', decl: { units: ['r1'], sw: [], target: 'zK3' }, mode: 'prep' } as never);
    const events = t.events as LoggedEvent[];
    const attack = events.find((e) => e.type === 'sk1.fire.attack')!.payload as { drm: number; explain: { id: string }[] };
    return { engine, s, t, events, attack, dm: events.some((e) => e.type === 'sk1.fire.dm') };
  };

  it('the Dummy stack is removed before the DR, the DRM excludes its +1, and the broken unit goes DM; a real AFV is shown before the DR and its +1 applies', () => {
    const d = fire('dummy');
    expect(removed(d.events)).toEqual(['hindrance']);
    expect(d.attack.explain.some((x) => x.id === 'asl.cz.afvHindrance')).toBe(false);
    expect(d.attack.drm).toBe(3);
    expect(d.dm).toBe(true);
    const r = fire('tank');
    expect(r.attack.explain.some((x) => x.id === 'asl.cz.afvHindrance')).toBe(true);
    expect(r.attack.drm).toBe(4);
    expect(r.dm).toBe(false);
    const shownAt = r.events.findIndex((e) => e.type === 'asl.cz.shown');
    expect(r.events[shownAt]?.payload).toMatchObject({ side: 'ge', def: 'ge.pzivf2', reason: 'hindrance' });
    expect(shownAt).toBeLessThan(r.events.findIndex((e) => e.type === 'dice.rolled'));
    expect(r.t.state.pieces['pz']!.tags['concealed']).toBe(true);
  });

  it('the Russian reads the two alike up to the same public moment, before the DR: the showing, or the removal', () => {
    const a = fire('tank');
    const b = fire('dummy');
    const norm = (k: string, v: unknown) => (k === 'id' && typeof v === 'string' && /^d\d+$/.test(v) ? 'd' : v);
    const view = (x: typeof a) => JSON.stringify({ ...redactState(x.engine, x.s, 'ru'), seq: 0 }, norm);
    expect(view(b)).toBe(view(a));
    const stream = (x: typeof a) => x.engine.redactTransition('ru', (y) => redactState(x.engine, y, 'ru'), x.s, x.events).map((e) => JSON.stringify({ type: e.type, payload: e.payload }, norm));
    const sa = stream(a);
    const sb = stream(b);
    // The public moment: the AFV's showing; the Dummy stack's removal (its stand-in taken off, then the removal's line).
    const ia = sa.findIndex((e) => e.includes('"asl.cz.shown"'));
    const ib = sb.findIndex((e) => e.includes('?:ge:zK5'));
    expect(ia).toBe(0);
    expect(ib).toBe(0);
    expect(sa.findIndex((e) => e.includes('"dice.rolled"'))).toBeGreaterThan(ia);
    expect(sb.findIndex((e) => e.includes('"dice.rolled"'))).toBeGreaterThan(sb.findIndex((e) => e.includes('asl.cz.dummyRemoved')));
  });
});

describe('A12.41 with A12.11: a vehicle entering a 5/8" Dummy stack\'s Location', () => {
  it('the PAATC window opens for it as for a real stack; taken, the Dummy stack checks at Morale Level 7 and is removed if it fails', () => {
    // The Russian 5/8" Dummy stack in zK4 claims a vehicle; the German PzKpfw IVF2 drives in from zK5. Dice: 6+6 fails the PAATC.
    const rd = ['x1', 'x2'].map((id): PieceSpec => ({ id, def: CZ5_DEF_ID, side: 'ru', hex: 'zK4', tags: { [CZ_CLAIM]: 'vehicle', [CZ_CA]: 3 } }));
    const { engine, state } = bed([{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { vca: 0, ca: 0 } }, ...rd], { dice: [6, 6, 6, 6], terrain: { zK4: { terrain: 'brush' } } });
    const t = run(engine, state, { type: 'vmove.start', vehicle: 'pz' }, { type: 'move.step', to: 'zK4' });
    expect(engine.currentDecision(t.state)).toMatchObject({ owner: 'ru', data: { window: 'paatc' } });
    const r = run(engine, t.state, { type: 'cz.window', choice: { yes: false } });
    expect(r.events.find((e) => e.type === 'asl.cz.paatc')?.payload).toMatchObject({ passed: false });
    expect(removed(r.events)).toEqual(['paatc']);
  });
});
