import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'web',
    include: ['test/**/*.test.{ts,tsx}'],
    // The CI runner has 4 cores shared by every project's heavy files at once; tests that take a second here can wait
    // their turn there.
    testTimeout: process.env.CI ? 60_000 : 5_000,
  },
});
