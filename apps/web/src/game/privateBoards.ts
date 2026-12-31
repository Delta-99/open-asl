import { useEffect, useState } from 'react';
import { availableBoards, registerBoardSource, registeredBoards, type BoardSource } from '@asl/content';
import type { BoardShape, ScenarioDef } from '@asl/rules';

/**
 * Boards that do not ship with the app: a printed module's own map, sent by the server only to an account that has
 * shown it owns the module. Once loaded the sheet is in the content board registry, so every engine built afterwards
 * (a match, a replay, the setup preview, the computer's thread) finds it, and its art is served from memory.
 */
export interface PrivateSheet {
  /** The art as an object URL. */
  art: string;
  shape: BoardShape;
  source: BoardSource;
}

const art = new Map<string, string>();
const shipped = new Set(availableBoards());

/** The object URL of a loaded private board's art. */
export const privateBoardArt = (board: string): string | undefined => art.get(board);

/** A loaded private board's printed shape. */
export const privateBoardShape = (board: string): BoardShape | undefined => registeredBoards().find((b) => b.id === board)?.shape;

/** The boards a scenario plays on that the app does not ship. */
export const privateBoardsOf = (scenario: Pick<ScenarioDef, 'boards'>): string[] =>
  [...new Set(scenario.boards.map((b) => b.board))].filter((b) => !shipped.has(b));

/** The private sheets loaded so far, for an engine in another thread (the computer opponent's worker). */
export function privateSources(scenario: Pick<ScenarioDef, 'boards'>): Record<string, { source: BoardSource; shape?: BoardShape }> {
  const wanted = new Set(privateBoardsOf(scenario));
  return Object.fromEntries(registeredBoards().filter((b) => wanted.has(b.id)).map(({ id, source, shape }) => [id, { source, ...(shape ? { shape } : {}) }]));
}

/** Why a scenario's map cannot be shown here. */
export class PrivateBoardUnavailable extends Error {
  constructor(readonly board: string) {
    super(`Board ${board} is not available to this account`);
  }
}

const pending = new Map<string, Promise<void>>();
function ensureBoard(board: string): Promise<void> {
  if (art.has(board)) return Promise.resolve();
  let p = pending.get(board);
  if (!p) {
    // The deployment seam supplies the loader (none in a self-hosted build); imported late, as it imports much of the app.
    p = import('../deployment')
      .then(({ loadPrivateBoard }) => loadPrivateBoard(board))
      .then((sheet) => {
        if (!sheet) throw new PrivateBoardUnavailable(board);
        registerBoardSource(board, sheet.source, sheet.shape);
        art.set(board, sheet.art);
      })
      .finally(() => pending.delete(board));
    pending.set(board, p);
  }
  return p;
}

/** Load every private board the scenario needs; rejects with `PrivateBoardUnavailable` when the account may not have one. */
export const ensurePrivateBoards = (scenario: Pick<ScenarioDef, 'boards'>): Promise<void> =>
  Promise.all(privateBoardsOf(scenario).map(ensureBoard)).then(() => undefined);

/** The same for a component: 'ready' once every board is registered. */
export function usePrivateBoards(scenario: Pick<ScenarioDef, 'boards'> | null | undefined): 'ready' | 'loading' | 'unavailable' {
  const needed = scenario ? privateBoardsOf(scenario) : [];
  const key = needed.join(',');
  const ready = needed.every((b) => art.has(b));
  const [failed, setFailed] = useState<string>();
  const [, setDone] = useState(0);
  useEffect(() => {
    if (!key || key.split(',').every((b) => art.has(b))) return;
    let live = true;
    Promise.all(key.split(',').map(ensureBoard)).then(
      () => live && setDone((n) => n + 1),
      () => live && setFailed(key),
    );
    return () => {
      live = false;
    };
  }, [key]);
  return ready ? 'ready' : failed === key ? 'unavailable' : 'loading';
}
