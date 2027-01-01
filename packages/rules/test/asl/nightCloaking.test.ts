import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, RuleModule } from '@asl/engine';
import {
  CLOAK,
  CLOAKED,
  CLOAK_COMBINE_ACTION,
  CLOAK_SPLIT_ACTION,
  cloakSplitIllegal,
  cloaksAt,
  CZ_DEF,
  CZ_DEF_ID,
  STARSHELL_ACTION,
  UNCLOAK_ACTION,
  aslConcealmentModules,
  aslCoreModules,
  aslNightModule,
  czHeight,
  illuminated,
  nightExt,
  piecesModule,
  starshellHexes,
  starshellUnitIllegal,
  strays,
  turnModule,
  uncloakIllegal,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView, testBegin, testFire } from './helpers';
import { resolveSniperHit } from '../../src/asl/sniperResolve';
import { computeLane } from '../../src/asl/fireLanes';

/*
 * Night (ASLRB E1.4 Cloaking, E1.53 Straying, E1.72 Snipers vs Cloaking, E1.92-E1.923 Starshells).
 * Board y, open ground; Base NVR 4; Germans the Scenario Attacker (Cloaked), Russians the Scenario Defender.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const cloaked = (id: string, hex: string, def = 'ge.467', key: string | true = true): PieceSpec => ({ id, def, side: 'ge', hex, tags: { concealed: true, [CLOAKED]: key } });
const cloak = (id: string, hex: string, key: string | true = true): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ge', hex, tags: { [CLOAK]: key } });
const ru = (id: string, hex: string, def = 'ru.447'): PieceSpec => ({ id, def, side: 'ru', hex });

function bed(pieces: PieceSpec[], opts: { phase?: string; dice?: number[]; night?: boolean } = {}) {
  const scenario: Partial<ScenarioDef> = {
    date: '20 January 1943',
    month: 1,
    firstSide: 'ge',
    sides: [
      { side: 'ge', name: 'German', nationality: 'ge', elr: 3, san: 3 },
      { side: 'ru', name: 'Russian', nationality: 'ru', elr: 4, san: 6 },
    ] as never,
    ssr: opts.night === false ? [] : [{ module: 'night', params: { baseNvr: 4, attacker: 'ge' }, text: '' }],
  };
  return makeEngine({ pieces, scenario, modules: ASL, extra: [aslNightModule, testFire, testBegin, sniperProbe], startPhase: opts.phase ?? 'PFPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: {}, seed: 'nightCloak', ...(opts.dice ? { dice: opts.dice } : {}) });
}
const sniperProbe: RuleModule = {
  id: 'test.sniperHit',
  install(r) {
    r.action<Action & { unit: string; dr: number }>({
      type: 'test.sniperHit',
      decisionKinds: ['phase'],
      resolve: (ctx: Ctx, a) => resolveSniperHit(ctx, { side: 'ru', dr: a.dr, loc: 'yB5', target: a.unit, kind: 'concealed', unit: a.unit }),
    });
  },
};
function until(engine: Engine, state: GameState, phase: string, attacker: string): GameState {
  let s = state;
  for (let guard = 0; guard < 600; guard++) {
    if (s.phase === phase && s.attacker === attacker) return s;
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = ['rout.volBreakDone', 'defPass', 'move.end', 'endPhase'].map((t) => legal.find((a) => a.type === t)).find(Boolean) ?? legal.find((a) => !a.type.startsWith('asl.') && a.type !== 'fire')!;
    s = engine.submit(s, pick).state;
  }
  throw new Error(`never reached ${phase}`);
}

describe('ASLRB E1.4 Cloaking', () => {
  it('a Cloaked stack shows one "?" however many units are beneath it', () => {
    const { engine, state } = bed([cloaked('g1', 'yB5'), cloaked('g2', 'yB5'), cloak('c1', 'yB5'), ru('r1', 'yP5')]);
    expect(czHeight(engine.env(state), 'yB5', 'ge')).toBe(1);
  });
  it('twin: a Cloaked stack and a Dummy Cloaking counter look alike to the other side', () => {
    const a = bed([cloaked('g1', 'yB5'), cloaked('g2', 'yB5'), cloak('c1', 'yB5'), ru('r1', 'yP5')]);
    const b = bed([cloak('c1', 'yB5'), ru('r1', 'yP5')]);
    expect(seatView(a.engine, a.state, 'ru')).toBe(seatView(b.engine, b.state, 'ru'));
  });
  it('E1.422: the owner removes it at will; the units stay concealed beneath a "?"; the Russians have none', () => {
    const { engine, state } = bed([cloaked('g1', 'yB5'), cloaked('g2', 'yB5'), cloak('c1', 'yB5'), ru('r1', 'yP5')]);
    const env = engine.env(state);
    expect(uncloakIllegal(env, 'ge', 'yB5')).toBeNull();
    expect(uncloakIllegal(env, 'ru', 'yP5')).toMatch(/E1\.4/);
    const r = act(engine, state, { type: UNCLOAK_ACTION, loc: 'yB5' } as never);
    for (const id of ['g1', 'g2']) {
      expect(r.state.pieces[id]!.tags[CLOAKED]).toBeUndefined();
      expect(r.state.pieces[id]!.tags['concealed']).toBe(true);
    }
    expect(r.state.pieces['c1']?.tags[CLOAK]).toBeUndefined();
  });
  it('E1.422: removing a Dummy Cloaking counter removes it from play', () => {
    const { engine, state } = bed([cloak('c1', 'yB5'), cloaked('g1', 'yA1'), cloak('c2', 'yA1'), ru('r1', 'yP5')]);
    const r = act(engine, state, { type: UNCLOAK_ACTION, loc: 'yB5' } as never);
    expect(r.state.pieces['c1']?.loc.kind === 'hex' && r.state.pieces['c1']!.loc.hex === 'yB5').toBeFalsy();
  });
  it('E1.43: a Cloaked unit that attacks loses its Cloaking; after the turn it moves and fires as normal', () => {
    const { engine, state } = bed([cloaked('g1', 'yB5'), cloak('c1', 'yB5'), ru('r1', 'yD5')], { dice: Array(60).fill(6) });
    const fired = act(engine, state, { type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'yD5' }, mode: 'prep' } as never);
    expect(fired.state.pieces['g1']!.tags[CLOAKED]).toBeUndefined();
    const next = until(engine, until(engine, fired.state, 'PFPh', 'ru'), 'PFPh', 'ge');
    expect(next.pieces['g1']!.tags[CLOAKED]).toBeUndefined();
    expect(Object.keys(next.pieces['g1']!.tags).filter((t) => ['fire', 'moved'].includes(t))).toEqual([]);
  });
});

describe('ASLRB E1.422 several Cloaking counters, breaking out, combining', () => {
  // Two Cloaking counters in yB5: "a" (g1, g2) and "b" (g3); the Russians far off in yP5. The MPh.
  const two = (): PieceSpec[] => [cloaked('g1', 'yB5', 'ge.467', 'a'), cloaked('g2', 'yB5', 'ge.467', 'a'), cloak('ca', 'yB5', 'a'), cloaked('g3', 'yB5', 'ge.467', 'b'), cloak('cb', 'yB5', 'b'), ru('r1', 'yP5')];
  it('two Cloaking counters in one Location show two "?" and move apart, each with its own "?"', () => {
    const { engine, state } = bed(two(), { phase: 'MPh' });
    const env = engine.env(state);
    expect(czHeight(env, 'yB5', 'ge')).toBe(2);
    expect(cloaksAt(env, 'yB5', 'ge').map((c) => [c.key, c.units.map((u) => u.id)])).toEqual([['a', ['g1', 'g2']], ['b', ['g3']]]);
    expect(env.query('move.cannotStart', { units: ['g1'], doubleTime: false, assault: false }, null)).toMatch(/one stack/);
    expect(env.query('move.cannotStart', { units: ['g1', 'g2'], doubleTime: false, assault: false }, null)).toMatch(/with their Cloaking counter/);
    expect(env.query('move.cannotStart', { units: ['g1', 'g2', 'cb'], doubleTime: false, assault: false }, null)).toMatch(/E1\.422/);
    expect(env.query('move.cannotStart', { units: ['ca', 'g1', 'g2'], doubleTime: false, assault: false }, null)).toBeNull();
    let s = act(engine, state, { type: 'move.start', units: ['ca', 'g1', 'g2'] } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'yC5' } as never).state;
    s = act(engine, s, { type: 'move.end' } as never).state;
    const after = engine.env(s);
    for (const id of ['g1', 'g2', 'ca']) expect((s.pieces[id]!.loc as { hex: string }).hex).toBe('yC5');
    expect(s.pieces['g3']!.tags[CLOAKED]).toBe('b');
    expect(s.pieces['cb']!.tags[CLOAK]).toBe('b');
    expect(czHeight(after, 'yB5', 'ge')).toBe(1);
    expect(czHeight(after, 'yC5', 'ge')).toBe(1);
  });
  it('combining: the counters of a Location become one, its units under one key and one "?"', () => {
    const { engine, state } = bed(two());
    const r = act(engine, state, { type: CLOAK_COMBINE_ACTION, loc: 'yB5' } as never);
    const env = engine.env(r.state);
    expect(cloaksAt(env, 'yB5', 'ge').map((c) => [c.key, c.units.map((u) => u.id), c.cz.length])).toEqual([['a', ['g1', 'g2', 'g3'], 1]]);
    expect(czHeight(env, 'yB5', 'ge')).toBe(1);
    expect(engine.legalActions(r.state, 'ge').some((a) => a.type === CLOAK_COMBINE_ACTION)).toBe(false);
  });
  it('breaking out: a unit leaves as a concealed unit of its own, an original unit staying; never the last one', () => {
    const { engine, state } = bed(two());
    const env = engine.env(state);
    expect(cloakSplitIllegal(env, 'ge', ['g3'])).toMatch(/original unit must remain/);
    expect(cloakSplitIllegal(env, 'ge', ['g1', 'g3'])).toMatch(/one Cloaking counter/);
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === CLOAK_SPLIT_ACTION).map((a) => a['units'])).toEqual([['g1'], ['g2']]);
    const r = act(engine, state, { type: CLOAK_SPLIT_ACTION, units: ['g1'] } as never);
    expect(r.state.pieces['g1']!.tags[CLOAKED]).toBeUndefined();
    expect(r.state.pieces['g1']!.tags['concealed']).toBe(true);
    expect(r.state.pieces['g2']!.tags[CLOAKED]).toBe('a');
    // Its own "?" (A12.11): two Cloaking counters, the new "?" and the squad beneath it.
    expect(czHeight(engine.env(r.state), 'yB5', 'ge')).toBe(4);
    expect(seatStream(engine, state, r.events, 'ru')).not.toContain('"g1"');
  });
  it('twin: after a break-out the other side cannot tell what stays in the Cloaking counter', () => {
    const a = bed([cloaked('g1', 'yB5', 'ge.467', 'a'), cloaked('g2', 'yB5', 'ge.467', 'a'), cloak('ca', 'yB5', 'a'), ru('r1', 'yP5')]);
    const b = bed([cloaked('g1', 'yB5', 'ge.467', 'a'), cloaked('g2', 'yB5', 'ge.L91', 'a'), cloak('ca', 'yB5', 'a'), ru('r1', 'yP5')]);
    const ra = act(a.engine, a.state, { type: CLOAK_SPLIT_ACTION, units: ['g1'] } as never);
    const rb = act(b.engine, b.state, { type: CLOAK_SPLIT_ACTION, units: ['g1'] } as never);
    expect(seatView(a.engine, ra.state, 'ru')).toBe(seatView(b.engine, rb.state, 'ru'));
  });
  it('into the next Player Turn: the unit broken out moves on its own, the Cloaking counter stays with its unit', () => {
    const { engine, state } = bed(two());
    const r = act(engine, state, { type: CLOAK_SPLIT_ACTION, units: ['g1'] } as never);
    const next = until(engine, until(engine, r.state, 'PFPh', 'ru'), 'MPh', 'ge');
    const env = engine.env(next);
    expect(next.pieces['g2']!.tags[CLOAKED]).toBe('a');
    expect(env.query('move.cannotStart', { units: ['g1'], doubleTime: false, assault: false }, null)).toBeNull();
    let s = act(engine, next, { type: 'move.start', units: ['g1'] } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'yC5' } as never).state;
    s = act(engine, s, { type: 'move.end' } as never).state;
    expect((s.pieces['g1']!.loc as { hex: string }).hex).toBe('yC5');
    expect(s.pieces['g1']!.tags['concealed']).toBe(true);
    expect(cloaksAt(engine.env(s), 'yB5', 'ge').map((c) => [c.key, c.units.map((u) => u.id)])).toEqual([['a', ['g2']], ['b', ['g3']]]);
  });
});

describe('ASLRB E1.72 Snipers vs Cloaking', () => {
  it('an effective Sniper dr removes the Cloaking counter: its units are placed on board unconcealed', () => {
    const { engine, state } = bed([cloaked('g1', 'yB5'), cloaked('g2', 'yB5'), cloak('c1', 'yB5'), ru('r1', 'yP5')], { dice: Array(20).fill(3) });
    const r = act(engine, state, { type: 'test.sniperHit', unit: 'g1', dr: 2 } as never);
    for (const id of ['g1', 'g2']) {
      expect(r.state.pieces[id]!.tags[CLOAKED]).toBeUndefined();
      expect(r.state.pieces[id]!.tags['concealed']).toBeUndefined();
    }
    expect(r.state.pieces['c1']?.loc.kind === 'hex').toBeFalsy();
  });
});

describe('ASLRB E1.71 Fire Lane at night', () => {
  it('the lane runs beyond the firer\'s NVR (4) to the MG\'s range', () => {
    // A Russian MMG (range 10) in yB5 at a moving German in yD5, its lane along the alternate grain of row 5.
    const pieces: PieceSpec[] = [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'yB5' }, { id: 'mg', def: 'ru.MMG', side: 'ru', heldBy: 'r1' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yD5' }];
    const { engine, state } = bed(pieces);
    const lane = computeLane(engine.env(state), { mg: 'mg', side: 'ru', target: 'yD5', crew: ['r1'] }, 'alt-left', 'yL5');
    expect(lane?.locs.map((l) => l.loc)).toContain('yJ5');
  });
});

describe('ASLRB E1.53 Straying', () => {
  it('a coloured 6 strays Lax units, Normal ones on a white ≥ 3, Stealthy ones on a white ≥ 5', () => {
    expect(strays('lax', 1, 6)).toBe(true);
    expect(strays('normal', 2, 6)).toBe(false);
    expect(strays('normal', 3, 6)).toBe(true);
    expect(strays('stealthy', 4, 6)).toBe(false);
    expect(strays('stealthy', 5, 6)).toBe(true);
    expect(strays('lax', 6, 5)).toBe(false);
  });
});

describe('ASLRB E1.92-E1.923 Starshells', () => {
  // A German 8-1 leader in yB5 sees a Russian squad in yD5 (E1.91 met). Usage dr 1, then the placement DR.
  const pieces = (): PieceSpec[] => [{ id: 'l1', def: 'ge.L81', side: 'ge', hex: 'yB5' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yB5' }, ru('r1', 'yD5')];
  it('none by day; the ATTACKER in his PFPh; method 3 places it exactly three hexes away', () => {
    const day = bed(pieces(), { night: false });
    expect(starshellUnitIllegal(day.engine.env(day.state), 'ge', 'l1')).toMatch(/night/);
    const { engine, state } = bed(pieces());
    const env = engine.env(state);
    expect(starshellUnitIllegal(env, 'ge', 'l1')).toBeNull();
    expect(starshellUnitIllegal(env, 'ru', 'r1')).toMatch(/E1\.92/);
    const ring = starshellHexes(env, 'ge', 'yB5', 3);
    expect(ring).toContain('yE5');
    expect(ring).not.toContain('yD5');
    expect(starshellHexes(env, 'ge', 'yB5', 2)).toContain('yD5');
  });
  it('Usage dr ≤ 4 for a leader; it Illuminates three hexes around where it lands until the Player Turn ends', () => {
    // Usage dr 1, then method 1's Random Direction dr.
    const { engine, state } = bed(pieces(), { dice: [1, 1, ...Array(80).fill(6)] });
    const r = act(engine, state, { type: STARSHELL_ACTION, unit: 'l1', hex: 'yB5', method: 1 } as never);
    expect(r.events.some((e) => e.type === 'asl.night.starshell' && (e.payload as { ok?: boolean }).ok === true)).toBe(true);
    const env = engine.env(r.state);
    expect(nightExt(env).illum?.length).toBe(1);
    expect(illuminated(env, 'yD5')).toBe(true);
    // No Gunflash, no loss of "?" for the firer (E1.921).
    expect(nightExt(env).flash ?? []).toEqual([]);
    // One attempt per hex per phase.
    expect(starshellUnitIllegal(env, 'ge', 'g1')).toMatch(/one Starshell attempt|One Starshell attempt/i);
    const next = until(engine, r.state, 'PFPh', 'ru');
    expect(nightExt(engine.env(next)).illum ?? []).toEqual([]);
    expect(illuminated(engine.env(next), 'yD5')).toBe(false);
  });
  it('a failed Usage dr bars that unit for the rest of the Player Turn', () => {
    const { engine, state } = bed(pieces(), { dice: [6, ...Array(80).fill(6)] });
    const r = act(engine, state, { type: STARSHELL_ACTION, unit: 'l1', hex: 'yB5', method: 1 } as never);
    expect(nightExt(engine.env(r.state)).illum ?? []).toEqual([]);
    expect(engine.validate(r.state, { type: STARSHELL_ACTION, unit: 'l1', hex: 'yB5', method: 1, side: 'ge', decisionId: engine.currentDecision(r.state)!.id } as never)).toMatch(/E1\.92/);
  });
  it('twin: a Cloaked firer is placed beneath a "?" and not named to the other side', () => {
    const cl: PieceSpec[] = [{ id: 'l1', def: 'ge.L81', side: 'ge', hex: 'yB5', tags: { concealed: true, [CLOAKED]: true } }, cloak('c1', 'yB5'), ru('r1', 'yD5')];
    const { engine, state } = bed(cl, { dice: [6, ...Array(80).fill(6)] });
    const r = act(engine, state, { type: STARSHELL_ACTION, unit: 'l1', hex: 'yB5', method: 1 } as never);
    expect(r.state.pieces['l1']!.tags[CLOAKED]).toBeUndefined();
    expect(r.state.pieces['l1']!.tags['concealed']).toBe(true);
    const stream = seatStream(engine, state, r.events, 'ru');
    expect(stream).not.toContain('"l1"');
    expect(stream).toContain('asl.night.starshell');
  });
  it('is offered to a leader on the PFPh\'s decision', () => {
    const { engine, state } = bed(pieces());
    expect(engine.legalActions(state, 'ge').some((a) => a.type === STARSHELL_ACTION)).toBe(true);
  });
});
