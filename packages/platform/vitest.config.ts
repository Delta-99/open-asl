import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'platform',
    include: ['test/**/*.test.ts'],
    // The CI runner has 4 cores shared by every project's heavy files at once; tests that take a second here can wait
    // their turn there.
    testTimeout: process.env.CI ? 60_000 : 5_000,
  },
});
