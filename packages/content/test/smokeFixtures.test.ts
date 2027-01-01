import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, PieceId } from '@asl/engine';
import { driftChains, driftOf, driftSources, firerLos, isCz, isDummyStack, moveState, smoke12Counters, smoke58Counters, smokeEntryIllegal, smokeTargets, statics, windOf, wpFlameLocs } from '@asl/rules';
import { ASL_TESTBED_SMOKE_SCENARIO, fixtureActions, fixturesFor, newGame } from '../src';
import { slow } from '../../../testing/slow';
import { turnBoundaryCheck } from './randomPlayChecks';

/*
 * TB20 Full ASL Test Bed: Smoke (ASLRB A24, A25.34) and its fixtures, built as the app builds them, on board u: each position
 * has the levels, adjacency, LOS, wind and terrain its flow needs, and offers what the fixture is about. Three of them are
 * played on into the next Player Turns (a grenade into an upper level, a WP NMC, drift), every boundary checked for leftover
 * tags and records.
 */
const SC = ASL_TESTBED_SMOKE_SCENARIO;
type Bed = { engine: Engine; s: GameState };
const build = (id: string): Bed => {
  const g = newGame(SC, 'fixture-test');
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};
/** The `n`th piece of `def` on `side` in battle order (force, then unit, then number: the ids' numeric parts). */
const unit = (s: GameState, side: string, def: string, n = 1) => {
  const key = (id: string) => id.split('.').map((x) => (/^\d+$/.test(x) ? x.padStart(4, '0') : x)).join('.');
  return Object.values(s.pieces).filter((p) => p.side === side && p.defId === def).sort((a, b) => (key(a.id) < key(b.id) ? -1 : 1))[n - 1]!.id;
};
const locOf = (s: GameState, id: PieceId) => {
  const l = s.pieces[id]!.loc as { hex: string; level?: number };
  return l.level ? `${l.hex}:${l.level}` : l.hex;
};
function act(b: Bed, a: Record<string, unknown>): LoggedEvent[] {
  const d = b.engine.currentDecision(b.s)!;
  const full = { side: d.owner, decisionId: d.id, ...a } as Action;
  const why = b.engine.validate(b.s, full);
  if (why) throw new Error(`${a['type']}: ${why}`);
  const t = b.engine.submit(b.s, full);
  b.s = t.state;
  return t.events as LoggedEvent[];
}
const validate = (b: Bed, a: Record<string, unknown>) => {
  const d = b.engine.currentDecision(b.s)!;
  return b.engine.validate(b.s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const legal = (b: Bed) => b.engine.legalActions(b.s, b.engine.currentDecision(b.s)!.owner);
/** The grenade attempts `legal()` lists now, as "unit>Location[ WP]". */
const grenades = (b: Bed) =>
  legal(b)
    .filter((a) => a.type === 'move.smoke')
    .map((a) => `${a['unit']}>${(a['loc'] as string | undefined) ?? a['target']}${a['wp'] ? ' WP' : ''}`);
const payloads = (ev: LoggedEvent[], type: string) => ev.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** Pass the other side's decisions on top (Defensive First Fire and the like), and accept a Battle Hardening (A15.3). */
const settle = (b: Bed, side: string): LoggedEvent[] => {
  const out: LoggedEvent[] = [];
  for (let i = 0; i < 50; i++) {
    const d = b.engine.currentDecision(b.s);
    if (d?.kind === 'asl.hobHarden') {
      out.push(...act(b, { type: 'hob.harden', accept: true }));
      continue;
    }
    if (!d || (d.owner === side && d.kind !== 'asl.cz.window')) return out;
    if (d.kind === 'asl.cz.window') out.push(...act(b, { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback }));
    else {
      const pass = legal(b).find((a) => ['defPass', 'defRofDecline'].includes(a.type));
      if (!pass) return out;
      out.push(...act(b, { type: pass.type }));
    }
  }
  return out;
};
/** Pass every decision until `phase` of `attacker`'s Player Turn `turn` begins. */
function until(b: Bed, phase: string, turn: number, attacker: string, check?: (s: GameState, e: LoggedEvent[]) => void) {
  for (let i = 0; i < 2000 && !(b.s.phase === phase && b.s.turn === turn && b.s.attacker === attacker); i++) {
    const d = b.engine.currentDecision(b.s)!;
    const options = b.engine.legalActions(b.s, d.owner);
    const pass = ['endPhase', 'defPass', 'defRofDecline', 'move.end', 'cc.arranged', 'cc.announced', 'cc.stay', 'blaze.stay', 'rout.volBreakDone', 'hd.choose', 'escape.done', 'wa.done', 'sniper.place'].map((t) => options.find((o) => o.type === t)).find(Boolean);
    const a = pass ?? (d.kind === 'asl.cz.window' ? { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback } : options.find((o) => o.type === 'rout.designate' || o.type === 'rout.step') ?? options[0]!);
    const { side: _s, decisionId: _d, ...rest } = a as Action;
    const ev = act(b, rest);
    check?.(b.s, ev);
  }
  expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual([phase, turn, attacker]);
}
/** The drift invariants of A24.61: every drifting counter's source is on the board, the wind is a Mild Breeze in its direction, and it lies within its source's DRM of it. */
function driftHolds(b: Bed) {
  const env = b.engine.env(b.s);
  const map = statics(env).map;
  const sources = new Map(driftSources(env).map((x) => [x.source, x]));
  const wind = windOf(env);
  for (const [hex, m] of Object.entries(b.s.hexMarkers)) {
    for (const c of smoke58Counters(m)) {
      const d = driftOf(c.side);
      if (!d) continue;
      const src = sources.get(d.source);
      expect(src, `${hex}: drift from ${d.source}, which is gone`).toBeDefined();
      expect([wind.force, wind.dir]).toEqual(['breeze', d.dir]);
      expect(map.distance(d.loc.split(':')[0]!, hex)).toBeLessThanOrEqual(src!.drm);
    }
  }
}

describe('TB20: the test bed', () => {
  it('Americans in 1945 with every grenade thrower and both WP Mortars against T5\'s Germans under "?"; EC Dry, a Mild Breeze stated; its fixtures', () => {
    const units = (side: string) => SC.forces.filter((f) => f.side === side).flatMap((f) => f.units.flatMap((u) => [u.def, ...(u.withSw ?? [])]));
    expect(units('am')).toEqual(['am.L92', 'am.L81', 'am.747', 'am.666', 'am.546', 'am.MTR', 'am.536', 'am.227c', 'am.MTR81s']);
    expect(units('ge')).toEqual(expect.arrayContaining(['ge.467', 'ge.447', 'ge.pzivf2', 'ge.psw2341', 'ge.228c', 'ge.MTR81s']));
    expect(SC.forces.find((f) => f.side === 'ge')!.concealment).toBe(4);
    expect([SC.date, SC.ec, SC.weather?.wind]).toEqual(['15 March 1945', 'dry', { from: 'SW', force: 'breeze', dir: 5 }]);
    expect(fixturesFor(SC.id).map((f) => f.id)).toEqual(['smoke-breeze', 'smoke-locations', 'wp-grenade', 'wp-own', 'wp-concealed', 'wp-flame', 'smoke-drift', 'wp-ordnance']);
    // Each thrower's SMOKE and WP exponents (A24.3, A25.34): the 5-3-6 lowered to 1 by special rule has none for WP.
    const b = build('smoke-breeze');
    const env = b.engine.env(b.s);
    const exp = (def: string) => [env.query('unit.smoke', { unit: unit(b.s, 'am', def) }, 0), env.query('unit.wpExponent', { unit: unit(b.s, 'am', def) }, 0)];
    expect(['am.747', 'am.666', 'am.546', 'am.536'].map(exp)).toEqual([[3, 2], [3, 2], [2, 1], [1, 0]]);
    expect(env.query('unit.wpExponent', { unit: unit(b.s, 'ge', 'ge.467') }, 0)).toBe(0);
    expect(windOf(env)).toEqual({ force: 'breeze', dir: 5 });
  });
});

describe('TB20 fixtures', () => {
  it('smoke-breeze: a 7-4-7 in the open at O4 may place SMOKE in its own hex and the three hexes downwind or across, not the three upwind (A24.1)', () => {
    const b = build('smoke-breeze');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'am']);
    const sq = unit(b.s, 'am', 'am.747', 1);
    expect(locOf(b.s, sq)).toBe('uO4');
    act(b, { type: 'move.start', units: [sq] });
    const offered = grenades(b);
    for (const h of ['uO4', 'uO3', 'uP3', 'uP4']) expect(offered).toEqual(expect.arrayContaining([`${sq}>${h}`, `${sq}>${h} WP`]));
    const env = b.engine.env(b.s);
    const targets = smokeTargets(env, moveState(env)!, sq, (t) => validate(b, { type: 'move.smoke', throws: t }));
    for (const h of ['uO5', 'uN4', 'uN3']) {
      expect(offered.some((x) => x.includes(`>${h}`))).toBe(false);
      expect(targets.find((t) => t.loc === h)!.why).toMatch(/Upwind in a Mild Breeze/);
    }
    // P3's upper level is no ADJACENT Location from the open ground beside it.
    expect(targets.find((t) => t.loc === 'uP3:1')!.why).toMatch(/not ADJACENT/);
  });

  it('smoke-locations: from level 1 its own Location, the ground below and the ADJACENT level of its building; up the stairwell and up a Crest Line on a subsequent dr (A24.1)', () => {
    const b = build('smoke-locations');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'am']);
    const [up, stair, hill] = [unit(b.s, 'am', 'am.747', 2), unit(b.s, 'am', 'am.666'), unit(b.s, 'am', 'am.546')];
    expect([locOf(b.s, up), locOf(b.s, stair), locOf(b.s, hill)]).toEqual(['uK5:1', 'uK4', 'uF7']);
    const check = (u: PieceId) => {
      act(b, { type: 'move.start', units: [u] });
      const env = b.engine.env(b.s);
      const t = smokeTargets(env, moveState(env)!, u, (x) => validate(b, { type: 'move.smoke', throws: x }));
      act(b, { type: 'move.end' });
      settle(b, 'am');
      return t;
    };
    const a = check(up);
    expect(a.filter((t) => !t.why).map((t) => [t.loc, t.mf])).toEqual(expect.arrayContaining([['uK5:1', 1], ['uK5', 2], ['uK4:1', 2]]));
    expect(a.find((t) => t.loc === 'uK4')!.why).toMatch(/From an upper building level/);
    expect(a.find((t) => t.loc === 'uL5')!.why).toMatch(/From an upper building level/);
    const s = check(stair);
    expect(s.find((t) => t.loc === 'uK4:1')).toMatchObject({ up: true, mf: 2, why: null });
    const h = check(hill);
    expect(statics(b.engine.env(b.s)).map.hex('uF6')!.elevation).toBe(1);
    expect(h.find((t) => t.loc === 'uF6')).toMatchObject({ up: true, why: null });
  });

  it('wp-grenade: the 7-4-7 and the 5-4-6 may throw WP into S4, the lone 5-3-6 may not (WP exponent 0); every unit there takes the WP NMC, the BU PzKpfw is spared (A24.3, A24.31)', () => {
    const b = build('wp-grenade');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'am']);
    const [l92, sq, s546, s536] = [unit(b.s, 'am', 'am.L92'), unit(b.s, 'am', 'am.747', 1), unit(b.s, 'am', 'am.546'), unit(b.s, 'am', 'am.536')];
    const [g467, g447, pz] = [unit(b.s, 'ge', 'ge.467', 3), unit(b.s, 'ge', 'ge.447', 2), unit(b.s, 'ge', 'ge.pzivf2')];
    expect([l92, sq, s546].map((u) => locOf(b.s, u))).toEqual(['uR3', 'uR3', 'uR3']);
    expect([locOf(b.s, s536), locOf(b.s, g467), locOf(b.s, g447), locOf(b.s, pz)]).toEqual(['uR2', 'uS4', 'uS4', 'uS4']);
    expect(firerLos(b.engine.env(b.s), 'uR3', { target: 'uS4' }).clear).toBe(true);
    // The lone 5-3-6: "WP…" greyed with the reason (Smoke still open).
    act(b, { type: 'move.start', units: [s536] });
    let env = b.engine.env(b.s);
    expect(smokeEntryIllegal(env, moveState(env)!, { wp: true })).toMatch(/WP exponent 0/);
    expect(smokeEntryIllegal(env, moveState(env)!)).toBeNull();
    expect(grenades(b).some((x) => x.endsWith(' WP'))).toBe(false);
    act(b, { type: 'move.end' });
    settle(b, 'am');
    act(b, { type: 'move.start', units: [l92, sq, s546] });
    expect(grenades(b)).toEqual(expect.arrayContaining([`${sq}>uS4 WP`, `${s546}>uS4 WP`]));
    env = b.engine.env(b.s);
    expect(smokeEntryIllegal(env, moveState(env)!, { wp: true })).toBeNull();
    const ev = act(b, { type: 'move.smoke', unit: sq, target: 'uS4', wp: true });
    const placed = payloads(ev, 'sk1.move.smoke')[0]!;
    expect(placed).toMatchObject({ unit: sq, target: 'uS4', wp: true });
    if (placed['placed']) {
      expect(smoke12Counters(b.s.hexMarkers['uS4'])).toEqual([{ kind: 'wp', level: 0 }]);
      const nmc = payloads(ev, 'asl.wp.nmc')[0]!;
      expect(nmc).toMatchObject({ loc: 'uS4', source: 'grenade' });
      expect(nmc['units']).toEqual(expect.arrayContaining([g467, g447]));
      // The PzKpfw is buttoned up: no check for it or its crew (A24.31 "other than a non-CE CT AFV").
      expect(ev.some((e) => e.type === 'sk3.vehicle.check' && (e.payload as { vehicle?: string }).vehicle === pz)).toBe(false);
      expect(payloads(ev, 'sk1.check').map((c) => c['unit'])).toEqual(expect.arrayContaining([g467, g447]));
    }
  });

  it('wp-own: one stack throws Smoke with the 7-4-7 and WP into its own Location with the 6-6-6, for two MF; all three check, the 8-1 first (A24.1, A24.31, A4.2)', () => {
    const b = build('wp-own');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'am']);
    const [l81, sq, s666] = [unit(b.s, 'am', 'am.L81'), unit(b.s, 'am', 'am.747', 2), unit(b.s, 'am', 'am.666')];
    expect([l81, sq, s666].map((u) => locOf(b.s, u))).toEqual(['uP3', 'uP3', 'uP3']);
    act(b, { type: 'move.start', units: [l81, sq, s666] });
    const offered = grenades(b);
    expect(offered).toEqual(expect.arrayContaining([`${s666}>uP3 WP`, `${sq}>uP2`]));
    const throws = [{ unit: sq, target: 'uP2' }, { unit: s666, target: 'uP3', wp: true }];
    expect(validate(b, { type: 'move.smoke', throws })).toBeNull();
    const ev = [...act(b, { type: 'move.smoke', throws }), ...settle(b, 'am')];
    expect(moveState(b.engine.env(b.s))!.spent[l81]).toBe(2);
    const wp = payloads(ev, 'sk1.move.smoke').find((x) => x['wp'])!;
    if (wp['placed']) {
      expect(payloads(ev, 'asl.wp.nmc')[0]!['units']).toEqual(expect.arrayContaining([l81, sq, s666]));
      expect(payloads(ev, 'sk1.check')[0]!['unit']).toBe(l81);
    }
  });

  it('wp-concealed: the stack in S4 sees a Dummy stack in S3 and a real "?" in T3; WP into each costs the real units their "?" and removes the Dummies (A24.31, A12.14 Cases A and E)', () => {
    const b = build('wp-concealed');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'am']);
    const [a1, a2, g467] = [unit(b.s, 'am', 'am.747', 1), unit(b.s, 'am', 'am.747', 2), unit(b.s, 'ge', 'ge.467', 2)];
    expect(moveState(b.engine.env(b.s))!.hex).toBe('uS4');
    expect(locOf(b.s, g467)).toBe('uT3');
    let env = b.engine.env(b.s);
    expect(isDummyStack(env, 'uS3', 'ge')).toBe(true);
    expect(isDummyStack(env, 'uT3', 'ge')).toBe(false);
    expect(Object.values(b.s.pieces).some((p) => isCz(p) && p.loc.kind === 'hex' && p.loc.hex === 'uT3')).toBe(true);
    for (const h of ['uS3', 'uT3']) expect(firerLos(env, 'uS4', { target: h }).clear).toBe(true);
    expect(grenades(b)).toEqual(expect.arrayContaining([`${a1}>uS3 WP`, `${a2}>uT3 WP`]));
    const ev = act(b, { type: 'move.smoke', throws: [{ unit: a1, target: 'uS3', wp: true }, { unit: a2, target: 'uT3', wp: true }] });
    env = b.engine.env(b.s);
    const placed = Object.fromEntries(payloads(ev, 'sk1.move.smoke').map((x) => [x['target'], x['placed']]));
    if (placed['uS3']) {
      expect(payloads(ev, 'asl.cz.dummyRemoved').some((x) => x['reason'] === 'wp')).toBe(true);
      expect(Object.values(b.s.pieces).some((p) => isCz(p) && p.loc.kind === 'hex' && p.loc.hex === 'uS3')).toBe(false);
    }
    if (placed['uT3']) expect(Object.values(b.s.pieces).some((p) => isCz(p) && p.loc.kind === 'hex' && p.loc.hex === 'uT3')).toBe(false);
  });

  it('wp-flame: WP lies in the S3 woods under EC Dry; ending the U.S. Movement Phase rolls its Flame DR, -1 and no EC DRM, and clears the record (A24.32)', () => {
    const b = build('wp-flame');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'am']);
    expect(wpFlameLocs(b.engine.env(b.s))).toEqual(['uS3']);
    // The WP is the Mortars' (5/8") or the grenades' (1/2"), as the dice fell: either one rolls the Flame DR.
    const grenadeWp = smoke12Counters(b.s.hexMarkers['uS3']).some((c) => c.kind === 'wp');
    expect(grenadeWp || smoke58Counters(b.s.hexMarkers['uS3']).some((c) => c.kind === 'wp')).toBe(true);
    expect(moveState(b.engine.env(b.s))).toBeUndefined();
    const ev = act(b, { type: 'endPhase' });
    const dr = payloads(ev, 'asl.fire.attackFlame').find((x) => x['source'] === 'wp')!;
    expect(dr).toMatchObject({ loc: 'uS3', drm: -1 });
    expect(wpFlameLocs(b.engine.env(b.s))).toEqual([]);
    // The ½" counters come off as the MPh ends (A24.11).
    expect(smoke12Counters(b.s.hexMarkers['uS3'])).toEqual([]);
  });

  it('smoke-drift: at the U.S. AFPh the Mortar WP on T3 and S3 and the Germans\' Dispersed Smoke on Q7 each have a chain of gray counters downwind, as long as the source\'s DRM (A24.61)', () => {
    const b = build('smoke-drift');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['AFPh', 1, 'am']);
    const env = b.engine.env(b.s);
    expect(smoke58Counters(b.s.hexMarkers['uT3'])).toEqual([{ kind: 'wp', dispersed: false, side: 'am', id: 1 }]);
    expect(smoke58Counters(b.s.hexMarkers['uQ7'])).toEqual([{ kind: 'smoke', dispersed: true, side: 'ge', id: 1 }]);
    const chains = driftChains(env);
    expect(chains.get('uT3#1')).toEqual({ loc: 'uT3', dir: 5, hexes: ['uU3', 'uV2'] });
    expect(chains.get('uS3#1')).toEqual({ loc: 'uS3', dir: 5, hexes: ['uT2', 'uU2'] });
    expect(chains.get('uQ7#1')).toEqual({ loc: 'uQ7', dir: 5, hexes: ['uR6', 'uS6'] });
    expect(smoke58Counters(b.s.hexMarkers['uU3'])[0]).toMatchObject({ kind: 'wp', dispersed: true });
    expect(smoke58Counters(b.s.hexMarkers['uR6'])[0]).toMatchObject({ kind: 'smoke', dispersed: true });
    driftHolds(b);
  });

  it('wp-ordnance: the U.S. 81mm Mortar in N5 sees both levels of P3 and the Q4 orchard, where the Germans and the CE PSW 234/1 stand; WP is offered at each (A24.31, C8.6)', () => {
    const b = build('wp-ordnance');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['PFPh', 2, 'am']);
    const [l80, g1, g447, g2, psw] = [unit(b.s, 'ge', 'ge.L80'), unit(b.s, 'ge', 'ge.467', 1), unit(b.s, 'ge', 'ge.447', 1), unit(b.s, 'ge', 'ge.467', 2), unit(b.s, 'ge', 'ge.psw2341')];
    expect([l80, g1, g447, g2, psw].map((u) => locOf(b.s, u))).toEqual(['uP3:1', 'uP3:1', 'uP3', 'uQ4', 'uQ4']);
    expect(b.s.pieces[psw]!.tags['ce']).toBe(true);
    const env = b.engine.env(b.s);
    for (const t of ['uP3', 'uP3:1', 'uQ4']) expect(firerLos(env, 'uN5', { target: t }).clear).toBe(true);
    const mtr = Object.values(b.s.pieces).find((p) => p.defId === 'am.MTR81s')!.id;
    for (const target of ['uP3', 'uQ4']) expect(validate(b, { type: 'fire.ordnance', shot: { weapon: mtr, target, targetType: 'ATT', ammo: 'WP' } })).toBeNull();
    const ev = act(b, { type: 'fire.ordnance', shot: { weapon: mtr, target: 'uP3', targetType: 'ATT', ammo: 'WP' } });
    const nmc = payloads(ev, 'asl.wp.nmc')[0];
    // A hit: every unit in the hex's Locations checks, the level-1 Germans too (a Mortar, B23.32; A24.31 with C3.33).
    if (nmc) expect(nmc['units']).toEqual(expect.arrayContaining([l80, g1, g447]));
  });
});

describe('TB20 across turns: grenades by Location, the WP NMC and drift into the next Player Turns', () => {
  it(
    'a grenade up the stairwell is gone when the MPh ends and the thrower throws again next turn; the units the WP checked move and fire in their own turn; drift shortens and goes with its source',
    () => {
      // Up the stairwell: the counter goes to K4:1 or (subsequent dr 4–6) K4, and off at the MPh end (A24.1, A24.11).
      const a = build('smoke-locations');
      const acheck = turnBoundaryCheck('TB20 smoke-locations');
      const s666 = unit(a.s, 'am', 'am.666');
      act(a, { type: 'move.start', units: [s666] });
      const ev = act(a, { type: 'move.smoke', unit: s666, target: 'uK4', loc: 'uK4:1' });
      if (payloads(ev, 'sk1.move.smoke')[0]!['placed']) expect(smoke12Counters(a.s.hexMarkers['uK4']).length).toBe(1);
      settle(a, 'am');
      until(a, 'DFPh', 1, 'am', acheck);
      expect(smoke12Counters(a.s.hexMarkers['uK4'])).toEqual([]);
      until(a, 'MPh', 2, 'am', acheck);
      const u = a.s.pieces[s666]!;
      if (u.loc.kind === 'hex' && u.tags['broken'] !== true) {
        act(a, { type: 'move.start', units: [s666] });
        expect(grenades(a)).toEqual(expect.arrayContaining([`${s666}>uK4`]));
      }

      // The WP NMC in S4: the Germans who survive it move and fire in their own Player Turn; the WP is gone (A24.31, A24.11).
      const w = build('wp-grenade');
      const wcheck = turnBoundaryCheck('TB20 wp-grenade');
      const [l92, sq, s546] = [unit(w.s, 'am', 'am.L92'), unit(w.s, 'am', 'am.747', 1), unit(w.s, 'am', 'am.546')];
      act(w, { type: 'move.start', units: [l92, sq, s546] });
      act(w, { type: 'move.smoke', unit: sq, target: 'uS4', wp: true });
      settle(w, 'am');
      until(w, 'MPh', 1, 'ge', wcheck);
      expect(smoke12Counters(w.s.hexMarkers['uS4'])).toEqual([]);
      const g467 = unit(w.s, 'ge', 'ge.467', 3);
      const g = w.s.pieces[g467];
      if (g?.loc.kind === 'hex' && g.tags['broken'] !== true && g.tags['pinned'] !== true) expect(validate(w, { type: 'move.start', units: [g467] })).toBeNull();
      until(w, 'MPh', 2, 'am', wcheck);
      const us = w.s.pieces[sq];
      if (us?.loc.kind === 'hex' && us.tags['broken'] !== true && us.tags['pinned'] !== true) {
        act(w, { type: 'move.start', units: [sq] });
        expect(grenades(w).some((x) => x.startsWith(`${sq}>`))).toBe(true);
      }

      // Drift (A24.61): the Germans' Dispersed Smoke goes at their PFPh (A24.4) with its drift; the U.S. WP disperses at the
      // U.S. PFPh and its drift loses its furthest counter; the chains always follow the invariants.
      const d = build('smoke-drift');
      const dcheck = turnBoundaryCheck('TB20 smoke-drift');
      const steady = () => windOf(d.engine.env(d.s)).force === 'breeze' && windOf(d.engine.env(d.s)).dir === 5;
      until(d, 'PFPh', 1, 'ge', (s, e) => {
        dcheck(s, e);
        driftHolds(d);
      });
      expect(smoke58Counters(d.s.hexMarkers['uQ7'])).toEqual([]);
      expect(driftChains(d.engine.env(d.s)).has('uQ7#1')).toBe(false);
      if (steady()) expect(driftChains(d.engine.env(d.s)).get('uT3#1')?.hexes).toEqual(['uU3', 'uV2']);
      until(d, 'MPh', 2, 'am', (s, e) => {
        dcheck(s, e);
        driftHolds(d);
      });
      expect(smoke58Counters(d.s.hexMarkers['uT3'])).toEqual([expect.objectContaining({ kind: 'wp', dispersed: true })]);
      const chain = driftChains(d.engine.env(d.s)).get('uT3#1');
      if (steady()) expect(chain?.hexes).toEqual(['uU3']);
      else expect(chain).toBeUndefined();
    },
    slow(180_000),
  );
});
