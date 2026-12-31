import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, aslObaModule, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type CounterDef, type ObaBatteryDef } from '@asl/rules';
import { COUNTERS as BASE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { opEnterEntries, opLeaveEntries, opRadioHeld, opRadioRepairEntries } from '../src/game/opTankUi';

/*
 * The OP tank's radio repair on the vehicle's RPh wheel (ASLRB C1.22, H1.461: its inherent Observer uses the tank's radio "as
 * if it were a radio SW counter"): a German PzKpfw IV OP in yK5 whose radio has broken down.
 */
const RADIO = { id: 'ge.Radio', nationality: 'ge', kind: 'sw', type: 'Radio', fp: 0, range: 0, pp: 1, repair: 1, removeOnRepair6: true, contact: { steps: [{ n: 8 }] } } as unknown as CounterDef;
const BATTERY: ObaBatteryDef = { id: 'ge-150', side: 'ge', caliber: 150, radio: 'ge.Radio', opTank: true };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];

function bed(phase = 'RPh', counters: Record<string, CounterDef> = {}) {
  return makeEngine({
    scenario: {
      date: '20 September 1944',
      firstSide: 'ge',
      sides: [
        { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
        { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
      ],
      ssr: [{ module: 'oba', params: { batteries: [BATTERY] } as unknown as Record<string, unknown>, text: '' }],
    },
    modules: ASL,
    extra: [aslObaModule],
    counters: { 'ge.Radio': RADIO, ...counters },
    startPhase: phase,
    dice: Array(40).fill(1),
    pieces: [
      { id: 'tk', def: 'ge.pzivf2', side: 'ge', hex: 'yK5', tags: { vca: 0, ca: 0 } },
      { id: 'tkRadio', def: 'ge.Radio', side: 'ge', heldBy: 'tk', tags: { malf: true } },
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK8' },
    ],
  });
}
const check = (engine: Engine, s: GameState) => (a: object) => engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);

describe('H1.461: the OP tank\'s radio repair on the wheel', () => {
  it('is offered in the RPh, and taking it is the engine\'s repair by the inherent Observer', () => {
    const { engine, state } = bed();
    const entries = opRadioRepairEntries(engine.env(state), state.pieces['tk']!, true, check(engine, state));
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: { type: 'asl.oba.opRepair', vehicle: 'tk' } });
    expect(entries[0]!.label).toMatch(/repair the OP tank's radio/);
    expect(entries[0]!.disabled).toBeUndefined();
    // The crew's repair entries leave it out.
    expect(opRadioHeld(engine.env(state), state.pieces['tk']!, true)?.id).toBe('tkRadio');
    const r = act(engine, state, entries[0]!.action);
    expect(r.state.pieces['tkRadio']!.tags['malf']).toBeUndefined();
  });

  it('greyed with the reason outside the RPh', () => {
    const { engine, state } = bed('PFPh');
    const [e] = opRadioRepairEntries(engine.env(state), state.pieces['tk']!, true, check(engine, state));
    expect(e).toMatchObject({ disabled: true, hint: expect.stringMatching(/Rally Phase/) });
  });

  it('absent outside full ASL', () => {
    const { engine, state } = bed();
    expect(opRadioRepairEntries(engine.env(state), state.pieces['tk']!, false, check(engine, state))).toEqual([]);
  });
});

describe('H1.461: the OP tank\'s Observer leaves and re-enters on the wheel', () => {
  it('the tank\'s MPh wheel offers his leaving; the leader\'s wheel then offers his re-entry, greyed until the next MPh', () => {
    const { engine, state } = bed('MPh');
    const [leave] = opLeaveEntries(engine.env(state), state.pieces['tk']!, true, check(engine, state));
    expect(leave).toMatchObject({ action: { type: 'oba.opLeave', vehicle: 'tk' } });
    expect(leave!.label).toMatch(/Observer leaves the tank/);
    expect(leave!.disabled).toBeUndefined();
    let s = act(engine, state, leave!.action).state;
    for (let i = 0; i < 6 && engine.currentDecision(s)?.owner === 'ru'; i++) s = act(engine, s, { type: 'defPass' }).state;
    expect(opLeaveEntries(engine.env(s), s.pieces['tk']!, true, check(engine, s))).toEqual([]);
    const leader = s.pieces[s.pieces['tk']!.tags['opObsOut'] as string]!;
    const [enter] = opEnterEntries(engine.env(s), leader, [s.pieces['tk']!], true, check(engine, s));
    expect(enter).toMatchObject({ disabled: true, hint: expect.stringMatching(/moved this MPh/), action: { type: 'oba.opEnter', vehicle: 'tk', leader: leader.id } });
    // Another leader is offered nothing.
    expect(opEnterEntries(engine.env(s), { ...leader, id: 'other' }, [s.pieces['tk']!], true, check(engine, s))).toEqual([]);
  });

  it('greyed with the reason once the tank has fired; absent outside full ASL', () => {
    const { engine, state } = bed('MPh');
    const fired = JSON.parse(JSON.stringify(state)) as GameState;
    fired.pieces['tk']!.tags['fire'] = 'prep';
    const [e] = opLeaveEntries(engine.env(fired), fired.pieces['tk']!, true, check(engine, fired));
    expect(e).toMatchObject({ disabled: true, hint: expect.stringMatching(/fired/) });
    expect(opLeaveEntries(engine.env(state), state.pieces['tk']!, false, check(engine, state))).toEqual([]);
  });

  it('a tank with an extra radio (the Sherman (U.K.)/Cromwell OP) offers leaving with it as a second entry (H1.464)', () => {
    expect(opLeaveEntries(bed('MPh').engine.env(bed('MPh').state), bed('MPh').state.pieces['tk']!, true, () => null)).toHaveLength(1);
    const { engine, state } = bed('MPh', { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, opExtraRadio: true } as CounterDef });
    const entries = opLeaveEntries(engine.env(state), state.pieces['tk']!, true, check(engine, state));
    expect(entries.map((e) => e.action)).toEqual([{ type: 'oba.opLeave', vehicle: 'tk' }, { type: 'oba.opLeave', vehicle: 'tk', radio: true }]);
    expect(entries[1]!.label).toMatch(/extra radio/);
    expect(entries[1]!.disabled).toBeUndefined();
  });
});
