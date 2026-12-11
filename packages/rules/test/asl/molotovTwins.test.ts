import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, FT_CONCEALED_VEHICLE, aslConcealmentModules, aslCoreModules, fortifiedModule, hiddenUnitsModule, piecesModule, turnModule } from '../../src';
import { molThrowerChoices } from '../../src/asl/molotov';
import { seatStream, seatView } from './helpers';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { simpleDeclarations } from '../../src/sk1/fire';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A MOL decision judged on public information only (ASLRB A12.1 footnote 18, A22.611): at a "?" stack the Russian is offered
 * the same MOL declarations, with the same MOL Check drm ("+1 vs non-AFV" follows the declaration, never what is beneath)
 * and the same refusals, whether a 4-6-7 or a Dummy stack is there; the dr is the same. A concealed thrower loses its "?"
 * for the MOL Check itself (Concealment Table Case C, A12.141), even when it then makes no attack.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const cz = (id: string, hex: string, side = 'ge'): PieceSpec => ({ id, def: CZ_DEF_ID, side, hex });
const SSR = [{ module: 'molotov', params: { side: 'ru' }, text: 'The Russians have MOL capability (A22.6)' }];
const bed = (ge: PieceSpec[], ru: PieceSpec[] = [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'yM7' }]) =>
  makeEngine({
    scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: SSR as never },
    modules: ASL,
    startPhase: 'PFPh',
    counters: { [CZ_DEF_ID]: CZ_DEF },
    terrain: { yM6: { terrain: 'woods' }, yM7: { terrain: 'woods' } } as never,
    pieces: [...ru, ...ge],
    dice: [2, 4, 4, ...Array(40).fill(4)],
    seed: 'mol-twins',
  });
const TWINS: [PieceSpec[], PieceSpec[]] = [
  [cz('a', 'yM6'), cz('b', 'yM6')],
  [cz('a', 'yM6'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM6', tags: { concealed: true } }],
];
const offers = (engine: Engine, s: GameState) => JSON.stringify(engine.legalActions(s, 'ru').filter((a) => a.type === 'fire').map(({ decisionId: _d, ...a }) => a));
const why = (engine: Engine, s: GameState, decl: Record<string, unknown>) => engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'yM6', ...decl } as never, mode: 'prep', side: 'ru' }, null);

describe('MOL twins: a "?" stack that is a 4-6-7 or a Dummy', () => {
  it('the same offers, refusals, drm and MOL Check', () => {
    const [a, b] = TWINS.map((ge) => bed(ge));
    expect(offers(a!.engine, a!.state)).toBe(offers(b!.engine, b!.state));
    expect(offers(a!.engine, a!.state)).toContain('"mol":"r"');
    expect(JSON.stringify(simpleDeclarations(a!.engine.env(a!.state), 'ru', ['yM6'], 'prep'))).toBe(JSON.stringify(simpleDeclarations(b!.engine.env(b!.state), 'ru', ['yM6'], 'prep')));
    for (const decl of [{ units: ['r'], mol: 'r' }, { mol: 'r' }, { units: ['r'], mol: 'r', target: 'yM5' }]) expect(why(a!.engine, a!.state, decl)).toBe(why(b!.engine, b!.state, decl));
    const [ra, rb] = [a!, b!].map((x) => act(x.engine, x.state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'yM6', mol: 'r' } as never }));
    const check = (r: typeof ra) => r!.events.find((e) => e.type === 'asl.mol.check')!.payload;
    expect(check(ra)).toEqual(check(rb));
    expect(check(ra)).toMatchObject({ drm: 1, passed: true });
  });
});

describe('a concealed thrower and Case C (A12.141)', () => {
  it('a concealed HS whose MOL Check fails makes no attack but loses its "?" in a Good Order enemy\'s LOS', () => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: SSR as never },
      modules: ASL,
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF },
      terrain: { yM7: { terrain: 'woods' } } as never,
      pieces: [cz('c', 'yM7', 'ru'), { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM7', tags: { concealed: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM6' }],
      dice: [4, ...Array(40).fill(4)],
      seed: 'mol-cz',
    });
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: [], target: 'yM6', mol: 'h' } as never });
    expect(r.events.find((e) => e.type === 'asl.mol.check')!.payload).toMatchObject({ passed: false });
    expect(r.events.some((e) => e.type === 'sk1.fire.attack')).toBe(false);
    expect(r.state.pieces['h']!.tags['concealed']).toBeUndefined();
  });
});

/** `seat`'s events of a transition up to its `rolls`-th DR, canonical. */
const head = (e: Engine, s: GameState, events: LoggedEvent[], seat: string | null, rolls: number) => {
  const all = JSON.parse(seatStream(e, s, events, seat)) as { type: string }[];
  let n = 0;
  const end = all.findIndex((x) => x.type === 'dice.rolled' && ++n === rolls);
  return JSON.stringify(all.slice(0, end + 1));
};

describe('more twins: the same offers, refusals and streams whatever a "?" or a hidden unit holds (A12.1 footnote 18)', () => {
  const SEATS = ['ge', 'ru', null] as const;

  it('a MOL thrower\'s choices for a FG at a "?" stack: the same whatever is beneath (A22.611)', () => {
    const [a, b] = TWINS.map((ge) => bed(ge, [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'yM7' }, { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM7' }, { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yM7' }]));
    const choices = (x: typeof a) => JSON.stringify(molThrowerChoices(x!.engine.env(x!.state), { units: ['h', 'r'], sw: [], target: 'yM6' }, 'prep', 'ru'));
    expect(choices(a)).toBe(choices(b));
    expect(offers(a!.engine, a!.state)).toBe(offers(b!.engine, b!.state));
  });

  it('a MOL predesignating a 5/8" "?" that is an AFV or a Dummy stack: identical to every seat through the attack\'s DR (Q&A to A22.34)', () => {
    const cz5 = (id: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: CZ5_DEF_ID, side: 'ge', hex: 'yM6', tags });
    const claim = { czClaim: 'vehicle', czCa: 0 };
    const make = (ge: PieceSpec[]) =>
      makeEngine({
        scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: SSR as never },
        modules: ASL,
        startPhase: 'PFPh',
        counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
        terrain: { yM6: { terrain: 'woods' } } as never,
        pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'yM7' }, ...ge],
        dice: [1, 5, 4, ...Array(40).fill(4)],
        seed: 'mol-cz5',
      });
    const A = make([cz5('q1'), { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM6', tags: { vca: 0, ca: 0, concealed: true } }]);
    const B = make([cz5('q1', claim), cz5('q2', claim)]);
    const decl = { units: ['r'], sw: [], target: 'yM6', mol: 'r', vsVehicle: FT_CONCEALED_VEHICLE };
    expect(offers(A.engine, A.state)).toContain(JSON.stringify(decl).slice(1, -1));
    expect(offers(A.engine, A.state)).toBe(offers(B.engine, B.state));
    expect(why(A.engine, A.state, decl)).toBeNull();
    expect(why(B.engine, B.state, decl)).toBeNull();
    const ta = act(A.engine, A.state, { type: 'fire', decl: decl as never });
    const tb = act(B.engine, B.state, { type: 'fire', decl: decl as never });
    // The MOL Check (no "+1 vs non-AFV": the declaration names an AFV) and the attack's DR: the same to every seat but the German.
    for (const seat of SEATS.filter((x) => x !== 'ge')) expect(head(A.engine, A.state, ta.events as LoggedEvent[], seat, 2), String(seat)).toBe(head(B.engine, B.state, tb.events as LoggedEvent[], seat, 2));
    expect(ta.events.find((e) => e.type === 'asl.mol.check')!.payload).toMatchObject({ drm: 0, passed: true });
    // Then the AFV loses its "?" to the attempt and takes it (TK 6 +1 rear; DR 9: no effect); the Dummy stack is removed.
    expect(ta.events.find((e) => e.type === 'sk3.toKill')!.payload).toMatchObject({ target: 'pz', ammo: 'MOL', result: 'none' });
    expect(ta.state.pieces['pz']!.tags['concealed']).toBeUndefined();
    expect(tb.events.some((e) => e.type === 'asl.cz.dummyRemoved')).toBe(true);
  });

  it('a MOL Flame in a Fortified Building Location or not, the -1 not deciding: the same to the Russian and the public (A22.6111, B23.94)', () => {
    const make = (fortified: boolean) => {
      const g0 = makeEngine({
        terrain: { yM6: { terrain: 'building-wood', buildingId: 'b6' } } as never,
        pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'yM7' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM6' }],
        scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: SSR as never },
        modules: [...ASL, fortifiedModule],
        startPhase: 'PFPh',
        dice: [1, 3, 1, ...Array(20).fill(4)],
        seed: 'mol-fort',
      });
      return { engine: g0.engine, state: fortified ? { ...g0.state, ext: { ...g0.state.ext, 'sk1.fortified': { side: 'ge', buildings: ['b6'], revealed: [], locations: ['yM6'], revealedLocs: [] } } } : { ...g0.state, ext: { ...g0.state.ext, 'sk1.fortified': { side: 'ge', buildings: [], revealed: [], locations: [], revealedLocs: [] } } } };
    };
    const A = make(true);
    const B = make(false);
    const decl = { units: ['r'], sw: [], target: 'yM6', mol: 'r' };
    expect(why(A.engine, A.state, decl)).toBe(why(B.engine, B.state, decl));
    const ta = act(A.engine, A.state, { type: 'fire', decl: decl as never });
    const tb = act(B.engine, B.state, { type: 'fire', decl: decl as never });
    const flame = (t: typeof ta) => t.events.find((e) => e.type === 'asl.mol.coloured')!.payload;
    // White 3, coloured 1: a Flame either way (3 - 1 ≥ 1).
    expect(flame(ta)).toEqual(flame(tb));
    expect(flame(ta)).toMatchObject({ flame: { placed: true, drm: 0 } });
    const coloured = (e: Engine, s: GameState, t: typeof ta, seat: string | null) => JSON.stringify((JSON.parse(seatStream(e, s, t.events as LoggedEvent[], seat)) as { type: string; payload: unknown }[]).filter((x) => x.type === 'asl.mol.coloured' || x.type === 'asl.fire.flame'));
    for (const seat of ['ru', null]) expect(coloured(A.engine, A.state, ta, seat)).toBe(coloured(B.engine, B.state, tb, seat));
  });

  it('a MOL-capable leader hidden beside a moving AFV, or none there: the German seat reads the same offers and pauses (A12.3, A22.612)', () => {
    const AREA = ['zK3', 'zA1'];
    const scenario = {
      firstSide: 'ge',
      sides: [
        { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
        { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
      ],
      forces: [{ id: 'ru', side: 'ru', units: [], setup: { kind: 'area', hexes: AREA } }],
      ssr: [{ module: 'hidden-units', params: { side: 'ru', notOpenGround: true, rule: 'SSR 1' }, text: 'SSR 1' }, ...SSR],
    };
    const make = (hex: string) =>
      makeEngine({
        board: 'z',
        scenario: scenario as never,
        modules: [...ASL, hiddenUnitsModule],
        startPhase: 'MPh',
        counters: { [CZ_DEF_ID]: CZ_DEF },
        terrain: Object.fromEntries(AREA.map((h) => [h, { terrain: 'woods' }])) as never,
        pieces: [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK6', tags: { vca: 0, ca: 0 } }, { id: 'l', def: 'ru.L81', side: 'ru', hex, tags: { hip: true } }],
        seed: 'mol-hip',
      });
    const a = make('zK3');
    const b = make('zA1');
    let sa = a.state;
    let sb = b.state;
    // With the MOL the hidden leader alone may attack the AFV beside him (a SMC passes on dr ≤ 1): an offer is due in A.
    let offered = 0;
    for (const step of [{ type: 'vmove.start', vehicle: 'pz' }, { type: 'move.step', to: 'zK5' }, { type: 'move.step', to: 'zK4' }]) {
      const da = a.engine.currentDecision(sa)!;
      const db = b.engine.currentDecision(sb)!;
      const ta = a.engine.submit(sa, { ...step, side: 'ge', decisionId: da.id } as Action);
      const tb = b.engine.submit(sb, { ...step, side: 'ge', decisionId: db.id } as Action);
      expect(seatStream(a.engine, sa, ta.events as LoggedEvent[], 'ge'), JSON.stringify(step)).toBe(seatStream(b.engine, sb, tb.events as LoggedEvent[], 'ge'));
      sa = ta.state;
      sb = tb.state;
      for (let i = 0; i < 5; i++) {
        const xa = a.engine.currentDecision(sa)!;
        const xb = b.engine.currentDecision(sb)!;
        expect(`${xa.kind}:${xa.owner}`).toBe(`${xb.kind}:${xb.owner}`);
        if (xa.owner === 'ge') break;
        if (JSON.stringify(a.engine.legalActions(sa, 'ru')).includes('"mol":"l"')) offered++;
        const pa = a.engine.submit(sa, { type: 'defPass', side: 'ru', decisionId: xa.id } as Action);
        const pb = b.engine.submit(sb, { type: 'defPass', side: 'ru', decisionId: xb.id } as Action);
        expect(seatStream(a.engine, sa, pa.events as LoggedEvent[], 'ge')).toBe(seatStream(b.engine, sb, pb.events as LoggedEvent[], 'ge'));
        sa = pa.state;
        sb = pb.state;
      }
      expect(seatView(a.engine, sa, 'ge')).toBe(seatView(b.engine, sb, 'ge'));
    }
    expect(offered).toBeGreaterThan(0);
  });
});

describe('a FT Long Range attack past a hidden vehicle or none: the same legality and attack (A22.32; A12.1 footnote 18)', () => {
  it('the hidden vehicle is no Hindrance the firer knows of: the attack goes ahead in both', () => {
    const scenario = {
      firstSide: 'ge',
      sides: [
        { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
        { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
      ],
      forces: [{ id: 'ru', side: 'ru', units: [{ def: 'ru.T34M43', count: 1 }], setup: { kind: 'area', description: 'test', hexes: ['zK5', 'zA1'] } }],
      ssr: [{ module: 'hidden-units', params: { side: 'ru', quota: 1 }, text: 'HIP' }],
    };
    // The hidden T-34 is placed in the Open Ground hex as the position needs, past the setup's own reveal: the rule tested is
    // that the attack is judged with the LOS its firer may know (a hidden or concealed AFV's Hindrance is a secret, D9.4).
    const make = (hex: string) => {
      const g = makeEngine({
        board: 'z',
        scenario: scenario as never,
        modules: [...ASL, hiddenUnitsModule],
        startPhase: 'PFPh',
        counters: { [CZ_DEF_ID]: CZ_DEF },
        pieces: [
          { id: 'sq', def: 'ge.228c', side: 'ge', hex: 'zK6' },
          { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' },
          { id: 'r', def: 'ru.447', side: 'ru', hex: 'zK4' },
          { id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 0, ca: 0, hip: true } },
        ],
        dice: [5, 4, ...Array(40).fill(4)],
        seed: 'ft-long-hip',
      });
      const t34 = g.state.pieces['t34']!;
      return { engine: g.engine, state: { ...g.state, pieces: { ...g.state.pieces, t34: { ...t34, tags: { ...t34.tags, hip: true } } } } };
    };
    const A = make('zK5');
    const B = make('zA1');
    const decl = { units: [], sw: ['ft'], target: 'zK4' };
    const fwhy = (e: Engine, s: GameState) => e.env(s).query('fire.illegal', { decl: decl as never, mode: 'prep', side: 'ge' }, null);
    expect(fwhy(A.engine, A.state)).toBe(fwhy(B.engine, B.state));
    const ta = act(A.engine, A.state, { type: 'fire', decl: decl as never });
    const tb = act(B.engine, B.state, { type: 'fire', decl: decl as never });
    // Never voided as obstructed by what the firer cannot know of; the same to the German and the public through the DR. Its
    // +1 is then the attack's secret, shown only where it changes the result (D9.4), as for any attack.
    for (const t of [ta, tb]) expect(t.events.some((e) => e.type === 'sk1.fire.noLos')).toBe(false);
    for (const seat of ['ge', null]) expect(head(A.engine, A.state, ta.events as LoggedEvent[], seat, 1), String(seat)).toBe(head(B.engine, B.state, tb.events as LoggedEvent[], seat, 1));
  });
});
