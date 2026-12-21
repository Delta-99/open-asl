import { defineProject } from 'vitest/config';
import { TEST_TIMEOUT } from '../../testing/slow';

export default defineProject({
  test: {
    name: 'vasl-import',
    include: ['test/**/*.test.ts'],
    expect: { requireAssertions: true },
    testTimeout: TEST_TIMEOUT,
  },
});
