import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, captureDrm, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Capture in CC (ASLRB A20.22, A20.221, A19.35) with the A20.22 EX and the Close Combat Comprehensive Example's G3. Board u
 * is Open Ground (no Ambush); the Germans are the ATTACKER and advanced into uO5. Fixture Kill Numbers: 1:2 is 4, 1:1 is 5.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = {
  'ge.838': { id: 'ge.838', nationality: 'ge', kind: 'squad', quality: 'E', fp: 8, range: 3, morale: 8, brokenMorale: 8, selfRally: false, assaultFire: true, elrExempt: true, reducesTo: 'ge.338h' } as CounterDef,
  'ge.338h': { id: 'ge.338h', nationality: 'ge', kind: 'hs', quality: 'E', fp: 3, range: 3, morale: 8, brokenMorale: 8, selfRally: false, assaultFire: true, elrExempt: true } as CounterDef,
};
function game(pieces: PieceSpec[], dice: number[]) {
  const g = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'APh', pieces, counters: COUNTERS, dice, hexMarkers: { uO5: { cc: true } } });
  let s = act(g.engine, g.state, { type: 'endPhase' }).state;
  for (let i = 0; i < 10 && ['ccAnnounce', 'ccArrange', 'ccHex'].includes(g.engine.currentDecision(s)?.kind ?? ''); i++) {
    const legal = g.engine.legalActions(s, g.engine.currentDecision(s)!.owner);
    s = act(g.engine, s, legal.find((a) => a.type === 'cc.announced' || a.type === 'cc.arranged' || a.type === 'cc.chooseHex')!).state;
  }
  return { engine: g.engine, state: s };
}
const ev = <T,>(events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as T);
const ge = (id: string, def = 'ge.467'): PieceSpec => ({ id, def, side: 'ge', hex: 'uO5', tags: { advancedInto: 'uO5' } });
const ru = (id: string, def = 'ru.447', hex = 'uO5'): PieceSpec => ({ id, def, side: 'ru', hex });
const declare = (engine: Engine, s: GameState, attacks: unknown[]) => act(engine, s, { type: 'cc.declare', attacks });

describe('A20.22: the capture attempt', () => {
  it('the A20.22 EX: an 8-3-8 at 1-2 against two 4-2-6 and a 4-4-7, Original 3: both 4-2-6 captured, one HS of the 4-4-7', () => {
    const { engine, state } = game([ge('g', 'ge.838'), ru('c1', 'ru.426'), ru('c2', 'ru.426'), ru('s')], [1, 2]);
    let t = declare(engine, state, [{ attackers: ['g'], targets: ['c1', 'c2', 's'], capture: true }]);
    t = declare(engine, t.state, []);
    const s = t.state;
    // -1 vs the Inexperienced Conscripts (A19.35): Final 2 < 4; +1 vs the 4-4-7: Final 4 = 4.
    const attack = ev<{ targetDrm: Record<string, number>; result: string }>(t.events, 'sk1.cc.attack')[0]!;
    expect(attack.targetDrm).toEqual({ c1: -1, c2: -1, s: 1 });
    expect(s.pieces['c1']).toMatchObject({ defId: 'x.unarmed', loc: { kind: 'guarded', by: 'g' } });
    expect(s.pieces['c2']).toMatchObject({ defId: 'x.unarmed', loc: { kind: 'guarded', by: 'g' } });
    // "the Russian 4-4-7 is exchanged for two HS (one of which is captured)".
    expect(s.pieces['s']).toMatchObject({ defId: 'ru.247', loc: { kind: 'hex', hex: 'uO5' } });
    const half = Object.values(s.pieces).find((p) => p.id.startsWith('s.c'))!;
    expect(half).toMatchObject({ defId: 'x.unarmedh', loc: { kind: 'guarded', by: 'g' }, tags: { wasDef: 'ru.247' } });
    expect(ev<{ kind: string; vp: number }>(t.events, 'sk1.casualty').filter((c) => c.kind === 'captured').map((c) => c.vp)).toEqual([2, 2, 1]);
  });

  it('two units at the Kill Number: the defender gives up one, as the Location ends (A20.22)', () => {
    // A 4-6-7 at 1-2 against two 4-4-7: DR 3 +1 = 4 for both.
    const { engine, state } = game([ge('g'), ru('a'), ru('b')], [1, 2]);
    let s = declare(engine, state, [{ attackers: ['g'], targets: ['a', 'b'], capture: true }]).state;
    s = declare(engine, s, []).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.captureChoice', owner: 'ru', data: { units: ['a', 'b'] } });
    expect(engine.legalActions(s, 'ru').map((a) => a['unit'])).toEqual(['a', 'b']);
    s = act(engine, s, { type: 'capture.choose', unit: 'b' }).state;
    expect(s.pieces['a']).toMatchObject({ defId: 'ru.447', loc: { kind: 'hex' } });
    expect(s.pieces['b']).toMatchObject({ defId: 'ru.247', loc: { kind: 'hex' } });
    expect(Object.values(s.pieces).filter((p) => p.loc.kind === 'guarded').map((p) => p.defId)).toEqual(['x.unarmedh']);
  });

  it('G3: the Russian\'s Original 4 eliminates the 4-6-7, so the 4-2-6 is not captured (A20.221)', () => {
    // The German at 1:1 -1 vs Inexperienced: Original 6, Final 5 = Kill 5: one HS captured; the Russian at 1:1: 4 < 5.
    const { engine, state } = game([ge('g'), ru('c', 'ru.426')], [3, 3, 2, 2]);
    let s = declare(engine, state, [{ attackers: ['g'], targets: ['c'], capture: true }]).state;
    const t = declare(engine, s, [{ attackers: ['c'], targets: ['g'] }]);
    s = t.state;
    expect(s.pieces['g']!.loc.kind).toBe('eliminated');
    expect(s.pieces['c']).toMatchObject({ defId: 'ru.426', loc: { kind: 'hex', hex: 'uO5' } });
    expect(Object.values(s.pieces).filter((p) => p.loc.kind === 'guarded')).toEqual([]);
    expect(ev(t.events, 'asl.capture.void')).toHaveLength(1);
  });

  it('G3 as played: one HS captured; the German squad is its Guard and its CC FP is halved next time (A20.52)', () => {
    const { engine, state } = game([ge('g'), ru('c', 'ru.426')], [3, 3, 6, 6]);
    let s = declare(engine, state, [{ attackers: ['g'], targets: ['c'], capture: true }]).state;
    s = declare(engine, s, [{ attackers: ['c'], targets: ['g'] }]).state;
    expect(s.pieces['c']).toMatchObject({ defId: 'ru.226' });
    expect(Object.values(s.pieces).filter((p) => p.loc.kind === 'guarded').map((p) => [p.defId, (p.loc as { by: string }).by])).toEqual([['x.unarmedh', 'g']]);
    expect(engine.env(s).query('cc.attackFp', { unit: 'g' }, 4)).toBe(2);
  });

  it('the capture DRM: -1 vs a Green squad alone, +1 when an unbroken leader is with it (A19.3, A19.35)', () => {
    const counters: Record<string, CounterDef> = { ...COUNTERS, 'ru.436g': { id: 'ru.436g', nationality: 'ru', kind: 'squad', quality: 'G', fp: 4, range: 3, morale: 6, brokenMorale: 6, selfRally: false, assaultFire: false, elrExempt: false } as CounterDef };
    const g = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'APh', counters, pieces: [ru('a', 'ru.436g', 'uB2'), ru('b', 'ru.436g', 'uB3'), { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uB3' }] });
    expect(captureDrm(g.engine.env(g.state), 'a')).toBe(-1);
    expect(captureDrm(g.engine.env(g.state), 'b')).toBe(1);
  });
});

const playUntil = (engine: Engine, s0: GameState, pred: (s: GameState) => boolean) => {
  let s = s0;
  for (let i = 0; i < 400 && !pred(s); i++) {
    const d = engine.currentDecision(s)!;
    const l = engine.legalActions(s, d.owner);
    const a = ['defPass', 'move.end', 'endPhase', 'rally.done', 'rout.volBreakDone', 'advance.done', 'cc.arranged', 'cc.announced', 'cc.stay', 'escape.done', 'prisoners.chooseGuard', 'surrender.accept'].map((t) => l.find((x) => x.type === t)).find(Boolean) ?? l.find((x) => x.type === 'cc.declare' && (x['attacks'] as unknown[]).length === 0) ?? l[0]!;
    s = act(engine, s, a).state;
  }
  return s;
};

describe('A20.5 "captor\'s choice if more than one capturing unit"', () => {
  it('two 4-6-7 capture a 4-2-6: the German chooses its Guard', () => {
    // 8 FP vs 4 at 2:1, Kill 7; -1 vs the Conscript: Original 6, Final 5: captured.
    const { engine, state } = game([ge('g'), ge('h'), ru('c', 'ru.426')], [3, 3, ...new Array(30).fill(6)]);
    let s = declare(engine, state, [{ attackers: ['g', 'h'], targets: ['c'], capture: true }]).state;
    s = declare(engine, s, []).state;
    for (let i = 0; i < 4 && engine.currentDecision(s)?.kind !== 'asl.guardChoice'; i++) {
      const l = engine.legalActions(s, engine.currentDecision(s)!.owner);
      const a = l.find((x) => x.type === 'cc.stay' || x.type === 'endPhase');
      if (!a) break;
      s = act(engine, s, a).state;
    }
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.guardChoice', owner: 'ge', data: { units: ['c'], candidates: ['g', 'h'] } });
    s = act(engine, s, { type: 'prisoners.chooseGuard', to: 'h' }).state;
    expect(s.pieces['c']!.loc).toEqual({ kind: 'guarded', by: 'h' });
  });
});

describe('Across turns: a CC capture played into the next Player Turn (A20.5, A20.53)', () => {
  it('the Guard and its prisoner move together; the Guard fires; nothing of the capture is left', () => {
    const { engine, state } = game([ge('g'), ru('c', 'ru.426'), ru('far', 'ru.447', 'uO1')], [1, 2, ...new Array(300).fill(4)]);
    let s = declare(engine, state, [{ attackers: ['g'], targets: ['c'], capture: true }]).state;
    s = declare(engine, s, []).state;
    expect(s.pieces['c']!.loc).toEqual({ kind: 'guarded', by: 'g' });
    s = playUntil(engine, s, (x) => x.attacker === 'ge' && x.phase === 'MPh' && x.turn === 2);
    expect(s.ext['asl.prisoners']).toBeUndefined();
    expect(s.ext['asl.capture.choices']).toBeUndefined();
    s = act(engine, s, { type: 'move.start', units: ['g'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uP5' }).state;
    expect(s.pieces['c']!.loc).toEqual({ kind: 'guarded', by: 'g' });
    for (const p of Object.values(s.pieces)) for (const t of ['escaping', 'escapeFrom']) expect(p.tags[t]).toBeUndefined();
  });
});

describe('A20.22 in a sequential CC (A11.31): the defender\'s choice before the next attack', () => {
  it('a German AFV in the Location: the capture at the Kill Number is chosen at once, the CC then goes on', () => {
    const { engine, state } = game([ge('g'), { id: 't', def: 'ge.pzivf2', side: 'ge', hex: 'uO5', tags: { vca: 0, tca: 0 } }, ru('a'), ru('b')], [1, 2, 1, 2, ...new Array(30).fill(6)]);
    let s = state;
    for (let i = 0; i < 8; i++) {
      const d = engine.currentDecision(s)!;
      if (d.kind === 'asl.captureChoice') break;
      if (d.kind !== 'ccDeclare') break;
      const mine = d.owner === 'ge' ? [{ attackers: ['g'], targets: ['a', 'b'], capture: true }] : [];
      const err = engine.validate(s, { type: 'cc.declare', attacks: mine, side: d.owner, decisionId: d.id } as never);
      s = act(engine, s, { type: 'cc.declare', attacks: err ? [] : mine }).state;
    }
    const d = engine.currentDecision(s);
    if (d?.kind === 'asl.captureChoice') {
      expect(d).toMatchObject({ owner: 'ru', data: { units: ['a', 'b'], resume: 'run' } });
      s = act(engine, s, { type: 'capture.choose', unit: 'a' }).state;
      expect(Object.values(s.pieces).filter((p) => p.loc.kind === 'guarded')).toHaveLength(1);
      expect(engine.currentDecision(s)?.kind).not.toBe('asl.captureChoice');
    } else expect.fail(`no choice: ${d?.kind}`);
  });
});
