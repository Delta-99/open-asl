import { describe, expect, it } from 'vitest';
import { PTO_TERRAIN_MODULE, type ScenarioDef } from '@asl/rules';
import { ALL_SCENARIOS, BOARD_ART_LAYERS, boardArtLayers, scenarioById } from '../src';

type Sc = Pick<ScenarioDef, 'ssr' | 'month' | 'weather'>;
const sc = (month: number, ssr: Sc['ssr'] = [], weather?: Sc['weather']): Sc => ({ month, ssr, ...(weather ? { weather } : {}) });
const layers = (s: Sc, board = 'y', art?: ScenarioDef['boards'][number]['art']) => boardArtLayers(s, { board, ...(art ? { art } : {}) });

describe('board art layers', () => {
  it('summer: the base drawing alone (grain June–September, orchards April–October)', () => {
    expect(layers(sc(7))).toEqual(['boards/y.webp']);
  });

  it('grain out of season (SK1: Open Ground outside June–September) is covered by the grain overlay', () => {
    expect(layers(sc(5))).toEqual(['boards/y.webp', 'boards/y/grain-oos.webp']);
  });

  it('orchards out of season (November–March) add the orchard overlay above the grain one', () => {
    expect(layers(sc(12))).toEqual(['boards/y.webp', 'boards/y/grain-oos.webp', 'boards/y/orchard-oos.webp']);
  });

  it('an SSR that puts grain in season keeps the grain drawn', () => {
    expect(layers(sc(4, [{ module: 'season-override', params: { grain: true } }]))).toEqual(['boards/y.webp']);
  });

  it('grain an SSR makes plowed or open ground is drawn bare; grain it makes another terrain keeps its art', () => {
    expect(layers(sc(5, [{ module: 'terrain-override', params: { terrain: { grain: 'plowed' } } }]))).toEqual(['boards/y.webp', 'boards/y/grain-oos.webp']);
    expect(layers(sc(7, [{ module: 'redraw-terrain', params: { terrain: { grain: 'open' }, elevation: 1 } }]))).toEqual(['boards/y.webp', 'boards/y/grain-oos.webp']);
    expect(layers(sc(5, [{ module: 'terrain-override', params: { terrain: { grain: 'flooded' } } }]))).toEqual(['boards/y.webp']);
  });

  it('snow on the ground draws the winter board, with no season overlays (its grain and orchards are already bare)', () => {
    expect(layers(sc(1, [], { ground: 'snow' }))).toEqual(['boards/y/winter.webp']);
  });

  it('PTO Terrain (SK4 8.2) draws the PTO board, but not where roads exist by SSR (the PTO art has none)', () => {
    expect(layers(sc(9, [{ module: PTO_TERRAIN_MODULE }]), 'o')).toEqual(['boards/o/pto.webp']);
    expect(layers(sc(1, [{ module: PTO_TERRAIN_MODULE, params: { light: true, roads: true } }]), 'o')).toEqual(['boards/o.webp']);
  });

  it("a board entry's art adds a scenario base and overlays; layers a board lacks are left out", () => {
    expect(layers(sc(7), 'z', { overlays: ['rubble'] })).toEqual(['boards/z.webp', 'boards/z/rubble.webp']);
    expect(layers(sc(7), 'z', { overlays: ['no-such-layer'] })).toEqual(['boards/z.webp']);
    // Board u has no grain, so no grain overlay.
    expect(layers(sc(5), 'u')).toEqual(['boards/u.webp']);
  });

  it('LMA5 (snow on the ground) is drawn on the winter board', () => {
    const s = scenarioById('lma-5')!;
    expect(boardArtLayers(s, s.boards[0]!)).toEqual(['boards/y/winter.webp']);
  });

  it('every art layer a scenario names is one its board has', () => {
    for (const s of ALL_SCENARIOS)
      for (const b of s.boards) for (const l of [b.art?.base, ...(b.art?.overlays ?? [])]) if (l) expect(BOARD_ART_LAYERS[b.board], `${s.id} ${b.board} ${l}`).toContain(l);
  });
});
