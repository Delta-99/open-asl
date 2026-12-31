import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

/*
 * WebKit before 16.4 (Safari, and every browser built on the system's WebKit) has no lookbehind in regular expressions: one
 * is a syntax error there, and a pattern built as the game opens stops it from opening at all.
 */
it('no code the browser runs uses a regular expression lookbehind', () => {
  const root = resolve(import.meta.dirname, '../../..');
  const found: string[] = [];
  for (const dir of ['apps/web/src', 'packages']) {
    for (const f of readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx?$/.test(f) || /node_modules|\/dist\/|\/data\/|\/generated\//.test(f) || (dir === 'packages' && !/^[^/]+\/src\//.test(f))) continue;
      if (/\(\?<[!=]/.test(readFileSync(join(root, dir, f), 'utf8'))) found.push(`${dir}/${f}`);
    }
  }
  expect(found).toEqual([]);
});
