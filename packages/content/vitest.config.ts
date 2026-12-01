import { defineProject } from 'vitest/config';

// Scenario tests build and play whole scenarios; under machine load some pass 5s.
export default defineProject({
  test: {
    name: 'content',
    include: ['test/**/*.test.ts'],
    // The CI runner has 4 cores shared by every project's heavy files at once.
    testTimeout: process.env.CI ? 120_000 : 20_000,
  },
});
