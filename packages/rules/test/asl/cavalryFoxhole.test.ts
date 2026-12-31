import { describe, expect, it } from 'vitest';
import type { Action, RuleModule } from '@asl/engine';
import { CAV_HORSE, aslCoreModules, piecesModule, turnModule, type CounterDef, type FortPlacement, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo } from '../fixtures';

/* ASLRB B27.43: foxholes "slow down other vehicles and Cavalry as per the Movement Costs Chart": Cavalry 1 + COT MF. */
const forts: RuleModule = {
  id: 'test.forts',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${i + 1}`, side: a.fortSide })) });
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, forts];
const RU_FIRST: Partial<ScenarioDef> = { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = { 'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef };

describe('ASLRB B27.43: Cavalry entering a foxhole hex', () => {
  it('a mounted 4-4-7 pays 1 + COT MF (2 in Open Ground) for a foxhole hex, 1 without it; on foot it pays no extra; the next MPh it moves on', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: Object.fromEntries(['uQ4', 'uQ5', 'uQ6', 'uQ7'].map((h) => [h, { terrain: 'open' }])),
      scenario: RU_FIRST,
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      pieces: [
        { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ6' },
        { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ6', tags: { [CAV_HORSE]: 'h' } },
        { id: 'f', def: 'ru.447', side: 'ru', hex: 'uQ6' },
        { id: 'far', def: 'ge.467', side: 'ge', hex: 'uA1' },
      ],
    });
    const cost = (st: typeof state, unit: string, to: string) => engine.env(st).query('move.cost', { unit, from: 'uQ6', to, viaRoad: false }, 1);
    expect(cost(state, 's', 'uQ5')).toBe(1);
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'foxhole', hex: 'uQ5', hidden: false, capacity: 1 }] } as never).state;
    expect(cost(s, 's', 'uQ5')).toBe(2);
    expect(cost(s, 's', 'uQ7')).toBe(1);
    expect(cost(s, 'f', 'uQ5')).toBe(1);
    s = act(engine, s, { type: 'move.start', units: ['s'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ5' }).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    expect(s.pieces['s']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBe(2);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('s'))).toBe(true);
  });
});
