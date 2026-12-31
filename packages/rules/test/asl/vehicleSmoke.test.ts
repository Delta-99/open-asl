import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { GUN_DUEL_DECISION, aslCoreModules, piecesModule, smoke58Counters, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { moveState } from '../../src/sk1/movement';
import { COUNTERS as BASE, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Vehicular smoke dispensers (ASLRB D13.1-D13.34; the shared core is SK4 7.5): who may try, what it costs, the DRM, the
 * sD/sP/sN in the AFV's own hex, a counter's two dispensers, and its PRC's fire barring it.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [...sk2CoreModules, ...sk3CoreModules];
const GE_MOVES: Partial<ScenarioDef> = { date: 'August 1944', month: 8, firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const pz = BASE['ge.pzivf2']!;
const withSmoke = (id: string, smoke: { kind: 'sD' | 'sM' | 'sP' | 'sN'; n: number }[], more: Partial<CounterDef> = {}): Record<string, CounterDef> => ({
  [id]: { ...pz, id, smoke, ...more } as CounterDef,
  [`${id}.bmg`]: { ...BASE['ge.pzivf2.bmg']!, id: `${id}.bmg` },
  [`${id}.cmg`]: { ...BASE['ge.pzivf2.cmg']!, id: `${id}.cmg` },
});
// Two dispensers, as the Cromwell IV and the Churchills print them (British Vehicle Note Z: "has both a sD and a sM").
const COUNTERS: Record<string, CounterDef> = {
  ...withSmoke('t.two', [{ kind: 'sM', n: 8 }, { kind: 'sD', n: 7 }]),
  ...withSmoke('t.sd', [{ kind: 'sD', n: 7 }]),
  ...withSmoke('t.sp', [{ kind: 'sP', n: 5 }], { openTopped: true }),
  ...withSmoke('t.sn', [{ kind: 'sN', n: 9 }]),
  ...withSmoke('t.sm', [{ kind: 'sM', n: 8 }]),
  'ge.al91': { id: 'ge.al91', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true } as unknown as CounterDef,
};

const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const play = (engine: Engine, state: GameState, ...actions: Omit<Action, 'decisionId' | 'side'>[]) => {
  let s = state;
  for (const a of actions) s = passDff(engine, act(engine, s, a).state);
  return s;
};
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
function game(pieces: PieceSpec[], dice: number[] = [], modules: RuleModule[] = ASL, terrain?: Record<string, { terrain: string }>) {
  return makeEngine({
    scenario: modules === ASL ? GE_MOVES : { ...RU_VS_GE, firstSide: 'ge', date: 'August 1944', month: 8 },
    ...(modules === ASL ? { modules } : { extra: modules }),
    counters: COUNTERS,
    startPhase: 'MPh',
    dice,
    ...(terrain ? { terrain } : {}),
    pieces,
  });
}
const tank = (def: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 'tk', def, side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0, ...tags } });

describe('D13.1-D13.2: who may try', () => {
  it('a counter with two dispensers: full ASL offers either, one attempt per Player Turn in all (D13.2)', () => {
    const { engine, state } = game([tank('t.two', { ce: true })], [6, 6, 6, 6]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'tk' });
    const offered = engine.legalActions(s, 'ge').filter((a) => a.type === 'vmove.smoke');
    expect(offered.some((a) => a['kind'] === 'sD' && a['target'] === undefined)).toBe(true);
    expect(offered.some((a) => a['kind'] === 'sM' && typeof a['target'] === 'string')).toBe(true);
    for (const a of offered) expect(why(engine, s, a)).toBeNull();
    // A failed sD attempt (6,6) is the Player Turn's: neither is offered again.
    const r = act(engine, s, { type: 'vmove.smoke', kind: 'sD' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ kind: 'sD', n: 7, placed: false });
    expect(engine.legalActions(r.state, 'ge').some((a) => a.type === 'vmove.smoke')).toBe(false);
    expect(why(engine, r.state, { type: 'vmove.smoke', kind: 'sM', target: 'yM6' })).toMatch(/used this Player Turn/);
  });

  it('the Starter Kit keeps the first (SK4 7.5 speaks of one dispenser): only the sM, and no `kind` field', () => {
    const { engine, state } = game([tank('t.two', { ce: true })], [6, 6], SK);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'tk' });
    const offered = engine.legalActions(s, 'ge').filter((a) => a.type === 'vmove.smoke');
    expect(offered.length).toBeGreaterThan(0);
    for (const a of offered) {
      expect(a['kind']).toBeUndefined();
      expect(typeof a['target']).toBe('string');
    }
    expect(why(engine, s, { type: 'vmove.smoke', kind: 'sD' })).toMatch(/no sD/);
  });

  it('not Abandoned, nor a Stunned, Shocked or broken crew (D13.2): asked in the opponent\'s MPh, after an expenditure in its LOS', () => {
    for (const [tag, value] of [['abandoned', true], ['stun', 'fresh'], ['shock', true], ['crewBroken', true]] as const) {
      const { engine, state } = makeEngine({ scenario: { ...GE_MOVES, firstSide: 'ru' }, modules: ASL, counters: COUNTERS, startPhase: 'MPh', dice: [3, 3, 3, 3], pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM9', tags: { vca: 0, ca: 0 } }, { ...tank('t.sd', { ce: true, vca: 3, ca: 3, [tag]: value }), hex: 'yM4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM3' }] });
      const s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
      expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defSmoke'), tag).toBe(false);
      expect(engine.validate(s, { type: 'defSmoke', vehicle: 'tk', side: 'ge', decisionId: engine.currentDecision(s)?.id ?? '' } as never), tag).toMatch(/crew cannot use the dispenser|Abandoned|broken/);
    }
  });

  it('not after the vehicle has fired any weapon this Player Turn, nor after its Passengers did (D13.2 "the AFV/PRC")', () => {
    // The defender's AFV that has Defensive First Fired this MPh (its First Fire marker).
    const own = makeEngine({ scenario: { ...GE_MOVES, firstSide: 'ru' }, modules: ASL, counters: COUNTERS, startPhase: 'MPh', dice: [3, 3, 3, 3], pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM9', tags: { vca: 0, ca: 0 } }, { ...tank('t.sd', { ce: true, vca: 3, ca: 3, fire: 'first' }), hex: 'yM4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM3' }] });
    let s = act(own.engine, own.state, { type: 'vmove.start', vehicle: 't34' }).state;
    expect(own.engine.validate(s, { type: 'defSmoke', vehicle: 'tk', side: 'ge', decisionId: own.engine.currentDecision(s)!.id } as never)).toMatch(/fired a weapon this Player Turn/);
    // A squad aboard with a Prep Fire marker: the AFV may still move, but not dispense.
    const prc = game([tank('t.sd'), { id: 'sq', def: 'ge.467', side: 'ge', aboard: 'tk', tags: { fire: 'prep' } }]);
    s = play(prc.engine, prc.state, { type: 'vmove.start', vehicle: 'tk' });
    expect(why(prc.engine, s, { type: 'vmove.smoke' })).toMatch(/Passengers\/Riders have fired this Player Turn \(ASLRB D13\.2\)/);
    expect(prc.engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.smoke')).toBe(false);
    // In the Starter Kit there are no Passengers to bar it (the seam's default).
    const sk = game([tank('t.sd')], [3, 3], SK);
    s = play(sk.engine, sk.state, { type: 'vmove.start', vehicle: 'tk' });
    expect(why(sk.engine, s, { type: 'vmove.smoke' })).toBeNull();
  });
});

describe('D13.2-D13.3: cost and DR', () => {
  it('a failed attempt costs no MP and the tank moves on; BU adds +1 (D13.3)', () => {
    const { engine, state } = game([tank('t.sd')], [4, 3]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'tk' });
    const before = moveState(engine.env(s))!.spent['tk'];
    const r = act(engine, s, { type: 'vmove.smoke' });
    // 4+3 +1 BU = 8 > 7.
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ kind: 'sD', dr: [4, 3], drm: 1, placed: false });
    s = passDff(engine, r.state);
    expect(moveState(engine.env(s))!.spent['tk']).toBe(before);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(true);
  });

  it('a success costs 1 MP and the AFV may still fire after it: the dispenser is no weapon (D13.1, D13.2)', () => {
    const { engine, state } = game([tank('t.sd', { ce: true }), { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yM5' }], [2, 2, 6, 6, 6, 6]);
    let s = play(engine, state, { type: 'vmove.start', vehicle: 'tk' });
    const before = moveState(engine.env(s))!.spent['tk']!;
    const r = act(engine, s, { type: 'vmove.smoke' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ placed: true, hex: 'yM8' });
    s = passDff(engine, r.state);
    expect(moveState(engine.env(s))!.spent['tk']).toBe(before + 1);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.bff' || a.type === 'vmove.bffMg')).toBe(true);
  });

  it('an Armor Leader in the AFV adds nothing to the usage DR (D13.3 ∆: no Leadership DRM, A.10)', () => {
    const { engine, state } = game([tank('t.sd')], [4, 3]);
    let s: GameState = { ...state, ext: { ...state.ext, 'asl.armorLeaders': { records: [{ id: '0:1', side: 'ge', def: 'ge.al91', force: 0, vehicle: 'tk' }] } } };
    s = play(engine, s, { type: 'vmove.start', vehicle: 'tk' });
    const r = act(engine, s, { type: 'vmove.smoke' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ dr: [4, 3], drm: 1, placed: false });
  });

  it('a dispenser attempt allows no Gun Duel (Q&A to C2.2401, D13.3 & C5.35): the T-34 in its LOS gets its Defensive First Fire chance, no Gun Duel', () => {
    const { engine, state } = game([tank('t.sd', { ce: true }), { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM4', tags: { vca: 3, ca: 3 } }], [2, 2, 6, 6, 6, 6]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'tk' });
    const r = act(engine, s, { type: 'vmove.smoke' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ placed: true });
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    expect(r.state.decisions.some((d) => d.kind === GUN_DUEL_DECISION)).toBe(false);
  });

  it('the Smoke Mortar: Hindrance between adds to the DR, and SMOKE already in the target hex counts as one (Q&A to D13.35 [K33])', () => {
    const drmAt = (hexMarkers: Record<string, Record<string, string>>, terrain?: Record<string, { terrain: string }>) => {
      const { engine, state } = game([tank('t.sm', { ce: true })], [1, 1, 1, 1], ASL, terrain);
      const s = play(engine, { ...state, hexMarkers: { ...state.hexMarkers, ...hexMarkers } }, { type: 'vmove.start', vehicle: 'tk' }, { type: 'vmove.stop' });
      return ev(act(engine, s, { type: 'vmove.smoke', target: 'yM5' }), 'sk3.vehicle.smoke')[0]!['drm'] as number;
    };
    const open = drmAt({});
    expect(open).toBe(0);
    expect(drmAt({}, { yM6: { terrain: 'orchard' } })).toBe(open + 1);
    expect(drmAt({ yM5: { smoke58: 'smoke@ru' } })).toBeGreaterThan(open);
  });
});

describe('A24.1, E3.734: no Smoke Mortar SMOKE into a Water Obstacle', () => {
  it('full ASL refuses a pond hex as the target and offers none there; the Starter Kit (silent) still allows it', () => {
    const POND = { yM5: { terrain: 'pond' } };
    const asl = game([tank('t.sm', { ce: true })], [1, 1, 1, 1], ASL, POND);
    const s = play(asl.engine, asl.state, { type: 'vmove.start', vehicle: 'tk' }, { type: 'vmove.stop' });
    expect(why(asl.engine, s, { type: 'vmove.smoke', target: 'yM5' })).toMatch(/Water Obstacle.*A24\.1/);
    expect(why(asl.engine, s, { type: 'vmove.smoke', target: 'yM6' })).toBeNull();
    const offered = asl.engine.legalActions(s, 'ge').filter((a) => a.type === 'vmove.smoke').map((a) => a['target']);
    expect(offered).toContain('yM6');
    expect(offered).not.toContain('yM5');
    const sk = game([tank('t.sm', { ce: true })], [1, 1, 1, 1], SK, POND);
    const t = play(sk.engine, sk.state, { type: 'vmove.start', vehicle: 'tk' }, { type: 'vmove.stop' });
    expect(why(sk.engine, t, { type: 'vmove.smoke', target: 'yM5' })).toBeNull();
  });
});

describe('D13.31-D13.34: the dispensers that smoke the AFV\'s own hex', () => {
  it('an sP needs a CE crew; then it places Dispersed Smoke in its own hex (D13.33)', () => {
    const bu = game([tank('t.sp')]);
    let s = play(bu.engine, bu.state, { type: 'vmove.start', vehicle: 'tk' });
    expect(why(bu.engine, s, { type: 'vmove.smoke' })).toMatch(/Crew Exposed/);
    const ce = game([tank('t.sp', { ce: true })], [2, 2]);
    s = play(ce.engine, ce.state, { type: 'vmove.start', vehicle: 'tk' });
    const r = act(ce.engine, s, { type: 'vmove.smoke' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ kind: 'sP', placed: true, hex: 'yM8' });
    expect(smoke58Counters(r.state.hexMarkers['yM8'])).toEqual([{ kind: 'smoke', dispersed: true, side: 'ge' }]);
  });

  it('an sN needs a BU crew (D13.34); BU it smokes its own hex with the +1', () => {
    const ce = game([tank('t.sn', { ce: true })]);
    let s = play(ce.engine, ce.state, { type: 'vmove.start', vehicle: 'tk' });
    expect(why(ce.engine, s, { type: 'vmove.smoke' })).toMatch(/Buttoned Up/);
    const bu = game([tank('t.sn')], [2, 2]);
    s = play(bu.engine, bu.state, { type: 'vmove.start', vehicle: 'tk' });
    const r = act(bu.engine, s, { type: 'vmove.smoke' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ kind: 'sN', drm: 1, placed: true, hex: 'yM8' });
  });
});

describe('the dispenser in the opponent\'s MPh, and into the next Player Turn', () => {
  const ruMoves = (dice: number[]) =>
    makeEngine({ scenario: { ...GE_MOVES, firstSide: 'ru' }, modules: ASL, counters: COUNTERS, startPhase: 'MPh', dice, pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM9', tags: { vca: 0, ca: 0 } }, { ...tank('t.sd', { ce: true, vca: 3, ca: 3 }), hex: 'yM4' }] });

  it('a Motion attempt may follow a successful dispenser use in the same MPh (Q&A to D2.401 & D13.2 [K33-ML])', () => {
    const { engine, state } = ruMoves([2, 2, 1, 1, 1, 1]);
    const s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    const r = act(engine, s, { type: 'defSmoke', vehicle: 'tk' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ placed: true, hex: 'yM4' });
    expect(why(engine, r.state, { type: 'defMotion', vehicle: 'tk' })).toBeNull();
  });

  it('the AFV that dispensed may still Defensive First Fire, and next Player Turn its dispenser is offered again', () => {
    const { engine, state } = ruMoves([2, 2, ...Array(80).fill(4)]);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    s = act(engine, s, { type: 'defSmoke', vehicle: 'tk' }).state;
    expect(s.pieces['tk']!.tags['smokeUsed']).toBe(true);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defFire.ordnance')).toBe(true);
    s = passDff(engine, s);
    for (let i = 0; i < 120 && !(s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const end = legal.find((a) => ['vmove.end', 'endPhase', 'defPass', 'pass'].includes(a.type));
      s = act(engine, s, (end ?? legal[0]) as never).state;
    }
    expect(s.attacker).toBe('ge');
    expect(s.pieces['tk']!.tags['smokeUsed']).toBeUndefined();
    s = play(engine, s, { type: 'vmove.start', vehicle: 'tk' });
    expect(why(engine, s, { type: 'vmove.smoke' })).toBeNull();
  });
});
