import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CAV_HORSE, HORSE_LINE_EVENT, aslCoreModules, piecesModule, turnModule, type CounterDef, type HexTerrainSpec, type HorseLineEvent, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { attackFp, buildAttack, type FireDeclaration, type FireMode } from '../../src/sk1/fire';
import { P as MP, type UnitFn } from '../../src/sk1/morale';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Cavalry under fire and firing (ASLRB A13.4-A13.52): a Russian mounted 4-4-7 (squad Horse) in Open Ground uQ5, a German
 * 4-6-7 three hexes off in uQ2 (and a second one in uQ8), on board u.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries(['uQ1', 'uQ2', 'uQ3', 'uQ4', 'uQ5', 'uQ6', 'uQ7', 'uQ8'].map((h) => [h, { terrain: 'open' }]));
const COUNTERS: Record<string, CounterDef> = {
  'x.horse1': { id: 'x.horse1', nationality: 'x', kind: 'horse', size: 1, mf: 12 } as CounterDef,
  'x.horse2': { id: 'x.horse2', nationality: 'x', kind: 'horse', size: 2, mf: 12 } as CounterDef,
  'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef,
};
const testModule: RuleModule = {
  id: 'test.cavFire',
  install(r) {
    r.action<Action & { id: string }>({ type: 'test.break', decisionKinds: ['phase'], resolve: (ctx, a) => ctx.proc<UnitFn>(MP.breakUnit)(ctx, a.id) });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const GE_FIRST: Partial<ScenarioDef> = { firstSide: 'ge', date: 'August 1941', month: 8, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const cav: PieceSpec[] = [
  { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ5' },
  { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ5', tags: { [CAV_HORSE]: 'h' } },
];
const ge: PieceSpec[] = [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ2' },
  { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ8' },
];
const game = (pieces: PieceSpec[], opts: { dice?: number[]; phase?: string; first?: string } = {}) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: { ...GE_FIRST, firstSide: opts.first ?? 'ge' }, modules: ASL, counters: COUNTERS, startPhase: opts.phase ?? 'PFPh', pieces, ...(opts.dice ? { dice: opts.dice } : {}) }) as { engine: Engine; state: GameState };
const fp = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>, mode: FireMode, side: string) => {
  const env = engine.env(s);
  return attackFp(env, buildAttack(env, { units: [], sw: [], target: 'uQ2', ...decl } as FireDeclaration, mode, side));
};
type A = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
const why = (engine: Engine, s: GameState, a: A) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);

describe('A13.4 Mounted Fire, no SW', () => {
  it('a mounted 4-4-7 Prep Fires 2 FP; on foot 4', () => {
    const { engine, state } = game([...cav, ...ge], { first: 'ru' });
    expect(fp(engine, state, { units: ['s'] }, 'prep', 'ru')).toBe(2);
    const foot = game([{ id: 's', def: 'ru.447', side: 'ru', hex: 'uQ5' }, ...ge], { first: 'ru' });
    expect(fp(foot.engine, foot.state, { units: ['s'] }, 'prep', 'ru')).toBe(4);
  });
  it('its LMG may not fire while it is mounted', () => {
    const { engine, state } = game([...cav, { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 's' }, ...ge], { first: 'ru' });
    expect(why(engine, state, { type: 'fire', decl: { units: ['s'], sw: ['lmg'], target: 'uQ2' } })).toMatch(/Cavalry cannot use SW/);
  });
});

describe('A13.5 the -2 DRM vs Cavalry', () => {
  it('fire at Cavalry takes -2, not FFMO/FFNAM as well', () => {
    const { engine, state } = game([...cav, ...ge], { dice: Array(40).fill(6) });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    const res = t.events.find((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === 's')!.payload as { drm: number; explain: { label?: string }[] };
    expect(res.drm).toBe(-2);
    expect(res.explain.map((x) => x.label)).toEqual(['-2 vs Cavalry (no FFMO/FFNAM)']);
  });
});

describe('A13.511 Horses on the ★ Vehicle line; A13.51 Bail Out on breaking', () => {
  it('a DR under the Kill number eliminates the Horse; its Rider Bails Out (NMC) on foot in the hex', () => {
    // 4 FP column: Kill 5. DR 2 (1+1), -2 for the squad: a KIA on the squad? Original 2 at 4 FP -2: final 0 → KIA. Use 3+1 = 4.
    const { engine, state } = game([...cav, ...ge], { dice: [3, 1, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    const line = t.events.find((e) => e.type === HORSE_LINE_EVENT)!.payload as HorseLineEvent;
    expect(line).toMatchObject({ kill: 5, dr: 4, eliminated: ['h'] });
    expect(t.state.pieces['h']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['s']!.tags[CAV_HORSE]).toBeUndefined();
    expect(t.events.some((e) => e.type === 'asl.riders.bailOut')).toBe(true);
    // The Horse is logged for the ★ Vehicle line; its Rider Bails Out because the Horse was eliminated.
    expect(t.events.find((e) => e.type === 'piece.eliminated' && (e.payload as { id: string }).id === 'h')!.payload).toMatchObject({ reason: 'eliminated on the ★ Vehicle line (ASLRB A13.511)' });
    expect(t.events.find((e) => e.type === 'asl.riders.bailOut')!.payload).toMatchObject({ cause: 'its Horse was eliminated (ASLRB A13.511)' });
  });
  it('a DR equal to the Kill number Reduces a squad Horse to a HS Horse (an unmounted one here)', () => {
    const { engine, state } = game([{ id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ5' }, { id: 'f', def: 'ru.447', side: 'ru', hex: 'uQ5' }, ...ge], { dice: [3, 2, 3, 3, 3, 3, 3, 3] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    expect((t.events.find((e) => e.type === HORSE_LINE_EVENT)!.payload as HorseLineEvent).reduced).toBe('h');
    expect(t.state.pieces['h']!.defId).toBe('x.horse2');
  });
  it('a Reduced squad Horse: a SMC Rider on the lost HS Horse Bails Out, and the unaffected squad Deploys, one HS Bailing Out', () => {
    // Attack DR 3+2 = 5, the Kill number; every later die 3 (MC passed, the leader on the lost half).
    const { engine, state } = game([...cav, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uQ5', tags: { [CAV_HORSE]: 'h' } }, ...ge], { dice: [3, 2, ...Array(40).fill(3)] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    expect((t.events.find((e) => e.type === HORSE_LINE_EVENT)!.payload as HorseLineEvent).reduced).toBe('h');
    const s = t.state;
    expect(s.pieces['h']!.defId).toBe('x.horse2');
    expect(s.pieces['l']!.tags[CAV_HORSE]).toBeUndefined();
    const hs = ['s', 's.d'].map((id) => s.pieces[id]!);
    expect(hs.map((p) => p.defId)).toEqual(['ru.247', 'ru.247']);
    expect(hs.filter((p) => p.tags[CAV_HORSE] === 'h')).toHaveLength(1);
    expect(hs.every((p) => p.loc.kind === 'hex' && p.loc.hex === 'uQ5')).toBe(true);
    const bails = t.events.filter((e) => e.type === 'asl.riders.bailOut').map((e) => (e.payload as { units: string[] }).units);
    expect(bails).toHaveLength(2);
    expect(bails[0]).toEqual(['l']);
  });
  it('a squad the attack broke is affected: it Bails Out (A13.51) and does not Deploy', () => {
    // Attack DR 3+2 = 5 on the Kill number; the squad's MC 6+6 breaks it.
    const { engine, state } = game([...cav, ...ge], { dice: [3, 2, 6, 6, ...Array(40).fill(3)] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    expect(t.state.pieces['s.d']).toBeUndefined();
    expect(t.state.pieces['s']!.tags[CAV_HORSE]).toBeUndefined();
  });
  it('Cavalry that breaks Bails Out (a NMC) and its Horse bolts; a co-Rider unbroken keeps the Horse', () => {
    const { engine, state } = game([...cav, ...ge, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uQ5', tags: { [CAV_HORSE]: 'h' } }], { dice: [3, 3, 3, 3] });
    const t = act(engine, state, { type: 'test.break', id: 's' });
    expect(t.state.pieces['s']!.tags[CAV_HORSE]).toBeUndefined();
    expect(t.events.filter((e) => e.type === 'sk1.check').length).toBe(1);
    expect(t.state.pieces['h']!.loc.kind).toBe('hex');
    // A13.51 EXC: the Horse left is "just sufficient in size to carry the unbroken Cavalry": one horse for the 9-1.
    expect(t.state.pieces['h']!.defId).toBe('x.horse1');
    expect(t.state.pieces['l']!.tags[CAV_HORSE]).toBe('h');
    const alone = game([...cav, ...ge], { dice: [3, 3, 3, 3] });
    const u = act(alone.engine, alone.state, { type: 'test.break', id: 's' });
    expect(u.state.pieces['h']!.loc.kind).toBe('eliminated');
    expect(u.state.pieces['s']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
  });
  it('A13.51/A13.511: the Bail Out of a broken Rider waits for every MC of the same attack; a co-Rider who passes keeps the Horse', () => {
    // 4 FP at the 9-1 + 4-4-7 on one squad Horse: attack DR 3+4 (-2 Cavalry) = NMC; the 9-1 checks first (DR 6+6: broken),
    // then the 4-4-7 (DR 2+2: passed). The Horse line DR 7 is over the Kill number 5.
    const both = [...cav, ...ge, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uQ5', tags: { [CAV_HORSE]: 'h' } }] as PieceSpec[];
    const { engine, state } = game(both, { dice: [3, 4, 6, 6, 2, 2, ...Array(40).fill(3)] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    const checks = t.events.filter((e) => e.type === 'sk1.check' && ['l', 's'].includes((e.payload as { unit: string }).unit));
    const bail = t.events.findIndex((e) => e.type === 'asl.riders.bailOut');
    expect(t.state.pieces['l']!.tags['broken']).toBe(true);
    expect(t.state.pieces['s']!.tags['broken']).toBeUndefined();
    // Both MC of the attack come before the Bail Out (whose own NMC follows it).
    expect(checks.length).toBeGreaterThanOrEqual(2);
    expect(t.events.indexOf(checks[1]!)).toBeLessThan(bail);
    expect((t.events[bail]!.payload as { units: string[] }).units).toEqual(['l']);
    // The 4-4-7 stays mounted on its squad Horse.
    expect(t.state.pieces['h']!).toMatchObject({ defId: 'x.horse3', loc: { kind: 'hex', hex: 'uQ5' } });
    expect(t.state.pieces['s']!.tags[CAV_HORSE]).toBe('h');
    expect(t.state.pieces['l']!.tags[CAV_HORSE]).toBeUndefined();
    // Into the next Russian MPh: the 4-4-7 rides on alone.
    let s = playTo(engine, t.state, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    if (s.pieces['s']!.tags[CAV_HORSE] === 'h') expect(why(engine, s, { type: 'move.start', units: ['s'] })).toBeNull();
    s = act(engine, s, { type: 'move.start', units: ['s'] }).state;
    expect(s.pieces['s']!.tags[CAV_HORSE]).toBe('h');
  });
  it('A13.51: both Riders broken by one attack Bail Out together once its MC are made, and the Horse bolts', () => {
    const both = [...cav, ...ge, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uQ5', tags: { [CAV_HORSE]: 'h' } }] as PieceSpec[];
    const { engine, state } = game(both, { dice: [3, 4, 6, 5, 6, 5, ...Array(40).fill(3)] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    const bails = t.events.filter((e) => e.type === 'asl.riders.bailOut').map((e) => (e.payload as { units: string[] }).units);
    expect(bails).toEqual([['l', 's']]);
    expect(t.state.pieces['h']!.loc.kind).toBe('eliminated');
    const bolted = t.events.findIndex((e) => e.type === 'piece.eliminated' && (e.payload as { id: string }).id === 'h');
    const attackChecks = t.events.map((e) => e.type === 'sk1.check' && (e.payload as { reason: string }).reason === 'IFT NMC').lastIndexOf(true);
    expect(bolted).toBeGreaterThan(attackChecks);
    expect(bolted).toBeLessThan(t.events.findIndex((e) => e.type === 'asl.riders.bailOut'));
  });
  it('A13.52: a Cavalry MC passed with the Final DR equal to its Morale is a plain pass, not "pinned"', () => {
    // 4 FP: attack DR 3+4 (-2) = NMC; the 4-4-7's MC DR 4+3 = 7, its Morale.
    const { engine, state } = game([...cav, ...ge], { dice: [3, 4, 4, 3, ...Array(40).fill(3)] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    const check = t.events.find((e) => e.type === 'sk1.check' && (e.payload as { unit: string }).unit === 's')!.payload as { final: number; outcome: string };
    expect(check).toMatchObject({ final: 7, outcome: 'passed' });
    expect(t.state.pieces['s']!.tags['pinned']).toBeUndefined();
  });
  it('no Pin and no PTC for Cavalry (A13.52)', () => {
    const { engine, state } = game([...cav, ...ge]);
    const env = engine.env(state);
    expect(env.query('morale.exempt', { unit: 's', kind: 'pin' }, false)).toBe(true);
    expect(env.query('morale.exempt', { unit: 's', kind: 'ptc' }, false)).toBe(true);
    expect(env.query('morale.exempt', { unit: 'g', kind: 'pin' }, false)).toBe(false);
  });
  it('across turns: the dismounted-by-Bail-Out squad moves on foot next Player Turn', () => {
    const { engine, state } = game([...cav, ...ge], { dice: [3, 1, ...Array(400).fill(3)] });
    let s = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } }).state;
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    if (s.pieces['s']!.loc.kind === 'hex' && s.pieces['s']!.tags['broken'] !== true) {
      expect(why(engine, s, { type: 'move.start', units: ['s'] })).toBeNull();
    }
    expect(s.pieces['s']!.tags[CAV_HORSE]).toBeUndefined();
    expect(Object.keys(s.pieces['s']!.tags).filter((k) => k === 'riderBailOut')).toEqual([]);
  });
});

describe('A13.52, A13.511: no Leader Loss check for a unit mounted when its leader is lost', () => {
  // Attack DR 3+3 at 4 FP, -2: a 1MC on each. The 8-1 checks first: Original 12, wound severity 6, eliminated (LLMC). The
  // 4-4-7 rolls 10: broken, it Bails Out (its Horse bolts) after the attack's checks, and passes its Bail Out NMC (3+3).
  const pieces = (mounted: boolean): PieceSpec[] => [
    ...(mounted ? [{ id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ5' } as PieceSpec] : []),
    { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ5', tags: mounted ? { [CAV_HORSE]: 'h' } : {} },
    { id: 'l', def: 'ru.L81', side: 'ru', hex: 'uQ5', tags: mounted ? { [CAV_HORSE]: 'h' } : {} },
    ...ge,
  ];
  const checks = (events: GameEvent[], reason: string) => events.filter((e) => e.type === 'sk1.check' && (e.payload as { reason: string }).reason === reason).map((e) => (e.payload as { unit: string }).unit);
  it('the 8-1 killed and the 4-4-7 broken by one attack: the 4-4-7 Bails Out and takes no LLMC; on foot it would', () => {
    const { engine, state } = game(pieces(true), { dice: [3, 3, 6, 6, 6, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    expect(t.state.pieces['l']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['s']!.tags[CAV_HORSE]).toBeUndefined();
    expect(t.state.pieces['s']!.tags['broken']).toBe(true);
    expect(t.events.some((e) => e.type === 'sk1.leaderLoss.queued')).toBe(true);
    expect(checks(t.events, 'LLMC')).toEqual([]);
    // The same units on foot (an attack DR of 4, no -2): the 4-4-7 takes the LLMC (A10.2), so the exemption is the Cavalry's.
    const foot = game(pieces(false), { dice: [1, 3, 6, 6, 6, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] });
    const f = act(foot.engine, foot.state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uQ5' } });
    expect(f.state.pieces['l']!.loc.kind).toBe('eliminated');
    expect(checks(f.events, 'LLMC')).toEqual(['s']);
    // On foot and broken, it routs as Infantry (A10.5) away from uQ5 by the next German Player Turn, whose Prep Fire is open.
    const s = playTo(engine, t.state, 'ge', 'PFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBe(2);
    expect(s.pieces['s']!.tags['lastHex'] ?? (s.pieces['s']!.loc as { hex?: string }).hex).not.toBe('uQ5');
    expect(s.pieces['g']!.tags['fire']).toBeUndefined();
  });
});
