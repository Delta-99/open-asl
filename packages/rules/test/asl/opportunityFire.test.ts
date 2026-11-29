import { describe, expect, it } from 'vitest';
import { deepEqual, type Action, type Engine, type GameEvent, type GameState, type LoggedEvent, type RuleModule } from '@asl/engine';
import { aslCoreModules, caChangeIllegal, piecesModule, redactState, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Opportunity Fire (ASLRB A7.25): designated in the PFPh; no PFPh fire, no movement; in the AFPh full FP, Multiple ROF,
 * Intensive Fire, no Assault Fire, no Case B or C3; Prep Fire once fired; every counter off at the AFPh end (A3.5).
 * Board u, Open Ground; the Germans are the ATTACKER; the Russian target stands four hexes away in uQ9.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const AM_RU: Partial<ScenarioDef> = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const TARGET: PieceSpec = { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' };

function game(pieces: PieceSpec[], opts: { asl?: boolean; scenario?: Partial<ScenarioDef>; seed?: string; building?: boolean; wall?: boolean } = {}) {
  const terrain: Record<string, HexTerrainSpec> | undefined = opts.building ? { uQ9: { terrain: 'building-stone', buildingId: 'u-Q9' } } : opts.wall ? { uQ7: { terrain: 'building-stone', buildingId: 'u-Q7' } } : undefined;
  return makeEngine({ board: 'u', scenario: opts.scenario ?? GE_RU, modules: opts.asl === false ? SK : ASL, startPhase: 'PFPh', pieces: [...pieces, TARGET], seed: opts.seed ?? 'opp', ...(terrain ? { terrain } : {}) });
}
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
/** Ends phases (passing any interrupt) until `phase` of `attacker`'s Player Turn. */
function until(engine: Engine, s0: GameState, phase: string, attacker?: string) {
  let s = s0;
  for (let i = 0; i < 200 && !(s.phase === phase && (!attacker || s.attacker === attacker)); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick =
      legal.find((x) => x.type === 'defPass') ??
      legal.find((x) => x.type === 'move.end') ??
      legal.find((x) => x.type === 'endPhase') ??
      legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ??
      legal.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('move') && !x.type.startsWith('advance.')) ??
      legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}
const attacks = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as { fp: number; fpParts?: { piece: string; fp: number; explain: { id: string }[] }[]; explain: { id: string }[] });
const shots = (events: GameEvent[]) => events.filter((e) => e.type === 'sk2.ordnance.shot').map((e) => e.payload as { explain: { id: string }[] });
const designate = (engine: Engine, s: GameState, units: string[]) => act(engine, s, { type: 'fire.opportunity', units }).state;

describe('A7.25 Opportunity Fire: designation in the PFPh', () => {
  const pieces: PieceSpec[] = [
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5', tags: { cx: true } },
    { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ6' },
  ];

  it('a 4-6-7 with a MMG is designated: both under the Bounding Fire counter, CX off (A3.2, A4.51)', () => {
    const { engine, state } = game(pieces);
    const legal = engine.legalActions(state, 'ge').filter((a) => a.type === 'fire.opportunity');
    expect(legal.map((a) => (a as unknown as { units: string[] }).units)).toEqual([['g'], ['g2']]);
    const s = designate(engine, state, ['g']);
    expect(s.pieces['g']!.tags).toMatchObject({ fire: 'opp', oppFirer: true });
    expect(s.pieces['g']!.tags['cx']).toBeUndefined();
    expect(s.pieces['mmg']!.tags).toMatchObject({ fire: 'opp', oppFirer: true });
    expect(check(engine, s, { type: 'fire.opportunity', units: ['g'] })).toMatch(/already designated/);
  });

  it('no PFPh fire by it or its MMG, and it may not move in the MPh (A7.25, A4.1)', () => {
    const { engine, state } = game(pieces);
    let s = designate(engine, state, ['g']);
    expect(check(engine, s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ9' } })).toMatch(/Opportunity Fire.*A7\.25/);
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uQ9' } })).toMatch(/Opportunity Fire.*A7\.25/);
    s = until(engine, s, 'MPh');
    expect(check(engine, s, { type: 'move.start', units: ['g'] })).toMatch(/designated Opportunity Fire: it may not move \(ASLRB A7\.25\)/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a as unknown as { units: string[] }).units.includes('g'))).toBe(false);
  });

  it('a unit that fired, a broken or TI unit and a vehicle are refused with their reasons (A7.25, D3.3)', () => {
    const { engine, state } = game([
      ...pieces,
      { id: 'b', def: 'ge.467', side: 'ge', hex: 'uR5', tags: { broken: true } },
      { id: 't', def: 'ge.467', side: 'ge', hex: 'uR6', tags: { ti: true } },
      { id: 'v', def: 'ge.pzivf2', side: 'ge', hex: 'uS5' },
    ]);
    let s = act(engine, state, { type: 'fire', decl: { units: ['g2'], sw: [], target: 'uQ9' } }).state;
    expect(check(engine, s, { type: 'fire.opportunity', units: ['g2'] })).toMatch(/has fired this Player Turn/);
    expect(check(engine, s, { type: 'fire.opportunity', units: ['b'] })).toMatch(/broken/);
    expect(check(engine, s, { type: 'fire.opportunity', units: ['t'] })).toMatch(/TI/);
    expect(check(engine, s, { type: 'fire.opportunity', units: ['v'] })).toMatch(/vehicle may not use Opportunity Fire \(ASLRB D3\.3\)/);
    expect(check(engine, s, { type: 'fire.opportunity', units: ['mmg'] })).toMatch(/weapon is designated with the Infantry/);
    s = until(engine, s, 'MPh');
    expect(check(engine, s, { type: 'fire.opportunity', units: ['g'] })).toMatch(/your own PFPh/);
  });

  it('a designated leader directs no fire in the PFPh (A7.25, A7.531)', () => {
    const { engine, state } = game([...pieces, { id: 'ldr', def: 'ge.L91', side: 'ge', hex: 'uQ6' }]);
    const s = designate(engine, state, ['ldr']);
    expect(check(engine, s, { type: 'fire', decl: { units: ['g2'], sw: [], target: 'uQ9', directors: ['ldr'] } })).toMatch(/directs no fire in the PFPh/);
    expect(check(engine, s, { type: 'fire', decl: { units: ['g2'], sw: [], target: 'uQ9' } })).toBeNull();
  });

  it('the Starter Kit has no designation', () => {
    const { engine, state } = game(pieces, { asl: false });
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'fire.opportunity')).toBe(false);
    expect(check(engine, state, { type: 'fire.opportunity', units: ['g'] })).toMatch(/Unknown action/);
  });
});

describe('A7.25 Opportunity Fire in the AFPh', () => {
  const pieces: PieceSpec[] = [
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ6' },
  ];
  const afph = (more: PieceSpec[] = []) => {
    const { engine, state } = game([...pieces, ...more]);
    return { engine, s: until(engine, designate(engine, state, ['g']), 'AFPh') };
  };

  it('the squad and its MMG fire at full FP, the MMG keeps ROF and fires again; both end marked Prep Fire (A7.24, A7.25, A9.2)', () => {
    const { engine, s: s0 } = afph();
    // DR 10 on the 8 column: no effect; colored 2 within the MMG's ROF 2.
    engine.forceDice(6, 2, 6, 6);
    let t = act(engine, s0, { type: 'fire', decl: { units: ['g'], sw: ['mmg'], target: 'uQ9' } });
    let a = attacks(t.events)[0]!;
    expect(a.fp).toBe(9);
    expect((a.fpParts ?? []).flatMap((p) => p.explain.map((x) => x.id))).not.toContain('sk1.fp.advancing');
    let s = t.state;
    expect(s.pieces['g']!.tags['fire']).toBe('prep');
    expect(s.pieces['mmg']!.tags['fire']).toBe('opp');
    expect(t.events.some((e) => e.type === 'sk1.fire.rof' && (e.payload as { kept: unknown[] }).kept.length === 1)).toBe(true);
    expect(check(engine, s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ9' } })).toMatch(/already fired/);
    // Colored 3: ROF lost, the MMG flips to Prep Fire.
    engine.forceDice(4, 3);
    t = act(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uQ9' } });
    a = attacks(t.events)[0]!;
    expect(a.fp).toBe(5);
    s = t.state;
    expect(s.pieces['mmg']!.tags['fire']).toBe('prep');
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uQ9' } })).toMatch(/already fired/);
  });

  it('a 4-6-7 not designated fires in the same AFPh at half FP, its ROF lost (A7.24)', () => {
    const { engine, s } = afph([{ id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g2' }]);
    engine.forceDice(5, 1);
    const t = act(engine, s, { type: 'fire', decl: { units: ['g2'], sw: ['lmg'], target: 'uQ9' } });
    expect(attacks(t.events)[0]!.fp).toBe(3.5);
    expect(t.state.pieces['g2']!.tags['fire']).toBe('adv');
    expect(t.state.pieces['lmg']!.tags['fire']).toBe('adv');
  });

  it('the AFPh legal list offers the Opportunity Firer', () => {
    const { engine, s } = afph();
    const fires = engine.legalActions(s, 'ge').filter((a) => a.type === 'fire').map((a) => (a as unknown as { decl: { units: string[]; sw: string[] } }).decl);
    expect(fires.some((d) => d.units.includes('g') || d.sw.includes('mmg'))).toBe(true);
  });

  it('broken in the DFPh it cannot fire, and its counter is off at the AFPh end (A7.25, A3.5)', () => {
    const { engine, state } = game(pieces);
    let s = until(engine, designate(engine, state, ['g']), 'DFPh');
    // The Russian 4-6-7: DR 3 on the 4 column is a 2MC; DR 11 fails it.
    engine.forceDice(2, 1, 6, 5);
    s = act(engine, s, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uQ5' } }).state;
    expect(s.pieces['g']!.tags['broken']).toBe(true);
    s = until(engine, s, 'AFPh');
    expect(check(engine, s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ9' } })).toMatch(/not in Good Order/);
    s = until(engine, s, 'RtPh');
    for (const id of ['g', 'mmg']) {
      expect(s.pieces[id]!.tags['fire']).toBeUndefined();
      expect(s.pieces[id]!.tags['oppFirer']).toBeUndefined();
    }
  });

  it('across turns: fired, advanced, then moves and Prep Fires normally in the next German Player Turn', () => {
    const { engine, s: s0 } = afph();
    engine.forceDice(5, 3);
    let s = act(engine, s0, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uQ9' } }).state;
    s = until(engine, s, 'APh');
    expect(s.pieces['g']!.tags['fire']).toBeUndefined();
    expect(s.pieces['mmg']!.tags['fire']).toBeUndefined();
    expect(Object.values(s.pieces).some((p) => p.tags['oppFirer'] !== undefined || p.tags['fire'] === 'opp')).toBe(false);
    s = until(engine, s, 'PFPh', 'ge');
    expect(s.turn).toBe(2);
    engine.forceDice(5, 3);
    s = act(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uQ9' } }).state;
    expect(s.pieces['mmg']!.tags['fire']).toBe('prep');
    s = until(engine, s, 'MPh');
    expect(check(engine, s, { type: 'move.start', units: ['g2'] })).toBeNull();
  });
});

describe('A7.25, A7.36: an Opportunity Firer has no Assault Fire; pinned, no FT', () => {
  it('a designated 6-6-6 fires 6 FP; one not designated 3 +1 Assault Fire', () => {
    const { engine, state } = game(
      [
        { id: 'a', def: 'am.666', side: 'am', hex: 'uQ5' },
        { id: 'b', def: 'am.666', side: 'am', hex: 'uQ6' },
      ],
      { scenario: AM_RU },
    );
    let s = until(engine, designate(engine, state, ['a']), 'AFPh');
    engine.forceDice(6, 6);
    let t = act(engine, s, { type: 'fire', decl: { units: ['a'], sw: [], target: 'uQ9' } });
    expect(attacks(t.events)[0]!.fp).toBe(6);
    s = t.state;
    engine.forceDice(6, 6);
    t = act(engine, s, { type: 'fire', decl: { units: ['b'], sw: [], target: 'uQ9' } });
    expect(attacks(t.events)[0]!.fp).toBe(4);
  });

  it('pinned: its FT is refused, its own FP halved once (pin, not the AFPh) (A7.25, A7.8)', () => {
    const { engine, state } = game([
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ8', tags: { pinned: true } },
      { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'g' },
    ]);
    const s = until(engine, designate(engine, state, ['g']), 'AFPh');
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['ft'], target: 'uQ9' } })).toMatch(/pinned unit cannot fire a FT/);
    engine.forceDice(6, 6);
    const t = act(engine, s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ9' } });
    // 4 FP, x2 Point Blank, ½ pinned: 4.
    expect(attacks(t.events)[0]!.fp).toBe(4);
  });
});

describe('A7.25, C5.2, C5.6: ordnance under Opportunity Fire', () => {
  const gunGame = (designated: boolean) => {
    const { engine, state } = game([
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uQ5' },
      { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
    ]);
    const s = designated ? designate(engine, state, ['c']) : state;
    return { engine, s };
  };
  /** The hexspine whose Covered Arc holds the target (the one a shot at it may turn to). */
  const spineTo = (engine: Engine, s: GameState) => [0, 1, 2, 3, 4, 5].find((ca) => !check(engine, s, { type: 'fire.ordnance', shot: { weapon: 'at', target: 'uQ9', targetType: 'ITT', ca } }))!;

  it('the CA turns only with the AFPh shot: no change before it (A7.25)', () => {
    const { engine, s } = gunGame(true);
    expect(caChangeIllegal(engine.env(s), 'at', 'ge')).toMatch(/Opportunity Fire: the CA turns only with the AFPh shot/);
  });

  it('the AFPh shot turns the CA (Case A), takes no Case B, keeps ROF, then Intensive Fire (C5.2, C5.6)', () => {
    const { engine, s: s0 } = gunGame(true);
    let s = until(engine, s0, 'AFPh');
    const ca = spineTo(engine, s);
    expect(ca).not.toBe(0);
    // A miss whose colored die keeps the ROF (2, one less for the NT Gun's CA change: 1).
    engine.forceDice(6, 1);
    let t = act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'at', target: 'uQ9', targetType: 'ITT', ca } });
    let ids = shots(t.events)[0]!.explain.map((x) => x.id);
    expect(ids).toContain('sk2.th.caChange');
    expect(ids).not.toContain('sk2.th.afph');
    s = t.state;
    expect(s.pieces['at']!.tags['fire']).toBe('opp');
    engine.forceDice(6, 5);
    t = act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'at', target: 'uQ9', targetType: 'ITT' } });
    ids = shots(t.events)[0]!.explain.map((x) => x.id);
    expect(ids).not.toContain('sk2.th.afph');
    s = t.state;
    expect(s.pieces['at']!.tags['fire']).toBe('prep');
    expect(check(engine, s, { type: 'fire.ordnance', shot: { weapon: 'at', target: 'uQ9', targetType: 'ITT', intensive: true } })).toBeNull();
  });

  it('a Gun not designated takes Case B and no Intensive Fire in the AFPh', () => {
    const { engine, s: s0 } = gunGame(false);
    const s = until(engine, s0, 'AFPh');
    const ca = spineTo(engine, s);
    engine.forceDice(6, 2);
    const t = act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'at', target: 'uQ9', targetType: 'ITT', ca } });
    expect(shots(t.events)[0]!.explain.map((x) => x.id)).toContain('sk2.th.afph');
    expect(check(engine, t.state, { type: 'fire.ordnance', shot: { weapon: 'at', target: 'uQ9', targetType: 'ITT', intensive: true } })).toMatch(/No Intensive Fire in the AFPh/);
  });

  it('a LATW fired by an Opportunity Firer takes no Case C3 (C5.34, C13.1); the target is in a building (HEAT vs Infantry)', () => {
    const fireBaz = (designated: boolean) => {
      const { engine, state } = game([
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ6' },
        { id: 'baz', def: 'ge.BAZ43', side: 'ge', heldBy: 'g' },
      ], { building: true });
      const s = until(engine, designated ? designate(engine, state, ['g']) : state, 'AFPh');
      engine.forceDice(6, 6);
      return shots(act(engine, s, { type: 'fire.ordnance', shot: { weapon: 'baz', target: 'uQ9', targetType: 'ITT' } }).events)[0]!.explain.map((x) => x.id);
    };
    expect(fireBaz(true)).not.toContain('sk2.th.latwAfph');
    expect(fireBaz(false)).toContain('sk2.th.latwAfph');
  });
});

describe('A7.25, A12.14, A12.3: a hidden unit designated', () => {
  const VIEWERS = ['ge', 'ru', null] as const;
  /** Designates the hidden 4-6-7 in uQ5 and returns each viewer's event stream of that action. */
  const play = (russian: PieceSpec) => {
    // A building in uQ7 blocks the LOS from uQ9; `russian` is the other Russian unit, with a LOS.
    const { engine, state } = game([{ id: 'hiddenG', def: 'ge.467', side: 'ge', hex: 'uQ5', tags: { hip: true } }, russian], { wall: true });
    const action = { side: 'ge', decisionId: engine.currentDecision(state)!.id, type: 'fire.opportunity', units: ['hiddenG'] } as Action;
    const t = engine.submit(state, action);
    const streams: Record<string, string> = {};
    for (const viewer of VIEWERS) {
      const redact = (x: GameState) => redactState(engine, x, viewer);
      const stream = engine.redactTransition(viewer, redact, state, t.events as LoggedEvent[]);
      expect(deepEqual(engine.applyEvents(redact(state), stream), redact(t.state)), `${viewer}`).toBe(true);
      streams[String(viewer)] = JSON.stringify(stream);
    }
    return { engine, state: t.state, streams };
  };

  it('in the LOS of a Good Order enemy ground unit within 16 hexes it is revealed with its counter, to every viewer', () => {
    const { engine, state, streams } = play({ id: 'r2', def: 'ru.447', side: 'ru', hex: 'uR6' });
    expect(state.pieces['hiddenG']!.tags['hip']).toBeUndefined();
    expect(state.pieces['hiddenG']!.tags['fire']).toBe('opp');
    for (const viewer of VIEWERS) {
      expect(streams[String(viewer)]).toContain('"hiddenG"');
      expect(redactState(engine, state, viewer).pieces['hiddenG']?.tags['fire'], `${viewer}`).toBe('opp');
    }
  });

  it('seen only by a broken enemy it stays hidden: its owner alone sees the designation; firing reveals it (A12.31)', () => {
    const { engine, state, streams } = play({ id: 'r2', def: 'ru.447', side: 'ru', hex: 'uR6', tags: { broken: true } });
    expect(state.pieces['hiddenG']!.tags['hip']).toBe(true);
    expect(state.pieces['hiddenG']!.tags['fire']).toBe('opp');
    for (const viewer of ['ru', null] as const) {
      expect(streams[String(viewer)], `${viewer}`).not.toContain('hiddenG');
      expect(JSON.stringify(redactState(engine, state, viewer)), `${viewer}`).not.toContain('hiddenG');
    }
    expect(streams['ge']).toContain('asl.opp.designated');
    expect(redactState(engine, state, 'ge').pieces['hiddenG']!.tags['fire']).toBe('opp');
    let s = until(engine, state, 'AFPh');
    expect(s.pieces['hiddenG']!.tags['hip']).toBe(true);
    engine.forceDice(6, 6);
    s = act(engine, s, { type: 'fire', decl: { units: ['hiddenG'], sw: [], target: 'uR6' } }).state;
    expect(s.pieces['hiddenG']!.tags['hip']).toBeUndefined();
  });
});

describe('A7.24, A7.25: a Fire Group of an Opportunity Firer and a unit that moved', () => {
  it('each is judged by its own marker: 4 FP + 2 FP, then Prep Fire and Advancing Fire', () => {
    const { engine, state } = game([
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      { id: 'm', def: 'ge.447', side: 'ge', hex: 'uR6' },
    ]);
    let s = designate(engine, state, ['g']);
    s = until(engine, s, 'MPh');
    s = act(engine, s, { type: 'move.start', units: ['m'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
    for (let i = 0; i < 10 && engine.currentDecision(s)?.owner === 'ru'; i++) s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    s = until(engine, s, 'AFPh');
    engine.forceDice(6, 6);
    const t = act(engine, s, { type: 'fire', decl: { units: ['g', 'm'], sw: [], target: 'uQ9' } });
    const a = attacks(t.events)[0]!;
    expect(a.fp).toBe(6);
    expect(Object.fromEntries((a.fpParts ?? []).map((p) => [p.piece, p.fp]))).toEqual({ g: 4, m: 2 });
    expect(t.state.pieces['g']!.tags['fire']).toBe('prep');
    expect(t.state.pieces['m']!.tags['fire']).toBe('adv');
  });
});
