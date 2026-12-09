import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('runtime build and deployment checks', () => {
  let root: string;
  const artifact = 'export const create = () => {};\n';
  const id = createHash('sha256').update(artifact).digest('hex');

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'runtime-check-test-'));
    await mkdir(join(root, 'scripts/runtime'), { recursive: true });
    await mkdir(join(root, 'runtime-archive'));
    await copyFile(new URL('../../scripts/runtime/check.mjs', import.meta.url), join(root, 'scripts/runtime/check.mjs'));
    await writeFile(join(root, `runtime-archive/${id}.mjs`), artifact);
    await writeFile(join(root, 'runtime-archive/manifest.json'), JSON.stringify({
      format: 1, baselineId: id, currentId: id, runtimeIds: [id], migrations: [],
    }));
  });
  afterEach(async () => { await rm(root, { recursive: true, force: true }); });

  const check = (...args: string[]) => spawnSync(process.execPath, [join(root, 'scripts/runtime/check.mjs'), ...args], { cwd: root, encoding: 'utf8' });
  const buildOutput = async (runtimeId: string) => writeFile(join(root, 'scripts/runtime/archive.mjs'), `console.log(JSON.stringify({ runtimeId: ${JSON.stringify(runtimeId)} }));\n`);

  it('local builds accept intact shipped runtimes without invoking the source builder', async () => {
    // There is deliberately no archive.mjs or compiler installation in this checkout.
    const before = await readFile(join(root, 'runtime-archive/manifest.json'), 'utf8');
    const result = check('--artifacts-only');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain(`current ${id}`);
    expect(await readFile(join(root, 'runtime-archive/manifest.json'), 'utf8')).toBe(before);
    expect(await readFile(join(root, `runtime-archive/${id}.mjs`), 'utf8')).toBe(artifact);
  });

  it('a different source build blocks deployment but does not block local builds', async () => {
    await buildOutput('a'.repeat(64));
    const deploy = check();
    expect(deploy.status).not.toBe(0);
    expect(deploy.stderr).toContain('review migrations');
    expect(check('--artifacts-only').status).toBe(0);
  });

  it('deployment accepts source that matches the approved runtime', async () => {
    await buildOutput(id);
    const result = check();
    expect(result.status, result.stderr).toBe(0);
  });

  it.each(['modified', 'missing'])('local builds still reject a %s artifact', async (kind) => {
    const file = join(root, `runtime-archive/${id}.mjs`);
    if (kind === 'missing') await rm(file);
    else await writeFile(file, `${artifact}// changed\n`);
    expect(check('--artifacts-only').status).not.toBe(0);
  });

  it('both Firebase deployment targets run the strict check', async () => {
    const config = JSON.parse(await readFile(new URL('../../firebase.json', import.meta.url), 'utf8'));
    for (const target of [...config.functions, config.hosting]) {
      expect(target.predeploy).toContain('node scripts/runtime/check.mjs');
    }
  });
});
