import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CAV_CHARGE, CAV_CHARGE_EVENT, CAV_HORSE, CHARGED, aslCoreModules, moveState, piecesModule, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The Cavalry Charge (ASLRB A13.6, A13.61): a Russian mounted 4-4-7 (squad Horse) in uQ8 of board u's Open Ground column Q,
 * a German 4-6-7 in uQ4; woods in uR4.
 */
const MAP: Record<string, HexTerrainSpec> = {
  ...Object.fromEntries(['uQ1', 'uQ2', 'uQ3', 'uQ4', 'uQ5', 'uQ6', 'uQ7', 'uQ8', 'uQ9', 'uR8', 'uR7', 'uR6', 'uR5'].map((h) => [h, { terrain: 'open' }])),
  uR4: { terrain: 'woods' },
  uS4: { terrain: 'building-stone', buildingId: 'b1' },
};
const COUNTERS: Record<string, CounterDef> = {
  'x.horse1': { id: 'x.horse1', nationality: 'x', kind: 'horse', size: 1, mf: 12 } as CounterDef,
  'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef,
  'x.horse2': { id: 'x.horse2', nationality: 'x', kind: 'horse', size: 2, mf: 12 } as CounterDef,
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST: Partial<ScenarioDef> = { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const cav = (hex = 'uQ8'): PieceSpec[] => [
  { id: 'h', def: 'x.horse3', side: 'ru', hex },
  { id: 's', def: 'ru.447', side: 'ru', hex, tags: { [CAV_HORSE]: 'h' } },
];
const game = (pieces: PieceSpec[], dice: number[] = Array(200).fill(6)) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces, dice }) as { engine: Engine; state: GameState };
type A = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
/** The German passes every First Fire chance and makes the mandatory TPBF (A8.312) the entry into his Location calls for. */
const pass = (engine: Engine, s: GameState, events: GameEvent[] = []) => {
  for (;;) {
    const d = engine.currentDecision(s);
    if (d?.owner !== 'ge') return s;
    const a: A | null = d.kind === 'firstFire' ? { type: 'defPass' } : d.kind === 'mandatoryTpbf' ? (engine.legalActions(s, 'ge').find((x) => x.type === 'tpbf.fire')! as unknown as A) : null;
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
const why = (engine: Engine, s: GameState, a: A) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);
const ge: PieceSpec = { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' };

describe('A13.6 declaring a Charge', () => {
  it('at three hexes or more, in LOS, against a Known enemy; the Gallop declared with it', () => {
    const { engine, state } = game([...cav('uQ6'), ge]);
    let s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
    expect(why(engine, s, { type: 'cav.charge', target: 'uQ4', gallop: true })).toMatch(/three hexes/);
    s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
    const far = game([...cav('uQ8'), ge]);
    s = run(far.engine, far.state, { type: 'move.start', units: ['s'] }).state;
    expect(why(far.engine, s, { type: 'cav.charge', target: 'uQ4' })).toMatch(/Galloping/);
    expect(why(far.engine, s, { type: 'cav.charge', target: 'uQ4', gallop: true })).toBeNull();
    expect(far.engine.legalActions(s, 'ru').some((a) => a.type === 'cav.charge' && (a as unknown as { target: string }).target === 'uQ4')).toBe(true);
  });
  it('not into woods (Terrain Chart note C)', () => {
    const { engine, state } = game([...cav('uR8'), { ...ge, hex: 'uR4' }]);
    const s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
    expect(why(engine, s, { type: 'cav.charge', target: 'uR4', gallop: true })).toMatch(/may not Charge into woods/);
  });
  it('not into a building: Cavalry "can Gallop into that Location" only where it may enter (A13.6, A13.3)', () => {
    const { engine, state } = game([...cav('uR8'), { ...ge, hex: 'uS4' }]);
    const s = run(engine, state, { type: 'move.start', units: ['s'] }).state;
    expect(why(engine, s, { type: 'cav.charge', target: 'uS4', gallop: true })).toMatch(/Cavalry may not enter .*so may not Charge into it \(ASLRB A13\.6, A13\.3\)/);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'cav.charge' && (a as unknown as { target: string }).target === 'uS4')).toBe(false);
  });
  it('a stack with a unit on foot may not Charge', () => {
    const { engine, state } = game([...cav(), { id: 'f', def: 'ru.447', side: 'ru', hex: 'uQ8' }, ge]);
    const s = run(engine, state, { type: 'move.start', units: ['s', 'f'] }).state;
    expect(why(engine, s, { type: 'cav.charge', target: 'uQ4', gallop: true })).toMatch(/mounted/);
  });
});

describe('A13.6 the Charge: +3 MF entry, then a TPBF attack not halved', () => {
  const charge = () => {
    const { engine, state } = game([...cav(), ge]);
    return { engine, ...run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'cav.charge', target: 'uQ4', gallop: true }, { type: 'move.step', to: 'uQ7' }, { type: 'move.step', to: 'uQ6' }, { type: 'move.step', to: 'uQ5' }, { type: 'move.step', to: 'uQ4' }) };
  };
  it('enters the enemy hex for 1 + 3 MF and attacks with 12 FP (4 FP ×3 TPBF, no Mounted Fire halving)', () => {
    const { engine, state, events } = charge();
    const m = moveState(engine.env(state))!;
    expect(m.allowance['s']).toBe(20);
    expect(m.spent['s']).toBe(7);
    expect(events.find((e) => e.type === CAV_CHARGE_EVENT)!.payload).toMatchObject({ units: ['s'], target: 'uQ4', attacked: true });
    const at = events.findIndex((e) => e.type === CAV_CHARGE_EVENT);
    const atk = events.slice(at).find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number; attack: { parts: string[] } };
    expect(atk.attack.parts).toEqual(['s']);
    expect(atk.fp).toBe(12);
    expect(state.ext[CAV_CHARGE]).toBeUndefined();
    expect(state.pieces['s']!.tags[CHARGED]).toBe(true);
    expect(state.pieces['s']!.tags['fire']).toBe('prep');
  });
  it('after the attack the Cavalry may ride on out of the hex', () => {
    const { engine, state } = charge();
    expect(why(engine, state, { type: 'move.step', to: 'uQ3' })).toBeNull();
  });
  it('across turns: no AFPh attack, then the next Player Turn the unit fires normally and the tags are gone', () => {
    const { engine, state } = charge();
    let s = run(engine, state, { type: 'move.end' }).state;
    s = playTo(engine, s, 'ru', 'AFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.pieces['s']!.tags['fire']).toBe('prep');
    expect(why(engine, s, { type: 'fire', decl: { units: ['s'], sw: [], target: 'uQ4' } })).toMatch(/Charge|Prep Fire|already/);
    s = playTo(engine, s, 'ge', 'PFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    const p = s.pieces['s']!;
    expect(p.tags[CHARGED]).toBeUndefined();
    expect(p.tags['fire']).toBeUndefined();
    expect(s.ext[CAV_CHARGE]).toBeUndefined();
  });
});

describe('A13.6 EX: a Horse Reduced during the Charge; the Cavalry HS left mounted goes on and attacks', () => {
  // As the stack enters uQ6, a second 4-6-7 in uQ1 fires 4 FP at it: DR 3+2 = 5, the ★ Kill number at 4 FP. The squad
  // Horse is Reduced; the squad passes its 2MC (1+2), Deploys, and the Random Selection (4 vs 1) has the HS that keeps the
  // squad's id Bail Out (A13.511). Every later die is a 3.
  const reduced = () => {
    const { engine, state } = game([...cav(), ge, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ1' }], [3, 2, 1, 2, 4, 1, ...Array(200).fill(3)]);
    let s = run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'cav.charge', target: 'uQ4', gallop: true }, { type: 'move.step', to: 'uQ7' }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ6' }).state;
    const events: GameEvent[] = [];
    let t = act(engine, s, { type: 'defFire', decl: { units: ['g2'], sw: [], target: 'uQ6' } });
    events.push(...t.events);
    s = pass(engine, t.state, events);
    const rest = run(engine, s, { type: 'move.step', to: 'uQ5' }, { type: 'move.step', to: 'uQ4' });
    return { engine, state: rest.state, events: [...events, ...rest.events] };
  };
  it('the HS still mounted pays 1 + 3 MF, enters, and makes the Charge attack after the FPF', () => {
    const { engine, state, events } = reduced();
    expect(state.pieces['h']!.defId).toBe('x.horse2');
    const mounted = ['s', 's.d'].filter((id) => state.pieces[id]?.tags[CAV_HORSE] === 'h');
    expect(mounted).toHaveLength(1);
    const rider = mounted[0]!;
    expect(rider).toBe('s.d');
    // The HS that Bailed Out stays behind on foot, out of the move.
    expect(state.pieces['s']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ6' });
    expect(state.pieces[rider]!.loc).toMatchObject({ kind: 'hex', hex: 'uQ4' });
    const atk = events.find((e) => e.type === CAV_CHARGE_EVENT)!.payload as { units: string[]; attacked: boolean };
    expect(atk).toMatchObject({ units: [rider], attacked: true });
    expect(state.pieces[rider]!.tags[CHARGED]).toBe(true);
    const ms = moveState(engine.env(state));
    expect(ms?.units).toEqual([rider]);
    expect(ms!.spent[rider]).toBe(7);
    expect(ms!.allowance[rider]).toBe(20);
  });
  it('across turns: the HS gets no fresh move, its tags are gone next Player Turn', () => {
    const { engine, state } = reduced();
    const rider = ['s', 's.d'].find((id) => state.pieces[id]?.tags[CAV_HORSE] === 'h')!;
    let s = run(engine, state, { type: 'move.end' }).state;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a as unknown as { units: string[] }).units.includes(rider))).toBe(false);
    s = playTo(engine, s, 'ge', 'PFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    for (const id of ['s', 's.d']) expect(s.pieces[id]?.tags[CHARGED]).toBeUndefined();
  });
});

describe('A13.6, A7.531: a leader Charging with the stack directs its Charge attack', () => {
  it('the 9-1 Riding with the 4-4-7 attacks with it, his -1 on the IFT DR; no FFNAM vs the all-Cavalry stack (A13.5)', () => {
    const { engine, state } = game([
      { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' },
      { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
      { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
      ge,
    ]);
    const { events } = run(engine, state, { type: 'move.start', units: ['l', 's'] }, { type: 'cav.charge', target: 'uQ4', gallop: true }, { type: 'move.step', to: 'uQ7' }, { type: 'move.step', to: 'uQ6' }, { type: 'move.step', to: 'uQ5' }, { type: 'move.step', to: 'uQ4' });
    const at = events.findIndex((e) => e.type === CAV_CHARGE_EVENT);
    expect(events[at]!.payload).toMatchObject({ units: ['l', 's'], attacked: true });
    const atk = events.slice(at).find((e) => e.type === 'sk1.fire.attack')!.payload as { drm: number; explain?: unknown };
    expect(atk.drm).toBe(-1);
    // The German's TPBF at the Charging stack: the -2 vs Cavalry alone, no FFNAM in the attack's DRM (A13.5).
    const tpbf = events.slice(0, at).filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as { drm: number; attack: { parts: string[] } });
    expect(tpbf.length).toBeGreaterThan(0);
    for (const f of tpbf) expect(JSON.stringify(f)).not.toMatch(/FFNAM/);
  });
  it('a leader Charging alone has no FP to attack with: no attack is made, and he still takes the Prep Fire counter (A13.6, A13.61)', () => {
    const { engine, state } = game([{ id: 'h', def: 'x.horse1', side: 'ru', hex: 'uQ8' }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } }, ge]);
    const { state: after, events } = run(engine, state, { type: 'move.start', units: ['l'] }, { type: 'cav.charge', target: 'uQ4', gallop: true }, { type: 'move.step', to: 'uQ7' }, { type: 'move.step', to: 'uQ6' }, { type: 'move.step', to: 'uQ5' }, { type: 'move.step', to: 'uQ4' });
    const at = events.findIndex((e) => e.type === CAV_CHARGE_EVENT);
    expect(events[at]!.payload).toMatchObject({ units: ['l'], attacked: false, noFp: true });
    expect(events.slice(at).some((e) => e.type === 'sk1.fire.attack')).toBe(false);
    expect(after.pieces['l']!.tags['fire']).toBe('prep');
  });
});
