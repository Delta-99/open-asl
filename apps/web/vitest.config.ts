import { defineProject } from 'vitest/config';
import { TEST_TIMEOUT } from '../../testing/slow';

export default defineProject({
  test: {
    expect: { requireAssertions: true },
    name: 'web',
    // Boards that do not ship with the app, where present (testing/privateBoards.ts).
    setupFiles: ['../../testing/privateBoards.ts'],
    include: ['test/**/*.test.{ts,tsx}'],
    // No limit decides pass or fail: a seeded test measures only the machine's load (testing/slow.ts).
    testTimeout: TEST_TIMEOUT,
  },
});
