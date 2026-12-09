import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, VOL_BREAK_DECISION, aslConcealmentModules, aslCoreModules, czAt, hiddenUnitsModule, hideIllegal, piecesModule, redactState, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { P as MP, type CasualtyFn, type UnitFn } from '../../src/sk1/morale';
import { fortCounters, type CounterDef, type FortPlacement } from '../../src';

/*
 * A hidden unit's acts (ASLRB A12.31 with its errata "or if placed on board voluntarily", A12.32, A12.14, A12.141; Q&A [K33]
 * to A12.14 & A12.3: "revealed" is the involuntary forfeiture; a hidden unit may sacrifice HIP and become concealed at any
 * time, and to perform a listed activity it must not be HIP; Q&A [K33] to A1.31, A12.3 & A12.32: a HIP squad and leader are
 * both placed on board to Deploy). Each act first places the unit beneath a "?" in the same transition; the Concealment Table
 * then decides as for any concealed unit.
 *
 * Board z is Open Ground but for the woods set here: zK5 to zK9 is 4 hexes, zK5 to zCC5 18. The card lets the Russian hide
 * units in zA10 unless a test says otherwise (where the other side's Strip window could open, A12.14).
 */
/** Test actions: a unit put beneath an entrenchment (then hidden again), and Fortification counters placed outright. */
const testModule: RuleModule = {
  id: 'test.hipActs',
  install(r) {
    r.action<Action & { id: string; hex: string }>({
      type: 'test.beneath',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex, pos: { ent: 'foxhole' } } });
        ctx.emit('piece.tagged', { id: a.id, tags: { hip: true } });
      },
    });
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule, testModule];
const COUNTERS: Record<string, CounterDef> = {
  [CZ_DEF_ID]: CZ_DEF,
  'ru.L80': { id: 'ru.L80', nationality: 'ru', kind: 'leader', morale: 8, brokenMorale: 8, leadership: 0, selfRally: true } as CounterDef,
};
const woods = (...hexes: string[]): Record<string, HexTerrainSpec> => Object.fromEntries(hexes.map((h) => [h, { terrain: 'woods' }]));
const scenario = (first: string, hexes: string[] = ['zA10']) => ({
  firstSide: first,
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [{ id: 'ru', side: 'ru', units: [], setup: { kind: 'area', description: 'test', hexes } }],
  ssr: [{ module: 'hidden-units', params: { side: 'ru', quota: 2 }, text: 'HIP' }],
});
const bed = (pieces: PieceSpec[], opts: { phase?: string; first?: string; terrain?: Record<string, HexTerrainSpec>; dice?: number[]; board?: string; spots?: string[] } = {}) =>
  makeEngine({
    board: opts.board ?? 'z',
    scenario: scenario(opts.first ?? 'ru', opts.spots) as never,
    modules: ASL,
    startPhase: opts.phase ?? 'PFPh',
    counters: COUNTERS,
    terrain: opts.terrain ?? woods('zK5'),
    pieces,
    ...(opts.dice ? { dice: opts.dice } : {}),
  });
const hidden = (id: string, def: string, hex: string, side = 'ru'): PieceSpec => ({ id, def, side, hex, tags: { hip: true } });
const types = (t: { events: unknown[] }, type: string) => (t.events as LoggedEvent[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const concealed = (s: GameState, id: string) => s.pieces[id]!.tags['concealed'] === true;
const isHid = (s: GameState, id: string) => s.pieces[id]!.tags['hip'] === true;
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
/** A view as the other seat holds it, its keys sorted and decision ids opaque (the event count differs with the setup). */
const canon = (x: unknown): string =>
  JSON.stringify(x, (k, v) => (k === 'id' && typeof v === 'string' && /^d\d+$/.test(v) ? 'd' : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((key) => [key, (v as Record<string, unknown>)[key]])) : v));
const fire = (engine: Engine, s: GameState, units: string[], target: string, sw: string[] = []) => act(engine, s, { type: 'fire', decl: { units, sw, target } } as never);

describe('A12.31, A12.14 Case B: a hidden unit that fires is placed beneath a "?", and the Table decides', () => {
  // The hidden 4-4-7 in the woods of zK5 fires at a broken German in zK7; the only Good Order German is `watcher`.
  const run = (watcher: string) => {
    const { engine, state } = bed([
      hidden('r1', 'ru.447', 'zK5'),
      { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r1', tags: { hip: true } },
      hidden('l1', 'ru.L80', 'zK5'),
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK7', tags: { broken: true } },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: watcher },
    ]);
    return { engine, t: fire(engine, state, ['r1'], 'zK7') };
  };

  it('fire with the nearest Good Order enemy in LOS 18 hexes off: it keeps the "?" it came out beneath; nothing is revealed', () => {
    const { engine, t } = run('zCC5');
    expect(isHid(t.state, 'r1')).toBe(false);
    expect(concealed(t.state, 'r1')).toBe(true);
    expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(1);
    expect(types(t, 'sk4.concealment.gained').map((p) => p['reason'])).toEqual(['hipAct']);
    expect(types(t, 'sk4.concealment.lost')).toEqual([]);
    expect(types(t, 'sk2.hip.unitRevealed')).toEqual([]);
  });

  it('fire with a Good Order enemy in LOS within 16 hexes: beneath a "?" first, which the fire then costs it (Case B)', () => {
    const { engine, t } = run('zK9');
    expect(isHid(t.state, 'r1')).toBe(false);
    expect(concealed(t.state, 'r1')).toBe(false);
    expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(0);
    expect(types(t, 'sk4.concealment.gained').map((p) => p['reason'])).toEqual(['hipAct']);
    expect(types(t, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['fire']);
    expect(types(t, 'sk2.hip.unitRevealed')).toEqual([]);
  });

  it('A12.33 "a unit therein loses its concealment": the hidden foxhole it fires from stays hidden with the "?" it keeps, and is revealed once that "?" is lost', () => {
    // No Good Order German within 16 hexes: A12.33's LOS reveal never applies here, only the unit's own concealment does.
    const { engine, state } = bed([hidden('r1', 'ru.447', 'zK5'), { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK7', tags: { broken: true } }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zCC5' }]);
    let s = act(engine, state, { type: 'test.beneath', id: 'r1', hex: 'zK5' } as never).state;
    s = act(engine, s, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'foxhole', hex: 'zK5', capacity: 1, hidden: true }] } as never).state;
    expect(isHid(s, 'r1')).toBe(true);
    s = fire(engine, s, ['r1'], 'zK7').state;
    expect([concealed(s, 'r1'), fortCounters(engine.env(s))[0]!.revealed]).toEqual([true, undefined]);
    s = act(engine, s, { type: 'conceal.drop', units: ['r1'] } as never).state;
    expect([concealed(s, 'r1'), fortCounters(engine.env(s))[0]!.revealed]).toEqual([false, true]);
  });

  it('A12.2, A12.3: the weapon it holds comes out with it; a hidden leader in the Location that does not act stays hidden', () => {
    const { t } = run('zCC5');
    expect(isHid(t.state, 'lmg')).toBe(false);
    expect(isHid(t.state, 'l1')).toBe(true);
    expect(concealed(t.state, 'l1')).toBe(false);
  });

  it('a hidden leader directing the fire comes out beneath a "?" with it (A12.14 "directs fire")', () => {
    const { engine, state } = bed([
      hidden('r1', 'ru.447', 'zK5'),
      hidden('l1', 'ru.L80', 'zK5'),
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK7', tags: { broken: true } },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zCC5' },
    ]);
    const t = act(engine, state, { type: 'fire', decl: { units: ['r1'], sw: [], target: 'zK7', directors: ['l1'] } } as never);
    expect([isHid(t.state, 'r1'), isHid(t.state, 'l1')]).toEqual([false, false]);
    expect([concealed(t.state, 'r1'), concealed(t.state, 'l1')]).toEqual([true, true]);
  });
});

describe('A12.31 Case C: Deploy and Recombine by hidden units (Q&A [K33] to A1.31, A12.3 & A12.32; A12.141)', () => {
  // German RPh (the ATTACKER Deploys, A1.31): a hidden 4-6-7 and 8-0 in the woods of zK5.
  const deploy = (watcher: string, dice: number[]) => {
    const { engine, state } = bed(
      [hidden('g', 'ge.467', 'zK5', 'ge'), hidden('gl', 'ge.L80', 'zK5', 'ge'), { id: 'r1', def: 'ru.447', side: 'ru', hex: watcher }],
      { phase: 'RPh', first: 'ge', dice: [3, 4, ...dice] },
    );
    return { engine, t: act(engine, state, { type: 'rally.deploy', unit: 'g', leader: 'gl' } as never) };
  };
  const halves = (s: GameState) => Object.values(s.pieces).filter((p) => p.defId === 'ge.247').map((p) => p.id).sort();

  it('Deploy out of every Good Order enemy LOS within 16 hexes: both HS and the leader keep the "?" they came out beneath', () => {
    const { engine, t } = deploy('zCC5', [1, 1]);
    const hs = halves(t.state);
    expect(hs).toHaveLength(2);
    for (const id of [...hs, 'gl']) expect([id, isHid(t.state, id), concealed(t.state, id)]).toEqual([id, false, true]);
    expect(types(t, 'sk4.concealment.lost')).toEqual([]);
    expect(types(t, 'sk2.hip.unitRevealed')).toEqual([]);
    expect(czAt(engine.env(t.state), 'zK5', 'ge')).toHaveLength(1);
  });

  it('Deploy in a Good Order enemy LOS within 16 hexes: the attempt costs both the "?", pass or fail (A12.141)', () => {
    const pass = deploy('zK9', [1, 1]);
    for (const id of [...halves(pass.t.state), 'gl']) expect([id, isHid(pass.t.state, id), concealed(pass.t.state, id)]).toEqual([id, false, false]);
    expect(types(pass.t, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['deploy']);
    const fail = deploy('zK9', [6, 6]);
    expect(halves(fail.t.state)).toEqual([]);
    expect([concealed(fail.t.state, 'g'), concealed(fail.t.state, 'gl'), isHid(fail.t.state, 'g')]).toEqual([false, false, false]);
  });

  it('two hidden HS Recombine under a hidden leader out of every LOS: the squad and leader stay beneath a "?"', () => {
    const { engine, state } = bed(
      [hidden('h1', 'ge.247', 'zK5', 'ge'), hidden('h2', 'ge.247', 'zK5', 'ge'), hidden('gl', 'ge.L80', 'zK5', 'ge'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zCC5' }],
      { phase: 'RPh', first: 'ge', dice: [3, 4] },
    );
    const t = act(engine, state, { type: 'rally.recombine', units: ['h1', 'h2'], leader: 'gl' } as never);
    expect(t.state.pieces['h1']!.defId).toBe('ge.467');
    expect([isHid(t.state, 'h1'), concealed(t.state, 'h1'), concealed(t.state, 'gl')]).toEqual([false, true, true]);
    expect(czAt(engine.env(t.state), 'zK5', 'ge')).toHaveLength(1);
  });
});

describe('A12.31, Q&A [K33] to A12.14 & A12.3: "Come out beneath a \'?\'"', () => {
  const pieces = (): PieceSpec[] => [
    hidden('r1', 'ru.447', 'zK5'),
    { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r1', tags: { hip: true } },
    hidden('l1', 'ru.L80', 'zK5'),
    { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zB2' },
    { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK9' },
  ];

  it('free and no activity: the unit comes out beneath a "?" even in a Good Order enemy LOS within 16 hexes, and keeps it', () => {
    const { engine, state } = bed(pieces());
    const t = act(engine, state, { type: 'hip.comeOut', units: ['r1'] } as never);
    expect([isHid(t.state, 'r1'), concealed(t.state, 'r1'), isHid(t.state, 'lmg'), isHid(t.state, 'l1')]).toEqual([false, true, false, true]);
    expect(types(t, 'sk4.concealment.gained').map((p) => p['reason'])).toEqual(['comeOut']);
    expect(types(t, 'sk4.concealment.lost')).toEqual([]);
    expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(1);
    // Still the Russian's PFPh: the squad may fire, and then the Table costs it the "?" (Case B).
    const f = fire(engine, t.state, ['r1'], 'zK9');
    expect(concealed(f.state, 'r1')).toBe(false);
  });

  it('greyed with the reason: not hidden, not one\'s own, several Locations; a hidden vehicle comes out too (beneath a 5/8" "?", A12.2)', () => {
    // (zK4 is woods too: a hidden unit in Open Ground in a Good Order enemy's LOS would already be revealed.)
    const { engine, state } = bed([...pieces(), hidden('h2', 'ru.447', 'zK4'), { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'zK5', tags: { hip: true, vca: 0, ca: 0 } }, hidden('gh', 'ge.467', 'zP3', 'ge')], { terrain: woods('zK5', 'zK4') });
    expect(check(engine, state, { type: 'hip.comeOut', units: ['r1'] })).toBeNull();
    expect(check(engine, state, { type: 'hip.comeOut', units: ['r1', 'l1'] })).toBeNull();
    expect(check(engine, state, { type: 'hip.comeOut', units: ['r2'] })).toBe('Not hidden');
    expect(check(engine, state, { type: 'hip.comeOut', units: ['gh'] })).toBe('gh is not yours');
    expect(check(engine, state, { type: 'hip.comeOut', units: ['r1', 'h2'] })).toBe('One Location at a time');
    expect(check(engine, state, { type: 'hip.comeOut', units: ['t34'] })).toBeNull();
    expect(check(engine, state, { type: 'hip.comeOut', units: ['r1', 't34'] })).toBeNull();
    expect(check(engine, state, { type: 'hip.comeOut', units: [] })).toMatch(/Choose/);
  });

  it('in the other side\'s decision too (A12.14 "at any time"): the German\'s Defensive First Fire question', () => {
    const { engine, state } = bed([hidden('r1', 'ru.447', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK9' }], { phase: 'MPh', first: 'ge', spots: ['zK5'] });
    let s = act(engine, state, { type: 'move.start', units: ['g1'] } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'zK8' } as never).state;
    const d = engine.currentDecision(s)!;
    expect(d).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const t = act(engine, s, { type: 'hip.comeOut', units: ['r1'] } as never);
    expect(concealed(t.state, 'r1')).toBe(true);
    expect(engine.currentDecision(t.state)?.kind).toBe('firstFire');
  });
});

describe('A12.14 "is designated as an Opportunity Firer" by a hidden unit', () => {
  it('in a Good Order enemy LOS within 16 hexes: beneath a "?", then the designation costs it; out of every such LOS it stays hidden (A7.25)', () => {
    const near = bed([hidden('r1', 'ru.447', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK9' }]);
    const t = act(near.engine, near.state, { type: 'fire.opportunity', units: ['r1'] } as never);
    expect([isHid(t.state, 'r1'), concealed(t.state, 'r1')]).toEqual([false, false]);
    expect(types(t, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['opportunity']);
    const far = bed([hidden('r1', 'ru.447', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zCC5' }]);
    const u = act(far.engine, far.state, { type: 'fire.opportunity', units: ['r1'] } as never);
    expect(isHid(u.state, 'r1')).toBe(true);
  });

  it('a concealed unit designated in such a LOS loses its "?"; out of it keeps it (A12.14)', () => {
    const cz = (hex: string): PieceSpec => ({ id: 'q', def: CZ_DEF_ID, side: 'ru', hex });
    const near = bed([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }, cz('zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK9' }]);
    expect(concealed(act(near.engine, near.state, { type: 'fire.opportunity', units: ['r1'] } as never).state, 'r1')).toBe(false);
    const far = bed([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }, cz('zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zCC5' }]);
    expect(concealed(act(far.engine, far.state, { type: 'fire.opportunity', units: ['r1'] } as never).state, 'r1')).toBe(true);
  });
});

describe('A12.141 Case C acts by a hidden unit', () => {
  it('entrenching out of every Good Order enemy LOS within 16 hexes: beneath a "?", kept; within 16, lost', () => {
    const run = (watcher: string) => {
      const { engine, state } = bed([hidden('r1', 'ru.447', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: watcher }], { dice: [6, 6] });
      return act(engine, state, { type: 'entrench.attempt', loc: 'zK5', attempts: [{ unit: 'r1' }] } as never);
    };
    const far = run('zCC5');
    expect([isHid(far.state, 'r1'), concealed(far.state, 'r1')]).toEqual([false, true]);
    const near = run('zK9');
    expect([isHid(near.state, 'r1'), concealed(near.state, 'r1')]).toEqual([false, false]);
    expect(types(near, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['entrench']);
  });
});

describe('A12.32 "even ... to change a CA", A12.141 "change CA": a hidden Gun\'s crew turns it beneath a "?" (A12.2: the Gun with it)', () => {
  const run = (watcher: string) => {
    const { engine, state } = bed(
      [
        hidden('c1', 'ge.228c', 'zK5', 'ge'),
        { id: 'g75', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 0, hip: true, emplaced: true } },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: watcher },
      ],
      { first: 'ge' },
    );
    return act(engine, state, { type: 'gun.changeCa', gun: 'g75', ca: 2 } as never);
  };

  it('out of every Good Order enemy LOS within 16 hexes: crew and Gun beneath the "?", kept; within 16 hexes, lost (Case C)', () => {
    const far = run('zCC5');
    expect([isHid(far.state, 'c1'), isHid(far.state, 'g75'), concealed(far.state, 'c1'), concealed(far.state, 'g75')]).toEqual([false, false, true, true]);
    expect(types(far, 'sk2.hip.revealed')).toEqual([]);
    const near = run('zK9');
    expect([isHid(near.state, 'c1'), concealed(near.state, 'c1'), concealed(near.state, 'g75')]).toEqual([false, false, false]);
    expect(types(near, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['ca']);
  });
});

describe('A10.41 with Q&A [K33] to A12.14 & A12.3: a hidden MMC may break voluntarily, leaving its hidden leader hidden', () => {
  it('offered to its owner; the break places it beneath a "?" which breaking costs at once (A12.14); the leader stays hidden', () => {
    const { engine, state } = bed(
      [hidden('r1', 'ru.447', 'zK5'), hidden('l1', 'ru.L80', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK6' }],
      { phase: 'RtPh', spots: ['zK5'] },
    );
    const d = engine.currentDecision(state)!;
    expect(d).toMatchObject({ kind: VOL_BREAK_DECISION, owner: 'ru' });
    // The decision names no hidden unit; its owner's legal list does.
    expect(d.data?.['units']).toEqual([]);
    expect(engine.legalActions(state, 'ru').filter((a) => a.type === 'rout.volBreak').map((a) => a['unit']).sort()).toEqual(['l1', 'r1']);
    const t = act(engine, state, { type: 'rout.volBreak', unit: 'r1' } as never);
    expect([isHid(t.state, 'r1'), concealed(t.state, 'r1'), t.state.pieces['r1']!.tags['broken']]).toEqual([false, false, true]);
    expect(isHid(t.state, 'l1')).toBe(true);
  });

  it('the step opens on the public condition: where the card lets the side hide a unit that could break, hidden unit or not', () => {
    const run = (withUnit: boolean) => {
      const { engine, state } = bed([...(withUnit ? [hidden('r1', 'ru.447', 'zK5')] : []), { id: 'rb', def: 'ru.447', side: 'ru', hex: 'zA1', tags: { broken: true } }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK6' }], { phase: 'RtPh', spots: ['zK5'] });
      const d = engine.currentDecision(state)!;
      return { kind: d.kind, owner: d.owner, ge: canon({ ...redactState(engine, state, 'ge'), seq: 0 }) };
    };
    const a = run(true);
    const b = run(false);
    expect(a.kind).toBe(VOL_BREAK_DECISION);
    expect([b.kind, b.owner]).toEqual([a.kind, a.owner]);
    expect(b.ge).toBe(a.ge);
  });
});

describe('A12.3: HIP "in Concealment Terrain" when the card names no terrain', () => {
  it('a card with no terrain limit: woods yes, Open Ground no; a card that says "not in Open Ground" stands as written', () => {
    const { engine, state } = bed([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zA1' }]);
    const env = engine.env(state);
    expect(hideIllegal(env, 'r1', 'zK5')).toBeNull();
    expect(hideIllegal(env, 'r1', 'zK6')).toBe('Hidden units set up only in Concealment Terrain');
    const card = makeEngine({ board: 'z', scenario: { ...scenario('ru'), ssr: [{ module: 'hidden-units', params: { side: 'ru', notOpenGround: true }, text: 'HIP' }] } as never, modules: ASL, startPhase: 'PFPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: woods('zK5'), pieces: [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zA1' }] });
    expect(hideIllegal(card.engine.env(card.state), 'r1', 'zK6')).toBe('Hidden units may not set up in Open Ground');
  });
});

describe('A12.31 across turns: a hidden squad fires at 18 hexes, keeps its "?", and plays on normally', () => {
  /** Every decision answered with its pass, or the end of the phase, until `phase` of `attacker` begins. */
  function until(engine: Engine, s0: GameState, phase: string, attacker: string): GameState {
    let s = s0;
    for (let i = 0; i < 400; i++) {
      if (s.phase === phase && s.attacker === attacker) return s;
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = ['defPass', 'move.end', 'rout.volBreakDone', 'czWindow.answer', 'endPhase'].map((t) => legal.find((a) => a.type === t)).find(Boolean) ?? legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length === 0) ?? legal[0]!;
      s = engine.submit(s, pick).state;
    }
    throw new Error(`never reached ${phase}`);
  }

  it('through the German Player Turn into the next Russian one: it moves and fires as a concealed unit, with no record left', () => {
    const { engine, state } = bed(
      [hidden('r1', 'ru.447', 'zK5'), { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK7', tags: { broken: true } }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zCC5' }],
      { terrain: woods('zK5', 'zK6') },
    );
    let s = fire(engine, state, ['r1'], 'zK7').state;
    expect([isHid(s, 'r1'), concealed(s, 'r1')]).toEqual([false, true]);
    s = until(engine, s, 'RPh', 'ge');
    expect(concealed(s, 'r1')).toBe(true);
    s = until(engine, s, 'MPh', 'ru');
    // No record of the act is left on the squad: only its "?" and its status.
    expect(Object.keys(s.pieces['r1']!.tags).filter((k) => k !== 'concealed')).toEqual([]);
    s = act(engine, s, { type: 'move.start', units: ['r1'], assault: true } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'zK6' } as never).state;
    expect(s.pieces['r1']!.loc).toMatchObject({ hex: 'zK6' });
    expect(czAt(engine.env(s), 'zK6', 'ru')).toHaveLength(1);
    s = until(engine, s, 'PFPh', 'ru');
    const f = fire(engine, s, ['r1'], 'zK7');
    expect(types(f, 'sk1.fire.attack')).toHaveLength(1);
    expect(concealed(f.state, 'r1')).toBe(true);
  });
});

describe('Hidden information: the other seat sees nothing before the "?" appears where the unit comes out (A12.3, A12.16)', () => {
  const view = (engine: Engine, s: GameState, viewer: string | null) => canon({ ...redactState(engine, s, viewer), seq: 0 });
  const stream = (engine: Engine, s: GameState, events: LoggedEvent[], viewer: string | null) =>
    JSON.stringify(engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), s, events).map((e) => ({ type: e.type, payload: e.type === 'view.patch' ? '…' : e.payload })));
  const twin = (def: string, withUnit = true) => bed([...(withUnit ? [hidden('r1', def, 'zK5')] : []), { id: 'r9', def: 'ru.426', side: 'ru', hex: 'zA1' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zCC5' }]);

  it('a hidden 4-4-7 and a hidden 4-5-8: alike before, and alike as each comes out beneath its "?" (and before it, alike with no unit at all)', () => {
    const a = twin('ru.447');
    const b = twin('ru.458');
    const none = twin('ru.447', false);
    for (const v of ['ge', null]) {
      expect(view(a.engine, a.state, v)).toBe(view(b.engine, b.state, v));
      expect(view(a.engine, a.state, v)).toBe(view(none.engine, none.state, v));
    }
    const ta = act(a.engine, a.state, { type: 'hip.comeOut', units: ['r1'] } as never);
    const tb = act(b.engine, b.state, { type: 'hip.comeOut', units: ['r1'] } as never);
    for (const v of ['ge', null]) {
      expect(stream(a.engine, a.state, ta.events as LoggedEvent[], v)).toBe(stream(b.engine, b.state, tb.events as LoggedEvent[], v));
      expect(view(a.engine, ta.state, v)).toBe(view(b.engine, tb.state, v));
      expect(view(a.engine, ta.state, v)).not.toContain('ru.447');
    }
    // A "?" stands where the unit came out, for the German as for the owner.
    expect(Object.values(redactState(a.engine, ta.state, 'ge').pieces).some((p) => p.side === 'ru' && p.loc.kind === 'hex' && p.loc.hex === 'zK5')).toBe(true);
  });
});

describe('A12.14 with A12.3: a hidden unit that breaks, is wounded or is Reduced other than by an attack (an LLMC, say)', () => {
  // A hidden unit is the equal of a concealed one (A12.3): it is placed beneath a "?", which breaking, a wound or Casualty
  // Reduction costs regardless of LOS (A12.14). An attack's own result reveals it beforehand; these come from elsewhere.
  const blow: RuleModule = {
    id: 'test.hipBlow',
    install(r) {
      r.action<Action & { unit: string; what: 'break' | 'reduce' }>({
        type: 'test.blow',
        decisionKinds: ['phase'],
        resolve(ctx, a) {
          if (a.what === 'break') ctx.proc<UnitFn>(MP.breakUnit)(ctx, a.unit, 'LLMC');
          else ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, a.unit, 'LLMC');
        },
      });
    },
  };
  const run = (what: 'break' | 'reduce', def: string) => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: scenario('ru') as never,
      modules: [...ASL, blow],
      startPhase: 'PFPh',
      counters: COUNTERS,
      terrain: woods('zK5'),
      dice: [1],
      // Out of every German LOS: the loss is regardless of LOS.
      pieces: [hidden('r1', def, 'zA10'), { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r1', tags: { hip: true } }, hidden('r2', 'ru.447', 'zA10'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zCC1' }],
    });
    return { engine, t: act(engine, state, { type: 'test.blow', unit: 'r1', what } as never) };
  };
  const ids = (s: GameState, hex: string) => Object.values(s.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex).map((p) => p.id);

  it('a squad that breaks comes out beneath a "?" and loses it at once; its weapon with it; another hidden squad there stays hidden', () => {
    const { engine, t } = run('break', 'ru.447');
    expect([isHid(t.state, 'r1'), concealed(t.state, 'r1'), t.state.pieces['r1']!.tags['broken']]).toEqual([false, false, true]);
    expect(isHid(t.state, 'lmg')).toBe(false);
    expect(isHid(t.state, 'r2')).toBe(true);
    expect(types(t, 'sk4.concealment.gained').map((p) => p['reason'])).toEqual(['hip']);
    expect(types(t, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['broken']);
    expect(czAt(engine.env(t.state), 'zA10', 'ru')).toHaveLength(0);
    // The German now sees the broken squad, not the other hidden one.
    const ge = redactState(engine, t.state, 'ge');
    expect(ids(ge, 'zA10')).toContain('r1');
    expect(ids(ge, 'zA10')).not.toContain('r2');
  });

  it('a wounded leader (wound severity dr 1) and a Reduced squad lose their hidden status the same way', () => {
    const w = run('reduce', 'ru.L80');
    expect([isHid(w.t.state, 'r1'), concealed(w.t.state, 'r1')]).toEqual([false, false]);
    expect(types(w.t, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['wounded']);
    const r = run('reduce', 'ru.447');
    const hs = Object.values(r.t.state.pieces).find((p) => p.side === 'ru' && p.loc.kind === 'hex' && p.id !== 'r2' && p.tags['hip'] !== true && p.defId !== 'ru.LMG');
    expect(hs).toBeTruthy();
    expect(concealed(r.t.state, hs!.id)).toBe(false);
    expect(types(r.t, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['reduced']);
  });
});
