import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerBoardSource, type BoardSource } from '../packages/content/src/maps';
import type { BoardShape } from '../packages/rules/src';

/*
 * Test and benchmark setup: boards that do not ship with the app (a printed module's own sheet, kept beside the server's private
 * code) are registered the way the server registers them, so every catalogued scenario on them builds its map in the
 * tests that walk the catalogue. Where the sheets are absent (a copy without them), there is nothing to register and
 * the catalogue holds no scenario that needs them.
 */
const root = new URL('../functions/commercial/', import.meta.url);
if (existsSync(root)) {
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    const file = new URL(`${dir.name}/board.json`, root);
    if (!dir.isDirectory() || !existsSync(file)) continue;
    const sheet = JSON.parse(readFileSync(file, 'utf8')) as { shape: BoardShape; source: BoardSource };
    registerBoardSource(dir.name, sheet.source, sheet.shape);
  }
}
