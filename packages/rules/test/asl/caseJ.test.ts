import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, redactState, shotOutlook, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { facingOf } from '../../src/sk3/facing';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * C6.17 and its EX: a tank spends its MP entering a hex in the Gun's LOS for the first time (8 MP into woods here, the EX's
 * five into W6). The first Defensive First Fire shot uses 3½ of them to take Case J alone; each later shot at least one
 * more, so the Gun fires there at most once per MP left after the 3½ (the EX: five MP, then "only one more time").
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
// A building in K4 hides K5 from the Guns in K3; the woods in L4 cost the tank 8 MP.
const TERRAIN = { uK4: { terrain: 'building-stone', obstacleHeight: 1.5 }, uL4: { terrain: 'woods' } };

function drive(modules: RuleModule[]) {
  const gun = (id: string, crew: string): PieceSpec[] => [
    { id: crew, def: 'ge.228c', side: 'ge', hex: 'uK3' },
    { id, def: 'ge.AT75L', side: 'ge', heldBy: crew, tags: { ca: 0 } },
  ];
  const { engine, state } = makeEngine({ board: 'u', terrain: TERRAIN as never, scenario: SCENARIO as never, modules, startPhase: 'MPh', pieces: [...gun('g1', 'c1'), ...gun('g2', 'c2'), { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } }, { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' }], counters: { [CZ_DEF_ID]: CZ_DEF }, dice: Array(20).fill(6) });
  const pass = (s: GameState) => {
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    return s;
  };
  let s = pass(act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state);
  s = act(engine, s, { type: 'move.step', to: 'uL4' }).state;
  // Both Guns' Covered Arcs turned to L4 beforehand: no Case A.
  const ca = [0, 1, 2, 3, 4, 5].find((c) => !shotOutlook(engine.env({ ...s, pieces: { ...s.pieces, g1: { ...s.pieces['g1']!, tags: { ...s.pieces['g1']!.tags, ca: c } } } }), { weapon: 'g1', target: 'uL4', targetType: 'VTT' }, 'first', 'ge').illegal)!;
  s = { ...s, pieces: { ...s.pieces, g1: { ...s.pieces['g1']!, tags: { ...s.pieces['g1']!.tags, ca } }, g2: { ...s.pieces['g2']!, tags: { ...s.pieces['g2']!.tags, ca } } } };
  return { engine, s };
}
const caseJ = (engine: Engine, s: GameState, weapon: string) => shotOutlook(engine.env(s), { weapon, target: 'uL4', targetType: 'VTT' }, 'first', 'ge');
const withUsed = (s: GameState, used: Record<string, number>, key: string): GameState => ({ ...s, ext: { ...s.ext, 'asl.caseJ': { key, used } } });

describe('C6.17: the MP of one Location and the Defensive First Fire shots at a moving vehicle there', () => {
  it('the first shot takes Case J alone (3½ MP used); later shots one MP each; none once less than one MP is left', () => {
    const { engine, s } = drive(ASL);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(caseJ(engine, s, 'g1').parts.find((p) => p.startsWith('Case J'))).toMatch(/^Case J: \+2 /);
    // The shot (a 12: a miss) is credited 3½ MP of L4's 8.
    const r = act(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'g1', target: 'uL4', targetType: 'VTT' } });
    const ledger = r.state.ext['asl.caseJ'] as { key: string; used: Record<string, number> };
    expect(ledger.used).toEqual({ g1: 3.5 });
    expect(redactState(engine, r.state, 'ru').ext['asl.caseJ']).toBeUndefined();
    expect(redactState(engine, r.state, 'ge').ext['asl.caseJ']).toEqual(ledger);
    // A weapon with 7½ of the 8 used is refused; with 7 used it fires its last shot.
    expect(caseJ(engine, withUsed(s, { g2: 7.5 }, ledger.key), 'g2').illegal).toMatch(/C6\.17/);
    expect(caseJ(engine, withUsed(s, { g2: 7 }, ledger.key), 'g2').illegal).toBeNull();
    // The other Gun's own first shot is still Case J alone.
    expect(caseJ(engine, r.state, 'g2').illegal).toBeNull();
  });

  it('one MP spent in the Location: one shot, at Case J2 (C6.12; minimum once per hex)', () => {
    const { engine, s } = drive(ASL);
    const ms = s.ext['sk1.move'] as { trail: { hex: string; mp: number }[]; mfHere: number };
    const one: GameState = { ...s, ext: { ...s.ext, 'sk1.move': { ...ms, trail: [{ hex: 'uK5', mp: 1 }, { hex: 'uL4', mp: 1 }], mfHere: 1 } } };
    const r = act(engine, one, { type: 'defFire.ordnance', shot: { weapon: 'g1', target: 'uL4', targetType: 'VTT' } });
    const shot = r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { explain: { label: string }[] };
    expect(shot.explain.map((e) => e.label).find((l) => l.startsWith('Case J'))).toMatch(/^Case J: \+4 moving vehicle \(1 MP in your LOS\)/);
    expect((r.state.ext['asl.caseJ'] as { used: Record<string, number> }).used).toEqual({ g1: 1 });
  });

  it('the Starter Kit counts every MP of the Location for each shot, with no such limit', () => {
    const { engine, s } = drive(SK);
    expect(caseJ(engine, withUsed(s, { g2: 7.5 }, 'x'), 'g2').illegal).toBeNull();
  });

  it('the record is gone when the phase ends; next Player Turn the Gun fires at the stopped tank without Case J', () => {
    const { engine, s } = drive(ASL);
    let t = act(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'g1', target: 'uL4', targetType: 'VTT' } }).state;
    expect(t.ext['asl.caseJ']).toBeDefined();
    for (let i = 0; i < 40 && t.phase === 'MPh'; i++) {
      const d = engine.currentDecision(t)!;
      const legal = engine.legalActions(t, d.owner);
      t = act(engine, t, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'move.end') ?? legal.find((a) => a.type === 'endPhase')!).state;
    }
    expect(t.phase).not.toBe('MPh');
    expect(t.ext['asl.caseJ']).toBeUndefined();
    // Into the German Player Turn: the Gun that did not fire Prep Fires at the tank.
    for (let i = 0; i < 80 && !(t.phase === 'PFPh' && t.attacker === 'ge'); i++) {
      const d = engine.currentDecision(t)!;
      const legal = engine.legalActions(t, d.owner);
      t = act(engine, t, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    expect([t.phase, t.attacker]).toEqual(['PFPh', 'ge']);
    const pf = shotOutlook(engine.env(t), { weapon: 'g2', target: 'uL4', targetType: 'VTT' }, 'prep', 'ge');
    expect(pf.illegal).toBeNull();
    expect(pf.parts.some((p) => p.startsWith('Case J'))).toBe(false);
  });
});

describe('C6.17: "or ... may be applied in increments to a series of shots at it"', () => {
  const split = (engine: Engine, s: GameState, weapon: string) => shotOutlook(engine.env(s), { weapon, target: 'uL4', targetType: 'VTT', mpSplit: true }, 'first', 'ge');
  const label = (r: { events: { type: string; payload: unknown }[] }) =>
    (r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { explain: { label: string }[] }).explain.map((e) => e.label).find((l) => l.startsWith('Case J'));

  it('a split shot is credited one MP: Case J2 first, then J1, J1, J, J (the EX\'s five MP), one shot per MP', () => {
    const { engine, s } = drive(ASL);
    expect(split(engine, s, 'g1').illegal).toBeNull();
    let t = s;
    const drm: string[] = [];
    for (let k = 0; k < 8; k++) {
      // Split while that changes the credit; once the best Case J needs only one MP, a plain shot is the same thing.
      const splits = !split(engine, t, 'g1').illegal;
      expect(splits).toBe(k < 3);
      const r = act(engine, t, { type: 'defFire.ordnance', shot: { weapon: 'g1', target: 'uL4', targetType: 'VTT', ...(splits ? { mpSplit: true as const } : {}) } });
      drm.push(label(r)!.split(' ')[2]!);
      expect((r.state.ext['asl.caseJ'] as { used: Record<string, number> }).used).toEqual({ g1: k + 1 });
      // The next shot from the same state but for the ROF/Intensive Fire that would allow it: only the ledger is carried.
      t = { ...t, ext: { ...t.ext, 'asl.caseJ': r.state.ext['asl.caseJ'] } };
    }
    expect(drm).toEqual(['+4', '+3', '+3', '+2', '+2', '+2', '+2', '+2']);
    expect(caseJ(engine, t, 'g1').illegal).toMatch(/C6\.17/);
  });

  it('refused where it changes nothing (one MP in the Location), and in the Starter Kit', () => {
    const { engine, s } = drive(ASL);
    const ms = s.ext['sk1.move'] as { trail: { hex: string; mp: number }[]; mfHere: number };
    const one: GameState = { ...s, ext: { ...s.ext, 'sk1.move': { ...ms, trail: [{ hex: 'uK5', mp: 1 }, { hex: 'uL4', mp: 1 }], mfHere: 1 } } };
    expect(split(engine, one, 'g1').illegal).toMatch(/C6\.17/);
    // "must, if engaging in a Gun Duel" minimize: no split while a duel's shots are resolved.
    expect(split(engine, { ...s, ext: { ...s.ext, 'asl.gunDuel.resolving': true } }, 'g1').illegal).toMatch(/Gun Duel/);
    const sk = drive(SK);
    expect(split(sk.engine, sk.s, 'g1').illegal).toMatch(/full ASL/);
  });
});

describe('C6.17: the MP "expended by that target (in its current Target Facing, if an AFV) in that Location"', () => {
  // The tank in L4 spent 2 MP there, then turned (1 MP): the trail keeps the VCA after each expenditure.
  const turned = (s: GameState, from: number, to: number): GameState => {
    const ms = s.ext['sk1.move'] as { trail: { hex: string; mp: number; vca?: number }[]; mfHere: number };
    const trail = [{ hex: 'uK5', mp: 1, vca: from }, { hex: 'uL4', mp: 2, vca: from }, { hex: 'uL4', mp: 1, vca: to }];
    return { ...s, ext: { ...s.ext, 'sk1.move': { ...ms, trail, mfHere: 3 } }, pieces: { ...s.pieces, t34: { ...s.pieces['t34']!, tags: { ...s.pieces['t34']!.tags, vca: to, ca: to } } } };
  };
  /** Two VCA changes of one hexspine from `from`: one keeping the hull Target Facing toward the Guns in K3, one changing it. */
  function turns(engine: Engine, s: GameState) {
    const map = (engine.env(s).statics as { map: { hex(id: string): { cube: { q: number; r: number; s: number } } | undefined } }).map;
    const af = { front: 9, side: 6, rear: 4 };
    const f = (vca: number) => facingOf(map.hex('uL4')!.cube, vca, map.hex('uK3')!.cube, af);
    for (let a = 0; a < 6; a++) {
      const same = [1, 5].map((d) => (a + d) % 6).find((b) => f(b) === f(a));
      const other = [1, 5].map((d) => (a + d) % 6).find((b) => f(b) !== f(a));
      if (same !== undefined && other !== undefined) return { from: a, same, other };
    }
    throw new Error('no such VCA');
  }
  const fire = (engine: Engine, s: GameState) => {
    const r = act(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'g1', target: 'uL4', targetType: 'VTT' } });
    // A tank facing the Gun may answer with a Gun Duel (C2.2401): it declines.
    return engine.currentDecision(r.state)?.kind === 'gunDuel' ? act(engine, r.state, { type: 'gunDuel.decline' }) : r;
  };

  it('a turn that changes the Target Facing toward the Gun leaves only the MP since it: one shot; the same facing keeps all three', () => {
    const { engine, s } = drive(ASL);
    const t = turns(engine, s);
    // Facing changed: one MP in this Target Facing. The first shot is credited it, and a second is refused.
    const changed = turned(s, t.from, t.other);
    const r1 = fire(engine, changed);
    expect((r1.state.ext['asl.caseJ'] as { used: Record<string, number> }).used).toEqual({ g1: 1 });
    expect(caseJ(engine, { ...changed, ext: { ...changed.ext, 'asl.caseJ': r1.state.ext['asl.caseJ'] } }, 'g1').illegal).toMatch(/C6\.17/);
    // Facing kept: the three MP of L4 count; the first shot takes 1½ (Case J1), and another shot is still allowed.
    const kept = turned(s, t.from, t.same);
    const r2 = fire(engine, kept);
    expect((r2.state.ext['asl.caseJ'] as { used: Record<string, number> }).used).toEqual({ g1: 1.5 });
    expect(caseJ(engine, { ...kept, ext: { ...kept.ext, 'asl.caseJ': r2.state.ext['asl.caseJ'] } }, 'g1').illegal).toBeNull();
  });

  it('the MP spent before the turn still count for Restricted/Limited Aim (C6.11, C6.12: continuous LOS): Case J1, not J2', () => {
    const { engine, s } = drive(ASL);
    const t = turns(engine, s);
    const r = fire(engine, turned(s, t.from, t.other));
    const shot = r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { explain: { label: string }[] };
    expect(shot.explain.map((e) => e.label).find((l) => l.startsWith('Case J'))).toMatch(/^Case J: \+3 /);
  });

  it('a real move records the VCA in full ASL only; the Starter Kit trail is unchanged', () => {
    const { s } = drive(ASL);
    const trail = (s.ext['sk1.move'] as { trail: { vca?: number }[] }).trail;
    expect(trail.every((e) => e.vca === 0)).toBe(true);
    const sk = drive(SK);
    expect((sk.s.ext['sk1.move'] as { trail: object[] }).trail.every((e) => !('vca' in e))).toBe(true);
  });
});
