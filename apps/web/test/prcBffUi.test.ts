import { describe, expect, it } from 'vitest';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '@asl/rules';
import { act, makeEngine } from '../../../packages/rules/test/fixtures';
import { pfFirersHere, prcBffEntries } from '../src/game/prcFireUi';
import { stackIn } from '../src/board/StackPeek';
import { vehicleMgByEntries } from '../src/game/vehicleMgByUi';
import { abandonEntries } from '../src/game/towing';

/*
 * The moving vehicle's Passengers firing Bounding First Fire on the wheel (ASLRB D3.3, D6.65): a German truck in uQ5 with a
 * squad and an 8-1 leader aboard, a Russian squad in uQ7. The squad's fire alone and led by the leader are two entries.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };

describe('D3.3, D6.65: Bounding First Fire entries of a vehicle\'s Passengers', () => {
  it('the entry led by the Passenger leader names him, so no two entries read alike', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: SCENARIO as never,
      modules: ASL,
      startPhase: 'MPh',
      pieces: [
        { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
        { id: 'p1', def: 'ge.467', side: 'ge', aboard: 'tr' },
        { id: 'ldr', def: 'ge.L81', side: 'ge', aboard: 'tr' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      ],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'tr' }).state;
    while (engine.currentDecision(s)?.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    const labels = prcBffEntries(engine.env(s), 'uQ7').map((e) => e.label);
    expect(labels.length).toBeGreaterThan(1);
    expect(new Set(labels).size).toBe(labels.length);
    expect(labels.some((l) => /led by 8-1/.test(l))).toBe(true);
  });
});

describe('D6.1, C13.8: a Passenger\'s Panzerfaust on the wheel', () => {
  it('each Passenger is offered once; a Rider never (D6.22)', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: SCENARIO as never,
      modules: ASL,
      startPhase: 'PFPh',
      pieces: [
        { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { vca: 0, ce: true } },
        { id: 'p1', def: 'ge.467', side: 'ge', aboard: 'ht' },
        { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      ],
    });
    const env = engine.env(state);
    const here = stackIn(env, 'uQ5').map((e) => e.piece);
    expect(pfFirersHere(env, here, 'ge', true).map((p) => p.id).sort()).toEqual(['f', 'p1']);
    expect(pfFirersHere(env, here, 'ge', false).map((p) => p.id)).toEqual(['f']);
    const rider = { ...state, pieces: { ...state.pieces, p1: { ...state.pieces['p1']!, loc: { kind: 'aboard' as const, by: 'ht', as: 'rider' as const } } } };
    expect(pfFirersHere(engine.env(rider), stackIn(engine.env(rider), 'uQ5').map((e) => e.piece), 'ge', true).map((p) => p.id)).toEqual(['f']);
  });
});

describe('D3.3: the hints of the Bounding First Fire entries on the target hex', () => {
  it('the Passengers\' hint gives their FP as it stands, unhalved for an armored halftrack before it moves (D6.63); the AAMG entry fires at once', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: SCENARIO as never,
      modules: ASL,
      startPhase: 'MPh',
      pieces: [
        { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { vca: 0, ce: true } },
        { id: 'p1', def: 'ge.467', side: 'ge', aboard: 'ht' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' },
      ],
    });
    let s = act(engine, state, { type: 'vmove.begin', vehicle: 'ht' }).state;
    while (engine.currentDecision(s)?.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    const [e] = prcBffEntries(engine.env(s), 'uQ7');
    expect(e!.hint).toMatch(/at once as Bounding First Fire, 4 FP/);
    expect(e!.hint).not.toMatch(/halved|click/);
  });

  it('a Passenger\'s secondary AAMG entry on the hex clicked says it fires there, not "then click the target"', () => {
    const M3A1 = {
      id: 'am.m3a1', nationality: 'am', name: 'M3A1 ht', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 6, mp: 20, groundPressure: 'normal',
      af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 4, aamgSecondary: [2] }, maMg: { mg: 'aamg', rof: 2 }, cs: 5,
      openTopped: true, ceDrm: 2, crewMorale: 7, cvp: 0,
    } as unknown as VehicleDef;
    const counters = Object.fromEntries([M3A1, ...vehicleMgDefs(M3A1)].map((d) => [d.id, d as CounterDef]));
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as never, modules: ASL, counters, startPhase: 'MPh', pieces: [{ id: 'v', def: 'am.m3a1', side: 'ge', hex: 'uQ5', tags: { vca: 0, ce: true } }, { id: 'h', def: 'ge.247', side: 'ge', aboard: 'v' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }] });
    let s = act(engine, state, { type: 'vmove.begin', vehicle: 'v' }).state;
    while (engine.currentDecision(s)?.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    const [atHex] = vehicleMgByEntries(engine.env(s), s.pieces['v']!, 'bounding', true);
    expect(atHex!.disabled).toBeUndefined();
    expect(atHex!.hint).toMatch(/here at once as Bounding First Fire/);
    expect(atHex!.hint).not.toMatch(/click/);
    const pf = { ...state, phase: 'PFPh' } as typeof state;
    expect(vehicleMgByEntries(engine.env(pf), pf.pieces['v']!, 'prep')[0]!.hint).toMatch(/then click the target/);
  });
});

describe('D5.41, D6.1, D6.2: the Abandon entry\'s hint names who stays aboard', () => {
  it('Riders on a T-34 stay on it; a halftrack\'s Passengers stay aboard; with nobody aboard, no such clause', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: SCENARIO as never,
      modules: ASL,
      startPhase: 'MPh',
      pieces: [
        { id: 't', def: 'ru.T34M43', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
        { id: 'rd', def: 'ge.467', side: 'ge', aboard: 't' },
        { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ3', tags: { vca: 0, ce: true } },
        { id: 'p1', def: 'ge.467', side: 'ge', aboard: 'ht' },
        { id: 'e', def: 'ge.spw2511', side: 'ge', hex: 'uQ2', tags: { vca: 0, ce: true } },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' },
      ],
    });
    const s = { ...state, pieces: { ...state.pieces, rd: { ...state.pieces['rd']!, loc: { kind: 'aboard' as const, by: 't', as: 'rider' as const } } } };
    const env = engine.env(s);
    const hint = (id: string) => abandonEntries(env, s.pieces[id]!, () => null)[0]!.hint;
    expect(hint('t')).toMatch(/its Riders stay on it/);
    expect(hint('t')).not.toMatch(/Passengers/);
    expect(hint('ht')).toMatch(/its Passengers stay aboard/);
    expect(hint('e')).not.toMatch(/Passengers|Riders/);
  });
});
