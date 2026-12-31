import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import {
  OBA_CONTACT_ACTION,
  OBA_OP_REPAIR_ACTION,
  OBA_USED,
  OP_ENTER_ACTION,
  OP_EXTRA_RADIO,
  OP_LEAVE_ACTION,
  OP_OBSERVER_OF,
  OP_OBS_OUT,
  OP_OBS_STUN,
  OP_OBS_WOUNDED,
  aslConcealmentModules,
  crewTakesResult,
  opObserverTakesCeStun,
  aslCoreModules,
  aslObaModule,
  batteryState,
  currentObserver,
  obaBattery,
  obaContactOptions,
  obaDraw,
  observerIllegal,
  opTankAccuracyDrm,
  piecesModule,
  radioOf,
  turnModule,
  type CounterDef,
  type IftResult,
  type ObaBatteryDef,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * An Observer in an AFV (ASLRB C1.6): "an Observer in an AFV [EXC: OP tank; H1.46-.465] must be CE to spot"; the OP tank's
 * inherent Observer and its radio (H1.461-.4641); the Q&A to C1.6 (an Observer who used a radio in the PFPh is not moved by
 * his vehicle in the MPh, nor is an OP tank) and to H1.461 (no OBA while Stunned/Shocked or Recalled, nor in Motion in the
 * PFPh).
 */

const testDraw: RuleModule = {
  id: 'test.obaDraw',
  install(r) {
    // An IFT result on a vehicle's CE crew (D5.31), and a Sniper's Stun of it (A14.3).
    r.action<Action & { vehicle: string; kind: 'MC' | 'K' | 'PTC' }>({
      type: 'test.ceHit',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        crewTakesResult(ctx, a.vehicle, (a.kind === 'K' ? { kind: 'K', n: 1 } : a.kind === 'PTC' ? { kind: 'PTC' } : { kind: 'MC', n: 0 }) as IftResult, 'test attack');
      },
    });
    r.action<Action & { vehicle: string }>({
      type: 'test.sniperStun',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        if (!opObserverTakesCeStun(ctx, a.vehicle, 'test Sniper')) ctx.emit('test.notTaken', {});
      },
    });
    r.event({ type: 'test.notTaken', apply() {} });
    // Two Battery Access draws in a row (C1.21), for a battery's second red chit.
    r.action<Action & { battery: string }>({
      type: 'test.obaDraw2',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        obaDraw(ctx, a.battery);
        obaDraw(ctx, a.battery);
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];

const RADIO = (nat: string): CounterDef => ({ id: `${nat}.Radio`, nationality: nat, kind: 'sw', type: 'Radio', fp: 0, range: 0, pp: 1, repair: 1, removeOnRepair6: true, contact: { steps: [{ n: 8 }] } }) as unknown as CounterDef;
const COUNTERS: Record<string, CounterDef> = {
  'ge.Radio': RADIO('ge'),
  'br.Radio': RADIO('br'),
  'br.cromiv': { ...BASE['ru.ShermanIII']!, id: 'br.cromiv', nationality: 'br', name: 'Cromwell IV' } as CounterDef,
  'br.cromivop': { ...BASE['ru.ShermanIII']!, id: 'br.cromivop', nationality: 'br', name: 'Cromwell IV OP', opExtraRadio: true } as CounterDef,
};

const bed = (opts: { batteries: ObaBatteryDef[]; pieces: PieceSpec[]; phase?: string; dice?: number[]; scenario?: Partial<ScenarioDef> }) =>
  makeEngine({
    pieces: opts.pieces,
    scenario: {
      date: '20 September 1944',
      month: 9,
      firstSide: 'ge',
      sides: [
        { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
        { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
      ],
      ssr: [{ module: 'oba', params: { batteries: opts.batteries } as unknown as Record<string, unknown>, text: '' }],
      ...opts.scenario,
    },
    modules: ASL,
    extra: [aslObaModule, testDraw],
    startPhase: opts.phase ?? 'PFPh',
    counters: COUNTERS,
    ...(opts.dice ? { dice: opts.dice } : {}),
    seed: 'opTank',
  });

const GE_150: ObaBatteryDef = { id: 'ge-150', side: 'ge', caliber: 150, radio: 'ge.Radio', opTank: true };
const opTank = (tags: Record<string, Scalar> = {}, battery: ObaBatteryDef = GE_150, extra: Partial<Parameters<typeof bed>[0]> = {}) =>
  bed({
    batteries: [battery],
    pieces: [
      { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yK5', tags: { vca: 0, ca: 0, ...tags } },
      { id: 'tkRadio', def: 'ge.Radio', side: 'ge', heldBy: 'tk' },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK8' },
    ],
    ...extra,
  });
const contactWhy = (engine: Engine, s: GameState, side = 'ge', battery = 'ge-150') => obaContactOptions(engine.env(s), side).find((o) => o.battery.id === battery)!.illegal;
const contact = (engine: Engine, s: GameState, battery = 'ge-150') => act(engine, s, { type: OBA_CONTACT_ACTION, battery } as unknown as Action).state;

describe('H1.461: the OP tank\'s inherent Observer uses its radio', () => {
  it('Observes while BU (C1.6 EXC); the tank is marked as having used the radio and may not move in the MPh; both are over next Player Turn', () => {
    // Contact DR 3+3; then the Battery Access draw.
    const { engine, state } = opTank({}, GE_150, { dice: [3, 3, 1, 1] });
    expect(currentObserver(engine.env(state), obaBattery(engine.env(state), 'ge-150')!)?.id).toBe('tk');
    expect(contactWhy(engine, state)).toBeNull();
    let s = contact(engine, state);
    expect(batteryState(engine.env(s), 'ge-150')).toMatchObject({ contact: true, observer: 'tk' });
    expect(s.pieces['tk']!.tags[OBA_USED]).toBe('1:ge:PFPh');
    expect(s.pieces['tk']!.tags['fire']).toBe('prep');
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(1);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'tk')).toBe(false);
    expect(engine.validate(s, { type: 'vmove.start', vehicle: 'tk', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/fired in the PFPh/);
    // A hidden or concealed OP tank takes no Prep Fire counter (C1.6): the Q&A to C1.6 still keeps it from moving.
    const unmarked = JSON.parse(JSON.stringify(s)) as GameState;
    delete unmarked.pieces['tk']!.tags['fire'];
    expect(engine.validate(unmarked, { type: 'vmove.start', vehicle: 'tk', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/OP tank may not move/);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['tk']!.tags[OBA_USED]).toBeUndefined();
    expect(s.pieces['tk']!.tags['fire']).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'tk')).toBe(true);
  });

  it('a PzKpfw IV OP Observes only for "150+" OBA (H1.462)', () => {
    const { engine, state } = opTank({}, { ...GE_150, caliber: 105 });
    expect(contactWhy(engine, state)).toMatch(/150\+/);
  });

  it('no OBA while Stunned or Recalled, nor in Motion in the PFPh (Q&A to H1.461)', () => {
    expect(contactWhy(opTank({ stun: 'fresh' }).engine, opTank({ stun: 'fresh' }).state)).toMatch(/Stunned/);
    expect(contactWhy(opTank({ recall: true }).engine, opTank({ recall: true }).state)).toMatch(/Recalled/);
    const moving = opTank({ motion: true });
    expect(contactWhy(moving.engine, moving.state)).toMatch(/Motion/);
    // In Motion in the DFPh it may.
    const dfph = opTank({ motion: true }, GE_150, { phase: 'DFPh', scenario: { firstSide: 'ru' } });
    expect(contactWhy(dfph.engine, dfph.state)).toBeNull();
  });

  it('a Stun +1 does not stop it, nor add to its Accuracy dr (H1.461)', () => {
    const { engine, state } = opTank({ stun: 'plus1' });
    expect(contactWhy(engine, state)).toBeNull();
    expect(opTankAccuracyDrm(engine.env(state), GE_150)).toBe(0);
  });

  it('+1 to the Accuracy dr while BU in a Cromwell OP (H1.4641, H1.464), none once CE; none in a German OP tank (H1.462)', () => {
    const BR: ObaBatteryDef = { id: 'br-88', side: 'ge', nationality: 'br', caliber: 88, radio: 'br.Radio', opTank: true };
    const crom = (ce: boolean) =>
      bed({
        batteries: [BR],
        pieces: [
          { id: 'cr', def: 'br.cromiv', side: 'ge', hex: 'yK5', tags: { vca: 0, ca: 0, ...(ce ? { ce: true } : {}) } },
          { id: 'crRadio', def: 'br.Radio', side: 'ge', heldBy: 'cr' },
          { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK8' },
        ],
      });
    expect(opTankAccuracyDrm(crom(false).engine.env(crom(false).state), BR)).toBe(1);
    expect(opTankAccuracyDrm(crom(true).engine.env(crom(true).state), BR)).toBe(0);
    const ge = opTank();
    expect(opTankAccuracyDrm(ge.engine.env(ge.state), GE_150)).toBe(0);
  });

  it('its radio breaks down on an Original 12 (C1.22)', () => {
    const { engine, state } = opTank({}, GE_150, { dice: [6, 6] });
    const s = contact(engine, state);
    expect(s.pieces['tkRadio']!.tags['malf']).toBe(true);
    expect(batteryState(engine.env(s), 'ge-150').contact).toBeUndefined();
  });

  it('the inherent Observer Repairs it in the RPh (A9.72): a dr of 1 repairs it, and next PFPh he calls the battery', () => {
    const malf = (dice: number[]) =>
      bed({
        batteries: [GE_150],
        phase: 'RPh',
        dice,
        pieces: [
          { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yK5', tags: { vca: 0, ca: 0 } },
          { id: 'tkRadio', def: 'ge.Radio', side: 'ge', heldBy: 'tk', tags: { malf: true } },
          { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK8' },
        ],
      });
    // The RPh's start rolls dice of its own first.
    const a = malf([1, 1, 1, 1, 1, 1]);
    expect(a.engine.legalActions(a.state, 'ge')).toContainEqual(expect.objectContaining({ type: OBA_OP_REPAIR_ACTION, vehicle: 'tk' }));
    const r = act(a.engine, a.state, { type: OBA_OP_REPAIR_ACTION, vehicle: 'tk' } as unknown as Action);
    let s = r.state;
    expect(s.pieces['tkRadio']!.loc).toEqual({ kind: 'held', by: 'tk' });
    expect(s.pieces['tkRadio']!.tags['malf']).toBeUndefined();
    expect(a.engine.legalActions(s, 'ge').some((x) => x.type === OBA_OP_REPAIR_ACTION)).toBe(false);
    for (let i = 0; i < 20 && s.phase === 'RPh'; i++) {
      const d = a.engine.currentDecision(s)!;
      const pick = a.engine.legalActions(s, d.owner).find((x) => x.type === 'endPhase')!;
      s = a.engine.submit(s, { ...pick, side: d.owner, decisionId: d.id } as Action).state;
    }
    expect(s.phase).toBe('PFPh');
    expect(contactWhy(a.engine, s)).toBeNull();
    // A dr of 6 eliminates it: the Observer can call no more Fire Missions, and the OP tank is Recalled (H1.461).
    const b = malf([6, 6, 6, 6, 6, 6]);
    const t = act(b.engine, b.state, { type: OBA_OP_REPAIR_ACTION, vehicle: 'tk' } as unknown as Action).state;
    expect(t.pieces['tkRadio']!.loc.kind).toBe('eliminated');
    expect(t.pieces['tk']!.tags['recall']).toBe(true);
  });

  it('is Recalled once its battery\'s Access is lost for good (H1.461), not when its MA is disabled', () => {
    // Two draws, both red: 2+4 is index 9 of the 8 black and 3 red chits.
    const { engine, state } = opTank({}, GE_150, { dice: [2, 4, 2, 4] });
    const s = act(engine, state, { type: 'test.obaDraw2', battery: 'ge-150' } as unknown as Action).state;
    expect(batteryState(engine.env(s), 'ge-150').lost).toBe(true);
    expect(s.pieces['tk']!.tags['recall']).toBe(true);
    expect(engine.env(state).query('vehicle.recallOnDisabled', { vehicle: 'tk' }, true)).toBe(false);
  });
});

describe('C1.6: a leader Observer who is a Passenger', () => {
  const GE_105: ObaBatteryDef = { id: 'ge-105', side: 'ge', caliber: 105, radio: 'ge.Radio' };
  const aboard = (vehicleDef: string, vtags: Record<string, Scalar>, ltags: Record<string, Scalar> = {}, dice?: number[]) =>
    bed({
      batteries: [GE_105],
      pieces: [
        { id: 'ht', def: vehicleDef, side: 'ge', hex: 'yK5', tags: { vca: 0, ...vtags } },
        { id: 'L91', def: 'ge.L91', side: 'ge', aboard: 'ht', tags: ltags },
        { id: 'radio', def: 'ge.Radio', side: 'ge', heldBy: 'L91' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK8' },
      ],
      ...(dice ? { dice } : {}),
    });

  it('in an armored halftrack he must be CE to spot (C1.6, D6.62)', () => {
    const bu = aboard('ge.spw2511', {});
    expect(contactWhy(bu.engine, bu.state, 'ge', 'ge-105')).toMatch(/CE to spot/);
    const ce = aboard('ge.spw2511', { ce: true });
    expect(contactWhy(ce.engine, ce.state, 'ge', 'ge-105')).toBeNull();
  });

  it('Buttoned Up he may not spot, but keeps a Contact he holds (C1.6; no loss of Contact by C1.22)', () => {
    const { engine, state } = aboard('ge.spw2511', {});
    const env = engine.env(state);
    expect(observerIllegal(env, obaBattery(env, 'ge-105')!, state.pieces['L91']!)).toMatch(/CE to spot/);
    expect(observerIllegal(env, obaBattery(env, 'ge-105')!, state.pieces['L91']!, true)).toBeNull();
  });

  it('a truck\'s Passenger has no such limit (C1.6)', () => {
    const tr = aboard('ge.opel', {});
    expect(contactWhy(tr.engine, tr.state, 'ge', 'ge-105')).toBeNull();
  });

  it('after a PFPh Contact his vehicle may not move him in the MPh (Q&A to C1.6); next Player Turn it moves', () => {
    const { engine, state } = aboard('ge.spw2511', { ce: true }, {}, [3, 3, 1, 1]);
    let s = contact(engine, state, 'ge-105');
    expect(batteryState(engine.env(s), 'ge-105')).toMatchObject({ contact: true, observer: 'L91' });
    s = playTo(engine, s, 'ge', 'MPh');
    const start = (st: GameState) => engine.validate(st, { type: 'vmove.start', vehicle: 'ht', side: 'ge', decisionId: engine.currentDecision(st)!.id } as never);
    expect(start(s)).toBeTruthy();
    // His Prep Fire counter passes to the vehicle (D.3); concealed, he would carry none (C1.6): the rule alone still holds it.
    expect(s.pieces['ht']!.tags['fire']).toBe('prep');
    const unmarked = JSON.parse(JSON.stringify(s)) as GameState;
    delete unmarked.pieces['L91']!.tags['fire'];
    delete unmarked.pieces['ht']!.tags['fire'];
    expect(start(unmarked)).toMatch(/may not move him/);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['L91']!.tags[OBA_USED]).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'ht')).toBe(true);
  });
});

describe('H1.461: the Observer leaves his OP tank as a x-0 leader, and re-enters it', () => {
  const env = (engine: Engine, s: GameState) => engine.env(s);
  const pass = (engine: Engine, s: GameState) => {
    let t = s;
    for (let i = 0; i < 6 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
    return t;
  };
  const mph = (tags: Record<string, Scalar> = {}) => opTank(tags, GE_150, { phase: 'MPh' });

  it('leaves in the MPh as an 8-0 (the German AFV crew Morale) with the radio left in the tank, which cannot Observe; re-enters next MPh and it Observes again', () => {
    const { engine, state } = mph();
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === OP_LEAVE_ACTION).map((a) => a['vehicle'])).toEqual(['tk']);
    let s = pass(engine, act(engine, state, { type: OP_LEAVE_ACTION, vehicle: 'tk' } as never).state);
    const leader = s.pieces['tk']!.tags[OP_OBS_OUT] as string;
    expect(s.pieces[leader]).toMatchObject({ defId: 'ge.L80', side: 'ge', loc: { kind: 'hex', hex: 'yK5' } });
    expect(s.pieces[leader]!.tags['moved']).toBe(true);
    expect(s.pieces[leader]!.tags['wounds']).toBeUndefined();
    expect(s.pieces['tkRadio']!.loc).toEqual({ kind: 'held', by: 'tk' });
    expect(observerIllegal(env(engine, s), GE_150, s.pieces['tk']!)).toMatch(/has left it/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === OP_ENTER_ACTION)).toBe(false);
    // Next German MPh: he re-enters; his counter goes out of play, no casualty, and the tank may Observe.
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces[leader]!.tags['moved']).toBeUndefined();
    expect(observerIllegal(env(engine, s), GE_150, s.pieces['tk']!)).toMatch(/has left it/);
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === OP_ENTER_ACTION).map((a) => [a['vehicle'], a['leader']])).toEqual([['tk', leader]]);
    s = pass(engine, act(engine, s, { type: OP_ENTER_ACTION, vehicle: 'tk', leader } as never).state);
    expect(s.pieces[leader]!.loc).toEqual({ kind: 'eliminated' });
    expect(s.pieces[leader]!.tags[OP_OBSERVER_OF]).toBe('tk');
    expect(s.pieces['tk']!.tags[OP_OBS_OUT]).toBeUndefined();
    expect(observerIllegal(env(engine, s), GE_150, s.pieces['tk']!)).toBeNull();
    // On into the next Player Turn: the tank moves.
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(3);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'tk')).toBe(true);
    // He may leave again: the same counter comes back.
    s = pass(engine, act(engine, s, { type: OP_LEAVE_ACTION, vehicle: 'tk' } as never).state);
    expect(s.pieces['tk']!.tags[OP_OBS_OUT]).toBe(leader);
    expect(s.pieces[leader]!.loc).toMatchObject({ kind: 'hex', hex: 'yK5' });
  });

  it('never from a tank that has fired or is in Motion (D5.41); only the same Observer re-enters', () => {
    const fired = mph({ fire: 'prep' });
    expect(fired.engine.validate(fired.state, { type: OP_LEAVE_ACTION, vehicle: 'tk', side: 'ge', decisionId: fired.engine.currentDecision(fired.state)!.id } as never)).toMatch(/fired/);
    const moving = mph({ motion: true });
    expect(moving.engine.validate(moving.state, { type: OP_LEAVE_ACTION, vehicle: 'tk', side: 'ge', decisionId: moving.engine.currentDecision(moving.state)!.id } as never)).toMatch(/Motion/);
    const other = bed({
      batteries: [GE_150],
      phase: 'MPh',
      pieces: [
        { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yK5', tags: { vca: 0, ca: 0, [OP_OBS_OUT]: 'obs' } },
        { id: 'tkRadio', def: 'ge.Radio', side: 'ge', heldBy: 'tk' },
        { id: 'obs', def: 'ge.L80', side: 'ge', hex: 'yK4' },
        { id: 'L81', def: 'ge.L81', side: 'ge', hex: 'yK5' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK8' },
      ],
    });
    const d = other.engine.currentDecision(other.state)!.id;
    expect(other.engine.validate(other.state, { type: OP_ENTER_ACTION, vehicle: 'tk', leader: 'L81', side: 'ge', decisionId: d } as never)).toMatch(/Only the Observer who left it/);
    expect(other.engine.validate(other.state, { type: OP_ENTER_ACTION, vehicle: 'tk', leader: 'obs', side: 'ge', decisionId: d } as never)).toMatch(/Location/);
  });

  it('once the Observer who left it is eliminated, the OP tank is Recalled (H1.461)', () => {
    const { engine, state } = bed({
      batteries: [GE_150],
      phase: 'MPh',
      pieces: [
        { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yK5', tags: { vca: 0, ca: 0, [OP_OBS_OUT]: 'obs' } },
        { id: 'tkRadio', def: 'ge.Radio', side: 'ge', heldBy: 'tk' },
        { id: 'obs', def: 'ge.L80', side: 'ge', hex: 'yK4' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK8' },
      ],
    });
    const gone = JSON.parse(JSON.stringify(state)) as GameState;
    gone.pieces['obs']!.loc = { kind: 'eliminated' };
    const s = act(engine, gone, { type: 'vmove.begin', vehicle: 'tk' } as never).state;
    expect(s.pieces['tk']!.tags['recall']).toBe(true);
    // While he lives it is not.
    expect(act(engine, state, { type: 'vmove.begin', vehicle: 'tk' } as never).state.pieces['tk']!.tags['recall']).toBeUndefined();
  });
});

describe('H1.461: a hit on the CE OP tank falls on its Observer', () => {
  it('a failed MC Stuns the Observer, not the crew: the tank Buttons Up and stays free to act; no OBA that Player Turn; a wounded leader if he leaves', () => {
    // MC DR 6+5 = 11 > 8.
    const { engine, state } = opTank({ ce: true }, GE_150, { dice: [6, 5] });
    let s = act(engine, state, { type: 'test.ceHit', vehicle: 'tk', kind: 'MC' } as never).state;
    expect(s.pieces['tk']!.tags['stun']).toBeUndefined();
    expect(s.pieces['tk']!.tags['ce']).toBeUndefined();
    expect(s.pieces['tk']!.tags[OP_OBS_STUN]).toBe(true);
    expect(s.pieces['tk']!.tags[OP_OBS_WOUNDED]).toBe(true);
    expect(contactWhy(engine, s)).toMatch(/Observer is Stunned/);
    // The tank itself moves in the MPh.
    s = playTo(engine, s, 'ge', 'MPh');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'tk')).toBe(true);
    // Next Player Turn his Stun is over (no +1 to his OBA dr), and if he leaves he is a wounded 8-0.
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['tk']!.tags[OP_OBS_STUN]).toBeUndefined();
    expect(contactWhy(engine, s)).toBeNull();
    expect(opTankAccuracyDrm(engine.env(s), GE_150)).toBe(0);
    s = playTo(engine, s, 'ge', 'MPh');
    s = act(engine, s, { type: OP_LEAVE_ACTION, vehicle: 'tk' } as never).state;
    const leader = s.pieces['tk']!.tags[OP_OBS_OUT] as string;
    expect(s.pieces[leader]).toMatchObject({ defId: 'ge.L80', tags: { wounds: 1 } });
  });

  it('a K result Stuns him too, never the STUN and Recall of the crew; a BU OP tank, or one he has left, takes the hit as any tank', () => {
    const k = opTank({ ce: true });
    let s = act(k.engine, k.state, { type: 'test.ceHit', vehicle: 'tk', kind: 'K' } as never).state;
    expect(s.pieces['tk']!.tags).toMatchObject({ [OP_OBS_STUN]: true });
    expect(s.pieces['tk']!.tags['recall']).toBeUndefined();
    expect(s.pieces['tk']!.tags['stun']).toBeUndefined();
    // He has left it: the CE crew takes the K (STUN, Recall).
    const out = opTank({ ce: true, [OP_OBS_OUT]: 'gone' });
    s = act(out.engine, out.state, { type: 'test.ceHit', vehicle: 'tk', kind: 'K' } as never).state;
    expect(s.pieces['tk']!.tags).toMatchObject({ stun: 'fresh', recall: true });
    // The Sniper's Stun of a CE crew: the Observer's while CE (A14.3), not while BU.
    const sn = opTank({ ce: true });
    s = act(sn.engine, sn.state, { type: 'test.sniperStun', vehicle: 'tk' } as never).state;
    expect(s.pieces['tk']!.tags[OP_OBS_STUN]).toBe(true);
    const bu = opTank();
    const r = act(bu.engine, bu.state, { type: 'test.sniperStun', vehicle: 'tk' } as never);
    expect(r.events.some((e) => e.type === 'test.notTaken')).toBe(true);
  });
});

describe('H1.464: the Cromwell OP\'s extra radio leaves with its Observer, and only he uses it', () => {
  const BR: ObaBatteryDef = { id: 'br-88', side: 'ge', nationality: 'br', caliber: 88, radio: 'br.Radio', opTank: true };
  const pass = (engine: Engine, s: GameState) => {
    let t = s;
    for (let i = 0; i < 6 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
    return t;
  };
  const crom = (dice?: number[]) =>
    bed({
      batteries: [BR],
      phase: 'MPh',
      ...(dice ? { dice } : {}),
      pieces: [
        { id: 'cr', def: 'br.cromivop', side: 'ge', hex: 'yK5', tags: { vca: 0, ca: 0 } },
        { id: 'crRadio', def: 'br.Radio', side: 'ge', heldBy: 'cr' },
        { id: 'L81', def: 'ge.L81', side: 'ge', hex: 'yK4' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK8' },
      ],
    });

  it('he leaves with it, calls the battery on it next PFPh, and takes it back in when he re-enters; the same counter comes out again', () => {
    // The Contact DR 2+2, then the Battery Access draw.
    const { engine, state } = crom([2, 2, 1, 1, 1, 1, 1, 1]);
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === OP_LEAVE_ACTION).map((a) => a['radio'] ?? false)).toEqual([false, true]);
    let s = pass(engine, act(engine, state, { type: OP_LEAVE_ACTION, vehicle: 'cr', radio: true } as never).state);
    const leader = s.pieces['cr']!.tags[OP_OBS_OUT] as string;
    const extra = Object.values(s.pieces).find((p) => p.tags[OP_EXTRA_RADIO] === 'cr')!;
    expect(extra).toMatchObject({ defId: 'br.Radio', loc: { kind: 'held', by: leader } });
    expect(s.pieces['crRadio']!.loc).toEqual({ kind: 'held', by: 'cr' });
    expect(radioOf(engine.env(s), BR)?.id).toBe(extra.id);
    expect(currentObserver(engine.env(s), BR)?.id).toBe(leader);
    // Only he may use it.
    const passed = JSON.parse(JSON.stringify(s)) as GameState;
    passed.pieces[extra.id]!.loc = { kind: 'held', by: 'L81' };
    expect(observerIllegal(engine.env(passed), BR, passed.pieces['L81']!)).toMatch(/Only the Observer who left the OP tank with it/);
    // Next German PFPh: he calls the battery from outside the tank.
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.turn).toBe(2);
    expect(contactWhy(engine, s, 'ge', 'br-88')).toBeNull();
    s = contact(engine, s, 'br-88');
    expect(s.pieces[leader]!.tags[OBA_USED]).toBe('2:ge:PFPh');
    expect(s.pieces['cr']!.tags[OBA_USED]).toBeUndefined();
    // That Player Turn's MPh he re-enters with it: it goes back into the tank, whose own radio serves again.
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    s = pass(engine, act(engine, s, { type: OP_ENTER_ACTION, vehicle: 'cr', leader } as never).state);
    expect(s.pieces[extra.id]!.loc).toEqual({ kind: 'eliminated' });
    expect(radioOf(engine.env(s), BR)?.id).toBe('crRadio');
    expect(observerIllegal(engine.env(s), BR, s.pieces['cr']!)).toBeNull();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(3);
    s = pass(engine, act(engine, s, { type: OP_LEAVE_ACTION, vehicle: 'cr', radio: true } as never).state);
    expect(s.pieces[extra.id]!.loc).toEqual({ kind: 'held', by: leader });
  });

  it('a PzKpfw IV OP has no extra radio (H1.462)', () => {
    const { engine, state } = opTank({}, GE_150, { phase: 'MPh' });
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === OP_LEAVE_ACTION).map((a) => a['radio'] ?? false)).toEqual([false]);
    expect(engine.validate(state, { type: OP_LEAVE_ACTION, vehicle: 'tk', radio: true, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never)).toMatch(/extra radio/);
  });
});
