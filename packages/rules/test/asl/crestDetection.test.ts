import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, acrossSide, aslConcealmentModules, aslCoreModules, crestDirs, crestLoc, piecesModule, statics, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * A12.15 Detection where IN a Depression and Crest status meet. A Location is the hex (with its sewer, building levels,
 * bridge, pillbox and cave: Index, Location), so units IN a Depression hex and units in Crest status there are in one
 * Location (A.6, B20.98): moving IN where the only enemy is concealed in Crest status, or into Crest status over a
 * concealed enemy IN, is moving into a concealed unit's Location. "A unit forced back to a Depression Location is placed
 * IN it—not in Crest status" (A12.15).
 *
 * Board u: a gully down hex column K (uK3, uK4, uK5 at level -1). The Germans move; the Russians are concealed.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const G: HexTerrainSpec = { terrain: 'open', features: ['gully'], elevation: -1 };
const SCENARIO = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const H = 'uK4';
const bed = (pieces: PieceSpec[], dice: number[] = []) =>
  makeEngine({ board: 'u', terrain: { uK3: G, uK4: G, uK5: G }, scenario: SCENARIO as never, modules: ASL, startPhase: 'MPh', pieces: [...pieces, { id: 'far', def: 'ru.447', side: 'ru', hex: 'uY10' }], counters: { [CZ_DEF_ID]: CZ_DEF }, ...(dice.length ? { dice } : {}) } as never);
const geo = () => {
  const { engine, state } = bed([]);
  const env = engine.env(state);
  const F = crestDirs(env, H)[0]!;
  return { F, front: acrossSide(statics(env).map, H, F)! };
};
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass', side: engine.currentDecision(s)!.owner }).state;
  return s;
};
const locOfP = (s: GameState, id: string) => {
  const l = s.pieces[id]!.loc as { hex: string; sub?: string };
  return l.sub ? `${l.hex}:${l.sub}` : l.hex;
};

describe('A12.15 Detection across IN and Crest status (one Location: A.6, B20.98)', () => {
  const { F, front } = geo();
  it('moving IN where the only enemy is concealed in Crest status: Detection, the mover forced back; next turn all move again', () => {
    const { engine, state } = bed([
      { id: 'r', def: 'ru.447', side: 'ru', hex: H, sub: `crest${F}` as never, tags: { concealed: true } },
      { id: 'rq', def: CZ_DEF_ID, side: 'ru', hex: H, sub: `crest${F}` as never },
      { id: 'g', def: 'ge.467', side: 'ge', hex: front },
    ]);
    let s = act(engine, state, { type: 'move.start', units: ['g'] } as never).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to: H } as never).state);
    expect(locOfP(s, 'g')).toBe(front);
    expect(s.pieces['r']!.tags['concealed']).toBeUndefined();
    const next = playTo(engine, s, 'ge', 'MPh');
    expect(engine.legalActions(next, 'ge').some((a) => a.type === 'move.start')).toBe(true);
  });

  it('entering Crest status over an enemy concealed IN the hex: Detection too', () => {
    const { engine, state } = bed([
      { id: 'r', def: 'ru.447', side: 'ru', hex: H, tags: { concealed: true } },
      { id: 'rq', def: CZ_DEF_ID, side: 'ru', hex: H },
      { id: 'g', def: 'ge.467', side: 'ge', hex: front },
    ]);
    let s = act(engine, state, { type: 'move.start', units: ['g'] } as never).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to: crestLoc(H, F) } as never).state);
    expect(locOfP(s, 'g')).toBe(front);
    expect(s.pieces['r']!.tags['concealed']).toBeUndefined();
  });

  it('a unit forced back to a Depression Location is placed IN it, not in Crest status', () => {
    const { engine, state } = bed([
      { id: 'r', def: 'ru.447', side: 'ru', hex: front, tags: { concealed: true } },
      { id: 'rq', def: CZ_DEF_ID, side: 'ru', hex: front },
      { id: 'g', def: 'ge.467', side: 'ge', hex: H, sub: `crest${F}` as never },
    ]);
    let s = act(engine, state, { type: 'move.start', units: ['g'] } as never).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to: front } as never).state);
    expect(s.pieces['r']!.tags['concealed']).toBeUndefined();
    expect(locOfP(s, 'g')).toBe(H);
  });
});
