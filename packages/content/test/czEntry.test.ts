import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { CZ5_DEF_ID, CZ_DEF_ID, OFFBOARD_SETUP_DECISION, entryCz, obCz, placementHexes, redactState } from '@asl/rules';
import { ASL_TESTBED_CONCEALMENT_SCENARIO, newSk1Game } from '../src';
import { slow } from '../../../testing/slow';

/*
 * A12.11: "Dummy stacks can be created only during initial setup and among OB-designated '?' reinforcements during their
 * initial turn of entry." TB15's German reinforcements (Turn 2, east edge) bring two OB "?": they may set up to enter as a
 * Dummy stack, wait offboard under one stand-in, enter as a "?" stack, and are gone if they have not entered by the end of
 * the APh.
 */
const pass = (legal: Action[]) =>
  legal.find((x) => x.type === 'defPass') ??
  legal.find((x) => x.type === 'cz.window') ??
  legal.find((x) => x.type === 'move.end') ??
  legal.find((x) => x.type.endsWith('Done') || x.type === 'wa.done') ??
  legal.find((x) => x.type === 'endPhase') ??
  legal[0]!;

/** Plays the default setup and passes everything until the German sets up his reinforcements to enter (Turn 2). */
function toEntrySetup(): { engine: Engine; s: GameState } {
  const g = newSk1Game(ASL_TESTBED_CONCEALMENT_SCENARIO, 'cz-entry', { los: 'grid' });
  let s = g.state;
  for (let i = 0; i < 3000; i++) {
    const d = g.engine.currentDecision(s)!;
    if (d.kind === OFFBOARD_SETUP_DECISION && d.owner === 'ge') return { engine: g.engine, s };
    s = g.engine.submit(s, { ...pass(g.engine.legalActions(s, d.owner)), decisionId: d.id } as Action).state;
  }
  throw new Error('no entry setup');
}

describe('A12.11 OB "?" Dummies entering with reinforcements', () => {
  it('the initial setup is not an entry: its default Dummies stand in red terrain, from the setup\'s own OB "?" (A12.12)', () => {
    const g = newSk1Game(ASL_TESTBED_CONCEALMENT_SCENARIO, 'cz-entry', { los: 'grid' });
    const d = g.engine.currentDecision(g.state)!;
    const a = g.engine.legalActions(g.state, d.owner).find((x) => x.type === 'setup.place') as Action & { dummies?: Record<string, number>; concealed?: string[] };
    const env = g.engine.env(g.state);
    // One "?" over each stack in red terrain first, then Dummies there, never more than the setup forces' 8.
    expect((a.concealed ?? []).length).toBeGreaterThan(0);
    expect(Object.values(a.dummies ?? {}).reduce((x, y) => x + y, 0)).toBeLessThanOrEqual(8);
    for (const h of Object.keys(a.dummies ?? {})) expect(env.query('hex.concealmentTerrain', { hex: h }, false), h).toBe(true);
    expect(g.engine.validate(g.state, a)).toBeNull();
  });

  it('the entering force\'s OB "?" are its own: two Dummies at an offboard hex, one stand-in to the Russian, entered as a "?" stack', () => {
    const { engine, s: s0 } = toEntrySetup();
    const env = engine.env(s0);
    // The initial setup never had them (A12.12: the setup's OB "?" are the forces set up on the map).
    expect(obCz(env, 'ge').total).toBe(4);
    const d = engine.currentDecision(s0)!;
    const base = engine.legalActions(s0, 'ge').find((a) => a.type === 'setup.offboard')! as Action & { placements: Record<string, string> };
    const todo = Object.keys(base.placements);
    expect(entryCz(env, todo)).toMatchObject({ total: 2, used: 0 });
    const where = Object.values(base.placements)[0]!;
    const one = { ...base, dummies: { [where]: 1 }, decisionId: d.id };
    const three = { ...base, dummies: { [where]: 3 }, decisionId: d.id };
    expect(engine.validate(s0, one)).toBeNull();
    expect(engine.validate(s0, three)).toMatch(/bring 2 OB "\?"/);
    const placed = engine.submit(s0, { ...base, dummies: { [where]: 2 }, decisionId: d.id } as Action);
    let s = placed.state;
    const cz = Object.values(s.pieces).filter((p) => p.defId === CZ_DEF_ID && p.side === 'ge' && p.loc.kind === 'offboard');
    expect(cz).toHaveLength(2);
    // The Russian sees the waiting group as one stand-in, its height counting the Dummies and the concealed units.
    const ru = redactState(engine, s, 'ru');
    const standIn = Object.values(ru.pieces).find((p) => p.id === `?:ge:${where}`);
    const waiting = Object.values(s.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'offboard' && (p.loc as { hex?: string }).hex === where && p.defId !== CZ_DEF_ID);
    expect(waiting.every((p) => p.tags['concealed'] === true)).toBe(true);
    const held = Object.values(s.pieces).filter((w) => w.loc.kind === 'held' && waiting.some((u) => u.id === (w.loc as { by: string }).by));
    expect(standIn?.tags['counters']).toBe(2 + waiting.length + held.length);
    expect(Object.keys(ru.pieces).some((id) => cz.some((c) => c.id === id))).toBe(false);
    // On to the German MPh: the Dummy stack may move on its own.
    for (let i = 0; i < 200 && !(s.phase === 'MPh' && engine.currentDecision(s)?.kind === 'phase'); i++) {
      const dd = engine.currentDecision(s)!;
      s = engine.submit(s, { ...pass(engine.legalActions(s, dd.owner)), decisionId: dd.id } as Action).state;
    }
    const czIds = cz.map((p) => p.id).sort();
    const starts = engine.legalActions(s, 'ge').filter((a) => a.type === 'move.start').map((a) => JSON.stringify([...(a['units'] as string[])].sort()));
    expect(starts).toContain(JSON.stringify(czIds));
    expect(engine.validate(s, { type: 'move.start', units: [czIds[0]!], side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action)).toMatch(/lone "\?"|may not move alone/);
    s = engine.submit(s, { type: 'move.start', units: czIds, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action).state;
    const step = engine.legalActions(s, 'ge').find((a) => a.type === 'move.step' && !String(a['to']).startsWith('off') && !!engine.statics && (engine.statics as { map: { hex(h: string): unknown } }).map.hex(String(a['to'])))!;
    s = engine.submit(s, { ...step, decisionId: engine.currentDecision(s)!.id } as Action).state;
    // On the map as a "?" stack (or removed at once if a Good Order Russian within 16 hexes saw it move, A12.11).
    const onMap = czIds.filter((id) => s.pieces[id]?.loc.kind === 'hex');
    expect(onMap.length === 2 || onMap.length === 0).toBe(true);
    if (onMap.length) expect(Object.values(redactState(engine, s, 'ru').pieces).some((p) => p.id.startsWith('?:ge:') && p.tags['counters'] === 2)).toBe(true);
  }, slow(120_000));

  it('A12.2: the entering OB "?" may be a 5/8" Dummy stack claiming a vehicle, alone at its offboard hex; the Russian sees one 5/8" stand-in', () => {
    const { engine, s: s0 } = toEntrySetup();
    const d = engine.currentDecision(s0)!;
    const base = engine.legalActions(s0, 'ge').find((a) => a.type === 'setup.offboard')! as Action & { placements: Record<string, string> };
    const used = new Set(Object.values(base.placements));
    const env = engine.env(s0);
    const free = placementHexes(env, s0.pieces[Object.keys(base.placements)[0]!]!).filter((h) => !used.has(h)).sort()[0]!;
    const where = Object.values(base.placements)[0]!;
    // The default puts the OB "?" in a Dummy stack of its own: left out here, they are the 5/8" stack's.
    const { dummies: _dflt, ...plain } = base as Action & { dummies?: unknown };
    void _dflt;
    const with58 = (h: string, d58: Record<string, unknown>) => ({ ...plain, dummies58: { [h]: d58 }, decisionId: d.id }) as Action;
    expect(engine.validate(s0, with58(free, { n: 2, claim: 'gun', ca: 0 }))).toMatch(/claims to be a vehicle/);
    expect(engine.validate(s0, with58(where, { n: 2, claim: 'vehicle', ca: 0 }))).toMatch(/takes no other "\?" and no unit beneath it/);
    expect(engine.validate(s0, with58(free, { n: 3, claim: 'vehicle', ca: 0 }))).toMatch(/bring 2 OB "\?"/);
    const s = engine.submit(s0, with58(free, { n: 2, claim: 'vehicle', ca: 0 })).state;
    const cz = Object.values(s.pieces).filter((p) => p.defId === CZ5_DEF_ID && p.side === 'ge' && p.loc.kind === 'offboard');
    expect(cz.map((p) => p.tags)).toEqual([{ czClaim: 'vehicle', czCa: 0 }, { czClaim: 'vehicle', czCa: 0 }]);
    const standIn = Object.values(redactState(engine, s, 'ru').pieces).find((p) => p.id === `?:ge:${free}`);
    expect(standIn?.tags).toMatchObject({ big: true, counters: 2 });
    expect(JSON.stringify(standIn)).not.toMatch(/czClaim/);
  }, slow(120_000));

  it('Dummies that have not entered by the end of the APh are removed', () => {
    const { engine, s: s0 } = toEntrySetup();
    const d = engine.currentDecision(s0)!;
    const base = engine.legalActions(s0, 'ge').find((a) => a.type === 'setup.offboard')! as Action & { placements: Record<string, string> };
    const where = Object.values(base.placements)[0]!;
    let s = engine.submit(s0, { ...base, dummies: { [where]: 2 }, decisionId: d.id } as Action).state;
    const ids = Object.values(s.pieces).filter((p) => p.defId === CZ_DEF_ID && p.loc.kind === 'offboard').map((p) => p.id);
    expect(ids).toHaveLength(2);
    for (let i = 0; i < 400 && !(s.phase === 'CCPh' || (s.turn === 2 && s.attacker === 'ru')); i++) {
      const dd = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, dd.owner).filter((a) => a.type !== 'move.start' && a.type !== 'advance');
      s = engine.submit(s, { ...pass(legal.length ? legal : engine.legalActions(s, dd.owner)), decisionId: dd.id } as Action).state;
    }
    for (const id of ids) expect(s.pieces[id] === undefined || s.pieces[id]!.loc.kind === 'eliminated', id).toBe(true);
  }, slow(120_000));
});
