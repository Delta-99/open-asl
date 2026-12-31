import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, ccAttackPreview, piecesModule, turnModule, vehicleCaptureIllegal, type CounterDef, type ScenarioDef } from '../../src';
import { declarationOptions } from '../../src/sk1/closeCombat';
import { passengerLeadershipBar } from '../../src/asl/passengers';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Capture attempts against vehicles in CC (ASLRB A11.52, A21.2; Q&A to A11.52) and manning a vehicle as it is captured
 * (D5.42 [EXC: CCPh; A21.2], A21.22). Board u is Open Ground; the Germans are the ATTACKER and advanced into uO5.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { date: 'June 1944', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const crew = (nat: string, morale: number) => ({ id: `${nat}.128c`, nationality: nat, kind: 'crew', quality: 'E', fp: 1, range: 2, morale, brokenMorale: morale, selfRally: true, assaultFire: false, elrExempt: true }) as CounterDef;
const COUNTERS: Record<string, CounterDef> = {
  'ge.128c': crew('ge', 8),
  'ru.128c': crew('ru', 7),
  // An armed, unarmored truck: a CMG and an inherent crew (no Inherent Driver).
  'ru.mgtruck': { ...BASE['ge.opel']!, id: 'ru.mgtruck', nationality: 'ru', mg: { cmg: 2 }, csPassengersOnly: undefined } as CounterDef,
  'ru.truck': { ...BASE['ge.opel']!, id: 'ru.truck', nationality: 'ru' } as CounterDef,
};
function game(pieces: PieceSpec[], dice: number[], aboard: Record<string, string> = {}) {
  const g = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'APh', pieces, counters: COUNTERS, dice: [...dice, ...Array(400).fill(5)], hexMarkers: { uO5: { cc: true } } });
  const ps = { ...g.state.pieces };
  for (const [u, by] of Object.entries(aboard)) ps[u] = { ...ps[u]!, loc: { kind: 'aboard', by } };
  let s = act(g.engine, { ...g.state, pieces: ps } as GameState, { type: 'endPhase' }).state;
  for (let i = 0; i < 10 && ['ccAnnounce', 'ccArrange', 'ccHex'].includes(g.engine.currentDecision(s)?.kind ?? ''); i++) {
    const legal = g.engine.legalActions(s, g.engine.currentDecision(s)!.owner);
    s = act(g.engine, s, legal.find((a) => a.type === 'cc.announced' || a.type === 'cc.arranged' || a.type === 'cc.chooseHex')!).state;
  }
  return { engine: g.engine, state: s };
}
const ev = <T,>(events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as T);
const ge = (id: string, def = 'ge.467'): PieceSpec => ({ id, def, side: 'ge', hex: 'uO5', tags: { advancedInto: 'uO5' } });
const ru = (id: string, def = 'ru.447', hex = 'uO5', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ru', hex, tags });
const declare = (engine: Engine, s: GameState, attacks: unknown[]) => act(engine, s, { type: 'cc.declare', attacks });
/** Play on, every other decision answered by its first offer (passes and phase ends first), until `done`. */
function playUntil(engine: Engine, s0: GameState, done: (s: GameState) => boolean): GameState {
  let s = s0;
  for (let i = 0; i < 400 && !done(s); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'cc.stay') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'cc.declare') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('ASLRB A21.2: a capture attempt against an Abandoned AFV with its escort in the Location', () => {
  const pieces = [ge('g'), ru('t', 'ru.T34M43', 'uO5', { vca: 0, ca: 0, abandoned: true }), ru('r')];

  it('the capture option is offered, at +1 capture, -1 assumed CE, -1 Immobile and -1 no manned MG', () => {
    const { engine, state } = game(pieces, []);
    expect(declarationOptions(engine.env(state), 'uO5', 'ge')).toContainEqual({ attackers: ['g'], targets: ['t'], capture: true });
    const pv = ccAttackPreview(engine.env(state), 'uO5', 'ge', { attackers: ['g'], targets: ['t'], capture: true });
    expect(pv.illegal).toBeNull();
  });

  it('a Final DR below the CCV captures it: the T-34 is German; its escort gone, the squad may man it now; it does, as a HS, and the T-34 moves next turn', () => {
    // A second squad eliminates the escort: no Melee is left, and the captors may enter (a unit held in Melee may not).
    const { engine, state } = game([...pieces, ge('g2')], Array(8).fill(1));
    // With a vehicle in the Location attacks are declared one at a time, the sides in turn (A11.5).
    let t = declare(engine, state, [{ attackers: ['g'], targets: ['t'], capture: true }]);
    const vs = ev<{ result: string; drmExplain: { id: string; label: string }[] }>(t.events, 'sk3.cc.vsVehicle')[0]!;
    expect(vs.result).toBe('captured');
    expect(vs.drmExplain.map((x) => x.id)).toContain('asl.capture.vehicle');
    for (let i = 0; i < 20 && t.state.phase === 'CCPh' && engine.currentDecision(t.state)?.kind !== 'asl.vehicle.manAtCapture'; i++) {
      const d = engine.currentDecision(t.state)!;
      const legal = engine.legalActions(t.state, d.owner);
      if (d.kind === 'ccDeclare') t = declare(engine, t.state, d.owner === 'ge' && t.state.pieces['r']!.loc.kind === 'hex' ? [{ attackers: ['g2'], targets: ['r'] }] : []);
      else t = act(engine, t.state, legal.find((x) => x.type === 'cc.stay') ?? legal[0]!);
    }
    let s = t.state;
    expect(s.pieces['r']!.loc).toEqual({ kind: 'eliminated' });
    expect(s.pieces['t']!.side).toBe('ge');
    expect(s.pieces['t']!.tags['wreck']).toBeUndefined();
    s = playUntil(engine, s, (x) => engine.currentDecision(x)?.kind === 'asl.vehicle.manAtCapture' || x.phase !== 'CCPh');
    expect(engine.currentDecision(s)?.kind).toBe('asl.vehicle.manAtCapture');
    const legal = engine.legalActions(s, 'ge').map((a) => (a as { unit?: string }).unit ?? 'leave');
    expect(legal).toEqual(['leave', 'g', 'g2']);
    s = act(engine, s, { type: 'vehicle.manAtCapture', vehicle: 't', unit: 'g' }).state;
    expect(s.pieces['t']!.tags['tempCrew']).toBe('hs:ge.247');
    expect(s.pieces['t']!.tags['abandoned']).toBeUndefined();
    // Into the next German Player Turn: the HS crew starts the tank (dr 5: no move this phase, A21.22); no capture record left.
    s = playUntil(engine, s, (x) => x.turn === 2 && x.attacker === 'ge' && x.phase === 'MPh');
    expect(s.ext['asl.vehicleCapture.man']).toBeUndefined();
    expect(s.ext['asl.vehicleCaptureCc.pax']).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === 't')).toBe(true);
  });

  it('a manned AFV is never a capture target (A11.52)', () => {
    const { engine, state } = game([ge('g'), ru('t', 'ru.T34M43', 'uO5', { vca: 0, ca: 0 })], []);
    expect(vehicleCaptureIllegal(engine.env(state), 't')).toMatch(/manned AFV/);
    expect(declarationOptions(engine.env(state), 'uO5', 'ge').some((o) => o.capture)).toBe(false);
  });
});

describe('Q&A to A11.52: a Stopped, armed and manned unarmored vehicle', () => {
  it('captured: its crew a prisoner of the captor, the vehicle Abandoned and German; left unmanned', () => {
    const { engine, state } = game([ge('g'), ru('t', 'ru.mgtruck', 'uO5', { vca: 0 })], [1, 1]);
    expect(vehicleCaptureIllegal(engine.env(state), 't')).toBeNull();
    const t = declare(engine, state, [{ attackers: ['g'], targets: ['t'], capture: true }]);
    let s = t.state;
    expect(s.pieces['t']!.side).toBe('ge');
    expect(s.pieces['t']!.tags['abandoned']).toBe(true);
    const prisoner = Object.values(s.pieces).find((p) => p.loc.kind === 'guarded');
    expect(prisoner?.loc).toEqual({ kind: 'guarded', by: 'g' });
    s = playUntil(engine, s, (x) => engine.currentDecision(x)?.kind === 'asl.vehicle.manAtCapture' || x.phase !== 'CCPh');
    s = act(engine, s, { type: 'vehicle.manAtCapture', vehicle: 't' }).state;
    expect(s.pieces['t']!.tags['abandoned']).toBe(true);
  });
});

describe('ASLRB A11.52: the Passengers of an unarmored stationary vehicle', () => {
  const pieces = [ru('r'), { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uO5', tags: { vca: 0 } } as PieceSpec, { id: 'h', def: 'ge.247', side: 'ge', hex: 'uO5' } as PieceSpec, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uA1' } as PieceSpec];
  const ruGame = (dice: number[]) => {
    const g = game(pieces, dice, { h: 'tr' });
    return g;
  };

  it('are attacked only to capture them, at -2 (with the +1 capture DRM); the truck is no capture target while they are aboard', () => {
    const { engine, state } = ruGame([]);
    const env = engine.env(state);
    expect(vehicleCaptureIllegal(env, 'tr')).toMatch(/Passengers first/);
    expect(ccAttackPreview(env, 'uO5', 'ru', { attackers: ['r'], targets: ['h'] }).illegal).toMatch(/only to capture/);
    const pv = ccAttackPreview(env, 'uO5', 'ru', { attackers: ['r'], targets: ['h'], capture: true });
    expect(pv.illegal).toBeNull();
    expect(pv.drmNotes.map((n) => n.label)).toContain('-2 vs Passengers of an unarmored vehicle (A11.52)');
    expect(declarationOptions(env, 'uO5', 'ru')).toContainEqual({ attackers: ['r'], targets: ['h'], capture: true });
  });

  it('all of them captured, the truck is captured with them at the end of the CCPh (and its Inherent Driver with it)', () => {
    const { engine, state } = ruGame([1, 1]);
    let s = state;
    // The Germans (the ATTACKER) declare nothing; the Russians attack the Passengers to capture them.
    for (let i = 0; i < 4 && engine.currentDecision(s)?.kind === 'ccDeclare'; i++) {
      const side = engine.currentDecision(s)!.owner;
      s = declare(engine, s, side === 'ru' ? [{ attackers: ['r'], targets: ['h'], capture: true }] : []).state;
    }
    expect(s.pieces['h']!.loc).toMatchObject({ kind: 'guarded', by: 'r' });
    s = playUntil(engine, s, (x) => x.phase !== 'CCPh' || engine.currentDecision(x)?.kind === 'asl.vehicle.manAtCapture');
    expect(s.pieces['tr']!.side).toBe('ru');
  });
});

describe('ASLRB D6.651: a Passenger leader CE in a halftrack', () => {
  const hp = [ge('g'), { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uO5', tags: { vca: 0, ce: true } } as PieceSpec, { id: 'l', def: 'ge.L81', side: 'ge', hex: 'uO5' } as PieceSpec, ru('r', 'ru.447', 'uA1')];
  it('affects the units in his Location while CE and stationary; not when BU, nor once his halftrack is in Motion', () => {
    const g = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'PFPh', pieces: hp, counters: COUNTERS });
    const ps: GameState['pieces'] = { ...g.state.pieces, l: { ...g.state.pieces['l']!, loc: { kind: 'aboard', by: 'ht' } } };
    const s = { ...g.state, pieces: ps } as GameState;
    expect(passengerLeadershipBar(g.engine.env(s), 'l', 'g')).toBeNull();
    const bu = { ...s, pieces: { ...ps, ht: { ...ps['ht']!, tags: { ...ps['ht']!.tags, paxBu: true } } } } as GameState;
    expect(passengerLeadershipBar(g.engine.env(bu), 'l', 'g')).toMatch(/D6.651/);
    const motion = { ...s, pieces: { ...ps, ht: { ...ps['ht']!, tags: { ...ps['ht']!.tags, motion: true } } } } as GameState;
    expect(passengerLeadershipBar(g.engine.env(motion), 'l', 'g')).toMatch(/D6.651/);
  });
  it('a truck\'s Passenger leader still affects only his fellow Passengers', () => {
    const g = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'PFPh', pieces: [ge('g'), { id: 'ht', def: 'ge.opel', side: 'ge', hex: 'uO5', tags: { vca: 0 } }, { id: 'l', def: 'ge.L81', side: 'ge', hex: 'uO5' }], counters: COUNTERS });
    const s = { ...g.state, pieces: { ...g.state.pieces, l: { ...g.state.pieces['l']!, loc: { kind: 'aboard', by: 'ht' } } } } as GameState;
    expect(passengerLeadershipBar(g.engine.env(s), 'l', 'g')).toMatch(/D6.651/);
  });
});
