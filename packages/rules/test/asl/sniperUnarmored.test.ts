import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { SNIPER_ATTACK, SNIPER_PLACED_EVENT, aslConcealmentModules, aslCoreModules, locationTargets, piecesModule, turnModule, type CounterDef, type ScenarioDef, type SniperAttackFn } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { declineSniperChecks, testFire } from './helpers';

/*
 * A Sniper attack vs an unarmored vehicle, its Inherent crew and its Passengers (ASLRB A14.22, A14.2 EXC, A14.3, A14.33).
 * Board z, open ground. A test action starts an effective Russian Sniper attack from P5: the Random Location DR (white 3,
 * coloured 4) takes it three hexes south, to P8, where a German truck stands.
 */
const UNARMED: CounterDef = { id: 'ge.opel', nationality: 'ge', name: 'Opel 6700', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, cs: 8, csPassengersOnly: true, ceDrm: 0, crewMorale: 7, cvp: 0, pp: 21, tow: 7 } as CounterDef;
/** The German vehicular crew counter (A1.123), for a crew that takes counter form. */
const GE_CREW: CounterDef = { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
/** An armed truck (an AAMG): an Inherent crew (ASLRB D5.1), which the unarmed Opel, manned only by its Driver, lacks. */
const TRUCK: CounterDef = { ...UNARMED, id: 'ge.armedTruck', name: 'armed truck', mg: { aamg: 2 } } as CounterDef;
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SIDES: Partial<ScenarioDef> = {
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 7 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 7 },
  ],
};
const testSniper: RuleModule = {
  id: 'test.sniper',
  install(r) {
    r.setup({
      id: 'test.snipers',
      run(ctx) {
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: 'zP5', san: 7 });
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ge', hex: 'zGG10', san: 7 });
      },
    });
    r.action<Action & { dr: number }>({
      type: 'test.sniper',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        ctx.proc<SniperAttackFn>(SNIPER_ATTACK)(ctx, { side: 'ru', dr: a.dr });
      },
    });
  },
};
const WATCH: PieceSpec = { id: 'rw', def: 'ru.447', side: 'ru', hex: 'zA1' };
const truck = (tags: Record<string, unknown> = {}, def = 'ge.armedTruck'): PieceSpec => ({ id: 'tr', def, side: 'ge', hex: 'zP8', tags: { vca: 0, ...tags } });
const hsAboard: PieceSpec = { id: 'h', def: 'ge.247', side: 'ge', aboard: 'tr' };
function bed(pieces: PieceSpec[], dice: number[] = [3, 4]) {
  return makeEngine({ board: 'z', scenario: SIDES, modules: ASL, extra: [testFire, testSniper], startPhase: 'PFPh', counters: { [TRUCK.id]: TRUCK, [UNARMED.id]: UNARMED, [GE_CREW.id]: GE_CREW }, dice: [...dice, ...Array(80).fill(6)], seed: 'sniper-unarmored', pieces }) as { engine: Engine; state: GameState };
}
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const snipe = (engine: Engine, state: GameState, dr: number) => declineSniperChecks(engine, act(engine, state, { type: 'test.sniper', dr }));
const choose = (engine: Engine, state: GameState, choice: string) => declineSniperChecks(engine, act(engine, state, { type: 'sniper.choose', choice }));
const result = (events: GameEvent[]) => of(events, 'asl.sniper.result');

/** Plays on, passing every fire and ending every phase, until `attacker`'s `phase` of Game Turn `turn` is open. */
function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn = s0.turn + 1): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'wa.done') ?? legal.find((x) => x.type === 'sniper.check.decline') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('A14.22, A14.33: the targets an unarmored vehicle gives', () => {
  it('the vehicle, its Inherent crew and each Passenger are possible targets of their own', () => {
    const { engine, state } = bed([WATCH, truck(), hsAboard]);
    expect(locationTargets(engine.env(state), 'ru', 'zP8')).toEqual(['h', 'tr', 'vc:tr']);
  });

  it('D5.1: an unarmed truck\'s Inherent Driver is no crew: the truck and its Passenger are targets, never a crew', () => {
    const { engine, state } = bed([WATCH, truck({}, 'ge.opel'), hsAboard]);
    expect(locationTargets(engine.env(state), 'ru', 'zP8')).toEqual(['h', 'tr']);
    const empty = bed([WATCH, truck({}, 'ge.opel')]);
    expect(locationTargets(empty.engine.env(empty.state), 'ru', 'zP8')).toEqual([]);
  });

  it('an empty Abandoned unarmored vehicle is no target (it has no PRC); a crewed empty one is, with its crew', () => {
    const a = bed([WATCH, truck({ abandoned: true })]);
    expect(locationTargets(a.engine.env(a.state), 'ru', 'zP8')).toEqual([]);
    const b = bed([WATCH, truck()]);
    expect(locationTargets(b.engine.env(b.state), 'ru', 'zP8')).toEqual(['tr', 'vc:tr']);
  });

  it('A14.2 EXC: the Sniper may choose the vehicle or its crew before Random Selection; never a Passenger', () => {
    const { engine, state } = bed([WATCH, truck(), hsAboard]);
    const t = snipe(engine, state, 1);
    const d = engine.currentDecision(t.state)!;
    expect(d.kind).toBe('asl.sniperChoice');
    expect((d.data as { step: string; choices: string[] }).choices).toEqual(['tr', 'vc:tr', 'random']);
  });
});

describe('A14.3, A14.33: the effects', () => {
  it('dr 1 vs the vehicle immobilizes it; again, no further effect', () => {
    const a = bed([WATCH, truck(), hsAboard]);
    const t = choose(a.engine, snipe(a.engine, a.state, 1).state, 'tr');
    expect(result(t.events)[0]).toMatchObject({ target: 'tr', effect: 'immobilized', unit: 'tr' });
    expect(t.state.pieces['tr']!.tags['immob']).toBe(true);
    expect(t.state.pieces['h']!.tags['broken']).toBeUndefined();
    const b = bed([WATCH, truck({ immob: true }), hsAboard]);
    const u = choose(b.engine, snipe(b.engine, b.state, 1).state, 'tr');
    expect(result(u.events)[0]).toMatchObject({ target: 'tr', effect: 'none' });
  });

  it('dr 2 vs the vehicle: "can only immobilize it, and only if the Sniper dr were a 1"', () => {
    const { engine, state } = bed([WATCH, truck(), hsAboard]);
    const t = choose(engine, snipe(engine, state, 2).state, 'tr');
    expect(result(t.events)[0]).toMatchObject({ target: 'tr', effect: 'none' });
    expect(t.state.pieces['tr']!.tags['immob']).toBeUndefined();
  });

  it('dr 1 breaks the Inherent crew inside the truck (D5.311, no Stun); dr 2 pins it (A7.82)', () => {
    const a = bed([WATCH, truck(), hsAboard]);
    const t = choose(a.engine, snipe(a.engine, a.state, 1).state, 'vc:tr');
    expect(result(t.events)[0]).toMatchObject({ target: 'vc:tr', effect: 'crewBroken', unit: 'tr' });
    expect(t.state.pieces['tr']!.tags['crewBroken']).toBe(true);
    expect(t.state.pieces['tr']!.tags['stun']).toBeUndefined();
    expect(t.state.pieces['tr']!.tags['immob']).toBeUndefined();
    const b = bed([WATCH, truck(), hsAboard]);
    const u = choose(b.engine, snipe(b.engine, b.state, 2).state, 'vc:tr');
    expect(result(u.events)[0]).toMatchObject({ target: 'vc:tr', effect: 'crewPinned' });
    expect(u.state.pieces['tr']!.tags['otPinned']).toBe(true);
    expect(u.state.pieces['tr']!.tags['stun']).toBeUndefined();
  });

  it('Random Selection may take a Passenger: dr 1 breaks the HS aboard (DM), the vehicle untouched', () => {
    // The Random Selection drs in token order: h 6, tr 2, vc:tr 3.
    const { engine, state } = bed([WATCH, truck(), hsAboard], [3, 4, 6, 2, 3]);
    const t = choose(engine, snipe(engine, state, 1).state, 'random');
    expect(result(t.events)[0]).toMatchObject({ target: 'h', effect: 'eliminated' });
  });

  it('"cannot be attacked by the same Sniper dr": a tie of the vehicle and its crew gives the second a new dr', () => {
    // Random Selection: h 2, tr 5, vc:tr 5. The Sniper takes the vehicle first (dr 1: immobilized); the crew's new dr 6.
    const { engine, state } = bed([WATCH, truck(), hsAboard], [3, 4, 2, 5, 5]);
    let t = choose(engine, snipe(engine, state, 1).state, 'random');
    t = choose(engine, t.state, 'tr');
    expect(result(t.events).map((r) => [r['target'], r['dr'], r['effect']])).toEqual([['tr', 1, 'immobilized']]);
    expect(of(t.events, 'asl.sniper.tieDr')).toEqual([{ side: 'ru', target: 'vc:tr', dr: 6, effective: false }]);
  });
});

describe('A14.33 across Player Turns', () => {
  it('the crew broken by a Sniper routs out beneath the truck at the RtPh (D5.311): the truck is Abandoned and no longer a crew target', () => {
    const { engine, state } = bed([WATCH, truck(), hsAboard]);
    let s = choose(engine, snipe(engine, state, 1).state, 'vc:tr').state;
    expect(s.pieces['tr']!.tags['crewBroken']).toBe(true);
    s = advanceTo(engine, s, 'MPh', 'ge');
    expect(s.pieces['tr']!.tags['crewBroken']).toBeUndefined();
    expect(s.pieces['tr']!.tags['abandoned']).toBe(true);
    const crew = Object.values(s.pieces).find((p) => p.defId === 'ge.128c' && p.loc.kind === 'hex')!;
    expect(crew.loc).toMatchObject({ kind: 'hex', hex: 'zP8' });
    expect(crew.tags['broken']).toBe(true);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === 'tr')).toBe(false);
    expect(locationTargets(engine.env(s), 'ru', 'zP8')).toEqual(['h', 'tr', crew.id].sort());
  });

  it('the immobilized truck keeps its marker into the next Player Turn and stays a target', () => {
    const { engine, state } = bed([WATCH, truck(), hsAboard]);
    let s = choose(engine, snipe(engine, state, 1).state, 'tr').state;
    // Its crew's Immobilization TC (D5.5) is failed on the 6s that follow: Abandoned, so no Inherent crew target is left;
    // the crew is a target of its own beneath the truck.
    expect(s.pieces['tr']!.tags['abandoned']).toBe(true);
    const crew = Object.values(s.pieces).find((p) => p.defId === 'ge.128c' && p.loc.kind === 'hex')!;
    s = advanceTo(engine, s, 'PFPh', 'ru');
    expect(s.pieces['tr']!.tags['immob']).toBe(true);
    expect(locationTargets(engine.env(s), 'ru', 'zP8')).toEqual([crew.id, 'h', 'tr'].sort());
  });
});

describe('A14.22, A14.3: the crew of a Partially Armored AFV (ASLRB D1.22)', () => {
  // A Marder III(t)H-like ★T AFV, Buttoned Up, in the truck's place.
  const PA: CounterDef = { id: 'ge.testPa', name: 'Marder III(t)H', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 11, groundPressure: 'normal', af: { hull: { front: 4, side: 1, rear: 1 }, turret: { front: 3, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'normal', openTopped: true, ma: { type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true } }, mg: {}, partiallyArmored: 'turretRear', ceDrm: 3, crewMorale: 8, cvp: 0 } as CounterDef;
  const paBed = (tags: Record<string, unknown> = {}) =>
    makeEngine({ board: 'z', scenario: SIDES, modules: ASL, extra: [testFire, testSniper], startPhase: 'PFPh', counters: { [PA.id]: PA }, dice: [3, 4, ...Array(80).fill(6)], seed: 'sniper-pa', pieces: [WATCH, { id: 'pa', def: PA.id, side: 'ge', hex: 'zP8', tags: { vca: 0, ca: 0, ...tags } }] }) as { engine: Engine; state: GameState };

  it('Buttoned Up, from any direction, its crew is a target ("occupy a Partially Armored AFV"); an Abandoned one is none', () => {
    const { engine, state } = paBed();
    expect(locationTargets(engine.env(state), 'ru', 'zP8')).toEqual(['pa']);
    const gone = paBed({ abandoned: true });
    expect(locationTargets(gone.engine.env(gone.state), 'ru', 'zP8')).toEqual([]);
  });

  it('dr 1 breaks its Inherent crew, dr 2 pins it, as an unarmored vehicle\'s (A14.3); play goes on into the next Game Turn', () => {
    const a = paBed();
    const t = snipe(a.engine, a.state, 1);
    expect(result(t.events)[0]).toMatchObject({ target: 'pa', effect: 'crewBroken', unit: 'pa' });
    const b = paBed();
    const u = snipe(b.engine, b.state, 2);
    expect(result(u.events)[0]).toMatchObject({ target: 'pa', effect: 'crewPinned', unit: 'pa' });
    const s = advanceTo(b.engine, u.state, 'PFPh', 'ge');
    expect(s.turn).toBe(2);
  });
});
