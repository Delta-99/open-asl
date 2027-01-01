import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { CZ5_DEF_ID, czAt, czStandingChoice, shotOutlook, hasLos, nearestSpine, isOrchardRoad, isWoodsRoad, redactState, statics } from '@asl/rules';
import { ASL_TESTBED_CONCEALMENT_VEHICLES_SCENARIO, FixtureBuilder, fixtureActions, fixturesFor, hexesWhere, newGame, t17Setup } from '../src';
import { slow } from '../../../testing/slow';
import { turnBoundaryCheck } from './randomPlayChecks';

/*
 * TB17 Full ASL Test Bed: Concealed vehicles and Guns (ASLRB A12.2, A12.11, A12.121 vehicle row, A12.3, A12.34) and its
 * fixtures, built as the app builds them, on board u.
 */
const SC = ASL_TESTBED_CONCEALMENT_VEHICLES_SCENARIO;
type Bed = { engine: Engine; s: GameState };
const build = (id: string): Bed => {
  const g = newGame(SC, 'fixture-test');
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};
const unit = (s: GameState, side: string, def: string, n = 1) => Object.values(s.pieces).filter((p) => p.side === side && p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
function act(b: Bed, a: Record<string, unknown>): LoggedEvent[] {
  const d = b.engine.currentDecision(b.s)!;
  const full = { side: d.owner, decisionId: d.id, ...a } as Action;
  const why = b.engine.validate(b.s, full);
  if (why) throw new Error(`${a['type']}: ${why}`);
  const t = b.engine.submit(b.s, full);
  b.s = t.state;
  return t.events as LoggedEvent[];
}
/** Answer every window open now with its standing answer. */
function windows(b: Bed) {
  for (let d = b.engine.currentDecision(b.s); d?.kind === 'asl.cz.window'; d = b.engine.currentDecision(b.s)) act(b, { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback });
}
const lost = (events: LoggedEvent[]) => events.filter((e) => e.type === 'sk4.concealment.lost').map((e) => (e.payload as { reason: string }).reason);
const concealed = (s: GameState, id: string) => s.pieces[id]?.tags['concealed'] === true;
const geSees = (b: Bed, loc: string) => Object.values(redactState(b.engine, b.s, 'ge').pieces).filter((p) => p.side === 'ru' && p.loc.kind === 'hex' && (p.loc as { hex: string }).hex === loc);

describe('TB17: the test bed', () => {
  it('TB15 with a T-34, a second Russian Gun, a PzKpfw IVF2 and a German Gun; one squad-equivalent HIP in Concealment Terrain; woods-road and orchard-road hexes in the setup areas', () => {
    const units = (side: string) => SC.forces.filter((f) => f.side === side).flatMap((f) => f.units.flatMap((u) => [u.def, ...(u.withSw ?? [])]));
    expect(units('ru')).toEqual(expect.arrayContaining(['ru.T34M41', 'ru.AT45L', 'ru.AT45L']));
    expect(units('ru').filter((d) => d === 'ru.AT45L')).toHaveLength(2);
    expect(units('ge')).toEqual(expect.arrayContaining(['ge.pzivf2', 'ge.psw2341', 'ge.AT50L']));
    expect(SC.forces.filter((f) => f.side === 'ru').reduce((n, f) => n + (f.concealment ?? 0), 0)).toBe(8);
    const hip = SC.ssr.find((r) => r.module === 'hidden-units')!;
    expect(hip.params).toEqual({ side: 'ru', quota: 1, rule: 'SSR 1' });
    const g = newGame(SC, 'bed');
    const env = g.engine.env(g.state);
    const ru = new Set(hexesWhere('u', { rows: ['C', 'P'] }));
    const ge = new Set(hexesWhere('u', { rows: ['S', 'GG'] }));
    const all = hexesWhere('u', {});
    expect(all.filter((h) => isWoodsRoad(env, h)).every((h) => ge.has(h))).toBe(true);
    expect(all.filter((h) => isOrchardRoad(env, h) && ru.has(h))).toEqual(['uJ5', 'uJ6', 'uJ7', 'uJ8', 'uK8', 'uM6', 'uN5', 'uO5', 'uP4']);
    expect(fixturesFor(SC.id).map((f) => f.id)).toEqual(['cz58-setup', 'cz58-move', 'cz58-dummy', 'cz58-fire', 'hip-vehicle-entry', 'hip-gun-open', 'hip-acts', 'street-hidden', 'cz58-force', 'cz58-hinder', 'hip-rout']);
  });
});

describe('TB17 fixtures', () => {
  it('cz58-move: the German seat sees one 5/8" "?" with the T-34\'s VCA in L10; starting it in the 12-hex Good Order LOS costs the "?" (Case B)', () => { 
    const b = build('cz58-move');
    const t34 = unit(b.s, 'ru', 'ru.T34M41');
    expect(concealed(b.s, t34)).toBe(true);
    const seen = geSees(b, 'uL10');
    expect(seen).toHaveLength(1);
    expect(seen[0]!.tags).toMatchObject({ big: true, czCa: 4 });
    const ev = act(b, { type: 'vmove.start', vehicle: t34 });
    expect(lost(ev)).toEqual(['moved']);
    expect(czAt(b.engine.env(b.s), 'uL10', 'ru')).toHaveLength(0);
  }, slow(60_000));

  it('cz58-dummy: a 5/8" Dummy stack reads as a concealed vehicle would; it moves as the T-34 M41 its side has in play (A12.11)', () => { 
    const b = build('cz58-dummy');
    const seen = geSees(b, 'uN4');
    expect(seen).toHaveLength(1);
    // Faced toward O4 (the fixture's Covered Arc).
    const map = statics(b.engine.env(b.s)).map;
    expect(seen[0]!.tags).toMatchObject({ big: true, czCa: nearestSpine(map.hex('uN4')!.cube, 0, map.hex('uO4')!.cube), counters: 2 });
    const cz = czAt(b.engine.env(b.s), 'uN4', 'ru');
    expect(cz.every((p) => p.defId === CZ5_DEF_ID)).toBe(true);
    act(b, { type: 'cz.movesAs', units: cz.map((p) => p.id), as: 'ru.T34M41' });
    const ms = b.s.ext['sk1.move'] as { czAs: string; allowance: Record<string, number> };
    expect(ms.czAs).toBe('ru.T34M41');
    expect(Object.values(ms.allowance)).toEqual([statics(b.engine.env(b.s)).counters['ru.T34M41']!['mp' as never]]);
    // The German seat reads a moving vehicle's MP spent, never the type nor the MP left (A12.16).
    const geMove = redactState(b.engine, b.s, 'ge').ext['sk1.move'] as Record<string, unknown>;
    expect(geMove['allowance']).toEqual({});
    expect(JSON.stringify(geMove)).not.toMatch(/czAs|T34/);
  }, slow(60_000));

  it('cz58-force: the hidden T-34 on the P4 orchard-road and the hidden Gun in O6 stay hidden from the Germans in the open; the window opens to the German "?" stacks, and unmasking forces both out', () => {
    const b = build('cz58-force');
    const t34 = unit(b.s, 'ru', 'ru.T34M41');
    const gun = unit(b.s, 'ru', 'ru.AT45L', 2);
    expect(b.s.pieces[t34]!.tags['hip']).toBe(true);
    expect(b.s.pieces[gun]!.tags['hip']).toBe(true);
    const d = b.engine.currentDecision(b.s)!;
    expect(d).toMatchObject({ kind: 'asl.cz.window', owner: 'ge', data: { window: 'forceOut', stacks: ['uT3', 'uV10'] } });
    // Asked at the start of the first RPh (A12.34), both setups done: the German "?" stacks it asks about stand on the map,
    // so a standing order of "Unmask to force out" finds them (no setup is held back beneath the window).
    expect(b.s.phase).toBe('RPh');
    expect(b.s.decisions.map((x) => x.kind)).not.toContain('setup');
    expect(czAt(b.engine.env(b.s), 'uT3', 'ge').length).toBeGreaterThan(0);
    expect(czStandingChoice(d, { mode: 'auto', orders: {} }, (loc) => czAt(b.engine.env(b.s), loc, 'ge').map((p) => p.id))).toEqual({ yes: true });
    // The German seat's view of the window names nothing hidden.
    const json = JSON.stringify(redactState(b.engine, b.s, 'ge'));
    expect(json).not.toContain(`"${t34}"`);
    expect(json).not.toContain(`"${gun}"`);
    const ev = act(b, { type: 'cz.window', choice: { yes: true } });
    // The Russians' own window as watchers follows (their hiding places see the German "?"): declined.
    for (let w = b.engine.currentDecision(b.s); w?.kind === 'asl.cz.window' && w.owner === 'ru'; w = b.engine.currentDecision(b.s)) ev.push(...act(b, { type: 'cz.window', choice: { yes: false } }));
    expect(ev.filter((e) => e.type === 'asl.cz.shown').map((e) => (e.payload as { reason: string }).reason)).toContain('forceOut');
    // The T-34 is out on the road in Open Ground to a LOS along it (A12.2); the Gun beneath a "?" (A12.34).
    expect(b.s.pieces[t34]!.tags['hip']).toBeUndefined();
    expect(concealed(b.s, t34)).toBe(false);
    expect(b.s.pieces[gun]!.tags['hip']).toBeUndefined();
  }, slow(60_000));

  it('cz58-dummy and cz58-fire reach their flows: the concealed PzKpfw sees N4, the Known 4-6-7 sees O5 but not N4 or O4, the PzKpfw in S4 sees K7; the stack entering O4 draws a Defensive First Fire preview with its Case J, and entering a hex the 4-6-7 sees removes it', () => {
    const b = build('cz58-dummy');
    const env = b.engine.env(b.s);
    const pz = unit(b.s, 'ge', 'ge.pzivf2');
    expect(b.s.pieces[pz]!.loc).toMatchObject({ hex: 'uT4' });
    expect(concealed(b.s, pz)).toBe(true);
    expect([hasLos(env, 'uT4', 'uN4'), hasLos(env, 'uT4', 'uO4'), hasLos(env, 'uS2', 'uO5'), hasLos(env, 'uS2', 'uN4'), hasLos(env, 'uS2', 'uO4')]).toEqual([true, true, true, false, false]);
    const fire = build('cz58-fire');
    expect(hasLos(fire.engine.env(fire.s), 'uS4', 'uK7')).toBe(true);
    const cz = czAt(env, 'uN4', 'ru');
    act(b, { type: 'cz.movesAs', units: cz.map((p) => p.id), as: 'ru.T34M41' });
    // Moving as the T-34 starts it (1 MP spent in N4): the concealed PzKpfw's LOS costs nothing, and its DFF chance opens.
    if (b.engine.currentDecision(b.s)?.owner === 'ru') act(b, { type: 'vmove.start', vehicle: cz[0]!.id });
    expect(czAt(b.engine.env(b.s), 'uN4', 'ru')).toHaveLength(2);
    expect(b.engine.currentDecision(b.s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    // The concealed PzKpfw's chance at the start; then into O4, which it sees and the 4-6-7 does not: the DFF preview at the
    // moving stand-in reads Case J; then into O5, in the 4-6-7's LOS: the stack is removed (Case B).
    const pass = () => {
      while (b.engine.currentDecision(b.s)?.owner === 'ge') act(b, { type: 'defPass' });
    };
    pass();
    act(b, { type: 'move.step', to: 'uO4' });
    // A window the step opened (the Russian "?" now sees the German one) is answered by its standing order.
    windows(b);
    expect(czAt(b.engine.env(b.s), 'uO4', 'ru')).toHaveLength(2);
    expect(b.engine.currentDecision(b.s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const moving = (b.s.ext['sk1.move'] as { units: string[] }).units;
    const o = shotOutlook(b.engine.env(b.s), { weapon: pz, target: 'uO4', targetType: 'VTT' }, 'first', 'ge', moving);
    expect(o.concealedTarget).toBe(true);
    expect(o.parts.join(' ')).toMatch(/mov|Motion/i);
    pass();
    const env2 = b.engine.env(b.s);
    const seen = b.engine.legalActions(b.s, 'ru').filter((a) => a.type === 'move.step').map((a) => String(a['to'])).find((h) => hasLos(env2, 'uS2', h));
    expect(seen).toBeDefined();
    const ev = act(b, { type: 'move.step', to: seen });
    for (let w = b.engine.currentDecision(b.s); w?.kind === 'asl.cz.window'; w = b.engine.currentDecision(b.s)) ev.push(...act(b, { type: 'cz.window', choice: (w.data as { fallback: unknown }).fallback }));
    expect(ev.filter((e) => e.type === 'asl.cz.dummyRemoved').map((e) => (e.payload as { reason: string }).reason)).toEqual(['vehicleMoved']);
    expect(Object.values(b.s.pieces).filter((p) => p.side === 'ru' && p.defId === CZ5_DEF_ID && p.loc.kind === 'hex')).toEqual([]);
  }, slow(120_000));

  it('cz58-hinder: the German 4-6-7 may fire at the Known 4-4-7 through the 5/8" Dummy stack; an attack it decides removes the stack, one it does not leaves it untold (D9.4, A12.11)', () => {
    const b = build('cz58-hinder');
    expect(b.s.phase).toBe('PFPh');
    const ge = unit(b.s, 'ge', 'ge.467', 1);
    const ru = unit(b.s, 'ru', 'ru.447', 1);
    expect(czAt(b.engine.env(b.s), 'uP3', 'ru')).toHaveLength(2);
    const ev = act(b, { type: 'fire', decl: { units: [ge], sw: [], target: 'uN3' } });
    // Here the 4 FP at +5 (TEM, Hindrance) can have no result even before the +1: no DR is made (A14.1), and the attack still
    // never tells of the Dummy stack.
    const attack = ev.find((e) => e.type === 'sk1.fire.attack' || e.type === 'sk1.fire.noDr')!.payload as { explain: { id: string }[] };
    const removed = ev.filter((e) => e.type === 'asl.cz.dummyRemoved').map((e) => (e.payload as { reason: string }).reason);
    // Either the +1 decided the result (the Dummy stack removed, the attack resolved without it) or it is never told.
    expect(removed.length ? removed : ['untold']).toEqual(removed.length ? ['hindrance'] : ['untold']);
    expect(attack.explain.some((x) => x.id === 'asl.cz.afvHindrance')).toBe(false);
    void ru;
  }, slow(60_000));

  it('cz58-fire: the concealed crew and Gun share a 5/8" "?" beside a Known 4-4-7; the German seat sees the squad and one 5/8" stand-in', () => { 
    const b = build('cz58-fire');
    const crew = unit(b.s, 'ru', 'ru.228c');
    expect(concealed(b.s, crew)).toBe(true);
    const seen = geSees(b, 'uK7');
    expect(seen.map((p) => p.defId).sort()).toEqual(['?', 'ru.447'].sort());
  }, slow(60_000));

  it('hip-gun-open: out of Concealment Terrain the hidden Gun goes beneath a 5/8" "?" as the 4-6-7 gains a LOS at 17 hexes (A12.34)', () => { 
    const b = build('hip-gun-open');
    const g = unit(b.s, 'ru', 'ru.AT45L', 2);
    expect(b.s.pieces[g]!.tags['hip']).toBe(true);
    const ge = unit(b.s, 'ge', 'ge.467', 1);
    expect(statics(b.engine.env(b.s)).map.distance('uV1', 'uE3')).toBe(17);
    act(b, { type: 'move.start', units: [ge] });
    act(b, { type: 'move.step', to: 'uV1' });
    windows(b);
    expect(b.s.pieces[g]!.tags['hip']).toBeUndefined();
    expect(concealed(b.s, g)).toBe(true);
    expect(czAt(b.engine.env(b.s), 'uE3', 'ru').map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
  }, slow(60_000));

  it('hip-acts: the hidden 4-5-8 fires its MMG at 18 hexes beneath a "?" and keeps it (A12.31, A12.14)', () => { 
    const b = build('hip-acts');
    const sq = unit(b.s, 'ru', 'ru.458', 1);
    const mmg = unit(b.s, 'ru', 'ru.MMG', 1);
    const l91 = unit(b.s, 'ru', 'ru.L91', 1);
    act(b, { type: 'fire', decl: { units: [], sw: [mmg], target: 'uAA10', directors: [l91] } });
    // The 4-6-7 gained a "?" at the end of the German Player Turn: an attack on it may open the Russians' Strip window.
    windows(b);
    expect(b.s.pieces[sq]!.tags['hip']).toBeUndefined();
    expect(concealed(b.s, sq)).toBe(true);
  }, slow(60_000));

  it('hip-vehicle-entry and street-hidden: the hidden squads are still hidden from the German seat as the PzKpfw IVF2 drives up', () => { 
    for (const [id, hex] of [['hip-vehicle-entry', 'uP4'], ['street-hidden', 'uM7']] as const) {
      const b = build(id);
      expect(geSees(b, hex), id).toEqual([]);
    }
  }, slow(60_000));
});

describe('hip-vehicle-entry: the PzKpfw IVF2 enters the hidden squad\'s orchard Location (A12.41, A12.3)', () => {
  it('the PAATC window opens; taken and passed the squad stays hidden from the German, failed it is pinned and revealed; the tank is in P4 either way', () => {
    const b = build('hip-vehicle-entry');
    const pz = unit(b.s, 'ge', 'ge.pzivf2', 1);
    const sq = unit(b.s, 'ru', 'ru.458', 2);
    act(b, { type: 'move.step', to: 'uP4' });
    const w = b.engine.currentDecision(b.s)!;
    expect(w.data).toMatchObject({ window: 'paatc', loc: 'uP4', units: [sq] });
    // The German seat sees only that a window is open at P4.
    expect(redactState(b.engine, b.s, 'ge').decisions.at(-1)!.data).toEqual({ window: 'paatc', loc: 'uP4' });
    const events = act(b, { type: 'cz.window', choice: { yes: false } });
    const paatc = events.find((e) => e.type === 'asl.cz.paatc')!.payload as { passed: boolean };
    expect(b.s.pieces[pz]!.loc).toMatchObject({ hex: 'uP4' });
    if (paatc.passed) {
      expect(b.s.pieces[sq]!.tags['hip']).toBe(true);
      expect(geSees(b, 'uP4')).toEqual([]);
    } else {
      expect(b.s.pieces[sq]!.tags['hip']).toBeUndefined();
      expect(b.s.pieces[sq]!.tags['pinned']).toBe(true);
    }
  }, slow(60_000));
});

describe('a 5/8" Dummy stack driving across turns (T17; A12.11)', () => {
  it('it drives as a T-34 out of every Good Order LOS, keeps its claim and "?" into the next Player Turn with no record left, and drives again', () => {
    const g = newGame(SC, 'cz58-turns');
    const f = new FixtureBuilder(g.engine, g.state);
    const check = turnBoundaryCheck('cz58-dummy-turns');
    t17Setup(f, { dummies58: { uN4: { n: 2, claim: 'vehicle', ca: 3 } } });
    f.until('MPh', { turn: 1, attacker: 'ru' });
    const ids = czAt(f.engine.env(f.state), 'uN4', 'ru').map((p) => p.id);
    f.act({ type: 'cz.movesAs', units: ids, as: 'ru.T34M41' });
    f.settle('ru');
    // One step ahead, as the engine offers it, then stop and end.
    const step = f.engine.legalActions(f.state, 'ru').find((a) => a.type === 'move.step');
    if (step) {
      f.act({ type: 'move.step', to: step['to'] });
      f.settle('ru');
    }
    if (f.engine.legalActions(f.state, 'ru').some((a) => a.type === 'vmove.stop')) f.act({ type: 'vmove.stop' });
    f.settle('ru');
    if (f.engine.legalActions(f.state, 'ru').some((a) => a.type === 'vmove.end')) f.act({ type: 'vmove.end' });
    f.settle('ru');
    const removed = (f.events as LoggedEvent[]).filter((e) => e.type === 'asl.cz.dummyRemoved').map((e) => (e.payload as { reason: string }).reason);
    const at = ids.map((id) => f.state.pieces[id]).find((p) => p?.loc.kind === 'hex')?.loc as { hex: string } | undefined;
    // Either it drove out of every Good Order LOS (kept), or a German saw it spend MP and it was removed as the T-34 would lose its "?".
    if (!at) {
      expect(removed).toEqual(['vehicleMoved']);
      return;
    }
    expect(f.state.ext['sk1.move']).toBeUndefined();
    // The German Turn 2, then the Russian Turn 2: every turn boundary checked for tags and records.
    // (An RPh with nothing to rally passes with no decision: the check runs at the first phase that asks one, the PFPh.)
    for (const [phase, turn, attacker] of [['PFPh', 2, 'ge'], ['PFPh', 2, 'ru'], ['MPh', 2, 'ru']] as const) {
      f.until(phase, { turn, attacker });
      check({ ...f.state, phase: 'RPh' });
    }
    const here = czAt(f.engine.env(f.state), at.hex, 'ru');
    expect(here.length).toBeGreaterThan(0);
    expect(here.every((p) => p.tags['czClaim'] === 'vehicle')).toBe(true);
    expect(f.state.decisions.some((d) => d.kind === 'asl.cz.window')).toBe(false);
    expect(f.engine.validate(f.state, { type: 'cz.movesAs', units: here.map((p) => p.id), as: 'ru.T34M41', side: 'ru', decisionId: f.decision.id } as Action)).toBeNull();
  }, slow(240_000));
});

describe('the vehicle row across turns (T17)', () => {
  it('a concealed T-34 keeps its "?" out of LOS, loses it firing at 12 hexes (Case B), moves and fires next turn, and regains a 5/8" "?" out of every LOS (Case J); its status hidden again', () => { 
    const g = newGame(SC, 'turns');
    const f = new FixtureBuilder(g.engine, g.state);
    // The 4-6-7 waits in a German hex beside X5 that does not see L10; the rest of the Germans on GG (none sees L10).
    const env0 = g.engine.env(g.state);
    const map = statics(env0).map;
    const wait = map.neighbors('uX5').filter((h) => /^u[S-Z]|^uA[A-Z]|^uBB|^uCC/.test(h)).find((h) => !hasLos(env0, h, 'uL10') && map.hex(h));
    expect(wait).toBeDefined();
    // Hull and turret toward X5, so its bow MG may fire there without a turn.
    const spine = nearestSpine(map.hex('uL10')!.cube, 0, map.hex('uX5')!.cube) ?? 0;
    t17Setup(f, { ru: { 'ru.T34M41#1': 'uL10' }, concealed: ['ru.T34M41#1'], ge: { 'ge.467#1': wait! }, vca: { 'ru.T34M41#1': spine } });
    const t34 = f.unit('ru', 'ru.T34M41');
    const sq = f.unit('ge', 'ge.467', 1);
    f.until('MPh', { turn: 1, attacker: 'ru' });
    // Out of every Good Order LOS: a start and a stop keep the "?" (Case F).
    f.act({ type: 'vmove.start', vehicle: t34 });
    f.settle('ru');
    if (f.engine.legalActions(f.state, 'ru').some((a) => a.type === 'vmove.stop')) f.act({ type: 'vmove.stop' });
    f.settle('ru');
    if (f.engine.legalActions(f.state, 'ru').some((a) => a.type === 'vmove.end')) f.act({ type: 'vmove.end' });
    f.settle('ru');
    expect(concealed(f.state, t34)).toBe(true);
    // German Turn 2: the 4-6-7 steps into X5, 12 hexes off with a LOS: the woods keep the "?" against a LOS alone.
    f.until('MPh', { turn: 2, attacker: 'ge' });
    f.move([sq], ['uX5']);
    expect(concealed(f.state, t34)).toBe(true);
    f.until('DFPh', { turn: 2, attacker: 'ge' });
    // The T-34 fires its MG at it in the DFPh: Case B, the "?" lost at 12 hexes.
    const mg = Object.values(f.state.pieces).find((p) => p.loc.kind === 'held' && (p.loc as { by: string }).by === t34)!.id;
    const n0 = f.events.length;
    f.act({ type: 'fire', decl: { units: [], sw: [mg], target: 'uX5' } });
    // The 4-6-7 is itself beneath a "?" (gained at the end of the German Turn 1): the Germans unmask it momentarily to strip
    // the T-34's "?" (A12.14), as their standing order does.
    f.settle('ru');
    expect(lost(f.events.slice(n0) as LoggedEvent[])).toEqual(['fire']);
    expect(concealed(f.state, t34)).toBe(false);
    // Its status is the German's to see now.
    expect(Object.values(redactState(f.engine, f.state, 'ge').pieces).some((p) => p.id === t34)).toBe(true);
    // Russian Turn 2: it starts and stops again, and fires in the AFPh, as any vehicle.
    f.until('MPh', { turn: 2, attacker: 'ru' });
    expect(f.engine.validate(f.state, { type: 'vmove.start', vehicle: t34, side: 'ru', decisionId: f.decision.id } as Action)).toBeNull();
    // German Turn 3: the 4-6-7 (if it can) steps back out of the LOS; at the end of the Russian Turn 3 the T-34 is out of
    // every unbroken German LOS in the woods: Case J, a 5/8" "?" again.
    f.until('MPh', { turn: 3, attacker: 'ge' });
    if (f.state.pieces[sq]?.loc.kind === 'hex' && f.state.pieces[sq]!.tags['broken'] !== true && f.engine.validate(f.state, { type: 'move.start', units: [sq], side: 'ge', decisionId: f.decision.id } as Action) === null) f.move([sq], [wait!]);
    f.until('RPh', { turn: 4, attacker: 'ge' });
    const env = f.engine.env(f.state);
    const seers = Object.values(f.state.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.tags['broken'] !== true && hasLos(env, (p.loc as { hex: string }).hex, 'uL10'));
    expect(seers).toEqual([]);
    expect(concealed(f.state, t34)).toBe(true);
    expect(czAt(env, 'uL10', 'ru').map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
    expect(Object.values(redactState(f.engine, f.state, 'ge').pieces).some((p) => p.id === t34)).toBe(false);
    // No window or decision about the "?" survives into the new Player Turn.
    expect(f.state.decisions.some((d) => d.kind === 'asl.cz.window')).toBe(false);
  }, slow(240_000));
});

describe('hip-rout: a broken German beside the hidden squad in the RtPh (A10.533, A12.32; Q&A to A10.5 & A12.3)', () => {
  /** The hidden 4-5-8 in P4 and the German 4-6-7 in Q5. */
  const who = (b: Bed) => ({
    sq: Object.values(b.s.pieces).find((p) => p.tags['hip'] === true && p.defId === 'ru.458')!.id,
    g: Object.values(b.s.pieces).find((p) => p.defId === 'ge.467' && p.loc.kind === 'hex' && (p.loc as { hex: string }).hex === 'uQ5')!.id,
  });
  it('the Interdict window is open to the Russians as the German rout step begins, after its Voluntary Break; the German seat sees only that it is open', () => {
    const b = build('hip-rout');
    const { sq, g } = who(b);
    const w = b.engine.currentDecision(b.s)!;
    expect([w.owner, w.data]).toMatchObject(['ru', { window: 'interdict', stacks: [], units: [sq] }]);
    expect(redactState(b.engine, b.s, 'ge').decisions.at(-1)!.data).toEqual({ window: 'interdict' });
    expect(geSees(b, 'uP4')).toEqual([]);
    act(b, { type: 'cz.window', choice: { locs: [], units: [] } });
    expect(b.s.pieces[g]!.tags).toMatchObject({ broken: true, dm: true });
  }, slow(60_000));

  it('unmasked at once, the 4-5-8 is Known ADJACENT to the 4-6-7, which must rout; kept hidden until the rout ends, the window opens again where the rout ended in its LOS', () => {
    const now = build('hip-rout');
    const { sq, g } = who(now);
    act(now, { type: 'cz.window', choice: { locs: [], units: [sq] } });
    expect(now.s.pieces[sq]!.tags['hip']).toBeUndefined();
    expect(now.s.pieces[sq]!.tags['concealed']).toBeUndefined();
    expect((now.s.ext['sk1.rout'] as { mustRout: string[] }).mustRout).toContain(g);
    const later = build('hip-rout');
    act(later, { type: 'cz.window', choice: { locs: [], units: [] } });
    expect(later.s.pieces[sq]!.tags['hip']).toBe(true);
    // The German routs; as its rout ends in the LOS of P4 the window opens again (or it ended out of that LOS).
    for (let i = 0; i < 12 && later.engine.currentDecision(later.s)?.kind !== 'asl.cz.window' && later.s.phase === 'RtPh'; i++) {
      const legal = later.engine.legalActions(later.s, 'ge');
      const step = legal.find((a) => a.type === 'rout.stop') ?? legal.find((a) => a.type === 'rout.designate') ?? legal.find((a) => a.type === 'rout.step' && !a['lowCrawl']);
      if (!step) break;
      const { side: _s, decisionId: _d, ...rest } = step;
      void _s, _d;
      act(later, rest);
    }
    const d = later.engine.currentDecision(later.s);
    if (d?.kind === 'asl.cz.window') expect(d.data).toMatchObject({ window: 'interdict', loc: expect.any(String), units: [sq] });
    expect(later.s.pieces[sq]!.tags['hip']).toBe(true);
  }, slow(60_000));
});
