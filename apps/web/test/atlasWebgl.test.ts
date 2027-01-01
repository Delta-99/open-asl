import { describe, expect, it } from 'vitest';
import { webgl2Available } from '../src/lobby-v2/webgl';
import { t } from '../src/i18n';

/*
 * The scenario atlas's globe needs WebGL2. In a browser without it the Scenarios page keeps its filters and its list,
 * and says why the map is missing, rather than failing as a whole.
 */
const fakeDoc = (gl: unknown, throws = false) => ({ createElement: () => ({ getContext: () => { if (throws) throw new Error('no'); return gl; } }) }) as unknown as Document;

describe('WebGL2 for the scenario atlas', () => {
  it('is available only when a canvas yields a webgl2 context', () => {
    expect(webgl2Available(fakeDoc({}))).toBe(true);
    expect(webgl2Available(fakeDoc(null))).toBe(false);
    expect(webgl2Available(fakeDoc(null, true))).toBe(false);
  });
  it('has a note for the page when the globe cannot be drawn', () => {
    expect(t('lobby.scenarioExplorer.noWebgl')).toMatch(/WebGL2/);
  });
});
