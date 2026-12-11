import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { concealmentModule, hiddenUnitsModule, panzerfaustModule, sk2CoreModules } from '../src';
import { sk3CoreModules } from '../src/sk3';
import { simpleDeclarations } from '../src/sk1/fire';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * A FT predesignates an AFV by naming it (SK4 4.2); a hidden vehicle is no Known unit (SK4 glossary KEU, S23-style hidden
 * units by special rule), so the firing side can never name it. The legal options and the validation of a declaration
 * depend only on what the firing side can see: a declaration naming a hidden vehicle's id is refused exactly as one naming
 * an id that exists nowhere, and the offered list is the same whether a vehicle hides there or not.
 */
const SSR = { module: 'hidden-units', params: { side: 'ru', rule: 'SSR 1' }, text: 'SSR 1' };
const hiddenT34: PieceSpec[] = [
  { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0, hip: true } },
  { id: 't34c', def: 'ru.T34M43.cmg', side: 'ru', heldBy: 't34', tags: { hip: true } },
];
const base: PieceSpec[] = [
  { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yM6' },
  { id: 'sq', def: 'ge.228c', side: 'ge', hex: 'yM7' },
  { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' },
];
const game = (hidden: boolean) =>
  makeEngine({
    scenario: { ...RU_VS_GE, firstSide: 'ge', ssr: [SSR] },
    extra: [...sk2CoreModules, ...sk3CoreModules, hiddenUnitsModule],
    terrain: { yM6: { terrain: 'woods' } } as never,
    pieces: [...base, ...(hidden ? hiddenT34 : [])],
    startPhase: 'PFPh',
    dice: [2, 1],
  });
const fireAt = (engine: Engine, state: GameState, vsVehicle: string) => {
  const d = engine.currentDecision(state)!;
  return engine.validate(state, { type: 'fire', side: d.owner, decisionId: d.id, decl: { units: [], sw: ['ft'], target: 'yM6', vsVehicle } } as Action);
};
const fireOptions = (engine: Engine, state: GameState) => JSON.stringify(engine.legalActions(state, 'ge').filter((a) => a.type === 'fire').map(({ decisionId: _d, ...a }) => a));

describe('a hidden vehicle cannot be named by a FT predesignation (SK4 4.2, glossary KEU)', () => {
  it('a modified client naming the hidden id is refused as one naming no piece', () => {
    const { engine, state } = game(true);
    const bogus = fireAt(engine, state, 'no-such-vehicle');
    expect(bogus).not.toBeNull();
    expect(fireAt(engine, state, 't34')).toBe(bogus);
    expect(engine.env(state).query('fire.illegal', { decl: { units: [], sw: ['ft'], target: 'yM6', vsVehicle: 't34' } as never, mode: 'prep', side: 'ge' }, null)).toBe(bogus);
  });

  it('the offered declarations are the same with or without the hidden vehicle', () => {
    const a = game(true);
    const b = game(false);
    expect(fireOptions(a.engine, a.state)).toBe(fireOptions(b.engine, b.state));
    expect(JSON.stringify(simpleDeclarations(a.engine.env(a.state), 'ge', ['yM6'], 'prep'))).not.toContain('t34');
  });

  it('once revealed it may be predesignated', () => {
    const { engine, state } = game(true);
    const seen = { ...state, pieces: { ...state.pieces, t34: { ...state.pieces['t34']!, tags: { vca: 0, ca: 0 } }, t34c: { ...state.pieces['t34c']!, tags: {} } } };
    expect(fireAt(engine, seen, 't34')).toBeNull();
    expect(JSON.stringify(simpleDeclarations(engine.env(seen), 'ge', ['yM6'], 'prep'))).toContain('"vsVehicle":"t34"');
  });
});

describe('no other declaration names a hidden enemy piece (SK4 4.3, 4.4.2, 3.2.4, 6.4)', () => {
  /** German PFPh (MPh for the DC), a German squad with a DC and a PF capability, a Gun; `hidden`: the T-34 hides in yM6. */
  const bed = (hidden: boolean, startPhase = 'PFPh') =>
    makeEngine({
      scenario: {
        ...RU_VS_GE,
        firstSide: 'ge',
        date: '10 October 1944',
        month: 10,
        ssr: [SSR],
        forces: [
          { id: 'ge', group: 'G', side: 'ge', units: [{ def: 'ge.467', count: 2 }], setup: { kind: 'area', description: '', hexes: [] } },
          { id: 'ru', group: 'R', side: 'ru', units: [{ def: 'ru.T34M43', count: 1 }], setup: { kind: 'area', description: '', hexes: [] } },
        ],
      } as never,
      extra: [...sk2CoreModules, ...sk3CoreModules, hiddenUnitsModule, panzerfaustModule],
      terrain: { yM6: { terrain: 'woods' } } as never,
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yM6' },
        ...(hidden ? hiddenT34 : []),
        { id: 'sq', def: 'ge.467', side: 'ge', hex: 'yM8' },
        { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'sq' },
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yM9' },
        { id: 'g75', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
      ],
      startPhase,
      dice: Array(20).fill(3),
    });
  const validate = (engine: Engine, state: GameState, a: Record<string, unknown>) => {
    const d = engine.currentDecision(state)!;
    return engine.validate(state, { ...a, side: d.owner, decisionId: d.id } as Action);
  };
  const strip = (engine: Engine, s: GameState) => JSON.stringify(engine.legalActions(s, 'ge').map(({ decisionId: _d, ...a }) => a));

  it('ordnance at the Vehicle Target Type: a hidden id or a hex holding only a hidden vehicle is refused as a bogus id or an empty hex', () => {
    const { engine, state } = bed(true);
    const shot = (targetUnit?: string) => ({ type: 'fire.ordnance', shot: { weapon: 'g75', target: 'yM6', targetType: 'VTT', ca: 0, ...(targetUnit ? { targetUnit } : {}) } });
    const bogus = validate(engine, state, shot('no-such-vehicle'));
    expect(bogus).not.toBeNull();
    expect(validate(engine, state, shot('t34'))).toBe(bogus);
    const twin = bed(false);
    expect(validate(engine, state, shot())).toBe(validate(twin.engine, twin.state, shot()));
  });

  it('a PF at the Vehicle Target Type: the same; a PF at a unit named in the hex: a hidden one refused as a bogus one', () => {
    const { engine, state } = bed(true);
    const pf = (targetType: string, targetUnit?: string) => ({ type: 'fire.pf', pf: { unit: 'sq', target: 'yM6', targetType, ...(targetUnit ? { targetUnit } : {}) } });
    const twin = bed(false);
    expect(validate(engine, state, pf('VTT', 't34'))).toBe(validate(engine, state, pf('VTT', 'no-such-vehicle')));
    expect(validate(engine, state, pf('VTT'))).toBe(validate(twin.engine, twin.state, pf('VTT')));
    expect(validate(engine, state, pf('ITT', 't34'))).toBe(validate(engine, state, pf('ITT', 'no-such-unit')));
  });

  it('every action offered in the PFPh is the same with or without the hidden vehicle', () => {
    const a = bed(true);
    const b = bed(false);
    expect(strip(a.engine, a.state)).toBe(strip(b.engine, b.state));
  });

  it('a DC placement predesignating a hidden AFV is refused as one naming no AFV', () => {
    const { engine, state } = bed(true, 'MPh');
    let s = act(engine, state, { type: 'move.start', units: ['sq'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'yM7' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    const place = (vehicle: string) => validate(engine, s, { type: 'move.placeDc', dc: 'dc', target: 'yM6', vehicle });
    const bogus = place('no-such-vehicle');
    expect(bogus).not.toBeNull();
    expect(place('t34')).toBe(bogus);
  });

  it('ordnance at the Infantry Target Type where only a vehicle is seen: a hidden squad beside it does not change the refusal', () => {
    const t34Seen: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0 } };
    const twin = (hiddenSquad: boolean) =>
      makeEngine({
        scenario: { ...RU_VS_GE, firstSide: 'ge', ssr: [SSR] },
        extra: [...sk2CoreModules, ...sk3CoreModules, hiddenUnitsModule],
        terrain: { yM6: { terrain: 'woods' } } as never,
        pieces: [t34Seen, ...(hiddenSquad ? [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'yM6', tags: { hip: true } }] : []), { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yM9' }, { id: 'g75', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } }],
        startPhase: 'PFPh',
      });
    const itt = { type: 'fire.ordnance', shot: { weapon: 'g75', target: 'yM6', targetType: 'ITT', ca: 0 } };
    const a = twin(true);
    const b = twin(false);
    expect(validate(b.engine, b.state, itt)).toMatch(/Only vehicles are in the target hex/);
    expect(validate(a.engine, a.state, itt)).toBe(validate(b.engine, b.state, itt));
  });

  it('a "?" beside the AFV is public: the Infantry Target Type stays open, as before (SK4 8.3.2)', () => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ge', ssr: [{ module: 'concealment', params: {}, text: 'SK4 8.3' }] } as never,
      extra: [...sk2CoreModules, ...sk3CoreModules, concealmentModule],
      terrain: { yM6: { terrain: 'woods' } } as never,
      pieces: [
        { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0 } },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yM6', tags: { concealed: true } },
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yM9' },
        { id: 'g75', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
      ],
      startPhase: 'PFPh',
    });
    expect(validate(engine, state, { type: 'fire.ordnance', shot: { weapon: 'g75', target: 'yM6', targetType: 'ITT', ca: 0 } }) ?? '').not.toMatch(/Only vehicles/);
  });
});
