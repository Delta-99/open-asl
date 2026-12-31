import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import type { CounterDef } from '../../src';
import { aslCoreModules, atmmUnitIllegal, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine } from '../fixtures';

/*
 * ASLRB C13.7: an ATMM is "the option of any unbroken and unpinned German Infantry unit against a vehicle [EXC: wagon or
 * motorcycle] in the same hex". A German squad in uO5 beside a Russian motorcycle and a T-34 there.
 */
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const CYCLE = {
  id: 'x.cycle1', name: 'Motorcycle', nationality: 'ru', kind: 'vehicle', tracked: false, mp: 0, groundPressure: 'normal',
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {},
  motorcycle: { size: 1, sidecar: false, m: 10, targetDrm: -1 }, ceDrm: 2, crewMorale: 7, cvp: 0, movementType: 'motorcycle',
} as unknown as CounterDef;

describe('ASLRB C13.7 EXC: no ATMM against a motorcycle', () => {
  it('refused against the motorcycle, allowed against the T-34 in the same hex', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { firstSide: 'ge', date: 'June 1944', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] } as never,
      modules: MODULES,
      counters: { [CYCLE.id]: CYCLE },
      startPhase: 'CCPh',
      pieces: [
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uO5' },
        { id: 'm', def: CYCLE.id, side: 'ru', hex: 'uO5' },
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uO5', tags: { vca: 0, ca: 0 } },
      ],
    });
    const env = engine.env(state);
    expect(atmmUnitIllegal(env, 'g', 'm')).toMatch(/motorcycle/);
    expect(atmmUnitIllegal(env, 'g', 't')).toBeNull();
  });
});
