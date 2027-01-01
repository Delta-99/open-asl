import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PRIVATE_COUNTERS, dropPrivateCounters } from '../src/privateCounters';

const gen = join(__dirname, '../../../packages/content/src/generated');

describe('counters kept out of the public files', () => {
  it('an import drops them from its definitions and images, and leaves the rest', () => {
    const result = { counters: Object.fromEntries([...PRIVATE_COUNTERS, 'ge.467'].map((id) => [id, { id }])), images: Object.fromEntries([...PRIVATE_COUNTERS, 'ge.467'].map((id) => [id, { front: id }])) };
    dropPrivateCounters(result);
    expect(Object.keys(result.counters)).toEqual(['ge.467']);
    expect(Object.keys(result.images)).toEqual(['ge.467']);
  });

  it('none is in the committed counter definitions or art manifest', () => {
    const defs = JSON.parse(readFileSync(join(gen, 'counters.json'), 'utf8')) as Record<string, unknown>;
    const assets = JSON.parse(readFileSync(join(gen, 'assets.json'), 'utf8')) as { counters: Record<string, unknown> };
    for (const id of PRIVATE_COUNTERS) {
      expect(defs[id], id).toBeUndefined();
      expect(assets.counters[id], id).toBeUndefined();
    }
  });
});
