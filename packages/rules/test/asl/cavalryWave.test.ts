import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CAV_CHARGE_EVENT, CAV_HORSE, CW_TAG, aslCoreModules, hwUnitIllegal, cavalryWaveState, cwDeclareIllegal, cwWindowsOpen, cwWindowsPending, piecesModule, turnModule, type CounterDef, type CwDeclaration, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The Cavalry Wave (ASLRB A13.62) on board u's columns O-S, all Open Ground: a German squad in uQ3; a chain of Russian
 * Cavalry in uP8, uQ8 and uR8 (a mounted 4-4-7 on a squad Horse in each, a 9-1 riding with the one in uQ8).
 */
const COLS = ['O', 'P', 'Q', 'R', 'S'];
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries(COLS.flatMap((c) => Array.from({ length: 10 }, (_, i) => [`u${c}${i + 1}`, { terrain: 'open' as const }])));
const COUNTERS: Record<string, CounterDef> = { 'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST: Partial<ScenarioDef> = { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const mounted = (n: number, hex: string, extra: PieceSpec[] = []): PieceSpec[] => [
  { id: `h${n}`, def: 'x.horse3', side: 'ru', hex },
  { id: `s${n}`, def: 'ru.447', side: 'ru', hex, tags: { [CAV_HORSE]: `h${n}` } },
  ...extra,
];
const CHAIN: PieceSpec[] = [...mounted(1, 'uP8'), ...mounted(2, 'uQ8', [{ id: 'l', def: 'ru.L91', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h2' } }]), ...mounted(3, 'uR8')];
const GE: PieceSpec = { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ3' };
const game = (pieces: PieceSpec[], dice: number[] = Array(600).fill(4)) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces, dice }) as { engine: Engine; state: GameState };
type A = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
const run = (engine: Engine, s: GameState, a: A) => act(engine, s, a);
/** Each Impulse-end DFF seen: the Locations still open to the DEFENDER (D14.32), checked against the pending list. */
const dffSeen: { open: string[]; pending: string[]; fired: string[] }[] = [];
/** The German passes First Fire and makes any mandatory TPBF; collects the events. */
function geAnswers(engine: Engine, s: GameState, events: GameEvent[]): GameState {
  for (;;) {
    const st = cavalryWaveState(engine.env(s));
    if (st?.dff) dffSeen.push({ open: cwWindowsOpen(engine.env(s)), pending: cwWindowsPending(engine.env(s)), fired: Object.keys(st.dffFired ?? {}) });
    const d = engine.currentDecision(s);
    if (d?.owner !== 'ge') return s;
    const legal = engine.legalActions(s, 'ge');
    const a = (d.kind === 'firstFire' ? { type: 'defPass' } : legal.find((x) => x.type === 'tpbf.fire') ?? legal[0]) as A;
    const t = run(engine, s, a);
    events.push(...t.events);
    s = t.state;
  }
}
const decl = (over: Partial<CwDeclaration> = {}): CwDeclaration => ({ leader: 'l', units: ['l', 's1', 's2', 's3'], target: 'uQ3', grain: '', chargers: ['s2'], ...over });

describe('A13.62 declaring a Cavalry Wave', () => {
  it('is offered for the mounted chain at the German within 16 MF and in LOS, with every grain, and refused with its reason otherwise', () => {
    const { engine, state } = game([...CHAIN, GE]);
    const env = engine.env(state);
    const offers = engine.legalActions(state, 'ru').filter((a) => a.type === 'cw.declare');
    expect(offers.length).toBeGreaterThan(0);
    expect(offers[0]).toMatchObject({ leader: 'l', units: ['l', 's1', 's2', 's3'], target: 'uQ3' });
    expect(cwDeclareIllegal(env, 'ru', decl({ chargers: [] }))).toMatch(/must Charge/);
    expect(cwDeclareIllegal(env, 'ru', decl({ units: ['l', 's1', 's2'] }))).toMatch(/three or more hexes/);
    // A unit on foot: Cavalry and Infantry make no combined Wave.
    const foot = game([...CHAIN.filter((p) => p.id !== 's3'), { id: 's3', def: 'ru.447', side: 'ru', hex: 'uR8' }, GE]);
    expect(cwDeclareIllegal(foot.engine.env(foot.state), 'ru', decl())).toMatch(/not mounted/);
    // An enemy within three hexes.
    // Nor does a mounted unit join a (Infantry) Human Wave, where its Horse would follow one Rider only.
    expect(hwUnitIllegal(engine.env(state), 'ru', 's1')).toMatch(/Cavalry Wave, not a Human Wave \(ASLRB A13\.62\)/);
    expect(hwUnitIllegal(foot.engine.env(foot.state), 'ru', 's3') ?? '').not.toMatch(/mounted/);
    const near = game([...CHAIN, { ...GE, hex: 'uQ5' }]);
    expect(cwDeclareIllegal(near.engine.env(near.state), 'ru', decl({ target: 'uQ5' }))).toMatch(/within three hexes/);
  });
});

describe('A13.62 the Cavalry Wave by Impulses', () => {
  it('every Horse Gallops (20 MF, no +1 Morale); the Charger rides into the German Location and attacks after the TPBF; the next Player Turn the units move freely', () => {
    const { engine, state } = game([...CHAIN, GE]);
    const offers = engine.legalActions(state, 'ru').filter((a) => a.type === 'cw.declare');
    // The Hex Grain straight north through uQ3 (A25.231).
    const offer = offers.find((a) => a['grain'] === 'g0')! as unknown as A;
    expect(offer, JSON.stringify(offers.map((a) => a['grain']))).toBeTruthy();
    const events: GameEvent[] = [];
    let t = run(engine, state, offer);
    events.push(...t.events);
    let s = t.state;
    const st = cavalryWaveState(engine.env(s))!;
    expect(Object.values(st.allowance)).toEqual([20, 20, 20, 20]);
    expect(s.pieces['h1']!.tags['cavGallop']).toBe(8);
    expect(s.pieces['s1']!.tags[CW_TAG]).toBe('active');
    expect(engine.env(s).query('unit.morale', { unit: 's1' }, 0)).toBe(7);
    // Steps: the Charger s2 (with the 9-1 on its Horse, whose step it is: A13.32) first each Impulse, then the others.
    for (let guard = 0; guard < 200 && cavalryWaveState(engine.env(s)); guard++) {
      s = geAnswers(engine, s, events);
      if (!cavalryWaveState(engine.env(s))) break;
      const legal = engine.legalActions(s, 'ru');
      // The Charger s2 rides straight up column Q.
      const a = (legal.find((x) => x.type === 'cw.step' && x['unit'] === 'l' && String(x['to']).startsWith('uQ')) ?? legal.find((x) => x.type === 'cw.step' && x['unit'] !== 'l') ?? legal.find((x) => x.type === 'cw.step') ?? legal.find((x) => x.type === 'cw.charge'))! as unknown as A;
      expect(a, JSON.stringify(legal.map((x) => x.type))).toBeTruthy();
      t = run(engine, s, a);
      events.push(...t.events);
      s = t.state;
    }
    s = geAnswers(engine, s, events);
    expect(cavalryWaveState(engine.env(s))).toBeUndefined();
    // The Impulse-end DFF (D14.32): the Locations offered are pending ones the DEFENDER has not fired at yet.
    expect(dffSeen.length).toBeGreaterThan(0);
    for (const d of dffSeen) for (const l of d.open) expect(d.pending.includes(l) && !d.fired.includes(l)).toBe(true);
    const steps = events.filter((e) => e.type === 'asl.cavalryWave.step').map((e) => e.payload as { unit: string; to: string; with?: string[] });
    expect(steps.filter((x) => x.unit === 'l' && x.with?.includes('s2')).map((x) => x.to), JSON.stringify(steps)).toContain('uQ3');
    const charge = events.find((e) => e.type === CAV_CHARGE_EVENT)!.payload as { units: string[]; attacked: boolean };
    expect(charge).toMatchObject({ target: 'uQ3' });
    // The TPBF came before the Charge attack, as FPF vs Cavalry (A13.351).
    const tpbf = events.findIndex((e) => e.type === 'asl.tpbf.mandatory');
    if (charge.attacked) expect(tpbf).toBeLessThan(events.findIndex((e) => e.type === CAV_CHARGE_EVENT));
    // The next Russian Player Turn: no Wave tag, and a surviving unit starts a move of its own.
    s = playTo(engine, s, 'ge', 'MPh');
    s = playTo(engine, s, 'ru', 'MPh');
    expect(Object.values(s.pieces).filter((p) => p.tags[CW_TAG] !== undefined)).toEqual([]);
    const mover = ['s1', 's3'].find((u) => s.pieces[u]?.loc.kind === 'hex' && !s.pieces[u]!.tags['broken'])!;
    expect(engine.validate(s, { type: 'move.start', units: [mover], side: 'ru', decisionId: engine.currentDecision(s)!.id } as Action)).toBeNull();
  });
});

describe('A13.32: the Riders of one Horse counter are offered one start', () => {
  it('the 9-1 and the 4-4-7 on one squad Horse: neither alone, both together; the next Player Turn the same', () => {
    const { engine, state } = game([...CHAIN, GE]);
    const starts = (s: GameState) => engine.legalActions(s, 'ru').filter((a) => a.type === 'move.start').map((a) => (a['units'] as string[]).join('+'));
    expect(starts(state)).toContain('l+s2');
    expect(starts(state)).not.toContain('l');
    expect(starts(state)).not.toContain('s2');
    expect(starts(state)).toContain('s1');
    let s = act(engine, state, { type: 'move.start', units: ['l', 's2'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ7' }).state;
    s = geAnswers(engine, s, []);
    s = act(engine, s, { type: 'move.end' }).state;
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(starts(s)).toContain('l+s2');
  });
});

describe('A13.32 in a Cavalry Wave: the Riders of one Horse counter step as one', () => {
  it('the 9-1 and the 4-4-7 on one squad Horse take each step together, stay mounted, Charge together, and move as one the next Player Turn', () => {
    const { engine, state } = game([...CHAIN, GE]);
    const offer = engine.legalActions(state, 'ru').find((a) => a.type === 'cw.declare' && a['grain'] === 'g0')! as unknown as A;
    // A declaration naming only one Rider of a Horse is refused.
    expect(cwDeclareIllegal(engine.env(state), 'ru', decl({ units: ['l', 's1', 's2', 's3'].filter((u) => u !== 's2'), chargers: ['s1'] }))).toMatch(/one Horse counter/);
    let s = run(engine, state, offer).state;
    // The Charge of s2 is the Charge of its Horse-mate too.
    expect(cavalryWaveState(engine.env(s))!.charges).toMatchObject({ s2: 'uQ3', l: 'uQ3' });
    const events: GameEvent[] = [];
    for (let guard = 0; guard < 200 && cavalryWaveState(engine.env(s)); guard++) {
      s = geAnswers(engine, s, events);
      const st = cavalryWaveState(engine.env(s));
      if (!st) break;
      const legal = engine.legalActions(s, 'ru');
      const steps = legal.filter((x) => x.type === 'cw.step');
      // Only one step per Horse counter is offered: by the first of its Riders (`l`), never by `s2` alone.
      expect(steps.some((x) => x['unit'] === 's2')).toBe(false);
      expect(engine.validate(s, { type: 'cw.step', unit: 's2', to: 'uQ7', kind: 'forward', side: 'ru', decisionId: engine.currentDecision(s)!.id } as Action)).toMatch(/one Horse counter/);
      const a = (steps.find((x) => x['unit'] === 'l' && String(x['to']).startsWith('uQ')) ?? steps[0] ?? legal.find((x) => x.type === 'cw.charge'))! as unknown as A;
      const t = run(engine, s, a);
      events.push(...t.events);
      s = t.state;
      // After every step, the 9-1 and the 4-4-7 share a hex with their Horse, both still mounted.
      for (const u of ['l', 's2']) {
        const p = s.pieces[u]!;
        if (p.loc.kind !== 'hex' || p.tags['broken'] || p.tags[CAV_HORSE] === undefined) continue;
        expect(p.tags[CAV_HORSE], u).toBe('h2');
        expect(s.pieces['h2']!.loc).toMatchObject({ hex: p.loc.hex });
      }
      const lp = s.pieces['l']!;
      const sp = s.pieces['s2']!;
      if (lp.loc.kind === 'hex' && sp.loc.kind === 'hex' && lp.tags[CAV_HORSE] && sp.tags[CAV_HORSE]) expect(lp.loc.hex).toBe(sp.loc.hex);
    }
    s = geAnswers(engine, s, events);
    const together = events.filter((e) => e.type === 'asl.cavalryWave.step' && (e.payload as { unit: string }).unit === 'l');
    expect(together.length).toBeGreaterThan(0);
    for (const e of together) expect((e.payload as { with?: string[] }).with).toEqual(['s2']);
    expect(events.some((e) => e.type === 'asl.cavalryWave.step' && (e.payload as { unit: string }).unit === 's2')).toBe(false);
    // The next Russian Player Turn: no Wave tag; the Riders still on h2 start only together.
    s = playTo(engine, s, 'ge', 'MPh');
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(Object.values(s.pieces).filter((p) => p.tags[CW_TAG] !== undefined)).toEqual([]);
    const riders = ['l', 's2'].filter((u) => s.pieces[u]?.tags[CAV_HORSE] === 'h2');
    if (riders.length === 2) {
      const starts = engine.legalActions(s, 'ru').filter((a) => a.type === 'move.start').map((a) => (a['units'] as string[]).join('+'));
      expect(starts).toContain('l+s2');
    }
  });
});
