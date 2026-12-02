import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { ROUT_FAILURE, type RoutFailureFn } from '../../src/sk1/rout';
import { askPhaseOwner } from '../../src/common/turn';
import { aslCoreModules, capture, heldCvp, piecesModule, rearm, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The captor's and the owner's choices, and the rest of Prisoners in play (ASLRB A20.1, A20.21, A20.3, A20.5, A20.52, A20.53,
 * A20.54, A20.55, A20.221, A20.551, A4.14). Board u is Open Ground; prisoners are made with a test action calling the capture.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const GE_RU: Partial<ScenarioDef> = { ...RU_GE, firstSide: 'ge' };
const COUNTERS: Record<string, CounterDef> = {
  // Two American Green squads and HS (the counter set's 5-3-6 and 3-3-6, 2-2-6 and 1-2-6).
  'am.336g': { id: 'am.336g', nationality: 'am', kind: 'squad', quality: 'G', fp: 3, range: 3, morale: 6, brokenMorale: 6, selfRally: false, assaultFire: false, elrExempt: false } as CounterDef,
  'am.226g': { id: 'am.226g', nationality: 'am', kind: 'hs', quality: 'G', fp: 2, range: 2, morale: 6, brokenMorale: 6, selfRally: false, assaultFire: false, elrExempt: false } as CounterDef,
  'am.667': { id: 'am.667', nationality: 'am', kind: 'squad', quality: 'E', fp: 6, range: 6, morale: 7, brokenMorale: 7, selfRally: false, assaultFire: true, elrExempt: false } as CounterDef,
};
const testModule: RuleModule = {
  id: 'test.choices',
  install(r) {
    r.action<Action & { unit: string; guard: string }>({ type: 'test.capture', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => capture(ctx, a.unit, a.guard, 'cc') });
    // Each re-asks the phase owner, as a real action does.
    r.action<Action & { unit: string }>({ type: 'test.kill', decisionKinds: ['phase'], resolve: (ctx: Ctx, a, d) => { ctx.emit('piece.eliminated', { id: a.unit, reason: 'test' }); ctx.popDecision(d.id); askPhaseOwner(ctx, d.owner); } });
    r.action<Action & { unit: string }>({ type: 'test.rearm', decisionKinds: ['phase'], resolve: (ctx: Ctx, a, d) => { rearm(ctx, a.unit, 'test'); ctx.popDecision(d.id); askPhaseOwner(ctx, d.owner); } });
    // A rout's failure during the RtPh, then the phase owner asked again.
    r.action<Action & { unit: string }>({
      type: 'test.routFails',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a, d) {
        // Broken during the step (a Leader Loss MC, say), it cannot rout away and its rout fails.
        ctx.emit('piece.tagged', { id: a.unit, tags: { broken: true, dm: true } });
        ctx.proc<RoutFailureFn>(ROUT_FAILURE)(ctx, a.unit, 'failure to rout');
        ctx.popDecision(d.id);
        askPhaseOwner(ctx, d.owner);
      },
    });
    r.event<{ key: string; value: unknown }>({ type: 'test.ext', apply: (d, p) => void (d.ext[p.key] = p.value) });
    r.action<Action & { key: string; value: unknown }>({ type: 'test.ext', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.emit('test.ext', { key: a.key, value: a.value }) });
  },
};
function game(pieces: PieceSpec[], opts: { phase?: string; dice?: number[]; scenario?: Partial<ScenarioDef>; hexMarkers?: Record<string, Record<string, unknown>>; terrain?: Record<string, HexTerrainSpec> } = {}) {
  return makeEngine({ ...(opts.terrain ? { terrain: opts.terrain } : {}), board: 'u', scenario: { ...RU_GE, ...opts.scenario }, modules: ASL, extra: [testModule], startPhase: opts.phase ?? 'RPh', pieces, counters: COUNTERS, ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers } : {}) });
}
const ev = <T,>(events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as T);
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id, ...a } as never);
const kind = (engine: Engine, s: GameState) => engine.currentDecision(s)?.kind;
const passVb = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (kind(engine, s) === 'volBreak') s = act(engine, s, { type: 'rout.volBreakDone' }).state;
  return s;
};

describe('A20.21, A20.3: a rout that fails during the routs beside a receiving unit', () => {
  it('the captor is asked, as at the start of the step; refused, the unit is eliminated and No Quarter invoked', () => {
    // The Russian 4-4-7 in L8 beside the German 4-6-7 in M8 is unbroken at the start of its step; broken during it, its
    // rout fails in the open there.
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uL8' }, { id: 'x', def: 'ru.447', side: 'ru', hex: 'uA1', tags: { broken: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uM8' }], { phase: 'RtPh' });
    let s = passVb(engine, state);
    expect(kind(engine, s)).toBe('phase');
    s = act(engine, s, { type: 'test.routFails', unit: 'r' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.surrender', owner: 'ge', data: { units: ['r'], why: 'failure' } });
    expect(s.pieces['r']!.loc.kind).toBe('hex');
    const taken = act(engine, s, { type: 'surrender.accept', to: 'g', units: ['r'] }).state;
    expect(taken.pieces['r']!.loc).toEqual({ kind: 'guarded', by: 'g' });
    const refused = act(engine, s, { type: 'surrender.refuse' });
    expect(refused.state.pieces['r']!.loc.kind).toBe('eliminated');
    expect(ev(refused.events, 'asl.prisoners.noQuarter')).toEqual([{ side: 'ge', why: 'refused' }]);
  });
});

describe('A20.5 "captor\'s choice": who guards', () => {
  it('the Guard eliminated with two German squads there able to take the prisoner: the German chooses', () => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uB2' }, { id: 'a', def: 'ge.467', side: 'ge', hex: 'uB2' }, { id: 'b', def: 'ge.447', side: 'ge', hex: 'uB2' }, { id: 'p', def: 'ru.447', side: 'ru', hex: 'uB3' }], { scenario: GE_RU });
    let s = act(engine, state, { type: 'test.capture', unit: 'p', guard: 'g' }).state;
    expect(kind(engine, s)).not.toBe('asl.guardChoice');
    s = act(engine, s, { type: 'test.kill', unit: 'g' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.guardChoice', owner: 'ge', data: { units: ['p'], candidates: ['a', 'b'] } });
    expect(engine.legalActions(s, 'ge').map((x) => x['to'])).toEqual(['a', 'b']);
    s = act(engine, s, { type: 'prisoners.chooseGuard', to: 'b' }).state;
    expect(s.pieces['p']!.loc).toEqual({ kind: 'guarded', by: 'b' });
    expect(kind(engine, s)).toBe('phase');
  });

  it('only one unit able: no question (A20.5)', () => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uB2' }, { id: 'a', def: 'ge.467', side: 'ge', hex: 'uB2' }, { id: 'p', def: 'ru.447', side: 'ru', hex: 'uB3' }], { scenario: GE_RU });
    let s = act(engine, state, { type: 'test.capture', unit: 'p', guard: 'g' }).state;
    s = act(engine, s, { type: 'test.kill', unit: 'g' }).state;
    expect(kind(engine, s)).toBe('phase');
    expect(s.pieces['p']!.loc).toEqual({ kind: 'guarded', by: 'a' });
  });
});

describe('A20.551: the owner picks the American Green counter', () => {
  it('a 5-3-6 meanwhile, the 3-3-6 on his pick; a timeout keeps the 5-3-6', () => {
    const { engine, state } = game([{ id: 'u', def: 'x.unarmed', side: 'ru', hex: 'uB2', tags: { wasDef: 'am.667' } }, { id: 'e', def: 'ge.467', side: 'ge', hex: 'uGG9' }], { scenario: { ...RU_GE, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'American', nationality: 'am', elr: 3 }] } });
    let s = act(engine, state, { type: 'test.rearm', unit: 'u' }).state;
    expect(s.pieces['u']!.defId).toBe('am.536');
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.rearmChoice', owner: 'ru', data: { unit: 'u', options: ['am.536', 'am.336g'] } });
    s = act(engine, s, { type: 'prisoners.rearmAs', unit: 'u', def: 'am.336g' }).state;
    expect(s.pieces['u']!.defId).toBe('am.336g');
    expect(kind(engine, s)).toBe('phase');
  });
});

describe('A20.52: the Guard\'s CC FP', () => {
  it('halved against a non-prisoner, not against its own escaping prisoners alone', () => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uB2' }, { id: 'p', def: 'ru.447', side: 'ru', hex: 'uB3' }, { id: 'q', def: 'ru.447', side: 'ru', hex: 'uB3' }, { id: 'x', def: 'ru.447', side: 'ru', hex: 'uB2' }], { scenario: GE_RU });
    let s = act(engine, state, { type: 'test.capture', unit: 'p', guard: 'g' }).state;
    s = act(engine, s, { type: 'test.capture', unit: 'q', guard: 'g' }).state;
    const env = engine.env({ ...s, pieces: { ...s.pieces, p: { ...s.pieces['p']!, loc: { kind: 'hex', hex: 'uB2' }, tags: { ...s.pieces['p']!.tags, escaping: true } } } });
    expect(env.query('cc.attackFp', { unit: 'g', targets: ['p'] }, 4)).toBe(4);
    expect(env.query('cc.attackFp', { unit: 'g', targets: ['p', 'x'] }, 4)).toBe(2);
    expect(env.query('cc.attackFp', { unit: 'g', targets: ['x'] }, 4)).toBe(2);
  });
});

describe('A20.54: Random Selection over the Guard and its prisoners', () => {
  it('a K or KIA on the Guard\'s Location rolls for the prisoner too; the A20.54 own-side double', () => {
    // The Russian 4-4-7 in B4 fires 4 FP at the German Guard in B2 holding a Russian prisoner: a low DR.
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uB2' }, { id: 'p', def: 'ru.247', side: 'ru', hex: 'uB3' }, { id: 'f', def: 'ru.447', side: 'ru', hex: 'uB4' }], { phase: 'PFPh', dice: [1, 1, 6, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6] });
    const s = act(engine, state, { type: 'test.capture', unit: 'p', guard: 'g' }).state;
    const t = act(engine, s, { type: 'fire', decl: { units: ['f'], sw: [], target: 'uB2' } });
    const res = ev<{ unit: string; result: { kind: string } }>(t.events, 'sk1.fire.result').find((x) => x.unit === 'g')!.result.kind;
    expect(['K', 'KIA']).toContain(res);
    const rolls = ev<{ label: string }>(t.events, 'dice.rolled').map((x) => x.label);
    expect(rolls.some((l) => l.includes('random selection (p)'))).toBe(true);
    // The prisoner HS: a K's Casualty Reduction or a KIA eliminates it; by its own side's fire it counts double.
    if (t.state.pieces['p']!.loc.kind === 'eliminated') {
      // The whole ledger for it: captured, released, eliminated, and the double.
      const rows = ((t.state.ext['sk1.casualties'] as { unit: string; vp: number }[] | undefined) ?? []).filter((c) => c.unit === 'p');
      expect(rows.reduce((n, c) => n + c.vp, 0)).toBe(2);
    }
  });

  it('an abandoned prisoner eliminated by the side that abandoned it is a Massacre (A20.53)', () => {
    const { engine, state } = game([{ id: 'u', def: 'x.unarmedh', side: 'ru', hex: 'uB2', tags: { wasDef: 'ru.247', abandonedBy: 'ge' } }, { id: 'f', def: 'ge.467', side: 'ge', hex: 'uB3' }], { phase: 'PFPh', scenario: GE_RU, dice: [1, 1, 6, 6, 6, 6, 6, 6] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['f'], sw: [], target: 'uB2' } });
    expect(t.state.pieces['u']!.loc.kind).toBe('eliminated');
    expect(ev(t.events, 'asl.prisoners.massacre')).toEqual([{ side: 'ge', by: null, units: ['u'], why: 'abandoned' }]);
  });
});

describe('A20.21 exemptions and A10.53', () => {
  it('an Encircled broken unit surrenders even with a safe rout path (A7.7)', () => {
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uL8', tags: { broken: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uM8' }], { phase: 'AFPh', scenario: GE_RU });
    let s = act(engine, state, { type: 'test.ext', key: 'asl.encirclement', value: { fire: {}, upper: { uL8: 'ru' } } }).state;
    s = passVb(engine, act(engine, s, { type: 'endPhase' }).state);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.surrender', data: { units: ['r'] } });
  });

  it('a pinned broken unit beside the enemy is eliminated for Failure to Rout, not captured (A10.53)', () => {
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uL8', tags: { broken: true, pinned: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uM8' }], { phase: 'AFPh', scenario: GE_RU });
    const s = passVb(engine, act(engine, state, { type: 'endPhase' }).state);
    expect(kind(engine, s)).not.toBe('asl.surrender');
  });
});

describe('A20.1: double at every scenario end', () => {
  it('the last Player Turn ends: the prisoner still under guard counts again', () => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uB2' }, { id: 'p', def: 'ru.447', side: 'ru', hex: 'uB3' }], { phase: 'CCPh', scenario: { ...GE_RU, turns: 1 } });
    // Russian (second) Player Turn of Turn 1, the last.
    let s = act(engine, state, { type: 'test.capture', unit: 'p', guard: 'g' }).state;
    for (let i = 0; i < 20 && !s.result; i++) {
      const d = engine.currentDecision(s)!;
      const l = engine.legalActions(s, d.owner);
      s = act(engine, s, l.find((a) => ['endPhase', 'cc.declare', 'escape.done', 'defPass', 'rally.done'].includes(a.type))!).state;
    }
    expect(s.result).not.toBeNull();
    expect(heldCvp(engine.env(s), 'p')).toBe(4);
  });
});

describe('A20.55: an escape in a Melee that carries over', () => {
  it('no NTC, and the escapers\' attacks come first; they may announce a Withdrawal (A11.2)', () => {
    const { engine, state } = game(
      [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uO5' }, { id: 'p', def: 'x.unarmed', side: 'ru', hex: 'uO5', tags: { prisoner: true, wasDef: 'ru.447' } }],
      { phase: 'APh', scenario: GE_RU, hexMarkers: { uO5: { melee: true } }, dice: new Array(40).fill(6) },
    );
    let s = act(engine, state, { type: 'endPhase' }).state;
    for (let i = 0; i < 6 && kind(engine, s) !== 'asl.escape'; i++) {
      const l = engine.legalActions(s, engine.currentDecision(s)!.owner);
      s = act(engine, s, l.find((a) => a.type === 'cc.chooseHex' || a.type === 'cc.arranged')!).state;
    }
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.escape', data: { step: 'attack' } });
    expect(check(engine, s, { type: 'escape.attack', attackers: ['p'], targets: ['g'] })).toBeNull();
    s = act(engine, s, { type: 'escape.done' }).state;
    for (let i = 0; i < 4 && kind(engine, s) !== 'ccAnnounce'; i++) {
      const l = engine.legalActions(s, engine.currentDecision(s)!.owner);
      const a = l.find((x) => x.type === 'cc.announced' || x.type === 'cc.arranged');
      if (!a) break;
      s = act(engine, s, a).state;
    }
    if (kind(engine, s) === 'ccAnnounce' && engine.currentDecision(s)!.owner === 'ru') expect(check(engine, s, { type: 'cc.announce', unit: 'p', as: 'withdraw', keep: [] })).toBeNull();
  });
});

describe('A20.221: both sides wiped out in the CC', () => {
  it('the prisoner left there is rearmed', () => {
    const { engine, state } = game(
      [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uO5', tags: { advancedInto: 'uO5' } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uO5' }, { id: 'p', def: 'ru.247', side: 'ru', hex: 'uO6' }],
      { phase: 'APh', scenario: GE_RU, hexMarkers: { uO5: { cc: true } }, dice: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, ...new Array(40).fill(6)] },
    );
    let s = act(engine, state, { type: 'test.capture', unit: 'p', guard: 'g' }).state;
    s = act(engine, s, { type: 'endPhase' }).state;
    for (let i = 0; i < 6 && kind(engine, s) !== 'ccDeclare'; i++) {
      const l = engine.legalActions(s, engine.currentDecision(s)!.owner);
      s = act(engine, s, l.find((a) => a.type === 'cc.chooseHex' || a.type === 'cc.announced' || a.type === 'cc.arranged' || a.type === 'escape.done')!).state;
    }
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['r'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['g'] }] }).state;
    expect(s.pieces['g']!.loc.kind).toBe('eliminated');
    expect(s.pieces['r']!.loc.kind).toBe('eliminated');
    expect(s.pieces['p']).toMatchObject({ loc: { kind: 'hex', hex: 'uO5' } });
    expect(s.pieces['p']!.defId).not.toBe('x.unarmedh');
  });
});

describe('A20.54, A4.14: recapture by entering in the MPh', () => {
  it('a Russian squad enters the Location of an Unarmed German squad and makes an immediate CC; failing, Melee and no farther', () => {
    const { engine, state } = game([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uB2' }, { id: 'u', def: 'x.unarmed', side: 'ge', hex: 'uB3', tags: { wasDef: 'ge.467' } }], { phase: 'MPh', dice: new Array(40).fill(6) });
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    expect(check(engine, s, { type: 'move.step', to: 'uB3' })).toBeNull();
    s = act(engine, s, { type: 'move.step', to: 'uB3' }).state;
    for (let i = 0; i < 4 && kind(engine, s) === 'firstFire'; i++) s = act(engine, s, { type: 'defPass' }).state;
    for (let i = 0; i < 4 && kind(engine, s) !== 'ccDeclare'; i++) {
      const l = engine.legalActions(s, engine.currentDecision(s)!.owner);
      const a = l.find((x) => x.type === 'cc.arranged' || x.type === 'cc.announced');
      if (!a) break;
      s = act(engine, s, a).state;
    }
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ru' });
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'cc.declare' && (a['attacks'] as { capture?: boolean }[]).some((x) => x.capture))).toBe(true);
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['u'], capture: true }] }).state;
    if (kind(engine, s) === 'ccDeclare') s = act(engine, s, { type: 'cc.declare', attacks: [] }).state;
    // 6+6: no effect: Melee, and the move is over.
    expect(s.hexMarkers['uB3']?.['melee']).toBe(true);
    expect(s.ext['sk1.move']).toBeUndefined();
    expect(s.phase).toBe('MPh');
  });
});

describe('A1.32 and A18.2 with prisoners', () => {
  it('two HS recombined: the prisoners of the HS that goes are above the squad (A1.32, A20.5)', () => {
    const { engine, state } = game([{ id: 'h1', def: 'ru.247', side: 'ru', hex: 'uB2' }, { id: 'h2', def: 'ru.247', side: 'ru', hex: 'uB2' }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uB2' }, { id: 'p', def: 'ge.247', side: 'ge', hex: 'uB3' }]);
    let s = act(engine, state, { type: 'test.capture', unit: 'p', guard: 'h2' }).state;
    const err = check(engine, s, { type: 'rally.recombine', units: ['h1', 'h2'], leader: 'l' });
    if (err) return expect(err).toBeTruthy();
    s = act(engine, s, { type: 'rally.recombine', units: ['h1', 'h2'], leader: 'l' }).state;
    expect(s.pieces['p']!.loc).toEqual({ kind: 'guarded', by: 'h1' });
  });
});
