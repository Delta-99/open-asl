import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CAV_CHARGE_EVENT, CAV_HORSE, CAV_PREVENTION, NO_FIRE, aslCoreModules, piecesModule, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The DEFENDER vs Cavalry in his own Location (ASLRB A13.351): TPBF is FPF (Area Fire, the A8.31 NMC), and a Gun crew uses
 * OVR Prevention (C5.64). A Russian mounted 4-4-7 (squad Horse) in uQ8 of board u's Open Ground column Q Charges uQ4.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries(['uQ1', 'uQ2', 'uQ3', 'uQ4', 'uQ5', 'uQ6', 'uQ7', 'uQ8', 'uQ9'].map((h) => [h, { terrain: 'open' }]));
const COUNTERS: Record<string, CounterDef> = { 'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST: Partial<ScenarioDef> = { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const CAV: PieceSpec[] = [
  { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' },
  { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
];
const GUN = (tags: Record<string, unknown> = {}): PieceSpec[] => [
  { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uQ4' },
  { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0, ...tags } },
];
const game = (pieces: PieceSpec[], dice: number[]) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uA10' }], dice }) as { engine: Engine; state: GameState };
type A = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
/** The German passes First Fire, makes any mandatory TPBF and takes the first OVR Prevention shot offered. */
const pass = (engine: Engine, s: GameState, events: GameEvent[]) => {
  for (;;) {
    const d = engine.currentDecision(s);
    if (d?.owner !== 'ge') return s;
    const a: A | null =
      d.kind === 'firstFire' ? { type: 'defPass' }
      : d.kind === 'mandatoryTpbf' ? (engine.legalActions(s, 'ge').find((x) => x.type === 'tpbf.fire')! as unknown as A)
      : d.kind === CAV_PREVENTION ? (engine.legalActions(s, 'ge').find((x) => x.type === 'cav.prevent')! as unknown as A)
      : null;
    if (!a) return s;
    const t = act(engine, s, a);
    events.push(...t.events);
    s = t.state;
  }
};
function run(engine: Engine, s: GameState, ...as: A[]): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const a of as) {
    const t = act(engine, s, a);
    events.push(...t.events);
    s = pass(engine, t.state, events);
  }
  return { state: s, events };
}
const CHARGE: A[] = [{ type: 'move.start', units: ['s'] }, { type: 'cav.charge', target: 'uQ4', gallop: true }, { type: 'move.step', to: 'uQ7' }, { type: 'move.step', to: 'uQ6' }, { type: 'move.step', to: 'uQ5' }, { type: 'move.step', to: 'uQ4' }];
type Attack = { fp: number; attack: { parts: string[]; mode: string } };

describe('A13.351 TPBF vs Cavalry is FPF', () => {
  it('the 4-6-7\'s mandatory TPBF at the Charging squad is FPF Area Fire, 4 ×3 ½ = 6 FP, with the A8.31 NMC on its Original DR', () => {
    // 3s: the German's attack DR 6 (no NMC failure for a 4-6-7 at 7), every other DR high enough to change nothing.
    const { engine, state } = game([...CAV, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' }], Array(200).fill(3));
    const { events } = run(engine, state, ...CHARGE);
    const before = events.findIndex((e) => e.type === CAV_CHARGE_EVENT);
    const tpbf = events.slice(0, before).filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as Attack);
    expect(tpbf).toHaveLength(1);
    expect(tpbf[0]!.attack.mode).toBe('fpf');
    expect(tpbf[0]!.fp).toBe(6);
    expect(events.slice(0, before).find((e) => e.type === 'sk1.check' && (e.payload as { reason: string }).reason === 'FPF')!.payload).toMatchObject({ unit: 'g', dr: 6, outcome: 'passed' });
    // The Charge's own attack is no FPF: 4 ×3 = 12.
    const charge = events.slice(before).find((e) => e.type === 'sk1.fire.attack')!.payload as Attack;
    expect(charge.attack.mode).not.toBe('fpf');
    expect(charge.fp).toBe(12);
  });
  it('fire from outside the Location at the Cavalry is no FPF', () => {
    const { engine, state } = game([...CAV, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ3' }], Array(200).fill(3));
    let s = run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'move.step', to: 'uQ7' }).state;
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe('phase');
    s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
    const ff = engine.currentDecision(s)!;
    expect(ff.kind).toBe('firstFire');
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'uQ6' } });
    const atk = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as Attack;
    expect(atk.attack.mode).toBe('first');
  });
});

describe('A13.351 OVR Prevention by a Gun crew vs Cavalry', () => {
  it('the Charge into a manned Gun\'s Location opens the crew\'s C5.64 shot before the Charge attack, at the Location, with its NMC', () => {
    const { engine, state } = game([...CAV, ...GUN()], Array(200).fill(3));
    const pre = run(engine, state, ...CHARGE.slice(0, 5));
    const t = act(engine, pre.state, { type: 'move.step', to: 'uQ4' });
    const d = engine.currentDecision(t.state)!;
    expect(d.kind).toBe(CAV_PREVENTION);
    // "Must": no Pass.
    expect(engine.legalActions(t.state, 'ge').map((a) => a.type)).toEqual(['cav.prevent', 'cav.prevent'].slice(0, engine.legalActions(t.state, 'ge').length));
    expect(engine.legalActions(t.state, 'ge').every((a) => a.type === 'cav.prevent')).toBe(true);
    const events: GameEvent[] = [];
    const after = pass(engine, t.state, events);
    const shot = events.findIndex((e) => e.type.startsWith('sk2.ordnance') || e.type.includes('toHit'));
    const charge = events.findIndex((e) => e.type === CAV_CHARGE_EVENT);
    expect(shot).toBeGreaterThanOrEqual(0);
    expect(charge).toBeGreaterThan(shot);
    // A plain C5.641 shot (the Gun had not fired): no No Fire marker.
    expect(after.pieces['at']!.tags[NO_FIRE]).toBeUndefined();
  });
  it('a fire-marked Gun\'s shot is Intensive Fire and leaves it No Fire; the marker is gone the next Player Turn', () => {
    const { engine, state } = game([...CAV, ...GUN({ fire: 'first' })], Array(200).fill(3));
    let s = run(engine, state, ...CHARGE).state;
    expect(s.pieces['at']!.tags[NO_FIRE]).toBe(true);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['at']?.tags[NO_FIRE]).toBeUndefined();
  });
  it('a broken crew makes no shot (C5.64)', () => {
    const { engine, state } = game([...CAV, { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uQ4', tags: { broken: true } }, { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } }], Array(200).fill(3));
    const pre = run(engine, state, ...CHARGE.slice(0, 5));
    const t = act(engine, pre.state, { type: 'move.step', to: 'uQ4' });
    expect(engine.currentDecision(t.state)?.kind).not.toBe(CAV_PREVENTION);
  });
});
