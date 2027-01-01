import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { OBA_PREREG_DECISION, batteryState, hidesByOwnRight, blastArea, convertIllegal, ffesAwaitingContact, obaContactOptions, obaStep, pendingObaChoices, redactState, smoke58Counters, statics } from '@asl/rules';
import { ASL_TESTBED_ARTILLERY_SCENARIO, fixtureActions, fixturesFor, newGame } from '../src';
import { turnBoundaryCheck } from './randomPlayChecks';

/*
 * TB27 Full ASL Test Bed: Artillery (ASLRB C1) and its fixtures, built as the app builds them: each position offers the call
 * it is about, and one is played on into the next Player Turns, every boundary checked for leftover tags.
 */
const SC = ASL_TESTBED_ARTILLERY_SCENARIO;
type Bed = { engine: Engine; s: GameState };
const build = (id: string, seed = 'fixture-test'): Bed => {
  const g = newGame(SC, seed);
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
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
const unit = (s: GameState, side: string, def: string) => Object.values(s.pieces).find((p) => p.side === side && p.defId === def)!.id;
function until(b: Bed, phase: string, turn: number, attacker: string, check?: (s: GameState, e: LoggedEvent[]) => void) {
  for (let i = 0; i < 2000 && !(b.s.phase === phase && b.s.turn === turn && b.s.attacker === attacker); i++) {
    const d = b.engine.currentDecision(b.s)!;
    const options = b.engine.legalActions(b.s, d.owner);
    const pass = ['endPhase', 'defPass', 'defRofDecline', 'move.end', 'cc.arranged', 'cc.announced', 'cc.stay', 'rout.volBreakDone', 'escape.done', 'wa.done'].map((t) => options.find((o) => o.type === t)).find(Boolean);
    const a = pass ?? (d.kind === 'asl.cz.window' ? { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback } : options.find((o) => o.type === 'rout.designate' || o.type === 'rout.step') ?? options.find((o) => o.type !== 'asl.oba.contact')!);
    const { side: _s, decisionId: _d, ...rest } = a as Action;
    const ev = act(b, rest);
    check?.(b.s, ev);
  }
  expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual([phase, turn, attacker]);
}

describe('TB27: the test bed', () => {
  it('two boards, a battery on a radio and one more for each side, and its fixtures', () => {
    expect(SC.boards.map((x) => x.board)).toEqual(['v', 'u']);
    const oba = SC.ssr.find((r) => r.module === 'oba')!.params as { batteries: { id: string }[] };
    expect(oba.batteries.map((x) => x.id)).toEqual(['ge-105', 'ge-81', 'ru-122', 'ru-76']);
    expect(fixturesFor(SC.id).map((f) => f.id)).toEqual(['oba-phone-hip', 'oba-call', 'oba-contact-made', 'oba-maintain', 'oba-ar-placed', 'oba-sr-options', 'oba-convert-ready', 'oba-offboard-observer', 'oba-ffe2-waiting', 'oba-harass', 'oba-smoke', 'oba-wp', 'oba-prereg-access', 'oba-prereg', 'oba-ffe-enter']);
  });
});

describe('TB27 fixtures', () => {
  it('oba-phone-hip: the German setup, where the Field Phone\'s Observer may hide by his own right', () => {
    const b = build('oba-phone-hip');
    expect(b.engine.currentDecision(b.s)).toMatchObject({ kind: 'setup', owner: 'ge' });
    const env = b.engine.env(b.s);
    const leader = unit(b.s, 'ge', 'ge.L81');
    expect(hidesByOwnRight(env, leader, 'vE7')).toEqual({ why: null });
    // His squad has no such right.
    expect(hidesByOwnRight(env, unit(b.s, 'ge', 'ge.467'), 'vE7')).toBeNull();
  });
  it('oba-call: both German batteries may be called, the Field Phone Observer hidden from the Russians', () => {
    const b = build('oba-call');
    expect([b.s.phase, b.s.attacker]).toEqual(['PFPh', 'ge']);
    const opts = obaContactOptions(b.engine.env(b.s), 'ge');
    expect(opts.map((o) => [o.battery.id, o.illegal, o.need])).toEqual([
      ['ge-105', null, 8],
      ['ge-81', null, 11],
    ]);
    const phoneLeader = unit(b.s, 'ge', 'ge.L81');
    expect(b.s.pieces[phoneLeader]!.tags['hip']).toBe(true);
    expect(JSON.stringify(redactState(b.engine, b.s, 'ru'))).not.toContain(phoneLeader);
    // The Security Area: E7 to the north edge, the Germans' own.
    expect(batteryState(b.engine.env(b.s), 'ge-81').securityArea).toEqual(['vE7', 'vE6', 'vE5', 'vE4', 'vE3', 'vE2', 'vE1']);
  });
  it('oba-contact-made: Contact and Access, the 9-2 spent for the phase', () => {
    const b = build('oba-contact-made');
    const env = b.engine.env(b.s);
    const id = ['ge-105', 'ge-81'].find((x) => batteryState(env, x).access)!;
    const st = batteryState(env, id);
    expect(st).toMatchObject({ contact: true, access: true, held: true });
    expect(st.drawn.at(-1)).toBe('black');
    expect(env.query('unit.actionIllegal', { unit: st.observer! }, null)).toMatch(/radio/);
  });
  it('oba-maintain: Maintenance offered at -1', () => {
    const b = build('oba-maintain');
    const o = obaContactOptions(b.engine.env(b.s), 'ge').find((x) => x.maintain)!;
    expect(o).toMatchObject({ drm: o.battery.id === 'ge-81' ? -2 : -1, illegal: null });
  });
  it('oba-offboard-observer: the Russians call both batteries in the DFPh, the 122mm at 7 (1942)', () => {
    const b = build('oba-offboard-observer');
    expect([b.s.phase, b.s.attacker]).toEqual(['DFPh', 'ge']);
    const opts = obaContactOptions(b.engine.env(b.s), 'ru');
    expect(opts.map((o) => [o.battery.id, o.illegal, o.need, o.hex])).toEqual([
      ['ru-122', null, 7, 'uI4'],
      ['ru-76', null, null, 'uGG5'],
    ]);
    const ev = act(b, { type: 'asl.oba.contact', battery: 'ru-76' });
    expect(ev.find((e) => e.type === 'asl.oba.contact')!.payload).toMatchObject({ ok: true, offboard: true });
    expect(ev.filter((e) => e.type === 'asl.oba.drawn')).toHaveLength(1);
  });
  it('oba-ar-placed: the SR stands on the map, the battery done for the phase', () => {
    const b = build('oba-ar-placed');
    const env = b.engine.env(b.s);
    const id = ['ge-105', 'ge-81'].find((x) => batteryState(env, x).sr)!;
    expect(batteryState(env, id).sr).toBeDefined();
    expect(obaStep(env, id)).toBe('done');
    expect(b.engine.legalActions(b.s, 'ge').some((a) => a.type.startsWith('asl.oba.') && a['battery'] === id)).toBe(false);
  });
  it('oba-sr-options: the options are offered and hold the side until one is taken', () => {
    const b = build('oba-sr-options');
    const env = b.engine.env(b.s);
    const id = ['ge-105', 'ge-81'].find((x) => obaStep(env, x) === 'options')!;
    expect(pendingObaChoices(env, 'ge').map((x) => x.id)).toEqual([id]);
    const offered = new Set(b.engine.legalActions(b.s, 'ge').filter((a) => a['battery'] === id).map((a) => a.type));
    expect(offered.has('asl.oba.cancel')).toBe(true);
    expect(offered.has('endPhase')).toBe(false);
  });
  it('oba-convert-ready: Convert is offered; the FFE:1 stands with its Blast Area, and play goes on to the next Player Turn', () => {
    const b = build('oba-convert-ready');
    const check = turnBoundaryCheck('oba-convert-ready');
    const env = b.engine.env(b.s);
    const id = ['ge-105', 'ge-81'].find((x) => obaStep(env, x) === 'options')!;
    expect(convertIllegal(env, 'ge', id)).toBeNull();
    const ev = act(b, { type: 'asl.oba.convert', battery: id, mission: 'he' });
    // The FFE:1 lands and is resolved at once (C1.5): a FFE:2 stands with its Blast Area.
    if (ev.some((e) => e.type === 'asl.oba.ffe')) expect(batteryState(b.engine.env(b.s), id).ffe).toMatchObject({ stage: 2, type: 'he' });
    const turn = b.s.turn;
    until(b, 'PFPh', turn + 1, 'ge', check);
    // The German units move and fire as usual once the next Player Turn begins.
    expect(Object.values(b.s.pieces).filter((p) => p.side === 'ge' && p.tags['obaUsed'] !== undefined)).toEqual([]);
  });
  it('oba-ffe2-waiting: the FFE:2 holds the German attacks until it is resolved, with or without Contact; then FFE:C into the next turn', () => {
    const b = build('oba-ffe2-waiting');
    const check = turnBoundaryCheck('oba-ffe2-waiting');
    expect(['PFPh', 'DFPh']).toContain(b.s.phase);
    const waiting = ffesAwaitingContact(b.engine.env(b.s), 'ge');
    expect(waiting).toHaveLength(1);
    const id = waiting[0]!.id;
    expect(batteryState(b.engine.env(b.s), id).ffe).toMatchObject({ stage: 2 });
    const offered = new Set(b.engine.legalActions(b.s, 'ge').map((a) => a.type));
    expect(offered.has('asl.oba.ffeNow')).toBe(true);
    const ev = act(b, { type: 'asl.oba.ffeNow', battery: id });
    expect(ev.filter((e) => e.type === 'asl.oba.ffeFire')).toHaveLength(1);
    expect(batteryState(b.engine.env(b.s), id).ffe).toMatchObject({ stage: 'C' });
    expect(ffesAwaitingContact(b.engine.env(b.s), 'ge')).toEqual([]);
    until(b, 'RPh', b.s.turn + 1, 'ge', check);
  });
  it('oba-ffe-enter: the Russian MPh or APh with the German FFE:2 on the map, its Blast Area on board', () => {
    const b = build('oba-ffe-enter');
    expect(['MPh', 'APh']).toContain(b.s.phase);
    expect(b.s.attacker).toBe('ru');
    const env = b.engine.env(b.s);
    const ffe = ['ge-105', 'ge-81'].map((x) => batteryState(env, x).ffe).find(Boolean)!;
    expect(ffe.stage).toBe(2);
    expect(blastArea(env, ffe.at).length).toBeGreaterThan(0);
  });
  it('played on: the Observer is spent for the phase and the next MPh, then moves and fires in the next Player Turns, no tag left', () => {
    const b = build('oba-call');
    const check = turnBoundaryCheck('oba-call');
    const l92 = unit(b.s, 'ge', 'ge.L92');
    act(b, { type: 'asl.oba.contact', battery: 'ge-105' });
    expect(typeof b.s.pieces[l92]!.tags['obaUsed']).toBe('string');
    until(b, 'MPh', 1, 'ge', check);
    expect(b.engine.env(b.s).query('move.cannotStart', { units: [l92], doubleTime: false, assault: false }, null)).toBeTruthy();
    until(b, 'PFPh', 2, 'ge', check);
    expect(b.s.pieces[l92]!.tags['obaUsed']).toBeUndefined();
    expect(b.engine.env(b.s).query('unit.actionIllegal', { unit: l92 }, null)).toBeNull();
    until(b, 'MPh', 2, 'ge', check);
    expect(b.engine.env(b.s).query('move.cannotStart', { units: [l92], doubleTime: false, assault: false }, null)).toBeNull();
    until(b, 'RPh', 3, 'ge', check);
  });
});

describe('TB27: the Fire Missions (C1.7-C1.733)', () => {
  it('the Pre-Registered hex is recorded before either side sets up, and neither the Russians nor a spectator see which', () => {
    const view = (hex: string) => {
      const g = newGame(SC, 'prereg-twin');
      const d = g.engine.currentDecision(g.state)!;
      expect(d.kind).toBe(OBA_PREREG_DECISION);
      expect(d.owner).toBe('ge');
      const t = g.engine.submit(g.state, { type: 'asl.oba.preRegister', hexes: { 'ge-81': [hex] }, side: 'ge', decisionId: d.id } as Action);
      // Then the setups, the Russians' first.
      expect(g.engine.currentDecision(t.state)).toMatchObject({ kind: 'setup', owner: 'ru' });
      return { g, t };
    };
    const a = view('uI4');
    const b = view('uP3');
    for (const viewer of ['ru', null]) {
      const sa = JSON.stringify(a.g.engine.redactTransition(viewer, (x) => redactState(a.g.engine, x, viewer), a.g.state, a.t.events).map((e) => ({ type: e.type, payload: e.payload })));
      const sb = JSON.stringify(b.g.engine.redactTransition(viewer, (x) => redactState(b.g.engine, x, viewer), b.g.state, b.t.events).map((e) => ({ type: e.type, payload: e.payload })));
      expect(sa.replace(/"seq":\d+/g, '')).toEqual(sb.replace(/"seq":\d+/g, ''));
      expect(sa).not.toContain('uI4');
      expect(JSON.stringify(redactState(a.g.engine, a.t.state, viewer))).not.toContain('uI4');
    }
    expect(batteryState(a.g.engine.env(a.t.state), 'ge-81').preReg).toEqual({ hexes: ['uI4'] });
  });
  it('oba-prereg: the hex recorded and the Observer fixed; with Access the 81mm battery may put a FFE:1 straight onto it, shown to the Russians; played into the next Player Turn', () => {
    const b0 = build('oba-prereg');
    expect(batteryState(b0.engine.env(b0.s), 'ge-81').preReg).toMatchObject({ hexes: ['uG2'], fixed: true });
    const seen = (x: Bed, viewer: string | null) => (redactState(x.engine, x.s, viewer).ext['asl.oba'] as { batteries: Record<string, { preReg?: unknown }> }).batteries['ge-81']!.preReg;
    for (const viewer of ['ru', null]) expect(seen(b0, viewer)).toEqual({ hexes: [] });
    // The first seed whose Field Phone call gives Contact and Access.
    let b: Bed | null = null;
    for (let i = 0; !b && i < 30; i++) {
      const x = build('oba-prereg', `prereg${i}`);
      act(x, { type: 'asl.oba.contact', battery: 'ge-81' });
      const st = batteryState(x.engine.env(x.s), 'ge-81');
      if (st.contact && st.access) b = x;
    }
    const check = turnBoundaryCheck('oba-prereg');
    const direct = b!.engine.legalActions(b!.s, 'ge').filter((a) => a.type === 'asl.oba.ar' && a['direct']);
    expect([...new Set(direct.map((a) => a['hex']))]).toEqual(['uG2']);
    // The 8-1 sees G2 from the E7 woods, so the AR stays and the FFE:1 goes straight onto it.
    const ev = act(b!, { type: 'asl.oba.ar', battery: 'ge-81', hex: 'uG2', direct: 'he' });
    expect(ev.find((e) => e.type === 'asl.oba.ffe')?.payload).toMatchObject({ from: 'direct', type: 'he' });
    expect(seen(b!, 'ru')).toEqual({ hexes: ['uG2'], revealed: ['uG2'] });
    until(b!, 'PFPh', b!.s.turn + 1, 'ge', check);
  });
  it('oba-wp: the 105mm battery\'s WP Concentration resolved, played into the next Player Turn', () => {
    const b = build('oba-wp');
    const check = turnBoundaryCheck('oba-wp');
    expect(batteryState(b.engine.env(b.s), 'ge-105').ffe).toMatchObject({ type: 'wp', stage: 2 });
    until(b, 'PFPh', b.s.turn + 1, 'ge', check);
  });
  it('oba-prereg-access: the wheel\'s direct FFE:1 on the Pre-Registered hex is offered, for each Fire Mission the battery has', () => {
    const b = build('oba-prereg-access');
    const st = batteryState(b.engine.env(b.s), 'ge-81');
    expect(st.contact && st.access).toBe(true);
    const direct = b.engine.legalActions(b.s, 'ge').filter((a) => a.type === 'asl.oba.ar' && a['battery'] === 'ge-81' && a['direct']);
    expect([...new Set(direct.map((a) => a['hex']))]).toEqual(['uG2']);
    expect(direct.map((a) => a['direct'])).toContain('he');
    const ev = act(b, { type: 'asl.oba.ar', battery: 'ge-81', hex: 'uG2', direct: 'he' });
    expect(ev.find((e) => e.type === 'asl.oba.ffe')?.payload).toMatchObject({ from: 'direct', type: 'he' });
  });
  it('oba-harass: a 19-hex FFE, played into the next Player Turn', () => {
    const b = build('oba-harass');
    const check = turnBoundaryCheck('oba-harass');
    const env = b.engine.env(b.s);
    const id = ['ge-105', 'ge-81'].find((x) => batteryState(env, x).ffe)!;
    const ffe = batteryState(env, id).ffe!;
    expect(ffe).toMatchObject({ type: 'harass', stage: 2 });
    expect(blastArea(env, ffe.at, 'harass').length).toBeGreaterThan(7);
    until(b, 'PFPh', b.s.turn + 1, 'ge', check);
  });
  it('oba-smoke: SMOKE counters in the Blast Area, dispersing into the next Player Turn', () => {
    const b = build('oba-smoke');
    const check = turnBoundaryCheck('oba-smoke');
    const env = b.engine.env(b.s);
    const id = ['ge-105', 'ge-81'].find((x) => batteryState(env, x).ffe)!;
    const ffe = batteryState(env, id).ffe!;
    expect(ffe).toMatchObject({ type: 'smoke', stage: 2 });
    const area = blastArea(env, ffe.at, 'smoke');
    const smoked = area.filter((h) => smoke58Counters(b.s.hexMarkers[h]).some((c) => c.side === 'ge'));
    expect(smoked.length).toBeGreaterThan(0);
    expect(statics(env).map.hex(smoked[0]!)).toBeDefined();
    until(b, 'PFPh', b.s.turn + 1, 'ge', check);
  });
});
