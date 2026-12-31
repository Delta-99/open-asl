import { fileURLToPath } from 'node:url';
import { defineProject } from 'vitest/config';
import { TEST_TIMEOUT } from '../testing/slow';

// Pure helpers only (lib/views.ts): nothing here touches firebase-admin or the emulators. The workspace packages
// are reached the way the bundle reaches them (tsconfig `paths`), since functions/ declares no workspace deps.
export default defineProject({
  resolve: { alias: [{ find: /^@asl\/(.*)$/, replacement: fileURLToPath(new URL('../packages/$1/src/index.ts', import.meta.url)) }] },
  test: { setupFiles: ['../testing/privateBoards.ts'], expect: { requireAssertions: true }, name: 'functions', include: ['test/**/*.test.ts'], testTimeout: TEST_TIMEOUT },
});
