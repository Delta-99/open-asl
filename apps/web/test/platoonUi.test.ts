import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type CounterDef, type VehicleDef } from '@asl/rules';
import { COUNTERS, act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { platoonEntries, platoonLinks, platoonNotes, platoonsField, radiolessStartHint, setupPlatoonEntries } from '../src/game/platoonUi';

/*
 * Platoons and the radioless AFV in the interface (ASLRB D14.1, D14.2, D14.23): the AFV wheel's form and leave entries, the
 * lone radioless AFV's start hint, the stack card's lines, the map links and the setup toggles. Russian tanks on board u
 * in September 1942, a German squad far away.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const T34 = COUNTERS['ru.T34M41'] as VehicleDef;
const T34R: VehicleDef = { ...T34, id: 'ru.T34R', name: 'T-34 M41', radioless: true, radiolessNote: true, radioFrom: { year: 1943 } };
const KV: VehicleDef = { ...T34, id: 'ru.KV', name: 'KV-1 M41', redMp: false, stallOn11: false };
const counters: Record<string, CounterDef> = { [T34R.id]: T34R, [KV.id]: KV };
const SCN = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [], date: '20 September 1942', month: 9 };
const tank = (id: string, hex: string, def = 'ru.T34R'): PieceSpec => ({ id, def, side: 'ru', hex, tags: { vca: 0, ca: 0 } as PieceSpec['tags'] });
const bed = (pieces: PieceSpec[], phase = 'MPh') => makeEngine({ board: 'u', scenario: SCN as never, modules: ASL, counters, startPhase: phase, pieces: [...pieces, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK10' }] });
type Bed = ReturnType<typeof bed>;
const check = (g: Bed, s: GameState) => (a: Omit<Action, 'decisionId' | 'side'>) => g.engine.validate(s, { ...a, side: 'ru', decisionId: g.engine.currentDecision(s)!.id } as Action);

describe('platoon wheel entries (ASLRB D14.2, D14.23)', () => {
  it('a radioless T-34 beside a KV offers "Form platoon with KV-1 M41"; once formed its card names the platoon, the map links them, and it offers "Leave platoon (NTC)"', () => {
    const g = bed([tank('a', 'uB2'), tank('b', 'uB3', 'ru.KV')]);
    const env = g.engine.env(g.state);
    // Alone and radioless: the start hint names the NTC and the crew's morale.
    expect(radiolessStartHint(env, g.state.pieces['a']!)).toMatch(/NTC \(morale \d+\).*D14\.23/);
    expect(radiolessStartHint(env, g.state.pieces['b']!)).toBeNull();
    expect(platoonNotes(env, g.state.pieces['a']!)).toEqual(['Radioless until 1943 (ASLRB D14.1)']);
    expect(platoonNotes(env, g.state.pieces['b']!)).toEqual([]);
    const [form] = platoonEntries(env, g.state.pieces['a']!, 'ru', check(g, g.state));
    expect(form).toMatchObject({ label: 'Form platoon with KV-1 M41', disabled: null, action: { type: 'platoon.form', members: ['a', 'b'] } });
    const s = act(g.engine, g.state, form!.action).state;
    const env2 = g.engine.env(s);
    expect(platoonNotes(env2, s.pieces['a']!)).toEqual(['Radioless until 1943 (ASLRB D14.1)', 'Platoon P1 with KV-1 M41 (ASLRB D14.2)']);
    expect(platoonLinks(env2)).toEqual([{ a: 'uB2', b: 'uB3' }]);
    // In a platoon it needs no NTC of its own.
    expect(radiolessStartHint(env2, s.pieces['a']!)).toBeNull();
    const [leave] = platoonEntries(env2, s.pieces['a']!, 'ru', check(g, s));
    expect(leave).toMatchObject({ label: 'Leave platoon (NTC)', disabled: null, action: { type: 'platoon.leave', vehicle: 'a' } });
    const [leaveKv] = platoonEntries(env2, s.pieces['b']!, 'ru', check(g, s));
    expect(leaveKv!.label).toBe('Leave platoon');
    // Left: alone again, the T-34's platoon is gone and the start hint is back.
    const s2 = act(g.engine, s, leave!.action).state;
    expect(platoonLinks(g.engine.env(s2))).toEqual([]);
    expect(radiolessStartHint(g.engine.env(s2), s2.pieces['a']!)).toMatch(/NTC/);
  });

  it('greyed with the reason for an AFV too far away; nothing outside the MPh or for a lone AFV', () => {
    const g = bed([tank('a', 'uB2'), tank('b', 'uB6', 'ru.KV')]);
    const env = g.engine.env(g.state);
    const [e] = platoonEntries(env, g.state.pieces['a']!, 'ru', check(g, g.state));
    expect(e).toMatchObject({ label: 'Form platoon', disabled: expect.stringMatching(/D14\.21/) });
    expect(e!.hint).toBe(e!.disabled);
    const pf = bed([tank('a', 'uB2'), tank('b', 'uB3', 'ru.KV')], 'PFPh');
    expect(platoonEntries(pf.engine.env(pf.state), pf.state.pieces['a']!, 'ru', check(pf, pf.state))).toEqual([]);
    const lone = bed([tank('a', 'uB2')]);
    expect(platoonEntries(lone.engine.env(lone.state), lone.state.pieces['a']!, 'ru', check(lone, lone.state))).toEqual([]);
  });
});

describe('platoon setup toggles (ASLRB D14.2)', () => {
  it('two AFV placed side by side toggle into a platoon and out; one placed far off gets no toggle; the field drops an unplaced member', () => {
    const g = bed([tank('a', 'uB2'), tank('b', 'uB3', 'ru.KV'), tank('c', 'uB3', 'ru.KV')], 'setup');
    const env = g.engine.env(g.state);
    const todo = ['a', 'b', 'c'].map((id) => g.state.pieces[id]!);
    const pending = { a: 'uC2', b: 'uC3', c: 'uH8' };
    const es = setupPlatoonEntries(env, 'ru', 'uC2', todo, pending, []);
    expect(es.map((e) => e.label)).toEqual(['Platoon: T-34 M41 with KV-1 M41 B']);
    expect(es[0]!.disabled).toBeUndefined();
    expect(es[0]!.next).toEqual([['a', 'b']]);
    const on = setupPlatoonEntries(env, 'ru', 'uC2', todo, pending, es[0]!.next);
    expect(on[0]).toMatchObject({ active: true, label: 'T-34 M41 is in a platoon with KV-1 M41 B: take KV-1 M41 B out', next: [] });
    expect(platoonsField([['a', 'b']], { a: 'uC2' })).toEqual([]);
    expect(platoonsField([['a', 'b']], pending)).toEqual([['a', 'b']]);
  });

  it('a lone T-34 with no partner names the nearest AFV on the map, never a reinforcement still offboard', () => {
    const g = bed([tank('a', 'uB2', 'ru.KV'), tank('b', 'uH8', 'ru.KV')]);
    const off = { id: 'r', defId: 'ru.KV', side: 'ru', loc: { kind: 'offboard' as const, edge: 'W' }, tags: { entryTurn: 3 } };
    const s = { ...g.state, pieces: { r: off, ...g.state.pieces } } as GameState;
    const [form] = platoonEntries(g.engine.env(s), s.pieces['a']!, 'ru', check(g, s));
    expect(form!.disabled).toMatch(/^Not with KV-1 M41/);
    expect(form!.disabled).not.toMatch(/not due to enter/);
    expect(form!.action).toMatchObject({ members: ['a', 'b'] });
  });

  it('with every other AFV on the map in a platoon, the reason says so and names no reinforcement still offboard', () => {
    const g = bed([tank('a', 'uB2', 'ru.KV'), tank('b', 'uH8', 'ru.KV'), tank('c', 'uH9', 'ru.KV')]);
    const off = { id: 'r', defId: 'ru.KV', side: 'ru', loc: { kind: 'offboard' as const, edge: 'W' }, tags: { entryTurn: 3 } };
    const s = { ...g.state, pieces: { r: off, ...g.state.pieces }, ext: { ...g.state.ext, 'asl.platoons': { next: 2, list: { P1: { id: 'P1', side: 'ru', members: ['b', 'c'] } } } } } as GameState;
    const [form] = platoonEntries(g.engine.env(s), s.pieces['a']!, 'ru', check(g, s));
    expect(form!.disabled).toMatch(/^Every other AFV of yours on the map is already in a platoon/);
  });
});
