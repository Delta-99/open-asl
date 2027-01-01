import { describe, expect, it } from 'vitest';
import { PTO_TERRAIN_MODULE, type ScenarioDef } from '@asl/rules';
import { ALL_SCENARIOS, BOARD_ART_LAYERS, boardArtLayers, scenarioById, staticsFor } from '../src';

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
    expect(layers(sc(7, [{ module: 'redraw-terrain', params: { terrain: { grain: 'open' } } }]))).toEqual(['boards/y.webp', 'boards/y/grain-oos.webp']);
    expect(layers(sc(5, [{ module: 'terrain-override', params: { terrain: { grain: 'flooded' } } }]))).toEqual(['boards/y.webp']);
  });

  it('grain an SSR makes a hill keeps its art in any month: the LOS is traced over the field drawing (SK4 1.1.1, 3.2.1)', () => {
    const hills = [{ module: 'redraw-terrain', params: { terrain: { grain: 'open' }, elevation: 1 } }];
    expect(layers(sc(7, hills))).toEqual(['boards/y.webp']);
    expect(layers(sc(11, hills))).toEqual(['boards/y.webp', 'boards/y/orchard-oos.webp']);
    for (const b of scenarioById('lma-7')!.boards) expect(boardArtLayers(scenarioById('lma-7')!, b)).toEqual([`boards/${b.board}.webp`]);
  });

  it('T5 SSR 2: hills 534 and 547 are drawn as ground-level Marsh by the scenario overlay on board 3 only (ASLRB B16)', () => {
    const t5 = scenarioById('asl-classic-t5')!;
    const [b3, b5] = ['3', '5'].map((b) => t5.boards.find((e) => e.board === b)!);
    expect(BOARD_ART_LAYERS['3']).toContain('t5-marsh');
    expect(boardArtLayers(t5, b3!)).toEqual(['boards/3.webp', 'boards/3/t5-marsh.webp']);
    expect(boardArtLayers(t5, b5!)).toEqual(['boards/5.webp']);
    // Every hex the overlay paints is Marsh on the map; no other scenario draws it.
    const marsh = [...staticsFor(t5, { los: 'grid' }).map.hexes()].filter((h) => h.terrain === 'marsh');
    expect(marsh.map((h) => h.id)).toContain('3I10');
    expect(marsh.every((h) => h.board === '3' && !h.elevation)).toBe(true);
    for (const s of ALL_SCENARIOS) if (s.id !== t5.id) for (const b of s.boards) expect(boardArtLayers(s, b)).not.toContain('boards/3/t5-marsh.webp');
  });

  it('LMA7: a level 1 field-hill hex whose field art stops short of the next hex sees past it over the open ground', () => {
    // AA5 sits at the tip of board t's field: the thread to X4 leaves the field (the Crest Line) inside AA5 and crosses
    // only open ground in Z4 (SK4 3.2.1). From AA4, deep in the field, the thread crosses a second Crest Line.
    const map = staticsFor(scenarioById('lma-7')!).map;
    expect(map.hex('tZ4')?.elevation).toBe(1);
    expect(map.los('tAA5', 'tX4').clear).toBe(true);
    expect(map.los('tAA4', 'tX4').clear).toBe(false);
  });

  it('snow on the ground draws the winter board, with no season overlays (its grain and orchards are already bare)', () => {
    expect(layers(sc(1, [], { ground: 'snow' }))).toEqual(['boards/y/winter.webp']);
  });

  it('boards 2–5 have winter art for Ground Snow and Deep Snow (E3.72, E3.73); board 1 has none and keeps its own', () => {
    for (const b of ['2', '3', '4', '5']) {
      expect(layers(sc(1, [], { ground: 'snow' }), b)).toEqual([`boards/${b}/winter.webp`]);
      expect(layers(sc(2, [], { ground: 'deepSnow' }), b)).toEqual([`boards/${b}/winter.webp`]);
      expect(layers(sc(7), b)).toEqual([`boards/${b}.webp`]);
    }
    expect(layers(sc(1, [], { ground: 'snow' }), '1')).toEqual(['boards/1.webp']);
  });

  it('PTO Terrain (SK4 8.2) draws the PTO board, but not where roads exist by SSR (the PTO art has none)', () => {
    expect(layers(sc(9, [{ module: PTO_TERRAIN_MODULE }]), 'o')).toEqual(['boards/o/pto.webp']);
    expect(layers(sc(1, [{ module: PTO_TERRAIN_MODULE, params: { light: true, roads: true } }]), 'o')).toEqual(['boards/o.webp']);
  });

  it('Light jungle keeps the ETO board: the PTO art fills every jungle hex, but Light jungle blocks LOS only by its woods outline (SK4 8.2.1)', () => {
    expect(layers(sc(9, [{ module: PTO_TERRAIN_MODULE, params: { light: true } }]), 'o')).toEqual(['boards/o.webp']);
    expect(layers(sc(9, [{ module: PTO_TERRAIN_MODULE, params: { interiorDense: true } }]), 'o')).toEqual(['boards/o.webp']);
  });

  it("a board entry's art adds a scenario base and overlays; layers a board lacks are left out", () => {
    expect(layers(sc(7), 'z', { overlays: ['s18'] })).toEqual(['boards/z.webp', 'boards/z/s18.webp']);
    expect(layers(sc(7), 'z', { overlays: ['no-such-layer'] })).toEqual(['boards/z.webp']);
    // Board u has no grain, so no grain overlay.
    expect(layers(sc(5), 'u')).toEqual(['boards/u.webp']);
  });

  it('LMA5 (snow on the ground) is drawn on the winter board', () => {
    const s = scenarioById('lma-5')!;
    expect(boardArtLayers(s, s.boards[0]!)).toEqual(['boards/y/winter.webp']);
  });

  it('Light jungle on the PTO art comes only with a scenario overlay that draws it (SK4 8.2.1)', () => {
    const bare: string[] = [];
    for (const s of ALL_SCENARIOS) {
      const p = s.ssr.find((x) => x.module === PTO_TERRAIN_MODULE)?.params as { light?: boolean; interiorDense?: boolean } | undefined;
      if (!p?.light && !p?.interiorDense) continue;
      for (const b of s.boards) if (boardArtLayers(s, b)[0]?.endsWith('/pto.webp') && !b.art?.overlays?.length) bare.push(`${s.id} ${b.board}`);
    }
    expect(bare).toEqual([]);
  });

  it('every art layer a scenario names is one its board has', () => {
    for (const s of ALL_SCENARIOS)
      for (const b of s.boards) for (const l of [b.art?.base, ...(b.art?.overlays ?? [])]) if (l) expect(BOARD_ART_LAYERS[b.board], `${s.id} ${b.board} ${l}`).toContain(l);
  });
});
