import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, SideId } from '@asl/engine';
import type { CounterDef } from '../../src/common/statics';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, flamesAt, fortifiedModule, hiddenUnitsModule, inCoveredArc, moveState, nearestSpine, piecesModule, redactState, smokeEntryIllegal, smokeTargets, statics, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, makeEngine, type PieceSpec } from '../fixtures';

/*
 * WP and hidden information (ASLRB A24.31, A12.1 footnote 18, A12.11, A12.14, A12.3): positions that differ only in a German
 * secret in the WP Location, played alike. For the American seat and the public view the snapshots, the entries and
 * refusals, every step's events and every window are the same in both twins, until an event the rules make public: a
 * hidden unit revealed, a "?" lost, a Dummy removed, or the first NMC rolled for what is under the "?".
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule];
/** A 75mm Gun with WP, for a non-mortar shot (the test set's Guns carry Smoke only). */
const GUN_WP: CounterDef = { ...(COUNTERS['ge.AT75Lsa'] as object), id: 'am.GunWP', nationality: 'am', specialAmmo: [{ kind: 'WP', steps: [{ n: 8 }] }] } as CounterDef;
const HOUSE = { zK5: { terrain: 'building-stone', buildingId: 'z-T1', building: { upper: 1 as const, stairwell: 'inherent' as const }, obstacleHeight: 1.5 } };
const bed = (pieces: PieceSpec[], phase = 'MPh', terrain: Record<string, unknown> = { zK5: { terrain: 'woods' } }, dice?: number[]) =>
  makeEngine({
    board: 'z',
    scenario: { firstSide: 'am', ssr: [{ module: 'hidden-units', params: { side: 'ge', rule: 'SSR 1' }, text: 'SSR 1' }] } as never,
    modules: ASL,
    startPhase: phase,
    counters: { [CZ_DEF_ID]: CZ_DEF, 'am.GunWP': GUN_WP },
    terrain: terrain as never,
    pieces,
    seed: 'wp-twins',
    ...(dice ? { dice } : {}),
  });
const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  const move = v.ext['sk1.move'] as Record<string, unknown> | undefined;
  return JSON.stringify({ ...v, seq: 0, pieces, ext: move ? { ...v.ext, 'sk1.move': { ...move, stack: 'm' } } : v.ext }, (k, x) => (k === 'id' && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : x));
};
const PUBLIC = new Set(['sk4.concealment.lost', 'asl.cz.dummyRemoved', 'asl.cz.shown', 'sk2.hip.unitRevealed']);
const isCut = (e: { type: string; payload: unknown }) => PUBLIC.has(e.type) || (e.type === 'dice.rolled' && /NMC/.test(String((e.payload as { label?: string }).label ?? '')));
const stream = (e: Engine, s: GameState, events: LoggedEvent[], viewer: SideId | null) =>
  e.redactTransition(viewer, (x) => redactState(e, x, viewer), s, events).map((ev) => ({ type: ev.type, payload: ev.type === 'view.patch' ? '…' : ev.payload }));
const canon = (es: unknown[]) => JSON.stringify(es, (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' || k === 'decisionId' ? 'd' : v));

type Step = Omit<Action, 'side' | 'decisionId'> & { side: SideId };
/**
 * Plays `script` in both twins (each step by the side named; a window is answered with `windows`), comparing the
 * American's and the public view's streams step by step until the first public event. Returns whether one was met.
 */
function twins(a: ReturnType<typeof bed>, b: ReturnType<typeof bed>, script: Step[], windows: (w: string) => Record<string, unknown>, more: Set<string> = new Set()): { cut: boolean; sa: GameState; sb: GameState } {
  const cutAt = (e: { type: string; payload: unknown }) => isCut(e) || more.has(e.type);
  let sa = a.state;
  let sb = b.state;
  for (const v of ['am', null] as const) expect(view(a.engine, sa, v)).toBe(view(b.engine, sb, v));
  const queue = [...script];
  for (let i = 0; i < 30 && (queue.length || a.engine.currentDecision(sa)?.kind === 'asl.cz.window'); i++) {
    const da = a.engine.currentDecision(sa)!;
    const db = b.engine.currentDecision(sb)!;
    expect(`${da.kind}:${da.owner}`).toBe(`${db.kind}:${db.owner}`);
    let step: Step;
    if (da.kind === 'asl.cz.window') step = { type: 'cz.window', choice: windows((da.data as { window: string }).window), side: da.owner } as Step;
    else if (da.kind === 'firstFire') step = { type: 'defPass', side: da.owner } as Step;
    else step = queue.shift()!;
    const ta = a.engine.submit(sa, { ...step, decisionId: da.id } as Action);
    const tb = b.engine.submit(sb, { ...step, decisionId: db.id } as Action);
    // The first public event of each twin, among the server's own events; each seat's stream is compared up to where the
    // earlier of them begins in it (a reveal reaches a seat as a view patch).
    const ka = (ta.events as LoggedEvent[]).findIndex(cutAt);
    const kb = (tb.events as LoggedEvent[]).findIndex(cutAt);
    for (const v of ['am', null] as const) {
      const ea = stream(a.engine, sa, ta.events as LoggedEvent[], v);
      const eb = stream(b.engine, sb, tb.events as LoggedEvent[], v);
      const la = ka < 0 ? Infinity : stream(a.engine, sa, (ta.events as LoggedEvent[]).slice(0, ka), v).length;
      const lb = kb < 0 ? Infinity : stream(b.engine, sb, (tb.events as LoggedEvent[]).slice(0, kb), v).length;
      const cut = Math.min(la, lb);
      expect(canon(Number.isFinite(cut) ? ea.slice(0, cut) : ea), `${step.type} (${v})`).toBe(canon(Number.isFinite(cut) ? eb.slice(0, cut) : eb));
    }
    if (ka >= 0 || kb >= 0) return { cut: true, sa: ta.state, sb: tb.state };
    sa = ta.state;
    sb = tb.state;
  }
  return { cut: false, sa, sb };
}

/** The moving American's WP entry, every target Location's refusal, and the throw into zK5, as each twin answers them. */
function entries(engine: Engine, s: GameState): string {
  const env = engine.env(s);
  const ms = moveState(env)!;
  const check = (throws: unknown[]) => engine.validate(s, { side: 'am', decisionId: engine.currentDecision(s)!.id, type: 'move.smoke', throws } as never);
  return JSON.stringify([smokeEntryIllegal(env, ms, { wp: true }), smokeTargets(env, ms, 'a1', check as never, [], true), check([{ unit: 'a1', target: 'zK5', wp: true }])]);
}

const amCz = (id: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'am', hex: 'zK4' });
const cz = (id: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ge', hex: 'zK5' });
const placer: PieceSpec = { id: 'a1', def: 'am.768', side: 'am', hex: 'zK4' };
const far: PieceSpec = { id: 'far', def: 'ge.467', side: 'ge', hex: 'zA10' };

describe('WP grenade twins: the American seat and the public view cannot tell them apart', () => {
  const cases: Record<string, { a: PieceSpec[]; b: PieceSpec[]; concealedPlacer?: boolean; publicAt: boolean }> = {
    // 1. Empty, or a hidden unit: the reveal by its NMC is the first divergence, and public (A24.31 "All units").
    'an empty Location, or one holding a hidden unit': { a: [far], b: [far, { id: 'h1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { hip: true } }], publicAt: true },
    // 2. A real "?" stack or a Dummy, out of every Good Order American LOS: the same Strip and Checks windows, then the checks.
    'a real "?" stack or a Dummy, out of every Good Order enemy LOS': {
      a: [cz('q1'), cz('q2')],
      b: [cz('q1'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { concealed: true } }],
      concealedPlacer: true,
      publicAt: true,
    },
    // 3. The same in a Good Order American LOS: identical until the "?" is lost or the Dummy stack removed.
    'a real "?" stack or a Dummy, in a Good Order enemy LOS': {
      a: [far, cz('q1'), cz('q2')],
      b: [far, cz('q1'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { concealed: true } }],
      publicAt: true,
    },
  };
  for (const [name, c] of Object.entries(cases)) {
    it(`${name}: same entries and refusals, same steps until a public event`, () => {
      const mover = c.concealedPlacer ? [{ ...placer, tags: { concealed: true } }, amCz('p1')] : [placer];
      // The placement dr 1 places the WP; every check after it rolls 3s.
      const dice = [1, ...Array(20).fill(3)];
      const A = bed([...mover, ...c.a], 'MPh', undefined, dice);
      const B = bed([...mover, ...c.b], 'MPh', undefined, dice);
      const units = c.concealedPlacer ? ['a1', 'p1'] : ['a1'];
      // 4. The moving player's entries and refusals are the same with or without the secret in the target Location.
      const sa = A.engine.submit(A.state, { type: 'move.start', units, side: 'am', decisionId: A.engine.currentDecision(A.state)!.id } as Action).state;
      const sb = B.engine.submit(B.state, { type: 'move.start', units, side: 'am', decisionId: B.engine.currentDecision(B.state)!.id } as Action).state;
      expect(entries(A.engine, sa)).toBe(entries(B.engine, sb));
      const r = twins(A, B, [{ type: 'move.start', units, side: 'am' } as Step, { type: 'move.smoke', throws: [{ unit: 'a1', target: 'zK5', wp: true }], side: 'am' } as Step], (w) => (w === 'strip' ? { yes: false } : { n: 1 }));
      expect(r.cut).toBe(c.publicAt);
    });
  }
});

describe('ordnance WP twins: a hidden unit at an upper level (Q&A [An97; Mw] to A24.31 & C3.33)', () => {
  /** The spine the weapon in zK1 must face to cover zK5. */
  const spine = (engine: Engine, s: GameState) => {
    const map = statics(engine.env(s)).map;
    return inCoveredArc(map.hex('zK1')!.cube, 0, map.hex('zK5')!.cube) ? 0 : nearestSpine(map.hex('zK1')!.cube, 0, map.hex('zK5')!.cube)!;
  };
  const gun = (def: string, others: PieceSpec[]) => {
    const pieces = (ca: number): PieceSpec[] => [{ id: 'c1', def: 'am.228c', side: 'am', hex: 'zK1' }, { id: 'm', def, side: 'am', heldBy: 'c1', tags: { ca } }, far, ...others];
    const probe = bed(pieces(0), 'PFPh', HOUSE);
    return bed(pieces(spine(probe.engine, probe.state)), 'PFPh', HOUSE);
  };
  const hidden: PieceSpec = { id: 'h1', def: 'ge.467', side: 'ge', hex: 'zK5', level: 1, tags: { hip: true } };
  for (const [def, checks] of [['am.MTR81s', true], ['am.GunWP', false]] as const) {
    it(`${def === 'am.MTR81s' ? 'a mortar hits every level: the hidden unit is revealed and checks' : 'another Gun\'s WP on the ground: the hidden unit at level 1 is never touched'}`, () => {
      const A = gun(def, []);
      const B = gun(def, [hidden]);
      // Seeds alike; the same To Hit DR, so both hit or both miss.
      const r = twins(A, B, [{ type: 'fire.ordnance', shot: { weapon: 'm', target: 'zK5', targetType: 'ATT', ammo: 'WP' }, side: 'am' } as Step], () => ({ yes: false }));
      const hit = (r.sa.hexMarkers['zK5']?.['smoke58'] ?? null) !== null;
      expect(r.cut).toBe(checks && hit);
      if (checks && hit) expect(r.sb.pieces['h1']!.tags['hip']).toBeUndefined();
      if (!checks) expect(r.sb.pieces['h1']!.tags['hip']).toBe(true);
    });
  }
});

describe('WP Flame DR twins: a Fortified Location or not (ASLRB A24.32, B23.94)', () => {
  const house = { zK5: { terrain: 'building-stone', buildingId: 'z-F1' } };
  /** The German side's Fortified Locations (the special rule in play in both twins): zK5 or none. */
  const fortify = (s: GameState, yes: boolean): GameState => ({ ...s, ext: { ...s.ext, 'sk1.fortified': { side: 'ge', buildings: yes ? ['z-F1'] : [], revealed: [], locations: yes ? ['zK5'] : [], revealedLocs: [] } } });
  const flameBed = (fortified: boolean, flame: [number, number]) => {
    const b = makeEngine({
      board: 'z',
      scenario: { firstSide: 'am', ec: 'veryDry', ssr: [{ module: 'hidden-units', params: { side: 'ge', rule: 'SSR 1' }, text: 'SSR 1' }] } as never,
      modules: ASL,
      extra: [fortifiedModule],
      startPhase: 'MPh',
      counters: { [CZ_DEF_ID]: CZ_DEF },
      terrain: house as never,
      pieces: [placer, far],
      seed: 'wp-twins',
      dice: [1, ...flame, ...Array(20).fill(3)],
    });
    return { ...b, state: fortify(b.state, fortified) };
  };
  const script: Step[] = [{ type: 'move.start', units: ['a1'], side: 'am' } as Step, { type: 'move.smoke', throws: [{ unit: 'a1', target: 'zK5', wp: true }], side: 'am' } as Step, { type: 'move.end', side: 'am' } as Step, { type: 'endPhase', side: 'am' } as Step];
  for (const [name, flame, decides] of [
    ['the -1 does not decide: the same DR, the same Flame, nothing told', [6, 6], false],
    ['the -1 decides: identical up to the disclosure, which is public', [5, 5], true],
  ] as const) {
    it(name, () => {
      const A = flameBed(false, flame as unknown as [number, number]);
      const B = flameBed(true, flame as unknown as [number, number]);
      const r = twins(A, B, script, () => ({}), new Set(['sk1.fortified.revealed']));
      expect(r.cut).toBe(decides);
      // Both burn, or (once told) only the unfortified twin.
      expect([flamesAt(A.engine.env(r.sa), 'zK5').length, flamesAt(B.engine.env(r.sb), 'zK5').length]).toEqual(decides ? [1, 0] : [1, 1]);
    });
  }
});

describe('grenade thrower twins: a thrower under "?" is no one in particular (ASLRB A24.1, A24.3, A12.1 footnote 18)', () => {
  // A 7-6-8 (Smoke exponent 3, WP 2) or a 7-4-7 (2, WP 1) beneath the same "?", out of every German LOS, throws into the
  // empty woods beside it; the dr of 1 places it either way. The roll is made while the thrower is still under its "?".
  for (const wp of [false, true]) {
    it(`${wp ? 'WP' : 'Smoke'}: the German seat and the public view see the same roll, with no unit and no dr needed`, () => {
      const make = (def: string) => bed([{ ...placer, def, tags: { concealed: true } }, amCz('p1'), { ...far, hex: 'zA1' }], 'MPh', { zK5: { terrain: 'woods' }, zK4: { terrain: 'woods' } }, [1, ...Array(20).fill(3)]);
      const A = make('am.768');
      const B = make('am.747');
      let sa = A.state;
      let sb = B.state;
      for (const step of [{ type: 'move.start', units: ['a1', 'p1'] }, { type: 'move.smoke', throws: [{ unit: 'a1', target: 'zK5', ...(wp ? { wp: true } : {}) }] }]) {
        const ta = A.engine.submit(sa, { ...step, side: 'am', decisionId: A.engine.currentDecision(sa)!.id } as Action);
        const tb = B.engine.submit(sb, { ...step, side: 'am', decisionId: B.engine.currentDecision(sb)!.id } as Action);
        for (const v of ['ge', null] as const) {
          const ea = stream(A.engine, sa, ta.events as LoggedEvent[], v);
          expect(canon(ea), `${step.type} (${v})`).toBe(canon(stream(B.engine, sb, tb.events as LoggedEvent[], v)));
          for (const e of ea.filter((x) => x.type === 'dice.rolled')) expect((e.payload as { label: string }).label).toBe(`${wp ? 'WP' : 'Smoke'} grenades by ? into zK5`);
        }
        // The owner reads his own roll whole.
        if (step.type === 'move.smoke') expect(stream(A.engine, sa, ta.events as LoggedEvent[], 'am').find((x) => x.type === 'dice.rolled')!.payload).toMatchObject({ label: `${wp ? 'WP' : 'Smoke'} grenades by a1 into zK5 (dr ≤ ${wp ? 2 : 3})` });
        sa = ta.state;
        sb = tb.state;
      }
      // The attempt then costs the stack its "?" (A12.14), told after the roll.
      expect(sa.pieces['a1']!.tags['concealed']).toBeUndefined();
    });
  }
});
