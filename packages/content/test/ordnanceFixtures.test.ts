import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { ASL_TESTBED_ORDNANCE_SCENARIO, ASL_TESTBED_VEHICLES_SCENARIO, SK2_COUNTER_IDS, SK3_COUNTER_IDS, fixtureActions, fixturesFor, newGame } from '../src';
import { turnBoundaryCheck } from './randomPlayChecks';
import { slow } from '../../../testing/slow';

/*
 * TB26 Ordnance (ASLRB C2-C6, C13) and its fixtures, built as the app builds them, on board u.
 */
type Bed = { engine: Engine; s: GameState };
const SC = ASL_TESTBED_ORDNANCE_SCENARIO;
const build = (id: string): Bed => {
  const g = newGame(SC, 'fixture-test');
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};
const unit = (s: GameState, side: string, def: string, n = 1) => {
  const key = (id: string) => id.split('.').map((x) => (/^\d+$/.test(x) ? x.padStart(4, '0') : x)).join('.');
  return Object.values(s.pieces).filter((p) => p.side === side && p.defId === def).sort((a, b) => (key(a.id) < key(b.id) ? -1 : 1))[n - 1]!.id;
};
const hexOf = (s: GameState, id: string) => {
  const p = s.pieces[id]!;
  return p.loc.kind === 'hex' ? p.loc.hex : p.loc.kind === 'held' ? (s.pieces[p.loc.by]!.loc as { hex: string }).hex : p.loc.kind;
};

describe('TB26 Full ASL Test Bed: Ordnance', () => {
  it('fields a Gun of every class, the LATW and Closed-, Open-Topped and non-turreted AFVs; the Americans enter wholly from offboard', () => {
    const defs = (side: string) => SC.forces.filter((f) => f.side === side).flatMap((f) => f.units.flatMap((u) => [u.def, ...(u.withSw ?? [])]));
    expect(defs('ge')).toEqual(expect.arrayContaining(['ge.AT75L', 'ge.AT50L', 'ge.INF75', 'ge.AR105', 'ge.AA20L4', 'ge.AA37L8', 'ge.MTR81s', 'ge.MTR', 'ge.PSK', 'ge.ATR', 'ge.PF', 'ge.pzivj', 'ge.psw2341', 'ge.stuh42']));
    expect(defs('am')).toEqual(expect.arrayContaining(['am.BAZ44', 'am.MMG', 'am.MTR', 'am.M4A3', 'am.M5A1', 'am.M8AC']));
    expect(SC.forces.filter((f) => f.side === 'am').every((f) => f.setup.kind === 'enter')).toBe(true);
    expect(SC.ruleset).toBe('full-asl');
    expect(fixturesFor(SC.id).length).toBeGreaterThan(0);
  });

  it('ord-gun-ca: the 75L in P8 faces east, the M4A3 in U8 inside its Covered Arc, the M5A1 in S4 outside it', () => {
    const b = build('ord-gun-ca');
    expect(b.s.phase).toBe('PFPh');
    expect(b.s.turn).toBe(2);
    expect(b.s.attacker).toBe('ge');
    expect(hexOf(b.s, unit(b.s, 'am', 'am.M4A3'))).toBe('uU8');
    expect(hexOf(b.s, unit(b.s, 'am', 'am.M5A1'))).toBe('uS4');
    const gun = unit(b.s, 'ge', 'ge.AT75L');
    const shots = b.engine.legalActions(b.s, 'ge').filter((a) => a.type === 'fire.ordnance' && (a['shot'] as { weapon: string }).weapon === gun).map((a) => a['shot'] as { target: string; ca?: number; targetType: string });
    expect(shots.some((x) => x.target === 'uU8' && x.targetType === 'VTT' && x.ca === undefined)).toBe(true);
    expect(shots.some((x) => x.target === 'uS4' && x.targetType === 'VTT' && x.ca !== undefined)).toBe(true);
  });
});

describe('TB26 recoilless rifles (ASLRB C12, C11.3)', () => {
  it('fields the German RCL Guns and the U.S. RCL SW; a RCL is never Emplaced', () => {
    const defs = (side: string) => SC.forces.filter((f) => f.side === side).flatMap((f) => f.units.flatMap((u) => [u.def, ...(u.withSw ?? [])]));
    expect(defs('ge')).toEqual(expect.arrayContaining(['ge.RCL75s', 'ge.RCL105']));
    expect(defs('am')).toEqual(expect.arrayContaining(['am.RCL57', 'am.RCL75']));
    // Full ASL's alone: no Starter Kit scenario draws them.
    expect([...SK2_COUNTER_IDS, ...SK3_COUNTER_IDS].filter((id) => /RCL/.test(id))).toEqual([]);
    const b = build('ord-gun-ca');
    for (const def of ['ge.RCL75s', 'ge.RCL105']) {
      const g = b.s.pieces[unit(b.s, 'ge', def)]!;
      expect(g.loc.kind).toBe('held');
      expect(g.tags['emplaced']).toBeUndefined();
    }
    // A Gun set up beside them in the same way still is (the RCL exception only).
    expect(b.s.pieces[unit(b.s, 'ge', 'ge.AR105')]!.tags['emplaced']).toBe(true);
  });
});

describe('gun-duel (vehicle test bed): a Gun Duel offered to the moving PzKpfw IVF2 (ASLRB C2.2401)', () => {
  it('the 45L\'s Defensive First Fire waits for the German answer; declared, both shots are made and the move goes on', () => {
    const g = newGame(ASL_TESTBED_VEHICLES_SCENARIO, 'fixture-test');
    let s = g.state;
    for (const a of fixtureActions(g.engine, s, 'gun-duel')) s = g.engine.submit(s, a).state;
    expect([s.turn, s.attacker, s.phase]).toEqual([1, 'ge', 'MPh']);
    const pz = unit(s, 'ge', 'ge.pzivf2');
    const gun = unit(s, 'ru', 'ru.AT45L');
    expect(s.pieces[pz]!.tags['ca']).toBe(s.pieces[pz]!.tags['vca']);
    s = g.engine.submit(s, g.engine.legalActions(s, 'ge').find((a) => a.type === 'vmove.start' && a['vehicle'] === pz)!).state;
    while (g.engine.currentDecision(s)?.kind === 'firstFire') s = g.engine.submit(s, g.engine.legalActions(s, 'ru').find((a) => a.type === 'defPass')!).state;
    const step = g.engine.legalActions(s, 'ge').find((a) => a.type === 'move.step')!;
    s = g.engine.submit(s, step).state;
    const decl = g.engine.legalActions(s, 'ru').find((a) => a.type === 'defFire.ordnance' && (a['shot'] as { weapon: string }).weapon === gun && (a['shot'] as { targetType: string }).targetType === 'VTT' && !(a['shot'] as { ammo?: string }).ammo && (a['shot'] as { ca?: number }).ca === undefined)!;
    expect(decl).toBeDefined();
    s = g.engine.submit(s, decl).state;
    expect(g.engine.currentDecision(s)).toMatchObject({ kind: 'gunDuel', owner: 'ge' });
    const duel = g.engine.legalActions(s, 'ge').find((a) => a.type === 'gunDuel.declare')!;
    expect(duel['shot']).toMatchObject({ weapon: pz, target: 'uO6' });
    const r = g.engine.submit(s, duel);
    expect(r.events.some((e) => e.type === 'asl.gunDuel')).toBe(true);
    expect(g.engine.currentDecision(r.state)?.kind).not.toBe('gunDuel');
  });
});

describe('gun-duel-squad (vehicle test bed): a Gun Duel against a squad\'s fire, and before any MP (ASLRB C2.2401, C5.33)', () => {
  const start = () => {
    const g = newGame(ASL_TESTBED_VEHICLES_SCENARIO, 'fixture-test');
    let s = g.state;
    for (const a of fixtureActions(g.engine, s, 'gun-duel-squad')) s = g.engine.submit(s, a).state;
    expect([s.turn, s.attacker, s.phase]).toEqual([1, 'ge', 'MPh']);
    return { g, s, pz: unit(s, 'ge', 'ge.pzivf2'), sq: unit(s, 'ru', 'ru.447', 3) };
  };
  it('the squad\'s Defensive First Fire waits; the German may answer with the MA or the MGs', () => {
    const { g, s: s0, pz, sq } = start();
    let s = g.engine.submit(s0, g.engine.legalActions(s0, 'ge').find((a) => a.type === 'vmove.start' && a['vehicle'] === pz)!).state;
    while (g.engine.currentDecision(s)?.kind === 'firstFire') s = g.engine.submit(s, g.engine.legalActions(s, 'ru').find((a) => a.type === 'defPass')!).state;
    s = g.engine.submit(s, g.engine.legalActions(s, 'ge').find((a) => a.type === 'move.step')!).state;
    const fire = g.engine.legalActions(s, 'ru').find((a) => a.type === 'defFire' && (a['decl'] as { units: string[]; sw: string[] }).units.join() === sq && (a['decl'] as { sw: string[] }).sw.length === 0);
    expect(fire).toBeDefined();
    s = g.engine.submit(s, fire!).state;
    expect(g.engine.currentDecision(s)).toMatchObject({ kind: 'gunDuel', owner: 'ge' });
    const offers = g.engine.legalActions(s, 'ge').filter((a) => a.type === 'gunDuel.declare');
    expect(offers.some((a) => (a['shot'] as { weapon?: string } | undefined)?.weapon === pz)).toBe(true);
    expect(offers.some((a) => !!a['decl'])).toBe(true);
    const r = g.engine.submit(s, offers.find((a) => !!a['decl'])!);
    expect(r.events.some((e) => e.type === 'asl.gunDuel')).toBe(true);
  });
  it('Bounding First Fire at the squad before any MP: the Russians may declare a Gun Duel with it (C5.33)', () => {
    const { g, s: s0, pz } = start();
    const begin = g.engine.legalActions(s0, 'ge').find((a) => a.type === 'vmove.begin' && a['vehicle'] === pz);
    expect(begin).toBeDefined();
    let s = g.engine.submit(s0, begin!).state;
    const bff = g.engine.legalActions(s, 'ge').find((a) => a.type === 'vmove.bff' && (a['shot'] as { target: string }).target === 'uO6');
    expect(bff).toBeDefined();
    s = g.engine.submit(s, bff!).state;
    expect(g.engine.currentDecision(s)).toMatchObject({ kind: 'gunDuel', owner: 'ru', data: { vsBff: true } });
  });
});

describe('TB26 fixtures: moving and acquired targets', () => {
  it('ord-moving: on any match seed, the German DFF window opens on the M4A3 that spent two MP entering the CC10 brush; the Gun may fire, plain or credited one MP (C6.17)', () => {
    for (const seed of ['fixture-test', 'a', 'b']) {
      const g = newGame(SC, seed);
      let s = g.state;
      for (const a of fixtureActions(g.engine, s, 'ord-moving')) s = g.engine.submit(s, a).state;
      expect([s.turn, s.attacker, s.phase]).toEqual([2, 'am', 'MPh']);
      expect(g.engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
      const tank = s.pieces[unit(s, 'am', 'am.M4A3')]!;
      expect(hexOf(s, tank.id)).toBe('uCC10');
      expect(tank.tags['concealed']).toBeUndefined();
      const gun = unit(s, 'ge', 'ge.AT75L');
      expect(hexOf(s, gun)).toBe('uP9');
      const plain = g.engine.legalActions(s, 'ge').find((a) => a.type === 'defFire.ordnance' && (a['shot'] as { weapon: string; targetType: string }).weapon === gun && (a['shot'] as { targetType: string }).targetType === 'VTT');
      expect(plain).toBeDefined();
      const d = g.engine.currentDecision(s)!;
      const split = { ...plain!, shot: { ...(plain!['shot'] as object), mpSplit: true } };
      expect(g.engine.validate(s, { ...split, side: d.owner, decisionId: d.id } as never)).toBeNull();
      expect(g.engine.env(s).query('ordnance.mpSplitIllegal', { shot: split.shot as never, mode: 'first', side: 'ge', moving: [tank.id] }, 'no')).toBeNull();
    }
  });

  it('ord-moving: the "one MP" shot takes Case J2 and leaves one MP for a second shot at J1; the plain one takes J1 on 1.5 MP; no Gun Duel (C6.17, C2.2401)', () => {
    const caseJ = (evs: { type: string; payload: unknown }[]) => evs.filter((e) => e.type === 'sk2.ordnance.shot').flatMap((e) => ((e.payload as { explain?: { label?: string }[] }).explain ?? []).map((x) => x.label ?? '').filter((l) => /moving vehicle/.test(l)));
    let second = false;
    for (const seed of ['fixture-test', 'a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      const g = newGame(SC, seed);
      let s0 = g.state;
      for (const a of fixtureActions(g.engine, s0, 'ord-moving')) s0 = g.engine.submit(s0, a).state;
      const gun = unit(s0, 'ge', 'ge.AT75L');
      const fire = (s: GameState, extra: object) => {
        const d = g.engine.currentDecision(s)!;
        return g.engine.submit(s, { type: 'defFire.ordnance', shot: { weapon: gun, target: 'uCC10', targetType: 'VTT', ...extra }, side: d.owner, decisionId: d.id } as never);
      };
      expect(caseJ(fire(s0, {}).events)).toEqual(['Case J: +3 moving vehicle (1.5 MP in your LOS)']);
      const r = fire(s0, { mpSplit: true });
      expect(caseJ(r.events)).toEqual(['Case J: +4 moving vehicle (1 MP in your LOS)']);
      expect(r.events.some((e) => e.type === 'asl.gunDuel')).toBe(false);
      const t = r.state;
      // A hit that wrecks the tank, or a malfunction, ends the series on these dice: the next seed is tried.
      if (t.pieces[unit(t, 'am', 'am.M4A3')]!.tags['wreck'] || t.pieces[gun]!.tags['malf']) continue;
      const again = g.engine.legalActions(t, 'ge').find((a) => a.type === 'defFire.ordnance' && (a['shot'] as { weapon: string }).weapon === gun && (a['shot'] as { targetType: string }).targetType === 'VTT');
      expect(again).toBeDefined();
      expect(caseJ(g.engine.submit(t, again!).events)).toEqual(['Case J: +3 moving vehicle (2 MP in your LOS)']);
      second = true;
      break;
    }
    expect(second).toBe(true);
  }, slow(120_000));

  it('ord-acquired: the American Turn 3 DFPh, the 75L having fired at the M4A3 in the German Turn 2 PFPh', () => {
    const b = build('ord-acquired');
    expect([b.s.turn, b.s.attacker, b.s.phase]).toEqual([3, 'am', 'DFPh']);
    const gun = b.s.pieces[unit(b.s, 'ge', 'ge.AT75L')]!;
    const tank = b.s.pieces[unit(b.s, 'am', 'am.M4A3')]!;
    // Unless the shot destroyed the tank or broke the Gun, the Gun holds an acquisition of it.
    if (tank.tags['wreck'] !== true && gun.tags['malf'] === undefined) expect(gun.tags['acqHex']).toBe('uU8');
  });

  it('ord-tk-results: a full ASL To Kill result came up; play goes on into the next Player Turns with every new tag cleared or lasting', () => {
    const b = build('ord-tk-results');
    const check = turnBoundaryCheck('TB26 ord-tk-results');
    const burning = Object.values(b.s.pieces).filter((p) => p.tags['burning'] === true);
    for (const p of burning) expect(p.tags['wreck']).toBe(true);
    let s = b.s;
    for (let guard = 0; guard < 3000 && !s.result && !(s.turn >= b.s.turn + 1 && s.attacker === 'am' && s.phase === 'MPh'); guard++) {
      const d = b.engine.currentDecision(s)!;
      const legal = b.engine.legalActions(s, d.owner);
      const pick = ['defPass', 'defRofDecline', 'blaze.stay', 'rout.volBreakDone', 'rout.stay', 'cc.arranged', 'endPhase'].map((x) => legal.find((a) => a.type === x)).find(Boolean) ?? legal[0]!;
      const r = b.engine.submit(s, pick);
      s = r.state;
      check(s, r.events);
    }
    // No bail-out record or due TC outlives its Player Turn; a burning wreck still burns.
    for (const p of Object.values(s.pieces)) {
      expect(p.tags['immobTcDue']).toBeUndefined();
      expect(p.tags['bailedOut']).toBeUndefined();
    }
    for (const p of burning) expect(s.pieces[p.id]!.tags['burning'] === true || s.pieces[p.id]!.loc.kind === 'eliminated').toBe(true);
  });
});

describe('TB26 transports (ASLRB D6.4, D6.5)', () => {
  it('ord-passengers: the Opel and the HS with its LMG share F7 in the German Turn 1 MPh; the HS is offered to board, and the truck keeps 21 MP', () => {
    const b = build('ord-passengers');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'ge']);
    const truck = unit(b.s, 'ge', 'ge.opel');
    const hs = unit(b.s, 'ge', 'ge.247h');
    expect(hexOf(b.s, truck)).toBe('uF7');
    expect(hexOf(b.s, hs)).toBe('uF7');
    const d = () => b.engine.currentDecision(b.s)!;
    b.s = b.engine.submit(b.s, { type: 'move.start', units: [hs], side: 'ge', decisionId: d().id } as never).state;
    expect(b.engine.legalActions(b.s, 'ge')).toContainEqual(expect.objectContaining({ type: 'move.board', vehicle: truck }));
    b.s = b.engine.submit(b.s, { type: 'move.board', vehicle: truck, side: 'ge', decisionId: d().id } as never).state;
    for (let i = 0; i < 10 && b.engine.currentDecision(b.s)!.owner !== 'ge'; i++) b.s = b.engine.submit(b.s, { type: 'defPass', side: d().owner, decisionId: d().id } as never).state;
    if (b.engine.legalActions(b.s, 'ge').some((a) => a.type === 'move.end')) b.s = b.engine.submit(b.s, { type: 'move.end', side: 'ge', decisionId: d().id } as never).state;
    for (let i = 0; i < 10 && b.engine.currentDecision(b.s)!.owner !== 'ge'; i++) b.s = b.engine.submit(b.s, { type: 'defPass', side: d().owner, decisionId: d().id } as never).state;
    expect(b.s.pieces[hs]!.loc).toEqual({ kind: 'aboard', by: truck });
    expect(b.s.pieces[truck]!.tags['boardMp']).toBe(21);
  });
});
