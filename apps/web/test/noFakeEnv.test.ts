import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * A rules helper may ask the engine's queries (`env.query`) at any time: a helper that only read the state yesterday may
 * consult a rule module tomorrow. Code that hands it a hand-built `{ state, statics }` (cast past the compiler with
 * `as never` or `as QueryEnv`), or an engine env spread over another state (`{ ...env, state }`, whose queries still run
 * against the state it was made for), breaks the day that happens, at run time and only in the positions that reach the
 * new query. The board once did exactly this: a Gun badge passed a bare env, a later rule asked a query, and every board
 * with a captured Gun failed to draw. Use the engine's env (`engine.env(state)`) instead.
 */

const ROOT = join(__dirname, '../../..');
/** Every workspace package's sources (apps/*, packages/*, functions), whichever this tree holds. */
const SCANNED = [
  ...['apps', 'packages'].flatMap((top) => readdirSync(join(ROOT, top)).map((d) => `${top}/${d}/src`)),
  'functions/src',
];

const FAKE_ENV: { name: string; re: RegExp }[] = [
  { name: 'an env cast to never', re: /\b[a-zA-Z]*[eE]nv as never\b/ },
  { name: 'a cast to QueryEnv', re: /\bas (unknown as )?QueryEnv\b/ },
  { name: 'a { state, statics } literal cast', re: /\{\s*state(:\s*[\w.]+)?,\s*statics(:\s*[\w.]+)?\s*\}\s*as\b/ },
  { name: 'an env spread over another state', re: /\{\s*\.\.\.[a-zA-Z]*[eE]nv,\s*state:/ },
];

/**
 * Rules helpers that take only state and statics and pass them on to helpers typed `QueryEnv` that read no query. Each
 * stays listed with its count; a new one is refused. The board and every other consumer have none.
 */
const ALLOWED: Record<string, number> = {
  // gunIdents: called with pieceLabel's { state, statics }; isOrdnance reads the counter catalogue only.
  'packages/rules/src/sk2/status.ts': 3,
  // capturedByNationality: the nationality test, needing state and statics only (the board's Gun badge).
  'packages/rules/src/sk1/status.ts': 2,
};

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return sources(p);
    return /\.tsx?$/.test(f) && !f.endsWith('.d.ts') ? [p] : [];
  });
}

describe('no hand-built or re-stated engine env', () => {
  it('rules helpers get the engine env, never a { state, statics } cast past the compiler', () => {
    const found: Record<string, string[]> = {};
    for (const dir of SCANNED) {
      let files: string[];
      try {
        files = sources(join(ROOT, dir));
      } catch {
        continue; // A package without sources here.
      }
      for (const file of files) {
        const rel = relative(ROOT, file);
        readFileSync(file, 'utf8')
          .split('\n')
          .forEach((line, i) => {
            for (const f of FAKE_ENV) if (f.re.test(line)) (found[rel] ??= []).push(`${rel}:${i + 1} ${f.name}: ${line.trim().slice(0, 120)}`);
          });
      }
    }
    const refused = Object.entries(found).flatMap(([file, hits]) => (hits.length > (ALLOWED[file] ?? 0) ? hits : []));
    expect(refused).toEqual([]);
  });
});
