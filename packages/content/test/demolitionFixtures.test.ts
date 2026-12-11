import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, PieceId } from '@asl/engine';
import { aspectHit, dcThrowerChoices, firerLos, isFortified, redactState, setDcDetonations, setDcRecords, statics } from '@asl/rules';
import { ASL_TESTBED_DEMOLITION_SCENARIO, fixtureActions, fixturesFor, newGame } from '../src';
import { slow } from '../../../testing/slow';
import { turnBoundaryCheck } from './randomPlayChecks';

/*
 * T19 Full ASL Test Bed: Demolition (ASLRB A23.6, A23.7) and its fixtures, built as the app builds them, on board u: each
 * position has the adjacency, LOS and levels its flow needs, and offers what the fixture is about; two of them are played on
 * into the next Player Turns (the Thrown DC and the Set DC), every boundary checked for leftover tags.
 */
const SC = ASL_TESTBED_DEMOLITION_SCENARIO;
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
const hexOf = (s: GameState, id: PieceId) => (s.pieces[id]!.loc as { hex: string }).hex;
const dcOf = (s: GameState, holder: PieceId) => Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === holder && p.defId.endsWith('.DC'))!.id;
function act(b: Bed, a: Record<string, unknown>): LoggedEvent[] {
  const d = b.engine.currentDecision(b.s)!;
  const full = { side: d.owner, decisionId: d.id, ...a } as Action;
  const why = b.engine.validate(b.s, full);
  if (why) throw new Error(`${a['type']}: ${why}`);
  const t = b.engine.submit(b.s, full);
  b.s = t.state;
  return t.events as LoggedEvent[];
}
const legal = (b: Bed) => b.engine.legalActions(b.s, b.engine.currentDecision(b.s)!.owner);
const throws = (b: Bed) => legal(b).flatMap((a) => ((a['decl'] as { dcThrow?: string } | undefined)?.dcThrow ? [a['decl'] as { dcThrow: string; target: string; vsVehicle?: string; sw: string[] }] : []));
const passRu = (b: Bed) => {
  while (b.engine.currentDecision(b.s)?.owner === 'ru') act(b, { type: 'defPass' });
};
/** Pass every decision until `phase` of `attacker`'s Player Turn `turn` begins. */
function until(b: Bed, phase: string, turn: number, attacker: string, check?: (s: GameState, e: LoggedEvent[]) => void) {
  for (let i = 0; i < 2000 && !(b.s.phase === phase && b.s.turn === turn && b.s.attacker === attacker); i++) {
    const d = b.engine.currentDecision(b.s)!;
    const options = b.engine.legalActions(b.s, d.owner);
    const pass = ['endPhase', 'defPass', 'defRofDecline', 'move.end', 'cc.arranged', 'cc.announced', 'cc.stay', 'blaze.stay', 'rout.volBreakDone', 'hd.choose', 'escape.done', 'wa.done'].map((t) => options.find((o) => o.type === t)).find(Boolean);
    const a = pass ?? (d.kind === 'asl.cz.window' ? { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback } : options.find((o) => o.type === 'rout.designate' || o.type === 'rout.step') ?? options[0]!);
    const { side: _s, decisionId: _d, ...rest } = a as Action;
    const ev = act(b, rest);
    check?.(b.s, ev);
  }
  expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual([phase, turn, attacker]);
}
/** Walk `units` through `path`, the Russians passing every Defensive First Fire chance until `stopAt` (the hex entered last). */
function walk(b: Bed, units: PieceId[], path: string[]) {
  act(b, { type: 'move.start', units });
  for (const to of path) {
    passRu(b);
    act(b, { type: 'move.step', to });
  }
}

describe('T19: the test bed', () => {
  it('T5\'s forces with a DC for throwers of each size on both sides, the Russians\' Set DC by special rule, EC Moderate; its fixtures', () => {
    const units = (side: string) => SC.forces.filter((f) => f.side === side).flatMap((f) => f.units.flatMap((u) => [u.def, ...(u.withSw ?? [])]));
    expect(units('ge')).toEqual(expect.arrayContaining(['ge.838', 'ge.DC', 'ge.467', 'ge.247h', 'ge.pzivf2', 'ge.psw2341']));
    expect(units('ru')).toEqual(expect.arrayContaining(['ru.447', 'ru.226h', 'ru.L81', 'ru.DC', 'ru.T34M41']));
    expect(SC.forces.flatMap((f) => (f.side === 'ru' ? f.units : [])).filter((u) => u.withSw?.includes('ru.DC')).reduce((a, u) => a + u.count, 0)).toBe(4);
    expect(SC.ssr.find((r) => r.module === 'set-dc')!.params).toEqual({ side: 'ru', count: 2, hidden: true, rule: 'SSR 4' });
    expect(SC.ec).toBe('moderate');
    expect(SC.weather).toBeUndefined();
    expect(fixturesFor(SC.id).map((f) => f.id)).toEqual(['dc-throw', 'dc-throw-dff', 'dc-throw-afv', 'dc-set', 'dc-set-detonate', 'dc-set-hidden']);
  });
});

describe('T19 setup: a hidden Set DC tells the Germans nothing (A23.72, A12.3)', () => {
  /** The Russian setup decision, with `placements` Set first (their Location and detonator varied), then the setup confirmed. */
  const setUp = (placements: (dcs: PieceId[], units: PieceId[]) => { dc: PieceId; loc: string; detonator: PieceId; hidden: true }[]) => {
    const g = newGame(SC, 'fixture-test');
    const b: Bed = { engine: g.engine, s: g.state };
    while (b.engine.currentDecision(b.s)!.kind !== 'setup') {
      const [a] = legal(b);
      const { side: _s, decisionId: _d, ...rest } = a as Action;
      act(b, rest);
    }
    const proposal = legal(b).find((a) => a.type === 'dcSet.place')!['placements'] as { dc: PieceId; detonator: PieceId }[];
    const units = Object.values(b.s.pieces).filter((p) => p.side === 'ru' && p.loc.kind === 'offboard' && p.defId !== 'ru.T34M41').map((p) => p.id).sort();
    const before = b.s;
    const placed = act(b, { type: 'dcSet.place', placements: placements(proposal.map((x) => x.dc), units) });
    const mid = b.s;
    const confirm = legal(b).find((a) => a.type === 'setup.place')!;
    const { side: _s, decisionId: _d, ...rest } = confirm as Action;
    const done = act(b, rest);
    const stream = (from: GameState, ev: LoggedEvent[], v: string | null) => JSON.stringify(b.engine.redactTransition(v, (x) => redactState(b.engine, x, v), from, ev).map((e) => ({ type: e.type, payload: e.payload })));
    return { b, before, placed, mid, done, stream };
  };

  it('the Setting sends the German and a spectator nothing; the setup they see after it is the same wherever it went and whoever detonates it', () => {
    const A = setUp(([d1], u) => [{ dc: d1!, loc: 'uO6', detonator: u[0]!, hidden: true }]);
    const B = setUp(([d1], u) => [{ dc: d1!, loc: 'uO7', detonator: u[3]!, hidden: true }]);
    for (const v of ['ge', null]) {
      expect(A.stream(A.before, A.placed, v), String(v)).toBe('[]');
      expect(A.stream(A.mid, A.done, v), String(v)).toBe(B.stream(B.mid, B.done, v));
    }
    expect(A.stream(A.before, A.placed, 'ru')).not.toBe('[]');
  });
});

describe('T19 fixtures', () => {
  it('dc-throw: two throwers in the Q3 orchard beside the fortified P3, each with its X#; P3 level 1 refused, a level up (A23.6, A23.2)', () => {
    const b = build('dc-throw');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['PFPh', 2, 'ge']);
    const env = b.engine.env(b.s);
    const [g467, g247, g447, r447] = [unit(b.s, 'ge', 'ge.467', 4), unit(b.s, 'ge', 'ge.247h'), unit(b.s, 'ge', 'ge.447', 1), unit(b.s, 'ru', 'ru.447', 3)];
    expect([g467, g247, g447].map((u) => hexOf(b.s, u))).toEqual(['uQ3', 'uQ3', 'uQ3']);
    expect(hexOf(b.s, r447)).toBe('uP3');
    expect(isFortified(env, 'uP3')).toBe(true);
    expect(firerLos(env, 'uQ3', { target: 'uP3' }).clear).toBe(true);
    const choices = dcThrowerChoices(env, 'uP3', 'prep', 'ge');
    expect(choices.filter((c) => !c.why).map((c) => [c.unit, c.x])).toEqual(expect.arrayContaining([[g467, 10], [g247, 10]]));
    expect(dcThrowerChoices(env, 'uP3:1', 'prep', 'ge').every((c) => /higher elevation/.test(c.why ?? ''))).toBe(true);
    expect(throws(b).some((d) => d.dcThrow === g467 && d.target === 'uP3')).toBe(true);
  });

  it('dc-throw-dff: the walk beside P5 offers the 4-4-7\'s Throw in Defensive First Fire; the PSW beside the lone 8-1 offers his (A23.6, A8.1)', () => {
    const b = build('dc-throw-dff');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'ge']);
    const [sq, l81] = [unit(b.s, 'ru', 'ru.447', 4), unit(b.s, 'ru', 'ru.L81')];
    expect([hexOf(b.s, sq), hexOf(b.s, l81)]).toEqual(['uP5', 'uP7']);
    walk(b, [unit(b.s, 'ge', 'ge.467', 2)], ['uR5', 'uQ6']);
    expect(b.engine.currentDecision(b.s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    expect(throws(b).some((d) => d.dcThrow === sq && d.target === 'uQ6')).toBe(true);
    passRu(b);
    if (legal(b).some((a) => a.type === 'move.end')) act(b, { type: 'move.end' });
    passRu(b);
    const psw = unit(b.s, 'ge', 'ge.psw2341');
    act(b, { type: 'vmove.start', vehicle: psw });
    for (const to of ['uR6', 'uQ7']) {
      passRu(b);
      if (b.engine.validate(b.s, { type: 'move.step', to, side: 'ge', decisionId: b.engine.currentDecision(b.s)!.id } as Action)) {
        const vca = [0, 1, 2, 3, 4, 5].find((v) => !b.engine.validate(b.s, { type: 'vmove.turn', vca: v, side: 'ge', decisionId: b.engine.currentDecision(b.s)!.id } as Action) && v !== b.s.pieces[psw]!.tags['vca'])!;
        act(b, { type: 'vmove.turn', vca });
        passRu(b);
      }
      act(b, { type: 'move.step', to });
    }
    expect(b.engine.currentDecision(b.s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const t = throws(b).filter((d) => d.dcThrow === l81);
    expect(t.some((d) => d.vsVehicle === psw)).toBe(true);
    expect(t.some((d) => !d.vsVehicle)).toBe(true);
  });

  it('dc-throw-afv: the 4-4-7 in P5 sees the PzKpfw\'s rear and the Open-Topped PSW; both offered as predesignated targets (A23.5, C7.346)', () => {
    const b = build('dc-throw-afv');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['PFPh', 1, 'ru']);
    const env = b.engine.env(b.s);
    const [pz, psw, sq] = [unit(b.s, 'ge', 'ge.pzivf2'), unit(b.s, 'ge', 'ge.psw2341'), unit(b.s, 'ru', 'ru.447', 4)];
    expect([hexOf(b.s, pz), hexOf(b.s, psw), hexOf(b.s, sq)]).toEqual(['uP4', 'uQ6', 'uP5']);
    expect(aspectHit(env, pz, 'uP5', [5, 3]).facing).toBe('rear');
    const t = throws(b).filter((d) => d.dcThrow === sq);
    expect(t.some((d) => d.vsVehicle === pz && d.target === 'uP4')).toBe(true);
    expect(t.some((d) => d.vsVehicle === psw && d.target === 'uQ6')).toBe(true);
  });

  it('dc-set: the 4-4-7 with its DC and the 9-1 in P3, a German HMG in LOS; Setting offered alone and with the 9-1 (A23.7)', () => {
    const b = build('dc-set');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'ru']);
    const env = b.engine.env(b.s);
    const [sq, l91, ge] = [unit(b.s, 'ru', 'ru.447', 4), unit(b.s, 'ru', 'ru.L91'), unit(b.s, 'ge', 'ge.467', 1)];
    expect([hexOf(b.s, sq), hexOf(b.s, l91), hexOf(b.s, ge)]).toEqual(['uP3', 'uP3', 'uS3']);
    expect(firerLos(env, 'uS3', { target: 'uP3' }).clear).toBe(true);
    const dc = dcOf(b.s, sq);
    const sets = legal(b).filter((a) => a.type === 'move.setDc' && a['setter'] === sq);
    expect(sets.map((a) => a['leader'] ?? null)).toEqual([null, l91]);
    expect(sets.every((a) => a['dc'] === dc)).toBe(true);
  });

  it('dc-set-detonate: two open Set DC with their detonators in range and LOS; the walk into P6 offers the detonation in Defensive First Fire (A23.7)', () => {
    const b = build('dc-set-detonate');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'ge']);
    const env = b.engine.env(b.s);
    const recs = setDcRecords(env);
    expect(recs.map((r) => r.loc).sort()).toEqual(['uO9', 'uP6']);
    expect(recs.some((r) => r.hidden)).toBe(false);
    const det = unit(b.s, 'ru', 'ru.458', 2);
    expect(hexOf(b.s, det)).toBe('uM6');
    expect(firerLos(env, 'uM6', { target: 'uP6' }).clear).toBe(true);
    expect(firerLos(env, 'uM8', { target: 'uO9' }).clear).toBe(true);
    // The German sees both (Set before play in the open, A23.7), not who detonates them.
    const geView = redactState(b.engine, b.s, 'ge');
    expect(recs.every((r) => geView.pieces[r.dc]?.loc.kind === 'hex')).toBe(true);
    expect(JSON.stringify(geView.ext['asl.setDc'])).not.toContain(det);
    walk(b, [unit(b.s, 'ge', 'ge.467', 2)], ['uR5', 'uQ6', 'uP6']);
    expect(b.engine.currentDecision(b.s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const p6 = recs.find((r) => r.loc === 'uP6')!.dc;
    expect(legal(b).some((a) => a.type === 'fire.detonate' && a['dc'] === p6)).toBe(true);
    expect(setDcDetonations(b.engine.env(b.s), 'ru').find((d) => d.dc === p6)).toMatchObject({ detonator: det, why: null });
  });

  it('dc-set-hidden: two hidden Set DC the German does not see; a Search from P6 reveals what it finds (A23.72, A12.152)', () => {
    const b = build('dc-set-hidden');
    expect([b.s.phase, b.s.turn, b.s.attacker]).toEqual(['MPh', 1, 'ge']);
    const recs = setDcRecords(b.engine.env(b.s));
    expect(recs.map((r) => r.loc).sort()).toEqual(['uO6', 'uO7']);
    expect(recs.every((r) => r.hidden)).toBe(true);
    const geView = redactState(b.engine, b.s, 'ge');
    for (const r of recs) expect(geView.pieces[r.dc]).toBeUndefined();
    walk(b, [unit(b.s, 'ge', 'ge.467', 2)], ['uR5', 'uQ6', 'uP6']);
    passRu(b);
    act(b, { type: 'move.search' });
    let searched: string[] | null = null;
    for (let i = 0; i < 20; i++) {
      const d = b.engine.currentDecision(b.s)!;
      if (d.kind === 'searchHexes') {
        // The dr says how many hexes are left out (A12.152): the others than O6 and O7 first.
        const data = d.data as { leaveOut: number; hexes: string[] };
        const order = [...data.hexes.filter((h) => h !== 'uO6' && h !== 'uO7'), ...data.hexes.filter((h) => h === 'uO6' || h === 'uO7')];
        act(b, { type: 'search.hexes', leaveOut: order.slice(0, data.leaveOut) });
        searched = data.hexes.filter((h) => !order.slice(0, data.leaveOut).includes(h));
      }
      else if (d.owner === 'ru') act(b, legal(b).find((a) => a.type === 'defPass' || a.type === 'search.casualty' || a.type === 'searchCasualty.pass') ?? (({ side: _s, decisionId: _d, ...r }) => r)(legal(b)[0]! as Action));
      else break;
    }
    const after = setDcRecords(b.engine.env(b.s));
    // Every Set DC in a searched Location is revealed (A23.72), the others stay hidden.
    const found = searched ?? ['uO6', 'uO7'];
    expect(after.filter((r) => r.revealed).map((r) => r.loc).sort()).toEqual(['uO6', 'uO7'].filter((h) => found.includes(h)));
    const shown = redactState(b.engine, b.s, 'ge');
    for (const r of after) expect(shown.pieces[r.dc]?.loc.kind === 'hex').toBe(found.includes(r.loc));
  });
});

describe('T19 across turns: a Thrown DC and a Set DC, then the next Player Turns', () => {
  it(
    'the thrower is marked and may move and fire at its next Player Turn; a DC Set by the 4-4-7 waits for a subsequent Player Turn and its setter is free again',
    () => {
      const b = build('dc-throw');
      const check = turnBoundaryCheck('T19 dc-throw');
      const g467 = unit(b.s, 'ge', 'ge.467', 4);
      const dc = dcOf(b.s, g467);
      const ev = act(b, { type: 'fire', decl: { units: [], sw: [dc], target: 'uP3', dcThrow: g467 } });
      expect(ev.some((e) => e.type === 'asl.dc.throw')).toBe(true);
      // Two attacks unless it malfunctioned: the target, then the thrower's own Location (A23.6).
      const attacks = ev.filter((e) => e.type === 'sk1.fire.attack').map((e) => (e.payload as { attack: { target: string } }).attack.target);
      if (!ev.some((e) => e.type === 'asl.dc.malfunction')) expect(attacks).toEqual(['uP3', 'uQ3']);
      expect(b.s.pieces[dc]?.loc.kind ?? 'eliminated').toBe('eliminated');
      if (b.s.pieces[g467]?.loc.kind === 'hex') expect(b.s.pieces[g467]!.tags['ftDcUsed']).toBe(dc);
      until(b, 'MPh', 2, 'ru', check);
      until(b, 'MPh', 3, 'ge', check);
      const sq = b.s.pieces[g467];
      if (sq?.loc.kind === 'hex' && sq.tags['broken'] !== true && sq.tags['pinned'] !== true) {
        expect(sq.tags['ftDcUsed']).toBeUndefined();
        expect(sq.tags['fire']).toBeUndefined();
        expect(b.engine.validate(b.s, { type: 'move.start', units: [g467], side: 'ge', decisionId: b.engine.currentDecision(b.s)!.id } as Action)).toBeNull();
      }

      const s = build('dc-set');
      const scheck = turnBoundaryCheck('T19 dc-set');
      const [setter, l91] = [unit(s.s, 'ru', 'ru.447', 4), unit(s.s, 'ru', 'ru.L91')];
      const sdc = dcOf(s.s, setter);
      act(s, { type: 'move.setDc', dc: sdc, setter, leader: l91 });
      // The German may fire at the Hazardous Movement; then the dr.
      for (let i = 0; i < 20 && s.engine.currentDecision(s.s)?.owner === 'ge'; i++) act(s, { type: 'defPass' });
      const rec = setDcRecords(s.engine.env(s.s)).find((r) => r.dc === sdc);
      if (rec) {
        expect(rec).toMatchObject({ loc: 'uP3', detonator: setter, side: 'ru' });
        expect(s.s.pieces[sdc]!.tags['dcSet']).toBe(true);
      } else expect(s.s.pieces[sdc]?.loc).toMatchObject({ kind: 'held', by: setter });
      until(s, 'PFPh', 2, 'ge', scheck);
      until(s, 'PFPh', 2, 'ru', scheck);
      const u = s.s.pieces[setter];
      if (u?.loc.kind === 'hex') {
        expect(u.tags['ftDcUsed']).toBeUndefined();
        expect(u.tags['hazardous']).toBeUndefined();
      }
      // A Set DC lives on with its record into the next Player Turns (lasting), unless something removed it.
      if (rec && s.s.pieces[sdc]?.loc.kind === 'hex') expect(setDcRecords(s.engine.env(s.s)).some((r) => r.dc === sdc)).toBe(true);
    },
    slow(180_000),
  );
});
