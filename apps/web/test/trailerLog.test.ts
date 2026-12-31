import { describe, expect, it } from 'vitest';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '@asl/rules';
import { act, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';
import { statusOf, vehicleSheet } from '../src/board/StackPeek';
import { shotOptions, trailerShotOptions } from '../src/game/ordnance';

/*
 * The log of a trailer disconnection (British Vehicle Note 38): a Churchill Crocodile becomes a Churchill VII. Its own headline
 * line leads, so the counter changes do not read as part of the line before; the CMG carried over is not "CMG becomes CMG".
 * And a Carrier A's card under its AA counter (British Vehicle Note 64).
 */
const VII: VehicleDef = {
  id: 'br.churvii', nationality: 'br', name: 'Churchill VII', kind: 'vehicle', tracked: true, mp: 8, groundPressure: 'normal',
  af: { hull: { front: 14, side: 11, rear: 11 }, turret: { front: 14, side: 11, rear: 11 } }, turret: 'T', targetSize: 'large',
  ma: { type: 'AT', caliber: 75, rof: 1, ammo: { he: true, ap: true } }, mg: { bmg: 2, cmg: 4 }, cs: 7, ceDrm: 2, crewMorale: 8, cvp: 0,
} as VehicleDef;
const CROC: VehicleDef = { ...VII, id: 'br.churcroc', name: 'Churchill Crocodile', mp: 7, mg: { cmg: 4 }, ft: { mount: 'B', fp: 36, range: 2, x: 12 }, trailerAf: 6, trailerOff: { defId: 'br.churvii', disabled: ['BMG'] } };
const counters: Record<string, CounterDef> = Object.fromEntries([VII, CROC, ...vehicleMgDefs(VII), ...vehicleMgDefs(CROC)].map((d) => [d.id, d as CounterDef]));
const SIDES = { firstSide: 'br', sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

describe('trailer disconnection log (British Vehicle Note 38)', () => {
  it('heads its lines with the disconnection and leaves out the CMG carried over', () => {
    const { engine, state } = makeEngine({
      pieces: [{ id: 'c', def: 'br.churcroc', side: 'br', hex: 'yM5', tags: { vca: 0, ca: 0, tca: 0 } }, { id: 'x', def: 'ge.467', side: 'ge', hex: 'yA1' }],
      scenario: SIDES as never,
      modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      counters,
      startPhase: 'MPh',
    });
    const r = act(engine, state, { type: 'trailer.disconnect', vehicle: 'c' });
    const lines = describeEvents(engine.env(r.state), r.events as never).map((l) => l.text);
    expect(lines[0]).toMatch(/^British Churchill .* disconnects its trailer: the Churchill Crocodile becomes a Churchill VII \(British Vehicle Note 38\)/);
    expect(lines.join('\n')).not.toMatch(/CMG becomes/);
    // The card cites the rule its BMG Disabled counter comes from.
    const card = statusOf(engine.env(r.state), r.state.pieces['c']!).map((x) => x.label);
    expect(card.filter((l) => /disabled/i.test(l))).toEqual(['BMG disabled (British Vehicle Note 38)']);
  });
});

describe('a Carrier A under its AA counter on the stack card (British Vehicle Note 64)', () => {
  it('lists its MA and MG as the 2 FP AAMG with no ROF, not the BMG', () => {
    const CARRIER_A = {
      id: 'br.carra', nationality: 'br', name: 'Carrier A', kind: 'vehicle', tracked: true, pp: 4, tow: 10, mp: 16, groundPressure: 'low', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } },
      turret: 'NT', targetSize: 'verySmall', mg: { bmg: 2 }, maMg: { mg: 'bmg', rof: 1 }, cs: 3, alwaysCe: true, vehicleClass: 'APC', openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0, note: '64',
    } as unknown as VehicleDef;
    const cs: Record<string, CounterDef> = Object.fromEntries([CARRIER_A, ...vehicleMgDefs(CARRIER_A)].map((d) => [d.id, d as CounterDef]));
    const { engine, state } = makeEngine({ pieces: [{ id: 'c', def: 'br.carra', side: 'br', hex: 'yM5', tags: { vca: 0, ce: true, aamgRemounted: true } }], scenario: SIDES as never, modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules], counters: cs, startPhase: 'PFPh' });
    const rows = Object.fromEntries(vehicleSheet(engine.env(state), state.pieces['c']!, CARRIER_A));
    expect(Object.values(rows).join(' | ')).not.toMatch(/BMG/);
    expect(Object.values(rows).join(' | ')).toMatch(/AAMG 2/);
    expect(Object.values(rows).join(' | ')).not.toMatch(/ROF 1/);
  });
});

describe('a trailer as a To Hit target (ASLRB C10.41)', () => {
  const GE_FIRST = { firstSide: 'ge', ruleset: 'full-asl', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'br', name: 'British', nationality: 'br', elr: 3 }] };
  const bed = (dice: number[], crocTags: Record<string, unknown> = {}) =>
    makeEngine({
      board: 'u',
      pieces: [
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK5' },
        { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
        { id: 'k', def: 'br.churcroc', side: 'br', hex: 'uK8', tags: { vca: 0, ca: 0, tca: 0, ...crocTags } },
      ],
      scenario: GE_FIRST as never,
      modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      counters,
      startPhase: 'PFPh',
      dice,
    });

  it('each Vehicle shot of the Gun has an "at the trailer" twin while a towing vehicle is in sight; none once the trailer is destroyed', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    const opts = trailerShotOptions(env, 'at', shotOptions(env, 'at', 'prep'));
    const twins = opts.filter((o) => o.trailer);
    expect(twins.length).toBeGreaterThan(0);
    expect(twins.every((o) => o.type === 'VTT' && /at the trailer/.test(o.label) && /ASLRB C10.41/.test(o.hint))).toBe(true);
    const gone = bed([], { trailerImmobilized: 'destroyed' });
    const env2 = gone.engine.env(gone.state);
    expect(trailerShotOptions(env2, 'at', shotOptions(env2, 'at', 'prep')).filter((o) => o.trailer)).toEqual([]);
  });

  it('logs a trailer hit with its To Kill and result, and a miss by one whose dr is not 1', () => {
    const { engine, state } = bed([]);
    const ev = (seq: number, payload: Record<string, unknown>) => ({ seq, type: 'asl.trailer.hit', payload: { weapon: 'at', vehicle: 'k', af: 6, ch: false, ...payload } });
    const lines = describeEvents(engine.env(state), [ev(1, { how: 'rear', finalTk: 8, dr: [4, 4], result: 'immobilized' }), ev(2, { how: 'missByOne', dr1: 4, finalTk: null, dr: null, result: 'missed' })] as never).map((l) => l.text);
    expect(lines[0]).toMatch(/a rear hull hit on .* strikes its trailer: To Kill vs AF 6, Final TK 8, DR 4\+4: the trailer is immobilized; the vehicle stops until it disconnects it \(ASLRB C10.41\)/);
    expect(lines[1]).toMatch(/missed by one, dr 4: .*trailer is not hit/);
  });

  it('a shot aimed at the trailer says so on its line, a miss included', () => {
    const { engine, state } = bed([]);
    const shot = { weapon: 'at', firer: 'c', from: 'uK5', mode: 'prep', target: 'uK8', targetType: 'VTT', ammo: 'AP', range: 3, th: 10, red: false, dr: [6, 5], drm: 3, outcome: 'miss', intensive: false, caChange: 0, targets: [] };
    const [aimed] = describeEvents(engine.env(state), [{ seq: 1, type: 'sk2.ordnance.shot', payload: { ...shot, trailer: true } }] as never).map((l) => l.text);
    expect(aimed).toMatch(/\(VTT, AP, at the trailer, range 3\).*miss/);
    const [plain] = describeEvents(engine.env(state), [{ seq: 1, type: 'sk2.ordnance.shot', payload: shot }] as never).map((l) => l.text);
    expect(plain).not.toMatch(/trailer/);
  });

  it('logs a FT or DC attack repeated at the AFV aboard a destroyed LVT4 (U.S. Vehicle Note 51)', () => {
    const { engine, state } = bed([]);
    const lines = describeEvents(engine.env(state), [{ seq: 1, type: 'asl.lvt4.cargoRepeat', payload: { lvt: 'k', afv: 'at', weapon: '', original: 0, drm: 2, final: 0, th: null, hit: true, nonOrdnance: true } }] as never).map((l) => l.text);
    expect(lines[0]).toMatch(/was destroyed with .* aboard: its attack is repeated against .*, Original DR \+2 \(U.S. Vehicle Note 51\)/);
  });
});
