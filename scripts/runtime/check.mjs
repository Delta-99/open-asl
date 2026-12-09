import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
// Local builds consume the retained artifacts, so they only need their integrity checked.
// Deployment additionally rebuilds the source: a byte mismatch requires a reviewed rules release.
const artifactsOnly = process.argv.includes('--artifacts-only');
const manifest = JSON.parse(await readFile(new URL('../../runtime-archive/manifest.json', import.meta.url), 'utf8'));
const ids = new Set(manifest.runtimeIds);
if (manifest.format !== 1 || !ids.has(manifest.currentId) || !ids.has(manifest.baselineId)) throw new Error('Invalid runtime manifest');
for (const id of ids) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error('Invalid runtime ID');
  const bytes = await readFile(new URL(`../../runtime-archive/${id}.mjs`, import.meta.url));
  if (createHash('sha256').update(bytes).digest('hex') !== id) throw new Error(`Runtime artifact missing or modified: ${id}`);
}
for (const m of manifest.migrations) if (!ids.has(m.from) || !ids.has(m.to) || m.kind !== 'identity' || !m.id) throw new Error('Invalid or unsupported migration');
if (!artifactsOnly) {
  const temp = await mkdtemp(join(tmpdir(), 'asl-runtime-check-'));
  try {
    const built = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('./archive.mjs', import.meta.url)), temp], { encoding: 'utf8' }));
    if (built.runtimeId !== manifest.currentId) throw new Error(`Rules source or build output changed: archive ${built.runtimeId}, review migrations, and update runtime-archive/manifest.json before deploying.`);
  } finally { await rm(temp, { recursive: true, force: true }); }
}
console.log(`Verified ${ids.size} retained runtime artifact(s); current ${manifest.currentId}`);
