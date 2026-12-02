/**
 * Test time limits.
 *
 * The tests are seeded and play the same way on every run, so a time limit measures only how busy the machine is: the
 * same commit has passed and then failed the same random-play test 20 minutes apart on CI, and a local run with every
 * core busy failed dozens of correct tests at 5 s. So no limit is a pass/fail criterion. Under CI there is none, and a
 * test that truly hangs is stopped by the job's `timeout-minutes`; locally `HANG_MS` stops a hang without tripping on a
 * busy machine. Vitest treats a timeout of 0 as no limit.
 */
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;

/** The local hang guard: far above any test's run time on a loaded machine. */
export const HANG_MS = 15 * 60_000;

/** The default limit for every test file: none under CI, the hang guard locally. */
export const TEST_TIMEOUT = env?.['CI'] ? 0 : HANG_MS;

/**
 * The time limit for a long test. `ms` records the test's expected length for readers; the limit applied is the same
 * as every other test's (`TEST_TIMEOUT`), so a busy machine never fails it.
 */
export function slow(ms: number): number {
  return env?.['CI'] ? 0 : Math.max(ms, HANG_MS);
}
