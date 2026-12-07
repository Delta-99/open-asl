// Bundles the functions with the workspace engine/rules/content/platform packages inlined. They are
// resolved through the `paths` in tsconfig.json rather than declared as dependencies, because Cloud
// Build runs plain npm on the uploaded package.json and cannot resolve `workspace:*` specifiers.
import { build, context } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
if (!process.argv.includes('--watch')) execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/runtime/check.mjs', import.meta.url))], { cwd: fileURLToPath(new URL('..', import.meta.url)), stdio: 'inherit' });
import { cp, mkdir } from 'node:fs/promises';
await mkdir('lib/runtimes', { recursive: true });
await cp('../runtime-archive', 'lib/runtimes', { recursive: true });

const options = {
  entryPoints: ['src/index.ts'],
  outfile: 'lib/index.js',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  // The share-card renderer is a native module: installed on deploy, never bundled.
  external: ['firebase-admin', 'firebase-functions', '@resvg/resvg-js'],
  logLevel: 'info',
};

if (process.argv.includes('--watch')) {
  await (await context(options)).watch();
} else {
  await build(options);
}
