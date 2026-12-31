#!/usr/bin/env node
/**
 * Runs the Vitest suite in one of two tiers, at low CPU priority and on a capped number of workers, so a test run
 * leaves the machine usable.
 *
 *   pnpm test                 the fast tier: everything but the files in SLOW (minutes)
 *   pnpm test:full            every file, the slow ones included (what CI runs)
 *   pnpm test <vitest args>   extra arguments go to Vitest, e.g. `pnpm test packages/rules` or `-t "ROF"`
 *
 * ASL_TEST_WORKERS sets the worker count (default: a quarter of the cores, at least 2).
 */
import { spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';

/**
 * The slow files: whole-scenario random play and fixture replays that take minutes each. They guard turn boundaries and
 * the rules end to end, so CI runs them on every push, and a change to scenarios, turn flow or a piece's lifecycle runs
 * them locally with `pnpm test:full`.
 */
export const SLOW = [
  '**/test/randomPlay/**',
  '**/test/commercial/scenarios.test.ts',
  '**/test/commercial/ptwCampaignPlay.test.ts',
  '**/test/commercial/ptwCampaign.test.ts',
  'packages/content/test/scenarios.part*.test.ts',
  'packages/content/test/fixtures.test.ts',
  'packages/content/test/fixtures.part*.test.ts',
  'packages/content/test/sniperFixtures.test.ts',
  'packages/content/test/encirclementFixtures.test.ts',
  'packages/content/test/sprayingFireFixtures.test.ts',
  'packages/content/test/overrunFixtures.test.ts',
  'packages/content/test/platoonFixtures.test.ts',
  'packages/content/test/redactOvr.test.ts',
  'functions/test/windowModes.test.ts',
];

const args = process.argv.slice(2);
const full = args[0] === '--full';
if (full) {
  args.shift();
  const { checkAssertions } = await import('./check-assertions.mjs');
  checkAssertions();
}
const workers = process.env.ASL_TEST_WORKERS ?? String(Math.max(2, Math.floor(availableParallelism() / 4)));
/**
 * Vitest matches `--exclude` against each project's files relative to that project's root (`test/scenarios.test.ts` in
 * packages/content), so a repo-relative path never matches and the file would run in the fast tier. Each path is given
 * relative to the project that holds it; a `**` glob already matches in every project.
 */
const PROJECTS = ['packages/', 'apps/', 'tools/'];
function projectRelative(glob) {
  if (glob.startsWith('**/')) return glob;
  const parts = glob.split('/');
  const depth = PROJECTS.some((p) => glob.startsWith(p)) ? 2 : 1;
  return parts.slice(depth).join('/');
}
const excludes = full ? [] : SLOW.map(projectRelative).flatMap((g) => ['--exclude', g]);
const vitest = ['vitest', 'run', `--maxWorkers=${workers}`, ...excludes, ...args];
const cmd = process.platform === 'win32' ? ['pnpm', ['exec', ...vitest]] : ['nice', ['-n', '10', 'pnpm', 'exec', ...vitest]];
const r = spawnSync(cmd[0], cmd[1], { stdio: 'inherit' });
process.exit(r.status ?? 1);
