import { describe, expect, it } from 'vitest';
import { handleLook } from '../src/board/handleLook';

describe('a greyed handle on the board (a window\'s time up, A12.1 footnote 18)', () => {
  it('keeps the backing of a live one, so it stands as clear of the counters; only its ink and line are dimmed', () => {
    const live = handleLook(false);
    const grey = handleLook(true);
    expect([grey.face, grey.labelBg]).toEqual([live.face, live.labelBg]);
    expect(grey.ink).toBeLessThan(live.ink);
    expect(grey.line).toBeLessThan(live.line);
  });
});
