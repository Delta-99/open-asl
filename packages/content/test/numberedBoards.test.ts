import { describe, expect, it } from 'vitest';
import { availableBoards, boardHexes, buildMap } from '../src';
import { decodeRaster } from '../src/los';
import { LOS_1 } from '../src/generated/los-1';
import { LOS_2 } from '../src/generated/los-2';
import { LOS_3 } from '../src/generated/los-3';
import { LOS_4 } from '../src/generated/los-4';
import { LOS_5 } from '../src/generated/los-5';
import { LOS_22 } from '../src/generated/los-22';
import boards from '../src/generated/boards.json';

/*
 * Geomorphic boards 1–5 and 22, imported from VASL (tools/vasl-import). Each hex checked here was looked at on the board
 * art; many are the rulebook's own examples.
 */

const RASTERS = { 1: LOS_1, 2: LOS_2, 3: LOS_3, 4: LOS_4, 5: LOS_5, 22: LOS_22 };
const NUMBERED = Object.keys(RASTERS);
/**
 * Every VASL terrain code these boards' rasters hold, and what it is: anything else would be terrain the import does not know.
 * 0 Open Ground, 15 shellholes, 24 grain, 25 brush, 30 gully, 32 shallow stream, 40–42 stone building (single story, "1
 * Level", "2 Level"), 50/51 wooden building, 60 woods, 63 orchard, 65/66 dirt and paved road, 72 wall, 73 hedge, 75 cliff, 82
 * single-hex stone bridge, 203 a hex of separate wooden buildings.
 */
const KNOWN = new Set([0, 15, 24, 25, 30, 32, 40, 41, 42, 50, 51, 60, 63, 65, 66, 72, 73, 75, 82, 203]);
const data = boards as unknown as Record<string, { hexsides?: [string, string, string][] }>;

const ids = (b: string, list: string) => list.split(' ').map((h) => `${b}${h}`);
const sides = (b: string, kind: string) => (data[b]!.hexsides ?? []).filter((s) => s[2] === kind).map(([x, y]) => `${x.slice(b.length)}-${y.slice(b.length)}`);

describe('geomorphic boards 1–5 and 22', () => {
  it('are bundled, each with its 346 hexes and a raster of known terrain only', () => {
    for (const b of NUMBERED) {
      expect(availableBoards(), b).toContain(b);
      expect(Object.keys(boardHexes(b)), b).toHaveLength(346);
      expect([...buildMap([{ board: b, x: 0, y: 0 }]).hexes()], b).toHaveLength(346);
      const r = decodeRaster(b, RASTERS[b as unknown as keyof typeof RASTERS]);
      // At the size of the board art: boards 1–5 redrawn on the high-resolution art, board 22 read from the terrain its
      // drawn art is painted from.
      expect([r.w, r.h], b).toEqual([3600, 1290]);
      expect([...new Set(r.terrain)].filter((c) => !KNOWN.has(c)), b).toEqual([]);
    }
  });

  it('board 1: the village, its stone and wooden buildings, roads and manholes (B8.1)', () => {
    const m = buildMap([{ board: '1', x: 0, y: 0 }]);
    const t = (h: string) => m.hex(`1${h}`)!;
    for (const h of ['X3', 'W4', 'U3', 'P7', 'J4']) expect(t(h).terrain, h).toBe('building-stone');
    for (const h of ['D4', 'F1', 'G1', 'K7', 'Z1']) expect(t(h).terrain, h).toBe('building-wood');
    for (const h of ['C2', 'B6', 'J9']) expect(t(h).terrain, h).toBe('woods');
    expect(t('Y9').features).toContain('road:paved');
    expect(t('F2').terrain).toBe('open');
    // B8.1: "any hex marked with a black circle (EX: 1AA5 ...)".
    expect(t('AA5').features).toContain('manhole');
    expect([...m.hexes()].filter((h) => h.features.includes('manhole')).map((h) => h.id).sort()).toEqual(
      ids('1', 'AA5 E4 H5 K5 L7 N4 Q3 Q6 T2 T4 T7 U3 V2 W4 W5 X2 X4 Y3 Y5 Y7 Z7').sort(),
    );
    expect(data['1']!.hexsides ?? []).toEqual([]);
    // A building blocks the ground-level LOS across it.
    expect(m.los('1W3', '1Z4').clear).toBe(false);
  });

  it('board 2: Hill 621 to level 3, Hill 538 to level 2, the cliffs of B11.1, walls, a hedge, shellholes (B2.1)', () => {
    const m = buildMap([{ board: '2', x: 0, y: 0 }]);
    const level = (h: string) => m.hex(`2${h}`)!.elevation ?? 0;
    expect(ids('2', 'J4 K5 M5 N5 O5 P5 Q6').map((h) => m.hex(h)!.elevation)).toEqual([3, 3, 3, 3, 3, 3, 3]);
    // B1.14: 2L4, L5 and K5 are hill hexes of Open Ground.
    expect([level('L4'), level('L5'), level('K5')]).toEqual([1, 2, 3]);
    for (const h of ['L4', 'L5', 'K5', 'B1']) expect(m.hex(`2${h}`)!.terrain, h).toBe('open');
    expect([level('BB6'), level('AA6'), level('DD1'), level('EE1')]).toEqual([2, 2, 1, 0]);
    expect(m.hex('2EE1')!.terrain).toBe('grain');
    expect(Math.max(...[...m.hexes()].map((h) => h.elevation ?? 0))).toBe(3);
    // B11.1: "Examples of cliff hexsides are 2W5-V4 ...".
    expect(sides('2', 'cliff')).toContain('V4-W5');
    expect(sides('2', 'cliff')).toHaveLength(27);
    expect(sides('2', 'wall').sort()).toEqual('D4-D5 D5-E5 E4-E5 E5-E6 E5-F4 E5-F5 H0-I1 H1-I1 I1-J0 I1-J1 U7-U8 U8-V7 U8-V8 V7-V8'.split(' ').sort());
    expect(sides('2', 'hedge').sort()).toEqual(['T1-U2', 'U1-U2', 'U1-V1']);
    // B2.1: "2U6 is an example of a shellhole"; B1.11: a road such as 2W8.
    expect(m.hex('2U6')!.terrain).toBe('shellholes');
    expect(m.hex('2W8')!.features).toContain('road:dirt');
    expect(m.hex('2I9')!.terrain).toBe('building-wood');
  });

  it('board 3: hills 547, 534, 522 and 498 to level 2, the cliff of B11.1, walls and hedges', () => {
    const m = buildMap([{ board: '3', x: 0, y: 0 }]);
    for (const h of ['E3', 'D3', 'I7', 'J7', 'W6', 'DD2']) expect(m.hex(`3${h}`)!.elevation, h).toBe(2);
    expect(Math.max(...[...m.hexes()].map((h) => h.elevation ?? 0))).toBe(2);
    // B11.1: "... 3D3-C4 ...".
    expect(sides('3', 'cliff')).toEqual(['C4-D3']);
    expect(sides('3', 'wall')).toHaveLength(27);
    expect(sides('3', 'hedge')).toHaveLength(25);
    expect(sides('3', 'hedge')).toContain('P3-Q4');
    expect(m.hex('3M2')!.terrain).toBe('building-stone');
    expect(m.hex('3Q3')!.terrain).toBe('shellholes');
    expect(m.hex('3K2')!.terrain).toBe('grain');
  });

  it('board 4: walls and hedges, grain, woods', () => {
    const m = buildMap([{ board: '4', x: 0, y: 0 }]);
    expect(sides('4', 'wall')).toEqual(expect.arrayContaining(['I1-J0', 'I1-J1', 'I2-J1', 'I2-J2', 'N6-O7', 'O7-O8']));
    expect(sides('4', 'hedge')).toEqual(expect.arrayContaining(['P1-Q1', 'Q2-Q3', 'Y7-Y8', 'DD6-DD7']));
    for (const h of ['J6', 'W5', 'C1']) expect(m.hex(`4${h}`)!.terrain, h).toBe('grain');
    for (const h of ['H2', 'I5', 'R1']) expect(m.hex(`4${h}`)!.terrain, h).toBe('woods');
    expect(m.hex('4S3')!.terrain).toBe('shellholes');
    // The wall from I1 to J2 is an obstacle to a LOS across it (B9.2); one passing south of it is clear.
    expect(m.los('4H2', '4K1')).toMatchObject({ clear: false, obstacle: { terrain: 'wall' } });
    expect(m.los('4H3', '4K3').clear).toBe(true);
    expect(m.hexside('4I2', '4J1')).toEqual([{ kind: 'wall' }]);
  });

  it('board 5: the gully at level -1 (B19), its gully-woods hexes and three stone bridges; a Woods-Road', () => {
    const m = buildMap([{ board: '5', x: 0, y: 0 }]);
    const gully = [...m.hexes()].filter((h) => h.features.includes('gully')).map((h) => h.id);
    expect(gully.sort()).toEqual(ids('5', 'W2 W9 X2 X8 Y3 Y8 Z2 Z8 Z9 AA3 AA10 BB2 BB9 CC3 CC9 DD2 DD8 EE2 EE8 FF1 FF7').sort());
    for (const h of gully) expect(m.hex(h)!.elevation, h).toBe(-1);
    // B19.21: "A combination gully-woods hex (5Z8) is still a one level obstacle".
    expect(m.hex('5Z8')!.terrain).toBe('woods');
    expect(m.hex('5Y3')!.terrain).toBe('open');
    for (const h of ['Y8', 'Z9', 'EE2']) expect(m.hex(`5${h}`)!.features, h).toEqual(expect.arrayContaining(['bridge:stone', 'road:dirt']));
    expect(m.hex('5K3')!.features).toContain('woods-road');
    expect(Math.max(...[...m.hexes()].map((h) => h.elevation ?? 0))).toBe(0);
  });

  it('board 22: the stream at level -1 (B20), its remnants, stone bridges, orchards, brush, walls and hedges', () => {
    const m = buildMap([{ board: '22', x: 0, y: 0 }]);
    const stream = [...m.hexes()].filter((h) => h.features.includes('stream')).map((h) => h.id);
    expect(stream.sort()).toEqual(ids('22', 'K2 L2 M3 M4 N4 O5 O6 P6 Q7 R7 R8 S9 T8 U9 V9').sort());
    for (const h of stream) expect(m.hex(h)!.elevation, h).toBe(-1);
    // B20.1: the stream ends in K1 and W10, which it enters through one hexside only: no stream hexes, at ground level.
    for (const h of ['K1', 'W10']) expect(m.hex(`22${h}`), h).toMatchObject({ terrain: 'open', features: [] });
    expect(m.hex('22K1')!.elevation ?? 0).toBe(0);
    for (const h of ['K2', 'R7']) expect(m.hex(`22${h}`)!.features, h).toEqual(expect.arrayContaining(['bridge:stone', 'road:paved']));
    expect([...m.hexes()].filter((h) => h.terrain === 'orchard').map((h) => h.id).sort()).toEqual(ids('22', 'P5 Q3 Q6 R6 S10').sort());
    for (const h of ['C1', 'B7', 'L3', 'CC3']) expect(m.hex(`22${h}`)!.terrain, h).toBe('brush');
    expect(sides('22', 'hedge')).toHaveLength(16);
    expect(sides('22', 'wall')).toHaveLength(20);
    expect(sides('22', 'wall')).toContain('P3-Q3');
    expect(m.hex('22F4')!.building).toEqual({ upper: 2, stairwell: 'printed' });
    expect(m.hex('22C4')!.features).toContain('manhole');
    // B20.1: "Non-stream remnants such as those in 22J0 and X10": woods hexes with a stream remnant from the board edge,
    // drawn below ground (as the stream) beside the J0-K1 and W10-X10 hexsides, which they do not cross.
    const r = decodeRaster('22', LOS_22);
    const below = (x0: number, x1: number, y0: number, y1: number) => {
      let n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (r.terrain[y * r.w + x] === 32 && r.elevation![y * r.w + x] === -1) n++;
      return n;
    };
    for (const h of ['J0', 'X10']) expect(m.hex(`22${h}`)!.terrain, h).toBe('woods');
    expect(below(1030, 1072, 0, 30)).toBeGreaterThan(100); // J0, along its top edge
    expect(below(2525, 2570, 1260, 1290)).toBeGreaterThan(100); // X10, along its bottom edge
    // D10.1 EX: the firer in O2 cannot trace a LOS to the centre of R1, though O2 sees S2 past it.
    expect(m.los('22O2', '22R1').clear).toBe(false);
    expect(m.los('22O2', '22S2').clear).toBe(true);
  });
});
