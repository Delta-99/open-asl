import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { gainCase, WA_TAG, fortCounters, hasWa, sideToward, statics, BYPASS_CZ, CZ_DEF, CZ_DEF_ID, CZ_WINDOW, ROUT_ENTER, aslConcealmentModules, aslCoreModules, ccStart, czAt, interdictWindow, piecesModule, redactState, turnModule, vehicleEntersCz, type BypassCzFn, type MoveState, type RoutEnterFn } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/** Test-only: run one of the concealment procedures inside an action. */
const testProc: RuleModule = {
  id: 'test.czProc',
  install(r) {
    r.action<Action & { what: string; unit?: string; hex?: string; mode?: 'end' | 'enter'; side?: string }>({
      type: 'test.czProc',
      decisionKinds: ['phase', 'ccHex'],
      resolve(ctx: Ctx, a) {
        if (a.what === 'rout') ctx.emit('test.czProc.result', { value: ctx.proc<RoutEnterFn>(ROUT_ENTER)(ctx, a.unit!, a.hex!) });
        if (a.what === 'bypass') ctx.proc<BypassCzFn>(BYPASS_CZ)(ctx, { units: [a.unit!], hex: 'zK4', vehicle: ctx.state.pieces[a.unit!]!.defId.includes('psw') || undefined } as unknown as MoveState, a.hex!, a.mode!);
        if (a.what === 'vehicle') vehicleEntersCz(ctx, { units: [a.unit!], hex: 'zK4', vehicle: true } as unknown as MoveState, a.hex!);
        if (a.what === 'cc') ccStart(ctx, a.hex!);
        if (a.what === 'interdict') interdictWindow(ctx, a.side!);
      },
    });
    r.event({ type: 'test.czProc.result', apply() {} });
    r.action<Action & { counters: unknown[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: 'ru', counters: a.counters.map((c, i) => ({ ...(c as object), id: `ru.fort${n + i + 1}`, side: 'ru' })) });
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testProc];
const sides = { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const cz = (id: string, side: string, hex: string): PieceSpec => ({ id, def: CZ_DEF_ID, side, hex });
const bed = (pieces: PieceSpec[], phase = 'MPh', dice?: number[]) => makeEngine({ board: 'z', scenario: sides, modules: ASL, startPhase: phase, pieces, counters: { [CZ_DEF_ID]: CZ_DEF }, ...(dice ? { dice } : {}) });
const events = (t: { events: unknown[] }, type: string) => (t.events as LoggedEvent[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const proc = (engine: Engine, s: GameState, a: Record<string, unknown>) => act(engine, s, { type: 'test.czProc', ...a } as never);
const dummy = [cz('d1', 'ru', 'zK5'), cz('d2', 'ru', 'zK5')];
const real: PieceSpec[] = [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }, cz('q1', 'ru', 'zK5')];

describe('A10.533 a router entering a "?" Location', () => {
  it('a Dummy stack is removed and the rout goes on; a real unit is made Known by Random Selection and repulses the router', () => {
    const router: PieceSpec = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK4', tags: { broken: true } };
    let { engine, state } = bed([...dummy, router], 'PFPh');
    let t = proc(engine, state, { what: 'rout', unit: 'g1', hex: 'zK5' });
    expect(events(t, 'test.czProc.result')[0]!['value']).toBe(true);
    expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(0);
    ({ engine, state } = bed([...real, router], 'PFPh', [4]));
    t = proc(engine, state, { what: 'rout', unit: 'g1', hex: 'zK5' });
    expect(events(t, 'test.czProc.result')[0]!['value']).toBe(false);
    expect(t.state.pieces['r1']!.tags['concealed']).toBeUndefined();
    expect(events(t, 'asl.cz.repulsed')).toHaveLength(1);
  });

  it('the Interdict window opens on a "?" stack with a LOS to a broken enemy, real or Dummy alike, and a forfeit takes the "?" off', () => {
    for (const ru of [dummy, real]) {
      const { engine, state } = bed([...ru, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK8', tags: { broken: true } }], 'PFPh');
      let t = proc(engine, state, { what: 'interdict', side: 'ge' });
      const d = engine.currentDecision(t.state)!;
      expect([d.kind, d.owner, (d.data as { window: string }).window]).toEqual([CZ_WINDOW, 'ru', 'interdict']);
      t = act(engine, t.state, { type: 'cz.window', choice: { locs: ['zK5'] } } as never);
      expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(0);
    }
  });
});

describe('A12.151 and A12.42 Bypass beside a "?"', () => {
  it('Infantry ending its MPh in Bypass of a "?" Location strips every "?" there', () => {
    const { engine, state } = bed([...real, cz('q2', 'ru', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' }]);
    const t = proc(engine, state, { what: 'bypass', unit: 'g1', hex: 'zK5', mode: 'end' });
    expect(t.state.pieces['r1']!.tags['concealed']).toBeUndefined();
    expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(0);
  });
});

describe('A12.41 a vehicle entering a "?" Location: reveal or the combined PAATC', () => {
  const psw: PieceSpec = { id: 'v1', def: 'ge.psw2341', side: 'ge', hex: 'zK4' };
  it('the window is the same for a Dummy and a real stack; a Dummy stack takes the PAATC at Morale Level 7 and goes on a failure', () => {
    const seen: unknown[] = [];
    for (const ru of [dummy, real]) {
      const { engine, state } = bed([...ru, psw], 'MPh', [6, 6]);
      let t = proc(engine, state, { what: 'vehicle', unit: 'v1', hex: 'zK5' });
      const { id: _id, ...ge } = redactState(engine, t.state, 'ge').decisions.at(-1)!;
      void _id;
      seen.push(ge);
      t = act(engine, t.state, { type: 'cz.window', choice: { yes: false } } as never);
      expect(events(t, 'dice.rolled').map((e) => e['label'])).toEqual(['Combined PAATC vs v1']);
      if (ru === dummy) expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(0);
      else expect([t.state.pieces['r1']!.tags['pinned'], t.state.pieces['r1']!.tags['concealed']]).toEqual([true, undefined]);
    }
    expect(seen[0]).toEqual(seen[1]);
  });

  it('revealing voluntarily takes no PAATC', () => {
    const { engine, state } = bed([...real, psw]);
    let t = proc(engine, state, { what: 'vehicle', unit: 'v1', hex: 'zK5' });
    t = act(engine, t.state, { type: 'cz.window', choice: { yes: true } } as never);
    expect(events(t, 'dice.rolled')).toHaveLength(0);
    expect(t.state.pieces['r1']!.tags['concealed']).toBeUndefined();
  });
});

describe('A11.19 Close Combat and "?"', () => {
  it('Dummies are removed before designation, a concealed unit shows its Strength Factor and keeps its "?", and CC FP against it is halved', () => {
    const { engine, state } = bed([...real, cz('d1', 'ge', 'zK5'), cz('d2', 'ge', 'zK5'), { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' }], 'CCPh');
    const t = proc(engine, state, { what: 'cc', hex: 'zK5' });
    expect(czAt(engine.env(t.state), 'zK5', 'ge')).toHaveLength(0);
    expect(events(t, 'asl.cz.shown').map((e) => e['def'])).toContain('ru.447');
    expect(t.state.pieces['r1']!.tags['concealed']).toBe(true);
    // Drawn for the German in the CC Location (its counter shown), not Known.
    expect(redactState(engine, t.state, 'ge').pieces['r1']).toBeDefined();
    const env = engine.env(t.state);
    expect(env.query('cc.attackFp', { unit: 'g1', targets: ['r1'] }, 4)).toBe(2);
  });
});

describe('B9.324 Wall Advantage and "?"', () => {
  /** A roadblock (a wall in all respects, B29.3) on uN5-uN6; a Russian "?" stack in woods uN6 holds WA; a German in uN5 claims it. */
  function wa(russians: PieceSpec[]) {
    const { engine, state } = makeEngine({ board: 'u', terrain: { uN5: { terrain: 'open', features: ['road:dirt'] }, uN6: { terrain: 'woods', features: ['road:dirt'] } }, roadHexsides: [['uN5', 'uN6']], scenario: sides, modules: ASL, startPhase: 'MPh', pieces: [...russians, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uN5' }, { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uGG1' }], counters: { [CZ_DEF_ID]: CZ_DEF } });
    const hexside = sideToward(statics(engine.env(state)).map, 'uN5', 'uN6')!;
    const s = act(engine, state, { type: 'test.fortPlace', counters: [{ kind: 'roadblock', hex: 'uN5', hidden: false, hexside }] } as never).state;
    return { engine, s };
  }
  const tag = { [WA_TAG]: 'uN6' };
  it('a real "?" stack shows a non-Dummy unit and keeps WA; a Dummy stack cannot and forfeits it; the claim is legal against either', () => {
    for (const [ru, keeps] of [
      [[{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uN6', tags: { concealed: true, ...tag } }, { ...cz('q1', 'ru', 'uN6') }], true],
      [[{ ...cz('d1', 'ru', 'uN6'), tags: tag }, { ...cz('d2', 'ru', 'uN6'), tags: tag }], false],
    ] as [PieceSpec[], boolean][]) {
      const { engine, s } = wa(ru);
      let t = act(engine, s, { type: 'wa.claim', unit: 'g1' } as never);
      expect((engine.currentDecision(t.state)!.data as { window: string }).window).toBe('wa');
      t = act(engine, t.state, { type: 'cz.window', choice: { yes: true } } as never);
      expect(hasWa(engine.env(t.state), t.state.pieces['g1']!)).toBe(!keeps);
      expect(events(t, 'asl.cz.shown').length).toBe(keeps ? 1 : 0);
    }
  });
});

describe('B9.323 mandatory WA against a "?" stack (B9.324)', () => {
  /** The roadblock on uN5-uN6 as above; the German enters uN5 (Open Ground: no in-hex TEM, so WA is mandatory, B9.323). */
  function enter(russians: PieceSpec[]) {
    const { engine, state } = makeEngine({ board: 'u', terrain: { uN4: { terrain: 'open' }, uN5: { terrain: 'open', features: ['road:dirt'] }, uN6: { terrain: 'woods', features: ['road:dirt'] } }, roadHexsides: [['uN5', 'uN6']], scenario: sides, modules: ASL, startPhase: 'MPh', pieces: [...russians, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uN4' }, { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uGG1' }], counters: { [CZ_DEF_ID]: CZ_DEF } });
    const hexside = sideToward(statics(engine.env(state)).map, 'uN5', 'uN6')!;
    let s = act(engine, state, { type: 'test.fortPlace', counters: [{ kind: 'roadblock', hex: 'uN5', hidden: false, hexside }] } as never).state;
    s = act(engine, s, { type: 'move.start', units: ['g1'] } as never).state;
    return { engine, t: act(engine, s, { type: 'move.step', to: 'uN5' } as never) };
  }
  const tag = { [WA_TAG]: 'uN6' };
  const realHolding: PieceSpec[] = [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uN6', tags: { concealed: true, ...tag } }, { ...cz('q1', 'ru', 'uN6') }];
  const dummyHolding: PieceSpec[] = [{ ...cz('d1', 'ru', 'uN6'), tags: tag }, { ...cz('d2', 'ru', 'uN6'), tags: tag }];
  const realNotHolding: PieceSpec[] = [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uN6', tags: { concealed: true } }, { ...cz('q1', 'ru', 'uN6') }];

  it('the claim the German must make is contested, not silently denied: a real "?" stack shows a unit and keeps WA; a Dummy stack forfeits it', () => {
    for (const [ru, keeps] of [
      [realHolding, true],
      [dummyHolding, false],
    ] as [PieceSpec[], boolean][]) {
      const { engine, t: t0 } = enter(ru);
      // The window opens as the German enters, whatever is under the "?".
      const d = engine.currentDecision(t0.state)!;
      expect(d.kind).toBe(CZ_WINDOW);
      expect((d.data as { window: string }).window).toBe('wa');
      expect(redactState(engine, t0.state, 'ge').decisions.at(-1)!.data).toEqual({ window: 'wa', loc: 'uN6' });
      const t = act(engine, t0.state, { type: 'cz.window', choice: { yes: true } } as never);
      expect(hasWa(engine.env(t.state), t.state.pieces['g1']!), keeps ? 'real' : 'Dummy').toBe(!keeps);
      expect(events(t, 'asl.cz.shown').length).toBe(keeps ? 1 : 0);
      // Contested once in that Location: a later sweep (the German's next step of the same move, a tag change) asks no more.
      expect(engine.currentDecision(t.state)!.kind).not.toBe(CZ_WINDOW);
    }
  });

  it('across the Player Turns: no window again while the real stack keeps WA, and the German moves on as usual', () => {
    const { engine, t: t0 } = enter(realHolding);
    let s = act(engine, t0.state, { type: 'cz.window', choice: { yes: true } } as never).state;
    let windows = 0;
    for (let i = 0; i < 400 && !(s.turn === 2 && s.phase === 'MPh' && s.attacker === 'ge'); i++) {
      const d = engine.currentDecision(s)!;
      if (d.kind === CZ_WINDOW && (d.data as { window: string }).window === 'wa') windows++;
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type.endsWith('Done') || x.type === 'wa.done') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
      s = engine.submit(s, pick).state;
    }
    expect(s.turn === 2 && s.phase === 'MPh').toBe(true);
    expect(windows).toBe(0);
    expect(hasWa(engine.env(s), s.pieces['g1']!)).toBe(false);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('g1'))).toBe(true);
  });

  it('opens on the public condition (a "?" stack across), and a real stack holding no WA lets the mandatory claim stand', () => {
    const { engine, t: t0 } = enter(realNotHolding);
    expect(engine.currentDecision(t0.state)!.kind).toBe(CZ_WINDOW);
    const t = act(engine, t0.state, { type: 'cz.window', choice: { yes: true } } as never);
    expect(hasWa(engine.env(t.state), t.state.pieces['g1']!)).toBe(true);
    expect(events(t, 'asl.cz.shown')).toHaveLength(0);
  });

  it('"No" from a real stack forfeits its WA, and the German\'s mandatory WA is claimed', () => {
    const { engine, t: t0 } = enter(realHolding);
    const t = act(engine, t0.state, { type: 'cz.window', choice: { yes: false } } as never);
    expect(hasWa(engine.env(t.state), t.state.pieces['g1']!)).toBe(true);
    expect(hasWa(engine.env(t.state), t.state.pieces['r1']!)).toBe(false);
  });
});

describe('B30.7 pillboxes and "?"', () => {
  it('a pillbox Location is Concealment Terrain for "?" gain, its open hex not', () => {
    // Open Ground in the German's LOS at 17 or more hexes: [NA] outside Concealment Terrain, Case I inside it.
    const { engine, state } = makeEngine({ board: 'u', terrain: { uA5: { terrain: 'open' } }, scenario: sides, modules: ASL, startPhase: 'PFPh', pieces: [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA5' }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uS5' }], counters: { [CZ_DEF_ID]: CZ_DEF } });
    const env = engine.env(state);
    const p = state.pieces['r1']!;
    const inPb = { ...p, loc: { kind: 'hex' as const, hex: 'uA5', sub: 'pb' as const } };
    expect([gainCase(env, p), gainCase(env, inPb)]).toEqual(['na', 'dr']);
  });
});
