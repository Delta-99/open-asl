import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, czAt, hiddenUnitsModule, piecesModule, redactState, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * Hidden vehicles (ASLRB A12.3: HIP records "the TCA/VCA for AFVs"; "Hidden Status is considered the equal of concealment").
 * - A12.32: "Hidden units may not move (even within their hex or to change a CA) ... and remain hidden. If a hidden unit is to
 *   move/advance it must first be placed on the mapboard beneath a '?'"; A12.31 (errata) with Q&A [K33] to A12.14 & A12.3: to
 *   act it must not be HIP, and a voluntary forfeiture places it beneath a "?". A "?" over a vehicle is 5/8" (A12.2). The
 *   vehicle row of the Table then decides: a start, a stop, firing (Case B) at any range in a Good Order enemy's LOS, a turret
 *   turn (Case D) within 16 hexes; out of every such LOS the "?" stays (Case F). A12.34 is for Emplaced non-vehicular Guns: a
 *   vehicle's MA shot never keeps HIP by it.
 * - A12.32 Deny: "A hidden unit may sacrifice its hidden status and become concealed to prevent an opposing unit in LOS from
 *   gaining concealment"; a crewed vehicle is an unbroken ground unit (A12.1).
 * - A12.15 Detection: Infantry attempting to enter its Location: "all hidden Units in the Location must be placed on board
 *   beneath a '?' prior to that Random Selection", the vehicle one of the counters beneath the top "?" (A.9).
 * - A11.19: "A hidden unit must be placed on board beneath a '?' counter at the start of any CCPh in which it is in the same
 *   Location as an enemy unit"; its Strength Factor is shown.
 *
 * Board z is Open Ground but for the woods set here: zK5 to zK9 is 4 hexes, zK5 to zCC5 18. The card lets the Germans hide
 * units in zK5, where the PzKpfw IVF2 waits hidden (VCA 0, TCA 0).
 */
const testTag: RuleModule = {
  id: 'test.hiddenVehicles',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, unknown> }>({ type: 'test.tag', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => void ctx.emit('piece.tagged', { id: a.id, tags: a.tags }) });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule, testFire, testTag];
const scenario = (first: string) => ({
  firstSide: first,
  date: '20 August 1942',
  month: 8,
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
  ],
  forces: [{ id: 'ge', side: 'ge', units: [], setup: { kind: 'area', description: 'test', hexes: ['zK5'] } }],
  ssr: [{ module: 'hidden-units', params: { side: 'ge', quota: 2 }, text: 'HIP' }],
});
const PZ = (tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { vca: 0, ca: 0, hip: true, ...tags } });
const ru = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, tags });
const woods = (...hexes: string[]): Record<string, HexTerrainSpec> => Object.fromEntries(hexes.map((h) => [h, { terrain: 'woods' }]));
const bed = (pieces: PieceSpec[], opts: { phase?: string; first?: string; dice?: number[]; terrain?: Record<string, HexTerrainSpec> } = {}) =>
  makeEngine({
    board: 'z',
    scenario: scenario(opts.first ?? 'ge') as never,
    modules: ASL,
    startPhase: opts.phase ?? 'MPh',
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    terrain: opts.terrain ?? woods('zK5'),
    pieces,
    seed: 'hiddenVehicles',
    ...(opts.dice ? { dice: opts.dice } : {}),
  });
const go = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const of = (t: { events: unknown[] }, type: string) => (t.events as LoggedEvent[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const isHid = (s: GameState, id: string) => s.pieces[id]?.tags['hip'] === true;
const concealed = (s: GameState, id: string) => s.pieces[id]?.tags['concealed'] === true;
const top = (engine: Engine, s: GameState) => czAt(engine.env(s), 'zK5', 'ge').map((p) => p.defId);

describe('A12.32, A12.31: a hidden vehicle that acts is first placed beneath a 5/8" "?", and the vehicle row decides', () => {
  it('a start out of every Good Order LOS (Case F): beneath a 5/8" "?" it keeps, its MGs out of hiding with it', () => {
    const { engine, state } = bed([PZ(), ru('r1', 'zK9', { broken: true })]);
    const t = go(engine, state, { type: 'vmove.start', vehicle: 'pz' });
    expect(isHid(t.state, 'pz')).toBe(false);
    expect(concealed(t.state, 'pz')).toBe(true);
    expect(top(engine, t.state)).toEqual([CZ5_DEF_ID]);
    expect(of(t, 'sk4.concealment.gained').map((p) => p['reason'])).toEqual(['hipAct']);
    expect(of(t, 'sk2.hip.unitRevealed')).toEqual([]);
    for (const mg of ['pz.bmg', 'pz.cmg']) expect(isHid(t.state, mg), mg).toBe(false);
  });

  it('a start in a Good Order LOS: the "?" it comes out beneath is lost (Case B), at 4 hexes and at 18 alike', () => {
    for (const hex of ['zK9', 'zCC5']) {
      const { engine, state } = bed([PZ(), ru('r1', hex)]);
      const t = go(engine, state, { type: 'vmove.start', vehicle: 'pz' });
      expect(of(t, 'sk4.concealment.gained').map((p) => p['reason']), hex).toEqual(['hipAct']);
      expect(of(t, 'sk4.concealment.lost').map((p) => p['reason']), hex).toEqual(['moved']);
      expect(concealed(t.state, 'pz') || isHid(t.state, 'pz'), hex).toBe(false);
      expect(top(engine, t.state), hex).toEqual([]);
    }
  });

  it('its MA fires: beneath a 5/8" "?" before the shot (A12.34 keeps no vehicle hidden), kept out of every Good Order LOS, lost in one at 18 hexes', () => {
    const shot = { type: 'fire.ordnance', shot: { weapon: 'pz', target: 'zK3', targetType: 'ITT' } };
    const out = bed([PZ(), ru('r2', 'zK3', { broken: true })], { phase: 'PFPh' });
    const t = go(out.engine, out.state, shot);
    expect(of(t, 'sk2.ordnance.shot')).toHaveLength(1);
    expect(isHid(t.state, 'pz')).toBe(false);
    expect(concealed(t.state, 'pz')).toBe(true);
    expect(of(t, 'sk2.hip.revealed')).toEqual([]);
    const seen = bed([PZ(), ru('r2', 'zK3', { broken: true }), ru('r1', 'zCC5')], { phase: 'PFPh' });
    const u = go(seen.engine, seen.state, shot);
    expect(of(u, 'sk4.concealment.gained').map((p) => p['reason'])).toEqual(['hipAct']);
    expect(of(u, 'sk4.concealment.lost').map((p) => p['reason'])).toEqual(['fire']);
    expect(concealed(u.state, 'pz') || isHid(u.state, 'pz')).toBe(false);
  });

  it('its MG fires on the IFT: beneath a 5/8" "?" first, the Table then deciding as for the MA', () => {
    const fire = { type: 'test.fire', decl: { units: [], sw: ['pz.cmg'], target: 'zK3' }, mode: 'prep' };
    const out = bed([PZ(), ru('r2', 'zK3', { broken: true })], { phase: 'PFPh' });
    const t = go(out.engine, out.state, fire);
    expect(of(t, 'sk1.fire.attack')).toHaveLength(1);
    expect([isHid(t.state, 'pz'), concealed(t.state, 'pz')]).toEqual([false, true]);
    const seen = bed([PZ(), ru('r2', 'zK3', { broken: true }), ru('r1', 'zK9')], { phase: 'PFPh' });
    const u = go(seen.engine, seen.state, fire);
    expect([isHid(u.state, 'pz'), concealed(u.state, 'pz')]).toEqual([false, false]);
  });

  it('a turret turned for a shot (A12.32 "even ... to change a CA"; Case D): beneath a 5/8" "?" with the turn, then the shot\'s Case B', () => {
    // The only Russian left is the broken target: out of every Good Order LOS the "?" stays through the turn and the shot.
    const run = (target: string) => {
      const { engine, state } = bed([PZ(), ru('r2', target, { broken: true })], { phase: 'PFPh' });
      const a = engine.legalActions(state, 'ge').find((x) => x.type === 'fire.ordnance' && (x['shot'] as { target: string; targetType: string }).target === target && (x['shot'] as { targetType: string }).targetType === 'ITT')!;
      return { a, t: engine.submit(state, a) };
    };
    const turned = [run('zK8'), run('zK2')].find((r) => (r.a['shot'] as { ca?: number }).ca !== undefined)!;
    expect(of(turned.t, 'sk2.gun.ca')).toHaveLength(1);
    expect(of(turned.t, 'sk4.concealment.gained').map((p) => p['reason'])).toEqual(['hipAct']);
    expect([isHid(turned.t.state, 'pz'), concealed(turned.t.state, 'pz')]).toEqual([false, true]);
  });

  it('"Come out beneath a \'?\'" (hip.comeOut): free, no activity, a 5/8" "?" over it even in a Good Order LOS', () => {
    const { engine, state } = bed([PZ(), ru('r1', 'zK9')], { phase: 'PFPh' });
    const t = go(engine, state, { type: 'hip.comeOut', units: ['pz'] });
    expect([isHid(t.state, 'pz'), concealed(t.state, 'pz')]).toEqual([false, true]);
    expect(top(engine, t.state)).toEqual([CZ5_DEF_ID]);
    expect(of(t, 'sk4.concealment.gained').map((p) => p['reason'])).toEqual(['comeOut']);
    expect(of(t, 'sk4.concealment.lost')).toEqual([]);
  });

  it('the Russian sees the same 5/8" "?" come out whatever the hidden TCA and BU/CE status (A12.2, A12.3)', () => {
    const a = bed([PZ({ ca: 0 }), ru('r1', 'zK9', { broken: true })], { phase: 'PFPh' });
    const b = bed([PZ({ ca: 4, ce: true }), ru('r1', 'zK9', { broken: true })], { phase: 'PFPh' });
    const view = (engine: Engine, s: GameState) => JSON.stringify({ ...redactState(engine, s, 'ru'), seq: 0 });
    expect(view(a.engine, a.state)).toBe(view(b.engine, b.state));
    const ta = go(a.engine, a.state, { type: 'hip.comeOut', units: ['pz'] });
    const tb = go(b.engine, b.state, { type: 'hip.comeOut', units: ['pz'] });
    const stream = (engine: Engine, s: GameState, events: unknown[]) => JSON.stringify(engine.redactTransition('ru', (x) => redactState(engine, x, 'ru'), s, events as LoggedEvent[]).map((e) => ({ type: e.type, payload: e.payload })));
    expect(stream(a.engine, a.state, ta.events)).toBe(stream(b.engine, b.state, tb.events));
    expect(view(a.engine, ta.state)).toBe(view(b.engine, tb.state));
  });
});

/** Every decision answered with its pass (a window: the choice given), or the end of the phase, until `phase` of `attacker`. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string, windows: (d: { window: string; units?: string[] }) => Record<string, unknown>, events: LoggedEvent[] = []): GameState {
  let s = s0;
  for (let i = 0; i < 400; i++) {
    if (s.phase === phase && s.attacker === attacker) return s;
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = d.kind === 'asl.cz.window' ? { type: 'cz.window', choice: windows(d.data as { window: string }), side: d.owner, decisionId: d.id } : (['defPass', 'move.end'].map((t) => legal.find((a) => a.type === t)).find(Boolean) ?? legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length === 0) ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!);
    const t = engine.submit(s, pick as Action);
    events.push(...(t.events as LoggedEvent[]));
    s = t.state;
  }
  throw new Error(`never reached ${phase}`);
}

describe('A12.32 Deny: a hidden vehicle gives up HIP beneath a 5/8" "?" to deny an enemy "?" gain', () => {
  // The Russian 4-4-7 in the woods of zK9, 4 hexes from the hidden tank, ends its Player Turn unconcealed in Good Order.
  const run = (deny: boolean) => {
    const { engine, state } = bed([PZ(), ru('r1', 'zK9')], { phase: 'CCPh', first: 'ru', terrain: woods('zK5', 'zK9') });
    const windows: string[][] = [];
    const s = until(engine, state, 'RPh', 'ge', (d) => {
      if (d.window !== 'deny') return { yes: false };
      windows.push(d.units ?? []);
      return { units: deny ? ['pz'] : [] };
    });
    return { s, windows };
  };

  it('offered among the hidden units that could deny it; taken, the tank is beneath a 5/8" "?" and the squad gains none', () => {
    const r = run(true);
    expect(r.windows).toEqual([['pz']]);
    expect([isHid(r.s, 'pz'), concealed(r.s, 'pz')]).toEqual([false, true]);
    expect(concealed(r.s, 'r1')).toBe(false);
  });

  it('declined: the tank stays hidden and the squad gains its "?" (Case J)', () => {
    const r = run(false);
    expect(isHid(r.s, 'pz')).toBe(true);
    expect(concealed(r.s, 'r1')).toBe(true);
  });
});

describe('A12.15 Detection: Infantry attempting to enter a hidden vehicle\'s Location', () => {
  it('the vehicle is placed beneath a 5/8" "?" first, revealed by Random Selection, and the squad forced back', () => {
    const { engine, state } = bed([PZ(), ru('r1', 'zK6')], { first: 'ru' });
    let s = go(engine, state, { type: 'move.start', units: ['r1'] }).state;
    const t = go(engine, s, { type: 'move.step', to: 'zK5' });
    s = t.state;
    expect(of(t, 'sk4.concealment.gained').filter((p) => (p['units'] as string[]).includes('pz')).map((p) => p['reason'])).toEqual(['hip']);
    expect(of(t, 'sk4.concealment.lost').filter((p) => (p['units'] as string[]).includes('pz')).map((p) => p['reason'])).toEqual(['detected']);
    expect([isHid(s, 'pz'), concealed(s, 'pz')]).toEqual([false, false]);
    expect(s.pieces['r1']!.loc).toMatchObject({ hex: 'zK6' });
    expect(of(t, 'sk2.hip.unitRevealed')).toEqual([]);
  });
});

describe('A11.19: a hidden vehicle in a Location with an enemy unit at the start of the CCPh', () => {
  it('is placed beneath a 5/8" "?" and its Strength Factor shown', () => {
    const { engine, state } = bed([PZ(), ru('r1', 'zK5'), ru('r9', 'zA1', { broken: true })], { phase: 'APh', first: 'ru' });
    const events: LoggedEvent[] = [];
    let s = state;
    for (let i = 0; i < 40 && !events.some((e) => e.type === 'asl.cz.shown'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length === 0) ?? legal.find((a) => a.type === 'cc.arranged') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!;
      const t = engine.submit(s, pick);
      events.push(...(t.events as LoggedEvent[]));
      s = t.state;
    }
    expect(events.filter((e) => e.type === 'sk4.concealment.gained').map((e) => (e.payload as { units: string[] }).units)).toContainEqual(['pz']);
    expect(events.filter((e) => e.type === 'asl.cz.shown').map((e) => e.payload)).toContainEqual({ loc: 'zK5', side: 'ge', def: 'ge.pzivf2', reason: 'cc' });
    expect(isHid(s, 'pz')).toBe(false);
  });
});

describe('A12.14 with Q&A [K33] to A12.31 & A12.32: a hidden vehicle as the Good Order watcher that strips an enemy "?"', () => {
  it('a concealed Russian squad fires 4 hexes from the hidden tank, no other Good Order German seeing it: the tank may come out beneath a 5/8" "?" to strip it', () => {
    const run = (yes: boolean) => {
      const { engine, state } = bed(
        [PZ(), ru('r1', 'zK9', { concealed: true }), { id: 'q1', def: CZ_DEF_ID, side: 'ru', hex: 'zK9' }, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zM9', tags: { broken: true } }],
        { phase: 'PFPh', first: 'ru', terrain: woods('zK5', 'zK9') },
      );
      let t = go(engine, state, { type: 'test.fire', decl: { units: ['r1'], sw: [], target: 'zM9' }, mode: 'prep' });
      const w = engine.currentDecision(t.state)!;
      expect(w.kind).toBe('asl.cz.window');
      expect(w.data).toMatchObject({ window: 'strip', units: ['pz'] });
      t = go(engine, t.state, { type: 'cz.window', choice: { yes } });
      // The new 5/8" stack may be forced out by the Russian (A12.14 with A12.2): he declines.
      while ((engine.currentDecision(t.state)?.data as { window?: string } | undefined)?.window === 'forceOut') t = go(engine, t.state, { type: 'cz.window', choice: { yes: false } });
      return t;
    };
    const taken = run(true);
    expect([isHid(taken.state, 'pz'), concealed(taken.state, 'pz')]).toEqual([false, true]);
    expect(concealed(taken.state, 'r1')).toBe(false);
    const kept = run(false);
    expect(isHid(kept.state, 'pz')).toBe(true);
    expect(concealed(kept.state, 'r1')).toBe(true);
  });
});

describe('A12.2 with A12.3: a hidden vehicle set up in a woods-road hex is on the road once play begins (Case H)', () => {
  it('revealed at once when a Good Order enemy ground unit has a LOS to it that does not cross the woods; in plain woods it stays hidden', () => {
    const road: Record<string, HexTerrainSpec> = { zK5: { terrain: 'woods', features: ['road:dirt', 'woods-road'] } };
    const rally = { type: 'test.tag', id: 'r1', tags: { broken: null } };
    const onRoad = bed([PZ(), ru('r1', 'zK9', { broken: true })], { phase: 'PFPh', terrain: road });
    expect(isHid(onRoad.state, 'pz')).toBe(true);
    const t = go(onRoad.engine, onRoad.state, rally);
    expect(of(t, 'sk2.hip.unitRevealed')).toEqual([{ unit: 'pz', hex: 'zK5', reason: 'caseH' }]);
    expect([isHid(t.state, 'pz'), concealed(t.state, 'pz')]).toEqual([false, false]);
    const inWoods = bed([PZ(), ru('r1', 'zK9', { broken: true })], { phase: 'PFPh' });
    expect(isHid(go(inWoods.engine, inWoods.state, rally).state, 'pz')).toBe(true);
  });
});
