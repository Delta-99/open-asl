// Build a self-contained browser/server rules artifact. Keep the output directory across releases.
// Usage: node scripts/runtime/archive.mjs runtime-archive
//    or: node scripts/runtime/archive.mjs runtime-archive/commercial  (a deployment whose rules include material it may
//        not publish: the artifact and its entry in runtime-archive/commercial/manifest.json stay out of the public tree)
// Rules release workflow:
// 1. Build an artifact here; its printed SHA-256 becomes manifest.currentId and a new runtimeIds entry.
// 2. Retain all previous artifacts and migration entries. For each possible preceding runtime, review
//    state compatibility and add {id, from, to, kind: "identity"} only when no state conversion is needed.
//    Schema-changing releases are blocked until an explicit migration implementation is added.
// 3. Run check.mjs and the cross-release tests. deploy.sh verifies active games, publishes artifacts,
//    then activates the release with the runtime activate step.
// The first deployment bootstraps existing open/active games under the unchanged baseline.
// Never replace the baseline or use identity to conceal an incompatible state change.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const { build } = createRequire(resolve(root, 'functions/package.json'))('esbuild');
const output = process.argv[2];
if (!output) throw new Error('Pass a persistent archive directory; existing runtime artifacts must be retained.');
const result = await build({
  absWorkingDir: root,
  // A board delivered at run time (a printed module's own map) is handed to the runtime through registerBoardSource.
  stdin: { contents: "export { newGame as create } from './packages/content/src/game'; export { registerBoardSource } from './packages/content/src/maps';", resolveDir: root, loader: 'ts' },
  tsconfig: 'functions/tsconfig.json',
  bundle: true,
  platform: 'browser',
  format: 'esm',
  target: 'es2022',
  minify: true,
  legalComments: 'inline',
  write: false,
  metafile: true,
});
if (Object.values(result.metafile.outputs).some((out) => out.imports.length)) throw new Error('Runtime artifact has external imports');
const contents = result.outputFiles[0].contents;
const runtimeId = createHash('sha256').update(contents).digest('hex');
await mkdir(output, { recursive: true });
const path = resolve(output, `${runtimeId}.mjs`);
try {
  await writeFile(path, contents, { flag: 'wx' });
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  if (!Buffer.from(contents).equals(await readFile(path))) throw new Error(`Immutable artifact was modified: ${path}`);
}
console.log(JSON.stringify({ format: 1, runtimeId, file: `${runtimeId}.mjs`, bytes: contents.length }));
