import { describe, expect, it } from 'vitest';
import type { Action, Ctx, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, CZ_CA, CZ_CLAIM, TAG_LIFECYCLE, UNKNOWN_DEF_ID, aslConcealmentModules, aslCoreModules, czAt, hiddenUnitsModule, piecesModule, redactState, turnModule, type HexTerrainSpec, type SetupAction } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { GE_VS_BR, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A12.2 "CONCEALED 5/8" COUNTERS" and A12.11: the 5/8" "?" counter. "When a scenario OB gives a side a number of 1/2-inch '?'
 * counters, the player may choose some/all 5/8-inch '?' counters instead"; a stack holding a vehicle or Gun shows a 5/8"
 * counter; "a 5/8" Dummy stack can claim to be an Emplaced Gun (without Emplacement TEM) or a vehicle"; concealed vehicles,
 * Guns and 5/8" Dummies are placed with a Covered Arc (Q&A [K33] to A2.9, A12.3 & C3.2). The claim is its owner's secret: the
 * other side sees one 5/8" "?" of some height with a CA, whatever is beneath.
 */
const moveModule: RuleModule = {
  id: 'test.cz58',
  install(r) {
    r.action<Action & { id: string; hex: string }>({
      type: 'test.arrive',
      decisionKinds: ['phase'],
      resolve: (ctx: Ctx, a) => ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex } }),
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule, moveModule];
const AREA = ['zK5', 'zK6', 'zL5', 'zM5', 'zK1', 'zM1'];
const scenario = {
  ...GE_VS_BR,
  forces: [{ id: 'ge', side: 'ge', units: [], concealment: 6, setup: { kind: 'area', description: 'test', hexes: AREA } }],
  ssr: [{ module: 'hidden-units', params: { side: 'ge', quota: 1 }, text: 'HIP' }],
};
const woods = (...hexes: string[]): Record<string, HexTerrainSpec> => Object.fromEntries(hexes.map((h) => [h, { terrain: 'woods' }]));
const counters = { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF };
const bed = (pieces: PieceSpec[], terrain: Record<string, HexTerrainSpec> = woods('zK5', 'zK6', 'zL5'), phase = 'PFPh') =>
  makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: phase, counters, terrain, pieces, seed: 'cz58' });
const setupWhy = (pieces: PieceSpec[], extra: Partial<import('../../src').CzSetupAction>, placements: Record<string, string> = {}, terrain?: Record<string, HexTerrainSpec>) => {
  const { engine, state } = bed(pieces, terrain);
  return engine.env(state).query('setup.illegal', { side: 'ge', todo: Object.keys(placements), action: { type: 'setup.place', side: 'ge', decisionId: 'd', placements, ...extra } as SetupAction }, null);
};
const squad: PieceSpec = { id: 's1', def: 'ge.467', side: 'ge', hex: 'zK5' };
const crewGun = (hex: string, ca: number, tags: Record<string, boolean> = { concealed: true }): PieceSpec[] => [
  { id: 'c1', def: 'ge.228c', side: 'ge', hex, tags },
  { id: 'g', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca, emplaced: true, ...tags } },
];
const q5 = (id: string, hex: string, tags: Record<string, string | number> = {}): PieceSpec => ({ id, def: CZ5_DEF_ID, side: 'ge', hex, tags });
const q = (id: string, hex: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ge', hex });
const dummy58 = (hex: string, n: number, claim: 'vehicle' | 'gun', ca: number) => Array.from({ length: n }, (_, k) => q5(`d${k}`, hex, { [CZ_CLAIM]: claim, [CZ_CA]: ca }));
/** The British view of the German pieces in a hex. */
const seen = (s: GameState, engine: ReturnType<typeof bed>['engine'], hex: string) =>
  Object.values(redactState(engine, s, 'br').pieces)
    .filter((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.loc.hex === hex)
    .map((p) => ({ ...p }));

describe('A12.2, A12.11: setting up 5/8" Dummy stacks and 5/8" OB "?"', () => {
  it('a 5/8" Dummy stack of two claiming a vehicle, or an Emplaced Gun, in red terrain of the setup area', () => {
    expect(setupWhy([], { dummies58: { zK5: { n: 2, claim: 'vehicle', ca: 1 } } })).toBeNull();
    expect(setupWhy([], { dummies58: { zK5: { n: 3, claim: 'gun', ca: 4 } } })).toBeNull();
  });

  it('refused: out of red terrain (A12.12), a single "?" (footnote 18), no claim or CA (A12.11; Q&A to A2.9, A12.3 & C3.2), outside the setup area', () => {
    expect(setupWhy([], { dummies58: { zM5: { n: 2, claim: 'vehicle', ca: 1 } } })).toMatch(/not terrain listed in red.*A12\.12/);
    expect(setupWhy([], { dummies58: { zK5: { n: 1, claim: 'vehicle', ca: 1 } } })).toMatch(/footnote 18/);
    expect(setupWhy([], { dummies58: { zK5: { n: 2, claim: 'squad' as never, ca: 1 } } })).toMatch(/claims to be a vehicle or an Emplaced Gun/);
    expect(setupWhy([], { dummies58: { zK5: { n: 2, claim: 'gun', ca: 6 } } })).toMatch(/Covered Arc/);
    expect(setupWhy([], { dummies58: { zQ5: { n: 2, claim: 'gun', ca: 0 } } }, {}, woods('zQ5'))).toMatch(/not in your setup area/);
  });

  it('every OB "?" counts, 5/8" ones too: no more than the OB gives (A12.12)', () => {
    expect(setupWhy([], { dummies58: { zK5: { n: 4, claim: 'gun', ca: 0 }, zK6: { n: 2, claim: 'vehicle', ca: 0 } } })).toBeNull();
    expect(setupWhy([], { dummies58: { zK5: { n: 4, claim: 'gun', ca: 0 }, zK6: { n: 2, claim: 'vehicle', ca: 0 } }, dummies: { zL5: 2 } })).toMatch(/OB gives 6/);
  });

  it('one concealed stack per Location: a 5/8" Dummy stack takes no other "?" and no concealed unit there', () => {
    expect(setupWhy([], { dummies58: { zK5: { n: 2, claim: 'gun', ca: 0 } }, dummies: { zK5: 2 } })).toMatch(/takes no other "\?"/);
    expect(setupWhy([squad], { dummies58: { zK5: { n: 2, claim: 'gun', ca: 0 } }, concealed: ['s1'] }, { s1: 'zK5' })).toMatch(/takes no other "\?"/);
  });

  it('A12.2: the OB "?" over a stack may be taken 5/8"; only where an OB "?" goes over units', () => {
    expect(setupWhy([squad], { concealed: ['s1'], big: ['zK5'], bigCa: { zK5: 0 } }, { s1: 'zK5' })).toBeNull();
    expect(setupWhy([squad], { big: ['zK5'] }, { s1: 'zK5' })).toMatch(/No OB "\?" over units in zK5/);
  });

  it('the claim and CA live on the "?" pieces as lasting tags (TAG_LIFECYCLE)', () => {
    expect(TAG_LIFECYCLE[CZ_CLAIM]).toBe('lasting');
    expect(TAG_LIFECYCLE[CZ_CA]).toBe('lasting');
  });
});

describe('A12.2: what the other side sees of a 5/8" "?" stack', () => {
  it('one 5/8" stand-in with its height and CA, the claim nowhere in the view', () => {
    const { engine, state } = bed(dummy58('zK5', 2, 'vehicle', 1));
    const view = seen(state, engine, 'zK5');
    expect(view).toEqual([expect.objectContaining({ defId: UNKNOWN_DEF_ID, tags: { concealed: true, counters: 2, big: true, [CZ_CA]: 1 } })]);
    expect(JSON.stringify(redactState(engine, state, 'br'))).not.toMatch(/czClaim|vehicle/);
    // Its owner sees his own "?" pieces with their claim.
    expect(czAt(engine.env(state), 'zK5', 'ge').map((p) => p.tags[CZ_CLAIM])).toEqual(['vehicle', 'vehicle']);
  });

  it('a ½" stack stays ½" with no CA; a 5/8" OB "?" over Infantry shows 5/8" with the CA it was placed with (A12.2; Q&A to A2.9, A12.3 & C3.2)', () => {
    const half = bed([q('a', 'zK5'), q('b', 'zK5')]);
    expect(seen(half.state, half.engine, 'zK5')[0]!.tags).toEqual({ concealed: true, counters: 2 });
    const over = bed([{ ...squad, tags: { concealed: true } }, q5('a', 'zK5', { [CZ_CA]: 4 })]);
    expect(seen(over.state, over.engine, 'zK5')[0]!.tags).toEqual({ concealed: true, counters: 2, big: true, [CZ_CA]: 4 });
  });

  it('twins: a 5/8" "?" over a squad and a 5/8" Dummy stack claiming a vehicle, one height, one CA: the British view is the same', () => {
    const views = [[{ ...squad, tags: { concealed: true } }, q5('a', 'zK5', { [CZ_CA]: 2 })], dummy58('zK5', 2, 'vehicle', 2)].map((pieces) => {
      const { engine, state } = bed(pieces);
      return JSON.stringify(seen(state, engine, 'zK5'));
    });
    expect(views[1]).toBe(views[0]);
  });

  it('setup: an OB "?" taken 5/8" over Infantry alone is faced; over a Gun it takes the Gun\'s CA (A12.2)', () => {
    expect(setupWhy([squad], { concealed: ['s1'], big: ['zK5'] }, { s1: 'zK5' })).toMatch(/placed with a Covered Arc.*face the one in zK5/);
    expect(setupWhy([squad], { concealed: ['s1'], big: ['zK5'], bigCa: { zK5: 6 } }, { s1: 'zK5' })).toMatch(/six hexspines/);
    expect(setupWhy([squad], { concealed: ['s1'], big: ['zK5'], bigCa: { zK5: 2 } }, { s1: 'zK5' })).toBeNull();
    expect(setupWhy([squad], { concealed: ['s1'], bigCa: { zK5: 2 } }, { s1: 'zK5' })).toMatch(/No 5\/8" "\?" in zK5 to face/);
  });

  it('a stack holding a Gun is 5/8" by itself, even under a ½" "?", and shows the Gun\'s CA', () => {
    const { engine, state } = bed([...crewGun('zK5', 3), q('a', 'zK5')]);
    expect(seen(state, engine, 'zK5')[0]!.tags).toEqual({ concealed: true, counters: 3, big: true, [CZ_CA]: 3 });
  });

  it('twins: a real Gun and crew, a 5/8" Dummy claiming a Gun and one claiming a vehicle, one height, one CA: the British view is the same', () => {
    const views = [[...crewGun('zK5', 2), q5('a', 'zK5')], dummy58('zK5', 3, 'gun', 2), dummy58('zK5', 3, 'vehicle', 2)].map((pieces) => {
      const { engine, state } = bed(pieces);
      return JSON.stringify(seen(state, engine, 'zK5'));
    });
    expect(views[1]).toBe(views[0]);
    expect(views[2]).toBe(views[0]);
  });
});

describe('A12.2: the "?" a Gun stack gains is 5/8"', () => {
  it('a hidden Gun out of Concealment Terrain placed beneath a "?" (A12.34) gets a 5/8" one, its CA shown to the British', () => {
    const { engine, state } = bed([...crewGun('zK5', 4, { hip: true }), { id: 'w1', def: 'br.457', side: 'br', hex: 'zM1' }], woods('zL1', 'zL2', 'zM2'));
    const t = act(engine, state, { type: 'test.arrive', id: 'w1', hex: 'zCC5' } as never);
    const cz = czAt(engine.env(t.state), 'zK5', 'ge');
    expect(cz.map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
    expect(seen(t.state, engine, 'zK5')[0]!.tags).toEqual({ concealed: true, counters: 3, big: true, [CZ_CA]: 4 });
    // The event that created it names no claim, and the British stream shows no German "?" id.
    const created = (t.events as LoggedEvent[]).filter((e) => e.type === 'piece.created').map((e) => (e.payload as { piece: { defId: string; tags: object } }).piece);
    expect(created).toEqual([expect.objectContaining({ defId: CZ5_DEF_ID, tags: {} })]);
  });
});

describe('A12.11: a 5/8" Dummy stack never moves as Infantry', () => {
  it('its move is refused until it moves as the vehicle it claims; a ½" Dummy stack still moves', () => {
    const far: PieceSpec[] = [{ id: 'b9', def: 'br.457', side: 'br', hex: 'zA1' }, { id: 'g9', def: 'ge.467', side: 'ge', hex: 'zA10' }];
    const big = bed([...dummy58('zK5', 2, 'vehicle', 0), ...far], woods('zK5'), 'MPh');
    const d = big.engine.currentDecision(big.state)!;
    expect(big.engine.validate(big.state, { type: 'move.start', units: ['d0', 'd1'], side: 'ge', decisionId: d.id } as Action)).toMatch(/5\/8" Dummy stack moves as the vehicle it claims/);
    expect(big.engine.legalActions(big.state, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('d0'))).toBe(false);
    const half = bed([q('a', 'zK5'), q('b', 'zK5'), ...far], woods('zK5'), 'MPh');
    expect(half.engine.validate(half.state, { type: 'move.start', units: ['a', 'b'], side: 'ge', decisionId: half.engine.currentDecision(half.state)!.id } as Action)).toBeNull();
  });
});

describe('A2.9: Dummy stacks set up in the side\'s setup area', () => {
  it('a ½" Dummy stack outside it is refused as a 5/8" one is', () => {
    expect(setupWhy([], { dummies: { zK5: 2 } })).toBeNull();
    expect(setupWhy([], { dummies: { zQ5: 2 } }, {}, woods('zQ5'))).toMatch(/zQ5 is not in your setup area/);
  });
});
