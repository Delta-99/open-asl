import { afterEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readRuntime, runtimeFiles } from '../src/lib/recordingRuntime';

/* A recording runtime's module is found beside the bundle, else in the repository's archive, from the bundle or the source. */
describe('where a recording runtime is loaded from', () => {
  let root = '';
  afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true });
    root = '';
  });

  it('from the bundle (functions/lib/index.js) and from the source (functions/src/lib) alike, the archive is the repository\'s', () => {
    const bundle = runtimeFiles('abc', 'file:///repo/functions/lib/index.js').map(String);
    expect(bundle[0]).toBe('file:///repo/functions/lib/runtimes/abc.mjs');
    expect(bundle).toContain('file:///repo/runtime-archive/abc.mjs');
    const source = runtimeFiles('abc', 'file:///repo/functions/src/lib/recordingRuntime.ts').map(String);
    expect(source).toContain('file:///repo/runtime-archive/abc.mjs');
    // The repository's archive comes before anything outside the repository.
    expect(bundle.indexOf('file:///repo/runtime-archive/abc.mjs')).toBeLessThan(bundle.findIndex((u) => !u.startsWith('file:///repo/')));
  });

  it('a runtime not yet copied beside the bundle is read from the archive; one beside it wins', async () => {
    root = await mkdtemp(join(tmpdir(), 'runtime-files-'));
    await mkdir(join(root, 'functions/lib/runtimes'), { recursive: true });
    await mkdir(join(root, 'runtime-archive'), { recursive: true });
    await writeFile(join(root, 'runtime-archive/new.mjs'), 'archive');
    const base = pathToFileURL(join(root, 'functions/lib/index.js'));
    expect(String(await readRuntime('new', base))).toBe('archive');
    await writeFile(join(root, 'functions/lib/runtimes/new.mjs'), 'bundled');
    expect(String(await readRuntime('new', base))).toBe('bundled');
    await expect(readRuntime('missing', base)).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
