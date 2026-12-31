import { describe, expect, it } from 'vitest';
import { mergeRuntimeManifests, runtimeFileOf, type RuntimeManifest } from '../src/runtimeLoader';

const a = 'a'.repeat(64), b = 'b'.repeat(64), c = 'c'.repeat(64);
const published: RuntimeManifest = { format: 1, baselineId: a, currentId: b, runtimeIds: [a, b], migrations: [{ id: 'm1', from: a, to: b, kind: 'identity' }] };

describe('private runtimes', () => {
  it('leave the published manifest as it is when a build has none', () => {
    expect(mergeRuntimeManifests(published, null)).toBe(published);
    expect(runtimeFileOf(null, b)).toBe(`${b}.mjs`);
  });

  it('add their runtimes and migrations, keep the baseline and become the current runtime', () => {
    const extra = { currentId: c, runtimeIds: [c], migrations: [{ id: 'm2', from: b, to: c, kind: 'identity' }] };
    const merged = mergeRuntimeManifests(published, extra);
    expect(merged).toEqual({ format: 1, baselineId: a, currentId: c, runtimeIds: [a, b, c], migrations: [...published.migrations, ...extra.migrations] });
    // Only the private runtime is looked for in its own folder.
    expect(runtimeFileOf(extra, c)).toBe(`commercial/${c}.mjs`);
    expect(runtimeFileOf(extra, a)).toBe(`${a}.mjs`);
  });
});
