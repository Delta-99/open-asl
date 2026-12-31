import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { armoredCupolaDef, vehicleMgDefs, type CounterDef, type VehicleDef } from '../../../packages/rules/src';
import { COUNTERS, RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { laneChoices } from '../src/game/mgRules';
import { crewOf, statusOf, vehicleSheet } from '../src/board/StackPeek';
import { hdChits, vehicleSetupRefusals } from '../src/game/hdUi';
import { DIG_IN_MODULE, digInModule } from '../../../packages/rules/src/sk3/digIn';

/*
 * A vehicle's stack card in states the counter does not print (full ASL): an Abandoned vehicle has no crew (D5.41); a
 * Temporary HS crew halves the MP (A21.22); an Armored Cupola never moves, has no CE status and is not a Dug-In AFV
 * (D9.5, D9.51, D9.52, D9.53).
 */
const CUPOLA = armoredCupolaDef({ side: 'ge', count: 1, turretOf: 'ge.pzivf2', af: { front: 8, side: 8, rear: 8 }, crew: 'ge.228c' }, COUNTERS as Record<string, CounterDef>)!;
const bed = () =>
  makeEngine({
    scenario: RU_VS_GE,
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    counters: { [CUPOLA.id]: CUPOLA },
    startPhase: 'PFPh',
    pieces: [
      { id: 'spw', def: 'ge.spw2511', side: 'ge', hex: 'yM5', tags: { vca: 0, abandoned: true } },
      { id: 'cap', def: 'ge.spw2511', side: 'ru', hex: 'yM7', tags: { vca: 0, tempCrew: 'hs:ru.237', capturedFrom: 'ge' } },
      { id: 'cu', def: CUPOLA.id, side: 'ge', hex: 'yM9', tags: { vca: 0, ca: 0, dugIn: true } },
    ],
  });
const row = (rows: [string, string][], name: string) => rows.find(([k]) => k === name)?.[1] ?? '';

describe('vehicle cards', () => {
  it('an Abandoned vehicle shows no BU/CE pill and no crew Morale or CE DRM', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    const p = state.pieces['spw']!;
    expect(crewOf(p)).toBeNull();
    const rows = vehicleSheet(env, p, env.statics.counters[p.defId] as VehicleDef);
    expect(row(rows, 'Crew')).toBe('none: Abandoned (D5.41)');
  });

  it('a Temporary HS crew: the Move row gives the halved MP', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    const p = state.pieces['cap']!;
    const d = env.statics.counters[p.defId] as VehicleDef;
    expect(row(vehicleSheet(env, p, d), 'Move')).toMatch(new RegExp(`^${Math.floor(d.mp / 2)} MP \\(printed ${d.mp}, halved`));
  });

  it('an Armored Cupola: never moves, no CE DRM, and no "dug in" line', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    const p = state.pieces['cu']!;
    const rows = vehicleSheet(env, p, CUPOLA);
    expect(row(rows, 'Move')).toMatch(/never moves.*D9\.52/);
    expect(row(rows, 'Crew')).not.toMatch(/CE/);
    expect(statusOf(env, p).map((s) => s.label)).not.toContain('dug in');
  });
});

describe('the Armored Cupola in the setup wheel (ASLRB D9.5, D9.52, D9.53)', () => {
  it('its hull facing and the side\'s dig-in rule are greyed with the reason; a tank of the side keeps both; no Vehicle Crest is drawn', () => {
    const ssr = [{ module: DIG_IN_MODULE, rule: 'SSR 4', params: { side: 'ge', thDrm: 1, rule: 'SSR 4' } }];
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, ssr } as never,
      extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, digInModule],
      counters: { [CUPOLA.id]: CUPOLA },
      startPhase: 'PFPh',
      pieces: [
        { id: 'cu', def: CUPOLA.id, side: 'ge', hex: 'yM9', tags: { vca: 0, ca: 0, dugIn: true } },
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM7', tags: { vca: 0, ca: 0 } },
      ],
    });
    const env = engine.env(state);
    const cu = vehicleSetupRefusals(env, state.pieces['cu']!, 'yM9');
    expect(cu.face).toMatch(/no hull to face.*D9\.52/);
    expect(cu.digIn).toMatch(/never Hull Down.*D9\.5, D9\.53/);
    expect(vehicleSetupRefusals(env, state.pieces['pz']!, 'yM7')).toEqual({ face: null, digIn: null });
    expect(hdChits(env, state.pieces['cu']!).map((c) => c.marker)).not.toContain('Vcrest');
  });
});

describe('the Armored Cupola\'s CMG on the fire wheel (ASLRB D9.51; Q&A A9.22 & D9.5)', () => {
  it('offers a Fire Lane box for its CMG in Defensive First Fire at a moving unit', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...RU_VS_GE, firstSide: 'ru' } as never,
      extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      counters: { [CUPOLA.id]: CUPOLA, ...Object.fromEntries(vehicleMgDefs(CUPOLA).map((m) => [m.id, m])) },
      startPhase: 'MPh',
      pieces: [
        { id: 'c', def: CUPOLA.id, side: 'ge', hex: 'uK5', tags: { vca: 0, ca: 3, dugIn: true } },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uK9' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
    const choices = laneChoices(engine.env(s), { units: [], sw: ['c.cmg'], target: 'uK8' }, 'first', 'ge', (id) => id);
    expect(choices).toEqual([expect.objectContaining({ mg: 'c.cmg', disabled: false })]);
  });
});
