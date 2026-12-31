import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule, Scalar } from '@asl/engine';
import {
  OVR_USED,
  CZ_DEF,
  CZ_DEF_ID,
  aslConcealmentModules,
  aslCoreModules,
  moveState,
  ovrPreview,
  ovrTargets,
  pendingOvr,
  piecesModule,
  playerTurnLeftovers,
  turnModule,
  vehicleOvrIllegal,
  vehicleMgDefs,
  vehicleFtDefs,
  AL_EXT,
  type CounterDef,
  type FireDeclaration,
  type HexTerrainSpec,
  type VehicleDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Vehicular Overrun (ASLRB D7.1-D7.17) on an Open Ground map of board u: the declaration with the entry, its ¼ MP, its FP,
 * targets and DRM, its resolution after the DEFENDER's Defensive First Fire, its marks and what they bar, its malfunction or
 * immobilization, and the next Player Turn.
 */

const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

/** Test actions: tags set outright, at any decision. */
const testModule: RuleModule = {
  id: 'test.ovr',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, unknown> }>({
      type: 'test.tag',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        ctx.emit('piece.tagged', { id: a.id, tags: a.tags as Record<string, never> });
      },
    });
  },
};

const WAGON: VehicleDef = { ...(COUNTERS['ge.opel'] as VehicleDef), id: 'ge.testWagon', vehicleClass: 'wagon' };
const B11: VehicleDef = { ...(COUNTERS['ge.pzivf2'] as VehicleDef), id: 'ge.testB11', ma: { ...(COUNTERS['ge.pzivf2'] as VehicleDef).ma!, b: 11 } };
const ATR_MA: VehicleDef = { ...(COUNTERS['ge.pzivf2'] as VehicleDef), id: 'ge.testAtr', ma: { type: 'ATR', caliber: 14, barrel: '', rof: 0, ammo: { he: false, ap: true } } as never };
const FL: VehicleDef = {
  id: 'ge.testFl', name: 'PzKpfw III(Fl)', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 6, side: 3, rear: 3 }, turret: { front: 6, side: 3, rear: 3 } }, turret: 'T', targetSize: 'normal',
  mg: { bmg: 2, cmg: 2 }, ft: { mount: 'T', fp: 30, range: 1, x: 11, ma: true }, ceDrm: 2, crewMorale: 8, cvp: 0,
} as VehicleDef;
/** A MA its Vehicle Note makes non-functioning for OVR (D7.11; e.g. British Multi-Applicable Note S, the 94*). */
const NOT_FN: VehicleDef = { ...(COUNTERS['ge.pzivf2'] as VehicleDef), id: 'ge.testNoOvrMa', ovrMaNotFunctioning: true };
const counters: Record<string, CounterDef> = {
  [NOT_FN.id]: NOT_FN,
  [FL.id]: FL,
  ...Object.fromEntries([...vehicleMgDefs(FL), ...vehicleFtDefs(FL)].map((d) => [d.id, d as CounterDef])),
  [WAGON.id]: WAGON,
  [B11.id]: B11,
  [ATR_MA.id]: ATR_MA,
  ...Object.fromEntries([B11, ATR_MA, NOT_FN, COUNTERS['ge.spw2511'] as VehicleDef].flatMap((d) => vehicleMgDefs(d)).map((d) => [d.id, d as CounterDef])),
  // A non-QSU Gun (C10.2: it must be limbered to be moved), for the A9.74 end-of-MPh check.
  'ru.testGun': { ...(COUNTERS['br.AT57L'] as CounterDef), id: 'ru.testGun', qsu: false } as CounterDef,
  'ge.al91': { id: 'ge.al91', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true } as CounterDef,
};

interface Opts {
  terrain?: Record<string, HexTerrainSpec>;
  dice?: number[];
  tags?: Record<string, Record<string, Scalar>>;
  riders?: string[];
  /** With the full ASL concealment modules. */
  cz?: boolean;
  hexsideTerrain?: { a: string; b: string; kind: 'wall' | 'hedge' | 'bocage' }[];
  roadHexsides?: [string, string][];
}
/** The German vehicle `v` (`def`) in uE3 facing uE2, and `others` (by default a Russian 4-4-7 `r` in uE2). */
function game(def: string, others: PieceSpec[] = [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }], opts: Opts = {}) {
  const g = makeEngine({
    board: 'u',
    terrain: { ...OPEN, ...(opts.terrain ?? {}) },
    scenario: GE_FIRST,
    modules: opts.cz ? [...ASL, ...aslConcealmentModules] : ASL,
    extra: [testModule],
    counters: { ...counters, [CZ_DEF_ID]: CZ_DEF },
    startPhase: 'MPh',
    ...(opts.hexsideTerrain ? { hexsideTerrain: opts.hexsideTerrain } : {}),
    ...(opts.roadHexsides ? { roadHexsides: opts.roadHexsides } : {}),
    dice: opts.dice ?? Array(400).fill(4),
    pieces: [{ id: 'v', def, side: 'ge', hex: 'uE3', tags: { vca: 0, ca: 0 } }, ...others],
  });
  const all = { ...g.state.pieces };
  for (const id of opts.riders ?? []) {
    const p = all[id]!;
    if (p.loc.kind === 'aboard') all[id] = { ...p, loc: { kind: 'aboard', by: p.loc.by, as: 'rider' } };
  }
  for (const [id, tags] of Object.entries(opts.tags ?? {})) all[id] = { ...all[id]!, tags: { ...all[id]!.tags, ...tags } };
  return { engine: g.engine, state: { ...g.state, pieces: all } };
}

/** The DEFENDER passes every Defensive First Fire opportunity. */
const pass = (engine: Engine, s: GameState, side = 'ru') => {
  let t = s;
  for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === side; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};
const start = (engine: Engine, s: GameState) => pass(engine, act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state);
const steps = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step');
const ovrSteps = (engine: Engine, s: GameState, to = 'uE2') => steps(engine, s).filter((a) => a['to'] === to && a['vovr']);
const spent = (engine: Engine, s: GameState) => moveState(engine.env(s))?.spent['v'] ?? 0;
/** Step into `to` with an Overrun (`vovr`), then let the DEFENDER pass: the events of both. */
function overrun(engine: Engine, s: GameState, vovr: Record<string, unknown> = {}, to = 'uE2') {
  const r = act(engine, s, { type: 'move.step', to, vovr } as never);
  const events: GameEvent[] = [...r.events];
  let t = r.state;
  for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
    // A Gun there is offered OVR Prevention (C5.64) first: passed too.
    const x = act(engine, t, { type: engine.currentDecision(t)!.kind === 'asl.ovr.prevention' ? 'ovr.preventPass' : 'defPass' });
    events.push(...x.events);
    t = x.state;
  }
  return { state: t, events };
}
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const unitLabels = (events: GameEvent[], unit: string) =>
  ((ev(events, 'sk1.fire.result').find((p) => p['unit'] === unit)?.['explain'] as { id: string; label?: string }[] | undefined) ?? []).map((n) => n.id);
const attackIds = (events: GameEvent[]) => ((ev(events, 'sk1.fire.attack')[0]?.['explain'] as { id: string }[] | undefined) ?? []).map((n) => n.id);

describe('ASLRB D7.1 Vehicular Overrun: the declaration and its MP', () => {
  it('a PzIVF2 (14 MP) entering a Russian squad\'s Open Ground hex may Overrun for the COT + 4 (¼, FRU); the Starter Kit has none', () => {
    const { engine, state } = game('ge.pzivf2');
    const s = start(engine, state);
    expect(ovrSteps(engine, s)).toEqual([expect.objectContaining({ to: 'uE2', vovr: {} })]);
    const before = spent(engine, s);
    const r = overrun(engine, s);
    expect(spent(engine, r.state) - before).toBe(1 + 4);
    expect(ev(r.events, 'asl.ovr.declared')[0]).toMatchObject({ vehicle: 'v', loc: 'uE2', mp: 4, fp: { base: 4, mg: 12, total: 16 } });
    const sk = makeEngine({ board: 'u', terrain: OPEN, scenario: GE_FIRST, modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules], startPhase: 'MPh', dice: Array(50).fill(4), pieces: [{ id: 'v', def: 'ge.pzivf2', side: 'ge', hex: 'uE3', tags: { vca: 0, ca: 0 } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }] });
    const ss = pass(sk.engine, act(sk.engine, sk.state, { type: 'vmove.start', vehicle: 'v' }).state);
    expect(ovrSteps(sk.engine, ss)).toEqual([]);
  });

  it('the ¼ is of the printed MP, FRU: 16 MP (T-34) +4, 28 MP (Opel truck) +7', () => {
    for (const [def, mp] of [['ru.T34M43', 4], ['ge.opel', 7]] as const) {
      const { engine, state } = game(def);
      const s = start(engine, state);
      const env = engine.env(s);
      expect(ovrPreview(env, moveState(env)!, 'uE2', {})?.mp).toBe(mp);
    }
  });

  it('without the MP for both the entry and the Overrun it is refused, with the MP it needs', () => {
    const { engine, state } = game('ge.pzivf2');
    let s = start(engine, state);
    s = { ...s, ext: { ...s.ext } };
    const ms = moveState(engine.env(s))!;
    const tight = { ...ms, spent: { v: 14 - 4 } };
    expect(vehicleOvrIllegal(engine.env(s), tight, 'uE2', {})).toMatch(/Not enough MP.*cost 5, 4 left/);
  });

  it('a wagon expends MF: no OVR (D7.1)', () => {
    const { engine, state } = game(WAGON.id);
    const s = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    const env = engine.env(s);
    const ms = moveState(env);
    if (ms) expect(vehicleOvrIllegal(env, ms, 'uE2', {})).toMatch(/Wagons expend MF/);
  });

  it('into an empty Location: no Overrun offered; a truck may not overrun an abandoned weapon either (A9.74)', () => {
    const { engine, state } = game('ge.opel', [{ id: 'lmg', def: 'ru.LMG', side: 'ru', hex: 'uE2' }]);
    const s = start(engine, state);
    expect(ovrSteps(engine, s)).toEqual([]);
    expect(vehicleOvrIllegal(engine.env(s), moveState(engine.env(s))!, 'uE2', {})).toMatch(/No Known enemy unit/);
  });

  it('D7.13: no Overrun in Reverse', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE4' }]);
    const s = pass(engine, act(engine, state, { type: 'vmove.reverse', vehicle: 'v' }).state);
    const env = engine.env(s);
    expect(steps(engine, s).some((a) => a['vovr'])).toBe(false);
    expect(vehicleOvrIllegal(env, moveState(env)!, 'uE4', {})).toMatch(/Reverse Movement \(ASLRB D7.13\)/);
  });

  it('D7.1, D7.13: after Bounding First Fire of its MA (ROF kept or not) no Overrun, with the reason', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uE1' }]);
    let s = start(engine, state);
    const bff = engine.legalActions(s, 'ge').find((a) => a.type === 'vmove.bff')!;
    expect(bff).toBeTruthy();
    s = pass(engine, act(engine, s, bff as never).state);
    expect(ovrSteps(engine, s)).toEqual([]);
    const env = engine.env(s);
    expect(vehicleOvrIllegal(env, moveState(env)!, 'uE2', {})).toMatch(/fired Bounding First Fire this MPh: no OVR/);
  });
});

describe('ASLRB D7.1 an OVR is Bounding First Fire, resolved after the Defensive First Fire on its expenditure', () => {
  it('16 FP (4 + (3 + 5) × 3 ÷ 2) with FFMO -1 in Open Ground, no Cowering on doubles, no Residual FP (A7.9, A8.2)', () => {
    const { engine, state } = game('ge.pzivf2');
    const r = overrun(engine, start(engine, state));
    const atk = ev(r.events, 'sk1.fire.attack')[0]!;
    expect(atk).toMatchObject({ fp: 16, column: 16, cowered: false, attack: { mode: 'bounding', target: 'uE2' } });
    expect(unitLabels(r.events, 'r')).toContain('asl.ovr.ffmo');
    expect(ev(r.events, 'asl.ovr.resolved')[0]).toMatchObject({ vehicle: 'v', dr: 8 });
    expect(Object.keys(r.state.ext).filter((k) => k.startsWith('sk1.residual'))).toEqual([]);
    expect(Object.values(r.state.pieces).some((p) => p.defId.includes('residual'))).toBe(false);
  });

  it('the DEFENDER\'s Defensive First Fire on the expenditure comes first; the OVR after it', () => {
    const { engine, state } = game('ge.pzivf2');
    const s = start(engine, state);
    const r = act(engine, s, { type: 'move.step', to: 'uE2', vovr: {} } as never);
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    expect(ev(r.events, 'asl.ovr.resolved')).toEqual([]);
    expect(pendingOvr(engine.env(r.state))).toMatchObject({ phase: 'before', vehicle: 'v' });
    const after = pass(engine, r.state);
    expect(pendingOvr(engine.env(after))).toBeNull();
  });

  it('after it: the vehicle and its MGs are marked Bounding First Fire; MA and MG may fire only in another OVR this MPh, nothing in the AFPh (D3.3, D7.13)', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uE1' }]);
    const r = overrun(engine, start(engine, state));
    const v = r.state.pieces['v']!;
    expect(v.tags).toMatchObject({ bff: true, [OVR_USED]: true });
    expect(r.state.pieces['v.bmg']!.tags['fire']).toBe('bff');
    expect(r.state.pieces['v.cmg']!.tags['fire']).toBe('bff');
    expect(engine.legalActions(r.state, 'ge').some((a) => a.type === 'vmove.bff' || a.type === 'vmove.bffMg')).toBe(false);
    const env = engine.env(r.state);
    expect(env.query('fire.illegal', { decl: { units: [], sw: ['v.cmg'], target: 'uE1' } as FireDeclaration, mode: 'bounding', side: 'ge' }, null)).toBeTruthy();
    let s = act(engine, r.state, { type: 'vmove.stop' }).state;
    s = playTo(engine, s, 'ge', 'AFPh');
    const afph = engine.env(s);
    expect(afph.query('fire.illegal', { decl: { units: [], sw: ['v.cmg'], target: 'uE1' } as FireDeclaration, mode: 'advancing', side: 'ge' }, null)).toBeTruthy();
  });

  it('into the next Player Turn: the marks are gone; the tank moves and fires again and may be attacked', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uA9' }]);
    const r = overrun(engine, start(engine, state));
    let s = act(engine, r.state, { type: 'vmove.stop' }).state;
    s = playTo(engine, s, 'ru', 'RPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ge', 'PFPh');
    const v = s.pieces['v']!;
    expect(v.tags[OVR_USED]).toBeUndefined();
    expect(v.tags['bff']).toBeUndefined();
    expect(s.pieces['v.cmg']!.tags['fire']).toBeUndefined();
    expect(s.ext['asl.ovr']).toBeUndefined();
    expect(s.ext['asl.ovr.done']).toBeUndefined();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(engine.legalActions(pass(engine, s), 'ge').some((a) => a.type === 'vmove.bffMg' || a.type === 'vmove.bff')).toBe(true);
  });
});

describe('ASLRB D7.11 OVR FP', () => {
  it('an ATR MA gives the base 2, not 4, and adds nothing itself (Q&A to C13.25)', () => {
    const { engine, state } = game(ATR_MA.id);
    const s = start(engine, state);
    const env = engine.env(s);
    expect(ovrPreview(env, moveState(env)!, 'uE2', {})?.fp).toMatchObject({ base: 2, mg: 12 });
  });

  it('a MA its Vehicle Note makes non-functioning for OVR gives the base 2, the MGs still add (D7.11)', () => {
    const { engine, state } = game(NOT_FN.id);
    const s = start(engine, state);
    const env = engine.env(s);
    expect(ovrPreview(env, moveState(env)!, 'uE2', {})?.fp).toMatchObject({ base: 2, mg: 12 });
  });

  it('a malfunctioned MA counts as not functioning: base 2; a malfunctioned MG adds nothing', () => {
    const { engine, state } = game('ge.pzivf2', undefined, { tags: { v: { malf: true }, 'v.bmg': { malf: true } } });
    const s = start(engine, state);
    const env = engine.env(s);
    expect(ovrPreview(env, moveState(env)!, 'uE2', {})?.fp).toMatchObject({ base: 2, mg: 7.5, total: 9.5 });
  });

  it('CE armored halftrack Passengers add ½ × 3, others ¼ × 3; BU Passengers may not add (D6.61, D6.72)', () => {
    const ht: PieceSpec[] = [{ id: 'p1', def: 'ge.467', side: 'ge', aboard: 'v' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }];
    const ce = game('ge.spw2511', ht, { tags: { v: { ce: true } } });
    let s = start(ce.engine, ce.state);
    let env = ce.engine.env(s);
    // 2 (AAMG MA) + AAMG 3 × 3 ÷ 2 + the 4-6-7's 4 × 3 ÷ 2.
    expect(ovrPreview(env, moveState(env)!, 'uE2', { prc: ['p1'] })?.fp).toMatchObject({ base: 2, mg: 4.5, prc: 6, total: 12.5 });
    expect(ovrSteps(ce.engine, s).map((a) => a['vovr'])).toEqual([{ prc: ['p1'] }, {}]);
    const bu = game('ge.spw2511', ht, { tags: { v: { ce: null as never } } });
    s = start(bu.engine, bu.state);
    env = bu.engine.env(s);
    expect(vehicleOvrIllegal(env, moveState(env)!, 'uE2', { prc: ['p1'] })).toMatch(/may not add its FP/);
    expect(ovrPreview(env, moveState(env)!, 'uE2', {})?.fp.prc).toBe(0);
    // A truck's Passengers: ¼.
    const tr = game('ge.opel', ht);
    s = start(tr.engine, tr.state);
    env = tr.engine.env(s);
    expect(ovrPreview(env, moveState(env)!, 'uE2', { prc: ['p1'] })?.fp).toMatchObject({ base: 1, prc: 3, total: 4 });
  });

  it('a 4-6-7 Rider on the tank adds 3; the frozen FP stands though the Rider is broken before the OVR resolves (D7.11)', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'p1', def: 'ge.467', side: 'ge', aboard: 'v' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }], { riders: ['p1'] });
    const s = start(engine, state);
    let t = act(engine, s, { type: 'move.step', to: 'uE2', vovr: { prc: ['p1'] } } as never).state;
    expect(pendingOvr(engine.env(t))?.fp).toMatchObject({ prc: 3, total: 19 });
    t = act(engine, t, { type: 'test.tag', id: 'p1', tags: { broken: true } }).state;
    const events: GameEvent[] = [];
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
      const x = act(engine, t, { type: 'defPass' });
      events.push(...x.events);
      t = x.state;
    }
    expect(ev(events, 'sk1.fire.attack')[0]).toMatchObject({ fp: 19 });
    // Broken, the Rider has bailed out (D6.24); its share of the OVR stays (D7.11).
    expect(t.pieces['p1']!.loc.kind).toBe('hex');
  });

  it('a Rider that added its FP is marked with the vehicle\'s Bounding First Fire; one left out is not (D6.5)', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'p1', def: 'ge.467', side: 'ge', aboard: 'v' }, { id: 'p2', def: 'ge.467', side: 'ge', aboard: 'v' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }], { riders: ['p1', 'p2'] });
    const r = overrun(engine, start(engine, state), { prc: ['p1'] });
    expect(ev(r.events, 'sk1.fire.attack')[0]).toMatchObject({ fp: 19 });
    expect(r.state.pieces['p1']!.tags['fire']).toBe('bff');
    expect(r.state.pieces['p2']!.tags['fire']).toBeUndefined();
  });

  it('halved when the vehicle is Immobile before it resolves; not for its crew pinned (Q&A [J1] to D7.11)', () => {
    const { engine, state } = game('ge.pzivf2');
    let t = act(engine, start(engine, state), { type: 'move.step', to: 'uE2', vovr: {} } as never).state;
    t = act(engine, t, { type: 'test.tag', id: 'v', tags: { immob: true } }).state;
    const events: GameEvent[] = [];
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
      const x = act(engine, t, { type: 'defPass' });
      events.push(...x.events);
      t = x.state;
    }
    expect(ev(events, 'sk1.fire.attack')[0]).toMatchObject({ fp: 8 });
    expect(ev(events, 'asl.ovr.resolved')[0]?.['halved']).toEqual(['immobile']);
  });
  it('Bogged before it resolves: halved, and the reason says Bogged, not Immobilized (D7.11, D8.2)', () => {
    const { engine, state } = game('ge.pzivf2');
    let t = act(engine, start(engine, state), { type: 'move.step', to: 'uE2', vovr: {} } as never).state;
    t = act(engine, t, { type: 'test.tag', id: 'v', tags: { bog: 'bogged' } }).state;
    const events: GameEvent[] = [];
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
      const x = act(engine, t, { type: 'defPass' });
      events.push(...x.events);
      t = x.state;
    }
    expect(ev(events, 'sk1.fire.attack')[0]).toMatchObject({ fp: 8 });
    expect(ev(events, 'asl.ovr.resolved')[0]?.['halved']).toEqual(['bogged']);
  });
});

describe('ASLRB D7.12-D7.16 targets and DRM', () => {
  it('an AFV is no target, its CE crew and Riders are; a squad beside a BU T-34 is', () => {
    const { engine, state } = game('ge.pzivf2', [
      { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uE2', tags: { vca: 3, ca: 3 } },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' },
    ]);
    const env = engine.env(state);
    expect(ovrTargets(env, 'uE2', 'ge')).toEqual(['r']);
    const ce = { ...state, pieces: { ...state.pieces, t: { ...state.pieces['t']!, tags: { ...state.pieces['t']!.tags, ce: true } } } };
    expect(ovrTargets(engine.env(ce), 'uE2', 'ge')).toEqual(['r', 't']);
  });

  it('+2 against a truck in Motion (its IFT line), none against the squad beside it, none against a Stopped truck (D7.12, D2.41)', () => {
    const line = (motion: boolean) => {
      const { engine, state } = game('ge.pzivf2', [
        { id: 'tr', def: 'ge.opel', side: 'ru', hex: 'uE2', tags: { vca: 3, ...(motion ? { motion: true } : {}) } },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' },
      ]);
      const r = overrun(engine, start(engine, state));
      expect(unitLabels(r.events, 'r')).not.toContain('asl.ovr.motion');
      return ev(r.events, 'asl.truck.vehicleLine')[0]?.['dr'];
    };
    expect(line(true)).toBe(10);
    expect(line(false)).toBe(8);
  });

  it('woods TEM +1 for the defender in the woods; no FFMO there (D7.15)', () => {
    const { engine, state } = game('ge.pzivf2', undefined, { terrain: { uE2: { terrain: 'woods' } } });
    const r = overrun(engine, start(engine, state));
    expect(ev(r.events, 'sk1.fire.attack')[0]?.['drm']).toBe(1);
    expect(unitLabels(r.events, 'r')).not.toContain('asl.ovr.ffmo');
  });

  it('the Armor Leader\'s -1 directs it (D7.16, D3.44); a Stun "+1" adds +1 (D5.34)', () => {
    const al = game('ge.pzivf2');
    const withAl = { ...al.state, ext: { ...al.state.ext, [AL_EXT]: { records: [{ id: '0:1', side: 'ge', def: 'ge.al91', force: 0, vehicle: 'v' }] } } } as GameState;
    const r = overrun(al.engine, start(al.engine, withAl));
    expect(attackIds(r.events)).toContain('asl.ovr.leader');
    expect(ev(r.events, 'sk1.fire.attack')[0]?.['drm']).toBe(-1);
    const st = game('ge.pzivf2', undefined, { tags: { v: { stun: 'plus1' } } });
    const s2 = overrun(st.engine, start(st.engine, st.state));
    expect(attackIds(s2.events)).toContain('asl.ovr.stun');
  });
});

describe('ASLRB D7.14 more Overruns', () => {
  it('a second OVR in the next hex, its MGs in both; none again in the same hex until it leaves (D7.14, D3.5 EXC)', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uE1' }]);
    const r = overrun(engine, start(engine, state));
    expect(engine.legalActions(r.state, 'ge').some((a) => a.type === 'vmove.ovr')).toBe(false);
    expect(ovrSteps(engine, r.state, 'uE1')).toHaveLength(1);
    const r2 = overrun(engine, r.state, {}, 'uE1');
    expect(ev(r2.events, 'asl.ovr.resolved')[0]).toMatchObject({ loc: 'uE1', fp: { base: 4, mg: 12, total: 16 } });
  });
});

describe('ASLRB D7.17 malfunction and immobilization', () => {
  it('an Original 12 malfunctions one contributing weapon by Random Selection; the OVR still resolves', () => {
    const { engine, state } = game('ge.pzivf2', undefined, { dice: [] });
    const r = overrunWithDice(engine, start(engine, state), [6, 6]);
    const m = ev(r.events, 'asl.ovr.malfunction');
    expect(m).toHaveLength(1);
    expect(['v', 'v.bmg', 'v.cmg']).toContain(m[0]!['weapon']);
  });

  it('a B11 MA malfunctions on an 11', () => {
    const { engine, state } = game(B11.id, undefined, { dice: [] });
    const r = overrunWithDice(engine, start(engine, state), [5, 6]);
    expect(ev(r.events, 'asl.ovr.malfunction')[0]).toMatchObject({ weapon: 'v' });
    expect(r.state.pieces['v']!.tags['malf']).toBe(true);
  });

  it('an unarmed truck\'s OVR (base 1): an Original 12 immobilizes it (D7.17, D8.1)', () => {
    const { engine, state } = game('ge.opel', undefined, { dice: [] });
    const r = overrunWithDice(engine, start(engine, state), [6, 6]);
    expect(ev(r.events, 'asl.ovr.malfunction')[0]).toMatchObject({ immobilized: true });
  });
});

/** The OVR with its Original DR set to `dice` (forced for the first roll once the DEFENDER passes). */
function overrunWithDice(engine: Engine, s: GameState, dice: [number, number]) {
  let u = act(engine, s, { type: 'move.step', to: 'uE2', vovr: {} } as never).state;
  engine.forceDice(...dice, 1, 1, 1, 1, 1, 1);
  const events: GameEvent[] = [];
  for (let i = 0; i < 10 && engine.currentDecision(u)?.owner === 'ru'; i++) {
    const x = act(engine, u, { type: 'defPass' });
    events.push(...x.events);
    u = x.state;
  }
  return { state: u, events };
}

describe('ASLRB A12.41 an Overrun after the entry of a Location with no Known enemy unit', () => {
  it('a "?" 4-4-7 passes its PAATC: no OVR with the entry; after it, `vmove.ovr` at Area Fire (half FP, A12.13)', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2', tags: { concealed: true } }, { id: 'q1', def: CZ_DEF_ID, side: 'ru', hex: 'uE2' }], { dice: Array(400).fill(2), cz: true });
    let s = start(engine, state);
    expect(ovrSteps(engine, s)).toEqual([]);
    s = act(engine, s, { type: 'move.step', to: 'uE2' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ owner: 'ru' });
    s = act(engine, s, { type: 'cz.window', choice: { yes: false } } as never).state;
    s = pass(engine, s);
    expect(s.pieces['r']!.tags['concealed']).toBe(true);
    const offers = engine.legalActions(s, 'ge').filter((a) => a.type === 'vmove.ovr');
    expect(offers).toHaveLength(1);
    const before = spent(engine, s);
    const r = act(engine, s, offers[0] as never);
    const events: GameEvent[] = [...r.events];
    let t = r.state;
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
      const x = act(engine, t, { type: 'defPass' });
      events.push(...x.events);
      t = x.state;
    }
    expect(spent(engine, t) - before).toBe(4);
    const atk = ev(events, 'sk1.fire.attack')[0]!;
    expect((atk['area'] as { fp: number } | undefined)?.fp ?? atk['fp']).toBe(8);
    // Once it has spent other MP there, or overrun there, no more `vmove.ovr`.
    expect(engine.legalActions(t, 'ge').some((a) => a.type === 'vmove.ovr')).toBe(false);
  });

  // A12.41: "OVR expenditure is NA until the combined PAATC (if any) has been resolved, after which the vehicle may conduct
  // an OVR if able to": the Location held no Known enemy unit as it was entered, whatever the window's outcome.
  const cz447 = (dice: number) =>
    game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2', tags: { concealed: true } }, { id: 'q1', def: CZ_DEF_ID, side: 'ru', hex: 'uE2' }, { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uA9' }], { dice: Array(400).fill(dice), cz: true });
  /** Overrun where it stands, the DEFENDER passing: the state and events. */
  function ovrHere(engine: Engine, s: GameState) {
    const offers = engine.legalActions(s, 'ge').filter((a) => a.type === 'vmove.ovr');
    expect(offers).toHaveLength(1);
    const r = act(engine, s, offers[0] as never);
    const events: GameEvent[] = [...r.events];
    let t = r.state;
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
      const x = act(engine, t, { type: 'defPass' });
      events.push(...x.events);
      t = x.state;
    }
    return { state: t, events };
  }
  /** Into the next Player Turn: no OVR leftovers; the tank starts again and may fire. */
  function nextTurn(engine: Engine, s0: GameState) {
    let s = act(engine, s0, { type: 'vmove.stop' }).state;
    s = playTo(engine, s, 'ru', 'RPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.ext['asl.ovr.paatc']).toBeUndefined();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['v']!.tags[OVR_USED]).toBeUndefined();
    s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
    expect(engine.legalActions(pass(engine, s), 'ge').some((a) => a.type === 'vmove.bffMg' || a.type === 'vmove.bff')).toBe(true);
  }

  it('a failed PAATC pins and reveals the 4-4-7: the OVR is still offered after it, at full FP; into the next Player Turn', () => {
    const { engine, state } = cz447(5);
    let s = start(engine, state);
    s = act(engine, s, { type: 'move.step', to: 'uE2' }).state;
    s = act(engine, s, { type: 'cz.window', choice: { yes: false } } as never).state;
    s = pass(engine, s);
    expect(s.pieces['r']!.tags['concealed']).toBeUndefined();
    expect(s.pieces['r']!.tags['pinned']).toBe(true);
    const r = ovrHere(engine, s);
    const atk = ev(r.events, 'sk1.fire.attack')[0]!;
    expect(atk['fp']).toBe(16);
    expect(engine.legalActions(r.state, 'ge').some((a) => a.type === 'vmove.ovr')).toBe(false);
    nextTurn(engine, r.state);
  });

  it('a voluntary reveal instead of the PAATC: the OVR is still offered after it; into the next Player Turn', () => {
    const { engine, state } = cz447(4);
    let s = start(engine, state);
    s = act(engine, s, { type: 'move.step', to: 'uE2' }).state;
    s = act(engine, s, { type: 'cz.window', choice: { yes: true } } as never).state;
    s = pass(engine, s);
    expect(s.pieces['r']!.tags['concealed']).toBeUndefined();
    expect(s.pieces['r']!.tags['pinned']).toBeUndefined();
    const r = ovrHere(engine, s);
    expect(ev(r.events, 'sk1.fire.attack')[0]!['fp']).toBe(16);
    nextTurn(engine, r.state);
  });

  it('a Known 4-4-7 entered without declaring: no OVR after the entry (D7.1)', () => {
    const { engine, state } = game('ge.pzivf2', undefined, { cz: true });
    let s = start(engine, state);
    s = act(engine, s, { type: 'move.step', to: 'uE2' }).state;
    s = pass(engine, s);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.ovr')).toBe(false);
  });
});

describe('ASLRB D7.13 the hex it began its MPh in', () => {
  it('no Overrun of the start hex: the refusal cites D7.13, not the A12.41 entry', () => {
    // A 4-4-7 under the tank in its start hex (A5.3).
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE3' }]);
    const s = start(engine, state);
    const why = engine.validate(s, { type: 'vmove.ovr', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
    expect(why).toMatch(/may not Overrun the hex it begins its MPh in .*\(ASLRB D7\.13\)/);
  });
});

describe('ASLRB A9.74 Overrun and weapons', () => {
  it('a fully-tracked AFV overruns an abandoned Gun alone in its Location: eliminated; a Gun in a trench is not', () => {
    const { engine, state } = game('ge.pzivf2', [
      { id: 'g', def: 'br.AT57L', side: 'ru', hex: 'uE2', tags: { ca: 0 } },
      { id: 'g2', def: 'br.AT57L', side: 'ru', hex: 'uE2', tags: { ca: 0 }, pos: { ent: 'trench' } },
    ]);
    const s = start(engine, state);
    expect(ovrSteps(engine, s)).toHaveLength(1);
    const r = overrun(engine, s);
    expect(r.state.pieces['g']!.loc.kind).toBe('eliminated');
    expect(r.state.pieces['g2']!.loc.kind).toBe('hex');
    expect(ev(r.events, 'asl.ovr.resolved')[0]).toMatchObject({ empty: true });
  });

  it('a KIA: the abandoned LMG there makes its dr at -1 for the fully-tracked AFV; ending its MPh there, a Gun makes one even without a KIA', () => {
    const kia = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }, { id: 'lmg', def: 'ru.LMG', side: 'ru', hex: 'uE2' }], { dice: Array(400).fill(1) });
    const r = overrun(kia.engine, start(kia.engine, kia.state));
    expect(ev(r.events, 'dice.rolled').some((p) => String(p['label']).startsWith('Random SW Destruction dr for lmg'))).toBe(true);
    const gun = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }, { id: 'g', def: 'br.AT57L', side: 'ru', hex: 'uE2', tags: { ca: 0 } }], { dice: Array(400).fill(5) });
    const o = overrun(gun.engine, start(gun.engine, gun.state));
    expect(ev(o.events, 'dice.rolled').some((p) => String(p['label']).includes('for g '))).toBe(false);
    const stop = act(gun.engine, act(gun.engine, o.state, { type: 'vmove.stop' }).state, { type: 'vmove.end' });
    const labels = stop.events.filter((e) => e.type === 'dice.rolled').map((e) => String((e.payload as { label: string }).label));
    expect(labels).toContain('Random SW Destruction dr for g (ASLRB A9.74)');
    // A7.211: the squad that survived and the tank share the Location: CC counter.
    expect(stop.state.hexMarkers['uE2']?.['cc']).toBe(true);
  });

  it('ending its MPh there: a manned unlimbered Gun makes the dr, a manned QSU Gun does not (Q&A to A9.74: QSU exempt unless abandoned)', () => {
    const labelsAtEnd = (gunDef: string) => {
      const g = game('ge.pzivf2', [{ id: 'c', def: 'br.228c', side: 'ru', hex: 'uE2' }, { id: 'g', def: gunDef, side: 'ru', heldBy: 'c', tags: { ca: 0 } }], { dice: Array(400).fill(5) });
      const o = overrun(g.engine, start(g.engine, g.state));
      const stop = act(g.engine, act(g.engine, o.state, { type: 'vmove.stop' }).state, { type: 'vmove.end' });
      return stop.events.filter((e) => e.type === 'dice.rolled').map((e) => String((e.payload as { label: string }).label));
    };
    expect(labelsAtEnd('ru.testGun')).toContain('Random SW Destruction dr for g (ASLRB A9.74)');
    expect(labelsAtEnd('br.AT57L')).not.toContain('Random SW Destruction dr for g (ASLRB A9.74)');
  });
});

describe('ASLRB B27.3 a foxhole vs an OVR', () => {
  it('+4, with the OVR\'s FFMO -1 in Open Ground (D7.15)', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2', pos: { ent: 'foxhole' } }]);
    const r = overrun(engine, start(engine, state));
    const res = ev(r.events, 'sk1.fire.result').find((p) => p['unit'] === 'r')!;
    expect(res['finalDr']).toBe(8 + 4 - 1);
  });
});

describe('ASLRB D9.31 Armored Assault and OVR', () => {
  it('the Infantry with the AFV stay in the hex it overruns from, and may go on alone', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uE3' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }]);
    let s = pass(engine, act(engine, state, { type: 'move.armoredAssault', vehicle: 'v', units: ['g'] }).state);
    expect(moveState(engine.env(s))?.armoredAssault?.units).toEqual(['g']);
    const r = overrun(engine, s);
    s = r.state;
    expect(s.pieces['g']!.loc).toMatchObject({ kind: 'hex', hex: 'uE3' });
    expect(ev(r.events, 'asl.ovr.resolved')).toHaveLength(1);
    expect(((s.ext['sk1.move.waiting'] as { units: string[] }[] | undefined) ?? []).some((w) => w.units.includes('g'))).toBe(true);
  });
});

describe('ASLRB D6.5 PRC that added to an OVR', () => {
  it('may not unload that MPh; those left out may', () => {
    const { engine, state } = game('ge.spw2511', [{ id: 'p1', def: 'ge.467', side: 'ge', aboard: 'v' }, { id: 'p2', def: 'ge.247', side: 'ge', aboard: 'v' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }], { tags: { v: { ce: true } } });
    const r = overrun(engine, start(engine, state), { prc: ['p1'] });
    let s = act(engine, r.state, { type: 'vmove.stop' }).state;
    s = pass(engine, s);
    const unloads = engine.legalActions(s, 'ge').filter((a) => a.type === 'pass.unload').map((a) => a['units']);
    expect(unloads.some((u) => (u as string[]).includes('p1'))).toBe(false);
    expect(engine.validate(s, { type: 'pass.unload', vehicle: 'v', units: ['p2'], side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toBeNull();
    expect(unloads.some((u) => (u as string[]).includes('p2'))).toBe(true);
    expect(engine.validate(s, { type: 'pass.unload', vehicle: 'v', units: ['p1'], side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/may not unload this phase/);
  });
});

describe('ASLRB C10.1 a towing vehicle may Overrun; Q&A to A2.5 an AFV may enter the map with one', () => {
  it('a truck towing a Gun overruns a squad', () => {
    const { engine, state } = game('ge.opel', [{ id: 'gun', def: 'ge.AT75L', side: 'ge', aboard: 'v', tags: { ca: 0, limbered: true, inTow: true } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }]);
    const s = start(engine, state);
    expect(ovrSteps(engine, s)).toHaveLength(1);
    const r = overrun(engine, s);
    expect(ev(r.events, 'asl.ovr.resolved')).toHaveLength(1);
  });

  it('a tank coming on from offboard overruns the squad in its entry hex', () => {
    const probe = game('ge.pzivf2', []);
    const map = (probe.engine.env(probe.state) as unknown as { statics: { map: { offboard(e: string): { id: string }[]; offboardNeighbors(h: string): { onboard: string[] } } } }).statics.map;
    const off = map.offboard('S')[4]!;
    const to = map.offboardNeighbors(off.id).onboard[0]!;
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: to }]);
    const s0: GameState = { ...state, pieces: { ...state.pieces, v: { ...state.pieces['v']!, loc: { kind: 'offboard', edge: 'S', hex: off.id } as never, tags: { ...state.pieces['v']!.tags, motion: true, entryTurn: 1, entryEdge: 'S' } } } };
    let s = pass(engine, act(engine, s0, { type: 'vmove.start', vehicle: 'v' }).state);
    const offers = steps(engine, s).filter((a) => a['vovr']);
    expect(offers.map((a) => a['to'])).toContain(to);
    s = overrun(engine, s, {}, to).state;
    expect(s.pieces['v']!.tags[OVR_USED]).toBe(true);
  });
});

describe('ASLRB D7.15 TEM of the overrun Location (synthetic walls and hedges, B9.31)', () => {
  it('across a hedge into the Open Ground hex: +1 (with the FFMO -1); entered across another hexside: none', () => {
    const across = game('ge.pzivf2', undefined, { hexsideTerrain: [{ a: 'uE3', b: 'uE2', kind: 'hedge' }] });
    const r = overrun(across.engine, start(across.engine, across.state));
    expect(attackIds(r.events)).toContain('asl.ovr.hexside');
    expect(ev(r.events, 'sk1.fire.result').find((p) => p['unit'] === 'r')?.['finalDr']).toBe(8 + 1 - 1);
    const other = game('ge.pzivf2', undefined, { hexsideTerrain: [{ a: 'uD2', b: 'uE2', kind: 'hedge' }] });
    const o = overrun(other.engine, start(other.engine, other.state));
    expect(attackIds(o.events)).not.toContain('asl.ovr.hexside');
  });

  it('a wooden building: +2 after the half-MP entry plus ¼ (B23.41), its Bog and rubble dr first; no FFMO', () => {
    const { engine, state } = game('ru.T34M43', undefined, { terrain: { uE2: { terrain: 'building-wood', buildingId: 'b1', building: { upper: 0 } } }, dice: Array(400).fill(3) });
    const s = start(engine, state);
    const before = spent(engine, s);
    const r = overrun(engine, s);
    expect(r.events.findIndex((e) => e.type === 'asl.buildingEntry.dr' || e.type === 'sk3.vehicle.bog' || e.type === 'dice.rolled')).toBeLessThan(r.events.findIndex((e) => e.type === 'asl.ovr.resolved'));
    expect(spent(engine, r.state) - before).toBe(8 + 4);
    const res = ev(r.events, 'sk1.fire.result').find((p) => p['unit'] === 'r');
    expect(res?.['explain'] ?? []).not.toContainEqual(expect.objectContaining({ id: 'asl.ovr.ffmo' }));
    expect(ev(r.events, 'sk1.fire.attack')[0]?.['drm']).toBe(2);
  });

  it('a hedge crossing that bogs the halftrack leaves it in the hex it left: the OVR is not made (Q&A to B9.4 & D7)', () => {
    const { engine, state } = game('ge.spw2511', undefined, { hexsideTerrain: [{ a: 'uE3', b: 'uE2', kind: 'hedge' }], dice: Array(400).fill(6) });
    const s = start(engine, state);
    const r = overrun(engine, s);
    expect(r.state.pieces['v']!.loc).toMatchObject({ hex: 'uE3' });
    expect(ev(r.events, 'asl.ovr.resolved')).toEqual([]);
    expect(pendingOvr(engine.env(r.state))).toBeNull();
  });

  it('B30.34: a squad in a pillbox of the hex is no OVR target; the one outside is', () => {
    const { engine, state } = game('ge.pzivf2', [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }, { id: 'p', def: 'ru.447', side: 'ru', hex: 'uE2' }]);
    const inPb = { ...state, pieces: { ...state.pieces, p: { ...state.pieces['p']!, loc: { kind: 'hex', hex: 'uE2', sub: 'pb' } as never } } };
    expect(ovrTargets(engine.env(inPb), 'uE2', 'ge')).toEqual(['r']);
  });
});

describe('ASLRB B13.32 OVR in a woods-road hex', () => {
  it('the woods +1 against the squad, none against a truck on the road', () => {
    const { engine, state } = game(
      'ge.pzivf2',
      [
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' },
        { id: 'tr', def: 'ge.opel', side: 'ru', hex: 'uE2', tags: { vca: 3 } },
      ],
      { terrain: { uE3: { terrain: 'open', features: ['road:dirt'] }, uE2: { terrain: 'woods', features: ['road:dirt'] } }, roadHexsides: [['uE3', 'uE2']] },
    );
    const r = overrun(engine, start(engine, state));
    expect(ev(r.events, 'sk1.fire.result').find((p) => p['unit'] === 'r')?.['finalDr']).toBe(8 + 1);
    expect(ev(r.events, 'asl.truck.vehicleLine')[0]?.['dr']).toBe(8);
  });

  it('a vehicle beneath a partial Trail Break there is not on the road (B13.31): the woods +1 against it too', () => {
    const { engine, state } = game(
      'ge.pzivf2',
      [
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' },
        { id: 'tr', def: 'ge.opel', side: 'ru', hex: 'uE2', tags: { vca: 3 } },
      ],
      { terrain: { uE3: { terrain: 'open', features: ['road:dirt'] }, uE2: { terrain: 'woods', features: ['road:dirt'] } }, roadHexsides: [['uE3', 'uE2']] },
    );
    const s = { ...state, ext: { ...state.ext, 'asl.woodsTb.partial': { uE2: [{ side: 0, vehicle: 'tr' }] } } } as GameState;
    const r = overrun(engine, start(engine, s));
    expect(ev(r.events, 'asl.truck.vehicleLine')[0]?.['dr']).toBe(8 + 1);
  });
});

describe('ASLRB D7.11, D7.15 a vehicular FT in an OVR', () => {
  it('adds its FP unmodified (2 + (2 + 2) × 3 ÷ 2 + 30 = 38) with the woods TEM; FT only: 30 FP and no TEM', () => {
    const woods = { terrain: { uE2: { terrain: 'woods' } } as Record<string, HexTerrainSpec>, dice: Array(400).fill(3) };
    const all = game(FL.id, undefined, woods);
    const s = start(all.engine, all.state);
    expect(ovrSteps(all.engine, s).map((a) => a['vovr'])).toEqual([{}, { ftOnly: true }]);
    const r = overrun(all.engine, s);
    expect(ev(r.events, 'sk1.fire.attack')[0]).toMatchObject({ fp: 38, drm: 1 });
    const ft = game(FL.id, undefined, woods);
    const f = overrun(ft.engine, start(ft.engine, ft.state), { ftOnly: true });
    expect(ev(f.events, 'sk1.fire.attack')[0]).toMatchObject({ fp: 30, drm: 0 });
    expect(f.state.pieces['v']!.tags[OVR_USED]).toBe(true);
  });
});
