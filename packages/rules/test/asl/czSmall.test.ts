import { describe, expect, it } from 'vitest';
import type { Action, Ctx, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, czAt, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/** Test-only: emit an event inside an action, as the rule that owns it would. */
const testEmit: RuleModule = {
  id: 'test.czEmit',
  install(r) {
    r.action<Action & { ev: string; payload: unknown }>({
      type: 'test.czEmit',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        ctx.emit(a.ev, a.payload);
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testEmit];
const sides = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const cz = (id: string, hex: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ru', hex });
const bed = (pieces: PieceSpec[], phase = 'MPh') => makeEngine({ board: 'z', scenario: sides, modules: ASL, startPhase: phase, pieces, counters: { [CZ_DEF_ID]: CZ_DEF } });
const events = (t: { events: unknown[] }, type: string) => (t.events as LoggedEvent[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('a Dummy stack "Moves as" a real one (A12.11) and its MF stay its own (A12.16)', () => {
  it('claiming a leader gives it 6 MF; the German view of the move holds no allowance, only MF spent', () => {
    const { engine, state } = bed([cz('d1', 'zK5'), cz('d2', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zA1' }]);
    const t = act(engine, state, { type: 'move.start', units: ['d1', 'd2'], czLeader: true } as never);
    const ms = t.state.ext['sk1.move'] as { allowance: Record<string, number> };
    expect(ms.allowance).toEqual({ d1: 6, d2: 6 });
    expect((redactState(engine, t.state, 'ge').ext['sk1.move'] as { allowance: object }).allowance).toEqual({});
    expect((redactState(engine, t.state, 'ru').ext['sk1.move'] as { allowance: object }).allowance).toEqual({ d1: 6, d2: 6 });
  });
});

describe('A12.11 an unpossessed SW cannot retain a "?"', () => {
  it('a SW dropped by a concealed unit comes out from under its "?"', () => {
    const { engine, state } = bed([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }, cz('q1', 'zK5'), { id: 'w1', def: 'ru.LMG', side: 'ru', hex: 'zK5', tags: { concealed: true } }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zA1' }], 'PFPh');
    const s0 = { ...state, pieces: { ...state.pieces, w1: { ...state.pieces['w1']!, loc: { kind: 'held' as const, by: 'r1' } } } };
    const t = act(engine, s0, { type: 'test.czEmit', ev: 'piece.moved', payload: { id: 'w1', loc: { kind: 'hex', hex: 'zK5' } } } as never);
    expect(t.state.pieces['w1']!.tags['concealed']).toBeUndefined();
    expect(t.state.pieces['r1']!.tags['concealed']).toBe(true);
  });
});

describe('A12.141 the remaining activities', () => {
  it('a LLTC, an Entrenching attempt, a Kindling attempt and a Clearance DR cost the "?" in a Good Order enemy LOS within 16 hexes', () => {
    const cases: [string, Record<string, unknown>][] = [
      ['sk1.check', { unit: 'r1', kind: 'TC', reason: 'LLTC' }],
      ['asl.entrench.attempt', { unit: 'r1' }],
      ['asl.fire.kindle', { unit: 'r1' }],
      ['asl.clearance.dr', { units: ['r1'] }],
    ];
    for (const [ev, payload] of cases) {
      const { engine, state } = bed([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }, cz('q1', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK7' }], 'PFPh');
      const t = act(engine, state, { type: 'test.czEmit', ev, payload } as never);
      expect(t.state.pieces['r1']!.tags['concealed'], ev).toBeUndefined();
      expect(events(t, 'sk4.concealment.lost').length, ev).toBe(1);
      expect(czAt(engine.env(t.state), 'zK5', 'ru'), ev).toHaveLength(0);
    }
  });
});
