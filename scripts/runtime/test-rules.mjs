import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const temp = await mkdtemp(join(tmpdir(), 'asl-runtime-rules-'));
try {
  const config = join(temp, 'firebase.json');
  await writeFile(config, JSON.stringify({ firestore: { rules: fileURLToPath(new URL('../../firestore.rules', import.meta.url)) }, emulators: { firestore: { host: '127.0.0.1', port: 8188 }, hub: { port: 4488 }, logging: { port: 4588 }, ui: { enabled: false }, singleProjectMode: true } }));
  const scenario = fileURLToPath(new URL('./rules-scenario.mjs', import.meta.url));
  const command = `node '${scenario.replaceAll("'", "'\\''")}'`;
  const child = spawn('pnpm', ['exec', 'firebase', 'emulators:exec', '--project', 'demo-asl-runtime-tests', '--only', 'firestore', '--config', config, command], { stdio: 'inherit' });
  const code = await new Promise((resolve, reject) => { child.on('error', reject); child.on('exit', resolve); });
  process.exitCode = code ?? 1;
} finally { await rm(temp, { recursive: true, force: true }); }
