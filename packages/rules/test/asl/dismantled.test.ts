import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, dmCapable, dmPp, fortCounters, piecesModule, ppOf, turnModule, type CounterDef, type FortPlacement, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Dismantled (dm) SW (ASLRB A9.8 and footnote 14; C9.2; B27.1). "Any light mortar of ≥ four PP, 76-82mm mortar, or
 * non-Russian HMG/MMG [EXC: Russian .50 Cal. MG] may have its PP halved (FRU) if in a dismantled state"; converted "by the unit
 * possessing it during any PFPh/DFPh in which the weapon has not fired, but such conversion counts as use of that SW (including
 * the use of all ROF)"; "A dm SW may not be fired until reassembled [EXC: a German dm HMG/MMG may be fired as a German LMG]";
 * a 76-82mm mortar dm is a five PP SW. B27.1: a 5/8" mortar enters or leaves a foxhole only dm. Board u, open ground.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const COUNTERS: Record<string, CounterDef> = {
  'ge.HMG': { id: 'ge.HMG', nationality: 'ge', kind: 'sw', type: 'HMG', fp: 7, range: 16, pp: 4, rof: 3, repair: 3, removeOnRepair6: true } as CounterDef,
  'ge.MMG': { id: 'ge.MMG', nationality: 'ge', kind: 'sw', type: 'MMG', fp: 5, range: 12, pp: 3, rof: 2, repair: 2, removeOnRepair6: true } as CounterDef,
  'ru.HMG50': { id: 'ru.HMG50', nationality: 'ru', kind: 'sw', type: 'HMG', fp: 8, range: 16, pp: 5, rof: 3, repair: 2, removeOnRepair6: true } as CounterDef,
  'ja.HMG': { id: 'ja.HMG', nationality: 'ja', kind: 'sw', type: 'HMG', fp: 6, range: 14, pp: 4, rof: 3, b: 11, repair: 3, removeOnRepair6: true } as CounterDef,
  'ge.MTR': { id: 'ge.MTR', nationality: 'ge', kind: 'sw', type: 'MTR', ordnance: { caliber: 50, barrel: '*', minRange: 2, maxRange: 13 }, fp: 0, range: 13, pp: 5, rof: 3, repair: 1, removeOnRepair6: true } as CounterDef,
  'ge.MTR81s': { id: 'ge.MTR81s', nationality: 'ge', kind: 'gun', type: 'MTR', caliber: 81, barrel: '*', rof: 3, m: 11, targetSize: 'small', mount: 'NT', qsu: true, gunshield: false, ammo: { he: true, ap: false }, minRange: 2, maxRange: 60, repair: 1, removeOnRepair6: true } as CounterDef,
};
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

const testModule: RuleModule = {
  id: 'test.dm',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${i + 1}`, side: a.fortSide })) });
      },
    });
    r.action<Action & { id: string; hex: string; ent?: 'foxhole' }>({
      type: 'test.teleport',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex, ...(a.ent ? { pos: { ent: a.ent } } : {}) } });
      },
    });
  },
};
const game = (pieces: PieceSpec[], startPhase = 'PFPh', dice: number[] = [], modules = ASL) => makeEngine({ board: 'u', scenario: GE_RU, modules, extra: [testModule], counters: COUNTERS, startPhase, pieces, dice });
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
/** Ends phases (passing interrupts) until `phase` of `attacker`'s Player Turn. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 200 && !(s.phase === phase && s.attacker === attacker && s !== s0); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ?? legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

describe('Dismantled weapons (ASLRB A9.8)', () => {
  it('which weapons and their dm PP: a German MMG 2, HMG 2, a 5 PP mortar 3, the Japanese HMG 3, an 81mm mortar 5; never a Russian MMG; the Russian .50-cal yes', () => {
    const { engine, state } = game([
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
      { id: 'hmg', def: 'ge.HMG', side: 'ge', heldBy: 'g' },
      { id: 'mtr', def: 'ge.MTR', side: 'ge', heldBy: 'g' },
      { id: 'jhmg', def: 'ja.HMG', side: 'ge', heldBy: 'g' },
      { id: 'm81', def: 'ge.MTR81s', side: 'ge', heldBy: 'g' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK9' },
      { id: 'rmmg', def: 'ru.MMG', side: 'ru', heldBy: 'r' },
      { id: 'r50', def: 'ru.HMG50', side: 'ru', heldBy: 'r' },
    ]);
    const env = engine.env(state);
    const cap = (id: string) => dmCapable(env, state.pieces[id]!);
    expect(['mmg', 'hmg', 'mtr', 'jhmg', 'm81', 'r50'].map(cap)).toEqual([true, true, true, true, true, true]);
    expect(cap('lmg')).toBe(false);
    expect(cap('rmmg')).toBe(false);
    expect(['mmg', 'hmg', 'mtr', 'jhmg', 'm81'].map((id) => dmPp(env, state.pieces[id]!))).toEqual([2, 2, 3, 3, 5]);
    // A dismantled weapon's PP is the dm value.
    const s = act(engine, state, { type: 'dm.dismantle', sw: 'mmg' }).state;
    expect(ppOf(engine.env(s), s.pieces['mmg']!)).toBe(2);
    expect(check(engine, state, { type: 'dm.dismantle', sw: 'lmg' })).toMatch(/Not a weapon that may be dismantled/);
  });

  it('a conversion is a SW use with all its ROF: the MMG may not fire that phase; the squad fires one more SW, not two', () => {
    const { engine, state } = game([
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
      { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' },
      { id: 'lmg2', def: 'ge.LMG', side: 'ge', heldBy: 'g' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK8' },
    ]);
    const s = act(engine, state, { type: 'dm.dismantle', sw: 'mmg' }).state;
    expect(s.pieces['mmg']!.tags).toMatchObject({ dismantled: true, fire: 'prep' });
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uK8' } })).not.toBeNull();
    expect(check(engine, s, { type: 'dm.assemble', sw: 'mmg' })).toMatch(/fired this phase/);
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['lmg'], target: 'uK8' } })).toBeNull();
    expect(check(engine, s, { type: 'fire', decl: { units: [], sw: ['lmg', 'lmg2'], target: 'uK8' } })).toMatch(/at most two SW/);
    // Not in the Starter Kit.
    const sk = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' }], 'PFPh', [], SK);
    expect(check(sk.engine, sk.state, { type: 'dm.dismantle', sw: 'mmg' })).not.toBeNull();
  });

  it('a dm MMG of any other nationality may not fire; a German one fires as a German LMG, in the AFPh after moving too (A4.41 EXC)', () => {
    const am = makeEngine({
      board: 'u',
      scenario: { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] },
      modules: ASL,
      startPhase: 'PFPh',
      pieces: [{ id: 'a', def: 'am.666', side: 'am', hex: 'uK5' }, { id: 'mmg', def: 'am.MMG', side: 'am', heldBy: 'a', tags: { dismantled: true } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK8' }],
    });
    expect(check(am.engine, am.state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uK8' } })).toMatch(/dismantled: it may not fire/);
    const ge = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g', tags: { dismantled: true } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK8' }], 'PFPh', [6, 5]);
    const r = act(ge.engine, ge.state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uK8' } });
    expect((r.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number }).fp).toBe(3);
    // Moved, it fires as a LMG in the AFPh (a MMG that moved could not).
    const afph = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5', tags: { moved: true } }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g', tags: { dismantled: true, moved: true } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK8' }], 'AFPh');
    expect(check(afph.engine, afph.state, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uK8' } })).toBeNull();
  });

  it('a malfunctioned MMG may be dismantled, and is repaired while dm with its own repair number', () => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g', tags: { malf: true } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK9' }]);
    expect(check(engine, state, { type: 'dm.dismantle', sw: 'mmg' })).toBeNull();
    let s = act(engine, state, { type: 'dm.dismantle', sw: 'mmg' }).state;
    s = until(engine, s, 'RPh', 'ru');
    s = until(engine, s, 'RPh', 'ge');
    engine.forceDice(2);
    s = act(engine, s, { type: 'rally.repair', unit: 'g', sw: 'mmg' }).state;
    expect(s.pieces['mmg']!.tags['malf']).toBeUndefined();
    expect(s.pieces['mmg']!.tags['dismantled']).toBe(true);
  });

  it('across turns: dismantled in the PFPh the squad may not move; next turn it moves with it and reassembles in its DFPh; then the MMG fires at full', () => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK10' }]);
    let s = act(engine, state, { type: 'dm.dismantle', sw: 'mmg' }).state;
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).toBe('MPh');
    expect(check(engine, s, { type: 'move.start', units: ['g'] })).not.toBeNull();
    s = until(engine, s, 'MPh', 'ge');
    // Next German MPh: moves with 2 PP.
    expect(check(engine, s, { type: 'move.start', units: ['g'] })).toBeNull();
    s = until(engine, s, 'DFPh', 'ru');
    expect(check(engine, s, { type: 'dm.assemble', sw: 'mmg' })).toBeNull();
    s = act(engine, s, { type: 'dm.assemble', sw: 'mmg' }).state;
    expect(s.pieces['mmg']!.tags['dismantled']).toBeUndefined();
    s = until(engine, s, 'PFPh', 'ge');
    expect(s.pieces['mmg']!.tags['fire']).toBeUndefined();
    const r = act(engine, s, { type: 'fire', decl: { units: [], sw: ['mmg'], target: 'uK10' } });
    expect((r.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number }).fp).toBe(5);
  });
});

describe('Q&A to A9.8 & D6.1: no (dis)assembly aboard a vehicle', () => {
  it('a Passenger squad\'s MMG is neither dismantled nor reassembled aboard; out of the truck the next Player Turn it is', () => {
    const { engine, state } = game([
      { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uK5', tags: { vca: 0 } },
      { id: 'g', def: 'ge.467', side: 'ge', aboard: 'tr' },
      { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
      { id: 'hmg', def: 'ge.HMG', side: 'ge', heldBy: 'g', tags: { dismantled: true } },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK9' },
    ]);
    expect(check(engine, state, { type: 'dm.dismantle', sw: 'mmg' })).toMatch(/Not aboard a vehicle.*A9\.8 & D6\.1/);
    expect(check(engine, state, { type: 'dm.assemble', sw: 'hmg' })).toMatch(/Not aboard a vehicle/);
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === 'dm.dismantle' || a.type === 'dm.assemble')).toEqual([]);
    const out = { ...state, pieces: { ...state.pieces, g: { ...state.pieces['g']!, loc: { kind: 'hex' as const, hex: 'uK5' } } } };
    expect(check(engine, until(engine, out, 'PFPh', 'ge'), { type: 'dm.dismantle', sw: 'mmg' })).toBeNull();
  });
});

describe('The 76-82mm mortar dm and the foxhole (ASLRB A9.8, C9.2, B27.1)', () => {
  it('dismantled beneath a foxhole the 81mm mortar leaves it with its crew; reassembled, it may not', () => {
    const { engine, state } = game([{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK5' }, { id: 'm81', def: 'ge.MTR81s', side: 'ge', heldBy: 'c' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' }], 'PFPh');
    let s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'foxhole', hex: 'uK5', hidden: false, capacity: 1 }] }).state;
    s = act(engine, s, { type: 'test.teleport', id: 'c', hex: 'uK5', ent: 'foxhole' }).state;
    expect(fortCounters(engine.env(s))).toHaveLength(1);
    s = act(engine, s, { type: 'dm.dismantle', sw: 'm81' }).state;
    s = until(engine, s, 'MPh', 'ge');
    s = until(engine, s, 'MPh', 'ge');
    s = act(engine, s, { type: 'move.start', units: ['c'] }).state;
    expect(check(engine, s, { type: 'move.entrenchment', beneath: false })).toBeNull();
    s = act(engine, s, { type: 'move.entrenchment', beneath: false }).state;
    expect(check(engine, s, { type: 'move.step', to: 'uK6' })).toBeNull();
    // Not dismantled, the Gun moves only by manhandling, and never out of the foxhole.
    const g2 = game([{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK5' }, { id: 'm81', def: 'ge.MTR81s', side: 'ge', heldBy: 'c' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' }], 'MPh');
    let t = act(g2.engine, g2.state, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'foxhole', hex: 'uK5', hidden: false, capacity: 1 }] }).state;
    t = act(g2.engine, t, { type: 'test.teleport', id: 'c', hex: 'uK5', ent: 'foxhole' }).state;
    expect(check(g2.engine, t, { type: 'move.start', units: ['c'] })).toMatch(/manhandle it/);
    expect(check(g2.engine, t, { type: 'move.start', units: ['c'], manhandle: 'm81' })).toMatch(/may not leave it in play/);
  });

  it('at setup a weapon may start dm at its owner\'s option, only one that may be dismantled (A9.8)', () => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' }, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' }]);
    const env = engine.env(state);
    const q = (dm: string[]) => env.query('setup.illegal', { side: 'ge', todo: [], action: { type: 'setup.place', placements: {}, dm } as never }, null);
    expect(q(['mmg'])).toBeNull();
    expect(q(['lmg'])).toMatch(/may not start dismantled/);
  });

  it('a dm 81mm mortar may not fire', () => {
    const { engine, state } = game([{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK5' }, { id: 'm81', def: 'ge.MTR81s', side: 'ge', heldBy: 'c', tags: { dismantled: true } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK9' }]);
    expect(check(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm81', target: 'uK9', targetType: 'ATT' } })).toMatch(/dismantled/);
  });
});
