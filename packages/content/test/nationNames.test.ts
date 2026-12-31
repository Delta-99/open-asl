import { describe, expect, it } from 'vitest';
import { NATION } from '@asl/rules';
import { COUNTERS } from '../src/counters';

describe('nationality names', () => {
  // A unit or weapon is named by its nationality ("Chinese LMG #2"); without a name the log shows the raw code, and two
  // weapons of one kind read the same. A counter of no nationality ('x': the Wagon, Sledge, Cycle, Sidecar, Horse and
  // bicycle counters any side may own, and the Unarmed counters of A20.5) is named for its owning side's (pieceLabel).
  it('every counter nationality has a name', () => {
    const nats = new Set(Object.values(COUNTERS).map((c) => (c as { nationality?: string }).nationality).filter((n): n is string => !!n && n !== 'x'));
    expect([...nats].filter((n) => !NATION[n])).toEqual([]);
  });
});
