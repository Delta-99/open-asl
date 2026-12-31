import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import { GUN_DUEL_DECISION, GUN_DUEL_EVENT, GUN_DUEL_PAIRS_EXT, GUN_DUEL_VOIDED_EVENT, aslConcealmentModules, aslCoreModules, panzerfaustModule, piecesModule, turnModule, type GunDuelQuestion, type OrdnanceShot } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Gun Duels beyond ordnance against ordnance (ASLRB C2.2401, C5.33): the moving vehicle answers an attack on the IFT, a PF
 * or IFE with its MA or its MGs ("its MA (/other-FP...)"), the order of fire worked out as if every attack were ordnance
 * (Cases D/E/H, a vehicle MG's Case C as T or NT, A.5 for a Fire Group); and a DEFENDER's Gun Duel against a Bounding First
 * Fire declared before any MP (C5.33), by the units it is aimed at only.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ru', date: '10 October 1944', month: 10, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
/** With an OB, for the side's PF shots (C13.31: the squad-equivalents in it). */
const PF_SCENARIO = {
  ...SCENARIO,
  forces: [
    { id: 'ge', group: 'G', side: 'ge', units: [{ def: 'ge.467', count: 2 }], setup: { kind: 'area' as const, description: '', hexes: [] } },
    { id: 'ru', group: 'R', side: 'ru', units: [{ def: 'ru.T34M43', count: 1 }], setup: { kind: 'area' as const, description: '', hexes: [] } },
  ],
};
const far: PieceSpec[] = [
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
  { id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uA10' },
];
const T34: PieceSpec = { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uN3', tags: { vca: 3, ca: 3 } };
const squad = (tags: Record<string, Scalar> = {}, hex = 'uN9'): PieceSpec[] => [{ id: 'sq', def: 'ge.467', side: 'ge', hex, tags }];

const evs = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** Who attacked, in order: an ordnance shot's weapon, or the first piece of an attack on the IFT. */
const attacks = (r: { events: { type: string; payload: unknown }[] }) =>
  r.events
    .filter((e) => e.type === 'sk2.ordnance.shot' || e.type === 'sk1.fire.attack')
    .map((e) => (e.type === 'sk2.ordnance.shot' ? (e.payload as { weapon: string }).weapon : ((e.payload as { attack: { parts: string[] } }).attack.parts[0] ?? '')));
const passFirstFire = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const question = (engine: Engine, s: GameState) => engine.currentDecision(s)!.data as unknown as GunDuelQuestion;

/** The T-34 starts in N3 and moves along column N (`steps`) in the German view; the German then declares `a`. */
function moved(opts: { pieces?: PieceSpec[]; steps?: string[]; dice?: number[]; terrain?: Record<string, unknown>; modules?: RuleModule[]; pf?: boolean } = {}) {
  const { engine, state } = makeEngine({ board: 'u', scenario: opts.pf ? PF_SCENARIO : SCENARIO, modules: opts.modules ?? ASL, extra: [panzerfaustModule], startPhase: 'MPh', dice: opts.dice ?? Array(80).fill(5), pieces: [T34, ...(opts.pieces ?? squad()), ...far], ...(opts.terrain ? { terrain: opts.terrain as never } : {}) });
  let s = passFirstFire(engine, act(engine, state, { type: 'vmove.start', vehicle: 't' }).state);
  const steps = opts.steps ?? ['uN4'];
  for (const [i, to] of steps.entries()) {
    s = act(engine, s, { type: 'move.step', to }).state;
    if (i < steps.length - 1) s = passFirstFire(engine, s);
  }
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  return { engine, s };
}
const declare = (engine: Engine, s: GameState, a: Record<string, unknown>) => act(engine, s, a as never);

describe('a Gun Duel against an attack on the IFT (C2.2401: "/other-FP"; Q&A: an Infantry attack too)', () => {
  it('a squad\'s Defensive First Fire at the moving tank waits; the tank may answer with its MA or its MGs at the squad', () => {
    const { engine, s } = moved();
    const r = declare(engine, s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } });
    expect(attacks(r)).toEqual([]);
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ru' });
    const q = question(engine, r.state);
    expect(q).toMatchObject({ vehicle: 't', weapon: 'sq', firer: 'sq', defDrm: 0, again: false });
    // The MA (Case C +4, C2 +2: one MP in view; BU +1), the BMG (NT: +5, C2 +2) and the CMG (turret-mounted: T, +4 and +2).
    const mgs = q.options.filter((o) => o.decl).map((o) => [o.decl!.sw, o.drm]);
    expect(mgs).toEqual([
      [['t.bmg', 't.cmg'], 7],
      [['t.bmg'], 7],
      [['t.cmg'], 6],
    ]);
    expect(q.options.filter((o) => o.shot).every((o) => o.shot!.target === 'uN9' && o.drm === 7)).toBe(true);
    // What the owner is offered is what the engine takes.
    expect(engine.legalActions(r.state, 'ru').filter((a) => a.type === 'gunDuel.declare')).toHaveLength(q.options.length);
    expect(engine.legalActions(r.state, 'ge')).toEqual([]);
  });

  it('the squad\'s DRM lower: it fires first, then the CMG, and the Defensive First Fire goes on', () => {
    const { engine, s } = moved();
    const s1 = declare(engine, s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } }).state;
    const r = act(engine, s1, { type: 'gunDuel.declare', decl: { units: [], sw: ['t.cmg'], target: 'uN9' } });
    expect(evs(r, GUN_DUEL_EVENT)).toEqual([{ vehicle: 't', weapon: 'sq', drm: { vehicle: 6, defender: 0 }, order: 'defender' }]);
    expect(attacks(r)).toEqual(['sq', 't.cmg']);
    expect(evs(r, 'sk1.fire.attack')[1]).toMatchObject({ attack: { mode: 'bounding' } });
    expect(r.state.ext[GUN_DUEL_PAIRS_EXT]).toEqual(['t|sq']);
    expect(r.state.ext['asl.gunDuel.pending']).toBeUndefined();
    expect(r.state.ext['asl.gunDuel.resolving']).toBeUndefined();
    expect(engine.currentDecision(r.state)?.kind).not.toBe(GUN_DUEL_DECISION);
  });

  it('as if ordnance: a pinned firer +2 (Case D), CX +1; a Fire Group takes a detrimental DRM of any of its units (A.5)', () => {
    const pinned = moved({ pieces: squad({ pinned: true }) });
    expect(question(pinned.engine, declare(pinned.engine, pinned.s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } }).state).defDrm).toBe(2);
    const fg = moved({ pieces: [...squad({ cx: true }), { id: 'sq2', def: 'ge.467', side: 'ge', hex: 'uN9' }] });
    expect(question(fg.engine, declare(fg.engine, fg.s, { type: 'defFire', decl: { units: ['sq', 'sq2'], sw: [], target: 'uN4' } }).state).defDrm).toBe(1);
  });

  it('a captured SW counts Case H (+2); a leader directing counts his DRM', () => {
    const cap = moved({ pieces: [...squad(), { id: 'rlmg', def: 'ru.LMG', side: 'ge', heldBy: 'sq' }] });
    expect(question(cap.engine, declare(cap.engine, cap.s, { type: 'defFire', decl: { units: [], sw: ['rlmg'], target: 'uN4' } }).state).defDrm).toBe(2);
    const led = moved({ pieces: [...squad(), { id: 'ldr', def: 'ge.L91', side: 'ge', hex: 'uN9' }] });
    expect(question(led.engine, declare(led.engine, led.s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4', directors: ['ldr'] } }).state).defDrm).toBe(-1);
  });

  it('no Gun Duel against a concealed firer, nor in the Starter Kit', () => {
    const c = moved({ pieces: squad({ concealed: true }), terrain: { uN9: { terrain: 'woods' } } });
    expect(c.engine.currentDecision(declare(c.engine, c.s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } }).state)?.kind).not.toBe(GUN_DUEL_DECISION);
    const sk = moved({ modules: SK });
    const r = declare(sk.engine, sk.s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } });
    expect(sk.engine.currentDecision(r.state)?.kind).not.toBe(GUN_DUEL_DECISION);
    expect(attacks(r)).toEqual(['sq']);
  });

  it('declined: the attack is resolved as any Defensive First Fire', () => {
    const { engine, s } = moved();
    const s1 = declare(engine, s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } }).state;
    const r = act(engine, s1, { type: 'gunDuel.decline' });
    expect(attacks(r)).toEqual(['sq']);
    expect(evs(r, GUN_DUEL_EVENT)).toEqual([]);
  });

  it('the vehicle\'s DRM lower: it fires first; a squad it broke does not fire (its return shot void)', () => {
    // The pinned (+2) CX (+1) squad in a stone building with a captured LMG (+2): 5; the CMG after four MP in view: +4.
    // The CMG's IFT DR 1+1 breaks the squad.
    const pieces = [...squad({ pinned: true, cx: true }), { id: 'rlmg', def: 'ru.LMG', side: 'ge', heldBy: 'sq' }];
    const { engine, s } = moved({ pieces, steps: ['uN4', 'uN5', 'uN6', 'uN7'], dice: [1, 1, ...Array(80).fill(6)] });
    const s1 = declare(engine, s, { type: 'defFire', decl: { units: ['sq'], sw: ['rlmg'], target: 'uN7' } }).state;
    const q = question(engine, s1);
    expect(q.defDrm).toBe(5);
    const cmg = q.options.find((o) => o.decl && o.decl.sw.join() === 't.cmg')!;
    expect([cmg.drm, cmg.order]).toEqual([4, 'vehicle']);
    const r = act(engine, s1, { type: 'gunDuel.declare', decl: cmg.decl! });
    // The squad is gone (Casualty Reduced, then its HS eliminated): its LMG, dropped, does not fire either.
    expect(r.state.pieces['sq']!.loc.kind).toBe('eliminated');
    expect(evs(r, GUN_DUEL_VOIDED_EVENT)).toEqual([{ vehicle: 't', weapon: 'rlmg', voided: 'defender' }]);
    expect(attacks(r)).toEqual(['t.cmg']);
  });

  it('equal DRM: both DR are made, the lower Final DR fires first', () => {
    // The pinned (+2) CX (+1) squad's MG (+2 captured): 5; the MA after four MP in view: Case C +4, BU +1: 5.
    const pieces = [...squad({ pinned: true, cx: true }), { id: 'rlmg', def: 'ru.LMG', side: 'ge', heldBy: 'sq' }];
    const { engine, s } = moved({ pieces, steps: ['uN4', 'uN5', 'uN6', 'uN7'], dice: [6, 6, 1, 1, ...Array(80).fill(6)] });
    const s1 = declare(engine, s, { type: 'defFire', decl: { units: ['sq'], sw: ['rlmg'], target: 'uN7' } }).state;
    const q = question(engine, s1);
    const ma = q.options.find((o) => o.shot && !o.shot.ammo && o.shot.targetType === 'ITT')!;
    expect([ma.drm, ma.order]).toEqual([5, 'drOff']);
    const r = act(engine, s1, { type: 'gunDuel.declare', shot: ma.shot! });
    const duel = evs(r, GUN_DUEL_EVENT)[0]!;
    // The squad's IFT DR 6+6 against the tank's To Hit DR 1+1: the tank fires first.
    expect(duel).toMatchObject({ order: 'vehicle' });
    const finals = duel['finals'] as { vehicle: number; defender: number };
    expect(finals.vehicle).toBeLessThan(finals.defender);
    expect(attacks(r)[0]).toBe('t');
  });
});

describe('a Gun Duel against a Gun\'s IFE ("not considered ordnance", C2.29)', () => {
  it('the IFE (a captured British 40L) waits for the tank\'s answer, its Gun Duel DRM worked out as if ordnance; the IFE fires first', () => {
    const { engine, s } = moved({ pieces: [{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'uN9' }, { id: 'g', def: 'br.AA40L', side: 'ge', heldBy: 'c', tags: { ca: 0 } }] });
    const r = declare(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'g', target: 'uN4', targetType: 'IFE' } });
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ru' });
    const q = question(engine, r.state);
    // A captured Gun: Case H +2 (C5.8).
    expect(q).toMatchObject({ weapon: 'g', firer: 'c', defDrm: 2 });
    const ma = q.options.find((o) => o.shot && !o.shot.ammo)!;
    const r2 = act(engine, r.state, { type: 'gunDuel.declare', shot: ma.shot! });
    expect(attacks(r2)).toEqual(['g', 't']);
  });
});

describe('the next Player Turn after a Gun Duel against an attack on the IFT', () => {
  it('the pairs are gone, nothing is left pending, and the squad fires normally in its own Player Turn', () => {
    const { engine, s } = moved();
    let st = declare(engine, s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } }).state;
    st = act(engine, st, { type: 'gunDuel.declare', decl: { units: [], sw: ['t.cmg'], target: 'uN9' } }).state;
    for (let i = 0; i < 400 && !(st.attacker === 'ge' && st.phase === 'PFPh' && engine.currentDecision(st)?.kind === 'phase'); i++) {
      const d = engine.currentDecision(st)!;
      const legal = engine.legalActions(st, d.owner);
      const x = legal.find((y) => y.type === 'defPass') ?? legal.find((y) => y.type === 'gunDuel.decline') ?? legal.find((y) => y.type === 'vmove.end' || y.type === 'move.end') ?? legal.find((y) => y.type === 'endPhase') ?? legal[0]!;
      st = act(engine, st, x).state;
    }
    expect(st).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    expect(st.ext[GUN_DUEL_PAIRS_EXT]).toBeUndefined();
    expect(st.ext['asl.gunDuel.pending']).toBeUndefined();
    expect(st.ext['asl.hd.choice']).toBeUndefined();
    if (st.pieces['sq']?.loc.kind === 'hex' && !st.pieces['sq'].tags['broken']) {
      expect(engine.legalActions(st, 'ge').some((a) => a.type === 'fire' && ((a['decl'] as { units: string[] }).units ?? []).includes('sq'))).toBe(true);
    }
    if (st.pieces['t']?.loc.kind === 'hex' && !st.pieces['t'].tags['wreck']) expect(st.pieces['t']!.tags['bff']).toBeUndefined();
  });
});

describe('a Gun Duel against a PF (a LATW: Cases D and C3, no E or H)', () => {
  const pf = (tags: Record<string, Scalar> = {}, terrain?: Record<string, unknown>) => {
    const g = moved({ pf: true, pieces: squad(tags, 'uN5'), ...(terrain ? { terrain } : {}), dice: [1, 6, 6, ...Array(80).fill(6)] });
    return { ...g, r: declare(g.engine, g.s, { type: 'defFire.pf', pf: { unit: 'sq', target: 'uN4', targetType: 'VTT' } }) };
  };
  it('the PF waits for the tank\'s answer; the PF check comes when it fires', () => {
    const { engine, r } = pf();
    expect(evs(r, 'sk3.pf.check')).toEqual([]);
    const q = question(engine, r.state);
    expect(q).toMatchObject({ vehicle: 't', weapon: 'sq', defDrm: 0 });
    const ma = q.options.find((o) => o.shot && !o.shot.ammo)!;
    expect(ma.order).toBe('defender');
    const r2 = act(engine, r.state, { type: 'gunDuel.declare', shot: ma.shot! });
    expect(evs(r2, 'sk3.pf.check')).toHaveLength(1);
    expect(attacks(r2)[0]).toMatch(/^sq\.pf/);
    expect(r2.state.pieces['sq']!.tags['swDestroyed']).toBe(1);
  });
  it('a pinned firer +2 (Case D)', () => {
    const { engine, r } = pf({ pinned: true });
    expect(question(engine, r.state).defDrm).toBe(2);
  });
});

describe('the DEFENDER\'s Gun Duel against a Bounding First Fire before any MP (C5.33)', () => {
  const gun = (tags: Record<string, Scalar> = {}): PieceSpec[] => [
    { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uN9' },
    { id: 'g', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0, ...tags } },
  ];
  const begun = (opts: { pieces?: PieceSpec[]; dice?: number[] } = {}) => {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO, modules: ASL, extra: [panzerfaustModule], startPhase: 'MPh', dice: opts.dice ?? Array(80).fill(6), pieces: [T34, ...(opts.pieces ?? gun()), ...far] });
    return { engine, s: act(engine, state, { type: 'vmove.begin', vehicle: 't' }).state };
  };
  const bffAt = (engine: Engine, s: GameState, target: string) => {
    const a = engine.legalActions(s, 'ru').find((x) => x.type === 'vmove.bff' && (x['shot'] as OrdnanceShot).target === target && !(x['shot'] as OrdnanceShot).ammo);
    if (!a) throw new Error(`no Bounding First Fire at ${target}`);
    return a;
  };

  it('the Gun the tank aims at may declare a Gun Duel and fire first; third parties are not asked', () => {
    const { engine, s } = begun({ pieces: [...gun(), ...squad({}, 'uN8')] });
    const r = act(engine, s, bffAt(engine, s, 'uN9') as never);
    expect(attacks(r)).toEqual([]);
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ge' });
    const q = question(engine, r.state);
    expect(q).toMatchObject({ vehicle: 't', vsBff: true });
    // The tank's Case C after no MP in view: +6, BU +1.
    expect(q.vDrm).toBe(7);
    expect(q.options.every((o) => o.shot?.weapon === 'g' && o.order === 'defender')).toBe(true);
    expect(engine.legalActions(r.state, 'ru')).toEqual([]);
    const r2 = act(engine, r.state, { type: 'gunDuel.declare', shot: q.options.find((o) => !o.shot!.ammo)!.shot! });
    expect(attacks(r2)).toEqual(['g', 't']);
    expect(evs(r2, GUN_DUEL_EVENT)[0]).toMatchObject({ vehicle: 't', weapon: 'g', order: 'defender', vsBff: true });
    // The tank's move goes on.
    expect(engine.currentDecision(r2.state)).toMatchObject({ kind: 'phase', owner: 'ru' });
    expect(r2.state.pieces['g']!.tags['fire']).toBeDefined();
  });

  it('declined: the Bounding First Fire is resolved; nothing is asked once the tank has spent MP, nor of a DEFENDER who could not win', () => {
    const { engine, s } = begun();
    const r = act(engine, act(engine, s, bffAt(engine, s, 'uN9') as never).state, { type: 'gunDuel.decline' });
    expect(attacks(r)).toEqual(['t']);
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: 'phase', owner: 'ru' });
    // Started (its start MP spent): no C5.33 duel.
    const { engine: e2, state } = makeEngine({ board: 'u', scenario: SCENARIO, modules: ASL, extra: [panzerfaustModule], startPhase: 'MPh', dice: Array(80).fill(6), pieces: [T34, ...gun(), ...far] });
    const s2 = passFirstFire(e2, act(e2, state, { type: 'vmove.start', vehicle: 't' }).state);
    expect(e2.currentDecision(act(e2, s2, bffAt(e2, s2, 'uN9') as never).state)?.kind).not.toBe(GUN_DUEL_DECISION);
    // A Gun that must turn three hexspines in woods (+10) could not win: not asked.
    const { engine: e3, state: s3 } = makeEngine({ board: 'u', terrain: { uN9: { terrain: 'woods' } } as never, scenario: SCENARIO, modules: ASL, extra: [panzerfaustModule], startPhase: 'MPh', dice: Array(80).fill(6), pieces: [T34, ...gun({ ca: 3 }), ...far] });
    const b3 = act(e3, s3, { type: 'vmove.begin', vehicle: 't' }).state;
    expect(e3.currentDecision(act(e3, b3, bffAt(e3, b3, 'uN9') as never).state)?.kind).not.toBe(GUN_DUEL_DECISION);
  });

  it('against the MGs\' Bounding First Fire too: the squad aimed at answers with its own FP', () => {
    const { engine, s } = begun({ pieces: squad({}, 'uN7') });
    const mg = engine.legalActions(s, 'ru').find((x) => x.type === 'vmove.bffMg' && (x['decl'] as { target: string }).target === 'uN7')!;
    const r = act(engine, s, mg as never);
    const q = question(engine, r.state);
    expect(q).toMatchObject({ vsBff: true });
    const own = q.options.find((o) => o.decl && o.decl.units.join() === 'sq')!;
    expect(own.order).toBe('defender');
    const r2 = act(engine, r.state, { type: 'gunDuel.declare', decl: own.decl! });
    expect(attacks(r2)).toEqual(['sq', ...(mg['decl'] as { sw: string[] }).sw.slice(0, 1)]);
    expect(r2.state.pieces['t']!.tags['bff']).toBe(true);
  });
});

describe('Hull Down in a Gun Duel (B9.36, D4.2): the DEFENDER AFV chooses for the vehicle\'s duel shot', () => {
  it('the German tank answers the T-34 in its woods trench; the Russian owner chooses HD or the woods TEM before any DR', () => {
    const run = (choice: 'hd' | 'tem', pzCa = 0): Record<string, unknown> | null => {
      const { engine, state } = makeEngine({
        board: 'u',
        terrain: { uL4: { terrain: 'woods' } } as never,
        scenario: { ...SCENARIO, firstSide: 'ge' },
        modules: ASL,
        extra: [hdTestModule],
        startPhase: 'MPh',
        dice: Array(80).fill(6),
        pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uL4', tags: { vca: 0, ca: 0 } }, { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uN9', tags: { vca: pzCa, ca: pzCa } }, ...far],
      });
      let s = act(engine, state, { type: 'test.teleport', id: 't34', hex: 'uL4', ent: 'trench' }).state;
      s = act(engine, s, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'trench', hex: 'uL4', hidden: false }] }).state;
      s = act(engine, s, { type: 'vmove.start', vehicle: 'pz' }).state;
      expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
      const shot = engine.legalActions(s, 'ru').find((a) => a.type === 'defFire.ordnance' && (a['shot'] as OrdnanceShot).weapon === 't34' && (a['shot'] as OrdnanceShot).targetType === 'VTT' && !(a['shot'] as OrdnanceShot).ammo)!;
      s = act(engine, s, shot as never).state;
      // Only a German tank facing L4 may answer (no CA change).
      if (engine.currentDecision(s)?.kind !== GUN_DUEL_DECISION) return null;
      expect(engine.currentDecision(s)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ge' });
      const ans = question(engine, s).options.find((o) => o.shot?.targetType === 'VTT' && !o.shot.ammo)!;
      const r1 = act(engine, s, { type: 'gunDuel.declare', shot: ans.shot! });
      expect(r1.events.some((e) => e.type === 'dice.rolled')).toBe(false);
      expect(engine.currentDecision(r1.state)).toMatchObject({ kind: 'hdChoice', owner: 'ru', data: { vehicle: 't34', kind: 'trench' } });
      const r2 = act(engine, r1.state, { type: 'hd.choose', choice });
      expect(evs(r2, GUN_DUEL_EVENT)).toHaveLength(1);
      expect(r2.state.ext['asl.hd.choice']).toBeUndefined();
      expect(r2.state.ext['asl.gunDuel.pending']).toBeUndefined();
      return evs(r2, 'sk2.ordnance.shot').find((e) => e['weapon'] === 'pz')!;
    };
    const facing = [0, 1, 2, 3, 4, 5].find((c) => run('hd', c) !== null)!;
    expect(facing).toBeDefined();
    // The in-hex TEM taken: the woods' +1 is Case Q on the German shot.
    expect((run('tem', facing)!['drm'] as number) - (run('hd', facing)!['drm'] as number)).toBe(1);
  });
});

describe('C6.17 in a Gun Duel: the DEFENDER\'s shot "must" use the MP that minimize its Case J', () => {
  it('the tank spends 8 MP entering the L4 woods in the Gun\'s view: the duel shot takes Case J alone and is credited 3½', () => {
    // A building in K4 hides K5 from the Gun in K3; the woods in L4 cost the tank 8 MP.
    const terrain = { uK4: { terrain: 'building-stone', obstacleHeight: 1.5 }, uL4: { terrain: 'woods' } };
    const duelAt = (tca: number) => {
      const { engine, state } = makeEngine({ board: 'u', terrain: terrain as never, scenario: SCENARIO, modules: ASL, startPhase: 'MPh', dice: Array(80).fill(6), pieces: [{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK3' }, { id: 'g', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } }, { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: tca } }, ...far] });
      let s = passFirstFire(engine, act(engine, state, { type: 'vmove.start', vehicle: 't' }).state);
      s = act(engine, s, { type: 'move.step', to: 'uL4' }).state;
      const shot = engine.legalActions(s, 'ge').find((a) => a.type === 'defFire.ordnance' && (a['shot'] as OrdnanceShot).targetType === 'VTT' && !(a['shot'] as OrdnanceShot).ammo);
      if (!shot) return null;
      s = act(engine, s, shot as never).state;
      return engine.currentDecision(s)?.kind === GUN_DUEL_DECISION ? { engine, s } : null;
    };
    const tca = [0, 1, 2, 3, 4, 5].find((c) => duelAt(c) !== null)!;
    const { engine, s } = duelAt(tca)!;
    const opt = question(engine, s).options.find((o) => o.shot && !o.shot.ammo)!;
    const r = act(engine, s, { type: 'gunDuel.declare', shot: opt.shot! });
    expect(evs(r, GUN_DUEL_EVENT)).toHaveLength(1);
    expect(r.state.ext['asl.caseJ']).toMatchObject({ used: { g: 3.5 } });
  });
});

/** Places a trench and moves a piece into it (a test's setup). */
const hdTestModule: RuleModule = {
  id: 'test.gunDuelHd',
  install(r) {
    r.action<Action & { fortSide: string; counters: { kind: string; hex: string; hidden: boolean }[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${i + 1}`, side: a.fortSide })) });
      },
    });
    r.action<Action & { id: string; hex: string; ent?: 'trench' }>({
      type: 'test.teleport',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex, ...(a.ent ? { pos: { ent: a.ent } } : {}) } });
      },
    });
  },
};

describe('C2.2401: a DEFENDER vehicle MG turning its turret before an equal-DRM roll-off', () => {
  // The T-34 drives N3-N7 (four MP in view); a German tank in woods at N9 answers with its CMG, its turret turned two
  // hexspines away: Case A +2, doubled in woods (+4), against the T-34's CMG at Case C +4: equal, a roll-off.
  const setup = () => {
    for (let tca = 0; tca < 6; tca++) {
      const pz: PieceSpec = { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uN9', tags: { vca: tca, ca: tca } };
      const { engine, s } = moved({ pieces: [pz], steps: ['uN4', 'uN5', 'uN6', 'uN7'], terrain: { uN9: { terrain: 'woods' } }, dice: [5, 6, 1, 1, ...Array(80).fill(5)] });
      const decl = engine.legalActions(s, 'ge').map((a) => a as Action & { decl?: { sw: string[]; tca?: number; target: string } }).find((a) => a.type === 'defFire' && a.decl?.sw.includes('pz.cmg') && a.decl.tca !== undefined && a.decl.sw.length === 1);
      if (!decl) continue;
      const s1 = act(engine, s, decl).state;
      if (engine.currentDecision(s1)?.kind !== GUN_DUEL_DECISION) continue;
      const q = question(engine, s1);
      const cmg = q.options.find((o) => o.decl && o.decl.sw.length === 1 && o.decl.sw[0] === 't.cmg');
      if (q.defDrm === 4 && cmg?.drm === 4) return { engine, s1, cmg, tca, to: decl.decl!.tca! };
    }
    throw new Error('no such turret position');
  };

  it('the turret turns before either DR, and the CMG\'s IFT DR keeps that turn\'s Case A', () => {
    const { engine, s1, cmg, tca, to } = setup();
    expect(cmg.order).toBe('drOff');
    const r = act(engine, s1, { type: 'gunDuel.declare', decl: cmg.decl! });
    const turn = r.events.findIndex((e) => e.type === 'sk2.gun.ca' && (e.payload as { gun: string }).gun === 'pz');
    const firstRoll = r.events.findIndex((e) => e.type === 'dice.rolled' || e.type === 'rng.roll' || e.type === 'sk1.dice');
    expect(turn).toBeGreaterThanOrEqual(0);
    if (firstRoll >= 0) expect(turn).toBeLessThan(firstRoll);
    expect((r.events[turn]!.payload as { from: number; to: number }).from).toBe(tca);
    expect(r.state.pieces['pz']!.tags['ca']).toBe(to);
    const pzAttack = r.events.find((e) => e.type === 'sk1.fire.attack' && (e.payload as { attack: { parts: string[] } }).attack.parts.includes('pz.cmg'))!.payload as { explain: { id: string; label?: string }[] };
    expect(pzAttack.explain.some((e) => e.id === 'sk2.drm.ife-ca-change' && /\+4/.test(e.label ?? ''))).toBe(true);
    // Recorded for D3.51: a later turret weapon firing in that TCA this phase owes the same Case A.
    expect(r.state.pieces['pz']!.tags['tcaTurnPhase']).toBeDefined();
  });

  it('the turn record is gone by the next Player Turn, and the turret turns freely again', () => {
    const { engine, s1, cmg } = setup();
    let s = act(engine, s1, { type: 'gunDuel.declare', decl: cmg.decl! }).state;
    for (let i = 0; i < 120 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'gunDuel.decline') ?? legal.find((a) => a.type === 'move.end' || a.type === 'vmove.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'PFPh']);
    expect(s.pieces['pz']!.tags['tcaTurnPhase']).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'fire' && (a as Action & { decl: { sw: string[] } }).decl.sw.includes('pz.cmg'))).toBe(true);
  });
});

describe('C2.2401: a DEFENDER bow MG turning its hull before an equal-DRM roll-off', () => {
  type DeclAction = Action & { decl?: { sw: string[]; vca?: number; target: string; snap?: unknown } };
  /** The German tank in N9 (its hull at `vca`) answers the T-34's last step with its BMG, the hull turned to bear. */
  const setup = (opts: { vca: number; steps: string[]; terrain?: Record<string, unknown>; dice: number[] }) => {
    const pz: PieceSpec = { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uN9', tags: { vca: opts.vca, ca: 0 } };
    const { engine, s } = moved({ pieces: [pz], steps: opts.steps, dice: opts.dice, ...(opts.terrain ? { terrain: opts.terrain } : {}) });
    const decl = engine.legalActions(s, 'ge').map((a) => a as DeclAction).find((a) => a.type === 'defFire' && a.decl?.sw.length === 1 && a.decl.sw[0] === 'pz.bmg' && a.decl.vca !== undefined && !a.decl.snap)!;
    expect(decl).toBeDefined();
    const s1 = act(engine, s, decl).state;
    expect(engine.currentDecision(s1)?.kind).toBe(GUN_DUEL_DECISION);
    const q = question(engine, s1);
    const cmg = q.options.find((o) => o.decl && o.decl.sw.length === 1 && o.decl.sw[0] === 't.cmg')!;
    // Equal Gun Duel DRM: both DR are made, the DEFENDER's CA change first.
    expect(cmg.drm).toBe(q.defDrm);
    expect(cmg.order).toBe('drOff');
    return { engine, s1, cmg, to: decl.decl!.vca! };
  };
  const firstRoll = (r: { events: { type: string; payload: unknown }[] }, label: RegExp) => r.events.findIndex((e) => e.type === 'dice.rolled' && label.test((e.payload as { label: string }).label));

  // Open ground: the T-34 drives N3-N7 (CMG Case C +4); the German hull at 2 turns two hexspines to 0 (NT Case A +4).
  const open = () => setup({ vca: 2, steps: ['uN4', 'uN5', 'uN6', 'uN7'], dice: [5, 6, 1, 1, ...Array(80).fill(5)] });

  it('the hull turns before either DR, and the BMG\'s IFT DR keeps that turn\'s Case A', () => {
    const { engine, s1, cmg, to } = open();
    const r = act(engine, s1, { type: 'gunDuel.declare', decl: cmg.decl! });
    const turn = r.events.findIndex((e) => e.type === 'sk3.vehicle.hullTurnToFire' && (e.payload as { vehicle: string }).vehicle === 'pz');
    expect(turn).toBeGreaterThanOrEqual(0);
    expect(turn).toBeLessThan(firstRoll(r, /Gun Duel/));
    expect(r.events[turn]!.payload).toMatchObject({ from: 2, to, spines: 2, bogged: false });
    expect(r.state.pieces['pz']!.tags['vca']).toBe(to);
    const pzAttack = r.events.find((e) => e.type === 'sk1.fire.attack' && (e.payload as { attack: { parts: string[] } }).attack.parts.includes('pz.bmg'))!.payload as { explain: { id: string; label?: string }[] };
    expect(pzAttack.explain.some((e) => e.id === 'sk2.drm.ife-ca-change' && /\+4/.test(e.label ?? ''))).toBe(true);
    // Recorded for D3.51: a later bow weapon firing in that VCA this phase owes the same Case A.
    expect(r.state.pieces['pz']!.tags['vcaTurnPhase']).toBeDefined();
    expect(r.state.pieces['pz']!.tags['vcaTurnSpines']).toBe(2);
  });

  it('the turn record is gone by the next Player Turn, and the BMG fires again', () => {
    const { engine, s1, cmg } = open();
    let s = act(engine, s1, { type: 'gunDuel.declare', decl: cmg.decl! }).state;
    for (let i = 0; i < 120 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'gunDuel.decline') ?? legal.find((a) => a.type === 'move.end' || a.type === 'vmove.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'PFPh']);
    expect(s.pieces['pz']!.tags['vcaTurnPhase']).toBeUndefined();
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'fire' && (a as Action & { decl: { sw: string[] } }).decl.sw.includes('pz.bmg'))).toBe(true);
  });

  it('in woods the turn takes its Bog Check before the roll-off; bogged, the hull stops short, the BMG makes no attack, and the T-34 fires', () => {
    // The T-34 steps to N4 (CMG Case C +6); the German in woods turns one hexspine (NT +3, doubled in woods: +6). Bog Check 6+6.
    const { engine, s1, cmg } = setup({ vca: 1, steps: ['uN4'], terrain: { uN9: { terrain: 'woods' } }, dice: [6, 6, ...Array(80).fill(5)] });
    const r = act(engine, s1, { type: 'gunDuel.declare', decl: cmg.decl! });
    const turn = r.events.findIndex((e) => e.type === 'sk3.vehicle.hullTurnToFire');
    expect(r.events[turn]!.payload).toMatchObject({ vehicle: 'pz', bogged: true });
    expect(firstRoll(r, /Bog Check/)).toBeLessThan(turn);
    expect(firstRoll(r, /Gun Duel/)).toBe(-1);
    expect(r.events.find((e) => e.type === GUN_DUEL_VOIDED_EVENT)?.payload).toMatchObject({ voided: 'defender' });
    expect(attacks(r)).toEqual(['t.cmg']);
    expect(r.state.pieces['pz']!.tags['vca']).toBe(1);
  });
});
