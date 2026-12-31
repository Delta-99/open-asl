import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import { CAV_HORSE, aslCoreModules, oppIllegal, piecesModule, turnModule, type CounterDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine } from '../fixtures';

/*
 * ASLRB A7.25: "Any Good Order Infantry/Cavalry which ..." may be designated an Opportunity Firer in its PFPh: a mounted
 * Russian squad (A13.1) is designated as Infantry is.
 */
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const COUNTERS: Record<string, CounterDef> = { 'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef };

describe('ASLRB A7.25: Cavalry may be an Opportunity Firer', () => {
  it('a mounted squad is designated in its PFPh', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] } as never,
      modules: MODULES,
      counters: COUNTERS,
      startPhase: 'PFPh',
      pieces: [
        { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uB5' },
        { id: 's', def: 'ru.447', side: 'ru', hex: 'uB5', tags: { [CAV_HORSE]: 'h' } },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uZ10' },
      ],
    });
    expect(oppIllegal(engine.env(state), 'ru', 's')).toBeNull();
    const r = act(engine, state, { type: 'fire.opportunity', units: ['s'] });
    expect(r.state.pieces['s']!.tags['oppFirer']).toBeDefined();
  });
});
