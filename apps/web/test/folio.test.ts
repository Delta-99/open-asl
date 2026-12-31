import { expect, it, vi } from 'vitest';
import { drawPlacementArt, playableBounds, printedRect, type CropPlacement } from '../src/board/crop';

it('fits the outer margins and staggered half-row of a historical sheet, including a rotated crop', () => {
  const sheet: CropPlacement = { board: 'folio', x: 0, y: 0, shape: { columns: 46, rows: 28.5, margin: 18.75 } };
  expect(playableBounds([sheet])).toEqual({ x0: -18.75, x1: 2550, y0: 0, y1: 1838.25 });
  const drawImage = vi.fn();
  const ctx = { drawImage, save: vi.fn(), restore: vi.fn() } as unknown as CanvasRenderingContext2D;
  const image = { naturalWidth: 5138, naturalHeight: 3676 } as HTMLImageElement;
  drawPlacementArt(ctx, image, sheet);
  expect(drawImage.mock.calls[0]!.slice(1, 3)).toEqual([0, 0]);
  expect(drawImage.mock.calls[0]![3]).toBeCloseTo(5138);
  expect(drawImage.mock.calls[0]![4]).toBeCloseTo(3676);
  expect(drawImage.mock.calls[0]!.slice(5)).toEqual([-18.75, 0, 2568.75, 1838.25]);
  const crop: CropPlacement = { ...sheet, columns: ['SS', 'TT'], rows: [27, 29], rotation: 180 };
  expect(printedRect(crop).x1).toBe(2550);
  expect(playableBounds([crop])).toEqual({ x0: -18.75, x1: 93.75, y0: 0, y1: 161.25 });
});
