// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { registeredBoardSource } from '@asl/content';
import type { ScenarioDef } from '@asl/rules';

const loader = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('../src/deployment', () => ({ loadPrivateBoard: (b: string) => loader.load(b) }));
import { ensurePrivateBoards, privateBoardsOf, privateSources, PrivateBoardUnavailable, usePrivateBoards } from '../src/game/privateBoards';
import { boardLayers } from '../src/game/assets';

const shape = { columns: 2, rows: 2 } as unknown as NonNullable<ScenarioDef['boards'][number]['shape']>;
const sheet = (id: string) => ({
  art: `blob:${id}`,
  shape,
  source: { hexes: { [`${id}A1`]: { terrain: 'open' } }, roadHexsides: [], raster: '' },
});
const on = (...boards: string[]) => ({ boards: boards.map((board) => ({ board, position: '0,0' })) }) as Pick<ScenarioDef, 'boards'>;

afterEach(() => loader.load.mockReset());

it('names only the boards the app does not ship', () => {
  expect(privateBoardsOf(on('y', 'zzp', 'y'))).toEqual(['zzp']);
  expect(privateBoardsOf(on('y'))).toEqual([]);
});

it('loads a private board once into the registry, then serves its art and its source to other threads', async () => {
  loader.load.mockImplementation(async (b: string) => sheet(b));
  await Promise.all([ensurePrivateBoards(on('zza')), ensurePrivateBoards(on('zza'))]);
  expect(loader.load).toHaveBeenCalledTimes(1);
  expect(registeredBoardSource('zza')?.hexes).toHaveProperty('zzaA1');
  expect(boardLayers({ board: 'zza' })).toEqual(['blob:zza']);
  expect(boardLayers({ board: 'zza', art: [] })).toEqual(['blob:zza']);
  expect(privateSources(on('zza', 'y'))).toEqual({ zza: { source: sheet('zza').source, shape } });
  await ensurePrivateBoards(on('zza'));
  expect(loader.load).toHaveBeenCalledTimes(1);
});

it('refuses a board the account may not have, and asks again later', async () => {
  loader.load.mockResolvedValueOnce(null);
  await expect(ensurePrivateBoards(on('zzb'))).rejects.toBeInstanceOf(PrivateBoardUnavailable);
  loader.load.mockResolvedValueOnce(sheet('zzb'));
  await ensurePrivateBoards(on('zzb'));
  expect(loader.load).toHaveBeenCalledTimes(2);
});

it('a component waits for the boards and is told when one is unavailable', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const seen: string[] = [];
  function Probe({ boards }: { boards: string[] }) {
    seen.push(usePrivateBoards(on(...boards)));
    return null;
  }
  const node = document.createElement('div');
  const root = createRoot(node);
  let resolve!: (v: unknown) => void;
  loader.load.mockImplementationOnce(() => new Promise((r) => (resolve = r)));
  await act(async () => root.render(<Probe boards={['zzc']} />));
  expect(seen.at(-1)).toBe('loading');
  await act(async () => resolve(sheet('zzc')));
  expect(seen.at(-1)).toBe('ready');
  loader.load.mockResolvedValueOnce(null);
  await act(async () => root.render(<Probe boards={['zzd']} />));
  expect(seen.at(-1)).toBe('unavailable');
  await act(async () => root.render(<Probe boards={['y']} />));
  expect(seen.at(-1)).toBe('ready');
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});
